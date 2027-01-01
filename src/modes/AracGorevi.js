/* ============================================================
   AracGorevi.js — ASKERE ARAÇ EMANET ETMEK

   Askerin yanında F, "Araç sür": imleçle aracı seç, sağ tıkla.
   Asker koşar, biner ve aracın işini kendi bilir:
     tank            hat gerisinde devriye; baskında mevzi alır,
                     hasar alınca parka çekilir, onarılır, döner
     cip             köy ve kasaba arasında devriye; baskında
                     kanatlara koşar, makineliyi kullanır
     kamyon, tır     depodan hatta mühimmat ve sargı taşır
     minibüs, araba, kamyonet   yaralıyı hastaneye yetiştirir
     füze aracı      mevziye gider, kurulur, kalabalığa atar
     traktör         tarlada gezer
     helikopter, F-16   başında bekler; baskında kendi kalkar
   Yanına binersen direksiyon onda kalır, yolu sen gösterirsin.
   ============================================================ */
import * as THREE from 'three';
import { $, kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ARACLAR } from '../entities/AracModel.js';
import { STATIK } from '../world/Araclar.js';
import { PARK_YERLERI } from '../world/AracParki.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), MENZIL = 170;
const GEZI = {
  tank: [[-34, 24], [2, 36], [36, 26], [66, 40], [4.6, 58], [-60, 40]], cip: [[-70, 30], [4.6, 20], [66, 40], [30, 84], [-1, 118], [-88, 210], [0, 196], [88, 210], [-1, 80]], tarla: [[-110, 72], [-96, 40], [-60, 62], [-120, 100]], yol: [[-1, 116], [-88, 212], [0, 200], [88, 212], [104, 170], [30, 84]]
};
const IS = { tank: 'Hat gerisinde devriye, baskında savunma', cip: 'Köy ve kasaba devriyesi, baskında kanat', ikmal: 'Hatta mühimmat ve sargı taşır', yarali: 'Yaralıyı hastaneye yetiştirir', fuze: 'Mevzide kurulur, kalabalığa atar', tarla: 'Tarlada gezer', heli: 'Baskında kendi havalanır', jet: 'Baskında kendi havalanır' };
const SOZ = { tank: ['Tank bende paşam. Hattı gezerim, gelen olursa karşılarım.', 'Motoru severim paşam, gözünüz arkada kalmasın.'], cip: ['Cip bende. Yolları tutarım paşam.'], ikmal: ['Depodan yükler, hatta indiririm paşam.'], yarali: ['Yaralı olursa ben yetiştiririm paşam.'], fuze: ['Mevziye çekiyorum, kurunca haber veririm.'], tarla: ['Tarlaya mı paşam? Emredersiniz, sürerim.'], heli: ['Pervanenin başındayım. Baskın olursa kalkarım.'], jet: ['Kask kafamda paşam. Alarmda pistteyim.'] };
const turu = (a) => { const T = a.T; return T.fuze ? 'fuze' : T.tur === 'tank' ? 'tank' : a.tip === 'cip' || T.mg ? 'cip' : a.tip === 'los' || a.tip === 'deve' || a.tip === 'kamyon' || a.tip === 'tir' ? 'ikmal' : a.tip === 'traktor' ? 'tarla' : 'yarali'; };

export class AracGorevi {
  constructor(c) { this.c = c; this.D = c.dunya; this.F = c.filo; this.L = []; this.pilot = {}; this.kip = null; this._t = 0; }
  sifirla() { this.L.length = 0; this.pilot = {}; this.kipBitir(); }
  get baskin() { return this.c.dalgalar.dalgaDurumu === 'aktif' && this.c.dalgalar.aktifDusmanlar.length > 0; }
  bul(a) { return this.L.find((q) => q.a === a); }

  /* ============================================================
     Araç seçme kipi
     ============================================================ */
  kipBasla(asker) {
    if (!asker || asker.durumKodu !== 'gorevde') return; this.kip = { asker, h: null }; const k = $('#isaret-kipi'); k?.classList.remove('gizli'); $('#isaret-baslik').textContent = `${asker.ad} hangi aracı sürsün?`; this._aciklama ??= $('#isaret-aciklama').innerHTML; $('#isaret-aciklama').innerHTML = 'Aracın üstüne bak, <kbd>SAĞ TIK</kbd> ile ver. <kbd>ESC</kbd> vazgeç'; this.c.hud.altyazi('SEN: Sana bir araç vereceğim.', 2000); ses.arayuz('gez');
    if (!this.kutu) { const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)); this.kutu = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fe07a, transparent: true, opacity: 0.95, depthTest: false, fog: false })); this.kutu.renderOrder = 50; this.kutu.raycast = () => {}; this.kutu.visible = false; this.D.kok.add(this.kutu); }
  }
  kipBitir() { if (!this.kip) return; this.kip = null; $('#isaret-kipi')?.classList.add('gizli'); if (this._aciklama) $('#isaret-aciklama').innerHTML = this._aciklama; if (this.kutu) this.kutu.visible = false; }
  /** Seçilebilecek her şey: ortası, ölçüsü, kendisi. */
  *_adaylar() {
    for (const a of this.F.liste) if (a.canli && !a.yok && !a.ters && !a.volk && !a.senaryo) yield { o: a, p: a.p, yaw: a.yaw, T: a.T, ad: a.T.ad }; for (const s of STATIK.liste) if (!s.arac && !s.ezik) yield { o: s, st: true, p: s, yaw: s.yaw, T: ARACLAR[s.tip], ad: ARACLAR[s.tip].ad };
    const H = this.c.havaDestegi; if (H.helikopter?.visible && H.helikopterDurum === 'park') yield { o: 'heli', p: H.helikopter.position, yaw: H.helikopter.rotation.y, T: { g: 3.4, h: 3.4, d: 11 }, ad: 'HELİKOPTER' }; if (H.ucus?.hazir) yield { o: 'jet', p: H.ucus.p, yaw: H.ucus.yaw ?? 0, T: { g: 9, h: 4, d: 14 }, ad: 'F-16' };
  }
  /** İmlecin altındaki araç: tam üstü şart değil, yakını da sayılır. */
  _imlec() {
    const k = this.D.motor.kamera.position, y = this.c.oyuncu.ileriVektor; let en = null, u = 1; for (const q of this._adaylar()) { A.set(q.p.x - k.x, q.p.y + q.T.h * 0.5 - k.y, q.p.z - k.z); const m = A.length(); if (m > MENZIL || m < 1) continue; const c = A.dot(y) / m; if (c < 0.2) continue; const aci = Math.acos(Math.min(1, c)), r = Math.atan(Math.max(q.T.d * 0.42, q.T.h * 0.6) / m) + 0.018, o = aci / r; if (o < 1 && o * (1 + m * 0.002) < u) { u = o * (1 + m * 0.002); en = q; en.m = m; } } return en;
  }
  _engel(q) {
    if (q.o === 'heli' || q.o === 'jet') return this.c.kuvvet.engel(q.o === 'heli' ? 'heli' : 'ucak') ?? null; if (this.F.binili === q.o) return 'O araçta sen varsın.'; const kl = q.st ? null : this.c.kuvvet.aracTuru(q.o); return kl ? this.c.kuvvet.engel(kl) ?? null : null;
  }
  kipGuncelle() {
    const K = this.kip; if (!K) return; if (!K.asker.canli || K.asker.durumKodu !== 'gorevde') { this.kipBitir(); return; } const h = K.h = this._imlec(), m = $('#isaret-mesafe'), kt = this.kutu; if (!h) { m.textContent = ''; if (K.yz) { K.yz = null; $('#isaret-baslik').textContent = `${K.asker.ad} hangi aracı sürsün?`; } kt.visible = false; return; } const e = K.e = this._engel(h), t = typeof h.o === 'string' ? h.o : h.st ? turu({ T: h.T, tip: h.o.tip }) : turu(h.o);
    m.textContent = ''; const yz = `${h.ad}, ${Math.round(h.m / 5) * 5} m: ${e ?? IS[t]}`; if (yz !== K.yz) { K.yz = yz; $('#isaret-baslik').textContent = yz; } kt.visible = true; kt.material.color.set(e ? 0xff7a5a : 0x9fe07a); kt.position.set(h.p.x, h.p.y + h.T.h * 0.52, h.p.z); kt.rotation.set(0, h.yaw, 0); kt.scale.set(h.T.g + 0.3, h.T.h + 0.25, h.T.d + 0.3);
  }
  kipOnay() { const K = this.kip; if (!K?.h) { ses.arayuz('hata'); return; } if (K.e) { ses.arayuz('hata'); this.c.hud.altyazi(K.e, 2600); return; } const { asker, h } = K; this.kipBitir(); this.ver(asker, h.o, h.st); }

  /* ============================================================
     Teslim
     ============================================================ */
  ver(s, o, st = false) {
    const c = this.c; if (o === 'heli' || o === 'jet') { this.birak(s); this.pilot[o] = s; const H = c.havaDestegi, p = o === 'heli' ? H.helikopter.position : H.ucus.p, y = this.D.yolAgi.acikYer(p.x + (o === 'heli' ? 3.4 : 6), p.z + 2, 8, true) ?? p; c.birlik.emirVer(s, 'konumlan', V(y.x, 0, y.z), 0); c.hud.birlikSesi(s.ad, rastgeleSec(SOZ[o])); return true; }
    const F = this.F, a = st ? F._statikAl(o, true) : o; if (!a?.canli) return false; this.birak(s); if (a.koltuk.surucu && a.koltuk.surucu !== 'oyuncu') { const e = this.bul(a); if (e) this.L.splice(this.L.indexOf(e), 1); if (a.koltuk.surucu === 'npc') { a.koltuk.surucu = null; if (c.zirhli.biz === a) c.zirhli.biz = null; } else F.indir(a, true); }
    F.binecek = F.binecek.filter((q) => q.a !== a || q.rol !== 'surucu'); F._cagir(s, a, 0, 'surucu'); const q = F.binecek.at(-1); q.t = -Math.max(0, s.konum.distanceTo(a.p) - 30) / 3.4; s.orduHiz = 1.6; const g = { s, a, tur: turu(a), hal: 'biniyor', i: Math.floor(Math.random() * 6), t: 0, bek: 0 }; this.L.push(g); a.z = { hal: 'yol', t: 0, ates: 2, hb: 0, no: 0 }; c.hud.birlikSesi(s.ad, rastgeleSec(SOZ[g.tur])); ses.arayuz('sec'); return true;
  }
  /** Askerin üstündeki araç görevini siler (araçtan indirmez). */
  birak(s) { const i = this.L.findIndex((q) => q.s === s); if (i >= 0) this.L.splice(i, 1); for (const k of ['heli', 'jet']) if (this.pilot[k] === s) this.pilot[k] = null; }
  /** Başındaki askere: devam, dur, in. */
  secenekler(a) {
    const g = this.bul(a), c = this.c, sr = a.koltuk?.surucu; if (!g && sr && sr !== 'npc' && sr !== 'oyuncu' && !a.volk && c.aracEmir) return { baslik: `${sr.ad}: direksiyonda`, secenekler: [...c.aracEmir.secenekler(a), { ad: 'Yanına bin', is: () => { const k = this.c.kuvvet.aracTuru(a); if (!k || !this.c.kuvvet.yok(k)) this.F.bin(a); } }, { ad: 'Araçtan insin', is: () => this.F.indir(a, true) }] }; if (!g || g.hal === 'biniyor') return null; return { baslik: `${g.s.ad}: ${IS[g.tur].toLocaleLowerCase('tr-TR')}`, secenekler: [...(this.c.aracEmir?.secenekler(a) ?? []), { ad: 'Yanına bin', not: 'Yolu haritadan sen gösterirsin', is: () => { if (!this.c.kuvvet.aracTuru(a) || !this.c.kuvvet.yok(this.c.kuvvet.aracTuru(a))) this.F.bin(a); } }, g.dur ? { ad: 'Görevine devam et', is: () => { g.dur = false; g.bek = 0; c.hud.birlikSesi(g.s.ad, 'Emredersiniz, dönüyorum.'); } } : { ad: 'Burada bekle', is: () => { g.dur = true; a.gorev = null; c.hud.birlikSesi(g.s.ad, 'Motor kapalı, bekliyorum.'); } }, { ad: 'Araçtan in', not: 'Hatta döner', is: () => { this.birak(g.s); this.F.indir(a, true); } }] };
  }

  /* ============================================================
     Araç aklı
     ============================================================ */
  _git(g, x, z, ek = {}) { const y = this.D.yolAgi.acikYer?.(x, z, 12, true); g.is = this.F.git(g.a, y?.x ?? x, y?.z ?? z, { hiz: 0.7, yakin: 6, ...ek }); }
  _gez(g, yol, dt, hiz = 0.45) { if (g.a.gorev) return; if ((g.bek -= dt) > 0) return; const Y = GEZI[yol]; g.i = (g.i + 1) % Y.length; const [x, z] = Y[g.i]; this._git(g, x + isaretliRastgele(4), z + isaretliRastgele(4), { hiz }); g.bek = rastgele(6, 20); }
  _merkez() { const L = this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && !d.garnizon); if (!L.length) return null; A.set(0, 0, 0); for (const d of L) A.add(d.konum); return A.multiplyScalar(1 / L.length).clone(); }
  _hasarli(g, dt) {
    const a = g.a; if (g.hal !== 'onarim' && a.can < a.enCan * (a.T.tur === 'tank' ? 0.35 : 0.6)) { g.hal = 'onarim'; g.p = PARK_YERLERI[a.parkNo ?? 0]; this._git(g, g.p.x, g.p.z - 6, { hiz: 1 }); this.c.hud.birlikSesi(g.s.ad, 'Araç yaralı, parka çekiliyorum.'); }
    if (g.hal !== 'onarim') return false; if (g.hal === 'onarim' && a.m.kule) this.c.zirhli._ates(a, dt, false); if (!a.gorev && Math.hypot(a.p.x - g.p.x, a.p.z - g.p.z) > 24 && (g.bek -= dt) <= 0) { g.bek = 5; this._git(g, g.p.x, g.p.z - 6, { hiz: 1 }); } if (a.can > a.enCan * 0.92) { g.hal = 'gorev'; g.bek = 0; this.c.hud.birlikSesi(g.s.ad, 'Onarım tamam, göreve dönüyorum.'); } return true;
  }
  _savas(g, dt) {
    const c = this.c, a = g.a, Z = c.zirhli; if (a.m.kule) { const h = a.z.h, d = h?.d, r = h?.arac; Z._ates(a, dt, false); if (d && !d.canli && !d._sayS) { d._sayS = true; g.s.sicil.oldurme++; } if (r && !r.canli && !r._sayS) { r._sayS = true; g.s.sicil.zirhli++; } }
    if (!this.baskin && !Z.ayakta?.length) { if (g.hal === 'savun') { g.hal = 'gorev'; g.bek = 2; a.hedefYaw = null; } return false; }
    if (g.hal !== 'savun') { g.hal = 'savun'; g.t = 0; a.gorev = null; } if ((g.t -= dt) > 0 || a.gorev) return true; const m = this._merkez(); g.t = rastgele(9, 17); if (!m) return true; const ark = Math.max(m.z + 55, 16), n = this.L.filter((q) => q.tur === g.tur).indexOf(g);
    if (g.tur === 'tank') this._git(g, kistir(m.x * 0.6 + (n % 2 ? 24 : -8) * (1 + (n >> 1)), -66, 66), Math.min(ark, 46), { hiz: 0.85 }); else { g.yan = -(g.yan ?? 1); this._git(g, kistir(m.x + g.yan * rastgele(26, 44), -84, 84), kistir(ark + 8, 34, 62), { hiz: 1 }); } return true;
  }
  _ikmal(g, dt) {
    const c = this.c, a = g.a; if (a.gorev) return; if ((g.bek -= dt) > 0) return; const depo = [52, 62]; if (g.yuk) { const k = a.p; let n = 0; for (const s of c.birlik.askerler) if (s.canli && s.durumKodu === 'gorevde' && s.konum.distanceTo(k) < 45) { s.sarjorKalan = 30; s.yorgunluk = Math.max(0, (s.yorgunluk ?? 0) - 0.5); s.can = Math.min(s.enFazlaCan, s.can + s.enFazlaCan * 0.35); n++; } if (n && c.oyuncu.konum.distanceTo(k) < 70) c.hud.birlikSesi(g.s.ad, 'İkmal geldi! Mühimmat, sargı, su. Alın.'); g.yuk = false; this._git(g, ...depo, { hiz: 0.7 }); g.bek = 8; } else { g.yuk = true; const x = rastgeleSec([-44, 0, 44]); this._git(g, x, this.baskin ? 72 : 34, { hiz: 0.8 }); g.bek = this.baskin ? 30 : 12; }
  }
  _yarali(g, dt) {
    const c = this.c, a = g.a, T = c.birlik; if (g.hasta) { const k = this.D.tesisler.hastaneKapisi; if (!a.gorev) { if (Math.hypot(a.p.x - k.x, a.p.z - k.z) < 22) { const y = g.hasta; g.hasta = null; a.koltuk.arka = a.koltuk.arka.filter((q) => q !== y); y.arac = null; y.durumKodu = 'gorevde'; y.kok.visible = true; y.kok.rotation.set(0, 0, 0); y.agirYaralan(null, 'govde'); y.sicil.yara--; y.hastaneyeYatir(T.bosYatak(), rastgele(50, 90)); g.s.sicil.kurtarma++; c.hud.birlikSesi(g.s.ad, `${y.ad} hastanede, doktorlar aldı.`); g.bek = 3; } else if ((g.bek -= dt) <= 0) { g.bek = 5; this._git(g, k.x, k.z + 5, { hiz: 1 }); } } return; }
    const E = c.dalgalar.aktifDusmanlar, guvenli = (s) => !E.some((d) => d.canli && d.konum.distanceToSquared(s.konum) < 1600);
    const y = g.y ?? T.askerler.filter((s) => s.durumKodu === 'yarali' && guvenli(s) && !s._saran && !T.sedyeEkipleri.some((e) => e.yarali === s) && !this.L.some((q) => q !== g && q.y === s)).sort((p, q) => p.konum.distanceToSquared(a.p) - q.konum.distanceToSquared(a.p))[0]; if (!y) { this._gez(g, 'yol', dt, 0.5); return; }
    if (y.durumKodu !== 'yarali' || y._saran) { g.y = null; a.gorev = null; return; } const u = Math.hypot(a.p.x - y.konum.x, a.p.z - y.konum.z); if (g.y !== y) { g.y = y; this._git(g, y.konum.x, y.konum.z, { hiz: 1, yakin: 5 }); return; } if (u < 9 && Math.abs(a.v) < 1.2) { a.kum.gaz = 0; a.kum.el = true; if ((g.al = (g.al ?? 0) + dt) > 3) { g.al = 0; g.y = null; g.hasta = y; y.canli = true; y.can = 1; y.kok.rotation.set(0, 0, 0); this.F._otur(y, a, 'arka'); const k = this.D.tesisler.hastaneKapisi; this._git(g, k.x, k.z + 5, { hiz: 1 }); g.bek = 8; } } else if (!a.gorev && (g.bek -= dt) <= 0) { g.bek = 4; if (++g.dn > 4) { g.dn = 0; g.y = null; y._sarilamaz = 30; } else this._git(g, y.konum.x, y.konum.z, { hiz: 1, yakin: 5 }); g.dn ??= 0; }
  }
  _fuze(g, dt) {
    const Y = this.c.fuzeAraclari, a = g.a, f = Y.hal(a), m = this.baskin ? this._merkez() : null; if ((g.bek -= dt) > 0) return; g.bek = 2; if (f.is) return; if (g.hal === 'gorev') { if (f.u > 0) { g.hal = 'mevzi'; return; } const n = this.L.indexOf(g); this._git(g, -96 + (n % 3) * 12, 100 + (n % 2) * 6, { hiz: 0.6 }); g.hal = 'yol'; g.bek = 6; return; }
    if (g.hal === 'yol') { if (a.gorev) return; const e = Y.kur(a); if (!e) { g.hal = 'mevzi'; this.c.hud.birlikSesi(g.s.ad, 'Mevzideyim, kuruluyorum.'); } else if (++g.dn > 3) { g.dn = 0; g.hal = 'gorev'; } g.dn ??= 0; return; }
    if (f.kalan <= 0 && f.yedek <= 0 && f.u >= 1) { Y.kur(a); g.hal = 'ikmal'; const p = PARK_YERLERI[a.parkNo ?? 8]; g.p = p; this.c.hud.birlikSesi(g.s.ad, 'Füzem bitti, doldurmaya gidiyorum.'); return; } if (g.hal === 'ikmal') { if (f.u > 0) return; if (Math.hypot(a.p.x - g.p.x, a.p.z - g.p.z) > 14) { if (!a.gorev) this._git(g, g.p.x, g.p.z - 5, { hiz: 0.7 }); } else if (f.kalan > 0 && f.yedek > 0) g.hal = 'gorev'; return; }
    if (m && f.u >= 1 && f.kalan > 0 && a.T.fuze.k !== 'gokboru' && (g.at = (g.at ?? 0) - 2) <= 0) { let en = null, u = 2; const L = this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && !d.garnizon && d.konum.z < 2); for (const d of L) { let n = 0; for (const q of L) if (q.konum.distanceToSquared(d.konum) < 140) n++; if (n > u) { u = n; en = d; } } if (en && !Y.engel(a, en.konum.x, en.konum.z)) { Y.ates(a, en.konum.x, en.konum.z); g.at = 26; g.s.sicil.oldurme += Math.min(3, u >> 1); } }
  }
  guncelle(dt) {
    this.kipGuncelle(); if (this.c.modAdi !== 'cephe') return;
    for (const g of [...this.L]) {
      const { s, a } = g; if (!a.canli || a.yok || a.ters || s.durumKodu === 'sehit') { this.L.splice(this.L.indexOf(g), 1); continue; }
      if (g.hal === 'biniyor') { if (a.koltuk.surucu === s) { g.hal = 'gorev'; g.bek = 1.5; s.orduHiz = 1; } else if (!this.F.binecek.some((q) => q.s === s)) this.L.splice(this.L.indexOf(g), 1); else if (!s.canli) this.birak(s); continue; }
      if (a.koltuk.surucu !== s) { this.L.splice(this.L.indexOf(g), 1); continue; }
      if (this.F.binili === a) { if (a.m.kule && g.tur !== 'fuze' && this.F.rol !== 'yolcu') continue; g.bek = 8; g.elde = true; continue; } if (g.elde) { g.elde = false; g.y = null; }
      if (g.dur) { if (a.m.kule) this.c.zirhli._ates(a, dt, false); continue; }
      if (g.tur !== 'fuze' && this._hasarli(g, dt)) continue;
      if (g.tur === 'tank') { if (!this._savas(g, dt)) this._gez(g, 'tank', dt, 0.4); } else if (g.tur === 'cip') { if (!this._savas(g, dt)) this._gez(g, 'cip', dt, 0.6); } else if (g.tur === 'ikmal') this._ikmal(g, dt); else if (g.tur === 'yarali') this._yarali(g, dt); else if (g.tur === 'fuze') this._fuze(g, dt); else this._gez(g, 'tarla', dt, 0.6);
    }
    /* pilotlar: baskın kızışınca kendileri kalkar */
    if ((this._t -= dt) > 0) return; this._t = 4; for (const k of ['heli', 'jet']) { const s = this.pilot[k]; if (!s) continue; if (!s.canli || s.durumKodu !== 'gorevde') { if (s.durumKodu === 'sehit') this.pilot[k] = null; continue; } if (s.emir !== 'konumlan') { this.pilot[k] = null; continue; } const H = this.c.havaDestegi, uc = k === 'heli' ? H.helikopterDurum !== 'park' : !H.ucus.hazir; s.kok.visible = !uc; if (uc || !this.baskin || this.c.dalgalar.aktifDusmanlar.length < 5) continue; const m = this._merkez(); if (!m || m.z > 0) continue; const p = k === 'heli' ? H.helikopter.position : H.ucus.p; if (Math.hypot(s.konum.x - p.x, s.konum.z - p.z) > 16) continue; if (this.c.telsiz.olaylar.destek(k === 'heli' ? 'heli' : 'ucak', V(m.x, this.D.yukseklik(m.x, m.z), m.z)) === null) { s.sicil.oldurme += 2; this.c.hud.birlikSesi(s.ad, k === 'heli' ? 'Kalkıyorum, üstlerine gidiyorum!' : 'Pisti boşaltın, kalkıyorum!'); } }
  }

  /* ---------------- kayıt ---------------- */
  durumuVer() { const T = this.F.liste.filter((a) => !a.volk && a.canli); return { l: this.L.filter((g) => T.includes(g.a)).map((g) => [g.s.ad, T.indexOf(g.a), g.dur ? 1 : 0]), p: { heli: this.pilot.heli?.ad, jet: this.pilot.jet?.ad } }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; const b = this.c.birlik, T = this.F.liste.filter((a) => !a.volk && a.canli), bul = (ad) => b.askerler.find((s) => s.ad === ad && s.durumKodu === 'gorevde'); for (const [ad, i, dur] of k.l ?? []) { const s = bul(ad), a = T[i]; if (!s || !a || a.koltuk.surucu) continue; this.F._otur(s, a, 'surucu'); a.z = { hal: 'yol', t: 0, ates: 2, hb: 0, no: 0 }; this.L.push({ s, a, tur: turu(a), hal: 'gorev', i: 0, t: 0, bek: 3, dur: !!dur }); } for (const q of ['heli', 'jet']) { const s = k.p?.[q] && bul(k.p[q]); if (s) this.pilot[q] = s; } }
}
