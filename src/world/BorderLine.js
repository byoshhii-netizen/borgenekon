/* ============================================================
   BORGENEKON — sınır duvarı

   Hat artık tel örgü değil, gerçek bir sınır duvarı: beton
   kaide, prefabrik paneller, aralarında sütunlar, üstte harpuşta
   ve konsertina teli. Panellerin göz hizasında dar DİKEY
   MAZGALLARI var — karşı taraf aralıklardan görünür, ama duvar
   hem yürümeyi hem mermiyi durdurur (mazgallar çarpışma
   açısından kapalıdır, yalnızca görüş verir).

   Duvar yalnızca AÇIKLIKLARDAN geçilir: ortadaki meskûn geçit ve
   duvarın yıkıldığı birkaç gedik. Düşmanlar bu noktalara yönelir.

   Sınır hattı z = 0 düzlemi boyunca X ekseninde uzanır.
   Bizim taraf: z > 0   ·   Karşı taraf: z < 0
   ============================================================ */

import * as THREE from 'three';
import { varliklar } from '../core/Assets.js';
import { rastgele, kistir } from '../core/Utils.js';
import { grubuBirlestir } from '../core/Birlestir.js';

export const SINIR_Z = 0;
export const HAT_UZUNLUK = 320;       // sınırın X boyunca uzunluğu
export const GECIT_GENISLIK = 26;     // ortadaki açık meskûn geçit

/* ---- duvar ölçüleri ---- */
export const DUVAR_YUKSEK = 3.25;     // harpuşta üstü
export const DUVAR_KALIN = 0.46;
const PANEL = 4.0;                    // bir panelin genişliği
const SUTUN = 0.60;                   // paneller arası sütun kenarı
const MAZGAL_GEN = 0.26;              // mazgal genişliği
const MAZGAL_ALT = 1.00;              // mazgal alt kenarı (göz hizası bandı)
const MAZGAL_UST = 2.20;

/* ---- duvardaki açıklıklar ----
   Düşman yalnızca buralardan geçebilir. 'gecit' meskûn kapı,
   'gedik' duvarın yıkılmış olduğu yer. */
export const SINIR_ACIKLIKLARI = [
  { x: 0, genislik: GECIT_GENISLIK, tur: 'gecit' },
  { x: -58, genislik: 8, tur: 'gedik' },
  { x: 58, genislik: 8, tur: 'gedik' },
  { x: -124, genislik: 9, tur: 'gedik' },
  { x: 124, genislik: 9, tur: 'gedik' }
];

/** x noktası bir açıklığın içinde mi? (pay: ek emniyet payı) */
export function sinirAcikligi(x, pay = 0) {
  for (const a of SINIR_ACIKLIKLARI) {
    if (Math.abs(x - a.x) < a.genislik / 2 + pay) return a;
  }
  return null;
}

export class SinirHatti {
  constructor(arazi) {
    this.arazi = arazi;
    this.nesne = new THREE.Group();
    this.nesne.name = 'sinir-hatti';
    this.carpisanlar = [];      // {min,max} AABB listesi
    this.kuleler = [];
    this.projektorler = [];
    this._olustur();
  }

  _olustur() {
    this._duvarKur();
    this._gedikEnkazi();
    this._dikenliTel();
    this._kuleKur(-HAT_UZUNLUK * 0.34);
    this._kuleKur(HAT_UZUNLUK * 0.34);
    this._tabelalar();
    this._gecitIsaretleri();
  }

  /* ---------------- sınır duvarı ----------------
     Her panel kendi altındaki arazinin EN DÜŞÜK noktasına oturur
     ve kaide aşağı doğru uzatılır; eğimde duvarın altından ışık
     sızmaz. Paneller sütunlarla birbirine bağlanır. */
  _duvarKur() {
    const kap = new THREE.Group();
    kap.name = 'sinir-duvari';

    const beton = new THREE.MeshStandardMaterial({
      map: varliklar.betonDokusu(), roughness: 0.94, metalness: 0.02, color: 0xb0aa9c
    });
    const betonKoyu = new THREE.MeshStandardMaterial({
      map: varliklar.betonDokusu(), roughness: 0.96, metalness: 0.02, color: 0x8d8778
    });
    const harpusta = new THREE.MeshStandardMaterial({
      map: varliklar.betonDokusu(), roughness: 0.9, metalness: 0.03, color: 0x9d968a
    });
    this._duvarMalzemeleri = [beton, betonKoyu, harpusta];

    const kutu = (g, y, d, mal, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(g, y, d), mal);
      m.position.set(px, py, pz);
      m.castShadow = true;
      m.receiveShadow = true;
      kap.add(m);
      return m;
    };

    /* panelin altındaki en düşük zemin */
    const tabanBul = (x, yariGen) => {
      let en = Infinity;
      for (let i = -2; i <= 2; i++) {
        const h = this.arazi.yukseklik(x + (i / 2) * yariGen, SINIR_Z);
        if (h < en) en = h;
      }
      return en;
    };

    const adet = Math.round(HAT_UZUNLUK / PANEL);
    const GOMME = 1.6;   // kaidenin zemin altına indiği derinlik

    /* Mazgalların arkasına GÖRÜNMEZ mermi perdesi konur: delikten
       karşı taraf görünür ama mermi geçmez. (Çarpışma kutusu zaten
       paneli dolu sayıyor; bu perde ışın testi içindir.) */
    const perdeler = [];

    /* Açıklığın kenarına denk gelen panel TAMAMEN atılmaz, kırpılır:
       böylece boşluk tam istenen genişlikte olur, duvarla açıklık
       arasında insan sığacak dar aralıklar kalmaz. */
    const dolguParca = (xa, xb) => {
      const gen = xb - xa;
      if (gen < 0.12) return;
      const xm = (xa + xb) / 2;
      const taban = tabanBul(xm, gen / 2) - 0.04;
      kutu(gen, 0.62 + GOMME, DUVAR_KALIN + 0.16, betonKoyu,
        xm, taban + 0.31 - GOMME / 2, SINIR_Z);
      kutu(gen, DUVAR_YUKSEK - 0.82, DUVAR_KALIN, beton,
        xm, taban + (0.62 + DUVAR_YUKSEK - 0.2) / 2, SINIR_Z);
      kutu(gen + 0.1, 0.2, DUVAR_KALIN + 0.2, harpusta,
        xm, taban + DUVAR_YUKSEK - 0.1, SINIR_Z);
      this.carpisanlar.push({
        min: new THREE.Vector3(xa - 0.03, taban - GOMME, SINIR_Z - (DUVAR_KALIN + 0.2) / 2),
        max: new THREE.Vector3(xb + 0.03, taban + DUVAR_YUKSEK, SINIR_Z + (DUVAR_KALIN + 0.2) / 2)
      });
    };

    for (let i = 0; i < adet; i++) {
      const xc = -HAT_UZUNLUK / 2 + i * PANEL + PANEL / 2;
      const x0 = xc - PANEL / 2, x1 = xc + PANEL / 2;

      // panel bir açıklıkla kesişiyor mu?
      let kesisen = null;
      for (const a of SINIR_ACIKLIKLARI) {
        if (x1 > a.x - a.genislik / 2 && x0 < a.x + a.genislik / 2) { kesisen = a; break; }
      }
      if (kesisen) {
        const aSol = kesisen.x - kesisen.genislik / 2;
        const aSag = kesisen.x + kesisen.genislik / 2;
        // açıklığın dışında kalan parçaları dolgu olarak ör
        if (x0 < aSol) dolguParca(x0, Math.min(x1, aSol));
        if (x1 > aSag) dolguParca(Math.max(x0, aSag), x1);
        continue;
      }

      const taban = tabanBul(xc, PANEL / 2) - 0.04;

      /* --- kaide: tam dolu, aşağı gömülü --- */
      kutu(PANEL + 0.06, 0.62 + GOMME, DUVAR_KALIN + 0.16, betonKoyu,
        xc, taban + 0.31 - GOMME / 2, SINIR_Z);

      /* --- gövde: mazgal bandı dışında dolu --- */
      const g0 = 0.62, g1 = DUVAR_YUKSEK - 0.2;      // gövde alt/üst
      // mazgal bandının altı
      kutu(PANEL, MAZGAL_ALT - g0, DUVAR_KALIN, beton,
        xc, taban + (g0 + MAZGAL_ALT) / 2, SINIR_Z);
      // mazgal bandının üstü (lento)
      kutu(PANEL, g1 - MAZGAL_UST, DUVAR_KALIN, beton,
        xc, taban + (MAZGAL_UST + g1) / 2, SINIR_Z);

      /* --- mazgal bandı: iki dar boşluk, aradaki dolu parçalar --- */
      const bandY = (MAZGAL_ALT + MAZGAL_UST) / 2;
      const bandYuk = MAZGAL_UST - MAZGAL_ALT;
      const mazgalX = [-1.33, 0, 1.33];              // boşluk merkezleri
      const kenarlar = [-PANEL / 2];
      for (const mx of mazgalX) { kenarlar.push(mx - MAZGAL_GEN / 2, mx + MAZGAL_GEN / 2); }
      kenarlar.push(PANEL / 2);
      for (let k = 0; k < kenarlar.length; k += 2) {
        const sol = kenarlar[k], sag = kenarlar[k + 1];
        const gen = sag - sol;
        if (gen <= 0.02) continue;
        kutu(gen, bandYuk, DUVAR_KALIN, beton, xc + (sol + sag) / 2, taban + bandY, SINIR_Z);
      }
      /* mazgal sövesi: boşluğun dört kenarına koyu bir çerçeve.
         Deliğe derinlik verir, uzaktan da seçilir. */
      for (const mx of mazgalX) {
        // alt ve üst denizlik
        kutu(MAZGAL_GEN + 0.16, 0.08, DUVAR_KALIN + 0.07, betonKoyu,
          xc + mx, taban + MAZGAL_ALT - 0.03, SINIR_Z);
        kutu(MAZGAL_GEN + 0.16, 0.08, DUVAR_KALIN + 0.07, betonKoyu,
          xc + mx, taban + MAZGAL_UST + 0.03, SINIR_Z);
        // yan söveler
        for (const yon of [-1, 1]) {
          kutu(0.06, MAZGAL_UST - MAZGAL_ALT, DUVAR_KALIN + 0.07, betonKoyu,
            xc + mx + yon * (MAZGAL_GEN / 2 + 0.03),
            taban + (MAZGAL_ALT + MAZGAL_UST) / 2, SINIR_Z);
        }
      }

      /* --- yatay derz çizgisi (panel dokusu) --- */
      kutu(PANEL, 0.05, DUVAR_KALIN + 0.04, betonKoyu, xc, taban + 2.62, SINIR_Z);

      /* --- harpuşta (üst başlık) --- */
      kutu(PANEL + 0.12, 0.2, DUVAR_KALIN + 0.2, harpusta,
        xc, taban + DUVAR_YUKSEK - 0.1, SINIR_Z);

      perdeler.push({ xm: xc, gen: PANEL, y: taban + (MAZGAL_ALT + MAZGAL_UST) / 2,
        yuk: MAZGAL_UST - MAZGAL_ALT + 0.1 });

      /* --- çarpışma: panelin TAMAMI dolu sayılır --- */
      this.carpisanlar.push({
        min: new THREE.Vector3(xc - PANEL / 2 - 0.03, taban - GOMME, SINIR_Z - (DUVAR_KALIN + 0.2) / 2),
        max: new THREE.Vector3(xc + PANEL / 2 + 0.03, taban + DUVAR_YUKSEK, SINIR_Z + (DUVAR_KALIN + 0.2) / 2)
      });
    }

    /* --- paneller arası sütunlar --- */
    for (let i = 0; i <= adet; i++) {
      const x = -HAT_UZUNLUK / 2 + i * PANEL;
      // açıklığın içine düşen sütun dikilmez
      if (sinirAcikligi(x, SUTUN / 2)) continue;
      const taban = tabanBul(x, SUTUN) - 0.04;
      const boy = DUVAR_YUKSEK + 0.34;
      kutu(SUTUN, boy + GOMME, DUVAR_KALIN + 0.26, beton,
        x, taban + boy / 2 - GOMME / 2, SINIR_Z);
      // sütun başlığı
      kutu(SUTUN + 0.14, 0.16, DUVAR_KALIN + 0.4, harpusta,
        x, taban + boy + 0.08, SINIR_Z);
      this.carpisanlar.push({
        min: new THREE.Vector3(x - SUTUN / 2 - 0.08, taban - GOMME, SINIR_Z - (DUVAR_KALIN + 0.3) / 2),
        max: new THREE.Vector3(x + SUTUN / 2 + 0.08, taban + boy, SINIR_Z + (DUVAR_KALIN + 0.3) / 2)
      });
    }

    /* --- geçidin iki yanında ağır kapı ayakları --- */
    for (const yon of [-1, 1]) {
      // kapı ayağı açıklığın İÇ kenarına oturur, duvarla çakışmaz
      const x = yon * (GECIT_GENISLIK / 2 - 0.72);
      const taban = tabanBul(x, 0.8) - 0.04;
      const boy = 4.3;
      kutu(1.35, boy + GOMME, 1.35, beton, x, taban + boy / 2 - GOMME / 2, SINIR_Z);
      kutu(1.6, 0.26, 1.6, harpusta, x, taban + boy + 0.13, SINIR_Z);
      this.carpisanlar.push({
        min: new THREE.Vector3(x - 0.72, taban - GOMME, SINIR_Z - 0.72),
        max: new THREE.Vector3(x + 0.72, taban + boy + 0.26, SINIR_Z + 0.72)
      });
    }

    grubuBirlestir(kap, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(kap);
    this.duvar = kap;

    /* --- görünmez mermi perdeleri --- */
    if (perdeler.length) {
      const perdeKap = new THREE.Group();
      perdeKap.name = 'mermi-perdesi';
      const perdeMal = new THREE.MeshBasicMaterial({
        visible: false, side: THREE.DoubleSide, depthWrite: false
      });
      this._duvarMalzemeleri.push(perdeMal);
      for (const pd of perdeler) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(pd.gen, pd.yuk), perdeMal);
        m.position.set(pd.xm, pd.y, SINIR_Z);
        m.castShadow = false;
        m.receiveShadow = false;
        m.userData.yuzey = 'beton';
        perdeKap.add(m);
      }
      grubuBirlestir(perdeKap, { golge: { castShadow: false, receiveShadow: false } });
      perdeKap.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; } });
      this.nesne.add(perdeKap);
    }
  }

  /* ---------------- gediklerdeki enkaz ----------------
     Yıkılmış panellerin beton parçaları. Alçak tutulur: hem
     oyuncu hem düşman üstünden geçebilsin. */
  _gedikEnkazi() {
    const kap = new THREE.Group();
    kap.name = 'gedik-enkazi';
    const mal = new THREE.MeshStandardMaterial({
      map: varliklar.betonDokusu(), roughness: 0.97, metalness: 0.02, color: 0x9a948a
    });
    const demir = new THREE.MeshStandardMaterial({ color: 0x6b5a46, roughness: 0.85, metalness: 0.5 });

    for (const a of SINIR_ACIKLIKLARI) {
      if (a.tur !== 'gedik') continue;
      const yari = a.genislik / 2;
      // iki yandaki kırık panel kütükleri
      for (const yon of [-1, 1]) {
        const x = a.x + yon * (yari + 0.55);
        const y = this.arazi.yukseklik(x, SINIR_Z);
        const parca = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, DUVAR_KALIN), mal);
        parca.position.set(x, y + 0.95, SINIR_Z);
        parca.rotation.set(rastgele(-0.05, 0.05), 0, yon * rastgele(0.06, 0.16));
        parca.castShadow = parca.receiveShadow = true;
        kap.add(parca);
        this.carpisanlar.push(this._aabb(x, y, SINIR_Z, 1.2, 2.0, DUVAR_KALIN + 0.1));
      }
      // yere düşmüş bloklar
      for (let i = 0; i < 5; i++) {
        const x = a.x + rastgele(-yari * 0.8, yari * 0.8);
        const z = SINIR_Z + rastgele(-1.6, 1.6);
        const y = this.arazi.yukseklik(x, z);
        const blok = new THREE.Mesh(
          new THREE.BoxGeometry(rastgele(0.7, 1.5), rastgele(0.3, 0.52), rastgele(0.4, 0.8)), mal
        );
        blok.position.set(x, y + 0.16, z);
        blok.rotation.set(rastgele(-0.3, 0.3), rastgele(0, 6.28), rastgele(-0.25, 0.25));
        blok.castShadow = blok.receiveShadow = true;
        kap.add(blok);
      }
      // açıkta kalmış inşaat demirleri
      for (let i = 0; i < 4; i++) {
        const x = a.x + (i % 2 ? 1 : -1) * (yari + 0.5);
        const y = this.arazi.yukseklik(x, SINIR_Z);
        const cubuk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 5), demir);
        cubuk.position.set(x + rastgele(-0.3, 0.3), y + 2.2, SINIR_Z + rastgele(-0.12, 0.12));
        cubuk.rotation.set(rastgele(-0.5, 0.5), 0, rastgele(-0.6, 0.6));
        kap.add(cubuk);
      }
    }
    grubuBirlestir(kap, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(kap);
  }

  /* ---------------- konsertina teli (duvar üstü) ----------------
     Tel artık duvarın harpuştası üzerinde yürür; açıklıklarda
     kesilir. Yerdeki rulolar duvarın karşı tarafına serilir. */
  _dikenliTel() {
    const kap = new THREE.Group();
    kap.name = 'dikenli-tel';
    const mal = new THREE.MeshStandardMaterial({ color: 0x6f757a, roughness: 0.5, metalness: 0.8 });
    const ruloMal = new THREE.MeshStandardMaterial({ color: 0x7d8488, roughness: 0.45, metalness: 0.85 });

    /* --- duvar üstündeki gergi telleri: kesintisiz parçalar hâlinde --- */
    const parcalar = [];
    let aktif = null;
    for (let x = -HAT_UZUNLUK / 2; x <= HAT_UZUNLUK / 2; x += 2) {
      if (sinirAcikligi(x, 1.5)) { aktif = null; continue; }
      if (!aktif) { aktif = []; parcalar.push(aktif); }
      const y = this.arazi.yukseklik(x, SINIR_Z) + DUVAR_YUKSEK + 0.16 + Math.sin(x * 0.7) * 0.04;
      aktif.push(new THREE.Vector3(x, y, SINIR_Z));
    }

    for (const noktalar of parcalar) {
      if (noktalar.length < 3) continue;
      for (let k = 0; k < 3; k++) {
        const egri = new THREE.CatmullRomCurve3(
          noktalar.map((p) => new THREE.Vector3(p.x, p.y + k * 0.13, p.z + (k - 1) * 0.13))
        );
        const geo = new THREE.TubeGeometry(egri, Math.max(4, noktalar.length), 0.022, 4, false);
        kap.add(new THREE.Mesh(geo, mal));
      }
      // tel taşıyıcı dirsekler
      for (let i = 2; i < noktalar.length; i += 4) {
        const p = noktalar[i];
        const dirsek = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), mal);
        dirsek.position.set(p.x, p.y - 0.14, SINIR_Z);
        dirsek.rotation.z = 0.2;
        kap.add(dirsek);
      }
    }

    /* --- karşı tarafa serili konsertina ruloları --- */
    for (let x = -HAT_UZUNLUK / 2 + 6; x < HAT_UZUNLUK / 2; x += 18) {
      if (sinirAcikligi(x, 7)) continue;
      const sarmal = [];
      const tur = 7;
      let enDusuk = Infinity;
      for (let i = 0; i <= tur * 14; i++) {
        const t = i / (tur * 14);
        const a = t * Math.PI * 2 * tur;
        const px = x + t * 14 - 7;
        const pz = SINIR_Z - 1.9 + Math.cos(a) * 0.5;
        const zemin = this.arazi.yukseklik(px, pz);
        if (zemin < enDusuk) enDusuk = zemin;
        sarmal.push(new THREE.Vector3(px, zemin + 0.5 + Math.sin(a) * 0.48, pz));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sarmal), tur * 14, 0.02, 3, false);
      const rulo = new THREE.Mesh(geo, ruloMal);
      rulo.castShadow = true;
      kap.add(rulo);
      this.carpisanlar.push(this._aabb(x, enDusuk, SINIR_Z - 1.9, 14, 1.1, 1.2));
    }

    grubuBirlestir(kap, { golge: { castShadow: true, receiveShadow: false } });
    this.nesne.add(kap);
  }

  /* ---------------- gözetleme kulesi ---------------- */
  _kuleKur(x) {
    // kule ayakları eğimli zeminde havada kalmasın: ayak izinin
    // en düşük noktasına oturt, kaideyi aşağı doğru uzat
    let y = Infinity;
    for (let i = -1; i <= 1; i++) {
      for (let k = -1; k <= 1; k++) {
        const h = this.arazi.yukseklik(x + i * 2.4, SINIR_Z + 6 + k * 2.4);
        if (h < y) y = h;
      }
    }
    y -= 0.1;
    const grup = new THREE.Group();
    grup.position.set(x, y, SINIR_Z + 6);

    const metalMal = new THREE.MeshStandardMaterial({
      map: varliklar.metalDokusu(), roughness: 0.72, metalness: 0.68, color: 0x7c8084
    });
    const betonMal = new THREE.MeshStandardMaterial({
      map: varliklar.betonDokusu(), roughness: 0.93, metalness: 0.02, color: 0xa8a49a
    });

    // taban
    const taban = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.6, 4.6), betonMal);
    taban.position.y = -0.9; taban.castShadow = taban.receiveShadow = true;
    grup.add(taban);
    const tabanUst = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.4, 4.4), betonMal);
    tabanUst.position.y = 0.2; tabanUst.castShadow = tabanUst.receiveShadow = true;
    grup.add(tabanUst);

    // 4 ayak
    const yuk = 9;
    for (const [sx, sz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
      const ayak = new THREE.Mesh(new THREE.BoxGeometry(0.26, yuk, 0.26), metalMal);
      ayak.position.set(sx, yuk / 2 + 0.4, sz);
      ayak.castShadow = true;
      grup.add(ayak);
    }
    // çaprazlar
    for (let kat = 0; kat < 3; kat++) {
      const ky = 1.6 + kat * 2.7;
      for (const yon of [0, 1]) {
        const capraz = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.12, 0.12), metalMal);
        capraz.position.set(0, ky, yon ? -1.7 : 1.7);
        capraz.rotation.z = yon ? 0.52 : -0.52;
        grup.add(capraz);
        const capraz2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 4.9), metalMal);
        capraz2.position.set(yon ? -1.7 : 1.7, ky, 0);
        capraz2.rotation.x = yon ? 0.52 : -0.52;
        grup.add(capraz2);
      }
    }

    // platform
    const platform = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 5.2), metalMal);
    platform.position.y = yuk + 0.5;
    platform.castShadow = platform.receiveShadow = true;
    grup.add(platform);

    // korkuluk
    for (const [px, pz, w, d] of [[0, 2.5, 5.2, 0.1], [0, -2.5, 5.2, 0.1], [2.5, 0, 0.1, 5.2], [-2.5, 0, 0.1, 5.2]]) {
      const kor = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, d), metalMal);
      kor.position.set(px, yuk + 1.1, pz);
      grup.add(kor);
    }

    // kulübe
    const kulube = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.3, 2.9), betonMal);
    kulube.position.set(0, yuk + 1.75, -0.6);
    kulube.castShadow = kulube.receiveShadow = true;
    grup.add(kulube);
    const cati = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 3.6), metalMal);
    cati.position.set(0, yuk + 2.98, -0.6);
    cati.castShadow = true;
    grup.add(cati);

    // projektör
    const pGovde = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.5, 14), metalMal);
    pGovde.rotation.x = Math.PI / 2 - 0.3;
    pGovde.position.set(1.0, yuk + 2.1, 1.6);
    grup.add(pGovde);
    const lamba = new THREE.Mesh(
      new THREE.CircleGeometry(0.3, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3d0 })
    );
    lamba.position.set(1.0, yuk + 2.16, 1.86);
    lamba.rotation.x = -0.3;
    lamba.userData.birlestirme = false;   // rengi oyun içinde değişiyor
    grup.add(lamba);

    const isik = new THREE.SpotLight(0xfff0cc, 0, 110, Math.PI / 9, 0.45, 1.4);
    /* Görünürlüğü hiç değişmez: ışık sayısı sabit kalsın ki
       gölgelendiriciler gece ve alarmda yeniden derlenmesin. */
    isik.position.set(x + 1.0, y + yuk + 2.1, SINIR_Z + 7.6);
    isik.target.position.set(x, y, SINIR_Z - 40);
    this.nesne.add(isik);
    this.nesne.add(isik.target);
    this.projektorler.push({ isik, lamba, taban: { x: x + 1, y: y + yuk + 2.1, z: SINIR_Z + 7.6 } });

    // bayrak direği
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 8), metalMal);
    direk.position.set(-2.2, yuk + 2.6, 2.2);
    grup.add(direk);

    grubuBirlestir(grup, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(grup);
    this.kuleler.push(grup);
    this.carpisanlar.push(this._aabb(x, y, SINIR_Z + 6, 4.6, yuk + 3.2, 4.6));
  }

  /* ---------------- uyarı tabelaları ---------------- */
  _tabelalar() {
    const tuval = document.createElement('canvas');
    tuval.width = 256; tuval.height = 160;
    const g = tuval.getContext('2d');
    g.fillStyle = '#c8b43c'; g.fillRect(0, 0, 256, 160);
    g.strokeStyle = '#1a1710'; g.lineWidth = 7; g.strokeRect(5, 5, 246, 150);
    g.fillStyle = '#1a1710';
    g.font = 'bold 30px Arial'; g.textAlign = 'center';
    g.fillText('DİKKAT', 128, 46);
    g.font = 'bold 21px Arial';
    g.fillText('SINIR BÖLGESİ', 128, 80);
    g.font = '16px Arial';
    g.fillText('GEÇMEK YASAKTIR', 128, 106);
    g.fillText('ATEŞ AÇILIR', 128, 130);
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;

    const mal = new THREE.MeshStandardMaterial({ map: doku, roughness: 0.78, metalness: 0.1, side: THREE.DoubleSide });
    const direkMal = new THREE.MeshStandardMaterial({ color: 0x5a5f63, roughness: 0.7, metalness: 0.6 });
    const kap = new THREE.Group();
    kap.name = 'tabelalar';

    /* Tabelalar duvarın kendi yüzüne vidalanır; açıklıklara
       denk gelenler atlanır. */
    /* Panel ORTALARINA asılır (sütunlara değil): sütun x'in 4'ün
       katı olduğu yerdedir, oraya asılan tabela iki yana taşar. */
    for (const x of [-146, -94, -38, 42, 94, 146]) {
      if (sinirAcikligi(x, 2)) continue;
      const y = this.arazi.yukseklik(x, SINIR_Z);
      const z = SINIR_Z + DUVAR_KALIN / 2 + 0.02;
      const tabela = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.88), mal);
      tabela.position.set(x, y + 2.52, z + 0.03);
      kap.add(tabela);
      // arkasındaki montaj plakası
      const plaka = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.98, 0.04), direkMal);
      plaka.position.set(x, y + 2.52, z);
      plaka.castShadow = true;
      kap.add(plaka);
    }
    grubuBirlestir(kap, { golge: { castShadow: true, receiveShadow: false } });
    this.nesne.add(kap);
  }

  /* ---------------- geçit işaretleri ---------------- */
  _gecitIsaretleri() {
    // Geçidin iki yanında kum torbası mevzileri ve dikkat çekici direkler
    const mal = new THREE.MeshStandardMaterial({ color: 0xd8c24a, roughness: 0.6, metalness: 0.2 });
    const kirmizi = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6, metalness: 0.2 });
    const kap = new THREE.Group();
    kap.name = 'gecit-isaretleri';
    for (const yon of [-1, 1]) {
      const x = yon * (GECIT_GENISLIK / 2);
      const y = this.arazi.yukseklik(x, SINIR_Z);
      for (let k = 0; k < 6; k++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.55, 8), k % 2 ? kirmizi : mal);
        seg.position.set(x, y + 0.28 + k * 0.55, SINIR_Z);
        seg.castShadow = true;
        kap.add(seg);
      }
      const tepe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8),
        new THREE.MeshStandardMaterial({ color: 0xffdf7a, emissive: 0x6b4d00, roughness: 0.4 }));
      tepe.position.set(x, y + 3.45, SINIR_Z);
      kap.add(tepe);
    }
    grubuBirlestir(kap, { golge: { castShadow: true, receiveShadow: false } });
    this.nesne.add(kap);
  }

  _aabb(x, y, z, g, yu, d) {
    return {
      min: new THREE.Vector3(x - g / 2, y, z - d / 2),
      max: new THREE.Vector3(x + g / 2, y + yu, z + d / 2)
    };
  }

  /** Projektörleri gece/alarm durumunda yakar. */
  projektorAyarla(acik, siddet = 2.4) {
    for (const p of this.projektorler) {
      p.acik = !!acik;
      p.isik.intensity = acik ? siddet : 0;
      p.lamba.material.color.setHex(acik ? 0xfff3d0 : 0x4a4740);
    }
  }

  /** Projektörler tarama hareketi. */
  guncelle(dt, zaman) {
    for (let i = 0; i < this.projektorler.length; i++) {
      const p = this.projektorler[i];
      if (!p.acik) continue;
      const a = Math.sin(zaman * 0.22 + i * 2.1) * 42;
      p.isik.target.position.set(p.taban.x + a, this.arazi.yukseklik(p.taban.x + a, -46), -46);
      p.isik.target.updateMatrixWorld();
    }
  }

  yikim() {
    this.nesne.traverse((n) => {
      n.geometry?.dispose?.();
      if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
      else n.material?.dispose?.();
    });
  }
}
