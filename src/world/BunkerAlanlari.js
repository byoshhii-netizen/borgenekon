/* ============================================================
   BORGENEKON — sığınak alanları

   Sığınak girişleri arazide gerçek bir çukur açar. Çukur hem
   arazi ağının (mesh) yüksekliğini hem de oyuncunun bastığı
   zemini aynı formülle belirler; böylece görsel ile fizik
   birbirinden ayrışmaz.

   Oda, çukurun kenarından başlayıp arazinin ALTINA doğru uzanır;
   kendi tavanı olduğu için yukarıdan toprak görünmez.
   ============================================================ */

export const SIGINAK_LISTESI = [
  /* 1 numara MERKEZ sığınaktır: komuta masası, sabit telsiz ve
     sınır kameraları oraya kurulur. Haritada da 1 yazar. */
  { no: 1, ad: 'MERKEZ SIĞINAK', merkez: true,
    x: -30, z: 22,  aci: 0,            yatak: true,  derinlik: 4.2 },
  { no: 2, ad: 'DOĞU MEVZİSİ',
    x: 44,  z: 64,  aci: Math.PI,      yatak: true,  derinlik: 4.0 },
  { no: 3, ad: 'BATI MEVZİSİ',
    x: -66, z: 34,  aci: Math.PI / 2,  yatak: false, derinlik: 3.8 }
];

/* Çukur, girişin ÖNÜNDE açılır; oda toprağın altında gömülü kalır.
   Yerel eksende [-arka, on] x [-yan, yan] dikdörtgeni tam
   derinliktedir ve kenarları DİKTİR (beton istinat duvarı).
   İniş, arka duvarın ortasındaki merdivenle yapılır.

   Eskiden çukurun çevresinde 6,5 metrelik bir toprak rampası
   vardı: kaba arazi ızgarası bu rampada kırılıyor, duvarların
   dışında kara dilimler ve boşta kalan bina temelleri oluşuyordu.
   Şimdi arazi ağı düz kalır, çukurun üstü piksel piksel kesilir. */
export const CUKUR = {
  arka: 7.5,
  on: 5.0,            // portalın hemen dibi (oda 5.5'te başlar)
  yan: 4.6,
  merdiven: 6.8,      // merdivenin yatay boyu
  merdivenGen: 3.0,
  duvar: 0.55
};

/** Oda ölçüleri (tüm sığınaklarda ortak). */
export const SIGINAK_ODA = {
  baslangic: 5.5,    // çukur merkezinden uzaklık
  uzunluk: 15.0,     // ana galeri
  genislik: 8.2,
  yukseklik: 2.95,
  koridorGen: 3.4,
  /* yan odalar: ana galeriden açılan cephanelik ve revir */
  yanOda: { baslangicX: 3.6, uzunluk: 5.2, derinlik: 4.4 }
};

/**
 * Verilen noktada sığınak çukurunun zemini ne kadar düşürdüğü.
 * 0 veya negatif döner. Merdiven boyunca doğrusal iner.
 */
export function siginakCukuru(x, z) {
  for (const s of SIGINAK_LISTESI) {
    const dx = x - s.x, dz = z - s.z;
    if (dx * dx + dz * dz > 420) continue;
    const c = Math.cos(s.aci), sn = Math.sin(s.aci);
    const lx = dx * c - dz * sn;
    const lz = dx * sn + dz * c;
    if (lx > CUKUR.on || Math.abs(lz) > CUKUR.yan) continue;
    if (lx >= -CUKUR.arka) return -s.derinlik;
    if (Math.abs(lz) > CUKUR.merdivenGen / 2) continue;
    const t = (-CUKUR.arka - lx) / CUKUR.merdiven;
    if (t < 1) return -s.derinlik * (1 - t);
  }
  return 0;
}

/** Arazi gölgelendiricisi için çukur dikdörtgenleri (GLSL). */
export function cukurKesimi() {
  const f = (n) => n.toFixed(4);
  return SIGINAK_LISTESI.map((s) => {
    const c = Math.cos(s.aci), n = Math.sin(s.aci);
    return `{ vec2 d = vAraziXZ - vec2(${f(s.x)}, ${f(s.z)});
      float lx = d.x * ${f(c)} - d.y * ${f(n)}, lz = abs(d.x * ${f(n)} + d.y * ${f(c)});
      if (lx < ${f(CUKUR.on + 0.3)} && ((lx > ${f(-CUKUR.arka - 0.3)} && lz < ${f(CUKUR.yan + 0.3)})
        || (lx > ${f(-CUKUR.arka - CUKUR.merdiven)} && lz < ${f(CUKUR.merdivenGen / 2 + 0.2)}))) discard; }`;
  }).join('\n');
}

/**
 * Sığınak iç hacmi. Verilen yatay nokta bir sığınağın koridor veya
 * odasının içindeyse { taban, tavan, derin } döner, değilse null.
 * taban: iç zemin yüksekliği, tavan: tavanın alt yüzü.
 */
export function siginakIcHacim(x, z, hamYukseklik) {
  const O = SIGINAK_ODA;
  const kor0 = O.baslangic - 2.2;             // portal ağzı biraz dışarıda
  const odaX0 = O.baslangic;
  const odaX1 = O.baslangic + O.uzunluk;
  for (const s of SIGINAK_LISTESI) {
    const dx = x - s.x, dz = z - s.z;
    const c = Math.cos(s.aci), sn = Math.sin(s.aci);
    const lx = dx * c - dz * sn;
    const lz = dx * sn + dz * c;
    const Y = O.yanOda;
    const yanX0 = odaX0 + Y.baslangicX;
    const yanX1 = yanX0 + Y.uzunluk;
    let tavanY = 0;
    if (lx >= kor0 && lx < odaX0 && Math.abs(lz) <= O.koridorGen / 2 - 0.05) tavanY = 2.25;
    else if (lx >= odaX0 && lx <= odaX1 && Math.abs(lz) <= O.genislik / 2 - 0.05) tavanY = O.yukseklik;
    else if (lx >= yanX0 && lx <= yanX1
      && Math.abs(lz) > O.genislik / 2 - 0.05
      && Math.abs(lz) <= O.genislik / 2 + Y.derinlik) tavanY = O.yukseklik - 0.35;
    else continue;
    const dip = hamYukseklik(s.x, s.z) - s.derinlik;
    return { taban: dip, tavan: dip + tavanY, giris: { x: s.x, z: s.z } };
  }
  return null;
}
