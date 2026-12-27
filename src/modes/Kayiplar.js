/* ============================================================
   Kayiplar.js — DIŞARIDA KALANLAR

   Serpinti altında açıkta kalan kimse sağ kalmaz: kasabalı,
   asker, düşman, sedyeci, sürü. Herkes aldığı dozu biriktirir;
   önce öksürür, sonra dizlerinin üstüne çöker ve olduğu yere
   serilir. Sığınakta olan kurtulur. Çocuklar tehlike başlar
   başlamaz içeri alınır.

   Cesetler günlerce durur. Hava temizlenince ekipler oyuncunun
   görmediği yerlerden başlayarak kaldırır; gidenlerin yerine
   günler sonra başkaları gelir (bkz. diyalog/YeniGelen.js).
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { ayarlar } from '../core/Settings.js';
import { HILE } from '../core/HileDurumu.js';
import { Dusus, DURUS_SAYISI, durusCoz, cesetGeometrisi, cesetMalzemesi, geometriAt } from '../entities/Ceset.js';
import { askerSilahi } from '../entities/AskerSilahi.js';
import { kisiTuru } from '../entities/Civilian.js';
import { gorunumSec } from '../entities/Enemy.js';
import { siperiBirak } from '../entities/Taktik.js';
import { TULUM } from './Enkaz.js';
import { yeniGelen } from '../diyalog/YeniGelen.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UST = V(0, 1, 0), ENCOK = 140, ESIK = 0.05, yuv = (x) => Math.round(x * 100) / 100;
const cocukMu = (s) => s.turAnahtari === 'cocuk' || s.kisi?.tur === 'cocuk';

export class Kayiplar {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.L = []; this.dusen = []; this.siviller = []; this.kok = new THREE.Group(); this.kok.name = 'cesetler'; this.D.kok.add(this.kok); this.tohum = 1; this._t = this._g = 0; this._an = null; this._golgeKur();
  }
  get serpinti() { return this.c.nukleer.serpinti; }

  /* ---------------- yerdeki leke gölgesi: hepsi tek çizim ---------------- */
  _golgeKur() {
    const t = document.createElement('canvas'); t.width = 64; t.height = 128; const q = t.getContext('2d'); for (const [x, y, r, a] of [[32, 40, 27, 0.75], [32, 70, 25, 0.62], [32, 100, 22, 0.42], [32, 20, 16, 0.5]]) { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 128); }
    const m = this.golge = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.05, 2.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(t), color: 0, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), ENCOK); m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 1; m.visible = false; this.kok.add(m);
  }
  _golgeYaz() { const M = new THREE.Matrix4(), s = V(); let n = 0; for (const c of this.L) if (c.gor && !c.dusuyor) this.golge.setMatrixAt(n++, M.compose(s.copy(c.p).addScaledVector(c.n, 0.012), c.q, V(c.boy, 1, c.boy))); this.golge.count = n; this.golge.visible = n > 0; this.golge.instanceMatrix.needsUpdate = true; }

  /* ---------------- yer seçme ---------------- */
  /** Gövde duvara, tezgâha girmesin; zemine yatsın. */
  _yer(p, yaw, boy) {
    const D = this.D, q = V(), acik = (x, z, y) => { q.set(x, y, z); D.carpismaCoz(q, 0.26, 0.5, 0.05); return Math.hypot(q.x - x, q.z - z) < 0.05; }; let en = null, enN = -1;
    for (let i = 0; i < 12; i++) { const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.55, s = Math.sin(a), c = Math.cos(a), dx = i > 7 ? s * -0.8 : 0, dz = i > 7 ? c * -0.8 : 0; let n = 0; for (const u of [0.72, 0.3, -0.35, -0.82]) if (acik(p.x + dx + s * u * boy, p.z + dz + c * u * boy, p.y + 0.12)) n++; if (n > enN) { enN = n; en = [a, dx, dz]; if (n === 4) break; } }
    const [a, dx, dz] = en, s = Math.sin(a), c = Math.cos(a), P = V(p.x + dx, p.y, p.z + dz), Z = (u, v) => { const y = D.zemin(P.x + s * u + c * v, p.y + 0.45, P.z + c * u - s * v); return Math.abs(y - p.y) < 0.5 ? y : p.y; }, b = Z(0.75, 0), e = Z(-0.75, 0), r = Z(0, 0.28), l = Z(0, -0.28); P.y = (b + e + r + l) / 4;
    const ile = V(s * 1.5, b - e, c * 1.5).normalize(), sag = V(c * 0.56, r - l, -s * 0.56).normalize(), n = V().crossVectors(ile, sag).normalize(); if (n.y < 0) n.negate(); sag.crossVectors(n, ile).normalize(); return { p: P, n, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(sag, n, ile)) };
  }

  /* ---------------- ceset ---------------- */
  _ekle({ p, yaw = 0, gorunum, boy = 1, silah = null, dost = false, yanik = 0, tur = 'dusman', yer = null, durus = null, tohum = null }) {
    const no = durus ?? (Math.random() * DURUS_SAYISI) | 0, th = tohum ?? (this.tohum = (this.tohum + 1) % 60000), Y = yer ?? this._yer(p, yaw, boy), c = { p: Y.p, n: Y.n, q: Y.q, gorunum, boy, silah, dost, yanik, tur, no, th, durus: durusCoz(no, th), lod: -1, bel: 1, kalan: null, gor: false };
    this.L.push(c); this._sinirla(); return c;
  }
  _sinirla() { while (this.L.length > ENCOK) { const o = this.c.oyuncu.konum; let en = -1, u = -1; this.L.forEach((c, i) => { if (c.dusuyor) return; const m = c.p.distanceToSquared(o) * (c.tur === 'dusman' ? 2 : 1); if (m > u) { u = m; en = i; } }); if (en < 0) return; this._sil(this.L[en]); } }
  _sil(c) { const i = this.L.indexOf(c); if (i >= 0) this.L.splice(i, 1); c.ag?.removeFromParent(); geometriAt(c.ag?.geometry); c.sl?.removeFromParent(); c.ag = c.sl = null; this._kirli = true; }
  _orgu(c, lod) {
    const g = cesetGeometrisi(c.gorunum, c.bel < 1 ? durusCoz(c.no, c.th, c.bel) : c.durus, c.boy, lod, c.ag?.geometry); if (!c.ag) { c.ag = new THREE.Mesh(g, cesetMalzemesi(c.yanik)); c.ag.castShadow = c.ag.receiveShadow = true; c.ag.raycast = () => {}; c.ag.position.copy(c.p); c.ag.quaternion.copy(c.q); c.ag.name = 'ceset'; this.kok.add(c.ag); c.ag.updateMatrixWorld(true); this._kirli = true; } else c.ag.geometry = g; c.lod = lod;
  }
  /** Silahı elinden düşmüştür: yanında, yan yatmış durur. */
  _silahKoy(c, dus = false) {
    if (!c.silah || c.sl) return; const h = askerSilahi(c.silah, c.dost), r = ((c.th * 37) % 100) / 100, y = c.durus.ters ? 1 : -1, g = c.sl = new THREE.Group(), yan = V(y * (0.52 + r * 0.2), 0, 0.25 + r * 0.35).applyQuaternion(c.q); h.silah.rotation.z = Math.PI / 2; g.add(h.silah); g.position.copy(c.p).add(yan); g.quaternion.copy(c.q).multiply(new THREE.Quaternion().setFromAxisAngle(UST, 0.5 + r * 2.2)); g.position.y = this.D.zemin(g.position.x, c.p.y + 0.5, g.position.z) + 0.035; if (Math.abs(g.position.y - c.p.y) > 0.5) g.position.y = c.p.y + 0.035; h.ag.raycast = () => {}; this.kok.add(g); g.updateMatrixWorld(true); if (dus) { c.slY = g.position.y; g.position.y += 0.75; c.slV = 0; }
  }

  /* ---------------- ölüm ---------------- */
  /**
   * Bir kişi burada ölür. Yakındaysa düştüğü görülür, uzaktaysa yerde bulunur.
   * @param {{yanik?:number, hemen?:boolean, iz?:boolean}} o iz:false → geriye bir şey kalmaz
   */
  oldur(k, { yanik = 0, hemen = false, iz = true, yaw = null, hizli = false } = {}) {
    if (!k?.kok || k._dusuyor) return false; const c = this.c, kam = this.D.motor?.kamera?.position ?? c.oyuncu.konum, asker = c.birlik?.askerler.includes(k), sivil = !!k.durumSivil, aday = !asker && c.birlik?.adaylar.includes(k), dusman = !asker && !sivil && !aday && k.taraf === 'dusman';
    if (sivil) { if (cocukMu(k)) { this._cocukKurtar(k); return false; } if (k.durumKodu === 'tedavide' || k.durumKodu === 'oldu') return false; if (k.esir) k.esirBirak(); k.konusmayiBitir?.(); }
    if (asker && (ayarlar.al('sehitSistemi') === false || HILE.birlik)) return false; if (k.durumKodu === 'aracta') { const f = k.arac?.f, a = k.arac; if (a?.koltuk) { if (a.koltuk.surucu === k) a.koltuk.surucu = null; const i = a.koltuk.arka.indexOf(k); if (i >= 0) a.koltuk.arka.splice(i, 1); } void f; k.aractanAl(); }
    const p = k.konum.clone(); if (sivil && k.durumSivil === 'oturuyor') p.y = this.D.zemin(p.x, p.y + 0.9, p.z); const ceset = iz ? this._ekle({ p, yaw: yaw ?? k.yaw ?? rastgele(0, 6.28), gorunum: k.gorunum, boy: k.boyCarpan ?? 1, silah: k.silahTasiyici && k.tur?.silah !== 'yok' ? k.tur.silah : null, dost: k.taraf === 'dost', yanik, tur: dusman ? 'dusman' : sivil ? 'sivil' : 'asker' }) : null;
    siperiBirak(k); k.hiz?.set(0, 0, 0); if (k.canBariGrup) k.canBariGrup.visible = false; k.comelme = k.comelHedef = 0; const once = k.canli;
    if (dusman) { if (k.canli) { k.oldur(UST, 'govde', 'radyasyon'); if (!yanik) c._dusmanOldu?.(k, 'tufan', false); } }
    else if (asker) { k.canli = true; k.sehitOl(UST, 'govde'); k._ceset = true; this._bos = true; this._tkSoz = false; k.isimEtiketi.visible = false; k.dostIsareti.visible = false; oyun.oturum.sehit = (oyun.oturum.sehit ?? 0) + 1; }
    else if (sivil) { k.durumKodu = 'oldu'; k.siginiyor = k.evde = null; k.icerde = false; if (k.tahliye) { if (k.tahliye.y) k.tahliye.y.dolu = null; k.tahliye = null; } if (k.uzman) this._uzmanGitti(k); else if (!k.volk) this.siviller.push({ s: k, don: null, th: this.tohum }); }
    else { k.canli = false; const i = c.birlik?.adaylar.indexOf(k) ?? -1; if (i >= 0) c.birlik.adaylar.splice(i, 1); }
    k._doz = 0; if (sivil || !dusman) this.olu = (this.olu ?? 0) + 1; else this.oluD = (this.oluD ?? 0) + 1; this._sozT ??= 9;
    const gorunur = once && !hemen && ceset && k.kok.visible && p.distanceToSquared(kam) < 5600 && k.durumKodu !== 'tasiniyor' && !(k._yaralanmaZamani > 0 && asker && k._yerde);
    if (!gorunur) { this._bitir(k, ceset); return true; }
    k._dusuyor = true; ceset.dusuyor = true; k.kok.visible = true; const d = new Dusus(k, ceset, hizli); d.asker = asker; d.dusman = dusman; this.dusen.push(d); if (k.silahTasiyici) d.silahAn = d.T[0] * 0.75; if (p.distanceToSquared(kam) < 900) ses.oksuruk?.(p); return true;
  }
  /** Canlı model kalkar, yerini duran ağ alır. */
  _bitir(k, ceset) { k._dusuyor = false; k.kok.visible = false; if (k.canli === false && k.taraf === 'dusman' && !k.durumSivil) k.olumZamani = 99; if (k.taraf === 'dost' && !k._ceset) k.yikim?.(); if (k.silahTasiyici) k.silahTasiyici.visible = true; for (const n of [k.govde]) { n.position.y = 0; n.quaternion.identity(); } if (ceset) ceset.dusuyor = false; this._golgeKirli = true; }
  _uzmanGitti(k) { const F = this.c.fuzeler, u = k.uzman; if (u.yer && F.rampa[u.yer]?.teknisyen === u) F.rampa[u.yer].teknisyen = null; if (F.koordinator === u) F.koordinator = null; const i = F.uzmanlar.indexOf(u); if (i >= 0) F.uzmanlar.splice(i, 1); u.npc = null; k.durumKodu = 'oldu'; this._cikan ??= []; this._cikan.push(k); F.degisti?.(); }
  /** Çocuklar her şeyden önce içeri alınır. */
  _cocukKurtar(s) { const G = this.c.siginma; if (!G || s.durumKodu || s.volk) { s._doz = 0; return; } if (s.tahliye?.asama === 'icerde') return; if (!s.tahliye) { const y = G.H.yerler.find((q) => !q.dolu) ?? G.H.yerler[0]; G._al(s, y, true); if (G.halk === 'yok') s._erken = true; } else if (s.tahliye.y) G._yerlestir(s); s.kok.visible = false; s._doz = 0; }

  /* ---------------- doz ---------------- */
  _doz(k, ek, arac = false) { const S = this.serpinti, d = S.doz(k.konum.x, k.konum.z); if (d < ESIK) { if (k._doz) k._doz = Math.max(0, k._doz - 0.1 * ek); return false; } const w = d * S.gecirgen(k.konum, arac); if (w < ESIK * 0.35) return false; k._sinir ??= rastgele(3.6, 9.5); k._doz = (k._doz ?? 0) + Math.max(w, 0.05) * ek; if (k._doz > k._sinir * 0.55 && Math.random() < 0.14 && k.konum.distanceToSquared(this.c.oyuncu.konum) < 700) ses.oksuruk?.(k.konum); if (k._doz < k._sinir) return false; k._sinir = null; return true; }
  _tara(ek, hemen) {
    const c = this.c, b = c.birlik, S = this.serpinti, o = { hemen };
    if (b) {
      b.kirli = S.doz(-138, 65) > ESIK || S.doz(0, 45) > ESIK; for (const a of [...b.askerler]) { if (a._ceset || a.gizli || a.siginakIzni || a.tulum || a.durumKodu === 'sehit' || a.durumKodu === 'tedavide' || !a.canli && a.durumKodu !== 'yarali' && a.durumKodu !== 'aracta') continue; if (a._bs && this.D.siginaktaMi(a.konum.x, a.konum.y, a.konum.z)) continue; if (this._doz(a, ek, a.durumKodu === 'aracta')) { const y = a.durumKodu === 'yarali'; if (!y || !HILE.birlik) this.oldur(a, { hemen: hemen || y }); } }
      for (const a of [...b.adaylar]) if (a.canli && this._doz(a, ek)) this.oldur(a, o); for (const e of [...b.sedyeEkipleri]) if (e.sihhiyeciler.length && S.doz(e.merkez.x, e.merkez.z) > ESIK && !this.D.siginaktaMi(e.merkez.x, e.merkez.y, e.merkez.z)) { e._d = (e._d ?? 0) + S.doz(e.merkez.x, e.merkez.z) * ek; if (e._d > 5) { for (const s of e.sihhiyeciler) this._ekle({ p: s.konum.clone(), yaw: s.yaw, gorunum: s.gorunum, boy: s.boyCarpan, tur: 'asker' }); this.olu = (this.olu ?? 0) + 2; const y = e.yarali; e.bitti = true; e.temizle(); if (y?.durumKodu === 'tasiniyor') { y.durumKodu = 'yarali'; y.konum.y = this.D.zemin(y.konum.x, y.konum.y, y.konum.z); y._sinir = 0; y._doz = 1; } } }
    }
    for (const d of [...c.dalgalar.aktifDusmanlar]) if (d.canli && !d.maresal && !(d.garnizon && d.koruma) && this._doz(d, ek)) this.oldur(d, o);
    for (const s of [...(c.halk?.siviller ?? [])]) { if (s.durumKodu === 'oldu' || s.durumKodu === 'tedavide' || s.gorevli && this._gorevli(s) || s.mahkum || s.icerde || s.uzakta || s.tahliye?.asama === 'icerde' || !s.konum) continue; if (cocukMu(s)) { if (S.doz(s.konum.x, s.konum.z) > ESIK) this._cocukKurtar(s); continue; } if (s.uzman) { this._uzman(s); if (s.icerde) continue; } if (this._doz(s, ek)) this.oldur(s, o); }
    for (const s of [...(c.maresal.garnizonAcik ? c.maresal.halk : []), ...(c.devlet?.volk ?? [])]) if (s.durumKodu !== 'oldu' && s.konum && (cocukMu(s) ? S.doz(s.konum.x, s.konum.z) > ESIK : this._doz(s, ek))) { if (cocukMu(s)) { s.durumKodu = 'oldu'; s._kacti = true; s.kok.visible = false; } else this.oldur(s, o); }
    /* sürücüsü ölen araç olduğu yerde kalır */ for (const a of c.filo?.liste ?? []) if (a.canli && a.koltuk?.surucu === 'npc' && a.p) { a.konum = a.p; if (this._doz(a, ek, true)) { a.koltuk.surucu = null; a.gorev = null; if (a.kum) { a.kum.gaz = a.kum.don = 0; a.kum.el = true; } const y = a.yaw ?? 0, q = V(a.p.x + Math.cos(y) * ((a.T.g ?? 2.4) / 2 + 0.8), a.p.y, a.p.z - Math.sin(y) * ((a.T.g ?? 2.4) / 2 + 0.8)); q.y = this.D.zemin(q.x, q.y + 1, q.z); const ben = a.volk ? c.dalgalar.dusmanlar[0]?.gorunum ?? this._volkGor() : b?.askerler[0]?.gorunum; if (ben) this._ekle({ p: q, yaw: rastgele(0, 6.28), gorunum: ben, tur: a.volk ? 'dusman' : 'asker' }); } }
    for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (!h.olu && !h.tahliye?.vardi && S.doz(h.konum.x, h.konum.z) > ESIK) { h._d = (h._d ?? 0) + S.doz(h.konum.x, h.konum.z) * ek; if (h._d > (h._s ??= rastgele(4, 10)) || hemen) this.hayvanOldur(h); }
    /* zehirli havaya yeni asker sürmezler */ const W = c.dalgalar; if (W.dalgaDurumu === 'aktif' && W.dogacakKalan > 0 && (S.doz(0, -210) > 0.12 || S.doz(0, -60) > 0.12)) W.dogacakKalan = 0;
  }
  _volkGor() { return (this._vg ??= gorunumSec({ ad: '', renkler: { ust: '#4a5256', alt: '#3c4347', yelek: '#2c3236', bas: '#a87f5d' }, baslik: 'kask', yelek: true, silah: 'tufek' }, 'dusman', 'piyade', 0)); }
  /** Sığınak görevlileri: halkı toplarken koruyucu giysiyle durur, iş bitince içeri girer. */
  _gorevli(s) { if (s.icerde || this.D.siginaktaMi(s.konum.x, s.konum.y, s.konum.z) || !this.serpinti.tehlikeli(s.konum)) return true; if (this.c.siginma.halk === 'gir') { if (!s._sivilG) { s._sivilG = s.gorunum; s.gorunum = TULUM; s._lod = -1; } } else { s.icerde = s._iceride = true; s.kok.visible = false; } return true; }
  /** Rampa uzmanlarının çoğu siperine yetişir, biri ikisi yetişemez. */
  _uzman(s) { if (s._karar === undefined) { if (this.serpinti.doz(s.konum.x, s.konum.z) < 0.08) return; s._karar = Math.random() < 0.72; } if (s._karar) { s.icerde = true; s._iceride = true; s.kok.visible = false; } }
  hayvanOldur(h, hemen = false) { h.olu = true; h.tahliye = h.tahliyeE = null; h.olT = hemen ? 1 : 0; h.olYon = Math.random() < 0.5 ? 1 : -1; h.durum = 'bekle'; this._hayvanYatir(h, hemen ? 1 : 0); }
  _hayvanYatir(h, t) { const q = new THREE.Quaternion().setFromAxisAngle(UST, h.yon - Math.PI / 2), a = kistir(t, 0, 1) ** 2 * 1.5 * h.olYon; if (h.govde) { h.govde.position.y = 0; h.govde.rotation.z = 0; } h.kok.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a)); if (h.olYari === undefined) { const e = h.kok.quaternion.clone(); h.kok.quaternion.identity(); h.kok.position.set(0, 0, 0); h.kok.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(h.kok); h.olYari = Math.max(0.05, (b.max.z - b.min.z) * 0.36); h.kok.quaternion.copy(e); } h.konum.y = this.D.yukseklik(h.konum.x, h.konum.z); h.kok.position.copy(h.konum); h.kok.position.y += h.olYari * kistir(t, 0, 1); if (t >= 1) h.kok.updateMatrixWorld(true); }

  /** Gölgelendirici füze havadayken derlenir; ilk düşüşte donma olmaz. */
  isit() { if (this._isindi) return; this._isindi = true; const m = this.D.motor, g = gorunumSec(this.c.birlik?.askerler[0]?.tur ?? { renkler: {}, silah: 'tufek' }, 'dost', 'er', 0), S = new THREE.Group(); for (const y of [0, 1]) S.add(new THREE.Mesh(cesetGeometrisi(this.c.birlik?.askerler[0]?.gorunum ?? g, durusCoz(0, 1), 1, 2), cesetMalzemesi(y))); for (const q of S.children) { q.castShadow = q.receiveShadow = true; q.position.y = -40; } const R = m?.render; if (!R) return; /* yalnız bu iki malzeme, sahnenin çizildiği hedefe göre */ const eski = R.getRenderTarget(); R.setRenderTarget(m.hedef ?? null); try { R.compile(S, m.kamera, m.sahne); } finally { R.setRenderTarget(eski); for (const q of S.children) geometriAt(q.geometry); } }

  /* ---------------- akış ---------------- */
  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe') return; const o = this.D.motor?.kamera?.position ?? c.oyuncu.konum;
    for (const d of [...this.dusen]) { const bitti = d.adim(dt); if (d.silahAn !== undefined && d.t > d.silahAn) { d.k.silahTasiyici.visible = false; this._silahKoy(d.c, true); d.silahAn = undefined; } if (bitti) { this.dusen.splice(this.dusen.indexOf(d), 1); d.c.bel = 0; this._bitir(d.k, d.c); this._orgu(d.c, d.c.p.distanceToSquared(o) < 260 ? 0 : 1); d.c.gor = d.c.ag.visible = true; } }
    /* yere serilen gövde kendi ağırlığıyla kapanır */ let n = 0; for (const q of this.L) { if (q.bel < 1 && !q.dusuyor && q.ag && n++ < 3) { q.bel = Math.min(1, q.bel + dt * 1.9); this._orgu(q, q.lod); } if (q.slV !== undefined && q.sl) { q.slV += 9.8 * dt; q.sl.position.y -= q.slV * dt; if (q.sl.position.y <= q.slY) { q.sl.position.y = q.slY; q.slV = undefined; if (q.p.distanceToSquared(o) < 900) ses.isabet?.('metal', q.p); } } }
    for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (h.olu && h.olT < 1) { h.olT = Math.min(1, h.olT + dt * 1.5); this._hayvanYatir(h, h.olT); }
    this._ayrinti(o); if (this._kirli) { this._kirli = false; this._golgeKirli = true; this._gs = 0.6; } if (this._gs > 0 && (this._gs -= dt) <= 0) { const G = this.D.motor?.golge; if (G) G.kirli = true; } if (this._golgeKirli) { this._golgeKirli = false; this._golgeYaz(); }
    if ((this._t -= dt) > 0) return; const ge = 0.5 - this._t; this._t = 0.5; const Z = this.D.zaman, an = Z.gun * 1440 + Z.saat * 60, dk = this._an === null ? 0 : kistir(an - this._an, 0, 4000); this._an = an;
    if (this.serpinti.etkin) this._tara(dk > 4 ? 60 : ge, dk > 4); else if (c.birlik) c.birlik.kirli = false; if (this._cikan) { for (const k of [...this._cikan]) if (!k._dusuyor) { this._cikan.splice(this._cikan.indexOf(k), 1); const S = c.halk.siviller, i = S.indexOf(k); if (i >= 0) S.splice(i, 1); k.kok.removeFromParent(); } }
    this._takviye(ge); if (this._sozT !== undefined && this._sozT !== null && (this._sozT -= ge) <= 0) { this._sozT = null; this._soyle(); } if (this.L.length || this.siviller.length || this.D.hayvanlar?.hayvanlar.some((h) => h.olu)) this._topla(dk, o); else if (!this.serpinti.etkin) this._disariCik();
  }
  /** Uzaklığa göre ayrıntı; karede en çok iki ağ örülür. */
  _ayrinti(o) {
    let is = 0; const L = this.L; if (!L.length) { if (this.golge.visible) this._golgeYaz(); return; } const m = Math.min(L.length, 24); for (let j = 0; j < m; j++) { const c = L[this._g++ % L.length], u = c.p.distanceToSquared(o), gor = u < (ayarlar.sade ? 6400 : 14400); if (c.dusuyor) continue; if (gor !== c.gor) { c.gor = gor; if (c.ag) c.ag.visible = gor; this._golgeKirli = true; }
      if (!gor) continue; const k = c.lod < 0 ? 1 : 1.15, lod = u < 170 * (c.lod === 0 ? k : 1) && !ayarlar.sade ? 0 : u < 1100 * (c.lod === 1 ? k : 1) ? 1 : 2; if (c.lod !== lod && is < 2) { this._orgu(c, lod); c.ag.visible = true; is += lod ? 1 : 2; } const sg = u < 2500; if (sg && !c.sl && is < 2) this._silahKoy(c); if (c.sl) c.sl.visible = sg; }
  }
  _soyle() {
    const n = this.olu ?? 0, d = this.oluD ?? 0, c = this.c; this.olu = this.oluD = 0; if (n) { c.devlet?.etki?.({ halk: -Math.min(20, Math.ceil(n * 0.5)) }); if (c.kidemliler) c.kidemliler.moral -= Math.min(6, n * 0.2); } if (n + d < 3 || c.zaman - (this._sonSoz ?? -999) < 90) return; this._sonSoz = c.zaman;
    c.hud.birlikSesi?.('Telsiz', n ? rastgeleSec(['Dışarıda kalanlara yetişemedik Başkanım. Sokakta ayakta kimse yok.', 'Başkanım, açıkta kalan herkesi kaybettik. Kapıyı açmayın, kimse çıkmasın.']) : rastgeleSec(['Karşıda kımıldayan yok Başkanım. Hepsi olduğu yerde kalmış.', 'Dürbünle baktım Başkanım, ayakta tek kişi yok orada.']));
  }

  /* ---------------- temizlik ve yerine gelenler ---------------- */
  _gorunmez(p, o) { if (p.distanceToSquared(o) > 3000) return true; const k = this.D.motor?.kamera; if (!k) return false; const y = k.getWorldDirection(V()); return p.distanceToSquared(o) > 700 && y.dot(V().subVectors(p, k.position).normalize()) < 0.1; }
  _topla(dk, o) {
    const S = this.serpinti, savas = this.c.dalgalar.aktifSayi > 0; let n = 0;
    for (const q of [...this.L]) { if (S.doz(q.p.x, q.p.z) > ESIK) { q.kalan = null; continue; } q.kalan ??= rastgele(300, q.p.z < -200 ? 5200 : 2300); if (!savas || dk > 4) q.kalan -= dk; if (q.kalan <= 0 && !q.dusuyor && (dk > 4 || n < 6 && this._gorunmez(q.p, o))) { this._sil(q); n++; } }
    const kasaba = this.L.some((q) => q.p.z > 120); if (n && !kasaba && !this.L.some((q) => q.p.z > -120) && !this._bittiSoz) { this._bittiSoz = true; this.c.hud.birlikSesi?.('İstihkâm', 'Cenazeleri kaldırdık Başkanım. Hepsinin adını yazdık.'); } if (kasaba) this._bittiSoz = false;
    if (S.doz(0, 215) > ESIK) { for (const q of this.siviller) q.don = null; return; } for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (h.olu) { h.don ??= rastgele(900, 3400); if ((h.don -= dk) <= 0 && this._gorunmez(h.konum, o)) this._hayvanDon(h); }
    if (!kasaba) for (const q of [...this.siviller]) { q.don ??= rastgele(500, 3600); if ((q.don -= dk) <= 0 && (dk > 4 || this._gorunmez(q.s.yer?.konum ?? q.s.konum, o))) this._yerineGel(q); } this._disariCik();
  }
  /** Hat boş kalmasın: hava temizlenince kışladakiler birer ikişer yola çıkar. */
  _takviye(ge) {
    const b = this.c.birlik; if (!this._bos || !b || b.kirli) return; if ((this._tk = (this._tk ?? 12) - ge) > 0) return; this._tk = 14; if (b.askerler.filter((a) => a.sahadaMi).length >= 12) { this._bos = false; return; } const y = b.adaylar.find((q) => q.gorev === 'aday'); if (!y) return;
    const f = b.olaylar.orduyaKatildi; b.olaylar.orduyaKatildi = null; const oldu = b.orduyaKat(y); b.olaylar.orduyaKatildi = f; if (oldu && !this._tkSoz) { this._tkSoz = true; this.c.hud.birlikSesi?.('Kışla', 'Yeni çocukları hatta yolluyorum Başkanım. Acemiler ama gönüllü hepsi.'); }
  }
  _hayvanDon(h) { h.olu = false; h.olT = 0; h.don = h._d = h._s = undefined; h.kok.quaternion.identity(); h._yerlestir(h.merkez, h.yaricap); }
  _yerineGel(q) { const i = this.siviller.indexOf(q); if (i >= 0) this.siviller.splice(i, 1); const s = q.s; q.y = true; (this.yeni ??= []).push(q); this._kimlik(s, q.th); s.durumKodu = null; s._doz = 0; if (s.tahliyeE) this.c.siginma._don(s); s.iyiles(this.D.tesisler?.hastaneKapisi); if (this.c.siginma.halk === 'iceride' || this.c.siginma.halk === 'gir') { const Y = this.c.siginma.H.yerler; this.c.siginma._al(s, Y.find((y) => !y.dolu) ?? Y[0], true); } }
  _kimlik(s, th) { s._asil ??= { kisi: s.kisi, ad: s.ad, gorunum: s.gorunum, tur: s.tur }; const kisi = s._asil.kisi ? yeniGelen(s._asil.kisi, th, !!s.dukkan && s.dukkan !== 'resmi', !!s.resmi) : null; if (!kisi) return; s.kisi = kisi; s.ad = kisi.ad; s.kimlik = { ad: s.ad, soyad: '', tamAd: s.ad, gorunenAd: s.ad }; s.tur = kisiTuru(s.turAnahtari, kisi); s.gorunum = gorunumSec(s.tur, 'sivil', s.turAnahtari, 0); s._lod = -1; }
  _eskiHali(s) { const a = s._asil; if (!a) return; s.kisi = a.kisi; s.ad = a.ad; s.kimlik = { ad: s.ad, soyad: '', tamAd: s.ad, gorunenAd: s.ad }; s.tur = a.tur; s.gorunum = a.gorunum; s._lod = -1; s._asil = null; }
  /** Hava temiz: siperdeki uzmanlar, erken alınan çocuklar ve Volkarya'da sokağa çıkanlar. */
  _disariCik() {
    const S = this.serpinti; for (const s of this.c.halk?.siviller ?? []) { if (s._sivilG && !S.tehlikeli(s.konum)) { s.gorunum = s._sivilG; s._sivilG = null; s._lod = -1; } if (s._iceride && S.doz(s.konum.x, s.konum.z) < ESIK) { s._iceride = false; s.icerde = false; s._karar = undefined; } if (s._erken && this.c.siginma.halk === 'yok' && S.doz(0, 215) < ESIK) { s._erken = false; if (s.tahliyeE) this.c.siginma._don(s); } } if (S.doz(0, -470) < ESIK) this.c.maresal._cesetli = false; if (S.doz(0, -470) < ESIK && !this.L.some((q) => q.p.z < -380)) for (const s of [...this.c.maresal.halk, ...(this.c.devlet?.volk ?? [])]) if (s.durumKodu === 'oldu' && !s._dusuyor) { s.durumKodu = null; s._kacti = false; s._doz = 0; s.kok.quaternion.identity(); if (s.yol?.length) s.konum.copy(s.yol[0]); }
  }
  /** Radyasyonlu düşman şehrine varınca nöbetçiler çoktan ölmüştür. */
  garnizonCanliMi(s) { return !(this.serpinti.doz(s.x, s.z) > ESIK) || s.maresal || s.koruma || s.ic; }
  garnizonCeset(g) { this.oldur(g, { hemen: true }); }

  /* ---------------- kayıt ---------------- */
  durumuVer() {
    const G = new Map(), gn = (g) => { const k = JSON.stringify(g); if (!G.has(k)) G.set(k, G.size); return G.get(k); }, L = this.L.map((c) => [yuv(c.p.x), yuv(c.p.y), yuv(c.p.z), yuv(c.q.x), yuv(c.q.y), yuv(c.q.z), yuv(c.q.w), gn(c.gorunum), yuv(c.boy), c.silah ?? 0, +c.dost, c.yanik, c.tur[0], c.no, c.th, c.kalan === null ? -1 : Math.round(c.kalan)]); const H = (this.D.hayvanlar?.hayvanlar ?? []).map((h, i) => (h.olu ? [i, yuv(h.konum.x), yuv(h.konum.z), yuv(h.yon), h.olYon] : null)).filter(Boolean);
    const Sv = [...this.siviller.map((q) => [q.s._asil?.ad ?? q.s.ad, q.th, q.don == null ? -1 : Math.round(q.don), q.s._asil ? 1 : 0]), ...(this.yeni ?? []).filter((q) => !this.siviller.some((w) => w.s === q.s)).map((q) => [q.s._asil?.ad ?? q.s.ad, q.th, -2, 1])]; return L.length || H.length || Sv.length ? { g: [...G.keys()], l: L, h: H, s: Sv, t: this.tohum, b: this._bos ? 1 : 0 } : null;
  }
  durumuYukle(k) {
    this.sifirla(); if (!k) return; const G = k.g.map((g) => JSON.parse(g)); this.tohum = k.t ?? 1; this._bos = !!k.b; for (const [x, y, z, a, b, c, d, g, boy, sl, dost, yanik, t, no, th, kal] of k.l) { const q = new THREE.Quaternion(a, b, c, d).normalize(), e = this._ekle({ gorunum: G[g], boy, silah: sl || null, dost: !!dost, yanik, tur: t === 's' ? 'sivil' : t === 'a' ? 'asker' : 'dusman', durus: no, tohum: th, yer: { p: V(x, y, z), q, n: UST.clone().applyQuaternion(q) } }); e.kalan = kal < 0 ? null : kal; }
    for (const [i, x, z, y, yn] of k.h ?? []) { const h = this.D.hayvanlar?.hayvanlar[i]; if (!h) continue; h.konum.set(x, 0, z); h.yon = y; this.hayvanOldur(h, true); h.olYon = yn; this._hayvanYatir(h, 1); } const S = this.c.halk?.siviller ?? [];
    for (const [ad, th, don, yn] of k.s ?? []) { const s = S.find((q) => q.ad === ad && !q.uzman && !q.gorevli); if (!s) continue; const q = { s, th, don: don < 0 ? null : don }; if (yn) this._kimlik(s, th); if (don === -2) { (this.yeni ??= []).push(q); continue; } if (s.tahliye || s.tahliyeE) this.c.siginma._don(s); if (s._tedavi) s.iyiles(null); s.durumKodu = 'oldu'; s.kok.visible = false; this.siviller.push(q); }
  }
  sifirla() {
    for (const d of this.dusen) this._bitir(d.k, d.c); this.dusen.length = 0; for (const c of [...this.L]) this._sil(c); for (const q of [...this.siviller, ...(this.yeni ?? [])]) { const s = q.s; this._eskiHali(s); if (s.durumKodu === 'oldu') { s.durumKodu = null; if (s.tahliyeE) this.c.siginma._don(s); s.iyiles(null); } } this.siviller.length = 0; this.yeni = null; for (const h of this.D.hayvanlar?.hayvanlar ?? []) if (h.olu) this._hayvanDon(h);
    for (const s of [...(this.c.halk?.siviller ?? []), ...this.c.maresal.halk, ...(this.c.devlet?.volk ?? [])]) { s._doz = 0; s._karar = undefined; s._erken = false; if (s._iceride) s._iceride = s.icerde = false; if (s._sivilG) { s.gorunum = s._sivilG; s._sivilG = null; s._lod = -1; } if (s.durumKodu === 'oldu') { s.durumKodu = null; s.kok.quaternion.identity(); } } this.olu = this.oluD = 0; this._sozT = null; this._an = null; this._bittiSoz = false; this._bos = false; if (this.c.birlik) this.c.birlik.kirli = false; this._golgeYaz();
  }
}
