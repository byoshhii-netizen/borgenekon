/* ============================================================
   SesBankasi.js — GERÇEK SES KAYITLARI

   Sesler tek dosyadadır (assets/ses/banka.mp3), yerleri
   banka.json'da yazar. Silah atışı, adım, kapı ve metal sesleri
   gerçek kayıtlardan; patlama, motor ve pervane, kayıtla fizik
   katmanlarının birleşiminden hazırlanmıştır (kaynaklar OKU-BENI'de).

   Banka inene kadar, ya da inemezse, Audio.js'in kendi ürettiği
   sesler çalar: her yöntemin eski hâli yedek olarak durur.

   Bir atış = kuru patlama + ortamın cevabı. Açıkta vadiden dönen
   yankı, içeride duvarların kısa çınlaması ayrı çalınır; uzaktaki
   atışın çatlaması gider, gümbürtüsü kalır ve ses hızıyla gecikir.
   ============================================================ */
import { ayarlar } from './Settings.js';
import { rastgele, kistir } from './Utils.js';

const SES_HIZI = 343, EN_COK = 30;
/** silah anahtarı → [kayıt takımı, kaç çeşit, güç, perde] */
const SILAH = {
  m416: ['tufek', 3, 0.9, 1], mpt76: ['agir', 3, 0.95, 1.04], sar109t: ['smg', 3, 0.8, 1], akm: ['agir', 3, 0.95, 0.97], m24: ['keskin', 2, 0.95, 1.12], pompali: ['pompali', 2, 1, 1], mp5: ['smg', 3, 0.78, 0.95], vektor: ['smg', 3, 0.8, 1.08],
  scarH: ['agir', 3, 1, 0.94], g3a7: ['agir', 3, 1, 1], aug: ['tufek', 3, 0.9, 1.06], vk9: ['tufek', 3, 0.95, 1.02], vks: ['agir', 3, 1.05, 0.92], kasdrg: ['agir', 3, 1.05, 0.90], vk60: ['makineli', 2, 1.06, 0.92], vk3: ['smg', 3, 0.85, 0.9], kasr: ['makineli', 2, 1.0, 0.98], m249: ['makineli', 2, 0.92, 1.05], pkm: ['makineli', 2, 1.08, 0.9], akkor: ['keskin', 2, 1.25, 0.78], barrett: ['keskin', 2, 1.15, 0.9], knt76: ['keskin', 2, 0.95, 1.2], magnum: ['pompali', 2, 0.9, 1.18], glock19: ['tabanca', 3, 0.85, 1],
  revolver: ['agir', 3, 1.05, 1.16], tufek: ['tufek', 3, 0.9, 1], tabanca: ['tabanca', 3, 0.85, 1], makineli: ['makineli', 2, 0.92, 1], agir: ['agir', 3, 0.95, 1], keskin: ['keskin', 2, 1, 1]
};
const AGIR = /agir|keskin|pompali|makineli/;

class SesBankasi {
  constructor(m) { this.m = m; this.hazir = false; this.acik = 0; this.son = {}; }
  async yukle() {
    if (this._basladi) return; this._basladi = true; const c = this.m.ctx;
    try {
      const [y, h] = await Promise.all([fetch('assets/ses/banka.json').then((r) => { if (!r.ok) throw 0; return r.json(); }), fetch('assets/ses/banka.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })]);
      const b = this.tampon = await c.decodeAudioData(h), v = b.getChannelData(0);
      /* tarayıcılar mp3'ün başındaki boşluğu farklı keser: işaret tıkının yeri ölçülür */
      let en = 0, yer = 0; const n = Math.floor(0.16 * b.sampleRate); for (let i = 0; i < n; i++) { const a = Math.abs(v[i]); if (a > en) { en = a; yer = i; } } for (let i = 0; i < n; i++) if (Math.abs(v[i]) > en * 0.5) { yer = i; break; } this.kay = yer / b.sampleRate - y.isaret; this.yer = y.ses;
      /* yankılar iki kulağa ayrı: geniş, sahnenin içinde */
      this.ikili = {}; for (const ad of ['kuyruk_acik', 'kuyruk_ic']) { const [t0, s] = this.yer[ad + '_l'], [t1] = this.yer[ad + '_r'], k = Math.floor(s * b.sampleRate), q = c.createBuffer(2, k, b.sampleRate); for (const [i, t] of [[0, t0], [1, t1]]) { const a = Math.floor((t + this.kay) * b.sampleRate); q.copyToChannel(v.subarray(a, a + k), i); } this.ikili[ad] = q; }
      this.hazir = true;
    } catch { /* banka yok: sentez sesler sürer */ }
  }
  _uzak(k) { const d = this.m._dinleyiciKonum; return k && d ? Math.hypot(k.x - d.x, k.y - d.y, k.z - d.z) : 0; }

  /** Tek seferlik ses. guc 1 = kaydın kendi düzeyi. */
  cal(ad, { konum = null, guc = 1, hiz = 1, gecikme = 0, kanal = 'efekt', ref = 6, sus = 0, yakin = 0, oncelik = 1, sure = 0 } = {}) {
    const Y = this.yer[ad]; if (!Y) return null; const m = this.m, c = m.ctx; if (c.state !== 'running' || (this.acik >= EN_COK && oncelik < 2) || this.acik > EN_COK + 14) return null; const u = this._uzak(konum), k = c.createBufferSource(), g = c.createGain(); k.buffer = this.tampon; k.playbackRate.value = hiz; g.gain.value = guc; k.connect(g); let son = g;
    const pr = konum && u > yakin ? m._akustikProfili(konum) : null, lp = Math.min(sus || 2e4, pr?.etkin ? pr.frekans : 2e4); if (lp < 18000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = lp; son.connect(f); son = f; } if (pr && pr.kazanc < 1) g.gain.value = guc * pr.kazanc * 1.5;
    if (konum && u > yakin) { const p = m._konum(konum); p.refDistance = ref; if (u > 38) p.panningModel = 'equalpower'; son.connect(p); son = p; } son.connect(m.kanallar[kanal] ?? m.kanallar.efekt); this.acik++; k.onended = () => { this.acik--; try { son.disconnect(); } catch {} }; k.start(c.currentTime + gecikme, Y[0] + this.kay, sure || Y[1]); return k;
  }
  /** Göğse vuran alt ses: kayıtların taşıyamadığı bastır. */
  _alt(konum, f0, f1, guc, sure, gec = 0, ref = 10) { const m = this.m, c = m.ctx; if (c.state !== 'running' || this.acik > EN_COK) return; const t = c.currentTime + gec, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sure * 0.7); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, guc), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + sure); o.connect(g); let son = g; if (konum && this._uzak(konum) > 3) { const p = m._konum(konum); p.panningModel = 'equalpower'; p.refDistance = ref; g.connect(p); son = p; } son.connect(m.kanallar.efekt); o.onended = () => { try { son.disconnect(); } catch {} }; o.start(t); o.stop(t + sure + 0.03); }
  /** Kısa gürültü vuruşu: mermi çatlaması, moloz, basınçlı gaz. */
  _hs(konum, tip, f, q, guc, sure, gec = 0, ref = 8, sal = 0.002) { const m = this.m, c = m.ctx; if (c.state !== 'running' || this.acik > EN_COK) return; const t = c.currentTime + gec, n = m._gurultuKaynak(1), F = c.createBiquadFilter(), g = c.createGain(); F.type = tip; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, guc), t + sal); g.gain.exponentialRampToValueAtTime(0.0004, t + sure); n.connect(F); F.connect(g); let son = g; if (konum && this._uzak(konum) > 1.5) { const p = m._konum(konum); p.panningModel = 'equalpower'; p.refDistance = ref; g.connect(p); son = p; } son.connect(m.kanallar.efekt); n.onended = () => { try { son.disconnect(); } catch {} }; n.start(t); n.stop(t + sure + 0.05); }
  /** Yamaçlardan dönen yankılar: açıkta iki üç kez, gittikçe tokalaşarak. */
  _yansi(konum, ad, n, guc, hiz) { const t = this.m.ctx.currentTime; if (this.m._dinleyiciKapali || t - (this._yt ?? -9) < 0.42) return; this._yt = t; const d = this.m._dinleyiciKonum; if (!d) return; for (const [g, k, s, a] of [[0.34, 0.20, 1500, 0.9], [0.62, 0.13, 950, -1.3], [1.05, 0.08, 600, 2.4]]) { const y = Math.random() * 0.5 + a; this.sec(ad, n, { konum: { x: d.x + Math.sin(y) * 30, y: d.y + 4, z: d.z + Math.cos(y) * 30 }, guc: guc * k, hiz: hiz * rastgele(0.90, 0.97), sus: s, gecikme: g * rastgele(0.92, 1.1), ref: 30 }); } }
  sec(ad, n, sec) { let i = 1 + (Math.random() * n | 0); if (n > 1 && this.son[ad] === i) i = i % n + 1; this.son[ad] = i; return this.cal(ad + i, sec); }
  _kuyruk(guc, hiz = 1) { const m = this.m, c = m.ctx, t = c.currentTime; if (!ayarlar.al('silahYankisi') || t - (this._kt ?? -9) < 0.085) return; this._kt = t; const k = c.createBufferSource(), g = c.createGain(); k.buffer = this.ikili[m._dinleyiciKapali ? 'kuyruk_ic' : 'kuyruk_acik']; k.playbackRate.value = hiz * rastgele(0.96, 1.05); g.gain.value = guc; k.connect(g); g.connect(m.kanallar.efekt); k.onended = () => g.disconnect(); k.start(t); this._kk?.g.gain.setTargetAtTime(this._kk.v * 0.45, t, 0.05); this._kk = { g, v: guc }; }

  /** Süren ses. Dönen: ayarla({konum, guc, hiz, sus}), dur(). */
  dongu(ad, { konum = null, guc = 0, hiz = 1, ref = 10, kanal = 'efekt', sus = 0, azal = 1 } = {}) {
    const m = this.m, c = m.ctx, [t0, s, l] = this.yer[ad], k = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); k.buffer = this.tampon; k.loop = !!l; k.loopStart = t0 + this.kay; k.loopEnd = t0 + this.kay + s; k.playbackRate.value = hiz; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = sus || 2e4; f.Q.value = 0.4; k.connect(f); f.connect(g); let p = null; if (konum) { p = m._konum(konum); p.panningModel = 'equalpower'; p.refDistance = ref; p.rolloffFactor = azal; g.connect(p); p.connect(m.kanallar[kanal]); } else g.connect(m.kanallar[kanal]); k.start(c.currentTime, t0 + this.kay + Math.random() * s * 0.9); let bitti = false, ak = 0;
    const D = { ayarla: ({ konum: q, guc: v, hiz: h, sus: z }, sn = 0.15) => { if (bitti) return; const t = c.currentTime; if (q && p) { p.positionX ? (p.positionX.value = q.x, p.positionY.value = q.y, p.positionZ.value = q.z) : p.setPosition(q.x, q.y, q.z); if (t - ak > 0.12) { ak = t; D._pr = m._akustikProfili(q); } } if (v !== undefined) D._v = v; g.gain.setTargetAtTime((D._v ?? 0) * (D._pr && D._pr.kazanc < 1 ? 0.4 : 1), t, sn); if (h) k.playbackRate.setTargetAtTime(h, t, sn); if (z) D._z = z; f.frequency.setTargetAtTime(Math.min(D._z ?? 2e4, D._pr?.etkin ? D._pr.frekans : 2e4), t, sn); }, dur: (sn = 0.5) => { if (bitti) return; bitti = true; const t = c.currentTime; g.gain.setTargetAtTime(0, t, sn / 3); k.stop(t + sn * 1.6); k.onended = () => { try { (p ?? g).disconnect(); } catch {} }; } }; if (guc) D.ayarla({ guc }); return D;
  }

  /* ---------------- oyunun çağırdıkları ---------------- */
  atis(tur = 'tufek', konum = null, sustur = false) {
    if (tur === 'roket' || tur === 'rpg7' || tur === 'sapan') { this.cal('roketat', { konum, guc: 0.9, hiz: rastgele(0.94, 1.06), ref: 12, yakin: 1.5, oncelik: 2 }); return; } const [ad, n, guc, perde] = SILAH[tur] ?? SILAH.tufek, u = this._uzak(konum), h = perde * rastgele(0.975, 1.03);
    if (sustur) { this.sec(ad, n, { konum, guc: guc * 0.34, hiz: h * 1.12, sus: 1500, yakin: 1.5, sure: 0.16, oncelik: 2 }); this.cal('kuru', { konum, guc: 0.55, hiz: 0.9, yakin: 1.5 }); return; }
    /* ses hızını aşan mermi önce çatlar, namlunun gümbürtüsü ardından gelir */ if (u > 38 && u < 420 && ad !== 'tabanca' && Math.random() < 0.6) { this._hs(konum, 'highpass', 2600, 0.7, 0.30 * guc * kistir(1.25 - u / 420, 0.2, 1), 0.05, u / 860, 60); this._hs(konum, 'bandpass', 900, 0.8, 0.12 * guc, 0.09, u / 860 + 0.004, 60); }
    if (u > 95) { this.sec(AGIR.test(ad) ? 'uzak_agir' : 'uzak_tufek', 2, { konum, guc: guc * 1.15, hiz: h, ref: 26, gecikme: Math.min(1.4, u / SES_HIZI) }); return; }
    this.sec(ad, n, { konum, guc, hiz: h, ref: 9, yakin: 2.5, gecikme: u > 20 ? u / SES_HIZI : 0, oncelik: u < 3 ? 3 : 1 }); if (u < 3) { const a = AGIR.test(ad); this._kuyruk(0.5 * guc, a ? 0.9 : 1); this._alt(null, a ? 150 : 175, a ? 42 : 58, (a ? 0.42 : 0.26) * guc, a ? 0.17 : 0.11); this._hs(null, 'highpass', 5200, 0.6, 0.07 * guc, 0.022); this.cal('kuru', { guc: 0.13, hiz: rastgele(1.2, 1.5), gecikme: 0.028, oncelik: 0 }); this._yansi(null, a ? 'uzak_agir' : 'uzak_tufek', 2, guc * 1.25, h); } else if (u < 45) this._kuyruk(0.2 * guc * (1 - u / 60));
  }
  top(konum) { const u = this._uzak(konum); this.sec('top', 2, { konum, guc: 1.1, hiz: rastgele(0.95, 1.05), ref: 22, yakin: 9, sus: u > 160 ? 900 : 0, gecikme: u > 25 ? Math.min(1.5, u / SES_HIZI) : 0, oncelik: 3 }); const gc = u > 25 ? Math.min(1.5, u / SES_HIZI) : 0; this._alt(konum, 95, 26, u < 12 ? 0.75 : 0.55, 0.55, gc, 26); if (u < 90) this._yansi(konum, 'patlama_uzak', 2, 1.3, 1.1); if (u < 60) this._kuyruk(0.55, 0.72); }
  patlama(konum = null, b = 1, zemin = 'toprak') {
    { const u = this._uzak(konum), k = kistir(1.2 - u / 260, 0, 1); if (k > 0) { /* basınç dalgası, toprağın yağışı, sacın iniltisi */ this._alt(konum, 78, 21, 0.85 * k * Math.min(1.2, b), 0.9 + b * 0.5, 0, 20 + b * 12); if (u < 120) { this._hs(konum, 'highpass', 3000, 0.5, 0.22 * k, 0.07, 0, 16); this._hs(konum, 'lowpass', 420, 0.5, 0.42 * k, 1.5 + b * 0.8, 0.05, 18, 0.12); const n = Math.round(kistir(9 * k * b, 3, 13)); for (let i = 0; i < n; i++) this.sec(zemin === 'metal' && i % 2 ? 'isb_metal' : 'isb_toprak', 3, { konum: konum ? { x: konum.x + rastgele(-9, 9), y: konum.y, z: konum.z + rastgele(-9, 9) } : null, guc: rastgele(0.10, 0.30) * k, hiz: rastgele(0.6, 1.1), ref: 7, gecikme: rastgele(0.55, 2.7), oncelik: 0 }); } this._yansi(konum, 'patlama_uzak', 2, 1.1 * Math.min(1.3, b), 0.9); } }
    const u = this._uzak(konum), g = kistir(0.55 + b * 0.32, 0.4, 1.25), h = rastgele(0.94, 1.06) / Math.max(0.8, b ** 0.22), ref = 16 + b * 9; const uz = kistir((u - 70) / 90, 0, 1); if (uz < 1) this.sec('patlama', 3, { konum, guc: g * (1 - uz * 0.7), hiz: h, ref, yakin: 3, oncelik: 3 }); if (uz > 0) this.sec('patlama_uzak', 2, { konum, guc: g * uz * 1.3, hiz: h, ref: ref * 2.6, oncelik: 2 }); if (u < 40) this._kuyruk(0.4 * g, 0.7);
    /* dibinde patlayınca kulak kapanır: gerisi bir an kısılır */ if (u < 16 && b > 0.6) { const e = this.m.kanallar.efekt.gain, t = this.m.ctx.currentTime, v = ayarlar.sesSeviyesi('efekt'); e.cancelScheduledValues(t); e.setValueAtTime(v, t + 0.35); e.linearRampToValueAtTime(v * 0.45, t + 0.7); e.linearRampToValueAtTime(v, t + 2.6); }
  }
  /** Mühimmat tutuşması: basınçlı alevin uğultusu. Dönen işlev durdurur. */
  tutusma(konum) { const d = this.dongu('roket', { konum, ref: 26, azal: 0.9 }); d.ayarla({ guc: 0.95, hiz: 0.62, sus: 5200 }, 0.05); this._alt(konum, 60, 38, 0.35, 1.6, 0, 22); return () => d.dur(0.25); }
  /** Teçhizatın koşarken çıkardığı hışırtı. */
  techizat(g = 1) { this._hs(null, 'bandpass', rastgele(1900, 3300), 0.8, 0.030 * g, rastgele(0.05, 0.09), 0, 2, 0.02); if (Math.random() < 0.35) this._hs(null, 'bandpass', rastgele(5200, 7600), 6, 0.016 * g, 0.03, 0.02, 2); }
  tablet() { this._hs(null, 'bandpass', 1500, 0.8, 0.10, 0.12, 0, 2, 0.03); this.cal('ui_sec', { guc: 0.20, hiz: 1.35, gecikme: 0.26, kanal: 'arayuz', oncelik: 2 }); }
  cokme(konum) { this.cal('cokme', { konum, guc: 1, hiz: rastgele(0.88, 1.05), ref: 20, yakin: 3, oncelik: 2 }); }
  isabet(yuzey = 'toprak', konum = null) { const ad = { toprak: 'toprak', kum: 'toprak', beton: 'beton', tas: 'beton', metal: 'metal', et: 'et', ahsap: 'ahsap', tahta: 'ahsap' }[yuzey] ?? 'toprak', u = this._uzak(konum); if (u > 130) return; this.sec('isb_' + ad, 3, { konum, guc: ad === 'et' ? 0.75 : 0.6, hiz: rastgele(0.9, 1.12), ref: 5 }); if ((ad === 'metal' || ad === 'beton') && u < 45 && Math.random() < 0.16) this.sec('sekme', 3, { konum, guc: 0.4, hiz: rastgele(0.85, 1.2), ref: 7, gecikme: 0.02 }); }
  vizilti(konum = null) { this.sec('vizilti', 3, { konum, guc: 0.75, hiz: rastgele(0.88, 1.15), ref: 4 }); }
  kovanCarpti(konum = null) { if (this._uzak(konum) > 14) return; this.sec('kovan', 4, { konum, guc: 0.28, hiz: rastgele(0.92, 1.1), ref: 2.2 }); }
  sarjor(a, konum = null) { this.cal({ cikar: 'sarjor_cikar', tak: 'sarjor_tak', kurma: 'kurma', sok: 'kurma' }[a] ?? 'sarjor_tak', { konum, guc: 0.62, hiz: rastgele(0.96, 1.05), ref: 3, yakin: 1.5 }); }
  kuruTetik(konum = null) { this.cal('kuru', { konum, guc: 0.6, yakin: 1.5 }); }
  savur(tur = 'bicak', konum = null, kat = 1) { if (tur === 'bicak') this.sec('bicak', 2, { konum, guc: 0.5 * kat, hiz: rastgele(0.95, 1.08), yakin: 1.5 }); else this.cal('yumruk', { konum, guc: 0.6, hiz: rastgele(0.9, 1.1), yakin: 1.5 }); }
  adim(kosuyor = false, konum = null) { const D = this.m._dunya, y = konum && D?.adimYuzeyi?.(konum.x, konum.y, konum.z) || 'toprak'; this.techizat(kosuyor ? 1 : 0.4); this.sec('adim_' + y, 4, { konum: null, guc: (kosuyor ? 0.36 : 0.22) * rastgele(0.85, 1.12), hiz: rastgele(0.93, 1.07) * (kosuyor ? 1.04 : 1) }); }
  kapi(tur = 'ahsap', acilis = true, konum = null) { if (tur === 'mandal') { this.cal('kuru', { konum, guc: 0.4, hiz: 0.8, ref: 3 }); return; } const t = tur === 'demir' ? 'demir' : 'ahsap'; this.cal(tur === 'cam' ? 'kapi_cam' : `kapi_${t}_${acilis ? 'ac' : 'kapa'}`, { konum, guc: tur === 'dolap' ? 0.35 : 0.6, hiz: rastgele(0.96, 1.05) * (tur === 'dolap' ? 1.35 : 1), ref: 4 }); }
  dusenMermi(konum) { this.cal('dusen', { konum, guc: 0.45, hiz: rastgele(0.95, 1.08), ref: 16 }); }
  fuzeKalkis(konum, k = 1) { this.cal('roketat', { konum, guc: 0.8, hiz: 0.8 / Math.max(0.8, k ** 0.3), ref: 40, oncelik: 3 }); this.sec('patlama_uzak', 2, { konum, guc: 0.4 * k, hiz: 0.9, ref: 40, oncelik: 2 }); const d = this.dongu('roket', { konum, ref: 38, hiz: 0.9 / Math.max(0.8, k ** 0.35), azal: 0.9 }); return (p, g = 0.6) => { if (p) d.ayarla({ konum: p, guc: 0.2 + g * 0.6, sus: 1500 + g * 9000 }); else d.dur(0.4); }; }
  /** Art yakıcının yırtılması: çok sayıda dik cepheli basınç dalgası ve altında uğuldayan gövde. Bir kez üretilir. */
  _yirtik() {
    if (this._yrt) return this._yrt; const c = this.m.ctx, sr = Math.min(32000, c.sampleRate), n = Math.round(sr * 3.4), B = c.createBuffer(1, n, sr), d = B.getChannelData(0); let a = 0, b = 0; for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; a += (r - a) * 0.018; b += (r - b) * 0.11; d[i] = a * 5.2 + b * 0.9; }
    /* sarsıntı: gövdeyi titreten yavaş dalgalanma */ for (let i = 0; i < n; i++) { const t = i / n * 6.28318; d[i] *= 0.74 + 0.16 * Math.sin(t * 23) + 0.10 * Math.sin(t * 57 + 1) + 0.08 * Math.sin(t * 131 + 2); }
    for (let q = 0; q < 950; q++) { const i0 = Math.random() * n | 0, g = 0.16 + Math.pow(Math.random(), 5) * 1.5, L = sr * (0.0022 + Math.random() * 0.007) | 0; for (let j = 0; j < L; j++) { const u = j / L; d[(i0 + j) % n] += g * (1 - 2 * u) * (1 - u * u); } }
    for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.25) * 0.7; return (this._yrt = B);
  }
  /** Dinleyiciye göre: yaklaşma perdesi, arkasında mı, uzaklık. */
  _gidis(S, p) { const c = this.m.ctx, t = c.currentTime, D = this.m._dinleyiciKonum; if (!D) return S; if (S.t0) { const dt = t - S.t0; if (dt > 0.045) { const k = Math.min(1, dt * 5); S.vx += ((p.x - S.x) / dt - S.vx) * k; S.vy += ((p.y - S.y) / dt - S.vy) * k; S.vz += ((p.z - S.z) / dt - S.vz) * k; S.x = p.x; S.y = p.y; S.z = p.z; S.t0 = t; } } else { Object.assign(S, { t0: t, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0 }); } const x = D.x - p.x, y = D.y - p.y, z = D.z - p.z, u = S.u = Math.hypot(x, y, z) || 1, v = Math.min(400, Math.hypot(S.vx, S.vy, S.vz)), yk = u < 9 ? 0 : kistir((S.vx * x + S.vy * y + S.vz * z) / u, -300, 230); S.per = kistir(343 / (343 - yk), 0.62, 1.9); S.arka = v < 12 || u < 9 ? 0.6 : 0.5 - 0.5 * yk / v; return S; }
  /** Jet: önden gelirken ıslık, geçerken perde düşer, arkasından göğse oturan yırtılma kalır. */
  jet(konum, { kalin = 1 } = {}) {
    const d = this.dongu('jet', { konum, ref: 26, azal: 0.9 }), q = kalin ** 0.4, m = this.m, c = m.ctx, k = c.createBufferSource(), f = c.createBiquadFilter(), al = c.createBiquadFilter(), g = c.createGain(), pan = konum ? m._konum(konum) : null, S = {}; k.buffer = this._yirtik(); k.loop = true; f.type = 'lowpass'; f.frequency.value = 1800; al.type = 'lowshelf'; al.frequency.value = 130; al.gain.value = 9; g.gain.value = 0; k.connect(f); f.connect(al); al.connect(g); if (pan) { pan.panningModel = 'equalpower'; pan.refDistance = 46; pan.rolloffFactor = 0.8; g.connect(pan); pan.connect(m.kanallar.efekt); } else g.connect(m.kanallar.efekt); k.start(c.currentTime, Math.random() * 3); let bit = false;
    return (p, v = 0.5) => { const t = c.currentTime; if (bit) return; if (!p) { bit = true; d.dur(1); g.gain.setTargetAtTime(0, t, 0.35); k.stop(t + 2); k.onended = () => { try { g.disconnect(); pan?.disconnect(); } catch {} }; return; } this._gidis(S, p); const per = S.per ?? 1, ar = S.arka ?? 0.6, hv = Math.exp(-(S.u ?? 0) / 520), ic = m._dinleyiciKapali ? 0.45 : 1;
      d.ayarla({ konum: p, guc: (0.10 + v * 0.62) * (1.15 - ar * 0.55), hiz: (0.72 + v * 0.42) / q * per, sus: 700 + (600 + v * v * 15000) * hv }, 0.14); if (pan) try { pan.positionX.value = p.x; pan.positionY.value = p.y; pan.positionZ.value = p.z; } catch {} g.gain.setTargetAtTime((0.14 + v * v * 1.05) * (0.35 + ar * 0.95) * ic, t, 0.16); f.frequency.setTargetAtTime((260 + v * 4200) * (0.25 + 0.75 * hv) * (ic < 1 ? 0.3 : 1), t, 0.16); k.playbackRate.setTargetAtTime((0.74 + v * 0.34) / q * per, t, 0.12); };
  }
  aracMotoru(konum, { kalin = 1, palet = false } = {}) { const M = this.dongu(palet ? 'tankmotor' : kalin > 1.25 ? 'benzin' : 'dizel', { konum, ref: palet ? 13 : 8, azal: 1.1 }), Z = this.dongu(palet ? 'palet' : 'lastik', { konum, ref: palet ? 12 : 6, azal: 1.2 }); let once = null, tz = 0, v = 0; const c = this.m.ctx; return (p, g = 0.4) => { if (!p) { M.dur(0.6); Z.dur(0.4); return; } const t = c.currentTime; if (once) { const dt = t - tz; if (dt > 0.04) { v += (Math.min(30, Math.hypot(p.x - once.x, p.z - once.z) / dt) - v) * 0.4; once = { x: p.x, z: p.z }; tz = t; } } else { once = { x: p.x, z: p.z }; tz = t; } M.ayarla({ konum: p, guc: (palet ? 0.42 : 0.30) + g * 0.38, hiz: 0.62 + g * (palet ? 0.62 : 0.95), sus: 1100 + g * 6000 }, 0.2); Z.ayarla({ konum: p, guc: Math.min(1, v / (palet ? 9 : 22)) * (palet ? 0.6 : 0.3), hiz: palet ? kistir(0.45 + v / 9, 0.45, 1.7) : 0.8 + v / 45 }, 0.18); }; }
  helikopter(konum) { const d = this.dongu('heli', { konum, ref: 20, hiz: 0.72, azal: 0.95 }), S = {}; d.ayarla({ guc: 0.72, hiz: 1 }, 1.3); let y = 0; return (p) => { if (!p) { d.dur(1.4); return; } this._gidis(S, p); const u = S.u ?? 0, v = Math.hypot(S.vx || 0, S.vz || 0), t = this.m.ctx.currentTime; d.ayarla({ konum: p, guc: 0.62 + Math.min(0.24, v * 0.005), hiz: 0.98 * (S.per ?? 1), sus: 1100 + 15000 * Math.exp(-u / 260) }, 0.18); /* yaklaşırken palanın havayı dövmesi */ if (u > 14 && u < 420 && (S.per ?? 1) > 1.03 && t > y) { y = t + 0.115 / S.per; this._alt(p, 92, 44, 0.20 * kistir(1.2 - u / 420, 0, 1), 0.09, 0, 40); } }; }
  arayuz(tur = 'gez') { const [ad, g] = { gez: ['ui_gez', 0.35], tik: ['ui_gez', 0.45], sec: ['ui_sec', 0.5], ac: ['ui_sec', 0.42], geri: ['ui_geri', 0.5], hata: ['ui_hata', 0.5], satin: ['ui_satin', 0.55], bildirim: ['ui_bildirim', 0.32], dalga: ['ui_dalga', 0.7] }[tur] ?? ['ui_gez', 0.35]; this.cal(ad, { guc: g, kanal: 'arayuz', oncelik: 2 }); }
  konusmaTik() { /* harf başına bip yok: yazı sessiz akar */ }

  /** Gök gürültüsü. uzak: 0 tepede çatlar, 1 ufukta yuvarlanır. Kapalı yerde tizi kesilir. */
  gokGurultusu(uzak = 0.5, g = 1) { const ic = this.m._dinleyiciKapali; this.cal(uzak < 0.3 ? 'gok1' : uzak < 0.65 ? 'gok2' : 'gok3', { guc: Math.min(1, (1.05 - uzak * 0.6) * (0.6 + g * 0.3)) * (ic ? 0.6 : 1), hiz: rastgele(0.88, 1.06), sus: ic ? 420 : 0, oncelik: 2 }); }
  /** Yağmur ve fırtına: açıkta şırıltı, çatı altında tok tıkırtı. */
  hava({ yagmur = 0, firtina = 0, yuksek = 0 } = {}) {
    const ic = this.m._dinleyiciKapali, yer = this.m._dunya?.siginaktaMi && this.m._dinleyiciKonum ? this.m._dunya.siginaktaMi(this.m._dinleyiciKonum.x, this.m._dinleyiciKonum.y, this.m._dinleyiciKonum.z) : false; if (yagmur > 0.02 || this._yg) { this._yg ??= this.dongu('yagmur', { hiz: 0.95 }); this._yi ??= this.dongu('yagmur_ic', { hiz: 1 }); const k = Math.min(1, yagmur) ** 0.7; this._yg.ayarla({ guc: k * (yer ? 0 : ic ? 0.09 : 0.46) * (1 - yuksek * 0.5), sus: ic ? 1100 : 16000, hiz: 0.92 + yagmur * 0.12 }, 0.7); this._yi.ayarla({ guc: k * (yer ? 0.07 : ic ? 0.62 : 0), sus: yer ? 240 : 3200 }, 0.7); }
    if (firtina > 0.02 || this._fi) { this._fi ??= this.dongu('firtina', { hiz: 0.9 }); this._fi.ayarla({ guc: Math.min(1, firtina) * (yer ? 0 : ic ? 0.12 : 0.4), sus: ic ? 600 : 9000, hiz: 0.8 + firtina * 0.25 }, 1.6); }
  }
  /** Ortam: açıkta rüzgâr, gece cırcır böceği, gündüz arada bir kuş. */
  ortam({ gece = 0, ruzgar = 0.3, sessiz = false, yuksek = 0, yagmur = 0 } = {}) {
    this.hava({ yagmur: sessiz ? 0 : yagmur, firtina: sessiz ? 0 : kistir((ruzgar - 0.45) * 1.7, 0, 1), yuksek });
    const m = this.m, ic = m._dinleyiciKapali; this._rz ??= this.dongu('ruzgar', { hiz: 0.9 }); this._bc ??= this.dongu('bocek', {}); this._rz.ayarla({ guc: sessiz ? 0 : (0.05 + ruzgar * 0.17 + yuksek * 0.2) * (ic ? 0.18 : 1), sus: ic ? 500 : 9000, hiz: 0.85 + ruzgar * 0.35 }, 1.2); this._bc.ayarla({ guc: sessiz || ic ? 0 : kistir((gece - 0.45) * 2, 0, 1) * 0.07 * (1 - yuksek) * (yagmur > 0.1 ? 0 : 1) }, 1.6);
    const t = m.ctx.currentTime; if (!sessiz && !ic && gece < 0.2 && yuksek < 0.2 && yagmur < 0.1 && t > (this._ks ?? t + 6)) { const d = m._dinleyiciKonum, a = Math.random() * 6.28, u = rastgele(18, 42); if (d) this.sec('kus', 3, { konum: { x: d.x + Math.cos(a) * u, y: d.y + 5, z: d.z + Math.sin(a) * u }, guc: 0.32, hiz: rastgele(0.92, 1.1), ref: 9 }); this._ks = t + rastgele(14, 45); } this._ks ??= t + 6;
  }
}

/** Audio.js'in yöntemleri banka hazırken bankaya, değilken eski sentezlerine gider. */
export function bankayiBagla(Motor) {
  const P = Motor.prototype; for (const ad of ['atis', 'patlama', 'isabet', 'kovanCarpti', 'sarjor', 'kuruTetik', 'savur', 'adim', 'kapi', 'dusenMermi', 'fuzeKalkis', 'jet', 'aracMotoru', 'helikopter', 'arayuz', 'konusmaTik']) { const eski = P[ad]; P[ad] = function (...a) { return this.banka?.hazir ? this.banka[ad](...a) : eski.apply(this, a); }; }
  P.top = function (k) { if (this.banka?.hazir) this.banka.top(k); else this.patlama(k, 0.95); }; P.cokme = function (k) { if (this.banka?.hazir) this.banka.cokme(k); else this.patlama(k, 1.2); }; P.gokGurultusu = function (u, g) { if (this.banka?.hazir) this.banka.gokGurultusu(u, g); else this.patlama(null, 0.6); }; P.tutusma = function (k) { return this.banka?.hazir ? this.banka.tutusma(k) : () => {}; }; P.esya = function (a) { if (this.banka?.hazir) this.banka[a]?.(); }; P.vizilti = function (k) { if (this.banka?.hazir) this.banka.vizilti(k); }; P.ortam = function (o) { if (this.banka?.hazir && this.ctx.state === 'running') this.banka.ortam(o); };
  const bas = P.baslat; P.baslat = function () { const ilk = !this.ctx; bas.call(this); if (ilk && this.ctx) { this.banka = new SesBankasi(this); this.banka.yukle(); } };
}
