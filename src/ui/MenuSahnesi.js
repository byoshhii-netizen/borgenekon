/* ============================================================
   MenuSahnesi.js — ANA MENÜNÜN CANLI ARKA PLANI

   Gün batmış, gök kurşun gibi, havada kül var. Karakolda bir tim
   varil ateşinin başında bekliyor. Aynı dünya, aynı askerler; tek
   sıcak renk ateşin kendisidir. Kamera çok yavaş süzülür, fareyle
   hafifçe kayar.

   Gizli olay: sağ alttaki sarı levhaya basılırsa, "tufan" yazılırsa
   ya da menüde uzun süre beklenirse sıradağın ardına Tufan düşer.
   Önce ışık gelir, sesi saniyeler sonra; askerler dönüp bakar, ateş
   savrulur, kül kar gibi yağmaya başlar, sayaç cızırdar.

   Menüden çıkınca her şey gizlenir, saat ve hava eski hâline döner.
   ============================================================ */

import * as THREE from 'three';
import { Asker } from '../entities/Friendly.js';
import { MantarBulut } from '../entities/MantarBulut.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { yaklas, kistir, $ } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

/* [tür, x, z, bakış] — kadraja göre dizildi; ateş (0.5, 2.6) */
const TIM = [['onbasi', 0.80, 0.0, -3.0], ['er', 1.62, 3.5, -0.80], ['makineli', -0.95, 5.2, 0.55], ['nisanci', 5.2, 6.6, -2.3]];
const YER = [6, 86], SAAT = 18.62, ATES = [0.50, 2.6], KUL = 1100, KUTU = new THREE.Vector3(26, 11, 26), BEKLE = 95;

const KUL_VS = /* glsl */`attribute vec4 aK; uniform float uT, uYog; uniform vec3 uM, uB; varying float vA;
void main(){ vec3 h = vec3(sin(uT * .5 + aK.w * 40.) * .5 - uT * .32, -uT * (.28 + aK.w * .42), cos(uT * .4 + aK.w * 60.) * .5 + uT * .12);
  vec3 p = mod(aK.xyz * uB + h - uM, uB) - uB * .5 + uM; vec4 v = viewMatrix * vec4(p, 1.); float u = -v.z; vA = step(aK.w, uYog) * smoothstep(.25, 1.1, u) * smoothstep(13., 7., u) * (.45 + aK.w * .5);
  gl_PointSize = min(9., (10. + fract(aK.w * 91.) * 20.) / u); gl_Position = projectionMatrix * v; }`;
const KUL_FS = /* glsl */`uniform vec3 uRenk; varying float vA; void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .22, length(d * vec2(1., 1.5))); if (a * vA < .02) discard; gl_FragColor = vec4(uRenk, a * vA); }`;
const ALEV_VS = /* glsl */`varying vec2 vU; void main(){ vU = uv; vec4 m = modelMatrix * vec4(0., 0., 0., 1.); vec3 y = normalize(vec3(cameraPosition.x - m.x, 0., cameraPosition.z - m.z)), s = vec3(y.z, 0., -y.x); gl_Position = projectionMatrix * viewMatrix * vec4(m.xyz + s * position.x + vec3(0., position.y, 0.), 1.); }`;
const ALEV_FS = /* glsl */`uniform float uT, uG; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec2 p = vec2((vU.x - .5) * 2., vU.y); p.x += (n(vec2(p.y * 3., uT * 1.7)) - .5) * .55 * p.y + uG * p.y * p.y; float g = n(vec2(p.x * 3.2, p.y * 3.4 - uT * 3.1)) * .6 + n(vec2(p.x * 7., p.y * 7. - uT * 5.2)) * .4, w = (1. - p.y) * (.62 + .25 * p.y), k = 1. - smoothstep(w * .35, w, abs(p.x)); float a = smoothstep(.12, .62, k * (.55 + g) - p.y * .62); vec3 c = mix(vec3(1.2, .22, .03), vec3(3.2, 1.7, .55), smoothstep(.25, 1., a * (1.15 - p.y))); gl_FragColor = vec4(c * a, a); }`;

export class MenuSahnesi {
  constructor(oyunNesnesi) {
    this.o = oyunNesnesi; this.acik = false; this.askerler = null; this.t = 0; this.fare = new THREE.Vector2(); this.f = new THREE.Vector2(); this._hedef = new THREE.Vector3(); this.bos = 0; this.yazilan = ''; this.sars = 0; this.kul = 0.32; this.dusen = 0;
    window.addEventListener('mousemove', (e) => { this.fare.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); this.bos = 0; });
    window.addEventListener('keydown', (e) => { this.bos = 0; if (!this.acik || e.key?.length !== 1 || e.target?.tagName === 'INPUT') return; this.yazilan = (this.yazilan + e.key.toLocaleLowerCase('tr-TR')).slice(-5); if (this.yazilan === 'tufan') this.tufan(); });
    $('#menu-levha')?.addEventListener('click', () => this.tufan());
  }

  _kur() {
    const { dunya, motor } = this.o, kok = this.kok = new THREE.Group(); kok.name = 'menu-sahnesi';
    /* varil: paslı, ağzı kırık, çevresinde odun ve kasa */
    const ax = YER[0] + ATES[0], az = YER[1] - ATES[1], y0 = dunya.yukseklik(ax, az), K = new Kurucu(KATMAN); this.ates = new THREE.Vector3(ax, y0 + 0.86, az);
    K.torna([[0.02, 0.02], [0.285, 0], [0.29, 0.28], [0.302, 0.29], [0.29, 0.31], [0.288, 0.56], [0.302, 0.57], [0.288, 0.59], [0.284, 0.84], [0.298, 0.855], [0.27, 0.85], [0.262, 0.5]], 0, 0, 0, 'metal', 0x5f3b26, { s: 30 }); for (let i = 0; i < 9; i++) { const a = i * 0.698; K.silindir(0.025, 0.025, 0.02, Math.cos(a) * 0.288, 0.16 + (i % 3) * 0.02, Math.sin(a) * 0.288, 'isik', 0xff6a1e, { rx: Math.PI / 2, ry: 0, rz: a, s: 8 }); } for (let i = 0; i < 5; i++) { const a = i * 1.3; K.cubuk([Math.cos(a) * 0.12, 0.5, Math.sin(a) * 0.12], [Math.cos(a + 0.4) * 0.3, 1.02 + (i % 2) * 0.1, Math.sin(a + 0.4) * 0.3], 0.028, 'ahsap', 0x1c130c, { s: 6 }); }
    for (let i = 0; i < 7; i++) K.silindir(0.05, 0.055, 0.6, 0.66 + (i % 4) * 0.105, 0.06 + (i > 3 ? 0.1 : 0), 0.35, 'ahsap', [0x5f4d35, 0x4a3a28][i % 2], { rx: Math.PI / 2, s: 8 }); K.it(-0.75, 0, 0.42, 0.5); for (const q of [0.05, 0.15, 0.25]) { for (const s of [-1, 1]) { K.kutu(0.52, 0.075, 0.014, 0, q, s * 0.17, 'ahsap', 0x6d5538); K.kutu(0.014, 0.075, 0.34, s * 0.26, q, 0, 'ahsap', 0x6d5538); } } K.kutu(0.5, 0.012, 0.33, 0, 0.29, 0, 'ahsap', 0x5a452c); K.cek();
    const g = new THREE.Group(); K.bitir(g, yapiMalzemeleri(), { ad: 'menu-varil' }); g.position.set(ax, y0, az); kok.add(g);
    this.uA = { uT: { value: 0 }, uG: { value: 0 } }; const geo = new THREE.PlaneGeometry(0.78, 1.25); geo.translate(0, 0.56, 0); const alev = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: ALEV_VS, fragmentShader: ALEV_FS, uniforms: this.uA, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); alev.position.set(ax, y0 + 0.66, az); alev.renderOrder = 8; alev.frustumCulled = false; alev.raycast = () => {}; kok.add(alev);
    /* kül ve kıvılcım */ const kum = (n, renk, B, ekle) => { const G = new THREE.BufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aK', new THREE.BufferAttribute(a, 4)); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const u = { uT: { value: 0 }, uYog: { value: 1 }, uM: { value: new THREE.Vector3() }, uB: { value: B }, uRenk: { value: new THREE.Color(renk) } }, m = new THREE.Points(G, new THREE.ShaderMaterial({ vertexShader: KUL_VS, fragmentShader: KUL_FS, uniforms: u, transparent: true, depthWrite: false, blending: ekle ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 9; kok.add(m); return u; };
    this.uK = kum(KUL, 0x9b9890, KUTU, false); this.uS = kum(46, 0xff8a3a, new THREE.Vector3(1.1, 2.6, 1.1), true);
    motor.sahne.add(kok);
  }

  ac() {
    if (this.acik) return; this.acik = true; this.bos = 0;
    const { dunya, motor } = this.o, z = dunya.zaman; this.yedek = z.kayitVerisi(); this.yedekDur = z.duraklatildi;
    z.duraklatildi = true; z.kayittanYukle({ saat: SAAT, hava: 'kapali' }); if (!this.kok) this._kur(); this.kok.visible = true;
    if (!this.askerler) {
      this.askerler = TIM.map(([tur, x, zz, yaw]) => {
        const a = new Asker(tur, dunya, { nobetNoktasi: new THREE.Vector3(YER[0] + x, 0, YER[1] - zz) });
        const p = new THREE.Vector3(YER[0] + x, 0, YER[1] - zz); p.y = dunya.yukseklik(p.x, p.z); a.dogur(p); a.yaw = a.hedefYaw = yaw; a._menuYaw = a._menuYaw0 = yaw; return a;
      });
    }
    for (const a of this.askerler) { a._menuYaw = a._menuYaw0; a.kok.visible = true; motor.golge?.hareketli?.add(a.kok); for (const n of ['dostIsareti', 'isimEtiketi', 'canBariGrup']) if (a[n]) a[n].visible = false; }
    /* baş üstü oklar ve isimler menüde görünmez; oyunda her kare
       yeniden hesaplandıkları için geri açmak gerekmez */
    motor.sahne.traverse((n) => { if (n.isSprite && n.userData.basUstu) n.visible = false; });
    dunya.gorunurlukAyarla?.(true); motor.golge?.tazele?.(); this.t = 0; this.guncelle(0.016, 0);
  }

  kapat() {
    if (!this.acik) return; this.acik = false; this._tufanBitir();
    const { dunya, motor } = this.o; for (const a of this.askerler ?? []) { a.kok.visible = false; motor.golge?.hareketli?.delete(a.kok); } if (this.kok) this.kok.visible = false; const l = motor.parlamaIsiklari?.[0]; if (l) l.intensity = 0;
    dunya.zaman.duraklatildi = this.yedekDur; dunya.zaman.kayittanYukle(this.yedek); motor.golge?.tazele?.();
  }

  /* ---------------- gizli olay ---------------- */
  tufan() {
    if (!this.acik || this.tf) return; const { motor, dunya } = this.o; this.bulut ??= new MantarBulut(motor.sahne); const p = new THREE.Vector3(YER[0] - 34, 6, -1090); p.y = dunya.yukseklik(p.x, p.z); this.bulut.baslat(p, 1.0); this.tf = { t: 0, ses: 0, far: motor.kamera.far }; motor.kamera.far = Math.max(motor.kamera.far, 2200); motor.kamera.updateProjectionMatrix();
    const f = $('#nukleer-flas'); if (f) { f.style.zIndex = 119; f.style.transition = 'none'; f.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity 3.6s ease-out'; f.style.opacity = 0; })); } $('#ana-menu')?.classList.add('tufan'); this.dusen++; const L = $('#menu-levha'); if (L) L.title = this.dusen > 2 ? 'Yeter artık.' : 'Tufan'; ses.parcaKis?.('menu', 0.25, 0.4);
  }
  _tufanBitir() { const T = this.tf; if (!T) return; this.tf = null; const k = this.o.motor.kamera; k.far = T.far; k.updateProjectionMatrix(); this.bulut.t = -1; this.bulut.kok.visible = false; const f = $('#nukleer-flas'); if (f) { f.style.zIndex = ''; f.style.opacity = 0; } const m = $('#ana-menu'); m?.classList.remove('tufan', 'sarsil'); this.sars = 0; }
  _tufanAdim(dt) {
    const T = this.tf; if (!T) return 0; T.t += dt; this.bulut.guncelle(dt, this.o.dunya.zaman); const m = $('#ana-menu');
    /* ses ışıktan sonra gelir */ for (const [s, g] of [[2.6, 3.2], [3.1, 2.4], [3.9, 1.6]]) if (T.t >= s && (T.son ?? 0) < s) { ses.patlama?.(null, g); this.sars = 1; m?.classList.add('sarsil'); } T.son = T.t; if (this.sars < 0.12) m?.classList.remove('sarsil');
    /* sayaç */ if (T.t > 5 && T.t < 40 && Math.random() < dt * (3 + Math.min(26, (T.t - 5) * 2.2)) * (T.t > 28 ? (40 - T.t) / 12 : 1)) this._tik(); if (T.t > 62) this._tufanBitir(); return Math.exp(-T.t * 0.2);
  }
  _tik() { if (!ses.hazir) return; const c = ses.ctx, t = c.currentTime, b = this._tb ??= (() => { const n = 220, B = c.createBuffer(1, n, c.sampleRate), d = B.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 26); return B; })(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 0.05 + Math.random() * 0.06; s.connect(g); g.connect(ses.anaKazanc ?? ses.ana ?? c.destination); s.start(t); }

  guncelle(dt, zaman) {
    const { dunya, motor } = this.o, k = motor.kamera; this.t += dt; if (document.hasFocus() && (this.bos += dt) > BEKLE && !this.tf && document.querySelector('#ana-menu.aktif')) { this.bos = -240; this.tufan(); }
    this.f.x = yaklas(this.f.x, this.fare.x, 2.2, dt); this.f.y = yaklas(this.f.y, this.fare.y, 2.2, dt); const isik = this._tufanAdim(dt), T = this.tf, bak = T && T.t > 0.7;
    for (const [i, a] of this.askerler.entries()) {
      /* patlamaya dönüp bakarlar, sonra yavaşça ateşe dönerler */ const hy = bak && T.t < 34 + i * 3 ? Math.atan2(YER[0] - 34 - a.konum.x, -1090 - a.konum.z) : a._menuYaw0; let f = hy - a._menuYaw; f = Math.atan2(Math.sin(f), Math.cos(f)); a._menuYaw += f * (1 - Math.exp(-dt * (bak ? 2.4 - i * 0.35 : 0.8)));
      a.hiz.set(0, 0, 0); a.yaw = a._menuYaw + Math.sin(this.t * 0.21 + i * 2.1) * 0.07; a.kok.position.copy(a.konum); a.kok.rotation.set(0, a.yaw, 0);
      a._animasyon(dt, zaman + i * 1.7); if (a.kafaGrup) { a.kafaGrup.rotation.y = bak ? 0 : Math.sin(this.t * 0.33 + i * 1.9) * 0.30; a.kafaGrup.rotation.x = bak ? -0.12 : 0.05 + Math.sin(this.t * 0.27 + i) * 0.05; }
      for (const n of ['dostIsareti', 'isimEtiketi', 'canBariGrup']) if (a[n]) a[n].visible = false;
    }
    /* ateş ışığı: parlama havuzundan ödünç */ this.sars = Math.max(0, this.sars - dt * 0.42); const l = motor.parlamaIsiklari?.[0], ti = 0.78 + Math.sin(this.t * 11.3) * 0.08 + Math.sin(this.t * 17.9 + 1) * 0.07 + Math.sin(this.t * 5.1) * 0.07; if (l) { l.color.setHex(0xff8a3c); l.distance = 15; l.decay = 1.7; l.intensity = 17 * ti * (1 - this.sars * 0.6); l.position.set(this.ates.x + Math.sin(this.t * 7) * 0.05, this.ates.y + 0.5, this.ates.z); }
    this.uA.uT.value = this.t; this.uA.uG.value = yaklas(this.uA.uG.value, this.sars * 1.6 + 0.12, 5, dt); this.kul = yaklas(this.kul, T ? kistir((T.t - 6) / 10, 0.32, 1) : 0.32, 0.4, dt); this.uK.uT.value += dt * (1 + this.sars * 7); this.uK.uYog.value = this.kul; this.uK.uM.value.copy(k.position); this.uK.uRenk.value.setHex(0x9b9890).lerp(new THREE.Color(0xffd2a0), isik * 0.7); this.uS.uT.value -= dt * 2.1; this.uS.uM.value.copy(this.ates).add(this._ks ??= new THREE.Vector3(0, 1.1, 0));
    const s = Math.sin(this.t * 0.055), y0 = dunya.yukseklik(YER[0], YER[1]), q = this.sars * this.sars, tr = (h) => (Math.sin(this.t * h) + Math.sin(this.t * h * 1.73 + 2)) * 0.5 * q;
    k.position.set(YER[0] - 0.62 + s * 0.42 + this.f.x * 0.22 + tr(37) * 0.05, y0 + 1.46 + Math.sin(this.t * 0.08) * 0.05 - this.f.y * 0.10 + tr(43) * 0.05, YER[1] + 2.95 + Math.cos(this.t * 0.05) * 0.12);
    this._hedef.set(YER[0] - 0.10 + this.f.x * 0.45 + tr(29) * 0.08, y0 + 1.50 - this.f.y * 0.18 + tr(31) * 0.08, YER[1] - 3.2); k.lookAt(this._hedef);
    if (Math.abs(k.fov - 40) > 0.05) { k.fov = 40; k.updateProjectionMatrix(); }
    k.updateMatrixWorld(true); motor.golgeTakip?.(k.position); dunya.guncelle(dt, zaman, k.position); motor.vinyet(0.52); motor.kanDurumu(0);
  }
}
