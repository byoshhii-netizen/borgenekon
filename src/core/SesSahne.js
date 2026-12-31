/* ============================================================
   SesSahne.js — MÜZİKLER, ÖLÜM VE BAYGINLIK SESLERİ

   Müzikler klasördeki dosyalardan AKITILIR (belleğe açılmaz):
     mainmüzik.mp3      ana menü, alttan alttan
     müziknükleer.mp3   serpinti sürerken; kısık, boğuk, yeri
                        belli olmayan bir yerden
   Dosya yoksa sessiz kalınır. Her müziğin kendi anahtarı ayarda
   durur (Ses > Müzikler).

   Ölüm: darbe, kesilen nefes, uzaklaşan dünya, kulak çınlaması,
   yavaşlayan kalp. Hepsi tek çıkıştan, duyma kapandıkça süzülür.
   ============================================================ */
import { SesMotoru, ses } from './Audio.js';
import { ayarlar } from './Settings.js';
import { rastgele, isaretliRastgele } from './Utils.js';

const adlar = (...K) => K.flatMap((k) => [k + '.mp3', k + '.MP3', 'ses/' + k + '.mp3', 'ses/' + k + '.MP3']);
const PARCA = {
  menu: { ayar: 'menuMuzigi', ses: 0.55, dosya: adlar('mainmüzik', 'mainmuzik', 'mainmu\u0308zik') },
  nukleer: { ayar: 'nukleerMuzigi', ses: 1.75, dosya: adlar('müziknükleer', 'muziknukleer', 'mu\u0308ziknu\u0308kleer') },
  /* bunların oyunla gelen parçası yoktur; yönetici koyarsa çalar */ saha: { ayar: 'menuMuzigi', ses: 0.4, dosya: [] }, baskin: { ayar: 'menuMuzigi', ses: 0.5, dosya: [] }, esir: { ayar: 'menuMuzigi', ses: 0.5, dosya: [] }, ihanet: { ayar: 'menuMuzigi', ses: 0.55, dosya: [] }
};
const P = SesMotoru.prototype;
/** Yönetici panelinden konan parçalar: { menu: { s: düzey, k: kapalı, v: sürüm } } */
let YON = {}, yonHazir = false;
Promise.race([fetch('cevrimici/muzik', { cache: 'no-store' }).then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : {})).then((o) => { YON = o && typeof o === 'object' ? o : {}; }).catch(() => { YON = {}; }), new Promise((r) => { setTimeout(r, 4000); })]).then(() => { yonHazir = true; ses.parcalariTazele(); });
const yonSes = (ad) => { const y = YON[ad]; return y ? (y.k ? 0 : Math.max(0, Math.min(3, Number(y.s) || 0))) : 1; };

/* ---------------- akıtılan müzik ---------------- */
P._parca = function (ad) {
  this._parcalar ??= {}; let q = this._parcalar[ad]; if (q) return q; const T = PARCA[ad], c = this.ctx, e = new Audio(); q = this._parcalar[ad] = { ad, T, e, i: 0, yok: false, hedef: 0 };
  e.preload = 'auto'; e.crossOrigin = 'anonymous'; const src = c.createMediaElementSource(e), g = q.g = c.createGain(); g.gain.value = 0;
  if (ad === 'nukleer') {
    /* uzak: tizi yok, uzun karanlık yankı, iki yana ayrı ayrı gezinen iki kopya */
    const al = q.al = c.createBiquadFilter(), yk = c.createBiquadFilter(), ya = c.createConvolver(), kuru = c.createGain(), islak = c.createGain(); al.type = 'lowpass'; al.frequency.value = 1500; al.Q.value = 0.3; yk.type = 'highpass'; yk.frequency.value = 60; ya.buffer = this._karanlikYanki(6.5); kuru.gain.value = 0.42; islak.gain.value = 1.15;
    src.connect(al); al.connect(yk); yk.connect(ya); ya.connect(islak); islak.connect(g);
    for (const [d, f, y] of [[0.0, 0.031, 1], [0.043, 0.023, -1]]) { const ge = c.createDelay(0.2), pa = c.createStereoPanner(), lf = c.createOscillator(), lg = c.createGain(); ge.delayTime.value = d; lf.frequency.value = f; lg.gain.value = 0.85 * y; lf.connect(lg); lg.connect(pa.pan); lf.start(); yk.connect(ge); ge.connect(pa); pa.connect(kuru); }
    kuru.connect(g); /* soluk alır gibi yükselip alçalır */ const lf = c.createOscillator(), lg = c.createGain(), so = c.createGain(); so.gain.value = 0.8; lf.frequency.value = 0.05; lg.gain.value = 0.2; lf.connect(lg); lg.connect(so.gain); lf.start(); g.connect(so); const sk = c.createDynamicsCompressor(); sk.threshold.value = -9; sk.ratio.value = 8; sk.knee.value = 12; so.connect(sk); sk.connect(this.kanallar.muzik);
  } else { src.connect(g); g.connect(this.kanallar.muzik); }
  /* sunucu elindeki dosyaları söylüyorsa olmayanı hiç istemez */ const var_ = globalThis.__BORGENEKON_KOK_MUZIK, sade = (a) => a.normalize('NFC').toLocaleLowerCase('tr-TR'); if (Array.isArray(var_)) { const K = new Set(T.dosya.map(sade)); q.L = var_.filter((a) => K.has(sade(a))); } else q.L = T.dosya; if (YON[ad]?.v) q.L = [`cevrimici/muzik/${ad}?v=${YON[ad].v}`, ...q.L];
  const dene = () => { if (q.i >= q.L.length) { q.yok = true; return; } e.src = encodeURI(q.L[q.i]); e.load(); };
  e.addEventListener('error', () => { if (q.oldu) return; q.i++; dene(); if (q.hedef > 0 && !q.yok) q.cal(); }); e.addEventListener('canplay', () => { q.oldu = true; });
  /* bitince baştan: aralıklı okuma vermeyen sunucuda da döner */ e.addEventListener('ended', () => { if (!(q.hedef > 0)) return; try { e.currentTime = 0; } catch { /* sarılamadı */ } e.play().catch(() => { e.load(); e.play().catch(() => {}); }); });
  q.cal = () => { e.play().catch(() => {}); }; dene(); return q;
};
/** Bir müziği istenen düzeye getirir (0 susturur). Ayarı kapalıysa hiç çalmaz. */
P.parcaCal = function (ad, duzey = 1, sure = 4) {
  (this._istek ??= {})[ad] = [duzey, sure]; if (!this.hazir || !yonHazir) return; const T = PARCA[ad], h = ayarlar.al(T.ayar) === false ? 0 : duzey * T.ses * yonSes(ad); if (!(h > 0) && !this._parcalar?.[ad]) return;
  const q = this._parca(ad); if (q.yok || Math.abs(q.hedef - h) < 0.004) return; const once = q.hedef; q.hedef = h; const t = this.ctx.currentTime, G = q.g.gain; G.cancelScheduledValues(t); G.setValueAtTime(G.value, t); G.linearRampToValueAtTime(h, t + sure);
  if (h > 0 && (!(once > 0) || q.e.paused)) { clearTimeout(q.dur); q.cal(); } if (!(h > 0)) { clearTimeout(q.dur); q.dur = setTimeout(() => { if (!(q.hedef > 0)) q.e.pause(); }, sure * 1000 + 200); }
};
P.parcaVarMi = function (ad) { return !!this._parcalar?.[ad]?.oldu; };
/** Ayar değişince çalmakta olanı günceller. */
P.parcalariTazele = function () { for (const [ad, [d]] of Object.entries(this._istek ?? {})) this.parcaCal(ad, d, 0.8); };
P._karanlikYanki = function (sn) {
  const sr = this.ctx.sampleRate, n = Math.floor(sr * sn), b = this.ctx.createBuffer(2, n, sr); for (let k = 0; k < 2; k++) { const v = b.getChannelData(k); let a = 0, d = 0; for (let i = 0; i < n; i++) { const t = i / n, y = 0.24 * (1 - t) + 0.03; a += ((Math.random() * 2 - 1) - a) * y; d += (a - d) * 0.35; v[i] = d * (1 - t) ** 2.2 * Math.min(1, i / (sr * 0.09)); } let e = 0; for (let i = 0; i < n; i++) e += v[i] * v[i]; const s = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) v[i] *= s; } return b;
};

/* ---------------- duyma ---------------- */
/** Efekt kanalını süzer: 0 açık duyma, 1 su altı. */
P.boguk = function (k, sure = 1) {
  if (!this.hazir) return; const c = this.ctx, t = c.currentTime; if (!this._bog) { const f = this._bog = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.4; const e = this.kanallar.efekt; e.disconnect(); e.connect(f); f.connect(this.kompresor); }
  const F = this._bog.frequency; F.cancelScheduledValues(t); F.setValueAtTime(Math.max(60, F.value), t); F.exponentialRampToValueAtTime(20000 * 0.009 ** Math.min(1, k), t + sure);
};
P._sahneCikis = function () { if (!this._sc) { const g = this._sc = this.ctx.createGain(); g.connect(this.kompresor); const y = this._scY = this.ctx.createGain(); y.gain.value = 0.5; y.connect(g); const k = this.ctx.createConvolver(); k.buffer = this._karanlikYanki(3.6); this._scK = k; k.connect(y); } this._sc.gain.value = ayarlar.sesSeviyesi('efekt'); return this._sc; };
P._ton = function (f0, f1, g, bas, sure, { tur = 'sine', yanki = 0, gir = 0.01 } = {}) { const c = this.ctx, o = c.createOscillator(), k = c.createGain(), cik = this._sahneCikis(); o.type = tur; o.frequency.setValueAtTime(f0, bas); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), bas + sure); k.gain.setValueAtTime(0.0001, bas); k.gain.exponentialRampToValueAtTime(g, bas + gir); k.gain.exponentialRampToValueAtTime(0.0001, bas + sure); o.connect(k); k.connect(cik); if (yanki) { const y = c.createGain(); y.gain.value = yanki; k.connect(y); y.connect(this._scK); } o.start(bas); o.stop(bas + sure + 0.05); };
P._hisirti = function (g, bas, sure, f0, f1, { q = 1, tur = 'bandpass', gir = 0.05, yanki = 0 } = {}) { const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), k = c.createGain(), cik = this._sahneCikis(); n.buffer = this._gurultuTamponu; n.loop = true; f.type = tur; f.Q.value = q; f.frequency.setValueAtTime(f0, bas); f.frequency.exponentialRampToValueAtTime(f1, bas + sure); k.gain.setValueAtTime(0.0001, bas); k.gain.exponentialRampToValueAtTime(g, bas + gir); k.gain.exponentialRampToValueAtTime(0.0001, bas + sure); n.connect(f); f.connect(k); k.connect(cik); if (yanki) { const y = c.createGain(); y.gain.value = yanki; k.connect(y); y.connect(this._scK); } n.start(bas, Math.random()); n.stop(bas + sure + 0.05); };
/** Çift vuruşlu kalp. aralik giderek açılır. */
P.kalp = function (n = 8, bas = 0.3, aralik = 0.72, ac = 1.13, g = 0.6) { if (!this.hazir) return; let t = this.ctx.currentTime + bas; for (let i = 0; i < n; i++) { const s = g * (1 - i / (n + 1)) ** 0.8; this._ton(68, 36, s, t, 0.2, { gir: 0.012 }); this._ton(54, 30, s * 0.7, t + 0.24, 0.24, { gir: 0.014 }); this._hisirti(s * 0.16, t, 0.09, 180, 70, { tur: 'lowpass', gir: 0.01 }); t += aralik; aralik *= ac; } };
/** Nefes: alis tizleşir, veris tokalaşır. */
P.nefes = function (bas = 0, g = 0.16, titrek = false) { if (!this.hazir) return; const t = this.ctx.currentTime + bas; for (const [k, a, b] of [[0, 520, 1500], [0.03, 1500, 2700]]) this._hisirti(g * (k ? 0.45 : 1), t + k, titrek ? 0.5 : 0.62, a, b, { q: 2.6, gir: 0.28 }); if (titrek) for (let i = 0; i < 3; i++) this._hisirti(g * 0.7, t + 0.62 + i * 0.17, 0.14, 1100 - i * 150, 620, { q: 2, gir: 0.05 }); else this._hisirti(g * 0.9, t + 0.75, 0.95, 1150, 420, { q: 1.8, gir: 0.16 }); };
P.cinlama = function (sure = 5, g = 0.05) { if (!this.hazir) return; const t = this.ctx.currentTime; for (const f of [3560, 3574, 5210]) this._ton(f, f * 0.992, g * (f > 5000 ? 0.3 : 0.6), t, sure, { gir: 0.02 }); };

/** Ölüm. tur: mermi | patlama | dusme | radyasyon | nukleer ... */
P.sehadet = function (tur = 'mermi') {
  if (!this.hazir) return; this.sirenDurdur?.(); const t = this.ctx.currentTime, sert = tur === 'patlama' || tur === 'nukleer' || tur === 'kaza' || tur === 'gocuk';
  /* darbe */ this._ton(sert ? 110 : 150, 30, sert ? 1.0 : 0.75, t, sert ? 1.1 : 0.42, { gir: 0.004, yanki: 0.5 }); this._hisirti(sert ? 0.7 : 0.42, t, sert ? 0.7 : 0.16, sert ? 900 : 1900, 120, { tur: 'lowpass', gir: 0.004, yanki: 0.35 }); if (!sert) this._hisirti(0.3, t + 0.005, 0.06, 3200, 1400, { q: 0.8, gir: 0.003 });
  if (ayarlar.al('vicdanSesi') === false) return;
  /* kesilen nefes, sonra zorla alınan iki nefes */ this._hisirti(0.24, t + 0.10, 0.26, 700, 1700, { q: 2.4, gir: 0.03 }); this.nefes(1.35, 0.13, true); this.nefes(3.1, 0.085, true);
  this.boguk(0.9, sert ? 0.35 : 2.3); this.cinlama(sert ? 7 : 4.6, sert ? 0.075 : 0.032); this.kalp(9, 0.5, 0.62, 1.17, 0.62);
  /* altta büyüyen karanlık: aralıklı pes ses kümesi */ for (const [f, g, b] of [[36.7, 0.20, 1.2], [55, 0.15, 1.5], [58.3, 0.10, 1.9], [87.3, 0.055, 2.4], [130.8, 0.026, 3.0]]) this._ton(f, f * 0.955, g, t + b, 7.2 - b * 0.5, { gir: 2.2, tur: f < 60 ? 'sine' : 'triangle', yanki: 0.9 });
};
/** Gövde yere çarptı: diz ya da bütün gövde. */
P.yereYigil = function (agir = 1) { if (!this.hazir) return; const t = this.ctx.currentTime; this._ton(96, 34, 0.5 * agir, t, 0.24, { gir: 0.004 }); this._hisirti(0.34 * agir, t, 0.2, 620, 110, { tur: 'lowpass', gir: 0.004 }); this._hisirti(0.10 * agir, t + 0.03, 0.34, 2600, 900, { q: 0.7, gir: 0.03 }); };
/** Sedye: koşan postallar, sallanan branda; göz kapağının ardından. */
P.sedye = function (sn = 4) { if (!this.hazir) return; const t = this.ctx.currentTime; for (let a = 0.2; a < sn; a += 0.36 + isaretliRastgele(0.02)) for (const d of [0, 0.13]) { this._ton(120, 50, 0.13, t + a + d, 0.1, { gir: 0.004, yanki: 0.3 }); this._hisirti(0.05, t + a + d, 0.12, 900, 300, { tur: 'lowpass', gir: 0.006, yanki: 0.3 }); } for (let a = 0.5; a < sn; a += rastgele(0.6, 1)) this._hisirti(0.02, t + a, 0.3, 700, 1200, { q: 5, gir: 0.1 }); };
/** Kendi insanını vurdu. */
P.vicdan = function () { if (!this.hazir || ayarlar.al('vicdanSesi') === false) return; const t = this.ctx.currentTime; this.boguk(0.6, 0.4); this.cinlama(2.6, 0.03); this.kalp(3.2, 0.15, 0.5, 1.04, 0.7); this.nefes(0.5, 0.17, true); this.nefes(2.2, 0.15, true); for (const [f, g] of [[41.2, 0.15], [61.7, 0.09]]) this._ton(f, f * 0.97, g, t + 0.1, 3.4, { gir: 0.8, yanki: 0.8 }); };

const bas = P.baslat; P.baslat = function () { const ilk = !this.ctx; bas.call(this); if (ilk && this.hazir) { ayarlar.dinle('degisti', () => this.parcalariTazele()); ayarlar.dinle('toplu', () => this.parcalariTazele()); this.parcalariTazele(); } };
/* menü müziği: dosyası bizim listeden akar */
const muzik = P.muzik; P.muzik = function (tur) { this.parcaCal('menu', tur === 'menu' ? 1 : 0, tur === 'menu' ? 5 : 2.2); if (tur === 'menu') tur = null; muzik.call(this, tur); };

/* ---------------- koruyucu giysi ve maske (modes/Koruyucu.js) ---------------- */
/** Maske takılıyken dışarısı biraz boğuk gelir. */
P.maske = function (acik) { if (this._mk === acik || !this.hazir) { this._mk = acik; return; } this._mk = acik; this.boguk(acik ? 0.34 : 0, 0.5); };
/** Lastik gıcırtısı, sonra iki kayış tokası. */
P.maskeTak = function (tak) { if (!this.hazir) return; const t = this.ctx.currentTime; if (tak) { this._hisirti(0.20, t, 0.34, 420, 1500, { q: 5, gir: 0.12 }); this._ton(210, 330, 0.035, t + 0.12, 0.22, { tur: 'sawtooth', gir: 0.06 }); } for (const [s, f] of tak ? [[0.62, 2600], [0.82, 2200]] : [[0.02, 1900], [0.14, 1500]]) { this._hisirti(0.30, t + s, 0.05, f, f * 0.5, { q: 3, gir: 0.004 }); this._ton(f * 0.5, f * 0.3, 0.05, t + s, 0.05, { tur: 'square', gir: 0.003 }); } if (!tak) this._hisirti(0.16, t + 0.12, 0.42, 1300, 380, { q: 4, gir: 0.08 }); };
/** Kauçuk hışırtısı ve uzun fermuar. */
P.giyin = function (giy) { if (!this.hazir) return; const t = this.ctx.currentTime; for (let i = 0; i < 5; i++) this._hisirti(0.13 + (i % 2) * 0.05, t + 0.15 + i * 0.24, 0.26, 700 + (i % 3) * 420, 1900 - i * 160, { q: 0.9, gir: 0.09 }); const z = t + (giy ? 1.35 : 0.1); for (let i = 0; i < 34; i++) this._hisirti(0.085, z + i * 0.017, 0.016, 2400 + i * (giy ? 42 : -26), 1900 + i * (giy ? 42 : -26), { q: 2.4, gir: 0.003 }); if (giy) this._hisirti(0.22, t + 2.05, 0.16, 900, 2600, { q: 1.6, gir: 0.02 }); };
/** Maskenin içinden bir soluk: valf, dar ıslıklı alış, boğuk veriş. T: soluk aralığı (sn) */
P.maskeNefes = function (T = 4, g = 0.6) { if (!this.hazir) return; const t = this.ctx.currentTime, a = T * 0.36, v = T * 0.42, b = t + T * 0.47; this._hisirti(0.10 * g, t, a, 900, 1750, { q: 3.2, gir: a * 0.42 }); this._hisirti(0.045 * g, t, a, 2700, 3900, { q: 6, gir: a * 0.5 }); this._hisirti(0.10 * g, b - 0.03, 0.035, 1700, 700, { q: 2, gir: 0.003 }); this._hisirti(0.17 * g, b, v, 620, 300, { q: 1.5, gir: v * 0.22 }); this._hisirti(0.05 * g, b, v * 0.8, 1500, 900, { q: 1.2, gir: v * 0.2 }); };
