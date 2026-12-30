/* ============================================================
   Enkaz.js — TUFAN'DAN SONRASI

   Patlama ve basınç dalgası her yere moloz, kırık kalas, sac,
   devrik ağaç savurur. Hava yarı temizlenince sığınaktaki
   askerler koruyucu giysiyle çıkar, parça parça toplar, toplama
   yerine yığar. İş gerçek zamanda uzun sürer; uyuyunca ya da
   vakit geçirince ekip çalışmaya devam eder. Oyuncu da F ile
   kaldırabilir. Yıkılan yapılar temizlik ilerledikçe onarılır.

   Bütün yığınlar bölge başına birkaç çoğaltılmış ağdır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { parca } from '../entities/FuzeModel.js';
import { aracKur } from '../entities/AracModel.js';
import { bedenGeometrisi } from '../entities/Beden.js';
import { yapiKaydi } from '../world/Mimar.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, UST = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), P = V();
const uret = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const MAKINE_FIYAT = 15000, ISCI = 7;
export const TULUM = { kalip: 'hafif', baslik: 'basortu', yuz: 0, ozellik: 'maske balistik', desen: 'tam', renkler: { ust: '#c29a24', alt: '#b58f20', yelek: '#9c7a18', bas: '#8a6a50', ortu: '#c29a24', maske: '#17181a', eldiven: '#1c1d1c', bot: '#161615', kayis: '#3a372c' } };

/* ---------------- yığın biçimleri ---------------- */
const tas = (K, r, x, y, z, w, renk, mal = 'beton') => K.kutu(w, w * (0.45 + r() * 0.35), w * (0.6 + r() * 0.5), x, y, z, mal, renk, { ry: r() * 6, rx: (r() - 0.5) * 0.9, rz: (r() - 0.5) * 0.9, dip: 0.8 });
const BICIM = [
  /* beton moloz */ (K) => { const r = uret(71); for (let i = 0; i < 15; i++) { const a = r() * 6.3, u = r() ** 0.7 * 1.15; tas(K, r, Math.cos(a) * u, 0.08 + (1.15 - u) * 0.3 * r(), Math.sin(a) * u, 0.2 + r() * 0.5 * (1.3 - u), i % 3 ? 0xa39a8b : 0x9a5f46, i % 3 ? 'beton' : 'tugla'); } for (let i = 0; i < 4; i++) { const a = r() * 6; K.cubuk([Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.3], [Math.cos(a) * 1.1, 0.4 + r() * 0.5, Math.sin(a) * 1.1], 0.013, 'metal', 0x6a4632, { s: 5 }); } },
  /* devrik kalas ve plaka */ (K) => { const r = uret(33); for (let i = 0; i < 6; i++) K.kutu(1.5 + r() * 1.3, 0.09, 0.15, (r() - 0.5) * 0.9, 0.1 + i * 0.075, (r() - 0.5) * 0.9, 'ahsap', [0x6d5a40, 0x7b6850, 0x57462f][i % 3], { ry: r() * 6, rz: (r() - 0.5) * 0.34 }); K.kutu(1.2, 0.12, 0.9, 0.3, 0.32, -0.2, 'siva', 0xb7ab94, { ry: 0.6, rz: 0.4 }); for (let i = 0; i < 7; i++) tas(K, r, (r() - 0.5) * 2.2, 0.07, (r() - 0.5) * 2, 0.12 + r() * 0.22, 0x9a5f46, 'tugla'); },
  /* sökülmüş ağaç */ (K) => { const r = uret(19); K.cubuk([-1.7, 0.17, 0], [1.5, 0.24, 0.25], 0.13, 'ahsap', 0x4a3c2b, { s: 9 }); for (let i = 0; i < 11; i++) { const x = -0.7 + r() * 2.3, a = r() * 6, u = 0.5 + r() * 0.9; K.cubuk([x, 0.24, 0.12], [x + 0.4 + r() * 0.5, 0.25 + Math.abs(Math.sin(a)) * u, 0.1 + Math.cos(a) * u], 0.026, 'ahsap', 0x51432f, { s: 5 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.3; K.cubuk([-1.65, 0.2, 0], [-2.0 - r() * 0.2, 0.25 + Math.sin(a) * 0.42, Math.cos(a) * 0.45], 0.03, 'ahsap', 0x3f3326, { s: 5 }); } },
  /* sac, varil, teneke */ (K) => { const r = uret(57); for (let i = 0; i < 4; i++) K.kutu(1.1 + r() * 0.5, 0.025, 0.75, (r() - 0.5) * 0.8, 0.1 + i * 0.1, (r() - 0.5) * 0.8, 'metal', [0x7d817c, 0x8a6a4e, 0x5e6a6c, 0x6b6256][i], { ry: r() * 6, rx: (r() - 0.5) * 0.7, rz: (r() - 0.5) * 0.6 }); K.silindir(0.27, 0.27, 0.82, 0.75, 0.28, 0.45, 'metal', 0x4d5a45, { rz: PI / 2, ry: 0.7, s: 16 }); for (let i = 0; i < 6; i++) tas(K, r, (r() - 0.5) * 2.2, 0.06, (r() - 0.5) * 2, 0.14 + r() * 0.2, 0xa39a8b); },
  /* ufak döküntü */ (K) => { const r = uret(91); for (let i = 0; i < 17; i++) { const a = r() * 6.3, u = 0.2 + r() * 1.6; tas(K, r, Math.cos(a) * u, 0.05, Math.sin(a) * u, 0.09 + r() * 0.2, [0xa39a8b, 0x9a5f46, 0x8a7f6c][i % 3], i % 3 === 1 ? 'tugla' : 'beton'); } K.kutu(0.7, 0.04, 0.5, 0.2, 0.05, -0.4, 'ahsap', 0x7b6850, { ry: 0.8, rz: 0.1 }); }
];
const YUK = [4, 3, 4, 3, 2], CIKTI = ['Şunu da alalım, yol açılsın.', 'Yavaş yavaş biter.', 'Kürek getirin buraya!', 'Bu kalas iki kişilik.', 'Maskeni çıkarma daha.'], BASKAN = ['Siz bırakın Başkanım, biz hallederiz.', 'Başkanım elinize sağlık.', 'Bizimle taş taşıyan Başkan görmedim ben.', 'Eldiven takın Başkanım, demir keser.'];

export class Enkaz {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = []; this.kok = new THREE.Group(); this.kok.name = 'enkaz'; this.D.kok.add(this.kok); this.G = []; this.ekip = []; this.sifirla(); }
  sifirla() { for (const w of this.ekip.slice()) this._birak(w); this.L.length = 0; this.toplam = 0; this.alinan = 0; this.sen = 0; this.basladi = false; this.makine = 0; this._an = null; this._sokGorsel(); }
  get etkin() { return this.L.length > 0; }
  get oran() { return this.toplam ? kistir(this.alinan / this.toplam, 0, 1) : 1; }
  get kalan() { return this.toplam - this.alinan; }
  get ozet() { return !this.etkin ? null : this.basladi ? `Toplanan enkaz: %${Math.floor(this.oran * 100)}${this.ekip.length ? `, ${this.ekip.length} asker çalışıyor` : ''}` : 'Enkaz duruyor, hava biraz temizlenince ekip çıkacak'; }

  /* ---------------- savrulma ---------------- */
  _uygun(x, z, r) {
    const D = this.D; if (Math.abs(x) > 285 || z > 500 || z < -1480) return false; const y = D.yukseklik(x, z); if (Math.abs(D.zemin(x, y + 1.2, z) - y) > 0.12 || Math.abs(D.yukseklik(x + 1.4, z) - y) > 0.5 || Math.abs(D.yukseklik(x, z + 1.4) - y) > 0.5) return false;
    for (const b of this._ev ??= yapiKaydi.filter((k) => k.g)) { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.aci), s = Math.sin(b.aci); if (Math.abs(dx * c - dz * s) < b.g / 2 + 0.9 && Math.abs(dx * s + dz * c) < b.d / 2 + 0.9) return false; }
    for (const S of this.D.buyukSiginaklar ?? []) if (Math.hypot(x - S.onu.x, z - S.onu.z) < 7) return false; for (const q of this.L) if (Math.hypot(q.x - x, q.z - z) < r) return false;
    return !(D._izgara?.yakindakiler(x, z, 1.0) ?? []).some((k) => !k.pasif && k.min && k.max.y > y + 0.3 && x > k.min.x - 0.9 && x < k.max.x + 0.9 && z > k.min.z - 0.9 && z < k.max.z + 0.9);
  }
  /** Patlama noktasına göre bütün sahaya döküntü saçar. */
  savur(h) {
    const bizde = h.z > -120, yer = [], R = (n, x, z, rx, rz) => { for (let i = 0, d = 0; i < n && d < n * 9; d++) { const a = rastgele(0, 6.28), u = Math.sqrt(Math.random()), X = x + Math.cos(a) * u * rx, Z = z + Math.sin(a) * u * rz; if (!this._uygun(X, Z, 3.2)) continue; i++; this._ekle(X, Z, bizde ? 1 : 0.8); yer.push(1); } };
    if (bizde) { R(95, h.x, h.z, 130, 110); R(75, 0, 55, 105, 62); R(75, 0, 218, 105, 46); } else { R(62, 0, 50, 95, 60); R(55, 0, 218, 100, 46); R(Math.abs(h.x) < 230 ? 60 : 0, h.x, h.z, 115, 100); }
    this.toplam = this.L.reduce((a, q) => a + q.yuk, 0) + this.alinan; this.basladi = false; this._kur(); return yer.length;
  }
  _ekle(x, z, k = 1) { const tip = [0, 0, 1, 2, 3, 4, 4][(Math.random() * 7) | 0]; this.L.push({ x, z, y: this.D.yukseklik(x, z), tip, yon: rastgele(0, 6.28), o: rastgele(1.0, 2.0) * k, yuk: YUK[tip], ilk: YUK[tip] }); }

  /* ---------------- görüntü ---------------- */
  _sokGorsel() { for (const g of this.G) for (const m of g.ag) { m.removeFromParent(); m.dispose(); } this.G = []; for (const y of this.yigin ?? []) y.removeFromParent(); this.yigin = null; }
  _kalip(i) { this._K ??= []; return this._K[i] ??= (() => { const L = []; parca((K) => BICIM[i](K), { ad: 'enkaz' + i, golge: false }).traverse((n) => { if (n.isMesh) L.push([n.geometry, n.material]); }); return L; })(); }
  _kur() {
    this._sokGorsel(); if (!this.L.length) return; const bolge = (q) => (q.z < -140 ? 0 : q.z < 135 ? 1 : 2); for (let b = 0; b < 3; b++) for (let t = 0; t < BICIM.length; t++) { const L = this.L.filter((q) => q.tip === t && bolge(q) === b); if (!L.length) continue; const ag = this._kalip(t).map(([g, m]) => { const n = new THREE.InstancedMesh(g, m, L.length); n.castShadow = false; n.receiveShadow = true; n.raycast = () => {}; n.name = 'enkaz'; this.kok.add(n); return n; }), G = { ag, L }; L.forEach((q, i) => { q.g = G; q.i = i; }); this.G.push(G); this._tazele(G); for (const n of ag) n.computeBoundingSphere(); }
    /* toplama yerleri: yığın ve yanında kamyon */ this.yigin = []; const Y = this.D.yolAgi; this.toplama = [[46, 92], [-58, 226]].map(([x, z]) => { const p = Y?.acikYer?.(x, z, 26, true, V()) ?? V(x, this.D.yukseklik(x, z), z); return p.clone(); }); for (const p of this.toplama) { const g = new THREE.Group(); for (const [ge, m] of this._kalip(0)) { const n = new THREE.Mesh(ge, m); n.raycast = () => {}; g.add(n); } g.position.copy(p); this.kok.add(g); this.yigin.push(g); const k = this._kam ??= []; const no = this.toplama.indexOf(p); const a = k[no] ??= aracKur('kamyon', { no: '4' + no, }).kok ?? null; if (a) { a.position.set(p.x + 5.5, this.D.yukseklik(p.x + 5.5, p.z + 1), p.z + 1); a.rotation.y = 0.5 + no; this.kok.add(a); a.traverse?.((n) => { n.raycast = () => {}; }); this.yigin.push(a); } } this._yiginYaz();
  }
  _yiginYaz() { for (const g of this.yigin ?? []) if (g.children[0]?.geometry && g !== this._kam?.[0] && g !== this._kam?.[1]) { const k = 0.5 + Math.sqrt(this.oran) * 2.4; g.scale.set(k, k * 0.85, k); } }
  _yaz(q) { const k = q.yuk <= 0 ? 0 : 0.45 + 0.55 * q.yuk / q.ilk; M.compose(P.set(q.x, q.y - 0.03, q.z), Q.setFromAxisAngle(UST, q.yon), S.setScalar(q.o * k)); for (const n of q.g.ag) { n.setMatrixAt(q.i, M); n.instanceMatrix.needsUpdate = true; } }
  _tazele(G) { for (const q of G.L) this._yaz(q); }

  /* ---------------- kaldırma ---------------- */
  _al(q, n = 1) { if (!q || q.yuk <= 0) return false; const k = Math.min(n, q.yuk); q.yuk -= k; this.alinan += k; this._yaz(q); if (q.yuk <= 0) this.L.splice(this.L.indexOf(q), 1); if ((this._yy = (this._yy ?? 0) + 1) % 4 === 0) this._yiginYaz(); this._onarim(); if (!this.L.length) this._bitti(); return true; }
  /** Yıkılan yapılar temizlikle birlikte sırayla ayağa kalkar. */
  _onarim() { const Y = this.c.yikim; if (!Y || !this.toplam) return; const L = Y.liste.filter((b) => b.yikik && b.z > -200); this._ys = Math.max(this._ys ?? 0, L.length); const olmali = Math.floor(this._ys * (1 - this.oran)); if (L.length > olmali) { const o = this.c.oyuncu.konum, b = L.filter((q) => Math.hypot(q.x - o.x, q.z - o.z) > 26).sort((a, c) => a.gun - c.gun)[0]; if (b) Y.onar(b); } }
  _bitti() {
    for (const w of this.ekip.slice()) this._birak(w); const c = this.c; for (const b of c.yikim.liste) if (b.yikik && b.z > -200) c.yikim.onar(b); this._sokGorsel(); this.basladi = false; this._ys = 0; const pay = Math.min(12000, this.sen * 60); c.hud.bildirim('ENKAZ KALDIRILDI', this.sen > 5 ? `${this.sen} parçasını sen taşıdın` : 'Ekip evine dönüyor', 'basari', 7000, 'enkaz'); if (pay) oyun.paraEkle(pay, 'enkaz'); c.devlet?.etki?.({ halk: 8 }); this.toplam = this.alinan = this.sen = 0; c._oturumKaydet?.();
  }
  get yakin() { if (!this.L.length) return null; const o = this.c.oyuncu.konum; let en = null, u = 6; for (const q of this.L) { const d = (q.x - o.x) ** 2 + (q.z - o.z) ** 2; if (d < u) { u = d; en = q; } } return en && Math.abs(o.y - en.y) < 2.4 ? en : null; }
  /** Oyuncu F ile bir parça kaldırır. */
  yardim() {
    const q = this.yakin; if (!q || this.c.zaman - (this._ys2 ?? -9) < 0.75) return; this._ys2 = this.c.zaman; const p = V(q.x, q.y + 0.3, q.z); this._al(q); this.sen++; ses.isabet?.(q.tip === 3 ? 'metal' : 'beton', p); for (let i = 0; i < 3; i++) this.c.patlama?.toz?.(p.x, p.y, p.z, 1.2, 'beton', { t: 0.35, sure: 1.2 }); oyun.paraEkle(60, 'enkaz'); this.c.oyuncu.sarsintiEkle?.(0.12);
    if (this.sen % 14 === 0) { this.c.devlet?.etki?.({ halk: 1 }); const w = this.ekip.find((e) => e.a.konum.distanceTo(p) < 40); if (w) this.c.hud.altyazi(`${w.a.ad}: ${rastgeleSec(BASKAN)}`, 3200); }
  }
  makineCagir() { if (!this.etkin) return 'Kaldırılacak enkaz yok.'; if (!this.basladi) return 'Dışarısı hâlâ çok kirli, makine giremez.'; if (this.makine > 0) return 'Makine zaten çalışıyor.'; if (!oyun.paraHarca(MAKINE_FIYAT)) return 'Kasada bu iş için yeterli para yok.'; this.makine = 900; this.c.hud.birlikSesi?.('İstihkâm', 'Yükleyiciyi çıkarıyoruz, iş çabuklaşır.'); return null; }

  /* ---------------- ekip ---------------- */
  _giy(a) { if (a._sivilG) return; a._sivilG = a.gorunum; a.gorunum = TULUM; a._lod = -1; a.beden.geometry = bedenGeometrisi(TULUM, 2); a.tulum = true; }
  _birak(w) { const i = this.ekip.indexOf(w); if (i >= 0) this.ekip.splice(i, 1); const a = w.a; if (a._sivilG) { a.gorunum = a._sivilG; a._sivilG = null; a._lod = -1; } a.tulum = false; w.yuk?.removeFromParent(); if (a.silahTasiyici) a.silahTasiyici.visible = true; w.q && (w.q.tutan = null); if (a.canli) this.c.birlik?.emriKaldir(a); }
  _ekipKur() {
    const b = this.c.birlik, G = this.c.siginma; if (!b) return; const uy = (a) => a.canli && a.durumKodu === 'gorevde' && !a.orduG && !a.arac && !a.emir && !this.ekip.some((w) => w.a === a); let L = b.askerler.filter((a) => a._bs && a.canli && a.durumKodu === 'gorevde'); if (!L.length) L = b.askerler.filter((a) => uy(a) && a.konum.z > -60);
    if (G.asker === 'iceride' && !G.A.kapi.acik) G.A.kapi.degistir(); for (const a of L.slice(0, ISCI - this.ekip.length)) { a._bs = null; a.gizli = false; this._giy(a); this.ekip.push({ a, asama: 'sec', t: 0 }); }
  }
  _sec(w) { const a = w.a.konum, o = this.c.oyuncu.konum; let en = null, d = 1e9; for (const q of this.L) { if (q.tutan || q.z < -140) continue; const u = Math.hypot(q.x - a.x, q.z - a.z) + Math.hypot(q.x - o.x, q.z - o.z) * 0.35; if (u < d) { d = u; en = q; } } return en; }
  _yukVer(w) { if (!w.yuk) { w.yuk = new THREE.Group(); const [g, m] = this._kalip(1)[0]; const n = new THREE.Mesh(g, m); n.scale.setScalar(0.3); n.raycast = () => {}; w.yuk.add(n); w.yuk.position.set(0, 0.92, 0.36); } w.a.kok.add(w.yuk); if (w.a.silahTasiyici) w.a.silahTasiyici.visible = false; }
  _isci(w, dt) {
    const a = w.a, b = this.c.birlik; if (!a.canli || a.durumKodu !== 'gorevde') { this._birak(w); return; } w.t += dt; const o = this.c.oyuncu.konum, git = (p) => b.emirVer(a, 'konumlan', V(p.x + isaretliRastgele(0.8), 0, p.z + isaretliRastgele(0.8)).setY(this.D.yukseklik(p.x, p.z)));
    if (w.asama === 'sec') { const q = this._sec(w); if (!q) { if (w.t > 6) this._birak(w); return; } q.tutan = w; w.q = q; w.asama = 'git'; w.t = 0; git(q); return; }
    if (w.asama === 'git') { const q = w.q; if (q.yuk <= 0) { w.asama = 'sec'; w.t = 0; return; } const u = Math.hypot(a.konum.x - q.x, a.konum.z - q.z); if (u < 2.8) { w.asama = 'cal'; w.t = 0; w.s = rastgele(7, 13) / (this.makine > 0 ? 2 : 1); } else if (w.t > 45) { if (a.konum.distanceTo(o) > 45 && Math.hypot(q.x - o.x, q.z - o.z) > 45) a.konum.set(q.x + 1, q.y, q.z + 1); else { q.tutan = null; w.asama = 'sec'; } w.t = 0; } return; }
    if (w.asama === 'cal') { const q = w.q, p = V(q.x, q.y + 0.3, q.z); a.hedefYaw = Math.atan2(q.x - a.konum.x, q.z - a.konum.z); if ((w.v = (w.v ?? 1) - dt) <= 0) { w.v = rastgele(1.1, 2); if (p.distanceTo(o) < 45) { ses.isabet?.(q.tip === 3 ? 'metal' : 'beton', p); this.c.patlama?.toz?.(p.x, p.y, p.z, 1.1, 'beton', { t: 0.3, sure: 1.1 }); } if (Math.random() < 0.05 && p.distanceTo(o) < 16) this.c.hud.altyazi(`${a.ad}: ${rastgeleSec(CIKTI)}`, 2600); } if (w.t > w.s) { this._al(q); this._yukVer(w); if (!this.L.length) return; w.asama = 'tasi'; w.t = 0; w.h = this.toplama[Math.hypot(a.konum.x - this.toplama[0].x, a.konum.z - this.toplama[0].z) < Math.hypot(a.konum.x - this.toplama[1].x, a.konum.z - this.toplama[1].z) ? 0 : 1]; git(w.h); } return; }
    if (w.asama === 'tasi') { const u = Math.hypot(a.konum.x - w.h.x, a.konum.z - w.h.z); if (u < 3.4 || w.t > 70) { w.yuk.removeFromParent(); if (u < 5) { ses.isabet?.('beton', a.konum); this.c.patlama?.toz?.(w.h.x, w.h.y + 0.6, w.h.z, 1.6, 'beton', { t: 0.4 }); } if (a.silahTasiyici) a.silahTasiyici.visible = true; if (w.q.yuk > 0) { w.asama = 'git'; git(w.q); } else { w.q.tutan = null; w.asama = 'sec'; } w.t = 0; } }
  }

  guncelle(dt) {
    const Z = this.D.zaman, an = Z.gun * 1440 + Z.saat * 60, dk = this._an === null ? 0 : kistir(an - this._an, 0, 2880); this._an = an; if (!this.L.length) return; const c = this.c, s = c.nukleer.serpinti, kirli = s.doz(0, 60) > 0.3 || s.doz(0, 215) > 0.3 || !!c.nukleer.is;
    if (!this.basladi) { if (kirli || s.L.some((b) => b.t < 150) || (this._bk = (this._bk ?? 0) + dt) < 30) return; this._bk = 0; this.basladi = true; this._ekipKur(); c.hud.birlikSesi?.('İstihkâm', s.doz(0, 60) > 0.05 ? 'Koruyucu giysileri giydik, enkazı toplamaya çıkıyoruz.' : 'Enkazı toplamaya başlıyoruz.'); c._oturumKaydet?.(); }
    const savas = c.dalgalar.aktifSayi > 0; if (this.makine > 0) this.makine -= dt;
    /* vakit atlandıysa ekip o sürede de çalıştı: bütün iş üç güne yayılır */ if (dk > 3) { let n = this.toplam * dk / (this.makine > 0 ? 1700 : 4320); this._kk = (this._kk ?? 0) + n; } else if (!savas) this._kk = (this._kk ?? 0) + dt * (this.makine > 0 ? 0.14 : 0.03);
    if (this._kk >= 1) { const o = c.oyuncu.konum; let n = Math.min(40, Math.floor(this._kk)); this._kk -= n; while (n-- > 0 && this.L.length) { const U = this.L.filter((q) => dk > 3 || Math.hypot(q.x - o.x, q.z - o.z) > 50); if (!U.length) break; this._al(U[(Math.random() * U.length) | 0]); } if (!this.L.length) return; }
    if (savas) { if (this.ekip.length) for (const w of this.ekip.slice()) this._birak(w); this._sv = 15; return; } if (this._sv > 0) { this._sv -= dt; return; } if (this.ekip.length < ISCI && (this._ek = (this._ek ?? 0) - dt) <= 0) { this._ek = 20; this._ekipKur(); } for (const w of this.ekip.slice()) this._isci(w, dt);
  }
  durumuVer() { return this.L.length ? { t: this.toplam, a: this.alinan, s: this.sen, b: +this.basladi, m: Math.round(this.makine), y: this._ys ?? 0, L: this.L.map((q) => [Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10, q.tip, Math.round(q.yon * 10) / 10, Math.round(q.o * 100) / 100, q.yuk]) } : null; }
  durumuYukle(k) { this.sifirla(); if (!k) return; for (const [x, z, tip, yon, o, yuk] of k.L) this.L.push({ x, z, y: this.D.yukseklik(x, z), tip, yon, o, yuk, ilk: YUK[tip] }); this.toplam = k.t; this.alinan = k.a; this.sen = k.s; this.basladi = !!k.b; this.makine = k.m ?? 0; this._ys = k.y; this._kur(); }
}
