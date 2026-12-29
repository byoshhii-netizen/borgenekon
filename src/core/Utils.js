/* ============================================================
   BORGENEKON — yardımcı fonksiyonlar
   ============================================================ */

export const TAU = Math.PI * 2;

export const kistir = (d, alt, ust) => d < alt ? alt : (d > ust ? ust : d);
export const karistir = (a, b, t) => a + (b - a) * t;
export const tersKaristir = (a, b, v) => (v - a) / (b - a);
export const yumusat = (t) => t * t * (3 - 2 * t);
export const yumusat2 = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/** Çerçeve hızından bağımsız yumuşak yaklaşma. */
export const yaklas = (simdi, hedef, hiz, dt) =>
  karistir(simdi, hedef, 1 - Math.exp(-hiz * dt));

export const rastgele = (a = 0, b = 1) => a + Math.random() * (b - a);
export const rastgeleTam = (a, b) => Math.floor(rastgele(a, b + 1));
export const rastgeleSec = (dizi) => dizi[Math.floor(Math.random() * dizi.length)];
export const isaretliRastgele = (g = 1) => (Math.random() * 2 - 1) * g;

/** Gauss (normal) dağılım — doğal saçılma için. */
export function gauss(ortalama = 0, sapma = 1) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return ortalama + sapma * Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

/** Tohumlanabilir rastgele üreteç (mulberry32) — tekrar üretilebilir dünyalar. */
export function tohumluRastgele(tohum) {
  let a = tohum >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 2B değer gürültüsü — arazi için. */
export function gurultu2B(rnd) {
  const boyut = 256;
  const tablo = new Float32Array(boyut * boyut);
  for (let i = 0; i < tablo.length; i++) tablo[i] = rnd();
  const al = (x, y) => tablo[(((y % boyut) + boyut) % boyut) * boyut + (((x % boyut) + boyut) % boyut)];
  return function (x, y) {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = yumusat(x - x0), fy = yumusat(y - y0);
    const a = al(x0, y0), b = al(x0 + 1, y0), c = al(x0, y0 + 1), d = al(x0 + 1, y0 + 1);
    return karistir(karistir(a, b, fx), karistir(c, d, fx), fy);
  };
}

/** Çok katmanlı gürültü. */
export function fbm(gurultu, x, y, katman = 4, kalicilik = 0.5, olcek = 2) {
  let toplam = 0, genlik = 1, frekans = 1, norm = 0;
  for (let i = 0; i < katman; i++) {
    toplam += gurultu(x * frekans, y * frekans) * genlik;
    norm += genlik;
    genlik *= kalicilik;
    frekans *= olcek;
  }
  return toplam / norm;
}

/** Saniyeyi 02:34 biçimine çevirir. */
export function sureBicim(saniye) {
  const s = Math.max(0, Math.floor(saniye));
  const d = Math.floor(s / 60);
  return `${String(d).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** 12400 -> "12.400" */
/** Takılmaca modunda para yoktur: fiyat yerine "Ücretsiz" yazılır. */
export const SERBEST = { acik: false, hat: false };
export const paraYaz = (n) => SERBEST.acik && !SERBEST.hat ? 'Ücretsiz' : sayiBicim(n) + ' ₺';
/** BorParası simgesi: kökteki bp.png'nin 128 piksellik hâli. Açılmazsa bp.svg görünür. */
let bpKaynak = 'assets/bp.png';
export function bpSimge(sinif = '') { const n = new Image(); n.className = 'bp-simge ' + sinif; n.alt = 'BP'; n.draggable = false; n.onerror = () => { if (!n.src.endsWith('assets/bp.svg')) { bpKaynak = 'assets/bp.svg'; n.src = bpKaynak; } }; n.src = bpKaynak; return n; }
/** "120 BP" yazısı, simgesiyle. */
export const bpYaz = (n) => el('i', { class: 'bp-tutar' }, bpSimge(), sayiBicim(n));
export function sayiBicim(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Basit olay yayıcı. */
export class OlayYayici {
  constructor() { this._dinleyiciler = new Map(); }
  dinle(ad, fn) {
    if (!this._dinleyiciler.has(ad)) this._dinleyiciler.set(ad, new Set());
    this._dinleyiciler.get(ad).add(fn);
    return () => this.birak(ad, fn);
  }
  birak(ad, fn) { this._dinleyiciler.get(ad)?.delete(fn); }
  yay(ad, veri) {
    const k = this._dinleyiciler.get(ad);
    if (!k) return;
    for (const fn of Array.from(k)) {
      try { fn(veri); } catch (e) { console.error(`[olay:${ad}]`, e); }
    }
  }
  temizle() { this._dinleyiciler.clear(); }
}

/** Nesne havuzu — mermi izi, kovan, parçacık gibi sık üretilenler için. */
export class Havuz {
  constructor(uret, sifirla, onBoyut = 0) {
    this._uret = uret; this._sifirla = sifirla;
    this._bos = []; this._aktif = new Set();
    for (let i = 0; i < onBoyut; i++) this._bos.push(uret());
  }
  al() {
    const n = this._bos.pop() ?? this._uret();
    this._aktif.add(n);
    return n;
  }
  iade(n) {
    if (!this._aktif.delete(n)) return;
    this._sifirla(n);
    this._bos.push(n);
  }
  get aktifler() { return this._aktif; }
  hepsiniIadeEt() { for (const n of Array.from(this._aktif)) this.iade(n); }
}

/** DOM kısayolları. */
export const $ = (s, kok = document) => kok.querySelector(s);
export const $$ = (s, kok = document) => Array.from(kok.querySelectorAll(s));

export function el(etiket, ozellikler = {}, ...cocuklar) {
  const n = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellikler)) {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'metin') n.textContent = v;
    else if (k === 'stil') { for (const [a, d] of Object.entries(v)) a.startsWith('--') ? n.style.setProperty(a, d) : (n.style[a] = d); }
    else if (k.startsWith('on')) n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of cocuklar.flat()) {
    if (c === null || c === undefined || c === false) continue;
    n.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return n;
}

/** Katman göster/gizle (geçişli). */
export function katmanGoster(idVeyaDugum, gorunur = true) {
  const n = typeof idVeyaDugum === 'string' ? document.getElementById(idVeyaDugum) : idVeyaDugum;
  if (!n) return;
  if (gorunur) {
    n.style.display = 'block';
    n.classList.remove('giris');
    void n.offsetWidth;
    n.classList.add('aktif', 'giris');
  } else {
    /* ızgara düzenli paneller (telsiz, atış masası) 'aktif' gidince blok düzene düşer; sönmeyi beklemeden kapanır */
    const izgara = /grid|flex/.test(getComputedStyle(n).display); n.classList.remove('aktif'); if (izgara) { n.style.display = 'none'; return; }
    setTimeout(() => { if (!n.classList.contains('aktif')) n.style.display = 'none'; }, 260);
  }
}

/** Ekrana ciddi hata bildirir (sessiz hata kalmasın). */
export function hataGoster(baslik, detay) {
  const kat = document.getElementById('uyari-katmani');
  if (!kat) return;
  const kutu = el('div', { class: 'uyari-kutu' },
    el('b', { metin: baslik }),
    el('div', { metin: String(detay?.message ?? detay ?? '') })
  );
  kat.append(kutu); setTimeout(() => kutu.remove(), 9000);
  console.error(baslik, detay);
}

export const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/** Bir sonraki çizim karesini bekler. */
export const kareBekle = () => new Promise((r) => requestAnimationFrame(() => r()));

/** Derin birleştirme (ayar kaydı yüklemek için). */
export function derinBirlestir(hedef, kaynak) {
  for (const [k, v] of Object.entries(kaynak ?? {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (!hedef[k] || typeof hedef[k] !== 'object') hedef[k] = {};
      derinBirlestir(hedef[k], v);
    } else if (v !== undefined) {
      hedef[k] = v;
    }
  }
  return hedef;
}

/** Türkçe büyük harf (i -> İ). */
export const buyukTR = (s) => String(s).replace(/i/g, 'İ').toUpperCase();
