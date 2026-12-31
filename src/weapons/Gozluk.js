/* ============================================================
   Gozluk.js — GENELKURMAY BAŞKANI'NIN GÜNEŞ GÖZLÜĞÜ

   Alt çarkından takılır, çıkarılır. Sağ el gözlüğü sapından
   tutup gözün önüne getirir. Takınca dünya camın bal rengine
   boyanır; göz alışır, birkaç saniyede renk normale döner.
   Çıkarınca ışık kısa bir an göz kamaştırır.
   Dışarıdan bakınca yüzündeki gözlük de gelir, gider (Benlik.js).
   Merkez, oturduğu başın uzayıdır: göz çizgisi y = 0,0615.
   ============================================================ */
import * as THREE from 'three';
import { elYap, elYonu } from './El.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { el, kistir } from '../core/Utils.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const GOZ = V(0, 0.0615, 0.098);
let MAL = null; const mal = () => (MAL ??= { al: new THREE.MeshStandardMaterial({ color: 0xc9a03a, roughness: 0.28, metalness: 0.9 }), uc: new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.4 }), ca: new THREE.MeshStandardMaterial({ color: 0x0b0a08, roughness: 0.05, metalness: 0.55, side: THREE.DoubleSide }), ic: new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }), pd: new THREE.MeshStandardMaterial({ color: 0x9c907a, roughness: 0.25, transparent: true, opacity: 0.6 }) });
/** Damla camın kenarı: üstü yayvan, altı elmacık kemiğine doğru sarkar. a: 0..2π */
const kenar = (a) => { const c = Math.cos(a), s = Math.sin(a), alt = Math.max(0, -s); return [0.0247 * Math.sign(c) * Math.abs(c) ** 0.86 + alt * alt * 0.0030, s > 0 ? 0.0150 * s ** 0.80 : -0.0262 * alt ** 0.94]; };
/** Yüze sarılan yüzey: (x, y) noktasının derinliği. */
const der = (x, y) => 0.1075 - 6.4 * x * x - 1.1 * (y - 0.0615) * (y - 0.0615) * 4 + Math.min(0, y - 0.0615) * 0.16;

/** Gözlüğün kendisi. saydam: birinci şahısta elde tutulurken camın içi görünür. */
export function gozlukKur(saydam = false) {
  const M = mal(), g = new THREE.Group(); g.name = 'gozluk'; const boru = (P, r, m = M.al, n = 24, kapali = false) => { const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => V(...p)), kapali), n, r, 7, kapali), m); g.add(q); return q; };
  for (const s of [-1, 1]) {
    const mx = 0.0345, my = 0.0600, n = 44, K = 5, P = [], I = [], yer = (x, y) => [s * (mx + x), my + y, der(mx + x, my + y)]; P.push(...yer(0, 0)); for (let k = 1; k <= K; k++) for (let i = 0; i < n; i++) { const [x, y] = kenar(i / n * 2 * PI), u = k / K, q = yer(x * u, y * u); q[2] += (1 - u * u) * 0.0022; P.push(...q); } P[2] += 0.0022;
    for (let i = 0; i < n; i++) I.push(0, 1 + i, 1 + (i + 1) % n); for (let k = 1; k < K; k++) for (let i = 0; i < n; i++) { const a = 1 + (k - 1) * n + i, b = 1 + (k - 1) * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); g.add(new THREE.Mesh(G, saydam ? M.ic : M.ca));
    boru(Array.from({ length: 30 }, (_, i) => { const [x, y] = kenar(i / 30 * 2 * PI); return yer(x * 1.02, y * 1.02); }), 0.00105, M.al, 72, true);
    /* menteşe, şakağı izleyen sap, kulağın arkasına inen uç */ const m0 = yer(0.0240, 0.0062), z0 = m0[2]; boru([m0, [s * 0.0640, my + 0.0085, z0 - 0.004], [s * 0.0690, my + 0.0105, z0 - 0.014]], 0.0013, M.al, 10); const h = new THREE.Mesh(new THREE.BoxGeometry(0.0034, 0.0044, 0.0052), M.al); h.position.set(s * 0.0688, my + 0.0104, z0 - 0.0135); g.add(h);
    boru([[s * 0.0690, my + 0.0106, z0 - 0.014], [s * 0.0760, my + 0.0150, 0.045], [s * 0.0800, my + 0.0200, 0.010]], 0.00095, M.al, 20); boru([[s * 0.0798, my + 0.0197, 0.013], [s * 0.0812, my + 0.0215, -0.004], [s * 0.0822, my + 0.0160, -0.018], [s * 0.0815, my + 0.0010, -0.028]], 0.0017, M.uc, 20);
    /* burun yastığı */ const pd = new THREE.Mesh(new THREE.SphereGeometry(0.0030, 12, 8), M.pd); pd.scale.set(0.42, 1.15, 0.8); pd.position.set(s * 0.0098, my - 0.0060, 0.0985); pd.rotation.set(0.2, s * 0.5, s * 0.25); g.add(pd); boru([[s * 0.0125, my + 0.0010, der(0.0125, my)], [s * 0.0112, my - 0.0015, 0.1010], [s * 0.0104, my - 0.0050, 0.0992]], 0.0005, M.al, 8);
  }
  /* köprü ve üst çubuk */ boru([[-0.0112, my0(0.0040), der(0.0112, 0.0640)], [0, my0(0.0062), 0.1092], [0.0112, my0(0.0040), der(0.0112, 0.0640)]], 0.00105, M.al, 14); boru([[-0.0270, my0(0.0150), der(0.027, 0.075)], [-0.0120, my0(0.0162), der(0.012, 0.076) + 0.0006], [0, my0(0.0166), 0.1076], [0.0120, my0(0.0162), der(0.012, 0.076) + 0.0006], [0.0270, my0(0.0150), der(0.027, 0.075)]], 0.00095, M.al, 22);
  g.traverse((n) => { n.castShadow = false; }); return g;
}
function my0(y) { return 0.0600 + y; }

const SURE = 1.35;
export class Gozluk {
  constructor(cephe) { this.c = cephe; this.t = -1; this.yon = 1; this.ton = 0; this.isi = 0; this.kok = new THREE.Group(); this.kok.name = 'gozluk-eli'; this.kok.visible = false; cephe.motor.silahSahnesi.add(this.kok); }
  /** Yüzünde mi? Kayıtta durur, ilk oyunda takılıdır. */
  get takili() { return oyun.kunye.gozluk !== false; }
  get acik() { return this.t >= 0; }
  /** 0..1: dışarıdan görünen kolun yüze kalkışı. */
  get e() { return this.acik ? Math.sin(kistir(this.t / SURE, 0, 1) * PI) ** 0.7 : 0; }
  degistir() {
    const c = this.c; if (this.acik) return; if (c.online?.acik) { c.hud.altyazi('Çevrimiçinde gözlüğü karakter ekranından seçersin.', 2600); return; }
    this.yon = this.takili ? -1 : 1; this.t = 0; this.oldu = false; if (!this.g) { this.g = gozlukKur(true); this.sag = elYap('sag'); this.kok.add(this.g, this.sag.grup); } if (!c._telsizElde) { c._telsizEldeAyarla('gozluk'); this.elde = true; } ses.savur?.(false);
  }
  _uygula() { const tak = this.yon > 0; oyun.kunye.gozluk = tak; oyun.kaydet?.(); ses.sarjor?.('kurma', this.c.oyuncu.konum); if (tak) { this.ton = 1; this.bek = 0.9; this.isi = 0; } else { this.isi = this.ton > 0.3 ? 0.5 : 1; this.ton = 0; } }
  guncelle(dt) {
    if (this.acik) {
      this.t += dt; const t = kistir(this.t / SURE, 0, 1), u = this.yon > 0 ? t : 1 - t; if (!this.oldu && (this.yon > 0 ? t > 0.72 : t > 0.24)) { this.oldu = true; this._uygula(); }
      const y = yum(0.02, 0.74, u), son = yum(0.70, 1, u); this.kok.visible = !this.c.motor.silahGizle && u < 0.985; const G = this.g;
      /* baş uzayı +z'ye, kamera -z'ye bakar: gözlük yarım tur döner */ G.rotation.set((1 - y) * 0.85, PI + (1 - y) * -0.75, (1 - y) * 0.35); A.copy(GOZ).applyEuler(G.rotation); B.set(0.045 * (1 - y), -0.36 * (1 - y) ** 1.6 - 0.004, -0.30 * (1 - y) ** 0.62 - 0.030 * (1 - son)); G.position.copy(B).sub(A); G.visible = u < 0.80;
      /* el sapın menteşesini iki parmakla tutar, takınca aşağı çekilir */ const H = this.sag; H.grup.rotation.copy(elYonu([-0.42, 0.66, -0.62], [0.55, 0.10, 0.83])); H.parmaklariAyarla([0.50, 0.62, 0.86, 1.0], 0.62); G.updateMatrix(); A.set(-0.0745, 0.0730, 0.058).applyMatrix4(G.matrix); if (son > 0) { A.x += son * 0.10; A.y -= son * 0.22; A.z -= son * 0.06; } A.z = Math.min(A.z, -0.045); H.kiskacla(A, false); H.kolBagla(B.set(0.40, -0.52, 0.02));
      if (this.t >= SURE) { this.t = -1; this.kok.visible = false; if (this.elde) { this.elde = false; if (this.c._telsizElde === 'gozluk') this.c._telsizEldeAyarla(false); } }
    }
    /* göz alışır */ if (this.ton > 0) { if ((this.bek -= dt) <= 0) this.ton = Math.max(0, this.ton - dt / 6.5); } if (this.isi > 0) this.isi = Math.max(0, this.isi - dt / 2.4); this._perde();
  }
  _perde() {
    const a = this.ton > 0 || this.isi > 0; if (!a && !this._ac) return; if (!this.p) { this.p = el('div', { id: 'gozluk-cam', 'aria-hidden': 'true' }, el('i'), el('b')); document.querySelector('#sahne').after(this.p); [this.cam, this.isk] = this.p.children; }
    this._ac = a; this.p.style.display = a ? 'block' : 'none'; if (!a) return; const k = this.ton < 1 ? this.ton * this.ton * (3 - 2 * this.ton) : 1; this.cam.style.opacity = k.toFixed(3); this.isk.style.opacity = (this.isi ** 1.6 * 0.62 * (1 - 0.9 * (this.c.dunya.zaman?.geceOrani ?? 0))).toFixed(3);
  }
  sifirla() { this.t = -1; this.ton = this.isi = 0; this.kok.visible = false; if (this.elde) { this.elde = false; if (this.c._telsizElde === 'gozluk') this.c._telsizEldeAyarla(false); } this._perde(); }
}
