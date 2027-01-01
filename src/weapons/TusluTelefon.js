/* ============================================================
   TusluTelefon.js — SÜRGÜNÜN TELEFONU

   Telsizin yerine elde durur. Eski, dayanıklı, bantla sarılmış
   bir saha telefonu: küt anten, lastik köşeler, tek renk ekran,
   aşınmış tuşlar. Bütün iş KENDİ EKRANINDA yürür, oyunun hiçbir
   penceresi açılmaz:

     ok tuşları gezer · Enter seçer ve arar · Backspace geri döner
     0-9 * # numara çevirir · Esc telefonu indirir
     fare: telefonun tuşlarına ve ekrandaki satırlara basılır

   Tuş sesi gerçek çift tondur (DTMF), çaldırma ve meşgul sesi
   santralinkidir. Konuşmaların içeriği modes/Surgun.js'ten gelir.
   ============================================================ */
import * as THREE from 'three';
import { TelsizModeli } from './RadioModel.js';
import { pahliKutu, torna } from './Shapes.js';
import { tufekMalzemeleri } from './TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { ses } from '../core/Audio.js';
import { kistir } from '../core/Utils.js';

const GEN = 0.066, YUK = 0.150, DER = 0.035, W = 168, H = 208, KOYU = [18, 26, 12], ACIK = [128, 146, 74], SON = [52, 60, 36];
const SATIR = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] };
const HARF = { 1: '.,?', 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PRS', 8: 'TUV', 9: 'XYZ', 0: '+', '*': '', '#': '' };

/* ---------------- ses ---------------- */
function ton(F, sure, kaz, an = 0, tip = 'sine') { if (!ses.hazir) return null; const c = ses.ctx, t = c.currentTime + an, g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(kaz, t + 0.006); g.gain.setValueAtTime(kaz, t + Math.max(0.01, sure - 0.012)); g.gain.linearRampToValueAtTime(0.0001, t + sure); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.5; g.connect(f); const O = F.map((h) => { const o = c.createOscillator(); o.type = tip; o.frequency.value = h; o.connect(g); o.start(t); o.stop(t + sure + 0.03); return o; }); ses._bagla(f, 'efekt', null, 0); return { dur: () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0.0001, c.currentTime, 0.008); for (const o of O) o.stop(c.currentTime + 0.06); } catch { /* çoktan bitmiş */ } } }; }

export class TusluModeli extends TelsizModeli {
  _model() {
    const T = tufekMalzemeleri(), mal = (renk, p, m, y) => { const q = silahYuzeyi(new THREE.MeshStandardMaterial({ color: renk, roughness: p, metalness: m }), y); this._malzemeler.push(q); return q; }, G = new THREE.Group(), ON = DER / 2, U = YUK / 2; this.tasiyici.add(G);
    const gv = mal(0x2c333a, 0.66, 0.10, { tane: 0.30, asinma: 0.34 }), cer = mal(0x15181a, 0.52, 0.16, { tane: 0.16, asinma: 0.2 }), ls = T.kaucuk, cl = T.celik, bant = mal(0x1a1a18, 0.58, 0.02, { tane: 0.5 }), sar = mal(0xb08a2a, 0.6, 0.1, { tane: 0.3, asinma: 0.3 });
    const k = (g, y, d, m, x, yy, z, pah = 0.0016, h = G) => { const q = pahliKutu(g, y, d, m, x, yy, z, pah); h.add(q); return q; }, tor = (p, m, x, y, z, n = 22) => { const q = torna(p, m, 0, 0, 0, n); q.rotation.z = Math.PI / 2; q.position.set(x, y, z); G.add(q); return q; };
    /* gövde: kalın pil sırtı, ön kabuk, ek yeri, lastik köşeler */
    k(GEN, YUK, DER * 0.62, gv, 0, 0, -DER * 0.19, 0.0055); k(GEN * 0.985, YUK * 0.985, DER * 0.5, gv, 0, 0, DER * 0.25, 0.0050); k(GEN * 0.998, YUK * 0.99, 0.0011, T.bosluk, 0, 0, DER * 0.045, 0.0004);
    for (const y of [-1, 1]) for (const x of [-1, 1]) k(0.0125, 0.0230, DER + 0.0022, ls, x * (GEN / 2 - 0.0046), y * (U - 0.0096), 0, 0.0032); for (const x of [-1, 1]) for (let i = 0; i < 8; i++) k(0.0016, 0.0024, DER * 0.5, ls, x * (GEN / 2 + 0.0004), -0.020 + i * 0.0056, 0, 0.0006);
    /* kulaklık yarığı, ekran çerçevesi, cam çatlağı */ k(0.022, 0.0026, 0.0020, T.bosluk, 0, U - 0.0095, ON, 0.0010); for (let i = 0; i < 7; i++) k(0.0011, 0.0022, 0.0006, cl, -0.0084 + i * 0.0028, U - 0.0095, ON + 0.0008, 0.0002); k(GEN * 0.86, 0.0570, 0.0030, cer, 0, 0.0325, ON, 0.0030); k(GEN * 0.755, 0.0500, 0.0010, T.bosluk, 0, 0.0325, ON + 0.0014, 0.0004);
    const t = this.tuval = document.createElement('canvas'); t.width = W; t.height = H; this.cx = t.getContext('2d', { willReadFrequently: true }); const d = this._ekran = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; d.magFilter = THREE.NearestFilter; d.generateMipmaps = true; d.minFilter = THREE.LinearMipmapLinearFilter; d.anisotropy = 8; this._dokular.push(d);
    const em = this.ekranMal = new THREE.MeshBasicMaterial({ map: d, toneMapped: false }); this._malzemeler.push(em); const ek = new THREE.Mesh(new THREE.PlaneGeometry(0.0478 * W / H * 1.02, 0.0478), em); ek.position.set(0, 0.0325, ON + 0.0022); ek.userData.birlestirme = false; G.add(ek); this.ekran = ek; const cz = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.10, depthWrite: false }); this._malzemeler.push(cz); for (const [x, y, u, a] of [[0.010, 0.046, 0.019, 0.9], [0.0135, 0.0395, 0.011, -0.35], [0.0165, 0.0505, 0.008, 1.9]]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(u, 0.00022), cz); c.position.set(x, y, ON + 0.0024); c.rotation.z = a; c.userData.birlestirme = false; G.add(c); }
    /* tuşlar: her biri ayrı, basınca içeri girer */
    this.tus = {}; const at = document.createElement('canvas'); at.width = 512; at.height = 640; const c = at.getContext('2d'); c.fillStyle = '#23282b'; c.fillRect(0, 0, 512, 640); c.textBaseline = 'middle'; const SIRA = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'], YN = ['ok', 'geri', 'ara', 'kapat', 'yukari', 'asagi'];
    const goz = (i) => [(i % 4) * 128, (i >> 2) * 128]; SIRA.forEach((q, i) => { const [x, y] = goz(i); c.fillStyle = '#dfe3d6'; c.textAlign = 'center'; c.font = '700 74px "Arial Narrow",Arial'; c.fillText(q, x + (HARF[q] ? 42 : 64), y + 66); c.font = '600 27px "Arial Narrow",Arial'; c.fillStyle = '#9fa69a'; c.fillText(HARF[q], x + 92, y + 70); /* silinmiş baskı */ c.fillStyle = 'rgba(35,40,43,.55)'; for (let n = 0; n < (q === '5' || q === '2' ? 34 : 10); n++) c.fillRect(x + (n * 37) % 120, y + 20 + (n * 53) % 90, 9, 3); });
    YN.forEach((q, i) => { const [x, y] = goz(12 + i), X = x + 64, Y = y + 64; c.lineWidth = 9; c.lineCap = 'round'; if (q === 'ok') { c.fillStyle = '#3a4247'; c.fillRect(x, y, 128, 128); c.strokeStyle = '#dfe3d6'; c.strokeRect(X - 24, Y - 15, 48, 30); } else if (q === 'geri') { c.fillStyle = '#dfe3d6'; c.font = '700 60px "Arial Narrow",Arial'; c.textAlign = 'center'; c.fillText('C', X, Y); } else if (q === 'ara' || q === 'kapat') { c.fillStyle = q === 'ara' ? '#2f6a3a' : '#8c2a20'; c.fillRect(x, y, 128, 128); c.strokeStyle = '#f0f2ea'; c.beginPath(); c.arc(X, q === 'ara' ? Y + 22 : Y + 30, 34, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } else { c.fillStyle = '#dfe3d6'; c.beginPath(); const s = q === 'yukari' ? -1 : 1; c.moveTo(X - 24, Y - s * 12); c.lineTo(X + 24, Y - s * 12); c.lineTo(X, Y + s * 20); c.fill(); } });
    const atd = new THREE.CanvasTexture(at); atd.colorSpace = THREE.SRGBColorSpace; atd.anisotropy = 8; this._dokular.push(atd); const atm = new THREE.MeshStandardMaterial({ map: atd, roughness: 0.62, emissive: 0xffffff, emissiveMap: atd, emissiveIntensity: 0.10 }); this._malzemeler.push(atm); const tg = mal(0x23282b, 0.66, 0.05, { tane: 0.22, asinma: 0.2 });
    const koy = (ad, no, x, y, g, h) => { const P = new THREE.Group(); P.position.set(x, y, ON + 0.0006); this.tasiyici.add(P); const q = pahliKutu(g, h, 0.0044, tg, 0, 0, 0, 0.0014); P.add(q); const pl = new THREE.PlaneGeometry(g * 0.84, h * 0.84), [ax, ay] = goz(no), uv = pl.attributes.uv, or = (h / g) * 0.92; for (let i = 0; i < 4; i++) uv.setXY(i, (ax + 64 + (uv.getX(i) - 0.5) * 124) / 512, 1 - (ay + 64 + (0.5 - uv.getY(i)) * 124 * kistir(or, 0.5, 1)) / 640); const m = new THREE.Mesh(pl, atm); m.position.z = 0.0023; P.add(m); this.tus[ad] = { g: P, z: P.position.z, b: 0, x, y, en: g / 2 + 0.0009, by: h / 2 + 0.0008 }; };
    koy('ok', 12, 0, -0.0085, 0.0170, 0.0082); koy('yukari', 16, 0, -0.0012, 0.0170, 0.0050); koy('asagi', 17, 0, -0.0160, 0.0170, 0.0050); koy('ara', 14, -0.0198, -0.0048, 0.0165, 0.0092); koy('kapat', 15, 0.0198, -0.0048, 0.0165, 0.0092); koy('geri', 13, 0.0198, -0.0152, 0.0165, 0.0070); k(0.0165, 0.0070, 0.0030, tg, -0.0198, -0.0152, ON + 0.0006, 0.0012); SIRA.forEach((q, i) => koy(q, i, -0.0195 + (i % 3) * 0.0195, -0.0266 - Math.floor(i / 3) * 0.0106, 0.0172, 0.0088));
    /* bant sargısı: kırılan pil kapağını tutar */ k(GEN + 0.0014, 0.0085, DER + 0.0016, bant, 0, -U + 0.0075, 0, 0.0040).rotation.z = 0.02; k(GEN + 0.0017, 0.0050, DER + 0.0019, bant, 0, -U + 0.0125, 0, 0.0036).rotation.z = -0.05;
    /* anten, vidalar, yan tuşlar, sırtta klips ve künye */ tor([[0, 0.0070], [0.004, 0.0074], [0.010, 0.0066], [0.030, 0.0056], [0.033, 0.0040], [0.0335, 0.0002]], ls, 0.0215, U - 0.001, -0.004, 20); for (let i = 0; i < 4; i++) tor([[0, 0.0066], [0.0012, 0.0070], [0.0024, 0.0065]], ls, 0.0215, U + 0.006 + i * 0.0045, -0.004, 18); for (const x of [-1, 1]) for (const y of [-0.048, 0.060]) tor([[0, 0.0018], [0.0008, 0.0018], [0.0010, 0.0002]], cl, x * 0.0285, y, ON - 0.0008, 10).rotation.set(0, -Math.PI / 2, 0);
    for (const y of [0.046, 0.034]) k(0.0030, 0.0096, 0.0100, ls, -GEN / 2 - 0.0008, y, 0.001, 0.0010); k(0.034, 0.012, 0.0008, sar, 0, 0.040, -ON - 0.0002, 0.0003); k(0.024, 0.058, 0.0030, cl, 0, 0.0, -ON - 0.0062, 0.0010); this._lamba = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 10, 6), new THREE.MeshBasicMaterial({ color: 0x40140c })); this._lamba.position.set(-0.0235, U - 0.0095, ON + 0.0002); this._lamba.userData.birlestirme = false; G.add(this._lamba); this.ptt = new THREE.Group(); this.tasiyici.add(this.ptt);
    grubuBirlestir(G, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } }); this.tasiyici.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; } });
  }
  _ekranCiz() { /* ekranı telefonun kendisi yazar */ }
  konus() { /* mandalı yok */ }
  /** İmlecin altındaki tuş ya da ekran noktası. x, y: -1..1 */
  altta(x, y, kam) {
    if (!this.grup.visible) return null; kam.updateMatrixWorld(); this.tasiyici.updateWorldMatrix(true, false); ISIN.setFromCamera(IM.set(x, y), kam); TERS.copy(this.tasiyici.matrixWorld).invert(); const r = YEREL.copy(ISIN.ray).applyMatrix4(TERS), t = (DER / 2 + 0.0028 - r.origin.z) / r.direction.z; if (!(t > 0)) return null; const px = r.origin.x + r.direction.x * t, py = r.origin.y + r.direction.y * t;
    for (const [ad, q] of Object.entries(this.tus)) if (Math.abs(px - q.x) < q.en && Math.abs(py - q.y) < q.by) return { tus: ad }; const gn = 0.0478 * W / H * 1.02, ex = px / gn + 0.5, ey = 0.5 - (py - 0.0325) / 0.0478; return ex > 0 && ex < 1 && ey > 0 && ey < 1 ? { ex: ex * W, ey: ey * H } : null;
  }
  basildi(ad) { const q = this.tus[ad]; if (q) q.b = 0.11; }
  guncelle(dt, baglam) {
    super.guncelle(dt, this.oku ? null : baglam); if (!this.grup.visible) { this._ok = 0; return; } for (const q of Object.values(this.tus)) { q.b = Math.max(0, q.b - dt); { const u = this.uste === q ? 1.07 : 1; if (q.g.scale.x !== u) q.g.scale.set(u, u, 1); } q.g.position.z += ((q.b > 0 ? q.z - 0.0017 : q.z) - q.g.position.z) * Math.min(1, dt * 40); }
    /* ekrana bakış: telefon göz hizasına kalkar */ this._ok = (this._ok ?? 0) + ((this.oku ? 1 : 0) - (this._ok ?? 0)) * Math.min(1, dt * 7); const k = this._ok * this._ok * (3 - 2 * this._ok), n = (baglam?.zaman ?? 0) * 1.3; if (k > 0.002) { this.grup.position.lerp(OKU_K.set(0.002 + Math.sin(n) * 0.0010, -0.012 + Math.sin(n * 1.7) * 0.0010, -0.190), k); this.grup.rotation.x += (-0.04 - this.grup.rotation.x) * k; this.grup.rotation.y += (-0.02 - this.grup.rotation.y) * k; this.grup.rotation.z += (0.022 - this.grup.rotation.z) * k; } this._el?.kolBagla();
  }
}
const OKU_K = new THREE.Vector3(), ISIN = new THREE.Raycaster(), IM = new THREE.Vector2(), TERS = new THREE.Matrix4(), YEREL = new THREE.Ray();

export class TusluTelefon {
  constructor(cephe) { this.c = cephe; this.m = new TusluModeli(cephe.motor.silahSahnesi); this.acik = false; this.S = []; this.num = ''; this.yn = 0; }
  get V() { return this.c.surgun; }
  /** Ekrana bakılıyor mu? (girdi telefona gider) */
  ac() { if (this.acik) return; this.acik = true; this.m.oku = true; document.body.classList.add('telefonda'); this.S = [{ s: 'ana' }]; this.num = ''; this._isik = 9; this.ciz(); }
  kapat() { if (!this.acik) return; this._sus(); this.m.uste = null; document.body.style.cursor = ''; if (this.G) this._bitir(true); this.acik = false; this.m.oku = false; document.body.classList.remove('telefonda'); this._isik = 0.6; this.ciz(); }
  get u() { return this.S.at(-1); }
  _sus() { clearTimeout(this._zt); for (const q of this._ses ?? []) q?.dur?.(); this._ses = []; }
  mesajGeldi() { const s = this._ses ??= []; [[880, 0], [1175, 0.13], [1568, 0.26], [1175, 0.52], [1568, 0.65]].forEach(([f, a]) => s.push(ton([f], 0.11, 0.05, a, 'square'))); this._isik = 6; this._yan = 2.4; this.ciz(); }

  /* ---------------- tuşlar ---------------- */
  girdi(g) {
    const B = g.bubasildi, al = (k) => { if (!B.has(k)) return false; B.delete(k); return true; }; if (al('Escape') || al('Mouse2')) { this._tus('kapat'); if (this.u.s === 'ana' && !this.G) { this.kapat(); this.c._telsizEldeAyarla(false); } else { this._sus(); if (this.G) this._bitir(true); this.S = [{ s: 'ana' }]; this.num = ''; this.ciz(); } return; }
    if (this._fare(g, al)) return;
    for (let i = 0; i < 10; i++) if (al('Digit' + i) || al('Numpad' + i)) { this._rakam(String(i)); return; } if (al('NumpadMultiply')) return this._rakam('*'); if (al('NumpadDivide')) return this._rakam('#');
    if (al('ArrowUp') || al('KeyW') || g.fare.tekerlek < 0) this._gez(-1); else if (al('ArrowDown') || al('KeyS') || g.fare.tekerlek > 0) this._gez(1); else if (al('Enter') || al('NumpadEnter') || al('KeyE')) this._sec(); else if (al('Backspace') || al('KeyA')) this._geri(); g.fare.tekerlek = 0;
  }
  /** Gerçek imleç: tuşun üstünde büyür, basınca çalışır; ekrandaki satır da basılır. */
  _fare(g, al) {
    const q = this.m.altta(g.fare.x / innerWidth * 2 - 1, 1 - g.fare.y / innerHeight * 2, this.c.motor.silahKamerasi), u = this.u, B = q && q.ey !== undefined ? (this._bolge ?? []).find((b) => q.ey >= b.a && q.ey < b.b) : null, alt = q?.ey > H - 19; this.m.uste = q?.tus ? this.m.tus[q.tus] : null; document.body.style.cursor = q?.tus || B || alt ? 'pointer' : '';
    if (B && u.i !== B.i && (g.fare.x !== this._fx || g.fare.y !== this._fy)) { u.i = B.i; this.ciz(); } this._fx = g.fare.x; this._fy = g.fare.y; if (!al('Mouse0')) return false; if (!q) return true; if (B) { u.i = B.i; this._sec(); return true; }
    if (q.ey !== undefined) { if (alt) q.ex < W / 2 ? this._sec() : this._geri(); else if (u.s === 'mesaj' || (u.s === 'gorusme' && !u.sec) || u.s === 'mesgul') this._sec(); return true; }
    const t = q.tus; if (SATIR[t]) this._rakam(t); else if (t === 'yukari') this._gez(-1); else if (t === 'asagi') this._gez(1); else if (t === 'geri') this._geri(); else if (t === 'ok') this._sec(); else if (t === 'ara') { if (u.s === 'ana') { this._tus('ara'); this.S.push({ s: 'aramalar', i: 0 }); this.ciz(); } else { this._sec(); this._tus('ara'); } } else if (t === 'kapat') g.bubasildi.add('Escape'), this.girdi(g); return true;
  }
  _tus(ad) { this.m.basildi(ad); this._isik = 12; if (ses.hazir) ses._kisa?.(null, 2300, 9, 0.012, 0.10, 1, 'bandpass'); }
  _rakam(r) {
    this._tus(r); const f = SATIR[r]; (this._ses ??= []).push(ton(f, 0.16, 0.055)); const u = this.u; if (u.s === 'gorusme') { const i = Number(r) - 1; if (u.sec && i >= 0 && i < u.sec.length) { u.i = i; this.ciz(); this._cevap(i); } return; } if (u.s === 'ariyor' || u.s === 'mesgul') return; if (u.s === 'menu') { const i = Number(r) - 1; if (i >= 0 && i < 3) { u.i = i; this._sec(); } return; } if (u.s !== 'cevir') { if (u.s !== 'ana') return; this.num = ''; this.S.push({ s: 'cevir' }); } if (this.num.length < 13) this.num += r; this.ciz();
  }
  _gez(y) { this._tus(y < 0 ? 'yukari' : 'asagi'); const u = this.u; if (u.s === 'mesaj' || (u.s === 'gorusme' && !u.sec)) u.k = kistir((u.k ?? 0) + y, 0, u.enk ?? 0); else if (u.n) u.i = ((u.i ?? 0) + y + u.n) % u.n; this.ciz(); }
  _geri() { this._tus('geri'); const u = this.u; if (u.s === 'cevir' && this.num) { this.num = this.num.slice(0, -1); if (!this.num) this.S.pop(); } else if (u.s === 'gorusme' || u.s === 'ariyor') { this._bitir(true); } else if (this.S.length > 1) this.S.pop(); this.ciz(); }
  _sec() {
    const u = this.u, V = this.V; this._tus(u.s === 'cevir' || u.s === 'kisi' ? 'ara' : 'ok'); if (u.s === 'ana') this.S.push({ s: 'menu', i: 0, n: 3 }); else if (u.s === 'menu') this.S.push([{ s: 'mesajlar', i: 0 }, { s: 'rehber', i: 0 }, { s: 'aramalar', i: 0 }][u.i]);
    else if (u.s === 'mesajlar') { const m = V.mesajlar[u.i]; if (m) { m.okundu = true; this.S.push({ s: 'mesaj', m, k: 0 }); } } else if (u.s === 'mesaj') { if ((u.k ?? 0) < (u.enk ?? 0)) u.k = Math.min(u.enk, u.k + 7); else this.S.pop(); } else if (u.s === 'rehber') { const r = V.rehber[u.i]; if (r) this._ara(r.no); return; } else if (u.s === 'aramalar') { const r = V.aramalar[u.i]; if (r) this._ara(r.no); return; }
    else if (u.s === 'cevir') { if (this.num) this._ara(this.num); return; } else if (u.s === 'gorusme') { if (u.sec) this._cevap(u.i ?? 0); else if ((u.k ?? 0) < (u.enk ?? 0)) u.k = Math.min(u.enk, (u.k ?? 0) + 8); else this._ilerle(); } else if (u.s === 'mesgul') this.S.pop(); this.ciz();
  }

  /* ---------------- arama ---------------- */
  _ara(no) {
    const V = this.V, r = V.rehber.find((q) => q.no === no), ad = r?.ad ?? no, d = V.ara(no); V.aramalar.unshift({ ad, no }); V.aramalar.length = Math.min(8, V.aramalar.length); this._sus(); this.S.push({ s: 'ariyor', ad, no }); this.G = { no, ad, d }; this.ciz(); this._ses = []; /* numara arka arkaya çevrilir */ [...no].forEach((q, i) => SATIR[q] && this._ses.push(ton(SATIR[q], 0.07, 0.03, 0.2 + i * 0.095))); const t0 = 0.5 + no.length * 0.095 + 0.6;
    if (d === 'mesgul' || d === 'yok') { this._zt = setTimeout(() => { if (!this.G) return; const yok = d === 'yok'; if (yok) [[950, 0], [1400, 0.34], [1800, 0.68]].forEach(([f, a]) => this._ses.push(ton([f], 0.32, 0.05, a))); else for (let i = 0; i < 9; i++) this._ses.push(ton([425], 0.48, 0.055, i * 0.96)); this.G = null; this.S.pop(); this.S.push({ s: 'mesgul', ad, yok }); this.ciz(); }, (t0 + (yokMu(d) ? 0.4 : d === 'mesgul' && V.calip ? 4.2 : 0.3)) * 1000); if (d === 'mesgul' && V.calip) this._ses.push(ton([425], 1.0, 0.05, t0)); return; }
    const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) this._ses.push(ton([425], 1.0, 0.055, t0 + i * 4)); this._zt = setTimeout(() => { if (!this.G) return; ses._kisa?.(null, 900, 2, 0.05, 0.14, 1, 'bandpass'); this.S.pop(); this.S.push({ s: 'gorusme', ad, t: 0 }); this._dugum('bas'); }, (t0 + (n - 1) * 4 + 1.6) * 1000);
  }
  _dugum(k) { const D = this.G?.d?.[k]; if (!D) { this._bitir(false); return; } const u = this.u; u.metin = typeof D.m === 'function' ? D.m() : D.m; u.k = 0; u.sec = null; u.i = 0; this.G.n = D; D.is?.(); /* karşıdakinin sesi: hattaki cızırtı */ for (let i = 0; i < Math.min(14, u.metin.length / 9); i++) setTimeout(() => this.G && ses._kisa?.(null, 320 + Math.random() * 420, 5, 0.05 + Math.random() * 0.05, 0.05, 1, 'bandpass'), i * 135 + Math.random() * 60); this.ciz(); }
  _ilerle() { const D = this.G?.n, u = this.u; if (!D) return; if (D.s?.length) { u.sec = D.s.map((q) => q[0]); u.n = u.sec.length; u.i = 0; } else if (D.son) this._dugum(D.son); else this._bitir(false); this.ciz(); }
  _cevap(i) { const D = this.G?.n, s = D?.s?.[i]; if (!s) return; this.u.sec = null; this.u.n = 0; s[2]?.(); this._dugum(s[1]); }
  /** ben: telefonu biz kapattık */
  _bitir(ben) { const G = this.G; this.G = null; this._sus(); while (['ariyor', 'gorusme'].includes(this.u?.s)) this.S.pop(); if (!this.S.length) this.S = [{ s: 'ana' }]; if (!ben) for (let i = 0; i < 3; i++) this._ses.push(ton([425], 0.24, 0.05, 0.15 + i * 0.48)); if (G && typeof G.d === 'object') this.V.aramaBitti(G.no, ben, G); this.ciz(); }

  /* ---------------- ekran ---------------- */
  guncelle(dt, baglam) { this.m.guncelle(dt, baglam); if (!this.m.grup.visible) return; if (this._isik > 0 && !this.G) { this._isik -= dt; if (this._isik <= 0) this.ciz(); } if (this._yan > 0) { this._yan -= dt; this.m._lamba.material.color.setHex(Math.sin(this._yan * 16) > 0 ? 0xff4a22 : 0x40140c); } else if ((this._lt = (this._lt ?? 0) - dt) <= 0) { this._lt = 1; const v = this.V?.mesajlar?.some((m) => !m.okundu); this._ly = !this._ly; this.m._lamba.material.color.setHex(v && this._ly ? 0xff4a22 : 0x40140c); } const u = this.u; if (u?.s === 'ariyor' && (this._ct = (this._ct ?? 0) - dt) <= 0) { this._ct = 0.5; this._nk = ((this._nk ?? 0) + 1) % 4; this.ciz(); } if (u?.s === 'gorusme') { const s = Math.floor(u.t); u.t += dt; if (Math.floor(u.t) !== s) this.ciz(); } else if ((this._st = (this._st ?? 0) - dt) <= 0) { this._st = 5; this.ciz(); } }
  _sar(m, f, en) { const c = this.m.cx; c.font = f; const O = []; for (const p of String(m).split('\n')) { let s = ''; for (const w of p.split(' ')) { const t = s ? s + ' ' + w : w; if (c.measureText(t).width > en && s) { O.push(s); s = w; } else s = t; } O.push(s); } return O; }
  ciz() {
    const c = this.m.cx, V = this.V, u = this.u ?? { s: 'ana' }, F = '500 12.5px Tahoma,Verdana,"DejaVu Sans",sans-serif', FB = 'bold 12px Tahoma,Verdana,"DejaVu Sans",sans-serif'; if (!V) return; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#000'; c.textBaseline = 'middle'; c.textAlign = 'left'; const yz = (t, x, y, f = F, h = 'left') => { c.font = f; c.textAlign = h; c.fillText(t, x, y); }, ters = (x, y, g, h) => { c.fillRect(x, y, g, h); c.fillStyle = '#fff'; }, duz = () => { c.fillStyle = '#000'; };
    /* durum çubuğu: çekim, pil, saat */ for (let i = 0; i < 5; i++) { if (i < V.cekim) c.fillRect(4 + i * 5, 13 - i * 2, 3, 2 + i * 2); else c.fillRect(4 + i * 5, 14, 3, 1); } c.strokeStyle = '#000'; c.lineWidth = 1; c.strokeRect(143.5, 4.5, 18, 9); c.fillRect(162, 7, 2, 4); c.fillRect(145, 6, Math.round(15 * V.pil), 6); yz(this.c.dunya.zaman.saatMetni, 84, 9, FB, 'center'); if (V.mesajlar.some((m) => !m.okundu)) { c.strokeRect(36.5, 4.5, 13, 9); c.beginPath(); c.moveTo(37, 5); c.lineTo(43, 10); c.lineTo(49, 5); c.stroke(); } c.fillRect(0, 18, W, 1); this._bolge = [];
    const bas = (t) => { ters(0, 20, W, 17); yz(t, 6, 29, FB); duz(); }, alt = (a, b) => { c.fillRect(0, H - 18, W, 1); yz(a, 5, H - 8, FB); yz(b, W - 5, H - 8, FB, 'right'); }, liste = (L, bos) => { u.n = L.length; if (!L.length) { yz(bos, 84, 100, F, 'center'); return; } u.i = Math.min(u.i ?? 0, L.length - 1); const b = Math.max(0, u.i - 6); L.slice(b, b + 7).forEach((t, k) => { const y = 41 + k * 21; this._bolge.push({ a: y, b: y + 21, i: b + k }); if (b + k === u.i) ters(0, y, W, 20); yz(t, 7, y + 11, b + k === u.i ? FB : F); duz(); }); };
    const metin = (M, y0, n) => { const L = this._sar(M, F, W - 14); u.enk = Math.max(0, L.length - n); u.k = Math.min(u.k ?? 0, u.enk); L.slice(u.k, u.k + n).forEach((t, i) => yz(t, 6, y0 + i * 15)); if (u.enk) { const h = (n * 15), bh = Math.max(10, h * n / L.length); c.fillRect(W - 4, y0 - 7 + (h - bh) * (u.k / u.enk), 3, bh); } };
    if (u.s === 'ana') { yz('ÇÖL HATTI', 84, 52, FB, 'center'); c.font = 'bold 34px Tahoma,Verdana,"DejaVu Sans",sans-serif'; c.textAlign = 'center'; c.fillText(this.c.dunya.zaman.saatMetni, 84, 92); yz(this.c.takvim?.baslik ?? '', 84, 120, F, 'center'); const n = V.mesajlar.filter((m) => !m.okundu).length; if (n) { ters(14, 138, W - 28, 22); yz(`${n} yeni mesaj`, 84, 150, FB, 'center'); duz(); } alt('Menü', ''); }
    else if (u.s === 'menu') { bas('Menü'); liste([`1 Mesajlar (${V.mesajlar.length})`, `2 Rehber (${V.rehber.length})`, '3 Son aramalar']); alt('Seç', 'Geri'); }
    else if (u.s === 'mesajlar') { bas('Mesajlar'); liste(V.mesajlar.map((m) => `${m.okundu ? ' ' : '•'} ${m.kim}`), 'Mesaj yok'); alt('Oku', 'Geri'); } else if (u.s === 'mesaj') { bas(u.m.kim); metin(u.m.metin, 48, 9); alt((u.k ?? 0) < u.enk ? 'Aşağı' : 'Tamam', 'Geri'); }
    else if (u.s === 'rehber') { bas('Rehber'); liste(V.rehber.map((r) => r.ad), 'Rehber boş'); alt('Ara', 'Geri'); } else if (u.s === 'aramalar') { bas('Son aramalar'); liste(V.aramalar.map((r) => r.ad), 'Kayıt yok'); alt('Ara', 'Geri'); }
    else if (u.s === 'cevir') { bas('Numara'); const n = this.num, b = n.length > 9 ? 17 : 23; yz(n, W - 8, 104, `bold ${b}px Tahoma,Verdana,"DejaVu Sans",sans-serif`, 'right'); c.fillRect(6, 122, W - 12, 1); alt('Ara', 'Sil'); }
    else if (u.s === 'ariyor') { bas('Aranıyor'); yz(u.ad, 84, 74, FB, 'center'); yz(u.no, 84, 92, F, 'center'); for (let i = 0; i < 4; i++) c.fillRect(62 + i * 12, 122, 6, i <= (this._nk ?? 0) ? 6 : 1); alt('', 'Kapat'); }
    else if (u.s === 'mesgul') { bas(u.ad); yz(u.yok ? 'Bu numara' : 'Hat meşgul', 84, 92, FB, 'center'); if (u.yok) yz('kullanılmıyor', 84, 110, FB, 'center'); alt('Tamam', ''); }
    else if (u.s === 'gorusme') { const s = Math.floor(u.t); ters(0, 20, W, 17); yz(u.ad.slice(0, 18), 6, 29, FB); yz(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, W - 5, 29, FB, 'right'); duz(); if (u.sec) { let y = 46; u.sec.forEach((t, i) => { const L = this._sar(`${i + 1} ${t}`, i === u.i ? FB : F, W - 14), h = L.length * 14 + 6; this._bolge.push({ a: y - 8, b: y - 5 + h, i }); if (i === u.i) ters(0, y - 8, W, h); L.forEach((q, k) => yz(q, 6 + (k ? 10 : 0), y + 1 + k * 14, i === u.i ? FB : F)); duz(); y += h + 3; }); alt('Söyle', 'Kapat'); } else { metin(u.metin ?? '', 48, 9); alt((u.k ?? 0) < u.enk ? 'Aşağı' : 'Devam', 'Kapat'); } }
    /* tek renk sıvı kristal: keskin piksel, hafif gölge */ const im = c.getImageData(0, 0, W, H), p = im.data, yan = this._isik > 0 || this.G, a = yan ? ACIK : SON, k = KOYU, N = W * H, K = this._kk ??= new Uint8Array(N); for (let i = 0; i < N; i++) K[i] = p[i * 4] < 158 ? 1 : 0; for (let i = 0; i < N; i++) { const g = K[i] ? 1 : i > W && K[i - W - 1] ? 0.13 : 0, x = i % W, kenar = 1 - 0.10 * Math.max(0, Math.abs(x / W - 0.5) * 2 - 0.5) - ((x + ((i / W) | 0)) & 1) * 0.012; for (let q = 0; q < 3; q++) p[i * 4 + q] = (a[q] * (1 - g) + k[q] * g) * kenar; p[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); this.m._ekran.needsUpdate = true;
  }
  sifirla() { this._sus(); document.body.classList.remove('telefonda'); this.G = null; this.acik = false; this.m.oku = false; this.S = [{ s: 'ana' }]; this.num = ''; }
  yikim() { this.m.yikim(); }
}
const yokMu = (d) => d === 'yok';
