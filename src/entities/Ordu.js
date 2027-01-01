/* ============================================================
   Ordu.js — ASKERİ ORDU OLARAK YÖNETMEK

   Birlik dört mangaya ayrılır. Emir tek askere değil gruba
   verilir: bir "harekât" grubun ortak çıpasını yol boyunca
   yürütür, herkes çıpanın çevresinde düzenindeki yerini alır.
   Geride kalan beklenir, kapı ve dar geçitte düzen kendiliğinden
   sıkışır, açığa çıkınca yeniden kurulur.

   Aynı emirler iki yoldan verilir:
     · Tab  : bağırarak, sesin yettiği 160 metre içindekilere
     · Telsiz: haritadan, mesafe sınırı olmadan, sıralı duraklı
   ============================================================ */

import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { siperiBirak } from './Taktik.js';
import { siginakYolu } from '../world/YolAgi.js';

const PI = Math.PI;
export const SES_MENZILI = 160;
/* Mangalar oyuncunundur: adı değişir, yenisi kurulur, sınırı konur.
   sinir 0: sınırsız. Liste yerinde değişir; herkes aynı diziye bakar. */
const MANGA_ILK = [{ no: 1, ad: '1. Manga', renk: '#8fc27a', sinir: 0 }, { no: 2, ad: '2. Manga', renk: '#7ab3d9', sinir: 0 }, { no: 3, ad: '3. Manga', renk: '#e0b45a', sinir: 0 }, { no: 4, ad: 'Ağır Silah', renk: '#d98a6a', sinir: 5 }], MANGA_RENK = ['#8fc27a', '#7ab3d9', '#e0b45a', '#d98a6a', '#c79be0', '#6fd0bd', '#e58aa8', '#d6d27a'];
export const EN_COK_MANGA = 8;
export const MANGALAR = MANGA_ILK.map((m) => ({ ...m }));
export const mangaBul = (no) => MANGALAR.find((m) => m.no === no) ?? MANGALAR[0];
export const mangaNolari = () => MANGALAR.map((m) => m.no);
export const DUZENLER = [
  { k: 'hat', ad: 'Avcı hattı', not: 'Yan yana, bütün namlular ileri' }, { k: 'kama', ad: 'Kama', not: 'Uçta bir kişi, iki yan geride' }, { k: 'kol', ad: 'Kol', not: 'Arka arkaya, dar geçit ve gece' }, { k: 'cift', ad: 'Çift kol', not: 'Yolun iki yanından' }, { k: 'yay', ad: 'Yay', not: 'Hedefi yarım çember sarar' }, { k: 'halka', ad: 'Çember', not: 'Her yöne emniyet' }, { k: 'daginik', ad: 'Dağınık', not: 'Topçu ve hava altında' }
];
/** isaret: yer gösterir; yakin/telsiz: hangi ekranda çıkar */
export const ORDU_EMIRLERI = [
  { k: 'git', ad: 'ŞURAYA GİT', soz: 'Şu noktaya, düzeni bozmadan ilerleyin!', not: 'Düzen hâlinde yürür, varınca mevzilenir', isaret: true, renk: '#8fc27a' },
  { k: 'taarruz', ad: 'TAARRUZ', soz: 'Taarruz! Üzerlerine!', not: 'Önüne çıkanla çarpışarak ilerler', isaret: true, renk: '#e0745a' },
  { k: 'ates', ad: 'ŞURAYA ATEŞ AÇ', soz: 'Gösterdiğim yere ateş! Baş kaldırtmayın!', not: '25 saniye baskı ateşi, düşman görünmese de', isaret: true, renk: '#e0b45a' },
  { k: 'savun', ad: 'MEVZİLEN', soz: 'Burayı tutun, tek adım geri yok!', not: 'Çevredeki siperlere dağılır, yeri bırakmaz', isaret: true, renk: '#7ab3d9' },
  { k: 'takip', ad: 'BENİ TAKİP ET', soz: 'Arkamda kalın, düzen alın!', not: 'Seçili düzende peşinden gelir', renk: '#b8d9a0' },
  { k: 'cekil', ad: 'GERİ ÇEKİL', soz: 'Geri çekilin, birbirinizi örtün!', not: 'Koşarak ikinci hatta döner', renk: '#c9b48a' },
  { k: 'ateskes', ad: 'ATEŞ KES', soz: 'Ateş kes! Yerinizi belli etmeyin!', not: 'Burnunun dibine gelene kadar ateş etmez', renk: '#9aa7b0' },
  { k: 'serbestates', ad: 'ATEŞ SERBEST', soz: 'Ateş serbest!', not: 'Gördüğüne ateş eder', renk: '#e09a5a' },
  { k: 'selam', ad: 'SELAM DUR', soz: 'Dikkat! Selam dur!', not: 'Silah iner, sağ el alna gider. Bir daha verirsen elleri iner', renk: '#e2b857' },
  { k: 'hazirol', ad: 'HAZIR OL', soz: 'Hazır ol!', not: 'Topuk bitişik, kollar yanda, sana döner. Yeni emre kadar böyle kalır', renk: '#e2b857' },
  { k: 'rahat', ad: 'RAHAT', soz: 'Rahat!', not: 'Ayak açık, eller arkada. Yeni emre kadar böyle kalır', renk: '#e2b857' },
  { k: 'sinav', ad: 'ŞINAV ÇEK', soz: 'Şınav vaziyeti al!', not: 'Kaç tane olacağını sen söylersin, hep birlikte sayarlar', renk: '#c79be0' },
  { k: 'siginak', ad: 'SIĞINAĞA GİR', soz: 'Herkes sığınağa, çabuk!', not: 'En yakın sığınağa merdivenden iner', renk: '#8a9fd0' },
  { k: 'serbest', ad: 'SERBEST BIRAK', soz: 'Görevinize dönün.', not: 'Birlik kendi aklıyla hattı tutar', renk: '#a0a69a' }
];
const KOMUT = new Set(['hazirol', 'rahat', 'sinav']);
/** Komutla alınan duruş biter, asker kaldığı işe döner. */
export function komutBirak(a) { if (!a?._kd) return; a._kd = null; a._durus = a._ict && a._ictV ? { tur: 'hazirol' } : null; }
export const emirBul = (k) => ORDU_EMIRLERI.find((e) => e.k === k);

/** Düzendeki yerler: çıpaya göre [yan, ileri, bakış farkı] */
export function duzenYerleri(k, n, a = 3.2) {
  const L = []; for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, q = Math.ceil(i / 2);
    if (k === 'hat') L.push([(i - (n - 1) / 2) * a, 0, 0]); else if (k === 'kol') L.push([0, -i * a * 0.85, i === n - 1 ? PI : i % 2 ? 0.9 : -0.9]); else if (k === 'cift') L.push([s * a * 0.9, -((i / 2) | 0) * a, -s * 0.7]);
    else if (k === 'kama') L.push([s * q * a * 0.85, -q * a * 0.8, -s * Math.min(1, q * 0.3)]); else if (k === 'yay') { const t = n > 1 ? (i / (n - 1) - 0.5) * 2.2 : 0, R = Math.max(5, n * a * 0.42); L.push([Math.sin(t) * R, (1 - Math.cos(t)) * R, -t * 0.7]); }
    else if (k === 'halka') { const t = i / n * PI * 2, R = Math.max(2.4, n * a * 0.17); L.push([Math.sin(t) * R, Math.cos(t) * R, -t]); } else { const t = i * 2.4, R = a * 1.15 * Math.sqrt(i + 0.4); L.push([Math.sin(t) * R, Math.cos(t) * R, 0]); }
  } return L;
}

/** Bir emir ve onu yürüten grup. */
class Harekat {
  constructor(ordu, uyeler, t) {
    Object.assign(this, { ordu, D: ordu.D, uyeler: [...uyeler], tur: t.tur, duzen: t.duzen ?? 'kama', aralik: t.aralik ?? 3.2, kosar: !!t.kosar, kuyruk: t.kuyruk ?? [], hedef: t.nokta?.clone() ?? null, tesis: t.tesis ?? null });
    const m = this.merkez(); this.cipa = m.clone(); this.yaw = t.yon ?? ordu.c.oyuncu.bakis.yaw; this.sonYaw = t.yon ?? null; this.sure = 0; this.vardi = !this.hedef; this.sayac = 0; this.i = 0;
    if (this.hedef) this._yol(); if (this.tur === 'savun' && this.hedef && m.distanceTo(this.hedef) < 4) this.vardi = true; this.atama = null;
  }
  merkez() { const v = new THREE.Vector3(); for (const a of this.uyeler) v.add(a.konum); return v.multiplyScalar(1 / Math.max(1, this.uyeler.length)); }
  _yol() { const h = this.D.yolAgi.acikYer(this.hedef.x, this.hedef.z, 10, true); if (h) this.hedef.copy(h); this.yol = this.D.yolBul(this.cipa, this.hedef, { zorla: true, pay: 60 }) ?? [this.hedef.clone()]; this.i = 0; this.vardi = false; this.akar = false; this.top = 0; }
  /** Yerler askerlere en az yürüyecek biçimde paylaştırılır. */
  _yerles() {
    const n = this.uyeler.length, Y = duzenYerleri(this.duzen, n, this.aralik), s = Math.sin(this.yaw), c = Math.cos(this.yaw), A = this.D.yolAgi, P = Y.map(([yan, ileri, b]) => { let v = null; /* yer kapalıysa düzen dağılmaz, yanlardan daralır */ for (const q of [1, 0.7, 0.42, 0.16]) { const x = this.cipa.x + c * yan * q - s * ileri, z = this.cipa.z - s * yan * q - c * ileri; if (A.durulurMu(x, z) && A.duzMu(this.cipa.x, this.cipa.z, x, z, 3)) { v = new THREE.Vector3(x, 0, z); break; } } if (!v) { const x = this.cipa.x + c * yan * 0.3 - s * ileri * 0.7, z = this.cipa.z - s * yan * 0.3 - c * ileri * 0.7, k = A.acikYer(x, z, 5, true); v = k ? k.clone() : this.cipa.clone(); } return { v, b: this.yaw + PI + b }; });
    if (!this.atama || this.atama.length !== n) { const bos = P.map((_, i) => i); this.atama = new Array(n); /* ağır silahlar yanlarda ve geride */ const S = this.uyeler.map((a, i) => i).sort((p, q) => (this.uyeler[p].turAnahtari === 'nisanci') - (this.uyeler[q].turAnahtari === 'nisanci')); for (const i of S) { let en = 0, u = 1e9; bos.forEach((k, j) => { const d = P[k].v.distanceToSquared(this.uyeler[i].konum); if (d < u) { u = d; en = j; } }); this.atama[i] = bos.splice(en, 1)[0]; } }
    this.uyeler.forEach((a, i) => { const p = P[this.atama[i]]; if (a._yanK) { a._yanK.es.nokta = p.v.clone(); a._yanK.es.bak = p.b; return; } (a._ordYer ??= new THREE.Vector3()).copy(p.v); (a.emirNoktasi ??= new THREE.Vector3()).copy(p.v); if (this.akar && !a.hedefDusman) { /* yürürken hedef yerinin biraz önündedir: durup kalkmaz, sırası bozulmaz */ const u = 1.7, x = p.v.x - s * u, z = p.v.z - c * u; if (A.durulurMu(x, z)) a.emirNoktasi.set(x, p.v.y, z); } a.emirBakisi = p.b; });
  }
  guncelle(dt) {
    this.uyeler = this.uyeler.filter((a) => a.canli && a.durumKodu === 'gorevde' && (a.orduG === this || a._yanK?.es.orduG === this)); if (!this.uyeler.length) return false; this.sure += dt; this.sayac -= dt; const o = this.ordu.c.oyuncu;
    if (this.tur === 'takip') {
      const h = Math.hypot(o.hiz.x, o.hiz.z), y = h > 1 ? Math.atan2(-o.hiz.x, -o.hiz.z) : this.yaw, f = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); this.yaw += f * Math.min(1, dt * 1.5); const g = this.duzen === 'halka' || this.duzen === 'kama' ? 0.2 : 2.6; this.cipa.set(o.konum.x + Math.sin(this.yaw) * g, 0, o.konum.z + Math.cos(this.yaw) * g); if (this.sayac <= 0) { this.sayac = 0.35; this._yerles(); } for (const a of this.uyeler) a.orduHiz = kistir(0.55 + Math.hypot(a.emirNoktasi.x - a.konum.x, a.emirNoktasi.z - a.konum.z) * 0.16, 0.6, 1.75); return true;
    }
    const temas = this.uyeler.filter((a) => a.hedefDusman).length;
    if (!this.vardi) {
      const q = this.yol[this.i]; let geri = 0; for (const a of this.uyeler) if (a.emirNoktasi) { const y = this.akar && a._ordYer ? a._ordYer : a.emirNoktasi; geri += Math.min(20, Math.hypot(y.x - a.konum.x, y.z - a.konum.z)); } geri /= this.uyeler.length;
      /* önce düzen kurulur, sonra yola çıkılır */ if (!this.akar) { this.top = (this.top ?? 0) + dt; if (q && this.top < 0.1) this.yaw = Math.atan2(-(q.x - this.cipa.x), -(q.z - this.cipa.z)); if (geri < 1.5 || this.top > 9 || this.uyeler.length < 2 || this.tur === 'cekil') this.akar = true; else { if (this.sayac <= 0) { this.sayac = 0.5; this._yerles(); } for (const a of this.uyeler) a.orduHiz = 1.35; return true; } }
      let hiz = this.tur === 'cekil' || this.kosar ? 5 : this.tur === 'taarruz' ? 3.3 : 2.9; if (geri > 2.2) hiz *= kistir(1 - (geri - 2.2) / 5, 0.12, 1); if (temas && this.tur === 'taarruz') hiz *= temas > this.uyeler.length * 0.5 ? 0.3 : 0.6; else if (temas && this.tur !== 'cekil') hiz *= 0.55;
      if (!q) this.vardi = true; else { const dx = q.x - this.cipa.x, dz = q.z - this.cipa.z, u = Math.hypot(dx, dz); if (u < 0.7) this.i++; else { this.cipa.x += dx / u * Math.min(u, hiz * dt); this.cipa.z += dz / u * Math.min(u, hiz * dt); const y = Math.atan2(-dx, -dz), f = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); this.yaw += f * Math.min(1, dt * 1.8); } if (this.i >= this.yol.length) { this.vardi = true; this.akar = false; if (this.sonYaw !== null) this.yaw = this.sonYaw; this._yerles(); this.ordu.olaylar.vardi?.(this); } }
      if (this.sayac <= 0) { this.sayac = 0.16; this._yerles(); } { const s = -Math.sin(this.yaw), k = -Math.cos(this.yaw); for (const a of this.uyeler) { const Y = a._ordYer ?? a.emirNoktasi, ex = Y.x - a.konum.x, ez = Y.z - a.konum.z, il = ex * s + ez * k, m = Math.hypot(ex, ez); a.orduHiz = m > 6 ? 1.9 : kistir(hiz / 3 * (1 + il * 0.30) + Math.max(0, m - Math.abs(il)) * 0.12, 0.22, 1.9); } }
    } else {
      if (this.kuyruk.length) { const k = this.kuyruk.shift(); this.hedef = k.nokta.clone(); if (k.tur) this.tur = k.tur; if (k.duzen) this.duzen = k.duzen; this.sonYaw = k.yon ?? this.sonYaw; this._yol(); return true; }
      if (this.sayac <= 0) { this.sayac = 2; if (!this._son || this._son !== this.uyeler.length) { this._son = this.uyeler.length; this._yerles(); if (this.tur === 'savun') this._siperle(); } } for (const a of this.uyeler) a.orduHiz = 1.15;
      if (this.tesis) this._sabotaj(dt);
    }
    if (this.tur === 'ates') this._baski(dt); return true;
  }
  /** Mevzilenme: yakındaki kum torbası, duvar ve taşlar paylaşılır. */
  _siperle() { const al = new Set(); for (const a of this.uyeler) { let en = null, u = 15; for (const s of this.D.siperler) { if (al.has(s)) continue; const d = Math.hypot(s.konum.x - this.cipa.x, s.konum.z - this.cipa.z); if (d > 13) continue; const k = Math.hypot(s.konum.x - a.emirNoktasi.x, s.konum.z - a.emirNoktasi.z); if (k < u) { u = k; en = s; } } if (!en || u > 7) continue; al.add(en); const x = en.konum.x + Math.sin(this.yaw) * 0.95, z = en.konum.z + Math.cos(this.yaw) * 0.95; if (this.D.yolAgi.deger(x, z) < 2) { a.emirNoktasi.set(x, 0, z); a.emirBakisi = this.yaw + PI; } } }
  /** Baskı ateşi: gösterilen alana seri; içindeki düşman başını kaldıramaz. */
  _baski(dt) {
    if ((this.atesKalan = (this.atesKalan ?? 25) - dt) <= 0) { this.tur = 'savun'; this.ordu.olaylar.atesBitti?.(this); return; } const h = this.alan, c = this.ordu.c;
    for (const a of this.uyeler) {
      if (a.hedefDusman || a.tur.silah === 'yok' || a.sarjorDegistiriyor > 0) continue; const f = Math.atan2(h.x - a.konum.x, h.z - a.konum.z); a.emirBakisi = f; a.comelHedef = 0.5; a._bt = (a._bt ?? Math.random()) - dt; if (a._bt > 0) continue; a._bs = (a._bs ?? 0) - 1; if (a._bs <= 0) { a._bs = a.turAnahtari === 'makineli' ? 9 : 4; a._bt = rastgele(0.5, 1.2); } else a._bt = a.turAnahtari === 'makineli' ? 0.1 : 0.17;
      if (Math.abs(Math.atan2(Math.sin(f - a.yaw), Math.cos(f - a.yaw))) > 0.5) continue; const n = new THREE.Vector3(); a.namluNoktasi ? a.namluNoktasi.getWorldPosition(n) : n.copy(a.konum).setY(a.konum.y + 1.45); const p = new THREE.Vector3(h.x + isaretliRastgele(4.5), h.y + rastgele(0.2, 1.6), h.z + isaretliRastgele(4.5)), kes = !this.D.gorusAcikMi(n, p); a._geriTepme = 1; ses.atis('tufek', n); c.balistik.izEkle(n, p, 0.5); if (Math.random() < 0.4 && !kes) c.balistik.isabetEfekti(p.clone().setY(this.D.yukseklik(p.x, p.z)), new THREE.Vector3(0, 1, 0), 'toprak');
      for (const d of c.dalgalar.aktifDusmanlar) { const u = Math.hypot(d.konum.x - h.x, d.konum.z - h.z); if (u > 8.5) continue; d.bastirmaUygula?.(0.45, a.konum); if (!kes && Math.random() < 0.045) { const s = d.hasarAl(a.tur.hasar * rastgele(0.8, 1.2), 'govde', null, 'm416'); if (s?.oldurdu) c.dalgalar.oldurmeKaydet(d); } }
    }
  }
  _sabotaj(dt) { const t = this.tesis, c = this.ordu.c; if (t.can <= 0) { this.tesis = null; return; } const yakin = c.dalgalar.aktifDusmanlar.some((d) => Math.hypot(d.konum.x - t.konum.x, d.konum.z - t.konum.z) < 26); if (yakin || this.uyeler.length < 2) { this._sb = 0; return; } this._sb = (this._sb ?? 0) + dt; if (this._sb > 5 && !t.fitil) { t.fitil = 12; c.hud.birlikSesi?.(this.uyeler[0].ad, 'Patlayıcı kuruldu, geri çekiliyoruz!'); const g = new THREE.Vector3(t.konum.x + (this.merkez().x > t.konum.x ? 32 : -32), 0, t.konum.z + 30); this.tesis = null; this.hedef = g; this.tur = 'cekil'; this._yol(); } }
}

export class Ordu {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.harekatlar = []; this.olaylar = {}; this.duzen = 'kama'; this.aralik = 3.2; this.secili = new Set(mangaNolari()); /* telsizde tek tek seçilenler ve oyuncunun kurduğu takımlar */ this.kisiler = new Set(); this.takimlar = []; this.yalniz = false; }
  /* ---------------- mangalar ---------------- */
  mangalariSifirla(L = null) { const K = Array.isArray(L) && L.length ? L.slice(0, EN_COK_MANGA).map((m) => ({ no: m.no | 0, ad: String(m.ad ?? 'Manga').slice(0, 18), renk: MANGA_RENK[((m.no | 0) - 1) % 8] ?? '#8fc27a', sinir: m.sinir | 0 })).filter((m) => m.no > 0) : MANGA_ILK.map((m) => ({ ...m })); MANGALAR.splice(0, MANGALAR.length, ...K); this.secili = new Set(mangaNolari()); }
  mangaAdla(no, ad) { const m = mangaBul(no); ad = ad.trim().slice(0, 18); if (ad) m.ad = ad; this.uyeler(no).forEach((a) => { a._etiketDurumu = null; a._etiketiTazele(); }); }
  mangaEkle() { if (MANGALAR.length >= EN_COK_MANGA) return null; let no = 1; while (MANGALAR.some((m) => m.no === no)) no++; const m = { no, ad: `${no}. Manga`, renk: MANGA_RENK[no - 1], sinir: 0, bos: true }; MANGALAR.push(m); this.secili.add(no); return m; }
  mangaSil(no) { if (MANGALAR.length < 2) return false; const i = MANGALAR.findIndex((m) => m.no === no); if (i < 0) return false; const L = this.uyeler(no); MANGALAR.splice(i, 1); this.secili.delete(no); if (!this.secili.size) this.secili = new Set(mangaNolari()); for (const a of L) a.manga = 0; this.mangala(); return true; }
  /** Mangaya asker ekler ya da çıkarır; eksik en kalabalık mangadan, yakındakilerden gelir. */
  mangaBoyu(no, fark) {
    const m = mangaBul(no), U = this.uyeler(no); if (fark < 0) { const D = MANGALAR.filter((q) => q.no !== no).sort((a, b) => this.uyeler(a.no).length - this.uyeler(b.no).length)[0], a = U.at(-1); if (!D || !a) return false; a.manga = D.no; if (m.sinir && m.sinir > U.length - 1) m.sinir = Math.max(1, U.length - 1); return true; }
    const D = MANGALAR.filter((q) => q.no !== no).sort((a, b) => this.uyeler(b.no).length - this.uyeler(a.no).length)[0], L = D ? this.uyeler(D.no) : []; if (!L.length) return false; const k = U.length ? U[0].konum : this.c.oyuncu.konum; L.sort((a, b) => a.konum.distanceToSquared(k) - b.konum.distanceToSquared(k)); L[0].manga = no; delete m.bos; if (m.sinir && m.sinir < U.length + 1) m.sinir = U.length + 1; return true;
  }
  mangaSinir(no, n) { mangaBul(no).sinir = Math.max(0, n | 0); if (n > 0) { const U = this.uyeler(no); for (const a of U.slice(n)) a.manga = 0; this.mangala(); } }

  /** Kayıt: takımlar, mangalar ve diziliş tercihi. */
  durumuVer() { return { m: MANGALAR.map(({ no, ad, sinir }) => ({ no, ad, sinir })), t: this.takimlar.map((t) => ({ ad: t.ad, k: [...t.kisiler] })), d: this.duzen, a: this.aralik }; }
  durumuYukle(v) { this.mangalariSifirla(v?.m); this.kisiler.clear(); this.yalniz = false; this.takimlar = Array.isArray(v?.t) ? v.t.slice(0, 6).map((t) => ({ ad: String(t.ad ?? 'Takım').slice(0, 16), kisiler: Array.isArray(t.k) ? t.k.map(String) : [] })) : []; if (DUZENLER.some((d) => d.k === v?.d)) this.duzen = v.d; if (v?.a > 1 && v.a < 8) this.aralik = v.a; }
  get birlik() { return this.c.birlik; }
  /** Yeni gelenler en küçük mangaya; makineli ve nişancı ağır silaha. */
  mangala() {
    const S = Object.fromEntries(MANGALAR.map((m) => [m.no, 0])), L = this.birlik?.askerler ?? [], N = []; for (const a of L) { if (a.durumKodu === 'sehit') continue; if (a.manga && S[a.manga] !== undefined) S[a.manga]++; else N.push(a); }
    const yer = (m) => !m.sinir || S[m.no] < m.sinir, agir = MANGALAR.find((m) => m.no === 4);
    for (const a of N) { const M = MANGALAR.filter((m) => yer(m) && !m.bos && m !== agir), m = (a.turAnahtari === 'makineli' || a.turAnahtari === 'nisanci') && agir && yer(agir) ? agir : (M.length ? M : MANGALAR.filter(yer).length ? MANGALAR.filter(yer) : MANGALAR).sort((p, q) => S[p.no] - S[q.no])[0]; a.manga = m.no; S[m.no]++; if (a._etiketDurumu) { a._etiketDurumu = null; a._etiketiTazele(); } }
  }
  uygun(a) { return a.canli && a.durumKodu === 'gorevde' && !a.ceza && (!a._selamKalici || !!a._ict); }
  uyeler(no) { return (this.birlik?.askerler ?? []).filter((a) => a.manga === no && a.durumKodu !== 'sehit'); }
  yakindakiler(m = SES_MENZILI) { const o = this.c.oyuncu.konum; return (this.birlik?.askerler ?? []).filter((a) => this.uygun(a) && (this.yalniz && this.kisiler.size ? this.kisiler.has(a) : this.secili.has(a.manga)) && a.konum.distanceTo(o) < m); }
  mevcut(nolar) { return (this.birlik?.askerler ?? []).filter((a) => this.uygun(a) && nolar.includes(a.manga)); }

  /**
   * @param {Asker[]} L
   * @param {string} tur ORDU_EMIRLERI anahtarı
   * @param {{nokta, yon, duzen, aralik, kosar, kuyruk, tesis}} t
   */
  emir(L, tur, t = {}) {
    L = L.filter((a) => this.uygun(a)); if (!L.length) return null; const b = this.birlik;
    if (tur === 'ateskes' || tur === 'serbestates') { for (const a of L) { a.atesKes = tur === 'ateskes'; if (a.atesKes) a.hedefDusman = null; } return { uyeler: L }; }
    if (KOMUT.has(tur)) { const o = this.c.oyuncu.konum; for (const a of L) { if (a._selamAktif) a.selamiBoz(); this._komut(a, tur, t.sayi ?? 20, a._ict ? undefined : Math.atan2(o.x - a.konum.x, o.z - a.konum.z)); } return { uyeler: L }; }
    if (tur === 'selam') { const boz = L.every((a) => a.selamDuruyor); for (const a of L) { komutBirak(a); if (a._ict) { if (boz) { a.selamiBoz(); a._durus = { tur: 'hazirol' }; } else if (a._ictV) { a._durus = null; a.selamDur(true); } } else if (boz) a.selamiBoz(); else { this.birak(a); b.emirVer(a, 'selam'); } } return { uyeler: L }; }
    for (const a of L) { komutBirak(a); if (a._ict) { const I = a._ict; I.L = I.L.filter((q) => q !== a); a._ict = null; a._durus = null; a.selamiBoz(); } }
    if (tur === 'serbest') { for (const a of L) { this.birak(a); b.emriKaldir(a); } return { uyeler: L }; }
    if (tur === 'siginak') { /* her sığınağa en çok dokuz kişi; fazlası bir sonrakine */
      const say = {}; for (const a of b.askerler) if (a.emir === 'siginak' && !L.includes(a) && a._siginakNo) say[a._siginakNo] = (say[a._siginakNo] ?? 0) + 1;
      for (const a of L) { this.birak(a); b.emirVer(a, 'siginak', a.konum); const S = [1, 2, 3].map((n) => [n, siginakYolu(n)[0].distanceTo(a.konum)]).sort((p, q) => p[1] - q[1]), n = a.siginakIzni ? a._siginakNo : (S.find(([n]) => (say[n] ?? 0) < 9) ?? S[0])[0]; a._siginakNo = n; a._sgSira = say[n] = (say[n] ?? 0) + 1; a._sgSira--; } return { uyeler: L }; }
    if (tur === 'cekil' && !t.nokta) { const m = new THREE.Vector3(); for (const a of L) m.add(a.konum); m.multiplyScalar(1 / L.length); t = { ...t, kosar: true, nokta: new THREE.Vector3(kistir(m.x * 0.7, -60, 60), 0, m.z < -20 ? 14 : Math.max(38, m.z + 22)) }; }
    for (const a of L) { this.birak(a); a.selamiBoz(); a._takilmaNoktasi = null; a.savunma = null; a.dinleniyor = false; a._cagriBekliyor = false; a.bekleNoktasi = null; a.rotayiTemizle(); siperiBirak(a); a.emir = 'ordu'; a.gorev = 'ordu'; a.gorevSure = 0; if (tur === 'taarruz' || tur === 'ates') a.atesKes = false; }
    const g = new Harekat(this, L, { duzen: this.duzen, aralik: this.aralik, ...t, tur, nokta: tur === 'ates' ? null : t.nokta }); if (tur === 'ates') { g.alan = t.nokta.clone(); g.alan.y = this.D.zemin(g.alan.x, (t.nokta.y || 0) + 1, g.alan.z); g.uyeler.forEach((a) => { a.emirNoktasi = a.konum.clone(); }); g._yerles = () => {}; } for (const a of L) a.orduG = g; this.harekatlar.push(g); return g;
  }
  /** Birden çok manga aynı noktaya: yan yana dizilir, ağır silah arkada.
      Döner: [[askerler, {yan, ileri}]] */
  dagilim(L, yon, ayri = true) {
    const G = mangaNolari().map((n) => L.filter((a) => (a.manga ?? 1) === n)).filter((g) => g.length); if (!ayri || G.length < 2) return [[L, { yan: 0, ileri: 0 }]];
    const olc = G.map((g) => { const Y = duzenYerleri(this.duzen, g.length, this.aralik), X = Y.map((y) => y[0]), Z = Y.map((y) => y[1]); return { g: Math.max(...X) - Math.min(...X), arka: Math.min(...Z), m: g[0].manga }; }), on = G.map((_, i) => i).filter((i) => olc[i].m !== 4 || G.length === 1), bosluk = this.aralik * 1.8, top = on.reduce((t, i) => t + olc[i].g, 0) + bosluk * (on.length - 1); let x = -top / 2; const S = [];
    for (const i of on) { S.push([G[i], { yan: x + olc[i].g / 2, ileri: 0 }]); x += olc[i].g + bosluk; } G.forEach((g, i) => { if (!on.includes(i)) S.push([g, { yan: 0, ileri: Math.min(...on.map((j) => olc[j].arka)) - this.aralik * 2 }]); }); return S;
  }
  /** Emri mangalara bölerek verir. */
  topluEmir(L, tur, t = {}) {
    L = L.filter((a) => this.uygun(a)); if (!t.nokta || tur === 'ates' || tur === 'takip') return [this.emir(L, tur, t)]; const kay = (n, y, c) => new THREE.Vector3(n.x + Math.cos(y) * c.yan - Math.sin(y) * c.ileri, 0, n.z - Math.sin(y) * c.yan - Math.cos(y) * c.ileri);
    return this.dagilim(L, t.yon ?? 0, t.ayri !== false).map(([g, c], i) => this.emir(g, tur, { ...t, nokta: kay(t.nokta, t.yon ?? 0, c), kuyruk: (t.kuyruk ?? []).map((q) => ({ ...q, nokta: kay(q.nokta, q.yon ?? t.yon ?? 0, c) })), tesis: i ? null : t.tesis }));
  }
  /** Hazır ol, rahat, şınav: asker olduğu yerde emri yapar, asıl görevi unutulmaz. */
  _komut(a, tur, n, yon) {
    a._kd = { tur, n, bek: 0 }; const S = { tur, yon, t: 0 }; if (a._yanK || a.arac) { a._kd = null; return; } a.rotayiTemizle?.(); siperiBirak(a); a.comelHedef = 0;
    if (tur === 'sinav') S.sayildi = (k) => { const c = this.c; if (a === this._sayan && (k % 5 === 0 || k === n || n <= 10) && c.oyuncu.konum.distanceTo(a.konum) < 60) c.hud.birlikSesi?.(a.ad, `${k}!`); if (k < n || a._durus !== S) return; a._durus = { tur: 'hazirol', yon }; if (a._kd) a._kd = { tur: 'hazirol', bek: a._ict ? 0 : 7 }; a.yorgunluk = Math.min(100, (a.yorgunluk ?? 0) + Math.min(30, n * 0.3)); if (a === this._sayan) setTimeout(() => a.canli && c.hud.birlikSesi?.(a.ad, 'Sayı tamam paşam!'), 900); }; a._durus = S;
  }
  birak(a) { a.orduG = null; a.orduHiz = 1; }
  guncelle(dt) { if ((this._ms = (this._ms ?? 0) - dt) <= 0) { this._ms = 1; this.mangala(); const B = this.c.dalgalar?.aktifDusmanlar?.length || this.c.isgal?.surer; for (const a of this.birlik?.askerler ?? []) { const K = a._kd; if (K && (B || a.hedefDusman || (K.bek > 0 && --K.bek <= 0))) komutBirak(a); } } for (let i = this.harekatlar.length - 1; i >= 0; i--) if (!this.harekatlar[i].guncelle(dt)) this.harekatlar.splice(i, 1); }
  /** Emir verildiğini askerin ağzından duyur. */
  cevap(L, tur) { const a = L[(Math.random() * L.length) | 0]; if (!a) return; const S = { git: ['Anlaşıldı, ilerliyoruz!', 'Düzen al, yürü!'], taarruz: ['Taarruz! Bas!', 'Üzerlerine gidiyoruz!'], ates: ['Baskı ateşi başlıyor!', 'Gördüm, basıyorum!'], savun: ['Mevzi alıyoruz!', 'Burası bizde!'], takip: ['Arkandayız paşam!', 'Seninleyiz!'], cekil: ['Çekiliyoruz, ört!', 'Geri! Geri!'], selam: ['Emredersiniz paşam!', 'Sağ ol!'], hazirol: ['Emredersiniz paşam!'], rahat: ['Sağ ol!'], sinav: ['Emredersiniz paşam!', 'Başüstüne paşam!'], ateskes: ['Ateş kesildi.', 'Tetikten elini çek!'], serbestates: ['Ateş serbest!'], siginak: ['Sığınağa, çabuk!'], serbest: ['Görevimize dönüyoruz.'] }[tur] ?? ['Anlaşıldı!']; this.c.hud.birlikSesi?.(a.ad, S[(Math.random() * S.length) | 0]); }
}
