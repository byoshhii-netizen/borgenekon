/* ============================================================
   AracTesisi.js — KIZILOVA ARAÇ TESİSİ (yalnız yapı)

   Kasabanın batısında, maden yolunun doğu yakasında. Uzun montaj
   salonunda üç istasyon vardır: şasi, kule takma, son kontrol.
   Kaynak kıvılcımı, tavan vinci ve perçin robotları üretim
   sürdükçe çalışır. Biten araç batı kapısından çıkar, yola iner,
   garaja kendi gider. Hesap modes/AracUretim.js'tedir.
   ============================================================ */
import * as THREE from 'three';
import { donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { buyukHangar } from './Meydan.js';
import { bayrakDiregi, levha } from './AskeriYapilar.js';
import { yolSerit, telOrgu, projektor } from './Cevre.js';
import * as P from './SanayiParca.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ARAC_TESISI = { x: -215.6, z: 330, g: 47, d: 56 };
const HOL = { x: -206, z: 330, g: 44, d: 26, h: 8.6 }, YS = 0x59633f, SAR = 0xd9a92e, CEL = 0x8f9894, KOY = 0x2f3632;
/** İstasyonların yeri: salonun kendi düzeninde x. Kapı yerel +Z. */
export const ISTASYON = [-13.5, 0, 13.5];

export class AracTesisi {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'arac-tesisi'; for (const k of ['carpisanlar', 'siperler', 'icZeminler', 'etkilesimler', 'kapilar', 'yolAlanlari', 'yetkiliYerleri', 'oynak']) this[k] = []; this.t = 0; this.calisiyor = 0;
    const T = ARAC_TESISI, Y = this.y = Math.max(0.3, arazi.yukseklik(T.x - 24, T.z)) + 0.08; arazi.duzleToplu([{ x: T.x, z: T.z, yarimG: T.g / 2, yarimD: T.d / 2, gecis: 9, y: Y }]); this.yolAlanlari.push(zeminKaydi(T.x, T.z, 0, T.g / 2, T.d / 2, 0, 0)); this.merkez = V(HOL.x, Y, HOL.z);
    this._saha(Y); this._hol(Y); donatimBitir(this, { ad: 'arac-tesisi-donatim', gorus: 90 }); this._oynayan(Y);
    /** Biten aracın çıktığı yer ve yola indiği nokta. */ this.cikis = V(HOL.x + 2, Y, HOL.z + 6.75); this.kapiOnu = V(HOL.x - HOL.d / 2 - 9, Y, HOL.z + 5); 
  }
  _saha(Y) {
    const T = ARAC_TESISI; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) donatim(this, T.x + (i - 1) * T.g / 3, T.z + (j - 0.5) * T.d / 2, (b, K) => { K.kutu(T.g / 3 + 0.02, 0.4, T.d / 2 + 0.02, 0, -0.142, 0, 'beton', (i + j) % 2 ? 0x918d80 : 0x8b877a, { atla: 'alt' }); }, { y: Y, ad: 'saha' }); this.icZeminler.push(zeminKaydi(T.x, T.z, 0, T.g / 2, T.d / 2, Y + 0.058, Y + 7, { acik: true }));
    yolSerit(this, [[-238, 330], [-247, 330]], 9, { renk: 0x66655f, dy: 0.10, cizgi: false });
    /* sahada: sarı şeritler, bekleme gözleri, çelik levha yığını, varil, ambalajlı motorlar */
    donatim(this, -229, 330, (b, K) => { for (const z of [-22, -17, -12, 12, 17, 22]) K.kutu(9, 0.006, 0.13, -3, 0.062, z, 'saten', SAR); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) K.kutu(1.1, 0.006, 0.16, 8 - i * 2.2, 0.062, s * 4.6, 'saten', 0xe6e3d6); }, { y: Y, ad: 'cizgi' });
    donatim(this, -204, 305.4, (b, K) => { for (let i = 0; i < 7; i++) K.kutu(5.6, 0.05, 2.2, -8, 0.22 + i * 0.075, 0, 'metal', i % 2 ? 0x7d8482 : 0x6d7472); for (const x of [-10.2, -5.8]) K.kutu(0.18, 0.18, 2.4, x, 0.12, 0, 'ahsap', 0x8a6a42); b.carp(-8, 0.4, 0, 5.8, 0.8, 2.4); for (let i = 0; i < 6; i++) { K.torna([[0.34, 0], [0.34, 1.9]], -1.4 + (i % 3) * 0.72, 0.42 + ((i / 3) | 0) * 0.66, 0.9, 'metal', 0x9aa09c, { rx: -PI / 2, s: 20 }); K.torna([[0.30, 0], [0.30, 1.92]], -1.4 + (i % 3) * 0.72, 0.42 + ((i / 3) | 0) * 0.66, 0.91, 'duz', 0x101112, { rx: -PI / 2, s: 18 }); } b.carp(-0.7, 0.6, 0, 2.6, 1.3, 2.2);
      for (let i = 0; i < 3; i++) { K.kutu(1.9, 0.16, 1.5, 4.4 + i * 2.6, 0.1, 0, 'ahsap', 0x9a7a4c); K.kutu(1.5, 0.95, 1.1, 4.4 + i * 2.6, 0.68, 0, 'saten', 0x3c4238); for (let j = 0; j < 4; j++) K.silindir(0.12, 0.12, 0.3, 3.95 + i * 2.6 + j * 0.3, 1.25, 0, 'metal', 0xb9bdb8, { s: 12 }); K.boru([[3.7 + i * 2.6, 1.0, 0.5], [3.7 + i * 2.6, 1.35, 0.2], [4.4 + i * 2.6, 1.42, 0], [5.1 + i * 2.6, 1.2, -0.3]], 0.07, 'metal', 0x8b8e8a, { s: 8 }); b.carp(4.4 + i * 2.6, 0.7, 0, 1.9, 1.4, 1.5); } }, { y: Y, ad: 'malzeme' });
    donatim(this, -224.4, 355.2, (b, K) => { for (let i = 0; i < 14; i++) { K.simit(0.46, 0.19, -9 + (i % 7) * 1.05, 0.25 + ((i / 7) | 0) * 0.38, 0, 'lastik', 0x1a1b1b, { rx: PI / 2, s: 22, k: 9 }); } b.carp(-5.8, 0.5, 0, 7.6, 1, 1.2); for (let i = 0; i < 5; i++) K.silindir(0.3, 0.3, 0.9, 1.2 + i * 0.68, 0.52, 0, 'boyaSac', [0x3f5a4a, 0x7a3a2a, 0x3f5a4a, 0x2f4a6a, 0x7a3a2a][i], { s: 18 }); b.carp(2.6, 0.5, 0, 3.6, 1, 0.8); bayrakDiregi(b, 8.4, 0, 9); levha(b, 'KIZILOVA ARAÇ TESİSİ', -13, 1.9, 0.6, 0, 5.2, 0.8); for (const s of [-2.2, 2.2]) K.kutu(0.12, 1.7, 0.12, -13 + s, 0.85, 0.55, 'metal', 0x55595a); }, { y: Y, ad: 'malzeme' });
    /* güneydoğu: boyahane bacası, kompresör, trafo */
    donatim(this, -194.8, 355, (b, K) => { K.torna([[0.8, 0], [0.8, 0.4], [0.55, 0.7], [0.46, 12.4], [0.56, 12.6], [0.56, 13.2]], 0, 0, 0, 'metal', 0x9aa09c, { s: 26 }); for (const y of [4, 8, 12]) K.simit(0.54, 0.05, 0, y, 0, 'saten', 0xa8261c, { rx: PI / 2, s: 22, k: 5 }); K.boru([[0, 3.2, 0], [-0.6, 3.6, -1.2], [-3, 4.4, -3.4]], 0.32, 'metal', CEL, { s: 14 }); b.carp(0, 6, 0, 1.5, 12, 1.5); K.kutu(2.6, 1.9, 1.7, -5, 1.0, 0.6, 'saten', KOY); for (let i = 0; i < 7; i++) K.kutu(0.05, 1.4, 1.74, -6.1 + i * 0.3, 1.0, 0.6, 'metal', 0x4a514c); K.torna([[0.02, 0], [0.62, 0.12], [0.62, 2.5], [0.02, 2.62]], -10.4, 1.0, 0.6, 'saten', 0xc9cdc6, { rz: -PI / 2, s: 26 }); b.carp(-5, 1, 0.6, 2.6, 2, 1.7); b.carp(-9.1, 0.8, 0.6, 2.8, 1.6, 1.3); }, { y: Y, ad: 'enerji' });
    { const x0 = T.x - T.g / 2, x1 = T.x + T.g / 2, z0 = T.z - T.d / 2 - 0.6, z1 = T.z + T.d / 2 + 0.6; telOrgu(this, x0, z0, x1, z0); telOrgu(this, x1, z1, x0, z1); telOrgu(this, x0, z0, x0, T.z - 8); telOrgu(this, x0, T.z + 8, x0, z1); } projektor(this, -236, 307, 9, 0.8); projektor(this, -236, 353, 9, -0.8);
  }
  _hol(Y) {
    const { x, z, g, d, h } = HOL; this.bina = buyukHangar(this, { x, z, aci: -PI / 2, y: Y + 0.06, g, d, h, mal: 'saten', nervur: 0x4d5a45, renk: 0xb3b9ae, tabela: 'KIZILOVA · ZIRHLI ARAÇ MONTAJ', yazi: { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#d9a92e' }, ic: (b) => { const I = b.i;
      /* istasyon zeminleri, kanal, raylar */ for (const sx of ISTASYON) { for (const s of [-1, 1]) { I.kutu(0.14, 0.012, 15.5, sx + s * 3.3, 0.012, 1.0, 'saten', SAR); I.kutu(0.12, 0.05, 15, sx + s * 1.5, 0.03, 1.0, 'metal', 0x55595a); } I.kutu(6.5, 0.012, 0.14, sx, 0.012, -6.8, 'saten', SAR); }
      /* birinci istasyon: şasi sehpası ve kaynak kabini */ { const X = ISTASYON[0]; for (const zz of [-3.4, 0, 3.4]) { for (const s of [-1, 1]) { I.kutu(0.30, 0.72, 0.30, X + s * 1.0, 0.36, zz, 'saten', 0xa8261c); I.kutu(0.7, 0.10, 0.5, X + s * 1.0, 0.05, zz, 'metal', KOY); } I.kutu(2.5, 0.16, 0.2, X, 0.80, zz, 'saten', 0xa8261c); }
        for (const s of [-1, 1]) { I.kutu(0.22, 0.34, 7.6, X + s * 0.55, 1.05, 0, 'metal', 0x4c524f); for (let i = 0; i < 6; i++) I.kutu(0.04, 0.06, 0.5, X + s * 0.68, 1.05, -3 + i * 1.2, 'duz', 0x15181a); } for (const zz of [-3.4, -1.7, 0, 1.7, 3.4]) I.kutu(1.2, 0.22, 0.18, X, 1.05, zz, 'metal', 0x565c59); for (const zz of [-2.5, 2.5]) { I.cubuk([X - 1.15, 0.9, zz], [X + 1.15, 0.9, zz], 0.08, 'metal', 0x2b2e2e, { s: 12 }); I.kure(0.22, X, 0.9, zz, 'metal', 0x2b2e2e, { s: 16 }); for (const s of [-1, 1]) I.torna([[0.10, 0], [0.24, 0.03], [0.24, 0.10], [0.10, 0.16]], X + s * 1.0, 0.9, zz, 'metal', 0x6d7472, { rz: s * -PI / 2, s: 20 }); } I.kutu(0.9, 0.7, 1.2, X, 1.5, 2.9, 'saten', 0x3c4238); for (let i = 0; i < 4; i++) I.silindir(0.09, 0.09, 0.2, X - 0.3 + (i % 2) * 0.6, 1.9, 2.6 + ((i / 2) | 0) * 0.6, 'metal', 0xb9bdb8, { s: 10 }); b.carp(X, 0.9, 0, 2.8, 1.8, 8); }
      /* duvar dibi: parça rafları, kule sehpası, namlu askısı */ for (let i = 0; i < 4; i++) { const X = -19 + i * 3.6, Z = -10.6; I.kutu(3.2, 0.08, 1.0, X, 0.9, Z, 'metal', CEL); I.kutu(3.2, 0.08, 1.0, X, 1.9, Z, 'metal', CEL); for (const s of [-1.55, 1.55]) for (const q of [-0.45, 0.45]) I.kutu(0.08, 2.6, 0.08, X + s, 1.3, Z + q, 'saten', 0x2f4a6a); for (let j = 0; j < 5; j++) { I.kutu(0.42, 0.34, 0.7, X - 1.2 + j * 0.6, 1.12, Z, 'saten', [0x59633f, 0x8a4a2a, 0x3c4238, 0x59633f, 0xa8261c][j]); I.silindir(0.16, 0.16, 0.5, X - 1.2 + j * 0.6, 2.14, Z, 'metal', 0x9aa09c, { rz: PI / 2, s: 14 }); } b.carp(X, 1.2, Z, 3.3, 2.5, 1.0); }
      for (let i = 0; i < 4; i++) { I.torna([[0.13, 0], [0.12, 2.4], [0.10, 4.9], [0.14, 4.95], [0.14, 5.3]], 8.4, 1.0 + i * 0.42, -11.0, 'saten', i % 2 ? YS : 0x4c524f, { rz: -PI / 2, s: 18 }); } for (const X of [9.4, 12.6]) { I.kutu(0.14, 2.8, 0.5, X, 1.4, -11.2, 'saten', SAR); for (let i = 0; i < 4; i++) I.kutu(0.5, 0.06, 0.6, X, 0.82 + i * 0.42, -11.0, 'metal', KOY); } b.carp(11, 1.4, -11, 6, 2.8, 0.9);
      /* denetim kürsüsü, pano */ I.kutu(2.4, 1.0, 0.8, 20.0, 0.5, 4.8, 'saten', KOY, { ry: -PI / 2 }); I.kutu(0.04, 0.6, 1.6, 20.3, 1.45, 4.8, 'saten', 0x1a1f1c); I.kutu(0.02, 0.5, 1.5, 20.27, 1.45, 4.8, 'isik', 0x7fc8a0); b.carp(20, 0.6, 4.8, 0.9, 1.2, 2.4); b.etkilesim('aracSiparis', 19.2, 0.8, 4.8, 2.4, 'ARAÇ TESİSİ · ÜRETİM VE SİPARİŞ');
      /* tavan vinci rayları */ for (const s of [-1, 1]) { I.kutu(g - 1.4, 0.34, 0.24, 0, h - 1.7, s * 7.6, 'saten', SAR); for (let i = 0; i < 5; i++) I.kutu(0.26, 0.5, 0.3, -g / 2 + 2 + i * (g - 4) / 4, h - 1.35, s * 7.6, 'metal', CEL); }
      /* basınçlı hava makaraları */ for (const X of [-6.6, 6.6]) { I.torna([[0.02, 0], [0.28, 0.02], [0.28, 0.16], [0.02, 0.18]], X, h - 2.6, 3, 'saten', 0xa8261c, { rz: PI / 2, s: 20 }); I.boru([[X, h - 2.7, 3], [X + 0.05, 3.4, 3.1], [X, 1.7, 3]], 0.016, 'duz', 0x141516, { s: 6 }); }
    } });
  }
  /** Vinç, robot kolları, kıvılcım. */
  _oynayan(Y) {
    const y0 = Y + 0.09, kok = this.salon = new THREE.Group(); kok.position.set(HOL.x, y0, HOL.z); kok.rotation.y = -PI / 2; this.nesne.add(kok); const ek = (f, ad, ust = kok) => { const g = P.parcaGrubu(f, ad); ust.add(g); g.traverse((n) => { n.raycast = () => {}; n.userData.birlestirme = false; }); return g; };
    this.vinc = ek((K) => { K.kutu(0.7, 0.5, 15.4, 0, 0, 0, 'saten', SAR); K.kutu(1.1, 0.5, 1.2, 0, -0.36, 0, 'saten', KOY); for (const s of [-1, 1]) K.kutu(1.4, 0.3, 0.5, 0, -0.1, s * 7.6, 'metal', KOY); }, 'vinc'); this.vinc.position.set(0, HOL.h - 1.3, 0);
    this.kanca = ek((K) => { for (const s of [-0.18, 0.18]) K.cubuk([s, 0, 0], [s * 0.5, 2.6, 0], 0.014, 'metal', 0x2b2e2e, { s: 5 }); K.kutu(0.42, 0.40, 0.24, 0, 0, 0, 'saten', SAR); K.simit(0.13, 0.03, 0, -0.32, 0, 'metal', 0x55595a, { s: 16 }); for (const [x, z] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]]) K.cubuk([0, -0.42, 0], [x, -1.15, z], 0.012, 'metal', 0x8b8e8a, { s: 4 }); }, 'kanca');
    this.robot = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(ISTASYON[0] + s * 2.5, 0, 0.4); kok.add(g); ek((K) => { K.torna([[0.42, 0], [0.42, 0.10], [0.30, 0.16], [0.26, 0.7]], 0, 0, 0, 'saten', 0xc9681e, { s: 24 }); }, 'robot', g); const k1 = new THREE.Group(); k1.position.y = 0.72; g.add(k1); ek((K) => { K.kure(0.26, 0, 0, 0, 'saten', KOY, { s: 18 }); K.torna([[0.16, 0], [0.12, 1.25]], 0, 0.1, 0, 'saten', 0xc9681e, { s: 18 }); }, 'robot', k1); const k2 = new THREE.Group(); k2.position.y = 1.4; k1.add(k2); ek((K) => { K.kure(0.19, 0, 0, 0, 'saten', KOY, { s: 16 }); K.torna([[0.12, 0], [0.08, 1.05]], 0, 0.05, 0, 'saten', 0xc9681e, { s: 16 }); K.torna([[0.05, 0], [0.03, 0.22]], 0, 1.08, 0, 'metal', 0x55595a, { s: 12 }); }, 'robot', k2); return { g, k1, k2, s }; });
    const kg = new THREE.BufferGeometry(), N = this.kN = 48; kg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); this.kivil = new THREE.Points(kg, new THREE.PointsMaterial({ color: new THREE.Color(6, 3.2, 1.1), size: 0.05, transparent: true, depthWrite: false })); this.kivil.frustumCulled = false; this.kivil.visible = false; this.kivil.raycast = () => {}; kok.add(this.kivil); this.kH = new Float32Array(N * 3); this.kT = new Float32Array(N).fill(-1); this.model = null; this._diz(0);
  }
  /** Örnek araçlar: ikinci istasyonda kulesi askıda, üçüncüde bitmiş hâli. aracKur dışarıdan verilir: dünya, araç motorunu tanımaz. */
  modelKoy(orta, son) { if (this.model) return; this.model = { orta, son }; for (const [m, i] of [[orta, 1], [son, 2]]) { if (!m) continue; m.kok.position.set(ISTASYON[i], 0, 0.4); m.kok.traverse((n) => { n.raycast = () => {}; n.userData.birlestirme = false; }); this.salon.add(m.kok); } if (orta?.kule) { this.kuleY0 = orta.kule.position.y; } }
  _diz(t) {
    const f = (t * 0.05) % 1, ortada = f < 0.45 ? 0 : f < 0.6 ? (f - 0.45) / 0.15 : f < 0.85 ? 1 : 1 - (f - 0.85) / 0.15, vx = ISTASYON[1] + ortada * -5.6; this.vinc.position.x = vx; const m = this.model?.orta, ini = 1 - THREE.MathUtils.smoothstep(f, 0.08, 0.40); if (m?.kule) { const y = this.kuleY0 + (f < 0.45 ? ini * 1.9 : 0); m.kule.position.y = y; this.kanca.position.set(vx, f < 0.45 ? y + 2.3 : 5.4, 0.2); } else this.kanca.position.set(vx, 5.0, 0.2); 
    for (const r of this.robot) { const q = t * 0.9 + r.s; r.g.rotation.y = r.s > 0 ? -PI / 2 + Math.sin(q * 0.5) * 0.5 : PI / 2 + Math.sin(q * 0.5) * 0.5; r.k1.rotation.x = 0.55 + Math.sin(q) * 0.14; r.k2.rotation.x = 1.25 + Math.cos(q * 0.8) * 0.18; }
  }
  /** @param {THREE.Vector3} k göz; uzaktayken hiçbir şey oynamaz */
  guncelle(dt, k) {
    const u = k ? Math.hypot(k.x - HOL.x, k.z - HOL.z) : 0, yak = u < 95; if (this.salon.visible !== u < 210) this.salon.visible = u < 210; if (!yak || !this.calisiyor) { this.kivil.visible = false; return; } this.t += dt; this._diz(this.t);
    /* kıvılcım: iki robotun ucundan */ const P0 = this.kivil.geometry.attributes.position, a = P0.array, w = this._w ??= V(), yak2 = Math.sin(this.t * 3.1) > -0.2; this.kivil.visible = true; for (let i = 0; i < this.kN; i++) { if ((this.kT[i] -= dt) <= 0) { if (!yak2) { a[i * 3 + 1] = -5; continue; } const r = this.robot[i % 2]; r.k2.updateWorldMatrix(true, false); r.k2.localToWorld(w.set(0, 1.3, 0)); this.salon.worldToLocal(w); a[i * 3] = w.x; a[i * 3 + 1] = w.y; a[i * 3 + 2] = w.z; const q = Math.random() * 6.28, v = 0.8 + Math.random() * 2.2; this.kH[i * 3] = Math.cos(q) * v; this.kH[i * 3 + 1] = Math.random() * 2.4; this.kH[i * 3 + 2] = Math.sin(q) * v; this.kT[i] = 0.25 + Math.random() * 0.5; } else { this.kH[i * 3 + 1] -= 9.8 * dt; for (let j = 0; j < 3; j++) a[i * 3 + j] += this.kH[i * 3 + j] * dt; if (a[i * 3 + 1] < 0.03) { a[i * 3 + 1] = 0.03; this.kH[i * 3 + 1] *= -0.3; } } } P0.needsUpdate = true;
  }
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const m = e.konum.distanceToSquared(k); if (m < e.yaricap ** 2 && m < u && Math.abs(e.konum.y - k.y) < 2) { u = m; en = e; } } return en; }
}
