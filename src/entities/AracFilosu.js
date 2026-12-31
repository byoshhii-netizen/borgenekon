/* ============================================================
   AracFilosu.js — ARAÇLARIN YÖNETİMİ

   Kim nerede oturuyor, kim sürüyor, nereye gidiyor?

     · Oyuncu binince sürer; yakındaki askerleri bindirir.
     · Direksiyonu askere bırakıp yan koltuğa geçer, haritadan
       yer gösterir; şoför oraya kendisi götürür.
     · Tankta ve cipte kule her iki koltuktan da kullanılır.
     · Karşı tarafın zırhlıları da aynı sürücüyü kullanır
       (bkz. modes/ZirhliOrdu.js).

   Takılma: şoför ilerleyemezse geri manevra yapar, olmazsa
   yolunu yeniden arar, yine olmazsa yolun açık yerine alınır.
   ============================================================ */
import { bosYer, kapasite, onuBosalt, oturanBirak, oturanPozu, yeri, yeriVar } from './Koltuklar.js';
import * as THREE from 'three';
import { Ezme } from './Ezme.js';
import { CamurSacma, LastikIzi, YAGIS } from './Camur.js';
import { HILE } from '../core/HileDurumu.js';
import { kistir, rastgele, isaretliRastgele, rastgeleSec, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { tusAdi } from '../core/Input.js';
import { Arac, aciFark } from './Arac.js';
import { AracYolu } from './AracYolu.js';
import { PARK_YERLERI } from '../world/AracParki.js';
import { STATIK } from '../world/Araclar.js';
import { ARACLAR } from './AracModel.js';
import { Garaj } from './Garaj.js';
import { SurucuElleri } from './Kokpit.js';
import { Kapilar } from './Kapilar.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, A = V(), B = V(), YUK = V(0, 1, 0);
const SOFOR = ['Tamam komutanım, sıkı tutunun.', 'Oraya mı? Beş dakikaya varmaz oradayız.', 'Anlaşıldı, yola çıktım.', 'Bildiğim yol komutanım, siz rahat olun.'], VARDIK = ['Geldik komutanım.', 'Burası. Motoru kapatmıyorum.', 'Vardık, inebilirsiniz.'], YOLYOK = ['Oraya araç girmez komutanım, başka yer gösterin.', 'Yol yok oraya, yakınına bırakayım mı?'];

export class AracFilosu {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.yol = new AracYolu(this.D); this.camur = { sacma: new CamurSacma(this.D), iz: new LastikIzi(this.D) }; this.ezme = new Ezme(this); this.eller = new SurucuElleri(this.D.motor.sahne); this.liste = []; this.mermiler = []; this.binecek = []; this.binili = null; this.rol = 'surucu'; this.kamTip = 'dis'; this.yerine = []; this.yakinlik = 1; this._geo = null;
    cephe.balistik.havaAraclari = ((e) => () => [...(e?.() ?? []), ...this.liste])(cephe.balistik.havaAraclari); this.kapilar = new Kapilar(this); this._panelKur(); this.garaj = new Garaj(this, this.D.aracParki?.garaj); if (this.D.aracParki?.garaj) this.garaj._kapiYaz(0); this.sifirla();
  }
  get olumsuz() { return HILE.aracSaglam || this.c.oyuncu.dokunulmaz; }
  get sinirsiz() { return HILE.aracSaglam || HILE.mermi; }
  sifirla() { this.kapilar.sifirla(); this.in(true); this.garaj.sifirla(); this._statikleriKoy(); for (const a of this.liste) a.kaldir(); this.liste.length = this.mermiler.length = this.binecek.length = this.yerine.length = 0; PARK_YERLERI.forEach((y, i) => this._parkaKoy(i)); this.D.yol = this.yol; this.D.araclar = this.liste; for (const p of this.parklar ?? []) p.sifirla(); }
  _parkaKoy(i) { const y = PARK_YERLERI[i], a = this.ekle(y.tip, { x: y.x, z: y.z, yaw: y.yaw, no: String(i + 11), renk: y.renk }); a.parkNo = i; return a; }
  ekle(tip, ek) { const a = new Arac(this, tip, ek); a.kum.el = true; this.liste.push(a); return a; }
  /* ---------------- yol kenarında duranlar ---------------- */
  /** Duran araç haritaya gömülüdür; binilince üçgenleri sökülür, yerine sürülen araç konur. */
  _statikAl(s, sessiz = false) {
    const T = ARACLAR[s.tip], c = Math.cos(s.yaw), n = Math.sin(s.yaw), b = { x: s.x, z: s.z, y: s.y - 0.05, g: T.g + 0.12, d: T.d + 0.3, c, s: n, aci: s.yaw }; s.kayit = this.yikim?._sok(b, 0.06, 0.1, T.h + 0.9) ?? []; s.kutu = this.D.carpisanlar.filter((k) => { if (k.pasif || !k.min) return false; const x = (k.mx ?? (k.min.x + k.max.x) / 2) - s.x, z = (k.mz ?? (k.min.z + k.max.z) / 2) - s.z, u = Math.max(k.max.x - k.min.x, k.max.z - k.min.z); return Math.hypot(x, z) < 1 && u > 1.4 && u < 9 && k.max.y > s.y + 0.6; }); for (const k of s.kutu) k.pasif = true; this.D.motor?.golge?.tazele?.(); if (this.D.motor?.golge) this.D.motor.golge.uzakKirli = true;
    const a = this.ekle(s.tip, { x: s.x, z: s.z, yaw: s.yaw, renk: s.renk, plaka: s.no, yuk: s.ek }); a.statik = s; s.arac = a; a.p.y = Math.max(a.p.y, s.y - 0.3); if (!sessiz && s.z > 170) { const k = (this.c.halk?.siviller ?? []).find((q) => q.kok?.visible && !q.esir && !q.siginiyor && Math.hypot(q.konum.x - s.x, q.konum.z - s.z) < 14); if (k) this.c.hud.altyazi(`${k.ad}: ${rastgeleSec(['Komutanım, sağlam getirin ha!', 'O benim araba... Neyse, al al, vatan sağ olsun.', 'Debriyajı sert, dikkat et!', 'Benzini az, uzağa gitme.'])}`, 2600); } return a;
  }
  _statikKoy(s) { if (!s.arac) return; this.yikim?._geriYaz(s.kayit); for (const k of s.kutu) k.pasif = undefined; s.arac = s.kayit = s.kutu = null; this.D.motor?.golge?.tazele?.(); if (this.D.motor?.golge) this.D.motor.golge.uzakKirli = true; }
  _statikleriKoy() { for (const s of STATIK.liste) this._statikKoy(s); }
  uzaklik(p) { const k = this.D.motor.kamera.position; return Math.hypot(p.x - k.x, p.z - k.z); }

  /* ---------------- binme, inme ---------------- */
  /** Ayaktaki oyuncunun yanındaki araç. */
  yakin(k) {
    let en = null, u = 1.9; const bak = (p, yaw, T) => { if (Math.abs(p.y - k.y) > 2.6) return 9; const dx = k.x - p.x, dz = k.z - p.z; if (dx * dx + dz * dz > 81) return 9; const s = Math.sin(yaw), c = Math.cos(yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - T.g / 2), Math.max(0, Math.abs(dx * s + dz * c) - T.d / 2)); };
    for (const a of this.liste) { if (!a.canli || a.ters || a.senaryo || a.volk && a.koltuk.surucu) continue; const m = bak(a.p, a.yaw, a.T); if (m < u) { u = m; en = a; } }
    for (const s of STATIK.liste) { if (s.arac || s.ezik) continue; const m = bak(s, s.yaw, ARACLAR[s.tip]); if (m < Math.min(u, 1.4)) { u = m; en = s; s.duran = true; s.ad = ARACLAR[s.tip].ad; s.koltuk = { surucu: null }; } } return en;
  }
  /** Kapıya gider, açar, oturur (Kapilar.js). Yol kapalıysa doğrudan oturur. */
  bin(a, rol = 'surucu') {
    if (this.kapilar.ben) return false; if (a?.duran && !a.arac && !this.binili && !this.c.pilot?.binili) a = this._statikAl(a); if (this.binili || this.c.pilot?.binili || !a?.canli) return false; if (this.c.oyuncu.oturma) this.c.oyuncu.kalk(); if (a.koltuk.surucu && a.koltuk.surucu !== 'oyuncu') rol = 'yolcu'; if (rol === 'yolcu') onuBosalt(this, a); if (!this.yol.kuruldu) this.yol.kur(); return this.kapilar.oyuncuBin(a, rol, () => this._binAnlik(a, rol)) || this._binAnlik(a, rol);
  }
  _binAnlik(a, rol = 'surucu') {
    if (this.binili || this.c.pilot?.binili || !a?.canli) { this.c.motor.silahGizle = this.c.silahGizliMi(); return false; } const o = this.c.oyuncu; if (a.koltuk.surucu && a.koltuk.surucu !== 'oyuncu') rol = 'yolcu'; if (rol === 'yolcu') onuBosalt(this, a); this.binili = a; this.rol = rol; if (a.volk && rol === 'surucu') this._ganimet(a); this._yon ??= V(0, 0, -1); a.koltuk[rol] = 'oyuncu'; o.arac = this; o.yatiyor = o.egilmekIstiyor = o.kosuyor = false; o.egilmeOrani = o.yatmaOrani = o.yanEgim = 0; o.hiz.set(0, 0, 0); a.durus = 0; a.kum.el = false;
    o.bakis.yaw = a.yaw + PI; o.bakis.pitch = -0.12; this._kam = null; this._bosta = 9; this.c.motor.silahGizle = true; ses.arayuz('sec'); if (!this.yol.kuruldu) this.yol.kur(); this._panel.classList.add('acik'); document.body.classList.add('aracta'); this._ipucu = 14; this._panelYaz(true); /* elinde yanan sigarayla bindi */ if (this.c.tecizhat?.aktif?.sigaraDurum?.dalVar && a.T.tur !== 'tank') this.sigaraBasla(this.c.tecizhat.aktifYuva); return true;
  }
  /** Sahipsiz yakalanan düşman aracı artık bizimdir. */
  _ganimet(a) { const u = a.ulke; for (const p of this.parklar ?? []) p.birak(a); a.volk = false; a.ganimet = true; a.z = null; a.sevk = null; a.ad = a.T.volkAd ?? a.ad; if (a.mermi > 30) a.mermi = 30; this.olaylar?.ganimet?.(a, u); }
  /** Boş taraf: sol, sağ, arka, ön. Devrilmiş araçta ölçü gövdenin ortasından alınır. */
  _cikisYeri(a, ek = 0) {
    let en = null, eu = 1e9; const T = a.T, g = (a.ters ? Math.max(T.g, T.h) : T.g) / 2 + 0.8 + ek, d = T.d / 2 + 1 + ek, m = a.ters ? a.dunya(0, T.h * 0.4, 0, V()) : null, s = Math.sin(a.yaw), c = Math.cos(a.yaw), y0 = m ? this.D.arazi.yukseklik(m.x, m.z) : a.p.y;
    for (const [x, z] of [[g, 0.3], [-g, 0.3], [0, -d], [g, -T.d * 0.3], [0, d]]) { const n = m ? V(m.x + c * x + s * z, y0, m.z - s * x + c * z) : a.dunya(x, 0, z, V()); n.y = this.D.zemin(n.x, y0 + 1.2, n.z); const q = n.clone(); this.D.carpismaCoz(q, 0.42, 1.75, 0); const u = q.distanceTo(n) * 4 + Math.abs(q.y - y0); if (u < eu) { eu = u; en = q; } if (u < 0.3) break; } return en;
  }
  /** Araç ters döndü (Arac.devril). İçindekiler çıkar; araç orada öyle kalır. */
  devrildi(a) {
    ses.isabet?.('metal', a.p); if (a.volk) { a.koltuk.surucu = null; a.koltuk.arka.length = 0; this._sayildi(a); setTimeout(() => { if (a.canli && !a.yok) a.patla(); }, 7000); return; }
    if (a.koltuk.surucu !== 'oyuncu') this.indir(a, true); else this.indir(a); if (a.parkNo !== undefined) { /* parka yenisi gelir */ this.yerine.push({ no: a.parkNo, t: 70 }); a.parkNo = undefined; }
    if (this.binili === a) { this.sigaraBitir(); this.eller.kapat(); if (a.T.tur !== 'tank') { this.kamTip = 'ic'; const o = this.c.oyuncu; o.bakis.yaw = a.yaw + PI; o.bakis.pitch = -0.1; } this.c.oyuncu.sarsintiEkle(1.2); this.c.hud.altyazi('Araç devrildi.', 1800); this._panelYaz(true); }
  }
  /** F: devrilmiş araçtan sürünerek çıkar. */
  surunerekCik() { const a = this.binili; if (!a?.ters || this.c.surunme.etkin) return; const yer = this._cikisYeri(a, 1.5) ?? a.p.clone(); this.c.surunme.basla(a, yer); this.in(true); this.c.motor.silahGizle = true; }
  in(zorla = false) {
    const a = this.binili; if (!a) return true; if (a.ters && !zorla) { this.surunerekCik(); return true; } if (!zorla && Math.abs(a.v) > 5) { a.kum.el = true; this.c.hud.altyazi('Önce yavaşla.', 1200); return false; }
    this.sigaraBitir(); this.eller.kapat(); const o = this.c.oyuncu; a.koltuk[this.rol] = null; this.binili = null; o.arac = null; this.kamTip = this.kamTip === 'durbun' ? 'dis' : this.kamTip; if (a.m.kule) a.m.kule.visible = true; document.body.classList.remove('arac-durbun'); if (a.m.kokpit) { a.m.kokpit.visible = false; a.m.govde.visible = true; } if (!a.koltuk.surucu) { a.kum.gaz = a.kum.don = 0; a.kum.el = true; a.gorev = null; a.hedefYaw = null; }
    const en = this._cikisYeri(a);
    o.konum.copy(en); o.hiz.set(0, 0, 0); if (zorla) o.bakis.pitch = 0; this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); this._panel.classList.remove('acik'); this._namluIsa.classList.remove('acik'); this._nisan.classList.remove('acik'); document.body.classList.remove('aracta', 'arac-durbun'); this.c._etkilesimEylem = null; if (!zorla && !this.kapilar.oyuncuIn(a, this.rol)) o.bakis.pitch = 0; return true;
  }

  /* ---------------- askerler ---------------- */
  bos(a) { return kapasite(a) - (a.koltuk.yolcu && kapasite(a) < a.T.kap + 1 && a.T.yolcu ? 1 : 0) - a.koltuk.arka.length - this.binecek.filter((q) => q.a === a).length; }
  /** Yakındaki askerleri çağırır. */
  bindir(a, n = 99) {
    const m = Math.min(n, this.bos(a)), L = (this.c.birlik?.askerler ?? []).filter((s) => s.canli && s.durumKodu === 'gorevde' && !s._selamAktif && !this.binecek.some((q) => q.s === s) && s.konum.distanceTo(a.p) < 55).sort((x, y) => x.konum.distanceToSquared(a.p) - y.konum.distanceToSquared(a.p)).slice(0, m);
    L.forEach((s, i) => this._cagir(s, a, i, 'arka', L.length > 1 && i < L.length - 1)); if (L.length) this.c.hud.altyazi(rastgeleSec(['Atlayın, gidiyoruz!', 'Araca, çabuk!', 'Hadi binin!']), 1500); else this.c.hud.altyazi(m <= 0 ? 'Araç dolu.' : 'Yakında asker yok.', 1600); return L.length;
  }
  _cagir(s, a, i = 0, rol = 'arka', kalabalik = false) { const n = a.dunya((i % 2 ? 1 : -1) * (a.T.g / 2 + 0.9), 0, -a.T.d * 0.3 - (i >> 2) * 0.7, V()); n.y = this.D.yukseklik(n.x, n.z); this.c.birlik.emirVer(s, 'konumlan', n); this.binecek.push({ s, a, rol, t: 0, no: rol === 'arka' ? bosYer(this, a, s, kalabalik) : -1 }); }
  _otur(s, a, rol, no = -1) { const ayakta = s.durumKodu === 'gorevde' && !s.arac; if (rol === 'surucu' && a.koltuk.surucu) rol = 'arka'; if (rol === 'arka') { if (a.koltuk.arka.length >= a.T.kap) return false; const on = no >= 0 && !(a.koltuk.yolcu && bosYer(this, a, s, true) < 0) && !a.koltuk.arka.some((q) => q !== s && q.aracNo === no) && !(a.koltuk.yolcu && yeri(a, { aracRol: 'arka', aracNo: no })?.tur === 'on'); if (!on) no = bosYer(this, a, s); if (no < 0) return false; s.aracNo = no; } if (rol === 'surucu') { a.koltuk.surucu = s; s.aracNo = -1; } else a.koltuk.arka.push(s); s.arac = a; s.aracRol = rol; s.durumKodu = 'aracta'; s.hedefDusman = null; s.orduG = null; s.hiz?.set(0, 0, 0); if (s.govde) s.govde.position.x = s.govde.position.z = 0; s.emir = null; if (!ayakta || !this.kapilar.bin(s, a, rol)) if (this.uzaklik(a.p) < 50) ses.isabet?.('metal', a.p); return true; }
  _kalk(s, a, i = 0, tut = true, yer = null) {
    oturanBirak(s); s.arac = null; s.durumKodu = 'gorevde'; s.kok.visible = true; s.kok.rotation.set(0, s.yaw, 0); if (s.govde) { s.govde.position.y = 0; s.govde.rotation.set(0, 0, 0); } const yan = i % 2 ? 1 : -1, n = a.dunya(yan * (a.T.g / 2 + 1 + (i >> 2) * 0.9), 0, -a.T.d * 0.1 - (i % 4 >> 1) * 1.4 - (i >> 3) * 1.2, V()), q = yer ?? this.D.yolAgi.acikYer?.(n.x, n.z, 6, true) ?? n; s.konum.set(q.x, this.D.yukseklik(q.x, q.z), q.z); s.kok.position.copy(s.konum); s._takiliSure = 0;
    if (tut) { const h = n.clone().addScaledVector(A.set(Math.sin(a.yaw), 0, Math.cos(a.yaw)), 3 + (i >> 1) * 1.5).add(B.set(Math.cos(a.yaw) * yan * (2 + (i >> 1) * 1.6), 0, -Math.sin(a.yaw) * yan * (2 + (i >> 1) * 1.6))), z = this.D.yolAgi.acikYer?.(h.x, h.z, 6, true) ?? h; this.c.birlik.emirVer(s, 'konumlan', V(z.x, this.D.yukseklik(z.x, z.z), z.z), a.yaw); }
  }
  /** Kapıdan inenin bastığı yer; duvara denk gelirse yol ağındaki en yakın açık yer. */
  _bas(s) { const q = s.konum.clone(); this.D.carpismaCoz(q, 0.35, 1.7, 0); return q.distanceTo(s.konum) < 0.7 ? q : null; }
  indir(a, hepsi = false) { const L = a.koltuk.arka.splice(0).sort((x, y) => ((yeri(a, y)?.y[2] ?? 0) - (yeri(a, x)?.y[2] ?? 0)) * (a.T.arka ? -1 : 1)); this.binecek = this.binecek.filter((q) => q.a !== a); if (hepsi && a.koltuk.surucu && a.koltuk.surucu !== 'oyuncu') { L.push(a.koltuk.surucu); a.koltuk.surucu = null; a.gorev = null; a.kum.gaz = 0; a.kum.el = true; } L.forEach((s, i) => { if (s === 'npc') return; const sur = s.aracRol === 'surucu', kapidan = a.T.arka ? 0.42 * i : 0.9 * (i >> 1) + (i % 2) * 0.25; const g = s.gecis; if (g) { s.gecis = null; g.bitti = true; this.kapilar.G.splice(this.kapilar.G.indexOf(g), 1); if (g.tur === 'bin' && g.hal === 'yuru') return this._kalk(s, a, i, true, g.p); } if (!this.kapilar.in(s, a, sur ? 'surucu' : 'arka', s.aracNo ?? i, sur ? 0.15 : 0.2 + kapidan, (zor) => this._kalk(s, a, i, true, zor ? null : this._bas(s)))) this._kalk(s, a, i); }); if (L.length && this.binili === a) this.c.hud.altyazi(rastgeleSec(['İnin, dağılın!', 'Araçtan! Yayılın!']), 1500); return L.length; }
  /** Direksiyonu askere bırakır ya da geri alır. */
  sofor(a) {
    if (this.c.online?.acik) { this.c.online.yerDegis(); return true; } /* çevrimiçinde yeri sunucu verir */
    { const kl = this.c.kuvvet?.aracTuru(a); if (kl && this.c.kuvvet.yok(kl)) return; }
    if (this.rol === 'yolcu') { const s = a.koltuk.surucu; if (s && s !== 'npc') { a.koltuk.surucu = null; s.arac = null; a.koltuk.yolcu = null; if (!this._otur(s, a, 'arka')) this._kalk(s, a, 1); } a.gorev = null; a.koltuk.yolcu = null; a.koltuk.surucu = 'oyuncu'; this.rol = 'surucu'; a.kum.gaz = a.kum.don = 0; ses.arayuz('sec'); this._panelYaz(true); return true; }
    /* öndeki er varsa direksiyona o geçer */ const oi = a.koltuk.arka.findIndex((q) => yeri(a, q)?.tur === 'on'); let s = a.koltuk.arka.splice(oi < 0 ? 0 : oi, 1)[0]; if (!s) { const y = (this.c.birlik?.askerler ?? []).filter((q) => q.canli && q.durumKodu === 'gorevde' && q.konum.distanceTo(a.p) < 55).sort((x, z) => x.konum.distanceToSquared(a.p) - z.konum.distanceToSquared(a.p))[0]; if (!y) { this.c.hud.altyazi('Yakında şoför olacak asker yok.', 1800); return false; } if (y.konum.distanceTo(a.p) > 7) { this._cagir(y, a, 0, 'surucu'); this.c.hud.altyazi(`${y.ad}, gel sen sür!`, 1600); return true; } s = y; }
    this._soforOtur(s, a); return true;
  }
  _soforOtur(s, a) { const bende = this.binili === a && this.rol === 'surucu'; if (bende) { a.koltuk.surucu = null; a.koltuk.yolcu = 'oyuncu'; this.rol = 'yolcu'; onuBosalt(this, a); } s.arac = null; this._otur(s, a, 'surucu'); a.kum.gaz = a.kum.don = 0; if (bende) { this.c.hud.birlikSesi(s.ad, 'Direksiyon bende. Haritadan yeri gösterin komutanım.'); this._panelYaz(true); } }
  /** Asker araçtayken yeri ve duruşu. */
  yolcuGuncelle(s, dt) {
    if (s.gecis && this.kapilar.kare(s, dt)) return;
    const a = s.arac, T = a?.T; if (!a || a.yok) { s.durumKodu = 'gorevde'; s.arac = null; return; } const o = yeri(a, s), u = this.uzaklik(a.p), gor = !!o && a.nesne.visible && u < 140 && !(a.T.kapali && !a.m.disIc && o.tur !== 'kasa' && this.binili !== a); if (!o) s.konum.copy(a.p); s.kok.visible = gor; if (!gor) { if (o) a.dunya(o.y[0], o.y[1], o.y[2], s.konum); return; }
    s.hiz.set(0, 0, 0); for (const n of ['dostIsareti', 'isimEtiketi', 'canBariGrup']) if (s[n]) s[n].visible = false; s._ayrintiSec?.(this.D.motor.kamera.position.distanceToSquared(s.konum)); oturanPozu(this, a, s, o, dt);
  }

  /* ---------------- sürücü aklı ---------------- */
  git(a, x, z, { hiz = 1, bitti = null, yakin = 4.5 } = {}) { a.gorev = { x, z, hiz, bitti, yakin, yol: null, i: 0, t: 0, takil: 0, geri: 0, deneme: 0 }; a.kum.el = false; a.durus = 0; this._yolIste(a); return a.gorev; }
  _yolIste(a) { const g = a.gorev; if (g.is) this.yol.iptal(g.is); g.is = this.yol.ara(a.p.x, a.p.z, g.x, g.z, (y) => { g.is = null; if (a.gorev !== g) return; if (!y) { g.yolYok = true; a.gorev = null; a.kum.gaz = 0; a.kum.el = true; if (this.binili === a) this.c.hud.birlikSesi(a.koltuk.surucu?.ad ?? 'Şoför', rastgeleSec(YOLYOK)); g.bitti?.(false); return; } g.yol = y; g.i = 0; }, this.liste.filter((b) => b !== a && !b.yok && Math.abs(b.v) < 0.4 && !b.gorev && Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) < 90)); }
  _surAI(a, dt) {
    const g = a.gorev, k = a.kum; if (!g) { k.gaz = k.don = 0; k.el = true; return; } if (!g.yol) { k.gaz = k.don = 0; k.el = Math.abs(a.v) < 1; return; } g.t += dt; const Y = g.yol, tank = a.T.tur === 'tank', bak = 5.5 + Math.abs(a.v) * 0.55;
    while (g.i < Y.length - 1 && Math.hypot(Y[g.i].x - a.p.x, Y[g.i].z - a.p.z) < bak) g.i++; const n = Y[g.i], son = Math.hypot(Y.at(-1).x - a.p.x, Y.at(-1).z - a.p.z);
    if (g.i >= Y.length - 1 && son < g.yakin + Math.abs(a.v) * 0.25) { k.gaz = k.don = 0; k.el = true; if (Math.abs(a.v) < 0.6) { a.gorev = null; g.bitti?.(true); if (this.binili === a) this.c.hud.birlikSesi(a.koltuk.surucu?.ad ?? 'Şoför', rastgeleSec(VARDIK)); } return; }
    const f = aciFark(Math.atan2(n.x - a.p.x, n.z - a.p.z), a.yaw); k.el = false;
    if (g.geri > 0) { g.geri -= dt; k.gaz = -0.8; k.don = tank ? Math.sign(f) : -Math.sign(f || 1); if (g.geri <= 0) g.takil = 0; return; }
    if (!tank && Math.abs(f) > 2.2 && son > 8) { g.geri = 1.5; return; } k.don = kistir(f * (tank ? 2.4 : 1.7), -1, 1);
    let gaz = Math.max(tank && Math.abs(f) > 0.9 ? 0 : 0.28, 1 - Math.abs(f) * 1.0) * g.hiz; gaz = Math.min(gaz, 0.25 + son / 26);
    /* ilerideki viraj: fren yolunun ucundaki yön şimdikinden ne kadar ayrılıyor? */ { let q = g.i, u = Math.hypot(n.x - a.p.x, n.z - a.p.z), once = n; const menzil = 8 + a.v * a.v * 0.085 + a.v * 0.5; let en = Math.abs(f) * 0.7; while (q < Y.length - 1 && u < menzil) { const w = Y[++q], d = Math.hypot(w.x - once.x, w.z - once.z); if (d > 0.5) { u += d; en = Math.max(en, Math.abs(aciFark(Math.atan2(w.x - once.x, w.z - once.z), a.yaw))); once = w; } } const hedef = (tank ? 9 : 6.5) + Math.max(0, 1 - en / 1.15) * a.T.hiz; if (a.v > hedef + 1) gaz = Math.min(gaz, -0.6); else if (a.v > hedef) gaz = Math.min(gaz, 0); }
    /* önünü kesen araç: bekle, uzun sürerse yanından dolan */ let onde = false; const s = Math.sin(a.yaw), c = Math.cos(a.yaw); for (const b of this.liste) { if (b === a || b.yok) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, il = dx * s + dz * c, ya = dx * c - dz * s; if (il > 0 && il < a.T.d * 0.5 + b.T.d * 0.5 + 3 + a.v * 0.5 && Math.abs(ya) < (a.T.g + b.T.g) / 2 + 0.3) { onde = true; k.don = kistir(k.don + (ya > 0 ? -0.55 : 0.55), -1, 1); } }
    /* yaya: önce durur, uzun sürerse kornayla yavaşça açar */ if (son > 3 && this.c.canlar?.onundeInsan(a)) { g.yaya = (g.yaya ?? 0) + dt; if (g.yaya < 6) gaz = a.v > 1 ? -0.8 : Math.min(gaz, g.yaya > 3.5 ? 0.12 : 0); else if (g.yaya > 9) g.yaya = 0; } else if (g.yaya) g.yaya = Math.max(0, g.yaya - dt);
    if (onde) { g.bekle = (g.bekle ?? 0) + dt; if (g.bekle < 3.5) gaz = Math.min(gaz, 0.12); else if (g.bekle > 9) { g.bekle = 0; g.geri = 1.6; } } else g.bekle = 0; k.gaz = gaz; if (tank && Math.abs(f) > 1.1) k.gaz = 0;
    /* takılma */ const u = Math.hypot(a.p.x - (g.px ?? 1e9), a.p.z - (g.pz ?? 1e9)); if (u > 1.4 || (tank && Math.abs(f) > 1.1 && Math.abs(a.donus) > 0.3)) { g.px = a.p.x; g.pz = a.p.z; g.takil = 0; } else if ((g.takil += dt) > 2.6 && !(onde && g.bekle < 3.5)) { g.takil = 0; g.deneme++; if (g.deneme % 3 === 0) this._yolIste(a); if (g.deneme >= 5) { /* yolun açık yerine al */ g.deneme = 0; const q = Y[Math.min(Y.length - 1, g.i + 1)]; if (!this.liste.some((b) => b !== a && !b.yok && Math.hypot(b.p.x - q.x, b.p.z - q.z) < 7)) { a.p.x = q.x; a.p.z = q.z; const w = Y[Math.min(Y.length - 1, g.i + 3)]; a.yaw = a.dorseYaw = Math.atan2(w.x - q.x, w.z - q.z); a.v = 0; a._zemin(1, true); } } else g.geri = 1.3 + Math.random() * 0.8; }
  }

  /* ---------------- ateş ---------------- */
  topAt(a, p, yon) { const n = V(0, 0, 0).copy(yon); n.x += isaretliRastgele(0.0018); n.y += isaretliRastgele(0.0012); this.mermiler.push({ p: p.clone(), v: n.normalize().multiplyScalar(235), a, t: 0 }); this.c.patlama.namlu(p, yon, 1.5); this.c.havaDestegi.patlamaIsigi.position.copy(p); this.c.havaDestegi.patlamaIsigi.intensity = 170; ses.top(p); for (let i = 0; i < 5; i++) { const q = i * 1.257; this.c.patlama.toz(a.p.x + Math.cos(q) * 2.6 + yon.x * 4, a.p.y + 0.1, a.p.z + Math.sin(q) * 2.6 + yon.z * 4, 2.6, 'toprak', { sure: 1.5, hx: Math.cos(q) * 3, hz: Math.sin(q) * 3, hy: 0.4, t: 0.5 }); } if (this.binili === a) this.c.oyuncu.sarsintiEkle(0.9); else { const u = this.uzaklik(p); if (u < 70) this.c.oyuncu.sarsintiEkle(0.7 * (1 - u / 70)); } }
  mgAt(a) {
    const c = this.c, G = a.T.mg, HS = G?.hasar ?? 34, MZ = G?.menzil ?? 420, tank = a.T.tur === 'tank', p = a.agiz(), y = a.namluYon(); if (tank) p.addScaledVector(y, -3.6).add(A.set(Math.cos(a.yaw + a.kuleYaw) * -0.28, 0.02, Math.sin(a.yaw + a.kuleYaw) * 0.28)); y.x += isaretliRastgele(G?.sap ?? 0.011); y.y += isaretliRastgele(G?.sap ?? 0.009); y.z += isaretliRastgele(G?.sap ?? 0.011); y.normalize(); ses.atis(G?.ses ?? 'makineli', p); c.balistik.parcacikEkle({ konum: p, hiz: y.clone().multiplyScalar(3), renk: this._alev ??= new THREE.Color(0xffc070), boyut: 0.34, sure: 0.05, yercekimi: 0, surukleme: 1 });
    if (!a.volk) { const v = this._isin(p, y, MZ, a); if (v?.arac) { const once = v.arac.canli; v.arac.hasarAl(HS, G ? 'agir' : 'mermi'); if (G && once && !v.arac.canli && v.arac.volk) this._sayildi(v.arac, a); c.balistik.isabetEfekti(v.nokta, y.clone().negate(), 'metal'); c.balistik.izEkle(p, v.nokta); return; } const r = c.balistik.atesEt(p, y, { menzil: MZ, dusmanlar: c.dalgalar.dusmanlar }); if (r?.hava && this.liste.includes(r.hava)) return; if (this.binili !== a) { /* makineliyi asker kullanıyor: isabet onun, oyuncunun değil */ c.balistik.izEkle(p, r ? r.nokta : B.copy(p).addScaledVector(y, 300).clone()); if (!r) return; const d = r.dusman; if (d && !r.canli && d.hasarAl) { c.balistik.kanEfekti(r.nokta, y); if (d.hasarAl(HS, r.bolge ?? 'govde', y.clone(), 'm416')?.oldurdu) c.dalgalar.oldurmeKaydet(d); } else if (r.tur === 'dunya') c.balistik.isabetEfekti(r.nokta, r.normal, r.yuzey); return; } c._atesSonucu({ silah: { tanim: { hasar: HS, ses: 'tufek', sinif: 'makineli', bolge: null }, anahtar: 'makineli' }, yon: y, vurus: r, baslangic: p, namluDunya: p }); return; }
    /* karşı tarafın makinelisi: isabet ihtimalle */ const h = a.mgHedef; const son = p.clone().addScaledVector(y, 90); c.balistik.izEkle(p, h ? h.p.clone().add(A.set(isaretliRastgele(1.4), isaretliRastgele(0.8), isaretliRastgele(1.4))) : son); if (!h || Math.random() > kistir(0.16 - h.u * 0.0008, 0.03, 0.16)) return; const z = ayarlar.zorluk.dusmanHasar; if (h.o) { if (!HILE.kor) h.o.hasarAl((G?.npc ?? 9) * z, a.p.clone(), 'mermi'); } else h.s?._vuran?.((G?.npc ?? 9) * 1.2 * z, a.p, 'mermi');
  }
  /** Işın: araç gövdeleri (kutu), sonra dünya. */
  _isin(p, y, menzil, ben = null) { let en = null; for (const a of this.liste) for (const K of this._kutular(a)) { if (a === ben || a.yok) continue; const dx = p.x - K.x, dz = p.z - K.z, dy = p.y - a.p.y, s = Math.sin(K.yaw), c = Math.cos(K.yaw), O = [dx * c - dz * s, dy, dx * s + dz * c], Y = [y.x * c - y.z * s, y.y, y.x * s + y.z * c], mn = [-K.g, K.y0, -K.d], mx = [K.g, K.y1, K.d]; let t0 = 0, t1 = menzil; for (let i = 0; i < 3; i++) { const iv = 1 / (Y[i] || 1e-9); let q = (mn[i] - O[i]) * iv, r = (mx[i] - O[i]) * iv; if (q > r) [q, r] = [r, q]; t0 = Math.max(t0, q); t1 = Math.min(t1, r); } if (t0 <= t1 && (!en || t0 < en.u)) en = { u: t0, arac: a, nokta: p.clone().addScaledVector(y, t0) }; } if (en) { const b = this.c.balistik, r = b.isin; r.set(p, y); r.far = en.u; if (r.intersectObjects(this.D.isinHedefleri, false).length) return null; } return en; }
  /** Aracın katı kutuları: gövde, varsa kule ve dorse. */
  _kutular(a) { const L = a._ktu ??= [{ y0: 0.25 }], T = a.T, b = L[0], tank = T.tur === 'tank'; b.x = a.p.x; b.z = a.p.z; b.yaw = a.yaw; b.g = T.g / 2; b.d = T.d / 2; b.y1 = tank ? 1.55 : T.dorsede ? T.h : T.arka && !tank ? T.h * 0.62 : T.h * 0.94; if (tank) { const k = L[1] ??= { y0: 1.4, y1: 2.5, g: 1.45, d: 1.9 }; k.x = a.p.x; k.z = a.p.z; k.yaw = a.yaw + a.kuleYaw; } else if (T.arka && !T.dorsede) { /* kabin */ const k = L[1] ??= { y0: T.h * 0.5, y1: T.h * 0.97, g: T.g / 2 - 0.05, d: T.d * 0.17 }; k.x = a.p.x + Math.sin(a.yaw) * T.d * 0.2; k.z = a.p.z + Math.cos(a.yaw) * T.d * 0.2; k.yaw = a.yaw; } if (a.m.dorse) { const q = a.dorseYer(), k = L[1] ??= { y0: 0.9, y1: 2.6 }; k.x = q.x; k.z = q.z; k.yaw = q.yaw; k.g = q.g; k.d = q.d; } return L; }
  /** İki nokta arasında araç gövdesi var mı? Ucun içinde olduğu araç (binen, hedef) sayılmaz. */
  arada(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, u2 = dx * dx + dz * dz; for (const q of this.liste) { if (q.yok || q.nesne.visible === false) continue; const R = q.T.d / 2 + (q.m.dorse ? 12 : 1), t = u2 > 1e-6 ? Math.max(0, Math.min(1, ((q.p.x - a.x) * dx + (q.p.z - a.z) * dz) / u2)) : 0, ex = a.x + dx * t - q.p.x, ez = a.z + dz * t - q.p.z; if (ex * ex + ez * ez > R * R) continue; const K = this._kutular(q); let ic = false, kes = false;
      for (const k of K) { const s = Math.sin(k.yaw), c = Math.cos(k.yaw), P = (p) => { const x = p.x - k.x, z = p.z - k.z; return [x * c - z * s, p.y - q.p.y, x * s + z * c]; }, A0 = P(a), B0 = P(b), yk = (p) => Math.abs(p[0]) < k.g + 0.5 && Math.abs(p[2]) < k.d + 0.5 && p[1] > k.y0 - 0.6 && p[1] < k.y1 + 1.2; if (yk(A0) || yk(B0)) { ic = true; break; } let t0 = 0, t1 = 1; const mn = [-k.g, k.y0, -k.d], mx = [k.g, k.y1, k.d]; for (let i = 0; i < 3; i++) { const y = B0[i] - A0[i]; if (Math.abs(y) < 1e-7) { if (A0[i] < mn[i] || A0[i] > mx[i]) { t0 = 2; break; } continue; } let g = (mn[i] - A0[i]) / y, h = (mx[i] - A0[i]) / y; if (g > h) [g, h] = [h, g]; t0 = Math.max(t0, g); t1 = Math.min(t1, h); } if (t0 <= t1) kes = true; }
      if (kes && !ic) return true; } return false;
  }
  _mermiler(dt) {
    for (let i = this.mermiler.length - 1; i >= 0; i--) {
      const m = this.mermiler[i], u = m.v.length() * dt, y = A.copy(m.v).normalize().clone(); m.t += dt; let v = this._isin(m.p, y, u + 0.4, m.a); if (!v) { const r = this.c.balistik.isin; r.set(m.p, y); r.far = u + 0.4; const h = r.intersectObjects(this.D.isinHedefleri, false)[0]; if (h) v = { nokta: h.point.clone(), u: h.distance }; }
      if (!v) { const L = m.a.volk ? [...(this.c.birlik?.askerler ?? []).filter((s) => s.canli && s.durumKodu === 'gorevde'), this.c.oyuncu] : this.c.dalgalar.aktifDusmanlar; for (const d of L) { const e = B.copy(d.konum).setY(d.konum.y + 1).sub(m.p), t = e.dot(y); if (t > 0 && t < u && e.addScaledVector(y, -t).lengthSq() < 0.6 && !(d === this.c.oyuncu && this.binili)) { v = { nokta: m.p.clone().addScaledVector(y, t) }; break; } } }
      if (!v) { const h = this.c.maresal, L = m.a.volk ? [] : h.havaAraclari; for (const j of L) if (j.havada && j.canli && j.p.distanceTo(m.p) < 6) { v = { nokta: m.p.clone(), jet: j }; break; } }
      m.v.y -= 2.2 * dt; if (!v) { m.p.addScaledVector(y, u); if (m.t > 4 || m.p.y < -30) this.mermiler.splice(i, 1); else this._mermiCiz(m); continue; }
      this.mermiler.splice(i, 1); m.n && (m.n.visible = false); this._vurus(m, v);
    }
    for (let i = this.mermiler.length; i < (this._mN?.length ?? 0); i++) this._mN[i].visible = false;
  }
  _mermiCiz(m) { this._mN ??= Array.from({ length: 6 }, () => { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 5, 6).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5, 1.8), transparent: true, opacity: 0.9, depthWrite: false })); q.raycast = () => {}; q.visible = false; q.frustumCulled = false; this.D.kok.add(q); return q; }); const n = this._mN[this.mermiler.indexOf(m)]; if (!n) return; n.visible = true; n.position.copy(m.p); n.lookAt(B.copy(m.p).add(m.v)); }
  _vurus(m, v) {
    if (this.binili === m.a) this.c._benAttim = this.c.zaman; const c = this.c, p = v.nokta, R = 6.4; if (v.jet) { v.jet.hasarAl(900); c.havaDestegi._patlamaEfekti(p, 6, { hava: true }); return; } if (v.arac) { const once = v.arac.canli; v.arac.hasarAl(v.arac.T.tur === 'tank' ? (m.a.volk ? 300 : 520) : 900, 'top'); if (once && !v.arac.canli && !m.a.volk) this._sayildi(v.arac, m.a); }
    if (m.a.volk) { c.maresal.patla(p, R, 74); this.yikim?.vur(p, 330); return; } c.havaDestegi._patlamaEfekti(p, R, { zemin: v.arac ? 'metal' : 'toprak' }); c._patlama(p); this.yikim?.vur(p, 560); if (p.z < -920) c.maresal.vurus(p, R, 240); const o = this.binili === m.a, L = c.dalgalar.alanHasari(p, R, 260, {}); let olen = 0; for (const q of L) if (q.sonuc?.oldurdu) { olen++; if (o) c._dusmanOldu(q.dusman, 'tank topu', false); else c.dalgalar.oldurmeKaydet(q.dusman); } if (o && (L.length || v.arac)) c.hud.isabetIsareti(olen > 0 || (v.arac && !v.arac.canli), false);
    for (const s of c.birlik?.askerler ?? []) if (s.canli && s.durumKodu === 'gorevde' && !s.siginakIzni) { const u = s.konum.distanceTo(p); if (u < R * 0.6) s._vuran?.(70 * (1 - u / R), p, 'patlama'); } const u = c.oyuncu.konum.distanceTo(p); if (u < 55) c.oyuncu.sarsintiEkle(kistir(1.1 - u / 50, 0.05, 1)); if (u < R && !this.binili) c.oyuncu.hasarAl(80 * (1 - u / R), p.clone(), 'patlama');
  }
  /** Her patlama buradan da geçer (füze, bomba, roket, havan). */
  alan(p, R, o = {}) { for (const a of this.liste) { if (!a.canli || a === o.haric) continue; const u = Math.max(0, a.p.distanceTo(p) - 1.6); if (u > R * 1.15) continue; const once = a.canli; a.hasarAl(R * 24 * (1 - u / (R * 1.3)) * (a.T.tur === 'tank' ? 0.6 : 1), 'patlama'); if (once && !a.canli && a.volk) this._sayildi(a, null); } if (!o.yikma) this.yikim?.alan(p, R); }
  /** Ödül yalnız düşman aracına yazılır: kendi kamyonumuzu, ele geçirdiğimizi vurmak para getirmez. */
  _sayildi(a) { if (a.sayildi) return; a.sayildi = true; if (a.volk && !this.c.online?.acik) this.zirhliVuruldu?.(a); }
  _kendimiz(a) { const c = this.c; if (a.volk || c.online?.acik || !(c.zaman - (c._benAttim ?? -99) < 5) || this._kn > c.zaman) return; this._kn = c.zaman + 3; c.hud.bildirim('KENDİ ARACIMIZDI', `${a.ad ?? a.T.ad} gitti, bunun ödülü yok`, 'uyari', 3600, 'kendiarac'); }
  yokOldu(a, n) {
    const c = this.c; c.havaDestegi._patlamaEfekti(n, a.T.tur === 'tank' || a.T.d > 6 ? 8.5 : 6, { haric: a, zemin: 'metal', yikma: true }); c._patlama(n); const ic = this.binili === a, L = a.koltuk.arka.splice(0); if (a.koltuk.surucu && a.koltuk.surucu !== 'oyuncu') L.push(a.koltuk.surucu); this.binecek = this.binecek.filter((q) => q.a !== a); a.gorev = null;
    L.forEach((s, i) => { if (s === 'npc') return; this._kalk(s, a, i, false); s._vuran?.(rastgele(70, 260), n, 'patlama'); }); a.koltuk.surucu = a.koltuk.yolcu = null; if (ic) { this.in(true); c.oyuncu.hasarAl(a.T.tur === 'tank' ? 55 : 80, n, 'patlama'); c.oyuncu.sarsintiEkle(2); }
    if (a.volk) this._sayildi(a); else this._kendimiz(a); if (!a.volk && a.parkNo !== undefined) this.yerine.push({ no: a.parkNo, t: 70 });
  }
  /** Önüne çıkan ezilir ya da itilir (bkz. modes/Canlar.js). */
  ez(a) { this.c.canlar?.ez(a); }

  /* ---------------- oyuncu araçta ---------------- */
  /** Oyuncu.guncelle yerine: bakış, kumanda, kamera. */
  oyuncuGuncelle(o, dt) {
    const a = this.binili, g = this.c.girdi, m = this.c.motor, kam = m.kamera, T = a.T, kapali = this.c.harita.buyukAcik || this.c.telsiz.acik; const yaw0 = o.bakis.yaw, py = a._yawOnce ?? a.yaw; o.bakisGuncelle(dt); const oynadi = Math.abs(g.fare.dx) + Math.abs(g.fare.dy) > 0.5; this._bosta = oynadi ? 0 : (this._bosta ?? 0) + dt; if (T.tur !== 'tank' || this.kamTip === 'ic') o.bakis.yaw += aciFark(a.yaw, py); a._yawOnce = a.yaw; void yaw0;
    o.bakis.pitch = kistir(o.bakis.pitch, -0.95, 0.75); const yon = this._yon ??= V(); yon.set(-Math.sin(o.bakis.yaw) * Math.cos(o.bakis.pitch), Math.sin(o.bakis.pitch), -Math.cos(o.bakis.yaw) * Math.cos(o.bakis.pitch));
    if (this.rol === 'surucu') { const v = kapali ? { x: 0, z: 0 } : g.hareketVektoru(), k = a.kum; k.gaz = this._gaz ?? -v.z; k.don = this.sigara && this.c.tecizhat.aktif?.cakmak?.aktif ? 0 : this._don ?? -v.x; k.el = !kapali && g.eylem('zipla'); if (T.tur !== 'tank' && this.kamTip === 'dis' && this._bosta > 1.4 && Math.abs(a.v) > 2) { const f = aciFark(a.yaw + (a.v < 0 ? 0 : PI), o.bakis.yaw); if (a.v > 0) o.bakis.yaw += f * Math.min(1, dt * 1.8); o.bakis.pitch += (-0.14 - o.bakis.pitch) * Math.min(1, dt * 1.2); } }
    /* göz */
    const ic = this.kamTip === 'ic'; if (a.m.kokpit) { /* kasada oturan kabini değil kasayı görür */ const kab = ic && !(this.rol === 'yolcu' && this.c.online?.acik && this.c.online.koltugum(a)?.tur === 'kasa'); a.m.kokpit.visible = kab; a.m.govde.visible = !kab; if (!kab || !a.m.ic) this.eller.kapat(); } document.body.classList.toggle('arac-durbun', ic && T.tur === 'tank'); a.m.kule && (a.m.kule.visible = !(ic && T.tur === 'tank')); a.nesne.updateWorldMatrix(true, true); o.konum.copy(a.p);
    /* Dış kamera burada değil, araç bu karede yürüdükten sonra konur (_disKamera). Önce konunca kare süresi her oynadığında araç ekranda ileri geri titriyordu. */
    if (ic) this._icKamera(a, o, kam);
    else this._disKamera(a, o, kam, 0);
    o.sarsinti += (0 - o.sarsinti) * Math.min(1, dt * 5.2); o.sarsintiFaz += dt * 34; const fov = ic && T.tur === 'tank' ? 46 / (this._zoom ?? 1) : ayarlar.al('gorusAlani') * (ic ? 1 : 0.86) + Math.min(7, Math.abs(a.v) * 0.3); if (Math.abs(kam.fov - fov) > 0.05) { kam.fov += (fov - kam.fov) * Math.min(1, dt * 7); kam.updateProjectionMatrix(); }
    kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D); o.gozYuksekligi = 1.6; o.yerde = true; o.hiz.set(0, 0, 0);
    /* kule, imlecin gösterdiği yere bakar */
    if (a.m.kule) { const r = this.c.balistik.isin; r.set(kam.position, o.ileriVektor); r.far = 500; const L = r.intersectObjects(this.D.isinHedefleri, false), bas = ic ? 0 : this._kam + 1.5; let u = 320; for (const q of L) if (q.distance > bas) { u = q.distance; break; } const ar = this._isin(kam.position, o.ileriVektor, u, a); if (ar) u = ar.u; const h = V().copy(kam.position).addScaledVector(o.ileriVektor, u), k = a.m.namlu.getWorldPosition(V()), e = h.sub(k); this.nisanUzak = u; a.nisan(Math.atan2(e.x, e.z), Math.atan2(e.y, Math.hypot(e.x, e.z))); if (!kapali) { if (T.tur === 'tank') { if (g.bubasildi.has('Mouse0') || this._ates) { if (!a.topAt() && a.mermi <= 0) this.c.hud.altyazi('Mühimmat bitti, parka dön.', 1600); } if (g.fareTusu(2) || this._ates2) a.mgAt(); } else if (!this.sigara && (g.fareTusu(0) || this._ates)) a.mgAt(); } }
    this._panelYaz();
  }
  /** İç göz araca bağlıdır: araç bu karede yürüdükten sonra yeniden konur, yoksa hızla koltuğa gömülür. */
  _icKamera(a, o, kam) { const T = a.T; const G = T.goz, x = this.rol === 'yolcu' && T.tur !== 'tank' ? -G[0] : G[0]; if (T.tur === 'tank') { a.m.kule.localToWorld(kam.position.set(0.58, 1.16, 0.85)); } else { /* geriye bakınca baş iki koltuğun arasına uzanır: arkadakiler görünür */ const gr = kistir((Math.abs(aciFark(o.bakis.yaw + PI, a.yaw)) - 1.75) / 0.75, 0, 1), w = gr * gr * (3 - 2 * gr) * (yeriVar(a) ? 1 : 0); a.dunya(x * (1 - w * 0.97), G[1] + w * 0.02, G[2] - w * 0.26, kam.position); /* arka sıra ve kasa: göz oturulan yerde */ const ky = this.rol === 'yolcu' && this.c.online?.acik ? this.c.online.koltugum(a) : null; if (ky && ky.tur !== 'on') (ky.tur === 'kasa' && T.dorsede && a.m.dorse ? a.m.dorse : a.m.sal).localToWorld(kam.position.set(ky.y[0], ky.y[1] + (T.surucu ? kistir(G[1] - T.surucu[1], 0.45, 0.8) : 0.62), ky.y[2])); } kam.quaternion.setFromEuler(this._e ??= new THREE.Euler(0, 0, 0, 'YXZ')); this._e.set(o.bakis.pitch, o.bakis.yaw, 0, 'YXZ'); kam.quaternion.setFromEuler(this._e); if (T.tur !== 'tank') { const q = aciFark(o.bakis.yaw + PI, a.yaw); kam.rotateZ(-a.yatis * Math.cos(q)); const eg = Math.max(Math.abs(a.yatis), Math.abs(a.egim)); if (eg > 0.4) { /* devrilen aracın içi: baş da araçla döner */ a.m.sal.getWorldQuaternion(this._q1 ??= new THREE.Quaternion()); this._e.set(o.bakis.pitch, o.bakis.yaw - a.yaw, 0, 'YXZ'); this._q1.multiply((this._q2 ??= new THREE.Quaternion()).setFromEuler(this._e)); kam.quaternion.slerp(this._q1, kistir((eg - 0.4) / 0.5, 0, 1)); } } if (o.sarsinti > 0.01) { kam.position.y += Math.sin(o.sarsintiFaz * 2.3) * o.sarsinti * 0.02; } kam.updateMatrixWorld(); }
  _disKamera(a, o, kam, dt) {
    const T = a.T, yon = this._yon, [d0, h] = T.kamera; /* dikey sarsıntı süzülür: tümsekte araç oynar, ufuk oynamaz */ const hy = a.p.y + (a.ters ? T.h * 0.2 : h * 0.62 + 0.4); if (this._kyA !== a || Math.abs(hy - this._ky) > 3) { this._kyA = a; this._ky = hy; } this._ky += (hy - this._ky) * (1 - Math.exp(-7 * dt)); const bas = A.copy(a.p).setY(this._ky), y2 = (this._y2 ??= V()).set(yon.x, Math.min(yon.y, 0.55), yon.z).normalize(); let d = (this._kam ?? d0); const hd = this._kamEngel(bas, y2, d0); d = hd < d ? d + (hd - d) * (hd < d - 1.5 ? 1 : 1 - Math.exp(-14 * dt)) : d + (hd - d) * (1 - Math.exp(-3 * dt)); this._kam = d; kam.position.copy(bas).addScaledVector(y2, -d); const zy = this.D.arazi.yukseklik(kam.position.x, kam.position.z) + 0.5; if (kam.position.y < zy) kam.position.y = zy;
    (this._e ??= new THREE.Euler(0, 0, 0, 'YXZ')).set(o.bakis.pitch - 0.03, o.bakis.yaw, 0, 'YXZ'); kam.quaternion.setFromEuler(this._e); const s = o.sarsinti; if (s > 0.01) kam.position.add(B.set(Math.sin(o.sarsintiFaz * 1.7), Math.cos(o.sarsintiFaz * 2.3), 0).multiplyScalar(s * 0.06)); kam.updateMatrixWorld();
  }
  _kamEngel(p, y, d) { const r = this.c.balistik.isin; r.set(p, B.copy(y).negate()); r.far = d; const h = r.intersectObjects(this.D.isinHedefleri, false)[0]; return h ? Math.max(1.6, h.distance - 0.4) : d; }
  /** Araçtayken tuşlar. @returns {boolean} tuş burada işlendi */
  girdi(g) {
    const a = this.binili; if (!a) return false; if (a.ters) { if (g.eylemBasildi('etkilesim') || g.eylemBasildi('ileri')) this.surunerekCik(); return true; } const t = (k) => g.bubasildi.has(k); if (g.eylemBasildi('etkilesim')) { this.in(); return true; } for (let i = 1; i <= 5; i++) if (g.eylemBasildi('yuva' + i)) this.sigaraTusu(i); if (t('KeyC') && !this.sigara) this.kamera(); const Fy = a.T.fuze && this.c.fuzeAraclari; if (Fy && t('KeyR') && this.rol === 'surucu') { const e = Fy.kur(a); if (e) { ses.arayuz('hata'); this.c.hud.altyazi(e, 1700); } } if (Fy && g.eylemBasildi('harita') && a.fz?.u >= 1 && a.T.fuze.k !== 'gokboru') { this.c.aracAtisAc(a); return true; } if (t('KeyB') && !this.c.online?.acik) (a.koltuk.arka.length ? this.indir(a) : this.bindir(a)); if (t('KeyG')) this.sofor(a); if (t('KeyT')) ses.korna?.(a.p, a.T.d > 6);
    if (g.fare.tekerlek && this.kamTip === 'ic' && a.T.tur === 'tank') this._zoom = kistir((this._zoom ?? 1) * (g.fare.tekerlek < 0 ? 1.25 : 0.8), 1, 5); if (g.eylemBasildi('harita')) { this.c.harita.buyukDegistir(); if (this.c.harita.buyukAcik) this.c.girdi.kilidiBirak(); return true; } return true;
  }
  kamera() { this.kamTip = this.kamTip === 'dis' ? 'ic' : 'dis'; this._kam = null; this._zoom = 1; const a = this.binili; if (this.kamTip === 'dis' && a.m.kule) a.m.kule.visible = true; ses.arayuz('gez'); }
  /** Haritada tıklanan yer. @returns {boolean} */
  haritaHedefi(x, z) { const a = this.binili; if (!a || this.rol !== 'yolcu' || !a.koltuk.surucu || a.koltuk.surucu === 'oyuncu' || this.c.online?.acik) return false; this.git(a, x, z); this.c.hud.birlikSesi(a.koltuk.surucu.ad, rastgeleSec(SOFOR)); return true; }

  /* ---------------- sürerken sigara ---------------- */
  /** Paketin olduğu yuva; yalnız çantadaysa beşe alınır. */
  _sigaraYuva() { const T = this.c.tecizhat; let no = [...T.yuvalar].find(([, s]) => s.model?.sigara)?.[0]; if (!no) { const i = T.canta.findIndex((k) => k.anahtar === 'sigara'); if (i < 0) return 0; T.yuvayaKoy(5, i); no = 5; } return no; }
  sigaraTusu(no) {
    if (this.sigara) { if (this.c.tecizhat.aktif?.sigaraDurum?.dalVar) return; this.sigaraBitir(); return; } const s = this._sigaraYuva(); if (!s || s !== no) return; if (this.binili.T.tur === 'tank') { this.c.hud.altyazi('Arkamda kırk mermi var, burada yakılmaz.', 1900); return; } this.sigaraBasla(s);
  }
  sigaraBasla(no) { this.sigara = true; this._kamEski = this.kamTip; this.kamTip = 'ic'; this._kam = null; this.c.tecizhat.gec(no, true); this.c.motor.silahGizle = false; this._panelYaz(true); }
  sigaraBitir() { if (!this.sigara) return; this.sigara = false; this.c.motor.silahGizle = true; if (this._kamEski === 'dis') this.kamTip = 'dis'; this._panelYaz(true); }

  /** Direksiyondaki eller: sigara içerken biri, yakarken ikisi de bırakır. */
  get elDurumu() { const y = this.sigara ? this.c.tecizhat.aktif : null; return { sag: !y, sol: !y?.cakmak?.aktif }; }

  /* ---------------- panel ---------------- */
  _panelKur() {
    const p = this._panel = el('div', { class: 'arac-panel' }); p.innerHTML = '<div class="ap-ust"><b></b><i></i></div><div class="ap-hiz"><span>0</span><small>km/sa</small></div><div class="ap-can"><i></i></div><div class="ap-alt"><span class="ap-mermi"></span><span class="ap-koltuk"></span></div><div class="ap-tus"></div>'; document.getElementById('hud')?.append(p); const q = (s) => p.querySelector(s); this._e_ = { ad: q('.ap-ust b'), rol: q('.ap-ust i'), hiz: q('.ap-hiz span'), can: q('.ap-can i'), mermi: q('.ap-mermi'), koltuk: q('.ap-koltuk'), tus: q('.ap-tus') };
    const n = this._nisan = el('div', { class: 'arac-nisan' }); n.innerHTML = '<svg viewBox="-60 -60 120 120"><circle r="26"/><path d="M-60 0H-32M32 0H60M0 32V60M0 -32V-44"/><path class="ince" d="M-8 12H8M-6 20H6"/><circle class="nokta" r="1.6"/></svg><span></span>'; const b = this._namluIsa = el('div', { class: 'arac-namlu' }); document.getElementById('hud')?.append(n, b);
  }
  _panelYaz(hepsi = false) {
    const a = this.binili, E = this._e_; if (!a) return; const yaz = (n, m) => { if (n.textContent !== m) n.textContent = m; }; yaz(E.hiz, String(Math.round(Math.abs(a.v) * 3.6))); E.can.style.transform = `scaleX(${a.can / a.enCan})`; E.can.className = a.can < a.enCan * 0.3 ? 'kotu' : ''; yaz(E.ad, a.ad); yaz(E.rol, this.rol === 'surucu' ? 'Sürüyorsun' : a.gorev ? 'Şoför sürüyor' : this.c.online?.acik ? this.c.online.suren(a) : 'Yan koltuk'); const tank = a.T.tur === 'tank'; yaz(E.mermi, a.T.fuze ? this.c.fuzeAraclari?.metin(a) ?? '' : tank ? (a.dolum > 0 ? `Dolduruyor ${a.dolum.toFixed(1)}` : `${a.mermi} top mermisi`) : ''); yaz(E.koltuk, a.koltuk.arka.length ? `${a.koltuk.arka.length} / ${kapasite(a)} asker` : `${kapasite(a)} kişilik yer`);
    const fk = a.T.fuze ? (a.fz?.u >= 1 ? 2 : a.fz?.u > 0 ? 1 : 0) : -1, sy = tank ? 0 : [...this.c.tecizhat.yuvalar].find(([, s]) => s.model?.sigara)?.[0] ?? (this.c.tecizhat.canta.some((q) => q.anahtar === 'sigara') ? 5 : 0), anahtar = !!a.ters + this.rol + a.koltuk.arka.length + a.tip + fk + sy + !!this.sigara; if (hepsi || anahtar !== this._tusSon) { this._tusSon = anahtar; const k = a.ters ? [['F', 'Sürünerek çık']] : [...(fk >= 0 && this.rol === 'surucu' ? [['R', fk ? 'Topla' : 'Kur']] : []), ...(fk === 2 && a.T.fuze.k !== 'gokboru' ? [[tusAdi(ayarlar.al('harita')), 'Hedef göster']] : []), ...(this.sigara ? [['Sol tık', 'İç'], ['Sağ tık', 'Fiskeyle at'], [String(sy), 'Paketi kaldır']] : sy ? [[String(sy), 'Sigara yak']] : []), ['F', 'İn'], ['C', 'Kamera'], ...(this.c.online?.acik ? [['G', this.rol === 'surucu' ? 'Yan koltuğa geç' : 'Direksiyona geç']] : [['B', a.koltuk.arka.length ? 'Askerleri indir' : 'Askerleri bindir'], ['G', this.rol === 'surucu' ? 'Direksiyonu askere ver' : 'Direksiyona geç']]), ...(this.rol === 'yolcu' && !this.c.online?.acik ? [[tusAdi(ayarlar.al('harita')), 'Haritadan yer göster']] : []), ...(tank ? [['Sol tık', 'Top'], ['Sağ tık', 'Makineli']] : a.m.kule ? [['Sol tık', 'Makineli']] : [])]; E.tus.style.animation = 'none'; void E.tus.offsetWidth; E.tus.style.animation = ''; E.tus.replaceChildren(...k.map(([t, m]) => el('span', {}, el('kbd', { metin: t }), m))); }
    const nis = !!a.m.kule; this._nisan.classList.toggle('acik', nis); this._namluIsa.classList.toggle('acik', nis); if (nis) { this._nisan.lastChild.textContent = this.nisanUzak < 319 ? `${Math.round(this.nisanUzak)} m` : ''; const kam = this.c.motor.kamera, w = a.m.namlu.getWorldPosition(V()).addScaledVector(a.namluYon(), Math.max(12, this.nisanUzak ?? 80)).project(kam); this._namluIsa.style.transform = `translate(${(w.x * 50).toFixed(2)}vw, ${(-w.y * 50).toFixed(2)}vh)`; this._namluIsa.style.opacity = w.z < 1 ? 1 : 0; this._nisan.classList.toggle('hazir', a.dolum <= 0 && a.hazirNisan); }
  }

  /** Perde açılmadan: park etmiş araçlar yaylarına oturtulur ve tek ağa toplanır. Oyun içinde yapılınca her araç ayrı bir takılmaydı. */
  hepsiniUyut() {
    for (const a of this.liste) { if (a.yok || !a.canli || a.ters || a._tek || a.senaryo || a === this.binili || a.koltuk.surucu || a.koltuk.yolcu || a.gorev) continue; try { a.kum.gaz = a.kum.don = 0; a.kum.el = true; for (let i = 0; i < 24; i++) a.guncelle(1 / 30); a._yaz(0); a.durus = 5; this._tekAn = -1e9; const g = a.nesne.visible; a.nesne.visible = true; a.nesne.updateMatrixWorld(true); a._uyut(true); a.nesne.visible = g; } catch (e) { console.warn('[filo] uyutma', e); } }
  }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    const h = this.c.harita; if (h && h.filo !== this) { h.filo = this; h.aracHedefi = (x, z) => this.haritaHedefi(x, z) || !!this.c.tahliye?.yolcuHedefi(x, z); }
    this.ezme.guncelle(dt); this.camur.sacma.guncelle(dt); this.camur.iz.guncelle(dt); YAGIS.value = this.D.camur?.uni.uYagis.value ?? 0; this.yol.guncelle(); for (const q of [...this.binecek]) { q.t += dt; const { s, a } = q, bit = () => this.binecek.splice(this.binecek.indexOf(q), 1); if (!a.canli || !s.canli || s.durumKodu !== 'gorevde') { bit(); continue; } const u = Math.max(0, s.konum.distanceTo(a.p) - a.T.d * 0.5); if (u < 1.9 || (q.t > 16 && u < 14) || (q.t > 30 && u < 40)) { bit(); if (q.rol === 'surucu') this._soforOtur(s, a); else if (!this._otur(s, a, 'arka', q.no)) this.c.hud.birlikSesi?.(s.ad, 'Yer kalmadı komutanım, yürürüm.'); } else if (q.t > 40) bit(); else if (Math.abs(a.v) < 1 && ((q.y = (q.y ?? 4) - dt) <= 0)) { q.y = 4; const n = a.dunya((s.konum.x + s.konum.z) % 2 > 1 ? a.T.g / 2 + 0.9 : -a.T.g / 2 - 0.9, 0, -a.T.d * 0.3, V()); this.c.birlik.emirVer(s, 'konumlan', n); } }
    for (const a of this.liste) { if (a.yok || (a.senaryo && a.canli)) continue; if (a.cvUzak && a.canli) { a.cvUzak(a, dt); continue; } if (a.canli && !a.ters && a.koltuk.surucu && a.koltuk.surucu !== 'oyuncu') { if (!this.kapilar.tut(a)) this._surAI(a, dt); } else if (a.canli && !a.koltuk.surucu) { a.kum.gaz = a.kum.don = 0; a.kum.el = true; } else this.kapilar.tut(a); a.guncelle(dt); if (!a.volk && a.canli) this._bakim(a, dt); }
    if (this.binili && this.kamTip === 'dis' && !this.c.surunme?.etkin) { this.binili.nesne.updateWorldMatrix(true, true); this._disKamera(this.binili, this.c.oyuncu, this.c.motor.kamera, dt); }
    if (this.binili && this.kamTip === 'ic') { const b = this.binili; b.nesne.updateWorldMatrix(true, true); this._icKamera(b, this.c.oyuncu, this.c.motor.kamera); if (b.m.ic && this.rol === 'surucu') this.eller.guncelle(b, b.m.ic, this.elDurumu, dt); else this.eller.kapat(); }
    this._mermiler(dt); for (let i = this.liste.length - 1; i >= 0; i--) { const a = this.liste[i]; if (!a.canli && (a.sil = (a.sil ?? 0) + dt) > (a.volk ? 90 : 120) && (this.uzaklik(a.p) > 70 || a.sil > 260)) { a.kaldir(); this.liste.splice(i, 1); } }
    for (const y of [...this.yerine]) if ((y.t -= dt) <= 0 && !this.liste.some((a) => a.canli && Math.hypot(a.p.x - PARK_YERLERI[y.no].x, a.p.z - PARK_YERLERI[y.no].z) < 2.2)) { this.yerine.splice(this.yerine.indexOf(y), 1); this.garaj.iste(y.no); }
    this.kapilar.tik(dt); this.garaj.guncelle(dt); /* parçalanan duran aracın yenisi, kimse bakmazken eski yerine gelir */ for (const s of STATIK.liste) if (s.arac && !s.arac.canli && (s.t = (s.t ?? 0) + dt) > 240 && this.uzaklik(s) > 120) { s.t = 0; this._statikKoy(s); }
  }
  /** Parkta duran araç onarılır, mühimmatı tamamlanır. */
  _bakim(a, dt) { const P = this.D.aracParki?.merkez; if (!P || a.ters || Math.abs(a.v) > 0.5 || a.p.x < P.x - 50 || a.p.x > P.x + 25 || Math.abs(a.p.z - P.z) > 18) return; a.can = Math.min(a.enCan, a.can + a.enCan * 0.03 * dt); if (a.mermi < 30 && (a._mk = (a._mk ?? 0) + dt) > 0.8) { a._mk = 0; a.mermi++; if (this.binili === a) ses.sarjor?.('tak'); } }

  kayit() { return { a: this.liste.filter((a) => !a.volk && a.canli).map((a) => [a.tip, a.parkNo ?? -1, +a.p.x.toFixed(1), +a.p.z.toFixed(1), +a.yaw.toFixed(2), Math.round(a.can), a.mermi, a.statik ? STATIK.liste.indexOf(a.statik) : -1, a.fz ? [a.fz.u >= 1 && !a.fz.is || a.fz.is === 'atis' ? 1 : 0, a.fz.kalan, a.fz.yedek] : 0, a.ters ? [+a.p.y.toFixed(2), +a.egim.toFixed(2), +a.yatis.toFixed(2)] : null, a.ganimet ? a.ulke ?? 'volk' : 0]), y: [...this.yerine.map((y) => [y.no, Math.round(y.t)]), ...this.garaj.sira.map((n) => [n, 2])] }; }
  durumuYukle(k) { if (!k?.a) return; this.in(true); this.garaj.sifirla(); this._statikleriKoy(); for (const a of this.liste) a.kaldir(); this.liste.length = 0; for (const p of this.parklar ?? []) p.sifirla(); for (const [tip, no, x, z, yaw, can, mermi, st = -1, fz = 0, dv = null, gn = 0] of k.a) { if (!ARACLAR[tip]) continue; const y = PARK_YERLERI[no], q = st >= 0 ? STATIK.liste[st] : null; if (st >= 0 && (!q || q.arac || q.tip !== tip)) continue; const a = q ? this._statikAl(q, true) : this.ekle(tip, { x, z, yaw, no: String((no < 0 ? 20 : no) + 11), renk: y?.renk ?? (gn ? 0x4a5256 : undefined), volk: !!gn, ulke: gn || undefined }); if (gn) { a.volk = false; a.ganimet = true; a.ulke = gn; } if (q) { a.p.x = x; a.p.z = z; a.yaw = a.dorseYaw = yaw; a._zemin(1, true); a._yaz(); } if (fz && a.T.fuze) { const h = this.c.fuzeAraclari?.hal(a); if (h) { h.u = fz[0]; h.kalan = fz[1]; h.yedek = fz[2]; a.m.fir.yuk.forEach((n, i) => { n.visible = i >= a.T.fuze.adet - h.kalan; }); } } if (no >= 0) a.parkNo = no; a.can = Math.max(20, can); a.mermi = mermi ?? 30; if (dv) { a.ters = true; a.tersT = 99; [a.p.y, a.egim, a.yatis] = dv; a._yaz(); } } this.yerine = (k.y ?? []).map(([no, t]) => ({ no, t })); PARK_YERLERI.forEach((_, i) => { if (!this.liste.some((a) => a.parkNo === i) && !this.yerine.some((y) => y.no === i)) this.yerine.push({ no: i, t: 5 }); }); this.hepsiniUyut(); }
}
