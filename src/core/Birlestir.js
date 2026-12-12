/* ============================================================
   BORGENEKON — geometri birleştirme (çizim çağrısı azaltma)

   Bir yapı onlarca küçük kutudan oluştuğunda her parça ayrı bir
   çizim çağrısı demektir. Bu modül, aynı malzemeyi paylaşan
   hareketsiz parçaları tek bir ağ (mesh) hâline getirir.
   Böylece görsel aynı kalırken çizim çağrısı sayısı büyük
   ölçüde düşer — yüksek grafik ayarlarındaki takılmanın en
   büyük sebebi budur.

   ÖNEMLİ: Birleştirilemeyen parçalar sahnede OLDUĞU GİBİ kalır.
   (Eskiden kümesi birleşemeyen her parça yine de sahneden
   siliniyordu; bu yüzden kendi malzemesi olan tek parçalar —
   bayrak göndesi, topuz, kaide kapağı, bina söveleri — görünmez
   oluyor, ama çarpışma kutuları yerinde kaldığı için "görünmez
   duvar" oluşuyordu.)
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ------------------------------------------------------------
   Malzeme tekilleştirme

   Yapılar kurulurken aynı görünüme sahip malzeme birden çok kez
   ayrı ayrı yaratılıyor (her parça kendi `new MeshStandardMaterial`
   çağrısını yapıyor). Üç.js bunları farklı malzeme sayar, bu yüzden
   birleştirme onları ayrı kümelere koyar ve her biri ayrı çizim
   çağrısı olur. Görünümü belirleyen alanlardan bir imza çıkarıp
   aynı imzalı malzemeleri TEK örnekte toplarız; böylece gerçekten
   birleşebilirler.
   ------------------------------------------------------------ */
function malzemeImzasi(m) {
  const d = (t) => (t ? t.uuid : '-');
  return [
    m.type,
    m.color?.getHexString?.() ?? '-',
    m.emissive?.getHexString?.() ?? '-',
    m.emissiveIntensity ?? '-',
    m.roughness ?? '-', m.metalness ?? '-',
    m.opacity, m.transparent ? 1 : 0, m.side,
    m.depthWrite ? 1 : 0, m.depthTest ? 1 : 0,
    m.alphaTest ?? 0, m.flatShading ? 1 : 0, m.wireframe ? 1 : 0,
    m.vertexColors ? 1 : 0, m.fog === false ? 0 : 1, m.toneMapped === false ? 0 : 1,
    d(m.map), d(m.normalMap), d(m.roughnessMap), d(m.metalnessMap),
    d(m.aoMap), d(m.alphaMap), d(m.emissiveMap),
    m.map ? `${m.map.repeat.x},${m.map.repeat.y},${m.map.offset.x},${m.map.offset.y}` : '-'
  ].join('|');
}

/** Aynı görünümdeki malzemeler için tek bir örnek döndürür.
    Önbellek ÇAĞRI BAŞINA tutulur: atılmış (dispose edilmiş) bir
    malzemenin sonraki sahnede yeniden kullanılması imkânsız olsun. */
function malzemeyiTekille(onbellek, m) {
  if (!m || Array.isArray(m) || m.userData?.tekillestirme === false) return m;
  const imza = malzemeImzasi(m);
  const varOlan = onbellek.get(imza);
  if (varOlan) return varOlan;
  onbellek.set(imza, m);
  return m;
}

/** Birleştirmeye uygun mu? (örneklenmiş ve animasyonlu olanlar hariç) */
function uygunMu(n) {
  return n.isMesh === true
    && n.isInstancedMesh !== true
    && n.isSkinnedMesh !== true
    && n.userData.birlestirme !== false
    && !!n.geometry
    && !!n.geometry.attributes.position;
}

/**
 * Bir grubun içindeki hareketsiz ağları malzemeye göre birleştirir.
 * @param {THREE.Object3D} kok Birleştirilecek grup
 * @param {Object} secenek
 *   - koru: birleştirme dışında tutulacak nesne adları
 *   - golge: birleşik ağların gölge davranışı {castShadow, receiveShadow}
 *   - derin: false ise yalnızca kökün DOĞRUDAN mesh çocukları
 *            birleşir; alt gruplar (kemikler) olduğu gibi kalır.
 * @returns {{once:number, sonra:number}} çizim nesnesi sayıları
 */
export function grubuBirlestir(kok, {
  koru = [], golge = null, derin = true, geometrileriAt = true
} = {}) {
  kok.updateMatrixWorld(true);
  const tersKok = new THREE.Matrix4().copy(kok.matrixWorld).invert();

  /** malzeme -> {malzeme, geometriler[], kaynaklar[], golgeVer, golgeAl} */
  const kumeler = new Map();
  const malzemeOnbellek = new Map();
  let once = 0;

  const ziyaret = (n) => {
    if (!n.isMesh) return;
    once++;
    if (!uygunMu(n)) return;
    if (koru.includes(n.name)) return;
    if (Array.isArray(n.material)) return;     // çok malzemeli: dokunma

    // aynı görünümdeki malzemeler tek örnekte toplansın
    const mal = malzemeyiTekille(malzemeOnbellek, n.material);
    if (mal !== n.material) n.material = mal;
    if (!kumeler.has(mal)) {
      kumeler.set(mal, {
        malzeme: mal, geometriler: [], kaynaklar: [], golgeVer: false, golgeAl: false
      });
    }
    const k = kumeler.get(mal);

    const geo = n.geometry.clone();
    // yerel dönüşümü kök uzayına taşı
    const m = new THREE.Matrix4().multiplyMatrices(tersKok, n.matrixWorld);
    geo.applyMatrix4(m);
    // birleştirme için fazlalıkları at
    geo.morphAttributes = {};
    k.geometriler.push(geo);
    k.kaynaklar.push(n);                       // kümesi başarılı olursa silinir
    k.golgeVer = k.golgeVer || n.castShadow;
    k.golgeAl = k.golgeAl || n.receiveShadow;
  };
  if (derin) kok.traverse(ziyaret);
  else for (const c of kok.children.slice()) ziyaret(c);

  let sonra = once;

  for (const k of kumeler.values()) {
    // Tek parçalık küme: birleştirmenin faydası yok, parça YERİNDE kalır.
    if (k.geometriler.length < 2) {
      for (const g of k.geometriler) g.dispose();
      continue;
    }

    // tüm geometrileri aynı biçime getir (indeksli / indeksiz uyuşmazlığı)
    const hepsiIndeksiz = k.geometriler.map((g) => {
      if (g.index === null) return g;
      const y = g.toNonIndexed();
      g.dispose();
      return y;
    });

    let birlesik = null;
    try {
      birlesik = mergeGeometries(hepsiIndeksiz, false);
    } catch (e) {
      console.warn('Geometri birleştirilemedi, ayrı çizilecek:', e);
      birlesik = null;
    }

    // Birleşme başarısız: kopyaları at, ASILLARI SAHNEDE BIRAK.
    if (!birlesik) {
      for (const g of hepsiIndeksiz) g.dispose();
      continue;
    }

    birlesik.computeBoundingSphere();
    const ag = new THREE.Mesh(birlesik, k.malzeme);
    ag.castShadow = golge?.castShadow ?? k.golgeVer;
    ag.receiveShadow = golge?.receiveShadow ?? k.golgeAl;
    ag.matrixAutoUpdate = false;
    ag.name = 'birlesik';
    kok.add(ag);

    sonra = sonra - hepsiIndeksiz.length + 1;
    for (const g of hepsiIndeksiz) g.dispose();

    // Yalnızca BU kümenin asılları kaldırılır.
    for (const n of k.kaynaklar) {
      n.parent?.remove(n);
      /* Karakter modelleri geometrilerini ORTAK bir önbellekten
         alır (her düşman aynı BufferGeometry örneğini kullanır).
         Böyle bir durumda kaynağı atmak bütün diğer düşmanları
         bozar; o yüzden atma isteğe bağlı. */
      if (geometrileriAt) n.geometry?.dispose?.();
    }
  }

  kok.updateMatrixWorld(true);
  return { once, sonra };
}

/**
 * İskeletli (kemik hiyerarşisi olan) bir modeli birleştirir.
 *
 * Karakterler onlarca küçük kutudan kuruluyor: tek bir asker 77
 * ayrı çizim nesnesi demekti. Sekiz dost, yirmi düşman ve
 * gölgeleriyle birlikte kare başına 1500'ün üzerinde çizim
 * çağrısı çıkıyor, bu da düzenli takılmanın asıl sebebi oluyordu.
 *
 * Burada hiyerarşi KORUNUR (animasyon çalışmaya devam eder):
 * her kemiğin yalnızca kendi doğrudan mesh çocukları, malzemeye
 * göre tek bir ağda toplanır.
 *
 * @param {THREE.Object3D} kok Karakterin kökü
 * @param {string[]} atla Birleştirilmeyecek düğüm adları
 */
export function iskeletiBirlestir(kok, { atla = [] } = {}) {
  const dugumler = [];
  kok.traverse((n) => {
    if (n.isMesh || n.isSprite || n.isLight) return;
    if (atla.includes(n.name)) return;
    dugumler.push(n);
  });
  let once = 0, sonra = 0;
  for (const d of dugumler) {
    /* Doğrudan mesh çocuğu ikiden azsa birleştirmenin faydası yok. */
    let mesh = 0;
    for (const c of d.children) if (c.isMesh) mesh++;
    if (mesh < 2) { once += mesh; sonra += mesh; continue; }
    const r = grubuBirlestir(d, { derin: false, geometrileriAt: false });
    once += r.once;
    sonra += r.sonra;
  }
  return { once, sonra };
}

/**
 * Aynı geometriyi paylaşan dağınık nesneler için örneklenmiş ağ üretir.
 * @param {THREE.BufferGeometry} geo
 * @param {THREE.Material} malzeme
 * @param {Array<{konum:THREE.Vector3, aci:THREE.Euler, olcek:THREE.Vector3}>} ogeler
 */
export function ornekliAg(geo, malzeme, ogeler, { golgeVer = true, golgeAl = true } = {}) {
  const ag = new THREE.InstancedMesh(geo, malzeme, ogeler.length);
  ag.castShadow = golgeVer;
  ag.receiveShadow = golgeAl;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  ogeler.forEach((o, i) => {
    q.setFromEuler(o.aci ?? new THREE.Euler());
    m.compose(o.konum, q, o.olcek ?? new THREE.Vector3(1, 1, 1));
    ag.setMatrixAt(i, m);
  });
  ag.instanceMatrix.needsUpdate = true;
  ag.computeBoundingSphere?.();
  return ag;
}
