/* ============================================================
   BORGENEKON — SERBEST MOD
   Hat, kasaba, garnizon, füze üssü ve karşı ülke tek dünyada.
   Hedef dayatılmaz; bayrak inse de oyun sürer (bkz. Isgal.js).
   ============================================================ */

import { Benlik } from './Benlik.js';
import { Kuruma } from './Kuruma.js';
import { eskiKaydiTasi } from './KayitTasi.js';
import { SigaraMolasi } from '../entities/SigaraMolasi.js';
import { Kiriklar } from '../entities/Kirik.js';
import { kapKopya } from '../weapons/Icecek.js';
import { kolSaati } from '../weapons/El.js';
import { Tablet } from '../ui/Tablet.js';
import { HizliSecim } from '../ui/HizliSecim.js';
import { HavaKalkani } from '../entities/HavaKalkani.js';
import { HavaAvi } from '../entities/HavaAvi.js';
import { Canlar } from './Canlar.js';
import { Bilinc } from './Bilinc.js';
import { UcakIzleri } from '../entities/UcakIzi.js';
import { OlcerModeli } from '../weapons/OlcerModel.js';
import { Anit } from './Anit.js';
import { Direnis } from './Direnis.js';
import { Algi } from '../entities/Algi.js';
import { yatakBul } from '../world/Esya.js';
import { Kayiplar } from './Kayiplar.js';
import { MangaAkli } from '../entities/MangaAkli.js';
import { HavaDefteri } from './HavaDefteri.js';
import { RadarSayfa } from '../ui/RadarSayfa.js';
import { ElDurbunu } from '../weapons/ElDurbunu.js';
import { SavasAlani } from './SavasAlani.js';
import { Etkilesim } from './Etkilesim.js';
import { Enkaz } from './Enkaz.js';
import { Kuvvet } from './Kuvvet.js';
import { aracStokla } from '../entities/AracModel.js';
import { Olaylar } from './Olaylar.js';
import { gundem } from '../diyalog/Gundem.js';
import { Patlama } from '../entities/Patlama.js';
import { AracFilosu } from '../entities/AracFilosu.js';
import { Yikim } from '../entities/Yikim.js';
import { ZirhliOrdu } from './ZirhliOrdu.js';
import { Sevkiyat } from './Sevkiyat.js';
import { UlkeFilosu } from '../entities/UlkeFilosu.js';
import { VOLK_PARK } from '../world/DusmanCevre.js';
import { Kasraq } from './Kasraq.js';
import { Itaat } from './Itaat.js';
import { Egitim } from './Egitim.js';
import { Mayinlar } from './Mayin.js';
import { kademe, selamlama, raporla, sizanSoz, SOGUK, EK_KONULAR } from '../diyalog/GeneralItibar.js';
import { adSor } from '../ui/AdSor.js';
import { Pilot } from '../entities/Pilot.js';
import { AgirSilahlar } from '../entities/AgirSilah.js';
import { Patlayicilar } from '../entities/Patlayici.js';
import { DusmanSihhiye } from '../entities/DusmanSihhiye.js';
import { Kule } from './Kule.js';
import { Roketatar } from '../entities/Roketatar.js';
import * as THREE from 'three';
import { bedenGeometrisi } from '../entities/Beden.js';
import { Sihhiye } from './Sihhiye.js';
import { Surunme } from './Surunme.js';
import { HILE } from '../core/HileDurumu.js';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';
import { OKSURUK } from '../weapons/Weapon.js';
import { Selamlik } from './Selamlik.js';
import { DisGorunum } from './DisGorunum.js';
import { Aziz } from './Aziz.js';
import { DusmanNukleer } from './DusmanNukleer.js';
import { Eskort } from '../entities/Eskort.js';
import { isaretliRastgele, kistir, karistir, rastgele, rastgeleTam, rastgeleSec, sureBicim, sayiBicim, bekle, $, paraYaz } from '../core/Utils.js';

import { Oyuncu } from '../entities/Player.js';
import { DalgaYoneticisi } from '../entities/Spawner.js';
import { Takvim } from '../core/Takvim.js';
import { HavaDestegi, HAVA_TURLERI } from '../entities/AirSupport.js';
import { Birlik } from '../entities/Friendly.js';
import { Halk } from '../entities/Civilian.js';
import { Sohbet, hafizaVer, hafizaYukle, degisik } from '../diyalog/Sohbet.js';
import { ESNAF, PAZARCI, TALAN_ESNAF } from '../diyalog/Esnaf.js';
import { YETKILI_YERI, yetkiliIsleri } from '../diyalog/Yetkili.js';
import { askerKisisi, hastaKisisi, adayKisisi, ADAY_KABUL, EMIR_CEVAP } from '../diyalog/Asker.js';
import { GENERAL, GIRIS, SELAMLAMA, GENERAL_RAPOR, KASA } from '../diyalog/General.js';
import { Siginma } from './Siginma.js';
import { Nukleer } from './Nukleer.js';
import { Devlet } from './Devlet.js';
import { Makam } from '../ui/Makam.js';
import { Takilmaca } from './Takilmaca.js'; import { Cevrimici } from './Cevrimici.js';
import { Koruyucu } from './Koruyucu.js';
import { SIGINAK_LAF } from '../diyalog/Siginak.js';
import { SiginakOyunu } from '../ui/SiginakOyunu.js';
import { EmirCarki } from '../ui/OrderWheel.js';
import { Canta } from '../ui/Canta.js';
import { FuzeMasasi } from '../ui/FuzeMasasi.js';
import { Fuzeler } from '../entities/Fuzeler.js';
import { SilahAtolyesi } from '../ui/Workshop.js';
import { KomutaMasasi } from '../ui/KomutaMasasi.js';
import { Karargah } from './Karargah.js';
import { UzakSavunma } from './UzakSavunma.js';
import { Senaryo } from './Senaryo.js';
import { Maresal } from './Maresal.js';
import { Isgal } from './Isgal.js';
import { AtomGorevi } from './AtomGorevi.js';
import { Gorevler } from './Gorevler.js';
import { SivilHava } from '../entities/SivilHava.js';
import { FuzeAraclari } from '../entities/FuzeAraci.js';
import { OzSavunma } from '../entities/OzSavunma.js';
import { Dokuntu } from '../core/Dokuntu.js';
import { Izmaritler } from '../entities/Izmarit.js';
import { Sanayi } from './Sanayi.js';
import { Fabrika } from './Fabrika.js';
import { Okul } from './Okul.js';
import { Itibar } from './Itibar.js';
import { AracGorevi } from './AracGorevi.js';
import { SicilKarti } from '../ui/SicilKarti.js';
import { sozSec } from '../entities/Rutbeler.js';
import { Tahliye } from '../entities/Tahliye.js';
import { ElBombalari } from '../entities/ElBombasi.js';
import { DusmanFuze } from '../entities/DusmanFuze.js';
import { AracAtis } from '../ui/AracAtis.js';
import { AracSiparis } from '../ui/AracSiparis.js';
import { AracUretim } from './AracUretim.js';
import { AracEmir } from './AracEmir.js';
import { Ictima } from './Ictima.js';
import { Ceza } from './Ceza.js';
import { GeneralCagri } from './GeneralCagri.js';
import { YabanciPazar } from './YabanciPazar.js';
import { Vilayet } from './Vilayet.js';
import { Ajanlar } from './Ajanlar.js';
import { Surgun } from './Surgun.js';
import { TusluTelefon } from '../weapons/TusluTelefon.js';
import { KagitHarita } from '../ui/KagitHarita.js';
import { Ordu } from '../entities/Ordu.js';
import { BagirCarki } from '../ui/BagirCarki.js';
import { Hareketler } from './Hareketler.js';
import { Siha } from './Siha.js';
import { VolkIha } from './VolkIha.js';
import { Tycoon } from './Tycoon.js';
import { bpKazan } from '../market/Market.js';
import { HedefIsareti } from '../ui/HedefIsareti.js';
import { Pusula } from '../ui/Pusula.js';
import { Kidemliler } from '../entities/Kidemliler.js';
import { CEVAP_SESLERI, CEVAP_METINLERI } from '../entities/Orders.js';
import { SIGINAK_LISTESI } from '../world/BunkerAlanlari.js';
import { DOLDURMA_SURESI } from '../world/AmmoCrates.js';

/* Hava desteği artık satın alınmaz: kendi kendine dolan bir
   bekleme süresi vardır. Süre dolunca G ile çağrılır. */
const HAVA_BEKLEME = 95;
/* Taarruz uçağı (U) ayrı ve daha uzun bir bekleme ister:
   helikopterden sert vurur, o yüzden daha seyrek çağrılır. */
const UCAK_BEKLEME = 115;   // 210 sn çok uzundu: bir dalga boyunca hiç dolmuyordu
import { Komutan } from '../entities/Commander.js';
import { ALETLER, Tecizhat } from '../weapons/Loadout.js';
import { Balistik } from '../weapons/Ballistics.js';
import { KovanYoneticisi } from '../weapons/Casings.js';
import { TelsizModeli } from '../weapons/RadioModel.js';
import { bolgeHasari, TAKVIYELER, SILAHLAR } from '../weapons/WeaponRegistry.js';
import { BOLGE, SIZMA_Z } from '../world/World.js';
import { DUSMAN_TURLERI } from '../entities/Enemy.js';
import { TelsizMenusu } from '../ui/Radio.js';

const PARASIZ = ['Paran yetmiyor paşam.', 'Eksik kalıyor Başkanım. Ödeneğiniz kasada bekliyor olmalı.', 'Bu kadarına yetmez.', 'Sonra gel al, ayırırım sana.'];

/** Halktan biri arada ülkenin hâlinden de söz eder. */
const gundemli = (kisi) => ({ ...kisi, olay: (c, h) => kisi.olay?.(c, h) ?? gundem(c) });
export class CepheModu {
  constructor({ motor, dunya, girdi, hud, harita, market, diyalog }) {
    this.motor = motor;
    this.dunya = dunya;
    this.girdi = girdi;
    this.hud = hud;
    this.harita = harita;
    this.market = market;
    this.diyalog = diyalog;

    this.aktif = false;
    this.duraklatildi = false;
    this.bitti = false;
    this.zaman = 0;
    this.olaylar = {};

    this._ctrlWKapatmayiEngelle = (ev) => {
      if (!this.aktif || this.bitti || !ev.ctrlKey || ev.code !== 'KeyW') return;
      ev.preventDefault();
      /* Oyun içinde Ctrl+W "çömelerek ilerle" demektir: tuş oyuna
         ulaşsın, uyarı yalnızca duraklatılmışken çıksın. */
      if (oyun.durum !== DURUM.DURAKLATILDI) return;
      this.hud.bildirim('OYUN AÇIK', 'Oyundan çıkmak için ESC menüsünü kullan', 'uyari');
    };
    this._oyunKapanirkenUyar = (ev) => {
      if (!this.aktif || this.bitti) return;
      ev.preventDefault();
      ev.returnValue = '';
    };
    window.addEventListener('keydown', this._ctrlWKapatmayiEngelle, true);
    window.addEventListener('beforeunload', this._oyunKapanirkenUyar);

    /* --- sistemler --- */
    this.oyuncu = new Oyuncu(motor, dunya, girdi);
    this.balistik = new Balistik(motor, dunya); dunya.deler = (a, b, g) => this.balistik.deler(a, b, g);
    this.dokuntu = new Dokuntu(motor.sahne); this.kovanlar = new KovanYoneticisi(motor, dunya, this.dokuntu);
    this.dalgalar = new DalgaYoneticisi(dunya, motor);
    /* Hudut takvimi: gün gün akar, her gün temas olmaz. */
    this.takvim = new Takvim();
    this.dalgalar.takvim = this.takvim;
    this.patlama = this.balistik.patlama = new Patlama(motor, dunya);
    this.havaDestegi = new HavaDestegi(motor, dunya, this.dalgalar); this.havaDestegi.patlama = this.patlama;
    /* Karşı tarafın komutanı: baskınları o planlar ve yönetir. */
    this.maresal = new Maresal(this); this.dalgalar.komutan = this.maresal; this.havaDestegi.dusmanFuzesi = (p) => this.maresal.patla(p, 9, 78); this.balistik.havaAraclari = () => this.maresal.havaAraclari;
    this.telsiz = new TelsizMenusu();
    this.telsizModeli = new TelsizModeli(motor.silahSahnesi); this.olcerModeli = new OlcerModeli(motor.silahSahnesi);
    this.tecizhat = new Tecizhat(motor, {
      birincil: oyun.silahSahip('m416') ? 'm416' : null,
      ikincil: oyun.silahSahip('glock19') ? 'glock19' : null
    });
    this.atolye = new SilahAtolyesi();
    this.canta = new Canta();
    this.hizliSecim = new HizliSecim(this);
    this.fuzeler = new Fuzeler(this); this.fuzeMasasi = new FuzeMasasi(); this.fuzeMasasi.olaylar.kapandi = () => { if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle(); }; this.fuzeler.izlemeBitti = () => $('#fuze-izle').classList.remove('acik');
    this.sivilHava = new SivilHava(this);
    /* Tank, tır, kamyon, cip: sürüş, şoför, asker taşıma. */
    this.yikim = new Yikim(this); this.filo = new AracFilosu(this); this.filo.yikim = this.yikim; this.fuzeAraclari = new FuzeAraclari(this); this.aracUretim = new AracUretim(this); this.aracEmir = new AracEmir(this); this.ictima = new Ictima(this); this.ceza = new Ceza(this); this.generalCagri = new GeneralCagri(this); this.ajanlar = new Ajanlar(this); this.vilayet = new Vilayet(this); this.yabanciPazar = new YabanciPazar(this); this.tusluTel = new TusluTelefon(this); this.kagitHarita = new KagitHarita(this); this.surgun = new Surgun(this); { const H = this.hud, gm = H.generalMesaji.bind(H); H.generalMesaji = (m, o) => { if (this.surgun?.tuslu || this.surgun?.rejim) return; return gm(m, o); }; } this.aracSiparis = new AracSiparis(); this.aracSiparis.olaylar.kapandi = () => { if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) { this.hud.goster(true); this.girdi.kilitle(); } }; this.dusmanFuze = new DusmanFuze(this); this.elBombalari = new ElBombalari(this); this.tahliye = new Tahliye(this); this.aracAtis = new AracAtis(); this.aracAtis.olaylar.kapandi = () => { if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle(); }; this.yikim.yikildi = (b) => { this.maresal?.yapiYikildi(b); this.anit?.yikildi(b); }; this.zirhli = null; this.havaDestegi.patlamaOldu = (p, R, o) => this.filo.alan(p, R, o);
    { const o = this.havaDestegi.patlamaOldu; this.havaDestegi.patlamaOldu = (p, R, q) => { o?.(p, R, q); this.canlar.alan(p, R, q); if (p.z > 120) this._halkiVur(p, R); }; }
    yatakBul.siginakta = (p) => dunya.siginaktaMi(p.x, p.y, p.z); this.canlar = new Canlar(this); this.algi = new Algi(this); this.bilinc = new Bilinc(this); this.balistik.canlilar = (p, y, m) => this.canlar.isindakiler(p, y, m);
    this.manga = new MangaAkli(this); this.savas = new SavasAlani(this); this.etkilesim = new Etkilesim(this); this.atomGorevi = new AtomGorevi(this); this.gorevler = new Gorevler(this); this.isgal = new Isgal(this); this.zirhli = new ZirhliOrdu(this); this.volkFilo = new UlkeFilosu(this.filo, { taraf: 'volk', yerler: VOLK_PARK, uretim: () => this.maresal.ayakta('vdemir') && this.maresal.ayakta('vpetrol') }); this.filo.parklar = [this.volkFilo]; this.sevkiyat = this.dalgalar.sevkiyat = new Sevkiyat(this, this.volkFilo); dunya.aracKeser = (a, b) => this.filo.arada(a, b); (this.filo.olaylar ??= {}).ganimet = (a, u) => this._aracGanimet(a, u); this.kasraq = new Kasraq(this); this.pilot = new Pilot(this); this.pilot.eskort = new Eskort(this.pilot); this.aziz = new Aziz(this); this.dusmanNukleer = new DusmanNukleer(this); this.agir = new AgirSilahlar(this); this.kule = new Kule(this); this.patlayici = new Patlayicilar(this); this.dusmanSihhiye = new DusmanSihhiye(this); this.roketatar = new Roketatar(this);
    /* Gün gece yarısı döner: ikmal ve karşı taraf ona göre işler. */
    dunya.zaman.dinle('gun', () => { if (!this.aktif || this.modAdi !== 'cephe') return; this.takvim.gunuBitir(); this.dalgalar.yeniGun(); this.ictima.gunBitti(); this.ceza.gunBitti(); this.ajanlar.gunBitti(); this.yikim.yeniGun(this.takvim.gun); });
    this.ordu = new Ordu(this);
    this.bagirCarki = new BagirCarki(this.ordu, this.motor.sahne); this.hareket = this.oyuncu.hareket = new Hareketler(this); this.disGorunum = new DisGorunum(this); this.siha = new Siha(this); this.volkIha = new VolkIha(this); this.tycoon = new Tycoon(this);
    this.komutaMasasi = new KomutaMasasi(); this.elDurbun = new ElDurbunu(this); this.havaDefteri = new HavaDefteri(this); this.radar = new RadarSayfa(this); this.tablet = new Tablet(this);
    /* Biz hattan uzaktayken birlik baskını kendi başına karşılar. */
    this.uzakSavunma = new UzakSavunma(this);
    /* Komuta sığınağı: enerji, havan, dinleme, tahkimat, kadro */
    motor.basUstuGizle = () => !!this.diyalog?.aktif;
    this.karargah = new Karargah(this); this.karargah.sahayaIsle();
    /* Kıdemli astsubaylar: kötü komutaya itiraz eder, kışkırtılırsa iş büyür. */
    this.kidemliler = new Kidemliler(this);
    /* Hikâye bölümlerinin adım adım akışı ve ekrandaki yol işareti. */
    this.senaryo = new Senaryo(this);
    this.hedefIsareti = new HedefIsareti(motor, hud.kok); this.pusula = new Pusula(this, hud.kok);
    /* Tufan, diplomasi, yönetim ve genelkurmay masası */
    this.nukleer = new Nukleer(this); this.kuruma = new Kuruma(this); this.benlik = new Benlik(this); this.devlet = new Devlet(this); this.anit = new Anit(this); this.direnis = new Direnis(this); this.takil = new Takilmaca(this); this.online = new Cevrimici(this); this.koruyucu = new Koruyucu(this); this.sihhiye = new Sihhiye(this); this.surunme = new Surunme(this); this.kalkan = new HavaKalkani(this); this.ozSavunma = new OzSavunma(this); this.sanayi = new Sanayi(this); this.fabrika = new Fabrika(this); this.okul = new Okul(this); this.sicilKarti = new SicilKarti(this); this.aracGorevi = new AracGorevi(this); this.izmaritler = new Izmaritler(this); this.havaAvi = new HavaAvi(this); this.enkaz = new Enkaz(this); this.kayip = new Kayiplar(this); this.kuvvet = new Kuvvet(this); this.olaylar = new Olaylar(this); this.itibar = new Itibar(this); this.dalgalar.olaylar.baskinCarpani = () => this.itibar.baskinCarpani(); this.makam = new Makam(this); this.siginakOyunu = new SiginakOyunu(this); this.itaat = new Itaat(this); this.mayin = new Mayinlar(this); this.egitim = new Egitim(this);
    this._telsizElde = false;
    this._havaRadyoKomutu = null;
    this._silahUyanisBekliyor = false;

    this._olaylariBagla(); this.siginma = new Siginma(this);
    this._geciciVektor = new THREE.Vector3();
    this._geciciVektor2 = new THREE.Vector3();
  }

  /* ------------------------------------------------------------ */
  _olaylariBagla() {
    /* --- oyuncu --- */
    this.oyuncu.olayHasar = ({ yon, kaynak }) => {
      if (kaynak) this.pusula?.vuruldu(kaynak.x, kaynak.z);
      this.hud.hasarAldi(yon);
    };
    this.oyuncu.olayOldu = () => this._oyuncuOldu();

    /* --- birlik: dost askerler --- */
    if (!this.birlik) {
      this.birlik = new Birlik(this.dunya, { adet: 18 });
      for (const a of this.birlik.askerler) this.dunya.isinHedefleri.push(a.kok);
      this._birlikOlaylariniBagla();
    }
    /* --- kasaba halkı --- */
    if (!this.halk && this.dunya.kasaba) {
      this.halk = new Halk(this.dunya, { sayi: 14 });
      const K = this.dunya.tesisler.kislaKapisi, k = K.clone(); k.x += 12.6; k.z += 7.2; k.y = this.dunya.yukseklik(k.x, k.z);
      this.halk.yetkilileriKur([...(this.dunya.devlet ?? []).flatMap((d) => d.yetkiliYerleri), { k: 'egitim', konum: k, yaw: -Math.PI / 2 }]);
    }
    /* --- komutan --- */
    if (!this.komutan) {
      this.komutan = new Komutan(this.dunya);
      this.dunya.kok.add(this.komutan.nesne);
      this.dunya.carpisanlar.push(...this.komutan.carpisanlar);
      /* çarpışma ızgarası sonradan eklenen kutuları da bilsin,
         yoksa komutanın içinden geçilir */
      this.dunya.carpisanlariYenile?.();
      this.dunya.yolAgi.kur();          // yürüyüş haritası yükleme ekranında hazır olsun
    }

    /* --- takvim olayları --- */
    this.dalgalar.olaylar.ateskes = () => this.hud.bildirim('KARŞI TARAF SUSTU', 'Hatta kimse görünmüyor. Bir iki gün rahat edersin.', '', 6000, 'gun');

    /* --- dalgalar --- */
    this.dalgalar.olaylar.dalgaHazirlaniyor = (dalga, sure, plan) => {
      /* Sonraki baskının ne zaman geleceği söylenmez. */
      // hava desteği hakkı kazanımı
      if (dalga >= 5 && dalga % 3 === 0) {
        this.havaSayaci = HAVA_BEKLEME;   // dalga bitti: sayaç dolsun
        this.hud.bildirim('HAVA DESTEĞİ HAKKI KAZANILDI', 'G tuşu ile çağırabilirsin', 'basari');
      }
    };
    this.dalgalar.olaylar.dalgaBasladi = (dalga, plan) => {
      this.maresal.basladi(dalga, plan); this.zirhli.basladi(dalga, plan);
      this.dunya.zaman.dalgaDegisti(dalga);
      setTimeout(() => this._oturumKaydet(), 300);
      // yüksek dalgalarda hava unsuru kendiliğinden devreye girer
      /* Hava unsuru 3. dalgadan itibaren kendiliğinden devreye
         girer; uçak da bu dalgadan sonra geçmeye başlar. */
      if (dalga >= 3) {
        const gecikme = dalga >= 14 ? 9 : 14;
        clearTimeout(this._otoHavaZaman);
        this._otoHavaZaman = setTimeout(() => {
          if (!this.aktif || this.bitti || this.havaDestegi.aktif) return;
          if (this.dalgalar.aktifDusmanlar.length < 3) return;
          const tur = dalga >= 16 ? 'ucak'
            : (dalga >= 12 ? (Math.random() < 0.55 ? 'ucak' : 'topcu')
              : (dalga >= 9 ? (Math.random() < 0.5 ? 'topcu' : 'helikopter')
                : (Math.random() < 0.45 ? 'ucak' : 'helikopter')));
          /* Erken dalgalarda hava unsuru atmosfer içindir, dalgayı
             tek başına bitirmesin: gücü dalga ile birlikte açılır. */
          const guc = Math.min(1, 0.3 + (dalga - 3) * 0.08);
          this.havaDestegi.cagir(tur, null, [], guc);
          this.hud.bildirim('HAVA UNSURU GÖREVDE', HAVA_TURLERI[tur]?.ad ?? '', 'basari');
        }, gecikme * 1000);
      }
      const tanitim = this._dalgaTanitimi(dalga, plan);
      this.hud.dalgaDuyurusu(dalga, tanitim, this.takvim.baslik);
      ses.yogunlukAyarla(0.7);
      // projektörleri yak (alarm)
      this.dunya.alarmAyarla(true);
      // BASKIN SİRENİ — sınır kapısından çalar, uzaklaştıkça kısılır
      this._sirenCal(dalga);
    };
    this.dalgalar.olaylar.dalgaBitti = (dalga) => {
      this.birlik?.baskinSicili(); this.itibar.puskurtuldu(this.dalgalar.sizan - (this._sizB ?? 0)); this._sizB = this.dalgalar.sizan;
      this._puskurtuldu(); if (this.modAdi !== 'takilmaca') { const bp = bpKazan('baskin'); if (bp) this.hud.bildirim('BORPARASI', `+${bp}, baskın püskürtüldü`, 'basari', 3200, 'bp'); }
      this.dunya.alarmAyarla(false);
      ses.yogunlukAyarla(0.2);
      // hikâye modu hedefi
      if (this.hedef?.dalga && dalga >= this.hedef.dalga) {
        this._gorevBasarili();
      }
    };

    /* --- hava desteği --- */
    this.havaDestegi.olaylar.basladi = (tur) => {
      this.hud.havaDestegiGoster(tur.ad + ' GÖREVDE', true);
      this.hud.bildirim('HAVA DESTEĞİ GELDİ', tur.aciklama, 'basari');
    };
    const pilot = (m, s = 3600) => this.hud.altyazi('ŞAHİN 07: ' + m, s);
    this.havaDestegi.olaylar.ucakKalkti = () => { pilot('Pist sıfır dokuz, kalkıştayım.'); };
    this.havaDestegi.olaylar.ucakBirakti = () => { pilot('Mühimmat bırakıldı. Üsse dönüyorum.'); };
    this.havaDestegi.olaylar.ucakIndi = () => { if (this.oyuncu.konum.z > 200) pilot('Teker koydum. Hangara geçiyorum.'); };
    this.havaDestegi.olaylar.ucakVuruldu = () => { pilot('İsabet aldım, atlıyorum!'); this.hud.bildirim('UÇAĞIMIZ DÜŞTÜ', 'Yedek uçak birkaç dakikaya hazır olur', 'tehlike', 6000, 'ucakdustu'); };
    this.havaDestegi.olaylar.vurus = (nokta, vurulanlar) => {
      this.maresal.vurus(nokta, 11, 165);
      for (const v of vurulanlar) {
        if (v.sonuc.oldurdu) this._dusmanOldu(v.dusman, 'hava', false);
      }
    };
    this.havaDestegi.olaylar.bitti = () => {
      this.hud.havaDestegiGoster('', false);
    };

    this.telsiz.olaylar.ac = () => {
      if (!this.aktif || this.bitti || oyun.durum !== DURUM.OYUN) return;
      this._telsizEldeAyarla(true);
    };
    /* Yanıma çağır: birkaç kişi doğrudan gelir, kalabalık çevrende halka olur. */
    this.telsiz.olaylar.cagir = (L) => {
      const k = this.oyuncu.konum;
      if (L.length > 4) this.ordu.emir(L, 'git', { nokta: new THREE.Vector3(k.x, 0, k.z), yon: this.oyuncu.bakis.yaw, duzen: 'halka', kosar: true });
      else for (const a of L) { this.ordu.birak(a); this.birlik.yaninaCagir(a, k); }
      this.hud.altyazi(`${L[0].ad}: Geliyorum paşam.`, 1800);
    };
    /* Telsizden hava desteği: gösterilen nokta vurulur. Dönüş: engel varsa nedeni. */
    this.telsiz.olaylar.destekDurum = (t) => {
      if (t === 'al' || t === 'htakip' || t === 'hin') return this.tahliye.durum; if (t === 'hdon') return this.tahliye.aktif ? 'hazır' : 'üste';
      const h = this.havaDestegi, kalan = t === 'heli' ? HAVA_BEKLEME - (this.havaSayaci ?? 0) : UCAK_BEKLEME - (this.ucakSayaci ?? 0);
      if (t === 'heli' ? h.aktif || h.helikopterDurum !== 'park' : !h.ucus.hazir) return t === 'ucak' && h.ucus.dustu ? 'yedeği hazırlanıyor' : 'görevde';
      return kalan > 0 ? `${Math.ceil(kalan)} sn` : 'hazır';
    };
    this.telsiz.olaylar.destek = (t, nokta) => {
      if (t === 'al') { if (this.kuvvet.yok('heli')) return false; return this.tahliye.cagir(); }
      if (t === 'htakip' || t === 'hin') return this.kuvvet.yok('heli') ? false : t === 'hin' ? this.tahliye.suraya(nokta) : this.tahliye.takipEt(); if (t === 'hdon') return this.tahliye.usseDon();
      const d = this.telsiz.olaylar.destekDurum(t); if (d !== 'hazır') return d === 'görevde' ? 'Hava unsuru şu an görevde.' : d.endsWith('sn') ? `Hazırlanıyor, ${d} sonra yeniden iste.` : 'Yedek uçak hazırlanıyor.';
      if (t === 'heli') { this.havaSayaci = 0; this.havaDestegi.cagir('helikopter', nokta, [nokta]); } else this._ucagiCagir([nokta]);
      return null;
    };
    /* --- komuta masası --- */
    this.komutaMasasi.olaylar.kapandi = () => {
      if (this.aktif && !this.bitti) this.hud.goster(true);
      if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle();
    };
    this.komutaMasasi.olaylar.kanalDegisti = (k) => {
      this.dunya.kameraKanali = k;
    };
    this.komutaMasasi.olaylar.emirYayinlandi = (emir) => {
      this.birlik?.yayinEmriVer?.(emir);
      this.hud.bildirim('TELSİZ YAYINI', emir.ad, 'basari', 3200, 'yayin');
      this.hud.altyazi?.(`« ${emir.soz} »`, 3600);
      ses.telsiz?.(true);
      setTimeout(() => ses.telsiz?.(false), 900);
      this._yayinEmri = emir;
    };

    this.atolye.olaylar.kapandi = () => {
      this.tecizhat?.aktif?.atolyeDurusu?.(false);
      if (this.aktif && !this.bitti) this.hud.goster(true);
      if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle();
    };
    this.atolye.olaylar.degisti = () => {
      this.hud.envanteriGuncelle(this.tecizhat.seritVerisi());
      /* Yeni silah örneği oluştu: duruşu ona aktar. */
      this.tecizhat?.aktif?.atolyeDurusu?.(this.atolye.acik);
    };

    this.canta.olaylar.degisti = () => this.hud.envanteriGuncelle(this.tecizhat.seritVerisi());
    this.canta.olaylar.kapandi = () => { if (this.aktif && !this.bitti) { this.hud.goster(true); if (oyun.durum === DURUM.OYUN) this.girdi.kilitle(); } };

    this.telsiz.olaylar.kapandi = () => {
      this.girdi.bubasildi.delete('Mouse0');
      this.telsizModeli.konus(false);
      if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle();
    };

    /* --- market --- */
    this.market.olaylar.kapandi = () => {
      if (this.aktif && !this.bitti) {
        oyun.durumaGec(DURUM.OYUN);
        this.girdi.kilitle();
      }
    };
    this.market.olaylar.koruyucu = this.koruyucu; this.market.olaylar.fiyatK = () => this.itibar.fiyat; this.market.olaylar.stok = (k) => this.fabrika.stok(k); this.market.olaylar.stokDus = (k) => this.fabrika.dus(k);
    this.market.olaylar.etkiUygulandi = (esya) => {
      this.hud.bildirim('SATIN ALINDI', esya.ad, 'basari');
    };
  }

  /* ------------------------------------------------------------
     Birlik olayları — şehadet, sıhhiye, tedavi, asker alımı
     ------------------------------------------------------------ */
  _birlikOlaylariniBagla() {
    const b = this.birlik;

    b.olaylar.sehitDustu = (asker) => { this.itibar?.sehit();
      /* Dinî ifade kullanılmaz. */
      this.hud.altyazi(`${asker.ad} hayatını kaybetti.`, 3200);
      ses.arayuz('hata');
      oyun.oturum.sehit = (oyun.oturum.sehit ?? 0) + 1;
      this.kidemliler?.kayipBildir(oyun.oturum.sehit ?? 0);
    };

    b.olaylar.agirYaralandi = (asker) => {
      oyun.oturum.yarali = (oyun.oturum.yarali ?? 0) + 1;
    };

    b.olaylar.takdir = () => this.ictima?.hakVar; b.olaylar.terfi = (asker, oto) => { this.ictima?.terfiOldu(oto); if (!oto) { this.itibar.terfi(); return; } this.hud.bildirim('TERFİ', `${asker.ad} artık ${asker.rutbeAdi.toLocaleLowerCase('tr-TR')}`, 'basari', 4200, 'terfi'); if (asker.konum.distanceTo(this.oyuncu.konum) < 30) this.hud.birlikSesi(asker.ad, sozSec('oto')); };
    b.olaylar.orduyaKatildi = (asker) => {
      this.ajanlar?.katildi(asker);
      oyun.oturum.alinanAsker = (oyun.oturum.alinanAsker ?? 0) + 1;
      this.hud.bildirim('ORDUYA KATILDI',
        `${asker.ad} · sınıra koşuyor`, 'basari');
      this.hud.altyazi(`${asker.ad}: Emredersiniz paşam, hatta gidiyorum!`, 2600);
      ses.arayuz('satinAlma');
    };
  }

  _dalgaTanitimi(dalga, plan) {
    const parcalar = [`${plan.adet} HEDEF`];
    if (dalga >= 10) parcalar.push('HÜCRE SORUMLUSU TESPİT EDİLDİ');
    else if (dalga >= 8) parcalar.push('KESKİN NİŞANCI UYARISI');
    else if (dalga >= 6) parcalar.push('PATLAYICI KUŞANMIŞ UNSUR VAR');
    else if (dalga >= 4) parcalar.push('AĞIR SİLAHLI UNSUR VAR');
    return parcalar.join(' · ');
  }

  /** İlk oyunda ya da menüden istenince önce acemi sahası (modes/Egitim.js). */
  _egitimBak(kayit) {
    const iste = this._egitimIste; this._egitimIste = false; if (this.modAdi !== 'cephe' || !(iste || (!kayit && !oyun.kunye.egitim && !(oyun.kunye.toplamKill > 0)))) return; const o = this.oyuncu, p = o.konum.clone(), y = o.bakis.yaw;
    this.egitim.basla(() => { o.konum.copy(p); o.hiz.set(0, 0, 0); o.bakis.yaw = y; if (this.dalgalar.dalgaDurumu === 'ara') this.dalgalar.araSuresi = Math.max(this.dalgalar.araSuresi, 70); this._oturumKaydet(true); });
  }
  dalgaAyarla(dalga) {
    this.dalgalar.temizle(); this.savas.temizle(); this.manga.sifirla(); this.havaDefteri.sifirla(); this.radar?.kapat();
    this._dalgaKomutuylaAyarlandi = true;
    try {
      this.dalgalar.baslatDalgadan(dalga, { zorla: true });
    } finally {
      this._dalgaKomutuylaAyarlandi = false;
    }
    this.dalgalarAcik = true;
  }

  /* ------------------------------------------------------------
     Başlatma
     ------------------------------------------------------------ */
  async basla({ sinematik = true, hedef = null, mod = 'cephe', bolum = null, baslik = null, dalgalarAcik = true, yataktanDogur = false, devam = false } = {}) {
    if (mod === 'takilma') this.takil.ac(); else this.takil.kapat(); if (mod === 'online') this.online.kunyeAl(); else this.online.kapat();
    this.dalgalarAcik = dalgalarAcik;
    this.aktif = true;
    this.bitti = false;
    this.sehitOldu = false;
    this.duraklatildi = false;
    this._silahUyanisBekliyor = true;
    this._havaRadyoKomutunuBitir();
    this._telsizEldeAyarla(false);
    this.zaman = 0;
    this.hedef = hedef;
    this.bolum = bolum;
    this.modAdi = mod;
    $('#uyku-perde')?.classList.remove('aktif');

    oyun.gorevBasladi(mod);
    this.hud.gorevBasligi(baslik ?? (hedef?.dalga ? `${hedef.dalga} DALGA BOYUNCA HATTI TUT` : ''));
    this.hud.temizle();

    /* Bir önceki harekâttan kalan izler temizlenir. */
    this.dunya.depo?.bayragiGeriCek?.();
    this.ordu?.durumuYukle(null); this.sevkiyat.sifirla(); this.egitim.iptal(); this.kasraq.sifirla(); this.mayin.sifirla(); this.pilot.sifirla(); this.pilot.eskort.bitir(); this.aziz.sifirla(); this.vilayet.sifirla(); this.aracUretim.sifirla(); this.aracEmir.sifirla(); this.ictima.sifirla(); this.ceza.sifirla(); this.generalCagri.sifirla(); this.ajanlar.sifirla(); this.surgun.sifirla(); this.kagitHarita.isaret = []; this.tusluTel.sifirla(); this.dusmanNukleer.sifirla(); this.agir.sifirla(); this.siha.sifirla(); this.volkIha.sifirla(); this.tycoon.sifirla(); this.kule.sifirla(); this.patlayici.sifirla(); this.kiriklar?.temizle(); this.mola?.temizle(); this.roketatar.sifirla(); this.canlar.sifirla(); this.anit.sifirla(); this.direnis.sifirla(); this.bilinc.sifirla(); this.algi.sifirla(); this.yikim.hepsiniOnar(); this.filo.sifirla(); this.zirhli.sifirla(); this.maresal.sifirla(); this.kalkan?.sifirla(); this.ozSavunma?.sifirla(); this.sanayi?.sifirla(); this.izmaritler?.temizle(); this.dokuntu.temizle(); this.havaAvi?.sifirla(); this.enkaz?.sifirla(); this.kayip?.sifirla(); this.koruyucu.sifirla(); this.sihhiye.sifirla(); this.surunme.bitir(); this.fuzeler.sifirla(); this.olaylar?.sifirla(); this.dusmanFuze.sifirla(); this.elBombalari.sifirla(); this.isgal.sifirla(); this.atomGorevi.sifirla(); this.gorevler.durumuYukle(null); this.yetkili = {}; this.dalgalar.isgalde = false;
    /* bir oyundan öbürüne hiçbir şey sızmaz: serpinti, kurumuş ağaç, cesetler, sığınaktaki halk, defter… (kayıt varsa birazdan geri yüklenir) */
    this.nukleer?.sifirla(); this.kuruma?.durumuYukle(null); this.siginma?.sifirla(); this.savas.temizle(); this.manga.sifirla(); this.havaDefteri.sifirla(); this.radar.kapat(); this.fabrika?.sifirla(); this.okul?.durumuYukle(null); this.itibar?.sifirla(); this.aracGorevi.sifirla(); this.etkilesim.sifirla(); this.olcerModeli.kosede(false); this.elDurbun.kapat(); this.balistik.temizle?.(); this.patlama.temizle(); this.patlama.ince?.temizle?.(); this.oyuncu.doz = 0; for (const s of this.birlik?.askerler ?? []) if (s._doz) s._doz = 0; for (const k of this.dunya.yapilar.siginakKapilari ?? []) k.onar?.();
    this._sonDusmanSure = 0;
    this.senaryo.durdur();
    this.dalgalar.takvim = this.takvim;
    this.takvim.durumuYukle({ gun: 1 }); if (mod === 'takilma') this.takil.hazirla();
    if (bolum?.adimlar) {
      this.senaryo.hazirla(bolum, devam);
      this.hud.gorevBasligi(bolum.ad.split('—').pop().trim());
    }

    /* Şehadetten dönüşte sığınak yatağında, diğer başlangıçlarda depoda doğ. */
    const baslangic = this.dunya.depo.baslangicNoktasi;
    const yatakReferans = this.sehitKonumu ?? baslangic;
    const yatak = yataktanDogur
      ? this.dunya.yapilar.etkilesimler
        .filter((e) => e.tur === 'yatak' && e.siginak)
        .reduce((enYakin, e) => (
          !enYakin || e.konum.distanceToSquared(yatakReferans) < enYakin.konum.distanceToSquared(yatakReferans)
            ? e
            : enYakin
        ), null)
      : null;
    this.sehitKonumu = null;
    const yatakYaw = yatak?.yaw ?? 0;
    const dogusKonumu = yatak
      ? yatak.konum.clone()
      : baslangic;
    const dogusYaw = yatak ? yatakYaw + Math.PI : 0;
    this.oyuncu.dogur(dogusKonumu, dogusYaw); if (mod === 'online') { this.online.hazirla(); this.online.yerlestir(); }
    if (yatak) {
      this.oyuncu.konum.y = this.dunya.zemin(
        yatak.konum.x, yatak.konum.y, yatak.konum.z
      );
      this.oyuncu.yerde = true;
      this._yatak = yatakBul(yatak.konum); if (this._yatak) this.oyuncu.yatagaYat(this._yatak, true); else this.oyuncu.uykuyaYat(this.oyuncu.konum.clone(), dogusYaw);
    } else if (yataktanDogur) {
      this.hud.bildirim('SIĞINAK BULUNAMADI', 'Harekât başlangıç noktasında yeniden doğuyorsun', 'uyari');
    }
    this.oyuncu.zirh = 0;
    this.oyuncu.enFazlaZirh = 0;
    this.havaSayaci = HAVA_BEKLEME * 0.55;   // göreve yarı dolu başla
    this.ucakSayaci = UCAK_BEKLEME * 0.6;    // göreve yarıdan fazla dolu başla
    this.oyuncu.olu = false;
    this.oyuncu.cokme = null;
    this.oyuncu.yatiyor = false;
    this.oyuncu.yatmaOrani = 0;
    this.oyuncu.egilmekIstiyor = false;
    this.uyuyor = false;
    this._uyuyor = false;
    this._uykuKesildi = false;
    $('#uyku-perde')?.classList.remove('aktif');
    this.tecizhat.yenidenKus();
    this.motor.silahGoster = true;
    this.oyuncu.zirhHareketCarpani = 1;
    this.tecizhat.cephaneyiTamamla();
    this.tecizhat.yenidenKus();
    this.motor.silahGoster = true;

    this.dunya.gorunurlukAyarla(true);
    this.dunya.alarmAyarla(false);

    /* Düşman havuzunu brifingin arkasında ön ısıt: ilk temasta
       model kurulumu yüzünden oluşan donma kalkıyor. */
    if (mod !== 'online') this.dalgalar.onIsit(['sizici'], 8)
      .then(() => this.dalgalar.onIsit(['kesif', 'agirSilah'], 2, true))
      .then(() => this.dalgalar.onIsit(['bombaci', 'keskinNisanci', 'piyade', 'komando', 'roketci', 'zirhli', 'subay'], 1, true))
      .catch((e) => console.error('Düşman havuzu ön ısıtılamadı:', e));

    /* İlk karede yapılınca yarım saniye donduran hazırlıklar: çanta
       simgeleri ve araçların yol haritası, ekran açılmadan. */
    try { if (!this.filo.yol.kuruldu) this.filo.yol.kur(); if (mod === 'cephe') for (let i = 0; i < 7; i++) aracStokla(); void ((1234.5).toLocaleString('tr-TR') + 'i'.toLocaleUpperCase('tr-TR'));      /* dil verisi ilk kullanımda yüklenir: savaşta değil, burada */  this.hud.envanteriGuncelle(this.tecizhat.seritVerisi()); } catch (e) { console.warn('[hazırlık]', e); }

    /* --- yarıda kalan harekât var mı? --- */
    const kayit = (mod === 'cephe') ? oyun.devamEdenOturum : null;

    if (sinematik) {
      if (!oyun.kunye.korhartuBrifingi) {
        await this._girisSinematigi();
        oyun.kunye.korhartuBrifingi = true;
        oyun.kaydet();
      } else {
        /* Kısa selam artık oyun akarken gösterilir; burada
           yalnızca işaretlenir. */
        this._kisaSelamBekliyor = !!kayit || true;
        this._kisaSelamDevam = !!kayit;
      }
      if (!this.aktif) return;   // sinematik sırasında çıkıldı
    }

    this._perdeArkasi();
    this.hud.goster(true);
    oyun.durumaGec(DURUM.OYUN);
    await this.girdi.kilitle();
    ses.muzik('cephe');
    if (yatak) await this._yataktanUyan();
    if (!this.aktif || this.bitti) {
      /* Uyanış yarıda kesildi: girdi kilidi AÇIK kalmasın, yoksa
         silah hiç kullanılamaz hâle geliyor ("tutukluk"). */
      this._silahUyanisBekliyor = false;
      return;
    }
    this.tecizhat.yenidenKus();
    this.motor.silahGoster = true;
    this.oyuncu.cokme = null;
    this.oyuncu.olu = false;
    this.oyuncu.uyku = null;
    this.oyuncu.yatiyor = false;
    this.oyuncu.yatmaOrani = 0;
    this.oyuncu.egilmekIstiyor = false;
    this.oyuncu.egilmeOrani = 0;
    if (!this.tecizhat.aktif?.hazir) await bekle(500);
    this._silahUyanisBekliyor = false;
    /* Çekme animasyonu bir sebeple ilerlemediyse silahı zorla hazır
       et: oyuncu ateş edemeyen bir silahla kalmasın. */
    this._silahiHazirEt();
    if (oyun.durum === DURUM.OYUN) this.girdi.kilitle();
    if (this.dalgalarAcik !== false) {
      if (bolum?.adimlar) this.senaryo.basla();
      else if (kayit) this._oturumUygula(kayit);
      else this.dalgalar.baslat();
      this._egitimBak(kayit);
    } else if (mod === 'online') { if (this.online.ui.acik) this.girdi.kilidiBirak(); } else this.hud.bildirim('TAKILMACA', 'Harita senin. J ile araç, savunma, hava, ışınlanma', '', 9000, 'takil');

    /* Generalin kısa selamı: oyun çoktan akıyor, oyuncu kontrolde. */
    if (this._kisaSelamBekliyor) {
      this._kisaSelamBekliyor = false;
      this._kisaBrifing(this._kisaSelamDevam);
    }
  }

  /** İlk yaklaşmada kurulacak modeller (halkın ve askerin üç uzaklık gövdesi, park etmiş araçlar) burada kurulur. */
  _perdeArkasi() {
    const son = performance.now() + 2500; this.filo.hepsiniUyut();
    for (const k of [...(this.birlik?.askerler ?? []), ...(this.halk?.siviller ?? [])]) { if (!k.gorunum || performance.now() > son) continue; for (let l = 0; l < 4; l++) bedenGeometrisi(k.gorunum, l); }
  }

  async _yataktanUyan() {
    /* sıhhiyeciler üstünü çıkarmıştır; yedekler yanında kalır */ this.koruyucu.giysi = this.koruyucu.maske = 'yok'; this.koruyucu._uygula(true);
    this.oyuncu.cokme = null; this.oyuncu.olu = false; this.uyuyor = this._uyuyor = this._uykuKesildi = false; this._telsizEldeAyarla(false); this.tecizhat.aktif?.kaldir();
    if (!this.bolum?.adimlar) this.dunya.zaman.uyu(8); await this.bilinc.uyan(undefined, this._yatak);
    if (this.aktif && !this.bitti) this.hud.birlikSesi('Sıhhiyeci', rastgeleSec(['Kendinize geldiniz paşam. Yavaş kalkın, dikişler taze.', 'Sizi sedyeyle indirdik. Bir gece uyudunuz, nabzınız düzgün.', 'Kanamayı durdurduk paşam. Kalkabilirsiniz ama koşmayın.']));
  }

  /* ------------------------------------------------------------
     Kısa brifing — ikinci ve sonraki girişler
     ------------------------------------------------------------ */
  _kisaBrifing(devam = false) {
    /* Eskiden burada tam ekran bir diyalog sahnesi açılıyor,
       oyuncu tıklayana (ya da sayaç dolana) kadar oyun duruyordu.
       Artık generalin sözü oyun akarken ekranın altında bir telsiz
       kartı olarak geçer: ne tıklama gerekir ne de bekleme. */
    const saat = this.dunya.zaman.saatMetni;
    const metin = devam
      ? rastgeleSec(['Hoş geldiniz Başkanım. Buralar bıraktığınız gibi, bir hareket yok.', 'Başkanım, hat sakin. Bir şey olursa telsizden ararım.', 'Hoş geldiniz. Çocuklar yemekten yeni kalktı, hat dolu.'])
      : 'Hoş geldiniz Başkanım. Çocuklar yerinde. Bir şey olursa telsizden ararım.';
    this.hud.generalMesaji(metin, {
      sure: 3800, baslik: 'GENERAL', alt: 'ŞİFRELİ HAT · ' + saat
    });
    return Promise.resolve();
  }

  /* ------------------------------------------------------------
     Harekât kaydı — çıkıp girince aynı yerden devam
     ------------------------------------------------------------ */
  _oturumVerisi() {
    const silahlar = {};
    for (const [no, s] of this.tecizhat.yuvalar) {
      silahlar[no] = { anahtar: s.anahtar, sarjordaki: s.sarjordaki, yedek: s.yedek };
    }
    return {
      s: 3, dunya: 2,
      yuvaDuzeni: 2,
      takvim: this.takvim.durumuVer(),
      kidemliler: this.kidemliler?.durumuVer(),
      sohbet: hafizaVer(),
      kapilar: this.dunya.yapilar.siginakKapilari?.map((k) => k.durumuVer()) ?? [],
      dalga: this.dalgalar.dalga,
      kalan: this.dalgalar.dogacakKalan,
      sahnedeki: this.dalgalar.aktifSayi,
      oldurulen: this.dalgalar.oldurulen,
      sizan: this.dalgalar.sizan,
      /* Dalganın TAM durumu: sahnedeki her düşmanın konumu,
         bakışı ve canı dâhil. Çıkıp girince dalga baştan
         başlamaz, tam kaldığı yerden sürer. */
      dalgaDurumu: this.dalgalar.durumuVer(),
      birlik: this.birlik?.durumuVer?.() ?? null, ordu: this.ordu?.durumuVer() ?? null,
      karargah: this.karargah?.durumuVer() ?? null,
      maresal: this.maresal.durumuVer(),
      kasraq: this.kasraq.durumuVer(), mayin: this.mayin.durumuVer(),
      fuzeler: this.fuzeler.durumuVer(), araclar: this.filo.kayit(), asur: this.aracGorevi.durumuVer(), hava: this.pilot.kayit(), gok: this.havaDefteri.kayit(), siha: this.siha.kayit(), viha: this.volkIha.kayit(), arsa: this.tycoon.durumuVer(), yikik: this.yikim.kayit(), zirhli: this.zirhli.kayit(),
      yetkili: this.yetkili, atom: this.atomGorevi.durumuVer(), gorev: this.gorevler.durumuVer(), isgal: this.isgal.durumuVer(), siginma: this.siginma.durumuVer(), nukleer: this.nukleer.durumuVer(), aziz: this.aziz.durumuVer(), vilayet: this.vilayet.durumuVer(), uretim: this.aracUretim.durumuVer(), ictima: this.ictima.durumuVer(), ceza: this.ceza.durumuVer(), ajan: this.ajanlar.durumuVer(), surgun: this.surgun.durumuVer(), dnuk: this.dusmanNukleer.durumuVer(), kuru: this.kuruma.durumuVer(), kalkan: this.kalkan.durumuVer(), ozs: this.ozSavunma.durumuVer(), san: this.sanayi.durumuVer(), fab: this.fabrika.durumuVer(), okl: this.okul.durumuVer(), itb: this.itibar.durumuVer(), dok: this.dokuntu.durumuVer(), enkaz: this.enkaz.durumuVer(), kayip: this.kayip.durumuVer(), kuvvet: this.kuvvet.durumuVer(), olaylar: this.olaylar.durumuVer(), koru: this.koruyucu.durumuVer(), olk: this.olcerModeli.kose ? 1 : 0, devlet: this.devlet.durumuVer(), anit: this.anit.durumuVer(), direnis: this.direnis.durumuVer(),
      oyuncu: {
        x: this.oyuncu.konum.x, y: this.pilot.binili || this.oyuncu.parasut ? this.dunya.yukseklik(this.oyuncu.konum.x, this.oyuncu.konum.z) : this.oyuncu.konum.y, z: this.oyuncu.konum.z,
        yaw: this.oyuncu.bakis.yaw, pitch: this.oyuncu.bakis.pitch,
        can: this.oyuncu.can, zirh: this.oyuncu.zirh,
        enFazlaZirh: this.oyuncu.enFazlaZirh,
        havaSayaci: this.havaSayaci ?? 0,
        ucakSayaci: this.ucakSayaci ?? 0
      },
      aktifYuva: this.tecizhat.aktifYuva,
      silahlar,
      canta: this.tecizhat.cantaVerisi(),
      zaman: this.dunya.zaman.kayitVerisi?.() ?? null,
      oturum: { ...oyun.oturum },
      damga: Date.now()
    };
  }

  _oturumKaydet(hemen = false) {
    if (this.egitim?.etkin) return;
    if (!this.aktif || this.bitti || this.modAdi !== 'cephe') return;
    if (this.dalgalarAcik === false) return;
    oyun.oturumKaydet(this._oturumVerisi(), hemen);
  }

  _oturumUygula(k) {
    try {
      eskiKaydiTasi(k);
      const eskiYuvaDuzeni = k.yuvaDuzeni !== 2
        || k.silahlar?.['4']?.anahtar === 'bicak';
      // dalga: tam durum varsa onu yükle, yoksa eski usul dalgadan başla
      const tamDurum = k.dalgaDurumu && this.dalgalar.durumuYukle(k.dalgaDurumu);
      if (!tamDurum) {
        this.dalgalar.baslatDalgadan(k.dalga ?? 1, {
          oldurulen: k.oldurulen ?? 0, sizan: k.sizan ?? 0, kalan: k.kalan ?? null
        });
      }
      // takvim ve sığınak kapıları
      const gece = k.olum ? this.takvim.gun - 1 : 0; this.takvim.durumuYukle(k.takvim); this.takvim.gun += gece;
      this.kidemliler?.durumuYukle(k.kidemliler);
      hafizaYukle(k.sohbet);
      if (Array.isArray(k.kapilar)) {
        const kp = this.dunya.yapilar.siginakKapilari ?? [];
        for (const d of k.kapilar) {
          const hedef = kp.find((x) => x.no === d.no);
          hedef?.durumuYukle(d);
        }
        this.dunya._carpisanlariTazele?.();
      }
      // dost birlik: asker konumları, emirleri ve durumları
      if (k.birlik) this.birlik?.durumuYukle?.(k.birlik); this.ordu?.durumuYukle(k.ordu);
      this.karargah?.durumuYukle(k.karargah);
      /* kaldırılan büyük şehirlerde kalmış kayıtlar: oyuncu üsse, araçlar park yerine döner */
      const icerde = (x, z) => x < 306 && x > -1544 && z > -1520 && z < 528; if (k.araclar?.a) k.araclar.a = k.araclar.a.filter((v) => icerde(v[2], v[3])); if (k.hava?.k && !icerde(k.hava.k[0], k.hava.k[2])) k.hava.k = null;
      this.maresal.durumuYukle(k.maresal); this.kasraq.durumuYukle(k.kasraq); this.mayin.durumuYukle(k.mayin); this.fuzeler.durumuYukle(k.fuzeler); this.filo.durumuYukle(k.araclar); this.aracUretim.durumuYukle(k.uretim); this.yikim.durumuYukle(k.yikik); this.zirhli.durumuYukle(k.zirhli); this.pilot.durumuYukle(k.hava); this.havaDefteri.durumuYukle(k.gok); this.siha.durumuYukle(k.siha); this.volkIha.durumuYukle(k.viha); this.tycoon.durumuYukle(k.arsa);
      if (k.olum) this._hattiToparla();
      // oyuncu
      const o = k.olum ? {} : k.oyuncu ?? {};      // vurulduysa sığınakta uyanır, dünya olduğu gibi sürer
      if (Number.isFinite(o.x) && icerde(o.x, o.z)) {
        this.oyuncu.konum.set(o.x, o.y, o.z);
        this.oyuncu.bakis.yaw = o.yaw ?? 0;
        this.oyuncu.bakis.pitch = o.pitch ?? 0;
      }
      if (Number.isFinite(o.can)) this.oyuncu.can = o.can;
      this.oyuncu.enFazlaZirh = o.enFazlaZirh ?? 0;
      this.oyuncu.zirh = o.zirh ?? 0;
      this.havaSayaci = o.havaSayaci ?? 0;
      this.ucakSayaci = o.ucakSayaci ?? 0;
      // silahlar
      if (k.silahlar) {
        const S = {}, cevir = (n) => (!eskiYuvaDuzeni ? n : n === 3 ? 4 : n === 4 ? 3 : n);
        for (const [no, v] of Object.entries(k.silahlar)) S[cevir(Number(no))] = v;
        this.tecizhat.kayittan(S, k.canta, cevir(k.aktifYuva ?? 2));
      }
      this.atomGorevi.durumuYukle(k.atom); this.gorevler.durumuYukle(k.gorev); this.yetkili = { ...(k.yetkili ?? {}) }; this.isgal.durumuYukle(k.isgal); this.siginma.durumuYukle(k.siginma); this.nukleer.durumuYukle(k.nukleer); this.aziz.durumuYukle(k.aziz); this.vilayet.durumuYukle(k.vilayet); this.ictima.durumuYukle(k.ictima); this.ceza.durumuYukle(k.ceza); this.ajanlar.durumuYukle(k.ajan); this._surgunKaydi = k.surgun; this.dusmanNukleer.durumuYukle(k.dnuk); this.kuruma.durumuYukle(k.kuru); this.kalkan.durumuYukle(k.kalkan); this.ozSavunma.durumuYukle(k.ozs); this.sanayi.durumuYukle(k.san); this.fabrika.durumuYukle(k.fab); this.okul.durumuYukle(k.okl); this.itibar.durumuYukle(k.itb); this.aracGorevi.durumuYukle(k.asur); this.dokuntu.durumuYukle(k.dok); this.enkaz.durumuYukle(k.enkaz); this.kayip.durumuYukle(k.kayip); this.kuvvet.durumuYukle(k.kuvvet); this.olaylar.durumuYukle(k.olaylar); this.koruyucu.durumuYukle(k.koru, k.tulum ?? 0); this.olcerModeli.kosede(!!k.olk); this.devlet.durumuYukle(k.devlet); this.direnis.durumuYukle(k.direnis); this.anit.durumuYukle(k.anit); if (gece) this.dalgalar.yeniGun();
      // saat / hava
      if (k.zaman && !k.olum) this.dunya.zaman.kayittanYukle?.(k.zaman);
      this.surgun.durumuYukle(k.surgun);
      // oturum istatistikleri
      if (k.oturum) Object.assign(oyun.oturum, k.oturum);

      const sahnede = this.dalgalar.aktifSayi;
      this.hud.bildirim(k.olum ? 'SIĞINAKTA UYANDIN' : 'KALDIĞIN YERDEN',
        k.olum ? (sahnede > 0 ? `Askerlerin hattı tuttu, karşıda ${sahnede} düşman kaldı` : 'Sıhhiyeciler seni hattan taşıdı') : sahnede > 0 ? `Hatta hâlâ ${sahnede} düşman var` : `${this.takvim.baslik} · hat sakin`, 'basari');
    } catch (e) {
      console.warn('Oturum geri yüklenemedi', e);
      this.dalgalar.baslat();
    }
  }

  /* ------------------------------------------------------------
     Giriş sineması — general brifingi
     ------------------------------------------------------------ */
  async _girisSinematigi() {
    const d = this.diyalog;
    this.hud.goster(false);
    oyun.durumaGec(DURUM.SINEMATIK);
    this.girdi.kilidiBirak();
    ses.muzik('gerilim');

    /* brifing çizim değil, çadırın içinde generalin karşısında geçer */
    const o = this.oyuncu, eski = o.konum.clone(), k = this.komutan?.konum; if (k) { o.konum.set(k.x + 0.25, k.y, k.z - 2.7); this._sohbetBasla(this.komutan.asker); this._brifing = true; }
    d.ac({ yer: 'Korhartu, karargâh çadırı · 06:12', portre: 'yuz' });
    const g = new Sohbet(d, GENERAL, this._sohbetBaglami(), (e) => this._sohbetEtkisi(e));
    g.oto = true;
    try { await g.oyna(GIRIS); } catch (e) { console.warn('Brifing yarıda kaldı', e); }
    this._brifing = false; if (k) { this._sohbetBitir(this.komutan.asker); o.konum.copy(eski); }
    this._sinematikBitir();
  }

  _sinematikBitir() {
    this.diyalog.kapat();
    this.hud.goster(true);
  }

  /* ------------------------------------------------------------
     Girdi
     ------------------------------------------------------------ */
  _girdiIsle(dt) {
    const g = this.girdi;
    /* Füze izlenirken asker yerinde durur; tek tuş görüntüden çıkarır. */
    if (this._fuzeIzle) { $('#fuze-izle').classList.add('acik'); if (this.nukleer.kam && ['Space', 'Escape', 'Enter'].some((t) => g.bubasildi.has(t))) { this.nukleer.izlemeBitir(); return; } if (!g.bubasildi.has('Escape') && this.fuzeler.elleGirdi(g.fare.dx, g.fare.dy, g)) { g.fare.dx = g.fare.dy = 0; return; } g.fare.dx = g.fare.dy = 0; if (this.nukleer.kam) return; if (['Space', 'Escape', 'Mouse0', 'Enter'].some((t) => g.bubasildi.has(t))) this.fuzeler.izlemeBitir(); return; }
    if (g.sustur) return;
    const silah = this.tecizhat.aktif;
    this._silahInceleTimer = Math.max(0, (this._silahInceleTimer ?? 0) - dt);
    $('#silah-inceleme').classList.toggle('aktif', this._silahInceleTimer > 0);

    if (this.tusluTel?.acik && !this.duraklatildi && oyun.durum === DURUM.OYUN && !this.uyuyor) { this.tusluTel.girdi(g); return; }
    /* --- duraklatma --- */
    if (g.bubasildi.has('Escape')) {
      if (this.hizliSecim.acik) { this.hizliSecim.kapat(); return; }
      if (this.siginakOyunu.acik) { this.siginakOyunu.kapat(); return; }
      if (this.radar.acik) { this.radar.kapat(); return; } if (this.makam.acik) { this.makam.kapat(); return; } if (this.siha.menuAcik) { this.siha.menuKapat(); return; }
      if (this.komutaMasasi?.acik) { this.komutaMasasi.kapat(); return; }
      if (this.atolye?.acik) { this.atolye.geri(); return; }
      if (this.canta.acik) { this.canta.kapat(); return; }
      if (this.fuzeMasasi.acik) { this.fuzeMasasi.kapat(); return; } if (this.aracAtis.acik) { this.aracAtis.kapat(); return; } if (this.aracSiparis.acik) { this.aracSiparis.kapat(); return; }
      if (this._isaretKipi) { this._isaretKipiniBitir(true); return; }
      if (this.aracGorevi.kip) { this.aracGorevi.kipBitir(); ses.arayuz('geri'); return; }
      if (this.bagirCarki.acik) { this.bagirCarki.kapat(false); return; }
      if (this.telsiz.acik) { this.telsiz.kapat(); return; }
      if (this._havaKomuta) {
        this._havaKomutunuBitir(false);
        return;
      }
      if (this._havaRadyoKomutu) {
        this._havaRadyoKomutunuBitir();
        return;
      }
      if (this.market.acik) { this.market.kapat(); return; }
      if (this.harita.buyukAcik) {
        this.harita.buyukKapat();
        return;
      }
      this.olaylar.duraklat?.();
      return;
    }

    if (this.duraklatildi || oyun.durum !== DURUM.OYUN) return;
    if (this.uyuyor) return;
    if (this.kagitHarita?.acik) return;

    if (this.telsiz.acik) return;
    if (this.emirCarki?.acik) return;
    if (this.atolye?.acik) {
      /* Y ile aç-kapa: tuş yalnızca BURADA işlenir. */
      if (g.eylemBasildi('silahBirak')) this.atolye.kapat();
      return;
    }
    if (this.siginakOyunu.acik) { this.siginakOyunu.girdi(g); return; }
    if (this.fuzeMasasi.acik || this.aracAtis.acik || this.aracSiparis.acik || this.radar.acik || this.makam.acik || this.siha.menuAcik) return;
    if (g.eylemBasildi('makam') && this.surgun?.tuslu) { this.hud.altyazi('Tablet karargâhta, masanın üstünde kaldı.', 2200); return; }
    if (g.eylemBasildi('makam') && !this.harita.buyukAcik && !this.bagirCarki.acik) { this.makam.ac(); return; }
    if (this.canta.acik) { if (g.eylemBasildi('canta')) this.canta.kapat(); return; }
    if (this.komutaMasasi?.acik) {
      if (g.eylemBasildi('etkilesim') || g.bubasildi.has('Escape')) {
        this.komutaMasasi.kapat();
      }
      return;
    }

    if (this.hizliSecim.acik) { this.hizliSecim.girdi(g); return; }
    if (this.ceza?.bekleyen && this._etkilesimEylem?.tur === 'infaz' && g.bubasildi.has('KeyC')) { g.bubasildi.delete('KeyC'); this.ceza.affet(); return; }
    if (g.bubasildi.has('Mouse2') && this._etkilesimEylem?.tur !== 'aday' && this.ceza?.sagTik()) { g.bubasildi.delete('Mouse2'); g.fareBasili.delete(2); return; }
    if (this._etkilesimEylem?.tur === 'aday' && g.bubasildi.has('Mouse2')) { g.bubasildi.delete('Mouse2'); g.fareBasili.delete(2); this._adayiHattaYolla(this._etkilesimEylem.asker); return; }
    /* --- nokta işaretleme kipi: yalnızca sol tık ve ESC işler --- */
    if (this.aracGorevi.kip) { if (g.bubasildi.has('Mouse2') || g.bubasildi.has('Mouse0')) { this.aracGorevi.kipOnay(); if (!this.aracGorevi.kip) this._tabYut = true; } return; }
    if (this._isaretKipi) {
      if (g.bubasildi.has('Mouse0')) this._isaretiOnayla();
      return;
    }

    /* --- Tab: yakındaki askerlere bağır --- */
    if (this._tabYut) { if (g.eylem('gorevListesi') || g.fareBasili.has(0)) return; this._tabYut = false; }
    if (g.eylem('gorevListesi') && this.birlik && !this._havaKomuta && !this._havaRadyoKomutu && !this.harita.buyukAcik) {
      if (!this.bagirCarki.acik && g.eylemBasildi('gorevListesi')) this.bagirCarki.ac();
      if (this.bagirCarki.acik) { if (g.bubasildi.has('Mouse2')) this.bagirCarki.kapat(false); else if (g.bubasildi.has('Mouse0') && this.bagirCarki.sec >= 0) { this.bagirCarki.kapat(true, true); this._tabYut = true; return; } else { this.bagirCarki.isle(dt, g); return; } }
    } else if (this.bagirCarki.acik) { this.bagirCarki.kapat(true); return; }

    if (g.eylemBasildi('disGorunum') && !this.online?.acik && !this.filo.binili && !this.pilot.binili && !this.agir.basinda) { this.disGorunum.degistir(); return; }
    if (this.hareket.girdiCark(g)) return; if (this.hareket.saat.girdi(g)) return; if (this.hareket.mod === 'bagdas' && this.hareket.dis && (g.bubasildi.has('Mouse0') || g.bubasildi.has('Mouse2'))) { this.hareket.sec('kamera'); return; }
    if (g.eylemBasildi('maske') && !this.harita.buyukAcik && !this.pilot.binili) { this.koruyucu.maskeTus(); return; }
    if (this.oyuncu.ozel) { this.oyuncu.ozel.girdi?.(g); return; }
    if (this.filo.binili && !this.harita.buyukAcik) { this.filo.girdi(g); if (this.filo.sigara) this._sigaraIsle(dt, g); return; }
    if (this.pilot.binili && !this.harita.buyukAcik && this.pilot.girdi(g) !== 'serbest') return;
    if (this._etkilesimEylem?.arka && g.bubasildi.has('KeyG')) { const e = this._etkilesimEylem, kl = this.kuvvet.ucusTuru(e.tip); if (!(kl && e.tip === 'heli' && this.kuvvet.yok(kl))) { if (e.tip === 'yolcu' || e.tip === 'konuk') this.pilot.bin(e.tip, e.kaynak); else this.pilot.arkayaBin(); } return; }
    if (this.agir.basinda && !this.harita.buyukAcik) { this.agir.girdi(g); return; }
    if (this._havaRadyoKomutu || this._silahUyanisBekliyor) return;
    if (this.surgun?.tuslu) {
      if (g.eylemBasildi('telsiz')) { if (this.surgun.hal === 'esir') { this.hud.altyazi('Üstünde sigaradan başka bir şey yok.', 2200); return; } this._telsizEldeAyarla('tuslu'); this.tusluTel.ac(); return; }
      if (g.eylemBasildi('harita')) { if (this.surgun.hal === 'esir') { this.hud.altyazi('Harita yok. Duvarda çizikler var.', 2200); return; } this.kagitHarita.ac(); return; }
      if (g.bubasildi.has(ayarlar.al('havaDestegi')) || g.bubasildi.has(ayarlar.al('ucakDestegi') ?? 'KeyU') || g.eylemBasildi('sihhiyeCagir')) { this.hud.altyazi('Telsizin yok. Kimse seni duymaz.', 2200); return; }
    }
    if (this._havaDestegiGirdisi(dt, g)) return;
    if (this._ucakGirdisi(g)) return;
    if (g.eylemBasildi('sihhiyeCagir')) { this._sihhiyeCagir(); return; }
    this._aletAl();
    if (g.eylemBasildi('elDurbun')) { this._aletTus('durbun'); return; } if (this.elDurbun.girdi(g)) return;
    if (g.eylemBasildi('olcer')) { this._aletTus('olcer'); if (this._telsizElde === 'olcer' && !this._olcerIpucu) { this._olcerIpucu = true; this.hud.altyazi('N: göstergeyi ekranın köşesine sabitle', 3200); } return; }
    if (g.eylemBasildi('olcerKose') && (this._telsizElde === 'olcer' || this.olcerModeli.kose)) { this.olcerModeli.kosede(!this.olcerModeli.kose); ses.arayuz('sec'); return; }
    if (g.eylemBasildi('telsiz')) {
      this._telsizEldeAyarla(true);
      return;
    }
    if (this._telsizElde === true && g.bubasildi.has('Mouse0')) {
      this.telsizModeli.konus(true);
      this.telsiz.ac(this.ordu);
      this.girdi.kilidiBirak();
      return;
    }

    /* --- harita --- */
    if (g.eylemBasildi('harita')) {
      const acik = this.harita.buyukDegistir();
      if (acik) this.girdi.kilidiBirak();
      return;
    }
    if (this.harita.buyukAcik) return;
    /* --- çanta --- */
    if (g.eylemBasildi('canta')) { if (this._telsizElde) this._telsizEldeAyarla(false); if (this.canta.ac(this)) { this.hud.goster(false); this.girdi.kilidiBirak(); } return; }

    /* --- envanter geçişleri --- */
    if (this._telsizElde) {
      const silahSecildi = ['yuva1', 'yuva2', 'yuva3', 'yuva4', 'yuva5']
        .some((eylem) => g.eylemBasildi(eylem));
      /* dürbün ve ölçer elindeyken tekerlek de silaha döndürür */ const cevir = !silahSecildi && this._telsizElde !== true && g.fare.tekerlek !== 0;
      if (!silahSecildi && !cevir) return;
      this._telsizEldeAyarla(false); if (cevir && !this.tecizhat.aktif?.alet) { g.fare.tekerlek = 0; return; }
    }
    for (const [eylem, yuva] of [['yuva1', 1], ['yuva2', 2], ['yuva3', 3], ['yuva4', 4], ['yuva5', 5]]) {
      if (g.eylemBasildi(eylem)) this.tecizhat.gec(yuva);
    }
    if (g.fare.tekerlek !== 0) {
      /* Nişan alırken tekerlek silah DEĞİŞTİRMEZ, dürbün
         büyütmesini ayarlar. */
      if (silah?.durbunZoomYapabilir?.() && ayarlar.al('durbunTekerlek') !== false) {
        const yeni = silah.durbunZoomDegistir(g.fare.tekerlek > 0 ? 1 : -1);
        this.hud.bildirim('BÜYÜTME ' + yeni.toFixed(1) + 'x', '', '', 900, 'zoom');
      } else {
        if (!this.etkilesim?.cevir(g.fare.tekerlek > 0 ? 1 : -1)) this.tecizhat.kaydir(g.fare.tekerlek > 0 ? 1 : -1);
      }
    }

    /* --- hızlı bıçak --- */
    if (g.eylemBasildi('bombaHizli') && !this.filo.binili && !this.pilot.binili && !this.oyuncu.ozel && !this.agir.basinda && !this._telsizElde) this.patlayici.hizli(ayarlar.al('bombaHizli'));
    if (g.eylemBasildi('bicakHizli')) {
      this.tecizhat.hizliBicak(this.oyuncu.silahBaglami(this.zaman, this._baglamEk()));
    }

    /* --- şarjör / mod / denetleme --- */
    if (g.eylemBasildi('sarjorDegistir')) {
      if (!silah.sarjorDegistir() && !silah.tanim.sarjorsuz && silah.tanim.tur !== 'kullanilir') {
        if (!silah.yedekVar) this.hud.bildirim('CEPHANE YOK', 'Markete uğra', 'uyari');
      }
    }
    if (g.eylemBasildi('atesModu')) {
      const yeni = silah.atisModuDegistir();
      if (yeni) this.hud.bildirim('ATIŞ MODU', yeni);
    }
    /* --- Y: silah atölyesi --- */
    if (g.eylemBasildi('silahBirak')) {
      if (this.atolye?.ac(silah, this.tecizhat)) {
        silah.atolyeDurusu(true);
        this.hud.goster(false);
        this.girdi.kilidiBirak();
      } else {
        /* Atölyesi olmayan şeyler (bıçak, el, sigara): sadece incele */
        silah.denetle();
        this._silahInceleGoster(silah);
      }
      return;
    }

    /* --- etkileşim: market, yatak, sığınak --- */
    /* ---- cephane sandığı: F BASILI TUT ---- */
    const sandik = this._etkilesimEylem?.tur === 'cephane' ? this._etkilesimEylem : null;
    if (sandik && sandik.dolu && g.kodBasili(ayarlar.al('etkilesim'))) {
      this._cephaneDolduruyor = (this._cephaneDolduruyor ?? 0) + dt;
      if (this._cephaneDolduruyor >= DOLDURMA_SURESI) {
        /* çubuk burada kapanır: sayaç sıfırlandıktan sonra bir kez daha çizilince ekranda kalıyordu */
        this._cephaneDolduruyor = 0; this.hud.ilerlemeGizle?.();
        this._cephaneAl(sandik); return;
      }
      this.hud.ilerlemeGoster?.('CEPHANE ALINIYOR',
        this._cephaneDolduruyor / DOLDURMA_SURESI);
      return;
    }
    if (this._cephaneDolduruyor) {
      this._cephaneDolduruyor = 0;
      this.hud.ilerlemeGizle?.();
    }

    if (this._etkilesimEylem && g.eylemBasildi('etkilesim')) {
      if (this._etkilesimEylem.tur === 'cephane') return;   // basılı tutularak alınır
      this._etkilesimUygula(this._etkilesimEylem);
      return;
    }
    if (g.eylemBasildi('bicakCevir') && silah.anahtar === 'bicak') {
      silah.denetle();
    }

    /* --- ÇAY / KAHVE: sağ tık basılı tutarak yudumla --- */
    if (silah?.tanim?.sinif === 'icecek') {
      if (this.koruyucu.agizKapali(g.bubasildi.has('Mouse2') || g.bubasildi.has('Mouse0'))) return;
      const bg = this.oyuncu.silahBaglami(this.zaman, {
        ...this._baglamEk(),
        nisanBasili: g.fareTusu(2),
        atesBasili: g.fareTusu(0),
        zaman: this.zaman
      });
      const olay = silah.icecekGuncelle(dt, bg);
      if (olay && ['firlat', 'tabak', 'atildi'].includes(olay.tur)) this._bardakOlayi(silah, olay);
      else if (olay) {
        this.oyuncu.canVer?.(olay.can);
        const t = silah.tanim;
        /* çay sakinleştirir, kahve uyanık tutar */
        if (t.sakinlik) this.oyuncu.sakinlikVer?.(t.sakinlik); if (t.alkol) this.yabanciPazar?.sarhos(t.alkol);
        ses.arayuz('bildirim');
        if (olay.tur === 'bitti') {
          this.hud.bildirim(t.ad + ' BİTTİ',
            olay.kalan > 0 ? `${olay.kalan} tane daha var` : t.alkol ? 'Yenisi Drenova\'da satılır' : 'Yenisini çay ocağından al',
            '', 2200, 'icecek');
          this.hud.envanteriGuncelle(this.tecizhat.seritVerisi());
        } else {
          this.hud.bildirim('YUDUM', `+${olay.can} can · ${olay.kalanYudum} yudum kaldı`,
            'basari', 1400, 'icecek');
        }
      }
      return;
    }

    /* --- molotof, dinamit, C4 --- */
    if (silah?.anahtar === 'mayin' || silah?.anahtar === 'mayinp') { this.mayin.girdi(silah, g); return; }
    if (silah?.model?.patlayici) { silah.tutulsun = silah.anahtar === 'c4' && this.patlayici.kurulu > 0; this.patlayici.girdi(silah, g, dt); return; }
    if (this.patlayici.iz.visible) this.patlayici.iz.visible = false;

    /* --- SIHHİYE PAKETİ: sağ tık basılı tutarak sar --- */
    if (silah?.anahtar === 'sargi') {
      const baglamR = this.oyuncu.silahBaglami(this.zaman, {
        ...this._baglamEk(),
        nisanBasili: g.fareTusu(2),
        can: this.oyuncu.can,
        enFazlaCan: this.oyuncu.enFazlaCan
      });
      const olay = silah.sargiGuncelle(dt, baglamR);
      if (olay?.tur === 'sarildi') {
        this.oyuncu.canVer?.(olay.can);
        ses.arayuz('bildirim');
        this.hud.bildirim('YARA SARILDI', `+${olay.can} can · ${olay.kalan} paket kaldı`, 'basari');
        this.hud.envanteriGuncelle(this.tecizhat.seritVerisi());
      } else if (olay?.tur === 'yarida' && olay.sebep === 'kosu') {
        this.hud.bildirim('SARGI YARIDA KALDI', 'Koşarken yara sarılmaz', 'uyari', 2000, 'sargi');
      }
      this.hud.sargiBari?.(silah.sargiDurum);
      return;
    }

    /* --- ZARLEMENT: silah değil, sigara --- */
    if (silah?.model?.sigara) { this._sigaraIsle(dt, g); return; }

    /* --- nişan alma --- */
    const nisanTutma = ayarlar.al('nisanTutma');
    if (nisanTutma) {
      silah.nisanda = g.fareTusu(2);
    } else if (g.bubasildi.has('Mouse2')) {
      silah.nisanda = !silah.nisanda;
    }

    /* --- ateş --- */
    const baglam = this.oyuncu.silahBaglami(this.zaman, this._baglamEk());
    if (g.bubasildi.has('Mouse0')) silah.tetikBasildi(baglam);
    else if (g.fareTusu(0)) silah.tetikTutuluyor(baglam);
    if (g.bubirakildi.has('Mouse0')) silah.tetikBirakildi();
  }

  /* ------------------------------------------------------------
     Sigara olayları
     ------------------------------------------------------------ */
  /** Bardak fırladı, tabak düştü, eller indi. */
  _bardakOlayi(silah, olay) {
    const k = this.motor.kamera, V3 = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(k.quaternion), K = (this.kiriklar ??= new Kiriklar(this)), tur = silah.anahtar;
    if (olay.tur === 'firlat') { K.at(tur, kapKopya(silah, false), k.position.clone().add(V3(0.10, -0.02, -0.46)), V3(isaretliRastgele(0.25), 2.1, -13.5).addScaledVector(this.oyuncu.hiz, 0.8), olay.dolu); ses.paket?.('cek'); this.oyuncu.sarsintiEkle?.(0.05); }
    else if (olay.tur === 'tabak') K.tabak(tur, kapKopya(silah, true), k.position.clone().add(V3(-0.02, -0.16, -0.36)), V3(-0.25, -0.2, -0.45).addScaledVector(this.oyuncu.hiz, 0.7));
    else { this.hud.envanteriGuncelle(this.tecizhat.seritVerisi()); if (olay.kalan <= 0) { this.hud.bildirim(silah.tanim.ad + ' BİTTİ', 'Yenisini çay ocağından al', '', 2200, 'icecek'); } }
  }
  /** Ayakta da direksiyonda da aynı sigara. */
  _sigaraIsle(dt, g) {
    const silah = this.tecizhat.aktif; if (!silah?.model?.sigara) { this.filo.sigaraBitir(); return; } if (this.koruyucu.agizKapali(g.bubasildi.has('Mouse2') || g.bubasildi.has('Mouse0'))) return;
    const olay = silah.sigaraGuncelle(dt, this.oyuncu.silahBaglami(this.zaman, { ...this._baglamEk(), girdi: g, atesBasili: g.fareTusu(0), nisanBasili: g.fareTusu(2), atesTetik: g.bubasildi.has('Mouse0') })); if (olay) this._sigaraOlayi(olay);
  }
  _sigaraOlayi(olay) {
    const o = this.oyuncu;
    switch (olay.tur) {
      case 'dalCikti':
        ses.arayuz('tik');
        this.hud.bildirim('ZARLEMENT', `Pakette ${olay.kalan} dal kaldı`, '');
        break;
      case 'yandi':
        this._dumanUfle(0.3);                       // ilk nefes
        break;
      case 'duman':
        this._dumanUfle(olay.guc);
        break;
      case 'bogulma': {
        /* fazla kaçtı: göz kararır, iki büklüm öksürür; dalı kendisi fırlatır (Weapon.sigaraGuncelle) */
        this._okT = 0; this._okN = 0; this._karart = 1; this.hud.altyazi?.('— hay amk.', 2400);
        break;
      }
      case 'atildi':
        this._izmaritBirak(true);
        ses.arayuz('tik');
        break;
      default: break;
    }
  }

  /** Derin çekince göz kararır; boğulunca öksürük nöbeti ve yavaşça açılan görüş. */
  _sigaraEtki(dt) {
    const n = this.tecizhat.aktif?.sigaraDurum?.nefes ?? 0, o = this.oyuncu;
    if (this._okT !== undefined && this._okT !== null) {
      const once = this._okT; this._okT += dt; while (this._okN < OKSURUK.length && this._okT >= OKSURUK[this._okN]) { const i = this._okN++; if (i % 4 === 0) { ses.oksuruk?.(o.konum); this._dumanUfle(i ? 0.35 : 0.9); } const g = i % 4 === 0 ? 1 : 0.7; o.sarsintiEkle(0.42 * g); this._okV = (this._okV ?? 0) + 0.055 * g; this._karart = Math.min(1, (this._karart ?? 0) + 0.12 * g); } void once; if (this._okT > 3.2) this._okT = null;
    }
    /* baş her vuruşta öne düşer, geri kalkar */ if (this._okV > 0.0005 || this._okG > 0.0005) { const v = this._okV ?? 0, g = this._okG ?? 0, yeni = g + (v - g) * Math.min(1, dt * 16); o.bakis.pitch = kistir(o.bakis.pitch - (yeni - g), -1.5, 1.5); this._okG = yeni; this._okV = v * Math.exp(-6.5 * dt); if (this._okV < 0.0005 && yeni < 0.0008) { o.bakis.pitch = kistir(o.bakis.pitch + yeni, -1.5, 1.5); this._okG = this._okV = 0; } }
    const cek = n > 0.42 ? ((n - 0.42) / 0.58) ** 1.5 * 0.72 : 0, k0 = this._karart ?? 0; this._karart = cek > k0 ? k0 + (cek - k0) * Math.min(1, dt * 7) : Math.max(cek, k0 - dt * (this._okT !== null && this._okT !== undefined ? 0.24 : 0.34)); const k = o.olu ? 0 : this._karart;
    if (k < 0.004) { if (this._krAc) { this._krAc = false; this._kr.style.display = 'none'; } return; } if (!this._kr) { this._kr = document.createElement('div'); this._kr.id = 'goz-kararma'; this._kr.setAttribute('aria-hidden', 'true'); $('#sahne').after(this._kr); } if (!this._krAc) { this._krAc = true; this._kr.style.display = 'block'; } const nabiz = 1 + Math.sin(this.zaman * 7.5) * 0.035 * k; this._kr.style.setProperty('--r', `${(66 * (1 - k) * nabiz + 2).toFixed(1)}%`); this._kr.style.opacity = Math.min(1, k * 2.4).toFixed(3);
  }
  _dumanUfle(guc = 1) {
    const o = this.oyuncu;
    const agiz = o.kameraKonumu.clone()
      .addScaledVector(o.ileriVektor, 0.42)
      .addScaledVector(o.ustVektor, -0.12);
    const adet = Math.round(8 + guc * 16);
    for (let i = 0; i < adet; i++) {
      this.balistik?.parcacikEkle({
        konum: agiz.clone(),
        hiz: o.ileriVektor.clone().multiplyScalar(rastgele(0.8, 2.4) * guc)
          .add(new THREE.Vector3(rastgele(-0.3, 0.3), rastgele(0.25, 0.8), rastgele(-0.3, 0.3))),
        renk: new THREE.Color(0xcfcac0),
        boyut: rastgele(0.08, 0.2) * (0.7 + guc),
        sure: rastgele(1.4, 3.0),
        yercekimi: -0.12,
        surukleme: 1.9,
        saydam: 0.42
      });
    }
    ses.nefes?.(o.konum);
  }

  /** Dal parmaktan çıkar. fiske: fırlatma; yoksa elden düşer. */
  _izmaritBirak(fiske = false) {
    const o = this.oyuncu, k = this.motor.kamera, m = this.tecizhat.aktif, h = m?.model?.hareketli;
    /* silah sahnesinin kamerası orijindedir: oradaki yer = kamera uzayı */
    const p = new THREE.Vector3(0.16, -0.12, -0.42); if (h?.dal) { h.dal.updateWorldMatrix(true, false); const q = new THREE.Vector3().setFromMatrixPosition(h.dal.matrixWorld); if (q.lengthSq() > 0.01 && q.lengthSq() < 1.5) p.copy(q); } k.updateMatrixWorld(); p.applyMatrix4(k.matrixWorld);
    const ileri = new THREE.Vector3(o.ileriVektor.x, 0, o.ileriVektor.z).normalize(), sag = new THREE.Vector3(-ileri.z, 0, ileri.x), v = new THREE.Vector3(), r = () => rastgele(0.88, 1.12); if (fiske) v.addScaledVector(ileri, 3.1 * r()).addScaledVector(sag, 0.95 * r()).setY(2.15 * r() + Math.max(-0.6, o.ileriVektor.y * 1.6)); else v.addScaledVector(ileri, 0.7).addScaledVector(sag, 0.3).setY(0.4); const ar = this.filo.binili; if (ar) { /* camdan dışarı */ const i = ar.ileri; v.copy(sag).multiplyScalar(-3.2 * r()).setY(1.2).addScaledVector(i, ar.v); p.copy(k.position).addScaledVector(sag, -0.75); } else if (o.hiz) { v.x += o.hiz.x; v.z += o.hiz.z; }
    this.izmaritler.at(p, v, { boy: 1 - (m?._sg?.bitmis ?? 0.4) * 0.48, yanik: m?._sg?.yandi ?? true, takla: fiske ? 1 : 0.35 });
  }

  _baglamEk() {
    return {
      /* kasabalı silah sesinden kaçar */
      atesDuyuldu: (s) => this.halk?.panik(this.oyuncu.konum, (s?.tanim?.sesCarpan ?? 1) < 0.6 ? 12 : 55),
      balistik: this.balistik,
      kovanlar: this.kovanlar,
      dusmanlar: this.dalgalar.dusmanlar,
      atesSonucu: (veri) => this._atesSonucu(veri),
      roketAt: (silah, yon) => { this.algi.ates(false); oyun.oturum.atilanMermi++; this.roketatar.at(silah, this.motor.kamera.position.clone(), yon); this.hud.envanteriGuncelle(this.tecizhat.seritVerisi()); },
      yakinVurus: (silah) => this._yakinVurus(silah)
    };
  }

  /** Sandıktan elindeki silahın tüm cephanesini doldur. */
  _cephaneAl(sandik) {
    const silah = this.tecizhat.aktif;
    this.hud.ilerlemeGizle?.();

    if (!silah || silah.tanim.tur !== 'atesli') {
      this.hud.bildirim('CEPHANE ALINAMADI', 'Elinde ateşli silah yok', 'uyari');
      ses.arayuz('hata');
      return;
    }
    const oncekiYedek = silah.yedek;
    const oncekiSarjor = silah.sarjordaki;
    silah.cephaneyiTamamla();
    const kazanc = (silah.yedek - oncekiYedek) + (silah.sarjordaki - oncekiSarjor);

    if (kazanc <= 0) {
      this.hud.bildirim('CEPHANEN ZATEN DOLU', silah.tanim.ad, 'uyari');
      ses.arayuz('hata');
      return;
    }
    this.dunya.cephaneNoktalari.tuket(sandik);
    ses.sarjor('tak');
    this.hud.bildirim('CEPHANE ALINDI', `${silah.tanim.ad} · +${kazanc} mermi`, 'basari');
  }

  /* ============================================================
     Asker emirleri
     ============================================================ */
  _emirCarkiniKur() {
    if (this.emirCarki) return;
    this.emirCarki = new EmirCarki();
    this.emirCarki.olaylar.secildi = (emir, asker) => this._emriUygula(emir, asker);
    this.emirCarki.olaylar.kapandi = () => {
      if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle();
    };
  }

  _emirCarkiniAc(asker) {
    this._emirCarkiniKur();
    if (!asker?.canli) return;
    if (this.emirCarki.ac(asker)) this.girdi.kilidiBirak();
  }

  /** Oyuncunun baktığı yerdeki zemin noktası (konumlandırma için). */
  _bakilanNokta(enFazla = 34) {
    const yon = this.oyuncu.ileriVektor;
    const bas = this.oyuncu.konum;
    const n = this._bakilanV ??= new THREE.Vector3();
    for (let m = 2; m <= enFazla; m += 0.5) {
      const x = bas.x + yon.x * m;
      const y = bas.y + this.oyuncu.gozYuksekligi + yon.y * m;
      const z = bas.z + yon.z * m;
      if (y <= this.dunya.zemin(x, y, z) + 0.25) return n.set(x, 0, z);
    }
    return n.set(bas.x + yon.x * 10, 0, bas.z + yon.z * 10);
  }

  /** En yakın sığınak girişi. */
  _enYakinSiginak(konum) {
    let enIyi = null, enIyiM = Infinity;
    for (const sg of SIGINAK_LISTESI) {
      const m = (sg.x - konum.x) ** 2 + (sg.z - konum.z) ** 2;
      if (m < enIyiM) { enIyiM = m; enIyi = sg; }
    }
    return enIyi ? new THREE.Vector3(enIyi.x, 0, enIyi.z) : null;
  }

  /* ------------------------------------------------------------
     Nokta işaretleme kipi (KONUMLANDIR)

     Emir seçildikten sonra oyun oynanmaya devam eder; ekranda
     bir işaretleme nişanı belirir. Oyuncu askerin mevzileneceği
     yere bakıp sol tıklar. İşaretlediği an baktığı YÖN de
     kaydedilir: asker oraya gidip o yöne bakarak mevzilenir.
     ------------------------------------------------------------ */
  _isaretKipiBaslat(emir, asker) {
    this._isaretKipi = { emir, asker };
    const kat = $('#isaret-kipi');
    kat?.classList.remove('gizli');
    const baslik = $('#isaret-baslik');
    if (baslik) baslik.textContent = `${asker.ad} · MEVZİ NOKTASINI İŞARETLE`;
    this.hud.altyazi('SEN: Şurayı göstereceğim, oraya mevzilen.', 2200);
    ses.arayuz('gez');
    if (oyun.durum === DURUM.OYUN) this.girdi.kilitle();
  }

  _isaretKipiniBitir(iptal = false) {
    if (!this._isaretKipi) return;
    const { asker } = this._isaretKipi;
    this._isaretKipi = null;
    $('#isaret-kipi')?.classList.add('gizli');
    if (iptal) {
      this.hud.bildirim('KONUMLANDIRMA İPTAL', asker?.ad ?? '', 'uyari');
      ses.arayuz('geri');
    }
  }

  _isaretKipiniGuncelle(dt) {
    const kip = this._isaretKipi;
    if (!kip) return;
    /* Asker aradan çıktıysa (şehit, yaralı) kipi kapat. */
    if (!kip.asker || kip.asker.durumKodu !== 'gorevde') {
      this._isaretKipiniBitir(true);
      return;
    }
    const nokta = this._bakilanNokta(120);
    const mesafe = Math.hypot(nokta.x - this.oyuncu.konum.x, nokta.z - this.oyuncu.konum.z);
    const etiket = $('#isaret-mesafe');
    if (etiket) etiket.textContent = Math.round(mesafe) + ' m';
  }

  /** Sol tık: işaretlenen noktaya ve bakılan yöne konumlandır. */
  _isaretiOnayla() {
    const kip = this._isaretKipi;
    if (!kip) return;
    const nokta = this._bakilanNokta(120).clone();
    nokta.y = this.dunya.zemin(nokta.x, this.oyuncu.konum.y, nokta.z);
    /* Oyuncunun o andaki bakış yönü = askerin bakacağı yön. */
    const bakis = this.oyuncu.bakis.yaw + Math.PI;      // asker modeli +Z'ye bakar
    const { emir, asker } = kip;
    this._isaretKipiniBitir(false);
    this._emriGonder(emir, asker, nokta, bakis);
  }

  /* ------------------------------------------------------------
     Emirler
     ------------------------------------------------------------ */
  /** Tab halkası: emri kime vereceğin belli, yerini haritadan göster. */
  _telsizeGec(L, k) { if (this.telsiz.aracYerSec?.(this.ordu, L, k)) this.girdi.kilidiBirak(); }
  telsizYer(L, k) { if (this.telsiz.yerSec(this.ordu, L, k)) this.girdi.kilidiBirak(); }
  sicilAc(asker) { this.sicilKarti.kapandi = () => { if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle(); }; this.sicilKarti.ac(asker); }
  /** Terfi teklifi: sicil karar verir, asker cevap verir. */
  terfiEt(asker) { const s = this.birlik.terfiTeklif(asker); if (s.oldu || s.geri) setTimeout(() => { if (asker.canli) this.hud.birlikSesi(asker.ad, sozSec(s.oldu ? 'kabul' : 'red')); }, 500); return s; }
  async _emriUygula(emir, asker) {
    if (!asker || !this.birlik) return;
    if (emir.anahtar === 'konus') { this._askerleKonus(asker); return; }
    if (emir.anahtar === 'rutbe') { this.sicilAc(asker); return; }
    if (emir.anahtar === 'ceza') { setTimeout(() => this.ceza.ac(asker), 0); return; }
    if (asker.durumKodu !== 'gorevde') {
      this.hud.bildirim('EMİR VERİLEMEDİ', `${asker.ad} · ${asker.durumMetni}`, 'uyari');
      return;
    }

    if (emir.anahtar === 'aracSur') { this.aracGorevi.kipBasla(asker); if (oyun.durum === DURUM.OYUN) this.girdi.kilitle(); return; }

    /* İşaret isteyen emirler önce nokta seçtirir. */
    if (emir.isaret) {
      this._isaretKipiBaslat(emir, asker);
      return;
    }
    this._emriGonder(emir, asker, null, null);
  }

  async _emriGonder(emir, asker, nokta, bakis) {
    if (!asker?.canli || !this.birlik) return;

    /* --- oyuncunun emri: altyazı + ses --- */
    this.hud.altyazi('SEN: ' + emir.soz, 1800);
    const sesVar = await ses.dosyaCal(emir.ses, { ses: 1, kanal: 'diyalog' });
    if (!sesVar) { ses.telsiz(true); setTimeout(() => ses.telsiz(false), 420); }

    /* --- emri işle --- */
    let hedefNokta = nokta;
    if (emir.anahtar === 'siginak') hedefNokta = this._enYakinSiginak(asker.konum);

    if (!/^(selam|kaliciSelam|selamBoz)$/.test(emir.anahtar) && !this.itaat.dinler(asker)) { this.hud.bildirim('EMRİNİ DİNLEMEDİ', `${asker.ad} yerinden kıpırdamadı`, 'uyari', 3600, 'itaat'); return; }
    let oldu;
    if (emir.anahtar === 'emriKaldir') {
      this.birlik.emriKaldir(asker);
      oldu = true;
    } else {
      oldu = this.birlik.emirVer(asker, emir.anahtar, hedefNokta, bakis);
    }
    if (!oldu) {
      this.hud.bildirim('EMİR İŞLENEMEDİ', asker.ad, 'uyari');
      return;
    }

    /* --- askerin cevabı --- */
    setTimeout(async () => {
      if (!asker.canli || asker.durumKodu !== 'gorevde') return;
      const metin = degisik('emir' + emir.anahtar, EMIR_CEVAP[emir.anahtar] ?? CEVAP_METINLERI);
      this.hud.birlikSesi?.(asker.ad, metin);
      const bulundu = await ses.rastgeleDosyaCal(CEVAP_SESLERI, { ses: 0.95 });
      if (!bulundu) ses.arayuz('sec');
    }, 700);

    const bildirim = {
      siginak: ['SIĞINAĞA GÖNDERİLDİ', 'En yakın sığınakta mevzilenecek'],
      koruma: ['KORUMAYA ALINDI', 'Yanından ayrılmayacak'],
      konumlan: ['KONUMLANDIRILDI', 'İşaretlenen noktayı, gösterdiğin yöne bakarak tutacak'],
      selam: ['SELAM DURDU', 'Uzaklaşınca selamı bozulacak'],
      kaliciSelam: ['KALICI SELAMDA', 'Sen bozana kadar selamda kalacak'],
      selamBoz: ['SELAM BOZULDU', 'Görevine döndü'],
      emriKaldir: ['EMİR KALDIRILDI', 'Günlük düzenine döndü']
    }[emir.anahtar];
    if (bildirim) this.hud.bildirim(bildirim[0], `${asker.ad} · ${bildirim[1]}`, 'basari');
  }

  /** Çatışma sürüyor mu? Askerler ve olaylar bu sırada soru sormaz; son kurşundan 14 sn sonra biter. */
  get savasta() {
    const z = this.zaman ?? 0; if (z - (this._svT ?? -9) < 0.5 && z >= this._svT) return this._sv; this._svT = z; const o = this.oyuncu, d = this.dalgalar, s = performance.now() / 1000;
    let v = d.dalgaDurumu === 'aktif' || !!this.isgal?.surer || z - (this._benAttim ?? -99) < 14 || s - (o.sonHasarZamani ?? -99) < 14; if (!v) for (const q of d.dusmanlar) if (q.canli && !q.yarali && q.konum.distanceToSquared(o.konum) < 9025) { v = true; break; }
    if (v) this._svS = z; return this._sv = v || z - (this._svS ?? -99) < 8;
  }

  /**
   * Oyuncunun yakınındaki etkileşim noktasını belirler.
   *
   * Öncelik sırası bilinçlidir ve iki eski hatayı giderir:
   *
   *  1) Cephane sandığı ASKERDEN ÖNCE gelir. Eskiden sandığın
   *     başında bir asker dolaştığında sandık erişilemez oluyor,
   *     cephane almak için basılan F askerin emir menüsünü
   *     açıyordu.
   *  2) Asker menüsü için askerin yanında BİR SÜRE durmak
   *     gerekir (ayarlanabilir, varsayılan 0,7 sn). Yanından
   *     geçerken basılan F artık menüyü açmaz.
   */
  _etkilesimKontrol(dt = 0) { this.etkilesim.topla(dt); }
  /** Zincirin tek geçişi: es geçilenler dışında ilk işi yazar. */
  _etkilesimTek(dt = 0) {
    const G = this.etkilesim; if (this.online.acik && this.online.etkilesim()) return;
    /* HATA: önceki asker yalnızca tur === 'asker' iken okunuyordu.
       Bekleme sırasında tur 'askerBekliyor' olduğu için önceki
       asker hep null çıkıyor, sayaç her turda sıfırlanıyor ve
       bekleme süresi ASLA dolmuyordu — F menüyü hiç açmıyordu. */
    const onceki = this._etkilesimEylem;
    const oncekiAsker = (onceki?.tur === 'asker' || onceki?.tur === 'askerBekliyor')
      ? onceki.asker : null;
    this._etkilesimMetni = null;
    this._etkilesimEylem = null;
    if (this.filo.binili?.ters && !this.surunme.etkin) this._etkilesimMetni = 'KEMERİ ÇÖZ, SÜRÜNEREK ÇIK';
    if (this.uyuyor || this.oyuncu.ozel || this.filo.binili || this.pilot.binili || this.agir.basinda) return;
    /* hiçbir F menüsü duvarın, tavanın ya da kapalı kapının arkasından açılmaz */
    const el = (p, y = 0.9) => this.dunya.ulasir(this.oyuncu, p, y), kisi = (k) => el(k.konum, 1.2);
    /* esirler: yanında araç, asker ya da eşya olsa da önce onlar */
    { const sm = this.surgun?.masa; if (sm) { this._etkilesimMetni = sm.metin; this._etkilesimEylem = sm; this._askerBekleme = 0; return; } }
    const es = this.isgal.cozulur; if (!G.yok('dunya') && es && (es === true || kisi(es))) { this._etkilesimMetni = es === true ? 'ESİRLERİ ÇÖZ' : `${es.ad} · BAĞINI ÇÖZ`; this._etkilesimEylem = { tur: 'esirCoz', esir: es === true ? null : es }; this._askerBekleme = 0; return; }
    const hv = !G.yok('hava') && this.pilot.yakin(this.oyuncu.konum); if (hv) { const kl = this.kuvvet.ucusTuru(hv.tip), kp = kl && !this.kuvvet.acik(kl); this._etkilesimMetni = kp ? (kl === 'heli' ? 'HELİKOPTER' : 'UÇAK') + (this.online.acik ? ` · ${this.online.gerek(kl).toLocaleUpperCase('tr')} OLUNCA` : ' · HENÜZ EMRİNDE DEĞİL') : this.online.acik && this.online.sen?.ulke === 'volkarya' && !hv.kaynak?.dustu ? (hv.tip === 'vj' || hv.tip === 'jet' ? 'UÇAĞA BİN' : 'HELİKOPTERE BİN') : hv.metin; this._etkilesimEylem = { tur: 'hava', tip: hv.tip, kaynak: hv.kaynak, arka: hv.arka }; this._askerBekleme = 0; return; }
    { const kl = !G.yok('kule') && this.kule.yakin(this.oyuncu); if (kl && (!kl.p || el(kl.p, 0))) { this._etkilesimMetni = kl.metin; this._etkilesimEylem = kl; this._askerBekleme = 0; return; } }
    if (!G.yok('arsaKaya') && this.tycoon.kayaYakin(this.oyuncu.konum)) { this._etkilesimMetni = `KAYAYA VUR · +${this.tycoon.kayaDeger} ₺`; this._etkilesimEylem = { tur: 'arsaKaya' }; this._askerBekleme = 0; return; }
    { const yk = !G.yok('siha') && this.siha.yakin(this.oyuncu.konum); if (yk && el(yk.p, 0.9)) { this._etkilesimMetni = yk.metin; this._etkilesimEylem = yk; this._askerBekleme = 0; return; } }
    const ag = !G.yok('agir') && this.agir.yakin(this.oyuncu.konum); if (ag && el(ag.konum)) { this._etkilesimMetni = this.agir.ad(ag) + ' · BAŞINA GEÇ'; this._etkilesimEylem = { tur: 'agir', silah: ag }; this._askerBekleme = 0; return; }
    if (!G.yok('teslim') && this.devlet.teslimYakin && kisi(this.devlet.teslimYakin)) { this._etkilesimMetni = 'TESLİM OLAN MAREŞAL · KARAR VER'; this._etkilesimEylem = { tur: 'teslim' }; this._askerBekleme = 0; return; }
    { const cs = !G.yok('ceset') && this.savas.yakin(this.oyuncu); if (cs) { this._etkilesimMetni = cs.metin; this._etkilesimEylem = cs; this._askerBekleme = 0; return; } }
    const arac = !G.yok('arac') && this.filo.yakin(this.oyuncu.konum); if (arac && el(arac.p ?? arac, 1.1)) { const kl = this.kuvvet.aracTuru(arac); this._etkilesimMetni = kl && !this.kuvvet.acik(kl) ? `${arac.ad} · HENÜZ EMRİNDE DEĞİL` : `${arac.ad} · ${this.aracGorevi.bul(arac) ? this.aracGorevi.bul(arac).s.ad : arac.koltuk.surucu ? 'YANINA BİN' : 'BİN'}`; this._etkilesimEylem = { tur: 'arac', arac }; this._askerBekleme = 0; return; }

    /* --- gönder ve esirler: her şeyden önce --- */
    const gd = this.dunya.depo.bayrakKonumu;
    if (!G.yok('dunya') && this.isgal.cekilebilir && Math.hypot(gd.x - this.oyuncu.konum.x, gd.z - this.oyuncu.konum.z) < 4.6) { this._etkilesimMetni = this.isgal.bayrakYok ? 'BU BAYRAĞI İNDİR, BİZİMKİNİ ÇEK' : 'BAYRAĞI YUKARI ÇEK'; this._etkilesimEylem = { tur: 'bayrakCek' }; return; }

    const oy = !G.yok('olay') && this.olaylar.yakin; if (oy && el(this.olaylar.O.p, 0.7)) { this._etkilesimMetni = oy; this._etkilesimEylem = { tur: 'olay' }; this._askerBekleme = 0; return; }
    if (!G.yok('enkaz') && this.enkaz.yakin && el(this.enkaz.yakin, 0.6)) { this._etkilesimMetni = 'ENKAZI KALDIR'; this._etkilesimEylem = { tur: 'enkaz' }; this._askerBekleme = 0; return; }
    if (!G.yok('komutan') && this.komutan?.yakinMi(this.oyuncu.konum) && el(this.komutan.konum, 1.2)) {
      this._etkilesimMetni = 'GENERALLE GÖRÜŞ · RAPOR VE EMİR';
      this._etkilesimEylem = { tur: 'komutan' };
      this._askerBekleme = 0;
      return;
    }
    if (!G.yok('market') && this.dunya.dukkan?.yakinMi(this.oyuncu.konum) && el(this.dunya.dukkan.etkilesimKonumu, 1.2)) {
      this._etkilesimMetni = 'İKMAL BAKKALI';
      this._etkilesimEylem = { tur: 'market' };
      this._askerBekleme = 0;
      return;
    }
    if (!G.yok('market') && this.dunya.depo.yakinMi(this.oyuncu.konum) && el(this.dunya.depo.etkilesimKonumu, 1.2)) {
      this._etkilesimMetni = 'CEPHANELİK · İKMAL AL';
      this._etkilesimEylem = { tur: 'market' };
      this._askerBekleme = 0;
      return;
    }

    /* --- cephane sandığı ve diğer dünya etkileşimleri (öncelikli) --- */
    const et = !G.yok('dunya') && this.dunya.etkilesimBul?.(this.oyuncu, this.oyuncu.bakis?.yaw ?? null);
    if (et) {
      this._etkilesimMetni = et.tur === 'tulum' ? this.koruyucu.askiMetni() : et.tur === 'infaz' ? this.ceza.metin(et.yer) ?? et.metin : et.metin;
      this._etkilesimEylem = et;
      this._askerBekleme = 0;
      return;
    }

    /* --- evdeki eşya: tam üstüne bakılıyorsa insanlardan önce gelir --- */
    const esya = !G.yok('esya') && this.dunya.esyaEtki?.bul(this.oyuncu, true);
    if (esya) { this._etkilesimMetni = esya.metin; this._etkilesimEylem = esya; this._askerBekleme = 0; return; }

    /* --- kasaba halkı: sohbet --- */
    const sivil = !G.yok('sivil') && (this.halk?.yakindaki?.(this.oyuncu.konum, 2.9, kisi) ?? this.devlet.yakinVolk(this.oyuncu.konum, kisi));
    if (sivil) {
      this._etkilesimMetni = `${sivil.ad} · KONUŞ`;
      this._etkilesimEylem = { tur: 'sivil', sivil };
      this._askerBekleme = 0;
      return;
    }

    /* --- kışla: orduya katılmayı bekleyen aday --- */
    const aday = !G.yok('aday') && this.birlik?.yakindakiAday?.(this.oyuncu.konum, 4.0, kisi);
    if (aday) {
      this._etkilesimMetni = `${aday.ad} · YER SEÇ   |   SAĞ TIK · HATTA GÖNDER`;
      this._etkilesimEylem = { tur: 'aday', asker: aday };
      this._askerBekleme = 0;
      return;
    }

    /* --- hastane: tedavi gören asker --- */
    const hasta = !G.yok('hasta') && this.birlik?.yakindakiTedavidekiAsker?.(this.oyuncu.konum, 3.6, kisi);
    if (hasta) {
      this._etkilesimMetni = `${hasta.ad} · HÂL HATIR SOR`;
      this._etkilesimEylem = { tur: 'hasta', asker: hasta };
      this._askerBekleme = 0;
      return;
    }

    /* --- dost asker: emir ver (bekleme süresi dolunca) --- */
    const asker = !G.yok('asker') && this.birlik?.yakindakiAsker(this.oyuncu.konum, 4.2, kisi);
    if (!asker) {
      this._askerBekleme = 0; const e = !G.yok('esya') && this.dunya.esyaEtki?.bul(this.oyuncu);
      if (e) { this._etkilesimMetni = e.metin; this._etkilesimEylem = e; }
      return;
    }

    /* sığınakta beklerken emir değil sohbet */
    if (asker._bs && asker.gizli) { this._etkilesimMetni = `${asker.ad} · KONUŞ`; this._etkilesimEylem = { tur: 'askerSohbet', asker }; return; }
    const gerekli = Number(ayarlar.al('emirBeklemeSuresi'));
    const esik = Number.isFinite(gerekli) ? gerekli : 0.7;
    if (asker !== oncekiAsker) this._askerBekleme = 0;
    this._askerBekleme = (this._askerBekleme ?? 0) + dt;

    if (this._askerBekleme < esik) {
      /* Henüz hazır değil: ipucu göster ama F'yi bağlama. */
      const kalan = Math.max(0, esik - this._askerBekleme);
      this._etkilesimMetni = `${asker.ad} · ${kalan.toFixed(1)} sn bekle`;
      this._etkilesimEylem = { tur: 'askerBekliyor', asker };
      return;
    }

    const ek = asker.selamDuruyor ? ' (SELAMDA)' : '';
    this._etkilesimMetni = `${asker.ad}${ek} · EMİR VER`;
    this._etkilesimEylem = { tur: 'asker', asker };
  }

  _etkilesimUygula(eylem) {
    if (this.online.acik && this.online.yasak(eylem)) return;
    switch (eylem.tur) {
      case 'cvEylem': eylem.yap(); break;
      case 'ceset': this.savas.al(eylem); break;
      case 'market': this._marketAc(); break;
      case 'arsaKaya': this.tycoon.kayayaVur(); break;
      case 'siha': if (this._telsizElde) this._telsizEldeAyarla(false); this.siha.menuAc(); break;
      case 'hava': { const kl = this.kuvvet.ucusTuru(eylem.tip); if (kl && this.kuvvet.yok(kl)) break; } if (this._telsizElde) this._telsizEldeAyarla(false); this.pilot.bin(eylem.tip, eylem.kaynak); break;
      case 'arac': { const kl = this.kuvvet.aracTuru(eylem.arac); if (kl && this.kuvvet.yok(kl)) break; } if (this._telsizElde) this._telsizEldeAyarla(false); const sc = this.aracGorevi.secenekler(eylem.arac); if (sc) { this.hizliSecim.ac(sc); break; } this.filo.bin(eylem.arac); break;
      case 'merdiven': if (this._telsizElde) this._telsizEldeAyarla(false); this.kule.tut(eylem.kule, eylem.ustten); break;
      case 'kuleDurbun': if (this._telsizElde) this._telsizEldeAyarla(false); this.kule.durbunBin(eylem.kule); break;
      case 'agir': if (this._telsizElde) this._telsizEldeAyarla(false); this.agir.bin(eylem.silah); break;
      case 'komutan': this._komutanaRapor(); break;
      case 'enkaz': this.enkaz.yardim(); break;
      case 'olay': this.olaylar.kullan(); break;
      case 'tulum': this.koruyucu.aski(); break;
      case 'yatak': this._uyu(eylem); break;
      case 'asker': this._emirCarkiniAc(eylem.asker); break;
      case 'askerSohbet': this._askerleKonus(eylem.asker); break;
      case 'aday': this._askeriOrduyaKat(eylem.asker); break;
      case 'hasta': this._halHatirSor(eylem.asker); break;
      case 'sivil': this._sivilleKonus(eylem.sivil); break;
      case 'cay': this._cayIc(eylem); break;
      case 'dukkan': this._dukkanaBak(eylem); break;
      case 'siginakKapisi': this._siginakKapisi(eylem.kapi); break;
      case 'kapi': eylem.kapi.degistir(this.oyuncu.konum); break;
      case 'fuzeMasasi': this.girdi.kilidiBirak(); this.fuzeMasasi.ac(this); break;
      case 'bayrakCek': this.isgal.geriCek(); break;
      case 'esirCoz': this.isgal.coz(eylem.esir); break;
      case 'atomParca': this.atomGorevi.parcaAl(eylem.parca); break;
      case 'atomYuva': this.atomGorevi.yuva(eylem.parca); break;
      case 'aracSiparis': if (this.online?.acik) { this.hud.altyazi('Araçlar parkta hazır, binen sürer.', 2400); break; } this.girdi.kilidiBirak(); this.aracSiparis.ac(this); break;
      case 'yabanciCarsi': this.yabanciPazar.ac(eylem); break;
      case 'surgunSandik': this.surgun.sandikAc(); break;
      case 'esirYatak': if (this.surgun.hal === 'esir') this.surgun.esirUyu(); else this._uyu(eylem); break;
      case 'surgunMasa': this.surgun.masadanAl(); break;
      case 'ictimaKursu': this.ictima.kursu(eylem.alan); break;
      case 'infaz': if (this.ceza.bekleyen?.tur === eylem.yer) this.ceza.infazEt(); else this.hud.altyazi('Burada bekleyen bir mahkûm yok.', 1800); break;
      case 'azizTezgah': this.aziz.tezgah(); break;
      case 'atomAtes': this.atomGorevi.ateslemeyeBas(e.yer ?? 0); break;
      case 'rampa': this.girdi.kilidiBirak(); this.fuzeMasasi.ac(this, eylem.fuze); break;
      case 'haritaMasasi': this._komutaMasasiAc('harita'); break;
      case 'sabitTelsiz': this._komutaMasasiAc('telsiz'); break;
      case 'kameraEkrani': this._komutaMasasiAc('kamera'); break;
      case 'cesme': this._suIc(eylem); break;
      case 'sihhiyePaketi': this._sihhiyePaketiAl(eylem); break;
      case 'sabotaj': this.maresal.sabotaj(eylem.tesis); break;
      case 'tunelKapak': this.kasraq.tunel.kapak(eylem.t); break;
      case 'mayinSok': this.mayin.sok(eylem.mayin); break;
      case 'tunelCik': this.kasraq.tunel.cik(eylem.t); break;
      case 'kasBayrak': this.kasraq.bayrakIndir(); break;
      case 'camiLevha': adSor(this, { baslik: 'Caminin yeni adı', deger: this.kasraq.camiAd ?? '', ornek: 'Örnek: Şehitler Camii', not: 'Boş bırakırsan eski levha kalır.' }).then((v) => { if (v !== null) this.kasraq.camiAdla(v); }); break;
      case 'ganimetKas': this._silahGanimeti('kas'); break;
      case 'anit': this.anit.secimAc(); break;
      case 'volkBayrak': this.maresal.bayrakIndir(); break;
      case 'ganimet': if (eylem.konum?.z < -920) { this._silahGanimeti('volk'); break; } this._cephaneGanimeti(); break;
      case 'esya': this.dunya.esyaEtki.uygula(eylem.esya, this); break;
      case 'makam': this.makam.ac(null, true); break;
      case 'sanayi': this.makam.ac('sanayi'); break;
      case 'fabrika': this.makam.ac('fabrika'); break;
      case 'teslim': this.devlet.mahkumSec(); break;
      case 'askerBekliyor': break;     // bekleme süresi dolmadı
      default: break;
    }
  }

  /* ------------------------------------------------------------
     Konuşmalar

     İçerik src/diyalog/ altında düz veri olarak durur; burada
     yalnızca sahne açılır, bağlam verilir ve sonuçlar (para, can,
     eşya, moral) oyuna işlenir.
     ------------------------------------------------------------ */
  /** Söze karışan durum bilgisi. */
  _sohbetBaglami() {
    const saat = this.dunya.zaman.saat ?? 12;
    return {
      saat, gece: this.dunya.zaman.geceMi,
      dilim: saat < 5 || saat >= 21.5 ? 'gece' : saat < 11 ? 'sabah' : saat < 17.5 ? 'gun' : 'aksam',
      can: this.oyuncu.can, para: oyun.kunye.para, kill: oyun.oturum.kill ?? 0,
      gun: this.takvim?.gun ?? 1, dalga: this.dalgalar.dalga, baskin: this.dalgalar.aktifSayi > 0,
      kayip: oyun.oturum.sehit ?? 0, sizan: this.dalgalar.sizan,
      isgal: this.isgal.asama === 'rehine' && this.isgal.bos ? 'bos' : this.isgal.asama, bayrakYok: this.isgal.bayrakYok, sivilSehit: this.isgal.sehitler.map((a) => a.toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (h) => h.toLocaleUpperCase('tr-TR'))),
      atomHazir: this.nukleer.hazir, fuzeAtilan: this.fuzeler.atilan ?? 0, y: this.devlet.y, politika: this.devlet.politika, yonetimde: this.devlet.yonetimde, baris: this.devlet.durum === 'baris', iliski: this.devlet.iliski, korku: this.devlet.korku, halkGuven: this.devlet.halk, mahkum: this.devlet.mahkumVar, siginakta: this.siginma.halk === 'iceride', radyasyon: this.nukleer.serpinti.etkin, kas: { ittifak: this.kasraq.ittifak, iliski: this.kasraq.iliski, fetih: this.kasraq.fetih }, itibar: this.itibar?.v ?? 50
    };
  }

  /** Konuşmanın oyuna yansıması. */
  _sohbetEtkisi(e, hedef = null) {
    if (e.para > 0) { oyun.paraEkle(e.para, 'sohbet'); this.hud.bildirim('ÖDENEK', `+${paraYaz(e.para)}`, 'basari'); }
    if (e.para < 0 && !oyun.paraHarca(-e.para)) { this.hud.bildirim('PARAN YETMEDİ', 'Niyetin yetti', 'uyari'); return; }
    if (e.can) this.oyuncu.canVer?.(e.can);
    if (e.sempati || e.iliski || e.y || e.mahkumBirak) this.devlet.etki({ sempati: e.sempati, iliski: e.iliski, y: e.y, mahkumBirak: e.mahkumBirak });
    if (e.yakin > 1) this.devlet.etki({ halk: 0.4 });
    if (e.esya === 'cay' || e.esya === 'kahve') this._icecekVer(e.esya);
    else if (e.esya) this.market?._esyaUygula({ etki: e.esya === 'sargi' ? { sargi: 1 } : { sigara: 20 } });
    if (e.esya) this.hud.envanteriGuncelle(this.tecizhat.seritVerisi());
    if (e.moral && this.kidemliler) this.kidemliler.moral += e.moral;
    if (e.iyi && hedef) hedef.tedaviKalan = Math.max(3, hedef.tedaviKalan - e.iyi);
  }

  /**
   * Bir kişiyle görüşme sahnesi.
   * @param {object} kisi  diyalog verisi (bkz. Sohbet.js)
   * @param {object} s     {yer, npc, ek, hedef}
   */
  /** Yüz yüze konuşma başlar: kamera karşıdakine döner, tuşlar susar. */
  _sohbetBasla(npc) {
    this.girdi.sustur = true;
    this._sohbetCan = this.oyuncu.can;
    if (npc) { npc.sohbette = true; npc.konusmayaBasla?.(this.oyuncu.konum); }
    this.oyuncu.sohbetBakisi = npc ?? { konum: null };
  }
  _sohbetBitir(npc) {
    this._sohbetCan = null;
    this.girdi.kareSonu();              // ESC duraklatma menüsünü de açmasın
    this.girdi.sustur = false;
    if (npc) { npc.sohbette = false; npc.konusmayiBitir?.(); }
    this.oyuncu.sohbetBakisi = null;
    if (this.motor.sohbetIsigi) this.motor.sohbetIsigi.guc = 0;
    this.motor._isikSayac = 0;
  }
  /** Kamerayı yumuşakça yüze çevirir; kişi hafif solda kalır, sağda seçenekler durur. */
  _yuzeDon(dt) {
    const n = this.oyuncu.sohbetBakisi;
    if (!n?.konum) return;
    const b = this.oyuncu.bakis, g = this.oyuncu.kameraKonumu, h = this._yuzV ??= new THREE.Vector3();
    if (n.kafaGrup) { n.kafaGrup.getWorldPosition(h); h.y += 0.02; } else h.copy(n.konum).y += 1.55;
    const isik = this.motor.sohbetIsigi;
    if (isik) {
      if (!isik.guc) this.motor._isikSayac = 0;
      isik.guc = (n === this.komutan?.asker ? 1.5 : 3.4) - this.dunya.zaman.geceOrani * 0.8;
      isik.konum.set(h.x + (g.x - h.x) * 0.5 + (g.z - h.z) * 0.35, h.y + 0.3, h.z + (g.z - h.z) * 0.5 - (g.x - h.x) * 0.35);
    }
    const dx = h.x - g.x, dz = h.z - g.z, u = Math.max(0.5, Math.hypot(dx, dz));
    const yaw = Math.atan2(-dx, -dz) - 0.13, k = 1 - Math.exp(-dt * 6);
    b.yaw += (((yaw - b.yaw + Math.PI * 3) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * k;
    b.pitch += (Math.max(-0.9, Math.min(0.5, Math.atan2(h.y - g.y, u) - 0.1)) - b.pitch) * k;
  }

  async _gorusme(kisi, { yer, npc = null, ek = [], hedef = null } = {}) {
    if (!kisi || this.diyalog?.aktif) return;
    this._etkilesimMetni = null;
    this._etkilesimEylem = null;
    this.girdi.kilidiBirak();
    this._sohbetBasla(npc);
    this.diyalog.ac({ yer, portre: 'yuz' });
    try {
      await new Sohbet(this.diyalog, kisi, this._sohbetBaglami(), (e) => {
        this._sohbetEtkisi(e, hedef); this._sohbetCan = this.oyuncu.can;
      }).baslat({ ek });
    } catch (h) { console.warn('Konuşma yarıda kaldı', h); }
    this.diyalog.kapat();
    this._sohbetBitir(npc);
    if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle();
  }

  _sivilleKonus(sivil) {
    if (!sivil) return undefined;
    if (sivil.esir) { this.hud.altyazi(`${sivil.ad}: ${rastgeleSec(['Bakıyorlar, konuşma.', 'Çocuklar iyi mi? Onu söyle yeter.', 'Ellerimi çöz ne olur.', 'Git, seni de görmesinler.'])}`, 2600); return undefined; }
    if (sivil.okullu) return this._gorusme(sivil.kisi, { yer: 'ACEMİ EĞİTİM OKULU', npc: sivil });
    if (sivil.resmi) return this._resmiKonus(sivil);
    if (sivil.uzman) return this._gorusme(sivil.kisi, { yer: 'BOZKIR FÜZE ÜSSÜ', npc: sivil });
    if (sivil.dukkan) return this._dukkanaBak({ dukkan: sivil.dukkan, mal: sivil.mal, sivil });
    if (sivil.volk) return this._gorusme(sivil.kisi, { yer: 'DRENOVA · VOLKARYA', npc: sivil });
    if (sivil.mahkum) return this._gorusme(sivil.kisi, { yer: 'ANA KIŞLA SIĞINAĞI · HÜCRELER', npc: sivil });
    if (sivil.gorevli) return this._gorusme(sivil.kisi, { yer: sivil.gorevli === 'halk' ? 'HALK SIĞINAĞI' : 'ANA KIŞLA SIĞINAĞI', npc: sivil, ek: sivil.sorumlu ? [this.siginma.halk === 'iceride' ? { metin: 'Halk çıkabilir, kapıyı açın.', onemli: true, etiket: 'EMİR', yap: async (g) => { const h = this.siginma.halkCik(); await g.soyle(h ?? 'Emredersiniz. Kapı açılıyor, herkes evine.'); return h ? undefined : 'bitir'; } } : { metin: 'Halkı sığınağa alın.', onemli: true, etiket: 'EMİR', yap: async (g) => { const h = this.siginma.halkGir(); await g.soyle(h ?? 'Emredersiniz paşam! Çarşıya iniyoruz.'); return h ? undefined : 'bitir'; } }] : [] });
    return this._gorusme(gundemli(sivil.kisi), { yer: this.siginma.halk === 'iceride' ? 'HALK SIĞINAĞI' : 'KÖZLÜPINAR · KORHARTU', npc: sivil });
  }

  /** Resmî görevli: konuşmanın başına işlevli seçenekleri gelir. */
  _resmiKonus(sivil) { return this._gorusme(sivil.kisi, { yer: YETKILI_YERI[sivil.resmi] ?? 'GARNİZON', npc: sivil, ek: yetkiliIsleri(sivil.resmi, this) }); }

  /** Dükkân: sahibiyle konuş, tezgâhtan al. */
  _dukkanaBak(eylem) {
    const pazar = eylem.dukkan === 'pazar' ? (PAZARCI[eylem.mal] ?? PAZARCI.sebze) : null;
    const npc = eylem.sivil ?? this.halk?.esnafBul(eylem.dukkan, this.oyuncu.konum);
    if (!npc && this.halk?.siviller.some((s) => s.dukkan === eylem.dukkan && s.durumKodu === 'oldu')) { this.hud.bildirim('DÜKKÂN KAPALI', 'Sahibi artık yok', 'uyari', 2600, 'dukkan'); return undefined; }
    const kisi = npc?.kisi ?? (pazar ? pazar[0] : ESNAF[eylem.dukkan]);
    if (!kisi) return undefined;
    if (this.isgal.kapali) { if (this.isgal.asama !== 'yara' || !npc) { this.hud.bildirim('DÜKKÂN KAPALI', 'Raflar boşaltılmış', 'uyari', 2600, 'dukkan'); return undefined; } return this._gorusme(TALAN_ESNAF(kisi), { yer: 'KÖZLÜPINAR · ÇARŞI', npc }); }
    const yer = { market: 'ÖZ KÖZLÜPINAR MARKET', bakkal: 'BAKKAL HÜSEYİN', firin: 'TAŞ FIRIN', kasap: 'KASAP DURMUŞ', eczane: 'ECZANE', berber: 'BERBER', terzi: 'TERZİ', manav: 'MANAV', kirtasiye: 'KIRTASİYE', cayevi: 'ÇAY OCAĞI', kiraathane: 'KIRAATHANE', bufe: 'MEYDAN BÜFESİ', pazar: 'PAZAR YERİ' }[eylem.dukkan] ?? 'ÇARŞI';
    return this._gorusme(gundemli(kisi), {
      yer: 'KÖZLÜPINAR · ' + yer, npc,
      ek: [{ metin: 'Tezgâha bakayım, neler var?', onemli: true, etiket: 'ALIŞVERİŞ', yap: (g) => this._tezgah(g, kisi) }]
    });
  }

  async _tezgah(g, kisi) {
    const d = this.diyalog;
    for (let i = 0; i < 12; i++) {
      const para = oyun.kunye.para;
      const m = await d.cevapSor([
        ...kisi.mal.map((x) => ({ metin: x.ad, deger: x, onemli: para >= x.f, etiket: x.f ? `${x.f} ₺` : 'PARASIZ' })),
        { metin: `Bu kadar yeter.  (Cebinde ${paraYaz(para)} var)`, deger: null }
      ]);
      if (d._atlandi) return 'bitir';
      if (!m) return undefined;
      if (m.f && !oyun.paraHarca(m.f)) {
        ses.arayuz('hata');
        await g.soyle(degisik('parasiz', PARASIZ));
        continue;
      }
      ses.arayuz('satinAlma');
      g._etki(m.e);
      const ek = [m.e.can ? `+${m.e.can} can` : '', m.e.moral ? 'birliğin morali yükseldi' : '', m.e.esya ? '5. yuvada' : ''].filter(Boolean).join(' · ');
      this.hud.bildirim(m.ad.toLocaleUpperCase('tr'), ek || 'Alındı', 'basari', 2600, 'dukkan');
      for (const x of (m.soz[0].startsWith('* ') ? m.soz : [degisik(kisi.k + m.ad, m.soz)])) if ((await g.soyle(x)) === 'atla') return 'bitir';
    }
    return undefined;
  }

  /** Sahadan sıhhiye paketi toplama: elin altındaysa oraya, yoksa çantaya. */
  _sihhiyePaketiAl(eylem) {
    const paket = eylem.paket; if (!this.dunya.sihhiyePaketleri?.al(paket)) return;
    const y = this.tecizhat.ver('sargi', { adet: 2 });
    this.hud.bildirim('SIHHİYE PAKETİ ALINDI', `${paket.yer} · ${y.no ? y.no + '. yuvada' : 'çantanda'} · ${y.adet} sargı`, 'basari', 3200, 'paket');
    ses.arayuz('sec');
  }

  fuzeMasasiAc(k = null) { this.girdi.kilidiBirak(); this.fuzeMasasi.ac(this, k); }
  /** Uzak savunmadan gelen telsiz raporu. */
  telsizRaporu(metin, denge) {
    if (denge < 0.6) {
      this.hud.bildirim('HAT ZORLANIYOR', metin, 'tehlike', 4200, 'uzakRapor');
    } else if (denge < 1) {
      this.hud.bildirim('TELSİZ', metin, 'uyari', 3600, 'uzakRapor');
    }
    /* Kıdemliler kötü gidişatta devreye girer. */
    this.kidemliler?.durumBildir?.(denge);
  }

  /** Merkez sığınaktaki komuta masasına geç. */
  _komutaMasasiAc(sekme = 'harita') {
    if (this.komutaMasasi.acik) return;
    this.komutaMasasi.sekme = sekme;
    const acildi = this.komutaMasasi.ac({
      birlik: this.birlik,
      dalgalar: this.dalgalar,
      dunya: this.dunya,
      takvim: this.takvim,
      oyuncu: this.oyuncu, harita: this.harita, karargah: this.karargah, motor: this.motor
    });
    if (!acildi) return;
    this.hud.goster(false);
    this.girdi.kilidiBirak();
  }

  /** Sığınak çelik kapısını aç/kapa. */
  _siginakKapisi(kapi) {
    const metin = kapi?.degistir?.();
    if (!metin) return;
    ses.kapi?.('demir', kapi.acik, kapi.dunyaKonum);
    this.hud.bildirim(metin, `${kapi.no} numaralı sığınak`, '', 1800, 'kapi');
    this.dunya._carpisanlariTazele?.();
  }

  /**
   * Çay ocağında F: eline bir bardak çay verilir (bir sonraki
   * basışta kahve). Bardak 5. yuvaya girer; sağ tık basılı
   * tutarak yudumlarsın.
   */
  _cayIc(eylem) {
    const sira = this._ocakSirasi = (this._ocakSirasi ?? 0) + 1;
    const anahtar = sira % 2 === 1 ? 'cay' : 'kahve';
    if (!this._icecekVer(anahtar)) return;
    this.oyuncu.canVer?.(4);
    ses.arayuz('bildirim');
    this.hud.bildirim(anahtar === 'cay' ? 'ÇAY ALINDI' : 'KAHVE ALINDI',
      (eylem.ad ?? 'ÇAY OCAĞI') + ' · sağ tık basılı tut, yudumla', 'basari', 3200, 'ocak');
    this.hud.envanteriGuncelle(this.tecizhat.seritVerisi());
  }

  /** Bardağı ele verir (5. yuva). */
  _icecekVer(anahtar) {
    const tz = this.tecizhat;
    tz.ver(anahtar, { adet: 1, kusan: true });
    const aktif = tz.aktif;
    if (aktif?._ic) { aktif._ic.kalanYudum = aktif.tanim.yudumSayisi ?? 5; aktif._ic.bar = 0; }
    return true;
  }

  /** Meydandaki çeşmeden su. */
  _suIc(eylem) {
    this.oyuncu.canVer?.(6);
    ses.arayuz('bildirim');
    this.hud.bildirim('SU İÇİLDİ', 'Meydan çeşmesi · +6 can', 'basari');
  }

  /* ------------------------------------------------------------
     Kışladan asker alma
     ------------------------------------------------------------ */
  /** Kışla önündeki asker: sağ tıkta doğrudan hatta gider. */
  _adayiHattaYolla(aday) { if (!aday || !this.birlik?.orduyaKat(aday)) return; ses.arayuz('sec'); this.hud.birlikSesi(aday.ad, rastgeleSec(['Emredersiniz paşam, hatta gidiyorum.', 'Anlaşıldı. Koşuyorum.', 'Tamam paşam, yerimi alırım.'])); }
  /** F: nereye gidecek? Konuşma açılmaz, yalnız yer sorulur. */
  _askeriOrduyaKat(aday) {
    if (!aday || !this.birlik) return; const Y = (x, z) => new THREE.Vector3(x, 0, z), yolla = (L, is) => { const G = L.filter((a) => this.birlik.orduyaKat(a)); if (!G.length) return; is?.(G); this.hud.birlikSesi(G[0].ad, G.length > 1 ? 'Emredersiniz! Hepimiz yola çıkıyoruz.' : 'Emredersiniz paşam.'); }, git = (x, z, tur = 'savun') => (G) => this.ordu.emir(G, tur, { nokta: Y(x, z), kosar: true });
    let hepsi = false; const kim = () => (hepsi ? [...this.birlik.adaylar] : [aday]);
    this.hizliSecim.ac({ baslik: () => (hepsi ? `Sıradaki ${this.birlik.adaylar.length} asker nereye gitsin?` : `${aday.ad} nereye gitsin?`), secenekler: () => [
      { ad: 'Hat, ana geçit', is: () => yolla(kim(), null) }, { ad: 'Hat, sol kanat', is: () => yolla(kim(), git(-70, 12)) }, { ad: 'Hat, sağ kanat', is: () => yolla(kim(), git(70, 12)) }, { ad: 'Köyün içi, ikinci hat', is: () => yolla(kim(), git(0, 52)) }, { ad: 'Kasaba', is: () => yolla(kim(), git(0, 196)) }, { ad: 'Füze üssü', is: () => yolla(kim(), git(132, 160)) }, { ad: 'Benimle gelsin', is: () => yolla(kim(), (G) => this.ordu.emir(G, 'takip', {})) }, { ad: 'Sığınakta beklesin', is: () => yolla(kim(), (G) => this.ordu.emir(G, 'siginak')) },
      ...(hepsi ? [] : [{ ad: 'Sicili ve rütbesi', is: () => this.sicilAc(aday) }]), { ad: hepsi ? 'Yalnız bu asker' : 'Sıradakilerin hepsi', ayar: true, is: () => { hepsi = !hepsi; } }] });
  }

  /* ------------------------------------------------------------
     Hastanede hâl hatır sorma: iyi söz tedaviyi kısaltır
     ------------------------------------------------------------ */
  _halHatirSor(asker) {
    if (!asker) return undefined;
    const kalan = Math.max(0, Math.round(asker.tedaviKalan));
    return this._gorusme(hastaKisisi(asker), { yer: `SAHRA HASTANESİ · TABURCUYA ${kalan} SN`, npc: asker, hedef: asker });
  }

  /** Emir çarkından: askerle sohbet. */
  _askerleKonus(asker) {
    if (!asker?.canli) return undefined;
    const kisi = askerKisisi(asker), ic = asker._bs || this.dunya.siginaktaMi(asker.konum.x, asker.konum.y, asker.konum.z);
    const G = this._gorusme(ic ? { ...kisi, konular: [...SIGINAK_LAF, ...(kisi.konular ?? [])] } : kisi, { yer: ic ? 'SIĞINAK' : 'HAT · ' + (this.takvim?.baslik ?? 'MEVZİ'), npc: asker }); Promise.resolve(G).then(() => this.ajanlar?.sohbetSozu(asker)); return G;
  }

  /* ------------------------------------------------------------
     General: rapor verir, emir alır. Emirler konuşmanın içinden
     verilir; aynı emirler telsizde ve masada da vardır.
     ------------------------------------------------------------ */
  _generalEmirleri() {
    const S = this.siginma, N = this.nukleer, d = this.devlet, em = (metin, etiket, f, son = true) => ({ metin, etiket, onemli: true, yap: async (g) => { const [m, bit] = await f(g); if (m) await g.oyna(m); return bit ?? son ? 'bitir' : undefined; } });
    return [
      { metin: 'Kasada ne kadar birikti?', etiket: 'KASA', onemli: d.kasaToplam > 0, yap: async (g) => { const n = d.kasaToplam; if (n <= 0) { await g.oyna(degisik('kasaYok', KASA.yok)); return; } await g.oyna([degisik('kasaVar', KASA.var(sayiBicim(n))), { s: [['Ödeneğime aktarın.', (() => { const s = d.kasaAktar(); ses.arayuz('satinAlma'); this.hud.bildirim('ÖDENEK AKTARILDI', `+${paraYaz(s.toplam)}`, 'basari'); return degisik('kasaAktar', KASA.aktar); })], ['Yarısını askere dağıtın.', (() => { const s = d.kasaAktar(0.5); d.etki({ halk: 4, askerMoral: 1 }); ses.arayuz('satinAlma'); this.hud.bildirim('ÖDENEK AKTARILDI', `+${paraYaz(s.toplam)}, kalanı askere`, 'basari'); return 'Bunu kendim dağıtacağım Başkanım. Yüzlerini görmek istiyorum.'; })], ['Dursun kasada.', ['Durur. Anahtarı bende.']]] }]); } },
      S.halk === 'iceride' ? em('Halk sığınaktan çıkabilir.', 'EMİR', async () => { const h = S.halkCik(); return [h ?? 'Emredersiniz. Kapıları açtırıyorum.', !h]; }) : em('Halkı sığınağa alın.', 'EMİR', async () => { const h = S.halkGir(); return [h ?? 'Emredersiniz Başkanım. Siren çalıyor, görevliler çarşıya iniyor.', !h]; }),
      ...(N.hazir ? [em('Tufan emrini veriyorum.', 'NÜKLEER', async (g) => { await g.oyna(['...', 'Hedefi masanızda seçeceksiniz. Orada bir kere daha soracağım Başkanım. Usul böyle.']); setTimeout(() => this.makam.ac('tufan'), 500); return [null, true]; })] : N.uretim > 0 ? [] : [em('Tufan\'ın başlığını hazırlatın.', 'NÜKLEER', async (g) => { const s = await g.oyna(['Kırk bin lira ister. Bir de insanın içine oturur. Emin misiniz?', { s: [['Hazırlatın.', (() => { const h = N.uret(); return h ?? 'Emredersiniz. Atom merkezine haber veriyorum.'; })], ['Vazgeçtim.', ['İyi ettiniz diyemem, ama rahatladım.']]] }]); void s; return [null, false]; }, false)])
    ];
  }
  async _komutanaRapor() {
    if (this._raporda || this.bitti || this.diyalog?.aktif) return;
    this._raporda = true; const d = this.diyalog, c = this._sohbetBaglami(), n = oyun.bekleyenHesap.kill, R = GENERAL_RAPOR;
    this.girdi.kilidiBirak(); this._sohbetBasla(this.komutan?.asker); d.ac({ yer: (this.komutan?.siginakta ? 'Kışla sığınağı · ' : 'Karargâh çadırı · ') + this.dunya.zaman.saatMetni, portre: 'yuz' });
    const iv = this.modAdi === 'cephe' ? this.itibar?.v ?? 50 : 50, soguk = kademe(iv) < 2, selamL = kademe(iv) === 2 ? [...SELAMLAMA[c.dilim], ...selamlama(iv, c.dilim)] : selamlama(iv, c.dilim); const giris = [degisik('gs' + kademe(iv) + c.dilim, selamL), degisik('grapor' + kademe(iv), raporla(iv, c, n, R)[0].map ? raporla(iv, c, n, R)[0] : raporla(iv, c, n, R))]; if (c.sizan > 0 && n > 0) giris.push(sizanSoz(iv, c.sizan, R));
    const g = new Sohbet(d, { ...(soguk ? { ...GENERAL, ...SOGUK } : { ...GENERAL, konular: [...GENERAL.konular, ...EK_KONULAR].sort((a, b) => ((a.k.charCodeAt(0) * 7 + this.takvim.gun * 13) % 11) - ((b.k.charCodeAt(0) * 7 + this.takvim.gun * 13) % 11)) }), tanis: null, selam: { gun: ['...'] } }, c, (e) => this._sohbetEtkisi(e));
    try { const s = await g.oyna(giris); if (s !== 'bitir') await g.konularaGec({ ek: this._generalEmirleri(), cikis: 'Bu kadar. Göreve devam.' }); } catch (e) { console.warn('Rapor yarıda kaldı', e); }
    this._raporuBitir();
  }

  _raporuBitir() {
    this._raporda = false;
    this.diyalog.kapat?.();
    this._sohbetBitir(this.komutan?.asker);
    if (this.aktif && !this.bitti && oyun.durum === DURUM.OYUN) this.girdi.kilitle();
  }

  /* ------------------------------------------------------------
     Uyku: saat ilerler, can dolar, dalgalar bekler
     ------------------------------------------------------------ */
  /** Yatağa uzan, uyu, aynı yatakta uyan (bkz. Bilinc.js). */
  _uyu(eylem) { return this.bilinc.uyu(eylem); }

  /** Aktif silahı anında kullanılabilir hâle getirir. */
  _silahiHazirEt() {
    const silah = this.tecizhat.aktif;
    if (!silah) return;
    silah.kok.visible = true;
    silah.sarjorDegistiriyor = false;
    silah.savuruyor = false;
    silah.denetliyor = false;
    silah.cekiliyor = false;
    silah.cekmeIlerleme = 1;
    silah.hazir = true;
    silah.sonAtes = -1e9;
    silah.durusuSifirla?.();
  }

  /** Uyku sırasında baskın: siren çalar, oyuncuyu kaldırır. */
  _uykudanUyandir() {
    if (!this._uyuyor || this._uykuKesildi) return;
    this._uykuKesildi = true;
    const metin = $('#uyku-metin');
    if (metin) metin.innerHTML = 'UYAN ASKER!<small>Sınırdan siren geliyor</small>';
  }

  _marketAc() {
    oyun.durumaGec(DURUM.MARKET);
    this.girdi.kilidiBirak();
    this.market.ac(this.tecizhat, this.oyuncu);
  }

  _havaDestegiGirdisi(dt, g) {
    const kod = ayarlar.al('havaDestegi');
    if (g.bubasildi.has(kod)) {
      if (this.kuvvet.yok('heli')) return true;
      this._havaTusBasili = true;
      this._havaTusSure = 0;
      this._havaKomutaTetiklendi = false;
    }

    if (this._havaTusBasili && g.kodBasili(kod)) {
      this._havaTusSure += dt;
      if (this._havaTusSure >= 0.32 && !this._havaKomutaTetiklendi) {
        this._havaKomutaTetiklendi = true;
        this._havaKomutunuBaslat();
      }
      return true;
    }

    if (this._havaTusBasili && g.bubirakildi.has(kod)) {
      this._havaTusBasili = false;
      if (this._havaKomuta) this._havaKomutunuBitir(true);
      else if (!this._havaKomutaTetiklendi) this._telsizleHavaDestegiCagir();
      return true;
    }
    return this._havaKomuta;
  }

  /* ------------------------------------------------------------
     U — TAARRUZ UÇAĞI

     Helikopterden (G) ayrı bir destek: daha uzun bekleme, daha
     sert vuruş. Uçak alçak geçiş yapıp güdümlü füze bırakır;
     görev süresi boyunca HUD'da sayaç işler.
     ------------------------------------------------------------ */
  _ucakGirdisi(g) {
    const kod = ayarlar.al('ucakDestegi') ?? 'KeyU';
    if (!g.bubasildi.has(kod)) return false;
    this._ucagiCagir();
    return true;
  }

  /** Kurulu füze aracının hedef ekranı. */
  aracAtisAc(a) { this.girdi.kilidiBirak(); this.aracAtis.ac(this, a); }

  _ucagiCagir(hedefler = null) {
    if (this.kuvvet.yok('ucak')) return false;
    const u = this.havaDestegi.ucus;
    if (!u.hazir) {
      this.hud.bildirim(u.dustu ? 'UÇAK DÜŞÜRÜLDÜ' : 'UÇAK GÖREVDE', u.dustu ? `Yedek uçak ${Math.ceil(u.yenilemeSure / 60)} dakikaya hangarda` : u.metin, 'uyari');
      ses.arayuz('hata');
      return false;
    }
    const bekleme = UCAK_BEKLEME;
    if ((this.ucakSayaci ?? 0) < bekleme) {
      const kalan = Math.ceil(bekleme - (this.ucakSayaci ?? 0));
      const dk = Math.floor(kalan / 60), sn = kalan % 60;
      this.hud.bildirim('UÇAK HAZIR DEĞİL',
        dk > 0 ? `${dk} dk ${sn} sn sonra havalanır` : `${sn} saniye sonra havalanır`, 'uyari');
      ses.arayuz('hata');
      return false;
    }
    this.ucakSayaci = 0;

    /* Haritada işaretlenmiş hedefler varsa onlara, yoksa en
       yoğun düşman kümesine gider. */
    hedefler ??= this.harita.havaHedefleriniAl?.() ?? [];
    this.havaDestegi.cagir('ucak', hedefler[0] ?? null, hedefler);
    this.hud.bildirim('UÇAK MOTOR ÇALIŞTIRIYOR',
      'Havalimanından kalkacak, yarım dakikaya hedefin üstünde', 'basari');
    this.hud.altyazi('SEN: Hava unsuru, hedef bölgeyi vur!', 2200);
    return true;
  }

  _havaKomutunuBaslat() {
    if (this.havaDestegi.aktif) {
      this.hud.bildirim('HAVA DESTEĞİ GÖREVDE', 'Yeni görev için dönüşü bekle', 'uyari');
      return;
    }
    if ((this.havaSayaci ?? 0) < HAVA_BEKLEME) {
      const kalan = Math.ceil(HAVA_BEKLEME - (this.havaSayaci ?? 0));
      this.hud.bildirim('HAVA DESTEĞİ HAZIR DEĞİL', `${kalan} saniye sonra hazır`, 'uyari');
      ses.arayuz('hata');
      return;
    }

    this._havaKomuta = true;
    this._havaHaritaKendisiAcildi = !this.harita.buyukAcik;
    this.harita.havaDestekModuAyarla(true);
    if (this._havaHaritaKendisiAcildi) this.harita.buyukAc();
    this.girdi.kilidiBirak();
  }

  _havaKomutunuBitir(cagir) {
    const hedefler = cagir ? this.harita.havaHedefleriniAl() : [];
    this.harita.havaDestekModuAyarla(false);
    if (this._havaHaritaKendisiAcildi && this.harita.buyukAcik) this.harita.buyukKapat();
    this._havaKomuta = false;

    if (cagir && hedefler.length) this._telsizleHavaDestegiCagir(hedefler);
    else if (cagir) this.hud.bildirim('HEDEF İŞARETLENMEDİ', "G'yi basılı tutup en az bir nokta seç", 'uyari');

    if (this._havaHaritaKendisiAcildi && this.aktif && !this.bitti) this.girdi.kilitle();
    this._havaHaritaKendisiAcildi = false;
  }

  _silahInceleGoster(silah) {
    const panel = $('#silah-inceleme');
    const takviyeler = oyun.kunye.takviyeler?.[silah.anahtar] ?? [];
    $('#si-baslik').textContent = silah.tanim.tamAd ?? silah.tanim.ad;
    $('#si-ozet').textContent = silah.tanim.sarjorsuz
      ? 'YAKIN DÖVÜŞ · ' + silah.tanim.hasar + ' HASAR'
      : `${silah.sarjordaki} / ${silah.yedek} MERMİ · ${silah.atisModu} · ${silah.tanim.atisHizi} RPM`;
    const menzil = silah.tanim.menzil;
    const menzilMetni = typeof menzil === 'number'
      ? `${menzil} M`
      : menzil ? `${menzil.tam}–${menzil.dusus} M` : 'YAKIN';
    const detay = silah.tanim.sarjorsuz
      ? `MENZİL · ${menzilMetni}`
      : `HASAR · ${silah.tanim.hasar}  /  ETKİLİ MENZİL · ${menzilMetni}  /  ŞARJÖR · ${silah.tanim.sarjor}`;
    $('#si-detay').textContent = detay;
    $('#si-takviyeler').textContent = takviyeler.length
      ? 'TAKVİYELER · ' + takviyeler.map((anahtar) => TAKVIYELER[anahtar]?.ad ?? anahtar).join(' · ') + ' · DEĞİŞTİR: SİLAH DEPOSU'
      : 'TAKVİYE TAKILI DEĞİL · EKLEMEK İÇİN SİLAH DEPOSU';
    panel.classList.add('aktif');
    this._silahInceleTimer = 4;
  }

  _havaDestegiCagir(isaretliHedefler = []) {
    if (this.havaDestegi.aktif) {
      this.hud.bildirim('HAVA DESTEĞİ GÖREVDE', '', 'uyari');
      return false;
    }
    if ((this.havaSayaci ?? 0) < HAVA_BEKLEME) {
      const kalan = Math.ceil(HAVA_BEKLEME - (this.havaSayaci ?? 0));
      this.hud.bildirim('HAVA DESTEĞİ HAZIR DEĞİL', `${kalan} saniye sonra hazır`, 'uyari');
      ses.arayuz('hata');
      return false;
    }
    this.havaSayaci = 0;

    /* G'ye basınca HELİKOPTER kalkar — oyuncunun beklentisi bu.
       Haritada hedef işaretlendiyse ve uçak açıldıysa (3. dalga)
       noktasal füze geçişi yapılır. Topçu yalnızca kendiliğinden
       gelen destekte kullanılır. */
    const d = this.dalgalar.dalga;
    const tur = (isaretliHedefler.length && d >= 3 && this.havaDestegi.ucus.hazir) ? 'ucak' : 'helikopter';
    this.havaDestegi.cagir(tur, isaretliHedefler[0] ?? null, isaretliHedefler);
    return true;
  }

  /** Elde silah ve el görünmemeli mi: direksiyonda, uçakta, ağır silahta, başka bir işin başında. */
  silahGizliMi() { return (!!this.filo.binili && !this.filo.sigara) || (!!this.pilot.binili && !(this.pilot.arka?.no >= 0)) || !!this.agir.basinda || !!this.oyuncu.ozel || !!this.hareket._gizledi || !!this.disGorunum?.gorunen || document.body.classList.contains('temiz-cekim'); }
  /** Seçili yuvada alet varsa ve el boşsa alet ele gelir. */
  _aletAl() { const T = this.tecizhat, a = T.aktif?.alet; if (this._aletY !== T.aktifYuva) { this._aletY = T.aktifYuva; if (a && ALETLER.includes(this._telsizElde) && this._telsizElde !== a) this._telsizEldeAyarla(false); } if (!a || this._telsizElde || this.harita.buyukAcik) return; if (a === 'durbun') this.elDurbun.al(); else this._telsizEldeAyarla(a); }
  /** 7 ve 8: ele al; elindeyse bırak, silaha dön. */
  _aletTus(a) { if (this._telsizElde !== a) { if (a === 'durbun') this.elDurbun.al(); else this._telsizEldeAyarla(a); return; } this._telsizEldeAyarla(false); this.tecizhat.aletBirak(); }
  /** @param {boolean|'olcer'} gorunur true telsiz, 'olcer' radyasyon ölçer */
  _telsizEldeAyarla(gorunur) {
    if (this._telsizElde === gorunur) return;
    this._telsizElde = gorunur;
    this.telsizModeli.elde(gorunur === true); this.olcerModeli.elde(gorunur === 'olcer'); this.tusluTel?.m.elde(gorunur === 'tuslu'); if (gorunur !== 'tuslu') this.tusluTel?.kapat();
    $('#telsiz-kisayol')?.classList.toggle('aktif', gorunur === true); $('#olcer-kisayol')?.classList.toggle('aktif', gorunur === 'olcer'); $('#durbun-kisayol')?.classList.toggle('aktif', gorunur === 'durbun');
    if (gorunur) this.tecizhat.aktif?.kaldir();
    else this.tecizhat.yenidenKus();
  }

  /** Ş: telsizle sıhhiye ister. Yaralı yoksa kimse yola çıkmaz (bkz. Sihhiye.js). */
  _sihhiyeCagir() {
    if (this.online.acik) { this.hud.altyazi('Vurulup düşersen ekrandan sıhhiyeci çağırırsın. Yanındaki biri de seni kaldırabilir.', 4200); return; }
    if (this._havaRadyoKomutu) return; const e = this.sihhiye.engel(); if (e) { this.sihhiye._merkez(e); return; }
    const telsizSeciliydi = this._telsizElde; if (telsizSeciliydi !== true) this._telsizEldeAyarla(true); this.telsizModeli.konus(true); ses.telsiz(true);
    this.hud.altyazi(this.sihhiye.senYarali ? 'SEN: Sıhhiye! Vuruldum, bulunduğum yere!' : 'SEN: Sıhhiye! Yaralımız var, çabuk!', 1500);
    this._havaRadyoKomutu = { asama: 'konusma', kalan: 0.95, telsizSeciliydi, is: () => this.sihhiye.gonder() };
  }

  _telsizleHavaDestegiCagir(hedefler = []) {
    if (this.kuvvet.yok('heli')) return false;
    if (this._havaRadyoKomutu) return;
    if (this.havaDestegi.aktif || (this.havaSayaci ?? 0) < HAVA_BEKLEME) {
      this._havaDestegiCagir(hedefler);
      return;
    }

    const telsizSeciliydi = this._telsizElde;
    if (!telsizSeciliydi) this._telsizEldeAyarla(true);
    this.telsizModeli.konus(true);
    ses.telsiz(true);
    this.hud.altyazi('KOMUTA: Hava desteği, koordinatlar gönderiliyor.', 1200);
    this._havaRadyoKomutu = { asama: 'konusma', kalan: 0.62, hedefler, telsizSeciliydi };
  }

  _havaRadyoKomutunuGuncelle(dt) {
    const komut = this._havaRadyoKomutu;
    if (!komut) return;
    komut.kalan -= dt;
    if (komut.kalan > 0) return;

    if (komut.asama === 'konusma') {
      ses.telsiz(false);
      if (komut.is) { komut.is(); komut.asama = 'kalkis'; komut.kalan = 0.5; return; }
      if (!this._havaDestegiCagir(komut.hedefler)) {
        this._havaRadyoKomutunuBitir();
        return;
      }
      komut.asama = 'kalkis';
      komut.kalan = 0.9;
      return;
    }
    this._havaRadyoKomutunuBitir();
  }

  _havaRadyoKomutunuBitir() {
    const komut = this._havaRadyoKomutu;
    if (!komut) return;
    this._havaRadyoKomutu = null;
    this.telsizModeli.konus(false);
    ses.telsiz(false);
    if (!komut.telsizSeciliydi) this._telsizEldeAyarla(false); else if (komut.telsizSeciliydi === 'olcer') this._telsizEldeAyarla('olcer');
  }

  /* ------------------------------------------------------------
     Ateş sonucu
     ------------------------------------------------------------ */
  _atesSonucu({ silah, yon, vurus, baslangic, namluDunya }) {
    if (this.online.acik) { this.online.atesSonucu({ silah, yon, vurus, baslangic, namluDunya }); return; }
    this.algi.ates((silah.tanim?.sesCarpan ?? 1) < 0.6);
    oyun.oturum.atilanMermi++;

    const bitis = vurus
      ? vurus.nokta.clone()
      : baslangic.clone().addScaledVector(yon, 320);
    this.balistik.izEkle(namluDunya ?? baslangic, bitis);

    this.oyuncu.sarsintiEkle(0.055 * (silah.tanim.ses === 'tufek' ? 1 : 0.7));

    { const y = this.dusmanSihhiye.mermi(baslangic, yon, vurus ? vurus.mesafe ?? vurus.nokta.distanceTo(baslangic) : 320); if (y) { y.sonNefes(); this.balistik.kanEfekti(y.konum.clone().setY(y.konum.y + 0.3), yon); this.hud.isabetIsareti(true, false); return; } }
    if (!vurus) return;

    if (vurus.hava) { vurus.hava.hasarAl(silah.tanim.hasar * (/keskin|nisanci/i.test(silah.tanim.sinif) ? 1.4 : 0.8)); this.balistik.isabetEfekti(vurus.nokta, vurus.normal, 'metal'); this.hud.isabetIsareti(!vurus.hava.canli, false); return; }
    if (vurus.tur === 'dunya') {
      this.balistik.isabetEfekti(vurus.nokta, vurus.normal, vurus.yuzey);
      return;
    }

    /* --- düşman isabeti --- */
    const d = vurus.dusman;
    const hasar = HILE.tekAtis ? 99999 : bolgeHasari(silah.tanim, vurus.bolge, vurus.mesafe) * (vurus.carpan ?? 1);
    if (vurus.canli) { const s = this.canlar.vur(d, hasar, { bolge: vurus.bolge, yon, ben: true }); this.balistik.kanEfekti(vurus.nokta, yon); this.hud.isabetIsareti(s.oldurdu, vurus.bolge === 'kafa'); return; }
    const sonuc = d.hasarAl(hasar, vurus.bolge, yon.clone(), silah.anahtar);

    if (!sonuc.oldurdu) this.algi.vuruldu(d);
    oyun.oturum.isabet++;
    oyun.oturum.hasarVerilen += sonuc.hasar;

    const kafa = vurus.bolge === 'kafa';
    this.balistik.kanEfekti(vurus.nokta, yon);
    this.hud.isabetIsareti(sonuc.oldurdu, kafa);
    this.hud.hasarSayisi(vurus.nokta, Math.min(hasar, 999), kafa);

    if (sonuc.oldurdu) this._dusmanOldu(d, silah.anahtar, kafa);
  }

  /* ------------------------------------------------------------
     Yakın dövüş
     ------------------------------------------------------------ */
  _yakinVurus(silah) {
    if (this.online.acik) { this.online.yakinVurus(silah); return; }
    const menzil = silah.tanim.menzil ?? 2.2;
    const kamKonum = this.motor.kamera.position;
    const ileri = this.oyuncu.ileriVektor;

    let enIyi = null, enIyiMesafe = Infinity;
    for (const d of this.dalgalar.dusmanlar) {
      if (!d.canli) continue;
      const hedef = this._geciciVektor.copy(d.konum).setY(d.konum.y + 1.1);
      const fark = this._geciciVektor2.copy(hedef).sub(kamKonum);
      const mesafe = fark.length();
      if (mesafe > menzil + 0.6) continue;
      fark.divideScalar(mesafe);
      if (fark.dot(ileri) < 0.55) continue;
      if (mesafe < enIyiMesafe) { enIyiMesafe = mesafe; enIyi = d; }
    }

    if (!enIyi) {
      for (const k of this.canlar.isindakiler(kamKonum, ileri, menzil + 0.6)) { const m = this._geciciVektor.copy(k.konum).setY(k.konum.y + 1.1).distanceTo(kamKonum); if (m < enIyiMesafe && m < menzil + 0.6) { enIyiMesafe = m; enIyi = k; } }
      if (enIyi) { const q = this._geciciVektor.copy(enIyi.konum).setY(enIyi.konum.y + 1.2); this.balistik.kanEfekti(q, ileri); ses.isabet('et', q); const s = this.canlar.vur(enIyi, silah.tanim.hasar * (silah.savurmaAgir ? 2.1 : 1), { yon: ileri, ben: true }); this.hud.isabetIsareti(s.oldurdu, false); }
      return;
    }

    /* arkadan vuruş kontrolü */
    const dusmanIleri = this._geciciVektor.set(Math.sin(enIyi.yaw), 0, Math.cos(enIyi.yaw));
    const oyuncuyaYon = this._geciciVektor2.copy(enIyi.konum).sub(this.oyuncu.konum).setY(0).normalize();
    const arkadan = dusmanIleri.dot(oyuncuyaYon) > 0.45;

    let hasar = silah.tanim.hasar * (silah.savurmaAgir ? 2.1 : 1);
    let kafa = false;
    if (HILE.tekAtis || (arkadan && silah.tanim.arkadanOldur)) {
      hasar = 99999;
      kafa = true;
    }

    const vurusNoktasi = this._geciciVektor.copy(enIyi.konum).setY(enIyi.konum.y + 1.2);
    const sonuc = enIyi.hasarAl(hasar, arkadan ? 'govde' : 'govde', this.oyuncu.ileriVektor.clone(), silah.anahtar);

    oyun.oturum.hasarVerilen += sonuc.hasar;
    this.balistik.kanEfekti(vurusNoktasi, this.oyuncu.ileriVektor);
    this.hud.isabetIsareti(sonuc.oldurdu, kafa);
    this.hud.hasarSayisi(vurusNoktasi, Math.min(sonuc.hasar, 999), kafa);
    ses.isabet('et', vurusNoktasi);

    if (sonuc.oldurdu) this._dusmanOldu(enIyi, silah.anahtar, arkadan);
  }

  /* ------------------------------------------------------------
     Öldürme
     ------------------------------------------------------------ */
  _dusmanOldu(dusman, silahAnahtari, kafa) {
    this.dalgalar.oldurmeKaydet(dusman);

    let odul = dusman.tur.odul * ayarlar.zorluk.oduCarpan;
    if (kafa) odul *= 1.25;
    if (silahAnahtari === 'bicak') odul *= 1.35;
    if (silahAnahtari === 'el') odul *= 1.6;
    odul = Math.round(odul);

    oyun.oldurmeKaydet({ kafa, silah: silahAnahtari, odul });

    this.hud.killAkisiEkle({
      tur: dusman.tur.ad + (kafa ? (silahAnahtari === 'bicak' ? ' · ARKADAN' : ' · KAFA') : ''),
      odul, kafa, silah: silahAnahtari
    });

    // elit düşman bildirimi
    if (dusman.tur.elit) {
      this.hud.bildirim('HÜCRE SORUMLUSU ETKİSİZ', `+${paraYaz(odul)}`, 'basari');
    }
  }

  /** Düşmanın boş bıraktığı araca binildi. */
  _cephaneGanimeti() { this.tecizhat.cephaneyiTamamla(); this.hud.envanteriGuncelle(this.tecizhat.seritVerisi()); ses.sarjor?.('tak'); this.hud.bildirim('GANİMET', 'Şarjörler ve yedekler doldu', 'basari', 2600, 'ganimet'); }
  /** Düşmanın cephaneliğinde ne varsa: silahı da, fişeği de alınır. */
  _silahGanimeti(ulke) {
    const V = ulke === 'kas' ? [['kas47', 'Bezle sarılmış çöl tüfeği'], ['kasr', 'Yetmiş beş fişeklik hafif makineli'], ['kasdrg', 'Dört büyüten çöl nişancısı'], ['rpg7', 'Omuz roketatarı']] : [['vk9', 'Piyadelerinin ana tüfeği, dürbünlü'], ['vk3', 'Komandolarının susturuculu kısası'], ['vk60', 'Yüzlük tamburlu ağır makineli'], ['vks', 'Yarı otomatik nişancı tüfeği']];
    this.hizliSecim.ac({ baslik: ulke === 'kas' ? 'Kasraq cephaneliği' : 'Volkarya cephaneliği', secenekler: [...V.filter(([a]) => SILAHLAR[a]).map(([a, not]) => ({ ad: SILAHLAR[a].ad, not: oyun.silahSahip(a) ? 'Zaten sende, eline alırsın' : not, is: () => { const yeni = !oyun.silahSahip(a); oyun.silahAl(a); this.tecizhat.ver(a, { kusan: true }); this.hud.envanteriGuncelle(this.tecizhat.seritVerisi()); ses.sarjor?.('tak'); if (yeni) { this.itibar?.degis?.(0.5, 'Ele geçirilen silah'); this.hud.bildirim(`${SILAHLAR[a].ad} ARTIK SENİN`, 'Düşman silahı envanterine geçti', 'basari', 4600, 'ganimet'); } } })), { ad: 'Yalnız fişek al', not: 'Bütün şarjörler dolar', is: () => this._cephaneGanimeti() }] });
  }
  _aracGanimet(a, ulke) { this.hud.bildirim('ARAÇ ELE GEÇİRİLDİ', `${a.ad} artık bizim`, 'basari', 4200, 'ganimet'); if (ulke !== 'kas') this.maresal.moral -= 3; ses.arayuz?.('al'); this.itibar?.degis?.(0.6, 'Ele geçirilen araç'); }
  _puskurtuldu() {
    this.hud.bildirim('BASKIN PÜSKÜRTÜLDÜ', 'Hat sakin. Tetikte kal.', 'basari');
  }

  /* ------------------------------------------------------------
     Sızma
     ------------------------------------------------------------ */
  _sizmaOldu(dusman) {
    this.dalgalar.sizmaKaydet();
    oyun.oturum.sizan = this.dalgalar.sizan; this.itibar.sizdi();
    /* Hat bir sayı dolunca düşmez: geçen düşman göndere yönelir. */
    this.isgal.sizdi(dusman);
  }

  /* ------------------------------------------------------------
     Baskın sireni
     ------------------------------------------------------------ */
  _sirenCal(dalga) {
    const nokta = this._sirenNokta ?? (this._sirenNokta = new THREE.Vector3());
    this.dunya.gecisNoktasi(0, nokta);         // sınır kapısı
    const sure = dalga >= 10 ? 11 : 8;
    ses.siren(nokta, sure);

    const mesafe = this.oyuncu.konum.distanceTo(nokta);
    this.hud.bildirim('BASKIN',
      mesafe > 140 ? 'Sınır kapısından siren duyuluyor' : 'Sınır kapısında hareketlilik var',
      'tehlike');

    // uyuyorsa uyandır
    if (this._uyuyor) this._uykudanUyandir();
  }

  /* ------------------------------------------------------------
     Görev sonu
     ------------------------------------------------------------ */
  /** Kasabaya düşen her patlama: vatandaş yaralanır, sedye yola çıkar. */
  _halkiVur(p, R) {
    const n = this.halk?.patladi(p, R) ?? 0; if (!n) return; this.halk.panik(p, 80); const ben = this.zaman - (this._benAttim ?? -99) < 3; if (this.kidemliler) this.kidemliler.moral -= ben ? n * 1.5 : n * 0.5; if (this.zaman - (this._yaraliSoz ?? -99) < 25) return; this._yaraliSoz = this.zaman;
    setTimeout(() => { if (!this.aktif || this.bitti) return; if (ben) this.hud.generalMesaji(rastgeleSec(['Başkanım, kasabaya düştü! Bizim insanımıza düştü. Lütfen ateşi kesin.', 'Başkanım, kendi vatandaşımızı vurduk. Sedyeleri yolladım. Bunu nasıl anlatacağız bilmiyorum.']), { sure: 5200, alt: 'TELSİZ' }); else this.hud.altyazi(rastgeleSec(['TELSİZ: Kasabada yaralı var, sedye yola çıktı.', 'TELSİZ: Vatandaş yaralandı, sıhhiye koşuyor.']), 3400); }, 1300);
  }
  /** Kim, neyle, nereden: "durduk yere öldüm" kalmasın. */
  _olumNedeni() {
    const s = this.oyuncu.sonVuran ?? {}, k = s.kaynak, m = k ? Math.round(k.distanceTo(this.oyuncu.konum)) : 0, N = (baslik, neden, son = 'Sıhhiyeciler seni sedyeyle sığınağa taşıyor.') => ({ baslik, neden, son });
    switch (s.tur) {
      case 'radyasyon': return N('RADYASYONDAN ÖLDÜN', this._filtreBitti && this.zaman - this._filtreBitti < 240 ? 'Giysinin filtresi doldu, dışarıda kaldın.' : 'Zehirli havada fazla kaldın.', 'Giysili sıhhiyeciler seni sığınağa indiriyor.');
      case 'nukleer': return N('TUFAN SENİ DE ALDI', 'Patlamaya çok yakındın.', 'Giysili sıhhiyeciler seni sığınağa indiriyor.');
      case 'dusme': return N('YÜKSEKTEN DÜŞTÜN', 'Ayağının altı boştu.'); case 'carpma': return N('ARAÇ ÇARPTI', 'Yolun ortasında kaldın.'); case 'yanma': return N('YANARAK ÖLDÜN', 'Alevlerin içinde kaldın.'); case 'kaza': return N('DÜŞEN ARAÇTAN ÇIKAMADIN', 'Yere çok sert çarptın.'); case 'gocuk': return N('GÖÇÜK ALTINDA KALDIN', 'Bina üstüne yıkıldı.');
      case 'patlama': return N('PATLAMADA ÖLDÜN', this._patlamaAdi ? `${this._patlamaAdi} yakınına düştü.` : m > 0 ? `${m} metre yanında patladı.` : 'Tam yanında patladı.');
      default: break;
    }
    const son = 'Sıhhiyeciler seni sığınağa taşıyor, hattı askerlerin tutuyor.'; if (k) { let en = null, u = 9; for (const d of this.dalgalar.dusmanlar) { const q = d.konum.distanceToSquared(k); if (q < u) { u = q; en = d; } } return N('VURULDUN', `${(en?.tur?.ad ?? 'Düşman').toLocaleLowerCase('tr-TR').replace(/^./, (h) => h.toLocaleUpperCase('tr-TR'))} seni ${m} metreden vurdu.`, son); } return N('YERE YIĞILDIN', 'Yaran ağırdı.', son);
  }
  /** Vurulup uyanınca: birlik hattı tutmuş, düşman geri çekilmiştir. */
  _hattiToparla() {
    for (const d of this.dalgalar.aktifDusmanlar) { if (d.garnizon) continue; if (d.konum.z > -50) { d.konum.z = -52 - Math.random() * 34; const y = this.dunya.yolAgi.acikYer(d.konum.x, d.konum.z, 14, true); if (y) d.konum.copy(y); d.konum.y = this.dunya.yukseklik(d.konum.x, d.konum.z); d.kok.position.copy(d.konum); d.rota = null; } }
    this.dalgalar.dogacakKalan = Math.floor(this.dalgalar.dogacakKalan * 0.5); const B = this.birlik; if (!B) return;
    for (const a of B.askerler) { if (a.durumKodu === 'yarali' || a.durumKodu === 'tasiniyor') a.hastaneyeYatir(B.bosYatak(), 25 + Math.random() * 40); else if (a.durumKodu === 'gorevde' && a.canli) { a.can = Math.max(a.can, a.enFazlaCan * 0.9); a.bastirilma = 0; } }
    for (let n = B.askerler.filter((a) => a.sahadaMi).length; n < 12; n++) { const y = B.adaylar.find((q) => q.gorev === 'aday'); if (!y || !B.orduyaKat(y)) break; }
  }
  async _oyuncuOldu() {
    if (this.bitti) return;
    if (this.surgun?.dustu()) return;      // esir düştü ya da kulübeye götürüldü
    this.bitti = true;
    /* araçta ya da havada vurulduysa yere alınır */
    if (this.siha.a) this.siha.birak('zorla'); this.siha.menuKapat(true); if (this.pilot.binili) { this.pilot._kaza(this.pilot.binili); this.pilot._parasutBit(); } if (this.filo.binili) this.filo.in(true); this.agir.in(true);
    if (this.oyuncu.konum.y > this.dunya.yukseklik(this.oyuncu.konum.x, this.oyuncu.konum.z) + 12) this.oyuncu.konum.y = this.dunya.yukseklik(this.oyuncu.konum.x, this.oyuncu.konum.z);
    this._olumSebebi = this._olumNedeni();
    this.sehitOldu = true;
    this.hedefIsareti.ayarla(null);
    this.sehitKonumu = this.oyuncu.konum.clone();
    this.uyuyor = false;
    this._uyuyor = false;
    this._uykuKesildi = false;
    this._havaRadyoKomutunuBitir();
    this._telsizEldeAyarla(false);
    this.tecizhat.aktif?.kaldir();
    $('#uyku-perde')?.classList.remove('aktif');
    /* Vurulmak harekâtı bitirmez: dünya kaydedilir, sığınakta uyanılır. */
    if (this.modAdi === 'cephe' && this.dalgalarAcik !== false) oyun.oturumKaydet({ ...this._oturumVerisi(), olum: true }, true);
    oyun.gorevBitti(false);
    this.girdi.kilidiBirak();
    ses.muzik(null);
    this.dunya.alarmAyarla(false);
    this.motor.silahGoster = false;
    this.hud.goster(false);
    oyun.durumaGec(DURUM.GOREV_SONU); const S = Object.fromEntries(this._istatistikler()); this.olaylar.olduBasla?.();
    /* düşüş, sesler, göz kapağı ve ekran: modes/Bilinc.js */
    await this.bilinc.olum({ baslik: this._olumSebebi.baslik, neden: this._olumSebebi.neden, son: this._olumSebebi.son }, this.oyuncu.sonVuran?.tur, [['Etkisiz', S['ETKİSİZ HÂLE GETİRİLEN']], ['Kafadan', S['KAFADAN İSABET']], ['İsabet', S['İSABET ORANI']], ['Süre', S['SÜRE']]]);
  }

  _gorevBasarili() {
    if (this.bitti) return;
    this.bitti = true;
    if (this.modAdi === 'cephe') oyun.oturumTemizle();   // hikâye, cephe kaydını silmesin
    oyun.gorevBitti(true);
    this.girdi.kilidiBirak();
    ses.muzik(null);
    this.dunya.alarmAyarla(false);
    if (this.bolum) this.olaylar.bolumTamamlandi?.(this.bolum.anahtar);
    setTimeout(() => {
      oyun.durumaGec(DURUM.GOREV_SONU);
      this.olaylar.gorevSonu?.({
        basarili: true,
        baslik: 'HAREKÂT BAŞARILI',
        altBaslik: this.bolum ? (this.bolum.sonuc ?? this.bolum.ad + ' tamamlandı') : 'Hat tutuldu',
        yenidenMetni: this.bolum ? (this.bolum.sonraki ? 'SONRAKİ BÖLÜM' : 'BÖLÜMÜ YENİDEN OYNA') : undefined,
        istatistikler: this._istatistikler()
      });
    }, 1400);
  }

  _gorevBasarisiz(baslik, altBaslik) {
    if (this.bitti) return;
    this.bitti = true;
    if (this.modAdi === 'cephe') oyun.oturumTemizle();   // hikâye, cephe kaydını silmesin
    oyun.gorevBitti(false);
    this.girdi.kilidiBirak();
    ses.muzik(null);
    this.dunya.alarmAyarla(false);
    setTimeout(() => {
      oyun.durumaGec(DURUM.GOREV_SONU);
      this.olaylar.gorevSonu?.({
        basarili: false, baslik, altBaslik,
        yenidenMetni: this.bolum?.adimlar ? 'KONTROL NOKTASINA DÖN' : undefined,
        istatistikler: this._istatistikler()
      });
    }, 1700);
  }

  _istatistikler() {
    const o = oyun.oturum;
    return [
      this.bolum?.adimlar
        ? ['ULAŞILAN AŞAMA', `${Math.min(this.senaryo.no + 1, this.bolum.adimlar.length)} / ${this.bolum.adimlar.length}`]
        : ['KARŞILANAN BASKIN', this.dalgalar.dalga],
      ['ETKİSİZ HÂLE GETİRİLEN', o.kill],
      ['KAFADAN İSABET', o.kafa],
      ['BIÇAK / YUMRUK', `${o.bicak} / ${o.yumruk}`],
      ['İÇERİ SIZAN', o.sizan],
      ['KAYIP / YARALI', `${o.sehit ?? 0} / ${o.yarali ?? 0}`],
      ['ORDUYA ALINAN ASKER', o.alinanAsker ?? 0],
      ['İSABET ORANI', oyun.isabetOrani.toFixed(1) + '%'],
      ['ATILAN MERMİ', o.atilanMermi],
      ['KAZANILAN PARA', paraYaz(o.para)],
      ['SÜRE', sureBicim((performance.now() - o.baslangic) / 1000)]
    ];
  }

  /* ------------------------------------------------------------
     Güncelleme
     ------------------------------------------------------------ */
  guncelle(dt, zamanToplam) {
    if (!this.aktif) return; const ag = this.online.acik; if (ag) this.online.once(dt); else this.bilinc.guncelle(dt); if (ag && !this.online.acik) return;

    /* Silah masası bütün ekranı kaplar; görmediğin düşman seni vurmasın
       diye o sırada oyun bekler (cephanelikte olduğu gibi). */
    const oyunda = ag || oyun.durum === DURUM.OYUN && !this.duraklatildi && !this.bitti && !this.atolye?.acik && !this.canta.acik;

    kolSaati(this.dunya.zaman.saat, performance.now() / 1000); this._girdiIsle(dt); if (ag) { if (!this.online.acik) return; this.girdi.sustur = this.online.mesgul; }
    if (!oyunda && this.bagirCarki.acik) this.bagirCarki.kapat(false); if (!oyunda && this.hareket.cark.acik) this.hareket.cark.kapat(false);

    if (!oyunda) {
      if (this._brifing) { this.zaman += dt; this.oyuncu.guncelle(dt, this.zaman); this.komutan.guncelle(dt, { zaman: this.zaman, oyuncu: this.oyuncu, kamera: this.motor.kamera }); this._yuzeDon(dt); this.dunya.guncelle(dt, zamanToplam, this.motor.kamera.position); return; }
      // ölüm / uyku animasyonu bitene kadar oyuncu güncellenmeye devam eder
      if (this.bitti && (this.oyuncu.cokme || this.oyuncu.uyku)) {
        this.zaman += dt;
        this.oyuncu.guncelle(dt, this.zaman);
        this.hud.guncelle(dt, {
          oyuncu: this.oyuncu, silah: null, tecizhat: this.tecizhat,
          dalgalar: this.dalgalar, para: oyun.kunye.para,
          zamanSistemi: this.dunya.zaman
        });
      }
      this.dunya.guncelle(0, zamanToplam, this.motor.kamera.position);
      return;
    }

    this.zaman += dt;

    /* Girdi kilidi güvenlik sayacı.
       _silahUyanisBekliyor uyanış/doğuş akışı sırasında girdiyi
       kapatır. O akış herhangi bir sebeple yarıda kalırsa kilit
       açık kalıyor ve oyuncu hiç ateş edemiyordu. Kilit hiçbir
       koşulda birkaç saniyeden uzun sürmemeli. */
    if (this._silahUyanisBekliyor) {
      this._uyanisKilidiSuresi = (this._uyanisKilidiSuresi ?? 0) + dt;
      if (this._uyanisKilidiSuresi > 6) {
        this._silahUyanisBekliyor = false;
        this._uyanisKilidiSuresi = 0;
        this._silahiHazirEt();
      }
    } else {
      this._uyanisKilidiSuresi = 0;
    }

    /* Hava desteği bekleme süresi dolar */
    const oncekiHava = this.havaSayaci ?? 0;
    if (!this.havaDestegi.aktif && oncekiHava < HAVA_BEKLEME) {
      this.havaSayaci = Math.min(HAVA_BEKLEME, oncekiHava + dt);
      if (oncekiHava < HAVA_BEKLEME && this.havaSayaci >= HAVA_BEKLEME) {
        if (this.kuvvet.acik('heli')) this.hud.bildirim('HAVA DESTEĞİ HAZIR', 'G ile helikopteri çağır', 'basari');
        ses.arayuz('sec');
      }
    }
    /* Taarruz uçağı bekleme süresi */
    const oncekiUcak = this.ucakSayaci ?? 0;
    if (this.havaDestegi.ucus.hazir && oncekiUcak < UCAK_BEKLEME) {
      this.ucakSayaci = Math.min(UCAK_BEKLEME, oncekiUcak + dt);
      if (oncekiUcak < UCAK_BEKLEME && this.ucakSayaci >= UCAK_BEKLEME) {
        if (this.kuvvet.acik('ucak')) this.hud.bildirim('TAARRUZ UÇAĞI HAZIR', 'U ile hava taarruzu iste', 'basari');
        ses.arayuz('sec');
      }
    }

    this.hud.havaSayaciGuncelle?.(
      kistir((this.havaSayaci ?? 0) / HAVA_BEKLEME, 0, 1),
      this.havaDestegi.aktif
    );
    this.hud.ucakSayaciGuncelle?.(
      kistir((this.ucakSayaci ?? 0) / UCAK_BEKLEME, 0, 1),
      !this.havaDestegi.ucus.hazir, 0, this.havaDestegi.ucus.metin
    );

    this._havaRadyoKomutunuGuncelle(dt);

    /* --- oyuncu --- */
    this.oyuncu.aktifSilah = this._telsizElde ? null : this.tecizhat.aktif;
    this._yuzeDon(dt);
    this.oyuncu.guncelle(dt, this.zaman); this.hareket.kare(dt);

    /* --- silah --- */
    const baglam = this.oyuncu.silahBaglami(this.zaman, this._baglamEk());
    this.tecizhat.guncelle(dt, baglam); if (ag) this.online.ara(dt);
    /* telsiz de aynı bağlamla oynasın: yürüyüş sallanması, koşu
       duruşu, nefes ve yatma silahla aynı hissi versin */
    this.tablet.guncelle(dt); this.telsizModeli.guncelle(dt, baglam); this.olcerModeli.guncelle(dt, baglam); if ((this.filo.binili && !this.filo.sigara) || this.agir.basinda) this.motor.silahGizle = true; this.hareket.saat.guncelle(dt); this.hareket.gozluk.guncelle(dt); this.disGorunum.guncelle(dt); this._sigaraEtki(dt); this.elDurbun.guncelle(dt, baglam); this.elDurbun.perde(); this.olcerModeli.olc(dt, this.nukleer.serpinti.burada, this.zaman);

    /* --- düşmanlar --- */
    this.oyuncu.siginakta = ag && this.oyuncu.konum.y < -30 || (this.dunya.siginaktaMi?.(this.oyuncu.konum.x, this.oyuncu.konum.y, this.oyuncu.konum.z) ?? false);
    this.algi.guncelle(dt); this.manga.guncelle(dt); this.canlar.guncelle(dt);
    this.dalgalar.guncelle(dt, {
      oyuncu: this.oyuncu, algi: this.algi, manga: this.manga,
      askerler: this.birlik?.askerler, dusmanlar: this.dalgalar.aktifDusmanlar,
      kamera: this.motor.kamera,
      zaman: this.zaman,
      balistik: this.balistik,
      sizmaOldu: (d) => this._sizmaOldu(d),
      dusmanAtesi: (d, konum, asker) => this._dusmanAtesi(d, konum, asker),
      iskaladi: (d) => this._iskalandi(d),
      patlama: (konum, yaricap) => { this.patlama.patlat(konum, yaricap, { sessiz: true }); this._patlama(konum); },
      roketAt: (d, n, h) => this.maresal.roket.at(n, h, { onPatla: (p, R, q) => this.maresal.patla(p, R, q) })
    });
    this.maresal.guncelle(dt); this.kasraq.guncelle(dt); this.itaat.guncelle(dt); this.mayin.guncelle(dt); this.egitim.guncelle(dt); this.anit.guncelle(dt); this.direnis.guncelle(dt);

    this.senaryo.guncelle(dt);
    if (this.bitti) return;
    this._yolGoster(dt);

    /* --- hava desteği --- */
    if (!this.serbestMod) this.sivilHava?.guncelle(dt, { balistik: this.balistik, kamera: this.motor.kamera });
    this.havaDestegi.guncelle(dt, {
      oyuncu: this.oyuncu,
      balistik: this.balistik
    });

    /* --- nokta işaretleme kipi --- */
    this._isaretKipiniGuncelle(dt);

    /* --- efektler --- */
    this.balistik.guncelle(dt); this.patlama.guncelle(dt); (this.ucakIzi ??= new UcakIzleri(this)).guncelle(dt, this.zaman);
    this.kovanlar.guncelle(dt); this.dokuntu.guncelle(this.motor.kamera.position);
    this.izmaritler?.guncelle(dt, this.oyuncu.konum); this.kiriklar?.guncelle(dt);

    /* --- dünya --- */
    /* Kameradan bakılıyorsa çim, ışık ve gölge o noktada açılır */
    const goz = this.komutaMasasi?.gozKonumu ?? (this.siha.a && this.siha.goz);
    this.dunya.guncelle(dt, zamanToplam, (this.radar.goz ?? goz) ?? this.motor.kamera.position);
    this.motor.golgeTakip(goz ?? this.oyuncu.konum);

    /* --- etkileşim hedefi ---
       Her karede tüm sandık/yapı listesini taramaya gerek yok;
       saniyede ~20 kez yeterli ve kare süresinden belirgin yük
       kalkıyor. */
    this._etkilesimSayaci = (this._etkilesimSayaci ?? 0) + dt;
    if (this._etkilesimSayaci >= 0.05) {
      const gecen = this._etkilesimSayaci;
      this._etkilesimSayaci = 0;
      this._etkilesimKontrol(gecen);
    }

    /* --- harita --- */
    this.savas.guncelle(dt); this.havaDefteri.guncelle(dt); this.radar.guncelle(dt); this.harita.guncelle(dt, this.dalgalar.dusmanlar);

    /* --- dost birlik --- */
    if (!this.serbestMod) this.halk?.guncelle(dt, { zaman: this.zaman, oyuncu: this.oyuncu });
    /* Sohbet ederken vurulursan konuşma kesilir, silah eline döner. */
    if (this._sohbetCan != null) {
      if (this.oyuncu.can < this._sohbetCan - 1) { this._sohbetCan = null; this.diyalog.atla(); this.hud.bildirim('ATEŞ ALTINDASIN', 'Konuşma yarıda kaldı', 'tehlike', 2600, 'sohbet'); }
      else this._sohbetCan = this.oyuncu.can;
    }
    if (!this.serbestMod) this.uzakSavunma?.guncelle(dt, { zaman: this.zaman });
    this.karargah?.guncelle(dt); this.dunya.kameraGucu = this.karargah?.duzey('kamera');
    if (!this.serbestMod) { this.kidemliler?.guncelle(dt); this.kidemliler?.suikastiIsle(dt); }
    /* Komuta odasının televizyonu ve harita pimleri için bağlam */
    this.dunya.komutaBaglami = {
      dusmanlar: this.dalgalar.dusmanlar,
      dostlar: this.birlik?.askerler ?? [],
      siviller: this.halk?.siviller ?? [], sihhiye: this.sihhiye.asker ? [this.sihhiye.asker] : [],
      oyuncu: this.oyuncu.konum
    };
    if (this.komutaMasasi?.acik) {
      this.komutaMasasi.guncelle(dt);
    }
    if ((this._ortamT = (this._ortamT ?? 0) - dt) <= 0) { this._ortamT = 0.5; const p = this.pilot.binili, D = this.dunya; ses.ortam({ gece: D.zaman.geceOrani ?? 0, ruzgar: Math.min(1.25, (D.zaman.aktifHava?.ruzgar ?? 0.3) * (D.zaman.es ?? 1)), yagmur: D.zaman.aktifHava?.yagmur ?? 0, yuksek: p?.havadaMi ? 0.6 : 0 }); }
    this.kuruma.guncelle(dt); this.kayip.guncelle(dt); this.sanayi.guncelle(dt); this.fabrika.guncelle(dt); this.okul.guncelle(dt); this.itibar.guncelle(dt); if (!ag) for (const p of this.filo.parklar) if (this.modAdi !== 'takilmaca') p.guncelle(dt); this.sevkiyat.guncelle(dt); this.zirhli.guncelle(dt); this.aracGorevi.guncelle(dt); this.filo.guncelle(dt); /* araçtan sonra: önce oturunca beden bir kare geride kalıp kasaya taşıyordu */ this.benlik.guncelle(dt); this.tahliye.guncelle(dt); this.pilot.guncelle(dt); this.siha.kare(dt); this.volkIha.guncelle(dt); this.tycoon.guncelle(dt); this.agir.guncelle(dt); this.patlayici.guncelle(dt); this.roketatar.guncelle(dt); this.dusmanSihhiye.guncelle(dt); this.yikim.guncelle(dt); this.dunya.esyaEtki?.guncelle(dt, this); this.ordu.guncelle(dt); this.telsiz.guncelle(dt); this.bagirCarki.isaret.guncelle(dt); this.fuzeler.guncelle(dt); this.fuzeMasasi.guncelle(dt); this.fuzeAraclari.guncelle(dt); this.dusmanFuze.guncelle(dt); this.elBombalari.guncelle(dt); this.aracAtis.guncelle(dt); this.siginma.guncelle(dt); this.kalkan.guncelle(dt); this.ozSavunma.guncelle(dt); this.havaAvi.guncelle(dt); this.nukleer.guncelle(dt); this.enkaz.guncelle(dt); this.olaylar.guncelle(dt); (this.surgun?.tuslu || this.surgun?.rejim) || this.devlet.guncelle(dt); this.makam.guncelle(dt); this.siginakOyunu.guncelle(dt); this.fuzeler.kameraUygula(dt); this.nukleer.kameraUygula(dt);
    this.takil.guncelle(dt); if (ag) this.online.sonra(dt); this.koruyucu.guncelle(dt); this.sihhiye.guncelle(dt);
    if (!this.serbestMod) this.birlik?.guncelle(dt, {
      oyuncu: this.oyuncu,
      halk: this.halk, dusmanlar: this.dalgalar.aktifDusmanlar, kislaKapali: this.isgal.surer,
      kamera: this.motor.kamera,
      zaman: this.zaman,
      elBombasi: (asker, hedef) => this.elBombalari.dene(asker, hedef),
      dostAtesi: (asker, namlu, hedef) => {
        this.balistik.izEkle?.(namlu, hedef.konum, 0.55); if (namlu.distanceToSquared(this.motor.kamera.position) > 6400) return; const s = Math.sin(asker.yaw), c = Math.cos(asker.yaw), p = (hiz, renk, boyut, sure, yercekimi, geri = 0) => this.balistik.parcacikEkle({ konum: geri ? namlu.clone().add(new THREE.Vector3(-s * geri, 0.02, -c * geri)) : namlu.clone(), hiz, renk: new THREE.Color(renk), boyut, sure, yercekimi, surukleme: 1 });
        p(new THREE.Vector3(s * 0.6, rastgele(0.1, 0.5), c * 0.6), 0xffd08a, rastgele(0.13, 0.22), 0.06, 0); p(new THREE.Vector3(s * 1.4 + rastgele(-0.2, 0.2), 0.5, c * 1.4), 0x9a958c, 0.1, 0.45, 0); /* kovan sağa düşer */ p(new THREE.Vector3(-c * 1.7 + rastgele(-0.3, 0.3), rastgele(1.4, 2.1), s * 1.7), 0xc79a3a, 0.02, 0.8, 9, 0.5);
      },
      dostOldurdu: (asker) => { asker.sicil.oldurme++; },
      dostCevap: (asker) => this.hud.altyazi(
        `${asker.ad}: ${rastgeleSec(['Ne vardı paşam?', 'Emrinizdeyim.', 'Söyle paşam.', 'Bir emriniz mi var?'])}`,
        2600
      )
    });

    if (!this.serbestMod) { (this.mola ??= new SigaraMolasi(this)).guncelle(dt); (this.selamlik ??= new Selamlik(this)).guncelle(dt); }
    if (!this.serbestMod) this.komutan?.guncelle(dt, {
      oyuncu: this.oyuncu, kamera: this.motor.kamera, zaman: this.zaman
    });

    this.dunya.yuruyenleriDenetle(this.dalgalar.dusmanlar, this.birlik?.askerler, this.birlik?.adaylar, this.halk?.siviller);

    this.dunya._pistDurumu = this.havaDestegi.helikopterDurum ?? 'park';

    /* --- HUD --- */
    /* Kışla ve hastane bölgesi uyarı alanı dışındadır: asker
       almaya ya da yaralı ziyaretine gidince sürekli "hatta dön"
       uyarısı çıkmasın. */
    this.hud.guncelle(dt, {
      oyuncu: this.oyuncu,
      silah: this.tecizhat.aktif,
      tecizhat: this.tecizhat,
      dalgalar: this.dalgalar,
      para: oyun.kunye.para,
      etkilesim: this._etkilesimMetni, etkilesimDiger: this.etkilesim?.digerleri,
      zaman: this.zaman,
      zamanSistemi: this.dunya.zaman
    });

    /* --- bayrak baskını --- */
    if ((this._mzT = (this._mzT ?? 0) - dt) <= 0) { this._mzT = 1.5; const bs = !!this.isgal?.surer || (this.dalgalar?.aktifDusmanlar?.length ?? 0) > 0 && this.dalgalar.dalgaDurumu === 'aktif', nk = (this.nukleer?.serpinti?.L?.length ?? 0) > 0, es = !!this.surgun?.acik; ses.parcaCal?.('baskin', bs && !nk && !es ? 1 : 0, 3); ses.parcaCal?.('esir', es ? 1 : 0, 5); ses.parcaCal?.('saha', !bs && !nk && !es ? 1 : 0, 6); }
    this.isgal.guncelle(dt); this.atomGorevi.guncelle(dt); this.aziz.guncelle(dt); this.aracUretim.guncelle(dt); this.aracEmir.guncelle(dt); if (!this.online?.acik) { this.ictima.guncelle(dt); this.ictima.hatirlat(); this.ceza.guncelle(dt); this.generalCagri.guncelle(dt); this.ajanlar.guncelle(dt); this.vilayet.guncelle(dt); this.yabanciPazar.guncelle(dt); this.surgun.guncelle(dt); } this.pilot.eskort.guncelle(dt); if (!ag) this.dusmanNukleer.guncelle(dt); if (this.modAdi === 'cephe' && !this.surgun?.tuslu) this.gorevler.guncelle(dt);

    /* --- harekât kaydı (10 sn'de bir) --- */
    this._kayitSayaci = (this._kayitSayaci ?? 0) + dt;
    if (this._kayitSayaci > 15) { this._kayitSayaci = 0; this._oturumKaydet(); }

    /* --- müzik yoğunluğu --- */
    this._muzikSayaci = (this._muzikSayaci ?? 0) + dt;
    if (this._muzikSayaci > 4) {
      this._muzikSayaci = 0;
      ses.yogunlukAyarla(this.dalgalar.yogunluk);
    }
  }

  /* ------------------------------------------------------------
     Cephe modunda yol gösterme

     Baskının son bir iki düşmanı, inen bayrak, esirler ve alınan
     görev ekranda işaretlenir. Hikâyede işareti Senaryo yönetir.
     ------------------------------------------------------------ */
  /** Duraklatma ekranındaki hedef satırı. */
  hedefMetni() {
    const d = this.dalgalar;
    if (this.serbestMod) return 'Harita boş, her şey açık. J masasından ne istersen yap.';
    const a = this.senaryo?.aktif ? this.senaryo.adim : null;
    if (a) return a.aciklama ?? a.baslik ?? 'Görevi sürdür.';
    if (d.dalgaDurumu === 'aktif') return d.dogacakKalan + d.aktifSayi > 0 ? `Baskını püskürt. ${d.dogacakKalan + d.aktifSayi} düşman kaldı.` : 'Hattı temizle.';
    if (this.isgal.asama === 'rehine' && this.isgal.bos) return 'Düşman boş kasabayı talan ediyor. Gir, dışarı at.'; if (this.isgal.asama === 'rehine') return this.isgal.temiz ? 'Kasaba temiz. Meydandaki esirleri çöz.' : 'Kasaba işgal altında. Meydandaki halkı kurtar.';
    if (this.isgal.asama === 'yuruyus') return 'Düşman kasabaya iniyor. Yollarını kes.';
    if (this.isgal.bayrakYok) return 'Göndere git, bayrağımızı yeniden çek.';
    if (this.olaylar.aktif) return this.olaylar.O.S.ad + '.';
    return this.gorevler.simdi ? this.gorevler.simdi.g.ad : 'Hat sakin. İstersen Garnizon Komutanlığı\'ndaki harekât subayından görev al.';
  }

  _yolGoster(dt) {
    if (this.online.acik) { const h = this.online.hedef; this.hedefIsareti.ayarla(h && this._geciciVektor2.set(h.x, this.dunya.yukseklik(h.x, h.z), h.z), h?.ad ?? '', 'gorev'); this.harita.gorevNoktasi = h ? { ...h, tur: 'gorev' } : null; }
    else if (!this.senaryo.aktif && !this.bolum?.adimlar) {
      const d = this.dalgalar;
      let hedef = null, etiket = '', tur = 'dusman';
      if (d.dalgaDurumu === 'aktif' && d.dogacakKalan === 0 && d.aktifSayi > 0 && d.aktifSayi <= 3) {
        this._sonDusmanSure = (this._sonDusmanSure ?? 0) + dt;
        if (this._sonDusmanSure > 14) {
          let m = Infinity;
          for (const x of d.aktifDusmanlar) { if (x.uzakta || x.garnizon || x.olay) continue;
            const k = x.konum.distanceToSquared(this.oyuncu.konum);
            if (k < m) { m = k; hedef = x.konum; }
          }
          etiket = 'KALAN';
        }
      } else this._sonDusmanSure = 0;
      const is = this.isgal.isaret ?? this.sanayi.isaret ?? this.olaylar.isaret, gy = this.gorevler.simdi?.g.yer?.(this);
      if (is) { [hedef, etiket] = is; tur = 'gorev'; } else if (!hedef && gy) { hedef = this._geciciVektor2.set(gy.x, this.dunya.yukseklik(gy.x, gy.z), gy.z); etiket = 'GÖREV'; tur = 'gorev'; }
      this.hedefIsareti.ayarla(hedef, etiket, tur);
      if (this.harita) this.harita.gorevNoktasi = hedef ? { x: hedef.x, z: hedef.z, tur } : null;
    }
    this.motor.kamera.updateMatrixWorld();
    this.hedefIsareti.guncelle(this.oyuncu.konum); this.pusula.guncelle(dt);
  }

  _dusmanAtesi(dusman, namluKonumu, asker = null) {
    // namlu alevi parçacığı
    this.balistik.parcacikEkle({
      konum: namluKonumu,
      hiz: new THREE.Vector3(rastgele(-0.4, 0.4), rastgele(0.2, 0.7), rastgele(-0.4, 0.4)),
      renk: new THREE.Color(0xffc070),
      boyut: 0.16, sure: 0.09, yercekimi: 0, surukleme: 1
    });
    // izleyici mermi (oyuncuya doğru)
    const hedef = asker ? asker.konum.clone().setY(asker.konum.y + 1.2) : this.motor.kamera.position.clone();
    hedef.x += rastgele(-1.2, 1.2);
    hedef.y += rastgele(-1, 1);
    hedef.z += rastgele(-1.2, 1.2);
    this.balistik.izEkle(namluKonumu, hedef);
  }

  _iskalandi(dusman) {
    // yakından geçen mermi sesi
    const yon = this._geciciVektor.copy(this.oyuncu.konum).sub(dusman.konum).normalize();
    const nokta = this._geciciVektor2.copy(this.oyuncu.konum).addScaledVector(yon, 1.6);
    nokta.y += 1.6; ses.vizilti(nokta);
  }

  /** Patlamanın çevreye etkisi: kasabalı kaçışır. Görüntüsü Patlama.js'te. */
  _patlama(konum) { this.halk?.panik(konum, 90); }

  /* ------------------------------------------------------------
     Duraklat / devam / bitir
     ------------------------------------------------------------ */
  duraklat() {
    if (this.online.acik) { this.duraklatildi = true; this.girdi.kilidiBirak(); return; }
    this._oturumKaydet(true);
    this.duraklatildi = true;
    this.girdi.kilidiBirak();
    ses.duraklat();
  }
  devamEt() {
    this.duraklatildi = false;
    ses.devamEt();
    this.girdi.kilitle();
  }

  bitirVeTemizle() {
    this.atolye?.kapat?.(); this.canta.kapat(); this.sicilKarti.kapat(); this.makam.kapat(); this.hizliSecim.kapat(true); this.siginakOyunu.kapat(); this.fuzeMasasi.kapat(); this.aracAtis.kapat(); this.aracSiparis.kapat(); this.fuzeler.izlemeBitir();
    this._isaretKipiniBitir(true);
    this.emirCarki?.kapat?.();
    this._havaRadyoKomutunuBitir();
    this.hareket.gozluk.sifirla(); this.disGorunum.sifirla(); this._karart = 0; this._okT = null; this._okV = this._okG = 0; if (this._kr) this._kr.style.display = 'none'; this._krAc = false; this._telsizEldeAyarla(false); this.telsiz.kapat(); this.harita.buyukKapat(); this.tablet.sifirla();
    this._oturumKaydet(true); this.takil.kapat(); this.online.kapat();
    this.aktif = false;
    this.duraklatildi = false;
    this.senaryo.durdur();
    this.hedefIsareti.ayarla(null);
    clearTimeout(this._otoHavaZaman);
    this.dalgalar.temizle();
    this.havaDestegi.bitir();
    this.balistik.temizle();
    this.kovanlar.temizle();
    this.hud.temizle();
    this.hud.goster(false);
    this.hud.havaDestegiGoster('', false);
    this.dunya.alarmAyarla(false);
    this.girdi.kilidiBirak();
    ses.muzik(null);
  }

  yikim() {
    this.bitirVeTemizle();
    this.telsizModeli.yikim(); this.olcerModeli.yikim(); this.tusluTel?.yikim();
    this.tecizhat.yikim();
    this.balistik.yikim();
    this.kovanlar.yikim();
    this.havaDestegi.yikim();
  }
}
