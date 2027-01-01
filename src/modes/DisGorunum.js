/* ============================================================
   DisGorunum.js — KENDİNİ DIŞARIDAN GÖR (K)

   Yürürken, dururken, sigara yakarken, çay içerken: kamera omzun
   arkasına geçer, bedenin yaptığın işi aynen yapar. Nişan alınca,
   araca binince, bağdaş gibi kendi kamerası olan duruşlarda
   aradan çekilir, bitince geri gelir. Çevrimiçinde kendi düzeni
   vardır (Cevrimici._ucuncu).
   ============================================================ */
import * as THREE from 'three';
import { Karakter } from '../cevrimici/Karakterler.js';
import { BAYRAK as F, SILAH_NO } from '../cevrimici/Veri.mjs';
import { kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { SigaraMolasi } from '../entities/SigaraMolasi.js';
import { elBirak } from '../entities/ElBicim.js';
import { YAKMA } from '../weapons/Cakmak.js';
import { BASKAN, baskanTak, gozlukBak } from './Benlik.js';
import { gozlukPozu, saatPozu } from '../entities/Pozlar.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), B = V(), G = V(), S = V(), ara = (a, b, c, d, x) => c + (d - c) * kistir((x - a) / (b - a), 0, 1);

export class DisGorunum {
  constructor(c) { this.c = c; this.acik = false; this.k = null; this.u = 0; }
  /** K: arkadan, önden, içeriden. */
  degistir() { if (!this.acik) { this.acik = true; this.on = false; this.u = 0; } else if (!this.on) this.on = true; else this.acik = false; ses.arayuz('gez'); }
  get uygun() { const c = this.c, o = c.oyuncu; return this.acik && !c.online?.acik && !c.filo.binili && !c.pilot.binili && !c.agir.basinda && !o.ozel && !o.olu && !o.uyku && !o.donuk && !o.oturma && !c.siha?.a && !(c.hareket?.mod) && !c.tecizhat.aktif?.nisanda && !c.durbun?.acik && !(c.tecizhat.aktif?.alet); }
  _kapat() { if (!this.k) return; this._dalSok(); this.k.k.kok.visible = false; this.gorunen = false; this.c.motor.silahGizle = false; document.body.classList.remove('dis-kamera'); }
  /** Kılık değişti (eldiven): gövde yeniden kurulur. */
  _yenile() { if (!this.k) return; this._kapat(); this.k.yikim(); this.k = null; if (this.mola) this.mola = this.sg = null; }
  _kur() {
    if (this.k) { this.k.k.kok.visible = true; return this.k; } const k = this.k = new Karakter(this.c.dunya, { ...BASKAN, id: 'dis', ad: '', soyad: '', olu: false }); k.sabit = true; baskanTak(k); k.k.kok.name = 'oyuncu-dis'; return k;
  }
  /** Askerlerin sigara duruşu, senin elindekinin zamanıyla sürülür. */
  _sigara(k, a, dt) {
    const M = this.mola ??= new SigaraMolasi(this.c), s = this.sg ??= { a: k, t: 7, don: 3, sayi: 1, boy: 0.055, w: 1, cek: 0, ara: 1e9, kes: false, duman: 0, dal: null, yanik: false }, d = a._sg ?? {}, P = a.paketOyunu, C = a.cakmak; s.a = k;
    if (P?.aktif && !C?.aktif) s.t = ara(0, 2.4, 0.9, 4.35, P.t); else if (C?.aktif) { const t = C.t; s.t = t < YAKMA.cak ? ara(0, YAKMA.cak, 4.4, 5.2, t) : t < YAKMA.cek ? ara(YAKMA.cak, YAKMA.cek, 5.2, 6.1, t) : ara(YAKMA.cek, YAKMA.son, 6.1, 7.0, t); s.don = 0.76; s.sayi = 0; }
    else { s.t = 7; if (d.nefes > 0 || d.oks > 0 && !(d.at > 0)) { s.sayi = 1; s.don = s.don > 2.4 ? 0 : Math.min(1.3, s.don + dt * 1.5); this._cek = true; } else { if (this._cek) { this._cek = false; s.don = Math.max(s.don, 1.75); for (let i = 0; i < 12; i++) M._ufle(k); } s.don = Math.min(2.6, s.don + dt); } }
    s.at = d.at > 0 ? d.at * 1.1 : undefined; const var_ = !!d.dalVar && !d.firladi; if (!var_ && !P?.aktif && s.dal) this._dalSok(); s.yanik = !!d.yandi || (C?.koz ?? 0) > 0.4 && !!C?.aktif;
    M._duruma(s, 1); if (var_ || P?.aktif) M._esya(s, s.t); if (!s.dal) return; s.boy = Math.max(0.006, 0.055 * (1 - (d.bitmis ?? 0) * 0.9)); s.kagit.scale.y = s.boy; s.kul.position.y = s.koz.position.y = 0.026 + s.boy; s.kul.visible = !!d.yandi; s.koz.material.color.setRGB(...(s.yanik ? d.nefes > 0 ? [5.2, 1.7, 0.3] : [1.5, 0.35, 0.08] : [0.3, 0.22, 0.16]));
    if (s.yanik && (s.duman -= dt) <= 0) { s.duman = 0.09; s.koz.getWorldPosition(B); this.c.balistik.parcacikEkle({ konum: B.clone(), hiz: V((Math.random() - 0.5) * 0.08, 0.30 + Math.random() * 0.1, (Math.random() - 0.5) * 0.08), renk: new THREE.Color(0xc2c3be), boyut: 0.035, sure: 1.8, yercekimi: -0.02, surukleme: 0.5, saydam: 0.34 }); }
    const oks = d.oks > 0 ? Math.sin(performance.now() / 60) : 0; if (oks) { k.govde.rotation.x += 0.10 + oks * 0.05; k._ek = [(k._ek?.[0] ?? 0) + 0.10 + oks * 0.05, k._ek?.[1] ?? 0, k._ek?.[2] ?? 0, k._ek?.[3] ?? 0]; }
  }
  _dalSok() { const s = this.sg; if (!s) return; for (const q of ['dal', 'pk', 'ck']) { s[q]?.removeFromParent(); s[q] = null; } s.alev = null; s.yanik = false; }
  /** Oyuncu kamerasından ve silahtan sonra, her kare. */
  guncelle(dt) {
    if (!this.uygun) { if (this.gorunen) this._kapat(); return; }
    const c = this.c, o = c.oyuncu, a = c.tecizhat.aktif, q = this._kur(), k = q.k, kam = c.motor.kamera; if (!this.gorunen) { this.gorunen = true; k._lod = -1; k._yk = null; document.body.classList.add('dis-kamera'); } c.motor.silahGizle = true; gozlukBak(q);
    const sig = !!a?.model?.sigara, ic = a?.tanim?.sinif === 'icecek', bos = sig || ic || !a || c._telsizElde; let s = bos ? 0 : SILAH_NO.indexOf(a.anahtar); if (s < 0) s = 0; if (s !== q.s) q._silahTak(s);
    k.konum.copy(o.konum); k.hiz.set(o.hiz.x, 0, o.hiz.z); /* boştayken gövde bakışa ağır döner, yürürken hemen */ const hy = o.bakis.yaw + PI, v = Math.hypot(o.hiz.x, o.hiz.z); let f = Math.atan2(Math.sin(hy - (k._yk ?? hy)), Math.cos(hy - (k._yk ?? hy))); if (v < 0.3 && Math.abs(f) < 1.0 && bos) k._yk = hy - f; else { const g = 1 - Math.exp(-(v > 0.3 ? 12 : 5) * dt); k._yk = hy - f * (1 - g); } k.yaw = k._yk;
    const ates = performance.now() - (c._sonAtes ?? -1e9) < 260 || (a?.sonAtisZamani !== undefined && c.zaman - a.sonAtisZamani < 0.26); q.pitch = o.bakis.pitch; q.f = (o.kosuyor ? F.kos : 0) | (o.egilmeOrani > 0.5 ? F.egil : 0) | (o.yatmaOrani > 0.5 ? F.yat : 0) | (ates ? F.nisan : 0) | (c._telsizElde && c._telsizElde !== 'saat' ? F.telsiz : 0) | (ic ? F.icecek : 0); if (ic) q._cekZorla = (this._ic = (this._ic ?? 0) + (((a.icecekDurum?.kaldirma ?? 0) > 0.05 ? 1 : 0) - (this._ic ?? 0)) * Math.min(1, dt * 5)); else q._cekZorla = undefined;
    /* kamera: omuz arkası, duvara girmez */ const y = o.ileriVektor; S.set(Math.cos(o.bakis.yaw), 0, -Math.sin(o.bakis.yaw)); const goz = o.konum.y + (o.gozYuksekligi ?? 1.68) + 0.06; B.set(o.konum.x, goz, o.konum.z).addScaledVector(S, sig || ic ? 0.30 : 0.42); G.copy(y).negate(); if (this.on) { G.set(y.x, 0.02, y.z).normalize(); B.set(o.konum.x, goz - 0.16, o.konum.z).addScaledVector(S, -0.18); } let u = sig || ic ? 1.75 : 2.5; const r = c.balistik.isin; r.set(B, G); r.far = u + 0.3; for (const h of r.intersectObjects(c.dunya.isinHedefleri, false)) if (h.distance > 0.2 && !h.object.material?.transparent) { u = Math.max(0.45, Math.min(u, h.distance - 0.25)); break; }
    this.u += (u - this.u) * Math.min(1, dt * (u < this.u ? 30 : 5)); kam.position.copy(B).addScaledVector(G, this.u); kam.position.y = Math.max(kam.position.y, c.dunya.zemin(kam.position.x, o.konum.y + 1, kam.position.z) + 0.2); if (this.on) kam.lookAt(B); kam.updateMatrixWorld();
    q.guncelle(dt, 0, c, c.zaman); k._bakisYaw = hy; k._bakisEgim = -o.bakis.pitch * 0.7; if (k.canBariGrup) k.canBariGrup.visible = false; if (sig && !(q.f & F.yat)) { if (k._elBs && !k.silahTasiyici) elBirak(k); this._sigara(k, a, dt); } else if (this.sg?.dal) this._dalSok(); const H = c.hareket; if (H.saat.acik) saatPozu(k, H.saat.e); if (H.gozluk.acik) gozlukPozu(k, H.gozluk.e); k.kok.updateMatrixWorld(true);
  }
  /** Sigarayı yüzünü görerek içmek için: bakış serbest kalır, gövde yerinde. */
  sifirla() { this.acik = false; this._kapat(); if (this.k) { this.k.yikim(); this.k = null; } this.sg = null; }
}
