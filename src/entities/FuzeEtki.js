/* ============================================================
   FuzeEtki.js — SIRA DIŞI BAŞLIKLAR

   girdap   düştüğü yerde üç saniye her şeyi içine çeker, sonra çöker
   ayaz     çevresini dondurur: donan on altı saniye kıpırdayamaz
   simsek   gökten art arda yıldırım indirir, en yakındakileri bulur
   suru     havada dağılır, her parçası ayrı bir düşmana gider
   Hepsi oyunun uydurmasıdır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, isaretliRastgele, rastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;

export class FuzeEtki {
  constructor(f) { this.f = f; this.c = f.c; this.D = f.D; this.L = []; this.simsek = []; }
  sifirla() { for (const e of this.L) e.g?.removeFromParent(); this.L.length = 0; for (const s of this.simsek) s.visible = false; }
  _dusman(p, R) { return this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && Math.hypot(d.konum.x - p.x, d.konum.z - p.z) < R); }
  _arac(p, R) { return this.c.filo.liste.filter((a) => a.volk && a.canli && Math.hypot(a.p.x - p.x, a.p.z - p.z) < R); }

  /* ---------------- girdap ---------------- */
  girdap(p, F, son) {
    const g = new THREE.Group(), kure = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })), m = this._halkaMal ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uZ: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; uniform float uZ; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
      void main(){ float r = length(v); if (r > 1. || r < .22) discard; float a = atan(v.y, v.x) + 2.2 / r + uZ * 5.; float d = n(vec2(cos(a), sin(a)) * 3. + r * 6.) * .6 + n(vec2(cos(a), sin(a)) * 9. + r * 14.) * .4; float k = smoothstep(.22, .30, r) * pow(1. - r, 1.6); vec3 c = mix(vec3(7., 2.6, .7), vec3(1.1, .5, 3.2), smoothstep(.25, .8, r)); gl_FragColor = vec4(c * d * k * 2.4, k); }` });
    const disk = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), m); kure.raycast = disk.raycast = () => {}; g.add(kure, disk); g.position.copy(p).y += 5; g.renderOrder = 8; this.D.kok.add(g); ses.gokGurultusu?.(); this.L.push({ t: 'girdap', g, kure, disk, p: g.position.clone(), z: p.y, s: 0, T: 3.3, F, son });
  }
  _girdap(e, dt) {
    const u = e.s / e.T, r = u < 0.12 ? u / 0.12 : u > 0.93 ? (1 - u) / 0.07 : 1, R = e.F.cekim ?? 38; e.kure.scale.setScalar(Math.max(0.01, 2.2 * r * (1 + Math.sin(e.s * 30) * 0.02))); e.disk.scale.setScalar(Math.max(0.01, 13 * r)); e.disk.rotation.y = 0.2; e.disk.rotation.x = 0.28; this._halkaMal.uniforms.uZ.value += dt;
    for (const d of this._dusman(e.p, R)) { const dx = e.p.x - d.konum.x, dz = e.p.z - d.konum.z, m = Math.hypot(dx, dz) || 1, v = 17 * (1 - m / R) + 3; d.donuk = Math.max(d.donuk ?? 0, 0.12); if (m > 1.4) { d.konum.x += dx / m * v * dt; d.konum.z += dz / m * v * dt; } const yk = kistir(1 - m / 9, 0, 1) * 4.4; d.konum.y = Math.max(this.D.zemin(d.konum.x, d.konum.y + 0.5, d.konum.z), e.z + yk); d.kok.position.copy(d.konum); d.kok.rotation.z = kistir(1 - m / 14, 0, 1) * 1.3; d._girdap = true; }
    for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, q = rastgele(9, R * 0.8), x = e.p.x + Math.cos(a) * q, z = e.p.z + Math.sin(a) * q; this.f.duman.ekle(x, this.D.yukseklik(x, z) + 0.5, z, -Math.cos(a) * q * 0.9 - Math.sin(a) * 9, 5, -Math.sin(a) * q * 0.9 + Math.cos(a) * 9, rastgele(0.6, 1.8), 1.7, 0.28); } const o = this.c.oyuncu, m = o.konum.distanceTo(e.p); if (m < 160) o.sarsintiEkle(0.02 * (1 - m / 160)); if (m < R * 0.8 && !o.arac && !o.siginakta) { o.hiz.x += (e.p.x - o.konum.x) / m * 22 * dt; o.hiz.z += (e.p.z - o.konum.z) / m * 22 * dt; }
    if (e.s < e.T) return false; for (const d of this.c.dalgalar.aktifDusmanlar) if (d._girdap) { d._girdap = false; d.kok.rotation.z = 0; } e.g.removeFromParent(); e.g.traverse((n) => n.geometry?.dispose()); e.son(); return true;
  }

  /* ---------------- ayaz ---------------- */
  ayaz(p, F) {
    const R = F.R * 1.5, g = new THREE.Group(), M = this._buz ??= new THREE.MeshStandardMaterial({ color: 0xcfe9f5, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.86, emissive: 0x1a3a4a }), yer = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), this._kar ??= new THREE.MeshStandardMaterial({ color: 0xe6f2f7, roughness: 0.9, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })); yer.position.y = 0.09; g.add(yer);
    const n = 34, I = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 2.2, 5), M, n), O = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.3, q = R * rastgele(0.25, 0.95), x = Math.cos(a) * q, z = Math.sin(a) * q; O.position.set(x, this.D.yukseklik(p.x + x, p.z + z) - p.y + 0.5, z); O.rotation.set(isaretliRastgele(0.6), a, isaretliRastgele(0.6)); O.scale.setScalar(rastgele(0.5, 1.5)); O.updateMatrix(); I.setMatrixAt(i, O.matrix); } I.castShadow = true; g.add(I); g.traverse((q) => { q.raycast = () => {}; }); g.position.copy(p); this.D.kok.add(g); this.L.push({ t: 'ayaz', g, yer, I, p: p.clone(), R, s: 0, T: 17 }); for (const d of this._dusman(p, R)) { d.donuk = 16; this.c.dalgalar && d.bastirilma !== undefined && (d.bastirilma = 1); } for (const a of this._arac(p, R)) { a._buz = 16; a.v = 0; a.gorev = null; a.kum.gaz = 0; }
    for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283; this.f.duman.ekle(p.x, p.y + 1, p.z, Math.cos(a) * rastgele(8, 30), rastgele(1, 7), Math.sin(a) * rastgele(8, 30), rastgele(2, 5), rastgele(3, 6), 0.5); }
  }
  _ayaz(e, dt) { const k = Math.min(1, e.s / 0.35), b = kistir((e.T - e.s) / 2, 0, 1); e.yer.scale.setScalar(e.R * k); e.I.scale.set(k, Math.max(0.01, k * b), k); if (e.s < e.T) { for (const a of this._arac(e.p, e.R)) if (a._buz > 0) { a._buz -= dt; a.v = 0; a.kum.gaz = 0; } if ((e.q = (e.q ?? 0) - dt) <= 0) { e.q = 0.25; const a = Math.random() * 6.283, q = Math.random() * e.R; this.f.duman.ekle(e.p.x + Math.cos(a) * q, e.p.y + 0.5, e.p.z + Math.sin(a) * q, 0, 0.8, 0, 1.6, 2.4, 0.5); } return false; } e.g.removeFromParent(); e.I.dispose(); return true; }

  /* ---------------- şimşek ---------------- */
  yildirimlar(p, F) { this.L.push({ t: 'simsek', p: p.clone(), R: F.cekim ?? 60, s: 0, n: F.carpma ?? 16, b: 0.2, h: F.hasar, ad: F.ad, vur: new Set() }); }
  _cak(p) {
    const m = this.simsek.find((q) => !q.visible) ?? (() => { const q = new THREE.Mesh(new THREE.BufferGeometry(), this._sm ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 6.4, 9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); q.frustumCulled = false; q.raycast = () => {}; this.D.kok.add(q); this.simsek.push(q); return q; })();
    const P = [], k = this.c.motor.kamera.position, y = V(p.x - k.x, 0, p.z - k.z).normalize(), sx = -y.z, sz = y.x, kol = (a, b, w, n) => { let q = a.clone(); for (let i = 1; i <= n; i++) { const r = a.clone().lerp(b, i / n); if (i < n) { r.x += isaretliRastgele(3.2); r.z += isaretliRastgele(3.2); } const u = w * (1 - i / n * 0.4); P.push(q.x - sx * u, q.y, q.z - sz * u, q.x + sx * u, q.y, q.z + sz * u, r.x + sx * u, r.y, r.z + sz * u, q.x - sx * u, q.y, q.z - sz * u, r.x + sx * u, r.y, r.z + sz * u, r.x - sx * u, r.y, r.z - sz * u); if (w > 0.12 && i > 2 && Math.random() < 0.4) kol(r, r.clone().add(V(isaretliRastgele(16), -rastgele(8, 22), isaretliRastgele(16))), w * 0.4, 4); q = r; } }; kol(p.clone().add(V(isaretliRastgele(20), 95, isaretliRastgele(20))), p, 0.26, 12); m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.visible = true; m.userData.k = 0.16;
  }
  _simsek(e, dt) {
    if ((e.b -= dt) <= 0) { e.b = 0.13 + Math.random() * 0.1; if (e.n-- <= 0) return true; const L = this._dusman(e.p, e.R).filter((d) => !e.vur.has(d)), A = this._arac(e.p, e.R).filter((a) => !e.vur.has(a)), h = A[0] ?? L[Math.floor(Math.random() * L.length)]; let p; if (h) { e.vur.add(h); p = (h.p ?? h.konum).clone(); } else { const a = Math.random() * 6.283, q = Math.random() * e.R * 0.6; p = V(e.p.x + Math.cos(a) * q, 0, e.p.z + Math.sin(a) * q); p.y = this.D.yukseklik(p.x, p.z); } this._cak(p); ses.patlama?.(p, 0.6); this.c.patlama.namlu(p.clone().setY(p.y + 0.4), V(0, 1, 0), 0.9); if (h?.p) h.hasarAl(e.h * 2.2, 'patlama'); for (const q of this.c.dalgalar.alanHasari(p, 4.2, e.h, {})) if (q.sonuc?.oldurdu) this.c._dusmanOldu(q.dusman, e.ad.toLocaleLowerCase('tr-TR'), false); if (p.z < -920) this.c.maresal?.vurus(p, 5, e.h * 0.7); } return false;
  }

  /** Sürü: parçalar düşman bulursa ona, bulamazsa çevreye iner. */
  suruHedef(p, n, R) { const L = [...this._arac(p, R).map((a) => a.p), ...this._dusman(p, R).map((d) => d.konum)], C = []; for (let i = 0; i < n; i++) { const q = L[i % Math.max(1, L.length)]; const a = Math.random() * 6.283, u = q ? rastgele(0, 2) : rastgele(5, R * 0.7); C.push(q ? V(q.x + Math.cos(a) * u, 0, q.z + Math.sin(a) * u) : V(p.x + Math.cos(a) * u, 0, p.z + Math.sin(a) * u)); } return C; }

  guncelle(dt) {
    for (const m of this.simsek) if (m.visible && (m.userData.k -= dt) <= 0) m.visible = false;
    for (let i = this.L.length - 1; i >= 0; i--) { const e = this.L[i]; e.s += dt; if (this['_' + e.t](e, dt)) this.L.splice(i, 1); }
  }
}
