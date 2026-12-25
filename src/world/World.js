/* ============================================================
   BORGENEKON — dünya birleştirici
   Arazi, gökyüzü, sınır hattı, dekor ve depoyu tek bir
   yönetilebilir dünyada toplar. Çarpışma, yerleştirme ve
   koruma bölgesi mantığı burada yaşar.
   ============================================================ */

import { agacSifirla, agaclariKur, RUZGAR } from './Bitki.js';
import * as THREE from 'three';
import { Arazi } from './Terrain.js';
import { Gokyuzu } from './Sky.js';
import { ZamanSistemi } from '../core/Zaman.js';
import { SinirHatti, SINIR_Z, HAT_UZUNLUK, GECIT_GENISLIK, SINIR_ACIKLIKLARI } from './BorderLine.js';
import { CephaneNoktalari } from './AmmoCrates.js';
import { Dekor } from './Props.js';
import { siginakIcHacim } from './BunkerAlanlari.js';
import { HelikopterPisti } from './Helipad.js';
import { IkmalDukkani } from './Market.js';
import { Karakollar } from './Outpost.js';
import { Yapilar } from './Buildings.js';
import { KarargahAletleri } from './KarargahAletleri.js';
import { Kasaba, SEHIR_MERKEZ } from './Sehir.js';
import { kapiKaydi, KapiYonetici } from './Kapilar.js';
import { Cimen } from './Cimen.js';
import { icMekanlar } from './Mimar.js';
import { YAPI_UNI } from './YapiMalzeme.js';
import { SihhiyePaketleri } from './SihhiyePaketleri.js';
import { Hayvanlar } from '../entities/Hayvanlar.js';
import { SilahDeposu } from './Depot.js';
import { AskeriTesisler, GERI_BOLGE } from './Kisla.js';
import { kistir } from '../core/Utils.js';
import { hizliIsin } from '../core/Isin.js';

/* Koruma bölgesi: oyuncunun tutması gereken şerit */
export const BOLGE = {
  xMin: -72, xMax: 72,
  zMin: 4, zMax: 58
};

/* Sızma çizgisi: düşman bu z değerini geçerse sızmış sayılır */
export const SIZMA_Z = 72;

/* ============================================================
   Çarpışma ızgarası (geniş aşama)

   Çarpışma çözümü oyuncu + her düşman + her dost için her karede
   çalışıyor. Yüzlerce kutunun tamamını taramak kare süresini
   gözle görülür biçimde şişiriyordu. Kutular bir kez düzgün
   ızgaraya yazılır, sorgu yalnızca ilgili hücrelere bakar.
   ============================================================ */
const IZGARA_HUCRE = 6;

class CarpismaIzgarasi {
  constructor(kutular) {
    this.kutular = kutular;
    this.hucreler = new Map();
    this._damga = new Int32Array(kutular.length);
    this._tur = 0;
    this._sonuc = [];
    for (let i = 0; i < kutular.length; i++) {
      const k = kutular[i];
      const x0 = Math.floor(k.min.x / IZGARA_HUCRE), x1 = Math.floor(k.max.x / IZGARA_HUCRE);
      const z0 = Math.floor(k.min.z / IZGARA_HUCRE), z1 = Math.floor(k.max.z / IZGARA_HUCRE);
      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          const a = x * 73856093 ^ z * 19349663;
          let d = this.hucreler.get(a);
          if (!d) { d = []; this.hucreler.set(a, d); }
          d.push(i);
        }
      }
    }
  }

  _anahtar(x, z) { return x * 73856093 ^ z * 19349663; }

  /** Yarıçap r içindeki kutular (tekrarsız). Dönen dizi bir sonraki
      çağrıda yeniden kullanılır — saklamayın. */
  yakindakiler(x, z, r) {
    const tur = ++this._tur;
    const cik = this._sonuc;
    cik.length = 0;
    const x0 = Math.floor((x - r) / IZGARA_HUCRE), x1 = Math.floor((x + r) / IZGARA_HUCRE);
    const z0 = Math.floor((z - r) / IZGARA_HUCRE), z1 = Math.floor((z + r) / IZGARA_HUCRE);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const d = this.hucreler.get(this._anahtar(cx, cz));
        if (!d) continue;
        for (let i = 0; i < d.length; i++) {
          const n = d[i];
          if (this._damga[n] === tur) continue;
          this._damga[n] = tur;
          cik.push(this.kutular[n]);
        }
      }
    }
    return cik;
  }

  /** (ax,az)-(bx,bz) doğru parçasının geçtiği hücrelerdeki kutular. */
  dogruUzerindekiler(ax, az, bx, bz) {
    const tur = ++this._tur;
    const cik = this._sonuc;
    cik.length = 0;
    let cx = Math.floor(ax / IZGARA_HUCRE), cz = Math.floor(az / IZGARA_HUCRE);
    const sx = Math.floor(bx / IZGARA_HUCRE), sz = Math.floor(bz / IZGARA_HUCRE);
    const dx = bx - ax, dz = bz - az;
    const adimX = dx > 0 ? 1 : -1, adimZ = dz > 0 ? 1 : -1;
    const tDeltaX = dx !== 0 ? Math.abs(IZGARA_HUCRE / dx) : Infinity;
    const tDeltaZ = dz !== 0 ? Math.abs(IZGARA_HUCRE / dz) : Infinity;
    let tMaxX = dx !== 0
      ? Math.abs(((dx > 0 ? (cx + 1) * IZGARA_HUCRE : cx * IZGARA_HUCRE) - ax) / dx)
      : Infinity;
    let tMaxZ = dz !== 0
      ? Math.abs(((dz > 0 ? (cz + 1) * IZGARA_HUCRE : cz * IZGARA_HUCRE) - az) / dz)
      : Infinity;

    const ekle = () => {
      // komşu hücreleri de al: kutular hücre sınırında olabilir
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const d = this.hucreler.get(this._anahtar(cx + ox, cz + oz));
          if (!d) continue;
          for (let i = 0; i < d.length; i++) {
            const n = d[i];
            if (this._damga[n] === tur) continue;
            this._damga[n] = tur;
            cik.push(this.kutular[n]);
          }
        }
      }
    };

    let guvenlik = 0;
    for (;;) {
      ekle();
      if (cx === sx && cz === sz) break;
      if (tMaxX > 1 && tMaxZ > 1) break;
      if (++guvenlik > 512) break;
      if (tMaxX < tMaxZ) { cx += adimX; tMaxX += tDeltaX; }
      else { cz += adimZ; tMaxZ += tDeltaZ; }
    }
    return cik;
  }
}

/* Düşman doğma hattı */
export const DOGMA_Z_MIN = -165;
export const DOGMA_Z_MAX = -105;

export class Dunya {
  constructor(motor, { tohum = 20261205 } = {}) {
    this.motor = motor;
    this.kok = new THREE.Group();
    this.kok.name = 'dunya';

    kapiKaydi.sifirla(); icMekanlar.sifirla(); agacSifirla();
    this.arazi = new Arazi(tohum);
    this.arazi.dokulariKur(motor.render);
    this.gokyuzu = new Gokyuzu(motor);
    this.zaman = new ZamanSistemi(motor, this.gokyuzu);
    this.sinir = new SinirHatti(this.arazi);
    this.dekor = new Dekor(this.arazi, tohum + 17);
    this.yapilar = new Yapilar(this.arazi, tohum + 41);
    this.depo = new SilahDeposu(this.arazi);
    this.pist = new HelikopterPisti(this);
    this.dukkan = new IkmalDukkani(this);
    this.karakollar = new Karakollar(this);
    /* Ülkenin arka kesimi: kışla ve sahra hastanesi */
    this.tesisler = new AskeriTesisler(this);
    this.cephaneNoktalari = new CephaneNoktalari(this);
    /* Cephenin çok gerisindeki hudut kasabası. */
    this.kasaba = new Kasaba(this.arazi, motor);
    /* Sığınak içlerine ve sahaya serpiştirilmiş sıhhiye paketleri. */
    this.sihhiyePaketleri = new SihhiyePaketleri(this);
    /* Kasabanın köpekleri, kedileri, tavukları ve koyun sürüsü. */


    this.kok.add(this.arazi.nesne);
    this.kok.add(this.gokyuzu.nesne);
    this.motor.ortamHaritasiTazele?.(this.gokyuzu.malzeme, true);
    this.kok.add(this.sinir.nesne);
    this.kok.add(this.dekor.nesne);
    this.kok.add(this.yapilar.nesne);
    this.kok.add(this.depo.nesne);
    this.kok.add(this.pist.nesne);
    this.kok.add(this.dukkan.nesne);
    this.kok.add(this.karakollar.nesne);
    this.kok.add(this.tesisler.nesne);
    this.kok.add(this.cephaneNoktalari.nesne);
    this.kok.add(this.kasaba.nesne);
    this.kok.add(this.sihhiyePaketleri.nesne);
    /* Komuta sığınağının kameraları, havanı ve tel engelleri */
    this.karargahAletleri = new KarargahAletleri(this);
    this.karargahAletleri.kur([this.sinir, this.dekor, this.yapilar, this.depo, this.pist, this.dukkan, this.karakollar, this.tesisler, this.cephaneNoktalari, this.kasaba].flatMap((s) => s.carpisanlar));
    this.kok.add(this.karargahAletleri.nesne);

    this._bolgeGostergesi();

    /* Kapı kutuları ayrı tutulur: açılıp kapandıkça yalnız o
       bölüm yeniden kurulur, 700 kutuluk liste baştan
       oluşturulmaz. */
    /* Hayvanlar kasaba çarpışma kutularına göre yerleşir:
       bina ve duvar içine ne doğar ne de yürür. */
    this.cimen = new Cimen(this.arazi, [this.yapilar, this.karakollar, this.tesisler, this.depo, this.dukkan, this.kasaba, this.dekor, this.pist].flatMap((s) => s.icZeminler ?? []).concat(this.kasaba.yolAlanlari ?? []));
    this.kok.add(this.cimen.nesne);
    agaclariKur(this.kok);

    this.hayvanlar = new Hayvanlar(this.arazi, SEHIR_MERKEZ, this.kasaba.carpisanlar);
    this.kok.add(this.hayvanlar.nesne);
    for (const h of this.hayvanlar.hayvanlar) motor.golge?.hareketli.add(h.kok);
    if (this.depo.bayrakAsilma) motor.golge?.hareketli.add(this.depo.bayrakAsilma);

    /* bütün çalışan kapılar: ev, dükkân, kışla, sığınak odaları */
    this.kapilar = new KapiYonetici(kapiKaydi.liste);
    this.kapilar.durdu = () => motor.golge?.tazele();      // gölgesi yeni yerine otursun

    this._sabitCarpisanlar = [
      ...this.kapilar.carpisanlar,
      ...this.sinir.carpisanlar,
      ...this.dekor.carpisanlar,
      ...this.yapilar.carpisanlar,
      ...this.depo.carpisanlar,
      ...this.pist.carpisanlar,
      ...this.dukkan.carpisanlar,
      ...this.karakollar.carpisanlar,
      ...this.tesisler.carpisanlar,
      ...this.cephaneNoktalari.carpisanlar,
      ...this.kasaba.carpisanlar,
      ...this.karargahAletleri.carpisanlar
    ];
    this.carpisanlar = [...this._sabitCarpisanlar];
    this._icZeminKur();
    this.siperler = [...this.dekor.siperler, ...this.yapilar.siperler,
      ...this.karakollar.siperler, ...this.tesisler.siperler, ...this.kasaba.siperler];

    // Işın atışı için hedef listesi (arazi + büyük nesneler)
    this.carpisanlariYenile();

    /* Mermi hedefleri: camlar gibi `mermiGecirir` işaretli
       malzemeler listeye GİRMEZ; pencere bir açıklıktır ve her
       yönden mermiyi geçirir (eskiden tek yüzlü düzlem olduğu için
       yalnızca bir taraftan durduruyordu). */
    const mermiGecer = (n) => {
      const m = n.material;
      if (!m) return false;
      if (Array.isArray(m)) return m.every((x) => x?.userData?.mermiGecirir);
      return !!m.userData?.mermiGecirir;
    };
    this.isinHedefleri = [this.arazi.nesne];
    const topla = (kok) => kok.traverse((n) => {
      if (n.isMesh && !mermiGecer(n)) this.isinHedefleri.push(n);
    });
    topla(this.dekor.nesne);
    topla(this.yapilar.nesne);
    topla(this.depo.nesne);
    topla(this.sinir.nesne);
    topla(this.tesisler.nesne);
    topla(this.kasaba.nesne);
    topla(this.karakollar.nesne);
    topla(this.dukkan.nesne);
    topla(this.pist.nesne);

    for (const n of this.isinHedefleri) hizliIsin(n);

    motor.sahne.add(this.kok);

    /* --- ışık ve gölge bütçesi ---
       Sahnedeki onlarca nokta ışığı sabit sayıda gerçek ışığa
       indirgenir; küçük parçalar gölge vermeyi bırakır. İkisi de
       kare süresinin en büyük kalemleriydi. */
    motor.isikButcesiKur?.(motor.sahne, { adet: 6 });
    const golge = motor.golgeButcesiKur?.(this.kok, { enAzBoy: 1.6 });
    if (golge) {
      console.info('[BORGENEKON] gölge bütçesi: ' + golge.kalan
        + ' veren, ' + golge.kapatilan + ' kapatıldı');
    }
  }

  /* ---------------- koruma bölgesi görseli ---------------- */
  _bolgeGostergesi() {
    const g = BOLGE;
    // Dolgu yerine ince sınır çizgisi kullan; arazi dokusu görünür kalsın.
    const noktalar = [];
    const adim = 3;
    for (let x = g.xMin; x <= g.xMax; x += adim) noktalar.push(new THREE.Vector3(x, this.arazi.yukseklik(x, g.zMin) + 0.1, g.zMin));
    for (let z = g.zMin; z <= g.zMax; z += adim) noktalar.push(new THREE.Vector3(g.xMax, this.arazi.yukseklik(g.xMax, z) + 0.1, z));
    for (let x = g.xMax; x >= g.xMin; x -= adim) noktalar.push(new THREE.Vector3(x, this.arazi.yukseklik(x, g.zMax) + 0.1, g.zMax));
    for (let z = g.zMax; z >= g.zMin; z -= adim) noktalar.push(new THREE.Vector3(g.xMin, this.arazi.yukseklik(g.xMin, z) + 0.1, z));
    noktalar.push(noktalar[0].clone());

    const cGeo = new THREE.BufferGeometry().setFromPoints(noktalar);
    this.bolgeCizgiMalzeme = new THREE.LineBasicMaterial({
      color: 0xa69a7c, transparent: true, opacity: 0.22
    });
    const cizgi = new THREE.Line(cGeo, this.bolgeCizgiMalzeme);
    this.kok.add(cizgi);
    this.bolgeCizgi = cizgi;

    // sızma çizgisi (kırmızı uyarı hattı)
    const sNoktalar = [];
    for (let x = -HAT_UZUNLUK / 2; x <= HAT_UZUNLUK / 2; x += 3) {
      sNoktalar.push(new THREE.Vector3(x, this.arazi.yukseklik(x, SIZMA_Z) + 0.12, SIZMA_Z));
    }
    const sGeo = new THREE.BufferGeometry().setFromPoints(sNoktalar);
    this.sizmaMalzeme = new THREE.LineDashedMaterial({
      color: 0xd84a32, dashSize: 2.4, gapSize: 1.6, transparent: true, opacity: 0.55
    });
    const sCizgi = new THREE.Line(sGeo, this.sizmaMalzeme);
    sCizgi.computeLineDistances();
    this.kok.add(sCizgi);
    this.sizmaCizgi = sCizgi;
  }

  /* ---------------- sorgular ---------------- */

  /** Zemin yüksekliği (sığınak çukurları arazi içinde tanımlı). */
  yukseklik(x, z) { return this.arazi.yukseklik(x, z); }

  /**
   * Oyuncunun/ajanın bastığı zemin. Sığınak içindeyse sığınak tabanı,
   * değilse arazi yüksekliği döner.
   */
  zemin(x, y, z) {
    const h = siginakIcHacim(x, z, (a, b) => this.arazi.yukseklikHam(a, b));
    if (h && y < h.tavan - 0.05) return h.taban;
    const oda = this._icZemin(x, y, z);
    if (oda) return oda.y;
    if (this.pist) {
      const dx = x - this.pist.konum.x, dz = z - this.pist.konum.z;
      if (dx * dx + dz * dz <= this.pist.yaricap ** 2) return this.pist.taban + 0.42;
    }
    return this.arazi.yukseklik(x, z);
  }

  /** Nokta bir sığınağın iç hacminde mi? */
  siginaktaMi(x, y, z) {
    const h = siginakIcHacim(x, z, (a, b) => this.arazi.yukseklikHam(a, b));
    return !!(h && y < h.tavan - 0.05 && y > h.taban - 1.5);
  }

  akustikKapaliMi(x, y, z) {
    if (this.siginaktaMi(x, y, z)) return true;
    const oda = this._icZemin(x, y, z);
    return !!oda && !oda.basamak && !oda.acik;
  }

  /* ------------------------------------------------------------
     Yapı döşemeleri tek listede, 6 m'lik ızgarada tutulur: her
     ajan her karede zemin sorduğu için bütün binaları tek tek
     dolaşmak pahalıydı.
     ------------------------------------------------------------ */
  _icZeminKur() {
    this._zeminIzgara = new Map();
    for (const S of [this.yapilar, this.karakollar, this.tesisler, this.depo, this.dukkan, this.pist, this.kasaba, this.dekor]) {
      for (const o of S.icZeminler ?? []) {
        const r = Math.sqrt(o.r2);
        for (let i = Math.floor((o.x - r) / 6); i <= Math.floor((o.x + r) / 6); i++) {
          for (let k = Math.floor((o.z - r) / 6); k <= Math.floor((o.z + r) / 6); k++) {
            const a = i * 4096 + k; let L = this._zeminIzgara.get(a);
            if (!L) this._zeminIzgara.set(a, L = []);
            L.push(o);
          }
        }
      }
    }
  }

  /** Noktanın üstünde durduğu döşeme kaydı (yoksa null). */
  _icZemin(x, y, z) {
    const L = this._zeminIzgara?.get(Math.floor(x / 6) * 4096 + Math.floor(z / 6));
    if (!L) return null;
    let en = null;
    for (const o of L) {
      if (y > o.tavan) continue;
      const dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
      if (Math.abs(lx) >= o.yarimG || Math.abs(lz) >= o.yarimD) continue;
      if (!en || o.y > en.y) en = o;
    }
    return en;
  }

  /** Yakındaki etkileşim noktası (yatak, sığınak vb.). */
  /** Sığınak kapıları açılıp kapandığında engel listesini tazeler. */
  _carpisanlariTazele() {
    /* Kapı kutuları kalıcıdır, açıkken `pasif` işaretlenir:
       ızgarayı yeniden kurmak gerekmez. */
  }

  etkilesimBul(konum, yaw = null) {
    const kapi = this.kapilar.bul(konum, yaw);
    if (kapi) return { tur: 'kapi', kapi, konum: kapi.konum, yaricap: 2.1, metin: kapi.metin };
    return this.cephaneNoktalari.etkilesimBul(konum)
      ?? this.yapilar.etkilesimBul(konum)
      ?? this.karakollar.etkilesimBul(konum)
      ?? this.tesisler.etkilesimBul(konum)
      ?? this.sihhiyePaketleri?.etkilesimBul(konum)
      ?? this.kasaba?.etkilesimBul(konum);
  }

  bolgedeMi(konum) {
    return konum.x > BOLGE.xMin && konum.x < BOLGE.xMax
        && konum.z > BOLGE.zMin && konum.z < BOLGE.zMax;
  }

  /** Düşman doğma noktası üretir (geçide doğru ağırlıklı). */
  dogmaNoktasi(hedef = new THREE.Vector3()) {
    // geçide yakın doğma daha olası
    const r = Math.random();
    let x;
    if (r < 0.45) x = (Math.random() - 0.5) * GECIT_GENISLIK * 2.2;
    else x = (Math.random() - 0.5) * HAT_UZUNLUK * 0.92;
    const z = DOGMA_Z_MIN + Math.random() * (DOGMA_Z_MAX - DOGMA_Z_MIN);
    return hedef.set(x, this.yukseklik(x, z), z);
  }

  /** Düşmanın geçmeye çalışacağı sınır geçiş noktası.
      Duvar artık gerçek bir engel: yalnızca açıklıklardan geçilir.
      Düşman kendine en yakın açıklığa yönelir, ana geçit biraz
      daha cazip sayılır. */
  gecisNoktasi(baslangicX, hedef = new THREE.Vector3()) {
    let secilen = SINIR_ACIKLIKLARI[0];
    let enYakin = Infinity;
    for (const a of SINIR_ACIKLIKLARI) {
      // geçit (meskûn kapı) biraz daha tercih edilir
      const agirlik = a.tur === 'gecit' ? 0.78 : 1;
      const d = Math.abs(baslangicX - a.x) * agirlik;
      if (d < enYakin) { enYakin = d; secilen = a; }
    }
    // açıklığın içinde rastgele bir nokta (kenarlardan pay bırak)
    const yari = Math.max(1.2, secilen.genislik / 2 - 2.2);
    const x = kistir(
      secilen.x + (Math.random() - 0.5) * 2 * yari,
      -HAT_UZUNLUK / 2 + 2, HAT_UZUNLUK / 2 - 2
    );
    return hedef.set(x, this.yukseklik(x, SINIR_Z), SINIR_Z);
  }

  /** En yakın siper noktası (düşman AI). */
  yakinSiper(konum, enAzMesafe = 6, enFazlaMesafe = 40) {
    let enIyi = null, enIyiMesafe = Infinity;
    for (const s of this.siperler) {
      const m = konum.distanceTo(s.konum);
      if (m < enAzMesafe || m > enFazlaMesafe) continue;
      if (m < enIyiMesafe) { enIyiMesafe = m; enIyi = s; }
    }
    return enIyi;
  }

  /**
   * Yatay çarpışma çözümü (silindir -> AABB).
   * Konumu yerinde düzeltir, düzeltme yapıldıysa true döner.
   */
  /**
   * Çarpışma kutuları değiştiyse türetilmiş yapıları yeniden kurar:
   * görüş hattı kutuları ve geniş aşama ızgaraları. Dünya kurulurken
   * bir kez, sonradan kutu eklenirse (komutan gibi) yeniden çağrılır.
   */
  carpisanlariYenile() {
    // görüş hattını gerçekten kesen (yeterince yüksek ve geniş) kutular
    this._gorusKutulari = this.carpisanlar.filter(
      (k) => !k.cam && !k.korkuluk && !k.temel && (k.max.y - k.min.y) > 0.9 && (k.max.x - k.min.x) * (k.max.z - k.min.z) > 0.35
    );
    /* çarpışma ve görüş hattı ayrı tamponlar kullanır, böylece
       bir sorgu diğerinin sonucunu bozmaz */
    this._izgara = new CarpismaIzgarasi(this.carpisanlar);
    this._gorusIzgarasi = new CarpismaIzgarasi(this._gorusKutulari);
  }

  /**
   * İki nokta arasında kaba görüş hattı testi.
   * Çarpışma kutularını ve arazi yüksekliğini örnekler.
   * @returns {boolean} görüş açıksa true
   */
  /* ============================================================
     Yol bulma (A*)

     Kışladan sınıra giden asker 90 metrelik bir yolu kat ediyor;
     bu yolda bina, kamyon, siper ve bariyer var. Yerel kaçınma
     (bir yere sıkışınca yan noktaya sapma) bu mesafede yetmiyor,
     askerler duvar diplerinde takılıp kalıyordu.

     Burada dünya, çarpışma kutularından üretilen kaba bir ızgaraya
     indirgenip A* ile gerçek bir rota çıkarılır. Rota bir kez
     hesaplanır (emir verildiğinde), sonra asker ara noktaları
     sırayla takip eder.
     ============================================================ */
  yolBul(baslangic, hedef, { hucre = 3, pay = 26, enFazlaHucre = 24000, zorla = false, sisme = hucre * 0.5 + 0.5 } = {}) {
    /* Kare başına rota bütçesi. Tek bir A* araması birkaç
       milisaniye sürüyor; aynı karede dört asker birden rota
       isteyince oyun gözle görülür takılıyordu. Kare başına bir
       rota hesaplanır, isteyen bir sonraki karede yeniden dener
       (çağıranlar zaten null dönüşünü bekliyor). */
    if (!zorla) {
      if ((this._yolButce ?? 1) <= 0) return null;
      this._yolButce = (this._yolButce ?? 1) - 1;
    }
    const minX = Math.min(baslangic.x, hedef.x) - pay;
    const maxX = Math.max(baslangic.x, hedef.x) + pay;
    const minZ = Math.min(baslangic.z, hedef.z) - pay;
    const maxZ = Math.max(baslangic.z, hedef.z) + pay;
    const gx = Math.ceil((maxX - minX) / hucre);
    const gz = Math.ceil((maxZ - minZ) / hucre);
    if (gx < 2 || gz < 2 || gx * gz > enFazlaHucre) return null;

    const engel = new Uint8Array(gx * gz);
    /* İkinci, ŞİŞİRİLMEMİŞ ızgara: binanın gerçek gövdesi.
       Şişirme payı yüzünden kapı önünde duran asker "engelin
       içinde" sayılıyordu; o zaman çevresini körlemesine açınca
       rota DUVARIN İÇİNDEN geçiyor, asker duvara dayanıp
       kalıyordu. Ham ızgara, askeri duvarın içine sokmadan
       şişirme bölgesinden çıkarmak için kullanılır. */
    const ham_ = new Uint8Array(gx * gz);
    const isaretle = (dizi, c, pay) => {
      const don = !!c.aciY, cs = don ? Math.cos(c.aciY) : 1, sn = don ? Math.sin(c.aciY) : 0;
      const x0 = Math.max(0, Math.floor((c.min.x - pay - minX) / hucre));
      const x1 = Math.min(gx - 1, Math.floor((c.max.x + pay - minX) / hucre));
      const z0 = Math.max(0, Math.floor((c.min.z - pay - minZ) / hucre));
      const z1 = Math.min(gz - 1, Math.floor((c.max.z + pay - minZ) / hucre));
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          /* Dönük duvar kendi eksenlerinde sınanır. Dünya eksenli
             kutusu alınınca eğik binaların kapıları haritada kapalı
             görünüyor, içeride kalan asker rota bulamıyordu. */
          if (don) {
            const px = minX + (x + 0.5) * hucre - c.mx, pz = minZ + (z + 0.5) * hucre - c.mz;
            if (Math.abs(px * cs - pz * sn) > c.yx + pay + hucre * 0.35 || Math.abs(px * sn + pz * cs) > c.yz + pay + hucre * 0.35) continue;
          }
          dizi[z * gx + x] = 1;
        }
      }
    };
    for (const c of this.carpisanlar) {
      if (c.max.x < minX - 2 || c.min.x > maxX + 2 || c.max.z < minZ - 2 || c.min.z > maxZ + 2) continue;
      /* temel döşemenin altındadır; kapıyı asker kendisi açar */
      if (c.temel || c.tavan || c.basamak || (c.kapi && !c.kapi.kirik && c.kapi.ac)) continue;
      if (c.pasif) continue;
      const zy = this.arazi.yukseklik((c.min.x + c.max.x) / 2, (c.min.z + c.max.z) / 2);
      /* Alçak kutunun üstünden geçilir — ama gövde hizasında asılı
         duran ince kutu (merdiven basamağı) yolu keser. */
      if (c.max.y - c.min.y < 0.56 && !(c.min.y > zy + 0.7 && c.min.y < zy + 1.9)) continue;
      /* Baş üstünde kalan korkuluk ve lento yolu kapatmaz: kapının
         üstünden geçen parapet yüzünden binadan çıkış rotası hiç
         bulunamıyordu. */
      if (c.min.y > zy + 2) continue;
      /* Toprağın altında kalan sığınak duvarları yüzeyi kesmez. */
      if (c.max.y < zy - 0.2 && baslangic.y > zy - 1) continue;
      isaretle(engel, c, sisme);
      isaretle(ham_, c, 0);
    }

    const hucreX = (x) => Math.max(0, Math.min(gx - 1, Math.floor((x - minX) / hucre)));
    const hucreZ = (z) => Math.max(0, Math.min(gz - 1, Math.floor((z - minZ) / hucre)));
    const bas = hucreZ(baslangic.z) * gx + hucreX(baslangic.x);
    const son = hucreZ(hedef.z) * gx + hucreX(hedef.x);
    /* Başlangıç ya da varış bir kutunun içindeyse (kapı ağzı,
       siper arkası) o hücreyi aç: yoksa rota hiç bulunamaz. */
    /* Yalnız kendi hücresini açmak yetmiyordu: kışla kapısında
       ya da siper arkasında duran asker 3x3 duvarla çevrili
       kalıyor, A* daha ilk adımda tıkanıyor ve rota HİÇ
       kurulamıyordu (acemiler oldukları yerde çakılıp
       kalıyordu). Başlangıç ve varışın çevresi de açılır. */
    /* Şişirme bölgesinde kalan uçları, DUVARIN İÇİNDEN geçmeden,
       ham ızgarada genişleyerek en yakın serbest hücreye bağla. */
    const sismeyiCoz = (kaynak) => {
      if (!engel[kaynak]) return kaynak;
      const gorulen = new Uint8Array(gx * gz);
      const kuyruk = [kaynak];
      gorulen[kaynak] = 1;
      const yol = [];
      for (let bas_ = 0; bas_ < kuyruk.length && bas_ < 900; bas_++) {
        const i = kuyruk[bas_];
        yol.push(i);
        if (!engel[i] && i !== kaynak) {
          // kaynaktan buraya kadar gezilen ham-serbest hücreleri aç
          for (const k of yol) engel[k] = 0;
          return i;
        }
        const cx = i % gx, cz = (i / gx) | 0;
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dz) continue;
            const nx = cx + dx, nz = cz + dz;
            if (nx < 0 || nz < 0 || nx >= gx || nz >= gz) continue;
            const n = nz * gx + nx;
            if (gorulen[n] || ham_[n]) continue;   // gerçek duvarı DELME
            gorulen[n] = 1;
            kuyruk.push(n);
          }
        }
      }
      engel[kaynak] = 0;
      return kaynak;
    };
    const bas2 = sismeyiCoz(bas);
    const son2 = sismeyiCoz(son);
    if (bas2 === son2) return null;

    const g = new Float32Array(gx * gz).fill(Infinity);
    const geldi = new Int32Array(gx * gz).fill(-1);
    const kapali = new Uint8Array(gx * gz);
    g[bas2] = 0;

    const sx = son2 % gx, sz = (son2 / gx) | 0;
    const sezgi = (i) => {
      const dx = Math.abs((i % gx) - sx), dz = Math.abs(((i / gx) | 0) - sz);
      return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz);
    };

    /* HATA: açık liste her adımda baştan sona taranıyordu
       (O(n²)) ve `acik.includes(n)` her komşu için yine doğrusal
       aramaydı. 60x120'lik bir ızgarada tek rota 30 ms'yi
       buluyordu — bir karede birkaç asker rota isteyince oyun
       gözle görülür takılıyordu. Artık ikili yığın (binary heap)
       kullanılıyor; aynı rota ~1 ms. */
    const yiginDizi = new Int32Array(gx * gz + 8);
    const yiginPuan = new Float32Array(gx * gz + 8);
    let yiginN = 0;
    const acikta = new Uint8Array(gx * gz);
    const yiginEkle = (dugum, puan) => {
      let i = yiginN++;
      yiginDizi[i] = dugum; yiginPuan[i] = puan;
      while (i > 0) {
        const ebe = (i - 1) >> 1;
        if (yiginPuan[ebe] <= yiginPuan[i]) break;
        const td = yiginDizi[ebe], tp = yiginPuan[ebe];
        yiginDizi[ebe] = yiginDizi[i]; yiginPuan[ebe] = yiginPuan[i];
        yiginDizi[i] = td; yiginPuan[i] = tp;
        i = ebe;
      }
    };
    const yiginAl = () => {
      const ust = yiginDizi[0];
      yiginN--;
      if (yiginN > 0) {
        yiginDizi[0] = yiginDizi[yiginN]; yiginPuan[0] = yiginPuan[yiginN];
        let i = 0;
        for (;;) {
          const sol = i * 2 + 1, sag = sol + 1;
          let en = i;
          if (sol < yiginN && yiginPuan[sol] < yiginPuan[en]) en = sol;
          if (sag < yiginN && yiginPuan[sag] < yiginPuan[en]) en = sag;
          if (en === i) break;
          const td = yiginDizi[en], tp = yiginPuan[en];
          yiginDizi[en] = yiginDizi[i]; yiginPuan[en] = yiginPuan[i];
          yiginDizi[i] = td; yiginPuan[i] = tp;
          i = en;
        }
      }
      return ust;
    };
    yiginEkle(bas2, sezgi(bas2));
    acikta[bas2] = 1;

    let bulundu = false;
    let adim = 0;
    while (yiginN > 0 && adim++ < enFazlaHucre) {
      const simdi = yiginAl();
      if (kapali[simdi]) continue;
      if (simdi === son2) { bulundu = true; break; }
      kapali[simdi] = 1;
      const cx = simdi % gx, cz = (simdi / gx) | 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const nx = cx + dx, nz = cz + dz;
          if (nx < 0 || nz < 0 || nx >= gx || nz >= gz) continue;
          const n = nz * gx + nx;
          if (engel[n] || kapali[n]) continue;
          /* Köşeden sızmayı engelle: çapraz geçişte iki yan
             hücre de açık olmalı. */
          if (dx && dz && (engel[cz * gx + nx] || engel[nz * gx + cx])) continue;
          const yeni = g[simdi] + ((dx && dz) ? Math.SQRT2 : 1);
          if (yeni >= g[n]) continue;
          g[n] = yeni;
          geldi[n] = simdi;
          yiginEkle(n, yeni + sezgi(n));
          acikta[n] = 1;
        }
      }
    }
    /* Varışa hiç ulaşılamadıysa (kapalı avlu, tamamen çevrili
       hedef) en çok yaklaşılan hücreye kadar olan KISMİ rota
       verilir: asker hiç kıpırdamamaktansa yaklaşsın. */
    let varisHucre = son2;
    if (!bulundu) {
      let enYakin = -1, enYakinPuan = Infinity;
      for (let i = 0; i < kapali.length; i++) {
        if (!kapali[i]) continue;
        const puan = sezgi(i);
        if (puan < enYakinPuan) { enYakinPuan = puan; enYakin = i; }
      }
      if (enYakin < 0 || enYakin === bas2 || enYakinPuan > sezgi(bas2) - 2) return null;
      varisHucre = enYakin;
    }

    /* --- rotayı geri çöz --- */
    const ham = [];
    for (let i = varisHucre; i !== -1; i = geldi[i]) {
      ham.push(i);
      if (i === bas2) break;
    }
    ham.reverse();

    /* --- düzleştir: aradaki hücreler engelsizse ara noktayı at --- */
    const acikMi = (a, b) => {
      const ax = a % gx, az = (a / gx) | 0, bx = b % gx, bz = (b / gx) | 0;
      const n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
      for (let k = 1; k < n; k++) {
        const x = Math.round(ax + ((bx - ax) * k) / n);
        const z = Math.round(az + ((bz - az) * k) / n);
        if (engel[z * gx + x]) return false;
      }
      return true;
    };
    const sade = [ham[0]];
    let i = 0;
    while (i < ham.length - 1) {
      let j = ham.length - 1;
      while (j > i + 1 && !acikMi(ham[i], ham[j])) j--;
      sade.push(ham[j]);
      i = j;
    }

    const yol = sade.map((idx) => {
      const x = minX + ((idx % gx) + 0.5) * hucre;
      const z = minZ + (((idx / gx) | 0) + 0.5) * hucre;
      return new THREE.Vector3(x, this.yukseklik(x, z), z);
    });
    // kısmî rotada son hücre hedef DEĞİLDİR; üzerine yazma
    if (bulundu) yol[yol.length - 1] = hedef.clone();
    if (yol.length > 1) yol.shift();       // ilki zaten ayağının altı
    return yol;
  }

  gorusAcikMi(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const uzunluk = Math.hypot(dx, dy, dz);
    if (uzunluk < 0.001) return true;

    // 1) çarpışma kutuları (AABB slab testi)
    const ox = a.x, oy = a.y, oz = a.z;
    const ix = dx / uzunluk, iy = dy / uzunluk, iz = dz / uzunluk;
    const adaylar = this._gorusIzgarasi
      ? this._gorusIzgarasi.dogruUzerindekiler(a.x, a.z, b.x, b.z)
      : (this._gorusKutulari ?? this.carpisanlar);
    for (const k of adaylar) {
      if (k.pasif) continue;
      let t0 = 0, t1 = uzunluk;
      // x
      if (Math.abs(ix) < 1e-6) { if (ox < k.min.x || ox > k.max.x) continue; }
      else {
        let ta = (k.min.x - ox) / ix, tb = (k.max.x - ox) / ix;
        if (ta > tb) { const q = ta; ta = tb; tb = q; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) continue;
      }
      // y
      if (Math.abs(iy) < 1e-6) { if (oy < k.min.y || oy > k.max.y) continue; }
      else {
        let ta = (k.min.y - oy) / iy, tb = (k.max.y - oy) / iy;
        if (ta > tb) { const q = ta; ta = tb; tb = q; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) continue;
      }
      // z
      if (Math.abs(iz) < 1e-6) { if (oz < k.min.z || oz > k.max.z) continue; }
      else {
        let ta = (k.min.z - oz) / iz, tb = (k.max.z - oz) / iz;
        if (ta > tb) { const q = ta; ta = tb; tb = q; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) continue;
      }
      return false;
    }

    // 2) arazi tepeleri
    const adim = Math.max(3, Math.min(10, Math.ceil(uzunluk / 6)));
    for (let i = 1; i < adim; i++) {
      const t = i / adim;
      const x = a.x + dx * t, y = a.y + dy * t, z = a.z + dz * t;
      if (this.arazi.yukseklik(x, z) > y + 0.25) return false;
    }
    return true;
  }

  /**
   * @param {number} basamak  Bu yükseklikteki engellerin üstüne
   *                          itilmek yerine ÇIKILIR (küçük engel aşma).
   */
  /**
   * Verilen yarıçap içindeki en yüksek engelin tepe kotu.
   * Hava araçları bina/kule içinden geçmesin diye kullanılır.
   * @returns {number} dünya Y'si (engel yoksa -Infinity)
   */
  enYuksekEngel(x, z, yaricap = 8) {
    let enUst = -Infinity;
    const adaylar = this._izgara
      ? this._izgara.yakindakiler(x, z, yaricap)
      : this.carpisanlar;
    for (const k of adaylar) {
      if (x + yaricap <= k.min.x || x - yaricap >= k.max.x
          || z + yaricap <= k.min.z || z - yaricap >= k.max.z) continue;
      if (k.max.y > enUst) enUst = k.max.y;
    }
    return enUst;
  }

  /**
   * Bir hava aracının o noktada uçabileceği en düşük güvenli kot:
   * arazi + istenen yerden yükseklik, ama altındaki en yüksek
   * engelin üstünden de en az `klerans` metre yukarıda.
   */
  guvenliUcusKotu(x, z, yerdenYukseklik = 24, klerans = 10, yaricap = 9) {
    const zemin = this.yukseklik(x, z) + yerdenYukseklik;
    const engel = this.enYuksekEngel(x, z, yaricap);
    if (!Number.isFinite(engel)) return zemin;
    return Math.max(zemin, engel + klerans);
  }

  /* HATA (giderildi): 2 cm'den az gömülmede "üstüne çık" yerine
     "yana it" çalışıyordu; döşemenin ya da sandığın üstünde duran
     oyuncu kenara ışınlanıyordu. */
  carpismaCoz(konum, yaricap = 0.42, yukseklik = 1.75, basamak = 0) {
    let degisti = false;
    let cikilacak = -Infinity;   // 0 olursa deniz seviyesinin altında ışınlar
    const altY = konum.y;
    const ustY = konum.y + yukseklik;
    const adaylar = this._izgara
      ? this._izgara.yakindakiler(konum.x, konum.z, yaricap + 0.05)
      : this.carpisanlar;
    for (const k of adaylar) {
      if (k.pasif || ustY <= k.min.y || altY >= k.max.y - 0.001) continue;
      if (konum.x + yaricap <= k.min.x || konum.x - yaricap >= k.max.x
          || konum.z + yaricap <= k.min.z || konum.z - yaricap >= k.max.z) continue;

      /* ---- döndürülmüş kutu (OBB) ----
         Y ekseninde dönmüş duvarlar daha önce dünya hizalı kutuya
         (AABB) çevriliyordu. 20 derece dönmüş bir binada 0,4 m'lik
         duvar 3,5 m'lik bir engele dönüşüyor, oda ve kapı boşlukları
         görünmez duvarla doluyordu. Artık kutunun kendi ekseninde
         çözülüyor. */
      /* tavana kafa çarptı: yana değil aşağı itilir (eskiden
         zıplayan oyuncu binanın dışına ışınlanıyordu) */
      if (k.tavan && altY < k.min.y - 0.9) {
        if (k.aciY !== undefined) {
          const c = Math.cos(k.aciY), s = Math.sin(k.aciY), px = konum.x - k.mx, pz = konum.z - k.mz;
          if (Math.abs(c * px - s * pz) > k.yx || Math.abs(s * px + c * pz) > k.yz) continue;
        }
        konum.y = Math.min(konum.y, k.min.y - yukseklik - 0.002); degisti = true;
        continue;
      }

      if (k.aciY !== undefined) {
        const c = Math.cos(k.aciY), s = Math.sin(k.aciY);
        const px = konum.x - k.mx, pz = konum.z - k.mz;
        const lx = c * px - s * pz;
        const lz = s * px + c * pz;
        const qx = kistir(lx, -k.yx, k.yx);
        const qz = kistir(lz, -k.yz, k.yz);
        const ex = lx - qx, ez = lz - qz;
        const e2 = ex * ex + ez * ez;
        if (e2 > yaricap * yaricap) continue;

        if (basamak > 0) {
          const fark = k.max.y - konum.y;
          if (fark <= basamak) {
            if (k.max.y > cikilacak) cikilacak = k.max.y;
            continue;
          }
        }

        let ilx, ilz;                           // yerel düzeltme
        if (e2 > 1e-7) {
          const e = Math.sqrt(e2);
          const itme = (yaricap - e) / e;
          ilx = ex * itme; ilz = ez * itme;
        } else {
          // kutunun içinde: en kısa yerel kenara it
          const sagF = k.yx - lx, solF = lx + k.yx;
          const onF = k.yz - lz, arkaF = lz + k.yz;
          const en = Math.min(sagF, solF, onF, arkaF);
          ilx = 0; ilz = 0;
          if (en === sagF) ilx = sagF + yaricap;
          else if (en === solF) ilx = -(solF + yaricap);
          else if (en === onF) ilz = onF + yaricap;
          else ilz = -(arkaF + yaricap);
        }
        // yerel düzeltmeyi dünyaya çevir (ters dönüş)
        konum.x += c * ilx + s * ilz;
        konum.z += -s * ilx + c * ilz;
        degisti = true;
        continue;
      }

      // en yakın nokta
      const nx = kistir(konum.x, k.min.x, k.max.x);
      const nz = kistir(konum.z, k.min.z, k.max.z);
      const dx = konum.x - nx, dz = konum.z - nz;
      const m2 = dx * dx + dz * dz;
      if (k.yaricap !== undefined) {
        const cx = konum.x - k.x, cz = konum.z - k.z;
        const uzaklik = Math.hypot(cx, cz);
        if (uzaklik > k.yaricap + yaricap) continue;
        if (basamak > 0) {
          const fark = k.max.y - konum.y;
          if (fark <= basamak) {
            if (k.max.y > cikilacak) cikilacak = k.max.y;
            continue;
          }
        }
        if (uzaklik > 1e-5) {
          const itme = (k.yaricap + yaricap - uzaklik) / uzaklik;
          konum.x += cx * itme;
          konum.z += cz * itme;
        } else {
          konum.x += k.yaricap + yaricap;
        }
        degisti = true;
        continue;
      }
      if (m2 > yaricap * yaricap) continue;

      // küçük engel: it değil, üstüne çık
      if (basamak > 0) {
        const fark = k.max.y - konum.y;
        if (fark <= basamak) {
          if (k.max.y > cikilacak) cikilacak = k.max.y;
          continue;
        }
      }

      if (m2 > 1e-7) {
        const m = Math.sqrt(m2);
        const itme = (yaricap - m) / m;
        konum.x += dx * itme;
        konum.z += dz * itme;
      } else {
        // kutunun içinde: en kısa kenara doğru it
        const sol = Math.abs(konum.x - k.min.x), sag = Math.abs(k.max.x - konum.x);
        const on = Math.abs(konum.z - k.min.z), arka = Math.abs(k.max.z - konum.z);
        const en = Math.min(sol, sag, on, arka);
        if (en === sol) konum.x = k.min.x - yaricap;
        else if (en === sag) konum.x = k.max.x + yaricap;
        else if (en === on) konum.z = k.min.z - yaricap;
        else konum.z = k.max.z + yaricap;
      }
      degisti = true;
    }

    if (cikilacak > -Infinity && cikilacak > konum.y) { konum.y = cikilacak; degisti = true; }

    // dünya sınırı
    const r = this.arazi.sinirYaricap;
    if (konum.x < -r) { konum.x = -r; degisti = true; }
    if (konum.x > r) { konum.x = r; degisti = true; }
    if (konum.z < -r) { konum.z = -r; degisti = true; }
    if (konum.z > r) { konum.z = r; degisti = true; }

    return degisti;
  }

  /**
   * Oyuncu artık sınırın dışına çıkabilir (firar kuralı işler).
   * Yalnızca dünyanın fiziksel kenarı engeldir.
   */
  oyuncuSiniriUygula(konum) {
    const r = this.arazi.sinirYaricap - 2;
    let degisti = false;
    if (konum.x < -r) { konum.x = -r; degisti = true; }
    if (konum.x > r) { konum.x = r; degisti = true; }
    if (konum.z < -r) { konum.z = -r; degisti = true; }
    if (konum.z > r) { konum.z = r; degisti = true; }
    return degisti;
  }

  /** Görev bölgesinin dışında mı (firar sayacı için)? */
  gorevBolgesiDisinda(konum) {
    /* Kışla ve hastanenin bulunduğu geri bölge görev yeri
       sayılır: asker almaya ya da yaralı ziyaretine giden
       oyuncu firar etmiş olmaz. */
    if (this.geriBolgedeMi(konum)) return false;
    const pay = 14;    // bölge çevresinde hoşgörü şeridi
    return konum.x < BOLGE.xMin - pay || konum.x > BOLGE.xMax + pay
        || konum.z < BOLGE.zMin - pay || konum.z > BOLGE.zMax + pay;
  }

  /** Kışla / hastane bölgesi (üs gerisi). */
  geriBolgedeMi(konum) {
    return konum.x > GERI_BOLGE.xMin && konum.x < GERI_BOLGE.xMax
        && konum.z > GERI_BOLGE.zMin && konum.z < GERI_BOLGE.zMax;
  }

  /** Harita kenarına ulaştı mı (anında firar)? */
  haritaKenarinda(konum) {
    const r = this.arazi.sinirYaricap - 6;
    return Math.abs(konum.x) > r || Math.abs(konum.z) > r;
  }

  guncelle(dt, zaman, kameraKonumu) {
    this.cephaneNoktalari?.guncelle(dt);
    this.sihhiyePaketleri?.guncelle(dt);
    this.hayvanlar?.guncelle(dt, kameraKonumu);
    RUZGAR.uZaman.value = zaman % 3600; RUZGAR.uEsinti.value = 0.4 + (this.zaman.aktifHava?.ruzgar ?? 0.3) * 1.3;
    this.cimen.guncelle(dt, zaman, kameraKonumu);
    this._yolButce = 2;              // kare başına en çok iki A* araması
    this.zaman.guncelle(dt, zaman, kameraKonumu);
    /* Gökyüzü rengi kaydıkça yansımalar da güncellensin.
       Saniyede bir bakılır, gerçek üretim ancak renk belirgin
       değiştiyse yapılır. */
    /* Sığınak kapıları: açılma/kapanma ve kapalıyken engel. */
    this.yapilar.kapilariGuncelle(dt);
    const bg = this.komutaBaglami;
    this.kapilar.guncelle(dt, bg?.oyuncu ?? kameraKonumu, [bg?.dostlar ?? [], bg?.dusmanlar ?? [], bg?.siviller ?? []]);
    YAPI_UNI.uGece.value = this.zaman?.geceOrani ?? 0;
    this._icGizle(dt, kameraKonumu);

    /* Komuta odası: televizyon ekranı ve harita pimleri.
       Oyuncu merkez sığınağın yakınında değilse hiç çizilmez. */
    const ko = this.yapilar.komutaOdasi;
    if (ko && kameraKonumu) {
      /* Yalnız odanın içindeyken ve ekran görüş yönündeyken: her
         tazeleme dünyanın bir kez daha çizilmesi demektir. */
      const km = this.motor.kamera, u2 = kameraKonumu.distanceToSquared(ko.tvKonum), y = this._tvYon ??= new THREE.Vector3(), t = this._tvFark ??= new THREE.Vector3();
      km.getWorldDirection(y); t.subVectors(ko.tvKonum, km.position).normalize();
      const yakin = u2 < 90 && Math.abs(kameraKonumu.y - ko.tvKonum.y) < 3 && (u2 < 4 || y.dot(t) > 0.35) && !this.motor.komuta;
      this._koSayac = (this._koSayac ?? 0) - dt;
      if (yakin && this._koSayac <= 0) {
        this._koSayac = 0.14;       // ~7 kare/sn: eski tüp TV gibi
        ko.ekraniCiz(this.kameraKanali ?? 0, {
          zaman, geceOrani: this.zaman?.geceOrani ?? 0,
          saat: this.zaman?.saatMetni ?? '', motor: this.motor, alet: this.karargahAletleri, guc: this.kameraGucu ?? 2,
          dusmanlar: this.komutaBaglami?.dusmanlar,
          dostlar: this.komutaBaglami?.dostlar
        });
        ko.pimleriGuncelle(this.komutaBaglami?.dusmanlar, this.komutaBaglami?.dostlar);
      }
    }
    this.karargahAletleri.guncelle(dt, zaman);
    this.motor.isiklariTazele?.(dt, kameraKonumu, this.zaman?.geceOrani ?? 0);
    this._ortamSayaci = (this._ortamSayaci ?? 0) + dt;
    if (this._ortamSayaci > 1.1) {
      this._ortamSayaci = 0;
      this.motor.ortamHaritasiTazele?.(this.gokyuzu?.malzeme);
    }
    this._projektorleriYonet();
    this.kasaba.guncelle(dt, this.zaman?.saat ?? null);
    this.pist.guncelle(dt, zaman, this._pistDurumu ?? 'park');
    this.dukkan.guncelle(dt, zaman, this.zaman.karanlikMi);
    this.karakollar.guncelle(dt, zaman, this.zaman.karanlikMi, this.alarmAcik, this.projektorGucu ?? 1);
    this.tesisler.guncelle(dt, zaman, this.zaman.karanlikMi);
    this.sinir.guncelle(dt, zaman);
    this.depo.guncelle(dt, zaman);
    if (this.sizmaMalzeme) {
      this.sizmaMalzeme.opacity = 0.35 + Math.sin(zaman * 1.8) * 0.2;
    }
  }

  /** Uzaktaki binaların iç eşyası çizilmez (kapı/pencereden seçilmez). */
  _icGizle(dt, k) {
    this._icSayac = (this._icSayac ?? 0) - dt;
    if (this._icSayac > 0 || !k) return;
    this._icSayac = 0.25;
    for (const m of icMekanlar.liste) {
      const u = m.konum.distanceToSquared(k), r = m.r + (m.ic.visible ? 4 : 0);
      m.ic.visible = u < r * r;
    }
  }

  /** Karanlıkta ya da alarmda projektörler yansın. */
  _projektorleriYonet() {
    const gerekli = this.zaman.karanlikMi || this.alarmAcik === true;
    if (this._projektorDurum === gerekli) return;
    this._projektorDurum = gerekli;
    this.sinir.projektorAyarla(gerekli, this.zaman.karanlikMi ? 3.0 : 2.2);
  }

  /** Dalga başlangıcında alarm: projektörler yanar. */
  alarmAyarla(acik) {
    this.alarmAcik = acik;
    this._projektorleriYonet();
  }

  gorunurlukAyarla(gorunur) {
    this.bolgeCizgi.visible = gorunur;
    this.sizmaCizgi.visible = gorunur;
  }

  yikim() {
    this.motor.sahne.remove(this.kok);
    this.arazi.yikim();
    this.zaman.yikim();
    this.gokyuzu.yikim();
    this.sinir.yikim();
    this.dekor.yikim();
    this.yapilar.yikim();
    this.tesisler.yikim();
    this.depo.yikim();
    this.bolgeCizgi.geometry.dispose();
    this.bolgeCizgiMalzeme.dispose();
    this.sizmaCizgi.geometry.dispose();
    this.sizmaMalzeme.dispose();
  }
}

export { SINIR_Z, HAT_UZUNLUK, GECIT_GENISLIK };
