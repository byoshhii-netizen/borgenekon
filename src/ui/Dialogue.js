/* ============================================================
   BORGENEKON — sinematik diyalog sistemi
   Konuşma baloncukları, harf harf yazma, cevap seçenekleri,
   komutan portresi.
   ============================================================ */

import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { $, el, katmanGoster, bekle } from '../core/Utils.js';

/* ------------------------------------------------------------
   Komutan portresi (SVG)
   ------------------------------------------------------------ */
export const KOMUTAN_PORTRE = `
<svg viewBox="0 0 400 560" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="kpUniforma" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6b7352"/>
      <stop offset="55%" stop-color="#4b523b"/>
      <stop offset="100%" stop-color="#2e3426"/>
    </linearGradient>
    <linearGradient id="kpKenarIsik" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stop-color="rgba(255,206,142,.55)"/>
      <stop offset="18%" stop-color="rgba(255,206,142,.12)"/>
      <stop offset="40%" stop-color="rgba(255,206,142,0)"/>
    </linearGradient>
    <radialGradient id="kpHale" cx="0.5" cy="0.42" r="0.55">
      <stop offset="0%" stop-color="rgba(255,196,130,.22)"/>
      <stop offset="100%" stop-color="rgba(255,196,130,0)"/>
    </radialGradient>
    <linearGradient id="kpTen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#d4a179"/>
      <stop offset="100%" stop-color="#a97c55"/>
    </linearGradient>
    <linearGradient id="kpBere" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5c2a24"/>
      <stop offset="100%" stop-color="#36160f"/>
    </linearGradient>
    <linearGradient id="kpIsik" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="rgba(255,220,160,.35)"/>
      <stop offset="100%" stop-color="rgba(255,220,160,0)"/>
    </linearGradient>
    <radialGradient id="kpGolge" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="rgba(0,0,0,.45)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
  </defs>

  <!-- arka hale -->
  <ellipse cx="200" cy="250" rx="205" ry="250" fill="url(#kpHale)"/>
  <!-- omuz / gövde -->
  <path d="M46 560 C50 452 96 404 150 386 L250 386 C304 404 350 452 354 560 Z"
        fill="url(#kpUniforma)"/>
  <!-- omuz kıvrımı gölgesi -->
  <path d="M46 560 C50 452 96 404 150 386 L168 392 C112 416 72 468 68 560 Z"
        fill="rgba(0,0,0,.22)"/>
  <!-- yaka: boynu saran dik yaka -->
  <path d="M150 386 L200 452 L250 386 L232 374 L200 418 L168 374 Z" fill="#2b3024"/>
  <path d="M152 384 C162 368 180 360 200 360 C220 360 238 368 248 384
           L232 374 L200 392 L168 374 Z" fill="#353c2b"/>
  <!-- omuz rütbe şeritleri -->
  <!-- general apoletleri: üç yıldız -->
  <g fill="#1f2419">
    <rect x="62" y="414" width="68" height="54" rx="4"/>
    <rect x="270" y="414" width="68" height="54" rx="4"/>
  </g>
  <g fill="#e8c565">
    <path d="M96 420 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1 Z"/>
    <path d="M96 440 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1 Z"/>
    <path d="M304 420 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1 Z"/>
    <path d="M304 440 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1 Z"/>
  </g>
  <!-- göğüs cebi -->
  <path d="M232 470 H302 V516 H232 Z" fill="#2f3527" stroke="#20241a" stroke-width="3"/>
  <path d="M232 482 H302" stroke="#20241a" stroke-width="3"/>
  <!-- isim etiketi -->
  <rect x="98" y="476" width="88" height="22" rx="2" fill="#1d2118"/>
  <text x="142" y="492" font-family="Arial" font-size="12" font-weight="bold"
        fill="#c6cdb4" text-anchor="middle" letter-spacing="1">GENERAL</text>

  <!-- boyun: çeneden yakaya kesintisiz iner, omuzla birleşir -->
  <path d="M174 264 C174 318 168 360 162 392 L238 392 C232 360 226 318 226 264 Z"
        fill="#b08159"/>
  <!-- boyun gölgesi (çene altı) -->
  <path d="M174 264 C174 300 170 330 166 356 C180 372 220 372 234 356
           C230 330 226 300 226 264 Z" fill="rgba(90,58,34,.34)"/>
  <!-- kaslar / gırtlak -->
  <path d="M200 300 C197 318 197 336 200 352" stroke="rgba(120,82,52,.35)"
        stroke-width="3" fill="none"/>

  <!-- baş -->
  <path d="M136 206 C136 150 162 118 200 118 C238 118 264 150 264 206
           C264 258 238 302 200 302 C162 302 136 258 136 206 Z"
        fill="url(#kpTen)"/>
  <!-- kulaklar -->
  <ellipse cx="135" cy="216" rx="11" ry="18" fill="#bd8c62"/>
  <ellipse cx="265" cy="216" rx="11" ry="18" fill="#bd8c62"/>

  <!-- gözler -->
  <ellipse cx="173" cy="201" rx="11" ry="6" fill="#efe8da"/>
  <ellipse cx="227" cy="201" rx="11" ry="6" fill="#efe8da"/>
  <circle cx="174" cy="201" r="4.2" fill="#2f2316"/>
  <circle cx="226" cy="201" r="4.2" fill="#2f2316"/>
  <circle cx="175.4" cy="199.6" r="1.3" fill="#fff"/>
  <circle cx="227.4" cy="199.6" r="1.3" fill="#fff"/>
  <!-- üst göz kapağı (sert bakış) -->
  <path d="M162 198 C168 193 180 193 184 197" stroke="#9a6f4c" stroke-width="3" fill="none"/>
  <path d="M238 198 C232 193 220 193 216 197" stroke="#9a6f4c" stroke-width="3" fill="none"/>
  <!-- kaşlar -->
  <path d="M155 184 L191 190" stroke="#352418" stroke-width="7" stroke-linecap="round"/>
  <path d="M245 184 L209 190" stroke="#352418" stroke-width="7" stroke-linecap="round"/>
  <!-- göz altı çizgileri -->
  <path d="M160 214 C168 219 180 219 188 215" stroke="#9c6f4c" stroke-width="2" fill="none"/>
  <path d="M240 214 C232 219 220 219 212 215" stroke="#9c6f4c" stroke-width="2" fill="none"/>

  <!-- burun -->
  <path d="M200 204 L192 232 C192 239 208 239 208 232 Z" fill="#bd8c62"/>
  <ellipse cx="195" cy="236" rx="3" ry="2" fill="rgba(90,58,34,.5)"/>
  <ellipse cx="205" cy="236" rx="3" ry="2" fill="rgba(90,58,34,.5)"/>
  <!-- bıyık: kısa, küt — diş fırçası tipi -->
  <path d="M186 243 H214 C215.5 243 216.5 244 216.5 245.5 V253 C216.5 254.5 215.5 255.5 214 255.5
           H186 C184.5 255.5 183.5 254.5 183.5 253 V245.5 C183.5 244 184.5 243 186 243 Z"
        fill="#2b1d14"/>
  <path d="M186 244 H214 V247 H186 Z" fill="rgba(255,255,255,.08)"/>

  <!-- ağız (düz, ciddi) -->
  <path id="kpAgiz" d="M181 271 C192 274 208 274 219 270" stroke="#6e4327"
        stroke-width="5" fill="none" stroke-linecap="round"/>
  <!-- nasolabial kıvrımlar -->
  <path d="M183 240 C179 254 181 264 186 271" stroke="rgba(120,82,52,.5)" stroke-width="2.6" fill="none"/>
  <path d="M217 240 C221 254 219 264 214 271" stroke="rgba(120,82,52,.5)" stroke-width="2.6" fill="none"/>
  <!-- çene gölgesi / sakal izi -->
  <path d="M158 244 C166 288 234 288 242 244 C236 284 164 284 158 244 Z"
        fill="rgba(60,40,24,.18)"/>

  <!-- bere -->
  <path d="M126 170 C126 120 158 92 202 92 C250 92 276 122 276 156
           C276 166 268 172 258 172 L136 172 C130 172 126 172 126 170 Z"
        fill="url(#kpBere)"/>
  <path d="M126 168 H278 C278 180 268 186 256 186 L146 186 C134 186 126 180 126 168 Z"
        fill="#2a110c"/>
  <!-- bere arması -->
  <g transform="translate(168,118)">
    <path d="M0 18 L16 0 L32 18 L16 12 Z" fill="#e2b857"/>
    <circle cx="16" cy="26" r="5" fill="#e2b857"/>
  </g>
  <!-- bere sarkan kısmı -->
  <path d="M258 100 C280 108 290 132 276 152 C272 130 266 112 258 100 Z" fill="#2a110c"/>

  <!-- ışık vurgusu -->
  <path d="M136 206 C136 150 162 118 200 118 L200 302 C162 302 136 258 136 206 Z"
        fill="url(#kpIsik)" opacity="0.5"/>
  <!-- sağdan kenar ışığı (figürü arka plandan ayırır) -->
  <path d="M250 386 C304 404 350 452 354 560 L300 560 C296 470 272 418 236 396 Z"
        fill="url(#kpKenarIsik)"/>
  <path d="M264 206 C264 258 238 302 200 302 L200 118 C238 118 264 150 264 206 Z"
        fill="url(#kpKenarIsik)" opacity="0.55"/>
</svg>`;

export const AVATAR_KOMUTAN = `
<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <rect width="64" height="64" fill="#1b221d"/>
  <path d="M32 14 C40 14 45 20 45 29 C45 38 40 45 32 45 C24 45 19 38 19 29 C19 20 24 14 32 14Z" fill="#c09468"/>
  <path d="M17 25 C17 16 24 11 33 11 C42 11 47 17 47 24 L17 25Z" fill="#4a1f17"/>
  <path d="M17 24 H47 V28 H17Z" fill="#2a110c"/>
  <path d="M26 22 L32 16 L38 22 L32 20Z" fill="#e2b857"/>
  <circle cx="26" cy="29" r="2.6" fill="#2d2016"/>
  <circle cx="38" cy="29" r="2.6" fill="#2d2016"/>
  <path d="M27 38 C30 40 34 40 37 38" stroke="#6e4327" stroke-width="2" fill="none"/>
  <path d="M12 64 C12 52 20 46 32 46 C44 46 52 52 52 64Z" fill="#3b4230"/>
  <path d="M24 46 L32 56 L40 46" fill="#2b3024"/>
</svg>`;

export const AVATAR_ASKER = `
<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <rect width="64" height="64" fill="#1b1f22"/>
  <path d="M32 15 C40 15 45 21 45 30 C45 39 40 46 32 46 C24 46 19 39 19 30 C19 21 24 15 32 15Z" fill="#bd8c62"/>
  <path d="M18 27 A14 14 0 0 1 46 27 L46 31 L18 31Z" fill="#4e5440"/>
  <circle cx="26" cy="30" r="2.6" fill="#2d2016"/>
  <circle cx="38" cy="30" r="2.6" fill="#2d2016"/>
  <path d="M25 40 H39" stroke="#36281c" stroke-width="2.4"/>
  <path d="M12 64 C12 52 20 47 32 47 C44 47 52 52 52 64Z" fill="#454b37"/>
</svg>`;

/* ------------------------------------------------------------ */
export class Diyalog {
  constructor() {
    this.kok = $('#sinematik');
    this.sahne = $('#sinematik-sahne');
    this.yer = $('#sinematik-yer');
    this.konusanAd = $('#konusan-ad');
    this.konusanAvatar = $('#konusan-avatar');
    this.metin = $('#konusma-metin');
    this.devam = $('#konusma-devam');
    this.cevaplar = $('#cevaplar');
    this.atlaDugme = $('#sinematik-atla');
    this.kutu = $('#konusma-kutusu');

    this.aktif = false;
    this.yaziyor = false;
    this._cozumle = null;
    this._atlandi = false;
    this.portre = null;

    this._olaylariBagla();
  }

  _olaylariBagla() {
    const ileri = (ev) => {
      if (!this.aktif) return;
      if (ev.target.closest('.cevap')) return;
      if (ev.target.closest('.sinematik-atla')) return;
      this.ileriBas();
    };
    this.kok.addEventListener('click', ileri);

    this._tusDinleyici = (ev) => {
      if (!this.aktif) return;
      if (ev.code === 'Space' || ev.code === 'Enter') {
        ev.preventDefault();
        // atlanabilir bir akıştaysak Space doğrudan atlar
        if (this._atlanabilir) this.tumunuAtla();
        else this.ileriBas();
      }
      if (/^Digit[1-9]$/.test(ev.code)) {
        const i = Number(ev.code.slice(5)) - 1;
        const d = this.cevaplar.children[i];
        if (d) d.click();
      }
      if (ev.code === 'Escape') this.atla();
    };
    window.addEventListener('keydown', this._tusDinleyici);

    this.atlaDugme.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.atla();
    });
  }

  /* ------------------------------------------------------------ */
  ac({ yer = '', portre = 'komutan' } = {}) {
    /* Yüz yüze sohbette telsiz cızırtısı olmaz. */
    const yuz = portre === 'yuz', telsizli = !yuz;
    this.kok.classList.toggle('yuzyuze', yuz);
    document.body.classList.toggle('sohbette', yuz);
    this.aktif = true;
    this._atlandi = false;
    this.yer.textContent = yer;
    katmanGoster(this.kok, true);

    if ((portre === 'komutan' || portre === 'general') && !this.portre) {
      this.portre = el('div', { class: 'komutan-portre', html: KOMUTAN_PORTRE });
      this.sahne.append(this.portre);
    }
    if (telsizli) ses.telsiz(true);
  }

  /** Atlanabilir akışta "ATLA" düğmesini öne çıkarır. */
  _atlaGoster(goster) {
    this._atlanabilir = !!goster;
    if (this.atlaDugme) {
      this.atlaDugme.classList.toggle('gizli', !goster);
      this.atlaDugme.innerHTML = goster
        ? 'ATLA <kbd>SPACE</kbd>' : 'ATLA <kbd>ESC</kbd>';
    }
  }

  /** Tüm diyaloğu atlar. */
  tumunuAtla() {
    this._atlandi = true;
    this._atlaGoster(false);
    if (this._cozumle) { const c = this._cozumle; this._cozumle = null; c('atla'); }
  }

  kapat() {
    this.aktif = false;
    katmanGoster(this.kok, false);
    this.cevaplar.innerHTML = '';
    this.metin.innerHTML = '';
    ses.telsiz(false);
    this.kutu.classList.remove('eylem');
    document.body.classList.remove('sohbette');
    if (this.portre) { this.portre.remove(); this.portre = null; }
  }

  atla() {
    this._atlandi = true;
    this.yaziyor = false;
    /* Seçenek beklerken ESC: eskiden hiçbir şey olmuyordu. */
    if (this._cevapCoz) { const c = this._cevapCoz; this._cevapCoz = null; this.cevaplar.innerHTML = ''; c(); }
    this._cozumle?.('atla');
    this._cozumle = null;
  }

  ileriBas() {
    if (this.yaziyor) {
      this._hemenBitir = true;
      return;
    }
    if (this.cevaplar.children.length > 0) return;   // cevap bekleniyor
    this._cozumle?.('ileri');
    this._cozumle = null;
  }

  /* ------------------------------------------------------------
     Konuşma
     ------------------------------------------------------------ */
  async konus(konusan, metin, { avatar = 'komutan', bekleme = true, otomatikSure = 0, atlanabilir = false,
    svg = null, eylem = false, perde = 1 } = {}) {
    if (this._atlandi) return 'atla';
    this.konusanAd.textContent = konusan;
    const avatarSvg = (avatar === 'komutan' || avatar === 'general') ? AVATAR_KOMUTAN
      : (avatar === 'asker' ? AVATAR_ASKER : (svg ?? ''));
    this.kutu.classList.toggle('eylem', eylem);
    this._perde = perde;
    if (this.konusanAvatar.dataset.avatar !== avatar) {
      this.konusanAvatar.innerHTML = avatarSvg;
      this.konusanAvatar.dataset.avatar = avatar;
    }
    this.cevaplar.innerHTML = '';
    this.devam.classList.add('gizli');
    this.portre?.classList.add('konusuyor');

    await this._yaz(metin);

    this.portre?.classList.remove('konusuyor');
    if (!bekleme) return 'tamam';

    this.devam.classList.remove('gizli');
    if (atlanabilir) this._atlaGoster(true);
    if (otomatikSure > 0) {
      // tıklamadan, belirtilen süre sonra kendiliğinden devam eder
      this._otoSureBaslat(otomatikSure);
      const sonuc = await new Promise((r) => {
        this._cozumle = r;
        this._otoZaman = setTimeout(() => {
          if (this._cozumle === r) { this._cozumle = null; r('tamam'); }
        }, otomatikSure * 1000);
      });
      clearTimeout(this._otoZaman);
      this._otoSureDurdur();
      this.devam.classList.add('gizli');
      if (atlanabilir) this._atlaGoster(false);
      return sonuc;
    }
    const sonuc = await new Promise((r) => { this._cozumle = r; });
    this.devam.classList.add('gizli');
    return sonuc;
  }

  /** Otomatik ilerlemede kalan süreyi gösteren ince çubuk. */
  _otoSureBaslat(saniye) {
    const balon = this.kutu?.querySelector('.konusma-balonu');
    if (!balon) return;
    let cubuk = this._otoCubuk;
    if (!cubuk) {
      cubuk = this._otoCubuk = el('div', { class: 'oto-sure' }, el('i'));
      balon.append(cubuk);
    }
    const ic = cubuk.firstElementChild;
    ic.style.transition = 'none';
    ic.style.width = '100%';
    void ic.offsetWidth;
    ic.style.transition = `width ${saniye * 1000}ms linear`;
    ic.style.width = '0%';
    cubuk.style.display = '';
  }

  _otoSureDurdur() {
    if (this._otoCubuk) this._otoCubuk.style.display = 'none';
  }

  async _yaz(metin) {
    this.yaziyor = true;
    this._hemenBitir = false;
    this.metin.innerHTML = '';
    const imlec = el('span', { class: 'imlec' });
    this.metin.append(imlec);

    const hizAyar = Number(ayarlar.al('diyalogHizi')) || 24;
    const harfSuresi = 1000 / hizAyar;
    let yazilan = '';
    let sonSes = 0;

    for (let i = 0; i < metin.length; i++) {
      if (this._atlandi) break;
      yazilan += metin[i];
      imlec.remove();
      this.metin.textContent = yazilan;
      this.metin.append(imlec);

      if (this._hemenBitir || hizAyar > 500) {
        this.metin.textContent = metin;
        this.metin.append(imlec);
        break;
      }
      // noktalama sonrası kısa duruş
      let bekleSure = harfSuresi;
      if ('.!?'.includes(metin[i])) bekleSure *= 7;
      else if (',;:'.includes(metin[i])) bekleSure *= 3.5;

      if (metin[i] !== ' ' && performance.now() - sonSes > 42) {
        if (!this.kutu.classList.contains('eylem')) ses.konusmaTik(this._perde);
        sonSes = performance.now();
      }
      await bekle(bekleSure);
    }
    imlec.remove();
    this.metin.textContent = metin;
    this.yaziyor = false;
  }

  /**
   * Cevap seçenekleri sunar, seçilen seçeneğin "deger" alanını döner.
   * secenekler: [{metin, deger, etiket?}]
   */
  async cevapSor(secenekler) {
    if (this._atlandi) return secenekler[0]?.deger;
    this.devam.classList.add('gizli');
    this.cevaplar.innerHTML = '';

    return new Promise((c0) => {
      const coz = (v) => { this._cevapCoz = null; c0(v); };
      this._cevapCoz = () => c0(secenekler[0]?.deger);
      secenekler.forEach((s, i) => {
        const d = el('button', {
          class: 'cevap' + (s.onemli ? ' onemli' : '') + (s.sonuk ? ' sonuk' : ''),
          onClick: (ev) => {
            ev.stopPropagation();
            ses.arayuz('sec');
            this.cevaplar.innerHTML = '';
            coz(s.deger);
          },
          onMouseenter: () => ses.arayuz('gez')
        },
          el('span', { class: 'cv-no', metin: String(i + 1) }),
          s.alt ? el('span', { class: 'cv-iki' }, el('b', { metin: s.metin }), el('small', { metin: s.alt })) : el('span', { metin: s.metin }),
          s.etiket ? el('span', { class: 'cv-etiket', metin: s.etiket }) : null
        );
        this.cevaplar.append(d);
      });
    });
  }

  /** Bölüm/konu kartı gösterir. */
  async bolumKarti({ etiket, ad, aciklama, dugmeler = [] }) {
    const kart = el('div', { class: 'bolum-karti' },
      el('div', { class: 'bk-etiket', metin: etiket }),
      el('div', { class: 'bk-ad', metin: ad }),
      aciklama ? el('div', { class: 'bk-aciklama', metin: aciklama }) : null
    );
    const dugmeKutu = el('div', { class: 'bk-dugmeler' });
    kart.append(dugmeKutu);
    this.kok.append(kart);
    this.kutu.style.display = 'none';

    const sonuc = await new Promise((coz) => {
      dugmeler.forEach((b) => {
        dugmeKutu.append(el('button', {
          class: 'dugme ' + (b.birincil ? 'birincil' : ''),
          metin: b.metin,
          onClick: () => { ses.arayuz('sec'); coz(b.deger); },
          onMouseenter: () => ses.arayuz('gez')
        }));
      });
    });

    kart.remove();
    this.kutu.style.display = '';
    return sonuc;
  }

  /** Bölüm listesi (hikâye modu). */
  async bolumListesi(bolumler) {
    const kart = el('div', { class: 'bolum-karti' },
      el('div', { class: 'bk-etiket', metin: 'HİKÂYE MODU' }),
      el('div', { class: 'bk-ad', metin: 'HAREKÂT GÜNLÜĞÜ' }),
      el('div', { class: 'bk-aciklama', metin: 'Sınır hattında geçen bir görev zincirinin başlangıcı. Bölümler sırayla açılır.' })
    );
    const liste = el('div', { class: 'bk-liste' });
    kart.append(liste);
    const altDugmeler = el('div', { class: 'bk-dugmeler' });
    kart.append(altDugmeler);
    this.kok.append(kart);
    this.kutu.style.display = 'none';

    const sonuc = await new Promise((coz) => {
      bolumler.forEach((b, i) => {
        liste.append(el('div', {
          class: 'bk-bolum' + (b.kilitli ? ' kilitli' : ''),
          onClick: () => {
            if (b.kilitli) { ses.arayuz('hata'); return; }
            ses.arayuz('sec');
            coz(b.anahtar);
          },
          onMouseenter: () => { if (!b.kilitli) ses.arayuz('gez'); }
        },
          el('span', { class: 'bb-no', metin: String(i + 1).padStart(2, '0') }),
          el('span', { class: 'bb-ad' }, b.ad, el('small', { metin: b.aciklama })),
          el('span', { class: 'bb-durum', metin: b.kilitli ? 'KİLİTLİ' : (b.tamam ? 'TAMAMLANDI' : 'HAZIR') })
        ));
      });
      altDugmeler.append(el('button', {
        class: 'dugme', metin: 'ANA MENÜ',
        onClick: () => { ses.arayuz('geri'); coz(null); }
      }));
    });

    kart.remove();
    this.kutu.style.display = '';
    return sonuc;
  }

  yikim() {
    window.removeEventListener('keydown', this._tusDinleyici);
  }
}
