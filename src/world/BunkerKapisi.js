/* ============================================================
   BunkerKapisi.js — SIĞINAK ÇELİK KAPISI

   İki kanatlı, kaburgalı, çarklı patlama kapısı.

   Davranış
   --------
   · Normalde AÇIK durur, kanatlar içeri doğru duvara yaslanır.
   · Yanına gidip F'ye basınca kapanır, bir daha basınca açılır.
   · Kapalı kapı mermi yer. Canı bittiğinde PARÇALANIR: kanatlar
     menteşelerinden kopar, yere devrilir ve bir daha kapanmaz.

   HATA (giderildi): kapının dünya konumu ters eksenle hesaplanıyor,
   F noktası ve engel kutusu kapıdan beş metre ötede, çukurun yan
   duvarında duruyordu; kapı "çalışmıyor" gibi görünüyordu. Konum
   artık doğrudan kapının kendi dünya matrisinden okunur.
   ============================================================ */

import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri, atlasCiz } from './YapiMalzeme.js';
import { engelKutusu } from './Mimar.js';

const KANAT_CAN = 420;          // kapalı kapının dayanımı
const PI = Math.PI;

function kanatKur(yon, w, h, no) {
  /* menteşe z=0; kanat -yon·Z yönünde uzanır; dış yüz -X */
  const K = new Kurucu(KATMAN), R = 0x5d6660, RK = 0x474e4a, S = 0xc9982c, z = (u) => -yon * u;
  K.kutu(0.16, h, w, 0, h / 2, z(w / 2), 'saten', R, { dip: 0.8 });
  for (const s of [-1, 1]) {
    const x = s * 0.1;
    for (const y of [0.12, h * 0.36, h * 0.64, h - 0.12]) K.kutu(0.055, 0.12, w - 0.06, x, y, z(w / 2), 'saten', RK);
    for (const u of [0.09, w - 0.09]) K.kutu(0.05, h - 0.1, 0.12, x, h / 2, z(u), 'saten', RK);
    K.cubuk([x, 0.2, z(0.16)], [x, h * 0.34, z(w - 0.16)], 0.022, 'saten', RK); K.cubuk([x, h * 0.66, z(w - 0.16)], [x, h - 0.2, z(0.16)], 0.022, 'saten', RK);
    for (let i = 0; i < 8; i++) for (const u of [0.09, w - 0.09]) K.kure(0.016, x + s * 0.03, 0.18 + (i * (h - 0.36)) / 7, z(u), 'metal', 0x9a9c96, { s: 6 });
    /* ikaz şeritleri */
    for (let i = 0; i < Math.floor(w / 0.14); i++) K.kutu(0.004, 0.14, 0.075, s * 0.083, h * 0.5, z(0.1 + i * 0.14), 'saten', i % 2 ? 0x1c1c1a : S, { rx: 0.6 });
  }
  /* sürgü milleri */
  for (const y of [h * 0.24, h * 0.5, h * 0.76]) { K.cubuk([-0.13, y, z(w * 0.45)], [-0.13, y, z(w + 0.03)], 0.026, 'metal', 0xb4b6b0, { s: 9 }); K.kutu(0.07, 0.1, 0.08, -0.12, y, z(w - 0.2), 'saten', RK); }
  if (yon === 1) {
    const uv = atlasCiz('siginakno' + no, 128, 128, (c, q) => { c.fillStyle = '#5d6660'; c.fillRect(0, 0, q, q); c.fillStyle = '#e9dfbf'; c.font = '900 100px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(no), q / 2, q / 2 + 6); });
    K.yaprak(0.42, 0.42, -0.084, h * 0.8, z(w * 0.5), 'atlas', 0xffffff, { ry: -PI / 2, uv });
  }
  const g = new THREE.Group(); K.bitir(g, yapiMalzemeleri(), { ad: 'siginak-kanat' });
  /* çark ayrı durur: kapı oynarken döner */
  const C = new Kurucu(KATMAN), cark = new THREE.Group();
  C.simit(0.2, 0.021, 0, 0, 0, 'metal', S, { s: 22, k: 7 }); C.silindir(0.05, 0.05, 0.09, 0, 0, 0, 'metal', 0x8f918b, { rx: PI / 2, s: 12 });
  for (let i = 0; i < 3; i++) C.kutu(0.38, 0.026, 0.02, 0, 0, 0, 'metal', S, { rz: (i * PI) / 3 });
  const ck = new THREE.Group(); C.bitir(ck, yapiMalzemeleri(), { ad: 'cark', golge: false }); ck.rotation.y = -PI / 2; cark.add(ck);
  cark.position.set(-0.17, h * 0.5, z(w * 0.42)); g.add(cark);
  return { g, cark };
}

export class SiginakKapisi {
  /**
   * @param {THREE.Group} ebeveyn sığınak grubu (yerel eksen)
   * @param {object} s {x, kapiG, kapiY, no}
   */
  constructor(ebeveyn, { x, kapiG, kapiY, no }) {
    this.no = no; this.kapiG = kapiG; this.kapiY = kapiY;
    this.acik = true; this.kirik = false; this.can = KANAT_CAN;
    this.oran = 1;              // 1 tam açık, 0 tam kapalı
    this.hedefOran = 1;

    this.kok = new THREE.Group();
    this.kok.name = 'kapi';
    this.kok.position.set(x, 0, 0);
    ebeveyn.add(this.kok);
    this.kanatlar = [];
    for (const yon of [-1, 1]) {
      const mentese = new THREE.Group();
      mentese.position.set(0, 0.03, (yon * kapiG) / 2);
      const { g: kanat, cark } = kanatKur(yon, kapiG / 2 - 0.008, kapiY - 0.05, no);
      mentese.add(kanat); this.kok.add(mentese);
      this.kanatlar.push({ mentese, kanat, cark, yon });
    }
    ebeveyn.updateWorldMatrix(true, false); this.kok.updateWorldMatrix(true, false);
    this.dunyaKonum = new THREE.Vector3().setFromMatrixPosition(this.kok.matrixWorld);
    this.taban = this.dunyaKonum.y;
    /** Kalıcı engel: açıkken pasif. */
    this.kutu = engelKutusu(this.kok.matrixWorld, 0, kapiY / 2, 0, 0.34, kapiY, kapiG + 0.1, { kapi: this, pasif: true });
    this._aciyiUygula(1);
  }

  get calismiyor() { return this.kirik; }
  get durumMetni() {
    if (this.kirik) return 'KAPI PARÇALANDI';
    return this.acik ? 'KAPIYI KAPAT' : 'KAPIYI AÇ';
  }

  /** F ile aç/kapa. @returns {string|null} oyuncuya gösterilecek metin */
  degistir() {
    if (this.kirik) return null;
    this.acik = !this.acik;
    this.hedefOran = this.acik ? 1 : 0;
    return this.acik ? 'KAPI AÇILDI' : 'KAPI KAPANDI';
  }

  /** Kapalı kapıya isabet. @returns {boolean} bu vuruşla parçalandı mı */
  hasarAl(hasar) {
    if (this.kirik || this.acik) return false;
    this.can -= hasar;
    this._sarsinti = 0.14;      // vurulan kanat sarsılır
    if (this.can > 0) return false;
    this.parcala();
    return true;
  }

  /** Kanatlar menteşelerinden kopar ve devrilir. */
  parcala() {
    if (this.kirik) return;
    this.kirik = true; this.acik = true; this.hedefOran = 1; this.kutu.pasif = true;
    for (const k of this.kanatlar) { k.kopuk = true; k.dusmeHizi = 0; k.yatma = 0; k.savrulma = (Math.random() - 0.5) * 0.5; k.bas = k.mentese.rotation.y; }
  }

  _aciyiUygula(oran) {
    const e = oran * oran * (3 - 2 * oran);
    for (const k of this.kanatlar) if (!k.kopuk) k.mentese.rotation.y = -k.yon * e * 1.52;
  }

  guncelle(dt) {
    if (!this.kirik) {
      if (this.oran !== this.hedefOran || this._sarsinti > 0) {
        const o = this.hedefOran, h = 1.15 * dt;
        this.oran = o > this.oran ? Math.min(1, this.oran + h) : Math.max(0, this.oran - h);
        this._aciyiUygula(this.oran);
        for (const k of this.kanatlar) k.cark.rotation.x = (1 - this.oran) * 7 * k.yon;
        if (this._sarsinti > 0) {
          this._sarsinti = Math.max(0, this._sarsinti - dt * 0.9);
          const t = Math.sin(performance.now() * 0.05) * this._sarsinti;
          for (const k of this.kanatlar) k.mentese.rotation.y += t * 0.12;
        }
      }
      this.kutu.pasif = this.acik || this.oran > 0.3;
      return;
    }
    for (const k of this.kanatlar) {
      if (k.yatma >= 1) continue;
      k.dusmeHizi += dt * 2.4; k.yatma = Math.min(1, k.yatma + k.dusmeHizi * dt);
      k.mentese.rotation.y = k.bas + (-k.yon * 0.9 - k.bas) * k.yatma;
      k.kanat.rotation.z = -k.yatma * (PI / 2 - 0.07); k.kanat.rotation.x = k.savrulma * k.yatma * 0.3;
      k.kanat.position.y = k.yatma * 0.1;
    }
  }

  /** Kopmuş kanatlar yerine takılır (yeni oyun). */
  onar() { if (!this.kirik) return; this.kirik = false; this.can = KANAT_CAN; for (const k of this.kanatlar) { k.kopuk = false; k.dusmeHizi = k.yatma = 0; k.kanat.rotation.x = k.kanat.rotation.z = 0; k.kanat.position.y = 0; } this.acik = true; this.hedefOran = this.oran = 1; this._aciyiUygula(1); this.kutu.pasif = true; }
  durumuVer() { return { no: this.no, acik: this.acik, kirik: this.kirik, can: this.can }; }
  durumuYukle(d) {
    if (!d) return;
    this.can = d.can ?? KANAT_CAN;
    if (d.kirik) { this.parcala(); for (const k of this.kanatlar) { k.yatma = 0.999; k.dusmeHizi = 1; } this.guncelle(0.05); return; }
    this.acik = d.acik !== false; this.hedefOran = this.acik ? 1 : 0; this.oran = this.hedefOran;
    this._aciyiUygula(this.oran); this.kutu.pasif = this.acik;
  }
}
