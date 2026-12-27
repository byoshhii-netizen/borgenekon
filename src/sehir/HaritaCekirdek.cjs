/* ============================================================
   HaritaCekirdek.cjs — HAM HARİTADAN OYUN HARİTASINA

   Aynı kod iki yerde çalışır: oyunun sunucusunda (Node.js) ve,
   sunucu Python'sa ya da hiç yoksa, tarayıcının arka planında.
   Ağ ve sıkıştırma işini çağıran verir:
     A.getir(adres, { govde, sure }) -> Uint8Array
     A.coz(Uint8Array)               -> Uint8Array   (zlib)
     A.durum                         -> { asama, oran }

   Harita verisi © OpenStreetMap katkıcıları (ODbL).
   ============================================================ */
'use strict';
const SURUM = 3, MLAT = 111132;
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const ARAZI = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const sik = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------------- izdüşüm: enlem/boylam -> oyun dünyası ----------------
   Şehir döndürülür ama aynalanmaz: kıyı boyunca uzanan eksen x olur. */
function izdusum(B) {
  const mlon = 111320 * Math.cos(B.enlem * Math.PI / 180), [ux, uy] = B.yon;
  return {
    dunya: (la, lo) => { const e = (lo - B.boylam) * mlon, n = (la - B.enlem) * MLAT; return [e * ux + n * uy, B.z0 - (n * ux - e * uy)]; },
    geri: (x, z) => { const u = B.z0 - z, e = x * ux - u * uy, n = x * uy + u * ux; return [B.enlem + n / MLAT, B.boylam + e / mlon]; },
    zMin: Math.min(B.z0 - B.ic, B.z0 - B.dis), zMax: Math.max(B.z0 - B.ic, B.z0 - B.dis)
  };
}

/* ---------------- OpenStreetMap ---------------- */
const sorgu = (b) => `[out:json][timeout:200];(way["building"](${b});relation["building"](${b});way["highway"](${b});way["railway"~"^(rail|tram|light_rail)$"](${b});way["natural"~"^(coastline|water|wood|scrub|sand|beach|grassland)$"](${b});relation["natural"="water"](${b});way["landuse"](${b});way["leisure"~"^(park|garden|pitch|playground|stadium|marina)$"](${b});way["waterway"~"^(river|stream|canal|riverbank)$"](${b});way["man_made"~"^(pier|breakwater|groyne|quay)$"](${b});way["amenity"~"^(parking|grave_yard)$"](${b});way["place"="square"](${b});node["place"~"^(suburb|quarter|neighbourhood|city_block|town|village|hamlet|square)$"](${b}););out body geom qt;`;
async function osmIndir(B, iz, A) {
  const K = [[B.xMin, iz.zMin], [B.xMax, iz.zMin], [B.xMin, iz.zMax], [B.xMax, iz.zMax]].map(([x, z]) => iz.geri(x, z)), la = K.map((k) => k[0]), lo = K.map((k) => k[1]), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), da = 0.034, dl = da / Math.cos(B.enlem * Math.PI / 180), L = [], V = new Map();
  for (let a = a0; a < a1; a += da) for (let o = o0; o < o1; o += dl) { /* şehrin dikdörtgenine değmeyen kareyi sorma */ let v = false; for (let i = 0; i <= 6 && !v; i++) for (let j = 0; j <= 6; j++) { const [x, z] = iz.dunya(a + da * i / 6, o + dl * j / 6); if (x > B.xMin && x < B.xMax && z > iz.zMin && z < iz.zMax) { v = true; break; } } if (v) L.push([a, o, a + da, o + dl].map((q) => q.toFixed(5)).join()); }
  for (let i = 0; i < L.length; i++) {
    A.durum.oran = i / L.length * 0.75; A.durum.asama = `sokaklar ve yapılar ${i + 1}/${L.length}`; let son = null;
    for (let d = 0; d < 9; d++) { try { const c = JSON.parse(new TextDecoder().decode(await A.getir(OVERPASS[d % OVERPASS.length], { govde: 'data=' + encodeURIComponent(sorgu(L[i])), sure: 240000 }))); if (c.remark && /error|timed out/i.test(c.remark)) throw new Error(c.remark); for (const e of c.elements) V.set(e.type[0] + e.id, e); son = null; break; } catch (e) { son = e; await bekle(4000 + d * 5000); } }
    if (son) throw son; await bekle(1200);
  }
  return [...V.values()];
}

/* ---------------- arazi ---------------- */
async function pngCoz(b, coz) {
  let k = 8, g = 0, y = 0, tip = 2; const P = [], o32 = (i) => b[i] * 16777216 + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
  while (k < b.length) { const n = o32(k), t = String.fromCharCode(b[k + 4], b[k + 5], b[k + 6], b[k + 7]), v = b.subarray(k + 8, k + 8 + n); if (t === 'IHDR') { g = o32(k + 8); y = o32(k + 12); tip = v[9]; } else if (t === 'IDAT') P.push(v); else if (t === 'IEND') break; k += 12 + n; }
  const top = new Uint8Array(P.reduce((a, q) => a + q.length, 0)); { let u = 0; for (const q of P) { top.set(q, u); u += q.length; } } const s = await coz(top), bp = tip === 6 ? 4 : 3, w = g * bp, o = new Uint8Array(w * y);
  for (let r = 0; r < y; r++) { const f = s[r * (w + 1)]; for (let i = 0; i < w; i++) { const x = s[r * (w + 1) + 1 + i], a = i >= bp ? o[r * w + i - bp] : 0, u = r ? o[(r - 1) * w + i] : 0, c = r && i >= bp ? o[(r - 1) * w + i - bp] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1; else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } o[r * w + i] = x + p; } }
  return { g, y, bp, o };
}
async function araziIndir(B, iz, ad, A) {
  const Z = 12, n = 2 ** Z, K = new Map(), kar = (la, lo) => { const s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; }, nx = Math.round((B.xMax - B.xMin) / ad) + 1, nz = Math.round((iz.zMax - iz.zMin) / ad) + 1, H = new Float32Array(nx * nz);
  const oku = async (tx, ty) => { const a = tx + '/' + ty; if (!K.has(a)) { let r = null; for (let d = 0; d < 4 && !r; d++) try { r = await pngCoz(await A.getir(ARAZI(Z, tx, ty), { sure: 40000 }), A.coz); } catch (e) { if (d === 3) throw e; await bekle(1500); } K.set(a, r); } return K.get(a); };
  const px = async (x, y) => { const X = Math.floor(x), Y = Math.floor(y), t = await oku(Math.floor(X / 256), Math.floor(Y / 256)), i = ((Y & 255) * t.g + (X & 255)) * t.bp; return t.o[i] * 256 + t.o[i + 1] + t.o[i + 2] / 256 - 32768; };
  for (let j = 0; j < nz; j++) { A.durum.asama = 'tepeler ve yokuşlar'; for (let i = 0; i < nx; i++) { const [la, lo] = iz.geri(B.xMin + i * ad, iz.zMin + j * ad), [X, Y] = kar(la, lo), x = X * 256 - 0.5, y = Y * 256 - 0.5, fx = x - Math.floor(x), fy = y - Math.floor(y); H[j * nx + i] = (await px(x, y) * (1 - fx) + await px(x + 1, y) * fx) * (1 - fy) + (await px(x, y + 1) * (1 - fx) + await px(x + 1, y + 1) * fx) * fy; } }
  return { ad, nx, nz, H };
}

/* ============================================================
   DÖNÜŞTÜRME: ham harita -> oyunun okuduğu küçük dosya
   ============================================================ */
const YOL = { motorway: [0, 22], trunk: [0, 20], primary: [1, 15], secondary: [2, 12], tertiary: [3, 10], motorway_link: [2, 8], trunk_link: [2, 8], primary_link: [2, 7.5], secondary_link: [3, 7], tertiary_link: [3, 7], unclassified: [4, 7], residential: [4, 7], living_street: [4, 6], road: [4, 7], service: [5, 4.5], pedestrian: [6, 6], footway: [6, 2.6], cycleway: [6, 2.6], path: [6, 2], steps: [6, 2.6], track: [7, 3.4] };
const alanTur = (t) => t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'reservoir' || t.landuse === 'basin' ? 2 : /^(sand|beach)$/.test(t.natural ?? '') ? 3 : t.natural === 'wood' || t.landuse === 'forest' ? 1 : t.landuse === 'cemetery' || t.amenity === 'grave_yard' ? 4 : t.leisure === 'pitch' || t.leisure === 'stadium' ? 5 : t.amenity === 'parking' ? 6 : /^(park|garden|playground)$/.test(t.leisure ?? '') || /^(grass|recreation_ground|village_green|meadow)$/.test(t.landuse ?? '') || t.natural === 'grassland' || t.natural === 'scrub' ? 0 : /^(industrial|port|railway|depot)$/.test(t.landuse ?? '') ? 7 : /^(farmland|orchard|vineyard|farmyard|greenhouse_horticulture)$/.test(t.landuse ?? '') ? 8 : t.man_made ? 10 : t.place === 'square' ? 11 : /^(residential|commercial|retail)$/.test(t.landuse ?? '') ? 9 : -1;
const alan2 = (P) => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a / 2; };
const hs = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
function yapiTuru(t, A) {
  const b = t.building, a = t.amenity;
  if (a === 'place_of_worship' || /^(mosque|church|cathedral|chapel|temple)$/.test(b)) return /christian/.test(t.religion ?? '') || /^(church|cathedral|chapel)$/.test(b) ? 6 : 5;
  if (/^(hospital|clinic)$/.test(b) || a === 'hospital') return 7; if (/^(university|college)$/.test(b) || /^(university|college)$/.test(a ?? '')) return 8; if (/^(school|kindergarten|public|civic|government|townhall|dormitory|train_station|library)$/.test(b) || /^(school|townhall|police|courthouse|library)$/.test(a ?? '')) return 4;
  if (/^(industrial|warehouse|factory|hangar|manufacture)$/.test(b)) return 3; if (/^(commercial|retail|office|hotel|supermarket|mall)$/.test(b) || t.shop || t.tourism === 'hotel') return 2; if (/^(garage|garages|shed|roof|hut|kiosk|carport|greenhouse|service|container|cabin|toilets)$/.test(b)) return 9; if (/stadium|grandstand|sports/.test(b)) return 10;
  if (/^(house|detached|semidetached_house|terrace|bungalow|farm|villa)$/.test(b)) return 1; if (/^(apartments|residential)$/.test(b)) return A < 110 ? 1 : 0; return A > 2600 ? 3 : A > 1300 ? 2 : A < 28 ? 9 : A < 118 ? 1 : 0;
}
/** Aynı doğru üstündeki ve üst üste binen köşeleri atar. */
function sadelestir(P, e = 0.35) {
  P = P.filter((p, i) => { const q = P[(i + P.length - 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.3; });
  for (let d = 0; d < 2; d++) P = P.filter((p, i) => { if (P.length < 5) return true; const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / u > e * (d ? 1 : 0.6); });
  return P;
}
/** İlişkinin parçalı dış halkasını birleştirir. */
function halkalar(uyeler) { const S = uyeler.filter((m) => m.type === 'way' && m.role !== 'inner' && m.geometry?.length > 1).map((m) => m.geometry.map((g) => [g.lat, g.lon])), R = [], es = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7; while (S.length) { let c = S.pop(), o = true; while (o && !es(c[0], c[c.length - 1])) { o = false; for (let i = 0; i < S.length; i++) { const s = S[i], u = c[c.length - 1]; if (es(u, s[0])) c = c.concat(s.slice(1)); else if (es(u, s[s.length - 1])) c = c.concat(s.slice(0, -1).reverse()); else continue; S.splice(i, 1); o = true; break; } } if (c.length > 3) R.push(c); } return R; }

function donustur(B, OSM, arazi, MS = []) {
  const iz = izdusum(B), W = B.xMax - B.xMin, D = iz.zMax - iz.zMin, icte = (x, z, p = 0) => x > B.xMin - p && x < B.xMax + p && z > iz.zMin - p && z < iz.zMax + p, G = (g) => g.filter(Boolean).map((p) => iz.dunya(p.lat, p.lon));
  /* doluluk ızgarası: yapı 1, yol 2 */
  const H = 4, gx = Math.ceil(W / H), gz = Math.ceil(D / H), dolu = new Uint8Array(gx * gz), hu = (x, z) => { const i = Math.floor((x - B.xMin) / H), k = Math.floor((z - iz.zMin) / H); return i < 0 || k < 0 || i >= gx || k >= gz ? -1 : k * gx + i; };
  const cokgenBoya = (P, v) => { let z0 = 1e9, z1 = -1e9; for (const p of P) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } const a = Math.max(0, Math.floor((z0 - iz.zMin) / H)), b = Math.min(gz - 1, Math.floor((z1 - iz.zMin) / H)); for (let k = a; k <= b; k++) { const z = iz.zMin + (k + 0.5) * H, X = []; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z)) X.push(P[i][0] + (z - P[i][1]) / (P[j][1] - P[i][1]) * (P[j][0] - P[i][0])); X.sort((q, w) => q - w); for (let q = 0; q + 1 < X.length; q += 2) for (let i = Math.max(0, Math.floor((X[q] - B.xMin) / H)); i <= Math.min(gx - 1, Math.floor((X[q + 1] - B.xMin) / H)); i++) dolu[k * gx + i] |= v; } for (const p of P) { const h = hu(p[0], p[1]); if (h >= 0) dolu[h] |= v; } };
  const cizgiBoya = (P, gen, v) => { for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], u = Math.hypot(bx - ax, bz - az), n = Math.ceil(u / 2) || 1, r = Math.ceil(gen / 2 / 3); for (let q = 0; q <= n; q++) { const x = ax + (bx - ax) * q / n, z = az + (bz - az) * q / n, nx = -(bz - az) / (u || 1), nz = (bx - ax) / (u || 1); for (let s = -r; s <= r; s++) { const h = hu(x + nx * s * gen / 2 / r, z + nz * s * gen / 2 / r); if (h >= 0) dolu[h] |= v; } } } };
  const bina = [], yol = [], alan = [], yer = [], adlar = [], adNo = new Map(), kiyi = [], adEkle = (s) => { if (!s) return -1; s = String(s).slice(0, 60); if (!adNo.has(s)) { adNo.set(s, adlar.length); adlar.push(s); } return adNo.get(s); };
  const binaEkle = (P, t, dolgu = 0) => { if (P.length > 1 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 0.05) P = P.slice(0, -1); P = sadelestir(P); if (P.length < 3 || P.length > 90) return; let A = alan2(P); if (A < 0) { P.reverse(); A = -A; } if (A < 9) return; const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length; if (!icte(cx, cz, -8)) return; let kat = parseFloat(t['building:levels']); if (!(kat > 0) && parseFloat(t.height) > 0) kat = Math.round(parseFloat(t.height) / 3.05); bina.push({ P, A, cx, cz, tur: yapiTuru(t, A), kat: kat > 0 ? sik(Math.round(kat), 1, 45) : 0, dolgu, ad: /place_of_worship|hospital|university|college|school|townhall|library/.test(t.amenity ?? '') || /stadium|university|hospital|school|mosque|church|train_station/.test(t.building ?? '') ? adEkle(t.name) : -1 }); cokgenBoya(P, 1); };
  for (const e of OSM) {
    const t = e.tags ?? {}; if (e.type === 'node') { if (t.place && t.name) { const [x, z] = iz.dunya(e.lat, e.lon); if (icte(x, z)) yer.push([adEkle(t.name), Math.round(x), Math.round(z), /town|suburb/.test(t.place) ? 0 : /quarter|village/.test(t.place) ? 1 : 2]); } continue; }
    const L = e.type === 'relation' ? halkalar(e.members ?? []).map((h) => h.map(([a, o]) => iz.dunya(a, o))) : e.geometry ? [G(e.geometry)] : [];
    for (const P of L) {
      if (P.length < 2) continue; if (t.building && t.building !== 'no') { if (!/^(underground)$/.test(t.location ?? '')) binaEkle(P, t); continue; }
      if (t.natural === 'coastline') { kiyi.push(P); continue; }
      if (t.highway && YOL[t.highway] && t.area !== 'yes') { let [s, gen] = YOL[t.highway]; const se = parseFloat(t.lanes); if (se > 0 && s < 5) gen = Math.max(gen * 0.7, se * 3.3 + 0.6); if (/yes/.test(t.oneway ?? '') && s < 3 && !(se > 0)) gen *= 0.62; if (parseFloat(t.width) > 2) gen = sik(parseFloat(t.width), 2, 30); yol.push({ P, s, gen, tunel: t.tunnel && t.tunnel !== 'no' ? 1 : 0, kopru: t.bridge && t.bridge !== 'no' ? 1 : 0, ad: s < 7 ? adEkle(t.name) : -1, tek: t.oneway === 'yes' ? 1 : 0 }); continue; }
      if (t.railway) { yol.push({ P, s: t.railway === 'rail' ? 8 : 9, gen: 3, tunel: t.tunnel ? 1 : 0, kopru: t.bridge ? 1 : 0, ad: -1, tek: 0 }); continue; }
      if (t.waterway && t.waterway !== 'riverbank') { yol.push({ P, s: 10, gen: t.waterway === 'river' ? 14 : 3, tunel: t.tunnel ? 1 : 0, kopru: 0, ad: -1, tek: 0 }); continue; }
      const a = alanTur(t); if (a >= 0) { if (P.length > 3) alan.push([a, P]); else if (a === 10) yol.push({ P, s: 11, gen: 7, tunel: 0, kopru: 0, ad: -1, tek: 0 }); } else if (t.highway === 'pedestrian' && P.length > 3) alan.push([11, P]);
    }
  }
  for (const y of yol) if (!y.tunel && y.s !== 11) cizgiBoya(y.P, y.gen + (y.s < 5 ? 3 : 0), 2); for (const [a, P] of alan) if (a === 2 || a === 5 || a === 4 || a === 0 && Math.abs(alan2(P)) > 300) cokgenBoya(P, 4);
  /* aynı yapının iki kez çizilmişi (hem çizgi hem ilişki) ve büyük izin içinde kalan parçalar elenir: üst üste duvar titrer */
  { const YH = 64, H2 = new Map(), an = (x, z) => Math.floor(x / YH) * 9973 + Math.floor(z / YH), icte2 = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < P[i][0] + (z - P[i][1]) / (P[j][1] - P[i][1]) * (P[j][0] - P[i][0])) c = !c; return c; }; for (const b of bina) { b.k = [Math.min(...b.P.map((p) => p[0])), Math.min(...b.P.map((p) => p[1])), Math.max(...b.P.map((p) => p[0])), Math.max(...b.P.map((p) => p[1]))]; for (let x = Math.floor(b.k[0] / YH); x <= Math.floor(b.k[2] / YH); x++) for (let z = Math.floor(b.k[1] / YH); z <= Math.floor(b.k[3] / YH); z++) { const a = x * 9973 + z; (H2.get(a) ?? H2.set(a, []).get(a)).push(b); } }
    bina.sort((p, q) => q.A - p.A || q.kat - p.kat); bina.forEach((b, i) => { b.i = i; }); for (const b of bina) for (const o of H2.get(an(b.cx, b.cz)) ?? []) { if (o === b || o.at || o.i > b.i) continue; const ay = Math.abs(o.A - b.A) < o.A * 0.04 && Math.hypot(o.cx - b.cx, o.cz - b.cz) < 2.5; if (ay || b.kat <= o.kat + 1 && b.P.every((p) => icte2(o.P, p[0] + (b.cx - p[0]) * 0.04, p[1] + (b.cz - p[1]) * 0.04))) { b.at = true; if (ay && !o.kat) o.kat = b.kat; if (o.ad < 0) o.ad = b.ad; break; } } const K = bina.filter((b) => !b.at); bina.length = 0; for (const b of K) bina.push(b); }
  const osmSay = bina.length;
  /* haritada çizilmemiş evler: uydu görüntüsünden çıkarılan izler */
  const bos = (P, m) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } let n = 0, d = 0; for (let x = x0 + 1; x < x1; x += 3) for (let z = z0 + 1; z < z1; z += 3) { const h = hu(x, z); n++; if (h < 0 || dolu[h] & m) d++; } return n > 0 && d / n < 0.12; };
  let msSay = 0; for (const m of MS) if (bos(m.P, 1)) { binaEkle(m.P, { building: 'yes', height: m.h > 2 ? m.h : undefined }); msSay++; }
  /* kıyı: işaretli uzaklık alanı (kara artı) */
  const S = 16, sx = Math.ceil(W / S) + 1, sz = Math.ceil(D / S) + 1, sdf = new Float32Array(sx * sz).fill(1e3), duvar = new Uint8Array(sx * sz);
  const parcaMes = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = sik(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
  for (const P of kiyi) for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], r = 7, i0 = Math.floor((Math.min(a[0], b[0]) - B.xMin) / S) - r, i1 = Math.ceil((Math.max(a[0], b[0]) - B.xMin) / S) + r, k0 = Math.floor((Math.min(a[1], b[1]) - iz.zMin) / S) - r, k1 = Math.ceil((Math.max(a[1], b[1]) - iz.zMin) / S) + r; for (let k = Math.max(0, k0); k <= Math.min(sz - 1, k1); k++) for (let q = Math.max(0, i0); q <= Math.min(sx - 1, i1); q++) { const u = parcaMes(B.xMin + q * S, iz.zMin + k * S, a, b), h = k * sx + q; if (u < sdf[h]) { sdf[h] = u; /* yön: OSM'de kıyının SAĞI denizdir */ const c = (b[0] - a[0]) * (iz.zMin + k * S - a[1]) - (b[1] - a[1]) * (B.xMin + q * S - a[0]); duvar[h] = c > 0 ? 1 : 2; } } }
  /* kıyıdan uzak hücreler: denizden taşırarak doldur */
  if (kiyi.length) { const Y = new Int32Array(sx * sz), yan = new Uint8Array(sx * sz); let bas = 0, son = 0; for (let h = 0; h < sdf.length; h++) if (sdf[h] < 1e3) { yan[h] = duvar[h]; Y[son++] = h; } while (bas < son) { const h = Y[bas++], x = h % sx, z = (h / sx) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= sx || Z >= sz) continue; const m = Z * sx + X; if (yan[m]) continue; yan[m] = yan[h]; Y[son++] = m; } } for (let h = 0; h < sdf.length; h++) if (yan[h] === 1) sdf[h] = -sdf[h]; }
  const kara = (x, z) => { const i = Math.round((x - B.xMin) / S), k = Math.round((z - iz.zMin) / S); return i < 0 || k < 0 || i >= sx || k >= sz ? 0 : sdf[k * sx + i]; };
  /* hâlâ boş kalan sokak kıyıları: çevresindekine benzeyen evler */
  const YK = 120, yak = new Map(), ya = (x, z) => Math.floor(x / YK) * 9973 + Math.floor(z / YK); for (const b of bina) { const a = ya(b.cx, b.cz); (yak.get(a) ?? yak.set(a, []).get(a)).push(b); }
  const cevre = (x, z, r = 1) => { const L = []; for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) L.push(...(yak.get(ya(x + i * YK, z + k * YK)) ?? [])); return L; };
  let dolguSay = 0; for (const y of yol) { if (y.s !== 4 && y.s !== 3 || y.tunel || y.kopru) continue; for (const yon of [1, -1]) { let kal = 10; for (let i = 0; i + 1 < y.P.length; i++) { const [ax, az] = y.P[i], [bx, bz] = y.P[i + 1], u = Math.hypot(bx - ax, bz - az); if (u < 1) continue; const tx = (bx - ax) / u, tz = (bz - az) / u, nx = -tz * yon, nz = tx * yon; for (; kal < u - 7; kal += 21) { const r = hs(ax + kal, az + yon), g = 13 + r * 6, d = 11 + hs(kal, ax) * 4, m = y.gen / 2 + 4 + d / 2, x = ax + tx * kal + nx * m, z = az + tz * kal + nz * m; if (kara(x, z) < 45 || cevre(x, z, 2).length < 4) continue; const P = [[-g / 2, -d / 2], [g / 2, -d / 2], [g / 2, d / 2], [-g / 2, d / 2]].map(([a, b]) => [x + tx * a + nx * b, z + tz * a + nz * b]); if (!bos(P, 7)) continue; binaEkle(P, { building: 'yes' }, 1); dolguSay++; } kal -= u; } } }
  /* kat sayısı bilinmeyenler: komşularının ortalaması */
  for (const b of bina) { if (b.kat) continue; const r = hs(b.cx, b.cz), L = b.tur < 3 ? cevre(b.cx, b.cz).filter((q) => q.kat && q.tur === b.tur && q !== b) : []; if (L.length > 2) b.kt = sik(Math.round(L.reduce((s, q) => s + q.kat, 0) / L.length + (r - 0.5) * 2), 1, 30); else b.kt = b.tur === 0 ? (B.ulke === 'ru' ? (r < 0.45 ? 5 : r < 0.85 ? 9 : 4) : b.A < 160 ? 3 + Math.floor(r * 3) : 4 + Math.floor(r * 5)) : b.tur === 1 ? 1 + Math.floor(r * 2.4) : b.tur === 2 ? 2 + Math.floor(r * 4) : b.tur === 3 ? 1 : b.tur === 9 ? 1 : b.tur === 5 || b.tur === 6 ? 2 : b.tur === 7 ? 5 : 3 + Math.floor(r * 2); }
  for (const b of bina) b.kat ||= b.kt;
  /* paketle: desimetre, köşeler fark olarak */
  const q = (v) => Math.round(v * 10), paket = (P) => { const R = []; let a = 0, b = 0; for (const p of P) { const x = q(p[0]), z = q(p[1]); R.push(x - a, z - b); a = x; b = z; } return R; }, cb = [], cy = [], ca = [];
  for (const b of bina) cb.push(b.P.length, b.tur, b.kat, b.ad, b.dolgu, ...paket(b.P));
  const kes = (P) => { const R = []; let c = []; for (let i = 0; i < P.length; i++) { const a = P[i], ic = icte(a[0], a[1], 30); if (ic) { if (!c.length && i) c.push(P[i - 1]); c.push(a); } else if (c.length) { c.push(a); R.push(c); c = []; } } if (c.length > 1) R.push(c); return R; };
  const inc = (P, e) => { if (P.length < 3) return P; const R = [P[0]]; for (let i = 1; i + 1 < P.length; i++) { const a = R[R.length - 1], p = P[i], b = P[i + 1], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / u > e || Math.hypot(p[0] - a[0], p[1] - a[1]) > 80) R.push(p); } R.push(P[P.length - 1]); return R; };
  for (const y of yol) for (const P0 of kes(y.P)) { const P = inc(P0, 0.25); if (P.length > 1) cy.push(P.length, y.s, q(y.gen), y.tunel | y.kopru << 1 | y.tek << 2, y.ad, ...paket(P)); }
  for (const [a, P0] of alan) { const P = inc(P0, 0.6); if (P.length < 3 || !P.some((p) => icte(p[0], p[1], 60))) continue; ca.push(P.length, a, ...paket(P)); }
  /* uzaklık alanı: doygun değerler tekrar sayısıyla */
  const cs = []; { let e = null, n = 0; for (let i = 0; i < sdf.length; i++) { const v = kiyi.length ? sik(Math.round(sdf[i]), -100, 100) : 100; if (v === e) n++; else { if (n) cs.push(e, n); e = v; n = 1; } } cs.push(e, n); }
  const cH = []; { let o = 0; for (const h of arazi.H) { const v = q(h); cH.push(v - o); o = v; } }
  return { surum: SURUM, ad: B.ad, ulke: B.ulke, kaynak: '© OpenStreetMap katkıcıları', xMin: B.xMin, xMax: B.xMax, zMin: iz.zMin, zMax: iz.zMax, kiyi: B.kiyi, sayim: { osm: osmSay, uydu: msSay, dolgu: dolguSay }, adlar, yer, bina: cb, yol: cy, alan: ca, sdf: { ad: S, nx: sx, nz: sz, v: cs }, kot: { ad: arazi.ad, nx: arazi.nx, nz: arazi.nz, v: cH } };
}

/** Bir şehri baştan sona hazırlar. */
async function hazirla(B, A) {
  const iz = izdusum(B), D = A.durum; D.oran = 0; const O = await osmIndir(B, iz, A); D.oran = 0.78; const arazi = await araziIndir(B, iz, 40, A); D.oran = 0.86;
  let M = []; if (A.uydu) try { M = await A.uydu(B, iz); } catch (e) { A.yaz?.('uydu izleri alınamadı (' + e.message + '), haritadaki yapılarla devam'); }
  D.oran = 0.95; D.asama = 'hazırlanıyor'; const s = donustur(B, O, arazi, M); if (s.sayim.osm < 40) throw new Error('harita boş geldi'); return s;
}
module.exports = { SURUM, izdusum, donustur, pngCoz, hazirla, bekle };
