/* ============================================================
   AtomGorevi.js — TUFAN

   Karşı enstitüden dört parça alınır, bizim montaj salonundaki
   yuvalara takılır; başlık tamamlanınca vinç onu rampadaki
   füzenin üstüne indirir. Silah hazırdır ve orada DURUR:
   general aynı dakika telsize çıkar, ateşleme kürsüsü hiçbir
   koşulda çalışmaz. Kazancı caydırıcılıktır.
   ============================================================ */
import * as THREE from 'three';
import { rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { parca } from '../entities/FuzeModel.js';
import { PARCALAR, PARCA_SIRASI, parcaCiz } from '../world/Nukleer.js';

export const IKAZ = [
  'Ne yapıyorsun ulan sen?', 'O şeyi rampaya mı diktin? Telefonum susmuyor, "sizinki ne yapıyor" diyorlar. Ne diyeceğim ben adamlara?',
  'Bak, kulağını aç. O füze orada duracak. Süs gibi duracak. Karşı taraf görecek, korkacak, bitti.', 'Kürsünün anahtarını söktürdüm bile. Yanına yaklaşma.', 'İşi yapmışsın, helal olsun, onu da söyleyeyim. Ama bir daha haber vermeden böyle iş yok. Tamam mı?'
];
const KURSU = ['Çek elini oradan. Duydun mu beni? Çek.', 'Hâlâ mı oradasın sen? Çık o sığınaktan, çay iç, kafanı topla.', 'Yok dedim. Bin kere bas, bin kere yok.', 'Kapattırdım orayı. Boşuna uğraşma, hadi işine.', 'Oğlum sen beni deli mi edeceksin? Olmaz dedik ya.'];

export class AtomGorevi {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.A = this.D.atom; this.U = this.D.ulke; this.grup = {}; this.yuvada = {};
    for (const k of PARCA_SIRASI) { const g = this.grup[k] = parca((K) => parcaCiz(K, k), { ad: 'parca-' + k }); g.scale.setScalar(1.35); g.position.copy(this.U.parcaYerleri[k]); this.U.nesne.add(g); const y = this.yuvada[k] = parca((K) => parcaCiz(K, k), { ad: 'parca-' + k }); y.scale.setScalar(1.35); y.position.copy(this.A.yuvalar[k].konum); y.rotation.y = this.A.yuvalar[k].yaw; y.visible = false; this.A.nesne.add(y); }
    this.sifirla();
  }
  sifirla() { this.durum = Object.fromEntries(PARCA_SIRASI.map((k) => [k, 'dusman'])); this.asama = 0; this.t = 0; this.kursu = 0; this._goster(); }
  /** asama: 0 parça toplama, 1 vinç taşıyor, 2 rampada hazır */
  get takili() { return PARCA_SIRASI.filter((k) => this.durum[k] === 'takili').length; }
  _goster() {
    for (const k of PARCA_SIRASI) { this.grup[k].visible = this.durum[k] === 'dusman'; this.yuvada[k].visible = this.durum[k] === 'takili' && this.asama === 0; } const b = this.A.baslik; if (this.asama === 2) b.position.copy(this.A.baslikYeri); else if (this.asama === 0) b.position.copy(this.A.besik);
    for (const e of this.U.etkilesimler) if (e.tur === 'atomParca') { e._r ??= e.yaricap; e.yaricap = this.durum[e.parca] === 'dusman' ? e._r : 0; } for (const e of this.A.etkilesimler) if (e.tur === 'atomYuva') e.kapali = this.durum[e.parca] === 'takili';
  }

  /* ---------------- etkileşimler ---------------- */
  parcaAl(k) {
    if (this.durum[k] !== 'dusman') return; this.durum[k] = 'canta'; this._goster(); const c = this.c, P = PARCALAR[k]; c.tecizhat.ver('atom_' + k); ses.sarjor?.('tak'); c.hud.bildirim(P.ad, 'Çantana girdi · bizim montaj salonuna götür', 'basari', 5200, 'atom'); oyun.paraEkle?.(1500, 'atom');
    const M = c.maresal; if (M?.garnizonAcik) { ses.siren?.(new THREE.Vector3(207, 8, -640), 9); for (const q of M.garnizon) if (q.canli && q.nobet && Math.hypot(q.konum.x - 207, q.konum.z + 640) < 75) q.alarmVer?.(); c.hud.bildirim('ENSTİTÜDE ALARM', 'Parçanın yerinde olmadığını gördüler', 'tehlike', 4200, 'atomalarm'); } const kal = PARCA_SIRASI.filter((q) => this.durum[q] === 'dusman').length; setTimeout(() => c.hud.altyazi(kal ? `Kalan parça: ${kal}` : 'Hepsi sende. Şimdi buradan sağ çıkman lazım.', 3600), 1500); c._oturumKaydet?.();
  }
  yuva(k) {
    const c = this.c, P = PARCALAR[k]; if (this.durum[k] === 'dusman') { c.hud.bildirim(P.ad + ' EKSİK', 'Drenova Atom Enstitüsü\'nde. Haritada işaretli.', 'uyari', 4200, 'atom'); return; } if (this.durum[k] !== 'canta') return; c.tecizhat.esyaAl('atom_' + k); this.durum[k] = 'takili'; this._goster(); ses.sarjor?.('sok'); setTimeout(() => ses.sarjor?.('tak'), 350); const n = this.takili;
    c.hud.bildirim(P.ad + ' TAKILDI', n < 4 ? `${n} / 4 parça yerinde` : 'Başlık tamam. Vinç rampaya götürüyor.', 'basari', 5200, 'atom'); if (n === 4) { this.asama = 1; this.t = 0; for (const q of PARCA_SIRASI) this.yuvada[q].visible = false; } c._oturumKaydet?.();
  }
  ateslemeyeBas() {
    const c = this.c; if (this.asama < 2) { c.hud.bildirim('KÜRSÜ ÖLÜ', this.asama === 1 ? 'Başlık henüz takılıyor' : `Başlık eksik: ${this.takili} / 4 parça`, 'uyari', 3400, 'atom'); ses.kuruTetik?.(); return; }
    ses.arayuz('hata'); this._telsiz([KURSU[this.kursu++ % KURSU.length]]); c.hud.bildirim('ANAHTAR DÖNMÜYOR', 'Ateşleme hattı generalin emriyle kesik', 'uyari', 3600, 'atom');
  }
  _telsiz(L, i = 0) { const c = this.c; if (i >= L.length || !c.aktif) { ses.telsiz(false); return; } ses.telsiz(true); const s = 2200 + L[i].length * 58; c.hud.generalMesaji(L[i], { sure: s, alt: 'TELSİZ' }); setTimeout(() => this._telsiz(L, i + 1), s + 250); }

  _hazir() {
    this.asama = 2; this._goster(); const c = this.c; ses.siren?.(this.A.rampaKonum, 5); c.hud.gunDuyurusu?.('TUFAN', 'RAMPADA HAZIR', 'Başlık yerine oturdu'); oyun.paraEkle?.(20000, 'atom'); if (c.maresal) { c.maresal.moral = Math.max(10, c.maresal.moral - 25); c.maresal.ateskes = Math.max(c.maresal.ateskes ?? 0, 2); }
    setTimeout(() => this._telsiz(IKAZ), 3200); setTimeout(() => { if (c.aktif) c.hud.bildirim('KARŞI TARAF GERİ ADIM ATTI', 'Volkarya iki gün baskın yapmayacak · +20.000 ₺', 'basari', 7000, 'atomson'); }, 26000); c._oturumKaydet?.();
  }

  guncelle(dt) {
    const z = this.c.zaman, o = this.c.oyuncu.konum; if (this.U.nesne.visible) for (const k of PARCA_SIRASI) if (this.grup[k].visible) this.grup[k].rotation.y += dt * 0.5; if (this.durum.kor === 'dusman') this.grup.kor.position.y = this.U.parcaYerleri.kor.y + Math.sin(z * 1.6) * 0.03;
    /* soğutma kulelerinin buharı */ if ((this._b = (this._b ?? 0) - dt) <= 0) { this._b = 0.34; const D = this.c.fuzeler?.duman; if (D) for (const [S, m] of [[this.A, 380], [this.U, 300]]) if (S.nesne.visible) for (const p of S.buhar) if (Math.hypot(p.x - o.x, p.z - o.z) < m) D.ekle(p.x + isaretliRastgele(3), p.y, p.z + isaretliRastgele(3), isaretliRastgele(0.8), rastgele(4, 7), isaretliRastgele(0.8), rastgele(9, 14), rastgele(9, 14), 0.5); }
    if (this.asama !== 1) return; this.t += dt; const B = this.A.baslik, u = this.t, Y = this.A.baslikYeri, S = this.A.besik;
    /* salondan yükselir, 6. saniyede rampanın üstünde belirip iner; oyuncu uzaktaysa beklemez */
    if (u < 5) B.position.set(S.x, S.y + Math.min(1.1, u * 0.3), S.z); else { const r = Math.min(1, (u - 5) / 9), s = r * r * (3 - 2 * r); B.position.set(Y.x, Y.y + 6.5 * (1 - s), Y.z); B.rotation.y = (1 - s) * 1.4; if (((u * 2) | 0) !== this._tk && o.distanceTo(Y) < 90) { this._tk = (u * 2) | 0; ses.isabet?.('metal', Y); } if (r >= 1) this._hazir(); }
  }
  durumuVer() { return { d: this.durum, a: this.asama === 1 ? 2 : this.asama, k: this.kursu }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; Object.assign(this.durum, k.d); this.asama = k.a ?? 0; this.kursu = k.k ?? 0; for (const q of PARCA_SIRASI) if (this.durum[q] === 'canta' && !this.c.tecizhat.esyaAdet('atom_' + q)) this.c.tecizhat.ver('atom_' + q); this._goster(); }
}
void rastgeleSec;
