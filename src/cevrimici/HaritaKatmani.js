/* ============================================================
   HaritaKatmani.js — HARİTADA MEVKİLER VE KENDİ TARAFIN

   Küçük harita, büyük harita, telsiz ve masa aynı çizimi kullanır.
   Mevki, tutan ülkenin renginde bir daire ve bayraktır; el
   değiştirirken dairesi dolar, çatışma varsa yanıp söner.
   ============================================================ */
import { BOLGE_YOL, ULKELER } from './Veri.mjs';

export const UR = { korhartu: '#e0594c', volkarya: '#58a6de', kasraq: '#dcb54a' }, BOS = '#cfd3ca', KOYU = 'rgba(6,9,7,.85)';
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

export function mevkiCiz(g, o, k, yazi, don, m, H) {
  const t = performance.now() * 0.001, p = H.oyuncu.konum; if (o < 2.5) { g.strokeStyle = 'rgba(196,172,126,.55)'; g.lineWidth = Math.max(1.1 * k, 3 * o); g.lineJoin = g.lineCap = 'round'; for (const L of BOLGE_YOL) { g.beginPath(); L.forEach(([x, z], i) => (i ? g.lineTo(x * o, z * o) : g.moveTo(x * o, z * o))); g.stroke(); } }
  for (const b of m.bolge.values()) {
    if (!yazi && Math.hypot(b.x - p.x, b.z - p.z) > 190) continue; const c = UR[b.sahip] ?? BOS, kc = UR[b.kim], R = b.r * o, y = b.cek ? 0.55 + 0.45 * Math.sin(t * 6) : 1; g.save(); g.translate(b.x * o, b.z * o); if (don) g.rotate(don); g.fillStyle = rgba(c, 0.16); g.strokeStyle = rgba(c, 0.9 * y); g.lineWidth = 2 * k; g.beginPath(); g.arc(0, 0, Math.max(R, 9 * k), 0, 7); g.fill(); g.stroke();
    if (b.g < 99 || b.cek) { const q = b.sahip ? b.g / 100 : b.g / 100, w = b.sahip ? c : kc ?? BOS; g.strokeStyle = w; g.lineWidth = 4.5 * k; g.beginPath(); g.arc(0, 0, Math.max(R, 9 * k) + 4 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q); g.stroke(); }
    /* bayrak */ const s = (yazi ? 7.5 : 6) * k; g.lineWidth = 3 * k; g.strokeStyle = KOYU; g.fillStyle = c; g.beginPath(); g.moveTo(-s * 0.55, s); g.lineTo(-s * 0.55, -s); g.lineTo(s, -s * 0.5); g.lineTo(-s * 0.55, 0.05 * s); g.closePath(); g.stroke(); g.fill(); g.strokeStyle = c; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(-s * 0.55, s); g.lineTo(-s * 0.55, -s); g.stroke();
    if (yazi) H._yaz(g, b.ad, 0, Math.max(R * 0.5, 0) + 17 * k, k, '#f4f2e6', 'center', 13); g.restore();
  }
  if (yazi && o < 1.1 * k) for (const [u, x, z] of [['korhartu', 0, 215], ['volkarya', 0, -1130], ['kasraq', -1260, -1215]]) H._yaz(g, ULKELER[u].ad, x * o, z * o, k, UR[u], 'center', 24);
  for (const d of m.dostlar()) { if (!yazi && Math.hypot(d.x - p.x, d.z - p.z) > 170) continue; const r = (d.npc ? 2.6 : 4.6) * k; g.save(); g.translate(d.x * o, d.z * o); g.rotate(-d.yaw + (d.npc ? 0 : 0)); g.lineWidth = 2.2 * k; g.strokeStyle = KOYU; g.fillStyle = d.npc ? '#b9d48c' : d.kons ? '#ffc873' : '#dff0a6'; g.beginPath(); if (d.npc) g.arc(0, 0, r, 0, 7); else { g.moveTo(0, r * 1.5); g.lineTo(r, -r); g.lineTo(0, -r * 0.45); g.lineTo(-r, -r); g.closePath(); } g.stroke(); g.fill(); g.rotate(d.yaw + (don || 0)); if (yazi && !d.npc) H._yaz(g, d.ad, 0, -13 * k, k, '#f1f6dc', 'center', 12); g.restore(); }
}

/** Büyük haritanın yanındaki mevki listesi. */
export const mevkiOzeti = (m) => Object.keys(UR).map((u) => ({ u, ad: ULKELER[u].ad, renk: UR[u], n: [...m.bolge.values()].filter((b) => b.sahip === u).length }));
