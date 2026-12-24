/* ============================================================
   Avatar.js — KONUŞAN KİŞİNİN YÜZÜ

   Yaş, saç, bıyık, başlık, gözlük, kıyafet tariften çizilir;
   verilmeyenler kişinin anahtarından türetilir, yani aynı kişi
   hep aynı yüzü taşır.
   gor: {kadin, cocuk, yasli, ten, sac, sacTip, biyik, sakal, baslik,
         renk, ust, gozluk, yara}
   ============================================================ */

const TEN = ['#d9a983', '#c89368', '#b97f56', '#e0b795', '#a9734c'];
const SAC = ['#2a1c12', '#3b281a', '#171310', '#5a3c22'];
const BELLEK = new Map();

export function avatarUret(gor, anahtar = '') {
  const an = anahtar + JSON.stringify(gor);
  let s = BELLEK.get(an); if (s) return s;
  let t = 7; for (const ch of anahtar) t = (t * 31 + ch.charCodeAt(0)) >>> 0;
  const r = (n) => { t = (t * 1103515245 + 12345) >>> 0; return (t >>> 8) % n; };
  const g = { ten: TEN[r(5)], sac: gor.yasli ? '#cfcac0' : SAC[r(4)], ust: ['#5c6a72', '#6d5a45', '#4a5a48', '#6a4a52'][r(4)], renk: ['#7a2f2a', '#2f4f6a', '#3f5a3a', '#6a5a34'][r(4)], ...gor };
  const koyu = (h, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
  const goz = r(3) ? '#3a2618' : '#4a5a3a', y0 = g.cocuk ? 3 : 0, P = [];
  P.push(`<rect width="64" height="64" fill="#1d2529"/><circle cx="32" cy="30" r="27" fill="#2a353a"/>`);
  P.push(`<path d="M9 64C9 51 19 46 32 46S55 51 55 64Z" fill="${g.ust}"/><path d="M26 43h12v7q-6 5-12 0Z" fill="${koyu(g.ten, 0.82)}"/><path d="M25 47l7 7 7-7 3 3-10 10-10-10Z" fill="${koyu(g.ust, 0.75)}"/>`);
  if (g.kadin && g.baslik !== 'esarp') P.push(`<path d="M15 ${30 + y0}C13 13 23 7 32 7S51 13 49 ${30 + y0}C50 42 47 48 45 50L41 44H23L19 50C16 47 14 40 15 ${30 + y0}Z" fill="${g.sac}"/>`);
  P.push(`<ellipse cx="18.6" cy="${30 + y0}" rx="2.4" ry="3.6" fill="${koyu(g.ten, 0.88)}"/><ellipse cx="45.4" cy="${30 + y0}" rx="2.4" ry="3.6" fill="${koyu(g.ten, 0.88)}"/><path d="M19 ${26 + y0}C19 16 25 13 32 13S45 16 45 ${26 + y0}C45 38 39 46 32 46S19 38 19 ${26 + y0}Z" fill="${g.ten}"/><path d="M19 ${26 + y0}C19 38 25 46 32 46C28 42 23 36 23 ${24 + y0}Z" fill="rgba(60,30,10,.16)"/>`);
  const gy = 28.5 + y0;
  for (const x of [26, 38]) P.push(`<ellipse cx="${x}" cy="${gy}" rx="3.1" ry="${g.yasli ? 1.7 : 2.1}" fill="#f3ece0"/><circle cx="${x}" cy="${gy}" r="1.55" fill="${goz}"/><circle cx="${x + 0.5}" cy="${gy - 0.5}" r=".5" fill="#fff"/><path d="M${x - 4} ${gy - 4.6}q4-2.2 8 ${x < 32 ? 0.6 : 0}" stroke="${g.yasli ? '#d8d3c8' : g.sac}" stroke-width="${g.kadin ? 1.2 : 2.1}" fill="none" stroke-linecap="round"/>`);
  P.push(`<path d="M31 ${gy + 1}l-1.8 6.2q2.6 1.6 5 0" stroke="${koyu(g.ten, 0.68)}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`);
  if (g.yasli) P.push(`<path d="M22 ${gy + 4}q2.5 1.6 5 .6M42 ${gy + 4}q-2.5 1.6-5 .6M25 ${gy + 7}q-1 4 .8 7M39 ${gy + 7}q1 4-.8 7M26 18.5q6-1.6 12 0" stroke="${koyu(g.ten, 0.72)}" stroke-width=".9" fill="none"/>`);
  P.push(`<path d="M27.5 40.4q4.5 ${g.cocuk || r(2) ? 3 : 1.4} 9 0" stroke="${g.kadin ? '#a8483f' : koyu(g.ten, 0.55)}" stroke-width="${g.kadin ? 2 : 1.6}" fill="none" stroke-linecap="round"/>`);
  if (g.sakal) P.push(`<path d="M19.4 31C20 41 25 47.5 32 47.5S44 41 44.6 31C43 37 39.5 38 32 38S21 37 19.4 31Z" fill="${g.sac}" opacity=".93"/><path d="M28 41q4 2 8 0" stroke="${koyu(g.ten, 0.6)}" stroke-width="1.5" fill="none"/>`);
  if (g.biyik) P.push(`<path d="M24.5 38.8C27 36 30 36.2 32 37.4C34 36.2 37 36 39.5 38.8C37 39.6 34 39.6 32 38.8C30 39.6 27 39.6 24.5 38.8Z" fill="${g.sac}"/>`);
  /* saç / başlık */
  if (g.baslik === 'esarp') P.push(`<path d="M14 34C11 14 22 6 32 6S53 14 50 34C51 44 49 50 47 54L40 47C45 42 46 34 45 26C44 18 38 14.5 32 14.5S20 18 19 26C18 34 19 42 24 47L17 54C14 48 13 42 14 34Z" fill="${g.renk}"/><path d="M24 47Q32 53 40 47L43 56Q32 60 21 56Z" fill="${koyu(g.renk, 0.85)}"/><path d="M18 20Q32 8 46 20" stroke="${koyu(g.renk, 1.35)}" stroke-width="1.4" fill="none"/>`);
  else if (g.baslik === 'kasket') P.push(`<path d="M16 23C14 11 24 7 33 7S51 11 48.5 23Q32 17 16 23Z" fill="${g.renk}"/><path d="M15 23.5Q32 15.5 49 23.5Q51 27 46 26.4Q32 20.5 18 26.4Q13 27 15 23.5Z" fill="${koyu(g.renk, 0.7)}"/>`);
  else if (g.baslik === 'bere') P.push(`<path d="M17 24C15 10 25 7 32 7S49 10 47 24Z" fill="${g.renk}"/><rect x="16" y="20.5" width="32" height="5.4" rx="2.4" fill="${koyu(g.renk, 0.78)}"/>`);
  else if (g.baslik === 'fes') P.push(`<path d="M18.5 22C18 13 24 9.5 32 9.5S46 13 45.5 22Q32 17.5 18.5 22Z" fill="#e8e4da"/>`);
  else if (g.baslik === 'mig') P.push(`<path d="M16 26C15 11 24 7 32 7S49 11 48 26L46 28H18Z" fill="#5a6147"/><path d="M15.5 26.5H48.5V29H15.5Z" fill="#43492f"/>`);
  else if (g.baslik === 'onlukkep') P.push(`<path d="M18 22L20 9H44L46 22Q32 17 18 22Z" fill="#f1efe8"/><path d="M17.5 22Q32 16.5 46.5 22V25Q32 19.5 17.5 25Z" fill="#d8d5cb"/>`);
  else if (!g.kadin) { const k = g.sacTip ?? r(3); if (k === 0) P.push(`<path d="M18 27C16 12 25 8 33 8S49 13 46 27C45 21 42 17 36 17C28 17 22 17 18 27Z" fill="${g.sac}"/>`); else if (k === 1) P.push(`<path d="M18.4 28C17 13 25 9 32 9S47 13 45.6 28L44 21Q38 14 26 16Q20 18 20 22Z" fill="${g.sac}"/>`); else P.push(`<path d="M18.2 30C17.4 24 18.6 21 20.6 19.6L20 27ZM45.8 30C46.6 24 45.4 21 43.4 19.6L44 27Z" fill="${g.sac}"/>`); }
  else P.push(`<path d="M18.6 27C18 15 24 11.4 33 11.4C41 11.4 46 16 45.4 27C44 20 40 17.6 34 16.6C29 20 22 20.4 18.6 27Z" fill="${g.sac}"/>`);
  if (g.gozluk) P.push(`<g fill="rgba(190,215,225,.18)" stroke="#22201d" stroke-width="1.3"><rect x="21.6" y="${gy - 3.4}" width="8.6" height="7" rx="2.6"/><rect x="33.8" y="${gy - 3.4}" width="8.6" height="7" rx="2.6"/><path d="M30.2 ${gy - 0.6}h3.6M21.6 ${gy - 1}L18.4 ${gy - 2}M42.4 ${gy - 1}L45.6 ${gy - 2}" fill="none"/></g>`);
  if (g.sargi) P.push(`<path d="M17.8 22Q32 14 46.4 19L46 25Q32 19 18 28Z" fill="#ece7da"/><path d="M36 17.6l5 .8-1 4-4-1Z" fill="#a5332a" opacity=".75"/>`);
  if (g.onluk) P.push(`<path d="M22 52L32 60L42 52L46 64H18Z" fill="#ece8dc"/>`);
  s = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${P.join('')}</svg>`;
  BELLEK.set(an, s);
  return s;
}
