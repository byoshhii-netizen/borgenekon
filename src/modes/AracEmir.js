/* ============================================================
   AracEmir.js — ŞOFÖRÜ OLAN ARAÇLARA EMİR, KOLONLA GİDİŞ

   Direksiyonunda asker olan her araç telsizden yönetilir: yanıma
   gel, beni takip et, şuraya git, dur. Birden çok araç birlikte
   gönderilirse kolon kurar: baştaki yolu arar, arkadakiler onun
   tekerlek izinden gider, aradaki boşluğu korur, önüne biri
   çıkınca hep birlikte yavaşlar. Yan yana ya da kama hâlinde de
   ilerlerler; yol daralınca kendiliğinden tek sıraya girerler.

   Korna: önündeki askerler yana çekilir, selam durur, araç
   geçince eski yerlerine, eski işlerine döner.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { MANGALAR } from '../entities/Ordu.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const KOL_TIP = [{ k: 'kol', ad: 'Konvoy' }, { k: 'yan', ad: 'Yan yana' }, { k: 'kama', ad: 'Kama' }];
export const KOL_ARA = [['Sıkı', 5], ['Normal', 9], ['Açık', 16]], KOL_HIZ = [['Ağır', 0.4], ['Normal', 0.72], ['Hızlı', 1]];
const SOZ = { git: ['Yola çıkıyorum paşam.', 'Gösterilen yere gidiyorum paşam.'], takip: ['Peşinizdeyiz paşam.', 'Arkanızdayım paşam.'], yanima: ['Yanınıza geliyorum paşam.', 'Motor çalıştı, geliyorum paşam.'], dur: ['Duruyorum paşam.', 'El freni çekili paşam.'], serbest: ['Görevime dönüyorum paşam.'], cekil: ['Garaja çekiliyorum paşam.'] };

export class AracEmir {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.tip = 'kol'; this.ara = 9; this.hiz = 0.72; this.sifirla(); }
  get F() { return this.c.filo; }
  sifirla() { for (const a of this.F?.liste ?? []) { a.konvoy = null; a.emirA = null; } this.K = []; this.yol = []; }

  /** Direksiyonunda askerimiz olan araçlar. */
  get liste() { return this.F.liste.filter((a) => !a.volk && a.canli && !a.yok && !a.ters && !a.senaryo && a.koltuk.surucu && a.koltuk.surucu !== 'oyuncu' && a.koltuk.surucu !== 'npc'); }
  durum(a) { const e = a.emirA; if (!e) return a.gorev ? 'görevde' : 'bekliyor'; if (e.tur === 'takip') return 'peşinde'; if (e.tur === 'dur') return 'bekliyor'; return a.gorev || a.konvoy ? 'yolda' : 'yerinde'; }

  /* ---------------- emir ---------------- */
  /** @param {string} k git | yanima | takip | dur | serbest | cekil */
  emir(L, k, nokta = null, yon = null, kuyruk = []) {
    L = L.filter((a) => this.liste.includes(a)); if (!L.length) return 0; const o = this.F.binili?.p ?? this.c.oyuncu.konum;
    for (const a of L) { this._birak(a); const g = this.c.aracGorevi.bul(a); if (g) g.dur = k !== 'serbest'; a.emirA = k === 'serbest' ? null : { tur: k }; a.gorev = null; a.hedefYaw = null; }
    const n = k === 'yanima' ? o.clone() : k === 'cekil' ? V(-52, 0, 75) : nokta?.clone(); if (k === 'git' || k === 'yanima' || k === 'cekil' || k === 'takip') { const H = k === 'takip' ? o : n; L.sort((a, b) => Math.hypot(a.p.x - H.x, a.p.z - H.z) - Math.hypot(b.p.x - H.x, b.p.z - H.z)); const G = { L, tur: k, n, yon, kuyruk: [...kuyruk], tip: this.tip, ara: this.ara, hiz: this.hiz, t: 0 }; this.K.push(G); this._bagla(G); if (k !== 'takip') this._bas(G); }
    const s = L[0].koltuk.surucu; this.c.hud.birlikSesi?.(s.ad, rastgeleSec(SOZ[k] ?? SOZ.git)); return L.length;
  }
  _birak(a) { a.konvoy = null; for (const G of this.K) { const i = G.L.indexOf(a); if (i >= 0) { G.L.splice(i, 1); this._bagla(G); if (i === 0 && G.L.length && G.tur !== 'takip' && !G.vardi) this._bas(G); } } this.K = this.K.filter((G) => G.L.length); }
  /** Kimin kimi izlediği. */
  _bagla(G) { const oy = G.tur === 'takip' ? this.F.binili : null; G.oy = oy; G.L.forEach((a, i) => { const on = i ? G.L[i - 1] : oy; a.konvoy = on ? { on, bas: oy ?? G.L[0], no: oy ? i + 1 : i, tip: G.tip, ara: G.ara, g: G } : null; if (on) { a.gorev = null; on._kolIz ??= []; } }); }
  _bas(G) { const a = G.L[0]; if (!a) return; G.vardi = false; const y = this.D.yolAgi.acikYer?.(G.n.x, G.n.z, 14, true) ?? G.n; this.F.git(a, y.x, y.z, { hiz: G.hiz, yakin: 5, bitti: (ok) => { if (!a.canli || !G.L.includes(a)) return; if (ok && G.kuyruk.length) { const q = G.kuyruk.shift(); G.n = q.nokta.clone(); G.yon = q.yon; this._bas(G); return; } G.vardi = true; if (!ok) this.c.hud.birlikSesi?.(a.koltuk.surucu?.ad ?? 'Şoför', 'Oraya araçla yol yok paşam.'); } }); }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    const F = this.F; this._yanaCekilenler(dt); if (!this.K.length) return;
    for (const G of [...this.K]) {
      G.t += dt; const once = G.L.length; for (const a of G.L) if (!a.canli || a.yok || a.ters || !a.koltuk.surucu || a.koltuk.surucu === 'oyuncu' || F.binili === a && F.rol === 'surucu') a._cik = true; if (G.L.some((a) => a._cik)) { const bas = G.L[0]; for (const a of G.L) if (a._cik) { a._cik = false; a.konvoy = null; a.emirA = null; } G.L = G.L.filter((a) => a.emirA); this._bagla(G); if (G.L.length && G.L[0] !== bas && G.tur !== 'takip' && !G.vardi) this._bas(G); } if (!G.L.length) { this.K.splice(this.K.indexOf(G), 1); continue; } void once;
      if (G.tur === 'takip') { if (G.oy !== (F.binili ?? null)) this._bagla(G); if (!G.oy) this._yayaIzle(G, dt); }
      else if (G.vardi && !G.dizildi && (G.L.length < 2 || G.L.every((a) => Math.abs(a.v) < 0.5) || (G.vt = (G.vt ?? 0) + dt) > 12)) { G.dizildi = true; for (const a of G.L) a.konvoy = null; this.K.splice(this.K.indexOf(G), 1); continue; }
      /* öndekinin tekerlek izi */ for (const b of new Set(G.L.map((a) => a.konvoy?.on).filter(Boolean))) { const I = (b._kolIz ??= []), s = I.at(-1); if (!s || Math.hypot(s.x - b.p.x, s.z - b.p.z) > 1.1) { if (s && Math.hypot(s.x - b.p.x, s.z - b.p.z) > 12) I.length = 0; I.push({ x: b.p.x, z: b.p.z }); if (I.length > 220) I.shift(); } }
    }
  }
  /** Sen yayayken baştaki araç birkaç metre geriden gelir. */
  _yayaIzle(G, dt) { if ((G.y = (G.y ?? 0) - dt) > 0) return; G.y = 0.9; const a = G.L[0], o = this.c.oyuncu.konum, u = Math.hypot(a.p.x - o.x, a.p.z - o.z); if (u < 13) { if (a.gorev && u < 10) a.gorev = null; return; } if (a.gorev && Math.hypot(a.gorev.x - o.x, a.gorev.z - o.z) < Math.max(5, u * 0.2)) return; const y = this.D.yolAgi.acikYer?.(o.x, o.z, 14, true) ?? o; this.F.git(a, y.x, y.z, { hiz: kistir(u / 40, 0.22, 0.8), yakin: 9 }); }

  /** Kolondaki aracın direksiyonu (AracFilosu._surAI yerine). @returns {boolean} sürdü mü */
  sur(a, dt) {
    const K = a.konvoy, k = a.kum, on = K?.on; if (!on) return false; if (!on.canli || on.yok) { a.konvoy = null; return false; } if (a.gorev) { /* izden uzaksa önce kendi yolunu bulup ize katılır */ const u = Math.hypot(on.p.x - a.p.x, on.p.z - a.p.z); if (this.c.zaman > (K.serb ?? 0) && (u < 26 || this._izUzak(a, on._kolIz) < 9)) { a.gorev = null; } else { K.kt = (K.kt ?? 0) + dt; if (K.kt > 4 && Math.hypot(a.gorev.x - on.p.x, a.gorev.z - on.p.z) > 30) { K.kt = 0; a.gorev = null; } return false; } }
    const I = on._kolIz ?? [], T = a.T, hz = Math.abs(a.v), bak = 4.2 + hz * 0.55; let hx, hz2, kal; const yan = K.tip !== 'kol' ? this._yanYer(a, K) : null;
    if (yan) { hx = yan.x + yan.ix * bak; hz2 = yan.z + yan.iz * bak; kal = (yan.x - a.p.x) * yan.ix + (yan.z - a.p.z) * yan.iz; }
    else {
      let en = -1, u = 1e9; for (let i = I.length - 1; i >= 0; i--) { const d = (I[i].x - a.p.x) ** 2 + (I[i].z - a.p.z) ** 2; if (d < u) { u = d; en = i; } } const uz = Math.hypot(on.p.x - a.p.x, on.p.z - a.p.z), bos = (on.T.d + T.d) / 2 + K.ara * (0.55 + Math.min(1, hz / 12) * 0.45);
      if (en < 0 || Math.sqrt(u) > 11) { if (uz > bos + 16) { const p = I.length ? I[Math.max(0, I.length - 10)] : on.p; this.F.git(a, p.x, p.z, { hiz: 0.9, yakin: 5 }); return false; } hx = on.p.x; hz2 = on.p.z; kal = uz - bos; }
      else { let y = 0, i = en, x = a.p.x, z = a.p.z; hx = on.p.x; hz2 = on.p.z; for (; i < I.length; i++) { const d = Math.hypot(I[i].x - x, I[i].z - z); if (y < bak) { hx = I[i].x; hz2 = I[i].z; } y += d; x = I[i].x; z = I[i].z; } y += Math.hypot(on.p.x - x, on.p.z - z); if (y < bak) { hx = on.p.x; hz2 = on.p.z; } kal = Math.min(y, uz + 4) - bos; }
    }
    const f = fark(Math.atan2(hx - a.p.x, hz2 - a.p.z), a.yaw), tank = T.tur === 'tank'; let hd = Math.max(0, on.v) + kistir(kal * 0.55, -8, 9); if (kal < 0.6 && Math.abs(on.v) < 0.4) hd = 0; hd = Math.min(hd, T.hiz, (tank ? 7 : 5.5) + Math.max(0, 1 - Math.abs(f) / 0.9) * T.hiz); k.don = kistir(f * (tank ? 2.4 : 1.8), -1, 1); if (tank && Math.abs(f) > 1.0 && kal > 1) hd = Math.min(hd, 0.4);
    /* önünde insan ya da kolondan olmayan araç: yavaşla, dur */ if (this.c.canlar?.onundeInsan(a)) { hd = 0; if ((K.ins = (K.ins ?? 0) + dt) > 0.6 && this.c.zaman - (a._krn ?? -99) > 6) { a._krn = this.c.zaman; this.korna(a); } } else K.ins = 0; const s = Math.sin(a.yaw), c = Math.cos(a.yaw); for (const b of this.F.liste) { if (b === a || b.yok) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, il = dx * s + dz * c, ya = dx * c - dz * s, me = (T.d + b.T.d) / 2; if (il > 0 && il < me + 2 + hz * 0.8 && Math.abs(ya) < (T.g + b.T.g) / 2 + 0.25) { hd = Math.min(hd, Math.max(0, (il - me - 1.4) * 1.1) + Math.max(0, b.v * Math.cos(fark(b.yaw, a.yaw))) * 0.8); if (b !== on && il < me + 3) k.don = kistir(k.don + (ya > 0 ? -0.4 : 0.4), -1, 1); } }
    if (hd < 0.25) { k.gaz = a.v > 0.8 ? -0.6 : 0; k.el = hz < 1.2; if (hz < 0.3) k.don = 0; } else { k.el = false; k.gaz = kistir((hd - a.v) * 0.55, -0.9, 1); }
    /* takıldıysa ize baştan katıl */ if (kal > 5 && hz < 0.3 && !K.ins) { if ((K.tk = (K.tk ?? 0) + dt) > 2.2 + K.no * 1.3) { K.tk = 0; K.serb = this.c.zaman + 7; const p = I[Math.max(0, I.length - 6)] ?? on.p; this.F.git(a, p.x, p.z, { hiz: 0.8, yakin: 5 }); } } else K.tk = 0; return true;
  }
  _izUzak(a, I) { let u = 1e9; for (const q of I ?? []) u = Math.min(u, Math.hypot(q.x - a.p.x, q.z - a.p.z)); return u; }
  /** Yan yana ve kamada baştakine göre yerim; önü kapalıysa null: tek sıraya girer. */
  _yanYer(a, K) {
    const b = K.bas, i = K.no, yon = i % 2 ? 1 : -1, kat = (i + 1) >> 1, ix = Math.sin(b.yaw), iz = Math.cos(b.yaw), en = (a.T.g + b.T.g) / 2 + 1.6 + K.ara * 0.34, yan = yon * kat * en, geri = K.tip === 'kama' ? kat * (a.T.d * 0.72 + K.ara * 0.3) : 0, x = b.p.x + iz * yan - ix * geri, z = b.p.z - ix * yan - iz * geri; const y = (K._yy ??= { t: 0, ok: true }); if (this.c.zaman > y.t) { y.t = this.c.zaman + 0.35; y.ok = true; for (const q of [0, 7]) { const px = x + ix * q, pz = z + iz * q; A.set(px, this.D.yukseklik(px, pz) + 0.7, pz); if (Math.abs(A.y - 0.7 - b.p.y) > 3.2) { y.ok = false; break; } this.D.carpismaCoz(A, a.T.g * 0.5 + 0.2, 1.8, 0); if (Math.hypot(A.x - px, A.z - pz) > 0.4) { y.ok = false; break; } } } return y.ok && Math.hypot(x - a.p.x, z - a.p.z) < 60 ? { x, z, ix, iz } : null;
  }

  /* ---------------- askerleri bindir ---------------- */
  /** Şoförün başındayken açılan ek seçenekler. */
  secenekler(a) {
    const F = this.F, c = this.c, bos = F.bos(a), ic = a.koltuk.arka.filter((s) => s !== 'npc').length, L = []; if (bos > 0) L.push({ ad: 'Askerleri bindir', not: `${bos} boş yer var`, is: () => c.hizliSecim.ac({ baslik: 'Kim binsin?', secenekler: () => this._bineceler(a) }) }); if (ic) L.push({ ad: 'Askerleri indir', not: `${ic} asker içeride`, is: () => F.indir(a) });
    L.push({ ad: 'Haritadan yer göster', not: 'Sen binmeden gider', is: () => c._telsizeGec?.([a], 'git') }); L.push(a.emirA?.tur === 'takip' ? { ad: 'Takibi bırak', is: () => this.emir([a], 'dur') } : { ad: 'Beni takip et', not: 'Araca binersen kolon olur', is: () => this.emir([a], 'takip') }); return L;
  }
  _bineceler(a) {
    const F = this.F, c = this.c, bos = F.bos(a), uy = (s) => s.canli && s.durumKodu === 'gorevde' && !s.arac && !F.binecek.some((q) => q.s === s), bin = (L) => { const M = L.filter(uy).sort((x, y) => x.konum.distanceToSquared(a.p) - y.konum.distanceToSquared(a.p)).slice(0, F.bos(a)); if (!M.length) { c.hud.altyazi('Şu an binebilecek asker yok.', 1800); return; } M.forEach((s, i) => { F._cagir(s, a, i, 'arka', M.length > 1); const q = F.binecek.at(-1); if (q) q.t = -Math.max(0, s.konum.distanceTo(a.p) - 30) / 3.4; s.orduHiz = 1.5; }); c.hud.altyazi(M.length === 1 ? `${M[0].ad}, araca bin!` : `${M.length} asker araca!`, 1700); };
    const yk = (c.birlik?.askerler ?? []).filter((s) => uy(s) && s.konum.distanceTo(a.p) < 55), S = c.ordu.kisiler ? [...c.ordu.kisiler].filter(uy) : []; const L = []; if (yk.length) L.push({ ad: 'Yakındakiler', not: `${Math.min(bos, yk.length)} kişi`, is: () => bin(yk) }); if (S.length) L.push({ ad: 'Telsizde seçtiklerim', not: `${Math.min(bos, S.length)} kişi`, is: () => bin(S) }); for (const m of MANGALAR) { const U = c.ordu.uyeler(m.no).filter(uy); if (U.length && L.length < 9) L.push({ ad: m.ad, not: `${Math.min(bos, U.length)} kişi, en yakını ${Math.round(Math.min(...U.map((s) => s.konum.distanceTo(a.p))))} m`, is: () => bin(U) }); } if (!L.length) L.push({ ad: 'Binebilecek asker yok', kapali: true }); return L;
  }

  /* ---------------- korna ---------------- */
  korna(a) {
    if (this.c.zaman - (this._kz ?? -9) < 0.35) return; this._kz = this.c.zaman; ses.korna?.(a.p, a.T.d > 6, a.T.tur === 'tank' ? 'tank' : { araba: 'araba', cip: 'cip', kamyonet: 'araba', minibus: 'araba', traktor: 'traktor', tir: 'tir', kamyon: 'kamyon', pikap: 'col', pikapbos: 'col', samum: 'col', yagmur: 'col', deve: 'col', los: 'volk', rys: 'volk', bizon: 'volk', diken: 'zirhli', tulgar: 'zirhli', akrep: 'col' }[a.tip] ?? (a.T.fuze ? 'tir' : 'kamyon')); if (this.c.online?.acik) return;
    const s = Math.sin(a.yaw), c = Math.cos(a.yaw), g = a.T.g / 2 + 1.7, d = a.T.d / 2, uz = 24 + Math.abs(a.v) * 1.6; let n = 0, ilk = null; for (const k of this.c.birlik?.askerler ?? []) {
      if (!k.canli || k.durumKodu !== 'gorevde' || k.arac || k._yanK || k.hedefDusman || Math.abs(k.konum.y - a.p.y) > 2.5) continue; const dx = k.konum.x - a.p.x, dz = k.konum.z - a.p.z, il = dx * s + dz * c, ya = dx * c - dz * s; if (il < -1 || il > d + uz || Math.abs(ya) > g) continue; let yer = null; const yn = ya >= 0 ? 1 : -1; for (const y of [yn, -yn]) { for (const m of [g + 1.3, g + 2.8]) { const x = a.p.x + s * il + c * y * m, z = a.p.z + c * il - s * y * m; if (this.D.yolAgi.durulurMu(x, z) && this.D.yolAgi.duzMu(k.konum.x, k.konum.z, x, z, 3)) { yer = V(x, this.D.yukseklik(x, z), z); break; } } if (yer) break; } if (!yer) continue;
      const es = { emir: k.emir, gorev: k.gorev, nokta: k.emirNoktasi?.clone() ?? null, bak: k.emirBakisi, bekle: k.bekleNoktasi?.clone?.() ?? null, sav: k.savunma, orduG: k.orduG, din: k.dinleniyor, ates: k.atesKes }; const kalici = k._selamAktif && k._selamKalici, son = k._yanSon && this.c.zaman - k._yanSon.z < 20 ? k._yanSon : null; this.c.birlik.emirVer(k, 'konumlan', yer, Math.atan2(a.p.x - yer.x, a.p.z - yer.z)); k._yanK = { es: son?.es ?? es, kalici: son?.kalici ?? kalici, a, t: 0, hal: 'cekil', yer, kon: son?.kon ?? k.konum.clone(), yaw: son?.yaw ?? k.yaw }; this.donen = this.donen?.filter((q) => q.k !== k); this.yol.push(k); n++; ilk ??= k;
    } if (n && ilk) this.c.hud.birlikSesi?.(ilk.ad, rastgeleSec(['Paşa geliyor, yol açın!', 'Çekilin çekilin!', 'Kenara, araç geçiyor!']));
  }
  _yanaCekilenler(dt) {
    for (const k of [...this.yol]) {
      const Y = k._yanK, a = Y?.a, sil = () => { this.yol.splice(this.yol.indexOf(k), 1); if (Y) k._yanSon = { es: Y.es, kon: Y.kon, yaw: Y.yaw, kalici: Y.kalici, z: this.c.zaman }; k._yanK = null; }; if (!Y) { this.yol.splice(this.yol.indexOf(k), 1); continue; } if (!k.canli || k.durumKodu !== 'gorevde' || k.hedefDusman) { sil(); continue; } Y.t += dt; const u = Math.hypot(k.konum.x - Y.yer.x, k.konum.z - Y.yer.z);
      if (Y.hal === 'cekil' && (u < 0.8 || Y.t > 4)) { Y.hal = 'selam'; Y.st = 0; k.selamDur(false); }
      else if (Y.hal === 'selam') { Y.st += dt; const dx = k.konum.x - a.p.x, dz = k.konum.z - a.p.z, il = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw), uz = Math.hypot(dx, dz); if (!k._selamAktif && il > -a.T.d) k.selamDur(false); k.yaw += fark(Math.atan2(-dx, -dz), k.yaw) * Math.min(1, dt * 4); if ((il < -(a.T.d / 2 + 3) || uz > 45 || (Math.abs(a.v) < 0.4 && Y.st > 7) || Y.st > 22)) { if (k._selamAktif) k.selamiBoz(); const e = Y.es; sil(); if (e.orduG && this.c.ordu.harekatlar.includes(e.orduG)) { if (!e.orduG.uyeler.includes(k)) e.orduG.uyeler.push(k); k.emir = e.emir; k.gorev = e.gorev; k.orduG = e.orduG; k.emirNoktasi = e.nokta; k.emirBakisi = e.bak; k._yanK = null; continue; } if (e.nokta && e.emir) { this.c.birlik.emirVer(k, 'konumlan', Y.kon, Y.yaw); k.emir = e.emir; k.gorev = e.gorev; k.emirNoktasi = e.nokta; k.emirBakisi = e.bak; k.bekleNoktasi = e.bekle; k.savunma = e.sav; } else { /* işi gücü yoktu: durduğu yere döner, sonra kendi hâline bırakılır */ this.c.birlik.emirVer(k, 'konumlan', Y.kon, Y.yaw); (this.donen ??= []).push({ k, e, y: Y, t: 0 }); } if (Y.kalici) setTimeout(() => k.canli && k.durumKodu === 'gorevde' && k.selamDur(true), 5000); } }
    }
    for (const q of [...(this.donen ?? [])]) { q.t += dt; const { k, e, y } = q; if (!k.canli || k._yanK || Math.hypot(k.konum.x - y.kon.x, k.konum.z - y.kon.z) < 0.9 || q.t > 14) { this.donen.splice(this.donen.indexOf(q), 1); if (k.canli && !k._yanK && k.durumKodu === 'gorevde') { k.emir = e.emir; k.gorev = e.gorev; k.bekleNoktasi = e.bekle; k.savunma = e.sav; k.dinleniyor = e.din; k.atesKes = e.ates; k.emirNoktasi = e.nokta; } } }
  }
}
