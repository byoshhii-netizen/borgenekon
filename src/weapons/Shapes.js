/* ============================================================
   Shapes.js — silah modelleme araç seti
   ------------------------------------------------------------
   Silahların "karton kutu" görünmesinin sebebi, gövdelerin düz
   BoxGeometry'den kurulmasıydı: keskin kenar, düz yüzey, sıfır
   siluet. Buradaki yardımcılar üç şey getiriyor:

     1. PAHLI KUTU   — bütün kenarları kırık kutu. Işık kenarda
                       kırıldığı için parça anında "metal" durur.
     2. YAN PROFİL   — silahın yandan görünüşü bir çokgen olarak
                       verilir, derinlik boyunca ekstrüde edilir.
                       Her silahın kendi silueti buradan çıkar.
     3. TORNA        — namlu, susturucu, gaz silindiri gibi dönel
                       parçalar gerçek profiliyle (kademeler,
                       konik ağız, bilezikler) üretilir.

   Hepsi önbellekli: aynı ölçüdeki parça bir kez hesaplanır.
   Ölçü birimi metredir, +X silahın ileri yönüdür.
   ============================================================ */

import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const ONBELLEK = new Map();

function onbellekli(anahtar, uret) {
  let g = ONBELLEK.get(anahtar);
  if (!g) { g = uret(); ONBELLEK.set(anahtar, g); }
  return g;
}

/**
 * Kenarları yumuşat ve işaretle. Pah üç dilimde kırılır, normaller
 * 40 dereceye kadar kaynaşır: kenarda yuvarlak bir parlama çizgisi
 * oluşur. uv.x = 10 + pay, gölgelendiriciye pahın yerini söyler.
 */
function kenarla(ham, derinlik, p) {
  const g = toCreasedNormals(ham, 0.72), P = g.attributes.position, U = new Float32Array(P.count * 2), a = derinlik / 2 - p; ham.dispose();
  for (let i = 0; i < P.count; i++) { const t = Math.min(1, Math.max(0, (Math.abs(P.getZ(i)) - a) / p)); U[i * 2] = 10 + Math.min(1, 4.4 * t * (1 - t)); }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g;
}
/** Dönel ve hazır parçalarda pah işareti yok. */
const uvSifirla = (g) => { const u = g.attributes.uv; if (u) for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); return g; };

/** Araç setinin ürettiği bütün geometrileri serbest bırakır. */
export function sekilleriBosalt() {
  for (const g of ONBELLEK.values()) g.dispose?.();
  ONBELLEK.clear();
}

/* ------------------------------------------------------------
   Köşeleri yuvarlatılmış dikdörtgen (2B)
   ------------------------------------------------------------ */
function yuvarlakDikdortgen(g, y, r) {
  const s = new THREE.Shape();
  const yg = g / 2, yy = y / 2;
  const k = Math.min(r, yg * 0.95, yy * 0.95);
  s.moveTo(-yg + k, -yy);
  s.lineTo(yg - k, -yy);
  s.quadraticCurveTo(yg, -yy, yg, -yy + k);
  s.lineTo(yg, yy - k);
  s.quadraticCurveTo(yg, yy, yg - k, yy);
  s.lineTo(-yg + k, yy);
  s.quadraticCurveTo(-yg, yy, -yg, yy - k);
  s.lineTo(-yg, -yy + k);
  s.quadraticCurveTo(-yg, -yy, -yg + k, -yy);
  return s;
}

/* ------------------------------------------------------------
   Pahlı kutu
   ------------------------------------------------------------ */
/**
 * Bütün kenarları kırık kutu.
 * @param {number} g  X boyu (ileri)
 * @param {number} y  Y boyu (yükseklik)
 * @param {number} d  Z boyu (genişlik)
 * @param {number} pah kenar kırma payı (m)
 */
export function pahliKutuGeo(g, y, d, pah = 0.004) {
  const p = Math.min(pah, g * 0.3, y * 0.3, d * 0.3);
  const anahtar = `pk:${g.toFixed(4)},${y.toFixed(4)},${d.toFixed(4)},${p.toFixed(4)}`;
  return onbellekli(anahtar, () => {
    const sekil = yuvarlakDikdortgen(g, y, p * 1.6);
    const geo = new THREE.ExtrudeGeometry(sekil, {
      depth: Math.max(0.0005, d - p * 2),
      bevelEnabled: true,
      bevelThickness: p,
      bevelSize: p,
      bevelSegments: 3,
      curveSegments: 3,
      steps: 1
    });
    geo.translate(0, 0, -(d - p * 2) / 2);
    return kenarla(geo, d, p);
  });
}

export function pahliKutu(g, y, d, mal, x = 0, yy = 0, z = 0, pah = 0.004) {
  const m = new THREE.Mesh(pahliKutuGeo(g, y, d, pah), mal);
  m.position.set(x, yy, z);
  return m;
}

/* ------------------------------------------------------------
   Yan profil ekstrüzyonu
   ------------------------------------------------------------ */
/**
 * Silahın YANDAN görünüşünü ekstrüde eder.
 * @param {Array<[number,number]>} noktalar [x, y] çiftleri; x ileri,
 *   y yukarı. Saat yönünün tersine verilmeli.
 * @param {number} derinlik Z kalınlığı
 * @param {number} pah kenar kırma payı
 */
export function yanProfilGeo(noktalar, derinlik, pah = 0.004) {
  const p = Math.min(pah, derinlik * 0.32);
  const anahtar = 'yp:' + derinlik.toFixed(4) + ':' + p.toFixed(4) + ':'
    + noktalar.map((n) => n[0].toFixed(4) + ',' + n[1].toFixed(4)).join(';');
  return onbellekli(anahtar, () => {
    const s = new THREE.Shape();
    s.moveTo(noktalar[0][0], noktalar[0][1]);
    for (let i = 1; i < noktalar.length; i++) s.lineTo(noktalar[i][0], noktalar[i][1]);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.0005, derinlik - p * 2),
      bevelEnabled: true,
      bevelThickness: p,
      bevelSize: p,
      bevelSegments: 3,
      curveSegments: 3,
      steps: 1
    });
    geo.translate(0, 0, -(derinlik - p * 2) / 2);
    return kenarla(geo, derinlik, p);
  });
}

export function yanProfil(noktalar, derinlik, mal, x = 0, y = 0, z = 0, pah = 0.004) {
  const m = new THREE.Mesh(yanProfilGeo(noktalar, derinlik, pah), mal);
  m.position.set(x, y, z);
  return m;
}

/* ------------------------------------------------------------
   Torna (dönel) parça
   ------------------------------------------------------------ */
/**
 * Eksen +X olacak şekilde dönel parça üretir.
 * @param {Array<[number,number]>} profil [x, yariCap] çiftleri,
 *   x arkadan öne artarak.
 * @param {number} dilim çevresel bölüm sayısı
 */
export function tornaGeo(profil, dilim = 14) {
  const anahtar = 'tr:' + dilim + ':'
    + profil.map((n) => n[0].toFixed(4) + ',' + n[1].toFixed(4)).join(';');
  return onbellekli(anahtar, () => {
    const noktalar = profil.map(([x, r]) => new THREE.Vector2(Math.max(0.0001, r), x));
    const geo = new THREE.LatheGeometry(noktalar, dilim);
    /* Lathe ekseni +Y; silah ekseni +X. */
    geo.rotateZ(-Math.PI / 2);
    return uvSifirla(toCreasedNormals(geo, 0.6));
  });
}

export function torna(profil, mal, x = 0, y = 0, z = 0, dilim = 14) {
  const m = new THREE.Mesh(tornaGeo(profil, dilim), mal);
  m.position.set(x, y, z);
  return m;
}

/* ------------------------------------------------------------
   Namlu — kademeli, ağzı konik
   ------------------------------------------------------------ */
/**
 * @param {number} boy namlu uzunluğu
 * @param {number} capKok dipteki yarıçap
 * @param {number} capAgiz ağızdaki yarıçap
 * @param {object} s ek: {bilezik:[x oranları], gazBlogu:oran}
 */
export function namluGeo(boy, capKok = 0.0105, capAgiz = 0.0082, s = {}) {
  const p = [[0, capKok * 1.22], [boy * 0.035, capKok * 1.22], [boy * 0.05, capKok]];
  for (const o of (s.bilezik ?? [])) {
    p.push([boy * (o - 0.012), capKok * 0.98], [boy * (o - 0.008), capKok * 1.25],
      [boy * (o + 0.008), capKok * 1.25], [boy * (o + 0.012), capKok * 0.98]);
  }
  const ara = capKok + (capAgiz - capKok) * 0.6;
  p.push([boy * 0.62, ara], [boy * 0.95, capAgiz], [boy * 0.985, capAgiz * 1.18],
    [boy, capAgiz * 1.18], [boy, capAgiz * 0.52]);
  p.sort((a, b) => a[0] - b[0]);
  return tornaGeo(p, s.dilim ?? 14);
}

export function namlu(boy, mal, capKok, capAgiz, s = {}) {
  return new THREE.Mesh(namluGeo(boy, capKok, capAgiz, s), mal);
}

/* ------------------------------------------------------------
   Boru (içi boş silindir) — namlu kılıfı, susturucu kovanı
   ------------------------------------------------------------ */
export function boruGeo(boy, disR, icR, dilim = 16) {
  const anahtar = `br:${boy.toFixed(4)},${disR.toFixed(4)},${icR.toFixed(4)},${dilim}`;
  return onbellekli(anahtar, () => {
    const p = [
      new THREE.Vector2(icR, 0), new THREE.Vector2(disR, 0),
      new THREE.Vector2(disR, boy), new THREE.Vector2(icR, boy),
      new THREE.Vector2(icR, 0)
    ];
    const geo = new THREE.LatheGeometry(p, dilim);
    geo.rotateZ(-Math.PI / 2);
    geo.translate(0, 0, 0);
    geo.computeVertexNormals();
    return geo;
  });
}

export function boru(boy, disR, icR, mal, x = 0, y = 0, z = 0, dilim = 16) {
  const m = new THREE.Mesh(boruGeo(boy, disR, icR, dilim), mal);
  m.position.set(x, y, z);
  return m;
}

/* ------------------------------------------------------------
   Havalandırma delikleri — kılıf üstünde delik sırası
   ------------------------------------------------------------ */
/**
 * Gerçek delik açmak (CSG) pahalı; bunun yerine deliklerin
 * içine koyu renkli küçük silindirler oturtulur. Uzaktan ve
 * birinci şahıs mesafesinde delikten ayırt edilemez.
 */
export function delikSirasi(mal, {
  adet = 6, baslangic = 0, aralik = 0.018, yariCap = 0.0055,
  yuksek = 0, derinlik = 0.03, aci = 0
} = {}) {
  const grup = new THREE.Group();
  const geo = onbellekli(`dl:${yariCap.toFixed(4)},${derinlik.toFixed(4)}`,
    () => new THREE.CylinderGeometry(yariCap, yariCap, derinlik, 10));
  for (let i = 0; i < adet; i++) {
    const m = new THREE.Mesh(geo, mal);
    m.rotation.x = Math.PI / 2;
    m.rotation.z = aci;
    m.position.set(baslangic + i * aralik, yuksek, 0);
    grup.add(m);
  }
  return grup;
}

/* ------------------------------------------------------------
   Picatinny ray — dişli üst ray
   ------------------------------------------------------------ */
export function ray(boy, mal, {
  genislik = 0.021, yukseklik = 0.009, dis = true
} = {}) {
  const grup = new THREE.Group();
  grup.add(pahliKutu(boy, yukseklik * 0.55, genislik, mal, boy / 2, 0, 0, 0.0012));
  if (dis) {
    const adet = Math.max(2, Math.floor(boy / 0.0105));
    const disGeo = pahliKutuGeo(0.0052, yukseklik * 0.62, genislik * 0.92, 0.0009);
    for (let i = 0; i < adet; i++) {
      const m = new THREE.Mesh(disGeo, mal);
      m.position.set(0.004 + i * 0.0105, yukseklik * 0.42, 0);
      grup.add(m);
    }
  }
  return grup;
}

/* ------------------------------------------------------------
   Tutuş dokusu — kabza / kundak üstüne kabartma çizgiler
   ------------------------------------------------------------ */
export function tutusCizgileri(mal, {
  adet = 6, boy = 0.05, aralik = 0.009, kalinlik = 0.0022,
  derinlik = 0.045, aci = 0, x = 0, y = 0, z = 0
} = {}) {
  const grup = new THREE.Group();
  const geo = pahliKutuGeo(kalinlik, boy, derinlik, 0.0007);
  for (let i = 0; i < adet; i++) {
    const m = new THREE.Mesh(geo, mal);
    m.position.set(i * aralik, 0, 0);
    grup.add(m);
  }
  grup.position.set(x, y, z);
  grup.rotation.z = aci;
  return grup;
}
