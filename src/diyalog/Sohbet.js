/* ============================================================
   Sohbet.js — KONUŞMA MOTORU

   Eskiden herkes "selam + iki cümle + veda" idi. Artık:
     · Her kasabalının kendi hayatı, kendi konuları var.
     · İlk karşılaşma tanışmadır; sonrakiler hatırlar.
     · Oyuncu konu seçer, araya girer, cevabına göre laf değişir.
     · Saat, gece-gündüz, oyuncunun yarası, son baskın, hattın
       durumu söze karışır.
     · Açılmayan konular var: önce başka bir şeyi konuşman gerekir.

   Adım biçimi (içerik dosyaları düz veridir):
     'cümle'                 karşıdaki söyler
     '> cümle'               oyuncu söyler
     '* cümle'               eylem/iç ses (italik, ad SEN değil)
     { s: [[cevap, adımlar, etki?], ...] }   oyuncuya seçenek
     (c) => adım | adımlar   bağlama göre üretilir
   etki: { can, para, yakin, esya: 'sigara'|'cay'|'kahve'|'sargi' }
   ============================================================ */

import { avatarUret } from './Avatar.js';

const sec = (L) => L[Math.floor(Math.random() * L.length)];
const SON = new Map();
const HAFIZA = new Map();      // kişi -> {n, konu:Set, yakin, son}

export function hafizaAl(k) {
  let h = HAFIZA.get(k);
  if (!h) HAFIZA.set(k, h = { n: 0, konu: new Set(), yakin: 0, gun: 0, son: '' });
  return h;
}
export function hafizaVer() { return [...HAFIZA].map(([k, h]) => [k, { ...h, konu: [...h.konu] }]); }
export function hafizaYukle(L) { HAFIZA.clear(); SON.clear(); for (const [k, h] of L ?? []) HAFIZA.set(k, { ...h, konu: new Set(h.konu) }); }

/** Listeden, geçen sefer söylenmeyeni seçer. */
export function degisik(anahtar, L) {
  if (!L?.length) return null;
  const son = SON.get(anahtar) ?? [], k = L.filter((_, i) => !son.includes(i)), i = L.indexOf(sec(k.length ? k : L));
  son.push(i); if (son.length >= Math.max(1, L.length - 1)) son.shift();
  SON.set(anahtar, son);
  return L[i];
}

export class Sohbet {
  /**
   * @param {object} d  Diyalog arayüzü (konus / cevapSor)
   * @param {object} kisi {k, ad, gor, perde, tanis, selam, konular, veda}
   * @param {object} c  bağlam (saat, gece, can, kill, gun, dalga...)
   * @param {(etki)=>void} etkiUygula
   */
  constructor(d, kisi, c, etkiUygula) {
    this.d = d; this.kisi = kisi; this.c = c; this.etki = etkiUygula;
    this.h = hafizaAl(kisi.k);
    this.svg = kisi.svg ?? avatarUret(kisi.gor ?? {}, kisi.k);
    /** Sinematikte: {oto: true} — satırlar okuma süresi kadar durup kendiliğinden geçer. */
    this.oto = false;
  }

  async soyle(metin) {
    const oto = this.oto ? { atlanabilir: true, otomatikSure: 1.8 + metin.length / 24 } : {};
    if (metin.startsWith('> ')) return this.d.konus('SEN', metin.slice(2), { avatar: 'asker', ...oto });
    const eylem = metin.startsWith('* ');
    return this.d.konus(this.kisi.ad, eylem ? metin.slice(2) : metin, { avatar: 'ozel:' + this.kisi.k, svg: this.svg, eylem, perde: this.kisi.perde ?? 1, ...oto });
  }

  /** Adım(lar)ı oynatır. @returns {string|undefined} 'bitir' konuşmayı kapatır */
  async oyna(adim) {
    if (adim == null) return undefined;
    if (typeof adim === 'function') return this.oyna(adim(this.c, this.h));
    if (typeof adim === 'string') { if ((await this.soyle(adim)) === 'atla') return 'bitir'; return undefined; }
    if (Array.isArray(adim)) { for (const a of adim) if ((await this.oyna(a)) === 'bitir') return 'bitir'; return undefined; }
    if (adim.etki) { this._etki(adim.etki); return undefined; }
    if (adim.s) {
      const L = typeof adim.s === 'function' ? adim.s(this.c, this.h) : adim.s;
      const i = await this.d.cevapSor(L.map(([metin], q) => ({ metin, deger: q })));
      if (this.d._atlandi) return 'bitir';
      const [, sonra, etki] = L[i] ?? L[0];
      if (etki) this._etki(etki);
      return sonra === 'bitir' ? 'bitir' : this.oyna(sonra);
    }
    return undefined;
  }
  _etki(e) { if (e.yakin) this.h.yakin += e.yakin; this.etki?.(e); }

  /** Baştan sona bir görüşme. ek: menüye eklenen [{metin, onemli, yap}] */
  async baslat({ ek = [] } = {}) {
    const { kisi, c, h } = this, ilk = h.n === 0;
    h.n++;
    const g = c.dilim, S = kisi.selam ?? {};
    if (ilk && kisi.tanis) { if ((await this.oyna(kisi.tanis)) === 'bitir') return; }
    else {
      const olay = kisi.olay?.(c, h) ?? (Math.random() < 0.55 ? kisi.ortam?.(c, h) : null);
      const sl = degisik(kisi.k + g, S[g] ?? S.gun ?? S.her ?? ['Hoş geldin.']);
      if ((await this.oyna(sl)) === 'bitir') return;
      if (olay && (await this.oyna(olay)) === 'bitir') return;
    }
    return this.konularaGec({ ek });
  }

  /** Konu menüsü: oyuncu çıkana kadar döner, sonunda veda edilir. */
  async konularaGec({ ek = [], cikis = null } = {}) {
    const { kisi, c, h } = this;
    for (let tur = 0; tur < 9; tur++) {
      const K = (kisi.konular ?? []).filter((q) => (!q.ac || h.konu.has(q.ac)) && (!q.sart || q.sart(c, h)));
      const yeni = K.filter((q) => !h.konu.has(q.k)), eski = K.filter((q) => h.konu.has(q.k) && q.y);
      const L = [...yeni.slice(0, 4), ...eski.sort(() => Math.random() - 0.5)].slice(0, Math.max(1, 5 - ek.length));
      const m = [...ek.map((e) => ({ metin: e.metin, deger: e, onemli: e.onemli, etiket: e.etiket })), ...L.map((q) => ({ metin: h.konu.has(q.k) ? (q.s2 ?? q.s) : q.s, deger: q })), { metin: cikis ?? (tur ? sec(CIKIS) : 'Sonra uğrarım, kolay gelsin.'), deger: null }];
      const q = await this.d.cevapSor(m);
      if (this.d._atlandi) return;
      if (q === null || q === undefined) break;
      if (q.yap) { if ((await q.yap(this)) === 'bitir') return; continue; }
      const tek = h.konu.has(q.k); h.konu.add(q.k); h.son = q.k;
      if ((await this.oyna(tek ? degisik(kisi.k + q.k, typeof q.y === 'function' ? q.y(c, h) : q.y) : q.a)) === 'bitir') return;
    }
    await this.oyna(degisik(kisi.k + 'v', kisi.veda ?? ['Güle güle.']));
  }
}
const CIKIS = ['Müsaade et, hatta dönmem lazım.', 'Kolay gelsin, görüşürüz.', 'Beni beklerler, gideyim artık.', 'Kendine iyi bak.', 'Eyvallah, kaçtım ben.'];
