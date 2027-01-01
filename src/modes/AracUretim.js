/* ============================================================
   AracUretim.js — ARAÇ TESİSİNİN HESABI

   Garajda bir yer boşalınca tesis oraya kendiliğinden, sığan
   araçlardan rastgele birini yapar. Oyuncu garajdaki masadan
   sipariş verirse o öne geçer. Biten araç salondan çıkar, yolu
   kendi sürüp garaja gelir, geri geri yerine yanaşır. Kimse
   bakmıyorken yol beklenmez, araç doğrudan yerine konur.
   ============================================================ */
import { kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ARACLAR, aracKur } from '../entities/AracModel.js';
import { PARK_YERLERI } from '../world/AracParki.js';

const PI = Math.PI;
/** Tesisin yaptıkları: sınıf, süre (sn), rastgele üretimde payı. */
export const URETIM = {
  kalkan: { s: 'Zırhlı', t: 100, w: 3, a: 'Ana muharebe tankı. Topu her aracı deler, paleti her yere çıkar.' },
  bozok: { s: 'Zırhlı', t: 85, w: 3, a: 'Paletli piyade muharebe aracı. Otomatik topu piyadeyi ve hafif zırhı ezer, altı asker taşır.' },
  tulgar: { s: 'Zırhlı', t: 80, w: 2, a: 'Sekiz tekerlekli. Yolda tank kadar yavaşlamaz, içinde sekiz asker oturur.' },
  balyoz: { s: 'Topçu', t: 110, w: 1, a: 'Kundağı motorlu obüs. Mermisi geniş alanı vurur, doldurması uzun sürer.' },
  diken: { s: 'Zırhlı', t: 60, w: 3, a: 'Mayına dayanıklı 4x4. Üstündeki makineliyi içeriden sen kullanırsın.' },
  cip: { s: 'Hafif', t: 40, w: 3, a: 'Makineli arazi cipi. Hızlıdır, zırhı incedir.' },
  kamyon: { s: 'Taşıma', t: 45, w: 2, a: 'Kasasında sekiz asker taşır.' },
  tir: { s: 'Taşıma', t: 60, w: 1, a: 'Çekici ve brandalı dorse. On altı asker birden taşınır.' },
  araba: { s: 'Hafif', t: 30, w: 1, a: 'Resmî binek araba. Sivil trafikte göze batmaz.' },
  kamyonet: { s: 'Hafif', t: 35, w: 1, a: 'Arkası açık kamyonet.' },
  gokperde: { s: 'Füze', t: 120, w: 2, a: 'Hava savunma aracı.' }, yildiran: { s: 'Füze', t: 120, w: 2, a: 'Balistik füze aracı.' }, saganak: { s: 'Füze', t: 110, w: 2, a: 'Çok namlulu roketatar.' }
};
export const URETIM_SIRASI = ['kalkan', 'bozok', 'tulgar', 'diken', 'balyoz', 'gokperde', 'yildiran', 'saganak', 'cip', 'araba', 'kamyonet', 'kamyon', 'tir'];

export class AracUretim {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.Y = this.D.aracTesisi; this.sifirla(); }
  get F() { return this.c.filo; }
  sifirla() { this.is = null; this.sira = []; this.yol = []; }
  get cevrimici() { return !!this.c.online?.acik; }

  /* ---------------- yerler ---------------- */
  sigar(no, tip) { const y = PARK_YERLERI[no], T = ARACLAR[tip]; if (tip === 'tir') return no === 2; if (T.fuze) return !!y.uzun; return T.g + 0.95 <= (y.en ?? 5); }
  _arac(no) { return this.F.liste.find((a) => !a.volk && a.canli && a.parkNo === no) ?? null; }
  _is(no) { return (this.is?.no === no ? this.is : null) ?? this.sira.find((q) => q.no === no) ?? null; }
  /** Boş, kimseye ayrılmamış, üstünde yabancı araç durmayan yer. */
  bosMu(no) { const y = PARK_YERLERI[no]; return !this._arac(no) && !this._is(no) && !this.F.yerine.some((q) => q.no === no) && !this.F.liste.some((a) => !a.yok && Math.hypot(a.p.x - y.x, a.p.z - y.z) < 2.6); }
  bosYer(tip) { let en = -1, k = 1e9; PARK_YERLERI.forEach((y, no) => { if (!this.sigar(no, tip) || !this.bosMu(no)) return; const f = (y.en ?? 5) + (y.uzun ? 3 : 0); if (f < k) { k = f; en = no; } }); return en; }
  /** Kaybedilen aracın yeri: kendiliğinden yenisi yapılır. */
  bosaldi(no) { if (this._is(no) || this._arac(no)) return; const L = URETIM_SIRASI.filter((t) => this.sigar(no, t)), say = (t) => this.F.liste.filter((a) => !a.volk && a.canli && a.tip === t).length, W = L.map((t) => URETIM[t].w / (1 + say(t) * 0.8)); let r = Math.random() * W.reduce((a, b) => a + b, 0), t = L[0]; for (let i = 0; i < L.length; i++) if ((r -= W[i]) <= 0) { t = L[i]; break; } this.sira.push({ no, tip: t, t: 0, oto: true }); }

  /* ---------------- sipariş ---------------- */
  get calisir() { return !this.c.yikim?.liste.some((b) => b.yikik && Math.hypot(b.x + 206, b.z - 330) < 8); }
  /** @returns {string|null} olmadıysa nedeni */
  siparis(tip) {
    if (this.cevrimici) return 'Çevrimiçinde araçlar parkta hazır durur.'; if (!URETIM[tip]) return 'Bu araç yapılmıyor.'; if (!this.calisir) return 'Araç tesisi yıkık. Onarılmadan üretim yok.'; if (this.sira.filter((q) => !q.oto).length >= 4) return 'Tesisin elinde dört sipariş var, biri bitsin.';
    let no = this.bosYer(tip); if (no < 0) { /* kendiliğinden sıraya girmiş, başlanmamış işin yeri siparişe verilir */ const q = this.sira.find((s) => s.oto && this.sigar(s.no, tip)); if (!q) return tip === 'tir' ? 'Tır yalnız uzun park yerine sığar, orası dolu.' : 'Garajda bu araca uygun boş yer yok.'; no = q.no; this.sira.splice(this.sira.indexOf(q), 1); }
    const s = this.sira.findIndex((q) => q.oto), is = { no, tip, t: 0, oto: false }; s < 0 ? this.sira.push(is) : this.sira.splice(s, 0, is); this.c.hud.birlikSesi?.('Tesis', `${ARACLAR[tip].ad} siparişini aldık paşam.`); return null;
  }
  vazgec(q) { const i = this.sira.indexOf(q); if (i >= 0) this.sira.splice(i, 1); }
  /** Panel için: garajdaki her yer. */
  yerler() { return PARK_YERLERI.map((y, no) => { const a = this._arac(no), i = this._is(no), yl = this.yol.find((q) => q.no === no), bk = this.F.yerine.find((q) => q.no === no); if (yl) return { no, hal: 'yolda', tip: yl.a.tip, metin: yl.s ? 'yanaşıyor' : `yolda, ${Math.round(Math.hypot(yl.a.p.x - y.x, yl.a.p.z - y.z) / 10) * 10} m` }; if (a) { const u = Math.hypot(a.p.x - y.x, a.p.z - y.z); return { no, hal: 'dolu', tip: a.tip, metin: u > 6 ? `${Math.round(u)} m uzakta` : a.can < a.enCan * 0.95 ? `onarılıyor, %${Math.round(a.can / a.enCan * 100)}` : 'hazır' }; } if (i) return { no, hal: i === this.is ? 'yapiliyor' : 'sirada', tip: i.tip, oran: i === this.is ? i.t / URETIM[i.tip].t : 0, is: i, metin: i === this.is ? `yapılıyor, ${Math.max(1, Math.ceil(URETIM[i.tip].t - i.t))} sn` : i.oto ? 'sırada, tesis seçti' : 'sırada' }; if (bk) return { no, hal: 'bekler', metin: 'yer açılıyor' }; return { no, hal: 'bos', metin: 'boş' }; }); }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    const Y = this.Y; if (!Y) return; if (this.cevrimici) { Y.calisiyor = 0; return; } const k = this.c.oyuncu.konum; if (!Y.model && Math.hypot(k.x + 206, k.z - 330) < 260) { const a = aracKur('bozok', { no: '31' }); Y.modelKoy(a, null); } else if (Y.model && !Y.model.son && !this._mt) { this._mt = 1; const b = aracKur('diken', { no: '32' }); Y.model.son = b; b.kok.position.set(13.5, 0, 0.4); b.kok.traverse((n) => { n.raycast = () => {}; n.userData.birlestirme = false; }); Y.salon.add(b.kok); }
    Y.calisiyor = this.is && this.calisir ? 1 : 0; Y.guncelle(dt, k);
    if (!this.is && this.sira.length) this.is = this.sira.shift(); const I = this.is; if (I && this.calisir) { I.t += dt; if (I.t >= URETIM[I.tip].t && this._kapiBos()) { this.is = null; this._cikar(I); } }
    for (const q of [...this.yol]) this._yurut(q, dt);
  }
  _kapiBos() { const p = this.Y.cikis; return !this.yol.some((q) => q.a.canli && Math.hypot(q.a.p.x - p.x, q.a.p.z - p.z) < 16) && !this.F.liste.some((a) => !a.yok && Math.hypot(a.p.x - p.x, a.p.z - p.z) < 9); }
  _cikar(I) {
    const F = this.F, y = PARK_YERLERI[I.no], uz = F.uzaklik(this.Y.merkez) > 240 && F.uzaklik(y) > 240, p = this.Y.cikis; const a = F.ekle(I.tip, { x: uz ? y.x : p.x, z: uz ? y.z : p.z, yaw: uz ? y.yaw : -PI / 2, no: String(I.no + 11) }); a.parkNo = I.no; a._zemin(1, true); a._yaz(); if (!I.oto) this.c.hud.bildirim('ARAÇ HAZIR', uz ? `${a.ad} garajda` : `${a.ad} tesisten çıktı, garaja geliyor`, 'basari', 4200, 'arac-uretim'); if (uz) return;
    const o = p; this.yol.push({ a, no: I.no, t: 0, s: null, asama: 'cik' }); a.koltuk.surucu = 'npc'; ses.korna?.(o, a.T.d > 6); const z0 = this._serit(y); F.git(a, this.Y.kapiOnu.x, this.Y.kapiOnu.z, { hiz: 0.35, yakin: 4, bitti: () => { if (!a.canli) return; F.git(a, y.x + 11, z0, { hiz: 0.8, yakin: 5, bitti: () => { const q = this.yol.find((s) => s.a === a); if (q) q.vardi = true; } }); } });
  }
  _serit(y) { return y.serit ?? this.F.garaj.G?.serit ?? 74; }
  _yurut(q, dt) {
    const F = this.F, a = q.a, y = PARK_YERLERI[q.no], sil = () => this.yol.splice(this.yol.indexOf(q), 1); q.t += dt; if (!a.canli || a.yok || a.ters || F.binili === a || (a.koltuk.surucu && a.koltuk.surucu !== 'npc')) { if (a.koltuk.surucu === 'npc') a.koltuk.surucu = null; a.senaryo = null; sil(); return; }
    const yerine = () => { a.senaryo = null; a.gorev = null; a.koltuk.surucu = null; a.v = 0; a.donus = 0; a.kum.gaz = a.kum.don = 0; a.kum.el = true; a.p.x = y.x; a.p.z = y.z; a.yaw = a.dorseYaw = y.yaw; a._zemin(1, true); a._yaz(); sil(); };
    if (!q.s && (F.uzaklik(a.p) > 230 && F.uzaklik(y) > 230 ? q.t > 35 : q.t > 260)) { if (F.uzaklik(a.p) > 60 && F.uzaklik(y) > 60) { yerine(); return; } }
    if (!q.s && q.vardi) { a.gorev = null; q.s = { L: this._yanas(a, q.no), u: 0, v: Math.max(0, a.v), i: 0 }; a.senaryo = true; }
    const S = q.s; if (!S) return; const L = S.L, son = L.at(-1), geri = L[S.i][3], don = L.findIndex((e) => e[3]), ucu = geri ? son[4] : L[don - 1][4], kal = ucu - S.u, onde = L.find((e) => e[4] > S.u + 4.5) ?? son, bos = F.garaj._yolBos(a, onde[0], onde[1]), h = bos ? Math.min(geri ? 2.4 : 4.6, 0.35 + Math.sqrt(Math.max(0, kal) * 2.2)) : 0; S.bek = bos ? 0 : (S.bek ?? 0) + dt; if (S.bek > 4 && S.bek - dt <= 4 && F.uzaklik(a.p) < 80) ses.korna?.(a.p, a.T.d > 6); S.v += kistir(h - S.v, -4 * dt, 2.2 * dt); S.u += S.v * dt;
    if (kal < 0.05 || S.u >= ucu) { S.u = ucu; S.v = 0; if (geri) { yerine(); if (F.uzaklik(y) < 120) this.c.hud.birlikSesi?.('Şoför', 'Araç yerinde paşam.'); return; } S.dur = (S.dur ?? 0) + dt; if (S.dur > 0.7) { S.i = don; S.u += 0.02; } } while (S.i < L.length - 1 && L[S.i + 1][4] <= S.u) S.i++; F.garaj._koy(a, S, dt, geri ? -S.v : S.v);
  }
  /** Şeritten geçip geri geri yerine giren yol: [x, z, yaw, geri mi, uzaklık] */
  _yanas(a, no) {
    const y = PARK_YERLERI[no], z0 = this._serit(y), e = Math.sin(a.yaw) >= 0 ? 1 : -1, r = a.T.d > 7 ? 7.5 : 5.4, L = []; const ek = (P, T0, Q, T1, geri) => { for (let i = L.length ? 1 : 0; i <= 26; i++) { const t = i / 26, h = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = -2 * t ** 3 + 3 * t * t, d = t ** 3 - t * t, h1 = 6 * t * t - 6 * t, b1 = 3 * t * t - 4 * t + 1, d1 = 3 * t * t - 2 * t, dx = h1 * P[0] + b1 * T0[0] - h1 * Q[0] + d1 * T1[0], dz = h1 * P[1] + b1 * T0[1] - h1 * Q[1] + d1 * T1[1]; L.push([h * P[0] + b * T0[0] + c * Q[0] + d * T1[0], h * P[1] + b * T0[1] + c * Q[1] + d * T1[1], Math.atan2(dx, dz) + (geri ? PI : 0), geri]); } };
    const A0 = [a.p.x, a.p.z], by = e * (PI / 2 + 0.85), B = [y.x + e * r * 0.82, z0 - r * 0.12], m = Math.hypot(B[0] - A0[0], B[1] - A0[1]) || 1, bx = Math.sin(by), bz = Math.cos(by); ek(A0, [Math.sin(a.yaw) * m, Math.cos(a.yaw) * m], B, [bx * m * 0.8, bz * m * 0.8], false); const m2 = Math.hypot(y.x - B[0], y.z - B[1]) * 1.15; ek(B, [-bx * m2, -bz * m2], [y.x, y.z], [0, m2], true);
    let u = 0; for (let i = 0; i < L.length; i++) { if (i) u += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); L[i].push(u); } return L;
  }

  durumuVer() { return { is: this.is && [this.is.no, this.is.tip, Math.round(this.is.t), +this.is.oto], s: this.sira.map((q) => [q.no, q.tip, +q.oto]), y: this.yol.map((q) => q.no) }; }
  durumuYukle(d) {
    this.sifirla(); if (!d) return; const ok = (no, t) => PARK_YERLERI[no] && URETIM[t]; if (d.is && ok(d.is[0], d.is[1])) this.is = { no: d.is[0], tip: d.is[1], t: d.is[2] || 0, oto: !!d.is[3] }; for (const [no, tip, o] of d.s ?? []) if (ok(no, tip)) this.sira.push({ no, tip, t: 0, oto: !!o });
    for (const no of d.y ?? []) { const a = this._arac(no), y = PARK_YERLERI[no]; if (a && y) { a.p.x = y.x; a.p.z = y.z; a.yaw = a.dorseYaw = y.yaw; a._zemin(1, true); a._yaz(); } }
  }
}
