/* ============================================================
   HedefIsareti.js — EKRANDAKİ YOL İŞARETİ

   Oyuncu "şimdi nereye?" diye haritayı açmak zorunda kalmasın:
   gidilecek nokta ekranda küçük bir baklava ve mesafeyle durur.
   Nokta görüş dışındaysa işaret ekranın kenarına yapışır ve ok
   o yönü gösterir.

   Tek bir DOM öğesidir; yalnızca transform değişir, yerleşim
   hesabı tetiklenmez.
   ============================================================ */

import * as THREE from 'three';
import { el, kistir } from '../core/Utils.js';

const KENAR = 0.86;      // ekran yarısının ne kadarında dursun

export class HedefIsareti {
  constructor(motor, kok) {
    this.motor = motor;
    this.mesafeY = el('b', { class: 'hi-mesafe' });
    this.etiketY = el('span', { class: 'hi-etiket' });
    this.ok = el('i', { class: 'hi-ok' });
    this.nesne = el('div', { class: 'hedef-isareti gizli' },
      this.ok, el('i', { class: 'hi-elmas' }), this.etiketY, this.mesafeY);
    kok.append(this.nesne);
    this.hedef = null;
    this._v = new THREE.Vector3();
  }

  /**
   * @param {THREE.Vector3|null} konum
   * @param {string} etiket
   * @param {'gorev'|'dusman'|'dinlen'} tur
   */
  ayarla(konum, etiket = '', tur = 'gorev') {
    if (!konum) {
      if (this.hedef) { this.hedef = null; this.nesne.classList.add('gizli'); }
      return;
    }
    if (!this.hedef) { this.hedef = new THREE.Vector3(); this.nesne.classList.remove('gizli'); }
    this.hedef.copy(konum);
    if (this._etiket !== etiket) { this._etiket = etiket; this.etiketY.textContent = etiket; }
    if (this._tur !== tur) {
      this._tur = tur;
      this.nesne.dataset.tur = tur;
    }
  }

  guncelle(oyuncuKonum) {
    if (!this.hedef) return;
    const kamera = this.motor.kamera;
    const m = Math.round(Math.hypot(this.hedef.x - oyuncuKonum.x, this.hedef.z - oyuncuKonum.z));
    if (m !== this._m) { this._m = m; this.mesafeY.textContent = m + ' m'; }

    const v = this._v.copy(this.hedef);
    v.y += 2.1;
    v.applyMatrix4(kamera.matrixWorldInverse);
    const arkada = v.z > -0.1;
    if (arkada) v.z = -0.1 - Math.abs(v.z);      // arkadaysa yan yönü koru
    v.applyMatrix4(kamera.projectionMatrix);
    let x = v.x, y = v.y, kenarda = false;
    if (arkada || Math.abs(x) > KENAR || Math.abs(y) > KENAR) {
      if (arkada) { y = -Math.abs(y) - 0.4; if (Math.abs(x) < 0.02) x = 0.02; }
      const b = KENAR / Math.max(Math.abs(x), Math.abs(y), 1e-4);
      x *= b; y *= b; kenarda = true;
      /* Alt şeritte silah kutusu ve sağlık var: oraya girmesin. */
      y = kistir(y, -0.55, KENAR);
    }
    const g = window.innerWidth, h = window.innerHeight;
    const px = Math.round((x * 0.5 + 0.5) * g), py = Math.round((-y * 0.5 + 0.5) * h);
    this.nesne.style.transform = `translate(${px}px,${py}px)`;
    if (kenarda !== this._kenarda) {
      this._kenarda = kenarda;
      this.nesne.classList.toggle('kenarda', kenarda);
    }
    if (kenarda) this.ok.style.transform = `rotate(${Math.atan2(-y * h, x * g)}rad) translateX(17px)`;
    /* Nişan alanının ortasındayken ve çok yakınken silikleşir. */
    const merkez = !kenarda && Math.hypot(x * g, y * h) < 90;
    const son = merkez ? '0.28' : (m < 4 ? '0.35' : '1');
    if (son !== this._son) { this._son = son; this.nesne.style.opacity = son; }
  }
}
