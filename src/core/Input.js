/* ============================================================
   BORGENEKON — girdi yönetimi
   Klavye, fare, fare kilidi, tekerlek, tuş atama
   ============================================================ */

import { OlayYayici } from './Utils.js';
import { ayarlar } from './Settings.js';
import { MOBIL } from './Donanim.js';

function metinAlanindaMi(ev) {
  const secici = 'input, textarea, select, [contenteditable="true"]';
  return !!(
    document.getElementById('oyun-konsolu')?.classList.contains('aktif')
    || ev.target?.closest?.(secici)
    || document.activeElement?.closest?.(secici)
  );
}

/** Tuş kodunu okunabilir Türkçe isme çevirir. */
export function tusAdi(kod) {
  if (!kod) return '—';
  const ozel = {
    Space: 'BOŞLUK', ShiftLeft: 'SOL SHIFT', ShiftRight: 'SAĞ SHIFT',
    ControlLeft: 'SOL CTRL', ControlRight: 'SAĞ CTRL',
    AltLeft: 'SOL ALT', AltRight: 'SAĞ ALT',
    Tab: 'TAB', Escape: 'ESC', Enter: 'ENTER', Backspace: 'GERİ SİL',
    CapsLock: 'CAPS', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Mouse0: 'SOL TIK', Mouse1: 'ORTA TIK', Mouse2: 'SAĞ TIK',
    Mouse3: 'FARE 4', Mouse4: 'FARE 5',
    WheelUp: 'TEKERLEK ↑', WheelDown: 'TEKERLEK ↓',
    /* Türkçe Q klavye */ Semicolon: 'Ş', Quote: 'İ', BracketLeft: 'Ğ', BracketRight: 'Ü', Comma: 'Ö', Period: 'Ç', Slash: '.', Backquote: '"', IntlBackslash: '<'
  };
  if (ozel[kod]) return ozel[kod];
  if (kod.startsWith('Key')) return kod.slice(3);
  if (kod.startsWith('Digit')) return kod.slice(5);
  if (kod.startsWith('Numpad')) return 'NUM ' + kod.slice(6);
  if (/^F\d+$/.test(kod)) return kod;
  return kod.toUpperCase();
}

export class Girdi extends OlayYayici {
  constructor(hedefEleman) {
    super();
    this.hedef = hedefEleman ?? document.body;
    this.basili = new Set();
    this.bubasildi = new Set();     // bu karede basıldı
    this.bubirakildi = new Set();
    this.fare = { dx: 0, dy: 0, x: 0, y: 0, tekerlek: 0 };
    this.fareBasili = new Set();
    this.kilitli = false;
    /** Diyalog açıkken tuşlar yalnızca diyaloğa gider. */
    this.sustur = false;
    this.etkin = true;
    this.atamaBekleyen = null;      // tuş atama modunda eylem adı
    this._bagla();
  }

  _bagla() {
    /* --- tarayıcı kısayolları ---
       Yakalama aşamasında, her şeyden önce: oyundayken Ctrl/Alt/Meta
       birleşimleri, F tuşları, geri tuşu, hızlı arama ve boşlukla
       kaydırma sayfaya hiç ulaşmaz. Yazı kutuları ve geliştirici
       araçları (F12, Ctrl+Shift+I) dışarıda bırakılır. */
    this._kisayol = (e) => {
      if (!this.kisayolKapali?.()) return;
      /* yazı kutusunda kopyala/yapıştır/geri al serbest, gerisi kapalı */
      if (metinAlanindaMi(e)) { if ((e.ctrlKey || e.metaKey) && !e.altKey && /^Key[WTNRSPDFGHJKLOUEQ]$/.test(e.code) && !e.shiftKey || /^F[1-9]$/.test(e.code)) e.preventDefault(); return; }
      if (e.code === 'F12' || (e.ctrlKey && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code))) return;
      if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Alt|Control|Meta|Tab|Space|Backspace|Slash|Quote|IntlBackslash|Arrow|Page|Home|End|ContextMenu)/.test(e.code)) e.preventDefault();
    };
    window.addEventListener('keydown', this._kisayol, true);
    window.addEventListener('keyup', this._kisayol, true);
    /* farenin geri/ileri tuşları sayfayı değiştirmesin */
    this._yanTus = (e) => { if ((e.button === 3 || e.button === 4) && this.kisayolKapali?.()) e.preventDefault(); };
    window.addEventListener('mousedown', this._yanTus, true);
    window.addEventListener('mouseup', this._yanTus, true);

    // --- klavye ---
    this._kDown = (e) => {
      if (this.atamaBekleyen) {
        e.preventDefault();
        if (e.code === 'Escape') { this._atamaBitir(null); return; }
        this._atamaBitir(e.code);
        return;
      }
      if (metinAlanindaMi(e)) return;
      if (e.repeat) { return; }
      if (['Tab', 'F11'].includes(e.code) || (e.code === 'Space' && this.kilitli)) e.preventDefault();
      if (!this.basili.has(e.code)) {
        this.basili.add(e.code);
        this.bubasildi.add(e.code);
        this.yay('tus-indi', e.code);
      }
    };
    this._kUp = (e) => {
      if (metinAlanindaMi(e)) return;
      this.basili.delete(e.code);
      this.bubirakildi.add(e.code);
      this.yay('tus-kalkti', e.code);
    };
    window.addEventListener('keydown', this._kDown);
    window.addEventListener('keyup', this._kUp);

    // --- fare ---
    this._mDown = (e) => {
      if (MOBIL && this.kilitli) return;          // dokunuşun ardından gelen sahte tık (bkz. Dokunmatik.js)
      if (this.atamaBekleyen) {
        e.preventDefault();
        this._atamaBitir('Mouse' + e.button);
        return;
      }
      this.fareBasili.add(e.button);
      this.bubasildi.add('Mouse' + e.button);
      this.yay('fare-indi', e.button);
    };
    this._mUp = (e) => {
      if (MOBIL && this.kilitli) return;
      this.fareBasili.delete(e.button);
      this.bubirakildi.add('Mouse' + e.button);
      this.yay('fare-kalkti', e.button);
    };
    this._mMove = (e) => {
      this.fare.x = e.clientX; this.fare.y = e.clientY;
      if (this.kilitli) {
        this.fare.dx += e.movementX ?? 0;
        this.fare.dy += e.movementY ?? 0;
      }
    };
    this._wheel = (e) => {
      if (this.atamaBekleyen) {
        e.preventDefault();
        this._atamaBitir(e.deltaY < 0 ? 'WheelUp' : 'WheelDown');
        return;
      }
      if (this.kilitli || e.ctrlKey) e.preventDefault();       // Ctrl + tekerlek sayfayı büyütmesin
      this.fare.tekerlek += e.deltaY;
      this.yay('tekerlek', Math.sign(e.deltaY));
    };
    this._ctx = (e) => { if (this.kilitli) e.preventDefault(); };

    window.addEventListener('mousedown', this._mDown);
    window.addEventListener('mouseup', this._mUp);
    window.addEventListener('mousemove', this._mMove);
    window.addEventListener('wheel', this._wheel, { passive: false });
    window.addEventListener('contextmenu', this._ctx);

    // --- fare kilidi ---
    document.addEventListener('pointerlockchange', () => {
      const yeni = document.pointerLockElement === this.hedef; /* kilit isteği geç sonuçlandı, bu arada bir ekran açıldı */ if (yeni && this.imlecGerek()) { this._kilitBekler = true; document.exitPointerLock(); return; }
      if (this.kilitli !== yeni) {
        this.kilitli = yeni;
        document.body.classList.toggle('kilitli-imlec', yeni);
        this.yay('kilit-degisti', yeni);
      }
    });
    document.addEventListener('pointerlockerror', () => {
      this.yay('kilit-hatasi');
    });

    // Odak kaybında tuşları bırak
    window.addEventListener('blur', () => {
      for (const t of this.basili) this.yay('tus-kalkti', t);
      this.basili.clear(); this.fareBasili.clear();
      this.yay('odak-kayboldu');
    });
  }

  /* ---------- fare kilidi ---------- */
  _kilitYaz(v) { if (this.kilitli === v) return; this.kilitli = v; document.body.classList.toggle('kilitli-imlec', v); this.yay('kilit-degisti', v); }
  /** İmlece ihtiyacı olan bir ekran açık mı? main.js verir. */
  imlecGerek() { return false; }
  /** Her kare: ekran açıkken fare kilitli kalmaz, kapanınca kilit geri alınır. */
  imlecBak() { const g = this.imlecGerek(); if (g) { if (this.kilitli) this.kilidiBirak(); } else if (this._kilitBekler || (this._gOnce && this.oyunda())) { this._kilitBekler = false; this.kilitle(); } this._gOnce = g; }
  oyunda() { return false; }
  async kilitle() {
    if (this.kilitEngel) return; if (this.imlecGerek()) { this._kilitBekler = true; return false; }
    /* telefonda fare yok: kilit yalnız "kumanda oyunda" demektir */
    if (MOBIL) { this._kilitYaz(true); return true; }
    if (this.kilitli || document.pointerLockElement === this.hedef) return true;
    if (typeof this.hedef.requestPointerLock !== 'function') {
      this.yay('kilit-hatasi');
      return false;
    }

    const iste = async (secenekler) => {
      const sonuc = this.hedef.requestPointerLock(secenekler);
      if (sonuc && typeof sonuc.then === 'function') await sonuc;
    };

    try {
      await iste({ unadjustedMovement: true });
      return true;
    } catch (hata) {
      if (hata?.name !== 'NotSupportedError' && !(hata instanceof TypeError)) return false;
      try {
        await iste();
        return true;
      } catch {
        return false;
      }
    }
  }
  kilidiBirak() { if (MOBIL) { this._kilitYaz(false); return; } if (document.pointerLockElement) document.exitPointerLock(); }

  /* ---------- sorgulama ---------- */
  /** Ayarlardaki eylem adına göre basılı mı? */
  eylem(ad) {
    const kod = ayarlar.al(ad);
    return this.kodBasili(kod);
  }
  eylemBasildi(ad) {
    const kod = ayarlar.al(ad);
    return !this.sustur && this.bubasildi.has(kod);
  }
  kodBasili(kod) {
    if (!kod || this.sustur) return false;
    if (kod.startsWith('Mouse')) return this.fareBasili.has(Number(kod.slice(5)));
    return this.basili.has(kod);
  }
  tusBasili(kod) { return !this.sustur && this.basili.has(kod); }
  fareTusu(n) { return !this.sustur && this.fareBasili.has(n); }

  /** Hareket vektörü (-1..1) — ayar tuşlarına göre. */
  hareketVektoru() {
    if (this.cubuk && !this.sustur && (this.cubuk.x || this.cubuk.z)) return { x: this.cubuk.x, z: this.cubuk.z };
    let x = 0, z = 0;
    if (this.eylem('ileri')) z -= 1;
    if (this.eylem('geri')) z += 1;
    if (this.eylem('sol')) x -= 1;
    if (this.eylem('sag')) x += 1;
    const u = Math.hypot(x, z);
    if (u > 1) { x /= u; z /= u; }
    return { x, z };
  }

  /** Kare sonunda birikmiş girdileri temizler. */
  kareSonu() {
    this.fare.dx = 0; this.fare.dy = 0; this.fare.tekerlek = 0;
    this.bubasildi.clear(); this.bubirakildi.clear();
  }

  /* ---------- tuş atama ---------- */
  atamaBasla(eylemAdi, geriCagri) {
    this.atamaBekleyen = eylemAdi;
    this._atamaGeri = geriCagri;
  }
  _atamaBitir(kod) {
    const eylem = this.atamaBekleyen;
    this.atamaBekleyen = null;
    if (kod && eylem) {
      // Aynı tuş başka eyleme atanmışsa onu boşalt
      this._atamaGeri?.(kod);
    } else {
      this._atamaGeri?.(null);
    }
    this._atamaGeri = null;
  }
}
