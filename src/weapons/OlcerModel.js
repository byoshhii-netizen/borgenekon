/* ============================================================
   OlcerModel.js — RADYASYON ÖLÇER

   Telsiz gibi elde tutulan cihaz. Ekranında ibre, sayı ve tek
   kelimelik hüküm; yanında tıkırtı. Başka hiçbir yerde radyasyon
   uyarısı yoktur: merak eden cihazı eline alır (7). Elindeyken N,
   göstergesini ekranın köşesine sabitler; tekrar N kaldırır.
   ============================================================ */
import * as THREE from 'three';
import { TelsizModeli } from './RadioModel.js';
import { pahliKutu, torna } from './Shapes.js';
import { tufekMalzemeleri } from './TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { el, kistir } from '../core/Utils.js';

const GEN = 0.066, YUK = 0.144, DER = 0.037;
/** Doz → ekran: hüküm, renk, saatlik doz (µSv). */
export function hukum(e) { return e > 0.45 ? ['ÇOK YÜKSEK', '#ff4b2e'] : e > 0.18 ? ['YÜKSEK', '#ff8f2e'] : e > 0.05 ? ['ORTA', '#ffd23e'] : e > 0.008 ? ['DÜŞÜK', '#b9e24a'] : ['TEMİZ', '#8fe08a']; }
const mikro = (e) => (e < 0.002 ? 0.11 : 0.11 + 950 * e ** 1.25);

/** Göstergeyi çizer: el cihazının ekranı ve köşedeki kadran aynı çizimdir. */
export function gostergeCiz(c, W, H, d) {
  const [ad, renk] = hukum(d.e), s = W / 384; c.save(); c.scale(s, s); const h = H / s; c.fillStyle = '#0c1410'; c.fillRect(0, 0, 384, h); const cx = 192, cy = 178, R = 136, a0 = Math.PI * 1.13, a1 = Math.PI * 1.87, B = [[0, '#8fe08a'], [0.22, '#b9e24a'], [0.42, '#ffd23e'], [0.62, '#ff8f2e'], [0.82, '#ff4b2e'], [1, '']];
  c.lineWidth = 13; for (let i = 0; i < 5; i++) { c.strokeStyle = B[i][1]; c.globalAlpha = 0.9; c.beginPath(); c.arc(cx, cy, R, a0 + (a1 - a0) * B[i][0] + 0.012, a0 + (a1 - a0) * B[i + 1][0] - 0.012); c.stroke(); } c.globalAlpha = 1; c.strokeStyle = '#d8e6d6'; for (let i = 0; i <= 20; i++) { const a = a0 + (a1 - a0) * i / 20, u = i % 4 ? 12 : 21; c.lineWidth = i % 4 ? 1.6 : 3; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)); c.lineTo(cx + Math.cos(a) * (R - 12 - u), cy + Math.sin(a) * (R - 12 - u)); c.stroke(); }
  const a = a0 + (a1 - a0) * d.ibre; c.strokeStyle = '#fff4d6'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - Math.cos(a) * 14, cy - Math.sin(a) * 14); c.lineTo(cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16)); c.stroke(); c.fillStyle = '#e8dcb8'; c.beginPath(); c.arc(cx, cy, 9, 0, 7); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = renk; c.font = '700 46px "Saira Condensed","Arial Narrow",Arial,sans-serif'; c.fillText(ad, cx, 236); const m = mikro(d.e); c.fillStyle = '#dfe9dd'; c.font = '600 32px "Saira Condensed","Arial Narrow",Arial,sans-serif'; c.fillText(`${m < 10 ? m.toFixed(2).replace('.', ',') : Math.round(m).toLocaleString('tr-TR')} µSv/sa`, cx, 274); c.restore();
}

export class OlcerModeli extends TelsizModeli {
  _model() {
    const T = tufekMalzemeleri(), mal = (renk, puruz, metal, y) => { const m = silahYuzeyi(new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal }), y); this._malzemeler.push(m); return m; };
    const sari = mal(0xc79a1e, 0.62, 0.08, { tane: 0.32, asinma: 0.2 }), koyu = mal(0x1b1d1b, 0.80, 0.06, { tane: 0.30 }), lastik = T.kaucuk, celik = T.celik, G = new THREE.Group(), ON = DER / 2, U = YUK / 2; this.tasiyici.add(G);
    const k = (g, y, d, m, x, yy, z, pah = 0.0016) => { const q = pahliKutu(g, y, d, m, x, yy, z, pah); G.add(q); return q; }, tor = (p, m, x, y, z, n = 22) => { const q = torna(p, m, 0, 0, 0, n); q.rotation.z = Math.PI / 2; q.position.set(x, y, z); G.add(q); return q; };
    /* gövde: sarı sac, lastik köşe, arka kapak vidaları */
    k(GEN, YUK, DER, sari, 0, 0, 0, 0.0050); for (const y of [-1, 1]) for (const x of [-1, 1]) { k(0.013, 0.020, DER + 0.003, lastik, x * (GEN / 2 - 0.0052), y * (U - 0.0085), 0, 0.0030); tor([[0, 0.0022], [0.0008, 0.0022], [0.0012, 0.0014], [0.0012, 0]], celik, x * 0.022, y * 0.046, -ON - 0.0002, 12).rotation.set(0, Math.PI / 2, 0); }
    k(GEN * 0.99, 0.0014, DER * 0.985, T.bosluk, 0, 0.004, 0, 0.0004);
    /* ön yüz: ekran çerçevesi */ k(GEN * 0.90, 0.056, 0.0034, koyu, 0, 0.034, ON, 0.0022); k(GEN * 0.80, 0.0470, 0.0010, T.bosluk, 0, 0.034, ON + 0.0016, 0.0004);
    const t = this._tuval = document.createElement('canvas'); t.width = 384; t.height = 292; this._cx = t.getContext('2d'); this._ekran = new THREE.CanvasTexture(t); this._ekran.colorSpace = THREE.SRGBColorSpace; this._dokular.push(this._ekran); this.durum = { e: 0, ibre: 0, h: 0 }; gostergeCiz(this._cx, 384, 292, this.durum);
    const em = new THREE.MeshBasicMaterial({ map: this._ekran, toneMapped: false }); this._malzemeler.push(em); const ek = new THREE.Mesh(new THREE.PlaneGeometry(GEN * 0.775, GEN * 0.775 * 292 / 384), em); ek.position.set(0, 0.0345, ON + 0.0024); ek.userData.birlestirme = false; G.add(ek);
    /* üçgen işaret, tuşlar, hoparlör */
    const e2 = document.createElement('canvas'); e2.width = 256; e2.height = 128; { const c = e2.getContext('2d'); c.fillStyle = '#c79a1e'; c.fillRect(0, 0, 256, 128); c.translate(50, 64); c.fillStyle = '#17140c'; for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 - Math.PI / 2; c.beginPath(); c.arc(0, 0, 40, a - 0.52, a + 0.52); c.arc(0, 0, 13, a + 0.52, a - 0.52, true); c.fill(); } c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); c.font = '700 40px "Arial Narrow",Arial'; c.fillText('RÖ-3', 58, 2); c.font = '600 20px Arial'; c.fillText('KORHARTU', 58, 30); }
    const et = new THREE.CanvasTexture(e2); et.colorSpace = THREE.SRGBColorSpace; this._dokular.push(et); const etm = new THREE.MeshStandardMaterial({ map: et, roughness: 0.7 }); this._malzemeler.push(etm); const etk = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.018), etm); etk.position.set(-0.010, -0.0085, ON + 0.0003); etk.userData.birlestirme = false; G.add(etk);
    for (let i = 0; i < 3; i++) k(0.0125, 0.0092, 0.0036, i === 1 ? mal(0xb0321f, 0.6, 0.05, { tane: 0.12 }) : koyu, -0.018 + i * 0.018, -0.029, ON + 0.0010, 0.0016); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) k(0.0028, 0.0028, 0.0012, T.bosluk, -0.0135 + j * 0.0045, -0.043 - i * 0.0045, ON + 0.0001, 0.0002);
    /* üst: boru sonda, ayar düğmesi, uyarı lambası; yan: bas düğmesi */
    k(GEN * 0.92, 0.0060, DER * 0.88, koyu, 0, U + 0.0014, 0, 0.0018); tor([[0, 0.0088], [0.004, 0.0092], [0.010, 0.0092], [0.012, 0.0080], [0.052, 0.0080], [0.054, 0.0092], [0.066, 0.0092], [0.070, 0.0070], [0.071, 0.0002]], celik, -0.0175, U + 0.004, 0, 26); for (let i = 0; i < 7; i++) tor([[0, 0.0081], [0.0012, 0.0086], [0.0024, 0.0081]], koyu, -0.0175, U + 0.020 + i * 0.005, 0, 22);
    tor([[0, 0.0085], [0.009, 0.0080], [0.0105, 0.0066], [0.0105, 0.0002]], koyu, 0.010, U + 0.004, 0, 24); this._lamba = new THREE.Mesh(new THREE.SphereGeometry(0.0030, 12, 8), new THREE.MeshBasicMaterial({ color: 0x2e4a20 })); this._lamba.position.set(0.0245, U + 0.0052, 0.004); this._lamba.userData.birlestirme = false; G.add(this._lamba);
    k(0.0040, 0.026, 0.0150, lastik, GEN / 2 + 0.0014, 0.030, 0.001, 0.0014); k(0.024, 0.060, 0.0030, celik, 0, 0.010, -ON - 0.0060, 0.0010); this.ptt = new THREE.Group(); this.tasiyici.add(this.ptt);
    const egri = new THREE.CatmullRomCurve3([[0.022, -0.070, -0.010], [0.030, -0.088, -0.014], [0.026, -0.116, -0.008], [0.014, -0.120, 0.000], [0.010, -0.096, -0.002], [0.018, -0.072, -0.008]].map((p) => new THREE.Vector3(...p))); G.add(new THREE.Mesh(new THREE.TubeGeometry(egri, 30, 0.0017, 6), lastik));
    grubuBirlestir(G, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } }); this.tasiyici.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; } });
  }
  _ekranCiz() { /* telsizin ekranı burada yok */ }
  konus() { /* konuşulmaz */ }

  /* ---------------- ölçüm ---------------- */
  /** Köşedeki kadran. */
  kosede(ac) { this.kose = ac; if (!this.kutu) { this.kutu = el('div', { id: 'olcer-kose' }, this._kt = el('canvas', { width: 288, height: 219 })); document.getElementById('hud')?.append(this.kutu); this._kc = this._kt.getContext('2d'); } this.kutu.classList.toggle('acik', !!ac); this._ys = 0; }
  /** @param {number} e bulunulan yerdeki doz (0 temiz, 1 ölümcül) */
  olc(dt, e, zaman) {
    if (!this.grup.visible && !this.kose) return; const d = this.durum; d.h += (e - d.h) * Math.min(1, dt * 2.6); const g = d.h, ham = g < 0.05 ? g / 0.05 * 0.42 : g < 0.18 ? 0.42 + (g - 0.05) / 0.13 * 0.2 : g < 0.45 ? 0.62 + (g - 0.18) / 0.27 * 0.2 : 0.82 + (1 - Math.exp(-(g - 0.45) * 2)) * 0.18; d.e = g; d.ibre = kistir(ham + 0.03 + Math.sin(zaman * 7.3) * 0.006 + (Math.random() - 0.5) * (0.012 + g * 0.05), 0, 1);
    /* tıkırtı: sayaç hızı dozla artar */ if (Math.random() < dt * (0.7 + g * 95)) { ses._kisa?.(null, 3000 + Math.random() * 1200, 7, 0.010, (this.grup.visible ? 0.10 : 0.05) + Math.min(0.1, g * 0.12), 1, 'bandpass'); this._yan = 0.05; } this._yan = (this._yan ?? 0) - dt; this._lamba?.material.color.setHex(this._yan > 0 ? (g > 0.18 ? 0xff5a2a : 0xd8ff6a) : 0x2e3a20);
    if ((this._ys = (this._ys ?? 0) - dt) > 0) return; this._ys = ayarlar.sade ? 0.12 : 0.06; if (this.grup.visible) { gostergeCiz(this._cx, 384, 292, d); this._ekran.needsUpdate = true; } if (this.kose) gostergeCiz(this._kc, 288, 219, d);
  }
}
