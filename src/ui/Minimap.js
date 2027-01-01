/* ============================================================
   BORGENEKON — küçük harita ve harekât haritası

   Zemin, oyunun kendi dünyasının kuşbakışı fotoğrafıdır; üstüne
   beş metrede bir eş yükselti eğrisi, kilometre karesi yerine
   elli metrelik kare ızgara ve NATO düzeninde birlik işaretleri
   basılır. Aynı çizim küçük haritada, harekât haritasında,
   duraklatma ekranında ve komuta masasında kullanılır.
   ============================================================ */

import { mevkiCiz } from '../cevrimici/HaritaKatmani.js';
import * as THREE from 'three';
import { HILE } from '../core/HileDurumu.js';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { $, el, kistir, katmanGoster } from '../core/Utils.js';
import { BOLGE, SIZMA_Z, SINIR_Z, HAT_UZUNLUK } from '../world/World.js';
import { SINIR_ACIKLIKLARI } from '../world/BorderLine.js';
import { DUNYA, COL } from '../world/Terrain.js';
import { KARAKOL_LISTESI } from '../world/Outpost.js';
import { SEHIR_MERKEZ } from '../world/Sehir.js';
import { agacKaydi } from '../world/Bitki.js';
import { cekim } from '../core/Cekim.js';
import { FUZE_USSU } from '../world/FuzeUssu.js';
import { ATOM_TESISI } from '../world/Nukleer.js';
import { RESMI_LISTESI, GARNIZON_Z } from '../world/Resmi.js';
import { Etiketler, etiketCiz, ETIKET_RENK } from './HaritaEtiket.js';

const YAZI = '"Saira Condensed","Bahnschrift","Arial Narrow",sans-serif';
const DOST = '#8fd0f5', DUSMAN = '#ff6a55', VURGU = '#d6e39a', KOYU = 'rgba(8,11,9,.86)';
const HUCRE = 50, KATMAN_AD = { birlik: 'Birlik', yer: 'Yer adları', egri: 'Eş yükselti', izgara: 'Izgara', hat: 'Savunma hattı' };

/** A…Z, sonra AA, AB… */
const harfi = (i) => (i > 25 ? 'A' + String.fromCharCode(65 + i - 26) : String.fromCharCode(65 + i));

export class Harita {
  constructor(dunya, oyuncu) {
    this.dunya = dunya;
    this.oyuncu = oyuncu;
    this.isaretler = [];
    this.havaIsaretleri = [];
    this.havaDestekModu = false;
    this.katman = { birlik: true, yer: true, egri: true, izgara: true, hat: true };

    /* --- küçük harita --- */
    this.kucukTuval = el('canvas', { width: 452, height: 452 });
    $('#hud-harita .harita-cerceve').append(this.kucukTuval);
    this.kg = this.kucukTuval.getContext('2d');
    this.kucukMenzil = 85;     // metre yarıçap

    /* --- büyük harita --- */
    this.buyukTuval = $('#bh-canvas');
    this.bg = this.buyukTuval.getContext('2d');
    this.buyukAcik = false;
    this.zoom = 1.9;
    this.merkez = new THREE.Vector2(0, 40);
    this.arac = 'tasi';
    this._suruyor = false;
    this._sonFare = { x: 0, y: 0 };
    this._imlec = null;

    this._zeminHazirla();
    this._yerleriTopla();
    this._olaylariBagla();
    this.etiket = new Etiketler(this);
  }

  /* ------------------------------------------------------------
     Zemin: fotoğraf + ağaçlar + eğriler (bir kez üretilir)
     ------------------------------------------------------------ */
  _zeminHazirla() {
    const K = this.kapsam = this.dunya.arazi.boyut;
    this.zemin = this._fotografCek(K, 0, 0); this.xSol = Math.min(-K / 2, DUNYA.xMin ?? -K / 2); this.xSag = K / 2; this.uzak = [[0, -K, 896], [0, K, 1024], [0, -2 * K, 1536], ...(this.xSol < -K / 2 - 50 ? [[-K, 0, 896], [-K, K, 896], [-K, -K, 640], [-K, -2 * K, 896], [-2 * K, -2 * K, 1536], [-2 * K, -K, 896], [-2 * K, 0, 1024], [-2 * K, K, 1280]] : [])].map(([x, z, b]) => ({ x, z, c: this._fotografCek(K, x, z, b) })); this.genis = { k: 3600, x: -620, z: -496, c: this._fotografCek(3600, -620, -496, 2048) }; this.zUst = DUNYA.zMin ?? -1550; this.zAlt = DUNYA.zMax ?? 558;
    /* çarpışmanın geçtiği yer yakından da net dursun diye ayrıca çekilir */
    this.ayrinti = { k: 236, x: 0, z: 30, c: this._fotografCek(236, 0, 30) };

    /* yükseklik alanı ve eğriler */
    const ad = K / 170, X0 = this.xSol, N = Math.round((this.xSag - X0) / ad), NZ = Math.floor((this.zAlt - this.zUst) / ad), Z0 = this.zUst, Y = new Float32Array((N + 1) * (NZ + 1)); let enAz = 1e9, enCok = -1e9;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= N; i++) { const h = this.dunya.yukseklik(X0 + i * ad, Z0 + j * ad); Y[j * (N + 1) + i] = h; enAz = Math.min(enAz, h); enCok = Math.max(enCok, h); }
    this.egriler = []; this.kotlar = [];
    for (let kot = Math.ceil(enAz / 5) * 5; kot <= enCok; kot += 5) {
      const ince = new Path2D(); let say = 0;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < N; i++) {
        const a = Y[j * (N + 1) + i] - kot, b = Y[j * (N + 1) + i + 1] - kot, d = Y[(j + 1) * (N + 1) + i] - kot, e = Y[(j + 1) * (N + 1) + i + 1] - kot, x = X0 + i * ad, z = Z0 + j * ad, P = [];
        if (a * b < 0) P.push([x + ad * a / (a - b), z]); if (b * e < 0) P.push([x + ad, z + ad * b / (b - e)]); if (d * e < 0) P.push([x + ad * d / (d - e), z + ad]); if (a * d < 0) P.push([x, z + ad * a / (a - d)]);
        for (let q = 0; q + 1 < P.length; q += 2) { ince.moveTo(P[q][0], P[q][1]); ince.lineTo(P[q + 1][0], P[q + 1][1]); if (kot % 20 === 0 && ++say % 140 === 60) this.kotlar.push([P[q][0], P[q][1], kot, Math.atan2(P[q + 1][1] - P[q][1], P[q + 1][0] - P[q][0])]); }
      }
      this.egriler.push({ yol: ince, ana: kot % 20 === 0 });
    }
  }

  _fotografCek(K, mx, mz, B = 2048) {
    const o = B / K; let c;
    try { c = cekim(this.dunya.motor).kusbakisi(this.dunya, K, B, mx, mz, K > 300); } catch (e) { console.error('[harita] fotoğraf çekilemedi', e); c = el('canvas', { width: B, height: B }); const g = c.getContext('2d'); g.fillStyle = '#4a4c3c'; g.fillRect(0, 0, B, B); }
    const g = c.getContext('2d'), L = [...agacKaydi, ...(this.dunya.akgol?.agaclar ?? [])].map((a) => ({ r: (1.5 + (a.o ?? 1)) * o, x: (a.x - mx + K / 2) * o, y: (a.z - mz + K / 2) * o, t: a.x | 0 })).filter((a) => a.x > -60 && a.y > -60 && a.x < B + 60 && a.y < B + 60);
    /* ağaç tepeleri: gölgesiyle birlikte yuvarlak taç */
    for (const { r, x, y } of L) { g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.arc(x + r * 0.34, y - r * 0.30, r, 0, 7); g.fill(); }
    for (const { r, x, y, t } of L) { const s = g.createRadialGradient(x - r * 0.3, y + r * 0.3, 0, x, y, r); s.addColorStop(0, '#5d6c40'); s.addColorStop(1, '#2b341f'); g.fillStyle = s; g.beginPath(); for (let i = 0; i < 13; i++) { const q = i / 13 * 6.283, rr = r * (0.82 + ((i * 7 + t) % 5) * 0.06); g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } g.fill(); }
    /* tonu karart, biraz soğut: işaretler öne çıksın */
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#a9b0a2'; g.fillRect(0, 0, B, B); g.globalCompositeOperation = 'source-over';
    return c;
  }

  _zeminBas(g, o) { const K = this.kapsam, a = this.ayrinti, G = this.genis; g.drawImage(G.c, (G.x - G.k / 2) * o, (G.z - G.k / 2) * o, G.k * o, G.k * o); g.fillStyle = 'rgba(16,20,15,.34)'; g.fillRect((G.x - G.k / 2) * o, (G.z - G.k / 2) * o, G.k * o, G.k * o); for (const u of this.uzak) g.drawImage(u.c, (u.x - K / 2) * o, (u.z - K / 2) * o, K * o, K * o + 1); g.drawImage(this.zemin, -K / 2 * o, -K / 2 * o, K * o, K * o); if (o > 3) g.drawImage(a.c, (a.x - a.k / 2) * o, (a.z - a.k / 2) * o, a.k * o, a.k * o); }

  _yerleriTopla() {
    const d = this.dunya, L = this.yerler = [], ek = (k, ad, tur, oncelik = 1) => { if (k) L.push({ x: k.x, z: k.z, ad, tur, oncelik }); };
    for (const k of d.yapilar.siginakKapilari ?? []) ek(k.dunyaKonum, k.buyuk ? (k.buyuk.asker ? 'Kışla sığınağı' : 'Halk sığınağı') : k.merkez ? 'Komuta sığınağı' : `${k.no}. sığınak`, k.merkez ? 'komuta' : 'siginak', k.merkez ? 0 : 1);
    ek(d.depo.etkilesimKonumu, 'Cephanelik', 'ikmal', 0); ek(d.pist?.konum, 'Helikopter pisti', 'pist'); ek(d.dukkan?.konum, 'Bakkal', 'dukkan', 2); ek(d.tesisler?.kislaKapisi, 'Kışla', 'kisla', 0); ek(d.tesisler?.hastaneKapisi, 'Sahra hastanesi', 'hastane', 0); ek(SEHIR_MERKEZ, 'Közlüpınar', 'kasaba', 0);
    ek({ x: 0, z: 400 }, 'Hudut Havalimanı', 'kasaba', 0); ek({ x: -34, z: 326 }, 'SİHA istasyonu', 'resmi', 0); ek({ x: 0, z: -1090 }, 'DRENOVA', 'kasaba', 0); ek({ x: 0, z: -992 }, 'Drenova kapısı', 'vk', 1); for (const t of d.ulke?.tesisler ?? []) ek(t.konum, t.ad.toLocaleLowerCase('tr-TR').replace(/^./, (h) => h.toLocaleUpperCase('tr-TR')), 'vk', 1); ek({ x: 0, z: -1388 }, 'Hava üssü', 'vk', 1);
    ek({ x: -1240, z: -1246 }, 'RİMAL', 'kasaba', 0); ek({ x: -1410, z: -1220 }, 'Kasraq ordugâhı', 'vk', 1); ek({ x: -1260, z: -1410 }, 'Roket mevzileri', 'vk', 1); ek({ x: -1240, z: -1320 }, 'KASRAQ', 'kasaba', 0); ek({ x: -1125, z: -1038 }, 'Vaha', 'vk', 2); ek({ x: -1260, z: 262 }, 'AKGÖL', 'kasaba', 0); ek({ x: 112, z: 72 }, 'Senin arsan', 'resmi', 0); for (const k of d.akgol?.koyler ?? []) ek(k, k.ad, 'kasaba', 1);
    ek({ x: FUZE_USSU.x, z: FUZE_USSU.z }, 'Bozkır Füze Üssü', 'fuze', 0); ek({ x: ATOM_TESISI.x, z: ATOM_TESISI.z }, 'Atom Araştırma Merkezi', 'atom', 0); for (const b of RESMI_LISTESI) ek({ x: b.x, z: GARNIZON_Z }, { istihbarat: 'İstihbarat', garnizon: 'Garnizon Komutanlığı', askerlik: 'Askerlik Şubesi', jandarma: 'Jandarma' }[b.k], 'resmi', 1); ek({ x: 207, z: -1260 }, 'Drenova Atom Enstitüsü', 'vk', 1);
    ek({ x: -128, z: 470 }, 'Kızıltepe Bor Madeni', 'resmi', 0); ek({ x: 124, z: 470 }, 'Karadere Petrol Sahası', 'resmi', 0); ek({ x: -212, z: 330 }, 'Kızılova Araç Tesisi', 'resmi', 0); for (const s of d.cezaAlani?.ictima ?? []) ek(s.merkez, `İçtima: ${s.ad}`, 'resmi', 1); if (d.cezaAlani) { ek(d.cezaAlani.sehpa.merkez, 'İnfaz alanı', 'resmi', 1); ek(d.cezaAlani.duvar.merkez, 'Atış duvarı', 'resmi', 1); } for (const b of d.ozBatarya?.L ?? []) ek(b.konum, b.ad.replace('SİPER', 'Siper bataryası').replace('GÖKPERDE', 'Gökperde bataryası'), 'fuze', 1);
    KARAKOL_LISTESI.forEach((k, i) => ek(k, i ? 'Doğu gözetleme' : 'Batı gözetleme', 'kule', 1));
  }

  /* ------------------------------------------------------------
     Olaylar
     ------------------------------------------------------------ */
  _olaylariBagla() {
    for (const d of document.querySelectorAll('.bh-arac')) {
      d.addEventListener('click', () => {
        if (this.havaDestekModu) return;
        const a = d.dataset.arac;
        if (a === 'sil') { if (d._emin || !this.isaretler.length) { d._emin = false; d.textContent = 'İşaretleri sil'; this.etiket.sifirla(); ses.arayuz('geri'); } else { d._emin = true; d.textContent = 'Hepsini sil?'; ses.arayuz('gez'); setTimeout(() => { d._emin = false; d.textContent = 'İşaretleri sil'; }, 3000); } return; }
        if (a === 'ben') { this.merkez.set(this.oyuncu.konum.x, this.oyuncu.konum.z); ses.arayuz('gez'); return; }
        this.arac = a;
        for (const x of document.querySelectorAll('.bh-arac')) x.classList.toggle('aktif', x === d);
        this.buyukTuval.classList.toggle('isaret-modu', a === 'isaret');
        ses.arayuz('gez');
      });
    }
    $('#bh-katmanlar')?.replaceChildren(...Object.entries(KATMAN_AD).map(([k, ad]) => { const b = el('button', { type: 'button', class: 'aktif', metin: ad, onClick: () => { this.katman[k] = !this.katman[k]; b.classList.toggle('aktif', this.katman[k]); ses.arayuz('gez'); } }); return b; }));
    $('#bh-kapat')?.addEventListener('click', () => this.buyukKapat());

    /* kaydırma / işaretleme */
    this.buyukTuval.addEventListener('mousedown', (ev) => {
      if (!this.buyukAcik) return;
      const E = this.etiket, d0 = this._ekrandanDunyaya(ev);
      if (!this.havaDestekModu) {
        if (E.tasinan) { const t = E.tasinan; E.tasinan = null; this.buyukTuval.classList.toggle('isaret-modu', this.arac === 'isaret'); if (ev.button !== 2) { t.x = d0.x; t.z = d0.z; t.zaman = performance.now(); E.sakla(); ses.arayuz('sec'); } return; }
        const v = E.bul(ev); if (v) { ses.arayuz('gez'); E.ac(v, ev); return; } if (E.acik) { E.kapat(); if (ev.button !== 2) return; }
      }
      if (this.arac === 'isaret' || ev.button === 2) {
        const d = d0;
        if (this.havaDestekModu) {
          if (this.havaIsaretleri.length >= 16) { ses.arayuz('hata'); return; }
          this.havaIsaretleri.push({ x: d.x, z: d.z, zaman: performance.now() });
          const durum = $('#bh-hava-uyari'); if (durum) durum.textContent = `${this.havaIsaretleri.length} hedef işaretlendi. G'yi bırakınca hava unsuru kalkar.`;
        } else if (this.aracHedefi?.(d.x, d.z)) { this._aracIsaret = { x: d.x, z: d.z }; setTimeout(() => this.buyukKapat(), 350); }
        else E.ac(this.isaretEkle(d.x, d.z), ev);
        ses.arayuz('sec');
        return;
      }
      this._suruyor = true;
      this._sonFare = { x: ev.clientX, y: ev.clientY };
      this.buyukTuval.classList.add('tasiniyor');
    });
    this.buyukTuval.addEventListener('contextmenu', (ev) => ev.preventDefault());
    window.addEventListener('mouseup', () => { this._suruyor = false; this.buyukTuval.classList.remove('tasiniyor'); });
    window.addEventListener('mousemove', (ev) => {
      if (!this.buyukAcik) return;
      this._imlec = ev.target === this.buyukTuval ? this._ekrandanDunyaya(ev) : null;
      if (!this._suruyor) return;
      const o = this._buyukOlcek() * this._css(); this.merkez.x -= (ev.clientX - this._sonFare.x) / o; this.merkez.y -= (ev.clientY - this._sonFare.y) / o;
      this._sonFare = { x: ev.clientX, y: ev.clientY };
      this._merkeziKistir();
    });
    this.buyukTuval.addEventListener('wheel', (ev) => {
      if (!this.buyukAcik) return;
      ev.preventDefault();
      const once = this._ekrandanDunyaya(ev);
      this.zoom = kistir(this.zoom * (ev.deltaY < 0 ? 1.16 : 0.862), 0.32, 7);
      const sonra = this._ekrandanDunyaya(ev);
      // imlecin altındaki noktayı sabit tut
      this.merkez.x += once.x - sonra.x;
      this.merkez.y += once.z - sonra.z;
      this._merkeziKistir();
      $('#bh-zoom-deger').textContent = this.zoom.toFixed(1).replace('.', ',') + ' kat';
    }, { passive: false });

  }

  isaretEkle(x, z, ek) { return this.etiket.ekle(x, z, ek); }

  _merkeziKistir() {
    this.merkez.x = kistir(this.merkez.x, this.xSol + 20, this.xSag - 20);
    this.merkez.y = kistir(this.merkez.y, this.zUst + 20, this.zAlt - 20);
  }

  /** Tabletin içinde sayfa küçültülür: ekran pikseli / sayfa pikseli. */
  _css(k = this.buyukTuval.getBoundingClientRect()) { return k.width / (this.buyukTuval.clientWidth || k.width || 1); }
  /** CSS pikseli / metre. */
  _buyukOlcek() { return ((this.buyukTuval.clientWidth || 800) / 400) * this.zoom; }

  _ekrandanDunyaya(ev) {
    const k = this.buyukTuval.getBoundingClientRect(), o = this._buyukOlcek() * this._css(k);
    return { x: this.merkez.x + (ev.clientX - k.left - k.width / 2) / o, z: this.merkez.y + (ev.clientY - k.top - k.height / 2) / o };
  }

  /* ------------------------------------------------------------
     Büyük harita açma / kapama
     ------------------------------------------------------------ */
  buyukAc() {
    if (this.buyukAcik) return;
    this.buyukAcik = true;
    this.merkez.set(this.oyuncu.konum.x, this.oyuncu.konum.z);
    katmanGoster('buyuk-harita', true);
    $('#bh-zoom-deger').textContent = this.zoom.toFixed(1).replace('.', ',') + ' kat';
    ses.arayuz('sec');
    this._boyutGuncelle();
    this._yanSayac = 0;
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
    for (const arac of document.querySelectorAll('.bh-arac')) arac.classList.toggle('aktif', arac.dataset.arac === this.arac);
    const durum = $('#bh-hava-uyari');
    if (durum) {
      durum.textContent = acik ? "Hedefleri haritada işaretle. G'yi bırakınca hava unsuru kalkar." : '';
      durum.classList.toggle('aktif', acik);
    }
  }

  havaHedefleriniAl() {
    return this.havaIsaretleri.map((i) => new THREE.Vector3(i.x, this.dunya.yukseklik(i.x, i.z), i.z));
  }

  _boyutGuncelle() {
    const g = this.buyukTuval.clientWidth, y = this.buyukTuval.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.buyukTuval.width !== Math.round(g * dpr) || this.buyukTuval.height !== Math.round(y * dpr)) { this.buyukTuval.width = g * dpr; this.buyukTuval.height = y * dpr; }
  }

  /** Dünya koordinatını kare referansına çevirir: "G7" gibi. */
  _izgaraReferansi(x, z) {
    return harfi(kistir(Math.floor((x - this.xSol) / HUCRE), 0, 98)) + (kistir(Math.floor((z - this.zUst) / HUCRE), 0, 98) + 1);
  }

  /* ------------------------------------------------------------
     Her kare
     ------------------------------------------------------------ */
  guncelle(dt, dusmanlar) {
    this._kucukBirikim = (this._kucukBirikim ?? 1) + dt;
    if (ayarlar.al('minimapGoster') && !this.buyukAcik && this._kucukBirikim >= (ayarlar.sade ? 1 / 22 : 1 / 30) - 0.002) { this._kucukBirikim = 0; this._kucukCiz(dusmanlar); }
    if (this.buyukAcik) {
      this._buyukBirikim = (this._buyukBirikim ?? 1) + dt;
      if (this._buyukBirikim >= 1 / 30) { this._buyukBirikim = 0; this._boyutGuncelle(); this._buyukCiz(dusmanlar); }
      this._yanSayac = (this._yanSayac ?? 0) - dt; if (this._yanSayac <= 0) { this._yanSayac = 0.5; this._yanYaz(); }
    }
  }

  get _askerler() { return this.dunya.komutaBaglami?.dostlar ?? []; }

  /* ---------------- küçük harita ---------------- */
  _kucukCiz(dusmanlar) {
    const g = this.kg, b = this.kucukTuval.width, m = b / 2, o = m / this.kucukMenzil, don = ayarlar.al('minimapDonsun'), yaw = this.oyuncu.bakis.yaw, p = this.oyuncu.konum;
    g.save(); g.clearRect(0, 0, b, b); g.beginPath(); g.arc(m, m, m - 4, 0, 7); g.clip(); g.fillStyle = '#10140f'; g.fillRect(0, 0, b, b);
    if (p.y < -30) { /* yerin altında uydu görmez */ const t = performance.now() * 0.001; for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(200,210,196,${0.05 + 0.16 * Math.abs(Math.sin(i * 7.7 + Math.floor(t * 14)))})`; g.fillRect((i * 97.3 + Math.floor(t * 14) * 53) % b, (i * 61.7 + Math.floor(t * 14) * 31) % b, 3 + i % 9, 2); } this._yaz(g, 'Sinyal yok', m, m - 16, 1.7, '#d8ddd0'); this._yaz(g, 'Yer altındasın', m, m + 18, 1.3, '#9aa392'); g.restore(); return; }
    /* zemin: dört büyük fotoğraf yerine, çevresi bir kez basılmış küçük bir tuval */
    const Z = (this._kz ??= { c: el('canvas', { width: 760, height: 760 }) }), pay = (760 / 2 - m * 1.02) / o;
    if (Z.x === undefined || Z.o !== o || Math.abs(p.x - Z.x) > pay || Math.abs(p.z - Z.z) > pay) { const q = Z.c.getContext('2d', { alpha: false }); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#10140f'; q.fillRect(0, 0, 760, 760); q.imageSmoothingQuality = 'high'; q.translate(380 - p.x * o, 380 - p.z * o); this._zeminBas(q, o); this._hatCiz(q, o, 1.7, false); Object.assign(Z, { x: p.x, z: p.z, o }); }
    g.translate(m, m); if (don) g.rotate(yaw); g.translate(-p.x * o, -p.z * o); g.imageSmoothingQuality = 'low'; g.drawImage(Z.c, Z.x * o - 380, Z.z * o - 380);
    for (const y of this.yerler) if (y.oncelik < 2 && !(this.arsasiz && y.ad === 'Senin arsan')) this._yerBas(g, y, o, 1.45, don ? -yaw : 0);
    for (const a of this._askerler) if (a.sahadaMi && a.canli) this._birlikCiz(g, a, o, 1.15, don ? -yaw : 0, false); for (const a of this.dunya.komutaBaglami?.sihhiye ?? []) this._birlikCiz(g, a, o, 1.5, don ? -yaw : 0, false); this._aracCiz(g, o, 1.3, don ? -yaw : 0);
    this._dusmanCiz(g, o, dusmanlar, 1.5, don ? -yaw : 0); this._isaretCiz(g, o, 1.5, false, don ? -yaw : 0); this._gorevCiz(g, o, 1.7, this.kucukMenzil * 0.9);
    g.restore();
    /* kenar: koyu halka, derece çizgileri, yönler */
    g.save(); g.translate(m, m); g.strokeStyle = 'rgba(6,9,7,.72)'; g.lineWidth = 15; g.beginPath(); g.arc(0, 0, m - 9, 0, 7); g.stroke();
    for (let d = 0; d < 360; d += 15) { const a = d * Math.PI / 180 + (don ? yaw : 0) - Math.PI / 2, u = d % 45 ? 5 : 9; g.strokeStyle = d % 45 ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(Math.cos(a) * (m - 3), Math.sin(a) * (m - 3)); g.lineTo(Math.cos(a) * (m - 3 - u), Math.sin(a) * (m - 3 - u)); g.stroke(); }
    g.font = `700 25px ${YAZI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [h, d] of [['K', 0], ['D', 90], ['G', 180], ['B', 270]]) { const a = d * Math.PI / 180 + (don ? yaw : 0) - Math.PI / 2, x = Math.cos(a) * (m - 31), y = Math.sin(a) * (m - 31); g.lineWidth = 5; g.strokeStyle = 'rgba(6,9,7,.8)'; g.strokeText(h, x, y); g.fillStyle = h === 'K' ? VURGU : '#e8ebe4'; g.fillText(h, x, y); }
    if (!don) g.rotate(-yaw); this._okCiz(g, 1.9); g.restore();
  }

  _okCiz(g, k) {
    const s = g.createLinearGradient(0, 0, 0, -52 * k); s.addColorStop(0, 'rgba(255,255,255,.30)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 52 * k, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); g.fill();
    g.beginPath(); g.moveTo(0, -9 * k); g.lineTo(6.6 * k, 7 * k); g.lineTo(0, 3.4 * k); g.lineTo(-6.6 * k, 7 * k); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3 * k; g.strokeStyle = 'rgba(6,9,7,.9)'; g.stroke(); g.fillStyle = '#fff'; g.fill();
  }

  /* ---------------- duran katman ----------------
     Fotoğraf, eş yükselti eğrileri ve ızgara kaydırırken değişmez;
     ama eskiden her karede baştan çiziliyordu (on binlerce eğri
     parçası). Harita bu yüzden takılıyordu. Artık ekrandan biraz
     büyük bir tuvale BİR kez basılır, kaydırınca o tuval kayar;
     kenarına gelince ya da yakınlaşma durunca yenilenir. */
  _duraniBas(g, W, H, s, o, k) {
    const D = (this._duran ??= new WeakMap()), im = `${W}|${H}|${k}|${+this.katman.egri}${+this.katman.izgara}`; let d = D.get(g.canvas); if (!d) D.set(g.canvas, d = { c: document.createElement('canvas') });
    const simdi = performance.now(), PAY = 1.36, ayni = d.im === im && d.o === o; if (d.sonO !== o) { d.sonO = o; d.oAni = simdi; }
    const kaydi = !ayni || Math.abs(s.x - d.x) * o > W * (PAY - 1) / 2 - 2 || Math.abs(s.z - d.z) * o > H * (PAY - 1) / 2 - 2, b0 = o / (d.o || o), zoomda = d.im === im && d.o !== o && simdi - d.oAni < 130 && Math.abs(s.x - d.x) * o + W / 2 <= d.c.width * b0 / 2 + 2 && Math.abs(s.z - d.z) * o + H / 2 <= d.c.height * b0 / 2 + 2;
    if (kaydi && !zoomda) {
      const w = Math.ceil(W * PAY), h = Math.ceil(H * PAY), y = d.c; if (y.width !== w || y.height !== h) { y.width = w; y.height = h; } const q = y.getContext('2d', { alpha: false }); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#0d110e'; q.fillRect(0, 0, w, h);
      q.save(); q.translate(w / 2 - s.x * o, h / 2 - s.z * o); this._duraniCiz(q, o, k, { x0: s.x - w / 2 / o, x1: s.x + w / 2 / o, z0: s.z - h / 2 / o, z1: s.z + h / 2 / o }); q.restore(); Object.assign(d, { im, o, x: s.x, z: s.z });
    }
    const b = o / d.o, w = d.c.width * b, h = d.c.height * b, x = W / 2 - (s.x - d.x) * o - w / 2, y = H / 2 - (s.z - d.z) * o - h / 2; g.imageSmoothingQuality = 'low'; if (b === 1) g.drawImage(d.c, Math.round(x), Math.round(y)); else g.drawImage(d.c, x, y, w, h);
  }

  _duraniCiz(g, o, k, G) {
    const T = this.katman; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; this._zeminBas(g, o); g.lineJoin = g.lineCap = 'round';
    if (T.egri) { g.save(); g.scale(o, o); for (const e of this.egriler) { g.lineWidth = (e.ana ? 1.35 : 0.7) * k / o; g.strokeStyle = e.ana ? 'rgba(238,226,190,.50)' : 'rgba(238,226,190,.24)'; g.stroke(e.yol); } g.restore();
      g.font = `600 ${12 * k}px ${YAZI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [x, z, kot, a] of this.kotlar) { if (x < G.x0 || x > G.x1 || z < G.z0 || z > G.z1) continue; g.save(); g.translate(x * o, z * o); g.rotate(Math.abs(a) > Math.PI / 2 ? a + Math.PI : a); g.lineWidth = 3 * k; g.strokeStyle = 'rgba(40,42,32,.75)'; g.strokeText(kot, 0, 0); g.fillStyle = 'rgba(238,226,190,.85)'; g.fillText(kot, 0, 0); g.restore(); } }
    if (T.izgara) { g.strokeStyle = 'rgba(255,255,255,.17)'; g.lineWidth = k; g.beginPath(); const sl = this.xSol, sg = this.xSag; for (let v = sl; v <= sg; v += HUCRE) { g.moveTo(v * o, this.zUst * o); g.lineTo(v * o, this.zAlt * o); } for (let v = this.zUst; v <= this.zAlt; v += HUCRE) { g.moveTo(sl * o, v * o); g.lineTo(sg * o, v * o); } g.stroke(); }
  }

  /* ---------------- ortak çizim ----------------
     Komuta masası ve duraklatma ekranı da bunu çağırır.
     s: {x, z, olcek (piksel/m), dpr, etiket, secili, dusman} */
  tabloCiz(g, W, H, s) { if (!s.katman) { this._tabloCiz(g, W, H, s); return; } const K = this.katman; this.katman = { ...K, ...s.katman }; this._tabloCiz(g, W, H, s); this.katman = K; }
  _tabloCiz(g, W, H, s) {
    const o = s.olcek, k = s.dpr ?? 1, T = this.katman; g.save(); g.fillStyle = '#0d110e'; g.fillRect(0, 0, W, H); this._duraniBas(g, W, H, s, o, k); g.translate(W / 2 - s.x * o, H / 2 - s.z * o); g.lineJoin = g.lineCap = 'round';
    if (T.hat) this._hatCiz(g, o, k, true, s.sade || s.dusmanGoster);
    if (T.yer) for (const y of this.yerler) if (!(this.arsasiz && y.ad === 'Senin arsan')) this._yerCiz(g, y, o, k, 0, o > (y.oncelik === 2 ? 5.2 : y.oncelik ? 2.6 : 1.1) * k);
    if (T.birlik) for (const a of this._askerler) if (a.sahadaMi && a.canli) this._birlikCiz(g, a, o, k, 0, o > 4.4 * k || s.secili === a, s.secili === a); if (T.birlik) this._aracCiz(g, o, k, 0);
    this._dusmanCiz(g, o, s.dusman, k, 0, s.dusmanGoster); this._isaretCiz(g, o, k, true); if (this.havaDestekModu || !s.sade) this._gorevCiz(g, o, k);
    if (this.oyuncu.konum.y > -30) { g.save(); g.translate(this.oyuncu.konum.x * o, this.oyuncu.konum.z * o); g.rotate(-this.oyuncu.bakis.yaw); this._okCiz(g, k * 1.15); g.restore(); } g.restore();
    if (T.izgara) this._kenarHarfleri(g, W, H, s);
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.66); v.addColorStop(0, 'rgba(6,9,7,0)'); v.addColorStop(1, 'rgba(6,9,7,.62)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  /** Kare harf ve sayıları kenarda durur, harita kaydıkça kayar. */
  _kenarHarfleri(g, W, H, s) {
    const o = s.olcek, k = s.dpr ?? 1, r = -this.xSol, EN = this.xSag - this.xSol, ust = (s.kenar ?? 0) * k; g.font = `600 ${15 * k}px ${YAZI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const yaz = (t, x, y) => { g.lineWidth = 4 * k; g.strokeStyle = 'rgba(6,9,7,.75)'; g.strokeText(t, x, y); g.fillStyle = 'rgba(255,255,255,.86)'; g.fillText(t, x, y); };
    for (let i = 0; this.zUst + i * HUCRE < this.zAlt; i++) { const x = W / 2 + (-r + (i + 0.5) * HUCRE - s.x) * o, y = H / 2 + (this.zUst + (i + 0.5) * HUCRE - s.z) * o; if (i * HUCRE < EN && x > 20 * k && x < W - 20 * k) yaz(harfi(i), x, ust + 13 * k); if (y > ust + 30 * k && y < H - 14 * k) yaz(String(i + 1), 13 * k, y); }
  }

  /** Sınır, geçitler, savunma bölgesi ve sızma çizgisi. */
  _hatCiz(g, o, k, yazi, sade = false) {
    const y0 = SINIR_Z * o, u = HAT_UZUNLUK / 2, A = [...SINIR_ACIKLIKLARI].sort((a, b) => a.x - b.x); g.lineCap = 'butt';
    const parca = []; let im = -u; for (const a of A) { if (a.x - a.genislik / 2 > im) parca.push([im, a.x - a.genislik / 2]); im = Math.max(im, a.x + a.genislik / 2); } if (im < u) parca.push([im, u]);
    /* sınır duvarı: koyu yatak üstünde beyaz çizgi, düşman yakasına dişler */
    for (const [w, r] of [[6.5 * k, 'rgba(8,11,9,.8)'], [2.6 * k, '#f1efe4']]) { g.lineWidth = w; g.strokeStyle = r; g.beginPath(); for (const [a, b] of parca) { g.moveTo(a * o, y0); g.lineTo(b * o, y0); } g.stroke(); }
    if (yazi) { g.fillStyle = '#f1efe4'; g.beginPath(); for (const [a, b] of parca) for (let x = a + 3; x < b - 2; x += 7) { g.moveTo((x - 1.1) * o, y0); g.lineTo((x + 1.1) * o, y0); g.lineTo(x * o, y0 - 1.9 * o); } g.fill(); }
    /* açıklıklar: düşmanın yaklaşma okları */
    for (const a of A) { const x = a.x * o, w = Math.max(a.genislik * 0.36 * o, 4 * k), b = Math.max(9 * o, 15 * k); g.fillStyle = 'rgba(255,106,85,.90)'; g.strokeStyle = 'rgba(8,11,9,.8)'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y0 + b * 0.32); g.lineTo(x + w, y0 - b * 0.34); g.lineTo(x + w * 0.48, y0 - b * 0.34); g.lineTo(x + w * 0.62, y0 - b * 1.2); g.lineTo(x - w * 0.62, y0 - b * 1.2); g.lineTo(x - w * 0.48, y0 - b * 0.34); g.lineTo(x - w, y0 - b * 0.34); g.closePath(); g.stroke(); g.fill(); }
    /* savunma bölgesi ve sızma çizgisi */
    g.strokeStyle = 'rgba(143,208,245,.85)'; g.lineWidth = 1.7 * k; g.setLineDash([9 * k, 6 * k]); g.strokeRect(BOLGE.xMin * o, BOLGE.zMin * o, (BOLGE.xMax - BOLGE.xMin) * o, (BOLGE.zMax - BOLGE.zMin) * o); g.setLineDash([]);
    g.strokeStyle = 'rgba(255,106,85,.85)'; g.lineWidth = 1.9 * k; g.beginPath(); g.moveTo(-u * o, SIZMA_Z * o); g.lineTo(u * o, SIZMA_Z * o); g.stroke(); g.lineCap = 'round';
    if (yazi && o > 1.6 * k) { this._yaz(g, 'Sınır', (-u + 8) * o, y0 + 13 * k, k, '#f1efe4', 'left'); this._yaz(g, 'Savunma bölgesi', (BOLGE.xMin + 1.5) * o, BOLGE.zMax * o - 11 * k, k, DOST, 'left'); this._yaz(g, sade ? 'Sızma çizgisi' : 'Sızma çizgisi: burayı geçen düşman bayrağa yönelir', (sade ? -72 : -u + 8) * o, SIZMA_Z * o + 13 * k, k, '#ffa394', 'left'); if (o > 2.6 * k) for (const a of A) this._yaz(g, a.tur === 'gecit' ? 'Ana geçit' : 'Gedik', a.x * o, y0 + 25 * k, k, '#ffa394'); }
  }
  _yaz(g, t, x, y, k, renk, hiza = 'center', boy = 14) { g.font = `600 ${boy * k}px ${YAZI}`; g.textAlign = hiza; g.textBaseline = 'middle'; g.lineWidth = 3.6 * k; g.strokeStyle = 'rgba(6,9,7,.82)'; g.strokeText(t, x, y); g.fillStyle = renk; g.fillText(t, x, y); }

  /** Küçük haritadaki işaret: türü başına bir kez çizilir, sonra resim olarak basılır. */
  _yerBas(g, y, o, k, don) {
    if (y.tur === 'kasaba') return; const x = y.x * o, z = y.z * o, u = this.kucukTuval.width / 2 + 40, px = x - this.oyuncu.konum.x * o, pz = z - this.oyuncu.konum.z * o; if (px * px + pz * pz > u * u) return;
    const B = 64, an = y.tur + (y.tur === 'siginak' || y.tur === 'resmi' ? y.ad[0] : ''), M = (this._yerRes ??= new Map()); let c = M.get(an);
    if (!c) { c = document.createElement('canvas'); c.width = c.height = B; const q = c.getContext('2d'); q.translate(B / 2, B / 2); this._yerCiz(q, { ...y, x: 0, z: 0 }, 1, k, 0, false); if (document.fonts?.status !== 'loading') M.set(an, c); }
    g.save(); g.translate(x, z); if (don) g.rotate(don); g.drawImage(c, -B / 2, -B / 2); g.restore();
  }
  /** Yer işaretleri: dost tesis çerçevesi içinde askerî simge. */
  _yerCiz(g, y, o, k, don, yazi) {
    g.save(); g.translate(y.x * o, y.z * o); if (don) g.rotate(don); const w = 11 * k, h = 8 * k; g.lineWidth = 1.6 * k;
    if (y.tur === 'kasaba') { if (yazi) this._yaz(g, y.ad, 0, 0, k, '#f1efe4', 'center', 19); g.restore(); return; }
    if (y.tur === 'vk') { g.beginPath(); g.moveTo(0, -8 * k); g.lineTo(8 * k, 0); g.lineTo(0, 8 * k); g.lineTo(-8 * k, 0); g.closePath(); g.fillStyle = '#3a1410'; g.fill(); g.strokeStyle = DUSMAN; g.stroke(); if (yazi) this._yaz(g, y.ad, 14 * k, 0, k, '#ffc2b5', 'left', 14.5); g.restore(); return; }
    if (y.tur === 'pist' || y.tur === 'siginak' || y.tur === 'kule' || y.tur === 'dukkan' || y.tur === 'resmi' || y.tur === 'fuze' || y.tur === 'atom') { g.beginPath(); y.tur === 'kule' ? (g.moveTo(0, -8 * k), g.lineTo(7.5 * k, 6 * k), g.lineTo(-7.5 * k, 6 * k), g.closePath()) : y.tur === 'pist' ? g.arc(0, 0, 8.5 * k, 0, 7) : g.rect(-7.5 * k, -7.5 * k, 15 * k, 15 * k); g.fillStyle = KOYU; g.fill(); g.strokeStyle = DOST; g.stroke(); this._yazIc(g, { pist: 'H', siginak: y.ad[0], kule: '', dukkan: 'B', resmi: y.ad[0], fuze: 'F', atom: 'A' }[y.tur], k); if (y.tur === 'kule') { g.fillStyle = DOST; g.beginPath(); g.arc(0, 1.4 * k, 2 * k, 0, 7); g.fill(); } }
    else {
      g.fillStyle = '#1b4a66'; g.strokeStyle = DOST; g.beginPath(); g.rect(-w, -h, w * 2, h * 2); g.fill(); g.stroke(); g.beginPath();
      if (y.tur === 'hastane') { g.moveTo(0, -h); g.lineTo(0, h); g.moveTo(-w, 0); g.lineTo(w, 0); } else if (y.tur === 'ikmal') { g.moveTo(-w, h * 0.42); g.lineTo(w, h * 0.42); } else if (y.tur === 'kisla') { g.moveTo(-w, -h); g.lineTo(w, h); g.moveTo(w, -h); g.lineTo(-w, h); } else { g.moveTo(-w, -h * 0.35); g.lineTo(w, -h * 0.35); g.moveTo(-w, h); g.lineTo(-w, h * 2.5); }
      g.stroke();
    }
    if (yazi) this._yaz(g, y.ad, 15 * k, 0, k, '#f1efe4', 'left', 14.5); g.restore();
  }
  _yazIc(g, t, k) { if (!t) return; g.font = `700 ${12.5 * k}px ${YAZI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#dff1fc'; g.fillText(t, 0, 0.8 * k); }

  /** Asker: mavi çerçeve, sınıfına göre iç çizgi, bakış oku. */
  _birlikCiz(g, a, o, k, don, yazi, secili = false) {
    const w = 8 * k, h = 5.6 * k, T = a.turAnahtari, yar = a.yarali; g.save(); g.translate(a.konum.x * o, a.konum.z * o);
    g.save(); g.rotate(-(a.yaw ?? 0)); g.fillStyle = yar ? '#ffcf66' : DOST; g.beginPath(); g.moveTo(0, 15 * k); g.lineTo(3.4 * k, 9.4 * k); g.lineTo(-3.4 * k, 9.4 * k); g.fill(); g.restore(); if (don) g.rotate(don);
    g.beginPath(); g.rect(-w, -h, w * 2, h * 2); g.lineWidth = 3.4 * k; g.strokeStyle = 'rgba(6,9,7,.75)'; g.stroke(); g.fillStyle = yar ? '#6e4a12' : '#1b4a66'; g.fill(); g.lineWidth = 1.5 * k; g.strokeStyle = yar ? '#ffcf66' : DOST; g.stroke();
    g.beginPath(); if (T === 'sihhiyeci') { g.moveTo(0, -h); g.lineTo(0, h); g.moveTo(-w, 0); g.lineTo(w, 0); } else { g.moveTo(-w, -h); g.lineTo(w, h); g.moveTo(w, -h); g.lineTo(-w, h); } g.lineWidth = 1.1 * k; g.stroke(); if (T === 'makineli' || T === 'nisanci') { g.fillStyle = DOST; g.beginPath(); T === 'makineli' ? g.rect(-1.4 * k, -h - 4 * k, 2.8 * k, 3 * k) : g.arc(0, -h - 2.8 * k, 1.8 * k, 0, 7); g.fill(); }
    if (secili) { g.strokeStyle = VURGU; g.lineWidth = 2 * k; g.beginPath(); g.arc(0, 0, 17 * k, 0, 7); g.stroke(); }
    if (yazi) this._yaz(g, a.kimlik?.soyad || a.ad || '', 0, -h - 11 * k, k, yar ? '#ffcf66' : '#dff1fc', 'center', 13); g.restore();
  }

  /** Araçlar: paletli dolu, tekerlekli çentikli; içinde olduğun parlak. Karşı tarafınki ancak yakındaysa bilinir. */
  _aracCiz(g, o, k, don) {
    const F = this.filo, U = this.cvAg?.sen?.ulke; if (!F) return; for (const a of F.liste) {
      /* çevrimiçinde yalnız kendi aracın ve kendi askerinin bindiği görünür */ if (U && F.binili !== a && !(a.cvA && (a.cvA.ulke === U || this.cvAg.oyuncular.get(a.cvA.surucu)?.kimlik.ulke === U))) continue;
      if (!a.canli || (a.volk && !a.bilinir && !HILE.rontgen)) continue; const w = (a.T.tur === 'tank' ? 6 : 4.6) * k, h = (a.T.d > 6 ? 9.5 : 7) * k, r = a.volk ? DUSMAN : F.binili === a ? '#fff' : DOST; g.save(); g.translate(a.p.x * o, a.p.z * o); g.rotate(-a.yaw); void don;
      g.beginPath(); g.moveTo(-w, -h); g.lineTo(w, -h); g.lineTo(w, h * 0.55); g.lineTo(0, h * 1.15); g.lineTo(-w, h * 0.55); g.closePath(); g.lineWidth = 3.4 * k; g.strokeStyle = 'rgba(6,9,7,.8)'; g.stroke(); g.fillStyle = a.volk ? '#6b1d12' : '#1b4a66'; g.fill(); g.lineWidth = 1.5 * k; g.strokeStyle = r; g.stroke(); if (a.T.tur === 'tank') { g.beginPath(); g.arc(0, -h * 0.1, w * 0.5, 0, 7); g.moveTo(0, 0); g.lineTo(0, h * 0.8); g.stroke(); } g.restore();
      if (a.gorev?.yol && !a.volk) { const Y = a.gorev.yol; g.save(); g.setLineDash([5 * k, 4 * k]); g.lineWidth = 2 * k; g.strokeStyle = VURGU; g.beginPath(); g.moveTo(a.p.x * o, a.p.z * o); for (let i = a.gorev.i; i < Y.length; i += 3) g.lineTo(Y[i].x * o, Y[i].z * o); g.lineTo(Y.at(-1).x * o, Y.at(-1).z * o); g.stroke(); g.restore(); }
    }
  }

  _dusmanCiz(g, o, L, k, don = 0, zorla = false) {
    /* Düşmanın yeri haritadan değil gözden ve telsizden öğrenilir;
       istenirse Ayarlar'dan açılır. */
    if (!L || (!zorla && !HILE.rontgen && ayarlar.al('haritadaDusman') !== true)) return;
    for (const d of L) { if (!d.canli) continue; const r = (d.tur.elit ? 9.5 : 7.5) * k; g.save(); g.translate(d.konum.x * o, d.konum.z * o); if (don) g.rotate(don); g.beginPath(); g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); g.lineWidth = 3.2 * k; g.strokeStyle = 'rgba(6,9,7,.75)'; g.stroke(); g.fillStyle = '#6b1d12'; g.fill(); g.lineWidth = 1.5 * k; g.strokeStyle = DUSMAN; g.stroke(); g.beginPath(); g.moveTo(-r / 2, -r / 2); g.lineTo(r / 2, r / 2); g.moveTo(r / 2, -r / 2); g.lineTo(-r / 2, r / 2); g.lineWidth = 1.1 * k; g.stroke(); g.restore(); }
  }

  /** Görev noktası: küçük haritada kenara yapışır, yön hep belli olur. */
  _gorevCiz(g, o, k, sinir = Infinity) {
    const n = this.gorevNoktasi; if (!n) return; const p = this.oyuncu.konum; let dx = n.x - p.x, dz = n.z - p.z; const u = Math.hypot(dx, dz); if (u > sinir) { dx *= sinir / u; dz *= sinir / u; }
    const r = 6.5 * k; g.save(); g.translate((p.x + dx) * o, (p.z + dz) * o); g.beginPath(); g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); g.lineWidth = 3 * k; g.strokeStyle = 'rgba(6,9,7,.85)'; g.stroke(); g.fillStyle = n.tur === 'dusman' ? DUSMAN : VURGU; g.fill(); g.restore();
  }

  _isaretCiz(g, o, k, yazi, don = 0) {
    if (this.cvAg) mevkiCiz(g, o, k, yazi, don, this.cvAg, this);
    /* çevrimiçi: kendi yerlerin, kapılar */ for (const n of this.cvNoktalar ?? []) { const p = this.oyuncu.konum; if (!yazi && Math.hypot(n.x - p.x, n.z - p.z) > 130) continue; const r = (n.kapi ? 4 : 5.5) * k; g.save(); g.translate(n.x * o, n.z * o); if (don) g.rotate(don); g.lineWidth = 2.6 * k; g.strokeStyle = 'rgba(6,9,7,.85)'; g.fillStyle = n.renk; g.beginPath(); if (n.kapi) g.rect(-r, -r * 0.6, r * 2, r * 1.2); else { g.moveTo(-r, r * 0.8); g.lineTo(-r, -r * 0.2); g.lineTo(0, -r); g.lineTo(r, -r * 0.2); g.lineTo(r, r * 0.8); g.closePath(); } g.stroke(); g.fill(); if (yazi) this._yaz(g, n.ad, 0, 15 * k, k, '#f1ecd8', 'center', 12); g.restore(); }
    /* gelen füzeler: düşeceği yer yanıp söner, yolu kesik çizgidir */
    for (const m of this.filo?.c.dusmanFuze?.ucan ?? []) { const y = 0.55 + 0.45 * Math.sin(performance.now() * 0.012); g.save(); g.strokeStyle = '#ff4a34'; g.globalAlpha = 0.75; g.lineWidth = 1.8 * k; g.setLineDash([7 * k, 6 * k]); g.beginPath(); g.moveTo(m.p.x * o, m.p.z * o); g.lineTo(m.h.x * o, m.h.z * o); g.stroke(); g.setLineDash([]); g.globalAlpha = y; g.lineWidth = 3 * k; g.beginPath(); g.arc(m.h.x * o, m.h.z * o, Math.max(11 * o, 9 * k), 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = '#ff4a34'; g.beginPath(); g.arc(m.p.x * o, m.p.z * o, 4.5 * k, 0, 7); g.fill(); g.restore(); }
    if (!this.havaDestekModu) { const p = this.oyuncu.konum, E = this.etiket; for (const i of this.isaretler) { if (yazi) etiketCiz(g, i, o, k, { don, secili: E?.acik === i || E?.tasinan === i, uzak: `${this._izgaraReferansi(i.x, i.z)} · ${Math.round(Math.hypot(i.x - p.x, i.z - p.z))} m` }); else { /* küçük haritada uzaktaki işaret kenarda renkli çentik olur */ const dx = i.x - p.x, dz = i.z - p.z, u = Math.hypot(dx, dz), s = this.kucukMenzil * 0.86; if (u < s) etiketCiz(g, i, o, k * 0.92, { don, yazi: false }); else { g.fillStyle = ETIKET_RENK[i.renk][0]; g.strokeStyle = 'rgba(4,7,6,.9)'; g.lineWidth = 2; g.beginPath(); g.arc((p.x + dx * s / u) * o, (p.z + dz * s / u) * o, 5.4, 0, 7); g.fill(); g.stroke(); } } } return; }
    this.havaIsaretleri.forEach((i, no) => {
      g.save(); g.translate(i.x * o, i.z * o); if (don) g.rotate(don); const r = 10 * k * (1 + Math.max(0, 1 - (performance.now() - i.zaman) / 420) * 1.6), renk = this.havaDestekModu ? DUSMAN : '#fff';
      for (const [w, c] of [[4.4 * k, 'rgba(6,9,7,.75)'], [1.9 * k, renk]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x * r * 0.55, y * r * 0.55); g.lineTo(x * r * 1.5, y * r * 1.5); } g.stroke(); }
      if (yazi) { const m = Math.round(Math.hypot(i.x - this.oyuncu.konum.x, i.z - this.oyuncu.konum.z)); this._yaz(g, `${this.havaDestekModu ? 'Hedef' : 'İşaret'} ${no + 1}, ${this._izgaraReferansi(i.x, i.z)}, ${m} m`, 20 * k, 0, k, '#fff', 'left'); } g.restore();
    });
  }

  /* ---------------- büyük harita ---------------- */
  _buyukCiz(dusmanlar) {
    const g = this.bg, W = this.buyukTuval.width, H = this.buyukTuval.height, k = Math.min(window.devicePixelRatio || 1, 2), o = this._buyukOlcek() * k;
    this.tabloCiz(g, W, H, { x: this.merkez.x, z: this.merkez.y, olcek: o, dpr: k, dusman: dusmanlar, secili: this.secili });
    /* ölçek çubuğu */
    let m = 25; for (const a of [25, 50, 100, 200]) if (a * o < W * 0.18) m = a; const w = m * o, x = W / 2 - w / 2, y = H - 30 * k; g.strokeStyle = '#fff'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y - 6 * k); g.lineTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y - 6 * k); g.moveTo(x + w / 2, y - 4 * k); g.lineTo(x + w / 2, y); g.stroke(); this._yaz(g, `${m} m`, W / 2, y - 14 * k, k, '#fff');
  }

  /** Yan bilgi: imleç, konumun, birliğin. */
  _yanYaz() {
    const p = this.oyuncu.konum, i = this._imlec, yon = Math.round((((-this.oyuncu.bakis.yaw * 180 / Math.PI) % 360) + 360) % 360), n = $('#bh-konum');
    if (n) n.replaceChildren(...[['Buradasın', `${this._izgaraReferansi(p.x, p.z)}, ${Math.round(p.y)} m, ${yon}°`], ['İmleç', i ? `${this._izgaraReferansi(i.x, i.z)}, ${Math.round(this.dunya.yukseklik(i.x, i.z))} m, ${Math.round(Math.hypot(i.x - p.x, i.z - p.z))} m uzakta` : '—']].map(([a, b]) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: b }))));
    const l = $('#bh-birlik'), A = this._askerler.filter((a) => a.canli && (a.sahadaMi || a.yarali)); if (!l) return; const im = A.map((a) => [a.ad, a.yarali, Math.round((a.can / a.enFazlaCan) * 10), a.gorev].join()).join('|') + (this.secili?.ad ?? ''); if (im === this._birlikImza) return; this._birlikImza = im;
    l.replaceChildren(...A.map((a) => el('button', { type: 'button', class: (a.yarali ? 'yarali' : '') + (this.secili === a ? ' secili' : ''), onClick: () => { ses.arayuz('gez'); this.secili = this.secili === a ? null : a; this.merkez.set(a.konum.x, a.konum.z); this._birlikImza = null; this._yanYaz(); } }, el('b', { metin: a.kimlik?.tamAd ?? a.ad }), el('span', { metin: `${a.yarali ? 'Yaralı' : a.tur?.ad?.toLocaleLowerCase('tr-TR').replace(/^\S/, (c) => c.toLocaleUpperCase('tr-TR')) ?? ''}, ${this._izgaraReferansi(a.konum.x, a.konum.z)}` }), el('i', {}, el('s', { stil: { width: Math.max(0, a.can / a.enFazlaCan) * 100 + '%' } })))));
    if (!A.length) l.append(el('p', { metin: 'Hatta asker yok. Kışladan asker alabilirsin.' }));
  }

  /** Duraklatma ekranındaki genel görünüm: hat ve gerisi. */
  durumHaritasi(tuval) {
    const W = tuval.width, H = tuval.height; this.tabloCiz(tuval.getContext('2d'), W, H, { x: 0, z: 34, olcek: W / 205, dpr: 1.7, dusman: this.dunya.komutaBaglami?.dusmanlar, sade: true });
  }
}
