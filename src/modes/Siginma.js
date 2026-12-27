/* ============================================================
   Siginma.js — HERKES İÇERİ

   Telsizden "halkı sığınağa alın" denince görevliler çarşıya
   iner, köşede geri sayım başlar; kasabalı, esnaf ve hayvanlar
   halk sığınağına koşar. Sayım biterken kapı kapanır. Çık emri
   verilmeden kimse çıkmaz; düşman kapıyı kırmadıkça içerisi
   güvendedir.

   Askerler için aynı emir ana kışla sığınağına çalışır.
   Mahkûm hücreleri de burada tutulur.
   ============================================================ */
import * as THREE from 'three';
import { $, el, kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { Sehirli } from '../entities/Civilian.js';
import { yolla } from '../entities/Yuruyus.js';
import { GOREVLILER } from '../diyalog/Siginak.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KASABA = V(0, 0, 215);
const HAYVAN_YOLU = [[92, 215], [104, 218], [119, 234], [126, 244]];

export class Siginma {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; [this.H, this.A] = this.D.buyukSiginaklar; this.halk = 'yok'; this.sayac = 0; this.asker = 'yok'; this.sayacA = 0; this.mahkumlar = [];
    this.kutu = el('div', { id: 'siginak-sayac' }, this.sayY = el('b'), el('div', {}, this.sayBas = el('strong'), this.sayAlt = el('span'))); $('#hud').append(this.kutu); this._gorevliKur();
  }

  /* ---------------- görevliler ---------------- */
  _gorevliKur() {
    const H = this.H, A = this.A, koy = (kisi, konum, yaw, sig) => { const s = new Sehirli(kisi.tur ?? 'isci', this.D, { kisi, yer: { konum: konum.clone(), yaw, dukkan: 'resmi' } }); s.dogur(konum.clone()); s.yaw = s.hedefYaw = yaw; s.gorevli = sig; s.sorumlu = kisi.sorumlu; this.c.halk.siviller.push(s); this.D.kok.add(s.kok); return s; }, Y = (b, y) => b.aci + y;
    const [g1, g2, g3, dok, asc, ogr, tel, as1, as2, rev, kan] = GOREVLILER;
    this.gorevliler = [koy(g1, H.nobetler[0], Y(H, 0), 'halk'), koy(g2, H.nobetler[1], Y(H, 0), 'halk'), koy(g3, H.b.dunya(1.9, 0, 8.4), Y(H, Math.PI * 0.6), 'halk'), koy(dok, H.doktorYeri, Y(H, 1.2), 'halk'), koy(asc, H.asciYeri, Y(H, Math.PI), 'halk'), koy(ogr, H.ogretmen, Y(H, 1.4), 'halk'), koy(tel, H.telsizci, Y(H, 0.2), 'halk'), koy(as1, A.nobetler[0], Y(A, 0), 'asker'), koy(as2, A.gardiyan, Y(A, 0.4), 'asker'), koy(rev, A.doktorYeri, Y(A, 1.2), 'asker'), koy(kan, A.asciYeri, Y(A, Math.PI), 'asker')];
    this.rehber = this.gorevliler.slice(0, 2);
  }
  _soyle(m, ad = 'Sivil Savunma') { this.c.hud.birlikSesi?.(ad, m); }
  /** Kaçacak herkes: görevliler, resmî memurlar ve tedavidekiler dışında. */
  get kitle() { return this.c.halk.siviller.filter((s) => !s.gorevli && !s.uzman && s.resmi !== 'egitim' && !s.mahkum && !s.volk); }

  /* ---------------- halk: gir ---------------- */
  /** @returns {string|null} hata metni */
  halkGir() {
    if (this.c.modAdi !== 'cephe') return 'Şu an olmaz.'; if (this.c.isgal?.kapali) return 'Kasaba işgal altında, halk toplanamıyor.'; if (this.halk === 'gir') return 'Zaten topluyorlar.'; if (this.halk === 'iceride') return 'Halk zaten sığınakta.';
    const H = this.H; if (H.kapi.kirik) this._onar(H); if (!H.kapi.acik) H.kapi.degistir(); this.halk = 'gir'; this.ilk = this.sayac = 75; const Y = [...H.yerler].sort(() => Math.random() - 0.5); for (const y of H.yerler) y.dolu = null; let i = 0;
    for (const s of this.kitle) { if (s.esir || s.durumKodu) continue; this._al(s, Y[i++ % Y.length]); } this._hayvanGir(); ses.siren?.(KASABA, 12); ses.siren?.(H.disi, 12);
    this.rehber.forEach((g, n) => { g._yerE = g.yer; g.yer = null; g.tahliye = { asama: 'rehber', h: V(n ? 30 : -34, 0, 208) }; }); this._soyle('Emredersiniz komutanım, halkı topluyoruz. Kapı kapanana kadar içeride olacaklar.'); this._yaz(); this.c._oturumKaydet?.(); return null;
  }
  _al(s, y, yerinde = false) {
    s.tahliyeE ??= { yer: s.yer, oturak: s.oturak, durum: s.durumSivil, konum: s.konum.clone(), yolIndis: s.yolIndis }; s.konusmayiBitir?.(); s.siginiyor = null; s.evde = null; s.icerde = false; s.sohbetSure = 0; if (s.durumSivil === 'oturuyor') s.konum.y = this.D.zemin(s.konum.x, s.konum.y + 1, s.konum.z); s.yer = null; s.oturak = null; s.durumSivil = 'yuruyor'; if (s.govde) s.govde.position.y = 0;
    s.tahliye = { asama: 'kos', y, bek: rastgele(0, 5), hiz: rastgele(3.7, 4.6) }; y.dolu = s; if (yerinde) this._yerlestir(s);
  }
  _yerlestir(s) { const y = s.tahliye.y; s.tahliye.asama = 'icerde'; s.konum.copy(y.konum); s.hiz.set(0, 0, 0); if (y.otur) { s.oturak = { konum: y.konum.clone(), yaw: y.yaw }; s.durumSivil = 'oturuyor'; } else { s.konum.y = this.H.y; s.yer = { konum: s.konum.clone(), yaw: y.yaw }; } s.yaw = s.hedefYaw = y.yaw; s.kok.position.copy(s.konum); }
  /** Civilian.guncelle buradan sorar: koşulacak yer ve hız. */
  static adim(s, dt) {
    const T = s.tahliye; if (T.asama === 'icerde') return null; if ((T.bek = (T.bek ?? 0) - dt) > 0) return { dur: true }; const h = T.h ?? T.y.konum, u = Math.hypot(h.x - s.konum.x, h.z - s.konum.z); if (u < (T.asama === 'kos' ? 0.8 : 1.6)) { T.vardi = true; return { dur: true }; } const p = u > 2.5 ? yolla(s, h, dt) : h, dx = p.x - s.konum.x, dz = p.z - s.konum.z, m = Math.hypot(dx, dz) || 1; return { x: dx / m, z: dz / m, hiz: T.hiz ?? 4 };
  }

  /* ---------------- hayvanlar ---------------- */
  _hayvanGir(hemen = false) { const L = this.D.hayvanlar?.hayvanlar ?? [], Y = this.H.agil; L.forEach((h, i) => { if (h.olu) return; h.tahliyeE ??= h.konum.clone(); const y = Y[i % Y.length]; h.tahliye = { i: 0, son: V(y.x + isaretliRastgele(0.4), 0, y.z + isaretliRastgele(0.4)), hiz: rastgele(3.4, 4.8) }; if (hemen) { h.konum.copy(h.tahliye.son); h.tahliye.vardi = true; } }); }
  _hayvanAdim(dt) {
    const o = this.c.oyuncu.konum; for (const h of this.D.hayvanlar?.hayvanlar ?? []) { const T = h.tahliye; if (!T) continue; const P = T.don ? [...HAYVAN_YOLU].reverse() : HAYVAN_YOLU, p = P[T.i], x = p ? p[0] : T.son.x, z = p ? p[1] : T.son.z, dx = x - h.konum.x, dz = z - h.konum.z, u = Math.hypot(dx, dz); h.kok.visible = h.konum.distanceToSquared(o) < 8100;
      if (!T.vardi) { if (u < 1.2) { if (p) T.i++; else { T.vardi = true; if (T.don) { h.tahliye = null; h.tahliyeE = null; continue; } } } else { h.konum.x += dx / u * T.hiz * dt; h.konum.z += dz / u * T.hiz * dt; h.yon = Math.atan2(dx, dz); h.adimFaz += dt * T.hiz * 5; if (h.govde) { h.govde.position.y = Math.abs(Math.sin(h.adimFaz)) * 0.04; h.govde.rotation.z = Math.sin(h.adimFaz * 0.5) * 0.06; } } } else { h.adimFaz += dt; if (h.govde) { h.govde.position.y = Math.sin(h.adimFaz * 0.6) * 0.004; h.govde.rotation.z = 0; } }
      h.konum.y = this.D.zemin(h.konum.x, this.H.y + 0.6, h.konum.z); h.kok.position.copy(h.konum); h.kok.rotation.y = h.yon - Math.PI / 2; }
  }

  /* ---------------- halk: kapan ve çık ---------------- */
  _kapan() {
    const H = this.H, o = this.c.oyuncu.konum; for (const s of this.kitle) if (s.tahliye && s.tahliye.asama !== 'icerde') this._yerlestir(s); for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (h.tahliye && !h.tahliye.vardi) { h.konum.copy(h.tahliye.son); h.tahliye.vardi = true; } this.rehber.forEach((g) => { if (g._yerE) { g.yer = g._yerE; g._yerE = null; g.tahliye = null; g.konum.copy(g.yer.konum); } });
    this.halk = 'iceride'; if (H.kapi.acik && !H.kapi.kirik) { H.kapi.degistir(); ses.kapi?.('demir', false, H.onu); } this._soyle('Sığınağın kapılarını kapattık komutanım. Herkes içeride, hayvanlar da.'); if (o.distanceTo(H.onu) < 60) ses.isabet?.('metal', H.onu); this._yaz(); this.c._oturumKaydet?.();
  }
  halkCik() {
    if (this.halk !== 'iceride' && this.halk !== 'gir') return 'Halk zaten dışarıda.'; const H = this.H, rs = this.c.nukleer?.serpinti; if (rs?.tehlikeli(H.onu)) return `Dışarıda radyasyon var. Temizlenmesi yaklaşık ${rs.constructor.sureYaz(rs.temizlenme(H.onu))} sürer.`; if (!H.kapi.acik) { H.kapi.degistir(); ses.kapi?.('demir', true, H.onu); }
    this.halk = 'cik'; this.cikS = 100; for (const s of this.kitle) { if (!s.tahliye) continue; const e = s.tahliyeE; if (s.durumSivil === 'oturuyor') s.konum.y = H.y; s.yer = null; s.oturak = null; s.durumSivil = 'yuruyor'; if (s.govde) s.govde.position.y = 0; s.tahliye = { asama: 'cik', h: e.konum.clone(), bek: rastgele(0, 14), hiz: rastgele(1.7, 2.6) }; } for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (h.tahliye) h.tahliye = { don: true, i: 0, son: h.tahliyeE.clone(), hiz: 2.6 };
    this._soyle('Kapılar açıldı. Herkes evine dönebilir.'); this._yaz(); this.c._oturumKaydet?.(); return null;
  }
  _don(s) { const e = s.tahliyeE; s.tahliye = s.tahliyeE = null; if (!e) return; s.yer = e.yer; s.oturak = e.oturak; s.durumSivil = e.durum; s.yolIndis = e.yolIndis; if (e.yer || e.oturak) { s.konum.copy(e.konum); s.kok.position.copy(s.konum); } }
  _onar(S) { const k = S.kapi; k.kirik = false; k.can = 900; for (const q of k.kanatlar) { q.kopuk = false; q.yatma = 0; q.kanat.rotation.set(0, 0, 0); q.kanat.position.y = 0; } k.acik = true; k.oran = k.hedefOran = 1; k._aciyiUygula(1); k.kutu.pasif = true; }

  /* ---------------- askerler ---------------- */
  askerGir() {
    const b = this.c.birlik, A = this.A; if (!b) return 'Birlik yok.'; if (this.asker === 'gir' || this.asker === 'iceride') return 'Askerler zaten sığınakta.'; const L = b.askerler.filter((a) => a.canli && a.durumKodu === 'gorevde' && a.konum.z > -120 && !a._bs); if (!L.length) return 'Sığınağa alınacak asker yok.'; if (A.kapi.kirik) this._onar(A); if (!A.kapi.acik) A.kapi.degistir(); this.asker = 'gir'; this.ilkA = this.sayacA = 95; for (const y of A.yerler) y.dolu = null; const Y = A.yerler.filter((y) => !y.otur).concat(A.yerler.filter((y) => y.otur));
    L.forEach((a, i) => { const y = Y[i % Y.length]; y.dolu = a; a._bs = y; this.c.ordu.birak(a); b.emirVer(a, 'konumlan', y.konum.clone().setY(A.y)); }); ses.siren?.(V(0, 4, 30), 8); this._soyle('Bütün birlik ana sığınağa çekiliyor!', L[0].ad); this._yaz(); return null;
  }
  askerCik() {
    const b = this.c.birlik, A = this.A; if (this.asker === 'yok') return 'Askerler zaten görev yerinde.'; if (this.c.nukleer?.serpinti.tehlikeli(A.onu)) return `Dışarıda radyasyon var, yaklaşık ${this.c.nukleer.serpinti.constructor.sureYaz(this.c.nukleer.serpinti.temizlenme(A.onu))} daha beklemeliyiz.`; if (!A.kapi.acik) { A.kapi.degistir(); ses.kapi?.('demir', true, A.onu); } this.asker = 'yok'; for (const a of b.askerler) if (a._bs) { a._bs = null; a.gizli = false; b.emriKaldir(a); } this._soyle('Hatta dönüyoruz. Hadi, herkes yerine!', b.askerler.find((a) => a.canli)?.ad ?? 'Birlik'); this._yaz(); this.c._oturumKaydet?.(); return null;
  }
  _askerAdim(dt) {
    if (this.asker === 'yok') return; const L = this.c.birlik.askerler.filter((a) => a._bs), ic = L.filter((a) => a.konum.distanceToSquared(a._bs.konum) < 9 || (Math.abs(a.konum.y - this.A.y) < 1 && this.D.siginaktaMi(a.konum.x, a.konum.y, a.konum.z)));
    for (const a of L) a.gizli = ic.includes(a); if (this.asker !== 'gir') return; this.sayacA -= dt; if (ic.length < L.length && this.sayacA > 0) return; const o = this.c.oyuncu.konum; for (const a of L) if (!ic.includes(a) && a.konum.distanceTo(o) > 30) { a.konum.copy(a._bs.konum).setY(this.A.y); a.gizli = true; } else if (!ic.includes(a) && this.sayacA > -20) return; this.asker = 'iceride'; if (this.A.kapi.acik && o.distanceTo(this.A.esik) > 3) this.A.kapi.degistir(); this._soyle('Son adam da girdi, kapıyı kapattık komutanım.', L[0]?.ad ?? 'Birlik'); this._yaz(); this.c._oturumKaydet?.();
  }

  /* ---------------- kapı baskını ---------------- */
  _tehdit(dt) {
    if ((this._th = (this._th ?? 0) - dt) > 0) return; this._th = 0.5; for (const [S, ic] of [[this.H, this.halk === 'iceride'], [this.A, this.asker === 'iceride']]) {
      if (!ic) continue; const L = [...this.c.dalgalar.aktifDusmanlar, ...(this.c.isgal?.birlik ?? [])].filter((d) => d.canli && d.konum.distanceToSquared(S.onu) < (S === this.H ? 8100 : 1600)); let vuran = 0; for (const d of L) { const u = d.konum.distanceTo(S.onu); if (u < 7) vuran++; else if (S === this.H && !d.hedefDusman) (d._kusatmaHedefi ??= V()).copy(S.onu); }
      if (vuran && !S.kapi.acik && !S.kapi.kirik) { if (!this._kapS || this.c.zaman - this._kapS > 40) { this._kapS = this.c.zaman; this.c.hud.bildirim(S === this.H ? 'HALK SIĞINAĞININ KAPISINA DAYANDILAR' : 'SIĞINAĞIN KAPISINA DAYANDILAR', 'Kapı kırılırsa içerisi güvende olmaz', 'tehlike', 6000, 'sigkapi'); } ses.isabet?.('metal', S.onu); if (S.kapi.hasarAl(vuran * 9)) { this.c.hud.bildirim('KAPI KIRILDI', 'Düşman sığınağa giriyor', 'tehlike', 7000, 'sigkapi'); ses.patlama?.(S.onu, 0.5); } }
      if (S === this.H && S.kapi.kirik && L.some((d) => d.konum.distanceTo(S.esik) < 9) && Math.random() < 0.12) { const s = rastgeleSec(this.kitle.filter((q) => q.tahliye?.asama === 'icerde' && !q.durumKodu)); if (s) { s.oturak = s.yer = null; s.durumSivil = 'yuruyor'; s.konum.y = S.y; s.yaralan?.(S.esik); } } }
  }

  guncelle(dt) {
    if (this.c.modAdi !== 'cephe') return; this._askerAdim(dt); this._tehdit(dt); if (this.halk !== 'yok') this._hayvanAdim(dt);
    /* içerideyken açılan kapıyı görevli arkandan kapatır */ for (const [S, ic] of [[this.H, this.halk === 'iceride'], [this.A, this.asker === 'iceride']]) if (ic && S.kapi.acik && !S.kapi.kirik) { S._acikS = (S._acikS ?? 0) + dt; if (S._acikS > 5 && this.c.oyuncu.konum.distanceTo(S.b.dunya(0, 0, 12)) > 2.6) { S._acikS = 0; S.kapi.degistir(); ses.kapi?.('demir', false, S.onu); } } else S._acikS = 0;
    if (this.halk === 'gir') {
      this.sayac -= dt; let kalan = 0; const o = this.c.oyuncu.konum; for (const s of this.kitle) { const T = s.tahliye; if (!T || T.asama === 'icerde') continue; if (T.vardi || s.konum.distanceToSquared(T.y.konum) < 0.9) this._yerlestir(s); else kalan++; }
      /* oyuncunun görmediği yavaşlar son saniyelerde yetişmiş sayılır */ if (this.sayac < 22) for (const s of this.kitle) if (s.tahliye?.asama === 'kos' && s.konum.distanceTo(o) > 55 && Math.random() < dt * 0.35) this._yerlestir(s);
      if (kalan === 0 && this.sayac > 6) this.sayac = 6; if (this.sayac <= 0) this._kapan(); if ((this._sn ?? -1) !== Math.ceil(this.sayac)) { this._sn = Math.ceil(this.sayac); this._yaz(kalan); if (this._sn <= 5 && this._sn > 0) ses.arayuz('gez'); }
    } else if (this.halk === 'cik') { this.cikS -= dt; let n = 0; for (const s of this.kitle) { const T = s.tahliye; if (!T) continue; n++; if (T.vardi || this.cikS <= 0) this._don(s); } if (!n) { this.halk = 'yok'; for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (h.tahliye) { h.konum.copy(h.tahliyeE); h.tahliye = h.tahliyeE = null; } } }
    else if (this.asker === 'gir' && (this._sn2 ?? -1) !== Math.ceil(this.sayacA)) { this._sn2 = Math.ceil(this.sayacA); this._yaz(); }
  }
  _yaz(kalan = null) {
    const g = this.halk === 'gir', a = !g && this.asker === 'gir'; this.kutu.classList.toggle('acik', g || a); if (!g && !a) return; const s = Math.max(0, Math.ceil(g ? this.sayac : this.sayacA)); this.sayY.textContent = `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; this.kutu.classList.toggle('az', s <= 10); this.sayBas.textContent = g ? 'Halk sığınağa giriyor' : 'Birlik sığınağa çekiliyor'; this.sayAlt.textContent = g ? (kalan === null ? 'Görevliler çarşıya indi' : kalan ? `Dışarıda ${kalan} kişi kaldı` : 'Herkes içeride, kapı kapanıyor') : `Dışarıda ${this.c.birlik.askerler.filter((q) => q._bs && !q.gizli).length} asker kaldı`;
  }

  /* ---------------- mahkûmlar ---------------- */
  /** Esir alınan komutan: seçilen sığınağın hücresine konur. */
  mahkumEt(kisi, no = null) {
    const var_ = this.mahkumlar.find((q) => q.kisiK === kisi.k); if (var_) return var_;
    const y = this.A.hucreler[no ?? (this.mahkumlar.length % 2)], s = new Sehirli(kisi.tur ?? 'isci', this.D, { kisi, yer: { konum: y.konum.clone(), yaw: y.yaw, dukkan: 'resmi' } }); s.dogur(y.konum.clone()); s.yaw = s.hedefYaw = y.yaw; s.mahkum = true; s.kisiK = kisi.k; this.c.halk.siviller.push(s); this.D.kok.add(s.kok); this.mahkumlar.push(s); return s;
  }
  mahkumBirak(s) { const L = this.c.halk.siviller, i = L.indexOf(s); if (i >= 0) L.splice(i, 1); this.D.kok.remove(s.kok); this.mahkumlar = this.mahkumlar.filter((q) => q !== s); }

  durumuVer() { return { h: this.halk === 'gir' ? 'iceride' : this.halk === 'cik' ? 'yok' : this.halk, a: this.asker === 'gir' ? 'iceride' : this.asker }; }
  durumuYukle(k) {
    this.sifirla(); if (!k) return; if (k.h === 'iceride') { const Y = this.H.yerler; let i = 0; for (const s of this.kitle) if (!s.esir && !s.durumKodu) this._al(s, Y[i++ % Y.length], true); this._hayvanGir(true); this.halk = 'iceride'; const q = this.H.kapi; if (!q.kirik) { q.acik = false; q.hedefOran = q.oran = 0; q._aciyiUygula(0); q.kutu.pasif = false; } }
    if (k.a === 'iceride') { const Y = this.A.yerler.filter((y) => !y.otur).concat(this.A.yerler.filter((y) => y.otur)); this.c.birlik.askerler.filter((a) => a.canli && a.durumKodu === 'gorevde' && a.konum.z > -120).forEach((a, i) => { const y = Y[i % Y.length]; a._bs = y; a.gizli = true; a.konum.copy(y.konum).setY(this.A.y); this.c.birlik.emirVer(a, 'konumlan', a.konum.clone()); }); this.asker = 'iceride'; }
  }
  sifirla() { for (const s of this.c.halk?.siviller ?? []) if (s.tahliye || s.tahliyeE) { if (s._yerE) { s.yer = s._yerE; s._yerE = null; s.tahliye = null; } else this._don(s); } for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (h.tahliyeE) { h.konum.copy(h.tahliyeE); h.tahliye = h.tahliyeE = null; } for (const a of this.c.birlik?.askerler ?? []) if (a._bs) { a._bs = null; a.gizli = false; } for (const s of [...this.mahkumlar]) this.mahkumBirak(s); this.halk = this.asker = 'yok'; for (const S of [this.H, this.A]) if (!S.kapi.acik) { S.kapi.acik = true; S.kapi.hedefOran = S.kapi.oran = 1; S.kapi._aciyiUygula(1); S.kapi.kutu.pasif = true; } this._yaz(); }
}
void kistir; void oyun;
