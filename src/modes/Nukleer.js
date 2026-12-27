/* ============================================================
   Nukleer.js — TUFAN'IN EMRİ

   Başlık ya parça parça toplanır (bkz. AtomGorevi) ya da
   generale "üretin" emri verilir. Hazırsa hedef seçilir, general
   bir kez sorar, "eminim" denince füze kalkar. Oyuncu kalkışı ve
   patlayışı sinema gibi izler ya da bulunduğu yerden canlı görür.

   Ardından serpinti gelir: rüzgârla yürür, dışarıda duranı
   hasta eder, oyun günleri boyunca yavaş yavaş zayıflar. Çare
   sığınaktır; koruyucu giysiyle kısa süre çıkılabilir.
   Hepsi oyunun kurgusudur; gerçek bir silahı anlatmaz.
   ============================================================ */
import * as THREE from 'three';
import { $, el, kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { MantarBulut } from '../entities/MantarBulut.js';
import { parca, tufanCiz, TUFAN } from '../entities/FuzeModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UST = V(0, 1, 0);
export const YARICAP = 95, SARSINTI = 210, URETIM_FIYAT = 40000, URETIM_SURE = 240;
export const NUKLEER_HEDEFLER = [
  { k: 'drenova', ad: 'Drenova, Volkarya\'nın başkenti', not: 'Saray ve mareşallik', x: 0, z: -520 }, { k: 'kisla', ad: 'Volkarya kışlası ve cephaneliği', not: 'Ordusunun belkemiği', x: -165, z: -575 }, { k: 'us', ad: 'Volkarya hava üssü', not: 'Uçakları ve yakıtı', x: 150, z: -580 }, { k: 'gecit', ad: 'Geçidin ağzı', not: 'Yığınak yaptıkları vadi', x: 0, z: -190 }, { k: 'hat', ad: 'Kendi hattımız', not: 'Topraklarımıza giren düşmanı temizler', x: 0, z: 20, bizim: true }, { k: 'kasaba', ad: 'Közlüpınar kasabası', not: 'İşgal altındaysa son çare', x: 0, z: 215, bizim: true }
];

const c_isit = (c) => setTimeout(() => c.kayip?.isit(), 900);

/* ---------------- serpinti ---------------- */
/** Oyun dakikası: dört günde biter, her 1,3 günde üçte birine iner. */
const OMUR = 5760, YARI = 1870;
export class Serpinti {
  constructor(c) { this.c = c; this.L = []; this.kutu = el('div', { id: 'radyasyon' }, el('i'), this.y = el('b'), this.s = el('span')); $('#hud').append(this.kutu); this.perde = el('div', { id: 'radyasyon-perde' }); document.body.append(this.perde); }
  get etkin() { return this.L.length > 0; }
  ekle(x, z) { this.L.push({ x, z, R: 110, guc: 1, t: 0 }); const a = rastgele(0, 6.28); this.ruz = [Math.sin(a) * 0.5, 0.22 + Math.abs(Math.cos(a)) * 0.35]; }
  _gucu(t) { return Math.exp(-t / YARI) * kistir((OMUR - t) / 1000, 0, 1); }
  _yayilma(x, z, b) { const u = Math.hypot(x - b.x, z - b.z) / b.R; return Math.exp(-u * u * 0.9); }
  doz(x, z) { let d = 0; for (const b of this.L) d += b.guc * this._yayilma(x, z, b); return d; }
  tehlikeli(p, esik = 0.05) { return this.L.length > 0 && this.doz(p.x, p.z) > esik; }
  /** Bulunulan yerin koruması: 0 tam korunur. */
  gecirgen(p, arac, giysi = false) { const D = this.c.dunya; if (D.siginaktaMi(p.x, p.y, p.z)) return 0; const k = giysi ? 0.06 : 1; if (arac) return 0.35 * k; const o = D._icZemin?.(p.x, p.y + 0.4, p.z); return (o && !o.acik && !o.basamak ? 0.4 : 1) * k; }
  /** Orası kaç oyun dakikası sonra temizlenir? */
  temizlenme(p, esik = 0.05) { if (!this.L.length) return 0; const F = this.L.map((b) => [b.t, this._yayilma(p.x, p.z, { ...b, R: Math.max(b.R, 300) })]); for (let t = 0; t < OMUR; t += 30) if (F.reduce((a, [s, k]) => a + this._gucu(s + t) * k, 0) <= esik) return t; return OMUR; }
  static sureYaz(dk) { const g = Math.floor(dk / 1440), s = Math.max(1, Math.round((dk % 1440) / 60)); return g ? `${g} gün${s > 1 && s < 24 ? ` ${s} saat` : ''}` : `${s} saat`; }
  ilerlet() { /* saat kendisi ilerler: uyku ve oyunlar zamanı geçirince serpinti de geçer */ }
  guncelle(dt) {
    const c = this.c; if (!this.L.length) { if (this._acik) { this._acik = this._otoH = this._otoA = false; this._an = null; this.kutu.classList.remove('acik'); this.perde.style.opacity = 0; } return; }
    const Z = c.dunya.zaman, an = Z.gun * 1440 + Z.saat * 60, dk = this._an == null ? 0 : kistir(an - this._an, 0, 2880); this._an = an;
    for (const b of [...this.L]) { const suz = Math.max(0, Math.min(dk, 126 - b.t)) / 0.3; b.t += dk; b.R = 110 + 230 * (1 - Math.exp(-b.t / 21)); b.guc = this._gucu(b.t); b.x += this.ruz[0] * suz; b.z += this.ruz[1] * suz; if (b.t >= OMUR) this.L.splice(this.L.indexOf(b), 1); }
    if (!this.L.length) { c.hud.bildirim('RADYASYON DAĞILDI', 'Dışarı çıkmak güvenli', 'basari', 7000, 'rad'); for (const [k, f] of [['halk', 'halkCik'], ['asker', 'askerCik']]) if (c.siginma?.[k] === 'iceride') c.hud.birlikSesi?.('Telsiz', k === 'halk' ? 'Halk sığınakta emrinizi bekliyor komutanım.' : 'Birlik sığınakta, çık emrini bekliyor.'), void f; return; }
    const o = c.oyuncu, d = this.doz(o.konum.x, o.konum.z), g = this.gecirgen(o.konum, c.filo?.binili || c.pilot?.binili), giysi = o.tulum > 0, e = d * g * (giysi && g > 0 ? 0.06 : 1); if (giysi && d * g > 0.05) { o.tulum -= dt / 900 * kistir(d * 2.5, 0.5, 1.6); if (o.tulum <= 0) { o.tulum = 0; c._filtreBitti = c.zaman; c.tulumCikar?.('Filtre doldu, giysi artık korumuyor.'); } } this._acik = true; this.kutu.classList.toggle('acik', d > 0.04 || g === 0); this.kutu.classList.toggle('kotu', e > 0.08); if ((this._y = (this._y ?? 0) - dt) <= 0) { this._y = 0.5; const k = this.temizlenme(o.konum); this.y.textContent = g === 0 ? 'Korunuyorsun' : giysi ? `Giysi koruyor, filtre %${Math.ceil(o.tulum * 100)}` : e > 0.45 ? 'Radyasyon çok yüksek' : e > 0.18 ? 'Radyasyon yüksek' : e > 0.05 ? 'Radyasyon var' : 'Radyasyon düşük'; this.s.textContent = g === 0 ? (k ? `Dışarısı yaklaşık ${Serpinti.sureYaz(k)} sonra temiz` : 'Dışarısı temiz') : giysi || e > 0.05 ? `Buranın temizlenmesi ${Serpinti.sureYaz(k)} sürer` : ''; }
    this.perde.style.opacity = kistir(e * 0.9, 0, 0.55); if (e > 0.02 && Math.random() < dt * (4 + e * 42)) ses._kisa?.(null, 3200 + Math.random() * 900, 6, 0.012, 0.05 + e * 0.12, 1, 'bandpass');
    if (e > 0.05 && o.can > 0) { this._b = (this._b ?? 0) + e * dt * 3.4; if (this._b > 2) { o.hasarAl(this._b, null, 'radyasyon'); this._b = 0; } }
    /* kül */ if (d * g > 0.05 && g === 1) for (let i = 0; i < 2; i++) if (Math.random() < d * 1.4) c.balistik.parcacikEkle({ konum: V(o.konum.x + isaretliRastgele(14), o.konum.y + rastgele(3, 8), o.konum.z + isaretliRastgele(14)), hiz: V(0.5, -0.7, 0.2), renk: new THREE.Color(0x8d8a82), boyut: rastgele(0.03, 0.09), sure: 6, yercekimi: 0, surukleme: 0.2 });
    if ((this._c = (this._c ?? 2) - dt) > 0) return; this._c = 2; const G = c.siginma;
    /* bulut yaklaşınca kimse emir beklemez */ if (G && this.doz(0, 215) > 0.1 && G.halk === 'yok' && !this._otoH) { this._otoH = true; if (!c.isgal?.kapali) G.halkGir(); } if (G && this.doz(0, 45) > 0.1 && G.asker === 'yok' && !this._otoA) { this._otoA = true; G.askerGir(); }
    /* zehirli havada kimse baskına çıkmaz */ const Dl = c.dalgalar; if (this.doz(0, -60) > 0.1 && Dl.dalgaDurumu === 'ara') Dl.araSuresi = Math.max(Dl.araSuresi, 14);
    /* dışarıda kalanların hesabı: modes/Kayiplar.js */
  }
  durumuVer() { return this.L.map((b) => [Math.round(b.x), Math.round(b.z), Math.round(b.t)]); }
  durumuYukle(k) { this.L.length = 0; this._an = null; this._otoH = this._otoA = true; for (const [x, z, t] of k ?? []) { this.ekle(x, z); this.L.at(-1).t = t; this.L.at(-1).guc = this._gucu(t); } }
}

export class Nukleer {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.A = this.D.atom; this.serpinti = new Serpinti(cephe); this.bulut = new MantarBulut(this.D.kok); this.uretim = 0; this.stok = 0; this.atilan = 0; this.is = null; this.kam = null; this.ani = [];
    this.fuze = new THREE.Group(); this.fuze.add(parca((K) => tufanCiz(K), { ad: 'tufan-ucan' })); const b = parca((K) => tufanCiz(K, true), { ad: 'tufan-bas' }); b.position.y = TUFAN.govde; this.fuze.add(b); this.fuze.visible = false; this.fuze.traverse((n) => { n.frustumCulled = false; n.raycast = () => {}; }); this.D.kok.add(this.fuze);
    this.isik = new THREE.Vector3(); this.flas = el('div', { id: 'nukleer-flas' }); document.body.append(this.flas); this.yazi = el('div', { id: 'nukleer-yazi' }, this.yaziB = el('b'), this.yaziS = el('span')); document.body.append(this.yazi);
  }
  get gorev() { return this.c.atomGorevi; }
  get hazir() { return !this.is && (this.gorev.asama === 2 || this.stok > 0); }
  get durum() { return this.is ? 'Füze havada' : this.hazir ? 'Rampada hazır' : this.uretim > 0 ? `Başlık yapılıyor, ${Math.ceil(this.uretim)} sn` : 'Başlık yok'; }

  /** Generale "başlığı hazırlayın" emri. */
  uret() { if (this.hazir) return 'Başlık zaten rampada.'; if (this.uretim > 0) return 'Zaten üzerinde çalışıyorlar.'; const kl = this.c.kuvvet?.engel('tufan'); if (kl) return kl; if (!oyun.paraHarca(URETIM_FIYAT)) return 'Kasada bu iş için yeterli para yok.'; this.uretim = URETIM_SURE; ses.arayuz('satin'); this.c.hud.bildirim('TUFAN İÇİN EMİR VERİLDİ', 'Atom merkezi başlığı hazırlıyor', 'uyari', 5200, 'atom'); return null; }
  /** Hedef çevresinde kim var? Onay ekranı yazar. */
  tahmin(x, z) {
    const c = this.c, ic = (k, r) => Math.hypot(k.x - x, k.z - z) < r, as = (c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi && ic(a.konum, YARICAP) && !a.gizli && !a.siginakIzni).length, sv = (c.halk?.siviller ?? []).filter((s) => !s.volk && s.konum && ic(s.konum, YARICAP) && s.tahliye?.asama !== 'icerde' && !s.gorevli).length, o = c.oyuncu, sen = ic(o.konum, YARICAP) && !this.D.siginaktaMi(o.konum.x, o.konum.y, o.konum.z);
    const du = c.dalgalar.aktifDusmanlar.filter((d) => d.canli && ic(d.konum, YARICAP)).length, vs = Math.abs(x) < 190 && z < -340 && z > -700; return { as, sv, sen, du, vs };
  }
  ates(x, z, { canli = false } = {}) {
    if (!this.hazir) return 'Rampada başlık yok.'; if (Math.abs(x - this.A.rampaKonum.x) < 70 && Math.abs(z - this.A.rampaKonum.z) < 70) return 'Orası kendi rampamız.'; if (this.stok > 0) this.stok--; else { this.gorev.asama = 3; }
    const r = this.A.rampaKonum, h = V(x, this.D.yukseklik(x, z), z); this.is = { asama: 'sayim', t: 0, h, P: V(r.x, r.y + 0.55, r.z), canli, once: 0 }; this.atilan++; this.fuze.position.copy(this.is.P); this.fuze.quaternion.identity(); this.fuze.visible = true; this.A.tufan.visible = this.A.baslik.visible = false; ses.siren?.(r, 14);
    if (!canli) this._kamAc(); else this.c.hud.bildirim('TUFAN KALKIYOR', 'Başını kaldır, batıya bak. Sonra sığınağa gir.', 'tehlike', 7000, 'tufan'); this.c.devlet?.nukleerAtildi?.(h); this.genelS ??= 24; c_isit(this.c); /* kendi toprağımıza yakın düşecekse siren kalkışta çalar */ if (z > -300) this.ani.push({ s: 2.5, f: () => { const G = this.c.siginma, S = this.serpinti; if (G.halk === 'yok' && !this.c.isgal?.kapali) G.halkGir(); if (G.asker === 'yok') G.askerGir(); S._otoH = S._otoA = true; } }); return null;
  }

  /* ---------------- görüntü ---------------- */
  _kamAc() { const c = this.c; this.kam = { t: 0 }; (this._gok ??= V()).copy(this.D.gokyuzu.nesne.position); c.hud.goster(false); c.motor.silahGizle = true; c._fuzeIzle = c.girdi.sustur = true; this._uzakAc(); }
  _uzakAc() { const k = this.c.motor.kamera; if (this._far) return; this._far = k.far; k.far = Math.max(k.far, 2600); k.updateProjectionMatrix(); }
  _uzakKapa() { const k = this.c.motor.kamera; if (!this._far) return; k.far = this._far; this._far = 0; k.updateProjectionMatrix(); }
  izlemeBitir() { if (!this.kam) return; const c = this.c; this.kam = null; this.D.gokyuzu.nesne.position.copy(this._gok); this.D._bolgeSayac = 0; c._fuzeIzle = c.girdi.sustur = false; c.motor.silahGizle = false; this.yazi.classList.remove('acik'); if (c.aktif && !c.bitti) c.hud.goster(true); c.fuzeler.izlemeBitti?.(); }
  _yaz(b, s = '') { this.yaziB.textContent = b; this.yaziS.textContent = s; this.yazi.classList.add('acik'); }
  kameraUygula(dt) {
    const K = this.kam, S = this.is; if (!K) return; const k = this.D.motor.kamera; K.t += dt; const P = this.fuze.position, Y = (x, z) => this.D.yukseklik(x, z), sars = (g) => { k.position.x += isaretliRastgele(g); k.position.y += isaretliRastgele(g); k.position.z += isaretliRastgele(g); };
    if (S && (S.asama === 'sayim' || (S.asama === 'ucus' && S.t < 5.2))) { const u = S.asama === 'sayim' ? S.t : 4.2 + S.t, a = 0.7 + u * 0.05, d = 27 + (S.asama === 'ucus' ? S.t * S.t * 0.5 : 0); k.position.set(S.P.x + Math.sin(a) * d, S.P.y + 1.6 + u * 0.12, S.P.z + Math.cos(a) * d); k.lookAt(P.x, P.y + 6, P.z); if (S.asama === 'ucus') sars(0.14 * Math.max(0, 1 - S.t / 5)); }
    else if (S && S.asama === 'ucus' && S.t < S.T - 3.4) { /* füzenin yanından, dünya altta */ const y = S.yon, yan = V(y.z, 0, -y.x).normalize(); k.position.copy(P).addScaledVector(yan, 24).add(V(0, 7, 0)).addScaledVector(y, -20); k.lookAt(P.x + y.x * 12, P.y + 5 + y.y * 12, P.z + y.z * 12); sars(0.03); }
    else { const h = K.h ??= (S?.h ?? this.sonH).clone(), a = K.a ??= Math.atan2(-h.x, 40 - h.z) + 0.5, d = 215 + (K.p = (K.p ?? 0) + dt) * 5; k.position.set(h.x + Math.sin(a + K.p * 0.012) * d, 0, h.z + Math.cos(a + K.p * 0.012) * d); k.position.y = Math.max(Y(k.position.x, k.position.z) + 14, 44); k.lookAt(h.x, h.y + Math.min(104, 24 + Math.max(0, this.bulut.t) * 8), h.z); const s = this.sars ?? 0; if (s > 0) sars(s * 1.5); if (this.bulut.t > 15) { this.izlemeBitir(); return; } }
    this.D.motor.kamera.updateMatrixWorld(true); this.D.gokyuzu.nesne.position.copy(k.position); this.D._bolgeSayac = 0; this.D._bolgeleriSec(0, k.position);
  }

  /* ---------------- akış ---------------- */
  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe') return; this.serpinti.guncelle(dt); this._general(dt); this.bulut.guncelle(dt, this.D.zaman); this.sars = Math.max(0, (this.sars ?? 0) - dt * 0.3); if (!this.bulut.etkin && !this.is && this._far && !this.kam) this._uzakKapa();
    for (const q of [...this.ani]) if ((q.s -= dt) <= 0) { this.ani.splice(this.ani.indexOf(q), 1); q.f(); }
    if (this.uretim > 0 && (this.uretim -= dt * (HILE.fuzeSinirsiz ? 20 : 1)) <= 0) { this.uretim = 0; this.stok++; this.A.tufan.visible = true; this.A.baslik.visible = true; this.A.baslik.position.copy(this.A.baslikYeri); c.hud.bildirim('TUFAN RAMPADA', 'Emrinizi bekliyor', 'uyari', 7000, 'atom'); c._oturumKaydet?.(); }
    const S = this.is; if (!S) return; S.t += dt; const D = c.fuzeler.duman, P = this.fuze.position;
    if (S.asama === 'sayim') { const n = 5 - Math.floor(S.t); if (n !== S.n) { S.n = n; if (this.kam) this._yaz(n > 0 ? String(n) : 'ATEŞ', n > 0 ? 'TUFAN' : ''); ses.arayuz(n > 0 ? 'gez' : 'sec'); } if (S.t > 3.2) for (let i = 0; i < 4; i++) D.ekle(S.P.x + isaretliRastgele(1.6), S.P.y - 0.6, S.P.z + isaretliRastgele(1.6), isaretliRastgele(16), rastgele(0.5, 3), isaretliRastgele(16), rastgele(3, 6), rastgele(3, 6), 0.48); if (S.t >= 5) { S.asama = 'ucus'; S.t = 0; this._yol(S); S.ses = ses.fuzeKalkis?.(S.P, 1.8); this.yazi.classList.remove('acik'); const u = c.oyuncu.konum.distanceTo(S.P); if (!this.kam) c.oyuncu.sarsintiEkle(kistir(1.6 - u / 260, 0.15, 1.5)); if (!this.kam) this._uzakAc(); } return; }
    if (S.asama !== 'ucus') return; const t = kistir(S.t / S.T, 0, 1), q = S.f(t ** 1.7), d = q.clone().sub(P), m = d.length(); if (m > 1e-4) { S.yon = d.divideScalar(m); this.fuze.quaternion.setFromUnitVectors(UST, S.yon); } P.copy(q); S.ses?.(P, 1.6);
    const y = S.yon ?? UST; if (t < 0.62) for (let i = 0; i < 5; i++) { const a = P.clone().addScaledVector(y, -1 - i * m * 0.2); D.ekle(a.x + isaretliRastgele(0.8), a.y, a.z + isaretliRastgele(0.8), -y.x * 9 + isaretliRastgele(2), -y.y * 9, -y.z * 9 + isaretliRastgele(2), rastgele(5, 9), rastgele(7, 12), 0.5); D.ekle(a.x, a.y, a.z, -y.x * 30, -y.y * 30, -y.z * 30, rastgele(4, 8), 0.16, 1); }
    if (S.t < 4) for (let i = 0; i < 3; i++) D.ekle(S.P.x + isaretliRastgele(3), S.P.y - 0.5, S.P.z + isaretliRastgele(3), isaretliRastgele(24), rastgele(0.5, 4), isaretliRastgele(24), rastgele(6, 11), rastgele(5, 9), 0.5);
    if (t >= 1) { this.fuze.visible = false; S.ses?.(); this.is = null; this.sonH = S.h; this._patla(S.h); }
  }
  _yol(S) { const a = S.P, b = S.h, u = Math.hypot(b.x - a.x, b.z - a.z), H = kistir(u * 0.72, 230, 520), k1 = V(a.x, a.y + H * 1.05, a.z), k2 = V(b.x + (a.x - b.x) * 0.10, b.y + H * 1.2, b.z + (a.z - b.z) * 0.10); S.T = 9 + u / 110; S.f = (t) => { const q = 1 - t; return V().addScaledVector(a, q * q * q).addScaledVector(k1, 3 * q * q * t).addScaledVector(k2, 3 * q * t * t).addScaledVector(b, t * t * t); }; }

  _patla(h) {
    const c = this.c, D = this.D, o = c.oyuncu, G = h.clone().setY(h.y + 2), uo = o.konum.distanceTo(h), sig = D.siginaktaMi(o.konum.x, o.konum.y, o.konum.z), ic = (p, r) => Math.hypot(p.x - h.x, p.z - h.z) < r; this.bulut.baslat(h); this._uzakAc(); this.sars = 1;
    const f = this.flas, gor = this.kam || (!sig && uo < 1400); f.style.transition = 'none'; f.style.opacity = gor ? 1 : 0.15; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = `opacity ${gor ? 3.4 : 1.2}s ease-out`; f.style.opacity = 0; }));
    /* ses ve sarsıntı ışıktan sonra gelir */ const gec = this.kam ? 0.9 : kistir(uo / 240, 0.05, 4.5); for (let i = 0; i < 4; i++) this.ani.push({ s: gec + i * 0.55, f: () => { ses.patlama?.(this.kam ? null : h.clone().lerp(o.konum, 0.72), 3.2 - i * 0.6); if (!this.kam) o.sarsintiEkle(kistir(2.4 - uo / 420 - i * 0.4, 0.25, 2) * (sig ? 0.45 : 1)); } });
    let olen = 0; for (const d of [...c.dalgalar.aktifDusmanlar]) if (d.canli && ic(d.konum, SARSINTI)) { const yer = d.konum.clone(), yaw = d.yaw; const u = Math.hypot(d.konum.x - h.x, d.konum.z - h.z), r = d.hasarAl(u < YARICAP ? 1e5 : 420 * (1 - (u - YARICAP) / (SARSINTI - YARICAP)), 'govde', V(d.konum.x - h.x, 20, d.konum.z - h.z).normalize()); if (r?.oldurdu) { olen++; c._dusmanOldu?.(d, 'tufan', false); d.konum.copy(yer); c.kayip.oldur(d, { yanik: u < YARICAP * 1.3 ? 1 : 0, hemen: true, iz: u > 34, yaw }); } } for (const d of [...(c.isgal?.birlik ?? [])]) if (d.canli && ic(d.konum, YARICAP)) d.hasarAl?.(1e5, 'govde', UST);
    let as = 0; for (const a of [...(c.birlik?.askerler ?? [])]) if (a.canli && a.durumKodu === 'gorevde' && !a.gizli && !a.siginakIzni && ic(a.konum, SARSINTI)) { const u = Math.hypot(a.konum.x - h.x, a.konum.z - h.z); if (u < YARICAP) { if (c.kayip.oldur(a, { yanik: 1, hemen: true, iz: u > 34 })) as++; } else a._vuran?.(70 * (1 - (u - YARICAP) / (SARSINTI - YARICAP)), G, 'patlama'); }
    let sv = 0; for (const s of [...(c.halk?.siviller ?? [])]) if (!s.durumKodu && !s.volk && s.tahliye?.asama !== 'icerde' && !s.gorevli && s.konum && ic(s.konum, YARICAP * 1.3)) { sv++; const u = Math.hypot(s.konum.x - h.x, s.konum.z - h.z); if (u < YARICAP) c.kayip.oldur(s, { yanik: 1, hemen: true, iz: u > 34 }); else if (!s.resmi && !s.uzman) s.yaralan?.(G); } for (const w of this.D.hayvanlar?.hayvanlar ?? []) if (!w.olu && !w.tahliye?.vardi && ic(w.konum, YARICAP)) c.kayip.hayvanOldur(w, true);
    if (!sig && uo < SARSINTI) o.hasarAl(uo < YARICAP ? 9999 : 120 * (1 - (uo - YARICAP) / (SARSINTI - YARICAP)), G, 'nukleer');
    /* yapılar birkaç karede, dıştan içe değil içten dışa */ const Y = (c.yikim?.liste ?? []).filter((b) => !b.yikik && ic(b, YARICAP * 1.15)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z)); Y.forEach((b, i) => this.ani.push({ s: 0.5 + i * 0.09, f: () => { if (!b.yikik) c.yikim.yik(b, G, { sessiz: i % 5 > 0 }); } })); for (const a of [...(c.filo?.liste ?? [])]) if (a.canli && ic(a.p, YARICAP)) a.hasarAl(1e5, 'patlama');
    const M = c.maresal; if (h.z < -300) { for (const t of M.u.tesisler) if (t.enCan && Math.hypot(t.konum.x - h.x, t.konum.z - h.z) < YARICAP) M.tesisVur(t, 1e6); M.vurus(h, YARICAP, 1e5); M.er = Math.max(8, M.er * 0.35); M.muhimmat *= 0.4; M.moral = 10; } else if (h.z < -100) { M.er = Math.max(20, M.er - 40); M.moral = Math.max(10, M.moral - 35); }
    this.serpinti.ekle(h.x, h.z); this.ani.push({ s: 3.2, f: () => c.enkaz.savur(h) }); this.ani.push({ s: 5.5, f: () => { c.hud.bildirim('TUFAN DÜŞTÜ', `${olen ? olen + ' düşman yok oldu' : 'Bölge yerle bir'}${as ? ` · ${as} askerimizi kaybettik` : ''}${sv ? ` · ${sv} vatandaşımızı kaybettik ya da yaralandı` : ''}`, as || sv ? 'tehlike' : 'basari', 8000, 'tufan'); if (!D.siginaktaMi(o.konum.x, o.konum.y, o.konum.z)) c.hud.altyazi('Serpinti geliyor, günlerce kalır. Sığınağa gir.', 5200); } }); c.devlet?.nukleerPatladi?.(h, { olen, as, sv }); c._oturumKaydet?.();
  }

  /* ---------------- general sığınağa iner ---------------- */
  _general(dt) {
    const K = this.c.komutan, A = this.c.siginma?.A, o = this.c.oyuncu.konum; if (!K || !A?.generalYeri) return; const uzak = (p) => this.kam || o.distanceTo(p) > 26 || (o.y < p.y - 3) || (o.y > p.y + 3);
    if (!K.siginakta) { if (this.genelS == null) return; if ((this.genelS -= dt) > 0 || !uzak(K.konum)) return; const yak = !this.kam && o.distanceTo(A.generalYeri) < 32 && Math.abs(o.y - A.generalYeri.y) < 3; if (yak && !A.kapi.acik && !A.kapi.kirik) A.kapi.degistir(); K.tasi(A.generalYeri, A.b.aci - Math.PI / 2, yak ? A.esik.clone() : null); this.genelS = null; this._gd = 0; if (!this.kam) this.c.hud.birlikSesi?.('General', 'Kışlanın sığınağına indim Başkanım, harekât odasındayım.'); }
    else if ((this._gd = (this._gd ?? 0) + dt) > 200 && !this.is && !this.serpinti.tehlikeli(K.evi, 0.05) && this.genelS == null && uzak(K.konum) && uzak(K.evi)) K.tasi(null);
  }

  durumuVer() { return { g: this.c.komutan?.siginakta ? 1 : this.genelS != null ? 1 : 0, s: this.stok, u: Math.round(this.uretim), a: this.atilan, r: this.serpinti.durumuVer() }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; this.stok = k.s ?? 0; this.uretim = k.u ?? 0; this.atilan = k.a ?? 0; this.serpinti.durumuYukle(k.r); this._rampaYaz(); if (k.g && this.c.siginma?.A?.generalYeri) this.c.komutan?.tasi(this.c.siginma.A.generalYeri, this.c.siginma.A.b.aci - Math.PI / 2); }
  _rampaYaz() { const v = this.stok > 0; if (this.gorev.asama === 3) { this.A.tufan.visible = this.A.baslik.visible = v; if (v) this.A.baslik.position.copy(this.A.baslikYeri); } else { this.A.tufan.visible = true; this.A.baslik.visible = true; if (v) this.A.baslik.position.copy(this.A.baslikYeri); } }
  sifirla() { this.izlemeBitir(); this.is = null; this.ani.length = 0; this.fuze.visible = false; this.serpinti.L.length = 0; this.serpinti._an = null; this.genelS = null; this.c.komutan?.siginakta && this.c.komutan.tasi(null); this.bulut.t = -1; this.bulut.kok.visible = false; this.stok = this.uretim = 0; this._uzakKapa(); this._rampaYaz(); }
}
void rastgeleSec;
