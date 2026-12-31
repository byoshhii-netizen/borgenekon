/* ============================================================
   MangaAkli.js — DÜŞMAN MANGASI NASIL DÖVÜŞÜR

   Tek tek koşan, açıkta dikilip ateş eden, zikzak çizen asker
   yok. Temas olunca manga ikiye ayrılır:

     baskı kolu    siperin ardından kısa seriler atar, karşısındaki
                   başını kaldıramasın diye son gördüğü yere de sıkar
     sıçrama kolu  siperden sipere, on on beş metre, eğilerek koşar;
                   bir yarısı kanattan dolanır
   Sıçrayanlar yerleşince kollar yer değiştirir.

     asker     siperde saklanır, kafasını çıkarır, iki üç seri atar,
               yeniden saklanır. Şarjörü siperin ardında değiştirir.
               Vurulunca olduğu yerde dikilmez, siperi terk edilmişse
               yenisini arar; ağır yaralıysa geri çekilir.
     makineli  yerleşti mi kolay kalkmaz, uzun seri atar.
     nişancı   uzakta durur, iki atışta bir yer değiştirir.
     bomba     siperden çıkmayana el bombası atılır.
     yüklenme  duvarın önünde çakılan manga beklemez: kollar sırayla
               gediğe koşar, öbürü örter.
     çözülme   manga üçte birine düşerse kalanlar sis altında çekilir.
   ============================================================ */
import * as THREE from 'three';
import { siperBul, siperiBirak } from './Taktik.js';
import { DURUM } from './Enemy.js';
import { rastgele, rastgeleSec } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), Y = V();
const AGIR = new Set(['makineli', 'vk60', 'kasr']), UZUN = new Set(['nisanci', 'kasdrg']);
const SOZ = { temas: ['Temas! Siper al!', 'Karşıdalar, yere!'], sicra: ['Ben çıkıyorum, bastır!', 'Sıradaki sipere! Örtün beni!'], bomba: ['Bomba atıyorum!', 'El bombası! Eğilin!'], sarjor: ['Şarjör!', 'Boşaldım!'], geri: ['Geri çekiliyoruz! Geri!', 'Çok kayıp verdik, çekilin!'], kanat: ['Kanattan dolanıyorum!', 'Soldan sarın şunu!'], yuklen: ['Burada çakılıp kaldık! Gediğe, koşun!', 'Beklemek yok! Geçide yüklenin!'] };

export class MangaAkli {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.M = []; this.t = 0; this.butce = 0; this.soz = 0; this.atilacak = []; }
  sifirla() { this.M.length = this.atilacak.length = 0; }

  /* ---------------- manga: kim kiminle ---------------- */
  guncelle(dt) {
    for (let i = this.atilacak.length - 1; i >= 0; i--) { const q = this.atilacak[i]; if ((q.t -= dt) > 0) continue; this.atilacak.splice(i, 1); if (q.d.canli) this.c.elBombalari.at(q.d.konum.clone().setY(q.d.konum.y + 1.8), q.h, true); }
    this.butce = 3; this.soz -= dt; this._gidenler(dt); for (const m of this.M) { m.sonra += dt; m.temas += dt; m.yas += dt; m.bomba -= dt; if (m.temas < 1) m.gordu = true; } if ((this.t -= dt) > 0) return; this.t = 0.5; const L = this.c.dalgalar.aktifDusmanlar;
    for (const m of this.M) m.L = m.L.filter((d) => d.canli && d._mng === m); this.M = this.M.filter((m) => m.L.length);
    for (const d of L) { if (!d.canli || d.nobet || d.tur.intihar || d._mng?.L.includes(d)) continue; let en = null, u = 34; for (const m of this.M) { if (m.L.length >= 7) continue; const k = m.L[0].konum.distanceTo(d.konum); if (k < u && !!m.L[0].garnizon === !!d.garnizon) { u = k; en = m; } } if (!en) this.M.push(en = { L: [], ilk: 0, sira: 0, sonra: 0, temas: 99, yas: 0, gordu: false, bomba: rastgele(8, 16), geri: false }); en.L.push(d); en.ilk = Math.max(en.ilk, en.L.length); d._mng = en; d._kol = (en.L.length - 1) % 2; d._kanat = en.L.length % 4 === 3 ? 1 : en.L.length % 4 === 0 ? -1 : 0; }
    /* temas koptuysa sinip beklenmez: önce yürüyüşe dönülür. Ağır yaralı ve yarıdan çoğunu yitirmiş manga çekilir;
       hiç çatışmamış, eksilmemiş manga dönmez, hatta yürür */
    for (const m of this.M) { if (m.temas < 25 || (!m.gordu && m.yas < 60) || m.geri || m.L[0].garnizon || m.L[0].isgalci) continue; for (const d of m.L) if (d.toplan && !d.toplan.bitti) d.toplan.bitti = true; if (!m.gordu) continue; const Y = m.L.filter((d) => !d.geriCekil && !d._halat && d.can < d.enFazlaCan * 0.3), hepsi = m.temas > 70 && m.L.length <= Math.min(4, m.ilk * 0.5) && !(this.c.dalgalar.dogacakKalan > 0) && !this.c.isgal?.surer; for (const d of hepsi ? m.L : Y) this._cek(d); if (hepsi) m.geri = true; }
    for (const m of this.M) this._cakildi(m);
    for (const m of this.M) { if (m.temas > 6) continue; /* sıçrayanlar yerleştiyse ya da çok beklediyse kollar değişir */ const H = m.L.filter((d) => d._kol === m.sira), kosan = H.some((d) => d._akil?.evre === 'kos'); if ((!kosan && m.sonra > 3.2) || m.sonra > 9 || !H.length) { m.sira = 1 - m.sira; m.sonra = 0; } if (!m.geri && m.ilk >= 5 && m.L.length <= Math.max(1, Math.floor(m.ilk * 0.34)) && !m.L[0].garnizon && !m.L[0].isgalci) { m.geri = true; this._soyle(m.L[0], 'geri'); for (const d of m.L) this._cek(d); } }
  }
  /**
   * Çekilenler: geçidi yürüyüp ülkelerine döner, gözden uzaklaşınca sahneden kalkar.
   * Her modda ve kayıttan açılan baskında da işler (eskiden yalnız Maresal.js kaldırıyordu,
   * öbür hâllerde hattın kuzeyinde bir noktada dönüp duruyor, baskın bitmiyordu).
   */
  _gidenler(dt) {
    if ((this._gt = (this._gt ?? 0) - dt) > 0) return; this._gt = 0.4; const o = this.c.oyuncu, k = o.konum, by = o.bakis.yaw;
    for (const q of this.c.dalgalar.dusmanlar) {
      if (!q.canli || !q.geriCekil || q.garnizon || q.konum.z > -168) continue; q.uzakta = true; const x = q.konum.x - k.x, z = q.konum.z - k.z, u = Math.hypot(x, z), arkada = -Math.sin(by) * x - Math.cos(by) * z < u * 0.3;
      if (q.konum.z > -620 && u < 170 && !(arkada && u > 22) && !(u > 45 && !q.oyuncuyuGoruyor && !this.D.gorusAcikMi(A.set(k.x, k.y + 1.6, k.z), B.set(q.konum.x, q.konum.y + 1.4, q.konum.z)))) continue;
      siperiBirak(q); q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; if (this.c.maresal) this.c.maresal.er++;
    }
  }
  /** Hattın kuzeyinde yirmi beş saniye yol alamayan manga sırayla gediğe yüklenir. */
  _cakildi(m) {
    const q = m.L[0]; if (m.geri || q.garnizon || q.isgalci || q.gorevYeri) return; const L = m.L.filter((d) => !d.geriCekil && !d.nobet && d.konum.z < 0); if (!L.length) { m.durT = 0; if (m.yas > 420 && m.L.length <= 2 && m.temas > 12) for (const d of m.L) this._cek(d); return; }
    const z = L.reduce((t, d) => t + d.konum.z, 0) / L.length; if (m.enZ === undefined || z > m.enZ + 3 || z < m.enZ - 25) { m.enZ = z; m.durT = 0; return; } if ((m.durT = (m.durT ?? 0) + 0.5) < 25) return;
    m.durT = 11; let K = L.filter((d) => d._kol === m.sira && !(d._yuklen > 0)); if (L.length < 3 || !K.length) K = L; const uzun = K.length > 1 ? K.filter((d) => !UZUN.has(d.tur.silah)) : K; for (const d of uzun.length ? uzun : K) { d._yuklen = 22; if (d.toplan) d.toplan.bitti = true; this.D.gecisNoktasi(d.gecit ?? d.konum.x, d._yukH ??= V()); } this._soyle(K[0], 'yuklen');
  }
  _cek(d) { if (d.geriCekil || d._sancak !== undefined && this.c.isgal?.surer) return; d.geriCekil = true; d.nobet = d.toplan = d.ustHedef = d._akil = null; siperiBirak(d); d.durum = DURUM.YAKLASIYOR; d._hedefSec(); }
  _soyle(d, k) { if (this.soz > 0) return; const u = d.konum.distanceTo(this.c.oyuncu.konum); if (u > 38) return; this.soz = rastgele(5, 10); this.c.hud.altyazi?.(`${d.ulkeAdi ?? 'Düşman askeri'}: ${rastgeleSec(SOZ[k])}`, 1900); }

  /* ---------------- tek asker ---------------- */
  /**
   * @returns {null|{hiz:number, comel:number, ates:boolean, yuz:boolean}} null: temas yok, kendi işine bakar
   */
  yonet(d, dt, oyuncu, mesafe) {
    if (d._yuklen > 0) { d._yuklen -= dt; if (d.konum.z > 2.5 || d.geriCekil) d._yuklen = 0; else { if (d._akil) { d._akil = null; siperiBirak(d); } d.durum = DURUM.YAKLASIYOR; d._zorlaGecis = true; d.hedefNokta.copy(d._yukH); if (d.konum.z > -2.5) d.hedefNokta.z = 7; return null; } }
    const m = d._mng; if (!m || d._halat || d.geriCekil || oyuncu.bos || (m.temas > 9 && !d.oyuncuyuGoruyor) || mesafe > d.tur.menzil * 1.45 + 12) { if (d._akil) { d._akil = null; siperiBirak(d); if (d.durum !== DURUM.YAKLASIYOR) { d.durum = DURUM.YAKLASIYOR; d._hedefSec(); } } return null; }
    const a = d._akil ??= { evre: 'karar', t: 0, bak: 0, asagi: true, kal: 0, gormedi: 0, yer: V(), R: { hiz: 0, comel: 0, ates: false, yuz: true }, bomba: Math.random() < 0.4 ? 1 : 0, vurT: 9, can: d.can }, R = a.R, h = oyuncu.konum, gor = d.oyuncuyuGoruyor; a.t += dt; a.vurT += dt; if (gor) { if (m.temas > 8) this._soyle(d, 'temas'); m.temas = 0; a.gormedi = 0; } else a.gormedi += dt; if (d.can < a.can - 0.5) { a.vurT = 0; } a.can = d.can; R.ates = false; R.yuz = true; const dolum = d.sarjorDegistiriyor > 0, bas = d.bastirilma, agir = AGIR.has(d.tur.silah), uzun = UZUN.has(d.tur.silah);

    /* ağır yaralı: bir hat geri */ if (a.evre !== 'kos' && d.can < d.enFazlaCan * 0.32 && !a.kacti) { a.kacti = true; if (this._git(d, a, h, -13, 0, 16)) { a.kal = 99; return this._kos(d, a, R, mesafe, gor); } }
    /* burun buruna */ if (mesafe < 7.5 && gor) { a.evre = 'karar'; a.t = 0; siperiBirak(d); d.durum = DURUM.ATES; R.hiz = 0.25; R.comel = 0; R.ates = !dolum; this._yan(d, h, dt); return R; }

    switch (a.evre) {
      case 'karar': { d.durum = DURUM.ATES; R.hiz = 0; R.comel = 0.85; R.ates = gor && !dolum; if (a.t > (a.dus ??= rastgele(0.12, 0.5))) { a.dus = undefined; if (!this._git(d, a, h, uzun ? -4 : 3, 0, 14)) { a.evre = 'acik'; a.t = 0; a.kal = rastgele(1.8, 3.4); } } return a.evre === 'kos' ? this._kos(d, a, R, mesafe, gor) : R; }
      case 'kos': return this._kos(d, a, R, mesafe, gor);
      case 'siper': return this._siper(d, a, R, dt, { h, gor, mesafe, dolum, bas, agir, uzun, m });
      default: { /* açıkta: diz çöker, atar, kalkıp koşar */ d.durum = DURUM.ATES; R.hiz = 0; R.comel = 0.95; R.ates = gor && !dolum && bas < 0.75; if (a.t > a.kal || (a.vurT < 0.3 && a.t > 0.5)) { a.t = 0; a.kal = rastgele(1.8, 3.2); if (!this._git(d, a, h, a.vurT < 0.5 ? 0 : 10, d._kanat * 0.6, 15)) this._atil(d, a, h); } return a.evre === 'kos' ? this._kos(d, a, R, mesafe, gor) : R; }
    }
  }

  _siper(d, a, R, dt, { h, gor, mesafe, dolum, bas, agir, uzun, m }) {
    d.durum = DURUM.SIPERDE; R.hiz = 0; a.bak -= dt; if (d.konum.distanceTo(a.yer) > 2.2) { a.evre = 'karar'; a.t = 0; return R; }
    /* saklandığı hâlde vuruluyorsa siper tutmuyor */ if (a.asagi && a.vurT < 0.15 && a.t > 0.8 && !a.kacti) { a.evre = 'karar'; a.t = 0; siperiBirak(d); return R; }
    if (dolum || (bas > 0.62 && !agir)) { if (dolum && !a.dl) { a.dl = true; this._soyle(d, 'sarjor'); } a.asagi = true; a.bak = Math.max(a.bak, 0.45); } else { a.dl = false; if (a.bak <= 0) { a.asagi = !a.asagi; a.tur = (a.tur ?? 0) + (a.asagi ? 1 : 0); a.bak = a.asagi ? rastgele(0.7, 1.7) * (1 + bas * 1.4) * (uzun ? 1.6 : 1) : agir ? rastgele(3.2, 5.6) : uzun ? rastgele(1.8, 3) : rastgele(1.5, 2.9); a.cik = 0; } }
    R.comel = a.asagi ? 1 : 0.14; if (!a.asagi) { a.cik += dt; /* görmese de son bildiği yere bastırır */ R.ates = a.cik > 0.28 && (gor || (a.gormedi < 11 && (agir || d._kol !== m.sira) && mesafe < d.tur.menzil * 1.1)); }
    /* el bombası */ if (a.bomba && m.bomba <= 0 && a.asagi && a.t > 2.5 && mesafe > 13 && mesafe < 33 && (a.gormedi > 1.2 || a.tur > 2) && this._bombaAt(d, h)) { a.bomba--; m.bomba = rastgele(13, 24); this._soyle(d, 'bomba'); }
    /* sıçrama: sırası gelen, arkadaşı ateş altında tutarken çıkar */ const sabir = agir ? 3.2 : uzun ? 2 : 1; if (a.t > a.kal * sabir && !dolum && bas < 0.45 && !a.kacti && (m.L.length < 2 || d._kol === m.sira) && mesafe > (uzun ? 70 : agir ? 34 : 13)) { a.t = 0; a.kal = rastgele(3.5, 7.5); const kn = d._kanat ? d._kanat * rastgele(0.7, 1.15) : rastgele(-0.35, 0.35); if (this._git(d, a, h, uzun ? 5 : rastgele(10, 15), kn, 12, mesafe)) { this._soyle(d, d._kanat ? 'kanat' : 'sicra'); return this._kos(d, a, R, mesafe, gor); } if (!agir && !uzun && a.gormedi > 4) { this._atil(d, a, h); return this._kos(d, a, R, mesafe, gor); } }
    if (uzun && a.tur > 2 && a.t > 5) { a.tur = 0; this._git(d, a, h, rastgele(-6, 4), rastgeleSec([-1.2, 1.2]), 16); } return R;
  }
  _kos(d, a, R, mesafe, gor) {
    d.durum = DURUM.YAKLASIYOR; d.hedefNokta.copy(a.yer); const u = Math.hypot(a.yer.x - d.konum.x, a.yer.z - d.konum.z); R.hiz = u < 1.6 ? 0.8 : 1.42; R.comel = u < 1.4 ? 0.5 : 0.22; R.yuz = false; R.ates = false; if (gor && mesafe < 11) { R.yuz = true; R.ates = d.sarjorDegistiriyor <= 0; R.hiz *= 0.75; }
    if (u < 0.85 || (u < 1.7 && a.t > 3)) { a.evre = a.acikMi ? 'acik' : 'siper'; a.t = 0; a.tur = 0; a.asagi = true; a.bak = rastgele(0.4, 1.0); a.kal = Math.max(a.kal > 50 ? a.kal : 0, rastgele(3.5, 8)); a.yer.copy(d.konum); if (a.acikMi) a.kal = rastgele(1.6, 3); }
    else { /* yolda takılırsa ısrar etmez */ if ((a.iz = (a.iz ?? 0) + 0.016) > 0) { if (a.t - (a.sonT ?? 0) > 1.4) { const y = Math.hypot(d.konum.x - (a.sx ?? 1e6), d.konum.z - (a.sz ?? 1e6)); a.sx = d.konum.x; a.sz = d.konum.z; a.sonT = a.t; if (y < 0.7) { a.evre = 'acik'; a.t = 0; a.sonT = 0; a.kal = 1.2; siperiBirak(d); } } } if (a.t > 9) { a.evre = 'karar'; a.t = 0; } }
    return R;
  }
  /** Tehdide doğru `ileri` metre ötede, `kanat` radyan yana açılmış bir siper. */
  _git(d, a, h, ileri, kanat, azami, enUzak = 1e9) {
    if (this.butce <= 0) return false; this.butce--; const hed = d.ustHedef && !d.oyuncuyuGoruyor ? d.ustHedef : h; Y.set(hed.x - d.konum.x, 0, hed.z - d.konum.z).normalize(); const c = Math.cos(kanat), s = Math.sin(kanat), x = Y.x * c - Y.z * s, z = Y.x * s + Y.z * c; A.set(d.konum.x + x * ileri, d.konum.y, d.konum.z + z * ileri);
    const q = siperBul(this.D, d, B.copy(h).clone(), { merkez: A.clone(), azami, enAz: UZUN.has(d.tur.silah) ? 45 : 9 }); if (!q || (d._siperim === q.siper && ileri > 0) || (enUzak < 1e8 && Math.hypot(q.yer.x - h.x, q.yer.z - h.z) > enUzak + 2)) return false;
    siperiBirak(d); d._siperim = d.siper = q.siper; q.siper._sahip = d; a.yer.copy(q.yer); a.evre = 'kos'; a.acikMi = false; a.t = 0; a.sonT = 0; a.sx = undefined; d._yl && (d._yl.r = null); return true;
  }
  /** Siper yok: kısa bir atılım, sonra diz çöker. */
  _atil(d, a, h) { Y.set(h.x - d.konum.x, 0, h.z - d.konum.z).normalize(); const k = d._kanat * 0.7 + rastgele(-0.5, 0.5), c = Math.cos(k), s = Math.sin(k), u = rastgele(6, 10); A.set(d.konum.x + (Y.x * c - Y.z * s) * u, 0, d.konum.z + (Y.x * s + Y.z * c) * u); A.y = this.D.zemin(A.x, d.konum.y + 0.5, A.z); this.D.carpismaCoz(A, 0.5, 1.7, 0.4); siperiBirak(d); a.yer.copy(A); a.evre = 'kos'; a.acikMi = true; a.t = 0; a.sonT = 0; a.sx = undefined; }
  _yan(d, h, dt) { d._ysT = (d._ysT ?? 0) - dt; if (d._ysT <= 0) { d._ysT = rastgele(0.7, 1.4); d._ysY = Math.random() < 0.5 ? -1 : 1; } Y.set(h.x - d.konum.x, 0, h.z - d.konum.z).normalize(); d.hedefNokta.set(d.konum.x - Y.z * d._ysY * 4 - Y.x * 1.5, d.konum.y, d.konum.z + Y.x * d._ysY * 4 - Y.z * 1.5); }
  _bombaAt(d, h) { const E = this.c.elBombalari; if (!E || E.L.length > 3) return false; for (const q of this.c.dalgalar.aktifDusmanlar) if (q !== d && q.canli && q.konum.distanceToSquared(h) < 60) return false; d._bombaK = 0.95; this.atilacak.push({ d, t: 0.56, h: h.clone().add(V(rastgele(-2.2, 2.2), 0, rastgele(-2.2, 2.2))) }); return true; }
}
