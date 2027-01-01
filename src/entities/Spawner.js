/* ============================================================
   BORGENEKON — dalga ve doğma yöneticisi
   Dalga ilerledikçe düşman sayısı, türü ve agresifliği artar.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { Dusman, DUSMAN_TURLERI, karakterMalzemeleriniUret } from './Enemy.js';
import { ASKER_TURLERI } from './Friendly.js';
import { kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { HILE } from '../core/HileDurumu.js';

/* Dalga bileşimi: hangi dalgadan sonra hangi tür görünür */
const TUR_KILIDI = {
  sizici: 1,
  kesif: 2,
  agirSilah: 3,
  bombaci: 4,
  keskinNisanci: 5,
  komutan: 7
};

/* Türlerin görülme ağırlığı (dalgaya göre) */
function turAgirliklari(dalga) {
  const a = {};
  /* düzenli ordu: sızıcıların ardından tabur tabur gelir */
  a.piyade = 4.5 + dalga * 0.9; if (dalga >= 2) a.komando = 0.8 + dalga * 0.26; if (dalga >= 3) a.roketci = 0.6 + dalga * 0.16; if (dalga >= 4) a.zirhli = 0.6 + dalga * 0.18;
  if (dalga >= TUR_KILIDI.sizici) a.sizici = Math.max(0.6, 10 - dalga * 0.62);
  if (dalga >= TUR_KILIDI.kesif) a.kesif = 3 + dalga * 0.24;
  if (dalga >= TUR_KILIDI.agirSilah) a.agirSilah = 1.4 + dalga * 0.38;
  if (dalga >= TUR_KILIDI.bombaci) a.bombaci = 0.9 + dalga * 0.24;
  if (dalga >= TUR_KILIDI.keskinNisanci) a.keskinNisanci = 0.8 + dalga * 0.22;
  if (dalga >= TUR_KILIDI.komutan) a.komutan = dalga % 4 === 0 ? 3.4 : 0.6 + dalga * 0.08;
  return a;
}

function agirlikliSec(agirliklar) {
  let toplam = 0;
  for (const v of Object.values(agirliklar)) toplam += v;
  let r = Math.random() * toplam;
  for (const [k, v] of Object.entries(agirliklar)) {
    r -= v;
    if (r <= 0) return k;
  }
  return Object.keys(agirliklar)[0] ?? 'sizici';
}

export class DalgaYoneticisi {
  constructor(dunya, motor) {
    this.dunya = dunya;
    this.motor = motor;
    this.dusmanlar = [];
    this.dalga = 0;
    this.dalgaDurumu = 'bekleme';   // 'bekleme' | 'aktif' | 'ara'
    this.araSuresi = 0;
    this.dogacakKalan = 0;
    this.dogmaSayaci = 0;
    this.dalgaToplam = 0;
    this.oldurulen = 0;
    this.sizan = 0;
    this.aktifSinir = 32;           // aynı anda sahnede en fazla düşman
    this.olaylar = {};
    this.toplamDogan = 0;
    this.duraklatildi = false;
    this._gecici = new THREE.Vector3();
  }

  /* ------------------------------------------------------------
     Dalga planı
     ------------------------------------------------------------ */
  dalgaPlani(dalga) {
    const z = ayarlar.zorluk;
    const temel = 11 + Math.floor(dalga * 2.8) + Math.floor(Math.pow(dalga, 1.45) * 0.7);
    const adet = Math.max(5, Math.round(temel * z.spawnCarpan));
    /* Dalga arası sessizlik RASTGELEDİR ve hiçbir yerde yazmaz:
       baskın bir dakika sonra da gelebilir, yedi dakika sonra da.
       Oyuncunun kasabada, üste, karşı ülkede yapacak işi vardır. */
    const r = Math.random(), araSure = r < 0.45 ? rastgele(50, 110) : r < 0.82 ? rastgele(110, 210) : rastgele(210, 330);
    const dogmaAraligi = kistir(2.4 - dalga * 0.105, 0.28, 2.4);
    /* Zorluk tırmanışı artık CAN ÜZERİNDEN DEĞİL.
       Düşmanların canı her dalgada aynı kalır (ilk dalga değeri);
       dalga ilerledikçe sayıları, isabetleri ve hasarları artar.
       Eskiden can da 7,5 katına kadar çıkıyordu ve ileri
       dalgalarda düşmanlar pratikte öldürülemez oluyordu. */
    const temelCarpan = 1 + (dalga - 1) * 0.05 + Math.pow(Math.max(0, dalga - 10), 1.3) * 0.02;
    const zorlukCarpan = Math.min(temelCarpan, 3.2);
    const plan = { adet, araSure, dogmaAraligi, zorlukCarpan, baskin: this._baskinPlani(dalga) };
    return this.komutan?.planla(dalga, plan) ?? plan;      // karşı tarafın mareşali planı kendine göre değiştirir
  }

  /** Kayıttan dönüşte belirli bir dalgadan devam et. */
  baslatDalgadan(dalga, { oldurulen = 0, sizan = 0, kalan = null, zorla = false } = {}) {
    this.dalga = Math.max(1, dalga) - 1;
    this.sizan = sizan;
    this.oldurulen = oldurulen;
    this.toplamDogan = 0;
    this.sonrakiDalgayaGec(4.5, zorla);
    if (kalan !== null) {
      this.dogacakKalan = Math.max(1, Math.min(kalan, this.plan.adet));
    }
  }

  /** Yeni gün. Baskınların gün kotası yoktur; yalnız ateşkes araya girer. */
  yeniGun() {
    if (!this.takvim) return; const ateskes = this.komutan?.yeniGun(); this.takvim.ateskes = !!ateskes; if (this.isgalde) return;
    if (ateskes) { if (this.dalgaDurumu !== 'aktif') { this.dalgaDurumu = 'gunSonu'; this.dogacakKalan = 0; if (!this._atS) { this._atS = true; this.olaylar.ateskes?.(); } } return; }
    this._atS = false; if (this.dalgaDurumu === 'gunSonu') this.sonrakiDalgayaGec(rastgele(60, 200));
  }

  baslat() {
    this.dalga = 0;
    this.sizan = 0;
    this.oldurulen = 0;
    this.toplamDogan = 0;
    this.sonrakiDalgayaGec(rastgele(14, 75));
  }

  sonrakiDalgayaGec(gecikme = null, zorla = false) {
    /* Ateşkeste ve kasaba işgal altındayken yeni baskın kurulmaz. */
    if (this.rejim || (this.takvim?.ateskes || this.isgalde) && !zorla) { this.dalgaDurumu = 'gunSonu'; this.dogacakKalan = 0; return; }
    this.dalga++;
    this.plan = this.dalgaPlani(this.dalga);
    /* Komşuyla aramız iyiyse baskın seyrek ve küçük, kötüyse sık ve kalabalık (modes/Itibar.js). */
    const ik = zorla ? null : this.olaylar.baskinCarpani?.(); if (ik) { this.plan.adet = Math.max(5, Math.round(this.plan.adet * ik.adet)); if (gecikme === null) this.plan.araSure = Math.max(35, this.plan.araSure * ik.ara + ik.ek); }
    this.dogacakKalan = this.plan.adet;
    this.dalgaToplam = this.plan.adet;
    this.dalgaDurumu = 'ara';
    this.araSuresi = gecikme ?? this.plan.araSure;
    this.baskinSaati = null;      // baskın hangi oyun saatinde başlayacak
    this.olaylar.dalgaHazirlaniyor?.(this.dalga, this.araSuresi, this.plan);
  }

  /* ---------------- düşman havuzu ----------------
     Her doğumda ~80 mesh + malzeme üretmek kare atlamalarına
     yol açıyordu; ölenleri saklayıp yeniden kullanıyoruz. */
  _havuzaKoy(d) {
    if (!this._havuz) this._havuz = new Map();
    const dizi = this._havuz.get(d.turAnahtari) ?? [];
    if (dizi.length >= 8) { d.yikim(); return; }   // havuz da sınırsız olmasın
    d.uykuyaAl();
    dizi.push(d);
    this._havuz.set(d.turAnahtari, dizi);
  }

  _havuzdanAl(tur) {
    const dizi = this._havuz?.get(tur);
    return dizi && dizi.length ? dizi.pop() : null;
  }

  /**
   * Havuzu ÖN ISIT. Bir düşman ~80 mesh demek; ilk temasta iki üç
   * düşmanın aynı karede yaratılması gözle görülür bir donma
   * yapıyor. Görev başlarken, brifing ekranının arkasında, kare
   * kare birkaç düşman önceden kurulur.
   * @param {string[]} turler
   * @param {number} adet her tür için kaç tane
   */
  async onIsit(turler = ['sizici', 'kesif', 'agirSilah'], adet = 2, yalniz = false) {
    if (!this._havuz) this._havuz = new Map();
    for (const tur of turler) {
      if (!DUSMAN_TURLERI[tur]) continue;
      const dizi = this._havuz.get(tur) ?? [];
      while (dizi.length < adet) {
        const d = new Dusman(tur, this.dunya, { zorlukCarpan: 1, dalga: 1 });
        d.uykuyaAl();
        dizi.push(d);
        // her düşmanı ayrı kareye bırak: tek karede yığılmasın
        await new Promise((c) => requestAnimationFrame(() => c()));
      }
      this._havuz.set(tur, dizi);
    }
    /* ---- gölgelendirici ön derlemesi ----
       Havuzdaki düşmanlara ek olarak, oyun içinde ilk kez
       görünebilecek BÜTÜN karakter malzemeleri (her tür × her
       renk varyantı) minik kutulara takılıp bir kez çizdirilir.
       Böylece 7. dalgada ilk kez beliren bir renk varyantı ya da
       kışladan çıkan yeni bir asker, ortada gölgelendirici
       derlemesi yüzünden saniyelerce süren donmaya yol açmaz. */
    const koklar = [];
    for (const [t, dizi] of this._havuz) if (!yalniz || turler.includes(t)) for (const d of dizi) koklar.push(d.kok);

    const isitmaGrubu = new THREE.Group();
    isitmaGrubu.name = 'malzeme-isitma';
    try {
      const malzemeler = karakterMalzemeleriniUret();
      const kucukKutu = new THREE.BoxGeometry(0.02, 0.02, 0.02);
      for (let i = 0; i < malzemeler.length; i++) {
        const m = new THREE.Mesh(kucukKutu, malzemeler[i]);
        m.castShadow = true;
        m.receiveShadow = true;
        /* Kameranın önünde ama göz hizasının çok altında:
           görünür sayılır, oyuncuya görünmez. */
        m.position.set((i % 24) * 0.03 - 0.36, -40, -2);
        isitmaGrubu.add(m);
      }
      this.dunya.motor?.sahne.add(isitmaGrubu);
      koklar.push(isitmaGrubu);
    } catch (e) {
      console.warn('[havuz] malzeme ön ısıtması yapılamadı', e);
    }

    try { await this.motor?.onDerle?.(koklar, yalniz); } finally {
      isitmaGrubu.removeFromParent();
      isitmaGrubu.traverse((n) => { if (n.isMesh) n.geometry?.dispose?.(); });
    }
  }

  _dusmanDogur(yer = null, gecit = null) {
    const agirliklar = turAgirliklari(this.dalga);
    for (const [k, v] of Object.entries(this.plan.tur ?? {})) agirliklar[k] = (agirliklar[k] ?? 0) * v;
    const tur = agirlikliSec(agirliklar);
    let d = this._havuzdanAl(tur);
    if (d) {
      d.zorluguAyarla(this.plan.zorlukCarpan, this.dalga);
    } else {
      d = new Dusman(tur, this.dunya, {
        zorlukCarpan: this.plan.zorlukCarpan,
        dalga: this.dalga
      });
    }
    const G = this._gecici; if (yer) G.copy(yer); else if (this._manga) { G.copy(this._manga.p); const n = ++this._manga.n; G.x += ((n % 3) - 1) * 2.4 + rastgele(-0.5, 0.5); G.z -= Math.floor(n / 3) * 2.6 + rastgele(0, 0.6); G.y = this.dunya.yukseklik(G.x, G.z); this.dunya.carpismaCoz?.(G, 0.5, 1.7, 0.4); }
    else { if (!this.komutan?.dogmaNoktasi(G)) this.dunya.dogmaNoktasi(G); this._manga = { p: G.clone(), n: 0 }; }
    d.dogur(G);
    this._goreviVer(d, gecit);
    this.dusmanlar.push(d);
    this.toplamDogan++;
    this.olaylar.dogdu?.(d);
    return d;
  }

  /* ------------------------------------------------------------
     Baskın planı: asıl yüklenme bir açıklıktan, oyalama öbüründen
     gelir. Komuta sığınağındaki telsiz dinlemesi bu planı önceden
     öğrenebilir; plan dalga hazırlanırken belli olur.
     ------------------------------------------------------------ */
  _baskinPlani(dalga) {
    const ic = [-58, 0, 58], tum = dalga > 2 ? [-124, ...ic, 124] : ic, asil = rastgeleSec(dalga > 2 && Math.random() < 0.24 ? [-124, 124] : ic), kalan = tum.filter((x) => x !== asil);
    return { asil, oyalama: rastgeleSec(kalan), oran: dalga > 1 ? rastgele(0.58, 0.72) : 0.55, saat: null };
  }
  _goreviVer(d, gecit = null) {
    const b = this.plan?.baskin; if (!b || d.tur.intihar) { if (b) d.gecit = b.asil; return; }
    const r = Math.random(); d.gecit = gecit !== null ? (r < 0.86 ? gecit : undefined) : r < b.oran ? b.asil : r < b.oran + 0.24 ? b.oyalama : undefined; const x = d.gecit ?? d.konum.x;
    /* dörderli gruplar geçidin önünde toplanır */
    const G = this._gruplar ??= new Map(), a = d.gecit ?? 'serbest'; let g = G.get(a); if (!g || g.sayi >= g.gerek || g.dalga !== this.dalga || g.yuklen) G.set(a, g = { sayi: 0, gerek: 5 + ((Math.random() * 4) | 0), dalga: this.dalga, yuklen: false, x: x + rastgele(-10, 10), z: rastgele(-46, -30) });
    g.sayi++; const yer = new THREE.Vector3(g.x + rastgele(-6, 6), 0, g.z + rastgele(-4, 4)); yer.y = this.dunya.yukseklik(yer.x, yer.z); this.dunya.carpismaCoz?.(yer, 0.5, 1.7, 0.4); if (d.tur.silah !== 'nisanci') d.toplan = { grup: g, yer, bekliyor: false, bitti: false, sure: 0 }; d._hedefSec();
  }

  /**
   * Senaryo için: belirli türü belirli noktada doğurur.
   * @param {{nobet?:boolean, gorus?:number}} secenek
   */
  dogurTur(tur, konum, { nobet = false, gorus = 34 } = {}) {
    if (!this.plan) this.plan = this.dalgaPlani(Math.max(1, this.dalga));
    let d = this._havuzdanAl(tur);
    if (d) d.zorluguAyarla(this.plan.zorlukCarpan, this.dalga);
    else d = new Dusman(tur, this.dunya, { zorlukCarpan: this.plan.zorlukCarpan, dalga: this.dalga });
    d.dogur(konum);
    if (nobet) {
      d.nobeteAl(gorus);
      d.sizmaz = true;       // zaten içeride: sızma hakkı yemesin
    }
    this.dusmanlar.push(d);
    this.toplamDogan++;
    this.olaylar.dogdu?.(d);
    return d;
  }

  /* Her karede yeni dizi üretmek (filter) çöp toplayıcıyı
     besliyordu: aktifDusmanlar kare içinde birçok yerden
     okunuyor. Liste kare başına BİR kez tazelenir, aynı dizi
     tekrar tekrar verilir. */
  _aktifleriTazele() {
    const a = this._aktifler ?? (this._aktifler = []);
    a.length = 0;
    for (let i = 0; i < this.dusmanlar.length; i++) {
      if (this.dusmanlar[i].canli) a.push(this.dusmanlar[i]);
    }
    /* baskın sayımına ülkesini koruyanlar girmez */
    let g = 0; for (const d of a) if (d.garnizon || d.olay || d.uzakta) g++;
    this._aktifSayi = a.length - g;
    return a;
  }

  get aktifDusmanlar() {
    return this._aktifler ?? this._aktifleriTazele();
  }
  get aktifSayi() {
    if (this._aktifSayi !== undefined) return this._aktifSayi;
    let n = 0;
    for (const d of this.dusmanlar) if (d.canli && !d.garnizon && !d.uzakta) n++;
    return n;
  }

  /* ------------------------------------------------------------
     Güncelleme
     ------------------------------------------------------------ */
  guncelle(dt, baglam) {
    this._aktifleriTazele();
    if (this.duraklatildi) {
      // uyku sırasında düşmanlar da bekler
      return;
    }
    if (this.takvim) this.takvim.baskinVar = this.dalgaDurumu === 'aktif';
    /* --- dalga akışı --- */
    if (this.dalgaDurumu === 'ara') {
      if (!HILE.dalgaYok) this.araSuresi -= dt;
      this.olaylar.araSayaci?.(Math.max(0, this.araSuresi));
      if (this.araSuresi <= 0) {
        this.dalgaDurumu = 'aktif';
        this.dogmaSayaci = 0;
        this.olaylar.dalgaBasladi?.(this.dalga, this.plan);
      }
    } else if (this.dalgaDurumu === 'aktif') {
      if (HILE.dalgaYok) this.dogacakKalan = 0;
      if (this.dogacakKalan > 0 && this.sevkiyat?.etkin) { /* erler tırla gelir (modes/Sevkiyat.js) */ }
      else if (this.dogacakKalan > 0) {
        this.dogmaSayaci -= dt;
        if (this.dogmaSayaci <= 0 && this.aktifSayi < this.aktifSinir) {
          // küçük gruplar hâlinde doğsun
          /* ordu tek tek damlamaz: manga manga, beş ile sekiz kişi bir arada gelir */
          const grup = Math.min(this.dogacakKalan, 5 + ((Math.random() * 4) | 0), this.aktifSinir - this.aktifSayi); this._manga = null;
          /* hepsi aynı karede kurulmaz: her biri ayrı karede doğar */
          this._sirada = grup;
          this.dogmaSayaci = this.plan.dogmaAraligi * grup * 0.72 * rastgele(0.7, 1.3);
        }
        if (this._sirada > 0 && (this._siraKare = !this._siraKare)) { this._sirada--; if (this.dogacakKalan > 0) { this._dusmanDogur(); this.dogacakKalan--; } }
      } else if (this.aktifSayi === 0) {
        this.olaylar.dalgaBitti?.(this.dalga);
        this.takvim?.dalgaBitti();
        this.sonrakiDalgayaGec();
      }
    }

    /* --- düşmanlar --- */
    for (let i = this.dusmanlar.length - 1; i >= 0; i--) {
      const d = this.dusmanlar[i];
      if (!HILE.dondur || !d.canli) d.guncelle(dt, baglam);
      /* yolda zehirden düşen, geri püskürtülmüş sayılmaz: arkadan yenisi gelir */ if (!d.canli && !d._sayT) { d._sayT = true; if (this.dalgaDurumu === 'aktif' && d._olumKaynak === 'radyasyon' && d.konum.z < -60 && !d.garnizon && !d.olay && (this.plan.yedek = (this.plan.yedek ?? 0) + 1) < this.plan.adet) this.dogacakKalan++; }
      if (d.temizlensinMi()) {
        this.dusmanlar.splice(i, 1);
        this._havuzaKoy(d);            // yok etme: yeniden kullan
      }
    }
    this._aktifleriTazele();
  }

  /* ============================================================
     Harekât kaydı — dalga tam olarak kaldığı yerden sürsün

     Eskiden kayıttan dönüşte yalnızca dalga NUMARASI saklanıyor,
     dalga baştan kuruluyordu: sahnedeki düşmanlar siliniyor,
     sayaç sıfırlanıyor, oyuncu dalgayı yeniden oynuyordu. Artık
     dalganın bütün durumu ve sahnedeki her düşmanın konumu,
     bakış açısı ve canı da kaydediliyor.
     ============================================================ */
  durumuVer() {
    const dusmanlar = [];
    for (const d of this.dusmanlar) {
      if (!d.canli || d.garnizon || d.uzakta) continue;
      dusmanlar.push({
        t: d.turAnahtari,
        x: Math.round(d.konum.x * 100) / 100,
        y: Math.round(d.konum.y * 100) / 100,
        z: Math.round(d.konum.z * 100) / 100,
        r: Math.round(d.yaw * 1000) / 1000,
        c: Math.round(d.can),
        m: Math.round(d.enFazlaCan)
      });
    }
    return {
      s: 1,
      dalga: this.dalga,
      durum: this.dalgaDurumu,
      ara: Math.round((this.araSuresi ?? 0) * 100) / 100,
      kalan: this.dogacakKalan,
      toplam: this.dalgaToplam,
      oldurulen: this.oldurulen,
      sizan: this.sizan,
      dogan: this.toplamDogan,
      plan: this.plan ? { ...this.plan } : null,
      dusmanlar
    };
  }

  /**
   * Kaydedilmiş dalga durumunu geri yükler.
   * Sahnedeki düşmanlar aynı noktada, aynı canla yeniden doğar;
   * dalga sayaçları da kaldığı değerden devam eder.
   */
  durumuYukle(k) {
    if (!k || !k.dalga) return false;
    /* Sahnedeki düşmanları havuza geri koy — havuzu YIKMA:
       ön ısıtmayla hazırlanmış modeller korunsun, yoksa ilk
       temasta yine donma olur. */
    for (const d of this.dusmanlar) this._havuzaKoy(d);
    this.dusmanlar.length = 0;
    this._aktifler = null;
    this._aktifSayi = 0;

    this.dalga = k.dalga;
    this.plan = k.plan ?? this.dalgaPlani(this.dalga);
    this.dalgaDurumu = k.durum === 'bekleme' ? 'aktif' : (k.durum ?? 'aktif');
    this.araSuresi = Math.max(0, k.ara ?? 0);
    this.dogacakKalan = Math.max(0, k.kalan ?? 0);
    this._haberSayaci = 0;
    this.dalgaToplam = k.toplam ?? this.plan.adet;
    this.oldurulen = k.oldurulen ?? 0;
    this.sizan = k.sizan ?? 0;
    this.toplamDogan = k.dogan ?? 0;
    this.dogmaSayaci = 0;
    this.baskinSaati = null;

    for (const v of (k.dusmanlar ?? [])) {
      if (!DUSMAN_TURLERI[v.t]) continue;
      let d = this._havuzdanAl(v.t);
      if (d) d.zorluguAyarla(this.plan.zorlukCarpan ?? 1, this.dalga);
      else {
        d = new Dusman(v.t, this.dunya, {
          zorlukCarpan: this.plan.zorlukCarpan ?? 1, dalga: this.dalga
        });
      }
      this._gecici.set(v.x, v.y, v.z);
      d.dogur(this._gecici);
      /* Doğduğu yerin zeminine oturtulur ama kayıttaki yükseklik
         korunur: bina içinde ya da siperde kalmış olabilir. */
      d.konum.set(v.x, v.y, v.z);
      d.kok.position.copy(d.konum);
      d.yaw = v.r ?? Math.PI;
      d.hedefYaw = d.yaw;
      d.kok.rotation.y = d.yaw;
      if (Number.isFinite(v.m) && v.m > 0) d.enFazlaCan = v.m;
      if (Number.isFinite(v.c) && v.c > 0) d.can = Math.min(v.c, d.enFazlaCan);
      this.dusmanlar.push(d);
    }
    this._aktifleriTazele();

    /* Dalga "ara" durumundaysa sayaç kaldığı yerden işler;
       "aktif" ise doğumlar hemen kaldığı yerden sürer. */
    if (this.dalgaDurumu === 'ara' && this.araSuresi <= 0) this.araSuresi = 3;
    return true;
  }

  /** Dövüş yoğunluğu (0-1) — müzik ve HUD için. */
  get yogunluk() {
    return kistir(this.aktifSayi / 12, 0, 1);
  }

  oldurmeKaydet(dusman) {
    this.oldurulen++;
  }
  sizmaKaydet() {
    this.sizan++;
  }

  /** Tüm düşmanları temizle (görev sonu / yeniden başlat). */
  temizle() {
    for (const d of this.dusmanlar) d.yikim();
    this.dusmanlar.length = 0;
    this._aktifler = null;
    this._aktifSayi = 0;
    if (this._havuz) { for (const dizi of this._havuz.values()) for (const d of dizi) d.yikim(); this._havuz.clear(); }
    this.dalga = 0;
    this.dalgaDurumu = 'bekleme';
    this.sizan = 0;
    this.oldurulen = 0;
    this.toplamDogan = 0;
  }

  /** Hava desteği: alandaki düşmanlara hasar uygula. */
  alanHasari(merkez, yaricap, hasar, baglam) {
    const vurulanlar = [];
    for (const d of this.dusmanlar) {
      if (!d.canli) continue;
      const m = d.konum.distanceTo(merkez);
      if (m > yaricap) continue;
      const dususe = 1 - kistir(m / yaricap, 0, 1) * 0.65;
      const sonuc = d.hasarAl(hasar * dususe, 'govde',
        new THREE.Vector3().subVectors(d.konum, merkez).normalize(), 'hava');
      vurulanlar.push({ dusman: d, sonuc });
    }
    return vurulanlar;
  }
}
