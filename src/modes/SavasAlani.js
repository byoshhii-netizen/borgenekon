/* ============================================================
   SavasAlani.js — ÖLENLER YERDE KALIR, SİLAHI ALINIR

   Düşen asker durulduğunda iskeletinden kurtulur: o anki duruşu
   köşe köşe hesaplanıp duran bir ağa basılır. Yaşayan beden
   havuza döner; yerdekinin çizim dışında maliyeti yoktur. Böylece
   kırk beş saniye yerine on beş dakika kalabilirler.

   Silahı yanında durur. F ile alınır: şarjöründe ne kaldıysa ve
   yeleğindeki yedek şarjörler kadar fişekle birlikte.
   ============================================================ */
import * as THREE from 'three';
import { bedenGeometrisi } from '../entities/Beden.js';
import { cesetMalzemesi, geometriAt, tersSira } from '../entities/Ceset.js';
import { askerSilahi } from '../entities/AskerSilahi.js';
import { SILAHLAR } from '../weapons/WeaponRegistry.js';
import { oyun } from '../core/GameState.js';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { kistir, rastgeleTam } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), OMUR = 900, BATIS = 9, A = V(), B = V();
/** Askerin elindeki kalıp → oyuncunun kullandığı silah. */
export const DUSEN_SILAH = { tufek: 'akm', makineli: 'm249', nisanci: 'm24', vk9: 'vk9', vk3: 'vk3', vk60: 'vk60', roketatar: 'rpg7', kas47: 'kas47', kasr: 'kasr', kasdrg: 'kasdrg', kasrpg: 'rpg7' };

export class SavasAlani {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = []; this.kok = new THREE.Group(); this.kok.name = 'savas-alani'; this.D.kok.add(this.kok); this.t = 0; this.lt = 0; }
  get enCok() { return ayarlar.sade ? 12 : ayarlar.al('gorusMesafesi') < 400 ? 26 : 48; }

  /* ---------------- duran bedene çevirme ---------------- */
  /** Kemiklerin son hâli, cesedin kendi yerine göre. */
  _don(k) {
    k.kok.updateMatrixWorld(true); const S = k.beden.skeleton, p = V(k.kok.position.x, 0, k.kok.position.z); const g = V(); k.govde.localToWorld(g.set(0, 0.95, 0)); p.set(g.x, this.D.zemin(g.x, g.y + 0.5, g.z), g.z); const K = S.bones.map((b, i) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z).multiply(b.matrixWorld).multiply(S.boneInverses[i]).multiply(k.beden.bindMatrix)); K.length = 12;
    const c = { p, K, gorunum: k.gorunum, lod: -1, t: 0, ag: null, sl: null, ad: null, sar: 0, yed: 0, boy: k.boyCarpan ?? 1, ulke: k.tur?.ulke ?? 'sizici' }; this._silah(c, k); this._orgu(c, 1); this.L.push(c); this._sinirla(); return c;
  }
  _silah(c, k) {
    const a = DUSEN_SILAH[k.tur?.silah]; if (!a || !SILAHLAR[a] || k._silahAlindi) return; const y = k._yerSilah?.n ?? k.silahTasiyici; if (!y) return; const h = askerSilahi(k.tur.silah, false), g = new THREE.Group(); y.updateWorldMatrix(true, false); y.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.scale.set(Math.abs(g.scale.x), Math.abs(g.scale.y), Math.abs(g.scale.z));
    if (!k._yerSilah) { /* uzakta devrildi: silah yanına düşmüş sayılır */ g.position.copy(c.p).add(V(0.5, 0.035, 0.35)); g.quaternion.setFromAxisAngle(V(0, 1, 0), Math.random() * 6.28).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); } g.position.y = this.D.zemin(g.position.x, g.position.y + 0.5, g.position.z) + 0.035; h.ag.raycast = () => {}; h.ag.castShadow = false; if (h.ag.userData.yakin) h.ag.geometry = h.ag.userData.yakin; g.add(h.silah); this.kok.add(g); c.sl = g; c.ag2 = h.ag; c.ad = a; [c.sar, c.yed] = this._mermi(a, k);
  }
  _mermi(a, k) { if (k._mermi) return k._mermi; const t = SILAHLAR[a], s = t.sarjor ?? 30, roket = t.sinif === 'roketatar' || s < 2; return (k._mermi = roket ? [1, rastgeleTam(0, 2)] : [Math.max(1, Math.round(s * kistir((k.sarjorKalan ?? 18) / 30, 0.1, 1))), s * rastgeleTam(1, s >= 75 ? 1 : 3)]); }
  _orgu(c, lod) {
    const g = bedenGeometrisi(c.gorunum, lod), P = g.attributes.position.array, N = g.attributes.normal.array, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, n = P.length / 3, p = new Float32Array(n * 3), m = new Int8Array(n * 4), E = c.K.map((q) => q.elements), top0 = SW instanceof Uint8Array ? 255 : SW instanceof Uint16Array ? 65535 : 1;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], d = N[i * 3 + 2]; let X = 0, Y = 0, Z = 0, u = 0, v = 0, w = 0, T = 0;
      for (let k = 0; k < 4; k++) { const q = SW[i * 4 + k] / top0; if (!q) continue; const e = E[SI[i * 4 + k]]; if (!e) continue; T += q; X += q * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += q * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += q * (e[2] * x + e[6] * y + e[10] * z + e[14]); u += q * (e[0] * a + e[4] * b + e[8] * d); v += q * (e[1] * a + e[5] * b + e[9] * d); w += q * (e[2] * a + e[6] * b + e[10] * d); }
      T ||= 1; Y /= T; /* yere değen yer yassılır */ if (Y < 0.02) Y = 0.004 + Math.max(0, Y + 0.05) * 0.23; p[i * 3] = X / T; p[i * 3 + 1] = Y; p[i * 3 + 2] = Z / T; const L = Math.hypot(u, v, w) || 1; m[i * 4] = u / L * 127; m[i * 4 + 1] = v / L * 127; m[i * 4 + 2] = w / L * 127;
    }
    const y = new THREE.BufferGeometry(); y.setAttribute('position', new THREE.BufferAttribute(p, 3)); y.setAttribute('normal', new THREE.BufferAttribute(m, 4, true)); y.setAttribute('color', g.attributes.color); y.setAttribute('aYuzey', g.attributes.aYuzey); y.setAttribute('aAsil', g.attributes.position); y.setIndex(tersSira(g.index)); y.boundingSphere = new THREE.Sphere(V(0, 0.2, 0), 1.6 * c.boy);
    if (!c.ag) { c.ag = new THREE.Mesh(y, cesetMalzemesi(-1)); c.ag.position.copy(c.p); c.ag.receiveShadow = true; c.ag.raycast = () => {}; c.ag.name = 'yatan'; this.kok.add(c.ag); c.ag.updateMatrixWorld(true); } else { geometriAt(c.ag.geometry); c.ag.geometry = y; } c.lod = lod;
  }
  _sil(c) { const i = this.L.indexOf(c); if (i >= 0) this.L.splice(i, 1); if (c.ag) { c.ag.removeFromParent(); geometriAt(c.ag.geometry); } c.sl?.removeFromParent(); c.ag = c.sl = null; }
  _sinirla() { while (this.L.length > this.enCok) { const o = this.c.oyuncu.konum; let en = 0, u = -1; this.L.forEach((c, i) => { const m = c.p.distanceTo(o) + c.t * 0.25; if (m > u) { u = m; en = i; } }); this._sil(this.L[en]); } }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    if ((this.t -= dt) <= 0) { this.t = 0.2; if (!this.c.online?.acik) for (const k of this.c.dalgalar.dusmanlar) { if (k.canli || k.yaraliD || k._dusuyor || k.olumZamani < 2 || k.olumZamani > 60 || !k.kok.visible || !k.beden) continue; if (k._rd ? !k._rd.bitti && k.olumZamani < 9 : k.olumZamani < 6) continue; this._don(k); k._mermi = null; k._silahAlindi = false; k.kok.visible = false; if (k._yerSilah) k._yerSilah.n.visible = false; k.olumZamani = 99; break; } }
    const kam = this.c.motor.kamera.position; for (let i = this.L.length - 1; i >= 0; i--) { const c = this.L[i]; c.t += dt; if (c.t > OMUR) { const b = (c.t - OMUR) / BATIS; if (b >= 1) { this._sil(c); continue; } c.ag.position.y = c.p.y - b * 0.5; c.ag.updateMatrixWorld(); if (c.sl) c.sl.position.y -= dt * 0.03; } }
    if ((this.lt -= dt) <= 0) { this.lt = 0.25; const g = Math.min(230, ayarlar.al('gorusMesafesi') ?? 300); let bir = false; for (const c of this.L) { const u = c.p.distanceTo(kam), h = u < 9 && !ayarlar.sade ? 0 : u < 34 ? 1 : 2; c.ag.visible = u < g; if (c.sl) c.sl.visible = u < g * 0.6; c.ag.castShadow = u < 22; if (!bir && c.ag.visible && h !== c.lod && Math.abs(h - c.lod) > 0) { this._orgu(c, h); bir = true; } } }
  }

  /* ---------------- silahını alma ---------------- */
  _aday(o) {
    let en = null, u = 2.1; const bak = (p, x) => { const d = Math.hypot(p.x - o.x, p.z - o.z); if (d < u && Math.abs(p.y - o.y) < 1.6) { u = d; en = { ...x, p }; } }; for (const c of this.L) if (c.sl) { bak(c.sl.position, { c }); bak(c.p, { c }); }
    /* henüz düşmüş, durulmamış olan */ if (!this.c.online?.acik) for (const k of this.c.dalgalar.dusmanlar) { const n = k._yerSilah?.n; if (k.canli || k.yaraliD || k._silahAlindi || !n?.visible || k.olumZamani < 0.7 || !DUSEN_SILAH[k.tur?.silah]) continue; bak(n.position, { k }); bak(k.konum, { k }); } return en;
  }
  yakin(oyuncu) {
    if (!this.L.length && !this.c.dalgalar.dusmanlar.length) return null; const e = this._aday(oyuncu.konum); if (!e) return null; const a = e.c?.ad ?? DUSEN_SILAH[e.k.tur.silah], [s, y] = e.c ? [e.c.sar, e.c.yed] : this._mermi(a, e.k), T = SILAHLAR[a], var1 = !!this.c.tecizhat.nerede(a); return { tur: 'ceset', ...e, ad: a, sar: s, yed: y, metin: var1 ? `${T.ad} · ${s + y} MERMİSİNİ AL` : `${T.ad} AL · ${s} / ${y} MERMİ` };
  }
  al(e) {
    const c = this.c, T = c.tecizhat, t = SILAHLAR[e.ad], n = e.sar + e.yed, v = T.nerede(e.ad), en = t.enFazlaYedek ?? 9999; if (e.c && !e.c.sl) return; if (v) { const s = v.no ? T.yuvalar.get(v.no) : T.canta[v.i]; s.yedek = Math.min(en, (s.yedek ?? 0) + n); if (v.no) T.gec(v.no); }
    else { const yeni = !oyun.silahSahip(e.ad); oyun.silahAl(e.ad); T.ver(e.ad, { kusan: true }); const w = T.nerede(e.ad), s = w.no ? T.yuvalar.get(w.no) : T.canta[w.i]; s.sarjordaki = Math.min(e.sar, s.tanim?.sarjor ?? t.sarjor); s.yedek = e.yed; if (yeni && t.ganimet) c.hud.bildirim(`${t.ad} ARTIK SENİN`, t.tamAd.split('·')[1]?.trim() ?? '', 'basari', 3600, 'ganimet'); }
    if (e.c) { e.c.sl.removeFromParent(); e.c.sl = null; } else { e.k._silahAlindi = true; const n2 = e.k._yerSilah?.n; if (n2) n2.visible = false; } ses.sarjor?.('sok'); ses.techizat?.(1); c.hud.envanteriGuncelle(T.seritVerisi()); c.etkilesim?.sifirla();
  }
  temizle() { while (this.L.length) this._sil(this.L[0]); }
}
