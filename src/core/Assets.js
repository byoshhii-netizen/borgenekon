/* ============================================================
   BORGENEKON — varlık üretimi
   Dokular, kaplamalar ve sprite'lar çalışma anında canvas
   üzerinde üretilir. Harici dosya bağımlılığı yoktur.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from './Settings.js';
import { rastgele, tohumluRastgele, gurultu2B, fbm, kistir } from './Utils.js';

class VarlikDeposu {
  constructor() {
    this.dokular = new Map();
    this.malzemeler = new Map();
    this._maxAniso = 4;
  }

  hazirla(render) {
    this._maxAniso = render.capabilities.getMaxAnisotropy?.() ?? 4;
  }

  _anizo() {
    return Math.min(Number(ayarlar.al('anizotropik')) || 1, this._maxAniso);
  }

  _tuval(boyut) {
    const c = document.createElement('canvas');
    c.width = c.height = boyut;
    return { c, g: c.getContext('2d') };
  }

  _doku(c, { tekrar = 1, renkUzayi = true } = {}) {
    const d = new THREE.CanvasTexture(c);
    d.wrapS = d.wrapT = THREE.RepeatWrapping;
    d.repeat.set(tekrar, tekrar);
    d.anisotropy = this._anizo();
    if (renkUzayi) d.colorSpace = THREE.SRGBColorSpace;
    d.generateMipmaps = true;
    d.minFilter = THREE.LinearMipmapLinearFilter;
    return d;
  }

  /** Önbellekli doku üretimi. */
  dokuAl(ad, uretici, secenek = {}) {
    const anahtar = `${ad}@${ayarlar.dokuCozunurluk}`;
    if (this.dokular.has(anahtar)) return this.dokular.get(anahtar);
    const boyut = secenek.boyut ?? ayarlar.dokuCozunurluk;
    const { c, g } = this._tuval(boyut);
    uretici(g, boyut);
    const d = this._doku(c, secenek);
    this.dokular.set(anahtar, d);
    return d;
  }

  /* ---------------- zemin ---------------- */

  toprakDokusu() {
    return this.dokuAl('toprak', (g, b) => {
      const rnd = tohumluRastgele(1337);
      const gur = gurultu2B(rnd);
      const img = g.createImageData(b, b);
      const olcek = 14 / b * 32;
      for (let y = 0; y < b; y++) {
        for (let x = 0; x < b; x++) {
          const n = fbm(gur, x * olcek, y * olcek, 5, 0.52, 2.1);
          const n2 = fbm(gur, x * olcek * 4 + 90, y * olcek * 4 + 40, 3, 0.5, 2);
          // kuru bozkır toprağı: kahve-haki tonları
          let r = 118 + n * 54 + n2 * 16;
          let gg = 102 + n * 46 + n2 * 14;
          let bb = 74 + n * 30 + n2 * 10;
          // seyrek çakıl
          if (rnd() > 0.9965) { r += 52; gg += 50; bb += 48; }
          // koyu çatlak damarları
          const catlak = Math.abs(fbm(gur, x * olcek * 2.2 + 310, y * olcek * 2.2, 2, 0.6, 2) - 0.5);
          if (catlak < 0.035) { r *= 0.72; gg *= 0.72; bb *= 0.74; }
          const i = (y * b + x) * 4;
          img.data[i] = kistir(r, 0, 255);
          img.data[i + 1] = kistir(gg, 0, 255);
          img.data[i + 2] = kistir(bb, 0, 255);
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      // seyrek ot tutamları
      g.globalAlpha = 0.5;
      for (let i = 0; i < b * 1.4; i++) {
        const x = rastgele(0, b), y = rastgele(0, b);
        g.strokeStyle = `rgba(${90 + rastgele(0, 40) | 0},${104 + rastgele(0, 46) | 0},${48 + rastgele(0, 28) | 0},.8)`;
        g.lineWidth = rastgele(0.6, 1.5);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + rastgele(-3, 3), y - rastgele(2, 7));
        g.stroke();
      }
      g.globalAlpha = 1;
    }, { tekrar: 1 });
  }

  toprakNormal() {
    return this.dokuAl('toprakNormal', (g, b) => {
      const rnd = tohumluRastgele(4242);
      const gur = gurultu2B(rnd);
      const img = g.createImageData(b, b);
      const olcek = 20 / b * 32;
      const yuk = (x, y) => fbm(gur, x * olcek, y * olcek, 4, 0.5, 2);
      for (let y = 0; y < b; y++) {
        for (let x = 0; x < b; x++) {
          const dx = yuk(x + 1, y) - yuk(x - 1, y);
          const dy = yuk(x, y + 1) - yuk(x, y - 1);
          const i = (y * b + x) * 4;
          img.data[i] = kistir(128 - dx * 480, 0, 255);
          img.data[i + 1] = kistir(128 - dy * 480, 0, 255);
          img.data[i + 2] = 240;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { renkUzayi: false });
  }

  /* ---------------- kaya / beton / metal ---------------- */

  kayaDokusu() {
    return this.dokuAl('kaya', (g, b) => {
      const rnd = tohumluRastgele(77);
      const gur = gurultu2B(rnd);
      const img = g.createImageData(b, b);
      const olcek = 26 / b * 32;
      for (let y = 0; y < b; y++) {
        for (let x = 0; x < b; x++) {
          const n = fbm(gur, x * olcek, y * olcek, 5, 0.55, 2.3);
          const v = 96 + n * 72;
          const i = (y * b + x) * 4;
          img.data[i] = kistir(v * 1.02, 0, 255);
          img.data[i + 1] = kistir(v * 0.99, 0, 255);
          img.data[i + 2] = kistir(v * 0.93, 0, 255);
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    });
  }

  betonDokusu() {
    return this.dokuAl('beton', (g, b) => {
      const rnd = tohumluRastgele(909);
      g.fillStyle = '#9b988f';
      g.fillRect(0, 0, b, b);
      // lekeler
      for (let i = 0; i < b * 3; i++) {
        const x = rastgele(0, b), y = rastgele(0, b), r = rastgele(1, b / 14);
        const t = rastgele(-22, 22) | 0;
        g.fillStyle = `rgba(${155 + t},${152 + t},${143 + t},.2)`;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      // çatlaklar
      g.strokeStyle = 'rgba(60,58,54,.5)';
      for (let i = 0; i < 7; i++) {
        g.lineWidth = rastgele(0.6, 1.8);
        g.beginPath();
        let x = rastgele(0, b), y = rastgele(0, b);
        g.moveTo(x, y);
        for (let k = 0; k < 9; k++) {
          x += rastgele(-b / 9, b / 9); y += rastgele(-b / 9, b / 9);
          g.lineTo(x, y);
        }
        g.stroke();
      }
      // kir
      const grad = g.createLinearGradient(0, 0, 0, b);
      grad.addColorStop(0, 'rgba(60,55,45,.18)');
      grad.addColorStop(1, 'rgba(0,0,0,.05)');
      g.fillStyle = grad; g.fillRect(0, 0, b, b);
    });
  }

  metalDokusu() {
    return this.dokuAl('metal', (g, b) => {
      g.fillStyle = '#4a5157';
      g.fillRect(0, 0, b, b);
      for (let i = 0; i < b * 5; i++) {
        const y = rastgele(0, b);
        g.strokeStyle = `rgba(255,255,255,${rastgele(0.01, 0.055)})`;
        g.lineWidth = rastgele(0.4, 1.2);
        g.beginPath(); g.moveTo(0, y); g.lineTo(b, y + rastgele(-1, 1)); g.stroke();
      }
      // pas lekeleri
      for (let i = 0; i < 24; i++) {
        const x = rastgele(0, b), y = rastgele(0, b), r = rastgele(2, b / 10);
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, 'rgba(124,62,24,.42)');
        grd.addColorStop(1, 'rgba(124,62,24,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    });
  }

  /** Tel örgü — saydam alfa kanalı ile. */
  telOrguDokusu() {
    const anahtar = 'telOrgu@' + ayarlar.dokuCozunurluk;
    if (this.dokular.has(anahtar)) return this.dokular.get(anahtar);
    const b = 128;
    const { c, g } = this._tuval(b);
    g.clearRect(0, 0, b, b);
    g.strokeStyle = 'rgba(150,156,160,.95)';
    g.lineWidth = 2.2;
    const adim = b / 8;
    for (let i = -8; i <= 16; i++) {
      g.beginPath(); g.moveTo(i * adim, 0); g.lineTo(i * adim + b, b); g.stroke();
      g.beginPath(); g.moveTo(i * adim, b); g.lineTo(i * adim + b, 0); g.stroke();
    }
    const d = this._doku(c, { tekrar: 1 });
    d.wrapS = d.wrapT = THREE.RepeatWrapping;
    this.dokular.set(anahtar, d);
    return d;
  }

  /** Düşman kıyafeti için desenli kumaş. */
  kumasDokusu(ad, renkler) {
    return this.dokuAl('kumas_' + ad, (g, b) => {
      g.fillStyle = renkler[0];
      g.fillRect(0, 0, b, b);
      for (let k = 1; k < renkler.length; k++) {
        g.fillStyle = renkler[k];
        for (let i = 0; i < 34; i++) {
          const x = rastgele(0, b), y = rastgele(0, b);
          g.beginPath();
          const n = 7;
          for (let j = 0; j <= n; j++) {
            const a = (j / n) * Math.PI * 2;
            const r = rastgele(b / 22, b / 8);
            const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
            j === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
          }
          g.closePath(); g.fill();
        }
      }
      // dokuma dokusu
      g.globalAlpha = 0.09;
      for (let y = 0; y < b; y += 2) {
        g.fillStyle = y % 4 === 0 ? '#000' : '#fff';
        g.fillRect(0, y, b, 1);
      }
      g.globalAlpha = 1;
    });
  }

  /* ---------------- sprite'lar ---------------- */

  /** Namlu alevi — merkezden dışa yıldız parlaması. */
  namluAlevi() {
    const anahtar = 'namluAlevi';
    if (this.dokular.has(anahtar)) return this.dokular.get(anahtar);
    const b = 128;
    const { c, g } = this._tuval(b);
    const m = b / 2;
    const grd = g.createRadialGradient(m, m, 0, m, m, m);
    grd.addColorStop(0, 'rgba(255,255,236,1)');
    grd.addColorStop(0.18, 'rgba(255,226,140,.95)');
    grd.addColorStop(0.42, 'rgba(255,152,44,.55)');
    grd.addColorStop(0.7, 'rgba(190,70,12,.18)');
    grd.addColorStop(1, 'rgba(120,40,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, b, b);
    // ışınlar
    g.strokeStyle = 'rgba(255,238,180,.55)';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rastgele(-0.2, 0.2);
      g.lineWidth = rastgele(1.5, 5);
      g.beginPath(); g.moveTo(m, m);
      g.lineTo(m + Math.cos(a) * m * rastgele(0.5, 0.98), m + Math.sin(a) * m * rastgele(0.5, 0.98));
      g.stroke();
    }
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    this.dokular.set(anahtar, d);
    return d;
  }

  /** Yumuşak duman/toz bulutu. */
  dumanSprite() {
    const anahtar = 'duman';
    if (this.dokular.has(anahtar)) return this.dokular.get(anahtar);
    const b = 128, { c, g } = this._tuval(b), m = b / 2;
    const grd = g.createRadialGradient(m, m, 0, m, m, m);
    grd.addColorStop(0, 'rgba(255,255,255,.62)');
    grd.addColorStop(0.45, 'rgba(230,228,220,.3)');
    grd.addColorStop(1, 'rgba(210,206,196,0)');
    g.fillStyle = grd; g.fillRect(0, 0, b, b);
    for (let i = 0; i < 26; i++) {
      const x = rastgele(b * .2, b * .8), y = rastgele(b * .2, b * .8), r = rastgele(6, b / 5);
      const g2 = g.createRadialGradient(x, y, 0, x, y, r);
      g2.addColorStop(0, 'rgba(255,255,255,.14)');
      g2.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = g2; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    this.dokular.set(anahtar, d);
    return d;
  }

  /** Mermi deliği kaplaması. */
  mermiDeligi() {
    const anahtar = 'mermiDeligi';
    if (this.dokular.has(anahtar)) return this.dokular.get(anahtar);
    const b = 64, { c, g } = this._tuval(b), m = b / 2;
    g.clearRect(0, 0, b, b);
    // dış toz halkası
    const grd = g.createRadialGradient(m, m, 1, m, m, m);
    grd.addColorStop(0, 'rgba(18,16,14,.95)');
    grd.addColorStop(0.3, 'rgba(40,36,32,.78)');
    grd.addColorStop(0.62, 'rgba(120,112,100,.3)');
    grd.addColorStop(1, 'rgba(140,132,120,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(m, m, m, 0, Math.PI * 2); g.fill();
    // merkez delik
    g.fillStyle = 'rgba(8,7,6,.98)';
    g.beginPath(); g.arc(m, m, m * 0.26, 0, Math.PI * 2); g.fill();
    // çatlaklar
    g.strokeStyle = 'rgba(30,27,24,.6)';
    for (let i = 0; i < 7; i++) {
      const a = rastgele(0, Math.PI * 2);
      g.lineWidth = rastgele(0.6, 1.8);
      g.beginPath(); g.moveTo(m + Math.cos(a) * m * .22, m + Math.sin(a) * m * .22);
      g.lineTo(m + Math.cos(a) * m * rastgele(.5, .9), m + Math.sin(a) * m * rastgele(.5, .9));
      g.stroke();
    }
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    this.dokular.set(anahtar, d);
    return d;
  }

  /** Kan sıçraması parçacığı. */
  kanSprite() {
    const anahtar = 'kan';
    if (this.dokular.has(anahtar)) return this.dokular.get(anahtar);
    const b = 64, { c, g } = this._tuval(b), m = b / 2;
    const grd = g.createRadialGradient(m, m, 0, m, m, m);
    grd.addColorStop(0, 'rgba(176,14,8,.95)');
    grd.addColorStop(0.55, 'rgba(126,8,4,.55)');
    grd.addColorStop(1, 'rgba(90,4,2,0)');
    g.fillStyle = grd; g.fillRect(0, 0, b, b);
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    this.dokular.set(anahtar, d);
    return d;
  }

  /** Dürbün camı vinyeti (dairesel maske + artı tel). */
  durbunCami() {
    const anahtar = 'durbun';
    if (this.dokular.has(anahtar)) return this.dokular.get(anahtar);
    const b = 512, { c, g } = this._tuval(b), m = b / 2;
    g.fillStyle = '#000'; g.fillRect(0, 0, b, b);
    g.globalCompositeOperation = 'destination-out';
    const grd = g.createRadialGradient(m, m, m * 0.3, m, m, m * 0.47);
    grd.addColorStop(0, 'rgba(0,0,0,1)');
    grd.addColorStop(0.82, 'rgba(0,0,0,1)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, b, b);
    g.globalCompositeOperation = 'source-over';
    // artı tel
    g.strokeStyle = 'rgba(12,12,12,.9)';
    g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(m, m * 0.56); g.lineTo(m, m * 0.9); g.stroke();
    g.beginPath(); g.moveTo(m, m * 1.1); g.lineTo(m, m * 1.44); g.stroke();
    g.beginPath(); g.moveTo(m * 0.56, m); g.lineTo(m * 0.9, m); g.stroke();
    g.beginPath(); g.moveTo(m * 1.1, m); g.lineTo(m * 1.44, m); g.stroke();
    // mil işaretleri
    g.lineWidth = 1.6;
    for (let i = 1; i <= 4; i++) {
      const y = m + i * 18;
      const w = i % 2 === 0 ? 11 : 6;
      g.beginPath(); g.moveTo(m - w, y); g.lineTo(m + w, y); g.stroke();
    }
    const d = new THREE.CanvasTexture(c);
    this.dokular.set(anahtar, d);
    return d;
  }

  /* ---------------- gökyüzü ---------------- */

  gokyuzuDokusu(saatDilimi = 'safak') {
    return this.dokuAl('gok_' + saatDilimi, (g, b) => {
      const renkler = {
        safak: [['#0d2235', 0], ['#2d4a63', .34], ['#8c6a52', .62], ['#d79a62', .8], ['#f0c48a', 1]],
        gunduz: [['#2a5f96', 0], ['#5d93c2', .45], ['#9cc0da', .78], ['#cfe0ea', 1]],
        aksam: [['#111a2c', 0], ['#33304f', .32], ['#7b4a52', .6], ['#c06a4a', .82], ['#e39a5e', 1]]
      }[saatDilimi] ?? [['#0d2235', 0], ['#f0c48a', 1]];
      const grd = g.createLinearGradient(0, 0, 0, b);
      for (const [renk, duruk] of renkler) grd.addColorStop(duruk, renk);
      g.fillStyle = grd; g.fillRect(0, 0, b, b);
      // bulut şeritleri
      g.globalAlpha = 0.17;
      for (let i = 0; i < 26; i++) {
        const y = rastgele(b * 0.1, b * 0.72);
        const h = rastgele(2, b / 26);
        const w = rastgele(b / 6, b);
        const x = rastgele(-w / 2, b);
        const grd2 = g.createLinearGradient(x, 0, x + w, 0);
        grd2.addColorStop(0, 'rgba(255,255,255,0)');
        grd2.addColorStop(.5, 'rgba(255,246,232,.9)');
        grd2.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grd2;
        g.beginPath();
        g.ellipse(x + w / 2, y, w / 2, h, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }, { tekrar: 1 });
  }

  /* ---------------- malzemeler ---------------- */

  /** Önbellekli malzeme. */
  malzemeAl(ad, uretici) {
    if (this.malzemeler.has(ad)) return this.malzemeler.get(ad);
    const m = uretici();
    this.malzemeler.set(ad, m);
    return m;
  }

  temizle() {
    for (const d of this.dokular.values()) d.dispose?.();
    for (const m of this.malzemeler.values()) m.dispose?.();
    this.dokular.clear();
    this.malzemeler.clear();
  }
}

export const varliklar = new VarlikDeposu();
