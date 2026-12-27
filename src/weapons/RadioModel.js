/* ============================================================
   BORGENEKON — birlik telsizi (el modeli)

   Telsiz artık GERÇEKTEN elde tutulur: ekranın sağ altından
   gelen bir önkol, gövdeyi saran bir el, başparmak bas-konuş
   (PTT) düğmesinin üstünde. Duruş silahla aynı kurallara uyar —
   yürürken sallanır, koşarken aşağı iner, nefesle oynar,
   konuşurken ağza kalkar.

   Eskiden model göz hizasında, ekranın solunda, hiç sallanmayan
   bir nesne olarak duruyordu; elde tutulmuş gibi görünmüyordu.
   ============================================================ */

import * as THREE from 'three';
import { elYap } from './El.js';
import { pahliKutu, yanProfil, torna } from './Shapes.js';
import { tufekMalzemeleri } from './TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { yaklas, kistir } from '../core/Utils.js';

/* Duruşlar (silah kamerası uzayında) */
const DINLENME_KONUM = new THREE.Vector3(0.078, -0.098, -0.300);
const DINLENME_ACI = new THREE.Euler(-0.09, -0.62, 0.15);
const KONUSMA_KONUM = new THREE.Vector3(0.040, -0.052, -0.245);
const KONUSMA_ACI = new THREE.Euler(-0.27, -0.52, 0.05);
const KOSU_KONUM = new THREE.Vector3(0.112, -0.238, -0.350);
/* Tutuş: parmak açıları telsizin GERÇEK kutusuna göre sayısal
   çözüldü (gövde 66×144×37 mm). Avuç arkada, dört parmak ucu sol
   kenara basar, başparmak sağ yanda konuşma mandalının üstünde.
   Eskiden kutu elden büyüktü ve parmak uçları ekranın içinden
   çıkıyordu; telsiz ele "gömülmüş" görünüyordu. */
const EL_BUKUM = [[0.69, 0.89, 0.42, 0.08], [0.60, 1.05, 0.62, 0.05], [0.72, 1.00, 0.51, 0.02], [0.52, 1.25, 0.32, -0.02]];
const KUTU_ELDE = { konum: new THREE.Vector3(0.0164, -0.0453, -0.0097), aci: new THREE.Euler(-0.3795, -0.1744, -0.1315) };
const BAS_DUR = [-0.306, -0.575, 0.339, 0.203], BAS_BAS = [-0.24, -0.575, 0.40, 0.30];
const GEN = 0.066, YUK = 0.144, DER = 0.037;
const KOSU_ACI = new THREE.Euler(0.26, -0.95, 0.46);

export class TelsizModeli {
  constructor(sahne) {
    this.grup = new THREE.Group();
    this.grup.name = 'birlik-telsizi';
    this.grup.visible = false;

    /* taşıyıcı: duruş/sallanma burada uygulanır, model ölçeği
       ayrı kalsın diye iki katman var */
    this.tasiyici = new THREE.Group();
    this.grup.add(this.tasiyici);

    this._konusma = 0;
    this._hedefKonusma = 0;
    this._kosuOran = 0;
    this._yurumeFazi = 0;
    this._sallanma = new THREE.Vector2();
    this._malzemeler = [];
    this._geometriler = [];
    this._dokular = [];
    this._hedefKonum = new THREE.Vector3();
    this._hedefAci = new THREE.Euler();
    sahne.add(this.grup); this._model(); this._elKur();
  }

  /** Cihazın kendisi. Radyasyon ölçer (OlcerModel.js) burayı değiştirir, eli ve duruşu paylaşır. */
  _model() {
    /* ---------------- malzemeler ---------------- */
    const T = tufekMalzemeleri();
    const mal = (renk, puruz, metal, yuzey) => { const m = silahYuzeyi(new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal }), yuzey); this._malzemeler.push(m); return m; };
    const govde = mal(0x3c4334, 0.72, 0.08, { tane: 0.34, asinma: 0.12 }), koyu = mal(0x1c1f1c, 0.80, 0.06, { tane: 0.30 });
    const lastik = T.kaucuk, celik = T.celik, turuncu = mal(0xc9541c, 0.55, 0.05, { tane: 0.12 });
    const duz = (o) => { const m = new THREE.MeshBasicMaterial(o); this._malzemeler.push(m); return m; };
    const G = new THREE.Group(); this.tasiyici.add(G);
    const k = (g, y, d, m, x, yy, z, pah = 0.0016, h = G) => { const q = pahliKutu(g, y, d, m, x, yy, z, pah); h.add(q); return q; };
    const tor = (p, m, x, y, z, dilim = 22, h = G) => { const q = torna(p, m, 0, 0, 0, dilim); q.rotation.z = Math.PI / 2; q.position.set(x, y, z); h.add(q); return q; };
    const ON = DER / 2;

    /* gövde: üstte telsiz bloğu, altta sürgülü batarya */
    k(GEN, 0.090, DER, govde, 0, 0.027, 0, 0.0045);
    k(GEN, 0.052, DER * 0.98, koyu, 0, -0.0455, 0, 0.0045);
    k(GEN * 0.99, 0.0016, DER * 0.965, T.bosluk, 0, -0.0186, 0, 0.0004);
    k(0.020, 0.006, 0.004, celik, 0, -0.0665, ON - 0.0005, 0.001);                       // batarya mandalı
    for (let i = 0; i < 5; i++) k(GEN * 0.70, 0.0022, 0.0016, govde, 0, -0.030 - i * 0.0062, ON - 0.0004, 0.0006);
    /* darbe köşeleri: ince lastik kuşak */
    for (const x of [-1, 1]) { k(0.0052, 0.082, DER * 0.62, lastik, x * (GEN / 2 - 0.0012), 0.026, -0.002, 0.0018); for (let i = 0; i < 9; i++) k(0.0016, 0.0024, DER * 0.56, koyu, x * (GEN / 2 + 0.0014), -0.006 + i * 0.0078, -0.002, 0.0006); }

    /* ön yüz: hoparlör ızgarası, ekran, tuşlar */
    k(GEN * 0.86, 0.0225, 0.0030, koyu, 0, 0.0585, ON, 0.0012);
    for (let i = 0; i < 6; i++) k(GEN * 0.70, 0.0013, 0.0020, T.bosluk, 0, 0.0500 + i * 0.0034, ON + 0.0012, 0.0004);
    k(GEN * 0.86, 0.0290, 0.0034, koyu, 0, 0.0300, ON, 0.0014);
    k(GEN * 0.76, 0.0220, 0.0010, T.bosluk, 0, 0.0304, ON + 0.0015, 0.0003);
    const tuval = document.createElement('canvas'); tuval.width = 384; tuval.height = 168;
    this._tuval = tuval; this._ekran = new THREE.CanvasTexture(tuval); this._ekran.colorSpace = THREE.SRGBColorSpace; this._dokular.push(this._ekran);
    this._ekranCiz(false);
    const ek = new THREE.Mesh(new THREE.PlaneGeometry(GEN * 0.735, 0.0208), duz({ map: this._ekran })); ek.position.set(0, 0.0304, ON + 0.0022); ek.userData.birlestirme = false; G.add(ek);
    const tusDoku = document.createElement('canvas'); tusDoku.width = 384; tusDoku.height = 210;
    { const c = tusDoku.getContext('2d'); c.fillStyle = '#20231f'; c.fillRect(0, 0, 384, 210); c.textAlign = 'center'; c.textBaseline = 'middle';
      ['1', '2', '3', 'MENÜ', '4', '5', '6', '▲', '7', '8', '9', '▼'].forEach((t, i) => { const x = 8 + (i % 4) * 94, y = 7 + Math.floor(i / 4) * 68; c.fillStyle = i % 4 === 3 ? '#4a4f3e' : '#2f332d'; c.beginPath(); c.roundRect(x, y, 86, 58, 9); c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#d9dcc8'; c.font = `600 ${t.length > 2 ? 21 : 32}px "Arial Narrow", Arial`; c.fillText(t, x + 43, y + 31); }); }
    const td = new THREE.CanvasTexture(tusDoku); td.colorSpace = THREE.SRGBColorSpace; this._dokular.push(td);
    const tusMal = new THREE.MeshStandardMaterial({ map: td, roughness: 0.75 }); this._malzemeler.push(tusMal);
    const tk = new THREE.Mesh(new THREE.PlaneGeometry(GEN * 0.80, 0.0290), tusMal); tk.position.set(0, -0.0010, ON + 0.0012); tk.userData.birlestirme = false; G.add(tk);

    /* üst: anten, kanal ve ses düğmesi, imdat düğmesi, lamba */
    const U = YUK / 2;
    k(GEN * 0.94, 0.0060, DER * 0.90, koyu, 0, U + 0.0012, 0, 0.0018);
    tor([[0, 0.0098], [0.006, 0.0098], [0.008, 0.0080], [0.020, 0.0072], [0.022, 0.0058]], koyu, -0.0205, U + 0.003, 0);
    tor([[0, 0.0050], [0.070, 0.0043], [0.135, 0.0034], [0.150, 0.0030], [0.154, 0.0012]], lastik, -0.0205, U + 0.024, 0, 14);
    for (let i = 0; i < 4; i++) tor([[0, 0.0056], [0.0015, 0.0059], [0.003, 0.0055]], koyu, -0.0205, U + 0.028 + i * 0.0045, 0, 14);
    for (const [x, r, h] of [[0.004, 0.0075, 0.0125], [0.0225, 0.0064, 0.0150]]) { tor([[0, r], [h - 0.002, r * 0.94], [h, r * 0.80], [h, 0.0002]], koyu, x, U + 0.004, 0.001, 20); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k(0.0011, h * 0.72, 0.0011, lastik, x + Math.cos(a) * r, U + 0.004 + h * 0.42, 0.001 + Math.sin(a) * r, 0.0003); } k(0.0010, 0.0008, r * 0.8, turuncu, x, U + 0.0045 + h, 0.001 + r * 0.4, 0.0002); }
    tor([[0, 0.0040], [0.0040, 0.0040], [0.0048, 0.0030], [0.0048, 0.0002]], turuncu, -0.0055, U + 0.004, -0.0105, 16);
    this._lamba = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 10, 6), duz({ color: 0x2e4a20 })); this._lamba.position.set(0.0135, U + 0.0048, ON - 0.0065); this._lamba.userData.birlestirme = false; G.add(this._lamba);

    /* arka: kemer klipsi */
    k(0.024, 0.062, 0.0030, celik, 0, 0.018, -ON - 0.0075, 0.0010); k(0.024, 0.012, 0.0080, koyu, 0, 0.046, -ON - 0.0035, 0.0014);

    /* sol yan: iki yan tuş; sağ yan: bas-konuş mandalı */
    for (const y of [0.050, 0.036]) k(0.0032, 0.0095, 0.0115, lastik, -GEN / 2 - 0.0010, y, 0.001, 0.0010);
    this.ptt = new THREE.Group(); this.tasiyici.add(this.ptt);
    k(0.0046, 0.034, 0.0165, turuncu, GEN / 2 + 0.0016, 0.030, 0.001, 0.0016, this.ptt);
    for (let i = 0; i < 5; i++) k(0.0012, 0.0016, 0.0130, lastik, GEN / 2 + 0.0040, 0.020 + i * 0.0050, 0.001, 0.0004, this.ptt);

    /* bilek kayışı */
    const egri = new THREE.CatmullRomCurve3([[0.022, -0.070, -0.010], [0.030, -0.088, -0.014], [0.026, -0.116, -0.008], [0.014, -0.120, 0.000], [0.010, -0.096, -0.002], [0.018, -0.072, -0.008]].map((p) => new THREE.Vector3(...p)));
    G.add(new THREE.Mesh(new THREE.TubeGeometry(egri, 30, 0.0017, 6), lastik));

    grubuBirlestir(G, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } });
    this.tasiyici.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; } });

  }

  _elKur() {
    /* ---------------- el ----------------
       KUTU_ELDE kutunun el içindeki yeridir; tersi elin telsize
       göre yerini verir. Kutunun eksenleri ele göre (X parmaklara,
       ön yüz avucun karşısına, yukarısı başparmağa) olduğundan önce
       telsizin kendi eksenlerine çevrilir. */
    const el = elYap('sag'); this._el = el;
    const B = new THREE.Matrix4().compose(KUTU_ELDE.konum, new THREE.Quaternion().setFromEuler(KUTU_ELDE.aci), new THREE.Vector3(1, 1, 1)).invert();
    const D = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0)).transpose();
    B.premultiply(D).decompose(el.grup.position, el.grup.quaternion, el.grup.scale);
    el.parmaklariAyarla(EL_BUKUM, BAS_DUR);
    this.tasiyici.add(el.grup);

    this.grup.position.copy(DINLENME_KONUM);
    this.grup.rotation.copy(DINLENME_ACI);
  }

  elde(gorunur) {
    this.grup.visible = gorunur;
    if (gorunur) {
      // her çıkarışta duruş baştan başlasın
      this._kosuOran = 0;
      this._sallanma.set(0, 0);
      this.grup.position.copy(DINLENME_KONUM);
      this.grup.rotation.copy(DINLENME_ACI);
    } else {
      this.konus(false);
      this._konusma = 0;
    }
  }

  konus(etkin = true) {
    this._hedefKonusma = etkin ? 1 : 0;
  }

  /**
   * @param {number} dt
   * @param {object} [baglam] oyuncunun silah bağlamı. Verilirse telsiz
   *   yürüyüş sallanması, koşu duruşu ve nefesle birlikte oynar.
   */
  guncelle(dt, baglam = null) {
    this._konusma = yaklas(this._konusma, this._hedefKonusma, 8, dt);
    const p = this._konusma * this._konusma * (3 - 2 * this._konusma);

    const konum = this._hedefKonum.lerpVectors(DINLENME_KONUM, KONUSMA_KONUM, p);
    const aci = this._hedefAci;
    aci.set(
      THREE.MathUtils.lerp(DINLENME_ACI.x, KONUSMA_ACI.x, p),
      THREE.MathUtils.lerp(DINLENME_ACI.y, KONUSMA_ACI.y, p),
      THREE.MathUtils.lerp(DINLENME_ACI.z, KONUSMA_ACI.z, p)
    );

    if (!this.grup.visible) {
      this.grup.position.copy(konum);
      this.grup.rotation.copy(aci);
      return;
    }

    if (baglam) {
      const hiz = baglam.hareketHizi ?? 0;
      const siddet = kistir(hiz / 5.2, 0, 1);

      /* --- koşu duruşu: telsiz indirilir --- */
      const kosuHedef = (baglam.kosuyor && siddet > 0.25) ? 1 : 0;
      this._kosuOran = yaklas(this._kosuOran, kosuHedef, 7, dt);
      const k = this._kosuOran * (1 - p * 0.8);
      if (k > 0.001) {
        konum.lerp(KOSU_KONUM, k * 0.9);
        aci.x = THREE.MathUtils.lerp(aci.x, KOSU_ACI.x, k * 0.9);
        aci.y = THREE.MathUtils.lerp(aci.y, KOSU_ACI.y, k * 0.9);
        aci.z = THREE.MathUtils.lerp(aci.z, KOSU_ACI.z, k * 0.9);
      }

      /* --- yürüyüş sallanması --- */
      this._yurumeFazi += dt * (baglam.kosuyor ? 11.5 : 7.4) * Math.max(siddet, 0.001);
      konum.x += Math.sin(this._yurumeFazi) * 0.016 * siddet;
      konum.y += Math.abs(Math.cos(this._yurumeFazi)) * 0.013 * siddet;
      aci.z += Math.sin(this._yurumeFazi) * 0.05 * siddet;

      /* --- fare sallanması (sway) --- */
      const hedefSX = kistir(-(baglam.fareDx ?? 0) * 0.0016, -0.035, 0.035);
      const hedefSY = kistir(-(baglam.fareDy ?? 0) * 0.0016, -0.035, 0.035);
      this._sallanma.x = yaklas(this._sallanma.x, hedefSX, 7, dt);
      this._sallanma.y = yaklas(this._sallanma.y, hedefSY, 7, dt);
      konum.x += this._sallanma.x;
      konum.y += this._sallanma.y;
      aci.y += this._sallanma.x * 0.9;
      aci.x += this._sallanma.y * 0.9;

      /* --- nefes --- */
      const nefes = (baglam.zaman ?? 0) * 1.35;
      konum.x += Math.sin(nefes) * 0.0026;
      konum.y += Math.sin(nefes * 1.7) * 0.0030;

      /* --- yatma / yana yaslanma --- */
      const yat = baglam.yatmaOrani ?? 0;
      if (yat > 0.001) { konum.y -= 0.05 * yat; konum.z += 0.04 * yat; aci.x += 0.1 * yat; }
      const yan = baglam.yanEgim ?? 0;
      if (Math.abs(yan) > 0.001) { konum.x -= yan * 0.04; aci.z += yan * 0.15; }

      /* --- zıplama / düşme --- */
      if (baglam.dikeyHiz !== undefined) {
        konum.y -= kistir(baglam.dikeyHiz * 0.011, -0.055, 0.055);
      }
    }

    /* --- konuşurken hafif titreşim (eli hissettirir) --- */
    if (p > 0.02) {
      const t = (baglam?.zaman ?? 0) * 26;
      konum.y += Math.sin(t) * 0.0014 * p;
      aci.z += Math.sin(t * 1.3) * 0.008 * p;
    }

    const yumusak = 1 - Math.exp(-16 * dt);
    this.grup.position.lerp(konum, yumusak);
    this.grup.rotation.x = yaklas(this.grup.rotation.x, aci.x, 16, dt);
    this.grup.rotation.y = yaklas(this.grup.rotation.y, aci.y, 16, dt);
    this.grup.rotation.z = yaklas(this.grup.rotation.z, aci.z, 16, dt);

    /* başparmak mandala basar, lamba kırmızıya döner, ekran GÖNDER yazar */
    this.ptt.position.x = yaklas(this.ptt.position.x, p > 0.5 ? -0.0016 : 0, 18, dt);
    if (this._el) {
      this._el.basparmakAyarla(BAS_DUR.map((v, i) => v + (BAS_BAS[i] - v) * p));
      this._el.kolBagla();
    }
    const gonder = p > 0.5;
    if (gonder !== this._gonder) { this._gonder = gonder; this._lamba.material.color.setHex(gonder ? 0xff3a1c : 0x2e4a20); this._ekranCiz(gonder); }
  }

  _ekranCiz(gonder) {
    const c = this._tuval.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 168);
    g.addColorStop(0, gonder ? '#c9a05a' : '#a9bd86'); g.addColorStop(1, gonder ? '#a97e3c' : '#8ba36c'); c.fillStyle = g; c.fillRect(0, 0, 384, 168);
    c.fillStyle = '#141a0e'; c.textBaseline = 'middle'; c.textAlign = 'left';
    for (let i = 0; i < 5; i++) c.fillRect(14 + i * 9, 30 - i * 4, 6, 8 + i * 4);
    c.font = '600 20px "Arial Narrow", Arial'; c.fillText(gonder ? 'GÖNDERİYOR' : 'ŞİFRELİ', 72, 26);
    c.strokeStyle = '#141a0e'; c.lineWidth = 3; c.strokeRect(326, 15, 38, 19); c.fillRect(364, 20, 5, 9); c.fillRect(330, 19, 24, 11);
    c.font = '700 60px "Arial Narrow", Arial'; c.fillText('KNL 06', 14, 84);
    c.font = '600 26px "Arial Narrow", Arial'; c.fillText('46.250', 296, 92); c.fillRect(14, 118, 356, 2);
    c.font = '600 24px "Arial Narrow", Arial'; c.fillText('BÖLÜK HATTI', 14, 142); c.textAlign = 'right'; c.fillText('5W', 370, 142);
    this._ekran.needsUpdate = true;
  }

  yikim() {
    this.grup.parent?.remove(this.grup);
    const gorulen = new Set();
    for (const g of this._geometriler) {
      if (gorulen.has(g)) continue;
      gorulen.add(g);
      g.dispose?.();
    }
    for (const m of this._malzemeler) m.dispose?.();
    for (const d of this._dokular) d.dispose?.();
  }
}
