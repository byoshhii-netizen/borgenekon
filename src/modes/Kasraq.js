/* ============================================================
   Kasraq.js — ÇÖLÜN GENERALİ

   Volkarya'nın batısındaki üçüncü ülke. Kanunu eski, sokağı toprak,
   ordusu yarı milis; başında generaller konseyinin çıkardığı tek
   adam var. İki komşusuna da düşman, ama hesabını bilir: işine
   gelirse biriyle el sıkışır.

     güç        petrolü, cephanesi, roket birliği (tesis vurulunca düşer)
     saldırı    roket yağmuru, kamyonet baskını, tünelden sızma, füze
                (insansız uçağı yoktur)
     ittifak    yok · bizimle (biz) · Volkarya ile (volk)
     fetih      saraydaki bayrak bizim olunca şehir bizim; tüneller
                yıkılmadıkça içeriden baskın sürer

   Mektupları diyalog/MektuplarKasraq.js'tedir; trafiği Devlet.js işletir.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { Tuneller } from './Tuneller.js';
import { UlkeFilosu } from '../entities/UlkeFilosu.js';
import { erOturt } from '../entities/OturanEr.js';
import { Sehirli } from '../entities/Civilian.js';
import { KAS_SOZ } from '../entities/KasraqTurleri.js';
import { KAS_PARK, RIMAL } from '../world/KasraqUlke.js';
import { sancakDokusu } from '../world/Sancak.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const ADLAR = ['General Harrak el-Rimali', 'General Numan el-Sahra', 'General Dayf el-Kum', 'General Sâbir el-Vaha'];
const ETKI = { kfuze: 'Balistik füze atamayacaklar', kcephane: 'Milisin mermisi azalacak', kroket: 'Roket arabaları sustu', kpetrol: 'Kamyonetleri kuru kaldı' };
const BOYA = [0xd8d2c2, 0xcbbf9e, 0xe4e0d6, 0xb9a87e, 0xd8d2c2, 0x9c8c66];

export class Kasraq {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.u = this.D.kasraq; this.filo = new UlkeFilosu(cephe.filo, { taraf: 'kas', yerler: KAS_PARK, uretim: () => this.ayakta('kpetrol') && !this.fetih, boya: (y, i) => ({ renk: BOYA[i % 6], ulke: 'kas' }) }); cephe.filo.parklar.push(this.filo);
    this.halk = []; this.garnizon = []; this.kol = []; this._sifir(); this.tunel = new Tuneller(cephe, this);
    this.u.kosul = (k) => { const t = this.tunel.kosul(k); if (t !== null) return t; if (k === 'kasBizde') return this.fetih; return true; };
    for (const t of this.u.tesisler) if (t.enCan) this.u.etkilesimler.push({ tur: 'sabotaj', tesis: t, konum: t.konum.clone(), yaricap: t.r + 2.5, metin: `PATLAYICI YERLEŞTİR · ${t.ad}` });
    const asil = this.u.etkilesimBul.bind(this.u); this.u.etkilesimBul = (k) => { const e = asil(k); if (!e) return null; if (e.tur === 'sabotaj' && (e.tesis.can <= 0 || e.tesis.fitil || this.dost)) return null; if (e.tur === 'kasBayrak' && (this.fetih || this.dost)) return null; if (e.tur === 'ganimetKas' && this.dost) return null; return e; };
    /* füze, bomba, uçak: hepsi buradan geçer */ const M = cephe.maresal, v = M.vurus.bind(M); M.vurus = (p, R, h) => { v(p, R, h); if (p.x < -950) this.vurus(p, R, h); };
  }
  _sifir() { this.iliski = -45; this.ilV = -55; this.ittifak = 'yok'; this.guc = 80; this.ateskes = 0; this.fetih = false; this.gOldu = false; this.vekil = 0; this.adNo = 0; this.korku = 20; this.sonraki = rastgele(260, 420); this.oteki = rastgele(300, 520); this.camiAd = null; this.yer = 'kasr'; this.yerS = 90; this.acik = false; this.gNesne = null; this.baskinN = 0; this.direnis = rastgele(200, 320); }
  sifirla() { this._topla(); for (const k of this.kol) k.er?.kaldir(); this.kol.length = 0; this.filo.sifirla(); for (const t of this.u.tesisler) { if (t.enCan) t.can = t.enCan; t.onarim = 0; t.fitil = 0; this.u.yaraKapat(t); } this._sifir(); this.tunel.sifirla(); this.u.camiAdi(null); this.u.bayrakDegis(null); }

  /* ---------------- durum ---------------- */
  get ad() { return this.vekil > 0 ? 'Vekil General' : ADLAR[this.adNo % ADLAR.length]; }
  get iliskiAd() { const i = this.iliski; return this.fetih ? 'Yönetimimizde' : this.ittifak === 'biz' ? 'Müttefik' : i > 45 ? 'Sıcak' : i > 15 ? 'Ilımlı' : i > -15 ? 'Tartışmalı' : i > -50 ? 'Düşmanca' : 'Kan davası'; }
  /** Askerleri bize ateş etmez. */
  get dost() { return this.fetih || this.ittifak === 'biz' || this.iliski > 25 && this.ateskes > 0; }
  tesis(id) { return this.u.tesisler.find((t) => t.id === id); }
  ayakta(id) { return (this.tesis(id)?.can ?? 1) > 0; }
  degis(n, neden) { const e = this.iliski; this.iliski = kistir(this.iliski + n, -100, 100); const f = this.iliski - e; if (Math.abs(f) >= 0.5) this.c.hud.itibarOynat?.('kasraq', f); void neden; }
  soyle(m, sn = 4600) { this.c.hud.altyazi(`${this.ad.toLocaleUpperCase('tr-TR')} (yakalanan telsiz): ${m}`, sn); ses.telsiz?.(true); setTimeout(() => ses.telsiz?.(false), 500); }
  /** Askerin bağırışı: Arapçası, altında anlamı. */
  haykir(k, d = null) { if ((this._hy ?? 0) > this.c.zaman) return; this._hy = this.c.zaman + rastgele(9, 16); const o = this.c.oyuncu.konum; if (d && d.konum.distanceTo(o) > 70) return; const [ar, tr] = rastgeleSec(KAS_SOZ[k]); this.c.hud.altyazi(`${ar}  (${tr})`, 3000); ses.bagir?.(d?.konum); }

  /* ---------------- hasar ---------------- */
  vurus(p, R, h) { if (this.tunel.vurus(p, R)) this._kizdi(4); for (const t of this.u.tesisler) if (t.enCan && Math.hypot(t.konum.x - p.x, t.konum.z - p.z) < t.r + R * 0.3) this.tesisVur(t, h * 1.2); for (const m of this.u.ucaksavarlar ?? []) if (m.canli && Math.hypot(m.konum.x - p.x, m.konum.z - p.z) < R) { m.canli = false; m.onarim = 420; m.egim.rotation.x = -0.3; } if (Math.hypot(p.x - RIMAL.x, p.z - RIMAL.z) < 110) this._kizdi(3); }
  _kizdi(n) { if (this.ittifak === 'biz') { this.ittifak = 'yok'; this.c.hud.bildirim('İTTİFAK BOZULDU', 'Kasraq\'ı vurdun. General bunu unutmaz.', 'tehlike', 7000, 'kasraq'); n += 30; } this.ateskes = 0; this.degis(-n); this.sonraki = Math.min(this.sonraki, rastgele(50, 110)); this._dostDegisti(); }
  tesisVur(t, h) {
    if (!t?.enCan || t.can <= 0) return; t.can -= h; if (t.can > 0) return; t.can = 0; t.onarim = 3; this.u.yaraAc(t); const n = t.id === 'kcephane' || t.id === 'kpetrol' ? 7 : 3; for (let i = 0; i < n; i++) setTimeout(() => { if (!this.c.aktif) return; const p = V(t.konum.x + isaretliRastgele(t.r * 0.6), t.konum.y + rastgele(0.5, 4), t.konum.z + isaretliRastgele(t.r * 0.6)); this.c.havaDestegi._patlamaEfekti(p, 11); this.c.dalgalar.alanHasari(p, 9, 160, {}); const u = this.c.oyuncu.konum.distanceTo(p); if (u < 9) this.c.oyuncu.hasarAl(90 * (1 - u / 9), p, 'patlama'); }, i * rastgele(180, 420));
    this.guc = Math.max(5, this.guc - 14); this._kizdi(9); oyun.paraEkle?.(2600, 'sabotaj'); this.c.hud.bildirim(`${t.ad} HAVAYA UÇTU`, `${ETKI[t.id] ?? 'Kasraq bir yanından vuruldu'} · +2.600 ₺`, 'basari', 7000, 'tesis' + t.id);
  }
  baskinci() { }

  /* ============================================================
     Saldırı
     ============================================================ */
  _hedefler() { const c = this.c, A = (c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi && !a.siginakIzni), L = []; for (const a of A) L.push({ p: () => a.konum, canliMi: () => a.canli, w: 1 }); for (const b of c.ozSavunma?.L ?? []) if (b.can > 0) L.push({ p: () => b.konum, canliMi: () => b.can > 0, w: 2 }); for (const p of c.sanayi?.hedefler?.() ?? []) L.push({ p: () => p, w: 1.5 }); for (const a of c.filo.liste) if (!a.volk && a.canli && !a.yok && a.p.z < 130 && a.p.z > -100) L.push({ p: () => a.p, canliMi: () => a.canli, w: a.T.tur === 'tank' ? 2.4 : 1.2 }); if (c.algi?.bilinen?.(30) && c.oyuncu.konum.y > -30) L.push({ p: () => c.oyuncu.konum, w: 2.2 }); if (!L.length) L.push({ p: () => V(0, this.D.yukseklik(0, 18), 18), w: 1 }); return L; }
  _sec(L) { let t = Math.random() * L.reduce((x, y) => x + y.w, 0); for (const q of L) if ((t -= q.w) <= 0) return q; return L[0]; }
  /** Bir saldırı başlatır. tur verilmezse gücüne göre seçer. @returns {string|null} */
  saldir(tur = null, k = 1) {
    if (this.c.modAdi !== 'cephe' || this.fetih) return null; const c = this.c; if (tur === 'cerad' || tur === 'baz') tur = 'roket'; if (!tur) { const L = [['roket', this.ayakta('kroket') ? 3.6 : 0], ['kamyonet', this.ayakta('kpetrol') && this.filo.say('pikap') ? 2.4 : 0], ['tunel', this.tunel.saglam.length ? 2.4 : 0], ['fuze', this.ayakta('kfuze') && this.guc > 35 ? 1.4 : 0]].filter(([a, w]) => w > 0 && a !== this._sonTur); if (!L.length) return null; let t = Math.random() * L.reduce((x, y) => x + y[1], 0); for (const [a, w] of L) if ((t -= w) <= 0) { tur = a; break; } tur ??= L[0][0]; } this._sonTur = tur; this.baskinN++; const g = c.takvim?.gun ?? 1;
    if (tur === 'roket') { const L = this._hedefler(), n = Math.min(14, Math.round((6 + Math.min(4, g) + this.guc / 30) * k)), H = [this._sec(L), this._sec(L)]; for (const q of H) c.dusmanFuze.salvo(Math.ceil(n / 2), 'kas', { kucuk: true, h: () => q.p() }); c.hud.bildirim('ROKET YAĞMURU', 'Kasraq çok namlularla dövüyor, üstü kapalı bir yere gir', 'tehlike', 6200, 'roketyag'); if (Math.random() < 0.7) this.soyle(rastgeleSec(['Boruları doldurun. Saymakla bitmesin.', 'Yağmur çöle değil, onlara yağsın.', 'Pahalı füzelerini ucuz demire harcatın.'])); }
    else if (tur === 'kamyonet') { if (!this._kolKur(1 + (g > 2 ? 1 : 0) + (Math.random() < 0.5 ? 1 : 0), 1 + (g > 3 ? 1 : 0))) return null; this.soyle(rastgeleSec(['Kaçak yoldan gidin. Işıkları söndürün.', 'Batı kanadı uyuyor. Uyandırmadan geçin.'])); }
    else if (tur === 'tunel') { const t = this.tunel.baskin(4 + Math.min(4, g) + (Math.random() * 3 | 0), V(-150 + isaretliRastgele(30), 0, 26 + isaretliRastgele(14))); if (!t) return null; }
    else if (tur === 'fuze') { c.dusmanFuze.salvo(1 + (g > 3 ? 1 : 0), 'kas'); this.guc -= 5; }
    return tur;
  }
  /** Kamyonet kolu: uçaksavarlılar ateş eder, boşlar adam indirir. */
  _kolKur(si, bo) {
    const L = []; for (let i = 0; i < si; i++) { const a = this.filo.al(['pikap', 'samum', 'yagmur', 'pikap', 'samum'][i % 5]) ?? this.filo.al('pikap'); if (a) L.push([a, 0]); } for (let i = 0; i < bo; i++) { const a = (i % 2 ? this.filo.al('deve') : null) ?? this.filo.al('pikapbos') ?? this.filo.al('deve'); if (a) L.push([a, 6]); } if (!L.length) return 0; const no = this.kol.length;
    L.forEach(([a, n], i) => { const s = { a, no: no + i, yuk: n, hal: 'yol', i: 0, t: 0, er: n ? erOturt(a, n, 'kasMilis', this.D) : a.tip === 'pikap' ? erOturt(a, 1, 'kasMakineli', this.D) : null, D: [] }; a.kasKol = s; a.z = { hal: 'yol', no: i, t: 0, yuk: 0, ates: 3, hb: 1 }; s.bas = 0.1 + i * 2.3; this.kol.push(s); }); return L.length;
  }
  _rota() { return this._rt ??= [...this.u.kacakYol].reverse().map(([x, z]) => V(x, 0, z)).filter((p) => p.x < -225); }
  _sonraki(s) {
    const R = this._rota(), a = s.a; if (!a.canli) return; if (s.i < R.length) { const p = R[s.i++]; this.c.filo.git(a, p.x, p.z, { hiz: 1, yakin: 11, bitti: () => s.hal === 'yol' && this._sonraki(s) }); return; }
    const y = this.D.yolAgi.acikYer(-150 + (s.no % 3) * 22, -64 + (s.no % 2) * 20, 16, true) ?? V(-150, 0, -60); this.c.filo.git(a, y.x, y.z, { hiz: 0.9, yakin: 7, bitti: () => { s.hal = 'savas'; s.t = 0; } });
  }
  _kolYurut(dt) {
    const c = this.c; for (const s of [...this.kol]) {
      const a = s.a; s.t += dt; if (!a.canli || a.yok || a.ters || !a.volk) { s.er?.kaldir(); this.kol.splice(this.kol.indexOf(s), 1); a.kasKol = null; if (s.yuk > 0) { c.dalgalar.oldurulen += s.yuk; c.hud.bildirim('KAMYONET İMHA', `Kasasındaki ${s.yuk} milis hatta varamadı`, 'basari', 3800, 'kolimha'); } else if (a.ulke === 'kas' && !a.canli) c.hud.bildirim('UÇAKSAVARLI KAMYONET İMHA', '+900 ₺', 'basari', 3400, 'kolimha'), oyun.paraEkle?.(900, 'zirhli'); continue; }
      if (s.bas > 0 && (s.bas -= dt) <= 0) this._sonraki(s);
      a.bilinir = c.filo.uzaklik(a.p) < 190; if (!s.bil && a.p.x > -950 && a.p.z > -230) { s.bil = true; if (!this._kbil || this._kbil < c.zaman) { this._kbil = c.zaman + 60; c.hud.bildirim('BATIDAN KOL GELİYOR', 'Kasraq kamyonetleri kaçak yoldan yaklaşıyor', 'tehlike', 6000, 'kaskol'); } }
      if (a.m.kule && s.hal !== 'don' && a.p.z > -170) c.zirhli._ates(a, dt, true);
      if (s.hal === 'yol' && s.t > 150) { s.hal = 'savas'; s.t = 0; a.gorev = null; }
      if (s.hal === 'savas') { a.kum.el = true; if (s.yuk > 0) { if ((s.ara = (s.ara ?? 0.4) - dt) <= 0 && c.dalgalar.aktifDusmanlar.length < 46) { s.ara = 0.5; const n = a.dunya(isaretliRastgele(1.1), 0, -(a.T.d / 2 + 1.4), V()), y = this.D.yolAgi.acikYer(n.x, n.z, 9, true)?.clone(); if (y) { y.y = this.D.yukseklik(y.x, y.z); s.yuk--; s.er?.say(s.yuk); const d = c.dalgalar.dogurTur(rastgeleSec(['kasMilis', 'kasMilis', 'kasMakineli', 'kasRoketci']), y); d.sizmaz = true; d.olay = 'kasraq'; d.gorevYeri = V(-110 + isaretliRastgele(22), 0, 18 + isaretliRastgele(12)); s.D.push(d); c.filo.kapilar.dusman(d, a, s.yuk); this.haykir('temas', d); } } } else if (s.t > (a.m.kule ? 75 : 8)) this._kolDon(s); }
    }
  }
  _kolDon(s) { s.hal = 'don'; s.er?.kaldir(); s.er = null; const i = this.kol.indexOf(s); if (i >= 0) this.kol.splice(i, 1); s.a.kasKol = null; this.filo.don(s.a); }

  /** Müttefikken: baskında yardıma gelir. */
  destek() {
    const c = this.c, D = c.dalgalar.aktifDusmanlar.filter((q) => !q.garnizon && !q.olay && q.konum.z < 40); if (!this.ayakta('kroket') || (!D.length && !c.zirhli.kol.length)) return false; const H = []; for (const a of c.zirhli.kol) if (a.canli) H.push({ p: () => a.p, canliMi: () => a.canli }); for (let i = 0; i < 4 && D.length; i++) { const q = rastgeleSec(D); H.push({ p: () => q.konum, canliMi: () => q.canli }); }
    const uygun = H.filter((h) => { const p = h.p(); return !(c.birlik?.askerler ?? []).some((a) => a.canli && a.konum.distanceTo(p) < 14) && c.oyuncu.konum.distanceTo(p) > 16; }); if (!uygun.length) return false; for (const q of uygun.slice(0, 4)) c.dusmanFuze.salvo(2, 'kas', { kucuk: true, biz: true, h: () => q.p() }); c.hud.bildirim('KASRAQ YARDIMDA', 'Roketleri Volkarya kolunun üstüne düşüyor', 'basari', 5200, 'kasdestek'); return true;
  }
  /** İki komşu birbirine girer: biz yalnız dumanı görürüz. */
  _oteki() {
    const M = this.c.maresal, c = this.c; if (this.fetih || this.ittifak === 'volk' || this.ilV > 5 || !this.ayakta('kroket') || c.devlet.yonetimde) return; const T = M.u.tesisler.filter((t) => t.enCan && t.can > 0 && t.id !== 'saray'); if (!T.length) return; const t = rastgeleSec(T); c.dusmanFuze.salvo(4 + (Math.random() * 3 | 0), 'kas', { kucuk: true, biz: true, h: t.konum }); this.ilV = kistir(this.ilV - 5, -100, 100); M.muhimmat = Math.max(4, M.muhimmat - 6); M.moral = kistir(M.moral - 2, 5, 100); M.tesisVur !== undefined && (t.can -= Math.min(t.can - 20, 90)); if (Math.random() < 0.75) c.hud.altyazi(rastgeleSec(['TELSİZ: Kasraq bu gece Volkarya\'yı dövüyor paşam, biz seyrediyoruz.', 'TELSİZ: Batıdan kalkan roketler bize gelmiyor, Drenova\'ya düşüyor.', 'TELSİZ: İki komşu yine birbirine girdi. Dumanı buradan görünüyor.']), 4600);
  }

  /* ============================================================
     Şehirleri: nöbetçi, halk, general
     ============================================================ */
  _plan() {
    const n = this.u.noktalar, P = [], ek = (t, x, z, o = {}) => P.push({ t, x, z, ...o }); for (const z of [-1212, -1228]) { ek('kasMilis', -1122, z); ek('kasMilis', -1132, z + 3); } ek('kasMakineli', -1116, -1220); ek('kasNisanci', -1160, -1160); for (const [x, z] of [[-1226, -1206], [-1250, -1226], [-1192, -1218], [-1210, -1260], [-1270, -1220]]) ek('kasMilis', x, z); ek('kasRoketci', -1222, -1236);
    const k = n.kasr; for (const s of [-1, 1]) { ek('kasMuhafiz', k.x + 3, k.z + s * 3); ek('kasMuhafiz', k.x + 9, k.z + s * 8); } const g = this._gYer(); if (!this.gOldu && this.vekil <= 0) P.unshift({ t: 'kasGeneral', x: g.x, z: g.z, y: g.y, gen: 1 }, { t: 'kasMuhafiz', x: g.x + 1.8, z: g.z + 1.6, y: g.y }, { t: 'kasOperator', x: g.x - 1.8, z: g.z + 1.8, y: g.y });
    ek('kasMilis', n.ictima.x - 6, n.ictima.z); ek('kasMilis', n.ictima.x + 2, n.ictima.z + 3); ek('kasMakineli', n.ictima.x + 7, n.ictima.z - 4); ek('kasRoketci', n.kisla.x, n.kisla.z); ek('kasMuhafiz', -1376, -1252); ek('kasMilis', -1432, -1180); ek('kasMilis', -1448, -1176); ek('kasRoketci', n.roket.x, n.roket.z); ek('kasMilis', n.roket.x - 34, n.roket.z - 4); ek('kasMuhafiz', n.roket.x + 14, n.roket.z); ek('kasMilis', -1176, -1336); ek('kasMilis', -1130, -1044); return P;
  }
  _gYer() { const n = this.u.noktalar; return { kasr: n.general, meydan: V(-1232, n.kasr.y, -1214), ordugah: V(n.ictima.x, n.ictima.y, n.ictima.z - 3), pist: V(n.roket.x + 4, n.roket.y, n.roket.z + 2) }[this.yer] ?? n.general; }
  _topla() { for (const q of this.garnizon) if (q.canli) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } this.garnizon.length = 0; this.kuyruk = null; this.acik = false; this.gNesne = null; this._alarm = false; for (const h of [...this.halk, ...(this.nobetci ?? [])]) h.kok.visible = false; }
  _dostDegisti() { if (this._dostS === this.dost) return; this._dostS = this.dost; if (this.acik) { this._topla(); } }
  _sehir(dt) {
    const c = this.c, o = c.oyuncu.konum; let en = o; for (const a of c.birlik?.askerler ?? []) if (a.orduG && a.canli && a.konum.x < en.x) en = a.konum; const ic = en.x < -992 && en.y > -30; this._dostDegisti();
    if (ic && !this.acik) { this.acik = true; this._halkKur(); if (!this.dost) this.kuyruk = this._plan().filter((s) => !(this._olenN > this.c.zaman && Math.random() < 0.6)); else this._nobetciKur(); } if (!ic && this.acik && en.x > -965) { if (this.garnizon.filter((q) => !q.canli).length > 12) this._olenN = this.c.zaman + 500; this._topla(); return; }
    if (this._hk?.length && (this._hs = !this._hs)) this._hk.shift()(); if (!this.acik) return;
    if (this.kuyruk?.length && (this._gs = (this._gs ?? 0) - dt) <= 0) { this._gs = 0.12; const s = this.kuyruk.shift(), y = s.y !== undefined ? V(s.x, s.y, s.z) : this.D.yolAgi.acikYer(s.x, s.z, 9, true)?.clone(); if (y) { const g = c.dalgalar.dogurTur(s.t, y, { nobet: true, gorus: s.t === 'kasNisanci' ? 72 : 44 }); g.garnizon = y.clone(); g.sizmaz = true; this.garnizon.push(g); if (s.gen) { this.gNesne = g; g.turAd = this.ad; } } }
    if ((this._al = (this._al ?? 0) - dt) <= 0) {
      this._al = 0.7; const A = (c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi && a.konum.x < -992); for (const q of this.garnizon) if (q.canli && q.nobet && A.some((a) => { const u = a.konum.distanceTo(q.konum); return u < q.nobet.gorus && (u < 12 || this.D.gorusAcikMi(V(q.konum.x, q.konum.y + 1.6, q.konum.z), V(a.konum.x, a.konum.y + 1.3, a.konum.z))); })) q.alarmVer();
      const U = this.garnizon.filter((q) => q.canli && !q.nobet); if (U.length && !this._alarm) { this._alarm = true; ses.siren?.(V(-1240, 8, -1220), 9); this._kizdi(8); c.hud.bildirim('RİMAL ALARMDA', 'Milis silah başına koşuyor', 'tehlike', 4600, 'garnizon'); this.haykir('temas', U[0]); } for (const q of this.garnizon) if (q.canli && q.nobet && q !== this.gNesne && U.some((w) => w.konum.distanceToSquared(q.konum) < 2100)) q.alarmVer();
      /* ordugâhtan takviye */ if (this._alarm && (this._tk = (this._tk ?? 14) - 0.7) <= 0 && this.guc > 12 && this.garnizon.filter((q) => q.canli).length < 24) { this._tk = rastgele(12, 20); const k = this.u.noktalar.kisla, H = A[0]?.konum ?? o; for (let i = 0; i < 4; i++) { const y = this.D.yolAgi.acikYer(k.x + (i - 1.5) * 2, k.z, 8, true); if (!y) continue; const g = c.dalgalar.dogurTur(rastgeleSec(['kasMilis', 'kasMilis', 'kasMakineli', 'kasRoketci', 'kasMuhafiz']), y.clone()); g.sizmaz = true; g.garnizon = V(H.x + isaretliRastgele(14), 0, H.z + isaretliRastgele(14)); this.garnizon.push(g); this.guc -= 0.8; } }
    }
    this.yerS -= dt; if (this.yerS <= 0) { this.yerS = rastgele(90, 170); this.yer = rastgeleSec(['kasr', 'kasr', 'meydan', 'ordugah', 'pist']); if (this.gNesne?.nobet) { const y = this._gYer(); if (this.gNesne.konum.distanceTo(o) > 90) { this.gNesne.nobet.x = y.x; this.gNesne.nobet.z = y.z; } } }
    const G = this.gNesne; if (G && !G.canli && G.can <= 0 && !this.gOldu) this._generalOldu(); else if (G?.canli && !this.teslimT) { if (!G._t) { G._t = 1; const f = G.hasarAl.bind(G); G.hasarAl = (h, ...a) => { if (G.canli && h < 1e4 && G.can - h < (G.enFazlaCan ?? 300) * 0.3) { G.can = Math.max(1, (G.enFazlaCan ?? 300) * 0.3); this._teslim(G); return { oldurdu: false, hasar: 0 }; } return f(h, ...a); }; } }
    for (const h of this.halk) h.guncelle(dt, { zaman: c.zaman, oyuncu: c.oyuncu }); for (const h of this.nobetci ?? []) if (h.kok.visible) h.guncelle(dt, { zaman: c.zaman, oyuncu: c.oyuncu });
  }
  _generalOldu() { this.gOldu = true; this.vekil = 3; this.guc = Math.max(8, this.guc - 25); this._kizdi(30); const ad = ADLAR[this.adNo % ADLAR.length]; oyun.paraEkle?.(12000, 'maresal'); this.c.hud.bildirim(`${ad.toLocaleUpperCase('tr-TR')} ÖLDÜ`, 'Kasraq üç gün başsız · +12.000 ₺', 'basari', 8000, 'kasgeneral'); }
  _teslim(G) {
    if (this.teslimT) return; this.teslimT = true; const c = this.c, ad = this.ad, kalk = () => { G.canli = false; G.can = 0; G.kok.visible = false; G.olumZamani = 20; this.gOldu = true; this.vekil = 4; this.gNesne = null; }; G.donuk = 60; this.c.hud.altyazi(`${ad.toLocaleUpperCase('tr-TR')}: Yeter! كفى! Silahım yerde.`, 4200);
    setTimeout(() => { if (!c.aktif) return; c.hizliSecim.ac({ baslik: `${ad} teslim oldu`, vazgec: false, secenekler: [{ ad: 'Esir al', not: 'Ana sığınağın hücresine', is: () => { kalk(); this.esir = ad; oyun.paraEkle?.(16000, 'maresal'); this.guc = Math.max(5, this.guc - 30); this.degis(-10); c.hud.bildirim('GENERAL ESİR', 'Kasraq başsız kaldı · +16.000 ₺', 'basari', 7000, 'kasgeneral'); this.teslimT = false; } }, { ad: 'Çöle sür', not: 'Yerine daha genci geçer', is: () => { kalk(); this.degis(6); this.adNo++; this.teslimT = false; c.hud.bildirim('GENERAL SÜRÜLDÜ', 'Arkasına bakmadan yürüdü', '', 5000, 'kasgeneral'); } }, { ad: 'Serbest bırak', not: 'Bunu unutmaz', is: () => { G.donuk = 0; G.can = G.enFazlaCan ?? 300; this.degis(55); this.ateskes = Math.max(this.ateskes, 3); this.korku = 60; this._dostDegisti(); this.teslimT = false; c.devlet.kuyruk.push({ k: 'k_can_borcu', s: 60 }); } }] }); }, 900);
  }
  _halkKur() {
    const R = this.D.yolAgi; if (this.halk.length) { for (const h of this.halk) { h.kok.visible = h.durumKodu !== 'oldu'; h._gecen = null; } return; }
    const Y = [['kasEsnaf', [[-1186, -1213], [-1212, -1213]]], ['kasIhtiyar', [[-1220, -1226], [-1258, -1226], [-1258, -1212], [-1220, -1212]]], ['kasKadin', [[-1180, -1260], [-1180, -1288], [-1206, -1288]]], ['kasGenc', [[-1148, -1219], [-1220, -1219]]], ['kasEsnaf', [[-1176, -1228], [-1208, -1228]]], ['kasCocuk', [[-1224, -1202], [-1246, -1202], [-1246, -1194], [-1224, -1194]]], ['kasCocuk', [[-1242, -1198], [-1226, -1206]]], ['kasKadin', [[-1226, -1180], [-1226, -1156], [-1200, -1156]]], ['kasGenc', [[-1280, -1220], [-1260, -1220]]], ['kasIhtiyar', [[-1248, -1242], [-1248, -1252], [-1236, -1252]]], ['kasEsnaf', [[-1164, -1172], [-1164, -1150], [-1186, -1150]]], ['kasKadin', [[-1310, -1180], [-1310, -1160], [-1284, -1160]]]];
    this._hk = Y.map(([t, q]) => () => { const yol = q.map(([x, z]) => (R.acikYer(x, z, 7, true) ?? V(x, 4, z)).clone()), h = new Sehirli(t, this.D, { yol }); h.dogur(yol[0]); h.kas = true; this.D.kok.add(h.kok); if (!this.acik) h.kok.visible = false; this.halk.push(h); });
  }
  /** Dostken nöbetçiler ateş etmez, selam verir. */
  _nobetciKur() {
    if (this.nobetci) { for (const h of this.nobetci) h.kok.visible = true; return; } this.nobetci = []; const k = this.u.noktalar.kasr, L = [[-1124, -1212, 1.6], [-1124, -1228, 1.6], [k.x + 3, k.z - 3, 1.57], [k.x + 3, k.z + 3, 1.57], [-1226, -1208, 0.6], [this.u.noktalar.roket.x, this.u.noktalar.roket.z, 0]]; for (const [x, z, yaw] of L) { const p = (this.D.yolAgi.acikYer(x, z, 7, true) ?? V(x, 4, z)).clone(), h = new Sehirli('kasNobetci', this.D, { yer: { konum: p, yaw, dukkan: 'kas' } }); h.dogur(p.clone()); h.kas = true; this.D.kok.add(h.kok); this.nobetci.push(h); }
  }

  /* ---------------- fetih ---------------- */
  bayrakIndir() { const b = this.u.bayrakYeri; if (this.garnizon.some((q) => q.canli && q.konum.distanceTo(b) < 42)) { this.c.hud.bildirim('ÇEVRE TEMİZ DEĞİL', 'Önce sarayın önündeki muhafızları etkisiz hâle getir', 'uyari'); return; } if (this._ind) return; this._ind = 0.001; this._cev = false; this.c.hud.bildirim('BAYRAK İNİYOR', 'Gönderin yanından ayrılma', 'uyari', 6000, 'vbayrak'); }
  _bayrak(dt) {
    if (!this._ind) return; const b = this.u.bayrakYeri, o = this.c.oyuncu, m = this.u.bayrak; const y0 = this._by ??= m.position.y; if (Math.hypot(o.konum.x - b.x, o.konum.z - b.z) > 7 || o.can <= 0) { this._ind = 0; m.position.y = y0; if (this._cev) this.u.bayrakDegis(null); this.c.hud.bildirim('BAYRAK YENİDEN ÇEKİLDİ', 'Gönderden uzaklaştın', 'uyari'); return; }
    this._ind += dt / 9; const t = this._ind; if (t > 1 && !this._cev) { this._cev = true; this.u.bayrakDegis(sancakDokusu(512)); } m.position.y = y0 - (t < 1 ? 7.6 * t : 7.6 * Math.max(0, 2 - t)); if (t >= 2) { this._ind = 0; this.fethet(); }
  }
  fethet() {
    if (this.fetih) return; this.fetih = true; this.ittifak = 'yok'; this.u.bayrakDegis(sancakDokusu(512)); this._topla(); this.acik = false; oyun.paraEkle?.(30000, 'fetih'); this.direnis = rastgele(140, 220); this.c.devlet.gelir = (this.c.devlet.gelir ?? 0) + 800; this.c.hud.gunDuyurusu?.('RİMAL', 'KASRAQ BİZİM', this.tunel.saglam.length ? 'Tüneller sağlam: altımızda hâlâ adamları var' : 'Çölün üstü de altı da sessiz'); this.c.hud.bildirim('KASRAQ FETHEDİLDİ', 'Caminin levhasına gidip adını değiştirebilirsin · +30.000 ₺', 'basari', 9000, 'fetih'); this.c.devlet.kuyruk.push({ k: 'k_fetih', s: 45 }); this.c._oturumKaydet?.();
  }
  camiAdla(ad) { this.camiAd = (ad ?? '').trim().slice(0, 28) || null; this.u.camiAdi(this.camiAd); this.c._oturumKaydet?.(); }

  /* ---------------- mektupların etkisi ---------------- */
  etki(e) {
    if (!e) return; if (e.kas) this.degis(e.kas); if (e.kasV) this.ilV = kistir(this.ilV + e.kasV, -100, 100); if (e.kasKorku) this.korku = kistir(this.korku + e.kasKorku, 0, 100); if (e.kasGuc) this.guc = kistir(this.guc + e.kasGuc, 5, 120); if (e.kasAteskes) { this.ateskes = Math.max(this.ateskes, e.kasAteskes); this.sonraki = Math.max(this.sonraki, 240); }
    if (e.ittifak) this.ittifakKur(e.ittifak); if (e.kasSaldir) { this.ateskes = 0; setTimeout(() => this.c.aktif && this.saldir(typeof e.kasSaldir === 'string' ? e.kasSaldir : null, 1.2), rastgele(25, 60) * 1000); } if (e.kasDestek) setTimeout(() => this.c.aktif && this._oteki(), 15e3); if (e.kasTunel) { const t = this.tunel.saglam.find((q) => !q.bilinen && !q.magara); if (t) { t.bilinen = true; this.c.harita.isaretEkle(t.x, t.z, { tur: 'tunel', ad: 'Mektuptaki tünel' }); } } this._dostDegisti();
  }
  ittifakKur(k) {
    if (this.ittifak === k || this.fetih) return; this.ittifak = k; const h = this.c.hud; if (k === 'biz') { this.ateskes = 0; this.iliski = Math.max(this.iliski, 40); this.ilV = Math.min(this.ilV, -40); this.c.devlet.iliski = kistir(this.c.devlet.iliski - 18, -100, 100); h.gunDuyurusu?.('KORHARTU · KASRAQ', 'İTTİFAK KURULDU', 'Baskında insansızları bizim için kalkacak'); } else if (k === 'volk') { this.ilV = Math.max(this.ilV, 35); this.iliski = Math.min(this.iliski, -30); h.gunDuyurusu?.('VOLKARYA · KASRAQ', 'BİZE KARŞI BİRLEŞTİLER', 'Artık iki yandan gelecekler'); ses.siren?.(null, 6); } else h.bildirim('İTTİFAK DAĞILDI', 'Üç ülke yine üç ayrı hesap', '', 5000, 'kasraq'); this._dostDegisti();
  }

  /* ============================================================
     Her kare
     ============================================================ */
  yeniGun() { this.ateskes = Math.max(0, this.ateskes - 1); this.guc = kistir(this.guc + (this.ayakta('kpetrol') ? 10 : 2) + (this.ayakta('kcephane') ? 6 : 0), 5, 120); for (const t of this.u.tesisler) if (t.enCan && t.can <= 0 && !this.fetih && --t.onarim <= 0) { t.can = t.enCan; this.u.yaraKapat(t); } if (this.vekil > 0 && --this.vekil <= 0) { this.adNo++; this.gOldu = false; this.c.hud.bildirim('KASRAQ\'TA YENİ GENERAL', this.ad, 'uyari', 6000, 'kasgeneral'); this.c.devlet.kuyruk.push({ k: 'k_yeni', s: 90 }); } if (this.ittifak === 'volk' && Math.random() < 0.16 && this.ilV < 45) { this.ittifakKur('yok'); this.ilV -= 30; } }
  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe') return; this.filo.guncelle(dt); this.tunel.guncelle(dt); this._kolYurut(dt); this._sehir(dt); this._bayrak(dt);
    for (const t of this.u.tesisler) if (t.fitil) { t.fitil -= dt; if (((t.fitil * (t.fitil < 5 ? 4 : 2)) | 0) !== t._bip) { t._bip = (t.fitil * (t.fitil < 5 ? 4 : 2)) | 0; ses.isabet?.('metal', t.konum); } if (t.fitil <= 0) { t.fitil = 0; this.tesisVur(t, 1e5); } }
    if (this.u.ucaksavarlar?.length && !this.dost && c.maresal.onunSavunmasi) { const pl = c.pilot?.hedef; if (pl && pl.p.x < -950) { this._sv ??= Object.assign(Object.create(Object.getPrototypeOf(c.maresal.onunSavunmasi)), { mevziler: this.u.ucaksavarlar, hedefler: () => (c.pilot?.hedef ? [c.pilot.hedef] : []), menzil: 220, isabet: 0.09, hasar: 14, renk: 0xffb04a, _t: 0 }); this._sv.guncelle(dt, { balistik: c.balistik }); } }
    if ((this._s = (this._s ?? 1) - dt) > 0) return; this._s = 1; c.hud.kasraqYaz?.(this.iliski, this.iliskiAd, this.ittifak, this.fetih); if (HILE.dalgaYok || c.isgal?.surer || c.uyuyor) return; const d = c.dalgalar, aktif = d.dalgaDurumu === 'aktif', bar = c.devlet.durum === 'baris';
    if (this.fetih) { /* tüneller sağlamken içeriden baskın */ if (this.tunel.saglam.length && (this.direnis -= 1) <= 0) { this.direnis = rastgele(260, 420); const o = c.oyuncu.konum, y = o.x < -950 && o.y > -30 ? o.clone() : V(-150, 0, 26); if (this.tunel.baskin(4 + (Math.random() * 3 | 0), y)) c.hud.bildirim('TÜNELDEN ÇIKTILAR', 'Yer altında kalanlar saldırıyor. Ağızları füzeyle kapat.', 'tehlike', 6000, 'tunelb'); } return; }
    if (this.ittifak === 'biz') { if (aktif && (this._dt = (this._dt ?? 20) - 1) <= 0) this._dt = this.destek() ? rastgele(55, 85) : 12; return; }
    if ((this.oteki -= 1) <= 0) { this.oteki = rastgele(380, 640); this._oteki(); }
    /* Volkarya ile birlikse onun baskınına katılır */ if (this.ittifak === 'volk' && aktif && this._katS !== d.dalga) { this._katS = d.dalga; setTimeout(() => c.aktif && this.ittifak === 'volk' && (this.saldir(null, 1.3), c.hud.bildirim('KASRAQ DA GELİYOR', 'Volkarya baskınına batıdan katılıyorlar', 'tehlike', 5600, 'kasraq')), rastgele(12, 40) * 1000); }
    if (this.ateskes > 0 || this.iliski > 30 || (c.takvim?.gun ?? 1) < 2 && c.zaman < 420) return; this.sonraki -= bar ? 0.5 : 1; if (this.sonraki <= 0) { const ok = this.saldir(); const s = kistir((40 - this.iliski) / 100, 0.15, 1.4) * (0.6 + this.guc / 200); this.sonraki = ok ? rastgele(330, 520) / (0.6 + s) : 45; }
  }

  /* ---------------- kayıt ---------------- */
  durumuVer() { const { iliski, ilV, ittifak, guc, ateskes, fetih, gOldu, vekil, adNo, korku, sonraki, oteki, camiAd, baskinN, esir } = this; return { iliski, ilV, ittifak, guc, ateskes, fetih, gOldu, vekil, adNo, korku, sonraki, oteki, camiAd, baskinN, esir, te: Object.fromEntries(this.u.tesisler.filter((t) => t.enCan).map((t) => [t.id, [Math.round(t.can), t.onarim ?? 0]])), tu: this.tunel.durumuVer() }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; const { te, tu, ...x } = k; Object.assign(this, x); for (const t of this.u.tesisler) { const v = te?.[t.id]; if (v) { t.can = v[0]; t.onarim = v[1]; if (t.can <= 0) this.u.yaraAc(t); } } if (tu) this.tunel.sifirla(tu); this.u.camiAdi(this.camiAd); if (this.fetih) this.u.bayrakDegis(sancakDokusu(512)); }
  rapor() { const s = (v) => (v > 75 ? 'güçlü' : v > 45 ? 'yerinde' : v > 20 ? 'zayıf' : 'tükeniyor'); return [['General', this.vekil > 0 ? 'yok, vekil yönetiyor' : this.ad], ['Gücü', s(this.guc)], ['Bizimle', this.iliskiAd], ['Volkarya ile', this.ittifak === 'volk' ? 'Müttefik' : this.ilV > 15 ? 'Yakın' : this.ilV > -25 ? 'Mesafeli' : 'Düşman'], ...this.u.tesisler.filter((t) => t.enCan).map((t) => [t.ad[0] + t.ad.slice(1).toLocaleLowerCase('tr-TR'), t.can > 0 ? 'çalışıyor' : `yıkık, ${t.onarim} gün`])]; }
}
void PI;
