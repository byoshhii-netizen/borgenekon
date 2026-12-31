/* ============================================================
   Sevkiyat.js — BASKIN ERLERİ TIRLA GELİR

   Baskına yazılan her er, Volkarya'daki parktan kalkan bir tırın ya
   da kamyonun kasasındadır. Kol geçitte toplanır, baskın başlayınca
   hattın karşısına iner, erler kasadan atlar, araç geri döner.

     vurulan araç   içindekiler hatta varamaz
     araç yetmezse  erler geceden yola çıkmıştır: hattın kuzeyindeki
                    çukurda toplanır, oradan yürürler
     çekilme        kasadakiler geri götürülür
   ============================================================ */
import * as THREE from 'three';
import { isaretliRastgele, rastgele } from '../core/Utils.js';
import { gecitX } from '../world/Terrain.js';
import { erOturt } from '../entities/OturanEr.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KALKIS = 105;

export class Sevkiyat {
  constructor(cephe, filo) { this.c = cephe; this.D = cephe.dunya; this.F = cephe.filo; this.P = filo; this.sifirla(); }
  sifirla() { for (const s of this.K ?? []) s.er?.kaldir(); this.K = []; this.yaya = 0; this.dalga = 0; this.yt = 0; }
  get etkin() { return this.c.modAdi === 'cephe'; }
  get yolda() { return this.K.reduce((t, s) => t + s.yuk, 0) + this.yaya; }

  /** Baskın yaklaşınca kol kalkar. */
  _hazirla(n) {
    const M = this.c.maresal, yakit = M.ayakta('yakit') && M.yakit > 5; let kalan = n, no = this.K.length;
    while (kalan > 0 && yakit && this.K.length < 7) { const a = (kalan > 9 ? this.P.al('tir') ?? this.P.al('kamyon') : this.P.al('kamyon') ?? this.P.al('tir')); if (!a) break; const yuk = Math.min(a.T.kap, kalan); kalan -= yuk; M.yakit -= 1.5; const s = { a, yuk, ilk: yuk, no: no++, hal: 'toplan', t: 0, er: erOturt(a, yuk, 'piyade', this.D) }; a.sevk = s; a.z = { hal: 'sevk', no: s.no, t: 0, yuk: 0, ates: 9, hb: 9 }; this.K.push(s); this._toplan(s); }
    this.yaya += kalan;
  }
  _toplan(s) { const z = -236 - s.no * 21, zz = Math.max(z, -992); setTimeout(() => s.a.canli && s.hal === 'toplan' && this.F.git(s.a, gecitX(zz), zz, { hiz: 0.95, yakin: 6, bitti: () => { s.vardi = true; } }), s.no * 2600); }
  _ileri(s) { const b = this.c.dalgalar.plan?.baskin, x = !b ? 0 : s.no % 3 === 2 && b.oyalama !== undefined ? b.oyalama : b.asil; s.hal = 'yol'; s.t = 0; s.x = x; const k = this.K.filter((q) => q !== s && q.x === x).length; this.F.git(s.a, x * 0.62 + (k % 2 ? 11 : -9) + (k >> 1) * 7, -112 - (k >> 1) * 15 - (k % 2) * 6, { hiz: 1, yakin: 7, bitti: () => { if (s.hal === 'yol') { s.hal = 'indir'; s.t = 0; } } }); }

  /** Dalga yöneticisi her kare sorar. */
  guncelle(dt) {
    if (!this.etkin) return; const d = this.c.dalgalar, aktif = d.dalgaDurumu === 'aktif', ara = d.dalgaDurumu === 'ara';
    if (this.c.isgal?.surer || d.dalgaDurumu === 'gunSonu') { for (const s of [...this.K]) if (s.hal !== 'don') this._don(s); this.yaya = 0; this._kol(dt); return; }
    if ((aktif || (ara && d.araSuresi < KALKIS)) && d.dogacakKalan > this.yolda) { if (this.dalga !== d.dalga) { this.dalga = d.dalga; this.c.zirhli?.erkenBasla?.(d.dalga, d.plan); } this._hazirla(d.dogacakKalan - this.yolda); }
    /* plan küçüldü (çekilme): fazlası geri götürülür */ let faz = this.yolda - d.dogacakKalan; if (faz > 0) { const y = Math.min(faz, this.yaya); this.yaya -= y; faz -= y; for (const s of [...this.K].reverse()) { if (faz <= 0) break; const k = Math.min(faz, s.yuk); s.yuk -= k; faz -= k; if (!s.yuk && s.hal !== 'don' && s.hal !== 'indir') this._don(s, true); } }
    this._kol(dt);
    /* yayan gelenler: kapıdan çıkar, geçidi yürür */ if (aktif && this.yaya > 0 && (this.yt -= dt) <= 0 && d.aktifSayi < d.aktifSinir) { this.yt = rastgele(0.35, 0.8); const y = this._cukur(); if (y) { this.yaya--; d.dogacakKalan--; d._dusmanDogur(y); } }
  }
  /** Yayan gelenlerin toplandığı yer: hattın kuzeyi, oyuncunun görmediği ve zehrin az olduğu yan. */
  _cukur() {
    const o = this.c.oyuncu.konum, S = this.c.nukleer?.serpinti, b = this.c.dalgalar.plan?.baskin; if (!this._ck || this._ckD !== this.c.dalgalar.dalga || (this._ckN = (this._ckN ?? 0) + 1) > 8) { this._ckN = 0; this._ckD = this.c.dalgalar.dalga; let en = null, p = 1e9; for (let i = 0; i < 12; i++) { const z = rastgele(-330, -205), x = gecitX(z) + rastgele(-120, 120) + (b?.asil ?? 0) * 0.5, u = Math.hypot(x - o.x, z - o.z), q = (S?.doz?.(x, z) ?? 0) * 900 + Math.max(0, 120 - u) * 3 + Math.random() * 20; if (q < p) { p = q; en = V(x, 0, z); } } this._ck = en; }
    const y = this.D.yolAgi.acikYer(this._ck.x + isaretliRastgele(9), this._ck.z + isaretliRastgele(6), 9, true)?.clone(); if (y) y.y = this.D.yukseklik(y.x, y.z); return y;
  }
  _kol(dt) {
    const d = this.c.dalgalar, aktif = d.dalgaDurumu === 'aktif'; for (const s of [...this.K]) {
      const a = s.a; s.t += dt; if (!a.canli || a.yok || a.ters || !a.volk) { this._vuruldu(s); continue; } if (s.yuk !== s._y) { s._y = s.yuk; s.er?.say(s.yuk); }
      if (s.hal === 'toplan' && aktif) this._ileri(s); else if (s.hal === 'yol' && s.t > 140) { s.hal = 'indir'; s.t = 0; a.gorev = null; a.kum.gaz = 0; a.kum.el = true; }
      else if (s.hal === 'indir') { a.kum.el = true; if (s.yuk <= 0) { if ((s.bos = (s.bos ?? 0) + dt) > 2.2) this._don(s); } else if ((s.ara = (s.ara ?? 0.5) - dt) <= 0 && d.aktifSayi < d.aktifSinir) { s.ara = 0.42; this._birIn(s); } }
    }
  }
  _birIn(s) {
    const a = s.a, n = a.dunya(isaretliRastgele(1.2), 0, -(a.T.d / 2 + (a.T.dorsede ? 10.5 : 1.6)), V()), y = this.D.yolAgi.acikYer(n.x, n.z, 9, true)?.clone(); if (!y) { s.t = 0; return; } y.y = this.D.yukseklik(y.x, y.z); s.yuk--; const D = this.c.dalgalar; D.dogacakKalan--; const d = D._dusmanDogur(y, s.x); if (d) this.F.kapilar.dusman(d, a, s.yuk);
  }
  _don(s, erken = false) { s.hal = 'don'; s.er?.kaldir(); s.er = null; s.a.sevk = null; const i = this.K.indexOf(s); if (i >= 0) this.K.splice(i, 1); this.P.don(s.a); void erken; }
  _vuruldu(s) { const D = this.c.dalgalar, n = s.yuk; s.er?.kaldir(); s.er = null; s.a.sevk = null; const i = this.K.indexOf(s); if (i >= 0) this.K.splice(i, 1); if (n > 0) { D.dogacakKalan = Math.max(0, D.dogacakKalan - n); D.oldurulen += n; this.c.hud.bildirim(s.a.T.dorsede ? 'ASKER TIRI İMHA' : 'ASKER KAMYONU İMHA', `İçindeki ${n} er hatta varamadı`, 'basari', 4200, 'sevk'); this.c.maresal.moral -= 3; } }
  /** Kasaya isabet eden mermi bazen bir eri vurur. */
  mermi(a) { const s = a.sevk; if (!s || s.yuk <= 0 || Math.random() > 0.38) return false; s.yuk--; const D = this.c.dalgalar; D.dogacakKalan = Math.max(0, D.dogacakKalan - 1); D.oldurulen++; s.er?.say(s.yuk); return true; }
}
