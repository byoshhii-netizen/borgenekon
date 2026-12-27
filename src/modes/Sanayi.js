/* ============================================================
   Sanayi.js — MADENİN VE PETROLÜN DÜZENİ

   Oyun başladığı andan itibaren iki tesis de çalışır ve parasını
   kendiliğinden cebe yollar. Düzeni tutmak bizim işimizdir:

     işçi     kasabadan servisle gelir. Can güvenliği yoksa ya da
              ücret azsa gelmez, gelen de gider.
     muhafız  tesisin içindeki her askerimiz sayılır. Yağmacı
              geldiğinde çarpışan da onlardır (gerçek çatışma).
     bakım    makine kendiliğinden, yağmada ve bombada yıpranır.
     vardiya, ücret, büyütme  Makam'daki Sanayi sayfasından.

   Yağmacılar içeride kimseye takılmadan yeterince kalırsa kasayı
   alır, makineyi kırar, işçiyi kaçırır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { kipirdar } from '../core/Dugum.js';
import { Asker } from '../entities/Friendly.js';
import { Sehirli } from '../entities/Civilian.js';
import { yetkiliKisi } from '../diyalog/Yetkili.js';
import { parcaGrubu, kaya } from '../world/SanayiParca.js';
import { SANAYI } from '../world/SanayiAlani.js';
import * as A from '../world/Araclar.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const TESISLER = { bor: { ad: 'Kızıltepe Bor Madeni', kisa: 'Bor madeni', taban: 640, kim: 'MÜDÜR NECDET' }, petrol: { ad: 'Karadere Petrol Sahası', kisa: 'Petrol sahası', taban: 480, kim: 'ŞEF GÜLAY' } };
export const UCRET = [['Düşük', 2.5, 'İşçi zor gelir, çabuk gider'], ['Normal', 5, 'Giden kadar gelen olur'], ['İyi', 8, 'Kapıda sıra olur']];
export const VARDIYA = [['Tek vardiya', 1, 0.16, 'Makine az yıpranır'], ['Çift vardiya', 1.4, 0.34, 'Çok para, çok bakım'], ['Üç vardiya', 1.7, 0.62, 'Fabrika hiç durmaz']];
export const BUYUTME = [0, 9000, 21000, 42000, 80000], MUHAFIZ = 1400, MUHAFIZ_EN = 6;
const YOL_AD = { bor: [[-246, 372, 'batı yolundan'], [-226, 447, 'ocağın arkasından'], [-150, 427, 'pist tarafından']], petrol: [[250, 442, 'doğu yolundan'], [206, 426, 'pist tarafından'], [120, 427, 'pist tarafından']] };
const GELDI = ['Silahlı bir grup {yer} geliyor. {ad} tarafına!', '{ad}: kapıda eli silahlı adamlar var, {yer} girdiler!', 'Yağmacılar! {yer} {ad} üstüne yürüyorlar.'];

export class Sanayi {
  constructor(c) { this.c = c; this.D = c.dunya; this.S = c.dunya.sanayi; this.arac = []; this.isciler = { bor: [], petrol: [] }; this._aracKur(); for (const g of [...(this.S?.oynak ?? []), ...(this.D.ulke?.sanayi?.oynak ?? [])]) c.motor.golge?.hareketli.add(g); this.sifirla(); }
  sifirla() {
    this._yagmaTopla?.(); this.T = {}; for (const k in TESISLER) this.T[k] = { k, kat: 1, isci: 26, durum: 94, ucret: 1, vardiya: 0, kapali: false, korku: 0 }; this.yagma = null; this.sira = []; this.sonraki = rastgele(300, 430); this.birikim = 0; this.odeS = 0; this.toplam = 0; this.ozetS = 300; this.ozetP = 0; this.onlenen = 0; this.ulasan = 0; this.eskort = null; this._ilk = true; this.yazil = 0; for (const a of this.arac) { a.s = a.s0; a.dur = 0; a.durum = 'git'; }
  }
  /* ---------------- hesap ---------------- */
  gerek(k) { return 28 + (this.T[k].kat - 1) * 8; }
  brut(k) { const t = this.T[k]; if (t.kapali || t.durum < 12) return 0; const y = this.yagma?.k === k && this.yagma.icerde ? 0.35 : 1; return TESISLER[k].taban * (1 + 0.45 * (t.kat - 1)) * VARDIYA[t.vardiya][1] * kistir(t.isci / this.gerek(k), 0, 1) * (0.35 + 0.65 * t.durum / 100) * y; }
  gider(k) { const t = this.T[k]; return t.isci * UCRET[t.ucret][1]; }
  net(k) { return this.brut(k) - this.gider(k); }
  /** Drenova bizdeyse Volkarya'nın ocağı da bize çalışır. */
  get disGelir() { const M = this.c.maresal; return this.c.devlet?.yonetimde ? (M.tesis('vdemir')?.can > 0 ? 300 : 0) + (M.tesis('vpetrol')?.can > 0 ? 260 : 0) : 0; }
  get dakikalik() { return this.net('bor') + this.net('petrol') + this.disGelir; }
  icinde(k, p) { const a = SANAYI[k]; return Math.abs(p.x - a.x) < a.g / 2 + 8 && p.z > 426 && p.z < a.z + a.d / 2 + 10; }
  muhafizlar(k) { return (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi && this.icinde(k, a.konum) && a.emir !== 'koruma'); }
  /** Topçunun, uçağın, füzenin gözü buradadır. */
  hedefler() { return this.S ? ['bor', 'petrol'].flatMap((k) => this.S.noktalar[k].hedef.map((p) => p.clone())) : []; }

  /* ---------------- emirler (Makam) ---------------- */
  onarFiyat(k) { return Math.round((100 - this.T[k].durum) * 55 / 10) * 10; }
  onar(k) { const f = this.onarFiyat(k); if (f <= 0) return 'Makineler zaten yeni gibi.'; if (!oyun.paraHarca(f)) return 'Para yetmiyor.'; this.T[k].durum = 100; ses.arayuz('satin'); return null; }
  buyut(k) { const t = this.T[k], f = BUYUTME[t.kat]; if (!f) return 'Daha fazla büyümez, vadi bu kadar.'; if (!oyun.paraHarca(f)) return 'Para yetmiyor.'; t.kat++; ses.arayuz('satinAlma'); this.c.hud.bildirim('TESİS BÜYÜDÜ', `${TESISLER[k].ad} artık ${t.kat}. seviye`, 'basari', 5000, 'sanayi'); return null; }
  sec(k, ne, v) { this.T[k][ne] = v; }
  /** Yeni muhafız tutar; tesiste durur, emir verilirse gider. */
  muhafizAl(k, bedava = false) {
    const n = this.muhafizlar(k).length; if (n >= MUHAFIZ_EN && !bedava) return 'Burada yeterince muhafız var.'; if (!bedava && !oyun.paraHarca(MUHAFIZ)) return 'Para yetmiyor.'; const b = this.c.birlik, L = this.S.noktalar[k].nobet, p = L.find((q) => !b.askerler.some((a) => a.canli && a.emirNoktasi && a.emirNoktasi.distanceToSquared(q) < 9)) ?? L[n % L.length], y = this.D.yolAgi.acikYer(p.x, p.z, 8, true)?.clone() ?? p.clone(); y.y = this.D.yukseklik(y.x, y.z);
    const a = new Asker(rastgeleSec(['er', 'onbasi', 'er', 'makineli']), this.D, { nobetNoktasi: y }); a.dogur(y.clone()); a.yetenek = 1.3; b.askerler.push(a); this.D.isinHedefleri?.push(a.kok); b.emirVer(a, 'konumlan', y, p.z > 480 ? 0 : PI); a.yaw = a.hedefYaw = p.z > 480 ? 0 : PI; if (!bedava) ses.arayuz('satin'); return null;
  }
  /** Kışlada bekleyen adayı parasız yollar; yolu yürüyerek gelir. */
  kisladan(k) { const b = this.c.birlik, a = b?.adaylar.find((q) => q.gorev === 'aday'); if (!a) return 'Kışlada bekleyen asker yok.'; if (!b.orduyaKat(a)) return 'Asker hazır değil.'; const L = this.S.noktalar[k].nobet, p = this.D.yolAgi.acikYer(rastgeleSec(L).x, rastgeleSec(L).z, 10, true) ?? L[0]; b.emirVer(a, 'konumlan', p.clone(), PI); this.c.hud.bildirim('ASKER YOLA ÇIKTI', `${a.ad} ${TESISLER[k].kisa.toLocaleLowerCase('tr-TR')} için yürüyor`, 'basari', 3600, 'sanayi'); return null; }

  /* ---------------- zarar ---------------- */
  /** Patlama tesise düştü. */
  vuruldu(p, R, h) {
    if (!this.S || p.z < 420) return; for (const k in this.T) { if (!this.icinde(k, p)) continue; const t = this.T[k], d = kistir(h / 260 * Math.min(1.6, R / 9), 1.5, 24); t.durum = Math.max(0, t.durum - d); t.isci = Math.max(4, Math.round(t.isci - d / 6)); t.korku = Math.max(t.korku, 60); if ((this._vb ?? 0) < performance.now()) { this._vb = performance.now() + 7000; this.c.hud.bildirim('TESİS VURULDU', `${TESISLER[k].ad} · makineler %${Math.round(t.durum)}`, 'uyari', 5000, 'sanayi-v'); } }
  }

  /* ---------------- yağma ---------------- */
  get gelebilir() { const c = this.c; return c.modAdi === 'cephe' && !c.bitti && !HILE.dalgaYok && !this.yagma && !this.eskort && !c.isgal?.surer && !c.nukleer?.is && !c.uyuyor && !(c.dalgalar.dalgaDurumu === 'aktif' && c.dalgalar.plan?.buyuk); }
  yagmaBaslat(k = null, boy = null) {
    const c = this.c, gun = c.takvim?.gun ?? 1; k ??= ['bor', 'petrol'].sort((a, b) => this.muhafizlar(a).length - this.muhafizlar(b).length + isaretliRastgele(1.5))[0]; const o = c.oyuncu.konum, L = YOL_AD[k].filter((q) => Math.hypot(q[0] - o.x, q[1] - o.z) > 48), Y = rastgeleSec(L.length ? L : YOL_AD[k]), y = this.D.yolAgi.acikYer(Y[0], Y[1], 22, true)?.clone(); if (!y) return false;
    const n = boy ?? Math.min(12, 4 + Math.floor(gun * 0.6) + Math.floor(this.muhafizlar(k).length * 0.34)), tur = ['piyade', 'kesif', 'piyade', 'piyade', gun > 2 ? 'komando' : 'kesif', gun > 3 ? 'agirSilah' : 'piyade', gun > 4 ? 'roketci' : 'piyade'];
    this.yagma = { k, y, n, D: [], ilerleme: 0, t: 0, icerde: 0, yer: Y[2] }; for (let i = 0; i < n; i++) this.sira.push({ t: 0.2 + i * 0.35, tur: tur[i % tur.length] }); const T = TESISLER[k]; ses.telsiz?.(true); setTimeout(() => ses.telsiz?.(false), 400); c.hud.altyazi(`${T.kim}: ${rastgeleSec(GELDI).replace('{yer}', Y[2]).replace('{ad}', T.kisa).replace(/^./, (h) => h.toLocaleUpperCase('tr-TR'))}`, 5200); c.hud.bildirim('YAĞMACILAR GELİYOR', `${T.ad} · ${n} kişi · muhafız ${this.muhafizlar(k).length}`, 'uyari', 7000, 'yagma'); const m = this.S.noktalar[k].merkez; c.harita?.isaretEkle(m.x, m.z); return true;
  }
  _dogur(s) { const Y = this.yagma; if (!Y) return; const d = this.c.dalgalar, p = this.D.yolAgi.acikYer(Y.y.x + isaretliRastgele(7), Y.y.z + isaretliRastgele(7), 9, true)?.clone() ?? Y.y.clone(); p.y = this.D.yukseklik(p.x, p.z); const g = d.dogurTur(s.tur, p); g.olay = true; g.sizmaz = true; g.can *= 0.72;      /* çapulcu, çelik yelekli asker değil */ const h = rastgeleSec(this.S.noktalar[Y.k].hedef); g.gorevYeri = this.D.yolAgi.acikYer(h.x + isaretliRastgele(5), h.z + isaretliRastgele(5), 14, true)?.clone() ?? h.clone(); g._hedefSec(); Y.D.push(g); }
  get kalan() { const Y = this.yagma; return Y ? Y.D.filter((d) => d.canli && d.olay).length + this.sira.length : 0; }
  /** Ekrandaki işaret. */
  get isaret() { const E = this.eskort; if (E) { const d = E.D.find((q) => q.canli && q.olay); return d && E.D.filter((q) => q.canli && q.olay).length <= 2 ? [d.konum, 'KALAN'] : [E.a.n.position, 'KAMYON']; } const Y = this.yagma; if (!Y || Y.kacti) return null; const o = this.c.oyuncu.konum; if (o.z < 230) return null; const m = this.S.noktalar[Y.k].merkez; if (Math.hypot(o.x - m.x, o.z - m.z) > 95) return [m, 'YAĞMA']; let en = null, u = 1e9; for (const d of Y.D) if (d.canli && d.olay) { const q = d.konum.distanceToSquared(o); if (q < u) { u = q; en = d; } } return en && u > 900 ? [en.konum, 'YAĞMACI'] : null; }
  _yagmaGuncelle(dt) {
    for (let i = this.sira.length - 1; i >= 0; i--) if ((this.sira[i].t -= dt) <= 0) { this._dogur(this.sira.splice(i, 1)[0]); break; }
    const Y = this.yagma, t = this.T[Y.k], N = this.S.noktalar[Y.k]; Y.t += dt; const L = Y.D.filter((d) => d.canli && d.olay); if (Y.kacti) { if ((Y.kacti -= dt) <= 0) { for (const d of L) { d.canli = false; d.can = 0; d.kok.visible = false; d.olumZamani = 20; } this._yagmaTopla(); } return; }
    if (!L.length && !this.sira.length) { this._kazandik(); return; } let ic = 0; for (const d of L) { if (N.hedef.some((h) => Math.hypot(h.x - d.konum.x, h.z - d.konum.z) < 22)) ic++; } Y.icerde = ic; const kor = this.muhafizlar(Y.k).length + (this.icinde(Y.k, this.c.oyuncu.konum) ? 2 : 0);
    if ((Y.ms = (Y.ms ?? 0) - dt) <= 0) { Y.ms = 2.5; this._toplan(L, Y.k); }
    if (ic) { if (!Y.uyari) { Y.uyari = true; this.c.hud.altyazi(`${TESISLER[Y.k].kim}: İçeri girdiler, makineleri söküyorlar!`, 3800); } Y.ilerleme += dt * Math.min(4, ic) * (kor ? 0.2 : 0.42); t.durum = Math.max(8, t.durum - dt * ic * 0.05); } if (Y.ilerleme >= 100 || Y.t > 420) this._kaybettik();
  }
  /** Karşısında düşman olmayan muhafız çatışmanın olduğu yana koşar. */
  _toplan(L, k) {
    if (!L.length) return; for (const a of this.muhafizlar(k)) { if (a.emir !== 'konumlan' || a.hedefDusman) continue; let en = null, u = 1e9; for (const d of L) { const q = d.konum.distanceToSquared(a.konum); if (q < u) { u = q; en = d; } } if (u > 12000 || u < 200) continue; a._nobetEv ??= a.emirNoktasi?.clone() ?? a.konum.clone(); const s = Math.sqrt(u), t = Math.max(0, s - 22) / s, p = this.D.yolAgi.acikYer(a.konum.x + (en.konum.x - a.konum.x) * t, a.konum.z + (en.konum.z - a.konum.z) * t, 8, true); if (p) { a.emirNoktasi = p.clone(); a.rotaKur?.(a.emirNoktasi); } }
  }
  _dagil() { for (const a of this.c.birlik?.askerler ?? []) if (a._nobetEv) { if (a.canli && a.emir === 'konumlan') { a.emirNoktasi = a._nobetEv; a.rotaKur?.(a.emirNoktasi); } a._nobetEv = null; } }
  _kazandik() { const Y = this.yagma, T = TESISLER[Y.k], p = 900 + Y.n * 220; this.onlenen++; this.T[Y.k].korku = 0; this._yagmaTopla(); oyun.paraEkle(p, 'sanayi'); this.c.devlet?.etki({ halk: 2 }); ses.arayuz('satinAlma'); this.c.hud.bildirim('YAĞMA ÖNLENDİ', `${T.ad} · +${p.toLocaleString('tr-TR')} ₺`, 'basari', 5600, 'yagma'); this.c.hud.altyazi(`${T.kim}: ${rastgeleSec(['Hepsi gitti. Çocuklar işbaşı yapıyor.', 'Temiz. Bir şey götüremediler.', 'Kapıyı kapattık, bantlar dönüyor yine.'])}`, 3600); }
  _kaybettik() { const Y = this.yagma, t = this.T[Y.k], T = TESISLER[Y.k], kayip = Math.min(oyun.kunye.para, Math.round(Math.max(600, this.brut(Y.k) * 4))); if (kayip > 0) oyun.paraHarca(kayip); t.durum = Math.max(8, t.durum - 20); t.isci = Math.max(5, Math.round(t.isci * 0.62)); t.korku = 260; Y.kacti = 26; for (const d of Y.D) if (d.canli) { d.gorevYeri = Y.y.clone(); d._hedefSec(); } this.c.devlet?.etki({ halk: -4 }); ses.arayuz('hata'); this.c.hud.bildirim('TESİS YAĞMALANDI', `${T.ad} · −${kayip.toLocaleString('tr-TR')} ₺, işçinin bir kısmı kaçtı`, 'uyari', 8000, 'yagma'); this.c.hud.altyazi(`${T.kim}: Kasayı aldılar. Burada silahlı adam olmadan bu iş yürümez Başkanım.`, 5200); }
  _yagmaTopla() { for (const d of this.yagma?.D ?? []) { d.olay = null; } this._dagil(); this.yagma = null; if (this.sira) this.sira.length = 0; this.sonraki = rastgele(430, 820); }

  /* ---------------- refakat ---------------- */
  /** Kamyon yanında sen varken yürür; yolda iki kez pusuya düşer. */
  eskortBaslat(ad) { const a = this.arac.find((q) => q.ad === ad); if (!a || this.eskort || this.yagma) return false; a.s = a.s0; a.v = 0; a.dur = 1e9; a.i = 0; this.eskort = { a, can: 100, durum: 'bekle', pusu: [a.s0 - rastgele(120, 160), a.s0 - rastgele(250, 300)], D: [], sira: [] }; const p = this._yer(a.s0, V()); this.c.harita?.isaretEkle(p.x, p.z); return true; }
  eskortBitir() { const E = this.eskort; if (!E) return; E.a.dur = 20; E.a.i = 1; for (const d of E.D) d.olay = null; this.eskort = null; }
  _yer(s, v) { let i = 1; while (i < this.B.length - 1 && this.B[i] < s) i++; return v.lerpVectors(this.Y[i - 1], this.Y[i], kistir((s - this.B[i - 1]) / (this.B[i] - this.B[i - 1]), 0, 1)); }
  _eskortGuncelle(dt) {
    const E = this.eskort, a = E.a, p = a.n.position, o = this.c.oyuncu.konum, u = Math.hypot(o.x - p.x, o.z - p.z); if (E.durum === 'bekle') { if (u < 20) { E.durum = 'yol'; a.dur = 0; this.c.hud.altyazi('ŞOFÖR: Bindim Başkanım. Siz önden gidin, ben arkanızdayım.', 3600); } return; }
    for (let i = E.sira.length - 1; i >= 0; i--) if ((E.sira[i].t -= dt) <= 0) { const s = E.sira.splice(i, 1)[0], y = this.D.yolAgi.acikYer(s.x + isaretliRastgele(6), s.z + isaretliRastgele(6), 10, true)?.clone(); if (y) { y.y = this.D.yukseklik(y.x, y.z); const g = this.c.dalgalar.dogurTur(s.tur, y); g.olay = true; g.sizmaz = true; g.can *= 0.85; g.gorevYeri = p.clone(); g._hedefSec(); E.D.push(g); } break; }
    if (E.pusu.length && a.s < E.pusu[0]) { E.pusu.shift(); const gun = this.c.takvim?.gun ?? 1, n = 4 + Math.min(4, Math.floor(gun / 2)), v = this._yer(Math.max(0, a.s - 46), V()), T = ['piyade', 'kesif', 'piyade', gun > 3 ? 'roketci' : 'piyade', 'kesif', 'komando']; for (let i = 0; i < n; i++) E.sira.push({ t: 0.2 + i * 0.25, tur: T[i % T.length], x: v.x + (i % 2 ? 16 : -16), z: v.z }); this.c.hud.altyazi('ŞOFÖR: Pusu! Yol kesik, duruyorum!', 3200); }
    const L = E.D.filter((d) => d.canli && d.olay); E.dur = L.length > 0 || E.sira.length > 0 || u > 70; let v = 0; for (const d of L) if (d.konum.distanceToSquared(p) < 1100) v++; if (v) { E.can -= dt * v * 0.62; if (Math.random() < dt * v * 1.4) { this.c.balistik.parcacikEkle({ konum: p.clone().add(V(isaretliRastgele(1), rastgele(0.8, 2.2), isaretliRastgele(1))), hiz: V(isaretliRastgele(2), 2, isaretliRastgele(2)), renk: new THREE.Color(3, 1.8, 0.5), boyut: 0.4, sure: 0.3, yercekimi: 0.4, surukleme: 0.5 }); ses.isabet?.('metal', p); } }
    if (E.can <= 0) { this.c.havaDestegi._patlamaEfekti(p.clone(), 8); this.c.hud.bildirim('ARAÇ VURULDU', 'Yük yolda yandı', 'uyari', 5200, 'eskort'); a.s = 0; a.dur = 60; a.i = 0; a.n.visible = false; for (const d of E.D) d.olay = null; this.eskort = null; return; }
    if (a.s <= 1) { this.ulasan++; for (const d of E.D) d.olay = null; a.dur = 30; a.i = 0; this.eskort = null; }
  }

  /* ---------------- yoldaki araçlar ---------------- */
  _aracKur() {
    if (!this.S) return; const Y = [...this.S.yol, [-85, 434.5], [33, 434.5], [96, 434.5]].map(([x, z]) => V(x, 0, z)); for (const p of Y) p.y = this.D.yukseklik(p.x, p.z); this.Y = Y; this.B = [0]; for (let i = 1; i < Y.length; i++) this.B.push(this.B[i - 1] + Y[i].distanceTo(Y[i - 1])); const s_ = (x) => this.B[Y.findIndex((p) => p.x === x)], bor = s_(-85), pet = s_(33);
    const ek = (ad, f, d, s0, v) => { const n = parcaGrubu(f, ad); n.rotation.order = 'YXZ'; n.visible = false; this.c.motor.sahne.add(n); this.c.motor.golge?.hareketli.add(n); kipirdar(n); this.arac.push({ ad, n, d, s: s0, s0, v: 0, hiz: v, yon: 1, dur: 0, i: 0, kes: 0 }); };
    ek('servis', (K) => { K.it(0, 0.05, 0); A.minibus(K, 0xe8e4d6, 0x1d4a34, '63 İŞ 014'); K.cek(); }, [[pet, 9], [bor, 9], [0, 26], [bor, 9]], 20, 12.5);
    ek('cevher', (K) => { K.it(0, 0.05, 0); A.askeriKamyon(K, '63 BOR 40', true); K.kure(1, 0, 1.55, -1.35, 'duz', 0xeeebe0, { o: [0.98, 0.62, 1.75], s: 16 }); for (let i = 0; i < 14; i++) kaya(K, Math.sin(i * 2.4) * 0.62, 1.95 + (i % 3) * 0.05, -1.35 + Math.cos(i * 1.9) * 1.1, 0.2 + (i % 3) * 0.06, 0xe4dfd0, i); K.cek(); }, [[0, 30], [bor, 34]], bor, 10.5);
    ek('tanker', (K) => { K.it(0, 0.05, 0); A.askeriKamyon(K, '63 KDR 21', true); K.silindir(0.98, 0.98, 4.3, 0, 2.05, -1.3, 'saten', 0xd9d6cb, { rx: PI / 2, s: 28 }); for (const q of [-3.4, -1.3, 0.8]) K.simit(1.0, 0.05, 0, 2.05, q, 'metal', 0x7c8482, { s: 26 }); K.kutu(0.02, 0.3, 3.4, 0.985, 2.05, -1.3, 'saten', 0xb5342b); K.kutu(0.02, 0.3, 3.4, -0.985, 2.05, -1.3, 'saten', 0xb5342b); K.silindir(0.3, 0.3, 0.22, 0, 3.08, -1.3, 'metal', 0x59605d, { s: 16 }); K.cek(); }, [[0, 26], [pet, 38]], pet, 10);
  }
  _aracGuncelle(dt) {
    const o = this.c.oyuncu.konum, son = this.B.at(-1), dur = this.yagma && !this.yagma.kacti, q = this._aq ??= V(); this.arac.forEach((a, no) => {
      const [h, bek] = a.d[a.i]; if (a.dur > 0) { a.dur -= dt; a.v = 0; if (a.dur <= 0) { a.i = (a.i + 1) % a.d.length; } } else { const f = h - a.s, yon = Math.sign(f) || 1; a.yon = yon; let en = Math.min(a.hiz, 1.2 + Math.abs(f) * 0.55); /* önüne çıkana çarpmaz */ const dx = o.x - a.n.position.x, dz = o.z - a.n.position.z, ile = Math.sin(a.n.rotation.y) * dx + Math.cos(a.n.rotation.y) * dz; if (ile > 0 && ile < 13 && Math.abs(Math.cos(a.n.rotation.y) * dx - Math.sin(a.n.rotation.y) * dz) < 2.6) en = 0; if (dur && a.s > 330) en = 0; if (this.eskort?.a === a) en = this.eskort.dur ? 0 : Math.min(en, 6.5); a.v += kistir(en - a.v, -9 * dt, 3.2 * dt); a.s = kistir(a.s + yon * a.v * dt, 0, son); if (Math.abs(f) < 0.7) { a.dur = bek; a.v = 0; if (a.ad === 'servis') this._servisVardi(h); } }
      let i = 1; while (i < this.B.length - 1 && this.B[i] < a.s) i++; const p0 = this.Y[i - 1], p1 = this.Y[i], t = kistir((a.s - this.B[i - 1]) / (this.B[i] - this.B[i - 1]), 0, 1), n = a.n; q.lerpVectors(p0, p1, t); const gor = Math.hypot(q.x - o.x, q.z - o.z) < 230; if (n.visible !== gor) n.visible = gor; const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z) + (a.yon < 0 ? PI : 0), sag = 1.75; q.x -= Math.cos(yaw) * sag; q.z += Math.sin(yaw) * sag; n.position.x = q.x; n.position.z = q.z; if (!gor) { n.rotation.y = yaw; return; }
      n.position.y = this.D.yukseklik(q.x, q.z) + 0.09; const f = Math.atan2(Math.sin(yaw - n.rotation.y), Math.cos(yaw - n.rotation.y)); n.rotation.y += f * Math.min(1, dt * 2.4); const s = Math.sin(n.rotation.y) * 2.2, c = Math.cos(n.rotation.y) * 2.2; n.rotation.x = -Math.atan2(this.D.yukseklik(q.x + s, q.z + c) - this.D.yukseklik(q.x - s, q.z - c), 4.4); void no;
    });
  }
  _servisVardi(h) { if (h <= 0) return; const k = h === this.arac[0].d[0][0] ? 'petrol' : 'bor', t = this.T[k], en = this.gerek(k); if (t.korku > 0 || t.kapali) return; if (t.isci < en) t.isci = Math.min(en, t.isci + [1, 4, 7][t.ucret]); }

  /* ---------------- içerideki insanlar ---------------- */
  _isciKur(k) { const H = this.c.halk; if (!H?.siviller || this.isciler[k].length) return; this.S.noktalar[k].isci.forEach((yol, i) => { const Y = yol.map((p) => { const q = this.D.yolAgi.acikYer(p.x, p.z, 7, true)?.clone() ?? p.clone(); q.y = this.D.yukseklik(q.x, q.z); return q; }), kisi = yetkiliKisi(`${k}Isci${i % 4 + 1}`); if (!kisi) return; const s = new Sehirli('isci', this.D, { kisi, yol: Y }); s.dogur(Y[0].clone()); s.konum.copy(Y[0]); s.resmi = 'sanayiIsci'; s.tesisIsci = k; H.siviller.push(s); this.isciler[k].push(s); }); }

  /* ---------------- akış ---------------- */
  guncelle(dt) {
    const c = this.c; if (!this.S || c.modAdi !== 'cephe') return; this.S.guc ??= { bor: 1, petrol: 1 };
    if (this._ilk && c.birlik?.askerler.length) { this._ilk = false; for (const k in this.T) for (let i = this.muhafizlar(k).length; i < 2; i++) this.muhafizAl(k, true); }
    const o = c.oyuncu.konum; if (this.eskort) this._eskortGuncelle(dt); this._aracGuncelle(dt); if (this.yagma) this._yagmaGuncelle(dt); else if (this.gelebilir && (this.sonraki -= dt) <= 0) { if (!this.yagmaBaslat()) this.sonraki = 60; }
    for (const k in this.T) { const t = this.T[k]; if (t.korku > 0) t.korku -= dt; this.S.guc[k] = this.yagma?.k === k && this.yagma.icerde ? 0 : t.kapali || t.durum < 12 ? 0 : 0.35 + 0.65 * kistir(t.isci / this.gerek(k), 0, 1); }
    if (o.z > 250 && !this.isciler.bor.length) this._isciKur('bor'); else if (o.z > 250 && !this.isciler.petrol.length) this._isciKur('petrol'); this._duman(dt, o);
    if ((this._s = (this._s ?? 0) - dt) > 0) return; const g = 1; this._s = g; for (const k in this.T) { const t = this.T[k]; this.birikim += this.net(k) / 60 * g; if (!t.kapali) t.durum = Math.max(0, t.durum - VARDIYA[t.vardiya][2] / 60 * g * 2.2); if (Math.random() < g / 90 * [2.4, 0.5, 0.15][t.ucret]) t.isci = Math.max(4, t.isci - 1); if (t.durum < 35 && !t.uy) { t.uy = true; c.hud.altyazi(`${TESISLER[k].kim}: Makineler dökülüyor Başkanım. Bakım parası çıkarsanız iyi olur.`, 4600); } else if (t.durum > 60) t.uy = false; } this.birikim += this.disGelir / 60 * g;
    if ((this.odeS += g) >= 20) { this.odeS = 0; const n = Math.floor(this.birikim); if (n > 0) { this.birikim -= n; this.toplam += n; this.ozetP += n; oyun.paraEkle(n, 'sanayi'); } else if (n < 0) { oyun.paraHarca(Math.min(-n, oyun.kunye.para)); this.birikim -= n; } }
    if ((this.ozetS -= g) <= 0) { this.ozetS = 300; if (this.ozetP > 0) c.hud.bildirim('MADEN VE PETROL', `Son beş dakikada +${this.ozetP.toLocaleString('tr-TR')} ₺`, 'basari', 3800, 'sanayi'); this.ozetP = 0; }
  }
  _duman(dt, o) {
    const S = this.S; if (!S.nesne.visible) return; const B = this.c.balistik, G = S.guc, F = this._f ??= [new THREE.Color(3.4, 1.5, 0.3), new THREE.Color(2.6, 0.8, 0.12), new THREE.Color(0x8f8c86), new THREE.Color(0xc9c4b6), new THREE.Color(0x2c2926)]; if (Math.random() < dt * 7 * G.bor) B.parcacikEkle({ konum: S.bacaBor.clone(), hiz: V(rastgele(0.5, 1.4), 2.6, isaretliRastgele(0.6)), renk: F[2], boyut: rastgele(2.4, 4), sure: 6.5, yercekimi: -0.03, surukleme: 0.35 });
    if (Math.abs(o.x - S.alevYeri.x) + Math.abs(o.z - S.alevYeri.z) < 330) { if (Math.random() < dt * 26 * G.petrol) B.parcacikEkle({ konum: S.alevYeri.clone().add(V(isaretliRastgele(0.2), 0, isaretliRastgele(0.2))), hiz: V(rastgele(0.5, 1.5), rastgele(3.4, 5.5), isaretliRastgele(0.5)), renk: F[Math.random() < 0.5 ? 0 : 1], boyut: rastgele(0.9, 1.9), sure: rastgele(0.35, 0.75), yercekimi: -0.1, surukleme: 0.6 }); if (Math.random() < dt * 3 * G.petrol) B.parcacikEkle({ konum: S.alevYeri.clone().add(V(0.8, 3.4, 0)), hiz: V(1.3, 2.2, 0), renk: F[4], boyut: 2.2, sure: 4, yercekimi: -0.03, surukleme: 0.4 }); }
    const d = S.damper; if (d.hareket > 2 && Math.random() < dt * 9) B.parcacikEkle({ konum: d.kok.position.clone().add(V(isaretliRastgele(1.4), 0.4, isaretliRastgele(1.4))), hiz: V(isaretliRastgele(0.9), 0.7, isaretliRastgele(0.9)), renk: F[3], boyut: rastgele(1.4, 2.6), sure: 2.4, yercekimi: -0.01, surukleme: 1 });
    for (const k in this.T) if (this.T[k].durum < 40 && Math.random() < dt * 4) { const h = S.noktalar[k].hedef[1]; B.parcacikEkle({ konum: h.clone().setY(6), hiz: V(0.7, 2.4, 0.2), renk: F[4], boyut: 3, sure: 5, yercekimi: -0.03, surukleme: 0.4 }); }
  }

  durumuVer() { return { T: Object.values(this.T).map((t) => ({ k: t.k, kat: t.kat, i: t.isci, d: +t.durum.toFixed(1), u: t.ucret, v: t.vardiya, x: t.kapali ? 1 : 0, q: Math.round(t.korku) })), s: Math.round(this.sonraki), t: this.toplam, o: this.onlenen, l: this.ulasan, m: 1 }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; for (const q of k.T ?? []) if (this.T[q.k]) Object.assign(this.T[q.k], { kat: kistir(q.kat ?? 1, 1, 5), isci: q.i ?? 26, durum: q.d ?? 90, ucret: q.u ?? 1, vardiya: q.v ?? 0, kapali: !!q.x, korku: q.q ?? 0 }); this.sonraki = Math.max(120, k.s ?? 300); this.toplam = k.t ?? 0; this.onlenen = k.o ?? 0; this.ulasan = k.l ?? 0; if (k.m) this._ilk = false; }
}
