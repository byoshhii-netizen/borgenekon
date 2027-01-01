/* ============================================================
   KagitHarita.js — ELDE AÇILAN KÂĞIT HARİTA

   Sürgünde tablet yoktur: H katlanmış, lekeli bir kâğıdı açar.
   Zemin oyunun kendi arazisinden, eski bir baskı gibi çizilir:
   boz sarı kâğıt, kahverengi eş yükselti, soluk mavi su, elle
   çekilmiş yollar. Üstüne kurşun kalemle yazılır:

     sol tık    işaret koy / işaretin üstünde sil
     yoldaş     adını seç, kâğıda bas: "şuraya git"
     tekerlek   yaklaş   ·   sürükle: kaydır   ·   H / Esc: katla
   ============================================================ */
import { el, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const X0 = -1540, X1 = 300, Z0 = -1500, Z1 = 520, EN = 1180, BOY = Math.round(EN * (Z1 - Z0) / (X1 - X0)), KALEM = '#2b2622', KIRMIZI = '#8e2a1c';
const YER = [[0, 0, 'HAT'], [0, 232, 'KÖZLÜPINAR'], [0, 395, 'havaalanı'], [-60, 92, 'kışla'], [165, 190, 'füzeler'], [-165, 175, 'atom'], [0, -1100, 'DRENOVA'], [0, -1375, 'pist'], [-1230, -1222, 'RİMAL'], [-1400, -1210, 'ordugâh'], [-1125, -1038, 'vaha'], [-1362, 440, 'Suluova'], [-1050, 200, 'Akçakavak'], [-1420, 120, 'Dereköy'], [-1072, -458, 'kulübe']];
const r0 = (n) => { let s = n; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

export class KagitHarita {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.acik = false; this.isaret = []; this.sec = null; this.g = { x: 0.5, z: 0.5, k: 1 }; }
  _kur() {
    if (this.kok) return; this.tuval = el('canvas', { class: 'kh-tuval', width: 1500, height: 1000 }); this.liste = el('div', { class: 'kh-liste' }); this.not = el('p', { class: 'kh-not' });
    this.kok = el('div', { id: 'kagit-harita' }, el('div', { class: 'kh-kagit' }, this.tuval, ...[0, 1, 2].map((i) => el('i', { class: 'kh-kat k' + i }))), el('aside', { class: 'kh-yan' }, this.liste, this.not)); document.body.append(this.kok);
    const T = this.tuval, yer = (e) => { const r = T.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * T.width, (e.clientY - r.top) / r.height * T.height]; }; let b = null, surdu = false; T.addEventListener('pointerdown', (e) => { b = [...yer(e), this.g.x, this.g.z]; surdu = false; T.setPointerCapture(e.pointerId); }); T.addEventListener('pointermove', (e) => { if (!b) { const p = yer(e); this.imlec = this._dunya(...p); return; } const [x, y] = yer(e); if (Math.hypot(x - b[0], y - b[1]) > 7) surdu = true; if (surdu) { const o = this._olcek(); this.g.x = b[2] - (x - b[0]) / (o * EN); this.g.z = b[3] - (y - b[1]) / (o * BOY); this._sinir(); this.ciz(); } });
    T.addEventListener('pointerup', (e) => { if (b && !surdu) this._tik(...this._dunya(...yer(e))); b = null; }); T.addEventListener('wheel', (e) => { e.preventDefault(); const p = yer(e), a = this._dunya(...p); this.g.k = kistir(this.g.k * (e.deltaY < 0 ? 1.18 : 0.85), 1, 7); const q = this._dunya(...p); this.g.x += (a[0] - q[0]) / (X1 - X0); this.g.z += (a[1] - q[1]) / (Z1 - Z0); this._sinir(); this.ciz(); }, { passive: false });
    this._tus = (e) => { if (!this.acik) return; if (['Escape', 'KeyH', 'Tab'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); this.kapat(); } }; window.addEventListener('keydown', this._tus, true);
  }
  _olcek() { return Math.min(this.tuval.width / EN, this.tuval.height / BOY) * this.g.k; }
  _sinir() { const o = this._olcek(), a = this.tuval.width / (o * EN) / 2, b = this.tuval.height / (o * BOY) / 2; this.g.x = a >= 0.5 ? 0.5 : kistir(this.g.x, a, 1 - a); this.g.z = b >= 0.5 ? 0.5 : kistir(this.g.z, b, 1 - b); }
  _dunya(px, py) { const o = this._olcek(); return [X0 + (this.g.x + (px - this.tuval.width / 2) / (o * EN)) * (X1 - X0), Z0 + (this.g.z + (py - this.tuval.height / 2) / (o * BOY)) * (Z1 - Z0)]; }
  _kagit(x, z) { const o = this._olcek(); return [this.tuval.width / 2 + ((x - X0) / (X1 - X0) - this.g.x) * o * EN, this.tuval.height / 2 + ((z - Z0) / (Z1 - Z0) - this.g.z) * o * BOY]; }

  /* ---------------- baskı ---------------- */
  /** Eski harita baskısı: bir kez çizilir. */
  _baski() {
    if (this.zemin) return; const A = this.D.arazi, c = el('canvas', { width: EN, height: BOY }), g = c.getContext('2d'), im = g.createImageData(EN, BOY), P = im.data, H = new Float32Array(EN * BOY), r = r0(91); for (let j = 0; j < BOY; j++) for (let i = 0; i < EN; i++) H[j * EN + i] = A.kabaKot(X0 + (i + 0.5) / EN * (X1 - X0), Z0 + (j + 0.5) / BOY * (Z1 - Z0));
    const n1 = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }, yum = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, k = u * u * (3 - 2 * u), m = v * v * (3 - 2 * v); return (n1(a, b) * (1 - k) + n1(a + 1, b) * k) * (1 - m) + (n1(a, b + 1) * (1 - k) + n1(a + 1, b + 1) * k) * m; };
    for (let j = 0; j < BOY; j++) for (let i = 0; i < EN; i++) {
      const o = j * EN + i, h = H[o], sa = H[o + (i + 1 < EN ? 1 : 0)], al = H[Math.min(EN * BOY - 1, o + EN)], k = Math.floor(h / 6), ana = (q) => Math.floor(q / 30), x = X0 + i / EN * (X1 - X0), z = Z0 + j / BOY * (Z1 - Z0); let R = 222, G = 205, B = 166; const l = yum(i * 0.012, j * 0.012) * 0.6 + yum(i * 0.05 + 9, j * 0.05) * 0.4, t = n1(i, j); R -= l * 20 + t * 7; G -= l * 22 + t * 7; B -= l * 30 + t * 7;
      /* gölge: kuzeybatıdan */ const e = kistir((sa - h + al - h) * 0.9, -2.4, 2.4); R += e * 6; G += e * 6; B += e * 5; if (x > -300 && z > -230 || x < -960 && z > 60) { R -= 12; G -= 2; B -= 14; } if (Math.floor(sa / 6) !== k || Math.floor(al / 6) !== k) { const q = ana(sa) !== ana(h) || ana(al) !== ana(h) ? 0.62 : 0.28; R += (122 - R) * q; G += (82 - G) * q; B += (50 - B) * q; }
      P[o * 4] = R; P[o * 4 + 1] = G; P[o * 4 + 2] = B; P[o * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0); const M = (x, z) => [(x - X0) / (X1 - X0) * EN, (z - Z0) / (Z1 - Z0) * BOY], hat = (L, w, renk, cz = []) => { g.beginPath(); L.forEach(([x, z], i) => { const [a, b] = M(x, z); i ? g.lineTo(a + (r() - 0.5), b + (r() - 0.5)) : g.moveTo(a, b); }); g.lineWidth = w; g.strokeStyle = renk; g.setLineDash(cz); g.stroke(); g.setLineDash([]); }; g.lineJoin = g.lineCap = 'round';
    /* su */ g.fillStyle = '#9db0a8'; for (const s of this.D.akgol ? [[this.D.akgol, 1]] : []) void s; { const [a, b] = M(-1286, 262); g.beginPath(); g.ellipse(a, b, 118 / (X1 - X0) * EN, 62 / (Z1 - Z0) * BOY, 0, 0, 7); g.fill(); g.strokeStyle = '#6d857f'; g.lineWidth = 1.2; g.stroke(); }
    /* yollar: çift çizgi */ const K = this.D.kasraq, S = this.D.sanayi, Y = [[[0, 470], [0, 120], [0, -60], [-6, -240], [0, -420], [0, -900], [0, -1400]], K?.anaYol, K?.kacakYol, S?.yol, [[-310, -150], [-992, -152]]].filter(Boolean); for (const y of Y) hat(y, 3.4, '#5b4632'); for (const y of Y) hat(y, 1.5, '#d8b98a'); hat([[-310, -1090], [-310, 120]], 1.6, '#7a2a1c', [9, 5, 2, 5]); hat([[-300, -290], [300, -290]], 1.6, '#7a2a1c', [9, 5, 2, 5]);
    /* yapılar: küçük siyah dörtgenler */ g.fillStyle = '#4a3a2c'; for (const b of this.c.yikim?.liste ?? []) { const [a, q] = M(b.x, b.z), w = Math.max(1.6, b.g / (X1 - X0) * EN), d = Math.max(1.6, b.d / (Z1 - Z0) * BOY); g.save(); g.translate(a, q); g.rotate(-b.aci); g.fillRect(-w / 2, -d / 2, w, d); g.restore(); }
    /* kare ağ, çerçeve, pusula */ g.strokeStyle = 'rgba(70,50,34,.28)'; g.lineWidth = 0.7; for (let x = -1500; x < X1; x += 200) { const [a] = M(x, 0); g.beginPath(); g.moveTo(a, 0); g.lineTo(a, BOY); g.stroke(); } for (let z = -1400; z < Z1; z += 200) { const [, b] = M(0, z); g.beginPath(); g.moveTo(0, b); g.lineTo(EN, b); g.stroke(); } g.strokeStyle = '#4a3626'; g.lineWidth = 3; g.strokeRect(9, 9, EN - 18, BOY - 18); g.lineWidth = 1; g.strokeRect(15, 15, EN - 30, BOY - 30);
    /* lekeler, kat izleri */ for (let i = 0; i < 7; i++) { const x = r() * EN, y = r() * BOY, R = 26 + r() * 70, q = g.createRadialGradient(x, y, R * 0.55, x, y, R); q.addColorStop(0, 'rgba(112,72,34,.05)'); q.addColorStop(0.86, 'rgba(112,72,34,.17)'); q.addColorStop(1, 'rgba(112,72,34,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
    for (let i = 1; i < 4; i++) for (const [a, b, d, h] of [[EN * i / 4, 0, 0, BOY], [0, BOY * i / 4, EN, 0]]) { g.strokeStyle = 'rgba(255,246,220,.38)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a + 1, b + 1); g.lineTo(a + 1 + d, b + 1 + h); g.stroke(); g.strokeStyle = 'rgba(70,46,24,.30)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a, b); g.lineTo(a + d, b + h); g.stroke(); } this.zemin = c;
  }
  _el(g, m, x, y, b, renk = KALEM, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.font = `${b}px "Segoe Print","Bradley Hand","Comic Sans MS",cursive`; g.fillStyle = renk; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = 'rgba(226,210,172,.75)'; g.lineWidth = b * 0.2; g.strokeText(m, 0, 0); g.fillText(m, 0, 0); g.restore(); }
  _carpi(g, x, y, b, renk) { g.strokeStyle = renk; g.lineWidth = b * 0.22; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - b, y - b * 0.9); g.quadraticCurveTo(x, y + b * 0.1, x + b * 0.9, y + b); g.moveTo(x + b, y - b); g.quadraticCurveTo(x + b * 0.1, y, x - b * 0.9, y + b * 1.1); g.stroke(); }
  ciz() {
    if (!this.acik) return; const T = this.tuval, g = T.getContext('2d'), o = this._olcek(), [x0, y0] = this._kagit(X0, Z0); g.fillStyle = '#c9b387'; g.fillRect(0, 0, T.width, T.height); g.imageSmoothingQuality = 'high'; g.drawImage(this.zemin, x0, y0, EN * o, BOY * o); const s = Math.min(2.1, 1.02 + this.g.k * 0.2); YER.forEach(([x, z, ad], i) => { if (ad === 'kulübe' && !this.c.surgun?.kulubeBilinir) return; const [a, b] = this._kagit(x, z), B = /^[A-ZÇĞİÖŞÜ]{3}/.test(ad); this._el(g, ad, a, b - 13 * s, (B ? 22 : 17) * s, KALEM, (i % 3 - 1) * 0.03); });
    for (const m of this.isaret) { const [a, b] = this._kagit(m.x, m.z); this._carpi(g, a, b, 10 * s, KIRMIZI); if (m.ad) this._el(g, m.ad, a, b + 24 * s, 17 * s, KIRMIZI); } for (const y of this.c.surgun?.yoldaslar ?? []) { const p = y.a?.konum ?? y.p; if (!p || !y.bilinir) continue; const [a, b] = this._kagit(p.x, p.z); g.strokeStyle = '#2d4a2f'; g.lineWidth = 2.6 * s; g.beginPath(); g.ellipse(a, b, 10 * s, 8.5 * s, 0.2, 0.25, 6.4); g.stroke(); this._el(g, y.kisa, a, b + 21 * s, 17 * s, '#2d4a2f'); if (y.hedef && y.yaninda) { const [c, d] = this._kagit(y.hedef.x, y.hedef.z); g.setLineDash([7, 6]); g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 + 12, (b + d) / 2 - 12, c, d); g.stroke(); g.setLineDash([]); this._carpi(g, c, d, 7 * s, '#2d4a2f'); } }
    /* ben: pusulayla kestirilen yer */ const P = this.c.oyuncu, [a, b] = this._kagit(P.konum.x, P.konum.z); g.save(); g.translate(a, b); g.rotate(-P.bakis.yaw); g.strokeStyle = KALEM; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(0, -17 * s); g.lineTo(0, 12 * s); g.moveTo(-7 * s, -7 * s); g.lineTo(0, -17 * s); g.lineTo(7 * s, -7 * s); g.stroke(); g.restore(); this._el(g, 'ben', a + 24 * s, b + 4 * s, 17 * s);
    g.save(); g.translate(T.width - 84, 92); g.strokeStyle = g.fillStyle = '#4a3626'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, -44); g.lineTo(9, 0); g.lineTo(0, 44); g.lineTo(-9, 0); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0, -44); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); this._el(g, 'K', 0, -58, 20, '#4a3626'); g.restore();
  }
  _yan() {
    const S = this.c.surgun, L = (S?.yoldaslar ?? []).filter((y) => y.yaninda && y.a?.canli), D = (ad, is, acik) => { const b = el('button', { type: 'button', class: acik ? 'acik' : '', metin: ad }); b.addEventListener('click', () => { ses.arayuz('sec'); is(); this._yan(); this.ciz(); }); return b; };
    this.liste.replaceChildren(el('h3', { metin: L.length ? 'Yanındakiler' : 'Yanında kimse yok' }), ...(L.length > 1 ? [D('Hepsi', () => { this.sec = this.sec === 'hepsi' ? null : 'hepsi'; }, this.sec === 'hepsi')] : []), ...L.map((y) => D(y.ad, () => { this.sec = this.sec === y ? null : y; }, this.sec === y)), ...(L.length ? [el('h3', { metin: 'Söyle' }), D('Yanıma gelsinler', () => S.emir(this._kime(), 'takip')), D('Oldukları yerde beklesinler', () => S.emir(this._kime(), 'dur'))] : []), ...(this.isaret.length ? [el('h3', { metin: 'Kâğıt' }), D('İşaretleri sil', () => { this.isaret.length = 0; })] : []));
    this.not.textContent = this.sec ? 'Gidecekleri yere bas.' : 'Kâğıda basınca işaret koyarsın. Üstüne basınca silinir.';
  }
  _kime() { const L = (this.c.surgun?.yoldaslar ?? []).filter((y) => y.yaninda && y.a?.canli); return this.sec && this.sec !== 'hepsi' ? [this.sec] : L; }
  _tik(x, z) { ses.sayfa?.(null); if (this.sec) { this.c.surgun.emir(this._kime(), 'git', x, z); this.sec = null; } else { const R = 26 / this.g.k, i = this.isaret.findIndex((m) => Math.hypot(m.x - x, m.z - z) < R); if (i >= 0) this.isaret.splice(i, 1); else { this.isaret.push({ x, z }); if (this.isaret.length > 14) this.isaret.shift(); } } this._yan(); this.ciz(); }
  ac() { if (this.acik) return; this._kur(); this._baski(); this.acik = true; this.sec = null; const o = this.c.oyuncu.konum; if (this.g.k < 1.1) this.g.k = 2.1; this.g.x = (o.x - X0) / (X1 - X0); this.g.z = (o.z - Z0) / (Z1 - Z0); this._sinir(); this.kok.classList.add('acik'); ses.sayfa?.(null); this.c.girdi.kilidiBirak(); this._yan(); this.ciz(); }
  kapat() { if (!this.acik) return; this.acik = false; this.kok.classList.remove('acik'); ses.sayfa?.(null); if (this.c.aktif && !this.c.bitti) this.c.girdi.kilitle(); }
  guncelle(dt) { if (this.acik && (this._t = (this._t ?? 0) - dt) <= 0) { this._t = 0.35; this.ciz(); } }
  durumuVer() { return this.isaret; }
  durumuYukle(k) { this.isaret = k ?? []; }
}
