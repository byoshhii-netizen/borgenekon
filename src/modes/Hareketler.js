/* ============================================================
   Hareketler.js — ALT: HAREKET PANELİ

   Alt basılı tutulunca halka açılır; fareyi harekete doğru it,
   Alt'ı bırak.

     Selam    esas duruşta selam. Yakındaki askerler karşılık verir.
     Şınav    sol tık basılı iner, bırakınca kalkar. Sayacı ve rekoru var.
     Bağdaş   olduğun yere oturursun. Çanta, silah, sigara, çay elinde kalır.
     Saat     sol kolunu getirip saate bakarsın; yürürken de olur.
     Kamera   gözünden ya da dışarıdan bak.
     Normal   ayağa kalk.

   Oyuncunun bedeni burada gerçek bir insandır (cevrimici/Karakter):
   dışarıdan bakınca kendini, aşağı bakınca bacaklarını görürsün.
   ============================================================ */
import * as THREE from 'three';
import { el, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { ayarlar } from '../core/Settings.js';
import { Karakter } from '../cevrimici/Karakterler.js';
import { BASKAN, baskanTak, gozlukBak } from './Benlik.js';
import { Gozluk } from '../weapons/Gozluk.js';
import { SILAH_NO } from '../cevrimici/Veri.mjs';
import { SaatBakisi } from '../weapons/SaatBakisi.js';
import { bagdasPozu, dik, gozlukPozu, saatPozu, selamPozu, sinavPozu } from '../entities/Pozlar.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T1 = V(), T2 = V(), T3 = V(), yum = (t) => { t = kistir(t, 0, 1); return t * t * (3 - 2 * t); };
const SIM = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
export const HAREKETLER = [
  { k: 'normal', ad: 'Normal', not: 'Ayağa kalk, yürü', renk: '#d8ddd2', s: SIM('<circle cx="24" cy="8" r="4.4"/><path d="M24 14v15M24 18l-8 9M24 18l8 9M24 29l-6 14M24 29l6 14"/>') },
  { k: 'selam', ad: 'Selam dur', not: 'Yakındaki askerler karşılık verir', renk: '#e9c46a', s: SIM('<circle cx="24" cy="9" r="4.6"/><path d="M24 15v15M24 18l10-1-5.500-8M24 18l-4 13M24 30l-2 14M24 30l2 14"/>') },
  { k: 'bagdas', ad: 'Bağdaş kur', not: 'Oturduğun yerde her şeyini kullanırsın', renk: '#8fc27a', s: SIM('<circle cx="24" cy="11" r="4.6"/><path d="M24 17v13M24 20l-9 11M24 20l9 11M24 31l-14 5 16 6M24 31l14 5-16 6"/>') },
  { k: 'sinav', ad: 'Şınav çek', not: 'Sol tık basılı in, bırak kalk', renk: '#e08a4a', s: SIM('<circle cx="40" cy="18" r="4.4"/><path d="M34 21L6 34M31 22v14M4 36h38"/>') },
  { k: 'saat', ad: 'Saatine bak', not: 'Kolunu getirir, oyunun saatini görürsün', renk: '#c9a6e8', s: SIM('<circle cx="24" cy="24" r="11"/><path d="M24 17v7l5 3M18 14l1.500-9h9l1.500 9M18 34l1.500 9h9l1.500-9"/>') },
  { k: 'gozluk', ad: 'Gözlüğü çıkar', not: 'Güneş gözlüğün, tak ya da çıkar', renk: '#e0b060', s: SIM('<path d="M5 18h38M8 18c0 12 3 15 8 15s8-5 8-13c0 8 3 13 8 13s8-3 8-15"/>') },
  { k: 'kamera', ad: 'Kamerayı değiştir', not: 'Gözünden ya da dışarıdan', renk: '#7fb4d8', s: SIM('<path d="M7 16h9l3-5h10l3 5h9v22H7z"/><circle cx="24" cy="26" r="7"/>') }
];
const N = HAREKETLER.length, DILIM = PI * 2 / N;

class HareketCarki {
  constructor(sahip) {
    this.s = sahip; this.acik = false; this.sec = -1; this.v = new THREE.Vector2(); this.kok = el('div', { id: 'hareket-carki', class: 'carki', 'aria-hidden': 'true' }); this.halka = el('div', { class: 'bg-halka' }); this.orta = el('div', { class: 'bg-orta' });
    this.ogeler = HAREKETLER.map((h, i) => { const a = i * DILIM, im = el('i'); im.innerHTML = h.s; const o = el('div', { class: 'hk-oge', stil: { '--er': h.renk, '--x': Math.sin(a), '--y': -Math.cos(a) } }, [im, el('b', { metin: h.ad })]); this.halka.append(o); return o; }); this.kok.append(this.halka, this.orta); document.body.append(this.kok);
  }
  ac() { this.acik = true; this.ogeler[HAREKETLER.findIndex((h) => h.k === 'gozluk')].querySelector('b').textContent = this._ad(HAREKETLER.find((h) => h.k === 'gozluk')); this.v.set(0, 0); this.sec = -1; this.kok.classList.add('acik'); this._ciz(); ses.arayuz('gez'); }
  isle(g) { this.v.x += g.fare.dx; this.v.y += g.fare.dy; g.fare.dx = g.fare.dy = 0; const u = this.v.length(); if (u > 120) this.v.multiplyScalar(120 / u); const e = this.sec; this.sec = u < 30 ? -1 : (Math.round(Math.atan2(this.v.x, -this.v.y) / DILIM) + N) % N; if (e !== this.sec) { if (this.sec >= 0) ses.arayuz('gez'); this._ciz(); } }
  kapat(uygula) { if (!this.acik) return; this.acik = false; this.kok.classList.remove('acik'); if (uygula && this.sec >= 0) this.s.sec(HAREKETLER[this.sec].k); }
  _ad(h) { return h?.k === 'gozluk' ? (this.s.gozluk.takili ? 'Gözlüğü çıkar' : 'Gözlüğü tak') : h?.ad; }
  _ciz() { const h = HAREKETLER[this.sec], m = this.s.mod ?? 'normal'; this.ogeler.forEach((o, i) => { o.classList.toggle('aktif', i === this.sec); o.classList.toggle('simdi', HAREKETLER[i].k === m); }); this.orta.replaceChildren(el('b', { metin: this._ad(h) ?? 'Hareket seç' }), el('p', { metin: h?.not ?? 'Fareyi harekete doğru it, Alt tuşunu bırak' })); }
}

export class Hareketler {
  constructor(cephe) { this.c = cephe; this.mod = null; this.dis = false; this.t = 0; this.in = 0; this.cikis = 0; this.cark = new HareketCarki(this); this.uz = 0; this.saat = new SaatBakisi(cephe); this.gozluk = new Gozluk(cephe); this.sayac = el('div', { id: 'sinav-sayac', 'aria-hidden': 'true' }); document.body.append(this.sayac); }
  get o() { return this.c.oyuncu; }
  get etkin() { return !!this.mod; }

  /** Alt tuşu. true dönerse girdi burada biter. */
  girdiCark(g) {
    const c = this.c, o = this.o, uygun = !o.arac?.binili && !c.pilot?.binili && !c.agir?.basinda && !o.olu && !o.uyku && !o.donuk && !(o.ozel && o.ozel !== this) && !(o.oturma && !o.oturma.bagdas) && !c.harita.buyukAcik && (!c._telsizElde || c._telsizElde === 'saat') && (o.aktifSilah?.nisanOrani ?? 0) < 0.3;
    if (g.eylem('hareketPaneli') && uygun) { if (!this.cark.acik) { if (!g.eylemBasildi('hareketPaneli')) return false; this.cark.ac(); } if (g.bubasildi.has('Mouse2')) { this.cark.kapat(false); return true; } if (g.bubasildi.has('Mouse0') && this.cark.sec >= 0) { this.cark.kapat(true); return true; } this.cark.isle(g); return true; }
    if (this.cark.acik) { this.cark.kapat(true); return true; } return false;
  }
  sec(k) {
    if (k === 'gozluk') { if (this.saat.acik) this.saat.birak(); this.gozluk.degistir(); return; }
    if (k === 'saat') { if (this.mod && this.mod !== 'bagdas') this.kalk(true); if (this.saat.acik) this.saat.indir(); else this.saat.basla(); return; } if (k === 'normal') { this.saat.indir(); this.kalk(); return; } if (k === 'kamera') { if (this.mod) { this.dis = !this.dis; this._kip(); } else if (this.c.online?.acik) this.c.online.sahis = !this.c.online.sahis; else this.c.hud.altyazi('Önce selam dur ya da bağdaş kur.', 1600); return; } if (k === this.mod) return;
    const o = this.o; if (!o.yerde || o.yatayHiz > 6) { this.c.hud.altyazi('Önce dur.', 1400); return; } if (this.mod) this._birak(); this.mod = k; this.t = 0; this.cikis = 0; this.in = this.inH = 0; this.tam = false; this.v = 0; this.say = 0; this.can0 = o.can; this.yaw = o.bakis.yaw; this.bas = o.gozYuksekligi; o.yatiyor = o.egilmekIstiyor = o.kosuyor = false; o.egilmeOrani = o.yatmaOrani = o.yanEgim = 0; o.hiz.set(0, 0, 0); this.dis = k !== 'bagdas'; this._bedenKur(); ses.adim(false, o.konum);
    if (k === 'bagdas') { o.otur({ konum: o.konum.clone(), yaw: o.bakis.yaw, goz: 0.80, bagdas: true, c: this.c }); this.c.hud.altyazi('Alt: kalkmak için Normal seç', 2600); } else { o.ozel = this; if (k === 'sinav') this.c.hud.altyazi('Sol tık basılı: in. Bırak: kalk. Alt: Normal', 3400); else this._karsilik(); } this._kip();
  }
  kalk(hemen = false) { if (!this.mod) return; if (hemen) { this._birak(); return; } if (!this.cikis) { this.cikis = 1e-4; ses.adim(false, this.o.konum); } }
  bitir() { this.kalk(true); }
  _birak() {
    const o = this.o, m = this.mod; if (!m) return; this.mod = null; this.cikis = 0; if (o.ozel === this) o.ozel = null; if (o.oturma?.bagdas) o.kalk(); if (this.k) this.k.k.kok.visible = false; this.sayac.classList.remove('acik'); this.dis = false; this._kip(); o.gozYuksekligi = 1.68; o.bakis.pitch = kistir(o.bakis.pitch, -0.6, 0.5);
    if (m === 'sinav' && this.say > (oyun.kunye.sinavRekor ?? 0)) { oyun.kunye.sinavRekor = this.say; oyun.kaydet?.(); if (this.say >= 5) this.c.hud.bildirim('YENİ ŞINAV REKORU', `${this.say} şınav`, 'basari', 3200, 'sinav'); }
  }
  _kip() { const m = this.c.motor, gizle = !!this.mod && (this.dis || this.mod !== 'bagdas'); if (gizle !== !!this._gizledi) { m.silahGizle = gizle; this._gizledi = gizle; } document.body.classList.toggle('dis-kamera', gizle); this.uz = this.dis ? Math.max(this.uz, 0.05) : 0; }

  /* ---------------- beden ---------------- */
  _bedenKur() {
    /* çevrimiçinde kurduğun karakter; normal oyunda ve serbest modda Genelkurmay Başkanı (bkz. Benlik.js) */
    const q = this.c.benlik.kimlik, p = { ...q, id: 'ben', ad: '', soyad: '', olu: false }, im = JSON.stringify([p.ulke, p.rutbe, p.gor]);
    if (this.k && this._kim !== im) { this.k.yikim(); this.k = null; } if (!this.k) { this._kim = im; this.k = new Karakter(this.c.dunya, p); this.k.sabit = true; if (q === BASKAN) baskanTak(this.k); this.k.k.kok.name = 'oyuncu-beden'; }
    const k = this.k.k; k.kok.visible = true; /* gözünün önündeki beden her zaman en ince hâliyle */ k._lod = -1; k._ayrintiSec(1); for (const n of k._golgeAglar ?? []) n.castShadow = true; k._yuzKemik && (k._yuzKemik.matrixWorld.elements[0] = 0); if (k.canBariGrup) k.canBariGrup.visible = false; this._silahYaz();
  }
  _silahYaz() { const a = this.o.aktifSilah?.anahtar, i = SILAH_NO.indexOf(a); this.k._silahTak(this.mod === 'sinav' ? -1 : i >= 0 ? i : -1); }
  _uzuv(k, gor) { const s = gor ? 1 : 1e-3; if (k._uz === s) return; k._uz = s; k.kafaGrup.scale.setScalar(s); }
  _kollar(k, gor) { const s = gor ? 1 : 1e-3; if (k._ko === s) return; k._ko = s; for (const y of ['sag', 'sol']) k.kollar[y].omuz.scale.setScalar(s); }

  /** Duruşu yazar. Kameradan sonra değil önce çağrılır. */
  _poz(dt) {
    const o = this.o, k = this.k.k, m = this.mod, t = this.c.zaman; this.t += dt; if (this.cikis) { this.cikis += dt / (m === 'selam' ? 0.45 : 0.85); if (this.cikis >= 1) { this._birak(); return false; } } const e = Math.min(1, this.t / (m === 'selam' ? 0.55 : 0.95)) * (1 - (this.cikis || 0));
    k.kok.position.copy(o.konum); k.kok.rotation.set(0, this.yaw + PI, 0); k.yaw = this.yaw + PI; k.konum.copy(o.konum); dik(k); if (k.silahTasiyici) k.silahTasiyici.visible = m !== 'sinav' && this.dis; this._uzuv(k, this.dis || m === 'sinav' && false); this._kollar(k, this.dis || m !== 'bagdas');
    if (m === 'sinav') { this.e = e; sinavPozu(k, e, this.in, t); }
    else if (m === 'bagdas') { this.e = e; const a = o.aktifSilah, sg = !!a?.sigaraDurum?.dalVar, ic = a?.tanim?.sinif === 'icecek', sil = k.silahTasiyici; bagdasPozu(k, e, { el: sil ? 'bos' : 'diz', t, bak: kistir(Math.atan2(Math.sin(o.bakis.yaw - this.yaw), Math.cos(o.bakis.yaw - this.yaw)), -1, 1) * (this.dis ? 0 : 0.8) }); if (sil) this._kucakta(k, e); if (sg || ic) { this.k.f = 0; this.k._ekPoz(dt, sg ? 128 : 2048, this.c, 1); } else if (this.k._sg || this.k._by) this.k._ekPoz(0, 0, this.c, 1); }
    else if (m === 'selam') { this.e = e; if (k.silahTasiyici) { k.silahTasiyici.position.set(-0.02, 1.16, 0.26); k.silahTasiyici.rotation.set(0.55, 0.95, 0.35); k.silahTasiyici.updateMatrix(); } selamPozu(k, e); k.kafaGrup.rotation.x += Math.sin(t * 1.2) * 0.006; }
    gozlukBak(this.k); if (this.dis && this.saat.acik) saatPozu(k, this.saat.e); if (this.dis && this.gozluk.acik) gozlukPozu(k, this.gozluk.e); k.kok.updateMatrixWorld(true); return true;
  }
  /** Tüfek kucakta, iki el üstünde. */
  _kucakta(k, e) { const t = k.silahTasiyici, w = yum(e); t.position.set(0.02, 1.10 - 0.02 * w, 0.27); t.rotation.set(0.10, PI / 2 * 0.98, 0.16); t.updateMatrix(); if (!k._tutusSag) return; k._koluHedefe('sag', T1.copy(k._tutusSag).applyMatrix4(t.matrix)); k._koluHedefe('sol', T2.copy(k._tutusSol).applyMatrix4(t.matrix)); }

  /* ---------------- kamera ---------------- */
  _kamera(dt) {
    const o = this.o, kam = this.c.motor.kamera, m = this.mod, k = this.k.k, y = o.bakis.yaw, p = o.bakis.pitch; const e = yum(this.e ?? 0);
    if (this.dis) {
      this.uz += ((m === 'sinav' ? 2.7 : 2.5) - this.uz) * Math.min(1, dt * 6); T1.copy(o.konum); T1.y += m === 'sinav' ? 1.3 - 0.85 * e : m === 'bagdas' ? 1.45 - 0.85 * e : 1.42; const cp = Math.cos(p); T2.set(Math.sin(y) * cp, -Math.sin(p) + 0.12, Math.cos(y) * cp).normalize(); let u = this.uz; const r = this.c.balistik.isin; r.set(T1, T2); r.far = u + 0.3; for (const q of r.intersectObjects(this.c.dunya.isinHedefleri, false)) if (q.distance > 0.3 && !q.object.material?.transparent) { u = Math.max(0.7, Math.min(u, q.distance - 0.25)); break; }
      kam.position.copy(T1).addScaledVector(T2, u); kam.position.y = Math.max(kam.position.y, this.c.dunya.zemin(kam.position.x, o.konum.y + 1, kam.position.z) + 0.22); kam.lookAt(T1);
    } else { k.kafaGrup.getWorldPosition(T1); T3.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); T1.addScaledVector(T3, 0.10); T1.y += 0.06; T2.set(o.konum.x, o.konum.y + this.bas, o.konum.z).lerp(T1, e); T2.y = Math.max(T2.y, o.konum.y + 0.16); kam.position.copy(T2); kam.rotation.set(p, y, 0); }
    o.gozYuksekligi = m === 'sinav' ? 1.68 - 1.2 * e : 1.68; const fov = ayarlar.al('gorusAlani') * (this.dis ? 0.82 : 1); if (Math.abs(kam.fov - fov) > 0.05) { kam.fov += (fov - kam.fov) * Math.min(1, dt * 8); kam.updateProjectionMatrix(); }
    kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.c.dunya);
  }

  /* ---------------- oyuncu.ozel ---------------- */
  girdi(g) { { /* kısa tıklama da tam şınavdır: göğüs yere inmeden kol açılmaz */ const b = this.mod === 'sinav' && g.fareTusu(0), y = this.mod === 'sinav' && g.bubasildi.has('Mouse0'); if (b || y) this.tam = true; else if (this.in > 0.93) this.tam = false; this.bas_ = b || !!this.tam; } if (g.bubasildi.has('Space') || (this.mod === 'selam' && ['ileri', 'geri', 'sol', 'sag'].some((e) => g.eylemBasildi(e)))) this.kalk(); }
  guncelle(o, dt) {
    /* çevrimiçinde can sunucudan düzeltilir; ufak oynama hareketi kesmesin */ if (o.can < this.can0 - (this.c.online?.acik ? 7 : 1)) { this.kalk(true); return; } this.can0 = o.can; o.bakisGuncelle(dt); o.hiz.set(0, 0, 0); o.yerde = true;
    if (this.mod === 'sinav') { const hz = 1 / (1 + this.say * 0.006), h = this.bas_ && this.t > 0.95 && !this.cikis ? 1 : 0; this.v ??= 0; this.v += ((h - this.in) * 62 * hz - this.v * 13.5) * dt; this.in = kistir(this.in + this.v * dt, 0, 1); if (h !== this.hn) { this.hn = h; if (this.t > 1) ses.savur?.(false); } if (this.in > 0.88) this.dip = true; else if (this.dip && this.in < 0.14) { this.dip = false; this.say++; ses.nefes?.(o.konum); this._sayacYaz(); } if (!o.olu) o.dayaniklilik !== undefined && (o.dayaniklilik = Math.max(10, o.dayaniklilik - dt * 2)); }
    if (!this._poz(dt)) { o.kameraGuncelle(dt, this.c.zaman); return; } this._kamera(dt); /* başka bir düzen (füze izleme, makineli, masa) eli geri açmış olabilir */ if (this._gizledi) this.c.motor.silahGizle = true; if (this.mod === 'sinav' && this.t > 0.9) this.sayac.classList.add('acik'), this._sayacYaz();
  }
  _sayacYaz() { const m = this.say + '|' + (oyun.kunye.sinavRekor ?? 0); if (m === this._sm) return; this._sm = m; this.sayac.replaceChildren(el('b', { metin: String(this.say) }), el('span', { metin: 'şınav' }), el('small', { metin: oyun.kunye.sinavRekor ? `Rekor ${oyun.kunye.sinavRekor}` : 'Sol tık: in, bırak: kalk' })); }
  /** Yakındaki askerler selama karşılık verir. */
  _karsilik() { const o = this.o; let n = 0; for (const s of this.c.birlik?.askerler ?? []) { if (n >= 6) break; if (!s.canli || s.durumKodu !== 'gorevde' || s.konum.distanceTo(o.konum) > 13 || s.hedefDusman || s.selamDuruyor) continue; n++; const d = 350 + Math.random() * 900; setTimeout(() => { if (this.mod === 'selam' && s.canli) { s.yaw = Math.atan2(o.konum.x - s.konum.x, o.konum.z - s.konum.z); s.selamDur(false); } }, d); } }

  /** Bağdaşta: oturma düzeni oyuncudadır, beden ve dış kamera burada. Kameradan sonra çağrılır. */
  kare(dt) {
    if (this.mod !== 'bagdas') return; const o = this.o; if (!o.oturma?.bagdas || o.olu) { this._birak(); return; } if (o.can < this.can0 - 1 && !this.cikis) this.kalk(); this.can0 = o.can;
    const f = Math.atan2(Math.sin(o.bakis.yaw - this.yaw), Math.cos(o.bakis.yaw - this.yaw)); if (!this.dis && Math.abs(f) > 1.05) this.yaw += (f - Math.sign(f) * 1.05) * Math.min(1, dt * 5); const a = o.aktifSilah?.anahtar; if (a !== this._sonS) { this._sonS = a; this._silahYaz(); }
    if (this.cikis) o.gozYuksekligi = 0.80 + 0.88 * yum(this.cikis); if (!this._poz(dt)) return; if (this.dis) this._kamera(dt); else { const kam = this.c.motor.kamera; T3.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); this.k.k.kok.position.addScaledVector(T3, -0.25 * yum(this.e)); this.k.k.kok.updateMatrixWorld(true); void kam; }
  }
}
