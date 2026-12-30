/* ============================================================
   HavaAvi.js — SEN UÇARKEN KARŞI TARAF

   Oyuncu havadayken Volkarya'nın komutanı bakar: radarı görüyor
   mu, yakıtı var mı, hangarda sağlam uçak kaldı mı, adamlarının
   yüreği yerinde mi? Çıkarabiliyorsa çıkarır.
     uçağa karşı      VJ-31'ler peşine takılır, arkana geçmeye
                      çalışır; füze ve top atar
     helikoptere karşı Kuzgun ya da uçak
     sınırı geçen araca Kuzgun roketle iner
   Ağır yaralanan, yakıtı biten ya da hedefi kaçıran üssüne döner.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { ayarlar } from '../core/Settings.js';
import { TUR } from './HavaKalkani.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), sar = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const KALKTI = ['Drenova\'dan kalkış var, size dönüyorlar!', 'Radarda karşı uçak belirdi, doğruca size geliyor.', 'Arkanıza dikkat, avcı kaldırdılar!'], KUZGUN = ['Kuzgun havalandı, sizi arıyor.', 'Karşı helikopter size doğru geliyor!'], DONDU = ['Üstünüzdekiler dönüyor.', 'Peşinizi bıraktılar.'];
const FUZE = { ...TUR.atmaca, hiz: 235 };

export class HavaAvi {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.sifirla(); }
  sifirla() { this.gorulme = 0; this.bekle = rastgele(12, 26); this.ara = 0; this.arac = 40; this._yok = 0; }
  get M() { return this.c.maresal; }
  /** Kaldıracak gücü var mı? Yoksa neden yok, senaryolar da sorar. */
  engel(yakit = 14) { const M = this.M, d = this.c.devlet; if (this.c.modAdi !== 'cephe') return 'mod'; if (d?.yonetimde || M.ateskes > 0) return 'barış'; if (!M.ayakta('yakit') && M.yakit < 30) return 'yakıt deposu yıkık'; if (M.yakit < yakit) return 'yakıt yok'; if (M.moral < 22) return 'moral çökük'; if (this.c.nukleer?.serpinti.tehlikeli({ x: 0, z: -1320 }, 0.25)) return 'radyasyon'; if ((this.c.kalkan?.susS ?? 0) > 0) return 'elektrik kesik'; return null; }
  goruyor(p) { return p.z < -40 || (this.c.kalkan?.radar && p.y - this.D.yukseklik(kistir(p.x, -1540, 300), kistir(p.z, -1520, 540)) > 32); }

  /** Uçakları peşine takar. @returns {number} kalkan sayısı */
  ucakKaldir(n = 1) {
    if (this.engel()) return 0; let k = 0; for (const j of this.M.jetler) { if (k >= n || !j.hazir || j.durum !== 'park' || (j.yenilemeSure > 0 && j.dustu)) continue; const av = { t: 0, fuze: 2, fb: rastgele(4, 8), kac: 0, faz: Math.random() * 6 }; if (j.gorevVer({ hedefler: [V(0, 40, -200)], adet: 0, avci: (u, dt) => this._avla(u, av, dt) })) { this.M.yakit -= 12; k++; } } return k;
  }
  _avla(j, av, dt) {
    const a = this.c.pilot?.hedef; av.t += dt; if (!a) { av.kayip = (av.kayip ?? 0) + dt; if (av.kayip > 7) return true; j._hava(dt, j.p.x + Math.cos(j.yaw + 0.6) * 300, 110, j.p.z - Math.sin(j.yaw + 0.6) * 300, 92); return false; }
    av.kayip = 0; if (av.t > 150 || j.can < j.enCan * 0.36 || a.p.z > 700 || Math.abs(a.p.x) > 1500) return true;
    const hz = a.hz ?? this.c.pilot.hz ?? V(), u = A.copy(a.p).sub(j.p).length(), on = Math.abs(sar(Math.atan2(-(a.p.z - j.p.z), a.p.x - j.p.x) - j.yaw)), gor = B.copy(a.p).addScaledVector(hz, kistir(u / 210, 0, 1.6)), v = a.v ?? 60;
    if (av.kac > 0) { av.kac -= dt; j._hava(dt, j.p.x + Math.cos(j.yaw + av.yan) * 260, Math.max(50, a.p.y + 40), j.p.z - Math.sin(j.yaw + av.yan) * 260, 125, 1.4); }
    else { const sal = j.can < j.enCan * 0.7 ? Math.sin(av.t * 1.7 + av.faz) * 34 : 0; j._hava(dt, gor.x - Math.sin(j.yaw) * sal, gor.y, gor.z - Math.cos(j.yaw) * sal, kistir(v * 1.06 + (u > 260 ? 42 : 6), 74, 185), 1.75); j.p.y += kistir((a.p.y - j.p.y) * 0.5, -34, 34) * dt; if (u < 42) { av.kac = rastgele(2.6, 4.4); av.yan = Math.random() < 0.5 ? 0.9 : -0.9; } }
    const yerY = this.D.yukseklik(kistir(j.p.x, -1540, 300), kistir(j.p.z, -1520, 540)); if (j.p.y < yerY + 18) j.p.y = yerY + 18; const dik = Math.abs(a.p.y - j.p.y) / Math.max(1, u);
    /* füze: arkasından, uzaktan */ av.fb -= dt; if (av.fuze > 0 && av.fb <= 0 && u < 420 && u > 110 && on < 0.4 && dik < 0.6) { av.fb = rastgele(11, 17); av.fuze--; const K = this.c.kalkan, t = a._hk ??= { ucak: a, tip: a.tip === 'heli' ? 'heli' : 'ucak', p: a.p, atanan: 0, onem: 2, oyuncu: true, get canli() { return a.canli; } }; t.oyuncu = true; K._at({ konum: j.p.clone().setY(j.p.y - 5), T: FUZE, g: j.nesne, k: 'atmaca' }, t); K.onlem.at(-1).v.set(Math.cos(j.yaw), 0, -Math.sin(j.yaw)).multiplyScalar(90); }
    /* top */ if (u < 210 && on < 0.16 && dik < 0.3) { av.tb = (av.tb ?? 0) - dt; if (av.tb <= 0) { av.seri = (av.seri ?? 0) + 1; av.tb = av.seri % 11 === 0 ? rastgele(0.8, 1.5) : 0.085; const n = j.p.clone().add(V(Math.cos(j.yaw) * 6, -0.3, -Math.sin(j.yaw) * 6)), s = u * 0.045; this._mermi(n, a, s, 0.15 * kistir(1.25 - u / 210, 0.3, 1), 11); } }
    return false;
  }
  _mermi(n, a, s, sans, h) { const c = this.c, b = a.p.clone().add(V(isaretliRastgele(s), isaretliRastgele(s), isaretliRastgele(s))); c.balistik?.izEkle(n, b, 0.8); ses.atis('makineli', n); if (Math.random() < sans && !HILE.aracSaglam) { a.hasarAl(h * ayarlar.zorluk.dusmanHasar * rastgele(0.8, 1.3), 'ucaksavar'); c.balistik?.parcacikEkle({ konum: a.p.clone(), hiz: V(isaretliRastgele(6), isaretliRastgele(6), isaretliRastgele(6)), renk: new THREE.Color(0xffd080), boyut: 0.7, sure: 0.22, yercekimi: 0.4, surukleme: 1 }); } }

  /** Kuzgun: helikopterin ya da aracın peşine. */
  kuzgunKaldir(bul) {
    const h = this.M.heliler.find((q) => q.hazir); if (this.engel(10) || !h) return false; const yer = V(), ilk = bul(); if (!ilk) return false; yer.copy(ilk.p); const ok = h.gorevVer({ tur: 'saldiri', avci: true, yer, sure: 75, hedef: () => { const a = bul(); if (!a) { this._kk = (this._kk ?? 0) + 1; if (this._kk > 180) { h.durum = 'donus'; h.t = 0; } return null; } this._kk = 0; yer.copy(a.p); return a.p.distanceTo(h.p) < 210 ? a.p : null; }, ates: () => {
      const a = bul(); if (!a) return; const n = h.p.clone().setY(h.p.y - 1), u = n.distanceTo(a.p), hava = a.havadaMi; if (!this.D.gorusAcikMi(n, a.p.clone().setY(a.p.y + 1.4))) return; if (h._seri === 8 && !hava && Math.random() < 0.5) { this.M.roket.at(n, a.p.clone(), { hiz: 66, R: 5, hasar: 54, sac: 4.5, onPatla: (p, R, q) => { this.M.patla(p, R, q); for (const w of this.c.filo.liste) if (!w.volk && w.canli && w.p.distanceTo(p) < R + 1.5) w.hasarAl(150, 'patlama'); } }); h._seri = 0; return; }
      this._mermi(n, a, u * 0.04, 0.17 * kistir(1.2 - u / 210, 0.25, 1), hava ? 13 : 16); } }); if (ok) this.M.yakit -= 9; return ok;
  }

  guncelle(dt) {
    const c = this.c, a = c.pilot?.hedef; if (c.modAdi !== 'cephe' || HILE.gorunmez) return; this.ara = Math.max(0, this.ara - dt); if (c.pilot && c.pilot.heliIsik > 0) c.pilot.heliIsik -= dt;
    if (a) { this._yok = 0; if (this.goruyor(a.p)) this.gorulme += dt; if (this.gorulme > this.bekle && this.ara <= 0) { this.ara = 14; if (!this.havadaki) { const iki = this.M.moral > 55 && (c.takvim?.gun ?? 1) > 1; let n = 0, k = false; if (a.tip === 'heli') { k = this.kuzgunKaldir(() => c.pilot?.hedef); if (!k || this.M.moral > 70) n = this.ucakKaldir(1); } else n = this.ucakKaldir(iki ? 2 : 1); if (n || k) { this.bekle = rastgele(70, 130); this.gorulme = 0; c.hud.birlikSesi?.('Kule', rastgeleSec(k && !n ? KUZGUN : KALKTI)); } } } }
    else if ((this._yok += dt) > 20) { this.gorulme = 0; this.bekle = rastgele(12, 26); }
    const s = !!this.havadaki; if (this._once && !s && a) c.hud.birlikSesi?.('Kule', rastgeleSec(DONDU)); this._once = s;
    /* sınırın ötesinde araç */ const w = c.filo?.binili; if (w && w.p.z < -90 && !w.volk) { this.arac -= dt; if (this.arac <= 0) { this.arac = rastgele(110, 190); if (this.kuzgunKaldir(() => { const q = c.filo.binili; return q && q.p.z < -20 ? q : null; })) c.hud.birlikSesi?.('Gözcü', rastgeleSec(KUZGUN)); } } else this.arac = Math.min(60, this.arac + dt * 0.2);
  }
  /** Şu an peşinde olan var mı? */
  get havadaki() { return this.M.jetler.some((j) => j.havada && j.g?.avci) || this.M.heliler.some((h) => h.havada && h.g?.avci); }
}
