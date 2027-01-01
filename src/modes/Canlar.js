/* ============================================================
   Canlar.js — HERKES VURULABİLİR

   Kim olursa olsun: karşı tarafın askeri, vatandaşı, bizim
   askerimiz, acemimiz, kasabalı, sedyeci. Mermi, şarapnel, tank
   paleti ve araba tamponu taraf sormaz.

     vurulur   mermi, bıçak           tek kişiye isabet
     alan      her patlama            çevredeki herkes, park etmiş
                                      araçlar, duran uçaklar, çitler
     ez        araç, tank             önündekini alır götürür

   Bizden birini oyuncu öldürürse karakter bunu kaldıramaz
   (bkz. Bilinc.vicdan). Çocuklara zarar verilemez; sesi duyunca
   sığınağa alınırlar.
   ============================================================ */
import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UST = V(0, 1, 0), A = V(), B = V();
const cocukMu = (s) => s.turAnahtari === 'cocuk' || s.kisi?.tur === 'cocuk', SIVIL_CAN = 88;
/** Patlamanın dağıtabileceği sahte "araç": Ezme aynı kırma işini yapar. */
const DALGA = (p) => ({ p, v: 9, yaw: 0, T: { tur: 'tank', g: 1, d: 1, h: 4 }, f: { uzaklik: () => 0 } });

/** Siperin malzemesi patlamaya dayanımını belirler (YapiMalzeme katman sırası). */
const SERTLIK = { 2: 1.5, 3: 1.7, 9: 1.2, 4: 0.7, 10: 0.7, 12: 0.7, 6: 0.85 };
export class Canlar {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.dalga = []; this.bekleyen = []; this.yanan = []; }

  /** Bizden mi? */
  bizden(k) { return k.taraf === 'dost' || (!!k.durumSivil && !k.volk && !this._volk?.has(k)); }

  /** Düşman askerleri dışında vurulabilecek herkes. */
  hepsi() {
    const c = this.c, L = this._L ??= []; if (this._Lt === c.zaman && L.length) return L; this._Lt = c.zaman; L.length = 0; const b = c.birlik, V2 = this._volk ??= new Set(); V2.clear();
    if (b) { for (const a of b.askerler) if (a.canli && a.durumKodu === 'gorevde' && !a.gizli) L.push(a); for (const a of b.adaylar) if (a.canli) L.push(a); for (const e of b.sedyeEkipleri) for (const s of e.sihhiyeciler) if (s.canli) L.push(s); }
    if (c.sihhiye?.asker) L.push(c.sihhiye.asker);
    for (const s of c.anit?.isciler ?? []) if (this._sivilUygun(s)) L.push(s);
    if (c.komutan?.asker?.canli && c.komutan.nesne.visible !== false) L.push(c.komutan.asker);
    for (const s of c.halk?.siviller ?? []) if (this._sivilUygun(s)) L.push(s);
    for (const K of [c.maresal?.garnizonAcik ? c.maresal.halk : null, c.devlet?.volk]) for (const s of K ?? []) { V2.add(s); if (this._sivilUygun(s)) L.push(s); }
    return L;
  }
  _sivilUygun(s) { return s.canli && s.konum && !s.icerde && !s.uzakta && s.kok.visible && (!s.durumKodu || s.durumKodu === 'yarali') && !s._dusuyor; }

  /** Merminin yolunda olabilecekler (Ballistics çağırır). */
  isindakiler(p, y, menzil) {
    const L = [], u2 = menzil * menzil; for (const k of this.hepsi()) { if (cocukMu(k) || !k.kok.visible) continue; const e = A.subVectors(k.konum, p); e.y += 1; const t = e.dot(y); if (t < 0 || t * t > u2 || e.addScaledVector(y, -t).lengthSq() > 3.2) continue; L.push(k); }
    /* yakınından geçen mermi ortalığı ayağa kaldırır */ for (const k of this.c.halk?.siviller ?? []) if (cocukMu(k) && k.kok.visible && !k.icerde) { const e = B.subVectors(k.konum, p), t = e.dot(y); if (t > 0 && t < menzil && e.addScaledVector(y, -t).lengthSq() < 9) this.c.kayip?._cocukKurtar(k); }
    return L;
  }

  /**
   * Tek kişiye hasar.
   * @returns {{oldurdu:boolean, hasar:number}}
   */
  vur(k, hasar, { bolge = 'govde', yon = null, kaynak = 'mermi', ben = false } = {}) {
    if (!(hasar > 0) || cocukMu(k)) { if (cocukMu(k)) this.c.kayip?._cocukKurtar(k); return { oldurdu: false, hasar: 0 }; }
    const c = this.c, biz = this.bizden(k), y = (yon ?? UST).clone(); let s;
    if (k === c.komutan?.asker) return this._general(k, hasar, ben);
    if (k.durumSivil) {
      k._siv = (k._siv ?? SIVIL_CAN) - hasar; const p = k.konum.clone(); s = { oldurdu: k._siv <= 0, hasar };
      if (s.oldurdu) { k._siv = undefined; if (!c.kayip.oldur(k, { hizli: bolge === 'kafa' || kaynak !== 'mermi', yon: y })) s.oldurdu = k.durumKodu === 'oldu'; if (s.oldurdu && biz) { if (c.kidemliler) c.kidemliler.moral -= ben ? 6 : 2; c.devlet?.etki?.({ halk: ben ? -5 : -1.5 }); } }
      else if (!k.durumKodu && biz && k._siv < SIVIL_CAN * 0.45) k.yaralan?.(p.sub(y));
      c.halk?.panik(k.konum, 60);
    } else if (c.birlik?.adaylar.includes(k)) {
      k.can -= hasar; s = { oldurdu: k.can <= 0, hasar }; if (s.oldurdu) c.kayip.oldur(k, { hizli: true, yon: y });
    } else {
      const once = k.durumKodu; s = k.hasarAl(hasar, bolge, y, kaynak === 'ezme' || kaynak === 'patlama' ? 'patlama' : 'm416'); k._birlik?._sonuc?.(k, s);
      /* bizim elimizden çıkan mermiyle ağır yaralanan da aynı yükü bindirir */ if (s.oldurdu && once === 'gorevde' && ben && kaynak === 'mermi' && bolge === 'kafa') s.sehit = true;
    }
    if (s.oldurdu && biz && ben) { if (k.durumSivil) c.itibar?.sivil(); else c.itibar?.kendiAskeri(!!s.sehit || k.durumKodu === 'sehit'); c.bilinc?.vicdan(k); } return s;
  }
  _general(k, hasar, ben) { if (k._vurulduG) return { oldurdu: false, hasar: 0 }; k._gCan = (k._gCan ?? 160) - hasar; if (k._gCan > 0) { this.c.hud.altyazi('GENERAL: Ne yapıyorsun sen! Kime ateş ettiğinin farkında mısın?', 2600); return { oldurdu: false, hasar }; } k._gCan = undefined; if (ben) this.c.bilinc?.vicdan(k); return { oldurdu: true, hasar }; }

  /* ---------------- patlama ---------------- */
  /** Her patlama buradan geçer. Asıl hesap bir sonraki karede: kendi hasarını yazan silahla çakışmaz. */
  alan(p, R, o = {}) {
    if (o.hava || R < 2.5) return; const c = this.c, ben = c.zaman - (c._benAttim ?? -99) < 3.2, L = [];
    for (const k of this.hepsi()) { const u = k.konum.distanceTo(p); if (u < R * 1.05) L.push([k, u, k.can, k.durumKodu, k._siv]); }
    for (const d of c.dalgalar.aktifDusmanlar) if (d.canli) { const u = d.konum.distanceTo(p); if (u < R) L.push([d, u, d.can, 'd']); }
    this.bekleyen.push({ p: p.clone(), R, ben, L, yikma: o.yikma, haric: o.haric }); this._makineler(p, R); this.c.anit?.alan(p, R);
  }
  _patla(b) {
    const { p, R, ben } = b, G = A.copy(p).setY(p.y + 0.9), c = this.c;
    for (const [k, u, can, hal, siv] of b.L) {
      if (!k.canli || k.can !== can || k._dusuyor || (hal !== 'd' && (k.durumKodu !== hal || k._siv !== siv))) continue; B.copy(k.konum).setY(k.konum.y + 1); if (u > 2.6 && !this.D.gorusAcikMi(G, B)) continue;
      const h = 330 * (1 - u / (R * 1.08)) ** 1.25, y = V().subVectors(k.konum, p).setY(0).normalize(); if (h < 4) continue;
      if (hal === 'd') { const s = k.hasarAl(h, 'govde', y, 'patlama'); if (s?.oldurdu) c.dalgalar.oldurmeKaydet(k); } else { const s = this.vur(k, h, { yon: y, kaynak: 'patlama', ben }); if (ben && !this.bizden(k)) c.hud.isabetIsareti(s.oldurdu, false); }
    }
    if (!b.yikma) this._cevre(b);
  }
  /** Ağaç, çit, direk, sandık, park etmiş araba: dalga ezer geçer. */
  _cevre({ p, R }) {
    const E = this.c.yikim?.ezme ?? this.c.filo?.ezme; if (!E || p.y > this.D.yukseklik(p.x, p.z) + 4) return; let n = 0; const r = R * 0.55, a = DALGA(p);
    for (const k of [...(this.D._izgara?.yakindakiler(p.x, p.z, r) ?? [])]) {
      if (n >= 7 || k.pasif || !k.min) continue; const x = k.mx ?? (k.min.x + k.max.x) / 2, z = k.mz ?? (k.min.z + k.max.z) / 2, yx = k.yx ?? (k.max.x - k.min.x) / 2, yz = k.yz ?? (k.max.z - k.min.z) / 2, u = Math.hypot(x - p.x, z - p.z); if (u - Math.min(yx, yz) > r) continue;
      const t = E._tur(k, a); if (!['devril', 'duvar', 'ez', 'araba', 'torba'].includes(t)) continue; const w = Math.min(yx, yz) * 2, U = Math.max(yx, yz) * 2, m = u || 1, zor = t === 'devril' ? 5 + w * 5 : t === 'araba' ? 5 : t === 'torba' ? 6 : (4 + w * 8) * (SERTLIK[k.mal] ?? 1); if (R * (1.15 - u / (r * 1.8)) < zor) continue;
      n++; this.dalga.push(() => { if (k.pasif) return; E._uygula(a, k, t, { x, z, yx, yz, w, U, hz: 9, g: 3, dx: (x - p.x) / m, dz: (z - p.z) / m }); a.v = 9;
      if (t === 'araba') { const q = V(x, this.D.yukseklik(x, z) + 0.6, z); setTimeout(() => { this.c.patlama?.yanma?.(q.x, q.y, q.z, 1.6, true); }, 120); } });
    }
  }

  /** Yerde duran uçaklar ve helikopterler. */
  _makineler(p, R) {
    const D = this.D, c = this.c; for (const n of D.havalimani?.duranUcaklar ?? []) { if (n._enkaz || n.position.distanceTo(p) > R * 0.7 + 4) continue; this._enkaz(n); }
    const P = c.pilot; for (const h of [...(c.maresal?.jetler ?? []), ...(c.maresal?.heliler ?? [])]) { if (h.havada || h.dustu || !h.nesne.visible || h.durum !== 'park') continue; const q = h.p ?? h.nesne.position; if (q.distanceTo(p) > R * 0.7 + 4) continue; h.dustu = true; h.yenilemeSure = 420; this._enkaz(h.nesne, () => { h.nesne.visible = false; }); c.hud.bildirim('YERDEKİ UÇAK VURULDU', 'Kalkmadan yandı', 'basari', 4200, 'yerdeki'); }
    const Hd = c.havaDestegi, u = Hd.ucus; if (u && u.durum === 'park' && !u.dustu && !u.oyuncuda && u.nesne.visible && P?.binili?.src !== u && u.nesne.position.distanceTo(p) < R * 0.7 + 4) { u.dustu = true; u.yenilemeSure = 210; this._enkaz(u.nesne, () => { u.nesne.visible = false; }); c.hud.bildirim('UÇAĞIMIZ YERDE YANDI', 'Yenisi hazırlanıyor', 'tehlike', 5200, 'yerdeki'); }
    const hl = Hd.helikopter; if (hl?.visible && Hd.helikopterDurum === 'park' && !(P?.binili?.tip === 'heli') && hl.position.distanceTo(p) < R * 0.7 + 3) { Hd.helikopterDurum = 'yok'; if (P) P.heliYok = 210; this._enkaz(hl, () => { hl.visible = false; }); c.hud.bildirim('HELİKOPTERİMİZ YANDI', 'Yenisi yolda', 'tehlike', 5200, 'yerdeki'); }
  }
  /** Gövde yana çöker, kararır, bir süre yanar; sonra kaldırılır. */
  _enkaz(n, son = null) {
    this._kara ??= new THREE.MeshStandardMaterial({ color: 0x15130f, roughness: 0.95, metalness: 0.25 }); const M = []; n.traverse((q) => { if (q.isMesh && !q.material?.transparent) { M.push([q, q.material]); q.material = this._kara; } });
    const e = { n, M, son, t: 0, y: n.position.y, q: n.quaternion.clone(), dus: rastgele(0.35, 0.7), yan: isaretliRastgele(0.16) || 0.1 }; n._enkaz = true; this.yanan.push(e); setTimeout(() => this.c.havaDestegi._patlamaEfekti(n.position.clone(), 7, { zemin: 'metal', yikma: true }), 260);
  }
  _enkazGeri(e) { for (const [q, m] of e.M) q.material = m; e.n.position.y = e.y; e.n.quaternion.copy(e.q); e.n._enkaz = false; e.son?.(); }

  /* ---------------- araç çarpması ---------------- */
  /** Aracın gövdesine giren herkes: hızlıysa ezilir, yavaşsa itilir. Kimsenin içinden geçilmez. */
  ez(a) {
    const c = this.c, h = Math.abs(a.v), T = a.T, tank = T.tur === 'tank', oyuncu = c.filo.binili === a && c.filo.rol === 'surucu', s = Math.sin(a.yaw), co = Math.cos(a.yaw), on = Math.sign(a.v) || 1, g = T.g / 2 + 0.24, d = T.d / 2 + 0.3; if (c.filo.uzaklik(a.p) > 260 && !oyuncu) return;
    const bak = (k, dusman) => {
      const dx = k.konum.x - a.p.x, dz = k.konum.z - a.p.z, i = dx * s + dz * co, y = dx * co - dz * s; if (Math.abs(y) > g || Math.abs(i) > d || Math.abs(k.konum.y - a.p.y) > 2.2) return;
      const biz = !dusman && this.bizden(k), kendi = a.volk ? dusman : biz, npc = !oyuncu && kendi;
      if (h > (tank ? 0.9 : 2.4) && !npc) {
        const hasar = tank ? 600 : 26 + h * h * 5.5, yon = V(s * on + co * Math.sign(y) * 0.35, 0.3, co * on - s * Math.sign(y) * 0.35).normalize(); ses.isabet?.('et', k.konum); c.balistik.kanEfekti?.(A.copy(k.konum).setY(k.konum.y + 0.9), yon); a.v *= tank ? 0.985 : 0.9;
        if (dusman) { const r = k.hasarAl(hasar, 'govde', yon, tank ? 'patlama' : 'arac'); if (r?.oldurdu) { if (oyuncu) c._dusmanOldu(k, 'arac', false); else c.dalgalar.oldurmeKaydet(k); } } else this.vur(k, hasar, { yon, kaynak: 'ezme', ben: oyuncu });
        if (oyuncu) c.oyuncu.sarsintiEkle(tank ? 0.12 : 0.4); if (!k.canli || k.durumKodu === 'oldu' || k._dusuyor) return;
      } else if (oyuncu && h > 1) a.v *= 0.96;
      const yan = y >= 0 ? 1 : -1, m = g - Math.abs(y) + 0.06; k.konum.x += co * yan * m; k.konum.z -= s * yan * m; if (!k.durumSivil || k.durumSivil !== 'oturuyor') k.kok.position.copy(k.konum);
    };
    for (const k of this.hepsi()) bak(k, false); for (const q of c.dalgalar.aktifDusmanlar) if (q.canli) bak(q, true);
    const o = c.oyuncu; if (a.volk && !c.filo.binili && !o.olu) { const dx = o.konum.x - a.p.x, dz = o.konum.z - a.p.z, i = dx * s + dz * co, y = dx * co - dz * s; if (h > 1.2 && Math.abs(y) < g && Math.abs(i) < d && Math.abs(o.konum.y - a.p.y) < 2.2) { o.hasarAl(h * (tank ? 22 : 9), a.p.clone(), 'carpma'); o.konum.x += co * 1.2; o.konum.z -= s * 1.2; } }
  }
  /** Yapay sürücü: önünde insan varsa ne kadar yavaşlasın? */
  onundeInsan(a) {
    const s = Math.sin(a.yaw), co = Math.cos(a.yaw), yol = a.T.d / 2 + 1.6 + Math.abs(a.v) * 0.9 + a.v * a.v * 0.07; if (this.c.filo.uzaklik(a.p) > 200) return false; 
    const L = a.volk ? this.c.dalgalar.aktifDusmanlar : this.hepsi(); for (const k of L) { if (!k.canli) continue; const dx = k.konum.x - a.p.x, dz = k.konum.z - a.p.z, i = dx * s + dz * co; if (i > a.T.d / 2 - 0.5 && i < yol && Math.abs(dx * co - dz * s) < a.T.g / 2 + 0.35 && Math.abs(k.konum.y - a.p.y) < 2.5) return true; } const o = this.c.oyuncu; if (!a.volk && !this.c.filo.binili) { const dx = o.konum.x - a.p.x, dz = o.konum.z - a.p.z, i = dx * s + dz * co; if (i > 0 && i < yol && Math.abs(dx * co - dz * s) < a.T.g / 2 + 0.35) return true; }
    return false;
  }

  guncelle(dt) {
    /* dalganın devirdikleri karede bir: patlama anı takılmaz */ if (this.dalga.length) this.dalga.shift()();
    if (this.bekleyen.length) for (const b of this.bekleyen.splice(0)) this._patla(b);
    for (let i = this.yanan.length - 1; i >= 0; i--) {
      const e = this.yanan[i]; e.t += dt; const t = kistir(e.t / 0.8, 0, 1), k = t * t * (3 - 2 * t); e.n.position.y = e.y - e.dus * k; e.n.quaternion.copy(e.q).multiply(B4.setFromAxisAngle(EKS, e.yan * k)); e.n.updateMatrixWorld(true);
      if (e.t < 26 && Math.random() < dt * 2.2 && this.c.oyuncu.konum.distanceToSquared(e.n.position) < 90000) this.c.patlama?.yanma?.(e.n.position.x + isaretliRastgele(2.4), e.n.position.y + 0.4, e.n.position.z + isaretliRastgele(2.4), 1.5, Math.random() < 0.5);
      if (e.t > 75 && this.c.oyuncu.konum.distanceToSquared(e.n.position) > 3600 || e.t > 260) { this.yanan.splice(i, 1); this._enkazGeri(e); }
    }
  }
  sifirla() { for (const e of this.yanan.splice(0)) this._enkazGeri(e); this.bekleyen.length = this.dalga.length = 0; for (const s of this.c.halk?.siviller ?? []) s._siv = undefined; }
}
const B4 = new THREE.Quaternion(), EKS = V(0, 0, 1); void HILE; void rastgeleSec;
