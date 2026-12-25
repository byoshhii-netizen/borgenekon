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

/**
 * Komşu yapıların kabuklarını karo karo tek ağda toplar.
 *
 * Her bina kendi içinde malzemeye göre zaten birleşikti, ama kasabaya
 * bakınca kırk binanın her biri beş altı çağrı daha demekti: çizim
 * kartı boş dururken işlemci çağrı yetiştirmeye çalışıyordu. Aynı
 * karodaki aynı malzemeli kabuklar (yalnız `userData.sabit` işaretli,
 * hiç kıpırdamayan ağlar) tek çağrıya iner. İç eşyalar uzaklığa göre
 * gizlendiği, kapılar döndüğü için dokunulmaz.
 */
export function yigin(kok, { karo = 84 } = {}) {
  kok.updateMatrixWorld(true); const K = new Map(), v = new THREE.Vector3(), ters = new THREE.Matrix4().copy(kok.matrixWorld).invert(); let once = 0;
  kok.traverse((n) => {
    if (!n.isMesh || !n.userData.sabit) return; const g = n.geometry, s = g.boundingSphere; if (!s || s.radius > karo * 0.9) return;
    v.copy(s.center).applyMatrix4(n.matrixWorld); const an = [n.material.uuid, Math.floor(v.x / karo), Math.floor(v.z / karo), +n.castShadow, +n.receiveShadow, n.layers.mask, n.renderOrder, Object.keys(g.attributes).sort()].join('|');
    let k = K.get(an); if (!k) K.set(an, k = []); k.push(n); once++;
  });
  let sonra = 0; const nm = new THREE.Matrix3(), m = new THREE.Matrix4(), p = new THREE.Vector3();
  for (const L of K.values()) {
    sonra++; if (L.length < 2) continue;
    let nk = 0, ni = 0; for (const n of L) { nk += n.geometry.attributes.position.count; ni += n.geometry.index.count; }
    const ilk = L[0], O = {}; for (const [ad, a] of Object.entries(ilk.geometry.attributes)) O[ad] = new a.array.constructor(nk * a.itemSize); const D = nk > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const orta = new THREE.Vector3(); for (const n of L) orta.add(v.copy(n.geometry.boundingSphere.center).applyMatrix4(n.matrixWorld)); orta.multiplyScalar(1 / L.length).applyMatrix4(ters);
    let kb = 0, ib = 0;
    for (const n of L) {
      const g = n.geometry, a = g.attributes, c = a.position.count; m.multiplyMatrices(ters, n.matrixWorld); nm.getNormalMatrix(m);
      for (const ad in O) if (ad !== 'position' && ad !== 'normal') O[ad].set(a[ad].array, kb * a[ad].itemSize);
      for (let i = 0; i < c; i++) {
        p.fromBufferAttribute(a.position, i).applyMatrix4(m).sub(orta); O.position[(kb + i) * 3] = p.x; O.position[(kb + i) * 3 + 1] = p.y; O.position[(kb + i) * 3 + 2] = p.z;
        const q = a.normal.itemSize, w = (kb + i) * q, r = i * q, A = a.normal.array; p.set(A[r], A[r + 1], A[r + 2]).applyMatrix3(nm).normalize().multiplyScalar(a.normal.normalized ? 127 : 1); O.normal[w] = p.x; O.normal[w + 1] = p.y; O.normal[w + 2] = p.z;
      }
      const I = g.index.array; for (let i = 0; i < I.length; i++) D[ib + i] = I[i] + kb; kb += c; ib += I.length;
    }
    const g = new THREE.BufferGeometry(); for (const [ad, a] of Object.entries(ilk.geometry.attributes)) g.setAttribute(ad, new THREE.BufferAttribute(O[ad], a.itemSize, a.normalized)); g.setIndex(new THREE.BufferAttribute(D, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
    const y = new THREE.Mesh(g, ilk.material); y.name = 'yigin-' + ilk.name.split('-').pop(); y.castShadow = ilk.castShadow; y.receiveShadow = ilk.receiveShadow; y.renderOrder = ilk.renderOrder; y.layers.mask = ilk.layers.mask; Object.assign(y.userData, ilk.userData); y.position.copy(orta); y.matrixAutoUpdate = false; y.updateMatrix(); kok.add(y);
    for (const n of L) { n.removeFromParent(); n.geometry.dispose(); }
  }
  kok.updateMatrixWorld(true); return { once, sonra };
}
