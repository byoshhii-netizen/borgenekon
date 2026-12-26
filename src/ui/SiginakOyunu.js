/* ============================================================
   SiginakOyunu.js — BEKLERKEN

   Sığınakta vakit geçirmek için dört uğraş: satranç (kuralıyla,
   karşında bir asker), dart, kum torbası, çocuklarla resim.
   Biten her el saati biraz ilerletir; radyasyon beklenirken
   vakit gerçekten geçer.
   ============================================================ */
import { el, rastgele, rastgeleSec, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';

/* ---------------- satranç: küçük ama kurallı ---------------- */
const TAS = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }, DEGER = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 20000 };
const YON = { n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] }; YON.q = YON.k = [...YON.b, ...YON.r];
const baslangic = () => { const T = Array(64).fill(null); [...'rnbqkbnr'].forEach((t, i) => { T[i] = { t, b: false }; T[8 + i] = { t: 'p', b: false }; T[48 + i] = { t: 'p', b: true }; T[56 + i] = { t, b: true }; }); return T; };
function hamleler(T, i) {
  const s = T[i], L = [], x = i % 8, y = i >> 3, ek = (a, b) => { if (a < 0 || b < 0 || a > 7 || b > 7) return false; const q = T[b * 8 + a]; if (q && q.b === s.b) return false; L.push(b * 8 + a); return !q; };
  if (s.t === 'p') { const d = s.b ? -1 : 1, o = (y + d) * 8 + x; if (y + d >= 0 && y + d < 8) { if (!T[o]) { L.push(o); const o2 = (y + 2 * d) * 8 + x; if (y === (s.b ? 6 : 1) && !T[o2]) L.push(o2); } for (const q of [-1, 1]) if (x + q >= 0 && x + q < 8 && T[o + q] && T[o + q].b !== s.b) L.push(o + q); } return L; }
  for (const [a, b] of YON[s.t]) { if (s.t === 'n' || s.t === 'k') { ek(x + a, y + b); continue; } for (let n = 1; n < 8; n++) if (!ek(x + a * n, y + b * n)) break; } return L;
}
const oyna = (T, a, b) => { const Y = T.slice(), s = Y[a]; Y[a] = null; Y[b] = s.t === 'p' && (b < 8 || b > 55) ? { t: 'q', b: s.b } : s; return Y; };
const sahMi = (T, beyaz) => { const k = T.findIndex((q) => q?.t === 'k' && q.b === beyaz); if (k < 0) return true; for (let i = 0; i < 64; i++) if (T[i] && T[i].b !== beyaz && hamleler(T, i).includes(k)) return true; return false; };
const yasal = (T, i) => hamleler(T, i).filter((h) => !sahMi(oyna(T, i, h), T[i].b)), hepsi = (T, b) => { const L = []; for (let i = 0; i < 64; i++) if (T[i]?.b === b) for (const h of yasal(T, i)) L.push([i, h]); return L; };
const puan = (T) => { let p = 0; for (let i = 0; i < 64; i++) { const s = T[i]; if (!s) continue; const x = i % 8, y = i >> 3, m = (3.5 - Math.abs(x - 3.5)) + (3.5 - Math.abs(y - 3.5)), v = DEGER[s.t] + (s.t === 'k' ? 0 : m * (s.t === 'p' ? 4 : 6)) + (s.t === 'p' ? (s.b ? 6 - y : y - 1) * 7 : 0); p += s.b ? -v : v; } return p; };
function ara(T, d, a, b, sira) { if (!d) return puan(T); let en = sira ? 1e9 : -1e9; for (let i = 0; i < 64; i++) { if (!T[i] || T[i].b !== sira) continue; for (const h of hamleler(T, i)) { if (T[h]?.t === 'k') return sira ? -9e5 : 9e5; const v = ara(oyna(T, i, h), d - 1, a, b, !sira); if (sira) { en = Math.min(en, v); b = Math.min(b, v); } else { en = Math.max(en, v); a = Math.max(a, v); } if (b <= a) return en; } } return en; }
function dusun(T) { const L = hepsi(T, false); if (!L.length) return null; let en = -1e9, E = L[0]; for (const [i, h] of L.sort(() => Math.random() - 0.5)) { const v = ara(oyna(T, i, h), 2, en, 1e9, true) + Math.random() * 18; if (v > en) { en = v; E = [i, h]; } } return E; }

const LAF = { al: ['Onu gördüm komutanım, gözden kaçırmışım.', 'Hay aksi.', 'Bir hamle geri alsak olmaz mı?'], ye: ['Kusura bakmayın komutanım, emir büyük yerden.', 'Bunu almam lazımdı.', 'Rütbe tahtada geçmiyor.'], sah: ['Şah, komutanım.', 'Şah. Söylemesi zor oluyor.'], bos: ['Hmm.', 'Düşünüyorum.', 'Dışarıda rüzgâr mı var?', 'Sıra sizde.'] };

export class SiginakOyunu {
  constructor(cephe) { this.c = cephe; this.acik = false; this.kok = el('div', { id: 'siginak-oyunu', role: 'dialog', 'aria-label': 'Sığınakta oyun' }); document.body.append(this.kok); }
  ac(tur) { if (this.acik || !this['_' + tur]) return; this.tur = tur; this.acik = true; this.c.girdi.kilidiBirak(); this.kok.className = 'acik ' + tur; this['_' + tur](); ses.arayuz('ac'); }
  kapat() { if (!this.acik) return; this.acik = false; this.kok.className = ''; this.kok.replaceChildren(); this.kare = null; ses.arayuz('geri'); const c = this.c; if (c.aktif && !c.bitti && oyun.durum === DURUM.OYUN) c.girdi.kilitle(); }
  girdi() {}
  guncelle(dt) { if (this.acik) this.kare?.(dt); }
  /** Vakit geçer: saat ve serpinti ilerler. */
  _vakit(dk) { const c = this.c; c.dunya.zaman.uyu(dk / 60); c.nukleer.serpinti.ilerlet(dk * 1.2); }
  _bas(ad, ...L) { this.kok.replaceChildren(el('header', {}, el('h3', { metin: ad }), el('button', { type: 'button', metin: 'Kalk', onClick: () => this.kapat() })), ...L); }

  _satranc() {
    const kim = (this.c.birlik?.askerler ?? []).find((a) => a.canli && a.konum.distanceTo(this.c.oyuncu.konum) < 14)?.ad ?? 'Nöbetçi', S = { T: baslangic(), sec: -1, bit: false, son: [] }, laf = el('p', { metin: `${kim}: Beyazlar sizde komutanım.` }), tahta = el('div', { class: 'so-tahta' }); this._bas('Satranç', tahta, laf);
    const ciz = () => { const Y = S.sec >= 0 ? yasal(S.T, S.sec) : []; tahta.replaceChildren(...S.T.map((q, i) => el('button', { type: 'button', class: ((i % 8 + (i >> 3)) % 2 ? 'koyu' : 'acik') + (i === S.sec ? ' sec' : '') + (Y.includes(i) ? ' git' : '') + (S.son.includes(i) ? ' son' : '') + (q ? (q.b ? ' beyaz' : ' siyah') : ''), 'aria-label': 'Kare', onClick: () => bas(i) }, q ? TAS[q.t] : ''))); };
    const son = (m, kazandi) => { S.bit = true; laf.textContent = m; this._vakit(45); if (kazandi) this.c.devlet.etki({ halk: 1 }); const b = el('button', { type: 'button', class: 'so-yine', metin: 'Bir el daha', onClick: () => this._satranc() }); this.kok.append(b); };
    const bas = (i) => { if (S.bit || S.bek) return; const q = S.T[i]; if (S.sec >= 0 && yasal(S.T, S.sec).includes(i)) { const ye = !!S.T[i]; S.son = [S.sec, i]; S.T = oyna(S.T, S.sec, i); S.sec = -1; ses.isabet?.('ahsap'); if (ye) laf.textContent = `${kim}: ${rastgeleSec(LAF.al)}`; ciz(); if (!hepsi(S.T, false).length) { son(sahMi(S.T, false) ? `${kim}: Mat. Elinize sağlık komutanım, kimseye söylemeyin.` : `${kim}: Pat. Berabere sayılır mı?`, true); return; } S.bek = true; setTimeout(() => { if (!this.acik) return; const h = dusun(S.T); S.bek = false; const y = !!S.T[h[1]]; S.son = h; S.T = oyna(S.T, h[0], h[1]); ses.isabet?.('ahsap'); laf.textContent = `${kim}: ${rastgeleSec(sahMi(S.T, true) ? LAF.sah : y ? LAF.ye : LAF.bos)}`; ciz(); if (!hepsi(S.T, true).length) son(sahMi(S.T, true) ? `${kim}: Mat galiba. Özür dilerim komutanım.` : `${kim}: Pat oldu.`, false); }, rastgele(350, 1100)); return; } S.sec = q?.b ? i : -1; ciz(); }; ciz();
  }

  _dart() {
    const T = el('canvas', { width: 460, height: 460 }), laf = el('p', { metin: 'Nişan sallanıyor, doğru anda tıkla. Beş ok.' }), S = { t: rastgele(0, 9), ok: [], top: 0 }; this._bas('Dart', T, laf); const g = T.getContext('2d'), M = 230, HAL = [[200, '#1b1d1c'], [172, '#e8d9b4'], [140, '#1b1d1c'], [108, '#e8d9b4'], [74, '#3f7a4a'], [42, '#c9382e'], [16, '#ffd24a']], P = [[16, 50], [42, 25], [74, 18], [108, 12], [140, 8], [172, 5], [200, 2]];
    const yer = () => [M + Math.sin(S.t * 1.7) * 92 + Math.sin(S.t * 3.9) * 26, M + Math.cos(S.t * 1.25) * 92 + Math.sin(S.t * 4.7) * 22];
    this.kare = (dt) => { S.t += dt * (1 + S.ok.length * 0.12); g.clearRect(0, 0, 460, 460); for (const [r, c] of HAL) { g.beginPath(); g.arc(M, M, r, 0, 7); g.fillStyle = c; g.fill(); } g.strokeStyle = 'rgba(200,200,190,.35)'; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10 + 0.157; g.beginPath(); g.moveTo(M + Math.cos(a) * 42, M + Math.sin(a) * 42); g.lineTo(M + Math.cos(a) * 200, M + Math.sin(a) * 200); g.stroke(); } for (const [x, y] of S.ok) { g.fillStyle = '#d9d6cb'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#c9382e'; g.fillRect(x - 1.5, y - 22, 3, 20); g.fillRect(x - 6, y - 28, 12, 8); } if (S.ok.length < 5) { const [x, y] = yer(); g.strokeStyle = '#f4f6ef'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 13, 0, 7); g.moveTo(x - 20, y); g.lineTo(x + 20, y); g.moveTo(x, y - 20); g.lineTo(x, y + 20); g.stroke(); g.lineWidth = 1; } };
    T.addEventListener('pointerdown', () => { if (S.ok.length >= 5) { this._dart(); return; } const [x, y] = yer(), u = Math.hypot(x - M, y - M), p = P.find(([r]) => u <= r)?.[1] ?? 0; S.ok.push([x, y]); S.top += p; ses.isabet?.('ahsap'); laf.textContent = S.ok.length < 5 ? `${p} puan. Toplam ${S.top}.` : `Toplam ${S.top}. ${S.top > 120 ? 'Kantinde bir hafta bunu konuşurlar.' : S.top > 60 ? 'Fena değil komutanım.' : 'Duvar da puan sayılsaydı iyiydi.'} Tıkla, bir daha at.`; if (S.ok.length === 5) this._vakit(15); });
  }

  _torba() {
    const laf = el('p', { metin: 'Otuz saniye. Ne kadar hızlı vurursan.' }), say = el('b', { metin: '0' }), sur = el('u'), b = el('button', { type: 'button', class: 'so-torba', metin: 'VUR' }), S = { n: 0, t: 30, ac: 0, h: 0, bas: false }; b.style.setProperty('--a', '0deg'); this._bas('Kum torbası', el('div', { class: 'so-puan' }, say, el('i', {}, sur)), b, laf);
    const vur = () => { if (S.t <= 0) { this._torba(); return; } S.bas = true; S.n++; S.h += 260 * (Math.random() < 0.5 ? -1 : 1); say.textContent = S.n; ses.savur?.('yumruk'); ses.isabet?.('kumas'); }; b.addEventListener('pointerdown', vur);
    this.kare = (dt) => { S.h += (-S.ac * 34 - S.h * 2.6) * dt; S.ac += S.h * dt; b.style.setProperty('--a', kistir(S.ac, -38, 38) + 'deg'); if (!S.bas || S.t <= 0) return; S.t -= dt; sur.style.width = Math.max(0, S.t / 30 * 100) + '%'; if (S.t <= 0) { laf.textContent = `${S.n} yumruk. ${S.n > 150 ? 'Torbaya acıdık.' : S.n > 80 ? 'Kollar yandı ama iyi geldi.' : 'Isınma sayılır.'} Bir daha vurursan yeniden başlar.`; this.c.oyuncu.sakinlikVer?.(0.5); this._vakit(10); } };
  }

  _resim() {
    const T = el('canvas', { width: 620, height: 400 }), g = T.getContext('2d'), S = { r: '#c9382e', b: 7, c: false, n: 0 }; g.fillStyle = '#f6f1e2'; g.fillRect(0, 0, 620, 400); g.lineCap = g.lineJoin = 'round'; const renk = el('div', { class: 'so-renk' }, ...['#c9382e', '#e0b53a', '#3f8a4a', '#3a5fa8', '#8a4aa0', '#2a2723', '#f6f1e2'].map((r) => el('button', { type: 'button', 'aria-label': 'Boya', stil: { background: r }, onClick: () => { S.r = r; S.b = r === '#f6f1e2' ? 22 : 7; } }))), y = (e) => { const r = T.getBoundingClientRect(); return [(e.clientX - r.left) * 620 / r.width, (e.clientY - r.top) * 400 / r.height]; }; this._bas('Çocuklarla resim', T, renk, el('button', { type: 'button', class: 'so-yine', metin: 'Duvara as', onClick: () => { if (S.n < 12) { ses.arayuz('hata'); return; } this.c.hud.bildirim('RESİM DUVARDA', rastgeleSec(['Elif "kediyi unutmuşsunuz" dedi.', 'Bir çocuk "bu tank mı at mı" diye sordu.', 'Öğretmen Zehra beş verdi, artısı da var.']), 'basari', 5000, 'resim'); this.c.devlet.etki({ halk: 2 }); this._vakit(25); this.kapat(); } }));
    T.addEventListener('pointerdown', (e) => { S.c = true; S.p = y(e); }); T.addEventListener('pointerup', () => { S.c = false; }); T.addEventListener('pointerleave', () => { S.c = false; }); T.addEventListener('pointermove', (e) => { if (!S.c) return; const p = y(e); g.strokeStyle = S.r; g.lineWidth = S.b; g.beginPath(); g.moveTo(...S.p); g.lineTo(...p); g.stroke(); S.p = p; S.n++; });
  }
}
