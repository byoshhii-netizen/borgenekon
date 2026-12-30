/* ============================================================
   AtomGorevi.js — TUFAN

   Karşı enstitüden dört parça alınır, bizim montaj salonundaki
   yuvalara takılır; başlık tamamlanınca vinç onu rampadaki
   füzenin üstüne indirir. Durması bile caydırır.

   İki yoldan atılır. Masadan: hedef seçilir, emir verilir
   (bkz. modes/Nukleer.js). Kürsünün başında ise emir yoktur,
   atan biziz: hedefi gir, iki anahtarı çevir, düğmeye bas.
   ============================================================ */
import * as THREE from 'three';
import { rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { ayarlar } from '../core/Settings.js';
import { tusAdi } from '../core/Input.js';
import { parca } from '../entities/FuzeModel.js';
import { PARCALAR, PARCA_SIRASI, parcaCiz } from '../world/Nukleer.js';

export const IKAZ = [
  'Başkanım, Tufan rampada. Atom merkezi teyit etti, başlık oturdu.', 'Bunu görünce karşı taraf bir adım geri çekilecektir. Belki de atmamıza hiç gerek kalmaz. Umarım kalmaz.', 'Emir sizin. Masanızdan hedefi seçersiniz, ben bir kere sorarım, gerisini mühendisler yapar.'
];

export class AtomGorevi {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.A = this.D.atom; this.U = this.D.ulke; this.grup = {}; this.yuvada = {};
    for (const k of PARCA_SIRASI) { const g = this.grup[k] = parca((K) => parcaCiz(K, k), { ad: 'parca-' + k }); g.scale.setScalar(1.35); g.position.copy(this.U.parcaYerleri[k]); this.U.nesne.add(g); const y = this.yuvada[k] = parca((K) => parcaCiz(K, k), { ad: 'parca-' + k }); y.scale.setScalar(1.35); y.position.copy(this.A.yuvalar[k].konum); y.rotation.y = this.A.yuvalar[k].yaw; y.visible = false; this.A.nesne.add(y); }
    this.sifirla();
  }
  sifirla() { this.durum = Object.fromEntries(PARCA_SIRASI.map((k) => [k, 'dusman'])); this.asama = 0; this.t = 0; this.kursu = 0; this.elle = null; this._hz = undefined; this._goster(); }
  /** asama: 0 parça toplama, 1 vinç taşıyor, 2 rampada hazır */
  get takili() { return PARCA_SIRASI.filter((k) => this.durum[k] === 'takili').length; }
  _goster() {
    for (const k of PARCA_SIRASI) { this.grup[k].visible = this.durum[k] === 'dusman'; this.yuvada[k].visible = this.durum[k] === 'takili' && this.asama === 0; } const b = this.A.baslik; if (this.asama === 2) b.position.copy(this.A.baslikYeri); else if (this.asama === 0) b.position.copy(this.A.besik);
    for (const e of this.U.etkilesimler) if (e.tur === 'atomParca') { e._r ??= e.yaricap; e.yaricap = this.durum[e.parca] === 'dusman' ? e._r : 0; } for (const e of this.A.etkilesimler) if (e.tur === 'atomYuva') e.kapali = this.durum[e.parca] === 'takili';
  }

  /* ---------------- etkileşimler ---------------- */
  parcaAl(k) {
    if (this.durum[k] !== 'dusman') return; this.durum[k] = 'canta'; this._goster(); const c = this.c, P = PARCALAR[k]; c.tecizhat.ver('atom_' + k); ses.sarjor?.('tak'); c.hud.bildirim(P.ad, 'Çantana girdi · bizim montaj salonuna götür', 'basari', 5200, 'atom'); oyun.paraEkle?.(1500, 'atom');
    const M = c.maresal; if (M?.garnizonAcik) { ses.siren?.(new THREE.Vector3(207, 8, -1260), 9); for (const q of M.garnizon) if (q.canli && q.nobet && Math.hypot(q.konum.x - 207, q.konum.z + 1260) < 75) q.alarmVer?.(); c.hud.bildirim('ENSTİTÜDE ALARM', 'Parçanın yerinde olmadığını gördüler', 'tehlike', 4200, 'atomalarm'); } const kal = PARCA_SIRASI.filter((q) => this.durum[q] === 'dusman').length; setTimeout(() => c.hud.altyazi(kal ? `Kalan parça: ${kal}` : 'Hepsi sende. Şimdi buradan sağ çıkman lazım.', 3600), 1500); c._oturumKaydet?.();
  }
  yuva(k) {
    const c = this.c, P = PARCALAR[k]; if (this.durum[k] === 'dusman') { c.hud.bildirim(P.ad + ' EKSİK', 'Drenova Atom Enstitüsü\'nde. Haritada işaretli.', 'uyari', 4200, 'atom'); return; } if (this.durum[k] !== 'canta') return; c.tecizhat.esyaAl('atom_' + k); this.durum[k] = 'takili'; this._goster(); ses.sarjor?.('sok'); setTimeout(() => ses.sarjor?.('tak'), 350); const n = this.takili;
    c.hud.bildirim(P.ad + ' TAKILDI', n < 4 ? `${n} / 4 parça yerinde` : 'Başlık tamam. Vinç rampaya götürüyor.', 'basari', 5200, 'atom'); if (n === 4) { this.asama = 1; this.t = 0; for (const q of PARCA_SIRASI) this.yuvada[q].visible = false; } c._oturumKaydet?.();
  }
  ateslemeyeBas(yer = 0) {
    const c = this.c, N = c.nukleer, O = c.online; if (N.is) return; if (O?.acik && !O.yetki('tufan')) { O.bilgi(`Kürsü ${O.gerek('tufan')} anahtarı ister`, 'kotu'); ses.arayuz('hata'); return; }
    if (!N.hazir) { ses.kuruTetik?.(); if (N.uretim > 0) c.hud.bildirim('KÜRSÜ KAPALI', `Başlık hazırlanıyor, ${Math.ceil(N.uretim)} sn`, 'uyari', 3400, 'atom'); else if (this.asama < 2 && this.takili + PARCA_SIRASI.filter((k) => this.durum[k] === 'canta').length > 0) c.hud.bildirim('KÜRSÜ KAPALI', this.asama === 1 ? 'Başlık henüz takılıyor' : `Başlık eksik: ${this.takili} / 4 parça`, 'uyari', 3400, 'atom'); else this._hedefAc(); return; }
    const E = this.elle; if (!E) { this._hedefAc(); return; }
    if (yer) { const a = 'a' + yer; if (E[a]) return; E[a] = 0.001; E.sure = 60; ses.pim?.(); ses.arayuz('sec'); this._elleYaz(); return; }
    if (!(E.a1 && E.a2)) { this._hedefAc(); return; } if (E.k < 0.9 || E.bas) return; E.bas = 0.001; ses.isabet?.('metal', this.A.etkilesimler.find((q) => q.yer === 0)?.konum); const h = N.ates(E.h.x, E.h.z, { canli: true, elle: true }); if (typeof h === 'string') { E.bas = 0; c.hud.bildirim('ATEŞLENMEDİ', h, 'uyari', 3600, 'atom'); return; } E.atildi = 0; c.hud.altyazi(`Camdan bak, kalkıyor. Füzenin peşinden gitmek için ${tusAdi(ayarlar.al('etkilesim'))}.`, 5200); this._elleYaz();
  }
  /** Kürsünün hedef ekranı: harita açılır, onay sorulmaz. */
  _hedefAc() { ses.arayuz('gez'); this.c.makam.ac('tufan', false, true); }
  hedefGir(x, z, ad) { this.elle = { h: { x, z, ad }, a1: 0, a2: 0, k: 0, bas: 0, sure: 90 }; ses.nota?.(880, 0.12, null); this._elleYaz(); this.c.hud.altyazi('Hedef girildi. Şimdi iki uçtaki anahtarları çevir.', 4200); }
  _elleBirak() { this.elle = null; this._elleYaz(); }
  _elleYaz() {
    const E = this.elle, H = this.A.kursu, hz = this.c.nukleer.hazir, n = E ? (E.a1 ? 1 : 0) + (E.a2 ? 1 : 0) : 0; for (const e of this.A.etkilesimler) if (e.tur === 'atomAtes') e.metin = E?.atildi !== undefined ? 'ATEŞLENDİ' : !E ? (hz ? 'HEDEFİ GİR' : 'TUFAN KÜRSÜSÜ') : e.yer ? (E['a' + e.yer] ? 'ANAHTAR ÇEVRİLDİ' : `${e.yer}. ANAHTARI ÇEVİR`) : n < 2 ? 'HEDEFİ DEĞİŞTİR' : 'DÜĞMEYE BAS · ATEŞLE';
    if (!H) return; if (!E) H.yaz('00:00', hz ? 'HEDEF BEKLENİYOR' : 'BAŞLIK YOK', 'iki anahtar da kapalı'); else if (E.atildi !== undefined) H.yaz('00:00', 'KALKTI', E.h.ad ?? '', '#ff6a44'); else H.yaz('00:05', n < 2 ? 'ANAHTARLARI ÇEVİR' : 'DÜĞME AÇIK', n < 2 ? `${n} / 2, hedef ${E.h.ad ?? ''}` : `hedef ${E.h.ad ?? ''}`, n < 2 ? undefined : '#ff6a44');
  }
  /** Anahtarlar döner, kapak kalkar, düğme iner. */
  _elleOynat(dt) {
    const E = this.elle, H = this.A.kursu; if (!H) return; const hz = this.c.nukleer.hazir; if (hz !== this._hz) { this._hz = hz; if (!E) this._elleYaz(); } if (!E) { if (this._dur) return; let s = 0; for (const a of [H.a1, H.a2]) { a.rotation.y *= Math.exp(-dt * 6); s += Math.abs(a.rotation.y); } H.kapak.rotation.x *= Math.exp(-dt * 6); H.dg.position.y = 0; this._dur = s + Math.abs(H.kapak.rotation.x) < 0.002; return; } this._dur = false;
    for (const k of ['a1', 'a2']) { if (E[k]) E[k] = Math.min(1, E[k] + dt * 3.4); H[k].rotation.y = -E[k] * E[k] * (3 - 2 * E[k]) * 1.45; } const iki = E.a1 >= 1 && E.a2 >= 1; if (iki && !E.k) ses.kapi?.('ac', H.kapak.getWorldPosition(new THREE.Vector3())); E.k = iki ? Math.min(1, E.k + dt * 2) : 0; H.kapak.rotation.x = -E.k * E.k * (3 - 2 * E.k) * 1.75; if (E.bas) E.bas = Math.min(1, E.bas + dt * 7); H.dg.position.y = -0.016 * Math.sin(Math.min(1, E.bas) * Math.PI);
    if (E.atildi !== undefined) { E.atildi += dt; const S = this.c.nukleer.is; if (S?.asama === 'sayim') { const n = Math.max(0, 5 - Math.floor(S.t)); if (n !== E.n) { E.n = n; H.yaz(`00:0${n}`, 'ATEŞLENDİ', E.h.ad ?? '', '#ff6a44'); } } if (E.atildi > 14) this._elleBirak(); return; } if ((E.sure -= dt) <= 0) { this._elleBirak(); if (this.c.oyuncu.konum.distanceTo(this.A.rampaKonum) < 90) this.c.hud.altyazi('Kürsü kendini kilitledi. Hedefi yeniden gir.', 3000); }
  }
  _telsiz(L, i = 0) { const c = this.c; if (i >= L.length || !c.aktif) { ses.telsiz(false); return; } ses.telsiz(true); const s = 2200 + L[i].length * 58; c.hud.generalMesaji(L[i], { sure: s, alt: 'TELSİZ' }); setTimeout(() => this._telsiz(L, i + 1), s + 250); }

  _hazir() {
    this.asama = 2; this._goster(); const c = this.c; ses.siren?.(this.A.rampaKonum, 5); c.hud.gunDuyurusu?.('TUFAN', 'RAMPADA HAZIR', 'Başlık yerine oturdu'); oyun.paraEkle?.(20000, 'atom'); if (c.maresal) { c.maresal.moral = Math.max(10, c.maresal.moral - 25); c.maresal.ateskes = Math.max(c.maresal.ateskes ?? 0, 2); }
    setTimeout(() => this._telsiz(IKAZ), 3200); setTimeout(() => { if (c.aktif) c.hud.bildirim('KARŞI TARAF GERİ ADIM ATTI', 'Volkarya iki gün baskın yapmayacak · +20.000 ₺', 'basari', 7000, 'atomson'); }, 26000); c._oturumKaydet?.();
  }

  guncelle(dt) {
    this._elleOynat(dt); if (this.elle?.atildi > 0.6 && this.c.nukleer.is && !this.c.nukleer.kam && !this.c.makam.acik && this.c.girdi.eylemBasildi('etkilesim')) this.c.nukleer._kamAc();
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
