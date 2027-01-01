/* ============================================================
   Taktik.js — SAVAŞ AKLI

   Düşmanın da bizim askerin de ortak kullandığı muharebe
   bilgisi:

     · siperBul    — tehdide karşı GERÇEKTEN koruyan, ama başını
                     kaldırınca ateş edilebilen, boş siper.
     · kisiYap     — düşmanın hedef aldığı askeri, oyuncuyla aynı
                     arayüzden konuşan bir "hedef kişi"ye çevirir.
     · AskerTaktik — bizim askerin çatışma düzeni: sipere koş,
                     başını kaldır, seri at, eğil, şarjör değiştir,
                     ağır yaralanmadan geri çekil, sızanın önünü kes.
   ============================================================ */

import { hayal } from './Algi.js';
import * as THREE from 'three';
import { HILE } from '../core/HileDurumu.js';
import { kistir, rastgele } from '../core/Utils.js';

const A = new THREE.Vector3(), B = new THREE.Vector3();

/** Siperin sahibi hâlâ orada mı? */
const dolu = (s, kim) => s._sahip && s._sahip !== kim && s._sahip.canli && s._sahip._siperim === s;
export function siperiBirak(kim) { if (kim._siperim?._sahip === kim) kim._siperim._sahip = null; kim._siperim = null; }

/**
 * @param {object} kim arayan asker
 * @param {THREE.Vector3} tehdit düşmanın yeri
 * @param {{merkez:THREE.Vector3, azami:number, enAz:number, zAlt?:number, zUst?:number}} s
 *        merkez/azami: tutulan yerden ne kadar ayrılabilir; enAz: tehdide en az uzaklık
 */
export function siperBul(dunya, kim, tehdit, { merkez, azami, enAz = 7, zAlt = -1e9, zUst = 1e9 }) {
  const L = [];
  for (const s of dunya.siperler) {
    const p = s.konum, m = Math.hypot(p.x - merkez.x, p.z - merkez.z); if (m > azami || p.z < zAlt || p.z > zUst || dolu(s, kim)) continue;
    const t = Math.hypot(p.x - tehdit.x, p.z - tehdit.z); if (t < enAz) continue;
    L.push([Math.hypot(p.x - kim.konum.x, p.z - kim.konum.z) * 0.8 + m * 0.5 + Math.abs(t - 32) * 0.14, s]);
  }
  L.sort((a, b) => a[0] - b[0]); let en = null, enP = 1e9;
  for (let i = 0; i < Math.min(5, L.length); i++) {
    const [p0, s] = L[i], n = duracakYer(dunya, s, tehdit, A.clone()), dx = tehdit.x - n.x, dz = tehdit.z - n.z, u = Math.hypot(dx, dz) || 1; let p = p0;
    A.set(n.x, n.y + 0.55, n.z); B.set(n.x + dx / u * 3.4, n.y + 0.6, n.z + dz / u * 3.4); if (dunya.gorusAcikMi(A, B)) p += 9;   // korumuyor
    A.y = n.y + 1.5; B.copy(tehdit); B.y += 1.3; if (!dunya.gorusAcikMi(A, B)) p += 6;                                           // ateş edilemiyor
    if (p < enP) { enP = p; en = { siper: s, yer: n }; }
  }
  return en;
}

/** Siper nesnesinin tehdide göre ARKASI: kum torbasının üstü değil. */
function duracakYer(dunya, s, tehdit, cikti) {
  const p = s.konum, dx = p.x - tehdit.x, dz = p.z - tehdit.z, u = Math.hypot(dx, dz) || 1; cikti.set(p.x + dx / u * 0.9, 0, p.z + dz / u * 0.9);
  cikti.y = dunya.zemin(cikti.x, (p.y ?? 0) + 0.4, cikti.z); dunya.carpismaCoz(cikti, 0.42, 1.7, 0.3); return cikti;
}

/** Askeri, oyuncunun yerine geçebilen bir hedef gibi gösterir. */
export function kisiYap(a) {
  return (a._hedefKisi ??= {
    asker: a, konum: a.konum, bakis: null,
    get gozYuksekligi() { return a.comelme > 0.5 ? 1.05 : 1.62; }, get yatayHiz() { return Math.hypot(a.hiz.x, a.hiz.z); },
    get egilmeOrani() { return a.comelme ?? 0; }, get yatmaOrani() { return a.korunuyor ? 1 : 0; },
    hasarAl(h, yer) { a._vuran?.(h, yer); }, sarsintiEkle() {}
  });
}

const SOZ = {
  siper: ['Sipere geçiyorum!', 'Beni ört, yer değiştiriyorum!', 'Kum torbasının ardındayım!'], sarjor: ['Şarjör değiştiriyorum!', 'Mermi bitti, ört beni!'],
  geri: ['Vuruldum, geri çekiliyorum!', 'Kan kaybediyorum, bir adım geri!'], kes: ['Biri geçti, peşindeyim!', 'Hattı yardılar, önünü kesiyorum!'], temas: ['Temas! Önümde!', 'Gördüm, ateş ediyorum!', 'Geçidin ağzındalar!'], cephane: ['Cephanem azalıyor!']
};
const sec = (L) => L[(Math.random() * L.length) | 0];

export class AskerTaktik {
  constructor(a) { this.a = a; this.evre = null; this.sure = 0; this.bak = 0; this.yer = null; this.sonTemas = 99; this.sonVurulma = 99; this.arama = 0; }

  /** Çatışma bitti: siper boşalır, asker doğrulur. */
  birak() { this.beraber = 0; if (!this.evre) return; this.evre = null; this.yer = null; siperiBirak(this.a); this.a.comelHedef = 0; }

  /** Tutulan yer ve oradan ne kadar ayrılabileceği. */
  _capa(baglam) {
    const a = this.a, e = a.emir;
    if (e === 'koruma' && baglam.oyuncu) return [baglam.oyuncu.konum, 12];
    if (e === 'konumlan' && a.emirNoktasi) return [a.emirNoktasi, 7];
    if (e === 'ordu' && a.orduG) { const g = a.orduG; return g.tur === 'takip' ? [baglam.oyuncu.konum, 13] : g.tur === 'taarruz' ? [g.cipa, 17] : [a.emirNoktasi ?? a.konum, g.vardi ? 9 : 12]; }
    if ((e === 'siginak' || e === 'bekle') && (a.emirNoktasi ?? a.bekleNoktasi)) return [a.emirNoktasi ?? a.bekleNoktasi, 11];
    if (a.savunma) return [a.savunma, 17]; return [a.nobetNoktasi ?? a.konum, 22];
  }

  /** Her karede: nereye gitsin, ayakta mı çömelmiş mi. */
  guncelle(dt, baglam) {
    const a = this.a, d = a.hedefDusman, u = a.konum.distanceTo(d.konum); this.sure += dt; this.sonVurulma += dt; this.arama -= dt;
    const yasak = a.emir === 'konumlan' || a.emir === 'siginak' || a.emir === 'ordu';
    if (!this.evre) { this.evre = 'karar'; this.sure = 0; if (Math.random() < 0.3) baglam.dostKomut?.(a, sec(SOZ.temas)); }

    /* ağır yaralanmadan önce bir hat geri çekilir */
    if (this.evre !== 'geri' && a.can < a.enFazlaCan * 0.34 && a.konum.z < 46 && a.konum.z > -12 && a.emir !== 'konumlan' && a.emir !== 'ordu' && !this._cekildi) {
      A.set(a.konum.x * 0.92, 0, a.konum.z + 16); const s = siperBul(a.dunya, a, d.konum, { merkez: A, azami: 14, enAz: 16, zAlt: a.konum.z + 4 });
      this._cekildi = true; if (s) { this._gec(s, 'geri'); baglam.dostKomut?.(a, sec(SOZ.geri)); return; }
    }
    if (a.can > a.enFazlaCan * 0.7) this._cekildi = false;

    /* hattı geçen düşman: emri olmayan en yakın iki asker önünü keser */
    if (d.konum.z > 24 && !yasak && a.emir !== 'koruma' && this.evre !== 'kes' && this.evre !== 'geri' && a.can > a.enFazlaCan * 0.4) { this.evre = 'kes'; this.sure = 0; siperiBirak(a); if (Math.random() < 0.5) baglam.dostKomut?.(a, sec(SOZ.kes)); }
    if (this.evre === 'kes') { a.comelHedef = u < 22 && this.sure > 1 ? 0.7 : 0; if ((d.konum.z < 20 && !this.temizle) || this.sure > 14) { this.evre = 'karar'; this.temizle = false; this.beraber = 6; } this.yer = null; return; }

    /* sayıca üstünken karşılıklı siperde beklenmez: ikişer ikişer temizlenir */
    const az = (baglam.dusmanlar?.length ?? 9) <= 3 && (this.beraber = (this.beraber ?? 0) + dt) > 14 && !yasak && a.emir !== 'koruma' && d.konum.z > -14 && a.can > a.enFazlaCan * 0.5;
    if (az && this.evre === 'siper') { this.evre = 'kes'; this.sure = 0; this.temizle = true; siperiBirak(a); }

    /* burun buruna: siper arama, ayakta sık */
    if (u < 9) { a.comelHedef = 0; this.yer = null; if (this.evre === 'siper' || this.evre === 'gec') { this.evre = 'karar'; siperiBirak(a); } return; }

    const [capa, azami] = this._capa(baglam);
    if ((this.evre === 'karar' || (this.evre === 'siper' && this.sure > this.kal && !a.sarjorDegistiriyor)) && this.arama <= 0) {
      this.arama = rastgele(1.6, 2.6); const s = siperBul(a.dunya, a, d.konum, { merkez: capa, azami, enAz: a.turAnahtari === 'nisanci' ? 26 : 11, zAlt: capa.z < 6 ? -1e9 : 3.5 });
      if (s && s.siper !== a._siperim) this._gec(s, 'gec'); else if (s || this.evre === 'karar') { this.evre = 'siper'; this.sure = 0; this.kal = rastgele(7, 13); this.yer ??= this._acikYer(capa, azami); }
    }
    if (this.evre === 'gec' || this.evre === 'geri') {
      a.comelHedef = 0; if (!this.yer || Math.hypot(this.yer.x - a.konum.x, this.yer.z - a.konum.z) < 0.85) { this.evre = 'siper'; this.sure = 0; this.kal = rastgele(9, 18) * (a.turAnahtari === 'makineli' ? 1.7 : 1); this.bak = 0.4; }
      else if (this.sure > 7) { this.evre = 'karar'; siperiBirak(a); this.yer = null; }
      return;
    }
    /* siperde: baş kaldır, seri at, eğil */
    this.bak -= dt; const basla = a.bastirilma > 0.62 || a.sarjorDegistiriyor > 0;
    if (basla) { this.asagi = true; this.bak = Math.max(this.bak, 0.35); }
    else if (this.bak <= 0) { this.asagi = !this.asagi; this.bak = this.asagi ? rastgele(0.5, 1.3) * (1 + a.bastirilma * 1.5) : rastgele(2.2, 4.4); }
    a.comelHedef = this.asagi ? 1 : 0.12;
  }

  _gec(s, evre) { const a = this.a; siperiBirak(a); a._siperim = s.siper; s.siper._sahip = a; this.yer = s.yer; this.evre = evre; this.sure = 0; }
  /** Siper yoksa bile hedefin üstüne yürümez: yerinde çömelir. */
  _acikYer(capa, azami) { const a = this.a; return Math.hypot(a.konum.x - capa.x, a.konum.z - capa.z) > azami ? capa.clone() : a.konum.clone(); }

  /** Yürünecek nokta. */
  hedef(cikti) {
    const a = this.a, d = a.hedefDusman?.konum;
    if (this.evre === 'kes' && d) { const dx = a.konum.x - d.x, dz = a.konum.z - d.z, m = Math.hypot(dx, dz) || 1; return cikti.set(d.x + dx / m * 13, 0, d.z + dz / m * 13); }
    return cikti.copy(this.yer ?? a.konum);
  }
  get hiz() { return this.evre === 'gec' || this.evre === 'geri' || this.evre === 'kes' ? 1.45 : 0.9; }
  /** Şu an tetiğe basabilir mi? */
  get atesEder() { const e = this.evre; return e === 'siper' ? !this.asagi : e === 'gec' || e === 'geri' ? this.a.hedefDusman && this.a.konum.distanceTo(this.a.hedefDusman.konum) < 14 : true; }
  /** Siperin arkasında mı (isabet almak zor). */
  get korunuyor() { const a = this.a; return this.evre === 'siper' && !!a._siperim && !!this.yer && Math.hypot(this.yer.x - a.konum.x, this.yer.z - a.konum.z) < 1.3; }
}

/* ============================================================
   HattinAkli — bütün birliği birlikte düşündürür.

   Saniyede bir kez: hangi açıklığa kaç düşman yürüyor bakar,
   emri olmayan askerleri oraya kaydırır, gedikleri boş bırakmaz.
   Komuta masasından elle atanan kesim (`a.kesim`) hep önce gelir.
   ============================================================ */
export const KESIMLER = [
  { k: 'bati2', ad: 'Batı dış gedik', x: -124 }, { k: 'bati', ad: 'Batı gediği', x: -58 }, { k: 'orta', ad: 'Ana geçit', x: 0 }, { k: 'dogu', ad: 'Doğu gediği', x: 58 }, { k: 'dogu2', ad: 'Doğu dış gedik', x: 124 }
];
export const kesimBul = (x) => KESIMLER.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));

export class HattinAkli {
  constructor(birlik) { this.b = birlik; this.sayac = 0; this.tehdit = Object.fromEntries(KESIMLER.map((k) => [k.k, 0])); }
  guncelle(dt, dusmanlar) {
    this.sayac -= dt; if (this.sayac > 0) return; this.sayac = 1.1; const T = this.tehdit; for (const k in T) T[k] = 0;
    for (const d of dusmanlar) if (d.canli && !d.nobet) T[(d.gecit !== undefined && d.konum.z < 6 ? kesimBul(d.gecit) : kesimBul(d.konum.x)).k] += d.tur.elit ? 2 : 1;
    /* orta hiç boş kalmaz; çözülen yayın asıl yönü önceden söyler */
    if (Object.values(T).some(Boolean)) T.orta = Math.max(T.orta, 1.6); if (this.oncelik !== null && this.oncelik !== undefined) T[kesimBul(this.oncelik).k] += 4;
    const L = this.b.askerler.filter((a) => a.sahadaMi && !a.emir && a.gorev !== 'hattaKos'), toplam = Object.values(T).reduce((a, b) => a + b, 0);
    /* sayıca eziliyorsak tek tek ölmek yerine ikinci hatta (karargâhın önüne) çekilinir; yük hafifleyince geri dönülür */
    const S0 = this.b.askerler.filter((a) => a.sahadaMi), guc = S0.reduce((x, a) => x + 0.35 + 0.65 * a.can / a.enFazlaCan, 0), kars = dusmanlar.reduce((x, d) => x + (d.canli && !d.nobet && d.konum.z > -45 ? 1 : 0), 0), g0 = this.geriHat;
    this.geriHat = g0 ? kars > guc * 0.95 : kars >= 6 && kars > guc * 1.65; if (this.geriHat !== g0) for (const a of S0) { a._savunmaYeri = null; a._savunmaKesimi = null; if (this.geriHat && !a.emir && a.taktik.evre === 'siper') { a.taktik.evre = 'karar'; a.taktik.arama = 0; } }
    if (!toplam) { for (const a of L) a.savunma = a.kesim ? this._yer(a, a.kesim) : null; return; }
    /* son birkaç düşman saklanıyorsa beklenmez: en yakın dört asker
       üstüne gidip mevziyi temizler */
    const sag = dusmanlar.filter((d) => d.canli && !d.nobet); this.temizlik = sag.length && sag.length <= 3 && sag.every((d) => d.konum.z > -14) ? (this.temizlik ?? 0) + 1.1 : 0;
    if (this.temizlik > 8) { const S = L.filter((a) => !a.kesim && a.can > a.enFazlaCan * 0.5); for (const d of sag) { S.sort((p, q) => p.konum.distanceToSquared(d.konum) - q.konum.distanceToSquared(d.konum)); for (const a of S.splice(0, sag.length > 1 ? 3 : 4)) { const x = a.konum.x - d.konum.x, z = a.konum.z - d.konum.z, m = Math.hypot(x, z) || 1; a._savunmaKesimi = null; a.savunma = new THREE.Vector3(d.konum.x + x / m * Math.min(m, 7), a.konum.y, d.konum.z + z / m * Math.min(m, 7)); a.savunma.y = this.b.dunya.yukseklik(a.savunma.x, a.savunma.z); } } return; }
    /* sabitlenenler yerinde; kalanlar tehdide oranla dağılır */
    const say = Object.fromEntries(KESIMLER.map((k) => [k.k, 0])), bos = []; for (const a of L) if (a.kesim) { say[a.kesim]++; a.savunma = this._yer(a, a.kesim); } else bos.push(a);
    const pay = (k) => (T[k] + 0.35) / (say[k] + 0.55) * (k.endsWith('2') ? 0.55 : 1);
    /* önce zaten yakında olan; temasta olan yerinden sökülmez */
    for (const a of bos.filter((a) => a.hedefDusman)) say[kesimBul(a.savunma?.x ?? a.konum.x).k]++;
    for (const a of bos) { if (a.hedefDusman) continue; let en = null, p = 0; for (const k of KESIMLER) { if (!T[k.k]) continue; const q = pay(k.k) / (1 + Math.abs(k.x - a.konum.x) / 55); if (q > p) { p = q; en = k.k; } } if (en) { say[en]++; if (a._savunmaKesimi !== en || !a.savunma) { a._savunmaKesimi = en; a.savunma = this._yer(a, en); } } }
  }
  _yer(a, k) { if (a._savunmaYeri?.k === k) return a._savunmaYeri.v; const x = KESIMLER.find((q) => q.k === k).x + rastgele(-15, 15), G = this.b.dunya.depo?.bayrakKonumu, z = this.geriHat ? (G?.z ?? 40) + rastgele(-15, 4) : rastgele(9, 24), v = new THREE.Vector3(kistir(this.geriHat ? (G?.x ?? 0) + (x - (G?.x ?? 0)) * 0.3 : x, -138, 138), 0, z); v.y = this.b.dunya.yukseklik(v.x, v.z); a._savunmaYeri = { k, v }; return v; }
}

/* ============================================================
   Düşmanın hedefi: oyuncu mu, askerlerden biri mi?
   ============================================================ */
export function hedefKisiSec(d, dt, baglam) {
  d._kisiSayac = (d._kisiSayac ?? Math.random() * 0.5) - dt; const o = baglam.oyuncu, su = d._kisi, al = baglam.algi, bil = al ? al.bak(d, dt) : 2;
  /* komutanı yeni gördü ya da gözden kaybetti: hemen yeniden karar */ if (bil !== d._bil) { d._bil = bil; d._kisiSayac = 0; } if (su?.hayal && !su.bos && d._alg?.yer) su.konum.copy(d._alg.yer);
  if (su && d._kisiSayac > 0 && (su === o ? bil === 2 : su.hayal || (su.asker?.canli && su.asker.durumKodu === 'gorevde'))) return su;
  d._kisiSayac = rastgele(0.55, 1); const G = A.copy(d.konum); G.y += 1.5; const M = d.tur.menzil * 1.15, L = [];
  const ek = (k, p, carp) => { const m = Math.hypot(p.x - d.konum.x, p.z - d.konum.z); if (m > M || Math.abs(p.y - d.konum.y) > 9) return; L.push([carp * 100 / (9 + m) * (k === su ? 1.45 : 1) / (1 + (k.asker?._nisanAlan ?? 0) * 0.3), k, p]); };
  if (bil === 2 && o.can > 0 && !o.siginakta && !HILE.gorunmez) ek(o, o.konum, 1.25); for (const a of baglam.askerler ?? []) if (a.canli && a.durumKodu === 'gorevde' && !a.gizli && !a._zorla) ek(kisiYap(a), a.konum, a.turAnahtari === 'makineli' ? 1.15 : 1);
  L.sort((a, b) => b[0] - a[0]); let sec = null; for (let i = 0; i < Math.min(3, L.length); i++) { B.copy(L[i][2]); B.y += 1.35; if (d.dunya.gorusAcikMi(G, B)) { sec = L[i][1]; break; } }
  /* görünür kimse yok: son bilinen yeri arar; o da yoksa kendi işine bakar */ if (!sec) sec = bil === 2 ? o : hayal(d, bil === 1 ? d._alg.yer : L[0] && Math.hypot(L[0][2].x - d.konum.x, L[0][2].z - d.konum.z) < 45 ? L[0][2] : null); if (sec !== su) { if (su?.asker) su.asker._nisanAlan = Math.max(0, (su.asker._nisanAlan ?? 1) - 1); if (sec.asker) sec.asker._nisanAlan = (sec.asker._nisanAlan ?? 0) + 1; d._gorusSayac = 0; }
  return (d._kisi = sec);
}
