/* ============================================================
   Direnis.js — BAYRAKLAR VE GERİ DÖNEN ÜLKE

   Saraydaki bayrak bizimkiyle değişince Volkarya'nın öteki bütün
   bayrakları da birkaç dakika içinde iner, yerlerine bizimki çekilir.

   Alınan şehir tutulmazsa elde kalmaz. Drenova'da tek askerimiz
   yokken ve komutan da orada değilken saatler sayılır:
     5 sa    kapı kapı dolaşanlar görülür
     9 sa    silah dağıtılır
     13 sa   şehri geri alırlar, bayraklarını çekerler
   Sonraki bir günde yıkılanı onarır, ordu toplar, meydandaki
   anıtımızı indirip kendi dikilitaşlarını dikerler. Şehirde tek
   asker bile dursa sayaç geri işler.
   ============================================================ */
import * as THREE from 'three';
import { yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { sancakCiz, volkaryaCiz } from '../world/Sancak.js';
import { volkFlamaCiz } from '../world/DusmanUlke.js';
import { kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const SAAT = [5, 9, 13], KURULUS = 24;
/** Bizim dikey flamamız: kırmızı zemin, altın kenar, üstte işaretimiz. */
const flama = (c, w, q) => { c.fillStyle = '#a3171b'; c.fillRect(0, 0, w, q); c.fillStyle = '#d2a13c'; c.fillRect(6, 0, 6, q); c.fillRect(w - 12, 0, 6, q); c.save(); c.beginPath(); c.rect(14, 60, w - 28, 80); c.clip(); c.translate(-w * 0.32, 54); sancakCiz(c, w * 1.64, w * 1.09); c.restore(); };

export class Direnis {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.sifirla(); }
  sifirla() { this.saat = 0; this.evre = 0; this.kur = 0; this.bay = 0; this._an0 = null; this._t = 0; this._anit = false; this.bayraklar(false); }
  get M() { return this.c.maresal; }
  get bizde() { return !!(this.M?.fetih || this.c.devlet?.yonetimde); }

  /** Volkarya'daki bütün bez bayraklar tek atlas hücresinden okunur: hücre değişince hepsi değişir. */
  bayraklar(biz) {
    if (this.biz === biz) return; this.biz = biz; const A = yapiMalzemeleri()._atlas; if (!A.bellek.has('volkaryabayrak')) { this.biz = false; return; } A.yenidenCiz('volkaryabayrak', 300, 200, biz ? sancakCiz : volkaryaCiz); if (A.bellek.has('volkflama')) A.yenidenCiz('volkflama', 96, 360, biz ? flama : volkFlamaCiz);
  }
  /** Saraydaki bayrak çekildi. */
  bayrakCekildi() { this.saat = 0; this.evre = 0; this.kur = 0; this._anit = false; this.bay = rastgele(120, 200); }

  _soyle(ad, m) { this.c.hud.birlikSesi?.(ad, m); }
  get _dolu() { const o = this.c.oyuncu.konum; return o.z < -960 || this.c.devlet.sehirdekiAsker > 0 || (this.c.filo?.liste ?? []).some((a) => a.canli && !a.volk && a.p.z < -980 && a.koltuk?.arka?.length); }
  guncelle(dt) {
    if (this.c.modAdi !== 'cephe' || this.c.serbestMod) return; if (this.bay > 0 && (this.bay -= dt) <= 0 && this.bizde) { this.bayraklar(true); this.c.hud.bildirim('BÜTÜN BAYRAKLAR İNDİ', 'Drenova\'da artık her gönderde bizimki dalgalanıyor', 'basari', 7000, 'vbayrak'); this._soyle('Telsiz', 'Kışladakini de indirdik Başkanım, sınır kapısındakini de. Hepsi bizimki.'); }
    if ((this._t -= dt) > 0) return; this._t = 1; const Z = this.D.zaman, an = Z.gun * 1440 + Z.saat * 60, dk = this._an0 === null ? 0 : kistir(an - this._an0, 0, 1440); this._an0 = an; if (!dk) return;
    if (!this.bizde) { this.saat = 0; this.evre = 0; if (this.bay > 0) this.bay = 0; if (this.biz) this.bayraklar(false); if (this.kur > 0) this._kurulus(dk / 60); return; }
    if (this._dolu) { this.saat = Math.max(0, this.saat - dk / 30); if (this.evre > 0 && this.c.oyuncu.konum.z < -1000) { const n = 2 + this.evre * 2; this.evre = 0; this.saat = 0; this.c.devlet._ayaklanma(n); this._soyle('Telsiz', 'Boş bıraktığımızı görmüşler Başkanım. Silahlılar meydanda.'); } else if (this.saat < 1) this.evre = 0; return; }
    this.saat += dk / 60;
    if (this.evre < 1 && this.saat > SAAT[0]) { this.evre = 1; this.c.hud.bildirim('DRENOVA BOŞ', 'Şehirde tek askerimiz yok, geceleri toplanıyorlar', 'uyari', 8000, 'direnis'); this._soyle('İstihbarat', 'Başkanım, kapı kapı dolaşan birileri var. Bir manga gitse dağılırlar.'); }
    else if (this.evre < 2 && this.saat > SAAT[1]) { this.evre = 2; this.c.hud.bildirim('DRENOVA ELDEN GİDİYOR', 'Silah dağıtıyorlar. Asker gönder ya da kendin git', 'tehlike', 9000, 'direnis'); this._soyle('İstihbarat', 'Eski subaylar geri dönmüş. Birkaç saate kalmaz meydana inerler Başkanım.'); }
    else if (this.saat > SAAT[2]) this.geriAl();
  }
  geriAl() {
    const c = this.c, M = this.M, d = c.devlet; M.fetih = false; M._bayrakYaz(false); this.bayraklar(false); d.yonetimde = false; d.durum = 'savas'; d.mahkumVar = false; d.b.gozHapsi = 0; d.ozerk = false; if (c.takvim) c.takvim.ateskes = true; M.adNo++; M.maresalOldu = false; M.maresalN = null; M.vekil = 0; M.ateskes = 1; M.er = 45; M.muhimmat = 35; M.yakit = 30; M.moral = 62; M.garnizonAcik = false; M._sirenli = false; for (const g of M.gen) g.sag = true;
    this.saat = 0; this.evre = 0; this.bay = 0; this.kur = 0.01; this._anit = false; d.etki?.({ halk: -12, korku: -25, iliski: -20 }); c.hud.gunDuyurusu?.('DRENOVA', 'VOLKARYA YENİDEN AYAKTA', 'Boş bıraktığımız şehri geri aldılar'); this._soyle('İstihbarat', `Sarayda yine kendi bayrakları var Başkanım. Başlarına ${M.ad} geçti.`); ses.siren?.(new THREE.Vector3(0, 6, -1090), 8); c._oturumKaydet?.();
  }
  /** Bir gün boyunca toparlanırlar: tesis, ev, ordu, anıt. */
  _kurulus(sa) {
    const c = this.c, M = this.M, once = this.kur; this.kur += sa; M.er = Math.min(150, M.er + sa * 4.2); M.muhimmat = Math.min(120, M.muhimmat + sa * 3); M.yakit = Math.min(120, M.yakit + sa * 3); M.moral = Math.min(95, M.moral + sa * 1.2); const o = c.oyuncu.konum;
    if ((this._on = (this._on ?? 0) - sa) <= 0) { this._on = 1.3; const t = M.u.tesisler.find((q) => q.enCan && q.can <= 0); if (t) { t.can = t.enCan; t.onarim = 0; M.u.yaraKapat(t); } const b = c.yikim.liste.find((q) => q.yikik && !q.kalici && q.z < -920 && q.ad !== 'anit' && Math.hypot(q.x - o.x, q.z - o.z) > 60); if (b) c.yikim.onar(b); }
    if (!this._anit && this.kur > 6 && Math.hypot(o.x, o.z + 1090) > 130) { this._anit = true; const vardi = c.anit.volkKur(); this._soyle('İstihbarat', vardi ? 'Meydandaki anıtımızı yıktılar Başkanım. Yerine kendi dikilitaşlarını diktiler.' : 'Meydana dikilitaşlarını yeniden diktiler Başkanım.'); }
    if (once < KURULUS && this.kur >= KURULUS) { this.kur = 0; this._soyle('İstihbarat', rastgeleSec(['Kışlaları dolu, fabrikaları çalışıyor. Eskisi gibi oldular Başkanım.', 'Volkarya toparlandı Başkanım. Hattı sıkı tutalım.'])); }
  }
  durumuVer() { return { s: +this.saat.toFixed(2), e: this.evre, k: +this.kur.toFixed(2), b: Math.round(this.bay), r: this.biz ? 1 : 0, a: this._anit ? 1 : 0 }; }
  durumuYukle(k) { this.sifirla(); if (!k) { if (this.bizde) this.bayraklar(true); return; } this.saat = k.s ?? 0; this.evre = k.e ?? 0; this.kur = k.k ?? 0; this.bay = k.b ?? 0; this._anit = !!k.a; this.bayraklar(!!k.r); }
}
