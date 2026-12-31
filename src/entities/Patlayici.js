/* ============================================================
   Patlayici.js — EL BOMBASI, MOLOTOF, DİNAMİT, C4

   El bombası: tık basılıyken sol el pimi çeker, yay görünür;
   bırakınca mandal fırlar, bomba seker, üç buçuk saniyede patlar.
   Hızlı tuş (C) elindeki silahı bırakmadan aynı işi yapar.

   Molotof ve dinamit: sol tık basılı tutunca kol geriye gider,
   düşeceği yer çizilir; bırakınca atılır. Molotof çarptığı yeri
   yakar, dinamit seker ve fitili bitince patlar.

   C4: yakındaki duvara, araca, yere yapışır; uzağa bakıyorsan
   atılır, düştüğü yerde kalır. Sağ tık kumandaya basar, hepsi
   birden patlar.
   ============================================================ */
import * as THREE from 'three';
import { HILE } from '../core/HileDurumu.js';
import { kistir, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { BIRAKMA } from '../weapons/AtisKolu.js';
import { alevSaati, patlayiciGovde } from '../weapons/PatlayiciModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), Z = V(0, 0, 1), YC = 11.5, FITIL = 4.2, EN_COK_C4 = 8;
const AYAR = { elbombasi: { hiz: 19.5, R: 7.2, h: 165, yikim: 160, fitil: 3.5 },  molotof: { hiz: 19, R: 3.6, sure: 11 }, dinamit: { hiz: 18, R: 9, h: 300, yikim: 900 }, c4: { hiz: 7.5, R: 10.5, h: 460, yikim: 2100 } };

export class Patlayicilar {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = []; this.havuz = { elbombasi: [], molotof: [], dinamit: [], c4: [] }; this.sira = []; this.z = 0; this._izKur(); }
  sifirla() { this.gec = []; for (const b of this.L) this._birak(b); this.L.length = this.sira.length = 0; this.iz.visible = false; }
  get kurulu() { return this.L.filter((b) => b.tur === 'c4' && b.dur).length; }
  _al(tur) { const H = this.havuz[tur]; let m = H.pop(); if (!m) { m = patlayiciGovde(tur); this.D.kok.add(m.g); } m.g.visible = true; if (m.alev) m.alev.visible = tur !== 'c4'; if (m.pim) m.pim.visible = m.mandal.visible = false; return m; }
  _birak(b) { b.m.g.visible = false; if (b.m.g.parent !== this.D.kok) this.D.kok.add(b.m.g); this.havuz[b.tur].push(b.m); }

  /* ---------------- elde ---------------- */
  /** Oyuncunun elindeyken her kare. s: Silah */
  girdi(s, g, dt) {
    const hz = this._hz, bomba = s.anahtar === 'elbombasi';    if (hz) { hz.t += dt; if (!bomba || hz.t > 14) this._hz = null; }
    const tur = s.anahtar, c = this.c, o = c.oyuncu, var_ = (s.sarjordaki ?? 0) + (s.yedek ?? 0) > 0, P = s.atis ??= { kur: 0, at: 0, t: 0 }, bos = P.at <= 0 && s.hazir, tik = hz && !hz.basti ? (hz.basti = bos && var_) : g.bubasildi.has('Mouse0'), basili = hz ? g.basili.has(hz.tus) : g.fareTusu(0);
    if (tur === 'c4' && g.bubasildi.has('Mouse2')) { if (this.kurulu) { P.bas = 1; ses.arayuz('sec'); this.patlat(); } else ses.kuruTetik(); }
    if (tik && bos && var_) { P.tut = true; P.t = 0; P.pim = 0; if (tur !== 'c4' && !bomba) ses.arayuz('gez'); }
    if (P.tut) { P.t += dt; if (tur !== 'c4' && !(bomba && P.pim < 0.6)) this._izCiz(o, tur); if (bomba ? !basili && P.pim > 0.8 : !basili || P.t > 3.2) { P.tut = false; P.at = 1; P.firlatti = false; this.iz.visible = false; } } else this.iz.visible = false;
    if (P.at > 0 && !P.firlatti && P.at < (tur === 'c4' ? 0.62 : BIRAKMA)) { P.firlatti = true; this._firlat(s, o, P); }
    /* hızlı atış bitti: eski silah ele, eski erzak yuvasına */ if (hz?.basti && P.firlatti && !P.tut && P.at < 0.30) { this._hz = null; const T = c.tecizhat; if (hz.eski5) { const i = T.canta.findIndex((k) => k.anahtar === hz.eski5); if (hz.geri !== hz.no) T.gec(hz.geri, true); if (i >= 0) T.yuvayaKoy(hz.no, i); } else if (hz.geri !== hz.no) T.gec(hz.geri, true); c.hud.envanteriGuncelle?.(T.seritVerisi()); }
  }
  /** Hızlı tuş: bomba ele gelir, tuş bırakılınca atılır, eski silah döner. */
  hizli(tus) {
    const T = this.c.tecizhat, y = T.nerede('elbombasi'), k = y && (y.no ? T.yuvalar.get(y.no) : T.canta[y.i]); if (this._hz || T.aktif?.anahtar === 'elbombasi' && T.aktif.atis?.tut) return; if (!k || (k.sarjordaki ?? 0) + (k.yedek ?? 0) <= 0) { this.c.hud.altyazi('El bomban kalmadı. Marketten al ya da cephane tamamla.', 2200); ses.arayuz('hata'); return; }
    if (k.sarjordaki === 0) { k.sarjordaki = 1; k.yedek--; } const geri = T.aktifYuva, no = y.no ?? 5, eski5 = y.no ? null : T.yuvalar.get(5)?.anahtar ?? null; if (!y.no) { if (geri === 5) { T.yuvayaKoy(5, y.i); this._hz = { tus, no, geri: 5, eski5, t: 0 }; T.gec(5, true); return; } T.yuvayaKoy(5, y.i); } this._hz = { tus, no, geri, eski5, t: 0 }; if (geri !== no) T.gec(no, true);
  }
  _hiz(o, tur, v) { const y = o.ileriVektor, h = AYAR[tur].hiz; return v.copy(y).multiplyScalar(h).add(A.set(0, h * 0.20, 0)).add(B.copy(o.hiz).multiplyScalar(0.5)); }
  _firlat(s, o, P) {
    const tur = s.anahtar, kam = this.c.motor.kamera.position; if (!HILE.mermi) { if (s.sarjordaki > 0) s.sarjordaki--; else s.yedek--; if (s.sarjordaki === 0 && s.yedek > 0) { s.sarjordaki = 1; s.yedek--; } } this.c.hud.envanteriGuncelle?.(this.c.tecizhat.seritVerisi()); ses.savur('yumruk', o.konum);
    const p = kam.clone().addScaledVector(o.ileriVektor, 0.45).addScaledVector(o.sagVektor, 0.13); if (tur === 'c4') p.y -= 0.06; else { p.y += 0.05; /* gövde de atışa girer: bakış öne dürtülür */ o.sarsintiEkle?.(0.10); }
    if (tur === 'c4') { const v = this._bakilan(kam, o.ileriVektor, 2.7); if (v) { const b = this._ekle(tur, v.nokta, V()); this._yapis(b, v.nokta, v.normal, v.arac); return; } }
    const b = this._ekle(tur, p, this._hiz(o, tur, V())); b.fitil = AYAR[tur].fitil ?? FITIL - P.t; if (tur === 'elbombasi') { ses.mandal?.(p); this._mandalAt(p, o); } this.atildi?.(tur, p, b.v, b.fitil); b.don = V(isaretliRastgele(1), 0.4, isaretliRastgele(1)).normalize(); b.dh = tur === 'c4' ? 3 : 8;
  }
  /** Mandal: tapadan kurtulup yana sıçrayan ince saç. */
  _mandalAt(p, o) { const m = this._mnd ??= (() => { const n = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.0016), new THREE.MeshStandardMaterial({ color: 0x4a5134, roughness: 0.5, metalness: 0.5 })); n.raycast = () => {}; this.D.kok.add(n); return { n, v: V(), t: 9 }; })(); m.n.position.copy(p); m.n.visible = true; m.t = 0; m.v.copy(o.sagVektor).multiplyScalar(1.6).add(A.set(isaretliRastgele(0.5), 2.2, isaretliRastgele(0.5))).addScaledVector(o.ileriVektor, 2.4); }
  /** Ağdaki başka oyuncunun attığı: yalnız görünür, hasarı sunucu yazar. */
  goster(tur, p, v, fitil, bekle = 0) { if (!AYAR[tur]) return; if (bekle > 0) { (this.gec ??= []).push([bekle, tur, p, v, fitil - bekle]); return; } const b = this._ekle(tur, p, v); b.fitil = fitil; b.don = V(0.6, 0.4, -0.7).normalize(); b.dh = 8; b.sahte = true; }
  _ekle(tur, p, v) { const b = { tur, p: p.clone(), v, m: this._al(tur), t: 0, dur: false, fitil: 9 }; b.m.g.position.copy(p); b.m.g.quaternion.setFromAxisAngle(A.set(0, 0, 1), 0.4); this.L.push(b); if (tur === 'c4') { const C = this.L.filter((q) => q.tur === 'c4'); if (C.length > EN_COK_C4) { const e = C[0]; this._birak(e); this.L.splice(this.L.indexOf(e), 1); } } return b; }
  /** Işın: araç gövdesi ya da dünya. */
  _bakilan(p, y, u) { const a = this.c.filo._isin(p, y, u); const r = this.c.balistik.isin; r.set(p, y); r.far = a ? a.u : u; const h = r.intersectObjects(this.D.isinHedefleri, false)[0]; if (h) return { nokta: h.point.clone(), normal: h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : V(0, 1, 0) }; if (a) return { nokta: a.nokta, normal: y.clone().negate(), arac: a.arac }; return null; }
  _yapis(b, p, n, arac = null) {
    b.dur = true; b.v.set(0, 0, 0); if (n.dot(this.c.oyuncu.ileriVektor) > 0) n.negate(); const g = b.m.g; b.p.copy(p).addScaledVector(n, 0.028); g.position.copy(b.p); g.quaternion.setFromUnitVectors(A.set(1, 0, 0), n); if (Math.abs(n.y) < 0.7) { /* duvarda kalıp dik dursun */ g.up.set(0, 1, 0); const m = new THREE.Matrix4().makeBasis(n.clone(), V(0, 1, 0).addScaledVector(n, -n.y).normalize(), V().crossVectors(n, V(0, 1, 0)).normalize()); g.quaternion.setFromRotationMatrix(m); }
    if (arac) { b.arac = arac; arac.nesne.updateWorldMatrix(true, false); arac.nesne.attach(g); } ses.isabet?.(arac ? 'metal' : 'beton', b.p); this.sira.push(b);
  }

  /* ---------------- dünyada ---------------- */
  /** Kumanda: hepsi, yakından uzağa, kısa aralıkla. */
  patlat() { const o = this.c.oyuncu.konum, C = this.L.filter((b) => b.tur === 'c4' && b.dur && !b.say).sort((a, b) => a.p.distanceTo(o) - b.p.distanceTo(o)); C.forEach((b, i) => { b.say = 0.18 + i * 0.16; }); return C.length; }
  guncelle(dt) {
    if (this.gec?.length) this.gec = this.gec.filter((q) => (q[0] -= dt) > 0 || (this.goster(q[1], q[2], q[3], q[4]), false));
    this.z += dt; alevSaati(this.z); { const m = this._mnd; if (m && m.t < 6) { m.t += dt; m.v.y -= YC * dt; m.n.position.addScaledVector(m.v, dt); const y = this.D.zemin(m.n.position.x, m.n.position.y + 0.3, m.n.position.z) + 0.01; if (m.n.position.y < y) { m.n.position.y = y; m.v.y *= -0.3; m.v.x *= 0.5; m.v.z *= 0.5; m.n.rotation.x = Math.PI / 2; } else m.n.rotation.x += dt * 14; if (m.t >= 6) m.n.visible = false; } }
    for (let i = this.L.length - 1; i >= 0; i--) {
      const b = this.L[i]; b.t += dt; let bitti = false; if (b.m.lamba) b.m.lamba.visible = (this.z * (b.say ? 9 : 1.2)) % 1 < 0.35;
      if (b.arac) { if (b.arac.yok || b.m.g.parent !== b.arac.nesne) { this._birak(b); this.L.splice(i, 1); continue; } b.m.g.getWorldPosition(b.p); }
      if (b.say) { b.say -= dt; if (b.say <= 0) bitti = true; }
      if (!b.dur) bitti = this._uc(b, dt) || bitti; if (b.tur === 'elbombasi' && (b.fitil -= dt) <= 0) bitti = true; if (b.tur === 'dinamit') { b.fitil -= dt; if (b.fitil <= 0) bitti = true; if ((b.kv = (b.kv ?? 0) - dt) <= 0) { b.kv = 0.04; const p = b.m.alev.getWorldPosition(A); this.c.balistik.parcacikEkle({ konum: p, hiz: B.set(isaretliRastgele(1.6), 1 + Math.random() * 1.6, isaretliRastgele(1.6)), renk: this._kv ??= new THREE.Color(0xffc45a), boyut: 0.05, sure: 0.22, yercekimi: 0.6, surukleme: 1.5 }); } }
      if (!bitti) continue; this.L.splice(i, 1); this._birak(b); if (!b.sahte) this._patla(b);
    }
  }
  /** Uçuş ve sekme. @returns {boolean} patladı mı */
  _uc(b, dt) {
    const n = 2; for (let k = 0; k < n; k++) {
      const h = dt / n; b.v.y -= YC * h; const u = b.v.length() * h, y = A.copy(b.v).normalize().clone(); if (b.yer) { b.v.multiplyScalar(1 - Math.min(1, h * 5)); }
      let v = u > 1e-4 ? this._bakilan(b.p, y, u + 0.05) : null; if (b.tur === 'molotof') for (const d of this.c.dalgalar.aktifDusmanlar) if (d.canli && Math.abs(d.konum.x - b.p.x) < 0.7 && Math.abs(d.konum.z - b.p.z) < 0.7 && b.p.y > d.konum.y && b.p.y < d.konum.y + 1.9) { v = { nokta: b.p.clone(), normal: V(0, 1, 0) }; break; }
      if (!v) { b.p.addScaledVector(b.v, h); const z = this.D.zemin(b.p.x, b.p.y + 0.4, b.p.z) + 0.03; if (b.p.y < z) v = { nokta: B.copy(b.p).setY(z).clone(), normal: V(0, 1, 0) }; }
      if (v) { if (b.tur === 'molotof') { b.p.copy(v.nokta); return true; } if (b.tur === 'c4') { this._yapis(b, v.nokta, v.normal, v.arac); return false; } b.p.copy(v.nokta).addScaledVector(v.normal, 0.045); const vn = b.v.dot(v.normal); if (vn < 0) { if (vn < -1.6) ses.isabet?.(b.tur === 'elbombasi' ? 'metal' : 'beton', b.p); b.v.addScaledVector(v.normal, -vn * 1.34); b.v.multiplyScalar(0.62); b.dh *= 0.6; } b.yer = v.normal.y > 0.6; if (b.yer && b.v.lengthSq() < 0.5) { b.v.set(0, 0, 0); b.dh *= 0.8; } }
    }
    const g = b.m.g; g.position.copy(b.p); if (b.dh > 0.05) g.rotateOnWorldAxis(b.don ?? Z, b.dh * dt); else if (b.yer && !b.yatik) { b.yatik = true; g.rotation.set(0, g.rotation.y, Math.PI / 2); } if (b.p.y < -60 || b.t > 20) return true; return false;
  }
  _patla(b) {
    const c = this.c, T = AYAR[b.tur], p = b.p.clone(); if (b.tur !== 'molotof') { if (b.arac?.canli) { const a = b.arac, tank = a.T.tur === 'tank'; a.hasarAl(b.tur === 'c4' ? (tank ? 1100 : 1500) : 300, 'patlama'); } c.agir.patla(p, T.R, T.h, b.tur, true, { zemin: b.arac ? 'metal' : 'toprak', yikim: T.yikim }); return; }
    /* şişe kırılır: kıvılcım, alev topu, yanan gölet */ p.y = Math.max(this.D.zemin(p.x, p.y + 0.3, p.z), p.y - 1.4) + 0.05; ses.isabet?.('metal', p); ses.patlama?.(p, 0.45); c._patlama(p); for (let i = 0; i < 3; i++) c.patlama.yanma(p.x + isaretliRastgele(1), p.y, p.z + isaretliRastgele(1), 1.5, true); for (let i = 0; i < 22; i++) c.balistik.parcacikEkle({ konum: p.clone().setY(p.y + 0.2), hiz: V(isaretliRastgele(6), 1 + Math.random() * 5, isaretliRastgele(6)), renk: this._kv ??= new THREE.Color(0xffc45a), boyut: 0.16, sure: 0.6, yercekimi: 0.9, surukleme: 1.2 });
    c.fuzeler.yangin.push({ p, R: T.R, kalan: T.sure, s: 0, el: true }); for (const q of c.dalgalar.alanHasari(p, T.R * 0.8, 55, {})) if (q.sonuc?.oldurdu) c._dusmanOldu(q.dusman, 'molotof', false); for (const a of c.filo.liste) if (a.canli && Math.hypot(a.p.x - p.x, a.p.z - p.z) < T.R + 1 && Math.abs(a.p.y - p.y) < 3) a.hasarAl(a.T.tur === 'tank' ? 40 : 130, 'patlama');
  }

  /* ---------------- düşeceği yer ---------------- */
  _izKur() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90), 3)); const G = this.iz = new THREE.Group(); this.izN = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.75, depthWrite: false, fog: false })); this.izH = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); G.add(this.izN, this.izH); G.visible = false; G.traverse((n) => { n.frustumCulled = false; n.raycast = () => {}; }); this.D.kok.add(G); }
  _izCiz(o, tur) {
    const kam = this.c.motor.kamera.position, p = this._ip ??= V(), v = this._iv ??= V(), P = this.izN.geometry.attributes.position; p.copy(kam).addScaledVector(o.ileriVektor, 0.45).addScaledVector(o.sagVektor, 0.13).y += 0.05; this._hiz(o, tur, v); let n = 0, son = false; for (let i = 0; i < 120 && !son; i++) { const h = 0.028; v.y -= YC * h; p.addScaledVector(v, h); const z = this.D.zemin(p.x, p.y + 0.4, p.z); if (p.y <= z) { p.y = z; son = true; } if (i > 3 && i % 3 === 0 && n < 30) P.setXYZ(n++, p.x, p.y, p.z); }
    this.izN.geometry.setDrawRange(0, n); P.needsUpdate = true; this.izH.position.copy(p).y += 0.06; this.izH.visible = son; this.iz.visible = true;
  }
}
void kistir;
