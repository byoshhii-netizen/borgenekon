/* ============================================================
   Tuneller.js — YERİN ALTINDAKİ ÜLKE

   Kasraq'ın tünel ağzı kapakları her oyunda başka yerdedir. Oyun
   nerede olduklarını hiçbir yerde söylemez: haritada yoktur, işareti
   yoktur. Üstünden geçen fark ederse eder; bulan, haritaya kendi
   işaretini koyar.

     · kapak açılır, adamlar çıkar, kapak kapanır
     · bulunan kapaktan aşağı inilir; ağ tek bir komuta odasına çıkar
     · yalnız füzeyle yıkılır; yıkılmayan sonsuza kadar kalır
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec, isaretliRastgele, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { TUNEL, kapakCiz } from '../world/KasraqTunel.js';
import { MAGARA } from '../world/KasraqUlke.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** Aday yerler: ilk üçü bizim batı yakamıza yakın, kalanı çölde. */
const YAKIN = [[-196, -62], [-226, -96], [-178, -112], [-243, -58], [-214, -128], [-262, -104]], ORTA = [[-972, -196], [-1008, -912], [-986, -1008], [-1060, -168], [-964, -1090], [-1038, -1044]], COL = [[-1168, -1090], [-1310, -1082], [-1466, -1120], [-1440, -1324], [-1098, -1320], [-1180, -1466], [-1320, -1024], [-1502, -1240]];

export class Tuneller {
  constructor(cephe, kasraq) { this.c = cephe; this.D = cephe.dunya; this.K = kasraq; this.L = []; this.perde = el('div', { id: 'tunel-perde' }); this.perde.style.cssText = 'position:fixed;inset:0;background:#050403;opacity:0;pointer-events:none;transition:opacity .42s;z-index:60'; document.body.append(this.perde); this.icerde = null; this.ek = this.D.kasraq.etkilesimler; this.sifirla(); }

  /* ---------------- kurulum ---------------- */
  sifirla(kayit = null) {
    for (const t of this.L) this._sok(t); this.L.length = 0; this.icerde = null; this.icG = []; this.icKuruldu = false; if (kayit) { for (const [x, z, s, b, m] of kayit) this._ekle(x, z, s, !!b, !!m); return; }
    const sec = (H, n) => [...H].sort(() => Math.random() - 0.5).slice(0, n); for (const [x, z] of [...sec(YAKIN, 2), ...sec(ORTA, 1), ...sec(COL, 2)]) { const y = this.D.yolAgi?.acikYer(x + isaretliRastgele(12), z + isaretliRastgele(12), 14, true); this._ekle(y?.x ?? x, y?.z ?? z, 1, false); } /* mağaranın dibi de ağa açılır */ const m = this.D.kasraq.magaraAgzi; this._ekle(m.x, m.z, 1, false, true);
  }
  _ekle(x, z, sag, bilinen, magara = false) {
    const i = this.L.length, t = { i, x, z, y: this.D.yukseklik(x, z), aci: ((x * 7 + z * 3) % 6.28), sag: !!sag, bilinen, acik: 0, hedefAcik: 0, magara }; t.konum = V(x, t.y, z); this.L.push(t);
    t.e1 = { tur: 'tunelKapak', t, konum: V(x, t.y, z), yaricap: 1.9, kosul: 'tunelUst' + i, metin: magara ? 'TÜNELE İN' : 'KAPAĞI KALDIR' }; if (magara) { t.y = this.D.kasraq.magaraAgzi.y; t.konum.y = t.e1.konum.y = t.y; t.e1.yaricap = 2.6; t.hedefAcik = 1; } this.ek.push(t.e1); const m = this.D.kasraq.tunel.cikislar[i % 5]; if (m) { t.alt = m; t.e2 = { tur: 'tunelCik', t, konum: (m.konum ?? m).clone(), yaricap: 1.7, kosul: 'tunelAlt' + i, metin: 'YUKARI ÇIK' }; this.ek.push(t.e2); }
  }
  _sok(t) { t.g?.removeFromParent(); t.g?.traverse((n) => n.geometry?.dispose?.()); t.g = null; for (const e of [t.e1, t.e2]) { const i = this.ek.indexOf(e); if (i >= 0) this.ek.splice(i, 1); } }
  /** Kapağın kendisi: kuma gömülü, üstü taş ve çalı. Yaklaşılınca kurulur. */
  _gorunum(t) {
    if (t.g || !t.sag || t.magara) return; const g = t.g = new THREE.Group(), kur = (acik) => { const n = new THREE.Group(), K = new Kurucu(KATMAN); kapakCiz(K, acik); K.bitir(n, yapiMalzemeleri(), { ad: 'tunel-kapak' }); n.traverse((m) => { if (m.isMesh) m.userData.yuzey = 'ahsap'; }); g.add(n); return n; }; t.kapali = kur(false); t.acikN = kur(true); t.acikN.visible = false; g.position.set(t.x, t.y + 0.02, t.z); g.rotation.y = t.aci; const e = this.D.arazi.egim?.(t.x, t.z) ?? 0; void e; this.D.kok.add(g);
  }
  kosul(k) { const m = /^tunel(Ust|Alt)(\d+)$/.exec(k); if (!m) return null; const t = this.L[+m[2]]; if (!t?.sag) return false; return m[1] === 'Ust' ? !this.icerde : !!this.icerde; }
  get saglam() { return this.L.filter((t) => t.sag); }

  /* ---------------- oyuncu ---------------- */
  kapak(t) {
    if (t.hedefAcik < 1) { t.hedefAcik = 1; t.elle = 14; t.bilinen = true; ses.kapi?.('ahsap', true, t.konum); this.c.hud.bildirim('TÜNEL AĞZI', 'Haritaya işaret koy, yerini unutma. Bir daha bas, aşağı in.', 'uyari', 6500, 'tunel'); t.e1.metin = 'TÜNELE İN'; return; }
    this._gec(() => { const m = t.alt.konum ?? t.alt; this.icerde = t; this._kur(); this._koy(t.alt.ic ?? m, (t.alt.yaw ?? 0) + PI); ses.kapi?.('ahsap', false); });
  }
  cik(t) { this._gec(() => { this.icerde = null; t.hedefAcik = 1; t.elle = 6; const y = this.D.yolAgi.acikYer(t.x + Math.cos(t.aci) * 1.6, t.magara ? t.z + 6 : t.z - Math.sin(t.aci) * 1.6, 7, true) ?? V(t.x + 1.5, t.y, t.z); this._koy(V(y.x, this.D.yukseklik(y.x, y.z), y.z), this.c.oyuncu.bakis.yaw); ses.kapi?.('ahsap', true); }); }
  _gec(f) { if (this._gecis) return; this._gecis = true; this.perde.style.opacity = '1'; setTimeout(() => { f(); setTimeout(() => { this.perde.style.opacity = '0'; this._gecis = false; }, 260); }, 440); }
  _koy(p, yaw) { const o = this.c.oyuncu; o.konum.copy(p); o.hiz?.set?.(0, 0, 0); o.bakis.yaw = yaw; }
  /** Aşağıdakiler: ağa ilk inişte yerlerini alır. */
  _kur() {
    if (this.icKuruldu || this.K.dost) return; this.icKuruldu = true; const d = this.c.dalgalar, N = this.D.kasraq.tunel.noktalar, P = [[N.komuta, 'kasOperator'], [N.komuta, 'kasMuhafiz'], [N.komuta, 'kasMilis']]; for (const [k, v] of Object.entries(N)) if (k !== 'komuta') P.push([v, 'kasMilis']); P.push([N.atolye ?? N.komuta, 'kasMilis']);
    P.forEach(([p, tur], i) => { if (!p) return; const q = d.dogurTur(tur, V(p.x + (i % 3 - 1) * 1.4, p.y, p.z + ((i >> 1) % 2) * 1.2), { nobet: true, gorus: 13 }); q.garnizon = q.konum.clone(); q.sizmaz = true; q.olay = 'tunel'; this.icG.push(q); });
  }
  /** Komuta odasındaki sandık: bir kerelik ganimet. */

  /* ---------------- füze ---------------- */
  /** Füze ya da ağır bomba düştü. @returns {number} yıkılan ağız */
  vurus(p, R) {
    let n = 0; for (const t of this.L) { if (!t.sag || Math.hypot(t.x - p.x, t.z - p.z) > R * 0.55 + 3.5) continue; t.sag = false; n++; this._coz(t); if (t.g) { t.g.removeFromParent(); t.g = null; } oyun.paraEkle?.(3200, 'tunel'); this.K.guc = Math.max(10, this.K.guc - 6); this.c.hud.bildirim('TÜNEL ÇÖKTÜ', `${this.saglam.length ? 'Ağzı kapandı, başka ağızları da var' : 'Bütün ağızları kapandı'} · +3.200 ₺`, 'basari', 6500, 'tunel'); if (this.icerde === t) { this.c.oyuncu.sarsintiEkle?.(1.6); this.icerde = this.saglam[0] ?? null; if (!this.icerde) { this.cik(t); } } }
    return n;
  }
  _coz(t) { const k = V(t.x, t.y, t.z); for (let i = 0; i < 9; i++) this.c.patlama?.toz?.(k.x + isaretliRastgele(4), k.y + 0.4, k.z + isaretliRastgele(4), rastgele(3, 6), 'toprak', { sure: rastgele(2, 4), hy: rastgele(1, 4), t: 0.6 }); }

  /* ---------------- baskın ---------------- */
  /** Bir ağızdan n kişi çıkar. yer: gidecekleri nokta */
  baskin(n, yer) {
    const o = this.c.oyuncu.konum, A = this.saglam.filter((t) => !t.kuy && Math.hypot(t.x - o.x, t.z - o.z) > 24).sort((a, b) => Math.hypot(a.x - yer.x, a.z - yer.z) - Math.hypot(b.x - yer.x, b.z - yer.z)); const t = A[Math.random() < 0.7 ? 0 : Math.min(1, A.length - 1)]; if (!t) return null; t.kuy = { n, yer: yer.clone(), ara: 1.2, t: 0, D: [] }; t.hedefAcik = 1; return t;
  }
  _cikar(t, dt) {
    const k = t.kuy; k.t += dt; if (k.n > 0) { if ((k.ara -= dt) > 0 || this.c.dalgalar.aktifDusmanlar.length > 44) return; k.ara = rastgele(1.0, 1.7); k.n--; const y = this.D.yolAgi.acikYer(t.x + isaretliRastgele(1.6), t.z + isaretliRastgele(1.6), 6, true); if (!y) return; const q = this.c.dalgalar.dogurTur(k.D.length % 5 === 3 ? 'kasRoketci' : k.D.length % 4 === 2 ? 'kasMakineli' : 'kasMilis', V(y.x, this.D.yukseklik(y.x, y.z), y.z)); q.sizmaz = true; q.olay = 'kasraq'; q.gorevYeri = k.yer.clone().add(V(isaretliRastgele(7), 0, isaretliRastgele(7))); k.D.push(q); this.K.baskinci(q); if (k.D.length === 1) this.K.haykir('tunel', q); return; }
    if (k.t > 6 && !t.elle && !t.magara) { t.hedefAcik = 0; } if (k.t > 9) t.kuy = null;
  }

  guncelle(dt) {
    const o = this.c.oyuncu.konum; if ((this._t = (this._t ?? 0) - dt) <= 0) { this._t = 0.4; for (const t of this.L) { const u = Math.hypot(t.x - o.x, t.z - o.z); if (t.sag && u < 95) this._gorunum(t); if (t.g) t.g.visible = u < 110; } if (this.icerde && o.y > -30) this.icerde = null; else if (!this.icerde && o.y < -40) this.icerde = this.saglam[0] ?? this.L[0]; }
    for (const t of this.L) { if (t.kuy) this._cikar(t, dt); if (t.elle && (t.elle -= dt) <= 0) { t.elle = 0; if (!t.kuy && !t.magara) { t.hedefAcik = 0; t.e1.metin = 'KAPAĞI KALDIR'; } } const once = t.acik > 0.5; t.acik += (t.hedefAcik - t.acik) * Math.min(1, dt * 5); if (t.g && once !== t.acik > 0.5) { t.kapali.visible = t.acik <= 0.5; t.acikN.visible = t.acik > 0.5; if (t.kuy) { ses.kapi?.('ahsap', t.acik > 0.5, t.konum); this.c.patlama?.toz?.(t.x, t.y + 0.2, t.z, 1.6, 'toprak', { sure: 1.6, hy: 0.6, t: 0.4 }); } } }
    void kistir; void rastgeleSec; void PI; void TUNEL; void MAGARA;
  }
  durumuVer() { return this.L.map((t) => [Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, t.sag ? 1 : 0, t.bilinen ? 1 : 0, t.magara ? 1 : 0]); }
}
