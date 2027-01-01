/* ============================================================
   BORGENEKON — dünya birleştirici
   Arazi, gökyüzü, sınır hattı, dekor ve depoyu tek bir
   yönetilebilir dünyada toplar. Çarpışma, yerleştirme ve
   koruma bölgesi mantığı burada yaşar.
   ============================================================ */

import { Akgol } from './Akgol.js';
import { Arsa } from './Arsa.js';
import { Savrulan, esinti } from '../core/Ruzgar.js';
import { ORTAM as ORTAM_U } from '../core/Ortam.js';
import { SIGINAK_DUZLUK, buyukSiginakta } from './BuyukSiginak.js';
import { KatiKabuk } from '../core/KatiKabuk.js';
import { KoyYolu, asinmaHaritasi, temasHaritasi } from './KoyYolu.js';
import { EgitimAlani } from './EgitimAlani.js';
import { ayarlar } from '../core/Settings.js';
import { agacSifirla, agaclariKur, agacSec, karsiCalilar, RUZGAR } from './Bitki.js';
import * as THREE from 'three';
import { BizimBatarya } from './BizimBatarya.js';
import { KorhartuSanayi } from './SanayiAlani.js';
import { KULELER } from './Kuleler.js';
import { Fabrikalar } from './Fabrikalar.js';
import { AracTesisi } from './AracTesisi.js';
import { CezaAlanlari } from './CezaAlanlari.js';
import { yabanciCarsi } from './YabanciCarsi.js';
import { SurgunYeri } from './SurgunYeri.js';
import { katiEk } from './KatiEk.js';
import { HAFIF_CIT } from './Dolgu.js';
import { AskeriOkul } from './AskeriOkul.js';
import { EsyaEtki } from './EsyaEtki.js';
import { Arazi, DUNYA, gecitX } from './Terrain.js';
import { telleriKur, telSifirla } from './Teller.js';
import { ORTAM, ortamGuncelle } from '../core/Ortam.js';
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
import { Havalimani } from './Havalimani.js';
import { DusmanUlke } from './DusmanUlke.js';
import { KasraqUlke } from './KasraqUlke.js';
import { ucaksavarKur } from './Meydan.js';
import { donatimBitir, zeminKaydi } from './Mimar.js';
import { kapiKaydi, KapiYonetici } from './Kapilar.js';
import { dolguKur } from './Dolgu.js';
import { TESIS, TESIS_BOY, tesisYer } from '../cevrimici/Veri.mjs';
import { duvarUstuKur } from './DuvarUstu.js';
import { duvarDibiKur } from './DuvarDibi.js';
import { CamurYol } from './CamurYol.js';
import { YolKenari, kayaMalzemesi } from './YolKenari.js';
import { Cimen, UZAK_OT } from './Cimen.js';
import { MOBIL } from '../core/Donanim.js';
import { icMekanlar } from './Mimar.js';
import { yigin, ayrintiSirala, hepsiniSirala } from '../core/Birlestir.js';
import { FuzeUssu } from './FuzeUssu.js';
import { AtomTesisi } from './Nukleer.js';
import { Garnizon, RESMI_DUZLUK } from './Resmi.js';
import { YAPI_UNI } from './YapiMalzeme.js';
import { SihhiyePaketleri } from './SihhiyePaketleri.js';
import { Kumas } from './Sancak.js';
import { AracParki, PARK_DUZLUK } from './AracParki.js';
import { PIST_KONUM, PIST_YARICAP } from './Helipad.js';
import { DEPO_KONUM } from './Depot.js';
import { DisArazi } from './DisArazi.js';
import { SilahDeposu } from './Depot.js';
import { AskeriTesisler, GERI_BOLGE } from './Kisla.js';
import { kistir } from '../core/Utils.js';
import { hizliIsin } from '../core/Isin.js';
import { YolAgi } from './YolAgi.js';
import { denetle } from '../entities/Yuruyus.js';

/* Koruma bölgesi: oyuncunun tutması gereken şerit */
export const BOLGE = {
  xMin: -72, xMax: 72,
  zMin: 4, zMax: 58
};

/* Volkarya'nın uzaktan ilk görünen yerleri: kapı, sur boyu, yüksek binalar, anıt, pist. */
const ULKE_GOZ = [[0, -972, 11], [0, -920, 5], [6, -942, 9], [-60, -972, 14], [60, -972, 14], [-130, -992, 16], [130, -992, 16], [0, -1140, 34], [-40, -1090, 18], [40, -1090, 18]];

/* Kasraq'ın geçitlerden görünen ilk yerleri */
const KAS_GOZ = [[-1004, -1090, 3], [-1060, -1120, 6], [-1134, -1220, 9], [-1008, -151, 3], [-1020, -250, 3], [-1242, -1268, 26]];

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

  /** Sonradan eklenen engel (moloz). */
  ekle(k) {
    const i = this.kutular.length; this.kutular.push(k); if (i >= this._damga.length) { const y = new Int32Array(Math.ceil(i * 1.2) + 64); y.set(this._damga); this._damga = y; } for (let x = Math.floor(k.min.x / IZGARA_HUCRE); x <= Math.floor(k.max.x / IZGARA_HUCRE); x++) for (let z = Math.floor(k.min.z / IZGARA_HUCRE); z <= Math.floor(k.max.z / IZGARA_HUCRE); z++) { const a = this._anahtar(x, z); let d = this.hucreler.get(a); if (!d) this.hucreler.set(a, d = []); d.push(i); }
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
const _svG = new THREE.Color();
export class Dunya {
  constructor(motor, { tohum = 20261205 } = {}) {
    this.motor = motor;
    this.kok = new THREE.Group();
    this.kok.name = 'dunya';

    kapiKaydi.sifirla(); icMekanlar.sifirla(); agacSifirla(); telSifirla();
    this.arazi = new Arazi(tohum);
    this.arazi.dokulariKur(motor.render);
    this.gokyuzu = new Gokyuzu(motor);
    this.zaman = new ZamanSistemi(motor, this.gokyuzu);
    /* Bütün sahalar yapılardan ÖNCE düzlenir. Eskiden her tesis kendi
       yerini kurulurken düzlüyordu; daha önce dikilmiş komşu yapının
       kamyonu, direği, varili eski zemin kotunda, havada kalıyordu. */
    this.arazi.duzle(PIST_KONUM.x, PIST_KONUM.z, PIST_YARICAP + 0.5, 6); this.arazi.duzle(DEPO_KONUM.x, DEPO_KONUM.z, 10.5, 5); this.arazi.duzleToplu([...RESMI_DUZLUK, ...PARK_DUZLUK, ...SIGINAK_DUZLUK]);
    KULELER.sifirla(); this.sinir = new SinirHatti(this.arazi);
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
    /* Kasabanın güneyindeki havalimanı: uçağımız oradan kalkar. */
    this.havalimani = new Havalimani(this.arazi);
    /* Hattın iki uçaksavarı */
    { const S = { arazi: this.arazi, nesne: new THREE.Group(), carpisanlar: [], siperler: [], icZeminler: [], etkilesimler: [] }; this.ucaksavarlar = [ucaksavarKur(S, { x: -84, z: 24 }), ucaksavarKur(S, { x: 88, z: 30 })]; donatimBitir(S, { ad: 'usavar' }); this.savunmaS = S; }
    /* Devlet yapıları: garnizon caddesi, füze üssü, atom tesisi */
    this.fuzeUssu = new FuzeUssu(this.arazi); this.atom = new AtomTesisi(this.arazi); this.garnizon = new Garnizon(this.arazi); this.aracParki = new AracParki(this.arazi); this.ozBatarya = new BizimBatarya(this.arazi); this.sanayi = new KorhartuSanayi(this.arazi); this.fabrikalar = new Fabrikalar(this.arazi); this.aracTesisi = new AracTesisi(this.arazi); this.cezaAlani = new CezaAlanlari(this.arazi); this.okul = new AskeriOkul(this.arazi); this.devlet = [this.fabrikalar, this.aracTesisi, this.cezaAlani, this.okul, this.fuzeUssu, this.atom, this.garnizon, this.aracParki, this.ozBatarya, this.sanayi];
    /* Sıradağın ardındaki karşı ülke */
    this.ulke = new DusmanUlke(this.arazi);
    /* çevrimiçindeki füze tesislerinin yeri: düz tutulur, üstüne dolgu ve ot gelmez */
    for (const u of ['volkarya', 'kasraq']) { const T = TESIS[u]; T.y = Math.round(this.arazi.yukseklik(T.x, T.z) * 10) / 10 + 0.1; this.arazi.duzleToplu([{ x: T.x, z: T.z, yarimG: TESIS_BOY.g / 2 + 2, yarimD: TESIS_BOY.d / 2 + 2, gecis: 14, y: T.y }]); (u === 'volkarya' ? this.ulke : (this._kasYer = { yolAlanlari: [] })).yolAlanlari.push(zeminKaydi(T.x, T.z, T.aci, TESIS_BOY.g / 2 + 2, TESIS_BOY.d / 2 + 2, 0, 0), zeminKaydi(...tesisYer(u, -30, -7.5), T.aci, 9, 6, 0, 0)); /* kapının önü */ }
    /* Batıdaki çöl devleti */
    this.kasraq = new KasraqUlke(this.arazi, this._kasYer.yolAlanlari); this.devlet.push(this.kasraq);
    this.surgunYeri = new SurgunYeri(this.arazi); this.devlet.push(this.surgunYeri); this.hucreler = { ...SurgunYeri.hucreler(this.ulke), ...SurgunYeri.hucreler(this.kasraq) }; yabanciCarsi(this.ulke); this.kasraq.kasraqMi = true; yabanciCarsi(this.kasraq);
    /* Yarım kalan bütün yolları birbirine bağlayan ağ */
    this.egitimAlani = new EgitimAlani(this.arazi); this.devlet.push(this.egitimAlani);
    this.akgol = new Akgol(this.arazi); this.devlet.push(this.akgol); this.arsa = new Arsa(this.arazi); this.devlet.push(this.arsa);
    this.koyYolu = new KoyYolu(this.arazi); this.devlet.push(this.koyYolu); this.buyukSiginaklar = this.koyYolu.buyukSiginaklar; for (const s of this.buyukSiginaklar) this.yapilar.siginakKapilari.push(s.kapi);
    this.arazi.bitir(); this.dekor.yereOturt(); this.disArazi = new DisArazi(this.arazi); this.kok.add(this.disArazi.nesne);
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
    this.kok.add(this.havalimani.nesne);
    this.kok.add(this.ulke.nesne); for (const s of this.devlet) this.kok.add(s.nesne);
    this.kok.add(this.savunmaS.nesne);
    this.kok.add(this.sihhiyePaketleri.nesne);
    /* Komuta sığınağının kameraları, havanı ve tel engelleri */
    this.karargahAletleri = new KarargahAletleri(this);
    this.karargahAletleri.kur([this.sinir, this.dekor, this.yapilar, this.depo, this.pist, this.dukkan, this.karakollar, this.tesisler, this.cephaneNoktalari, this.kasaba, this.havalimani, this.ulke, ...this.devlet].flatMap((s) => s.carpisanlar));
    this.kok.add(this.karargahAletleri.nesne);
    /* boş kalan arazi: tarla, bahçe, çiftlik, konteyner sahası, trafo, siper hattı… */
    this.dolgu = dolguKur(this, [this.sinir, this.dekor, this.yapilar, this.depo, this.pist, this.dukkan, this.karakollar, this.tesisler, this.cephaneNoktalari, this.kasaba, this.havalimani, this.ulke, ...this.devlet, this.savunmaS, this.karargahAletleri], this._dolguYasak()); for (const s of this.dolgu) { this.kok.add(s.nesne); this.devlet.push(s); }

    this._bolgeGostergesi();

    /* Kapı kutuları ayrı tutulur: açılıp kapandıkça yalnız o
       bölüm yeniden kurulur, 700 kutuluk liste baştan
       oluşturulmaz. */
    const otEngel = [this.yapilar, this.karakollar, this.tesisler, this.depo, this.dukkan, this.kasaba, this.dekor, this.pist, ...this.devlet].flatMap((s) => s.icZeminler ?? [])  .concat(this.tesisler.yolAlanlari ?? [], this.havalimani.yolAlanlari ?? [], this.devlet.flatMap((s) => s.yolAlanlari), this.ulke.icZeminler, this.kasaba.yolAlanlari ?? [], this.havalimani.yolAlanlari, this.ulke.yolAlanlari, this.karargahAletleri.yolAlanlari ?? []);
    this.cimen = new Cimen(this.arazi, otEngel); this.uzakOt = MOBIL ? null : new Cimen(this.arazi, otEngel, UZAK_OT); if (this.uzakOt) { for (const q of this.uzakOt.K) q.m.renderOrder = 5; this.kok.add(this.uzakOt.nesne); }
    this.kok.add(this.cimen.nesne);
    { const Y = [this.yapilar, this.karakollar, this.tesisler, this.depo, this.dukkan, this.kasaba, this.havalimani, this.ulke, ...this.devlet]; this.arazi.uni.uIz.value = asinmaHaritasi(Y.flatMap((s) => s.yolAlanlari ?? []), Y.flatMap((s) => (s.icZeminler ?? []).filter((o) => !o.basamak && o.yarimG * o.yarimD < 200))); }
    this._karsiKaya = karsiCalilar(this.ulke.nesne, this.arazi, [...this.ulke.yolAlanlari, ...this.ulke.icZeminler, ...this.dolgu[1].icZeminler], [...this.ulke.carpisanlar, ...this.dolgu[1].carpisanlar], this.dekor._kayaGeo(41), kayaMalzemesi(this.arazi.uni), ayarlar.al('bitkiYogunlugu') ?? 1);
    for (const k of this._karsiKaya) if (k.o > 1.1) { this.ulke.carpisanlar.push(new THREE.Box3(new THREE.Vector3(k.x - k.o * 0.8, k.y - 0.5, k.z - k.o * 0.8), new THREE.Vector3(k.x + k.o * 0.8, k.y + k.o * 0.6, k.z + k.o * 0.8))); this.ulke.siperler.push({ konum: new THREE.Vector3(k.x, k.y, k.z), yuksek: k.o * 0.6 }); }
    /* dağ geçidi ve köy yolu: gerçekten çökmüş çamur, kıyısında kaya, taş, ot */
    this.camur = new CamurYol(this.arazi, [{ P: this.ulke.gecitYolu, gen: 7.5 }, ...this.koyYolu.camurYollari]); this.kok.add(this.camur.nesne);
    { const Y = [this.yapilar, this.karakollar, this.tesisler, this.depo, this.dukkan, this.kasaba, this.sinir, this.dekor, this.pist, this.havalimani, this.ulke, ...this.devlet], H = new Map(), an = (x, z) => Math.floor(x / 8) * 4096 + Math.floor(z / 8);
      for (const k of Y.flatMap((s) => s.carpisanlar ?? [])) { if (!k.min || k.max.x - k.min.x > 300) continue; for (let x = Math.floor((k.min.x - 1) / 8); x <= Math.floor((k.max.x + 1) / 8); x++) for (let z = Math.floor((k.min.z - 1) / 8); z <= Math.floor((k.max.z + 1) / 8); z++) { const h = x * 4096 + z; let L = H.get(h); if (!L) H.set(h, L = []); L.push(k); } }
      const Z = Y.flatMap((s) => [...(s.icZeminler ?? []), ...(s.camurYollari ? [] : s.yolAlanlari ?? [])]).filter((o) => o.yarimG < 60 || o.yarimD < 60), gy = this.ulke.gecitYolu;
      this.yolKenari = new YolKenari(this.arazi, this.camur, (x, z, r) => { for (const k of H.get(an(x, z)) ?? []) if (x > k.min.x - r && x < k.max.x + r && z > k.min.z - r && z < k.max.z + r) return false; if (z > -60 || z < -980) for (const o of Z) { const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.yarimG + r && Math.abs(dx * o.s + dz * o.c) < o.yarimD + r && !(z < -10 && Math.abs(x - gecitX(z)) < 9 && gy)) return false; } return true; }); }
    this.kok.add(this.yolKenari.nesne);
    agaclariKur(this.kok); this.teller = telleriKur(this.kok, motor);

    if (this.depo.bayrakAsilma) motor.golge?.hareketli.add(this.depo.bayrakAsilma);

    /* bütün çalışan kapılar: ev, dükkân, kışla, sığınak odaları */
    this.kapilar = new KapiYonetici(kapiKaydi.liste);
    this.kapilar.durdu = () => motor.golge?.tazele();      // gölgesi yeni yerine otursun

    /* duvar dipleri: her şey yerleştikten sonra, boş kalan köşelere */
    this.duvarDibi = duvarDibiKur(this, [this.sinir, this.dekor, this.yapilar, this.depo, this.pist, this.dukkan, this.karakollar, this.tesisler, this.cephaneNoktalari, this.kasaba, this.havalimani, this.ulke, ...this.devlet, this.savunmaS, this.karargahAletleri]); this.kok.add(this.duvarDibi.nesne);
    this.duvarUstu = duvarUstuKur(this, [this.yapilar, this.depo, this.dukkan, this.karakollar, this.tesisler, this.kasaba, this.havalimani, this.ulke, ...this.devlet]); this.kok.add(this.duvarUstu.nesne);

    this._sabitCarpisanlar = [
      ...this.duvarDibi.carpisanlar,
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
      ...this.havalimani.carpisanlar,
      ...this.ulke.carpisanlar, ...this.devlet.flatMap((s) => s.carpisanlar),
      ...this.savunmaS.carpisanlar,
      ...this.karargahAletleri.carpisanlar, ...this.yolKenari.carpisanlar
    ];
    temasHaritasi(this._sabitCarpisanlar, (x, z) => this.arazi.kabaKot(x, z), MOBIL);
    for (const k of this.sinir.carpisanlar) k.sert = true;      // sınır duvarını tank da aşamaz
    this.carpisanlar = [...this._sabitCarpisanlar, ...katiEk((x, y, z) => new THREE.Vector3(x, y, z))];      // elle kutusu yazılmamış her katı şey
    this._icZeminKur();
    this.siperler = [...this.dekor.siperler, ...this.yapilar.siperler,
      ...this.karakollar.siperler, ...this.tesisler.siperler, ...this.kasaba.siperler, ...this.havalimani.siperler, ...this.ulke.siperler, ...this.devlet.flatMap((s) => s.siperler), ...this.savunmaS.siperler, ...this.yolKenari.siperler];

    /* kabukları karo karo topla: ışın hedefleri kurulmadan ÖNCE */
    let yo = 0, ys = 0; for (const s of [this.yapilar, this.tesisler, this.kasaba, this.havalimani, this.ulke, this.dukkan, this.karakollar, this.depo, this.pist, ...this.devlet]) { const r = yigin(s.nesne); yo += r.once; ys += r.sonra; }
    /* sandık, sıhhiye çantası, tel engeli: uzaktan seçilmez, çizilmez */
    const uzakta = (ic, kap, r) => icMekanlar.liste.push({ ic, konum: kap.getWorldPosition(new THREE.Vector3()), r });
    for (const s of this.cephaneNoktalari.sandiklar) uzakta(s.grup, s.grup, 85); for (const p of this.sihhiyePaketleri.paketler) for (const n of p.nesne.children) uzakta(n, p.nesne, 70);
    for (const n of this.karargahAletleri.nesne.children) if (n.name === 'tel-engeli') uzakta(n, n, 170);
    /* havalimanındaki eğitim uçakları, iç donanım: parktan ve hattan birkaç piksel */
    for (const n of this.havalimani.nesne.children) { if (n.isMesh || !n.isGroup) continue; const B = new THREE.Box3().setFromObject(n), c = B.getCenter(new THREE.Vector3()), r = B.getSize(new THREE.Vector3()).length() / 2; if (!Number.isFinite(r) || r > 14 || n.name === 'ucak') continue; icMekanlar.liste.push({ ic: n, konum: c, r: n.name === 'havalimani-donatim' ? 120 : 90 + r * 18 }); }
    this.dekor.nesne?.traverse?.((n) => { if (n.isMesh && !n.isInstancedMesh && !n.isSkinnedMesh && !Array.isArray(n.material)) ayrintiSirala(n); });
    hepsiniSirala(this.kok); console.info(`[BORGENEKON] kabuk yığını: ${yo} ağ → ${ys}`);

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
    topla(this.havalimani.nesne);
    topla(this.ulke.nesne); for (const s of this.devlet) topla(s.nesne);
    topla(this.karakollar.nesne);
    topla(this.dukkan.nesne);
    topla(this.pist.nesne);

    for (const n of this.isinHedefleri) hizliIsin(n); this.zaman.yagmur.D = this;

    motor.sahne.add(this.kok);

    /* --- ışık ve gölge bütçesi ---
       Sahnedeki onlarca nokta ışığı sabit sayıda gerçek ışığa
       indirgenir; küçük parçalar gölge vermeyi bırakır. İkisi de
       kare süresinin en büyük kalemleriydi. */
    /* sade görüntüde projektörün zemine vuran ışığı hesaplanmaz (hüzmesi durur) */
    if (ayarlar.sade) { const L = []; motor.sahne.traverse((n) => { if (n.isSpotLight) L.push(n); }); for (const n of L) n.removeFromParent(); }
    /* zemin en son: önündeki yapıların kapattığı piksele boyanmaz */
    for (const p of this.arazi.parcalar) p.renderOrder = 6; if (ayarlar.sade) this.arazi.bol(ayarlar.tost ? 25 : 40); for (const q of this.cimen.K) q.m.renderOrder = 5;
    motor.isikButcesiKur?.(motor.sahne, { adet: 6 });
    this.esyaEtki = new EsyaEtki(this, motor);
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
    this.sizmaCizgi = sCizgi; cizgi.visible = sCizgi.visible = false;
  }

  /* ---------------- sorgular ---------------- */

  /** Zemin yüksekliği (sığınak çukurları arazi içinde tanımlı). */
  yukseklik(x, z) { return this.camur?.yukseklik(x, z) ?? this.arazi.yukseklik(x, z); }

  /**
   * Oyuncunun/ajanın bastığı zemin. Sığınak içindeyse sığınak tabanı,
   * değilse arazi yüksekliği döner.
   */
  zemin(x, y, z) {
    if (y < -30) { const t = this._icZemin(x, y, z); return t?.tunel ? t.y : -58; }      /* tünel ağı */
    const h = siginakIcHacim(x, z, (a, b) => this.arazi.yukseklikHam(a, b));
    if (h && y < h.tavan - 0.05) return h.taban;
    const oda = this._icZemin(x, y, z);
    if (oda) return oda.y;
    if (this.pist) {
      const dx = x - this.pist.konum.x, dz = z - this.pist.konum.z;
      if (dx * dx + dz * dz <= this.pist.yaricap ** 2) return this.pist.taban + 0.42;
    }
    return this.camur?.yukseklik(x, z) ?? this.arazi.yukseklik(x, z);
  }

  /** Ayağın bastığı kutu üstü (üst kat döşemesi, masa, sandık): [alt, ust]
      aralığındaki en yüksek yüzey; yoksa -Infinity. */
  ustYuzey(x, z, alt, ust, r = 0.3) {
    let en = -Infinity; for (const k of this._izgara?.yakindakiler(x, z, r) ?? []) {
      const y = k.max.y; if (k.pasif || y > ust || y < alt || y <= en) continue;
      if (k.yaricap !== undefined) { if (Math.hypot(x - k.x, z - k.z) > k.yaricap + r) continue; }
      else if (k.aciY !== undefined) { const c = Math.cos(k.aciY), s = Math.sin(k.aciY), px = x - k.mx, pz = z - k.mz; if (Math.abs(c * px - s * pz) > k.yx + r || Math.abs(s * px + c * pz) > k.yz + r) continue; }
      else if (x + r < k.min.x || x - r > k.max.x || z + r < k.min.z || z - r > k.max.z) continue;
      en = y;
    }
    return en;
  }

  /** Nokta bir sığınağın iç hacminde mi? */
  siginaktaMi(x, y, z) {
    if (y < -30) return true;
    if (buyukSiginakta(this.buyukSiginaklar, x, y, z)) return true;
    const h = siginakIcHacim(x, z, (a, b) => this.arazi.yukseklikHam(a, b));
    return !!(h && y < h.tavan - 0.05 && y > h.taban - 1.5);
  }

  /** Ayağın bastığı yer: adım sesi buna göre seçilir. */
  adimYuzeyi(x, y, z) {
    if (y < -30) return 'toprak';
    if (this.siginaktaMi(x, y, z)) return 'beton'; const oda = this._icZemin(x, y, z); if (oda) return oda.acik || oda.basamak ? 'beton' : 'ahsap'; const ot = this.cimen?.A.ADIM ?? 0.64, i = Math.round(x / ot), k = Math.round(z / ot); if (this.cimen?.dolu?.has(i * 4096 + k)) return 'beton'; return this.arazi.yesillik(x, z) > 0.45 ? 'ot' : 'toprak';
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
    for (const S of [this.yapilar, this.karakollar, this.tesisler, this.depo, this.dukkan, this.pist, this.kasaba, this.havalimani, this.ulke, ...this.devlet, this.dekor]) {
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
      if (y > o.tavan || o.pasif) continue;
      const dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
      if (Math.abs(lx) >= o.yarimG || Math.abs(lz) >= o.yarimD) continue;
      if (!en || o.y > en.y) en = o;
    }
    return en;
  }

  /** Yakındaki etkileşim noktası (yatak, sığınak vb.). */
  /** Sığınak kapıları açılıp kapandığında engel listesini tazeler. */
  carpisanEkle(k) { if (this._izgara) { this._izgara.ekle(k); if (k.max.y - k.min.y > 1.5) this._gorusIzgarasi?.ekle(k); } else this.carpisanlar.push(k); }
  _carpisanlariTazele() {
    /* Kapı kutuları kalıcıdır, açıkken `pasif` işaretlenir:
       ızgarayı yeniden kurmak gerekmez. */
  }

  /**
   * Göz ile hedef arasında duvar, tavan, kapalı kapı var mı?
   * F ile yapılan her işin ortak şartı: gördüğüne uzanırsın, duvarın
   * arkasındakine uzanamazsın. Hedefin kendi kutusu engel sayılmaz.
   */
  ulasir(oyuncu, hedef, yuk = 0.9, atla = null) {
    const o = oyuncu.konum ?? oyuncu, gy = o.y + Math.max(0.5, oyuncu.gozYuksekligi ?? 1.62), hy = hedef.y + yuk, dx = hedef.x - o.x, dz = hedef.z - o.z, dy = hy - gy; if (dx * dx + dz * dz < 0.36 && Math.abs(hedef.y - o.y) < 1.6) return true;
    const L = this._izgara?.dogruUzerindekiler ? this._izgara.dogruUzerindekiler(o.x, o.z, hedef.x, hedef.z) : this.carpisanlar;
    for (const k of L) {
      if (k.pasif || k === atla || !k.min || k.max.y < Math.min(gy, hy) - 0.02 || k.min.y > Math.max(gy, hy)) continue; let x0 = o.x, z0 = o.z, ex = dx, ez = dz, ax, bx, az, bz;
      if (k.aciY !== undefined) { const c = Math.cos(k.aciY), s = Math.sin(k.aciY), px = o.x - k.mx, pz = o.z - k.mz; x0 = c * px - s * pz; z0 = s * px + c * pz; ex = c * dx - s * dz; ez = s * dx + c * dz; ax = -k.yx; bx = k.yx; az = -k.yz; bz = k.yz; } else { ax = k.min.x; bx = k.max.x; az = k.min.z; bz = k.max.z; }
      const hx = x0 + ex, hz = z0 + ez; if (hx > ax - 0.32 && hx < bx + 0.32 && hz > az - 0.32 && hz < bz + 0.32 && Math.min(bx - ax, bz - az) > 0.45) continue;
      let t0 = 0, t1 = 1, bos = false; for (const [p, e, a, b] of [[x0, ex, ax, bx], [z0, ez, az, bz], [gy, dy, k.min.y, k.max.y]]) { if (Math.abs(e) < 1e-7) { if (p < a || p > b) { bos = true; break; } continue; } let u = (a - p) / e, v = (b - p) / e; if (u > v) [u, v] = [v, u]; if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) { bos = true; break; } }
      if (!bos && t0 < 0.97) return false;
    }
    /* başka kat: döşeme arada */ return Math.abs(hedef.y - o.y) < 2.4 || !this._icZemin?.(o.x, o.y + 0.3, o.z);
  }
  /** Duvarın arkasında kalan nokta aday olmaktan çıkar, arkasındaki uygun nokta öne geçer. */
  etkilesimBul(oyuncu, yaw = null) {
    const konum = oyuncu.konum ?? oyuncu, sak = []; let e = null;
    try { for (let i = 0; i < 6; i++) { e = this._etkilesimAra(konum, yaw); if (!e || e.tur === 'kapi' || !(e.yaricap > 0) || this.ulasir(oyuncu, e.konum)) break; sak.push([e, e.yaricap]); e.yaricap = -1; e = null; } } finally { for (const [k, r] of sak) k.yaricap = r; }
    return e;
  }
  _etkilesimAra(konum, yaw = null) {
    const kapi = this.kapilar.bul(konum, yaw, (k) => this.ulasir(konum, k.konum, 1, k.kutu));
    if (kapi) return { tur: 'kapi', kapi, konum: kapi.konum, yaricap: 2.1, metin: kapi.metin };
    return this.cephaneNoktalari.etkilesimBul(konum)
      ?? this.yapilar.etkilesimBul(konum)
      ?? this.karakollar.etkilesimBul(konum)
      ?? this.tesisler.etkilesimBul(konum)
      ?? this.sihhiyePaketleri?.etkilesimBul(konum)
      ?? this.kasaba?.etkilesimBul(konum)
      ?? this.havalimani?.etkilesimBul(konum)
      ?? this.ulke?.etkilesimBul(konum)
      ?? this.devlet.reduce((e, s) => e ?? s.etkilesimBul(konum), null);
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
      (k) => !k.cam && !(k.ek && k.max.y - k.min.y < 1.7) && !k.korkuluk && !k.temel && !k.mermiGecer /* tel örgünün arkası görünür, mermi de geçer */ && (k.max.y - k.min.y) > 0.9 && (k.max.x - k.min.x) * (k.max.z - k.min.z) > 0.35
    );
    /* çarpışma ve görüş hattı ayrı tamponlar kullanır, böylece
       bir sorgu diğerinin sonucunu bozmaz */
    this._izgara = new CarpismaIzgarasi(this.carpisanlar);
    this._gorusIzgarasi = new CarpismaIzgarasi(this._gorusKutulari);
    (this.yolAgi ??= new YolAgi(this)).eski = true;
  }

  /**
   * İki nokta arasında kaba görüş hattı testi.
   * Çarpışma kutularını ve arazi yüksekliğini örnekler.
   * @returns {boolean} görüş açıksa true
   */
  /**
   * Rota: yarım metrelik ortak ızgarada A* (bkz. YolAgi.js).
   * Kare başına bir iki arama yapılır; hak dolduysa undefined,
   * yol yoksa null döner.
   */
  yolBul(baslangic, hedef, { pay = 34, zorla = false } = {}) {
    if (!zorla) { if ((this._yolButce ?? 1) <= 0) return undefined; this._yolButce = (this._yolButce ?? 1) - 1; }
    return this.yolAgi.bul(baslangic, hedef, { pay });
  }

  gorusAcikMi(a, b) {
    if (this.aracKeser?.(a, b)) return false;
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
  /** Noktanın çevresindeki engel kutuları (dizi yeniden kullanılır). */
  yakinEngeller(x, z) { return this._izgara?.yakindakiler(x, z, 0.05) ?? []; }

  /**
   * Hareketli araçlar ızgarada durmaz; her biri kendi yönündeki kutusuyla ayrıca çözülür.
   * araclar: filonun canlı listesi (bkz. AracFilosu), makineler: yerdeki helikopter ve uçak.
   */
  _aracCoz(konum, yaricap, yukseklik, kay) {
    let oldu = false;
    const it = (mx, mz, yaw, gx, gz) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), px = konum.x - mx, pz = konum.z - mz, lx = c * px - s * pz, lz = s * px + c * pz, qx = kistir(lx, -gx, gx), qz = kistir(lz, -gz, gz), ex = lx - qx, ez = lz - qz, e2 = ex * ex + ez * ez; if (e2 >= yaricap * yaricap) return; let ix = 0, iz = 0;
      if (e2 > 1e-7) { const e = Math.sqrt(e2), u = (yaricap - e) / e; ix = ex * u; iz = ez * u; } else { const a = gx - Math.abs(lx), b = gz - Math.abs(lz); if (a < b) ix = (lx < 0 ? -1 : 1) * (a + yaricap); else iz = (lz < 0 ? -1 : 1) * (b + yaricap); }
      /* yayan yürüyen asker aracın önünde kalakalmasın: en yakın köşeye doğru sıyrılsın */ if (kay) { const m = Math.min(0.05, Math.hypot(ix, iz)); if (Math.abs(ix) > Math.abs(iz)) iz += (lz < 0 ? -1 : 1) * m; else ix += (lx < 0 ? -1 : 1) * m; }
      konum.x += c * ix + s * iz; konum.z += -s * ix + c * iz; oldu = true;
    };
    for (const a of this.araclar ?? []) { const T = a.T, dx = konum.x - a.p.x, dz = konum.z - a.p.z, u = T.d / 2 + yaricap + (a.m.dorse ? 13 : 1); if (a.yok || a.nesne.visible === false && !a.m.dorse && Math.abs(dx) + Math.abs(dz) > 60 || dx * dx + dz * dz > u * u || konum.y > a.p.y + T.h - 0.15 || konum.y + yukseklik < a.p.y) continue; it(a.p.x, a.p.z, a.yaw, T.g / 2 - 0.06, T.d / 2 - 0.05); if (a.m.dorse) { const p = a.dorseYer(); it(p.x, p.z, p.yaw, p.g, p.d); } }
    return oldu;
  }
  /** Uçak, helikopter, tank kulesi: oyuncu gerçek şekline çarpar, üstüne çıkabilir. @returns üstünde durulan kot */
  makineCoz(konum, yaricap, boy = 1.75) {
    let ust = -Infinity; const bak = (kok) => { const u = kok.position, w = kok.matrixWorld.elements, dx = konum.x - w[12], dz = konum.z - w[14]; void u; if (dx * dx + dz * dz > 170) return; const K = (kok.userData.kabuk ??= new KatiKabuk(kok, { atla: (n) => n.userData.kabukDisi || n.name === 'alev' || n.visible === false && n !== kok })); K.coz(konum, yaricap, boy); if (K.ust > ust) ust = K.ust; };
    for (const n of this.makineler?.() ?? []) bak(n); for (const a of this.araclar ?? []) if (a.T.tur === 'tank' && !a.yok && a.m.kule?.visible && Math.abs(konum.x - a.p.x) + Math.abs(konum.z - a.p.z) < 14) { bak(a.m.kule); } return ust;
  }

  /** Alçak tel çit: yürüyeni durdurur, zıplayan aşar. */
  citCoz(konum, r = 0.3) {
    let G = this._citG; if (!G) { G = this._citG = new Map(); for (const k of HAFIF_CIT) { const a = Math.floor((k.min.x + k.max.x) / 12) * 4096 + Math.floor((k.min.z + k.max.z) / 12); (G.get(a) ?? G.set(a, []).get(a)).push(k); } }
    const cx = Math.floor(konum.x / 6), cz = Math.floor(konum.z / 6); let oldu = false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const k of G.get((cx + i) * 4096 + cz + j) ?? []) {
      if (k.pasif || konum.y > k.max.y - 0.62 || konum.y < k.min.y - 0.9) continue; const a = k.aciY ?? 0, c = Math.cos(a), s = Math.sin(a), px = konum.x - (k.mx ?? (k.min.x + k.max.x) / 2), pz = konum.z - (k.mz ?? (k.min.z + k.max.z) / 2), lx = c * px - s * pz, lz = s * px + c * pz, yx = k.yx ?? (k.max.x - k.min.x) / 2, yz = k.yz ?? (k.max.z - k.min.z) / 2, qx = kistir(lx, -yx, yx), qz = kistir(lz, -yz, yz), ex = lx - qx, ez = lz - qz, e = Math.hypot(ex, ez); if (e >= r) continue;
      let ix = 0, iz = 0; if (e > 1e-4) { ix = ex / e * (r - e); iz = ez / e * (r - e); } else if (yx < yz) ix = (lx < 0 ? -1 : 1) * (yx - Math.abs(lx) + r); else iz = (lz < 0 ? -1 : 1) * (yz - Math.abs(lz) + r); konum.x += c * ix + s * iz; konum.z += -s * ix + c * iz; oldu = true;
    } return oldu;
  }

  carpismaCoz(konum, yaricap = 0.42, yukseklik = 1.75, basamak = 0) {
    let degisti = !this._aracsiz && this.araclar?.length > 0 && this._aracCoz(konum, yaricap, yukseklik, basamak > 0.4 && basamak < 0.6);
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
    return this.oyuncuSiniriUygula(konum) || degisti;
  }

  /**
   * Oyuncu artık sınırın dışına çıkabilir (firar kuralı işler).
   * Yalnızca dünyanın fiziksel kenarı engeldir.
   */
  oyuncuSiniriUygula(konum) {
    const r = this.arazi.sinirYaricap, a = DUNYA.zMin + 40, b = DUNYA.zMax - 40;
    let degisti = false;
    if (konum.x < DUNYA.xMin + 40) { konum.x = DUNYA.xMin + 40; degisti = true; }
    if (konum.x > r) { konum.x = r; degisti = true; }
    if (konum.z < a) { konum.z = a; degisti = true; }
    if (konum.z > b) { konum.z = b; degisti = true; }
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
    return Math.abs(konum.x) > r || konum.z < DUNYA.zMin + 46 || konum.z > DUNYA.zMax - 46;
  }

  guncelle(dt, zaman, kameraKonumu) {
    this.cephaneNoktalari?.guncelle(dt);
    this.sihhiyePaketleri?.guncelle(dt);
    RUZGAR.uZaman.value = zaman % 3600; { const rz = this.zaman.aktifHava?.ruzgar ?? 0.3, es = this.zaman.es = esinti(zaman, rz); RUZGAR.uEsinti.value = 0.32 + rz * 1.3 * es; RUZGAR.uEgim.value = Math.max(0, rz * es - 0.22); if (kameraKonumu && this.motor) { this.savrulan ??= new Savrulan(this.motor.sahne); const m = this.motor, k = this._svI ??= m.gunes.color.clone(); k.copy(m.gunes.color).multiplyScalar(Math.min(1.1, m.gunes.intensity * 0.26)).add(_svG.copy(m.gokIsigi.color).multiplyScalar(Math.min(0.6, m.gokIsigi.intensity * 0.22))); this.savrulan.guncelle(dt, kameraKonumu, Math.min(this.arazi.yukseklik(kameraKonumu.x, kameraKonumu.z), kameraKonumu.y), rz, es, Math.min(1, ORTAM_U.uIslak.value * 1.4 + (this.zaman.aktifHava?.yagmur ?? 0) * 2), k, m.icMekan || kameraKonumu.y < -30); } }
    { const m = this.motor, k = kameraKonumu; if (m && k) { m.ruzgar = (this.zaman.aktifHava?.ruzgar ?? 0.3) * (this.zaman.es ?? 1); if ((this._icS = (this._icS ?? 0) - 1) <= 0) { this._icS = 12; m.icMekan = this.akustikKapaliMi(k.x, k.y - 1.5, k.z); m.damlaHedef = m.icMekan || k.y < -20 || ayarlar.sade ? 0 : Math.min(1, (this.zaman.aktifHava?.yagmur ?? 0) * 1.15); } const y = Math.min(this.arazi.yukseklik(k.x, k.z), k.y); m.sisTaban = m.sisTaban === undefined || Math.abs(m.sisTaban - y) > 25 ? y : m.sisTaban + (y - m.sisTaban) * Math.min(1, dt * 0.4); } }
    this.cimen.guncelle(dt, zaman, kameraKonumu); this.uzakOt?.guncelle(dt, zaman, kameraKonumu);
    if (kameraKonumu && ((this._ks = (this._ks ?? 0) + 1) & 7) === 0) { this.camur.guncelle(kameraKonumu); this.yolKenari.guncelle(kameraKonumu); } this.camur.uni.uZ.value = zaman % 900; this.camur.uni.uYagis.value += (Math.min(1, (this.zaman.aktifHava?.yagmur ?? 0) * 1.2) - this.camur.uni.uYagis.value) * Math.min(1, dt * 0.1);
    this._yolButce = 2;              // kare başına en çok iki A* araması
    this.zaman.guncelle(dt, zaman, kameraKonumu);
    /* Gökyüzü rengi kaydıkça yansımalar da güncellensin.
       Saniyede bir bakılır, gerçek üretim ancak renk belirgin
       değiştiyse yapılır. */
    /* Sığınak kapıları: açılma/kapanma ve kapalıyken engel. */
    this.yapilar.kapilariGuncelle(dt);
    const bg = this.komutaBaglami;
    this.kapilar.guncelle(dt, bg?.oyuncu ?? kameraKonumu, [bg?.dostlar ?? [], bg?.dusmanlar ?? [], bg?.siviller ?? [], bg?.sihhiye ?? []]);
    YAPI_UNI.uGece.value = this.zaman?.geceOrani ?? 0; ortamGuncelle(dt, this.zaman.aktifHava?.yagmur ?? 0, zaman, 1 - (this.zaman?.geceOrani ?? 0));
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
    if (kameraKonumu?.y < -30) { const m = this.motor; m.gunes.intensity = 0; m.gokIsigi.intensity *= 0.24; if (m.sahne.environmentIntensity !== undefined) m.sahne.environmentIntensity = 0.12; m._yeralti = true; } else if (this.motor._yeralti) { this.motor._yeralti = false; if (this.motor.sahne.environmentIntensity !== undefined) this.motor.sahne.environmentIntensity = 1; }
    this.motor.isiklariTazele?.(dt, kameraKonumu, this.zaman?.geceOrani ?? 0);
    this._ortamSayaci = (this._ortamSayaci ?? 0) + dt;
    if (this._ortamSayaci > 1.1) {
      this._ortamSayaci = 0;
      this.motor.ortamHaritasiTazele?.(this.gokyuzu?.malzeme);
    }
    this._projektorleriYonet();
    this.kasaba.guncelle(dt, this.zaman?.saat ?? null);
    this.fuzeUssu.guncelle(dt);
    this.havalimani.guncelle(dt, zaman, 0.45 + (this.zaman.aktifHava?.ruzgar ?? 0.3) * 0.6);
    this.sanayi.guncelle(dt, this.sanayi.guc); this.fabrikalar.guncelle(dt);
    this.kasraq.guncelle(dt, this.zaman.aktifHava?.ruzgar ?? 0.4, this.zaman?.geceOrani ?? 0);
    this.ulke.guncelle(dt, zaman, 0.45 + (this.zaman.aktifHava?.ruzgar ?? 0.3) * 0.6, this.zaman?.geceOrani ?? 0);
    this._bolgeleriSec(dt, kameraKonumu); Kumas.goz = kameraKonumu; this.motor.dugumler?.ufaklariGizle(this.motor.kamera, this.motor.hedef.height, (ayarlar.tost ? 9 : ayarlar.sade ? 4 : 2.2) * (this.motor.sisKat < 1 ? 3.6 : 1));      /* havadan bütün harita görünür: birkaç piksellik eşya çizilmez */
    this.pist.guncelle(dt, zaman, this._pistDurumu ?? 'park');
    this.dukkan.guncelle(dt, zaman, this.zaman.karanlikMi);
    this.karakollar.guncelle(dt, zaman, this.zaman.karanlikMi, this.alarmAcik, this.projektorGucu ?? 1);
    this.tesisler.guncelle(dt, zaman, this.zaman.karanlikMi);
    this.sinir.guncelle(dt, zaman);
    this.depo.ruzgar = this.ulke.havaRuzgar = this.zaman.aktifHava?.ruzgar ?? 0.3; this.depo.guncelle(dt, zaman);
    if (this.sizmaMalzeme) {
      this.sizmaMalzeme.opacity = 0.35 + Math.sin(zaman * 1.8) * 0.2;
    }
  }

  /** Uzak bölgeler çizilmez: araya sıradağ ve kasaba girer. */
/** Dolgunun giremeyeceği yerler: askerlerin doğduğu ve toplandığı noktalar. [x, z, yarıçap] */
  _dolguYasak() { const Y = []; for (const s of [this.ulke, this.kasaba, this.havalimani, ...this.devlet]) for (const n of Object.values(s.noktalar ?? {})) for (const v of [n].flat()) if (v?.isVector3) Y.push([v.x, v.z, 7]); return Y; }

  _bolgeleriSec(dt, k) {
    if (!k) return; this._bolgeSayac = (this._bolgeSayac ?? 0) - dt;
    /* ışınlanma, uçaktan atlama, hızlı uçuş: beklemeden seçilir ve küçük parçalar da hemen elden geçer */
    const E = (this._bolgeYer ??= new THREE.Vector3(1e6, 0, 0)), uzak = E.distanceToSquared(k) > 900; if (this._bolgeSayac > 0 && !uzak) return; if (E.distanceToSquared(k) > 3600 && this.motor.dugumler) this.motor.dugumler.acele = 8; E.copy(k); this._bolgeSayac = 0.3; if (agacSec(k)) this.motor.golge?.tazele?.(); const yuksek = k.y > 34 || this.motor.sisKat < 1, sis = this.motor.kamera.far;
    this.havalimani.nesne.visible = yuksek || k.z > 60 || k.z > 268 - sis * 0.5;
    this.kasaba.nesne.visible = yuksek || k.z > -210;
    /* Volkarya: geçitten ya da sırttan görünüyorsa çizilir; mesafe çizgisiyle bir anda belirmez */
    this.ulke.nesne.visible = yuksek || k.z < -880 || (Math.hypot(k.x, k.z + 970) < this.motor.kamera.far * 1.05 && this._gorunur(k, ULKE_GOZ));
    for (const s of this.devlet) s.nesne.visible = !s.gizli && (yuksek || (s.akgol ? k.x < -640 && k.z > -360 : s.yayla ? k.z < 60 || k.x < -120 : s.arsa ? k.x > -90 && k.z > -90 && k.z < 260 : s.kas ? k.x < -900 || k.y < -30 || (k.x < -930 + sis && this._gorunur(k, KAS_GOZ)) : s.volk ? k.z < 130 : (s.egitim ? k.x < -20 && k.z > -90 && k.z < 260 : k.z > (s === this.sanayi ? 215 : s.fabrika ? 90 : s.dolgu ? -560 : -150))));
  }

  /** Noktalardan biri görünüyor mu? [x, z, yerden yükseklik] */
  _gorunur(k, L) { const A = this.arazi; for (const [x, z, h] of L) if (A.gorur(k, x, A.kabaKot(x, z) + h, z)) return true; return false; }

  /** Kare sonu: hiçbir NPC duvardan geçmiş ya da sığınağa sızmış olamaz. */
  yuruyenleriDenetle(...gruplar) { for (const G of gruplar) if (G) for (const n of G) if (n?.konum && n.canli !== false && n.kok?.visible !== false) denetle(n); }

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
    /* sınır çizgileri artık çizilmiyor: gökten bakınca yolda parlayan kesik çizgi gibi duruyordu */
    void gorunur; this.bolgeCizgi.visible = this.sizmaCizgi.visible = false;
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
