/* ============================================================
   OzSavunma.js — GÖĞÜMÜZÜ KENDİ KENDİNE KORUYAN SİSTEM

   Dört batarya baştan kuruludur ve emir beklemez: radar göğü
   tarar, en tehlikeli olanı seçer, füzesini yollar, boşalan
   tüpleri doldurur. Oyuncunun satın aldığı GÖKPERDE araçları ile
   GÖKBÖRÜ rampası bunun üstüne eklenir.

     sıra       gelen füze, uçak, helikopter; yakındakinden başlar
     paylaşma   iki batarya aynı hedefe birlikte atmaz
     pay        bir hedefe en çok iki üç füze gider, gerisi uçaksavarın işidir
     açık       aynı anda çok şey gelirse yetişemez; bataryanın
                kendisi de vurulabilir, ekip birkaç dakikada onarır
   ============================================================ */
import * as THREE from 'three';
import { rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TUR = {
  siper: { menzil: 800, adet: 4, yenile: 26, ara: 1.1, tepki: [1.2, 2.6], vurus: { fuze: 0.74, ucak: 0.44, heli: 0.28 }, taban: 26 },
  perde: { menzil: 400, adet: 4, yenile: 20, ara: 0.9, tepki: [0.9, 2.0], vurus: { fuze: 0.66, ucak: 0.42, heli: 0.36 }, taban: 9 }
};
const SOZ = {
  fuze: ['Gelen füzeyi gördük, karşılıyoruz.', 'Füze radarda. Kilitlendi, ateş!', 'Hedef füze, yolluyoruz.'],
  ucak: ['Karşı uçak radarda, kilitlendi.', 'Uçak menzilde. Füze yolda!', 'Göğümüze girdi, çıkamayacak.'],
  heli: ['Kuzgun\'u gördük, ateş ediyoruz.', 'Alçaktan helikopter! Kilitlendi.'],
  vurdu: ['Vurduk! Havada dağıldı.', 'Hedef düştü.', 'Gökte bitti işi.', 'İsabet. Parçalara dikkat!'],
  kacti: ['Iskaladık, yeniden kilitleniyoruz.', 'Kaçtı, ikinciyi yolluyoruz.']
};

export class OzSavunma {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = this.D.ozBatarya.L.map((b) => ({ ...b, T: TUR[b.k], enCan: 300 })); this.sifirla(); }
  sifirla() { this.dusurulen = 0; this.atilan = 0; this.acik = true; this._soz = 0; for (const b of this.L) { Object.assign(b, { can: b.enCan, kalan: b.T.adet, dol: 0, t: 0, onarim: 0, goren: null, yan: null }); this._gorunus(b); } }
  _gorunus(b) { const f = b.m.fir; f.yuk.forEach((y, i) => { y.visible = i < b.kalan; }); const sag = b.can > 0; b.g.rotation.z = sag ? 0 : 0.11; b.g.rotation.x = sag ? 0 : -0.05; f.kol.rotation.x = sag ? f.aci[1] : -0.16; b.g.updateMatrix(); f.kol.updateMatrix(); b.g.updateMatrixWorld(true); if (sag !== b._sag) { b._sag = sag; this._karart(b, !sag); } }
  /** Yanan bataryanın sacı isle kaplanır, onarılınca eski rengine döner. */
  _karart(b, k) { b.g.traverse((n) => { if (!n.isMesh || Array.isArray(n.material)) return; if (k) { if (n._temiz) return; n._temiz = n.material; const m = this._is ??= new Map(); if (!m.has(n.material)) { const y = n.material.clone(); y.onBeforeCompile = n.material.onBeforeCompile; y.customProgramCacheKey = n.material.customProgramCacheKey; y.color?.multiplyScalar(0.16); y.emissive?.setHex(0); if ('roughness' in y) y.roughness = 0.95; m.set(n.material, y); } n.material = m.get(n.material); } else if (n._temiz) { n.material = n._temiz; n._temiz = null; } }); }
  /** Vurulan batarya: dolu tüpler sırayla patlar, sonra uzun uzun yanar. */
  _yan(b, dt) {
    const Y = b.yan; if (!Y) return; Y.t += dt; if (Y.n > 0 && Y.t > Y.s) { Y.n--; Y.s = Y.t + rastgele(0.25, 0.9); const p = V(b.x + isaretliRastgele(2.2), b.y + rastgele(1.2, 3), b.z + isaretliRastgele(2.2)); this.c.havaDestegi._patlamaEfekti(p, Y.n ? 5 : 9); const o = this.c.oyuncu, u = o.konum.distanceTo(p); if (u < 9) o.hasarAl(46 * (1 - u / 10), p, 'patlama'); }
    if (Y.t > 75) { b.yan = null; return; } if ((Y.k = (Y.k ?? 0) - dt) <= 0 && this.c.motor.kamera.position.distanceToSquared(b.konum) < 160000) { Y.k = 0.12; this.c.patlama.yanma(b.x + isaretliRastgele(1.6), b.y + 1.2, b.z + isaretliRastgele(1.6), Y.t < 50 ? 1.7 : 0.9, Math.random() < 0.4); }
  }
  get ayakta() { return this.L.filter((b) => b.can > 0).length; }
  get ozet() { const n = this.ayakta; return n ? `${n} batarya nöbette, ${this.L.reduce((a, b) => a + (b.can > 0 ? b.kalan : 0), 0)} füze atışa hazır${this.dusurulen ? `. Bugüne dek ${this.dusurulen} hedef düşürdüler` : ''}.` : 'Bataryaların hepsi onarımda, gökyüzü açık.'; }

  /** Havadaki düşman: [{a, tur}] */
  _tehdit() {
    const M = this.c.maresal, L = []; for (const m of this.c.dusmanFuze.ucan) if (m.canli && m.t > m.T * 0.3) L.push({ a: m, tur: 'fuze', p: m.p, o: 30 + m.t / m.T * 25 });
    for (const j of M.jetler) if (j.havada && j.canli && !j.oyuncuda) L.push({ a: j, tur: 'ucak', p: j.p, o: j.p.z > -40 ? 26 : 14 }); for (const h of M.heliler) if (h.havada && h.canli) L.push({ a: h, tur: 'heli', p: h.p, o: h.p.z > -60 ? 22 : 8 }); for (const a of this.c.volkIha?.L ?? []) if (a.canli && a.havada && a.p.z > -250) { if (a.tur !== 'zipkin') L.push({ a, tur: 'ucak', p: a.p, o: 21 }); else L.push({ a, tur: 'heli', p: a.p, o: 12 }); } return L;
  }
  _paylasildi(a) { const F = this.c.fuzeler; return F.ucan.filter((m) => m.ucak === a && !m.bitti).length; }
  _batarya(b, dt, H) {
    if (b.can <= 0) { if ((b.onarim -= dt) <= 0) { b.can = b.enCan; b.kalan = b.T.adet; b.yan = null; this._gorunus(b); this.c.havaDefteri?.yaz(`${b.ad} bataryası yeniden nöbette`, 'iyi'); this.c.hud.birlikSesi?.(b.ad, 'Onarım bitti, radar yeniden dönüyor.'); } return; }
    if (this.D.ozBatarya.nesne.visible && b.m.fir.radar) b.m.fir.radar.rotation.y += dt * (H.length ? 3.2 : 1.3);
    if (b.kalan < b.T.adet && (b.dol += dt) >= b.T.yenile / b.T.adet) { b.dol = 0; b.kalan++; this._gorunus(b); }
    if (b.kalan <= 0 || (b.t -= dt) > 0 || !H.length) { if (!H.length) b.goren = null; return; }
    let en = null, s = -1e9; for (const h of H) { const u = h.p.distanceTo(b.konum); if (u > b.T.menzil) continue; const y = h.p.y - this.D.yukseklik(Math.max(-1540, Math.min(300, h.p.x)), Math.max(-1520, Math.min(540, h.p.z))); if (h.tur !== 'fuze' && y < b.T.taban) continue; if (this._paylasildi(h.a) || (h.a._ozN ?? 0) >= (h.tur === 'fuze' ? 2 : 3)) continue; const p = h.o - u * 0.045; if (p > s) { s = p; en = h; } }
    if (!en) return; if (b.goren !== en.a) { b.goren = en.a; b.t = rastgele(...b.T.tepki); return; } this._at(b, en); b.t = b.T.ara; }
  _at(b, h) {
    const F = this.c.fuzeler, no = b.T.adet - b.kalan, vur = Math.random() < b.T.vurus[h.tur] - Math.max(0, this.H.length - 3) * 0.05; b.g.updateWorldMatrix(true, true); const y = b.m.fir.yuk[no]; if (y) y.visible = true;
    F._firlat({ k: 'gokboru', T: { dik: true }, yer: { konum: V(b.x, b.y, b.z) }, yuk: b.m.fir.yuk, hedef: h.p.clone(), kaynak: 'oto', ucak: h.a, iska: !vur, vuruldu: () => { if (vur) this.dusurulen++; this._soyle(b, vur ? 'vurdu' : 'kacti'); } }, no); b.kalan--; b.dol = 0; this.atilan++; h.a._ozN = (h.a._ozN ?? 0) + 1; this._gorunus(b); this._soyle(b, h.tur, true);
  }
  _soyle(b, k, once = false) { const z = this.c.zaman; if (once && z - this._soz < 7) return; this._soz = z; if (once || Math.random() < 0.6) this.c.hud.birlikSesi?.(b.ad, rastgeleSec(SOZ[k])); }
  /** Karşının bombası, füzesi bataryaya da değer. */
  alan(p, R, h) { for (const b of this.L) { if (b.can <= 0) continue; const u = Math.hypot(p.x - b.x, p.z - b.z); if (u > R + 4) continue; b.can -= h * 4.4 * (1 - u / (R + 6)); if (b.can > 0) { this.c.hud.birlikSesi?.(b.ad, 'Yakına düştü, hasar aldık. Radar hâlâ ayakta!'); continue; } { b.can = 0; b.onarim = 210; b.yan = { t: 0, n: 2 + b.kalan, s: 0.35 }; b.kalan = 0; this._gorunus(b); this.c.havaDestegi._patlamaEfekti(b.konum, 11); this.c.havaDefteri?.yaz(`${b.ad} bataryası vuruldu`, 'kotu', { x: b.x, z: b.z }); this.c.hud.bildirim(`${b.ad} SUSTU`, 'Ekip onarıyor, birkaç dakika bu yan açık', 'tehlike', 5200, 'batarya'); } } }

  guncelle(dt) {
    for (const b of this.L) if (b.yan) this._yan(b, dt);
    if (this.c.modAdi !== 'cephe' && !(this.c.serbestMod && this.c.takil.bizSav)) return; const H = this.H = this._tehdit(); for (const b of this.L) if (H.length || b.can <= 0 || b.kalan < b.T.adet || this.D.ozBatarya.nesne.visible) this._batarya(b, dt, H);
    /* göğümüzden çıkan uçağın sayacı sıfırlanır: her akın yeni bir akındır */ for (const a of this.c.maresal.havaAraclari) if (a._ozN && !a.havada) a._ozN = 0;
    /* parktaki GÖKPERDE'nin mürettebatı alarmda kendisi kurar */
    if (H.length && (this._k = (this._k ?? 0) - dt) <= 0) { this._k = 2; const Y = this.c.fuzeAraclari; if (this.c.kuvvet.acik('fuzearac')) for (const a of Y.liste) { const f = Y.hal(a); if (a.T.fuze.k === 'gokboru' && f.u <= 0 && !f.is && !a.koltuk.surucu && this.c.filo.binili !== a && Math.abs(a.v) < 0.2) Y.kur(a); } }
  }
  durumuVer() { return { b: this.L.map((b) => [Math.round(b.can), b.kalan, Math.round(b.onarim)]), d: this.dusurulen }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; this.dusurulen = k.d ?? 0; k.b?.forEach(([can, kalan, on], i) => { const b = this.L[i]; if (b) { Object.assign(b, { can: Math.min(can, b.enCan), kalan, onarim: on }); this._gorunus(b); } }); }
}
void ses; void isaretliRastgele;
