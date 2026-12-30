/* ============================================================
   Takilmaca.js — BOŞ HARİTADA SERBEST DOLAŞMA

   Asker, halk, düşman yoktur; takvim, baskın, görev, para işlemez.
   Bütün silahlar, parçalar, araçlar, rampalar ve Tufan açıktır.
   İki ülkenin savunması, uçağı ve füzesi de oyuncunun elindedir:
   J masasındaki "Takılmaca" sayfasından yönetilir.

   Girerken künyenin (para, silahlar) kopyası alınır, çıkarken geri
   konur; burada yapılan hiçbir şey asıl kayda yazılmaz.
   ============================================================ */
import * as THREE from 'three';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { ses } from '../core/Audio.js';
import { SERBEST, rastgele } from '../core/Utils.js';
import { SILAHLAR, TAKVIYELER } from '../weapons/WeaponRegistry.js';
import { BICAK_SIRASI } from '../weapons/BicakTurleri.js';
import { FUZE_SIRASI } from '../entities/FuzeModel.js';
import { YENILER, OTO } from '../entities/FuzeArge.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), BAYRAK = ['kuvvet', 'fuzeSinirsiz', 'mermi', 'dalgaYok', 'hayalet'];
/** Işınlanılacak yerler: [ad, Hileler.isinla anahtarı] */
export const YERLER = [['Hat', ['hat']], ['Kasaba', ['meydan']], ['Füze üssü', ['fuze']], ['Atom merkezi', ['atom']], ['Araç parkı', ['garaj']], ['Havalimanı', ['havalimani']], ['Bor madeni', ['-150', '455']], ['Petrol sahası', ['130', '455']], ['Geçit', ['gecit']], ['Drenova', ['drenova']], ['Saray', ['saray']], ['Volkarya zırhlı parkı', ['zirhli']], ['Volkarya hava üssü', ['0', '-1355']], ['Volkarya sanayisi', ['20', '-1432']]];
/** Volkarya'nın vurabileceği yerler */
export const HEDEFLER = [['ben', 'Ben', null], ['hat', 'Hat', [0, 20]], ['kasaba', 'Kasaba', [0, 226]], ['ussu', 'Füzeler', [160, 170]], ['hava', 'Pist', [0, 387]]];

export class Takilmaca {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.acik = false; }

  ac() {
    if (this.acik) return; this.acik = true; const c = this.c, k = oyun.kunye; SERBEST.acik = true; c.serbestMod = true; document.body.classList.add('takilmaca');
    this.kunye = structuredClone(k); k.para = 99999999; const L = Object.keys(SILAHLAR).filter((s) => [2, 4].includes(SILAHLAR[s].yuva)); k.sahipSilahlar = [...new Set([...k.sahipSilahlar, ...L])]; for (const s of L) k.takviyeler[s] = [...new Set([...(k.takviyeler[s] ?? []), ...Object.keys(TAKVIYELER)])]; k.bicaklar = [...BICAK_SIRASI];
    this.hile = Object.fromEntries(BAYRAK.map((q) => [q, HILE[q]])); HILE.kuvvet = HILE.fuzeSinirsiz = HILE.mermi = HILE.dalgaYok = true; this.volkSav = 'kapali'; this.bizSav = false; this.hedef = 'hat'; this.volkBayrak = true;
  }
  /** cephe.basla dünyayı hazırladıktan sonra: insanlar çekilir, depolar dolar. */
  hazirla() {
    const c = this.c, F = c.fuzeler, A = F.arge; c.dalgalar.temizle(); this._insanlar(true); c.oyuncu.dokunulmaz = true;
    A.is = null; for (const k in A.kademe) A.kademe[k] = { menzil: 3, guc: 3, isabet: 3, dolum: 3 }; for (const k in YENILER) A.acik[k] = true; A.oto = OTO.length; F._on = {}; for (const k of FUZE_SIRASI) { F.stok[k] = 99; if (F.rampa[k].durum === 'bos') F.yukle(k); } c.nukleer.stok = Math.max(1, c.nukleer.stok); this._tufanTak();
    c.maresal.yakit = c.maresal.muhimmat = 100; c.kalkan.halSec('olagan', true); this.D.zaman.saatiAyarla(10); this.D.zaman.havaAyarla('parcali', true);
  }
  _tufanTak() { const A = this.c.nukleer.A; if (A?.tufan) A.tufan.visible = true; if (A?.baslik) A.baslik.visible = true; }
  kapat() {
    if (!this.acik) return; this.acik = false; SERBEST.acik = false; this.c.serbestMod = false; document.body.classList.remove('takilmaca'); const k = oyun.kunye; for (const q of Object.keys(k)) delete k[q]; Object.assign(k, this.kunye); Object.assign(HILE, this.hile); this.c.oyuncu.dokunulmaz = false; this._insanlar(false); this.c.direnis.bayraklar(false); this.c.nukleer.stok = 0; this.c.yikim.hepsiniOnar();
    const A = this.c.fuzeler.arge; A.sifirla?.(); for (const q of FUZE_SIRASI) this.c.fuzeler.stok[q] = 0;
  }

  /** Dost, halk, görevli: listeden çıkar, yerin altına alınır. Çıkışta aynen döner. */
  _insanlar(gizle) {
    const c = this.c; if (gizle) {
      this.gizli = []; const al = (d) => { if (!d) return; const L = d.splice(0); this.gizli.push([d, L]); for (const a of L) this._sakla(a); }; al(c.birlik?.askerler); al(c.birlik?.adaylar); al(c.halk?.siviller); al(c.maresal?.garnizon); this.tek = [c.komutan?.asker, ...(c.kidemliler?.liste ?? [])].filter((a) => a?.kok); for (const a of this.tek) this._sakla(a); if (c.komutan?.nesne) c.komutan.nesne.visible = false;
    } else { for (const [d, L] of this.gizli ?? []) { d.push(...L); for (const a of L) this._goster(a); } for (const a of this.tek ?? []) this._goster(a); if (c.komutan?.nesne) c.komutan.nesne.visible = true; this.gizli = this.tek = null; }
  }
  _sakla(a) { const k = a.kok ?? a.nesne; if (!k) return; a._takY = k.position.y; k.visible = false; k.position.y = -1520; for (const n of ['dostIsareti', 'isimEtiketi', 'canBariGrup']) if (a[n]) a[n].visible = false; if (a.kutu) { a._takP = a.kutu.pasif; a.kutu.pasif = true; } }
  _goster(a) { const k = a.kok ?? a.nesne; if (!k) return; k.visible = true; k.position.y = a._takY ?? 0; if (a.kutu) a.kutu.pasif = a._takP; }

  /* ---------------- masadaki işler ---------------- */
  isinla(y, ad) { const h = this.hileler; this.c.filo.in?.(true); if (this.c.pilot.binili) return 'Önce araçtan in.'; if (!h.isinla(y)) return 'Oraya gidilemedi.'; this.c.hud.bildirim(ad.toLocaleUpperCase('tr-TR'), '', '', 2200, 'isin'); return null; }
  aracGetir(tip) { const o = this.c.oyuncu, y = o.bakis.yaw; if (o.konum.y < this.D.arazi.yukseklik(o.konum.x, o.konum.z) - 1.5) return 'Yer altında araç getirilemez.'; const x = o.konum.x - Math.sin(y) * 10, z = o.konum.z - Math.cos(y) * 10; this.c.filo.ekle(tip, { x, z, yaw: y + Math.PI / 2, no: String(20 + ((Math.random() * 79) | 0)) }); return null; }
  havaAraci(ad) { const r = this.hileler.pilotYap(ad); return r === false ? 'Zaten bir hava aracındasın.' : r === 'İyi uçuşlar' ? null : r; }
  hedefNokta() { const q = HEDEFLER.find((h) => h[0] === this.hedef)?.[2], o = this.c.oyuncu.konum, x = q ? q[0] : o.x, z = q ? q[1] : o.z; return V(x, this.D.yukseklik(x, z), z); }
  volkFuze(n = 4) { const F = this.c.dusmanFuze; F.zorla = this.hedefNokta(); for (let i = 0; i < n; i++) F.sira.push(0.4 + i * rastgele(1.4, 2.6)); ses.siren?.(this.c.oyuncu.konum, 6); return null; }
  volkUcak() { const M = this.c.maresal; M.yakit = 100; return M._jetKaldir(0, this.hedefNokta()) ? null : 'Uçakları şu an havada ya da vurulmuş.'; }
  volkHeli() { const M = this.c.maresal, h = this.hedefNokta(); M.yakit = 100; return M._kuzgun(h.x / 0.7, false) ? null : 'Helikopterleri şu an havada.'; }
  savunma(ne, v) { if (ne === 'volk') { this.volkSav = v; if (v !== 'kapali') this.c.kalkan.halSec(v, true); } else this.bizSav = v; }
  bayrak(volk) { this.volkBayrak = volk; this.c.direnis.bayraklar(!volk); this.c.maresal._bayrakYaz?.(!volk); }
  anit() { const A = this.c.anit, b = A.kayit; if (A.hal === 'volk' && b) { this.c.yikim.yik(b, V(b.x, b.y + 6, b.z)); return null; } if (A.yapilabilir) { A.secimAc(); return 'kapat'; } return A.hal === 'insaat' ? 'Anıt yapılıyor, birkaç saat sürer.' : 'Anıt zaten ayakta.'; }
  onar() { this.c.yikim.hepsiniOnar(); this.hileler.filoYenile(); const E = this.c.enkaz; let n = 0; while (E.L.length && n++ < 2000) E._al(E.L[0], 9); this.c.nukleer.serpinti.sifirla?.(); if (this.c.nukleer.serpinti.L) this.c.nukleer.serpinti.L.length = 0; for (const b of this.c.ozSavunma.L) { b.can = b.enCan; b.kalan = b.T.adet; this.c.ozSavunma._gorunus(b); } for (const t of this.c.maresal.u.tesisler) { if (t.enCan) t.can = t.enCan; t.yara = 0; } return null; }

  guncelle(dt) {
    if (!this.acik) return; const c = this.c, M = c.maresal, b = { balistik: c.balistik, kamera: c.motor.kamera, oyuncu: c.oyuncu }; c.havaSayaci = c.ucakSayaci = 1e3; if (oyun.kunye.para < 5e7) oyun.kunye.para = 99999999;
    for (const j of M.jetler) j.guncelle(dt, b); for (const h of M.heliler) h.guncelle(dt, b); M.roket.guncelle(dt, b, this.D); if ((this._t = (this._t ?? 0) - dt) > 0) return; this._t = 1; for (const k of FUZE_SIRASI) if (c.fuzeler.stok[k] < 50) c.fuzeler.stok[k] = 99; if (!c.nukleer.is && c.nukleer.stok < 1) { c.nukleer.stok = 1; this._tufanTak(); }
  }
}
