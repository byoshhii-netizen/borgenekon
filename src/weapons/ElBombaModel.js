/* ============================================================
   ElBombaModel.js — dökme demir, dilimli el bombası (görünüm)

   Limon biçimli gövde sekiz dilim, altı sıra kabartmalıdır; boyunda
   aşınmış sarı kuşak, üstünde kırmızı conta, gri döküm tapa başı,
   gövdeyi izleyip aşağı inen uzun mandal ve büyük çekme halkası.
   Oyun eşyasıdır; içi ve çalışması gösterilmez.
   ============================================================ */
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
let M = null;
function doku(w, h, f, renk = false) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.anisotropy = 8; if (renk) d.colorSpace = THREE.SRGBColorSpace; return d; }
function mal() {
  if (M) return M;
  /* döküm pürtüğü: hem kabartma hem pürüz haritası */
  const kum = doku(256, 256, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = 128 + (rnd() - 0.5) * 120 | 0; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.beginPath(); c.arc(rnd() * w, rnd() * h, 0.6 + rnd() * 2.2, 0, 7); c.fill(); } });
  const pas = doku(256, 256, (c, w, h) => { c.fillStyle = '#b9b9b9'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const v = 120 + rnd() * 135 | 0; c.fillStyle = `rgba(${v},${v},${v},.22)`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 16, 2 + rnd() * 8, rnd() * 3, 0, 7); c.fill(); } });
  const m = (r, p, e, x = {}) => new THREE.MeshStandardMaterial({ color: r, roughness: p, metalness: e, ...x });
  M = {
    govde: m(0xffffff, 0.66, 0.18, { vertexColors: true, bumpMap: kum, bumpScale: 0.55, roughnessMap: pas }),
    tapa: m(0x74767a, 0.62, 0.72, { bumpMap: kum, bumpScale: 0.45, roughnessMap: pas }),
    mandal: m(0x5c5f63, 0.58, 0.78, { side: THREE.DoubleSide, roughnessMap: pas }),
    halka: m(0x8a7f70, 0.42, 0.88, { roughnessMap: pas }), conta: m(0x9c2a1c, 0.6, 0.05),
    kusak: m(0xffffff, 0.62, 0.08, { bumpMap: kum, bumpScale: 0.3, transparent: true, map: doku(512, 48, (c, w, h) => {
      c.fillStyle = '#d9a914'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(120,88,14,.35)' : 'rgba(245,205,70,.35)'; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 26, 1 + rnd() * 4); }
      c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 150; i++) { const x = rnd() * w, u = rnd() < 0.5 ? 0 : h; c.beginPath(); c.ellipse(x, u, 2 + rnd() * 9, 2 + rnd() * 9, 0, 0, 7); c.fill(); } for (let i = 0; i < 34; i++) { c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 3, rnd() * 3, 0, 7); c.fill(); }
    }, true) })
  }; return M;
}

/* gövde yanağı: y → yarıçap (dilimler hariç) */
const YAN = [[-0.0470, 0.0100], [-0.0455, 0.0142], [-0.0400, 0.0196], [-0.0310, 0.0238], [-0.0200, 0.0262], [-0.0080, 0.0272], [0.0040, 0.0266], [0.0140, 0.0246], [0.0220, 0.0214], [0.0285, 0.0174], [0.0330, 0.0144], [0.0370, 0.0132]];
const EGRI = new THREE.CatmullRomCurve3(YAN.map(([y, r]) => V(r, y, 0)), false, 'centripetal');
const DILIM = 8, SIRA = [[-0.0425, -0.0315], [-0.0300, -0.0190], [-0.0172, -0.0052], [-0.0034, 0.0086], [0.0104, 0.0206]];
function govde() {
  const A = 112, N = 100, v = [], u = [], r = [], id = [], koyu = new THREE.Color(0x24251a), orta = new THREE.Color(0x4b4a33), acik = new THREE.Color(0x716f55), R = new THREE.Color();
  for (let j = 0; j <= N; j++) {
    const p = EGRI.getPoint(j / N), t = EGRI.getTangent(j / N), n = V(t.y, -t.x, 0);
    for (let i = 0; i <= A; i++) {
      const a = i / A * PI * 2, w = ((a / (PI * 2) * DILIM) % 1 + 1) % 1, dw = Math.min(w, 1 - w) * (PI * 2 / DILIM) * p.x, dik = yum(0.0011, 0.0030, dw);
      let yat = 0, kenar = 1; for (const [b, c] of SIRA) if (p.y > b && p.y < c) { const d = Math.min(p.y - b, c - p.y); yat = yum(0.0, 0.0022, d); kenar = Math.min(d, dw - 0.0011); }
      /* boyuna oluk en üst ve en alt sırada da sürer */ const s = yat * dik, sis = s * (0.0030 + 0.0005 * Math.sin(Math.min(1, Math.max(0, kenar / 0.006)) * PI / 2)) - 0.0002, d = sis, x = p.x + n.x * d, y = p.y + n.y * d;
      v.push(Math.cos(a) * x, y, Math.sin(a) * x); u.push(i / A * 3, j / N * 2);
      const ez = s > 0.55 && s < 0.98 ? 0.55 : 0, g = 0.5 + 0.5 * Math.sin(a * 13 + p.y * 900) * Math.sin(a * 5 - p.y * 420); R.copy(koyu).lerp(orta, 0.18 + 0.82 * s).lerp(acik, ez * (0.35 + 0.65 * g) * 0.7); if (p.y > 0.0215) R.copy(orta).multiplyScalar(0.92); r.push(R.r, R.g, R.b);
      if (i && j) { const q = j * (A + 1) + i, z = q - A - 1; id.push(z - 1, q - 1, z, z, q - 1, q); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(r, 3)); g.setIndex(id); g.computeVertexNormals();
  /* dikiş: ilk ve son sütunun normali aynı olsun */ const no = g.attributes.normal; for (let j = 0; j <= N; j++) { const a = j * (A + 1), b = a + A, x = no.getX(a) + no.getX(b), y = no.getY(a) + no.getY(b), z = no.getZ(a) + no.getZ(b), l = Math.hypot(x, y, z) || 1; no.setXYZ(a, x / l, y / l, z / l); no.setXYZ(b, x / l, y / l, z / l); } return g;
}
/** Yol boyunca bükülmüş, iki kenarı kıvrık sac şerit. yol: [x, y, genişlik, kıvrım] */
function serit(yol, K = 0.0012) {
  const e = new THREE.CatmullRomCurve3(yol.map(([x, y]) => V(x, y, 0)), false, 'centripetal'), N = 56, v = [], id = [], kes = 6;
  for (let i = 0; i <= N; i++) { const t = i / N, p = e.getPoint(t), d = e.getTangent(t), n = V(d.y, -d.x, 0), q = t * (yol.length - 1), k = Math.min(yol.length - 2, q | 0), f = q - k, w = (yol[k][2] + (yol[k + 1][2] - yol[k][2]) * f) / 2, kv = yol[k][3] + (yol[k + 1][3] - yol[k][3]) * f;
    /* kesit: sol kanat ucu, sol köşe, orta, sağ köşe, sağ kanat ucu + kalınlık */ const P = [[-w, kv], [-w, 0.0006], [-w * 0.82, 0], [w * 0.82, 0], [w, 0.0006], [w, kv]]; for (const [z, a] of P) v.push(p.x - n.x * a, p.y - n.y * a, z); for (const [z, a] of [...P].reverse()) v.push(p.x - n.x * (a + (Math.abs(z) < w * 0.9 ? K : 0)), p.y - n.y * (a + (Math.abs(z) < w * 0.9 ? K : 0)), z * (Math.abs(z) < w * 0.9 ? 1 : 1 - K / w));
    if (i) { const S = kes * 2, a = (i - 1) * S, b = i * S; for (let r = 0; r < S; r++) { const o = (r + 1) % S; id.push(a + r, b + r, b + o, a + r, b + o, a + o); } } }
  const S = kes * 2, uc = (o) => { for (let i = 1; i < S - 1; i++) id.push(o, o + i, o + i + 1); }; uc(0); uc(N * S);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); const u = g.toNonIndexed(); u.computeVertexNormals(); const P = u.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getZ(i) * 40; uv[i * 2 + 1] = P.getY(i) * 40; } u.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return u;
}
let GEO = null;
function geo() {
  if (GEO) return GEO; const L = (p, s = 40) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), s);
  /* tapa başı: yuvarlak boyundan yassı, omuzlu bloğa geçer */ const kf = new THREE.Shape(); kf.moveTo(-0.0118, 0.0000); kf.lineTo(0.0088, 0.0000); kf.quadraticCurveTo(0.0108, 0.0004, 0.0112, 0.0030); kf.lineTo(0.0116, 0.0120); kf.quadraticCurveTo(0.0112, 0.0158, 0.0070, 0.0162); kf.lineTo(-0.0080, 0.0170); kf.quadraticCurveTo(-0.0150, 0.0176, -0.0158, 0.0140); kf.quadraticCurveTo(-0.0156, 0.0112, -0.0122, 0.0104); kf.closePath();
  const baslik = new THREE.ExtrudeGeometry(kf, { depth: 0.0150, bevelEnabled: true, bevelSize: 0.0011, bevelThickness: 0.0011, bevelSegments: 3, curveSegments: 10 }).translate(0, 0.0452, -0.0075); { const u = baslik.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 45, u.getY(i) * 45); }
  return (GEO = { govde: govde(), taban: L([[0.001, -0.0472], [0.0088, -0.0474], [0.0103, -0.0468]]), kusak: new THREE.CylinderGeometry(0.0147, 0.0186, 0.0078, 48, 1, true).translate(0, 0.0304, 0), conta: L([[0.0128, 0.0368], [0.0142, 0.0370], [0.0146, 0.0381], [0.0142, 0.0392], [0.0126, 0.0394]]), boyun: L([[0.0126, 0.0392], [0.0130, 0.0398], [0.0130, 0.0438], [0.0118, 0.0450], [0.0100, 0.0456]]), baslik,
    kulak: new THREE.CylinderGeometry(0.0030, 0.0030, 0.0212, 18).rotateX(PI / 2).translate(-0.0122, 0.0600, 0), mil: new THREE.CylinderGeometry(0.0013, 0.0013, 0.0236, 12).rotateX(PI / 2).translate(-0.0122, 0.0600, 0),
    mandal: serit([[-0.0164, 0.0596, 0.0168, 0.0030], [-0.0130, 0.0640, 0.0184, 0.0046], [-0.0040, 0.0648, 0.0190, 0.0052], [0.0070, 0.0636, 0.0186, 0.0050], [0.0136, 0.0590, 0.0170, 0.0040], [0.0180, 0.0500, 0.0142, 0.0026], [0.0228, 0.0380, 0.0122, 0.0016], [0.0288, 0.0240, 0.0116, 0.0012], [0.0332, 0.0080, 0.0114, 0.0010], [0.0346, -0.0090, 0.0112, 0.0010], [0.0334, -0.0250, 0.0106, 0.0009], [0.0300, -0.0370, 0.0086, 0.0007]]),
    pim: new THREE.CylinderGeometry(0.0010, 0.0010, 0.0262, 10).rotateX(PI / 2).translate(0.0030, 0.0545, -0.0010), goz: new THREE.TorusGeometry(0.0025, 0.0009, 8, 18), halka: new THREE.TorusGeometry(0.0158, 0.00115, 12, 56), uc: new THREE.CylinderGeometry(0.0009, 0.0009, 0.0052, 8) });
}
/** @returns {{g, mandal, pim}} */
export function elBombaGovde() {
  const T = mal(), G = geo(), g = new THREE.Group(), c = { g }, ek = (a, b, k = g) => { const n = new THREE.Mesh(a, b); k.add(n); return n; };
  ek(G.govde, T.govde); { const t = ek(G.taban, T.tapa); t.material = T.tapa; } ek(G.kusak, T.kusak); ek(G.conta, T.conta); ek(G.boyun, T.tapa); ek(G.baslik, T.tapa); ek(G.kulak, T.tapa); ek(G.mil, T.halka);
  const m = c.mandal = new THREE.Group(); ek(G.mandal, T.mandal, m); g.add(m);
  /* çekme halkası: tapadan önde sarkar */ const p = c.pim = new THREE.Group(); ek(G.pim, T.halka, p); const z = ek(G.goz, T.halka, p); z.position.set(0.0030, 0.0545, -0.0158); z.rotation.y = 0.35; const h = ek(G.halka, T.halka, p); h.position.set(0.0036, 0.0372, -0.0192); h.rotation.set(-0.16, 0.30, 0); for (const s of [-1, 1]) { const u = ek(G.uc, T.halka, p); u.position.set(0.0030 + s * 0.0010, 0.0530, 0.0140); u.rotation.z = s * 0.5; } g.add(p); return c;
}
