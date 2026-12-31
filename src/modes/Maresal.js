/* ============================================================
   Maresal.js — KARŞI TARAFIN KOMUTANI

   Volkarya'yı, bizim oyuncunun bizi yönettiği gibi yöneten bir
   akıl. Zar atmaz: kaynağına bakar, hattımızı okur, generaline
   görev verir, baskını canlı izleyip karar değiştirir, sonucu
   aklında tutar.

   Kaynaklar  : er, mühimmat, yakıt, moral. Tesisler üretir;
                vurulan tesis üretmez (cephanelik, akaryakıt,
                radar, telsiz direği).
   Generaller : üç üslup. Kim başarılıysa ona daha çok iş düşer.
   Plan       : hangi gedik zayıf, hangisinden geçilebilmiş, gece
                mi gündüz mü, topçu ya da hava hazırlığı gerekir mi?
   Baskında   : asıl kol erirse ağırlığı kaydırır, gedik açılırsa
                yedeği sürer, iş yürümüyorsa birliğini geri çeker.
   Ülkesinde  : sarayı, kışlası, hava üssü arasında gidip gelir;
                garnizon onu korur. Vurulursa ordusu başsız kalır.
   ============================================================ */

import { jetPilotu } from '../entities/HeliMurettebat.js';
import * as THREE from 'three';
import { HILE } from '../core/HileDurumu.js';
import { ses } from '../core/Audio.js';
import { kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { oyun } from '../core/GameState.js';
import { ayarlar } from '../core/Settings.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { askeriKamyon } from '../world/Araclar.js';
import { KESIMLER, kesimBul } from '../entities/Taktik.js';
import { Ucus } from '../entities/Ucus.js';
import { dusmanJetiYap, dusmanHelikopteriYap } from '../entities/HavaAraclari.js';
import { HeliUcus, HavaSavunma, Roketler } from '../entities/DusmanHava.js';
import { Sehirli } from '../entities/Civilian.js';
import { sancakDokusu, volkaryaCiz } from '../world/Sancak.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const GENERALLER = [
  { ad: 'General Taso', uslup: 'yigin', soz: 'Tek noktaya, bütün ağırlıkla.' },
  { ad: 'General Kest', uslup: 'sizma', soz: 'Karanlıkta, dağınık ve sessiz.' },
  { ad: 'General Halvek', uslup: 'ates', soz: 'Önce ateş, sonra piyade.' }
];
const MARESALLER = ['Mareşal Dreth', 'Mareşal Orvan', 'Mareşal Silke', 'Mareşal Varro'];
const TESIS_ETKI = { cephane: 'Topçusu ve roketçisi azalacak', vdemir: 'Yeni mermi ve zırh dökemeyecekler', vpetrol: 'Uçaklarının ve tanklarının yakıtı kesildi', yakit: 'Uçak ve kamyon kaldıramayacak', viha: 'İnsansız uçakları kalkamayacak', radar: 'Hava savunması kör kaldı', telsiz: 'Baskını canlı yönetemeyecek', kartal1: 'Yüksekten gelen füzeye bir göz eksik', kartal2: 'Yüksekten gelen füzeye bir göz eksik', atmaca1: 'Alçaktan bir gedik açıldı', atmaca2: 'Alçaktan bir gedik açıldı', atmaca3: 'Şehir kapısı alçaktan açıkta' };

export class Maresal {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.u = this.D.ulke; const m = cephe.motor;
    this.jetler = this.u.meydanlar.slice(0, 4).map((q) => { const j = new Ucus(jetPilotu(dusmanJetiYap(), this.D), { dunya: this.D, motor: m, meydan: q, hiz: 88, can: 520, kalin: 1.25 }); j.olaylar.dusuyor = () => this._dustu('DÜŞMAN UÇAĞI VURULDU', 1800); j.olaylar.carpti = (_, k) => cephe.havaDestegi._patlamaEfekti(k, 15); return j; });
    { const P = this.u.helipist, P2 = P.clone(); P2.x -= 22; P2.z -= 10; this.heliler = [P, P2].map((park) => { const h = new HeliUcus(jetPilotu(dusmanHelikopteriYap(), this.D), { dunya: this.D, motor: m, park, can: 640 }); h.olaylar.dusuyor = () => this._dustu('KUZGUN DÜŞÜYOR', 1500); h.olaylar.carpti = (_, k) => cephe.havaDestegi._patlamaEfekti(k, 13); h.olaylar.cekildi = () => cephe.hud.bildirim('KUZGUN ÇEKİLİYOR', 'Ağır isabet aldı', 'basari', 3200, 'kuzgun'); return h; }); this.heli = this.heliler[0]; }
    /** Karşının bütün uçanları: savunmalar, mermiler, füzeler bu listeye bakar. */ this.havaAraclari = [...this.jetler, ...this.heliler];
    for (const a of this.havaAraclari) { a.nesne.userData.hava = a; a.nesne.traverse((n) => { if (n.isMesh) { n.userData.hava = a; n.userData.yuzey = 'metal'; } }); }
    this.roket = new Roketler(m);
    const biz = this.D.ucaksavarlar ?? [];
    this.bizimSavunma = new HavaSavunma(biz, () => this.havaAraclari, { menzil: 240, isabet: 0.15, hasar: 15 });
    this.onunSavunmasi = new HavaSavunma(this.u.ucaksavarlar, () => { const h = cephe.havaDestegi, L = [h.ucus], pl = cephe.pilot?.hedef; if (pl) L.push(pl); L.push(...(cephe.pilot?.eskort?.hedefler ?? [])); if (h.aktif && h.turAnahtari === 'helikopter' && h.helikopterDurum === 'gorev') L.push({ p: h.helikopter.position, havada: true, canli: true, hasarAl() {} }); return L; }, { menzil: 210, isabet: 0.1, hasar: 15 });
    this._konvoyKur(); this.halk = []; this.sifirla();
    for (const t of this.u.tesisler) if (t.enCan) this.u.etkilesimler.push({ tur: 'sabotaj', tesis: t, konum: t.konum.clone(), yaricap: t.r + 2.5, metin: `PATLAYICI YERLEŞTİR · ${t.ad}` });
    this.u.etkilesimler.push({ tur: 'volkBayrak', konum: V(0, 3, -1164), yaricap: 3.6, metin: 'BAYRAĞI İNDİR' }, { tur: 'ganimet', konum: V(-182, 3, -1200), yaricap: 3, metin: 'VOLKARYA CEPHANESİNİ AL' }, { tur: 'ganimet', konum: V(-165, 3, -1200), yaricap: 3, metin: 'VOLKARYA CEPHANESİNİ AL' });
    const esk = this.u.etkilesimBul.bind(this.u); this.u.etkilesimBul = (k) => { const e = esk(k); if (!e) return null; if (e.tur === 'sabotaj' && (e.tesis.can <= 0 || e.tesis.fitil)) return null; if (e.tur === 'volkBayrak' && this.fetih) return null; return e; };
  }

  sifirla() {
    this.er = 120; this.muhimmat = 90; this.yakit = 90; this.moral = 70; this.gun = 1; this.ateskes = 0; this.adNo = 0; this.vekil = 0; this.fetih = false; this.maresalOldu = false; this.maresalN = null; this.yer = 'saray'; this.yerSure = 60;
    this.gedik = Object.fromEntries(KESIMLER.map((k) => [k.x, { not: 0, n: 0 }])); this.gen = GENERALLER.map((g) => ({ ...g, n: 1, not: 0.5, sag: true })); this.gunluk = []; this.baskin = null; this.akinS = rastgele(150, 240); this.akinNo = 0; this.taarruzS = 0; this.garnizonAcik = false; this.garnizon = [];
    for (const t of this.u.tesisler) { if (t.enCan) t.can = t.enCan; t.onarim = 0; this.u.yaraKapat(t); } this._bayrakYaz(false);
  }
  get ad() { return this.vekil > 0 ? 'Vekil komutan' : MARESALLER[this.adNo % MARESALLER.length]; }
  tesis(id) { return this.u.tesisler.find((t) => t.id === id); }
  ayakta(id) { return (this.tesis(id)?.can ?? 1) > 0; }

  /* ============================================================
     Baskın planı
     ============================================================ */
  /** Hattımızın okunuşu: her kesimde kaç silah var? */
  _hattiOku() {
    const S = Object.fromEntries(KESIMLER.map((k) => [k.x, 0])); for (const a of this.c.birlik?.askerler ?? []) if (a.sahadaMi && a.konum.z < 60) S[kesimBul(a.savunma?.x ?? a.emirNoktasi?.x ?? a.nobetNoktasi?.x ?? a.konum.x).x] += a.turAnahtari === 'makineli' ? 1.8 : 1;
    /* komutanı ancak son görüldüğü yerden hesaba katar */ const A = this.c.algi, o = A?.son.yer; if (A?.bilinen(240) && o.z > -20 && o.z < 70) S[kesimBul(o.x).x] += 2.6; return S;
  }
  planla(dalga, plan) {
    if (this.c.modAdi !== 'cephe') return plan; const Z = this.D.zaman, gece = Z?.karanlikMi, S = this._hattiOku(), kor = !this.ayakta('radar') || this.vekil > 0;
    /* general seçimi: başarısı yüksek olan, ama hepsine de şans */
    const top = this.gen.reduce((a, g) => a + g.n, 0); let g = null, en = -1e9; for (const q of this.gen) { if (!q.sag) continue; let p = q.not + 0.55 * Math.sqrt(Math.log(top + 1) / q.n) + Math.random() * 0.12; if (q.uslup === 'sizma') p += gece ? 0.35 : -0.12; if (q.uslup === 'ates' && (this.muhimmat < 25 || !this.ayakta('cephane'))) p -= 0.8; if (p > en) { en = p; g = q; } } g ??= this.gen[0];
    /* gedik seçimi: zayıf yer + geçmiş deneyim. Radar körse tahmin yürütür. */
    const L = KESIMLER.filter((k) => dalga > 2 || Math.abs(k.x) < 100).map((k) => { const d = this.gedik[k.x]; return { x: k.x, p: (kor ? Math.random() * 3 : -S[k.x] * 0.55) + d.not * 1.6 + (d.n ? 0 : 0.5) - Math.abs(k.x) / 160 + Math.random() * 0.8 }; }).sort((a, b) => b.p - a.p), asil = L[0].x, oy = L[1].x;
    const guc = kistir(0.62 + this.er / 230 + (this.moral - 60) / 300 - (this.vekil > 0 ? 0.18 : 0), 0.5, 1.28); plan.adet = Math.max(5, Math.round(plan.adet * guc)); plan.general = g.ad; plan.uslup = g.uslup;
    plan.baskin = { asil, oyalama: oy, oran: { yigin: 0.8, sizma: 0.44, ates: 0.64 }[g.uslup], saat: null };
    plan.tur = g.uslup === 'yigin' ? { zirhli: 1.7, agirSilah: 1.4, piyade: 1.3, kesif: 0.6 } : g.uslup === 'sizma' ? { komando: 2.4, kesif: 1.6, keskinNisanci: 1.5, zirhli: 0.3, agirSilah: 0.5 } : { roketci: 2, piyade: 1.3, bombaci: 0.5 };
    if (!this.ayakta('cephane') || this.muhimmat < 15) { plan.tur.roketci = 0.15; plan.tur.zirhli = 0.5; }
    /* hazırlık: topçu ve hava, kaynağa göre */
    /* her üçüncü baskın büyük taarruzdur: topçu, uçak, helikopter, zırhlı ve piyade birlikte gelir */
    plan.buyuk = dalga >= 3 && dalga % 3 === 0 && this.vekil <= 0 && this.er > 34; if (plan.buyuk) { plan.adet = Math.round(plan.adet * 1.45); plan.dogmaAraligi *= 0.7; plan.baskin.oran = 0.6; }
    plan.topcu = 0; plan.hava = null; if (dalga >= 2 && this.muhimmat > 22 && this.ayakta('cephane') && Math.random() < (plan.buyuk ? 1 : g.uslup === 'ates' ? 0.85 : 0.4)) { plan.topcu = Math.min(12, (plan.buyuk ? 6 : 3) + (dalga * 0.6 | 0)); }
    if (dalga >= 2 && this.yakit > 26 && this.ayakta('yakit')) { const r = Math.random(), jet = this.jetler.some((j) => j.hazir), h = this.heliler.some((q) => q.hazir); if (jet && r < (g.uslup === 'ates' ? 0.6 : 0.36)) plan.hava = 'jet'; else if (h && r < (g.uslup === 'sizma' ? 0.85 : 0.7)) plan.hava = dalga >= 5 && g.uslup === 'sizma' ? 'indirme' : 'kuzgun'; }
    plan.cepheGenerali = dalga % 3 === 0 && Math.random() < 0.8; plan.yedek = dalga >= 3 && this.er > 45 ? 4 + (dalga * 0.4 | 0) + (plan.buyuk ? 4 : 0) : 0; return plan;
  }

  /** Kamyonların indirdiği yer: asıl kol için. */
  dogmaNoktasi(v) { const k = this.konvoy.find((q) => q.durum === 'bekle'); if (!k || Math.random() > 0.55 || this.c.modAdi !== 'cephe') return null; const p = k.n.position; v.set(p.x + isaretliRastgele(5), 0, p.z + rastgele(2, 7)); const y = this.D.yolAgi.acikYer(v.x, v.z, 8, true); if (y) v.copy(y); v.y = this.D.yukseklik(v.x, v.z); return v; }

  basladi(dalga, plan) {
    if (this.c.modAdi !== 'cephe') return; this.er = Math.max(0, this.er - plan.adet); this.baskin = { plan, basla: plan.adet, enZ: {}, t: 0, karar: 6, kaydi: 0, is: [] }; const B = this.baskin, x = plan.baskin?.asil ?? 0;
    if (plan.topcu) { this.muhimmat -= plan.topcu * 1.6; B.is.push([3, () => { this.c.hud.bildirim('TOPÇU ATEŞİ', 'Sipere gir, mermiler geliyor', 'tehlike', 4200, 'topcu'); this._topcu(x, plan.topcu); }]); }
    if (plan.buyuk) { this.c.hud.bildirim('BÜYÜK TAARRUZ', `${plan.general} bütün kolları birden sürüyor`, 'tehlike', 6500, 'taarruz'); ses.siren(V(0, 4, 20), 10); const n = Math.min(3, 1 + (dalga / 5 | 0)); for (let i = 0; i < n; i++) B.is.push([6 + i * 11, () => this._jetKaldir(x)]); B.is.push([20, () => this._kuzgun(x, false)]); if (dalga >= 6) B.is.push([34, () => this._kuzgun(-x, true)]); if (this.muhimmat > 30) B.is.push([14, () => this.c.dusmanFuze.salvo(2)]); }
    else if (plan.hava === 'jet') B.is.push([rastgele(2, 10), () => this._jetKaldir(x)]); if (plan.hava === 'kuzgun') B.is.push([rastgele(4, 16), () => this._kuzgun(x, false)]); if (plan.hava === 'indirme') B.is.push([rastgele(6, 18), () => this._kuzgun(x, true)]);
    if (plan.cepheGenerali) B.is.push([4, () => { const y = this.D.yolAgi.acikYer(isaretliRastgele(14), -128, 10, true); if (!y) return; const d = this.c.dalgalar.dogurTur('subay', y, { nobet: true, gorus: 30 }); d.sizmaz = true; d.general = this.gen.find((q) => q.ad === plan.general); d.nobet.x = y.x; B.general = d; this.c.hud.bildirim('DÜRBÜNDE BİR GENERAL VAR', `${plan.general} baskını hattın karşısından yönetiyor. Vurulursa baskın çözülür.`, 'uyari', 6500, 'general'); }]);
    this.soyle(rastgeleSec([`${plan.general}, ${this._yer(x)} üzerine yüklen.`, `Hedef ${this._yer(x)}. ${this.gen.find((q) => q.ad === plan.general)?.soz ?? ''}`]), 0.55);
  }
  _yer(x) { return KESIMLER.find((k) => k.x === x)?.ad.toLocaleLowerCase('tr-TR') ?? 'ana geçit'; }
  /** Yakalanan telsiz konuşması. */
  soyle(m, sans = 1) { if (Math.random() > sans || !this.ayakta('telsiz')) return; ses.telsiz?.(true); setTimeout(() => ses.telsiz?.(false), 500); this.c.hud.altyazi(`${this.ad.toLocaleUpperCase('tr-TR')} (yakalanan telsiz): ${m}`, 4600); }

  /** Baskın sürerken: beş saniyede bir bakar, gerekirse planı bozar. */
  _yonet(dt) {
    const d = this.c.dalgalar; /* kayıttan açılan baskın: komuta kaldığı yerden sürer */ if (!this.baskin && d.dalgaDurumu === 'aktif' && d.plan?.baskin && this.c.modAdi === 'cephe') this.baskin = { plan: d.plan, basla: Math.max(d.dalgaToplam || 0, d.aktifSayi + d.dogacakKalan), enZ: {}, t: 40, karar: 12, kaydi: 1, is: [] }; const B = this.baskin; if (!B) return; if (d.dalgaDurumu !== 'aktif') { this._bitti(); return; } B.t += dt; for (let i = B.is.length - 1; i >= 0; i--) if (B.t >= B.is[i][0]) { const f = B.is[i][1]; B.is.splice(i, 1); f(); }
    const L = d.aktifDusmanlar.filter((q) => !q.garnizon && !q.olay && !q.uzakta); for (const q of L) { const k = kesimBul(q.gecit ?? q.konum.x).x; B.enZ[k] = Math.max(B.enZ[k] ?? -200, q.konum.z); } if (B.general && !B.general.canli && !B.generalOldu) { B.generalOldu = true; const g = B.general.general; if (g) { g.not = 0.2; g.n++; } this.moral -= 14; this.c.hud.bildirim('GENERAL VURULDU', 'Başsız kalan birlik çözülüyor', 'basari', 5200, 'general'); this._geriCek('Komutasız kaldık, geri çekilin!'); return; }
    /* son kalan yalnız generalse o da döner */
    if (L.length === 1 && L[0] === B.general && d.dogacakKalan <= 0) { B.general.nobet = null; B.general.geriCekil = true; }
    /* çekilenleri MangaAkli._gidenler kaldırır */
    if ((B.karar -= dt) > 0 || B.cekildi) return; B.karar = this.vekil > 0 ? 11 : 5; if (!this.ayakta('telsiz')) return;
    const x = B.plan.baskin.asil, kol = L.filter((q) => kesimBul(q.gecit ?? q.konum.x).x === x), kalan = L.length + d.dogacakKalan, kayip = 1 - kalan / B.basla, ic = Math.max(-200, ...Object.values(B.enZ)), S = this._hattiOku();
    /* gedik açıldı: yedeği sür */
    if (B.plan.yedek && (B.enZ[x] ?? -200) > 26 && kayip < 0.7) { d.dogacakKalan += B.plan.yedek; B.basla += B.plan.yedek; this.er -= B.plan.yedek; B.plan.yedek = 0; this.soyle('Gedik açıldı. Yedeği sürün, durmayın!'); return; }
    /* asıl kol eridi: ağırlığı en zayıf kesime kaydır */
    if (B.kaydi < 2 && B.t > 24 && kayip > 0.28 && kol.length <= 2 && d.dogacakKalan > 3 && (B.enZ[x] ?? -200) < 8) { const y = KESIMLER.filter((k) => k.x !== x && (d.dalga > 2 || Math.abs(k.x) < 100)).sort((a, b) => S[a.x] - S[b.x])[0].x; B.plan.baskin.asil = y; B.kaydi++; for (const q of L) if (q.konum.z < -24 && !q.nobet) { q.gecit = y; q._hedefSec(); } this.gedik[x].not -= 0.12; this.soyle(`${this._yer(x)[0].toLocaleUpperCase('tr-TR') + this._yer(x).slice(1)} tutmuş. Ağırlığı ${this._yer(y)} tarafına verin.`); return; }
    /* yürümüyor: kalanı kurtar */
    if (B.t > 40 && kayip > 0.72 && ic < 14 && kalan >= 2 && this.moral < 92) { this._geriCek('Yeter, birlikler geri çekilsin.'); }
  }
  _geriCek(m) { const d = this.c.dalgalar, B = this.baskin; if (B.cekildi) return; B.cekildi = true; this.er += d.dogacakKalan; d.dogacakKalan = 0; for (const q of d.aktifDusmanlar) if (!q.garnizon && q.konum.z < 22) { q.nobet = null; q.geriCekil = true; q.toplan = null; q._hedefSec(); } this.soyle(m); setTimeout(() => this.c.hud.bildirim('DÜŞMAN ÇEKİLİYOR', 'Kalanlar geçide doğru kaçıyor', 'basari', 4200, 'cekilme'), 1500); }
  _bitti() { const B = this.baskin; this.baskin = null; const ic = Math.max(-200, ...Object.values(B.enZ)), g = this.gen.find((q) => q.ad === B.plan.general), not = kistir((ic + 20) / 95, 0, 1); for (const [x, z] of Object.entries(B.enZ)) { const q = this.gedik[x]; if (!q) continue; q.n++; q.not += (kistir((z + 10) / 80, 0, 1) - 0.3 - q.not) * 0.4; } if (g && !B.generalOldu) { g.n++; g.not += (not - g.not) * 0.4; } this.moral = kistir(this.moral + (not > 0.5 ? 5 : -4), 15, 100); this.gunluk.push({ dalga: this.c.dalgalar.dalga, ic: Math.round(ic), general: B.plan.general }); if (this.gunluk.length > 12) this.gunluk.shift(); for (const k of this.konvoy) if (k.durum === 'bekle') { k.durum = 'don'; k.t = 0; } }

  /* ============================================================
     Ateş gücü
     ============================================================ */
  /** Karşı tarafın patlaması: bizi, askerlerimizi ve mevzilerimizi vurur. */
  patla(p, R, hasar) {
    const c = this.c, o = c.oyuncu, G = p.clone().setY(p.y + 0.8), z = ayarlar.zorluk; c.havaDestegi._patlamaEfekti(p, R * 1.25); c._patlama(p, R); const u = o.konum.distanceTo(p), H = o.konum.clone().setY(o.konum.y + 1);
    if (u < R && !o.siginakta && (u < 1.6 || this.D.gorusAcikMi(G, H))) o.hasarAl(hasar * (1 - u / R * 0.75) * z.dusmanHasar, p.clone(), 'patlama'); if (u < 60) o.sarsintiEkle(kistir(1.3 - u / 55, 0.08, 1.2));
    for (const a of c.birlik?.askerler ?? []) { if (!a.canli || a.durumKodu !== 'gorevde' || a.siginakIzni || (a._bs && a.gizli)) continue; const m = a.konum.distanceTo(p); if (m < R && this.D.gorusAcikMi(G, a.konum.clone().setY(a.konum.y + 1))) a._vuran?.(hasar * 0.8 * (1 - m / R * 0.7), p.clone(), 'patlama'); else if (m < R * 2.4) a.bastirmaUygula?.(0.6); }
    c.ozSavunma?.alan(p, R, hasar); c.sanayi?.vuruldu(p, R, hasar);
    for (const m of this.D.ucaksavarlar ?? []) if (m.canli && m.konum.distanceTo(p) < R + 1.5) { m.can -= hasar * 1.4; if (m.can <= 0) { m.canli = false; m.onarim = 240; m.egim.rotation.x = -0.3; c.hud.bildirim('UÇAKSAVAR SUSTU', 'Mevzi onarılana kadar hava savunman eksik', 'tehlike', 5000, 'usavar'); } }
  }
  _topcu(x, n) { const L = (this.c.birlik?.askerler ?? []).filter((a) => a.sahadaMi && Math.abs(a.konum.x - x) < 46 && !a.siginakIzni); for (let i = 0; i < n; i++) setTimeout(() => { if (!this.c.aktif || this.c.duraklatildi) return; const a = L.length ? rastgeleSec(L).konum : V(x, 0, 16), p = V(a.x + isaretliRastgele(11), 0, Math.max(4, a.z + isaretliRastgele(9))); p.y = this.D.yukseklik(p.x, p.z); ses.dusenMermi?.(p); setTimeout(() => { if (this.c.aktif) this.patla(p, 7.5, 58); }, 1300); }, 2600 + i * rastgele(700, 1300)); }
  _jetKaldir(x, hedef = null) {
    const j = this.jetler.find((q) => q.hazir); if (!j || !this.ayakta('yakit')) return false; this.yakit -= 16; const c = this.c, us = (this.D.ucaksavarlar ?? []).filter((m) => m.canli), as = (c.birlik?.askerler ?? []).filter((a) => a.sahadaMi && !a.siginakIzni), T = [];
    const ba = (c.ozSavunma?.L ?? []).filter((b) => b.can > 0), sn = c.sanayi?.hedefler() ?? [], zar = Math.random(); if (hedef) T.push(hedef.clone()); else if (ba.length && zar < 0.26) T.push(rastgeleSec(ba).konum.clone()); else if (sn.length && zar < 0.46) T.push(rastgeleSec(sn).clone()); else if (us.length && zar < 0.62) T.push(rastgeleSec(us).konum.clone()); else { let en = null, s = -1; for (const a of as) { let k = 0; for (const b of as) if (a.konum.distanceToSquared(b.konum) < 200) k++; if (Math.abs(a.konum.x - x) < 30) k += 1; if (k > s) { s = k; en = a; } } const o = c.oyuncu; T.push(Math.random() < 0.3 && c.algi.bilinen(20) && o.konum.z < 90 ? c.algi.son.yer.clone() : (en?.konum ?? V(x, 0, 18)).clone()); }
    T[0].y = this.D.yukseklik(T[0].x, T[0].z); const ok = j.gorevVer({ hedefler: T, adet: 4, gecis: 1, irtifa: 50, aralik: 0.34, yon: { x: 0.15, z: 0.989 }, birak: (n, p, hiz, h) => { const q = h.clone(); q.x += isaretliRastgele(9); q.z += (n - 1.5) * 8; q.y = this.D.yukseklik(q.x, q.z); c.havaDestegi.fuzeAt(p, hiz, q, { yaricap: 8, hasar: 0, dusman: true }); } });
    if (ok) setTimeout(() => { if (!this.c.aktif) return; c.hud.bildirim('HAVA AKINI', 'Radarda Volkarya uçağı var, sipere gir', 'tehlike', 5600, 'hava'); ses.siren(V(0, 4, 30), 7); }, 17000); return ok;
  }
  _kuzgun(x, indir) {
    const heli = this.heliler.find((q) => q.hazir); if (!heli || !this.ayakta('yakit')) return false; this.yakit -= 11; const c = this.c; let yer; if (indir) { const y = this.D.yolAgi.acikYer(rastgeleSec([-96, 96]), 66, 14, true); yer = y ? y.clone() : V(96, 0, 66); } else yer = V(x * 0.7, 0, -36);
    const ok = heli.gorevVer({ tur: indir ? 'indirme' : 'saldiri', yer, sure: 28, kalan: 4, hedef: () => { const o = c.oyuncu; let en = null, u = 95; const bak = (p) => { const d = p.distanceTo(heli.p); if (d < u) { u = d; en = p; } }; if (c.algi.gorur(heli.p, 130)) bak(o.konum); for (const a of c.birlik?.askerler ?? []) if (a.sahadaMi && !a.siginakIzni) bak(a.konum); return en; },
      ates: (h, H) => { const n = H.p.clone(); n.y -= 1; if (H._seri === 8 && Math.random() < 0.35) { this.roket.at(n, h, { hiz: 62, R: 5, hasar: 52, sac: 5, onPatla: (p, R, q) => this.patla(p, R, q) }); H._seri = 0; return; } const u = n.distanceTo(h), s = h.clone().add(V(isaretliRastgele(2.4), 1 + isaretliRastgele(1), isaretliRastgele(2.4))); c.balistik.izEkle(n, s); ses.atis('makineli', n); if (Math.random() < 0.13 * kistir(1.2 - u / 110, 0.3, 1) && this.D.gorusAcikMi(n, h.clone().setY(h.y + 1.2))) { if (h === c.oyuncu.konum) c.oyuncu.hasarAl(9 * ayarlar.zorluk.dusmanHasar, n, 'mermi'); else (c.birlik.askerler.find((a) => a.konum === h))?._vuran?.(12, n); } else if (Math.random() < 0.5) c.balistik.isabetEfekti(V(s.x, this.D.yukseklik(s.x, s.z), s.z), V(0, 1, 0), 'toprak'); },
      indir: (p) => { const y = V(p.x + isaretliRastgele(2), this.D.yukseklik(p.x, p.z), p.z + isaretliRastgele(2)), d = c.dalgalar.dogurTur('komando', y); d.gecit = kesimBul(p.x).x; d.toplan = null; /* zaten arkada: sızma sayılmaz, hattı sırtından vurmaya gider */ d.sizmaz = true; d._kusatmaHedefi = V(p.x * 0.3 + isaretliRastgele(14), 0, 26 + isaretliRastgele(6)); d._kusatmaHedefi.y = this.D.yukseklik(d._kusatmaHedefi.x, d._kusatmaHedefi.z); } });
    if (ok) setTimeout(() => { if (this.c.aktif && heli.havada) c.hud.bildirim(indir ? 'KUZGUN ARKAYA DOLANIYOR' : 'KUZGUN HATTA YAKLAŞIYOR', indir ? 'Gerine asker indirecek' : 'Alçaktan ateş eder, tüfekle de vurulur', 'tehlike', 5600, 'kuzgun'); }, 9000); return ok;
  }
  /* ------------------------------------------------------------
     Hava akınları baskını beklemez: hat sakinken de kalkarlar.
     Uçak hattı, bataryaları, madeni ya da petrol sahasını arar;
     Kuzgun mevzilere alçaktan iner. Yakıtı ve sağlam uçağı kadar.
     ------------------------------------------------------------ */
  _akin(dt) {
    const c = this.c; if (HILE.dalgaYok || this.ateskes > 0 || this.vekil > 0 || c.devlet?.yonetimde || c.isgal.surer || c.uyuyor || this.baskin) return; if ((this.akinS -= dt) > 0) return; const gun = c.takvim?.gun ?? 1; this.akinS = rastgele(170, 300) * (gun > 4 ? 0.8 : 1);
    if (!this.ayakta('yakit') || this.yakit < 24 || c.nukleer?.serpinti.tehlikeli({ x: 0, z: -1320 }, 0.25)) return; const x = rastgeleSec([-58, 0, 58]), r = Math.random(), hz = this.jetler.filter((j) => j.hazir).length; this.akinNo++;
    const jet = r < 0.62 && hz, n = jet ? Math.min(hz, gun > 3 ? 3 : gun > 1 ? 2 : 1 + (Math.random() < 0.4 ? 1 : 0)) : 0; for (let i = 0; i < n; i++) setTimeout(() => c.aktif && !c.bitti && this._jetKaldir(x), i * 6500); const k = !jet || r < 0.22 ? 1 + (gun > 2 && Math.random() < 0.5 ? 1 : 0) : 0; for (let i = 0; i < k; i++) setTimeout(() => c.aktif && !c.bitti && this._kuzgun(i ? -x || 40 : x, false), 1500 + i * 5000);
    this.soyle(rastgeleSec(n > 1 ? ['Filo kalksın. Bataryalarını gözleyin.', 'Uçaklar havaya. Önce radarlarını susturun.'] : ['Tek uçak yeter, yoklayın.', 'Kuzgun hattın üstünden bir geçsin.']), 0.7);
  }
  /** Düşürülen her hava aracı görev hesabına yazılır. */
  _dustu(...a) { this.dusenHava = (this.dusenHava ?? 0) + 1; return this._dustuYaz(...a); }
  _dustuYaz(m, para) { this.moral -= 6; oyun.paraEkle?.(para, 'hava'); this.c.hud.bildirim(m, `+${para} ₺`, 'basari', 4600, 'dustu'); }

  /* ============================================================
     Konvoy: baskından önce geçitten inen kamyonlar
     ============================================================ */
  _konvoyKur() { const M = yapiMalzemeleri(); this.konvoy = [].map((i) => { const g = new THREE.Group(), K = new Kurucu(KATMAN); askeriKamyon(K, 'VK-K ' + (i + 1)); K.bitir(g, M, { ad: 'konvoy' }); g.visible = false; g.rotation.order = 'YXZ'; this.c.motor.sahne.add(g); this.c.motor.golge?.hareketli.add(g); g.traverse((n) => { if (n.isMesh) n.userData.yuzey = 'metal'; }); return { n: g, i, durum: 'yok', s: 0 }; }); const Y = this.u.anaYol; this.yolBoy = [0]; for (let i = 1; i < Y.length; i++) this.yolBoy.push(this.yolBoy[i - 1] + Y[i].distanceTo(Y[i - 1])); }
  _yoldaYer(s, v) { const Y = this.u.anaYol, B = this.yolBoy; let i = 1; while (i < B.length - 1 && B[i] < s) i++; const t = kistir((s - B[i - 1]) / (B[i] - B[i - 1]), 0, 1); v.lerpVectors(Y[i - 1], Y[i], t); v.y = this.D.yukseklik(v.x, v.z) + 0.07; return Math.atan2(Y[i].x - Y[i - 1].x, Y[i].z - Y[i - 1].z); }
  _konvoyGuncelle(dt) {
    const d = this.c.dalgalar, son = this.yolBoy.at(-1), hazirla = this.c.modAdi === 'cephe' && d.dalgaDurumu === 'ara' && d.araSuresi < 15 && d.dogacakKalan > 0 && this.ayakta('yakit') && this.yakit > 6;
    for (const k of this.konvoy) {
      if (k.durum === 'yok') { if (!hazirla) continue; k.durum = 'gel'; k.s = Math.min(son, 330 + k.i * 13); k.hedef = 138 + k.i * 14; k.n.visible = true; if (!k.i) this.yakit -= 3; }
      if (k.durum === 'gel') { k.v = kistir((k.s - k.hedef) * 0.5, 1.2, 14.5); k.s -= k.v * dt; if (k.s <= k.hedef + 0.6) { k.durum = 'bekle'; k.v = 0; } } else if (k.durum === 'don') { k.t += dt; if (k.t > 3 + k.i * 1.5) { k.v = Math.min(13, (k.v ?? 0) + dt * 3); k.s += k.v * dt; if (k.s > Math.min(son - 1, 350)) { k.durum = 'yok'; k.n.visible = false; } } } else if (k.durum === 'bekle' && d.dalgaDurumu !== 'aktif' && d.dalgaDurumu !== 'ara') { k.durum = 'don'; k.t = 0; }
      const a = this._yoldaYer(k.s, k.n.position); const hy = k.durum === 'don' && k.t > 3 ? a : a + PI, f = Math.atan2(Math.sin(hy - k.n.rotation.y), Math.cos(hy - k.n.rotation.y)); k.n.rotation.y += Math.abs(f) > 2 && k.v < 0.2 ? f : f * Math.min(1, dt * 1.6); const on = this.D.yukseklik(k.n.position.x + Math.sin(k.n.rotation.y) * 2.5, k.n.position.z + Math.cos(k.n.rotation.y) * 2.5), ar = this.D.yukseklik(k.n.position.x - Math.sin(k.n.rotation.y) * 2.5, k.n.position.z - Math.cos(k.n.rotation.y) * 2.5); k.n.rotation.x = -Math.atan2(on - ar, 5);
      if (k.v > 4 && Math.random() < dt * 14) this.c.balistik.parcacikEkle({ konum: k.n.position.clone().add(V(isaretliRastgele(1), 0.3, 0)), hiz: V(isaretliRastgele(1), 0.8, isaretliRastgele(1)), renk: new THREE.Color(0x9a8a68), boyut: rastgele(1, 2.2), sure: 2, yercekimi: -0.02, surukleme: 1 });
    }
  }

  /* ============================================================
     Ülke savunması ve gündelik gidiş geliş
     ============================================================ */
  _garnizonPlani() { const n = this.u.noktalar, P = []; const ek = (t, x, z, ek_ = {}) => P.push({ t, x, z, ...ek_ }); for (const x of [-7, 7]) { ek('piyade', x, -999); ek('piyade', x * 1.6, -1004); } ek('zirhli', 0, -1012); for (const x of [-14, 14]) ek('piyade', x, -1082); ek('keskinNisanci', -26, -1106); for (const x of [-8, 8]) { ek('piyade', x, -1161); ek('zirhli', x * 1.8, -1168); } ek('komando', n.harekat.x, n.harekat.z, { ic: true }); for (let i = 0; i < 4; i++) ek(i ? 'piyade' : 'roketci', n.ictima.x - 9 + i * 6, n.ictima.z + (i % 2) * 5); ek('piyade', -150, -1198); ek('komando', -180, -1196); ek('piyade', 140, -1194); ek('piyade', 160, -1174); ek('roketci', 120, -1210); for (const x of [-72, -36, 36, 72]) ek(x === 36 ? 'agirSilah' : 'piyade', x, -1332); ek('komando', 60, -1252); /* atom enstitüsü */ for (const [t, x, z] of [['piyade', 196, -1236], ['piyade', 216, -1236], ['zirhli', 207, -1230], ['komando', 176, -1260], ['piyade', 228, -1284]]) ek(t, x, z); for (const p of n.atomIc) ek('komando', p.x, p.z, { ic: p.y + 0.1 }); return P; }
  _garnizonGuncelle(dt) {
    const d = this.c.dalgalar; if ((this._oz = (this._oz ?? 0) - dt) <= 0) { /* oyuncu gelmese de ordusu gelebilir */ this._oz = 0.5; this._enIleri = this.c.oyuncu.konum.z; for (const a of this.c.birlik?.askerler ?? []) if (a.orduG && a.canli && a.konum.z < this._enIleri) this._enIleri = a.konum.z; } const o = { z: this._enIleri }, ac = o.z < -262; if (this.c.devlet?.yonetimde) { /* şehir bizde: garnizon kurulmaz, yalnız ayaklananlar ve halk yürür */ if (o.z < -262 && !this.garnizonAcik) { this.garnizonAcik = true; this._halkKur(); } else if (o.z > -225 && this.garnizonAcik) { this.garnizonAcik = false; for (const h of this.halk) h.kok.visible = false; } this.garnizon = this.garnizon.filter((q) => q.canli); if (this._halkS?.length) this._halkS.shift()(); for (const h of this.halk) h.guncelle(dt, { zaman: this.c.zaman, oyuncu: this.c.oyuncu }); return; }
    if (ac && !this.garnizonAcik) { this.garnizonAcik = true; this.kuyruk = this._garnizonPlani(); if (this.vekil <= 0 && !this.maresalOldu) { const q = this._maresalYeri(); this.kuyruk.unshift({ t: 'subay', x: q.x, z: q.z, maresal: true, ic: q.ic }, { t: 'komando', x: q.x + 2, z: q.z + 1.5, koruma: true, ic: q.ic }, { t: 'zirhli', x: q.x - 2, z: q.z + 1.5, koruma: true, ic: q.ic }); } this._halkKur(); }
    if (!ac && this.garnizonAcik && o.z > -225) { this.garnizonAcik = this._sirenli = this._tkvSoz = false; this._tkv = 20; for (const q of this.garnizon) if (q.canli) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } this.garnizon.length = 0; this.kuyruk = null; for (const h of this.halk) h.kok.visible = false; return; }
    if (this._halkS?.length && (this._hs = !this._hs)) this._halkS.shift()();      /* kareye bir kişi */
    if (!this.garnizonAcik) return; this._gs = (this._gs ?? 0) - dt; if (this.kuyruk?.length && this._gs <= 0) { this._gs = 0.12; const s = this.kuyruk.shift(), y = s.ic ? V(s.x, s.ic === true ? 4.2 : s.ic, s.z) : this.D.yolAgi.acikYer(s.x, s.z, 9, true)?.clone(); if (y) { const g = d.dogurTur(s.t, y, { nobet: true, gorus: s.t === 'keskinNisanci' ? 70 : 46 }); g.garnizon = y.clone(); g.sizmaz = true; this.garnizon.push(g); if (s.maresal) { g.maresal = true; this.maresalN = g; g.turAd = this.ad; } if (s.koruma) g.koruma = true; if (!this.c.kayip.garnizonCanliMi(s)) { if (this._cesetli) { g.canli = false; g.can = 0; g.kok.visible = false; g.olumZamani = 99; } else this.c.kayip.garnizonCeset(g); } } if (!this.kuyruk.length && this.c.nukleer.serpinti.doz(0, -1090) > 0.05) this._cesetli = true; }
    /* biri alarma geçince çevresi de uyanır */
    if ((this._al = (this._al ?? 0) - dt) <= 0) { this._al = 0.7; const A = (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi && a.konum.z < -262);
      /* nöbetçi yalnız oyuncuyu değil, gelen askerimizi de görür */
      for (const q of this.garnizon) if (q.canli && q.nobet && A.some((a) => { const u = a.konum.distanceTo(q.konum); return u < q.nobet.gorus && (u < 12 || this.D.gorusAcikMi(V(q.konum.x, q.konum.y + 1.6, q.konum.z), V(a.konum.x, a.konum.y + 1.3, a.konum.z))); })) q.alarmVer();
      /* alarmdan sonra ihtiyat, çatışmanın olduğu yere kayar */
      if (this._sirenli && (this._iht = (this._iht ?? 6) - 0.7) <= 0) { this._iht = 9; const hed = A.length ? A[(Math.random() * A.length) | 0].konum : this.c.oyuncu.konum.z < -262 && this.c.algi.bilinen(25) ? this.c.algi.son.yer : null; if (hed) { const S = this.garnizon.filter((q) => q.canli && !q.maresal && !q.koruma && q.konum.distanceTo(hed) > 55).sort((a, b) => a.konum.distanceToSquared(hed) - b.konum.distanceToSquared(hed)).slice(0, 4); for (const q of S) { const y = this.D.yolAgi.acikYer(hed.x + isaretliRastgele(14), hed.z - 24 + isaretliRastgele(10), 9, true); if (y) { q.alarmVer(); q.garnizon = y.clone(); } }
        /* kışladan takviye çıkar: er havuzundan düşer, sonsuz değildir */
        this._tkv ??= 20; if (this._tkv > 0 && !this.c.nukleer.serpinti.tehlikeli(this.u.noktalar.kisla) && this.er > 12 && this.garnizon.filter((q) => q.canli).length < 26) { const k = this.u.noktalar.kisla; for (let i = 0; i < 4; i++) { const y = this.D.yolAgi.acikYer(k.x + (i - 1.5) * 1.8, k.z, 8, true); if (!y) continue; const g = d.dogurTur(rastgeleSec(['piyade', 'piyade', 'komando', 'agirSilah', 'zirhli']), y.clone()); g.sizmaz = true; g.garnizon = V(hed.x + isaretliRastgele(16), 0, hed.z - 20); this.garnizon.push(g); this.er--; this._tkv--; } if (!this._tkvSoz) { this._tkvSoz = true; this.c.hud.bildirim('KIŞLADAN TAKVİYE', 'Volkarya yedekleri şehre sürüyor', 'tehlike', 4200, 'garnizon'); } } } }
      const U = this.garnizon.filter((q) => q.canli && !q.nobet); if (U.length && !this._sirenli) { this._sirenli = true; ses.siren(V(0, 6, -1090), 9); this.c.hud.bildirim('GARNİZON ALARMDA', 'Drenova sireni çalıyor', 'tehlike', 4600, 'garnizon'); } for (const q of this.garnizon) if (q.canli && q.nobet && !q.maresal && U.some((w) => w.konum.distanceToSquared(q.konum) < 2300)) q.alarmVer(); }
    /* mareşal gidip gelir: maiyeti peşinden */
    this.yerSure -= dt; if (this.maresalN?.canli && this.maresalN.nobet) { if (this.yerSure <= 0) { this._yerDegis(); const y = this._maresalYeri(); for (const [i, q] of [this.maresalN, ...this.garnizon.filter((w) => w.koruma && w.canli)].entries()) if (q.nobet) { q.nobet.x = y.x + [0, 2, -2][i % 3]; q.nobet.z = y.z + (i ? 2 : 0); } } }
    if (this.maresalN && !this.maresalN.canli && !this.maresalOldu && this.garnizonAcik && this.maresalN.can <= 0 && this.maresalN.olumZamani < 20) this._maresalVuruldu();
    for (const h of this.halk) { h.guncelle(dt, { zaman: this.c.zaman, oyuncu: this.c.oyuncu }); }
  }
  _yerDegis() { this.yer = rastgeleSec(['saray', 'kisla', 'ucus', 'meydan', 'saray'].filter((y) => y !== this.yer)); this.yerSure = rastgele(70, 150); }
  _maresalYeri() { const n = this.u.noktalar; return { saray: { x: n.harekat.x, z: n.harekat.z, ic: true }, kisla: { x: n.ictima.x, z: n.ictima.z - 6 }, ucus: { x: n.ucus.x, z: n.ucus.z }, meydan: { x: 6, z: -1075 } }[this.yer]; }
  /** Volkarya'da bir yapı çöktü: ordusunun gücünü götürür. */
  yapiYikildi(b) {
    if (b.z > -920) return; const c = this.c; this.moral = Math.max(10, this.moral - (b.ad === 'saray' ? 25 : 2)); if (b.ad === 'volkkisla') this.er = Math.max(20, this.er - 18); if (b.ad === 'siperhangar') for (const j of this.jetler) if (j.hazir && Math.hypot(j.p.x - b.x, j.p.z - b.z) < 14) { j.dustu = true; j.nesne.visible = false; j.yenilemeSure = 900; this._dustu('UÇAK HANGARINDA YANDI', 2200); }
    if (b.ad !== 'saray') return; oyun.paraEkle?.(15000, 'saray'); c.hud.gunDuyurusu?.('DRENOVA', 'MAREŞALLİK YIKILDI', 'Karargâhları enkaz oldu'); if (this.yer === 'saray' && !this.maresalOldu && this.vekil <= 0) { const q = this.maresalN; if (q?.canli) { q.can = 0; q.canli = false; q.kok.visible = false; q.olumZamani = 20; } setTimeout(() => c.aktif && !this.maresalOldu && this._maresalVuruldu(), 2600); }
  }
  _maresalVuruldu() { this.maresalOldu = true; this.vekil = 3; this.moral = Math.max(15, this.moral - 35); const ad = MARESALLER[this.adNo % MARESALLER.length]; oyun.paraEkle?.(12000, 'maresal'); this.c.hud.bildirim(`${ad.toLocaleUpperCase('tr-TR')} ETKİSİZ`, 'Volkarya ordusu üç gün boyunca başsız · +12.000 ₺', 'basari', 8000, 'maresal'); this.c.hud.altyazi('KOMUTAN: Mareşali indirdin ha! Çık oradan, ortalık kıyamet olmadan.', 5200); }
  _halkKur() {
    if (this.halk.length) { for (const h of this.halk) { h.kok.visible = h.durumKodu !== 'oldu'; h._gecen = null; } return; } const R = [['#3f4f58', '#2a3238'], ['#6a5a4a', '#33302c'], ['#4a5a4a', '#2c3330'], ['#7a4a3a', '#322a28'], ['#55606a', '#23282c'], ['#8a8274', '#3a3834']]; const Y = [[[-20, -1036], [-66, -1036], [-66, -1046], [-20, -1046]], [[20, -1036], [72, -1036], [72, -1046], [20, -1046]], [[-12, -1072], [-12, -1018], [-9, -1018]], [[36, -1084], [110, -1084], [110, -1098], [36, -1098]], [[-36, -1098], [-108, -1098], [-108, -1084], [-36, -1084]], [[-92, -1138], [-76, -1140], [-106, -1142]], [[92, -1138], [76, -1140], [106, -1142]], [[-16, -1106], [16, -1106], [16, -1076], [-16, -1076]]];
    this._halkS = Y.map((q, i) => () => { const yol = q.map(([x, z]) => { const p = this.D.yolAgi.acikYer(x, z, 6, true) ?? V(x, 3, z); return p.clone(); }), k = R[i % R.length], h = new Sehirli(i % 3 === 1 ? 'kadin' : i % 3 ? 'isci' : 'esnaf', this.D, { yol }); h.tur = { ...h.tur, renkler: { ...h.tur.renkler, ust: k[0], alt: k[1] } }; h.dogur(yol[0]); h.volk = true; this.D.kok.add(h.kok); this.halk.push(h); });
  }

  /* ---------------- sabotaj ve bayrak ---------------- */
  sabotaj(t) { t.fitil = 14; this.c.hud.bildirim('PATLAYICI YERLEŞTİRİLDİ', `${t.ad} · 14 saniye, uzaklaş`, 'uyari', 5000, 'fitil'); }
  /** Tesis hasarı: patlayıcı, füze, havan ya da asker eliyle. */
  tesisVur(t, h) {
    if (!t?.enCan || t.can <= 0) return; t.can -= h; if (t.can > 0) return; t.can = 0; t.onarim = 2; this.u.yaraAc(t); const n = t.id === 'yakit' ? 7 : t.id === 'cephane' ? 6 : 2; for (let i = 0; i < n; i++) setTimeout(() => { const p = V(t.konum.x + isaretliRastgele(t.r * 0.7), t.konum.y + rastgele(0.5, 4), t.konum.z + isaretliRastgele(t.r * 0.7)); this.c.havaDestegi._patlamaEfekti(p, 11); this.c.dalgalar.alanHasari(p, 9, 160, { oyuncu: this.c.oyuncu, balistik: this.c.balistik }); const u = this.c.oyuncu.konum.distanceTo(p); if (u < 9) this.c.oyuncu.hasarAl(90 * (1 - u / 9), p, 'patlama'); if (u < 90) this.c.oyuncu.sarsintiEkle(kistir(1.6 - u / 70, 0.1, 1.5)); }, i * rastgele(180, 420));
    if (t.id === 'cephane') this.muhimmat *= 0.25; if (t.id === 'yakit') this.yakit *= 0.15; this.moral -= 9; this.c.itibar?.bizSaldirdik(5); oyun.paraEkle?.(2400, 'sabotaj'); this.c.hud.bildirim(`${t.ad} HAVAYA UÇTU`, `${TESIS_ETKI[t.id] ?? 'Savunmalarında bir gedik açıldı'} · +2.400 ₺`, 'basari', 7000, 'tesis' + t.id);
  }
  vurus(p, R, h) { if (p.z > -920) return; this.c.volkIha?.vurus(p, R); for (const t of this.u.tesisler) if (t.enCan && Math.hypot(t.konum.x - p.x, t.konum.z - p.z) < t.r + R * 0.3) this.tesisVur(t, h * 1.25); for (const j of this.jetler) if (j.hazir && Math.hypot(j.p.x - p.x, j.p.z - p.z) < 7) { j.dustu = true; j.nesne.visible = false; j.yenilemeSure = 900; this._dustu('UÇAK HANGARINDA YANDI', 2200); } for (const h of this.heliler) if (h.hazir && Math.hypot(h.p.x - p.x, h.p.z - p.z) < 8) { h.dustu = true; h.nesne.visible = false; h.yenilemeSure = 900; this._dustu('KUZGUN YERDE YANDI', 1800); } for (const m of this.u.ucaksavarlar) if (m.canli && Math.hypot(m.konum.x - p.x, m.konum.z - p.z) < R) { m.canli = false; m.onarim = 420; m.egim.rotation.x = -0.3; } }
  bayrakIndir() { if (this.garnizon.some((q) => q.canli && q.konum.distanceTo(V(0, 3, -1164)) < 46)) { this.c.hud.bildirim('ÇEVRE TEMİZ DEĞİL', 'Önce saray önündeki nöbetçileri etkisiz hâle getir', 'uyari'); return; } if (this._ind) return; this._ind = 0.001; this.c.hud.bildirim('BAYRAK İNİYOR', 'Gönderin yanından ayrılma', 'uyari', 6000, 'vbayrak'); }
  _bayrakYaz(bizim) { const m = this.u.bayrakMal; (this._vd ??= m.map); const d = bizim ? (this._bd ??= sancakDokusu(512)) : this._vd; if (m.map !== d) { m.map = m.emissiveMap = d; m.needsUpdate = true; } this.u.bayrak.position.y = 3 + 11.1; }
  _bayrakIsle(dt) { if (!this._ind) return; const o = this.c.oyuncu.konum; if (Math.hypot(o.x, o.z + 1164) > 7 || this.c.oyuncu.can <= 0) { this._ind = 0; this._bayrakYaz(false); this.c.hud.bildirim('BAYRAK YENİDEN ÇEKİLDİ', 'Gönderden uzaklaştın', 'uyari'); return; } this._ind += dt / 9; const t = this._ind; if (t > 1 && !this._cevrildi) { this._cevrildi = true; this._bayrakYaz(true); } this.u.bayrak.position.y = 3 + (t < 1 ? 11.1 - 8.6 * t : 2.5 + 8.6 * Math.min(1, t - 1)); if (t >= 2) { this._ind = 0; this._cevrildi = false; this.fetih = true; this.c.direnis?.bayrakCekildi(); this.ateskes = 3; this.moral = 20; oyun.paraEkle?.(25000, 'fetih'); this.c.hud.gunDuyurusu?.('DRENOVA', 'BAYRAĞIMIZ SARAYDA', 'Şimdi şehri tut: en az altı asker ve mareşal'); this.c.hud.bildirim('BAYRAK SARAYDA', 'Yönetimi almak için şehirde altı asker tut ve mareşali teslim al · +25.000 ₺', 'basari', 9000, 'fetih'); const d = this.c.dalgalar; if (d.dalgaDurumu === 'aktif' && this.baskin) this._geriCek('Ateşkes. Bütün birlikler geri dönsün.'); else if (d.dalgaDurumu === 'ara') { d.dalga--; d.dalgaDurumu = 'gunSonu'; d.dogacakKalan = 0; d._haberSayaci = 20; this.c.takvim.gunlukDalga = 99; } } }

  /** Gece: ekonomi işler, onarım ilerler. @returns {boolean} bugün ateşkes mi */
  yeniGun() {
    this.c.kasraq?.yeniGun(); this.gun++; for (const t of this.u.tesisler) if (t.enCan && t.can <= 0) { t.onarim--; if (t.onarim <= 0) { t.can = t.enCan; this.u.yaraKapat(t); } } const c = this.ayakta('cephane'), y = this.ayakta('yakit'); const de = this.ayakta('vdemir'), pe = this.ayakta('vpetrol'); this.er = Math.min(240, this.er + (this.vekil > 0 ? 30 : 60)); this.muhimmat = Math.min(140, this.muhimmat + (c ? 26 : 5) + (de ? 20 : 0)); this.yakit = Math.min(140, this.yakit + (y ? 24 : 3) + (pe ? 22 : 0)); this.moral = kistir(this.moral + 6, 15, 100);
    if (this.vekil > 0 && --this.vekil <= 0) { this.adNo++; this.maresalOldu = false; this.moral += 18; this.c.hud.bildirim('VOLKARYA YENİ MAREŞAL ATADI', this.ad, 'uyari', 6000, 'maresal'); } if (this.garnizonAcik === false) this._sirenli = false; this._yerDegis(); if (this.ateskes > 0) { this.ateskes--; return true; } /* bayrak bizdeyken baskın yok; şehri geri almaları için boş bırakılması gerekir (Direnis.js) */ return !!this.fetih;
  }

  guncelle(dt) {
    const c = this.c, b = { balistik: c.balistik, kamera: c.motor.kamera, oyuncu: c.oyuncu }; if (c.modAdi !== 'cephe') { return; }
    for (const j of this.jetler) j.guncelle(dt, b); for (const h of this.heliler) h.guncelle(dt, b); this.roket.guncelle(dt, b, this.D); if (this.havaAraclari.some((j) => j.havada)) this.bizimSavunma.guncelle(dt, b); if (c.kalkan?.tehditVar || (this.ayakta('radar') && (c.havaDestegi.ucus.havada || c.pilot?.hedef))) this.onunSavunmasi.guncelle(dt, b);
    this._konvoyGuncelle(dt); this._yonet(dt); this._akin(dt); this._garnizonGuncelle(dt); this._bayrakIsle(dt); if (!this.garnizonAcik && (this.yerSure -= dt) <= 0) this._yerDegis();
    for (const t of this.u.tesisler) if (t.fitil) { t.fitil -= dt; if (((t.fitil * (t.fitil < 5 ? 4 : 2)) | 0) !== t._bip) { t._bip = (t.fitil * (t.fitil < 5 ? 4 : 2)) | 0; ses.isabet?.('metal', t.konum); } if (t.fitil <= 0) { t.fitil = 0; this.tesisVur(t, 1e5); } }
    if (this.u.nesne.visible && Math.random() < dt * 8) { for (const q of this.u.bacalar) c.balistik.parcacikEkle({ konum: q.clone(), hiz: V(rastgele(0.6, 1.6), 2.4, isaretliRastgele(0.6)), renk: new THREE.Color(0x6a6864), boyut: rastgele(2, 3.4), sure: 5, yercekimi: -0.02, surukleme: 0.3 }); for (const t of this.u.tesisler) if (t.yara) c.balistik.parcacikEkle({ konum: V(t.konum.x + isaretliRastgele(t.r * 0.5), t.konum.y + 0.6, t.konum.z + isaretliRastgele(t.r * 0.5)), hiz: V(rastgele(0.4, 1.4), rastgele(2.4, 4), isaretliRastgele(0.6)), renk: new THREE.Color(Math.random() < 0.25 ? 0xff7a2a : 0x24211e), boyut: rastgele(2, 4.4), sure: rastgele(3, 5), yercekimi: -0.05, surukleme: 0.4 }); }
  }

  durumuVer() { return { er: Math.round(this.er), mu: Math.round(this.muhimmat), ya: Math.round(this.yakit), mo: Math.round(this.moral), gun: this.gun, at: this.ateskes, no: this.adNo, ve: this.vekil, ol: !!this.maresalOldu, fe: this.fetih, ge: this.gedik, gn: this.gen.map((g) => [g.n, g.not, g.sag]), te: Object.fromEntries(this.u.tesisler.filter((t) => t.enCan).map((t) => [t.id, [t.can, t.onarim]])) }; }
  durumuYukle(k) { if (!k) return; Object.assign(this, { er: k.er ?? 120, muhimmat: k.mu ?? 90, yakit: k.ya ?? 90, moral: k.mo ?? 70, gun: k.gun ?? 1, ateskes: k.at ?? 0, adNo: k.no ?? 0, vekil: k.ve ?? 0, maresalOldu: !!k.ol, fetih: !!k.fe }); for (const [x, v] of Object.entries(k.ge ?? {})) if (this.gedik[x]) this.gedik[x] = v; k.gn?.forEach((v, i) => { if (this.gen[i]) [this.gen[i].n, this.gen[i].not, this.gen[i].sag] = v; }); for (const t of this.u.tesisler) { const v = k.te?.[t.id]; if (v) { t.can = v[0]; t.onarim = v[1]; if (t.can <= 0) this.u.yaraAc(t); } } this._bayrakYaz(this.fetih); }
  /** Dinleme odası için rapor satırları. */
  rapor() { const s = (v) => (v > 75 ? 'bol' : v > 40 ? 'yeterli' : v > 18 ? 'az' : 'tükenmek üzere'); return [['Komutan', this.vekil > 0 ? 'yok, vekil yönetiyor' : this.ad], ['Er mevcudu', s(this.er)], ['Mühimmat', s(this.muhimmat)], ['Yakıt', s(this.yakit)], ['Moral', this.moral > 70 ? 'yüksek' : this.moral > 40 ? 'orta' : 'düşük'], ...this.u.tesisler.filter((t) => t.enCan).map((t) => [t.ad[0] + t.ad.slice(1).toLocaleLowerCase('tr-TR'), t.can > 0 ? 'çalışıyor' : `yıkık, ${t.onarim} gün`])]; }
  yikim() { for (const j of this.jetler) j.yikim(); }
}
void volkaryaCiz;
