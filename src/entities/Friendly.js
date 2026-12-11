/* ============================================================
   BORGENEKON — dost askerler (birlik)
   Düşman modelini ve iskeletini yeniden kullanır; ayrı yapay
   zekâ ile devriye gezer, mevzilenir, düşmana ateş eder ve
   ölebilir. Gündelik hayat: nöbet, devriye, dinlenme.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { Dusman } from './Enemy.js';
import { kistir, rastgele, rastgeleTam, rastgeleSec, yaklas } from '../core/Utils.js';

let dostIsaretiDokusu = null;
function dostIsaretiOlustur() {
  if (!dostIsaretiDokusu) {
    const tuval = document.createElement('canvas');
    tuval.width = tuval.height = 64;
    const c = tuval.getContext('2d');
    c.fillStyle = '#0b2419';
    c.beginPath(); c.arc(32, 32, 28, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#85e17a'; c.lineWidth = 4;
    c.beginPath(); c.arc(32, 32, 25, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#c9f5a6';
    c.beginPath();
    c.moveTo(32, 12); c.lineTo(39, 27); c.lineTo(55, 30);
    c.lineTo(43, 41); c.lineTo(46, 56); c.lineTo(32, 48);
    c.lineTo(18, 56); c.lineTo(21, 41); c.lineTo(9, 30);
    c.lineTo(25, 27); c.closePath(); c.fill();
    dostIsaretiDokusu = new THREE.CanvasTexture(tuval);
    dostIsaretiDokusu.colorSpace = THREE.SRGBColorSpace;
  }
  return dostIsaretiDokusu;
}

function askerIsimEtiketiOlustur(ad) {
  const tuval = document.createElement('canvas');
  tuval.width = 320;
  tuval.height = 64;
  const c = tuval.getContext('2d');
  c.fillStyle = 'rgba(7, 13, 9, 0.88)';
  c.fillRect(4, 5, 312, 54);
  c.strokeStyle = '#90d17b';
  c.lineWidth = 3;
  c.strokeRect(4, 5, 312, 54);
  c.fillStyle = '#e0edcf';
  c.font = 'bold 25px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(ad, 160, 32, 294);
  const doku = new THREE.CanvasTexture(tuval);
  doku.colorSpace = THREE.SRGBColorSpace;
  return doku;
}

/* Dost asker türleri — düşman şablonunu kullanır ama
   üniforma renkleri ve donanımı bizim birliğin. */
export const ASKER_TURLERI = {
  er: {
    ad: 'ER',
    can: 135, hiz: 3.6, odul: 0,
    atisAraligi: [0.7, 1.3], hasar: 13, menzil: 62, isabet: 1.05,
    renkler: { ust: '#5c6349', alt: '#4a5040', yelek: '#39402f', bas: '#9a7a5a' },
    baslik: 'kask', yelek: true, olcek: 1.0,
    silah: 'tufek', dost: true
  },
  onbasi: {
    ad: 'ONBAŞI',
    can: 165, hiz: 3.4, odul: 0,
    atisAraligi: [0.6, 1.1], hasar: 15, menzil: 72, isabet: 1.22,
    renkler: { ust: '#565e44', alt: '#454b3b', yelek: '#333a2b', bas: '#96765a' },
    baslik: 'kask', yelek: true, olcek: 1.05,
    silah: 'tufek', dost: true
  },
  makineli: {
    ad: 'MAKİNELİ NİŞANCI',
    can: 195, hiz: 2.7, odul: 0,
    atisAraligi: [0.42, 0.8], hasar: 12, menzil: 78, isabet: 0.96,
    renkler: { ust: '#4f5741', alt: '#3f4537', yelek: '#2d3427', bas: '#8e7152' },
    baslik: 'kask', yelek: true, olcek: 1.12,
    silah: 'makineli', dost: true
  },
  nisanci: {
    ad: 'KESKİN NİŞANCI',
    can: 120, hiz: 3.0, odul: 0,
    atisAraligi: [2.0, 3.2], hasar: 46, menzil: 170, isabet: 1.5,
    renkler: { ust: '#59604a', alt: '#474d3d', yelek: '#353b2d', bas: '#93755a' },
    baslik: 'bere', yelek: false, olcek: 1.0,
    silah: 'nisanci', dost: true
  }
};

const GOREV = {
  NOBET: 'nobet',
  DEVRIYE: 'devriye',
  MEVZI: 'mevzi',
  CATISMA: 'catisma',
  DINLENME: 'dinlenme',
  YANINA: 'yanina',
  /* --- oyuncunun verdiği emirler --- */
  BEKLE: 'bekle',        // telsizle çağrıldı, oyuncunun yanında kalır
  SIGINAK: 'siginak',    // sığınağa çekilir ve orada bekler
  KORUMA: 'koruma',      // oyuncuyu takip eder, korur
  KONUMLAN: 'konumlan',  // verilen noktayı tutar
  SELAM: 'selam'         // hazır ol / selam dur
};

/* Emirle verilen görevler kendiliğinden bırakılmaz. */
const EMIR_GOREVLERI = new Set([
  GOREV.BEKLE, GOREV.SIGINAK, GOREV.KORUMA, GOREV.KONUMLAN, GOREV.SELAM
]);

/* ------------------------------------------------------------ */
export class Asker extends Dusman {
  constructor(turAnahtari, dunya, { nobetNoktasi = null, devriyeYolu = null, ad = null } = {}) {
    super(turAnahtari, dunya, {
      zorlukCarpan: 1, dalga: 1, taraf: 'dost',
      turTanimi: ASKER_TURLERI[turAnahtari] ?? ASKER_TURLERI.er
    });
    this.enFazlaCan = this.tur.can;
    this.can = this.enFazlaCan;
    this.nobetNoktasi = nobetNoktasi ? nobetNoktasi.clone() : null;
    this.devriyeYolu = devriyeYolu;
    this.yolIndis = 0;
    this.gorev = this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
    this.gorevSure = 0;
    this.hedefDusman = null;
    this.atesSayaci = rastgele(0.4, 1.4);
    this.konusmaSayaci = rastgele(8, 30);
    this.ad = ad ?? rastgeleSec(['ER. MURAT', 'ER. SELİM', 'ER. BARAN', 'ONB. KEMAL',
      'ER. YUSUF', 'ER. EMRE', 'ONB. HAKAN', 'ER. TOLGA', 'ER. MERT', 'ER. DENİZ']);
    this.dostIsareti = new THREE.Sprite(new THREE.SpriteMaterial({
      map: dostIsaretiOlustur(), transparent: true, depthTest: false
    }));
    this.dostIsareti.position.set(0, 3.05, 0);
    this.dostIsareti.scale.set(0.58, 0.58, 1);
    this.kok.add(this.dostIsareti);
    this.isimEtiketi = new THREE.Sprite(new THREE.SpriteMaterial({
      map: askerIsimEtiketiOlustur(this.ad), transparent: true, depthTest: false
    }));
    this.isimEtiketi.position.set(0, 3.72, 0);
    this.isimEtiketi.scale.set(2.15, 0.43, 1);
    this.isimEtiketi.visible = false;
    this.kok.add(this.isimEtiketi);
  }

  dogur(konum) {
    super.dogur(konum);
    this.gorev = this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
    this.yaw = 0;
  }

  /* ---------------- yapay zekâ ---------------- */
  guncelle(dt, baglam) {
    if (!this.canli) {
      this.olumZamani += dt;
      this.dostIsareti.visible = false;
      this.isimEtiketi.visible = false;
      this._olumAnimasyonu(dt);
      this._canBariGuncelle(baglam, dt);
      return;
    }

    this.gorevSure += dt;
    const dusmanlar = baglam.dusmanlar ?? [];

    /* --- en yakın görülebilir düşmanı bul --- */
    this._taramaSayac = (this._taramaSayac ?? 0) - dt;
    if (this._taramaSayac <= 0) {
      this._taramaSayac = rastgele(0.25, 0.5);
      this.hedefDusman = this._dusmanAra(dusmanlar);
    }
    if (this.hedefDusman && !this.hedefDusman.canli) this.hedefDusman = null;

    if (this.hedefDusman) {
      if (this.gorev !== GOREV.CATISMA) { this.gorev = GOREV.CATISMA; this.gorevSure = 0; }
    } else if (this.gorev === GOREV.CATISMA) {
      /* Çatışma bitti: emir verilmişse ONA döner, yoksa günlük
         düzenine. Eskiden her çatışma sonrası emir unutuluyordu. */
      this.gorev = this.emir
        ? this.emir
        : (this._cagriBekliyor ? GOREV.YANINA
          : (this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET));
      this.gorevSure = 0;
    }

    /* --- hedef nokta --- */
    if (this.gorev === GOREV.YANINA && baglam.oyuncu
        && this.konum.distanceTo(baglam.oyuncu.konum) < 3.2) {
      /* Vardı: artık DAĞILMAZ, oyuncunun yanında bekler.
         Eskiden birkaç saniye sonra devriyeye dönüyordu; başka
         bir asker çağrılınca ilki çekip gidiyor gibi görünüyordu. */
      this.gorev = GOREV.BEKLE;
      this.emir = GOREV.BEKLE;
      this.bekleNoktasi = this.konum.clone();
      this.gorevSure = 0;
      this._cagriBekliyor = false;
      baglam.dostCevap?.(this);
    }

    /* Oyuncu bölgeden uzaklaşırsa bekleyen asker görevine döner. */
    if (this.gorev === GOREV.BEKLE && baglam.oyuncu && this.bekleNoktasi) {
      if (baglam.oyuncu.konum.distanceTo(this.bekleNoktasi) > 34) {
        this.emir = null;
        this.bekleNoktasi = null;
        this.gorev = this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
        this.gorevSure = 0;
      }
    }

    const hedef = this._hedefNoktaSec(dt, baglam);

    /* --- hareket --- */
    const yon = this._yonV ?? (this._yonV = new THREE.Vector3());
    yon.subVectors(hedef, this.konum); yon.y = 0;
    const uzaklik = yon.length();
    if (uzaklik > 0.6) {
      yon.divideScalar(uzaklik);
      const hiz = this.tur.hiz * (this.gorev === GOREV.CATISMA ? 0.75 : 1)
        * (this.gorev === GOREV.DEVRIYE ? 0.62 : 1);
      this.hiz.x = yaklas(this.hiz.x, yon.x * hiz, 6, dt);
      this.hiz.z = yaklas(this.hiz.z, yon.z * hiz, 6, dt);
    } else {
      this.hiz.x = yaklas(this.hiz.x, 0, 9, dt);
      this.hiz.z = yaklas(this.hiz.z, 0, 9, dt);
    }

    this.konum.x += this.hiz.x * dt;
    this.konum.z += this.hiz.z * dt;
    this.dunya.carpismaCoz(this.konum, 0.42, 1.7, 0.55);
    this.konum.y = this.dunya.zemin(this.konum.x, this.konum.y, this.konum.z);
    this.kok.position.copy(this.konum);
    const ilerleme = Math.hypot(this.konum.x - (this._sonX ?? this.konum.x),
      this.konum.z - (this._sonZ ?? this.konum.z));
    if (Math.hypot(this.hiz.x, this.hiz.z) > 0.5 && ilerleme < 0.025) {
      this._takiliSure = (this._takiliSure ?? 0) + dt;
    } else {
      this._takiliSure = 0;
    }
    this._sonX = this.konum.x;
    this._sonZ = this.konum.z;
    if (this._takiliSure > 1.2
        && (this.gorev === GOREV.DEVRIYE || this.gorev === GOREV.YANINA
            || this.gorev === GOREV.KORUMA || this.gorev === GOREV.SIGINAK
            || this.gorev === GOREV.KONUMLAN)) {
      if ((this.gorev === GOREV.YANINA || this.gorev === GOREV.KORUMA) && baglam.oyuncu) {
        this._takilmaNoktasi = this._engeldenGecisNoktasi(baglam.oyuncu.konum);
      } else if (this.gorev === GOREV.SIGINAK || this.gorev === GOREV.KONUMLAN) {
        this._takilmaNoktasi = this._engeldenGecisNoktasi(this.emirNoktasi ?? this.konum);
      } else {
        const merkez = this.konum.clone();
        this.devriyeYolu = [merkez,
          new THREE.Vector3(merkez.x + rastgele(-5, 5), 0, merkez.z + rastgele(-5, 5)),
          new THREE.Vector3(merkez.x + rastgele(-5, 5), 0, merkez.z + rastgele(-5, 5))];
        this.yolIndis = 1;
      }
      this._takiliSure = 0;
      this._takilmaSayisi = (this._takilmaSayisi ?? 0) + 1;
    }
    /* Arka arkaya üç kez takıldıysa asker gerçekten sıkışmıştır
       (kapı kasası, mobilya köşesi, iki engel arası). Çevresindeki
       en yakın açık noktaya kaydır — "buga girme" bu. */
    if ((this._takilmaSayisi ?? 0) >= 3) {
      this._takilmaSayisi = 0;
      this._sikismayiCoz();
    }
    this.dostIsareti.visible = this.canli;
    if (baglam.oyuncu) {
      const dx = this.konum.x - baglam.oyuncu.konum.x;
      const dz = this.konum.z - baglam.oyuncu.konum.z;
      this.isimEtiketi.visible = dx * dx + dz * dz < 144;
    } else {
      this.isimEtiketi.visible = false;
    }

    /* --- bakış --- */
    if (this.hedefDusman) {
      const d = this.hedefDusman.konum;
      this.hedefYaw = Math.atan2(d.x - this.konum.x, d.z - this.konum.z);
      this._bakisYaw = this.hedefYaw;
      const yatay = Math.hypot(d.x - this.konum.x, d.z - this.konum.z);
      this._bakisEgim = -Math.atan2((d.y + 1.3) - (this.konum.y + 1.6), Math.max(yatay, 0.4));
      this._nisanEgim = this._bakisEgim;
      this.oyuncuyuGoruyor = true;      // animasyonda ateş duruşu
      this.durum = 'ates';
    } else {
      if (uzaklik > 0.6) this.hedefYaw = Math.atan2(yon.x, yon.z);
      this._bakisYaw = this.hedefYaw;
      this._bakisEgim = 0; this._nisanEgim = 0;
      this.oyuncuyuGoruyor = false;
      this.durum = uzaklik > 0.6 ? 'yaklasiyor' : 'bekliyor';
    }
    const fark = ((this.hedefYaw - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.yaw += fark * Math.min(1, dt * 6);
    this.kok.rotation.y = this.yaw;

    /* --- ateş --- */
    if (this.hedefDusman) {
      this.atesSayaci -= dt;
      if (this.atesSayaci <= 0) {
        this.atesSayaci = rastgele(this.tur.atisAraligi[0], this.tur.atisAraligi[1]);
        this._atesEtDusmana(this.hedefDusman, baglam);
      }
    }

    /* --- muharebe sesleri / komutlar --- */
    this.konusmaSayaci -= dt;
    if (this.konusmaSayaci <= 0) {
      this.konusmaSayaci = rastgele(12, 40);
      if (this.hedefDusman) baglam.dostKomut?.(this, rastgeleSec([
        'TEMAS! SAĞ TARAFTA!', 'ATEŞ ALTINDAYIM!', 'MEVZİ TUT!',
        'HEDEF GÖRÜLDÜ!', 'ÇEKİLME YOK!', 'ŞARJÖR DEĞİŞTİRİYORUM!'
      ]));
    }

    this._animasyonLOD(dt, baglam.zaman ?? 0,
      this.konum.distanceTo(baglam.kamera?.position ?? this.konum));
    /* Selam duruşu animasyondan SONRA uygulanır: _animasyon
       kolları her karede silah tutuşuna göre yeniden kuruyor. */
    this._selamiIsle(dt);
    this._canBariGuncelle(baglam, dt);
  }

  /** Sıkışan askeri çevresindeki en yakın açık noktaya taşır. */
  _sikismayiCoz() {
    const dene = this._cozV ?? (this._cozV = new THREE.Vector3());
    for (let halka = 1; halka <= 3; halka++) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + halka * 0.4;
        dene.set(this.konum.x + Math.cos(a) * halka * 1.5, this.konum.y,
                 this.konum.z + Math.sin(a) * halka * 1.5);
        dene.y = this.dunya.zemin(dene.x, this.konum.y, dene.z);
        const onceX = dene.x, onceZ = dene.z;
        this.dunya.carpismaCoz(dene, 0.42, 1.7, 0.55);
        if (Math.abs(dene.x - onceX) + Math.abs(dene.z - onceZ) < 0.02) {
          this.konum.copy(dene);
          this.hiz.set(0, 0, 0);
          this._takilmaNoktasi = null;
          this._takiliSure = 0;
          this.kok.position.copy(this.konum);
          return true;
        }
      }
    }
    return false;
  }

  /** Selam dur: sağ el alına gider, gövde dikleşir. */
  selamDur() {
    this._selamSure = 0;
    this._selamAktif = true;
  }

  /**
   * Selam duruşunu kollara işler. Dusman.guncelle kolları her
   * karede silah tutuşuna göre ayarladığı için, selam ondan
   * SONRA uygulanmalı — yoksa hemen eziliyor.
   */
  _selamiIsle(dt) {
    if (!this._selamAktif) return;
    this._selamSure += dt;
    const sure = 2.6;
    if (this._selamSure > sure) { this._selamAktif = false; return; }

    // 0-0.35 kalkış, 0.35-0.8 sabit, 0.8-1 iniş
    const t = this._selamSure / sure;
    const g = t < 0.35 ? (t / 0.35)
      : (t < 0.8 ? 1 : 1 - (t - 0.8) / 0.2);
    const o = g * g * (3 - 2 * g);

    const sag = this.kollar?.sag;
    if (!sag) return;
    // omuz dışa-yukarı, dirsek kapalı: el şakağa gelir
    sag.omuz.rotation.set(
      yaklas(sag.omuz.rotation.x, -1.95 * o, 14, dt),
      yaklas(sag.omuz.rotation.y, 0.25 * o, 14, dt),
      yaklas(sag.omuz.rotation.z, -0.95 * o, 14, dt)
    );
    sag.dirsek.rotation.x = yaklas(sag.dirsek.rotation.x, -2.25 * o, 14, dt);
    sag.el.rotation.set(0.1, 0, -0.35 * o);
    // gövde dikleşir
    if (this.govde) this.govde.rotation.z = yaklas(this.govde.rotation.z, 0, 10, dt);
  }

  _dusmanAra(dusmanlar) {
    let enYakin = null, enKisa = this.tur.menzil * this.tur.menzil;
    const goz = this._gozV ?? (this._gozV = new THREE.Vector3());
    goz.copy(this.konum); goz.y += 1.55;
    for (const d of dusmanlar) {
      if (!d.canli) continue;
      const dx = d.konum.x - this.konum.x, dz = d.konum.z - this.konum.z;
      const m2 = dx * dx + dz * dz;
      if (m2 > enKisa) continue;
      const hedef = this._hedefV ?? (this._hedefV = new THREE.Vector3());
      hedef.copy(d.konum); hedef.y += 1.3;
      if (!this.dunya.gorusAcikMi(goz, hedef)) continue;
      enKisa = m2; enYakin = d;
    }
    return enYakin;
  }

  _engeldenGecisNoktasi(hedef) {
    const baslangicAcisi = Math.atan2(hedef.x - this.konum.x, hedef.z - this.konum.z);
    const acilar = [0, -0.5, 0.5, -1, 1, -1.55, 1.55, -2.2, 2.2, Math.PI];
    const goz = this._gozV ?? (this._gozV = new THREE.Vector3());
    const adayGozu = this._adayGozV ?? (this._adayGozV = new THREE.Vector3());
    goz.copy(this.konum).setY(this.konum.y + 1.2);
    let enIyi = null;
    let enIyiPuan = Infinity;

    for (const uzaklik of [2.8, 4.4, 6]) {
      for (const fark of acilar) {
        const x = this.konum.x + Math.sin(baslangicAcisi + fark) * uzaklik;
        const z = this.konum.z + Math.cos(baslangicAcisi + fark) * uzaklik;
        const aday = new THREE.Vector3(x, this.dunya.zemin(x, this.konum.y, z), z);
        const beklenen = aday.clone();
        this.dunya.carpismaCoz(aday, 0.42, 1.7, 0.55);
        const itme = Math.hypot(aday.x - beklenen.x, aday.z - beklenen.z);
        if (itme > 1.15 || Math.hypot(aday.x - this.konum.x, aday.z - this.konum.z) < 1.8) continue;

        adayGozu.copy(aday).setY(aday.y + 1.2);
        const gorusAcik = this.dunya.gorusAcikMi(goz, adayGozu);
        const hedefMesafe = Math.hypot(hedef.x - aday.x, hedef.z - aday.z);
        const puan = hedefMesafe + itme * 2 + uzaklik * 0.12 + Math.abs(fark) * 0.3
          + (gorusAcik ? 0 : 2.5);
        if (puan < enIyiPuan) {
          enIyiPuan = puan;
          enIyi = aday.clone();
        }
      }
    }
    return enIyi;
  }

  _hedefNoktaSec(dt, baglam) {
    const h = this._hV ?? (this._hV = new THREE.Vector3());
    switch (this.gorev) {
      case GOREV.YANINA: {
        if (this._takilmaNoktasi) {
          if (Math.hypot(this.konum.x - this._takilmaNoktasi.x,
            this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi);
          this._takilmaNoktasi = null;
        }
        const oyuncu = baglam.oyuncu?.konum;
        if (!oyuncu) return h.copy(this.konum);
        const aci = Math.atan2(this.konum.x - oyuncu.x, this.konum.z - oyuncu.z);
        return h.set(oyuncu.x + Math.sin(aci) * 2.2, 0, oyuncu.z + Math.cos(aci) * 2.2);
      }
      case GOREV.CATISMA: {
        // uygun mesafeyi koru; çok yakınsa geri çekil
        const d = this.hedefDusman.konum;
        const dx = this.konum.x - d.x, dz = this.konum.z - d.z;
        const m = Math.hypot(dx, dz) || 1;
        const istenen = kistir(this.tur.menzil * 0.55, 10, 60);
        const k = istenen / m;
        h.set(d.x + dx * k, 0, d.z + dz * k);
        // siper varsa ona yaklaş
        if (this._siperNokta) h.lerp(this._siperNokta, 0.45);
        return h;
      }
      case GOREV.DEVRIYE: {
        const yol = this.devriyeYolu;
        const nokta = yol[this.yolIndis % yol.length];
        if (this.konum.distanceTo(nokta) < 2.2) {
          this.yolIndis++;
          // ara sıra durup çevreyi kolaçan et
          if (Math.random() < 0.3) { this.gorev = GOREV.DINLENME; this.gorevSure = 0; }
        }
        return h.copy(nokta);
      }
      case GOREV.DINLENME: {
        if (this.gorevSure > rastgele(3, 9)) {
          this.gorev = this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
          this.gorevSure = 0;
        }
        return h.copy(this.konum);
      }

      /* ---- emirle verilen görevler ---- */
      case GOREV.BEKLE: {
        // bulunduğu noktayı korur, dağılmaz
        if (this._takilmaNoktasi) return h.copy(this._takilmaNoktasi);
        return h.copy(this.bekleNoktasi ?? this.konum);
      }

      case GOREV.KORUMA: {
        if (this._takilmaNoktasi) {
          if (Math.hypot(this.konum.x - this._takilmaNoktasi.x,
            this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi);
          this._takilmaNoktasi = null;
        }
        const o = baglam.oyuncu?.konum;
        if (!o) return h.copy(this.konum);
        /* Koruma: oyuncunun birkaç metre gerisinde ve yanında
           durur, çok yaklaşıp itmez. */
        const uzak = this.konum.distanceTo(o);
        if (uzak < 3.0) return h.copy(this.konum);
        const aci = Math.atan2(this.konum.x - o.x, this.konum.z - o.z);
        const yan = (this._korumaYani ??= Math.random() < 0.5 ? -0.5 : 0.5);
        return h.set(
          o.x + Math.sin(aci + yan) * 2.8, 0,
          o.z + Math.cos(aci + yan) * 2.8
        );
      }

      case GOREV.SIGINAK:
      case GOREV.KONUMLAN: {
        if (this._takilmaNoktasi) {
          if (Math.hypot(this.konum.x - this._takilmaNoktasi.x,
            this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi);
          this._takilmaNoktasi = null;
        }
        return h.copy(this.emirNoktasi ?? this.konum);
      }

      case GOREV.SELAM: {
        // yerinde hazır ol; süre dolunca eski emrine döner
        if (this.gorevSure > 2.6) {
          this.gorev = this._selamOncesi ?? (this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET);
          this.emir = EMIR_GOREVLERI.has(this.gorev) ? this.gorev : null;
          this.gorevSure = 0;
        }
        return h.copy(this.konum);
      }
      default: {
        // nöbet: noktasında küçük salınımlarla durur
        const n = this.nobetNoktasi ?? this.konum;
        return h.copy(n);
      }
    }
  }

  _atesEtDusmana(dusman, baglam) {
    const namlu = this._namluV ?? (this._namluV = new THREE.Vector3());
    if (this.namluNoktasi) this.namluNoktasi.getWorldPosition(namlu);
    else namlu.copy(this.konum).setY(this.konum.y + 1.45);
    ses.atis('tufek', namlu);
    baglam.dostAtesi?.(this, namlu, dusman);

    const mesafe = this.konum.distanceTo(dusman.konum);
    const mesafeCezasi = kistir(1 - (mesafe / this.tur.menzil) * 0.5, 0.35, 1);
    const sans = kistir(0.52 * this.tur.isabet * mesafeCezasi, 0.08, 0.9);
    if (Math.random() < sans) {
      const hasar = this.tur.hasar * rastgele(0.85, 1.2);
      const sonuc = dusman.hasarAl(hasar, Math.random() < 0.12 ? 'kafa' : 'govde', null, 'm416');
      if (sonuc?.oldurdu) baglam.dostOldurdu?.(this, dusman);
    }
  }

  /** Dost asker vurulunca oyuncuya ceza yok; sadece düşer. */
  hasarAl(miktar, bolge = 'govde', yon = null, kaynakSilah = 'm416') {
    return super.hasarAl(miktar, bolge, yon, kaynakSilah);
  }

  yikim() {
    this.isimEtiketi.material.map.dispose();
    this.isimEtiketi.material.dispose();
    super.yikim();
  }
}

/* ------------------------------------------------------------
   Birlik — dost askerleri kurar ve günceller
   ------------------------------------------------------------ */
export class Birlik {
  constructor(dunya, { adet = 7 } = {}) {
    this.dunya = dunya;
    this.askerler = [];
    this._kur(adet);
  }

  _kur(adet) {
    const d = this.dunya;
    const z = (x, zz) => d.yukseklik(x, zz);

    /* nöbet noktaları: sınır hattı boyunca mevziler */
    const nobetler = [
      new THREE.Vector3(-46, 0, 8), new THREE.Vector3(-18, 0, 6),
      new THREE.Vector3(16, 0, 6), new THREE.Vector3(44, 0, 9)
    ];
    /* devriye yolları: üs çevresi ve hat arkası */
    const yollar = [
      [new THREE.Vector3(-30, 0, 30), new THREE.Vector3(10, 0, 26),
       new THREE.Vector3(34, 0, 36), new THREE.Vector3(2, 0, 44), new THREE.Vector3(-34, 0, 40)],
      [new THREE.Vector3(26, 0, 52), new THREE.Vector3(52, 0, 44),
       new THREE.Vector3(48, 0, 24), new THREE.Vector3(22, 0, 32)]
    ];

    const turler = ['er', 'er', 'onbasi', 'makineli', 'nisanci', 'er', 'er', 'onbasi'];
    const adlar = ['ER. MURAT', 'ER. SELİM', 'ER. BARAN', 'ONB. KEMAL',
      'ER. YUSUF', 'ER. EMRE', 'ONB. HAKAN', 'ER. TOLGA', 'ER. MERT', 'ER. DENİZ'];
    for (let i = 0; i < adet; i++) {
      const ad = adlar.length
        ? adlar.splice(rastgeleTam(0, adlar.length - 1), 1)[0]
        : `ER. ${i + 1}`;
      const tur = turler[i % turler.length];
      const nobetci = i < nobetler.length;
      const nobet = nobetci ? nobetler[i].clone() : null;
      const yol = nobetci
        ? [nobet.clone(),
          new THREE.Vector3(nobet.x + rastgele(-4, 4), 0, nobet.z + rastgele(-4, 4)),
          new THREE.Vector3(nobet.x + rastgele(-5, 5), 0, nobet.z + rastgele(-5, 5)),
          new THREE.Vector3(nobet.x + rastgele(-3, 3), 0, nobet.z + rastgele(-3, 3))]
          .map((p) => new THREE.Vector3(p.x, z(p.x, p.z), p.z))
        : yollar[(i - nobetler.length) % yollar.length]
          .map((p) => new THREE.Vector3(p.x, z(p.x, p.z), p.z));
      if (nobet) nobet.y = z(nobet.x, nobet.z);

      const a = new Asker(tur, d, { nobetNoktasi: nobet, devriyeYolu: yol, ad });
      a.dogur(nobet ?? yol[0]);
      this.askerler.push(a);
    }
  }

  guncelle(dt, baglam) {
    for (const a of this.askerler) a.guncelle(dt, baglam);
  }

  /**
   * Askere emir ver.
   * @param {Asker} asker
   * @param {'siginak'|'koruma'|'konumlan'|'selam'} anahtar
   * @param {THREE.Vector3|null} nokta siginak/konumlan için hedef
   */
  emirVer(asker, anahtar, nokta = null) {
    if (!asker?.canli) return false;
    asker.hedefDusman = null;
    asker._takilmaNoktasi = null;
    asker._takiliSure = 0;
    asker._cagriBekliyor = false;
    asker.gorevSure = 0;

    switch (anahtar) {
      case 'siginak':
        asker.emir = GOREV.SIGINAK;
        asker.gorev = GOREV.SIGINAK;
        asker.emirNoktasi = (nokta ?? asker.konum).clone();
        asker.bekleNoktasi = null;
        break;
      case 'koruma':
        asker.emir = GOREV.KORUMA;
        asker.gorev = GOREV.KORUMA;
        asker.emirNoktasi = null;
        asker.bekleNoktasi = null;
        break;
      case 'konumlan':
        asker.emir = GOREV.KONUMLAN;
        asker.gorev = GOREV.KONUMLAN;
        asker.emirNoktasi = (nokta ?? asker.konum).clone();
        asker.bekleNoktasi = null;
        break;
      case 'selam':
        asker._selamOncesi = asker.gorev;
        asker.gorev = GOREV.SELAM;
        break;
      default:
        return false;
    }
    asker.hiz.set(0, 0, 0);
    return true;
  }

  /** Emri kaldır, askeri günlük düzenine döndür. */
  emriKaldir(asker) {
    if (!asker) return;
    asker.emir = null;
    asker.emirNoktasi = null;
    asker.bekleNoktasi = null;
    asker.gorev = asker.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
    asker.gorevSure = 0;
  }

  /** Oyuncuya en yakın yaşayan asker (menzil içindeyse). */
  yakindakiAsker(konum, menzil = 4.2) {
    let enIyi = null, enIyiMesafe = menzil * menzil;
    for (const a of this.askerler) {
      if (!a.canli) continue;
      const dx = a.konum.x - konum.x, dz = a.konum.z - konum.z;
      const m = dx * dx + dz * dz;
      if (m < enIyiMesafe) { enIyiMesafe = m; enIyi = a; }
    }
    return enIyi;
  }

  yaninaCagir(asker) {
    if (!asker?.canli) return false;
    asker.hedefDusman = null;
    asker.gorev = GOREV.YANINA;
    asker.gorevSure = 0;
    asker._cagriBekliyor = true;
    asker.emir = GOREV.BEKLE;      // çağrı da bir emirdir, kalıcıdır
    asker._takilmaNoktasi = null;
    asker._takiliSure = 0;
    asker.hiz.set(0, 0, 0);
    return true;
  }

  get yasayan() { return this.askerler.filter((a) => a.canli); }

  temizle() { for (const a of this.askerler) a.yikim(); this.askerler.length = 0; }
}
