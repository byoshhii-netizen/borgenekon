/* ============================================================
   BORGENEKON — küçük harita ve harekât haritası
   Küçük harita sağ altta; H ile büyük harita açılır.
   Büyük haritada kaydırma, yakınlaştırma ve işaretleme var.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { $, el, kistir, katmanGoster } from '../core/Utils.js';
import { BOLGE, SIZMA_Z, SINIR_Z, HAT_UZUNLUK, GECIT_GENISLIK } from '../world/World.js';
import { SINIR_ACIKLIKLARI } from '../world/BorderLine.js';

export class Harita {
  constructor(dunya, oyuncu) {
    this.dunya = dunya;
    this.oyuncu = oyuncu;
    this.isaretler = [];
    this.havaIsaretleri = [];
    this.havaDestekModu = false;

    /* --- küçük harita --- */
    this.kucukTuval = el('canvas', { width: 420, height: 420 });
    $('#hud-harita .harita-cerceve').append(this.kucukTuval);
    this.kg = this.kucukTuval.getContext('2d');
    this.kucukOlcek = 1.0;     // 1 px = 1 m (zoom)
    this.kucukMenzil = 95;     // metre yarıçap

    /* --- büyük harita --- */
    this.buyukTuval = $('#bh-canvas');
    this.bg = this.buyukTuval.getContext('2d');
    this.buyukAcik = false;
    this.zoom = 1.6;
    this.merkez = new THREE.Vector2(0, 20);
    this.arac = 'tasi';
    this._suruyor = false;
    this._sonFare = { x: 0, y: 0 };

    /* --- arazi önbelleği (yükseklik gölgelendirmesi) --- */
    this._araziOnbellek = null;
    this._araziOnbellekHazirla();

    this._olaylariBagla();
  }

  /* ------------------------------------------------------------
     Arazi arka planı (bir kez üretilir)
     ------------------------------------------------------------ */
  _araziOnbellekHazirla() {
    /* Tek geçişte: yükseklik alanı okunur, ondan gölgeleme ve
       eş yükselti çizgileri aynı dizi üzerinden türetilir.
       (Yükseklik fonksiyonu pahalı olduğu için yalnızca bir kez
       örneklenir.) */
    const b = 288;
    const c = el('canvas', { width: b, height: b });
    const g = c.getContext('2d');
    const kapsam = this.dunya.arazi.boyut;
    const adim = kapsam / b;
    const img = g.createImageData(b, b);

    // 1) yükseklik alanı
    const yuk = new Float32Array(b * b);
    for (let py = 0; py < b; py++) {
      const z = (py / b - 0.5) * kapsam;
      for (let px = 0; px < b; px++) {
        const x = (px / b - 0.5) * kapsam;
        yuk[py * b + px] = this.dunya.yukseklik(x, z);
      }
    }

    // 2) gölgeleme + eş yükselti
    const esAralik = 6;
    for (let py = 0; py < b; py++) {
      for (let px = 0; px < b; px++) {
        const i = py * b + px;
        const y = yuk[i];
        const yL = yuk[py * b + Math.max(0, px - 1)];
        const yR = yuk[py * b + Math.min(b - 1, px + 1)];
        const yU = yuk[Math.max(0, py - 1) * b + px];
        const yD = yuk[Math.min(b - 1, py + 1) * b + px];

        // yüzey normaliyle kuzeybatıdan ışık
        const nx = (yL - yR) / (2 * adim);
        const nz = (yU - yD) / (2 * adim);
        const uzunluk = Math.sqrt(nx * nx + nz * nz + 1);
        const isik = kistir((nx * -0.75 + nz * -0.75 + 1) / uzunluk, 0.2, 1.45);

        /* Yüksekliğe göre üç kademeli rölyef paleti:
           alçak ovalar koyu zeytin, yamaçlar haki, tepeler açık kum. */
        const t = kistir((y + 20) / 70, 0, 1);
        let r, gg, bb;
        if (t < 0.5) {
          const u = t * 2;
          r = 34 + u * 62; gg = 44 + u * 52; bb = 30 + u * 32;
        } else {
          const u = (t - 0.5) * 2;
          r = 96 + u * 62; gg = 96 + u * 48; bb = 62 + u * 40;
        }
        r *= isik; gg *= isik; bb *= isik;

        // eş yükselti çizgisi: komşuyla seviye atlıyorsa çiz
        const seviye = Math.floor(y / esAralik);
        if (seviye !== Math.floor(yR / esAralik) || seviye !== Math.floor(yD / esAralik)) {
          r = r * 0.62 + 54; gg = gg * 0.62 + 64; bb = bb * 0.62 + 44;
        }

        const k = i * 4;
        img.data[k] = kistir(r, 0, 255);
        img.data[k + 1] = kistir(gg, 0, 255);
        img.data[k + 2] = kistir(bb, 0, 255);
        img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);

    this._araziOnbellek = c;
    this._araziKapsam = kapsam;
  }

  /* ------------------------------------------------------------
     Olaylar
     ------------------------------------------------------------ */
  _olaylariBagla() {
    /* araç çubuğu */
    for (const d of document.querySelectorAll('.bh-arac')) {
      d.addEventListener('click', () => {
        if (this.havaDestekModu) return;
        const a = d.dataset.arac;
        if (a === 'sil') {
          this.isaretler.length = 0;
          ses.arayuz('geri');
          return;
        }
        this.arac = a;
        for (const x of document.querySelectorAll('.bh-arac')) x.classList.remove('aktif');
        d.classList.add('aktif');
        this.buyukTuval.classList.toggle('isaret-modu', a === 'isaret');
        ses.arayuz('gez');
      });
    }

    $('#bh-kapat')?.addEventListener('click', () => this.buyukKapat());

    /* kaydırma / işaretleme */
    this.buyukTuval.addEventListener('mousedown', (ev) => {
      if (!this.buyukAcik) return;
      if (this.arac === 'isaret') {
        const d = this._ekrandanDunyaya(ev);
        if (this.havaDestekModu) {
          /* Üçlü hedef sınırı kaldırıldı: istediğin kadar nokta
             işaretleyebilirsin. (Çok yüksek sayılar için yalnızca
             teknik bir üst sınır var.) */
          if (this.havaIsaretleri.length >= 16) {
            ses.arayuz('hata');
            return;
          }
          this.havaIsaretleri.push({ x: d.x, z: d.z, zaman: performance.now() });
          const durum = $('#bh-hava-uyari');
          if (durum) {
            durum.textContent =
              `G'yi bırak: görevi çağır · ${this.havaIsaretleri.length} hedef işaretlendi`;
          }
        } else {
          this.isaretEkle(d.x, d.z);
        }
        ses.arayuz('sec');
        return;
      }
      this._suruyor = true;
      this._sonFare = { x: ev.clientX, y: ev.clientY };
      this.buyukTuval.classList.add('tasiniyor');
    });
    window.addEventListener('mouseup', () => {
      this._suruyor = false;
      this.buyukTuval.classList.remove('tasiniyor');
    });
    window.addEventListener('mousemove', (ev) => {
      if (!this._suruyor || !this.buyukAcik) return;
      const dx = ev.clientX - this._sonFare.x;
      const dy = ev.clientY - this._sonFare.y;
      this._sonFare = { x: ev.clientX, y: ev.clientY };
      const olcek = this._buyukOlcek();
      this.merkez.x -= dx / olcek;
      this.merkez.y -= dy / olcek;
      this._merkeziKistir();
    });
    this.buyukTuval.addEventListener('wheel', (ev) => {
      if (!this.buyukAcik) return;
      ev.preventDefault();
      const once = this._ekrandanDunyaya(ev);
      this.zoom = kistir(this.zoom * (ev.deltaY < 0 ? 1.16 : 0.862), 0.45, 9);
      const sonra = this._ekrandanDunyaya(ev);
      // imlecin altındaki noktayı sabit tut
      this.merkez.x += once.x - sonra.x;
      this.merkez.y += once.z - sonra.z;
      this._merkeziKistir();
      $('#bh-zoom-deger').textContent = this.zoom.toFixed(1) + 'x';
    }, { passive: false });

    /* çift tık: işaret sil */
    this.buyukTuval.addEventListener('dblclick', (ev) => {
      const d = this._ekrandanDunyaya(ev);
      let enYakin = -1, enYakinMesafe = 99;
      this.isaretler.forEach((m, i) => {
        const mes = Math.hypot(m.x - d.x, m.z - d.z);
        if (mes < enYakinMesafe) { enYakinMesafe = mes; enYakin = i; }
      });
      if (enYakin >= 0 && enYakinMesafe < 14 / this.zoom) {
        this.isaretler.splice(enYakin, 1);
        ses.arayuz('geri');
      }
    });
  }

  isaretEkle(x, z) {
    this.isaretler.push({ x, z, zaman: performance.now() });
    if (this.isaretler.length > 12) this.isaretler.shift();
  }

  _merkeziKistir() {
    const r = this.dunya.arazi.boyut * 0.5;
    this.merkez.x = kistir(this.merkez.x, -r, r);
    this.merkez.y = kistir(this.merkez.y, -r, r);
  }

  _buyukOlcek() {
    const g = this.buyukTuval.clientWidth || 800;
    return (g / 400) * this.zoom;
  }

  _ekrandanDunyaya(ev) {
    const kutu = this.buyukTuval.getBoundingClientRect();
    const px = ev.clientX - kutu.left - kutu.width / 2;
    const py = ev.clientY - kutu.top - kutu.height / 2;
    const olcek = this._buyukOlcek();
    return { x: this.merkez.x + px / olcek, z: this.merkez.y + py / olcek };
  }

  /* ------------------------------------------------------------
     Büyük harita açma / kapama
     ------------------------------------------------------------ */
  buyukAc() {
    if (this.buyukAcik) return;
    this.buyukAcik = true;
    this.merkez.set(this.oyuncu.konum.x, this.oyuncu.konum.z);
    katmanGoster('buyuk-harita', true);
    $('#bh-zoom-deger').textContent = this.zoom.toFixed(1) + 'x';
    ses.arayuz('sec');
    this._boyutGuncelle();
  }
  buyukKapat() {
    if (!this.buyukAcik) return;
    this.buyukAcik = false;
    katmanGoster('buyuk-harita', false);
    ses.arayuz('geri');
  }
  buyukDegistir() {
    this.buyukAcik ? this.buyukKapat() : this.buyukAc();
    return this.buyukAcik;
  }

  havaDestekModuAyarla(acik) {
    this.havaDestekModu = acik;
    this.havaIsaretleri.length = 0;
    this.arac = acik ? 'isaret' : 'tasi';
    this.buyukTuval.classList.toggle('isaret-modu', acik);
    for (const arac of document.querySelectorAll('.bh-arac')) {
      arac.classList.toggle('aktif', arac.dataset.arac === this.arac);
    }
    const durum = $('#bh-hava-uyari');
    if (durum) {
      durum.textContent = acik
        ? "TELSİZ KOMUTA · Haritada en fazla 3 nokta seç, G'yi bırakınca saldırı başlar."
        : '';
      durum.classList.toggle('aktif', acik);
    }
  }

  havaHedefleriniAl() {
    return this.havaIsaretleri.map((isaret) =>
      new THREE.Vector3(isaret.x, this.dunya.yukseklik(isaret.x, isaret.z), isaret.z));
  }

  _boyutGuncelle() {
    const g = this.buyukTuval.clientWidth, y = this.buyukTuval.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.buyukTuval.width !== g * dpr || this.buyukTuval.height !== y * dpr) {
      this.buyukTuval.width = g * dpr;
      this.buyukTuval.height = y * dpr;
    }
  }

  /* ------------------------------------------------------------
     Çizim
     ------------------------------------------------------------ */
  guncelle(dt, dusmanlar) {
    /* Küçük harita her karede baştan çiziliyordu: kırpma, arazi
       görüntüsü, katmanlar ve birimler — ardından tuvalin GPU'ya
       yüklenmesi. Gözle fark edilmeyecek biçimde saniyede ~30
       kareye indirildi; kare süresinden belirgin yük kalkıyor. */
    this._kucukBirikim = (this._kucukBirikim ?? 1) + dt;
    if (ayarlar.al('minimapGoster') && this._kucukBirikim >= 1 / 30) {
      this._kucukBirikim = 0;
      this._kucukCiz(dusmanlar);
    }
    if (this.buyukAcik) {
      this._buyukBirikim = (this._buyukBirikim ?? 1) + dt;
      if (this._buyukBirikim >= 1 / 30) {
        this._buyukBirikim = 0;
        this._boyutGuncelle();
        this._buyukCiz(dusmanlar);
      }
    }
  }

  /* ---------------- küçük harita ---------------- */
  _kucukCiz(dusmanlar) {
    const g = this.kg;
    const b = this.kucukTuval.width;
    const m = b / 2;
    const menzil = this.kucukMenzil;
    const olcek = m / menzil;
    const don = ayarlar.al('minimapDonsun');
    const yaw = this.oyuncu.bakis.yaw;

    g.save();
    g.clearRect(0, 0, b, b);

    // dairesel kırpma
    g.beginPath();
    g.arc(m, m, m - 2, 0, Math.PI * 2);
    g.clip();

    g.fillStyle = '#0a0e10';
    g.fillRect(0, 0, b, b);

    g.translate(m, m);
    if (don) g.rotate(yaw);
    g.translate(-this.oyuncu.konum.x * olcek, -this.oyuncu.konum.z * olcek);

    // arazi
    if (this._araziOnbellek) {
      const kapsam = this._araziKapsam;
      g.globalAlpha = 0.9;
      g.drawImage(this._araziOnbellek,
        -kapsam / 2 * olcek, -kapsam / 2 * olcek,
        kapsam * olcek, kapsam * olcek);
      g.globalAlpha = 1;
    }

    this._katmanlariCiz(g, olcek, 1);
    this._birimleriCiz(g, olcek, dusmanlar, 1);
    this._gorevCiz(g, olcek, 1, m / olcek * 0.9);

    g.restore();

    // oyuncu (merkezde, oku yukarı)
    g.save();
    g.translate(m, m);
    if (!don) g.rotate(-yaw);
    g.fillStyle = '#4ec9ff';
    g.strokeStyle = 'rgba(0,0,0,.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -11); g.lineTo(7.5, 9); g.lineTo(0, 4.5); g.lineTo(-7.5, 9);
    g.closePath(); g.fill(); g.stroke();
    // görüş konisi
    g.fillStyle = 'rgba(78,201,255,.12)';
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, m * 0.55, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
    g.closePath(); g.fill();
    g.restore();

    // çerçeve halkası
    g.strokeStyle = 'rgba(226,184,87,.3)';
    g.lineWidth = 3;
    g.beginPath(); g.arc(m, m, m - 2, 0, Math.PI * 2); g.stroke();

    // yön harfleri
    g.save();
    g.translate(m, m);
    const yonlar = [['K', 0], ['D', Math.PI / 2], ['G', Math.PI], ['B', -Math.PI / 2]];
    g.font = 'bold 15px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [harf, aci] of yonlar) {
      const a = aci - (don ? yaw : 0) - Math.PI / 2;
      const r = m - 16;
      g.fillStyle = harf === 'K' ? 'rgba(226,184,87,.95)' : 'rgba(170,185,195,.6)';
      g.fillText(harf, Math.cos(a) * r, Math.sin(a) * r);
    }
    g.restore();
  }

  /* ---------------- büyük harita ---------------- */

  /** Dünya koordinatını kare referansına çevirir: "G-07" gibi. */
  _izgaraReferansi(x, z) {
    const r = this.dunya.arazi.boyut / 2;
    const hucre = 50;
    const sutun = Math.floor((x + r) / hucre);
    const satir = Math.floor((z + r) / hucre);
    const harf = String.fromCharCode(65 + kistir(sutun, 0, 25));
    return `${harf}-${String(kistir(satir, 0, 99) + 1).padStart(2, '0')}`;
  }

  _buyukCiz(dusmanlar) {
    const g = this.bg;
    const gen = this.buyukTuval.width, yuk = this.buyukTuval.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const olcek = this._buyukOlcek() * dpr;

    g.save();
    g.clearRect(0, 0, gen, yuk);
    g.fillStyle = '#070a0c';
    g.fillRect(0, 0, gen, yuk);

    g.translate(gen / 2, yuk / 2);
    g.translate(-this.merkez.x * olcek, -this.merkez.y * olcek);

    /* --- arazi gölgelemesi --- */
    if (this._araziOnbellek) {
      const kapsam = this._araziKapsam;
      g.imageSmoothingEnabled = true;
      g.drawImage(this._araziOnbellek,
        -kapsam / 2 * olcek, -kapsam / 2 * olcek,
        kapsam * olcek, kapsam * olcek);
    }

    this._izgaraCiz(g, olcek, dpr);
    this._katmanlariCiz(g, olcek, 2, true);
    this._menzilHalkalari(g, olcek, dpr);
    this._birimleriCiz(g, olcek, dusmanlar, 2, dpr);
    this._oyuncuCiz(g, olcek, dpr);
    this._gorevCiz(g, olcek, dpr);
    this._isaretleriCiz(g, olcek, dpr);

    g.restore();

    /* --- ekran üstü katmanlar --- */
    this._kagitTonu(g, gen, yuk);
    this._pusula(g, gen, yuk, dpr);
    this._olcekCubugu(g, gen, yuk, dpr, olcek);
    this._kunyeBlogu(g, gen, yuk, dpr);
    this._cerceve(g, gen, yuk, dpr);
  }

  /* ---------------- harita katmanları ---------------- */

  _izgaraCiz(g, olcek, dpr) {
    const r = this.dunya.arazi.boyut / 2;
    const hucre = 50;

    // ince alt ızgara
    g.strokeStyle = 'rgba(226,184,87,.05)';
    g.lineWidth = 1;
    for (let v = -r; v <= r; v += hucre / 5) {
      g.beginPath(); g.moveTo(v * olcek, -r * olcek); g.lineTo(v * olcek, r * olcek); g.stroke();
      g.beginPath(); g.moveTo(-r * olcek, v * olcek); g.lineTo(r * olcek, v * olcek); g.stroke();
    }
    // ana ızgara
    g.strokeStyle = 'rgba(226,184,87,.16)';
    g.lineWidth = 1.4 * dpr;
    for (let v = -r; v <= r; v += hucre) {
      g.beginPath(); g.moveTo(v * olcek, -r * olcek); g.lineTo(v * olcek, r * olcek); g.stroke();
      g.beginPath(); g.moveTo(-r * olcek, v * olcek); g.lineTo(r * olcek, v * olcek); g.stroke();
    }

    // kare referans etiketleri
    if (olcek > 1.1) {
      g.fillStyle = 'rgba(226,184,87,.35)';
      g.font = `${9 * dpr}px "JetBrains Mono", monospace`;
      g.textAlign = 'left'; g.textBaseline = 'top';
      for (let x = -r; x < r; x += hucre) {
        for (let z = -r; z < r; z += hucre) {
          g.fillText(this._izgaraReferansi(x + 1, z + 1),
            x * olcek + 4 * dpr, z * olcek + 3 * dpr);
        }
      }
    }
  }

  _menzilHalkalari(g, olcek, dpr) {
    const ox = this.oyuncu.konum.x * olcek, oz = this.oyuncu.konum.z * olcek;
    g.save();
    g.strokeStyle = 'rgba(120,200,255,.18)';
    g.lineWidth = 1.2 * dpr;
    g.setLineDash([5 * dpr, 6 * dpr]);
    g.font = `${9 * dpr}px "JetBrains Mono", monospace`;
    g.fillStyle = 'rgba(120,200,255,.35)';
    g.textAlign = 'center';
    for (const m of [50, 100, 150]) {
      g.beginPath(); g.arc(ox, oz, m * olcek, 0, Math.PI * 2); g.stroke();
      if (olcek > 1.2) g.fillText(m + ' m', ox, oz - m * olcek - 4 * dpr);
    }
    g.setLineDash([]);
    g.restore();
  }

  _oyuncuCiz(g, olcek, dpr) {
    g.save();
    g.translate(this.oyuncu.konum.x * olcek, this.oyuncu.konum.z * olcek);
    // görüş konisi
    g.save();
    g.rotate(this.oyuncu.bakis.yaw);
    const koni = g.createLinearGradient(0, 0, 0, -34 * dpr);
    koni.addColorStop(0, 'rgba(78,201,255,.3)');
    koni.addColorStop(1, 'rgba(78,201,255,0)');
    g.fillStyle = koni;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 36 * dpr, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
    g.closePath(); g.fill();
    // ok
    g.fillStyle = '#4ec9ff';
    g.strokeStyle = '#06131c'; g.lineWidth = 2.4 * dpr;
    g.beginPath();
    g.moveTo(0, -11 * dpr); g.lineTo(8 * dpr, 9 * dpr);
    g.lineTo(0, 4.5 * dpr); g.lineTo(-8 * dpr, 9 * dpr);
    g.closePath(); g.fill(); g.stroke();
    g.restore();
    // konum kutusu
    g.strokeStyle = 'rgba(78,201,255,.55)';
    g.lineWidth = 1.2 * dpr;
    g.strokeRect(-13 * dpr, -13 * dpr, 26 * dpr, 26 * dpr);
    g.restore();
  }

  /** Görev noktası: küçük haritada kenara yapışır, yön hep belli olur. */
  _gorevCiz(g, olcek, dpr, sinir = Infinity) {
    const n = this.gorevNoktasi;
    if (!n) return;
    const o = this.oyuncu.konum;
    let dx = n.x - o.x, dz = n.z - o.z;
    const u = Math.hypot(dx, dz);
    if (u > sinir) { dx *= sinir / u; dz *= sinir / u; }
    const r = 9 * dpr;
    g.save();
    g.translate((o.x + dx) * olcek, (o.z + dz) * olcek);
    g.rotate(Math.PI / 4);
    g.fillStyle = n.tur === 'dusman' ? '#ff6b4a' : n.tur === 'dinlen' ? '#9fd6c2' : '#f2d79a';
    g.strokeStyle = 'rgba(6,8,10,.9)'; g.lineWidth = 1.5 * dpr;
    g.fillRect(-r / 2, -r / 2, r, r);
    g.strokeRect(-r / 2, -r / 2, r, r);
    g.restore();
  }

  _isaretleriCiz(g, olcek, dpr) {
    const isaretler = this.havaDestekModu ? this.havaIsaretleri : this.isaretler;
    isaretler.forEach((i, no) => {
      const nabiz = 1 + Math.sin((performance.now() - i.zaman) / 220) * 0.12;
      g.save();
      g.translate(i.x * olcek, i.z * olcek);
      g.strokeStyle = '#ffffff'; g.lineWidth = 2 * dpr;
      g.beginPath(); g.arc(0, 0, 9 * dpr * nabiz, 0, Math.PI * 2); g.stroke();
      g.beginPath();
      g.moveTo(-14 * dpr, 0); g.lineTo(-5 * dpr, 0);
      g.moveTo(5 * dpr, 0); g.lineTo(14 * dpr, 0);
      g.moveTo(0, -14 * dpr); g.lineTo(0, -5 * dpr);
      g.moveTo(0, 5 * dpr); g.lineTo(0, 14 * dpr);
      g.stroke();
      // etiket: sıra no + kare referansı + mesafe
      const mesafe = Math.round(Math.hypot(i.x - this.oyuncu.konum.x, i.z - this.oyuncu.konum.z));
      const etiket = `H${no + 1} · ${this._izgaraReferansi(i.x, i.z)} · ${mesafe}m`;
      g.font = `${10 * dpr}px "JetBrains Mono", monospace`;
      const w = g.measureText(etiket).width + 10 * dpr;
      g.fillStyle = 'rgba(7,10,12,.82)';
      g.fillRect(12 * dpr, -9 * dpr, w, 16 * dpr);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
      g.strokeRect(12 * dpr, -9 * dpr, w, 16 * dpr);
      g.fillStyle = '#e9eff3';
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(etiket, 17 * dpr, -1 * dpr);
      g.restore();
    });
  }

  /* ---------------- ekran üstü katmanlar ---------------- */

  _kagitTonu(g, gen, yuk) {
    // hafif haki tonu + köşe kararması: kâğıt harita hissi
    g.save();
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = 'rgba(120,130,90,.05)';
    g.fillRect(0, 0, gen, yuk);
    g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(gen / 2, yuk / 2, Math.min(gen, yuk) * 0.3,
                                     gen / 2, yuk / 2, Math.max(gen, yuk) * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.34)');
    g.fillStyle = v;
    g.fillRect(0, 0, gen, yuk);
    g.restore();
  }

  _cerceve(g, gen, yuk, dpr) {
    g.save();
    g.strokeStyle = 'rgba(226,184,87,.35)';
    g.lineWidth = 2 * dpr;
    g.strokeRect(6 * dpr, 6 * dpr, gen - 12 * dpr, yuk - 12 * dpr);
    g.strokeStyle = 'rgba(226,184,87,.7)';
    g.lineWidth = 2.6 * dpr;
    const u = 22 * dpr, k = 6 * dpr;
    for (const [cx, cy, sx, sy] of [[k, k, 1, 1], [gen - k, k, -1, 1],
                                    [k, yuk - k, 1, -1], [gen - k, yuk - k, -1, -1]]) {
      g.beginPath();
      g.moveTo(cx + sx * u, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * u);
      g.stroke();
    }
    g.restore();
  }

  _pusula(g, gen, yuk, dpr) {
    const cx = gen - 62 * dpr, cy = 62 * dpr, r = 34 * dpr;
    g.save();
    g.fillStyle = 'rgba(7,10,12,.78)';
    g.beginPath(); g.arc(cx, cy, r + 8 * dpr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(226,184,87,.5)'; g.lineWidth = 1.6 * dpr;
    g.beginPath(); g.arc(cx, cy, r + 8 * dpr, 0, Math.PI * 2); g.stroke();

    // gül
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const uzun = i % 2 === 0;
      g.strokeStyle = uzun ? 'rgba(226,184,87,.85)' : 'rgba(170,185,195,.45)';
      g.lineWidth = uzun ? 2 * dpr : 1.2 * dpr;
      const ic = uzun ? r * 0.25 : r * 0.6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * ic, cy + Math.sin(a) * ic);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
    }
    // kuzey ucu
    g.fillStyle = '#e2b857';
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.lineTo(cx + 6 * dpr, cy - r * 0.4);
    g.lineTo(cx - 6 * dpr, cy - r * 0.4);
    g.closePath(); g.fill();

    g.font = `bold ${12 * dpr}px sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f6dd9b';
    g.fillText('K', cx, cy - r - 16 * dpr);
    g.fillStyle = 'rgba(170,185,195,.7)';
    g.fillText('G', cx, cy + r + 16 * dpr);
    g.fillText('B', cx - r - 16 * dpr, cy);
    g.fillText('D', cx + r + 16 * dpr, cy);
    g.restore();
  }

  _olcekCubugu(g, gen, yuk, dpr, olcek) {
    // yakınlaştırmaya göre uygun bir ölçü seç
    const adaylar = [25, 50, 100, 200, 500];
    let metre = adaylar[0];
    for (const a of adaylar) { if (a * olcek < gen * 0.22) metre = a; }
    const px = metre * olcek;
    const bx = gen - px - 34 * dpr, by = yuk - 34 * dpr;
    g.save();
    g.fillStyle = 'rgba(7,10,12,.78)';
    g.fillRect(bx - 10 * dpr, by - 22 * dpr, px + 20 * dpr, 34 * dpr);
    g.strokeStyle = 'rgba(226,184,87,.4)'; g.lineWidth = 1;
    g.strokeRect(bx - 10 * dpr, by - 22 * dpr, px + 20 * dpr, 34 * dpr);
    // dama deseni
    const adim = px / 4;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(226,184,87,.85)' : 'rgba(20,24,26,.9)';
      g.fillRect(bx + i * adim, by - 5 * dpr, adim, 5 * dpr);
    }
    g.strokeStyle = 'rgba(226,184,87,.85)'; g.lineWidth = 1.2 * dpr;
    g.strokeRect(bx, by - 5 * dpr, px, 5 * dpr);
    g.fillStyle = '#f6dd9b';
    g.font = `${11 * dpr}px "JetBrains Mono", monospace`;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(metre + ' m', bx + px / 2, by - 10 * dpr);
    g.restore();
  }

  _kunyeBlogu(g, gen, yuk, dpr) {
    const o = this.oyuncu.konum;
    const satirlar = [
      ['SEKTÖR', 'SINIR HATTI 07'],
      ['KONUM', `${this._izgaraReferansi(o.x, o.z)}  (${Math.round(o.x)}, ${Math.round(o.z)})`],
      ['YÖN', `${Math.round(((-this.oyuncu.bakis.yaw * 180 / Math.PI) % 360 + 360) % 360)}°`],
      ['İŞARET', `${this.isaretler.length} adet`]
    ];
    const g1 = 230 * dpr, y1 = 20 * dpr + satirlar.length * 17 * dpr;
    const x0 = 20 * dpr, y0 = 20 * dpr;
    g.save();
    g.fillStyle = 'rgba(7,10,12,.82)';
    g.fillRect(x0, y0, g1, y1);
    g.strokeStyle = 'rgba(226,184,87,.35)'; g.lineWidth = 1.4 * dpr;
    g.strokeRect(x0, y0, g1, y1);
    g.textBaseline = 'middle';
    satirlar.forEach(([e, d], i) => {
      const yy = y0 + 16 * dpr + i * 17 * dpr;
      g.font = `${9.5 * dpr}px sans-serif`;
      g.fillStyle = 'rgba(138,153,164,.85)';
      g.textAlign = 'left';
      g.fillText(e, x0 + 10 * dpr, yy);
      g.font = `${10.5 * dpr}px "JetBrains Mono", monospace`;
      g.fillStyle = '#e9eff3';
      g.textAlign = 'right';
      g.fillText(d, x0 + g1 - 10 * dpr, yy);
    });
    g.restore();
  }

  /* ---------------- paylaşılan katmanlar ---------------- */
  _katmanlariCiz(g, olcek, kalinlikCarpan = 1, etiketler = false) {
    /* koruma bölgesi */
    g.fillStyle = 'rgba(111,191,90,.055)';
    g.strokeStyle = 'rgba(143,217,122,.65)';
    g.lineWidth = 2 * kalinlikCarpan;
    const bx = BOLGE.xMin * olcek, bz = BOLGE.zMin * olcek;
    const bg = (BOLGE.xMax - BOLGE.xMin) * olcek, bd = (BOLGE.zMax - BOLGE.zMin) * olcek;
    g.fillRect(bx, bz, bg, bd);
    g.setLineDash([8 * kalinlikCarpan, 5 * kalinlikCarpan]);
    g.strokeRect(bx, bz, bg, bd);
    g.setLineDash([]);

    if (etiketler) {
      g.save();
      g.fillStyle = 'rgba(143,217,122,.85)';
      g.font = `bold ${11 * kalinlikCarpan}px sans-serif`;
      g.textAlign = 'center';
      g.fillText('SINIR KORUMA BÖLGESİ', bx + bg / 2, bz + bd / 2);
      g.restore();
    }

    /* sınır duvarı: açıklıklar arasında dolu çizgi,
       açıklıklar (geçit ve gedikler) kesikli kırmızı */
    const aciklik = [...SINIR_ACIKLIKLARI].sort((a, b) => a.x - b.x);
    g.strokeStyle = '#e2b857';
    g.lineWidth = 3.2 * kalinlikCarpan;
    let imlec = -HAT_UZUNLUK / 2;
    for (const a of aciklik) {
      const sol = a.x - a.genislik / 2, sag = a.x + a.genislik / 2;
      if (sol > imlec) {
        g.beginPath();
        g.moveTo(imlec * olcek, SINIR_Z * olcek);
        g.lineTo(sol * olcek, SINIR_Z * olcek);
        g.stroke();
      }
      imlec = Math.max(imlec, sag);
    }
    if (imlec < HAT_UZUNLUK / 2) {
      g.beginPath();
      g.moveTo(imlec * olcek, SINIR_Z * olcek);
      g.lineTo(HAT_UZUNLUK / 2 * olcek, SINIR_Z * olcek);
      g.stroke();
    }
    // açıklıklar
    g.setLineDash([4 * kalinlikCarpan, 4 * kalinlikCarpan]);
    for (const a of aciklik) {
      g.strokeStyle = a.tur === 'gecit' ? '#ef5137' : '#e88a3c';
      g.beginPath();
      g.moveTo((a.x - a.genislik / 2) * olcek, SINIR_Z * olcek);
      g.lineTo((a.x + a.genislik / 2) * olcek, SINIR_Z * olcek);
      g.stroke();
    }
    g.setLineDash([]);

    if (etiketler) {
      g.save();
      g.fillStyle = 'rgba(226,184,87,.9)';
      g.font = `bold ${11 * kalinlikCarpan}px sans-serif`;
      g.textAlign = 'left';
      g.fillText('SINIR HATTI', (-HAT_UZUNLUK / 2 + 4) * olcek, (SINIR_Z - 5) * olcek);
      g.fillStyle = 'rgba(239,81,55,.9)';
      g.textAlign = 'center';
      g.fillText('AÇIK GEÇİT', 0, (SINIR_Z + 11) * olcek);
      g.fillStyle = 'rgba(232,138,60,.9)';
      g.font = `bold ${9.5 * kalinlikCarpan}px sans-serif`;
      for (const a of SINIR_ACIKLIKLARI) {
        if (a.tur === 'gecit') continue;
        g.fillText('GEDİK', a.x * olcek, (SINIR_Z + 10) * olcek);
      }
      g.restore();
    }

    /* sızma çizgisi */
    g.strokeStyle = 'rgba(216,74,50,.55)';
    g.lineWidth = 2 * kalinlikCarpan;
    g.setLineDash([12 * kalinlikCarpan, 7 * kalinlikCarpan]);
    g.beginPath();
    g.moveTo(-HAT_UZUNLUK / 2 * olcek, SIZMA_Z * olcek);
    g.lineTo(HAT_UZUNLUK / 2 * olcek, SIZMA_Z * olcek);
    g.stroke();
    g.setLineDash([]);
    if (etiketler) {
      g.save();
      g.fillStyle = 'rgba(216,74,50,.85)';
      g.font = `bold ${10 * kalinlikCarpan}px sans-serif`;
      g.textAlign = 'right';
      g.fillText('SIZMA HATTI — GEÇİRMEYİN', (HAT_UZUNLUK / 2 - 4) * olcek, (SIZMA_Z - 5) * olcek);
      g.restore();
    }

    /* depo / market */
    const d = this.dunya.depo.etkilesimKonumu;
    g.fillStyle = '#b07be0';
    g.strokeStyle = '#1a0f26';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(d.x * olcek, d.z * olcek, 6 * kalinlikCarpan, 0, Math.PI * 2);
    g.fill(); g.stroke();
    if (etiketler) {
      g.save();
      g.fillStyle = 'rgba(200,160,240,.9)';
      g.font = `bold ${10 * kalinlikCarpan}px sans-serif`;
      g.textAlign = 'left';
      g.fillText('SİLAH DEPOSU / İKMAL', (d.x + 5) * olcek, (d.z + 4) * olcek);
      g.restore();
    }

    /* kışla ve sahra hastanesi (üs gerisi tesisleri) */
    const tesisler = this.dunya.tesisler;
    if (tesisler) {
      const tesisCiz = (konum, renk, kenar, etiket, simge) => {
        if (!konum) return;
        const x = konum.x * olcek, z = konum.z * olcek;
        const r = 7 * kalinlikCarpan;
        g.fillStyle = renk;
        g.strokeStyle = kenar;
        g.lineWidth = 2;
        g.beginPath();
        g.rect(x - r, z - r, r * 2, r * 2);
        g.fill(); g.stroke();
        /* küçük simge: kışla için çatı üçgeni, hastane için haç */
        g.fillStyle = kenar;
        if (simge === 'hac') {
          g.fillRect(x - r * 0.18, z - r * 0.62, r * 0.36, r * 1.24);
          g.fillRect(x - r * 0.62, z - r * 0.18, r * 1.24, r * 0.36);
        } else {
          g.beginPath();
          g.moveTo(x, z - r * 0.62);
          g.lineTo(x + r * 0.6, z + r * 0.2);
          g.lineTo(x - r * 0.6, z + r * 0.2);
          g.closePath(); g.fill();
        }
        if (etiketler) {
          g.save();
          g.fillStyle = renk;
          g.font = `bold ${10 * kalinlikCarpan}px sans-serif`;
          g.textAlign = 'left';
          g.fillText(etiket, x + r + 3, z + 4 * kalinlikCarpan);
          g.restore();
        }
      };
      tesisCiz(tesisler.kislaKapisi, 'rgba(226,184,87,.92)', '#2a1f06',
        'ASKERÎ KIŞLA · ASKER AL', 'cati');
      tesisCiz(tesisler.hastaneKapisi, 'rgba(240,120,110,.92)', '#2a0a08',
        'SAHRA HASTANESİ', 'hac');
    }

    /* kuleler */
    g.fillStyle = 'rgba(226,184,87,.75)';
    for (const k of this.dunya.sinir.kuleler) {
      g.beginPath();
      g.moveTo(k.position.x * olcek, (k.position.z - 5) * olcek);
      g.lineTo((k.position.x + 4.5) * olcek, (k.position.z + 3) * olcek);
      g.lineTo((k.position.x - 4.5) * olcek, (k.position.z + 3) * olcek);
      g.closePath(); g.fill();
    }
  }

  _birimleriCiz(g, olcek, dusmanlar, kalinlikCarpan = 1, dpr = 1) {
    if (!dusmanlar) return;
    /* Düşmanlar haritada GÖSTERİLMEZ: nerede olduklarını
       haritadan değil, gözünle ve telsizden öğreneceksin.
       (Ayarlar → Oynanış'tan açılabilir.) */
    if (ayarlar.al('haritadaDusman') !== true) return;
    const buyuk = kalinlikCarpan > 1;
    for (const d of dusmanlar) {
      if (!d.canli) continue;
      const x = d.konum.x * olcek, z = d.konum.z * olcek;
      const elit = d.tur.elit;
      const r = (elit ? 6 : 4.8) * kalinlikCarpan;

      if (buyuk) {
        /* NATO benzeri düşman işareti: kırmızı elmas */
        g.save();
        g.translate(x, z);
        g.rotate(Math.PI / 4);
        g.fillStyle = elit ? 'rgba(255,150,40,.92)' : 'rgba(226,52,32,.92)';
        g.strokeStyle = '#1a0603';
        g.lineWidth = 1.6 * dpr;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.strokeRect(-r, -r, r * 2, r * 2);
        g.restore();
        // bakış yönü
        g.strokeStyle = elit ? 'rgba(255,170,70,.75)' : 'rgba(255,90,70,.7)';
        g.lineWidth = 1.8 * dpr;
        g.beginPath();
        g.moveTo(x, z);
        g.lineTo(x + Math.sin(d.yaw) * r * 2.6, z + Math.cos(d.yaw) * r * 2.6);
        g.stroke();
        if (elit) {
          g.strokeStyle = 'rgba(255,190,90,.8)';
          g.lineWidth = 1.4 * dpr;
          g.beginPath(); g.arc(x, z, r * 2.1, 0, Math.PI * 2); g.stroke();
        }
      } else {
        g.fillStyle = elit ? '#ffb13c' : '#ff4b32';
        g.strokeStyle = 'rgba(0,0,0,.55)';
        g.lineWidth = 1.5;
        g.beginPath(); g.arc(x, z, r * 0.9, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,75,50,.6)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(x, z);
        g.lineTo(x + Math.sin(d.yaw) * r * 2, z + Math.cos(d.yaw) * r * 2);
        g.stroke();
      }
    }
  }
}
