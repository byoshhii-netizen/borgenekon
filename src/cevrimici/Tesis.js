/* ============================================================
   Tesis.js — ÇEVRİMİÇİ FÜZE TESİSİ (tarayıcı yarısı)

   Yapılar world/FuzeTesisi.js'te, karar server/cevrimici/tesis.js'te.
   Burası sunucudan gelen hâli kıpırdatır: holde büyüyen füze, dolup
   boşalan depo, itilen araba, portal vinçle yükleme, kolun kalkışı,
   uçuş ve düşüş. Tek kişilik oyunun arsası bu sürede ortadan kalkar.
   Patlamanın hasarını sunucu yazar; burada yalnız görüntüsü vardır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

import { DEPO, HOL, ODA, arabaYap, bosYer, depoYeri, hasarli, holYap, olcu, radarYap, rampaYap, tesisKur, yetkiPano, yatikFuze } from '../world/FuzeTesisi.js';
import { parcaGrubu } from '../world/SanayiParca.js';
import { temasYama } from '../world/KoyYolu.js';
import { TESIS, TESIS_AYAR, TESIS_FUZE, TESIS_RAMPA, YETKI, ULKELER, rutbe, tesisIcinde, tesisSure, tesisVurus } from './Veri.mjs';
import { fuzeGrubu } from '../entities/FuzeModel.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), yum = (u) => { u = kistir(u, 0, 1); return u * u * (3 - 2 * u); }, YAT = 1.36, Y = '"Saira Condensed","Arial Narrow",Arial';
const LAMBA = { yok: 0x3a3d3c, kur: 0xffa030, bos: 0xe9e2d0, dolum: 0xffc24a, hazir: 0x4dff7e, atis: 0xff3a24, hasar: 0xff3a24 };
export const DURUM_AD = { yok: 'Kurulmadı', kur: 'Kuruluyor', bos: 'Boş', dolum: 'Yükleniyor', hazir: 'Ateşe hazır', atis: 'Ateşlendi', hasar: 'Vuruldu, onarılacak' };
const renkler = (u, W) => W.dil(u);

export class Tesis {
  constructor(M) { this.M = M; this.c = M.c; this.D = M.D; this.S = {}; this.G = {}; this.tas = new Map(); this.A = []; this.parcalar = []; this.t = 0; }
  /** Dünya kurulurken: üç ülkenin duran yapıları. */
  yerKur(W) { this.W = W; this.yer = {}; for (const u of Object.keys(TESIS)) this.yer[u] = tesisKur(W, u, renkler(u, W)); }

  /* ---------------- açılış, kapanış ---------------- */
  /** Tek kişilik arsa gider, yerini tesis alır. */
  ac(L) { const T = this.c.tycoon, a = this.D.arsa; a.gizli = true; a.nesne.visible = false; for (const k of a.carpisanlar) k.pasif = true; T.kapat(true); this.c.harita.arsasiz = true; this.S = {}; for (const s of L ?? []) this.geldi(s, true); this._gorsel(this.M.sen.ulke); /* yerdeki temas gölgeleri de yapılara uyar */ const K = [...this.D._sabitCarpisanlar, ...this.W.S.carpisanlar]; this._temas = Object.values(TESIS).map((t) => temasYama(t.x, t.z, 31, 37, K, (x, z) => this.D.arazi.kabaKot(x, z))); }
  kapat() { for (const g of this._temas ?? []) g(); this._temas = null; const T = this.c.tycoon, a = this.D.arsa; a.gizli = false; for (const k of a.carpisanlar) k.pasif = false; T.kapat(false); this.c.harita.arsasiz = false; for (const q of this.tas.values()) q.g.removeFromParent(); this.tas.clear(); this.A.length = 0; for (const p of this.parcalar) p.n.removeFromParent(); this.parcalar.length = 0; for (const g of Object.values(this.G)) { g.kok.visible = false; for (const k of g.kutu) k.pasif = true; } this.sonAtis = null; }
  get benim() { return this.S[this.M.sen?.ulke] ?? null; }
  get tasidigim() { return this.tas.get(this.M.sen?.id)?.k ?? null; }

  /* ---------------- sunucudan ---------------- */
  geldi(T, ilk = false) {
    const z = performance.now(), e = this.S[T.u]; for (const r of T.R) r.b = r.kal ? z + r.kal : 0; if (T.is) T.is.b = z + T.is.kal; this.S[T.u] = T; const g = this.G[T.u]; if (g) g.kirli = true;
    /* taşıyanlar */ const var_ = new Set(); for (const [id, k] of T.tas) { var_.add(id); const q = this.tas.get(id); if (q?.k === k) continue; q?.g.removeFromParent(); this.tas.set(id, this._araba(id, k, T.u)); } for (const [id, q] of this.tas) if (q.u === T.u && !var_.has(id)) { q.g.removeFromParent(); this.tas.delete(id); if (id === this.M.sen?.id) this.c.motor.silahGizle = false; }
    if (!ilk && e && T.u === this.M.sen?.ulke) { T.R.forEach((r, i) => { const o = e.R[i]?.d, y = this._rampaDunya(T.u, i), yak = y.distanceTo(this.c.oyuncu.konum) < 60; if (o !== r.d && yak) ses.isabet?.('metal', y); if (o === 'dolum' && r.d === 'hazir' && yak) this.M.bilgi(`${i + 1}. rampada ${TESIS_FUZE[r.k].ad} ateşe hazır`, 'iyi'); }); }
    if (this.c.makam.acik && this.c.makam.sekme === 'tesis') this.c.makam._yaz();
  }
  atis(o) {
    const y = this.yer[o.u], r = TESIS_RAMPA[o.r]; if (!y) return; const p = this._rampaDunya(o.u, o.r), pv = y.D(r[0], 0, r[1] + 3), d = Math.hypot(o.x - p.x, o.z - p.z), a = { ...o, t: 0, z0: performance.now(), d, atildi: 0, hY: Math.atan2(-(o.x - pv.x), -(o.z - pv.z)) - y.aci }; this.A.push(a); ses.siren?.(p, 7); const ben = this.M.sen, ad = TESIS_FUZE[o.k].ad;
    if (o.u === ben.ulke) this.c.hud.altyazi(`${o.r + 1}. rampadan ${ad} kalkıyor.${o.kim === ben.id ? ` Peşinden gitmek için ${this.M.tusAd('etkilesim')}.` : ''}`, 5200); if (o.kim === ben.id) this.sonAtis = { a, son: performance.now() + (TESIS_AYAR.kalkisSn + tesisSure(o.k, d)) * 1000 }; this.M.ui.satir({ k: 'sistem', m: `${ULKELER[o.u].ad} ${ad} ateşledi` });
  }
  _rampaDunya(u, i) { const [x, z] = TESIS_RAMPA[i]; return this.yer[u].D(x, 0, z); }

  /* ---------------- görseller ---------------- */
  /** Bir ülkenin kıpırdayanları: yaklaşılınca bir kez kurulur. */
  _gorsel(u) {
    if (this.G[u]) { this.G[u].kok.visible = true; for (const k of this.G[u].kutu) k.pasif = false; return this.G[u]; } const y = this.yer[u], dl = renkler(u, this.W), kok = new THREE.Group(), p0 = y.D(0, 0, 0); kok.name = 'tesis-' + u; kok.position.copy(p0); kok.rotation.y = y.aci; this.W.S.nesne.add(kok); const g = this.G[u] = { u, kok, dl, R: [], depo: [], kirli: true, kutu: [] };
    for (const [x, z] of TESIS_RAMPA) { const r = rampaYap(dl, u), n = new THREE.Group(); n.position.set(x, 0, z); const b = bosYer(dl, u), h = hasarli(dl, u), l = new THREE.Mesh(this._lG ??= new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); l.position.set(-4.9, 2.68, -5.4); n.add(r.kok, b, h, l); kok.add(n); const q = { n, r, b, h, l, yk: null, kol: 0, yaw: 0 }; g.R.push(q);
      const k = y.D(x, 1.4, z + 3), B = new THREE.Box3(V(k.x - 1.5, k.y - 1.5, k.z - 1.8), V(k.x + 1.5, k.y + 1.6, k.z + 1.8)), k2 = y.D(x + 3.2, 0.8, z + 3.4), B2 = new THREE.Box3(V(k2.x - 0.6, k2.y - 0.8, k2.z - 0.9), V(k2.x + 0.6, k2.y + 0.8, k2.z + 0.9)); q.kutu = [B, B2]; g.kutu.push(B, B2); this.D.carpisanEkle(B); this.D.carpisanEkle(B2); }
    g.hol = holYap(dl, u); g.hol.kok.position.set(HOL.x, 0, HOL.z); kok.add(g.hol.kok); g.radar = radarYap(); g.radar.position.set(ODA.x + 1.2, 4.85, ODA.z - 1.6); kok.add(g.radar);
    /* tepe lambası ve üç ekran: hol kapısının üstü, holün içi, kontrol odası */ g.tepe = new THREE.Mesh(this._lG, new THREE.MeshBasicMaterial({ color: 0x552211, toneMapped: false })); g.tepe.position.set(ODA.x - 2.3, 4.25, ODA.z + 2.6); g.tepe.scale.setScalar(1.6); kok.add(g.tepe); const cv = g.ek = document.createElement('canvas'); cv.width = 1024; cv.height = 512; g.eT = new THREE.CanvasTexture(cv); g.eT.colorSpace = THREE.SRGBColorSpace; g.eT.anisotropy = 4; const mal = new THREE.MeshBasicMaterial({ map: g.eT, toneMapped: false });
    for (const [x, h, z, w, ry] of [[HOL.x, 4.2, HOL.z - HOL.d / 2 + 0.42, 5, 0], [ODA.x + 0.7, 2.18, ODA.z - ODA.d / 2 + 0.44, 1.9, 0], [DEPO.x + DEPO.g / 2 + 0.24, 3.0, DEPO.z + 6.9, 2.5, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), mal); m.position.set(x, h, z); m.rotation.y = ry; m.raycast = () => {}; const c = parcaGrubu((K) => { K.kutu(w + 0.14, w / 2 + 0.14, 0.09, 0, 0, -0.055, 'saten', 0x17191a); if (w === 2.5) K.cubuk([0, -h, -0.06], [0, 1.2, -0.06], 0.07, 'metal', 0x8f9490, { s: 10 }); }, 'tesis-ekran'); m.add(c); kok.add(m); }
    { /* girişteki yetki panosu */ const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.36), new THREE.MeshStandardMaterial({ map: yetkiPano(u), roughness: 0.85 })); m.position.set(-19.7, 1.69, -2.445); m.rotation.y = PI; m.raycast = () => {}; kok.add(m); }
    this.D.motor?.golge?.hareketli?.add?.(kok); kok.traverse((n) => { n.frustumCulled = true; }); return g;
  }
  _yukAl(k) { const o = olcu(k), g = yatikFuze(k); g.userData.o = o; return g; }

  /* ---------------- araba ---------------- */
  _araba(id, k, u) { const a = arabaYap(), f = this._yukAl(k), o = olcu(k), s = Math.max(1, o.L / 5.2), g = new THREE.Group(); a.kok.children[0].scale.z = s; for (const t of a.teker) t.position.z *= s; f.position.set(0, 0.62 + Math.max(o.r, 0.30) * 1.02, 2.2 * s - o.L / 2); g.add(a.kok, f); this.W.S.nesne.add(g); this.D.motor?.golge?.hareketli?.add?.(g); return { id, k, u, g, a, s, yaw: null, don: 0 }; }
  _arabalar(dt) {
    const ben = this.M.sen.id; for (const q of this.tas.values()) {
      const o = this.c.oyuncu, uz = q.id === ben ? null : this.M.oyuncular.get(q.id), p = uz ? uz.konum : q.id === ben ? o.konum : null; q.g.visible = !!p && (!uz || uz.gorunur); if (!p) continue; const h = uz ? uz.k.yaw - PI : o.bakis.yaw; if (q.yaw === null) { q.yaw = h; q.son = p.clone(); } const f = Math.atan2(Math.sin(h - q.yaw), Math.cos(h - q.yaw)); q.yaw += f * Math.min(1, dt * 7 / Math.sqrt(q.s)); const m = 2.68 * q.s + 0.55, i = V(-Math.sin(q.yaw), 0, -Math.cos(q.yaw)); q.g.position.set(p.x + i.x * m, this.yer[q.u].y, p.z + i.z * m); q.g.rotation.y = q.yaw;
      const y = (p.x - q.son.x) * i.x + (p.z - q.son.z) * i.z; q.son.copy(p); q.don -= y / 0.24; for (const t of q.a.teker) t.rotation.x = q.don; if (Math.abs(y) > 0.004 && (q.gs = (q.gs ?? 0) + Math.abs(y)) > 1.5) { q.gs = 0; if (p.distanceTo(o.konum) < 24) ses.isabet?.('metal', q.g.position); }
    }
  }
  /** Döngünün başında: araba iterken koşulmaz, ateş edilmez. */
  once(g, kos) { if (!this.tasidigim) return; g.basili.delete(kos); g.bubasildi.delete('Mouse0'); g.basili.delete('Mouse0'); g.bubasildi.delete('Mouse2'); g.basili.delete('Mouse2'); this.c.motor.silahGizle = true; }

  /* ---------------- F ---------------- */
  yolla(a, o = {}) { this.M.hat.yolla('tesis', { a, ...o }); }
  _is(ad, sure, bitti) { this.M._is = { t: 0, sure, ad, f: 2, bitti }; }
  gerekAd(n) { return rutbe(this.M.sen.ulke, n).ad; }
  /** Rampa ve depo başındaki işler; bulduysa true. */
  etkilesim(p, yaz) {
    const s = this.M.sen, u = s.ulke, T = this.benim, y = this.yer?.[u], tas = this.tasidigim, dur = () => ses.arayuz('hata'); if (!T || !y || !tesisIcinde(u, p.x, p.z, 2) || p.y < y.y - 3) return this._izle(yaz);
    let en = -1, uz = 5.6; T.R.forEach((r, i) => { const [x, z] = TESIS_RAMPA[i]; for (const [a, b] of [[-3.2, -4.0], [0, 0], [-3, 3], [3, 0]]) { const d = y.D(x + a, 0, z + b).distanceTo(p) + (a === -3.2 ? 0 : 1.6); if (d < uz) { uz = d; en = i; } } });
    if (en >= 0) { const r = T.R[en], n = `${en + 1}. RAMPA`; if (tas) { if (r.d === 'bos') yaz(`${n} · ${TESIS_FUZE[tas].ad} FÜZESİNİ YÜKLE`, () => this._is('FÜZE BAĞLANIYOR', 3.2, () => this.yolla('yukle', { r: en }))); else yaz(`${n} · ${{ yok: 'KURULMADI', hasar: 'ÖNCE ONARILACAK' }[r.d] ?? 'DOLU, BOŞ RAMPAYA GÖTÜR'}`, dur); return true; }
      if (r.d === 'yok') { if (s.rutbe >= YETKI.tesisKur) yaz(`${n} · KURDUR, ÖDENEKTEN ${TESIS_AYAR.rampaFiyat.toLocaleString('tr-TR')} ₺`, () => this._is('EKİBE EMİR VERİLİYOR', 2.4, () => this.yolla('kur', { r: en }))); else yaz(`${n} · ${this.gerekAd(YETKI.tesisKur).toLocaleUpperCase('tr')} KURDURUR`, dur); return true; }
      if (r.d === 'hasar') { yaz(`${n} · ONAR`, () => this._is('RAMPA ONARILIYOR', 8, () => this.yolla('onar', { r: en }))); return true; } if (r.d === 'hazir') { const g = YETKI[r.k], ad = TESIS_FUZE[r.k].ad; if (s.rutbe >= g) yaz(`${n} · ${ad} · HEDEF GİR`, () => this.panel('ates', en)); else yaz(`${n} · ${ad} · ${this.gerekAd(g).toLocaleUpperCase('tr')} ATEŞLER`, dur); return true; }
      if (r.d === 'bos') { yaz(`${n} · BOŞ, DEPODAN FÜZE GETİR`, dur); return true; } if (this._izle(yaz)) return true; yaz(`${n} · ${DURUM_AD[r.d].toLocaleUpperCase('tr')}`, () => {}); return true; }
    /* depo: hangi yatağın önündeysen o füze */ const o = V().copy(p).sub(y.D(0, 0, 0)), c = Math.cos(-y.aci), sn = Math.sin(-y.aci), lx = o.x * c + o.z * sn, lz = -o.x * sn + o.z * c; if (lz > DEPO.z - 6 && lz < DEPO.z + DEPO.d / 2 + 2.4 && Math.abs(lx - DEPO.x) < DEPO.g / 2 + 0.5) { if (tas) { yaz('FÜZEYİ DEPOYA GERİ KOY', () => this.yolla('birak')); return true; } let k = null, m = 1.6; T.depo.forEach((q, i) => { const d = Math.abs(depoYeri(i)[0] - lx); if (d < m) { m = d; k = q; } }); if (k) yaz(`${TESIS_FUZE[k].ad} · ARABAYA AL`, () => this._is('ARABAYA BAĞLANIYOR', 2.6, () => this.yolla('al', { k }))); else yaz(T.depo.length ? 'YATAK BOŞ' : 'DEPO BOŞ, HOLDE ÜRET', dur); return true; }
    if (tas) { yaz('BOŞ BİR RAMPAYA GÖTÜR', () => {}); } return this._izle(yaz) || !!tas;
  }
  _izle(yaz) { const q = this.sonAtis; if (!q || q.a.kam || q.a.m?.bitti || performance.now() > q.son || this.c.fuzeler.kam) return false; yaz('FÜZENİN PEŞİNDEN GİT', () => this.izle(q.a)); return true; }
  izle(a) { const F = this.c.fuzeler, p = this._rampaDunya(a.u, a.r); F.izle({ T: { dik: true }, yer: { konum: p } }); a.kam = true; if (a.m && !a.m.bitti) { F.kam.m = a.m; F.kam.t = 0; } }
  /** Masadaki sayfa: ates ya da uretim */
  panel(alt = 'ates', rampa = null) { const M = this.c.makam; M.tAlt = alt; if (rampa !== null) M.tR = rampa; M.ac('tesis', true); }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    this.t += dt; const k = this.c.motor.kamera.position; if (!this.yer) return; for (const u of Object.keys(this.yer)) { const y = this.yer[u], uz = Math.hypot(k.x - TESIS[u].x, k.z - TESIS[u].z); let g = this.G[u]; const at = this.A.some((a) => a.u === u); if (!g) { if (uz < 300 || at) g = this._gorsel(u); else continue; } g.kok.visible = (uz < 620 && k.y > -30) || at; if (!this.S[u] || (!g.kok.visible && !at)) continue; if (uz < 260 || at || g.kirli) this._ulke(g, y, dt, uz); }
    this._arabalar(dt); this._parcalar(dt); for (const a of [...this.A]) { /* saat sunucuyla aynı: kare düşse de geri kalmaz */ a.t = (performance.now() - a.z0) / 1000; if (a.t > TESIS_AYAR.kalkisSn + 14) this.A.splice(this.A.indexOf(a), 1); }
  }
  _ulke(g, y, dt, uz) {
    const T = this.S[g.u], z = performance.now(), kirli = g.kirli; g.kirli = false; let ates = false;
    /* depo */ if (kirli) { for (let i = 0; i < 8; i++) { const k = T.depo[i] ?? null, q = g.depo[i]; if ((q?.k ?? null) === k) continue; if (q) q.n.removeFromParent(); if (!k) { g.depo[i] = null; continue; } const n = this._yukAl(k), o = olcu(k), [x, zz] = depoYeri(i); n.position.set(x, 0.42 + Math.max(o.r, 0.28), zz); g.kok.add(n); g.depo[i] = { k, n }; } }
    /* rampalar */ T.R.forEach((r, i) => { const A = this.A.find((a) => a.u === g.u && a.r === i); if (A) ates = true; this._rampa(g, g.R[i], r, A, y, i, dt, z, uz); });
    this._hol(g, T, y, dt, z, uz); g.radar.rotation.y += dt * 0.9; g.tepe.material.color.setHex(ates && Math.sin(this.t * 11) > 0 ? 0xff5a24 : 0x552211);
    if (uz < 70 && (g.es = (g.es ?? 0) - dt) <= 0) { g.es = 0.5; this._ekran(g, T, z); }
  }
  _rampa(g, q, r, A, y, i, dt, z, uz) {
    const R = q.r, d = A && r.d !== 'hasar' ? 'atis' : r.d, var_ = !['yok', 'hasar'].includes(d), u = r.b ? kistir(1 - (r.b - z) / Math.max(1, r.top), 0, 1) : 1; q.b.visible = d === 'yok' || (d === 'kur' && u < 0.5); q.h.visible = d === 'hasar'; for (const k of q.kutu) k.pasif = d === 'yok'; q.l.material.color.setHex(LAMBA[d]); if (d === 'atis' || d === 'dolum' || d === 'kur') q.l.material.color.multiplyScalar(Math.sin(this.t * 9) > 0 ? 1 : 0.25);
    if (d === 'hasar' && uz < 200 && Math.random() < dt * 9) { const p = y.D(TESIS_RAMPA[i][0] + isaretliRastgele(0.8), 0.7, TESIS_RAMPA[i][1] + 1.6); this.c.fuzeler.duman.ekle(p.x, p.y, p.z, isaretliRastgele(0.5), rastgele(1.4, 3), isaretliRastgele(0.5), rastgele(1.2, 2.8), rastgele(3, 6), 0.06); }
    R.kok.visible = var_; if (!var_) { if (q.yk) { q.yk.n.removeFromParent(); q.yk = null; } return; }
    /* kurulurken parçalar yukarıdan iner */ const S = d === 'kur' ? [0.12, 0.34, 0.56, 0.78] : null; [R.kok.children[0], R.tabla, R.kol, R.portal].forEach((n, j) => { const t = S ? kistir((u - S[j]) / 0.18, 0, 1) : 1; n.visible = t > 0; const y0 = [0, 0.18, 1.92, 0][j]; n.position.y = y0 + (1 - yum(t)) * 3.2; if (S && t > 0 && t < 1 && uz < 60 && Math.random() < dt * 26) this._kivilcim(y.D(TESIS_RAMPA[i][0] + isaretliRastgele(1.4), rastgele(0.4, 2), TESIS_RAMPA[i][1] + 3 + isaretliRastgele(1.2))); });
    /* üstündeki füze */ const k = A ? (A.k === 'dolu' ? (A.atildi >= 12 ? 'dolubos' : 'dolu') : A.atildi ? null : A.k) : r.k; if ((q.yk?.k ?? null) !== k) { q.yk?.n.removeFromParent(); q.yk = k ? { k, n: this._yukAl(k), o: olcu(k) } : null; if (k) R.yuk.add(q.yk.n); }
    const o = q.yk?.o, ez = o ? 0.5 - o.L / 2 : 0, ey = o ? 0.27 + o.r : 0; let kap = q.yk ? 1 : 0, pz = 5.7, ky = -0.7, kx = 0, asili = false;
    if (d === 'dolum' && q.yk) { const git = yum(u / 0.16), don = yum((u - 0.86) / 0.14); pz = 5.7 + (3 + ez - 5.7) * git * (1 - don); const kal = yum((u - 0.18) / 0.24), yan = yum((u - 0.44) / 0.22), in_ = yum((u - 0.68) / 0.12); asili = u < 0.8; kx = -2.3 * (1 - yan); const ay = 0.95 + (2.1 + ey + 1.0 - 0.95) * kal - 1.0 * in_; ky = u < 0.84 ? ay + o.r + 0.62 - 5.1 : -0.7 - (1 - don) * 0.4; kap = u > 0.8 ? yum((u - 0.8) / 0.05) : 0; if (asili && q.yk.n.parent !== R.kok) R.kok.add(q.yk.n); if (asili) q.yk.n.position.set(kx, ay, 3 + ez); if (uz < 50 && ((u * 40) | 0) !== q.sk) { q.sk = (u * 40) | 0; ses.isabet?.('metal', y.D(...[TESIS_RAMPA[i][0], 2, TESIS_RAMPA[i][1]])); } }
    if (q.yk && !asili) { if (q.yk.n.parent !== R.yuk) R.yuk.add(q.yk.n); q.yk.n.position.set(0, ey, ez); }
    /* ateşleme: kol kalkar, tabla döner, dumana boğulur */ let kol = 0, yaw = 0; if (A) { const t = A.t, K = TESIS_AYAR.kalkisSn, son = K + (A.k === 'dolu' ? 5 : 1.4); kol = YAT * yum((t - 0.8) / 4.4) * (1 - yum((t - son) / 4)); yaw = Math.atan2(Math.sin(A.hY), Math.cos(A.hY)) * yum((t - 4.0) / 3.6) * (1 - yum((t - son) / 4)); kap = t > K - 1 ? 0 : 1;
      if (t > K - 1.4 && t < K && Math.random() < 0.7) { const p = y.D(TESIS_RAMPA[i][0], 0.5, TESIS_RAMPA[i][1] + 3.6); this.c.fuzeler.duman.ekle(p.x, p.y, p.z, isaretliRastgele(6), rastgele(0.3, 1.8), isaretliRastgele(6), rastgele(1.4, 3), rastgele(1.4, 2.8), 0.5); } if (((t * 2) | 0) !== q.st && t < K) { q.st = (t * 2) | 0; if (uz < 130) ses.isabet?.('metal', y.D(TESIS_RAMPA[i][0], 2, TESIS_RAMPA[i][1])); }
      R.kol.rotation.x = kol; R.tabla.rotation.y = yaw; if (A.k !== 'dolu') { if (t >= K && !A.atildi) { A.atildi = 1; this._firlat(A, q, 0, y); } } else while (A.atildi < 12 && t >= K + A.atildi * 0.32) { this._firlat(A, q, A.atildi, y); A.atildi++; } }
    R.kol.rotation.x = kol; R.tabla.rotation.y = yaw; R.portal.position.z += (pz - R.portal.position.z) * Math.min(1, dt * 8); R.kanca.position.x = kx; R.kiris.position.y += (ky - R.kiris.position.y) * Math.min(1, dt * 10); R.kiris.visible = true; for (const h of R.halat) h.scale.y = Math.max(0.05, -R.kiris.position.y - 0.15);
    q.kp = (q.kp ?? kap) + (kap - (q.kp ?? kap)) * Math.min(1, dt * 6); for (const e of R.kelepce) { e.g.rotation.z = -e.s * 1.0 * (1 - q.kp); const w = o ? (o.r * 2 + 0.12) / 0.98 : 1; e.g.scale.set(1, w, 1); }
    /* silindirler */ const c = Math.cos(kol), sn = Math.sin(kol), by = 1.92 + (-0.42 * c + 2.9 * sn) - 0.92 + (R.kol.position.y - 1.92), bz = -0.42 * sn - 2.9 * c + 0.85, m = Math.hypot(by, bz), fi = Math.atan2(bz, by); for (const p of R.piston) { p.a.visible = R.kol.visible; p.a.rotation.x = fi; p.r.position.y = m; }
  }
  /* ---------------- uçuş ---------------- */
  _firlat(A, q, no, y) {
    const F = this.c.fuzeler, k = A.k, S = TESIS_FUZE[k], n = q.yk.n, o = q.yk.o; n.updateWorldMatrix(true, true); const Q = n.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0))), ek = V(0, 1, 0).applyQuaternion(Q), P0 = n.localToWorld(V(0, 0, o.L / 2)); if (k === 'dolu') P0.copy(n.localToWorld(V((no % 4 - 1.5) * 0.33, (1 - (no / 4 | 0)) * 0.33, o.L / 2))); else n.visible = false;
    const yk = (x, z) => this.D.yukseklik(x, z), T = tesisSure(k, A.d), L = tesisVurus(k, A.x, A.z, A.no), bol = k === 'samyeli' ? { h: 58, s: 1.5 } : k === 'poyraz' ? { h: 120, s: 2.0 } : null, [hx, hz] = k === 'dolu' ? L[no] : [A.x, A.z], h = V(hx, yk(hx, hz) + (bol ? bol.h : 0), hz), FF = { ucus: S.T, r: k === 'dolu' ? 0.105 : o.r, L: k === 'dolu' ? 2.6 : o.L, R: S.R, ad: S.ad, dagilim: 0 };
    const nesne = fuzeGrubu(k); nesne.position.copy(P0); nesne.quaternion.copy(Q); this.D.kok.add(nesne); const yl = F._yol(k, P0, ek, h, FF), m = { k, F: FF, nesne, h, p: P0.clone(), yon: ek.clone(), t: 0, son: P0.clone(), L: FF.L, no, f: yl.f, us: yl.us, T: T - (bol ? bol.s : 0), ag: () => { if (bol) this._bol(A, h, L, bol, k); else this._dus(k, V(hx, yk(hx, hz), hz)); } };
    F.ucan.push(m); m.ses = k === 'dolu' && no > 2 ? null : ses.fuzeKalkis?.(P0, o.r > 0.4 ? 1.6 : o.r > 0.2 ? 1 : 0.6); F._kalkisDumani(P0, ek, FF, k === 'dolu' ? 0.3 : 1.2); const u = this.c.oyuncu.konum.distanceTo(P0); if (u < 140) this.c.oyuncu.sarsintiEkle(kistir((o.r > 0.4 ? 1.6 : 0.8) - u / 90, 0.05, 1.4)); if (!A.m) { A.m = m; if (A.kam && F.kam && !F.kam.m) { F.kam.m = m; F.kam.t = 0; } } const I = this.c.havaDestegi.patlamaIsigi; if (I) { I.position.copy(P0).setY(P0.y + 1.5); I.intensity = 160; } void y;
  }
  /** Tepede açılan füze: parçaları ayrı ayrı iner. */
  _bol(A, h, L, b, k) { this.c.patlama.patlat(h.clone(), k === 'poyraz' ? 6 : 4, { hava: true, guc: 0.5 }); for (const [x, z, g] of L) { const n = this._parcaAgi(k); n.position.copy(h); this.D.kok.add(n); this.parcalar.push({ n, k, a: h.clone(), h: V(x, this.D.yukseklik(x, z), z), t: 0, T: b.s + g, s: 0 }); } }
  _parcaAgi(k) { const g = ((this._pA ??= {})[k] ??= parcaGrubu((K) => { if (k === 'poyraz') { K.torna([[0.26, 0], [0.34, 0.1], [0.34, 0.5], [0.24, 1.2], [0.10, 1.8], [0.002, 2.0]], 0, 0, 0, 'saten', 0xc23a24, { s: 22 }); K.torna([[0.345, 0.3], [0.345, 0.42]], 0, 0, 0, 'saten', 0xdfe3e2, { s: 22 }); } else { K.torna([[0.12, 0], [0.16, 0.06], [0.16, 0.44], [0.06, 0.62], [0.002, 0.64]], 0, 0, 0, 'saten', 0xc98a35, { s: 16 }); for (let i = 0; i < 4; i++) K.kutu(0.30, 0.16, 0.02, 0, 0.04, 0, 'saten', 0x3a3530, { ry: i * PI / 4 }); } }, 'tesis-parca')); return g.clone(true); }
  _parcalar(dt) { const D = this.c.fuzeler.duman; for (const p of [...this.parcalar]) { p.t += dt; const u = Math.min(1, p.t / p.T), o = p.n.position.clone(); p.n.position.set(p.a.x + (p.h.x - p.a.x) * u, p.a.y + (p.h.y - p.a.y) * u ** 1.5, p.a.z + (p.h.z - p.a.z) * u); const y = p.n.position.clone().sub(o); if (y.lengthSq() > 1e-6) p.n.quaternion.setFromUnitVectors(V(0, 1, 0), y.normalize()); D.ekle(p.n.position.x, p.n.position.y, p.n.position.z, 0, 0, 0, p.k === 'poyraz' ? 2.4 : 1, 2.2, 0.45); if (u >= 1) { p.n.removeFromParent(); this.parcalar.splice(this.parcalar.indexOf(p), 1); this._dus(p.k, p.h); } } }
  _dus(k, p) {
    const c = this.c, S = TESIS_FUZE[k], F = c.fuzeler, R = S.R; c.patlama.patlat(p.clone(), R * 1.15, {}); F._isYap(p, R * 0.42); const u = p.distanceTo(c.oyuncu.konum); if (u < 260) c.oyuncu.sarsintiEkle(kistir((R > 15 ? 2 : 1.3) - u / (R > 15 ? 130 : 75), 0.05, 1.6)); if (S.yangin) F.yangin.push({ p: p.clone(), R: R * 0.72, kalan: S.yangin, s: 0 }); if (R > 15) { const q = F.halkalar.reduce((x, y) => (x.t > y.t ? x : y)); q.t = 0; q.m.position.copy(p).setY(p.y + 0.6); q.R = R * 2.6; }
    if (S.delici) for (let i = 0; i < 44; i++) F.duman.ekle(p.x + isaretliRastgele(3), p.y, p.z + isaretliRastgele(3), isaretliRastgele(4), rastgele(12, 36), isaretliRastgele(4), rastgele(3, 7), rastgele(3, 7), 0.16);
  }

  /* ---------------- montaj holü ---------------- */
  _kivilcim(p) { this.c.balistik?.parcacikEkle({ konum: p, hiz: V(isaretliRastgele(2.2), rastgele(0.4, 2.8), isaretliRastgele(2.2)), renk: this._kr ??= new THREE.Color(3, 2.1, 0.9), boyut: 0.08, sure: rastgele(0.2, 0.5), yercekimi: 9, surukleme: 0.4 }); }
  _hol(g, T, y, dt, z, uz) {
    const H = g.hol, is = T.is, u = is ? kistir(1 - (is.b - z) / is.top, 0, 1) : 0, k = is?.k ?? null, t = this.t; if ((g.yap?.k ?? null) !== k) { g.yap?.n.removeFromParent(); g.yap = null; if (k) { const n = this._yukAl(k), o = olcu(k), P = []; n.traverse((q) => { if (!q.isMesh) return; const e = q.geometry, G = new THREE.BufferGeometry(); for (const a in e.attributes) G.setAttribute(a, e.attributes[a]); G.setIndex(e.index); G.boundingSphere = e.boundingSphere; G.boundingBox = e.boundingBox; G.userData.ortak = true; q.geometry = G; P.push([G, (e.index ?? e.attributes.position).count]); }); n.rotation.y = PI / 2; n.position.set(HOL.x, 0.42 + Math.max(0.62 + o.r * 0.55, 0.3 + o.r + 0.3), HOL.z - 0.6); g.kok.add(n); g.yap = { k, n, P, o }; } }
    if (g.yap) for (const [G, n] of g.yap.P) G.setDrawRange(0, Math.ceil(n * kistir(u * 1.04, 0.02, 1) / 3) * 3); if (uz > 120) return;
    H.kopru.position.x = Math.sin(t * 0.17) * 6.4; H.araba.position.z = Math.sin(t * 0.23) * 3.2 - 2.4; const cal = !!is, o = g.yap?.o; for (const e of H.kollar) { const q = t * 0.7 + e.s, x = cal ? Math.sin(q) * Math.min(1.1, o.L * 0.18) : 0; e.k.position.x += (e.s * Math.min(2.6, (o?.L ?? 9) * 0.27) - e.k.position.x) * Math.min(1, dt * 2); e.k.rotation.y = cal ? Math.sin(q) * 0.45 : 0; const a = cal ? -0.42 + Math.sin(q * 2.3) * 0.08 : 0.15, b = cal ? -1.12 - Math.sin(q * 1.7) * 0.12 : -2.3, c = cal ? -0.62 : -0.5; for (const [n, v] of [[e.alt, a], [e.ust, b], [e.bil, c]]) n.rotation.x += (v - n.rotation.x) * Math.min(1, dt * 3); void x; if (cal && uz < 46 && Math.sin(q * 3.1) > 0.1 && Math.random() < dt * 34) this._kivilcim(e.bil.localToWorld(V(0, 0.46, 0))); }
  }
  /* ---------------- ekranlar ---------------- */
  _ekran(g, T, z) {
    const c = g.ek.getContext('2d'), kal = T.is ? Math.max(0, Math.ceil((T.is.b - z) / 1000)) : 0, an = JSON.stringify([kal, T.kasa, T.depo, T.sira, T.R.map((r) => r.d + r.k)]); if (an === g.an) return; g.an = an; c.fillStyle = '#07130f'; c.fillRect(0, 0, 1024, 512); c.strokeStyle = 'rgba(110,200,160,.13)'; for (let i = 0; i < 1024; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.stroke(); } c.textBaseline = 'alphabetic'; const yz = (m, x, y, b, r, k = 600, en) => { c.font = `${k} ${b}px ${Y}`; c.fillStyle = r; c.fillText(m, x, y, en); };
    yz(TESIS[g.u].ad, 28, 54, 44, '#dff6e9', 800, 640); c.textAlign = 'right'; yz(`Ödenek ${T.kasa.toLocaleString('tr-TR')} ₺`, 996, 54, 36, '#ffd27a'); c.textAlign = 'left'; c.fillStyle = '#4fae88'; c.fillRect(28, 72, 968, 3);
    yz('Üretimde', 28, 114, 28, '#7fc4a4'); if (T.is) { yz(TESIS_FUZE[T.is.k].ad, 28, 166, 54, '#fff', 800, 300); yz(`${kal} sn`, 346, 166, 44, '#ffd27a'); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(28, 184, 430, 16); c.fillStyle = '#7ff0ae'; c.fillRect(28, 184, 430 * kistir(1 - (T.is.b - z) / T.is.top, 0, 1), 16); } else yz('Hat boş', 28, 162, 44, '#9fb8ac'); yz(T.sira.length ? 'Sırada ' + T.sira.map((k) => TESIS_FUZE[k].ad).join(', ') : 'Sırada iş yok', 28, 238, 27, '#a8c4b7', 500, 440);
    yz(`Depo ${T.depo.length} / 8`, 28, 298, 28, '#7fc4a4'); for (let i = 0; i < 8; i++) { const x = 28 + (i % 4) * 110, y = 316 + (i / 4 | 0) * 88; c.fillStyle = T.depo[i] ? 'rgba(127,240,174,.20)' : 'rgba(255,255,255,.05)'; c.fillRect(x, y, 102, 78); yz(String(i + 1), x + 8, y + 24, 20, '#7fc4a4'); if (T.depo[i]) yz(TESIS_FUZE[T.depo[i]].ad, x + 8, y + 60, 27, '#fff', 700, 88); }
    yz('Rampalar', 512, 114, 28, '#7fc4a4'); T.R.forEach((r, i) => { const y = 130 + i * 61, R = { hazir: '#4dff7e', atis: '#ff5a3a', hasar: '#ff5a3a', dolum: '#ffc24a', kur: '#ffa030', bos: '#cfd8d2', yok: '#5f7a6e' }[r.d]; c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(512, y, 484, 54); c.fillStyle = R; c.fillRect(512, y, 10, 54); yz(String(i + 1), 538, y + 39, 36, '#dff6e9', 800); yz(r.k ? TESIS_FUZE[r.k].ad : '', 584, y + 38, 33, '#fff', 700, 190); c.textAlign = 'right'; yz(DURUM_AD[r.d], 982, y + 37, 28, R, 600, 210); c.textAlign = 'left'; }); g.eT.needsUpdate = true;
  }
}

