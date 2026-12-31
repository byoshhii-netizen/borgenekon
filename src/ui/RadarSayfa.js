/* ============================================================
   RadarSayfa.js — TABLETİN RADAR SAYFASI

   Solda radar: gökteki her şey, iziyle. Ortada canlı görüntü: seçilen
   füzeyi, uçağı, insansızı onunla birlikte uçan bir gözcüden izlersin.
   Altta defter: kim ne zaman kalktı, ne oldu.

   Canlı görüntü ikinci bir çizim değildir. Tablet dünyayı zaten
   kapattığı için dünya sahnesi yalnız sayfadaki pencereye, izlenen
   aracın kamerasından çizilir (Engine.pencere); kare süresi artmaz.
     TAKİP    arkasından        GÖZCÜ   uzaktan, yakınlaşan kamera
     HEDEF    düşeceği yerden   ISIL    sıcak beyaz
   ============================================================ */
import * as THREE from 'three';
import { el, katmanGoster, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { GORUS } from '../core/Ortam.js';
import { ayarlar } from '../core/Settings.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), C = V(), KIP = [['takip', 'Takip'], ['gozcu', 'Gözcü'], ['hedef', 'Hedef']], RENK = { biz: '#8ff7e8', dusman: '#ff7d62', sivil: '#dfe6e2' };
const SINIF = { fuze: 'Füze', muhimmat: 'Mühimmat', onleyici: 'Önleyici', ucak: 'Uçak', heli: 'Helikopter', iha: 'İnsansız', sivil: 'Sivil' };
const rk = (v) => (v.biz === null ? RENK.sivil : v.biz ? RENK.biz : RENK.dusman), say = (n) => Math.round(n).toLocaleString('tr-TR');

export class RadarSayfa {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.acik = false; this.kip = 'takip'; this.v = null; this.elle = false; this.bagla = 0; this.zum = 1; this.pos = V(); this.bakN = V(); this.kn = false;
    this.tuval = el('canvas', { class: 'rd-tuval', 'aria-label': 'Radar' }); this.liste = el('div', { class: 'rd-liste' }); this.cam = el('div', { class: 'rd-cam' }); this.ust = el('div', { class: 'rd-ust' }); this.kipler = {}; this.isilD = el('button', { type: 'button', metin: 'Isıl', onClick: () => this._isil(!this.isil) }); this.defter = el('ol', { class: 'rd-defter' }); this.yok = el('p', { class: 'rd-yok' });
    this.kok = el('div', { id: 'radar-sayfa', class: 'katman', role: 'dialog', 'aria-label': 'Radar' }, el('section', { class: 'rd-sol' }, el('div', { class: 'rd-kutu' }, this.tuval), el('h3', { metin: 'Gökte' }), this.liste), el('section', { class: 'rd-sag' }, this.cam, el('section', { class: 'rd-alt' }, el('h3', { metin: 'Hava defteri' }), this.defter)));
    this.cam.append(this.ust, el('i', { class: 'rd-art' }), this.yok, el('div', { class: 'rd-kip' }, ...KIP.map(([k, ad]) => (this.kipler[k] = el('button', { type: 'button', metin: ad, onClick: () => this._kip(k) }))), this.isilD)); document.body.append(this.kok); this.cam.addEventListener('wheel', (e) => { this.zum = kistir(this.zum * (e.deltaY < 0 ? 1.25 : 0.8), 0.6, 8); e.preventDefault(); }, { passive: false }); this._kip('takip', true);
    this.kok.addEventListener('keydown', (e) => { if (e.code === 'Escape') this.kapat(); });
  }
  ac() { if (this.acik) return; this.acik = true; katmanGoster(this.kok, true); ses.arayuz('sec'); this._sec(this.c.havaDefteri.gokte[0] ?? null); this._l = this._d = ''; this.t = 0; }
  kapat() { if (!this.acik) return; this.acik = false; katmanGoster(this.kok, false); ses.arayuz('geri'); this._birak(); }
  _kip(k, sessiz = false) { this.kip = k; for (const [q, b] of Object.entries(this.kipler)) { b.classList.toggle('aktif', q === k); b.setAttribute('aria-pressed', String(q === k)); } this.kn = false; if (!sessiz) ses.arayuz('gez'); }
  /** Gök, çimen ve ayrıntı bu noktayı izler. */
  get goz() { return this.acik && this.c.motor.pencere ? this.pos : null; }
  _isil(ac) { this.isil = ac; this.isilD.classList.toggle('aktif', ac); this.c.siha._termalAyar?.(ac); }
  _sec(v, elle = false) { this.v = v; this.elle = elle; this.biten = 0; this.kn = false; this.bagla = 0.5; if (v) ses.arayuz('gez'); this._l = ''; }
  _birak() { const m = this.c.motor; if (this.isil) this._isil(false); if (m.pencere) { m.pencere = null; this.c.pilot._gorus(false); GORUS.k = 1; const k = m.kamera; k.fov = ayarlar.al('gorusAlani'); k.updateProjectionMatrix(); } this.v = null; }

  guncelle(dt) {
    if (!this.acik) return; const c = this.c, H = c.havaDefteri, G = H.gokte; this.bagla = Math.max(0, this.bagla - dt); if (this.v?.bitti !== undefined) { this.biten += dt; if (this.biten > 6) this._sec(G[0] ?? null); } else if (!this.v && G.length) this._sec(G[0]); else if (!this.elle && this.v && this.v.sinif !== 'fuze' && G[0]?.sinif === 'fuze' && G[0].t < 1) this._sec(G[0]);
    if ((this.t -= dt) > 0) return; this.t = 0.12; this._ciz(H, G); this._yaz(H, G);
  }
  _yaz(H, G) {
    const l = G.map((v) => v.no + (v === this.v ? '*' : '')).join(); if (l !== this._l) { this._l = l; this.D_ = new Map(); this.liste.replaceChildren(...(G.length ? G.slice(0, 12).map((v) => { const d = el('span'); this.D_.set(v, d); return el('button', { type: 'button', class: v === this.v ? 'aktif' : '', stil: { '--r': rk(v) }, onClick: () => this._sec(v, true) }, el('b', { metin: v.ad }), d); }) : [el('p', { metin: 'Şu anda havada kimse yok.' })])); } for (const [v, d] of this.D_ ?? []) { const m = `${say(v.hiz * 3.6)} km/sa, ${say(Math.max(0, v.p.y - this.D.yukseklik(v.p.x, v.p.z)))} m`; if (d.textContent !== m) d.textContent = m; }
    const d = H.no + '|' + H.L.length + '|' + (H.L.at(-1)?.m ?? ''); if (d !== this._d) { this._d = d; let g = null; this.defter.replaceChildren(...H.L.slice(-60).reverse().flatMap((q) => { const s = []; if (q.gun !== g) { g = q.gun; s.push(el('li', { class: 'gun', metin: `${q.gun}. gün` })); } s.push(el('li', { class: q.tur }, el('time', { metin: q.saat }), q.m)); return s; }), ...(H.L.length ? [] : [el('li', { metin: 'Defter boş. Gökte bir şey olunca buraya yazılır.' })])); }
    const v = this.v, y = !v ? 'Görüntü yok' : v.bitti !== undefined ? 'Bağlantı kesildi' : this.bagla > 0 ? 'Bağlanıyor' : ''; if (this.yok.textContent !== y) this.yok.textContent = y; this.cam.classList.toggle('kapali', !v || this.bagla > 0); const u = v?.h ? Math.hypot(v.h.x - v.p.x, v.h.y - v.p.y, v.h.z - v.p.z) : 0, m = v ? `${v.ad}|${SINIF[v.sinif]}|${say(v.hiz * 3.6)} km/sa|${say(Math.max(0, v.p.y - this.D.yukseklik(v.p.x, v.p.z)))} m irtifa|${v.h ? `Hedefe ${say(u)} m` : ''}|${v.m && Number.isFinite(v.T) && v.bitti === undefined ? `${Math.max(0, v.T - v.m.t).toFixed(1).replace('.', ',')} sn` : ''}` : ''; if (m !== this._u) { this._u = m; this.ust.replaceChildren(...m.split('|').filter(Boolean).map((q, i) => el(i ? 'span' : 'b', { metin: q }))); } this.kipler.hedef.hidden = !v?.h;
  }
  _ciz(H, G) {
    const T = this.tuval, k = Math.min(devicePixelRatio || 1, 2), W = Math.round(T.clientWidth * k), Y = Math.round(T.clientHeight * k); if (!W || !Y) return; if (T.width !== W || T.height !== Y) { T.width = W; T.height = Y; } const g = T.getContext('2d'), o = Math.min(W / 1960, Y / 2160), cx = -620, cz = -496, X = (x) => W / 2 + (x - cx) * o, Z = (z) => Y / 2 + (z - cz) * o; if (!this.altlik || this.altlik.width !== W || this.altlik.height !== Y) { const a = this.altlik = document.createElement('canvas'); a.width = W; a.height = Y; try { this.c.harita.tabloCiz(a.getContext('2d'), W, Y, { x: cx, z: cz, olcek: o, dpr: k, sade: true }); } catch { /* harita hazır değil */ } }
    g.globalAlpha = 1; g.fillStyle = '#04100f'; g.fillRect(0, 0, W, Y); g.globalAlpha = 0.62; g.drawImage(this.altlik, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(4,22,20,.36)'; g.fillRect(0, 0, W, Y); const mx = X(0), mz = Z(120), R = Math.hypot(W, Y); g.strokeStyle = 'rgba(126,240,222,.20)'; g.lineWidth = k; for (const r of [250, 500, 1000, 1500, 2000]) { g.beginPath(); g.arc(mx, mz, r * o, 0, 7); g.stroke(); }
    const a = (this.c.zaman * 1.15) % 6.283, s = g.createConicGradient ? g.createConicGradient(a - Math.PI / 2 - 0.9, mx, mz) : null; if (s) { s.addColorStop(0, 'rgba(111,240,220,0)'); s.addColorStop(0.9 / 6.283, 'rgba(111,240,220,.26)'); s.addColorStop(0.9 / 6.283 + 0.001, 'rgba(111,240,220,0)'); s.addColorStop(1, 'rgba(111,240,220,0)'); g.fillStyle = s; g.beginPath(); g.arc(mx, mz, R, 0, 7); g.fill(); }
    g.lineJoin = g.lineCap = 'round'; for (const v of [...G].reverse()) { const r = rk(v), x = X(v.p.x), z = Z(v.p.z), sc = v === this.v; if (v.iz.length > 1) { g.strokeStyle = r; g.lineWidth = 1.6 * k; for (let i = 1; i < v.iz.length; i++) { g.globalAlpha = i / v.iz.length * 0.7; g.beginPath(); g.moveTo(X(v.iz[i - 1][0]), Z(v.iz[i - 1][1])); g.lineTo(X(v.iz[i][0]), Z(v.iz[i][1])); g.stroke(); } g.globalAlpha = 1; } if (v.h && v.sinif === 'fuze') { g.setLineDash([4 * k, 5 * k]); g.globalAlpha = 0.6; g.strokeStyle = r; g.beginPath(); g.moveTo(x, z); g.lineTo(X(v.h.x), Z(v.h.z)); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(X(v.h.x), Z(v.h.z), 5 * k, 0, 7); g.stroke(); g.globalAlpha = 1; }
      const i0 = v.iz[Math.max(0, v.iz.length - 2)] ?? [v.p.x, v.p.z + 1], yn = Math.atan2(v.p.x - i0[0], -(v.p.z - i0[1])); g.save(); g.translate(x, z); g.rotate(yn); g.fillStyle = r; const b = (v.sinif === 'fuze' || v.sinif === 'muhimmat' ? 5 : 7) * k; g.beginPath(); g.moveTo(0, -b * 1.4); g.lineTo(b * 0.8, b); g.lineTo(0, b * 0.5); g.lineTo(-b * 0.8, b); g.fill(); g.restore(); if (sc) { g.strokeStyle = '#fff'; g.lineWidth = 1.6 * k; g.strokeRect(x - 12 * k, z - 12 * k, 24 * k, 24 * k); g.font = `600 ${13 * k}px "Barlow Condensed","Arial Narrow",Arial`; g.fillStyle = '#fff'; g.textAlign = x > W * 0.7 ? 'right' : 'left'; g.fillText(v.ad, x + (x > W * 0.7 ? -17 : 17) * k, z + 4 * k); } }
    const p = this.c.oyuncu.konum; g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(X(p.x), Z(p.z), 3.4 * k, 0, 7); g.fill();
  }

  /** Karenin sonunda: kamerayı izlenen aracın yanına götürür. */
  sonKare(dt) {
    const m = this.c.motor, v = this.acik && document.body.classList.contains('tablet-hazir') ? this.v : null; if (!v || this.bagla > 0) { if (m.pencere) { m.pencere = null; this.c.pilot._gorus(false); GORUS.k = 1; const k = m.kamera; k.fov = ayarlar.al('gorusAlani'); k.updateProjectionMatrix(); } return; }
    const r = this.cam.getBoundingClientRect(), W = innerWidth, H = innerHeight; if (r.width < 20) return; if (!m.pencere) this.c.pilot._gorus(true); m.pencere = { x: r.left / W, y: 1 - r.bottom / H, w: r.width / W, h: r.height / H }; const k = m.kamera, P = v.o?.p ?? v.p, bit = v.bitti !== undefined; this.sure = (this.sure ?? 0) + dt; const p = A.copy(bit ? v.p : P), buy = { fuze: 13, muhimmat: 4, onleyici: 11, ucak: 24, heli: 22, iha: 12, sivil: 60 }[v.sinif] ?? 14;
    /* gidiş yönü: süzülmüş hız */ if (this._sp && this._sv === v) { B.copy(p).sub(this._sp); if (B.lengthSq() > 1e-4) (this._y ??= V(0, 0, 1)).lerp(B.normalize(), 1 - Math.exp(-dt * 5)).normalize(); } else { this._sv = v; (this._y ??= V()).copy(v.yon ?? V(0, 0, 1)).normalize(); if (this._y.lengthSq() < 0.5) this._y.set(0, 0, 1); } (this._sp ??= V()).copy(p); const y = this._y, yat = C.set(y.x, 0, y.z); if (yat.lengthSq() < 0.02) yat.set(0, 0, 1); yat.normalize();
    let ist, bak, fov = 46; if (this.kip === 'hedef' && v.h) { const u = 34 / Math.sqrt(this.zum) + 16; ist = B.set(v.h.x + yat.z * u + yat.x * u * 0.7, v.h.y, v.h.z - yat.x * u + yat.z * u * 0.7); ist.y = this.D.yukseklik(kistir(ist.x, -1540, 300), kistir(ist.z, -1540, 548)) + 14; const du = Math.hypot(v.h.x - p.x, v.h.y - p.y, v.h.z - p.z); bak = bit || du < 60 ? V(v.h.x, v.h.y + 6, v.h.z) : V(v.h.x, v.h.y + 6, v.h.z).lerp(p, kistir(30 / du, 0.05, 0.5)); fov = 58; }
    else if (this.kip === 'gozcu') { const a = this.sure * 0.05, u = buy * 9 + 60; ist = B.set(p.x + Math.sin(a) * u, p.y + u * 0.30, p.z + Math.cos(a) * u); bak = p.clone(); fov = 24 / this.zum; }
    else { const u = buy * 1.7 / Math.sqrt(this.zum); ist = bit ? B.set(p.x - yat.x * u * 2.4, p.y + u * 1.3 + 6, p.z - yat.z * u * 2.4) : B.set(p.x - y.x * u + yat.z * u * 0.55, p.y - y.y * u * 0.75 + u * 0.34, p.z - y.z * u - yat.x * u * 0.55); bak = p.clone().addScaledVector(y, bit ? 0 : buy * 0.8); }
    const z = this.D.yukseklik(kistir(ist.x, -1548, 308), kistir(ist.z, -1548, 556)) + 2.2; if (ist.y < z) ist.y = z; if (!this.kn) { this.kn = true; this.pos.copy(ist); this.bakN.copy(bak); } else { /* araçla birlikte gider, yalnız farkı süzülür */ if (this.kip !== 'hedef' && !bit) { A.copy(p).sub(this._op ?? p); if (A.length() < 80) { this.pos.add(A); this.bakN.add(A); } } this.pos.lerp(ist, 1 - Math.exp(-dt * 4)); this.bakN.lerp(bak, 1 - Math.exp(-dt * 9)); } (this._op ??= V()).copy(bit ? v.p : P); if (this.pos.y < z) this.pos.y = z;
    /* pencerenin ortası ekranın ortası değildir: bakış o kadar kaydırılır */ const w = m.pencere, fv = 2 * Math.atan(Math.tan(fov * Math.PI / 360) / w.h), ty = Math.tan(fv / 2), tx = ty * k.aspect, nx = (w.x + w.w / 2) * 2 - 1, ny = (w.y + w.h / 2) * 2 - 1; k.position.copy(this.pos); k.up.set(0, 1, 0); k.lookAt(this.bakN); k.rotateY(Math.atan(nx * tx)); k.rotateX(-Math.atan(ny * ty)); const fd = fv * 180 / Math.PI; if (Math.abs(k.fov - fd) > 0.02) { k.fov = Math.min(150, fd); k.updateProjectionMatrix(); } m.sisKat = 0.24; GORUS.k = Math.tan(fov * Math.PI / 360) / 0.66; k.updateMatrixWorld(true);
  }
}
