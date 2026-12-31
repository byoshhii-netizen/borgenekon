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
import { ayarlar } from './Settings.js';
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
export function yigin(kok, { karo = 34 } = {}) {
  kok.updateMatrixWorld(true); const K = new Map(), v = new THREE.Vector3(), ters = new THREE.Matrix4().copy(kok.matrixWorld).invert(); let once = 0;
  kok.traverse((n) => {
    if (!n.isMesh || !n.userData.sabit) return; const g = n.geometry, s = g.boundingSphere; if (!s || s.radius > 56) return;
    v.copy(s.center).applyMatrix4(n.matrixWorld); const an = [n.material.uuid, Math.floor(v.x / karo), Math.floor(v.z / karo), +n.castShadow, +n.receiveShadow, n.layers.mask, n.renderOrder, Object.keys(g.attributes).sort()].join('|');
    let k = K.get(an); if (!k) K.set(an, k = []); k.push(n); once++;
  });
  let sonra = 0; const nm = new THREE.Matrix3(), m = new THREE.Matrix4(), p = new THREE.Vector3();
  for (const L of K.values()) {
    sonra++; if (L.length < 2) { ayrintiSirala(L[0]); continue; }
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
    const y = new THREE.Mesh(g, ilk.material); y.name = 'yigin-' + ilk.name.split('-').pop(); y.castShadow = ilk.castShadow; y.receiveShadow = ilk.receiveShadow; y.renderOrder = ilk.renderOrder; y.layers.mask = ilk.layers.mask; Object.assign(y.userData, ilk.userData); y.position.copy(orta); y.matrixAutoUpdate = false; y.updateMatrix(); kok.add(y); ayrintiSirala(y);
    for (const n of L) { n.removeFromParent(); n.geometry.dispose(); }
  }
  kok.updateMatrixWorld(true); return { once, sonra };
}

/**
 * Üçgenleri büyükten küçüğe dizer ve uzaklığa göre kuyruğu kırpar.
 *
 * Kabuk üçgenlerinin yarısı yirmi santimden küçüktür (pah, menteşe,
 * söve yivi). Seksen metre öteden bunların her biri bir pikselden
 * ufaktır: ekran kartı görünmeyen parçaya çalışır. Model değişmez,
 * yalnız ekranda yer tutmayan üçgenler o karede çizilmez.
 */
const BOYLAR = [1.2, 0.45, 0.2, 0.1], UZAKLIK = [360, 145, 64, 32];
/** Otomatik kalite kademesi yükselince uzaklıklar buradan kısalır (bkz. Engine._okKademeUygula). */
export const AYRINTI_ORANI = { k: 1 };
/**
 * Kavisli sac (araç gövdesi, teker) küçük üçgenlerden örülüdür ama bütünü büyüktür: kırpılırsa uzaktan delik
 * deşik görünür. Birbirine bağlı sık örgüler bulunur, bütün olarak değerlendirilir.
 * @returns {Uint8Array|null} köşe -> kova + 1 (0: tek tek bak)
 */
function kabuklar(A, X, nk, s) {
  const ata = new Int32Array(nk).fill(-1), bul = (i) => { let k = i; while (ata[k] >= 0) k = ata[k]; while (ata[i] >= 0) { const q = ata[i]; ata[i] = k; i = q; } return k; };
  for (let i = 0; i < A.length; i += 3) { let a = bul(A[i]); for (let j = 1; j < 3; j++) { const b = bul(A[i + j]); if (a !== b) { if (ata[a] > ata[b]) { ata[b] += ata[a]; ata[a] = b; a = b; } else { ata[a] += ata[b]; ata[b] = a; } } } }
  const kut = new Map(); for (let i = 0; i < nk; i++) { const k = bul(i); if (-ata[k] < 90) continue; let q = kut.get(k); if (!q) kut.set(k, q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let j = 0; j < 3; j++) { const v = X[i * 3 + j]; if (v < q[j]) q[j] = v; if (v > q[j + 3]) q[j + 3] = v; } } if (!kut.size) return null;
  const K = new Uint8Array(nk); let var_ = false; for (let i = 0; i < nk; i++) { const q = kut.get(bul(i)); if (!q) continue; const u = Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]) * s; if (u > 1.05) { K[i] = 1; var_ = true; } } return var_ ? K : null;
}
export function ayrintiSirala(n, hazir = false, kat = 1) {
  if (ayarlar.sade) kat *= 0.78;      // çözünürlük düşükken aynı parça daha yakında bir pikselin altına iner
  const g = n.geometry, I = g.index, P = g.attributes.position; if (!I || I.count < 2400 || P.isInterleavedBufferAttribute || g.groups.length || n._ayrinti) return;
  if (!hazir) n.updateWorldMatrix(true, false); const s = n.matrixWorld.getMaxScaleOnAxis(), A = I.array, X = P.array, N = I.count / 3, kova = new Uint8Array(N), say = [0, 0, 0, 0, 0], kabuk = kabuklar(A, X, P.count, s);
  for (let i = 0; i < N; i++) {
    const a = A[i * 3] * 3, b = A[i * 3 + 1] * 3, c = A[i * 3 + 2] * 3; let m = 0; for (const [u, v] of [[a, b], [b, c], [c, a]]) { const x = X[u] - X[v], y = X[u + 1] - X[v + 1], z = X[u + 2] - X[v + 2]; m = Math.max(m, x * x + y * y + z * z); }
    m = Math.sqrt(m) * s; const k = kabuk && kabuk[A[i * 3]] ? kabuk[A[i * 3]] - 1 : m >= BOYLAR[0] ? 0 : m >= BOYLAR[1] ? 1 : m >= BOYLAR[2] ? 2 : m >= BOYLAR[3] ? 3 : 4; kova[i] = k; say[k]++;
  }
  const bas = [0, 0, 0, 0, 0]; for (let k = 1; k < 5; k++) bas[k] = bas[k - 1] + say[k - 1]; const son = bas.map((q, k) => (q + say[k]) * 3), O = new A.constructor(A.length);
  for (let i = 0; i < N; i++) { const q = bas[kova[i]]++ * 3; O[q] = A[i * 3]; O[q + 1] = A[i * 3 + 1]; O[q + 2] = A[i * 3 + 2]; } A.set(O); I.needsUpdate = true;
  g.userData.son = son; ayrintiBagla(n, kat);
}
const _O = new THREE.Vector3();
/** Sıralı geometriyi paylaşan her ağa kırpma bağlanır; yer her çizimde sorulur, nesne gezebilir. */
function ayrintiBagla(n, kat) {
  const g = n.geometry, son = g.userData.son; if (n._ayrinti || !son) return; if (!g.boundingSphere) g.computeBoundingSphere(); const S = g.boundingSphere, hep = () => { g.setDrawRange(0, Infinity); }, on = n.onBeforeRender;
  n._ayrinti = true; n.onBeforeRender = function (R, sahne, kam) { if (on !== THREE.Object3D.prototype.onBeforeRender) on.apply(this, arguments); const e = kam.matrixWorld.elements, M = n.matrixWorld, r = S.radius * M.getMaxScaleOnAxis(); _O.copy(S.center).applyMatrix4(M); const u = Math.hypot(_O.x - e[12], _O.y - e[13], _O.z - e[14]) - r, f = kam.isPerspectiveCamera ? u * Math.min(1, kam.fov / 70) : 0, o = kat * Math.max(ayarlar.tost ? 0.1 : 0.6, AYRINTI_ORANI.k); let k = 4; for (let i = 0; i < 4; i++) if (f > UZAKLIK[i] * o) { k = i; break; } /* tost: içinde durulan büyük öbeğin de kırıntısı çizilmez */ if (ayarlar.tost && r > 9) k = Math.min(k, r > 24 ? 2 : 3); if (k < 4) g.setDrawRange(0, son[k]); };
  n.onAfterRender = hep; n.onBeforeShadow = () => { g.setDrawRange(0, son[2]); }; n.onAfterShadow = hep;
}
/** Dünya kurulunca: birleştirmeye girmemiş büyük ağlar (donatım, duvar üstü, iç mekân, duran araçlar) da kırpılır. */
export function hepsiniSirala(kok) {
  let n = 0; kok.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m._ayrinti || Array.isArray(m.material) || m.onAfterRender !== THREE.Object3D.prototype.onAfterRender || !m.geometry?.index || m.geometry.index.count < 2400 || /arazi|kumas|bayrak/.test(m.name)) return; const kat = /arac|vj|kuzgun|ucak/.test(m.name) ? 0.55 : 1; if (m.geometry.userData.son) ayrintiBagla(m, kat); else ayrintiSirala(m, false, kat); if (m._ayrinti) n++; }); return n;
}

/**
 * Duran bir modelin (park etmiş araç) görünen bütün parçalarını
 * malzeme başına tek ağda toplar. Asıl parçalara dokunulmaz; araç
 * kıpırdayınca onlara dönülür.
 */
export function tekAg(kok, parcalar) {
  kok.updateMatrixWorld(true); const ters = new THREE.Matrix4().copy(kok.matrixWorld).invert(), K = new Map(), m = new THREE.Matrix4(), q = new THREE.Matrix4(), nm = new THREE.Matrix3(), p = new THREE.Vector3();
  const gez = (n) => { if (!n.visible) return; if (n.isMesh && n.geometry.index && !Array.isArray(n.material)) { const im = n.material.uuid + Object.keys(n.geometry.attributes).sort().join(); let L = K.get(im); if (!L) K.set(im, L = []); m.multiplyMatrices(ters, n.matrixWorld); if (n.isInstancedMesh) for (let i = 0; i < n.count; i++) { n.getMatrixAt(i, q); L.push([n, m.clone().multiply(q)]); } else L.push([n, m.clone()]); } for (const c of n.children) gez(c); };
  for (const n of parcalar) gez(n); const grup = new THREE.Group(); grup.name = 'arac-tek';
  for (const L of K.values()) {
    let nk = 0, ni = 0; for (const [n] of L) { nk += n.geometry.attributes.position.count; ni += n.geometry.index.count; } const ilk = L[0][0].geometry, O = {}; for (const [ad, a] of Object.entries(ilk.attributes)) O[ad] = new a.array.constructor(nk * a.itemSize); const I = nk > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let kb = 0, ib = 0;
    for (const [n, M] of L) {
      const a = n.geometry.attributes, c = a.position.count; nm.getNormalMatrix(M); for (const ad in O) if (ad !== 'position' && ad !== 'normal') O[ad].set(a[ad].array, kb * a[ad].itemSize);
      const w = a.normal.itemSize, N = a.normal.array; for (let i = 0; i < c; i++) { p.fromBufferAttribute(a.position, i).applyMatrix4(M); O.position[(kb + i) * 3] = p.x; O.position[(kb + i) * 3 + 1] = p.y; O.position[(kb + i) * 3 + 2] = p.z; p.set(N[i * w], N[i * w + 1], N[i * w + 2]).applyMatrix3(nm).normalize().multiplyScalar(a.normal.normalized ? 127 : 1); const t = (kb + i) * w; O.normal[t] = p.x; O.normal[t + 1] = p.y; O.normal[t + 2] = p.z; }
      const J = n.geometry.index.array; for (let i = 0; i < J.length; i++) I[ib + i] = J[i] + kb; kb += c; ib += J.length;
    }
    const g = new THREE.BufferGeometry(); for (const [ad, a] of Object.entries(ilk.attributes)) g.setAttribute(ad, new THREE.BufferAttribute(O[ad], a.itemSize, a.normalized)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
    const y = new THREE.Mesh(g, L[0][0].material); y.castShadow = L.some(([n]) => n.castShadow); y.receiveShadow = true; y.raycast = () => {}; grup.add(y); y.matrixWorld.copy(kok.matrixWorld);
    /* uzaktan ufak parça çizilmez */ aracAyrinti(y);
  }
  kok.add(grup); grup.updateMatrixWorld(true); return grup;
}
function aracAyrinti(n) { const g = n.geometry; if (g.index.count < 2400) return; ayrintiSirala(n, true, 0.55); }
