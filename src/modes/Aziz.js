/* ============================================================
   Aziz.js — AZİZ: UÇAKTAN PARAŞÜTLE BIRAKILAN NÜKLEER BOMBA

   Atom merkezinin montaj salonunda yapılır, parçaları içeriden ya
   da Kasraq'tan gelir. Yüklenince F-16'nın karnına asılır; onu
   kendimiz uçurup kendimiz bırakırız (6. yük). Bırakınca kısa bir
   an düşer, paraşütü açılır, süzülerek iner. Altmış saniye sonra
   neredeyse orada patlar: o süre bizim kaçış süremizdir.

   Uçak bombayla havalanınca karşı taraf önleyici kaldırır; bu
   yüzden koruma uçağı almak gerekir (entities/Eskort.js).
   Oyun eşyasıdır: içi, yapımı, çalışması gösterilmez.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { el, isaretliRastgele, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { malzemeler, yaziEkle } from '../entities/HavaAraclari.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, SURE = 60, FIYAT = 60000, YAPIM = 180, ASKI = V(-0.35, -1.42, 0);

/** Bomba gövdesi: burun +X. */
export function azizYap() {
  const g = new THREE.Group(), k = new Kurucu(), M = malzemeler(), G = 0x4f5a45, K = 0x22261f; g.name = 'aziz';
  k.torna([[0.001, 1.72], [0.10, 1.68], [0.20, 1.55], [0.29, 1.30], [0.345, 0.95], [0.36, 0.55], [0.36, -0.85], [0.345, -1.10], [0.30, -1.35], [0.26, -1.55], [0.001, -1.56]], 0, 0, 0, 'boya', G, { rz: -PI / 2, s: 36 });
  for (const x of [1.05, 0.50, -0.20, -0.86]) k.simit(0.362, 0.007, x, 0, 0, 'metal', 0x2e342a, { ry: PI / 2, s: 40, k: 6 }); k.silindir(0.364, 0.364, 0.10, 0.80, 0, 0, 'boya', 0xd1a21e, { rz: PI / 2, s: 36 }); k.silindir(0.364, 0.364, 0.05, 0.68, 0, 0, 'boya', 0xa8261c, { rz: PI / 2, s: 36 });
  for (let i = 0; i < 4; i++) { k.it(0, 0, 0, 0, i * PI / 2 + PI / 4); k.kanat({ o: [-0.80, 0.33, 0], c: 0.82, t: 0.05, n: [0, 0, 1] }, { o: [-1.18, 0.74, 0], c: 0.46, t: 0.022, n: [0, 0, 1] }, 'boya', G); k.kutu(0.40, 0.020, 0.020, -1.38, 0.745, 0, 'metal', K); k.cek(); }
  for (const x of [0.34, -0.42]) { k.kutu(0.10, 0.05, 0.07, x, 0.375, 0, 'metal', 0x8b8e88); k.simit(0.034, 0.010, x, 0.425, 0, 'metal', 0xb3b6ae, { s: 14, k: 6 }); } k.silindir(0.265, 0.265, 0.14, -1.60, 0, 0, 'mat', 0x8d8258, { rz: PI / 2, s: 28 }); for (let i = 0; i < 6; i++) k.kutu(0.15, 0.035, 0.012, -1.60, Math.sin(i * PI / 3) * 0.268, Math.cos(i * PI / 3) * 0.268, 'mat', 0x5c5539, { rx: -i * PI / 3 });
  k.kutu(0.24, 0.16, 0.012, 0.12, 0.05, 0.360, 'metal', 0x737970); for (let i = 0; i < 4; i++) k.silindir(0.007, 0.007, 0.012, 0.02 + (i % 2) * 0.20, 0.115 - (i >> 1) * 0.13, 0.366, 'metal', 0xb3b6ae, { rx: PI / 2, s: 8 }); k.bitir(g, M, { ad: 'aziz' });
  for (const s of [-1, 1]) yaziEkle(g, 'AZİZ', '#e6dfc4', 0.62, 0.20, -0.18, -0.06, s * 0.372, s > 0 ? 0 : PI); return g;
}
/** Dilimli büyük paraşüt; açılma 0..1 */
function parasutYap() {
  const g = new THREE.Group(), n = 20, geo = new THREE.SphereGeometry(4.2, 60, 12, 0, PI * 2, 0, 1.15), P = geo.attributes.position, C = new Float32Array(P.count * 3), a = new THREE.Color(0xd9d5c4), b = new THREE.Color(0xc2632a), c = new THREE.Color(); for (let i = 0; i < P.count; i++) { const q = Math.atan2(P.getZ(i), P.getX(i)), d = Math.abs(Math.sin(q * n / 2)); P.setY(i, P.getY(i) + d * 0.16); c.copy(Math.floor((q + PI) / (PI * 2) * n) % 2 ? a : b); c.toArray(C, i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.computeVertexNormals(); geo.translate(0, 1.6, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x2a241a })); m.castShadow = true; m.raycast = () => {}; g.add(m); const L = []; for (let i = 0; i < n; i++) { const q = i / n * PI * 2; L.push(0, -7.5, 0, Math.cos(q) * 3.83, 3.32, Math.sin(q) * 3.83); } const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(L, 3)), new THREE.LineBasicMaterial({ color: 0xcfcab8 })); l.raycast = () => {}; g.add(l); g.frustumCulled = false; return g;
}

export class Aziz {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.g = azizYap(); this.g.visible = false; this.p = parasutYap(); this.p.visible = false; this.D.kok.add(this.g, this.p); this.as = azizYap(); this.as.position.copy(ASKI); this.as.scale.setScalar(0.86); this.as.visible = false; cephe.havaDestegi.ucak.add(this.as);
    /* montaj salonundaki arabada duran bomba */ const A = this.D.atom, b = A.besik; this.sr = azizYap(); this.sr.visible = false; this.sr.position.set(b.x + 4.6, b.y + 0.35, b.z + 2.2); A.nesne.add(this.sr); A.etkilesimler.push({ tur: 'azizTezgah', konum: V(b.x + 3.0, b.y - 0.1, b.z + 1.0), yaricap: 1.7, metin: 'AZİZ · MONTAJ TEZGÂHI' });
    this.yazi = el('div', { id: 'aziz-sayac', 'aria-live': 'polite' }, this.yB = el('b'), this.yS = el('span')); document.body.append(this.yazi); this.sifirla();
  }
  sifirla() { this.parca = 0; this.stok = 0; this.yapim = 0; this.yuklu = false; this.is = null; this.atilan = 0; this.g.visible = this.p.visible = this.as.visible = this.sr.visible = false; this.yazi.classList.remove('acik'); this._av = 0; }
  durumuVer() { return { p: this.parca, s: this.stok, y: Math.round(this.yapim), u: this.yuklu ? 1 : 0, a: this.atilan }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; this.parca = k.p ?? 0; this.stok = k.s ?? 0; this.yapim = k.y ?? 0; this.yuklu = !!k.u; this.atilan = k.a ?? 0; }
  /** Kasraq'ın parçaya bakışı: { f: fiyat | null, soz } */
  kasraqTeklif() {
    const K = this.c.kasraq, i = K?.iliski ?? -50; if (K?.fetih) return { f: 0, soz: 'Ülke artık bizim. Parça kendi depomuzdan geliyor.' }; if (K?.ittifak === 'biz' || i > 60) return { f: 0, soz: 'Müttefikimizden para almayız. Kutular bu akşam yola çıkar.' }; if (i > 35) return { f: 28000, soz: 'Dost fiyatı. Faturasını kimse görmesin.' }; if (i > 12) return { f: 55000, soz: 'Bedeli ağır, çünkü rizikosu bizde.' }; return { f: null, soz: 'Sizinle böyle bir konuyu konuşmayız.' };
  }
  parcaGeldi(n = 1) { this.parca += n; this.c.hud.bildirim('NÜKLEER PARÇA GELDİ', `Atom merkezinde ${this.parca} takım var`, 'basari', 5200, 'atom'); this.c._oturumKaydet?.(); }
  parcaIste() {
    const c = this.c, T = this.kasraqTeklif(), K = c.kasraq; if (T.f === null) { c.hud.generalMesaji(T.soz, { alt: 'KASRAQ', sure: 4200 }); K?.degis?.(-2, 'parça'); return; } if ((this._kb ?? 0) > c.zaman) { c.hud.altyazi('Kasraq: Bu ay bir takım verdik, ikincisi için bekleyin.', 3200); return; } if (T.f && !oyun.paraHarca(T.f)) { c.hud.altyazi('Kasada bu iş için yeterli para yok.', 2600); return; }
    this._kb = c.zaman + 420; c.hud.generalMesaji(T.soz, { alt: 'KASRAQ', sure: 4600 }); this._yolda = rastgele(55, 95); c.hud.bildirim('PARÇA YOLDA', T.f ? `${T.f.toLocaleString('tr-TR')} ₺ ödendi` : 'Bedelsiz', 'bilgi', 4200, 'atom');
  }
  tezgah() {
    const c = this.c, T = this.kasraqTeklif(); c.hizliSecim.ac({ baslik: () => `AZİZ  ·  parça ${this.parca}  ·  hazır bomba ${this.stok}`, vazgec: 'Kapat', secenekler: () => [
      { ad: 'Kasraq\'tan parça iste', not: T.f === null ? 'Aramız bu iş için kötü' : T.f ? `${T.f.toLocaleString('tr-TR')} ₺` : 'Bedelsiz', kapali: T.f === null || this._yolda > 0, is: () => this.parcaIste() },
      { ad: 'Kendi parçamızı işlettir', not: '110.000 ₺, uzun sürer', kapali: this._yolda > 0, is: () => { if (!oyun.paraHarca(110000)) { c.hud.altyazi('Kasada yeterli para yok.', 2200); return; } this._yolda = 260; c.hud.bildirim('TORNA BAŞLADI', 'Parça takımı içeride işleniyor', 'bilgi', 4200, 'atom'); } },
      { ad: 'Aziz\'i yaptır', not: this.yapim > 0 ? `Yapılıyor, ${Math.ceil(this.yapim)} sn` : `1 takım parça, ${FIYAT.toLocaleString('tr-TR')} ₺`, kapali: this.parca < 1 || this.yapim > 0, is: () => this.yaptir() },
      { ad: this.yuklu ? 'F-16\'dan indir' : 'F-16\'ya yüklet', not: this.yuklu ? 'Karnında asılı' : this.stok ? 'Karın askısına' : 'Hazır bomba yok', kapali: !this.yuklu && !this.stok || !!c.havaDestegi.ucus.havada, is: () => this.yukle(!this.yuklu) }] });
  }
  yaptir() { if (this.parca < 1 || this.yapim > 0) return; if (!oyun.paraHarca(FIYAT)) { this.c.hud.altyazi('Kasada bu iş için yeterli para yok.', 2600); return; } this.parca--; this.yapim = YAPIM; ses.arayuz('satin'); this.c.hud.bildirim('AZİZ İÇİN EMİR VERİLDİ', 'Montaj salonunda çalışma başladı', 'uyari', 5200, 'atom'); }
  yukle(v) { const c = this.c; if (v) { if (!this.stok) return; this.stok--; this.yuklu = true; ses.kapi?.('demir', true, c.oyuncu.konum); c.hud.bildirim('AZİZ UÇAKTA', 'Pistte F-16\'ya bin, 6 ile seç, sağ tıkla bırak', 'uyari', 7000, 'atom'); c.hud.generalMesaji?.('Başkanım, o uçak pistten kalkar kalkmaz radarları üstünüzde olur. Yanınıza koruma almadan çıkmayın.', { sure: 6200 }); } else { this.yuklu = false; this.stok++; c.hud.altyazi('Aziz uçaktan indirildi.', 2200); } c._oturumKaydet?.(); }

  /** Uçaktan bırakılır. */
  birak(p, h) { if (!this.yuklu || this.is) return false; this.yuklu = false; this.atilan++; this.is = { p: p.clone(), h: h.clone(), t: 0, ac: 0, yer: false, sal: Math.random() * 6 }; this.g.visible = true; ses.isabet?.('metal', p); this.c.hud.bildirim('AZİZ BIRAKILDI', 'Bir dakikan var. Uzaklaş.', 'tehlike', 5200, 'aziz'); this.c.devlet?.nukleerAtildi?.(p); this.c.nukleer._uzakAc?.(); setTimeout(() => { if (this.is) this.c.hud.generalMesaji?.(rastgeleSec(['Paraşüt açıldı, gördük. Arkanıza bakmayın Başkanım, gaza basın.', 'Süzülüyor. Altmış saniye, fazlası yok. Çıkın oradan!']), { sure: 4600 }); }, 2600); return true; }

  guncelle(dt) {
    const c = this.c, H = c.havaDestegi, P = c.pilot, bizde = P.binili?.tip === 'jet' && P.U?.nesne === H.ucak; this.as.visible = this.yuklu; this.sr.visible = this.stok > 0 || this.yapim > 0;
    if (this.yapim > 0 && (this.yapim -= dt * (HILE.fuzeSinirsiz ? 20 : 1)) <= 0) { this.yapim = 0; this.stok++; c.hud.bildirim('AZİZ HAZIR', 'Atom merkezinden uçağa yüklet', 'uyari', 7000, 'atom'); c._oturumKaydet?.(); } if (this._yolda > 0 && (this._yolda -= dt * (HILE.fuzeSinirsiz ? 20 : 1)) <= 0) { this._yolda = 0; this.parcaGeldi(); }
    if (bizde) { const y = P.binili.yuk; if (y) y.aziz = this.yuklu ? 1 : 0; /* bombayı gören önleyici kaldırır */ if (this.yuklu && P.binili.havadaMi && c.modAdi === 'cephe' && (this._av -= dt) <= 0) { const n = c.havaAvi?.ucakKaldir?.(2) ?? 0; this._av = n ? 95 : 25; if (n) c.hud.altyazi(`TELSİZ: Drenova ${n > 1 ? 'iki' : 'bir'} uçak kaldırdı, bombayı biliyorlar!`, 4200); } } else this._av = Math.min(this._av ?? 0, 8);
    { const s = this._sat ??= P._E?.yuk?.querySelector('[data-k=aziz]'), v = this.yuklu ? '' : 'none'; if (s && s.style.display !== v) s.style.display = v; }
    const S = this.is; if (!S) return; S.t += dt; const yer = P.yer(S.p.x, S.p.y, S.p.z) + 0.5;
    if (!S.yer) {
      if (S.t > 1.3) S.ac = Math.min(1, S.ac + dt * 0.8); const w = S.ac * S.ac * (3 - 2 * S.ac), hd = -9.5; S.h.y += (S.ac > 0.05 ? (hd - S.h.y) * (1.6 * w) : -9.8) * dt; const f = Math.exp(-(0.06 + 1.1 * w) * dt); S.h.x *= f; S.h.z *= f; S.p.addScaledVector(S.h, dt); S.p.x += Math.sin(S.t * 0.3 + S.sal) * w * 0.7 * dt; S.p.z += Math.cos(S.t * 0.24 + S.sal) * w * 0.7 * dt;
      const q = V().copy(S.h).normalize(); this.g.position.copy(S.p); const y = V(1, 0, 0), sk = w * 0.10; this.g.quaternion.setFromUnitVectors(y, q.lerp(V(Math.sin(S.t * 0.9) * sk, -1, Math.cos(S.t * 0.7) * sk), w).normalize()); this.p.visible = S.ac > 0.02; this.p.position.copy(S.p).addScaledVector(V(0, 1, 0).applyAxisAngle(V(1, 0, 0), Math.sin(S.t * 0.7) * 0.05), 1.6 + 7.5 * Math.max(0.25, w)); this.p.scale.set(0.15 + 0.85 * w + Math.sin(S.t * 5) * 0.012 * w, 0.55 + 0.45 * w, 0.15 + 0.85 * w + Math.cos(S.t * 5) * 0.012 * w); this.p.rotation.z = Math.sin(S.t * 0.7) * 0.05;
      if (S.p.y <= yer) { S.p.y = yer; S.yer = true; S.yt = 0; ses.isabet?.('metal', S.p); c.patlama?.toz?.(S.p.x, yer, S.p.z, 6, 'toprak', { t: 0.7 }); }
    } else { S.yt += dt; const u = Math.min(1, S.yt / 2.4); this.g.position.copy(S.p); this.p.position.set(S.p.x + 4.5 * u, S.p.y + 7.5 * (1 - u) + 0.1, S.p.z + 1.5 * u); this.p.scale.set(1 + u * 0.2, Math.max(0.06, 1 - u), 1 + u * 0.1); }
    const kal = SURE - S.t, o = P.binili?.p ?? c.oyuncu.konum, u = Math.hypot(o.x - S.p.x, o.z - S.p.z); this.yazi.classList.add('acik'); this.yazi.classList.toggle('yakin', u < 260); const m = `00:${String(Math.max(0, Math.ceil(kal))).padStart(2, '0')}`; if (this.yB.textContent !== m) { this.yB.textContent = m; if (kal < 10 && kal > 0) ses.arayuz('gez'); } this.yS.textContent = u < 260 ? `AZİZ  ·  ${Math.round(u)} m, daha uzaklaş` : `AZİZ  ·  ${Math.round(u)} m, güvendesin`;
    if (kal <= 0) { this.is = null; this.g.visible = this.p.visible = false; this.yazi.classList.remove('acik'); const h = S.p.clone(); h.y = P.yer(h.x, 9999, h.z); c.nukleer._patla(h, 'AZİZ'); }
  }
}
void isaretliRastgele;
