/* ============================================================
   Siha.js — YER KONTROL İSTASYONU VE İNSANSIZ UÇAKLAR

   Üsteki kabine otur, uçağı seç. Uçak pistten kendisi kalkar;
   sonra ya sen uçurursun ya oto pilot döner.

     Fare        gözcü küresi (yere kilitli, sarsılmaz)
     Tekerlek    yakınlaştırma            T  ısıl görüş
     Sağ tık     hedefe kilit / kilidi bırak
     Sol tık     seçili mühimmatı bırak   1 2 3  mühimmat seç
     W S         gaz        A D  dönüş    Boşluk Shift  tırman alçal
     R           hedefin çevresinde dön   V  görüntü (göz, takip, mühimmat)
     X           ışıldak    L  eve dön ve in    F  kumandayı bırak

   Mühimmat gerçekten askıdan ayrılır: serbest düşer, kanatçığını
   açar, lazer beneğine yönelir. Karşı radarın uçağı görmesi iz
   alanına, irtifaya ve uzaklığa bağlıdır.
   ============================================================ */
import * as THREE from 'three';
import { el, kistir, rastgele, isaretliRastgele, SERBEST } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { GORUS } from '../core/Ortam.js';
import { HILE } from '../core/HileDurumu.js';
import { oyun } from '../core/GameState.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, atlasCiz, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { pahli } from '../world/Kaporta.js';
import { bedenIsisi } from '../entities/Beden.js';
import { IHA, ihaYap, kanatcikAc, muhimmatYap } from '../entities/IhaModel.js';
import { RoketIzi } from '../entities/RoketIzi.js';
import { vitrin } from '../ui/Vitrin.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, A = V(), B = V(), C = V(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(0, 0, 0, 'YXZ'), fark = (a) => Math.atan2(Math.sin(a), Math.cos(a)), yum = (t) => { t = kistir(t, 0, 1); return t * t * (3 - 2 * t); }, kar = (a, b, t) => a + (b - a) * t;
export const YKI = { x: -34, z: 326 }, PARK = { tb2: [-8, 334, PI], kizilelma: [18, 332, PI], muhur: [38, 336, PI] };
export const FIYAT = { muhur: 0, tb2: 6000, kizilelma: 24000 };
/** mühimmat: ad, vuruş türü (Pilot.ETKI), hız, menzil */
export const YUK = {
  mam: { ad: 'MAM-L', not: 'Lazer güdümlü, zırha da etkili', etki: 'gudumlu', hiz: [58, 118], menzil: 760, don: 2.2, olcek: 1 },
  mikro: { ad: 'MİKRO', not: 'İki kiloluk, sessiz süzülür', etki: 'roket', hiz: [34, 64], menzil: 420, don: 2.6, olcek: 1 },
  bomba: { ad: 'GÜDÜMLÜ BOMBA', not: 'Bina yıkar', etki: 'agir', hiz: [70, 150], menzil: 900, don: 1.5, olcek: 1 },
  hava: { ad: 'HAVA FÜZESİ', not: 'Yalnız uçana kilitlenir', etki: 'hava', hiz: [90, 300], menzil: 1200, don: 3.4, olcek: 1, motor: true }
};
const DOLU = { tb2: { mam: 4 }, kizilelma: { bomba: 2, hava: 2 }, muhur: { mikro: 2 } }, ZUM = [1, 2, 4, 8, 16, 26], KAME = { goz: 'KAMERA', takip: 'TAKİP', muhimmat: 'MÜHİMMAT' };
const yazi = (n) => Math.round(n).toLocaleString('tr-TR');

export class Siha {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.sahip = new Set(['muhur']); this.a = null; this.M = []; this.zum = 2; this.zumG = 2; this.termal = false; this.gor = 'goz'; this.U = {}; for (const k of ['muhur', 'tb2', 'kizilelma']) this.U[k] = { k, T: IHA[k], durum: 'park', yuk: { ...DOLU[k] }, yakit: 1, can: IHA[k].can, enCan: IHA[k].can, p: V(), hz: V(), yaw: PI, egim: 0, yat: 0, v: 0, gaz: 0.5, hy: 0, yenile: 0, tip: k === 'kizilelma' ? 'ucak' : 'heli', gorunen: 0 }; this._ek(); this._kuruldu = false; }

  /* ============================================================
     Dünyadaki yeri: kabin, anten, parktaki uçaklar
     ============================================================ */
  kur() {
    if (this._kuruldu) return; this._kuruldu = true; const D = this.D, y0 = D.yukseklik(YKI.x, YKI.z), g = this.kabin = new THREE.Group(), K = new Kurucu(KATMAN), Y = 0x59633f, K2 = 0x464f32, KA = 0x1a1c18;
    /* kabin: iki aks üstünde sac oda, açık kapı, içeride iki konsol */ K.kutu(6.4, 0.16, 2.6, 0, 0.62, 0, 'metal', KA); for (const x of [-1.9, 1.9]) for (const s of [-1, 1]) { K.silindir(0.42, 0.42, 0.26, x, 0.42, s * 1.12, 'duz', 0x101110, { rx: PI / 2, s: 22 }); K.silindir(0.2, 0.2, 0.28, x, 0.42, s * 1.12, 'metal', 0x7d837b, { rx: PI / 2, s: 14 }); } for (const x of [-2.9, 2.9]) for (const s of [-1, 1]) { K.cubuk([x, 0.7, s * 1.2], [x, 0.04, s * 1.35], 0.05, 'metal', 0x8d928d); K.kutu(0.3, 0.05, 0.3, x, 0.03, s * 1.35, 'metal', KA); }
    K.kutu(6.4, 2.3, 0.08, 0, 1.85, -1.28, 'saten', Y); K.kutu(0.08, 2.3, 2.6, -3.18, 1.85, 0, 'saten', Y); K.kutu(0.08, 2.3, 2.6, 3.18, 1.85, 0, 'saten', Y); K.kutu(6.44, 0.1, 2.64, 0, 3.04, 0, 'saten', K2); K.kutu(4.6, 2.3, 0.08, 0.88, 1.85, 1.28, 'saten', Y); K.kutu(0.5, 2.3, 0.08, -2.93, 1.85, 1.28, 'saten', Y); K.kutu(1.3, 0.3, 0.08, -2.05, 2.86, 1.28, 'saten', Y); for (let i = 0; i < 11; i++) { K.kutu(0.05, 2.1, 0.03, -1.1 + i * 0.42, 1.85, 1.33, 'saten', K2); K.kutu(0.05, 2.1, 0.03, -2.6 + i * 0.52, 1.85, -1.33, 'saten', K2); }
    K.it(-2.72, 1.80, 1.62, -1.15); K.kutu(1.2, 2.14, 0.05, 0.55, 0, 0, 'saten', K2); K.kutu(0.05, 0.16, 0.05, 1.02, 0, 0.05, 'metal', 0xb9bdb8); K.cek(); for (let i = 0; i < 3; i++) K.kutu(1.2, 0.05, 0.3, -2.05, 0.16 + i * 0.2, 1.98 - i * 0.28, 'metal', 0x7d837b); K.kutu(6.2, 0.02, 2.4, 0, 0.71, 0, 'duz', 0x2a2c28);
    /* konsol: üç ekran, kumanda kolu, gaz */ const hr = atlasCiz('yki-har', 256, 160, (c, w, h) => { c.fillStyle = '#07130c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f5a3a'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * 24, 0); c.lineTo(i * 24, h); c.moveTo(0, i * 18); c.lineTo(w, i * 18); c.stroke(); } c.strokeStyle = '#7fe0a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 130); c.bezierCurveTo(80, 60, 140, 130, 230, 30); c.stroke(); c.fillStyle = '#ffd23c'; c.beginPath(); c.arc(150, 92, 6, 0, 7); c.fill(); }), gz = atlasCiz('yki-goz', 256, 160, (c, w, h) => { const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, '#8d948f'); g2.addColorStop(1, '#4a504c'); c.fillStyle = g2; c.fillRect(0, 0, w, h); c.fillStyle = '#d8ddd8'; for (const [x, y] of [[90, 70], [104, 78], [150, 60]]) c.fillRect(x, y, 5, 10); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(108, 60, 40, 40); c.beginPath(); c.moveTo(128, 30); c.lineTo(128, 60); c.moveTo(128, 100); c.lineTo(128, 130); c.moveTo(78, 80); c.lineTo(108, 80); c.moveTo(148, 80); c.lineTo(178, 80); c.stroke(); c.font = '600 13px monospace'; c.fillStyle = '#fff'; c.fillText('IR  x16', 8, 18); c.fillText('LAZER', 200, 18); });
    for (const X of [0.2, 2.0]) { pahli(K, 1.5, 0.08, 0.62, X, 1.42, -0.86, 'saten', 0x34392c, { pah: 0.02 }); K.kutu(1.46, 0.7, 0.05, X, 1.04, -1.1, 'saten', 0x2a2e24); for (const [dx, r, u] of [[-0.40, 0.32, hr], [0.40, -0.32, gz]]) { K.it(X + dx, 1.86, -1.06, r); pahli(K, 0.78, 0.50, 0.06, 0, 0, 0, 'duz', KA, { pah: 0.015 }); K.yaprak(0.72, 0.44, 0, 0, 0.034, 'atlas', 0xffffff, { uv: u }); K.cek(); } K.kutu(0.5, 0.02, 0.2, X, 1.475, -0.74, 'duz', KA); for (let i = 0; i < 5; i++) K.kutu(0.06, 0.012, 0.03, X - 0.16 + i * 0.08, 1.49, -0.74, 'isik', [0x7fd39a, 0xe0a93a, 0x7fd39a, 0xd8483a, 0x7fb4d8][i]); K.cubuk([X + 0.45, 1.46, -0.78], [X + 0.45, 1.64, -0.75], 0.02, 'duz', 0x101110); K.kure(0.035, X + 0.45, 1.66, -0.75, 'duz', 0x101110, { s: 10 }); K.cubuk([X - 0.45, 1.46, -0.78], [X - 0.45, 1.58, -0.72], 0.016, 'metal', 0x8d928d); /* sandalye */ K.silindir(0.04, 0.04, 0.4, X, 0.94, -0.15, 'metal', 0x4a4d48); K.kutu(0.5, 0.09, 0.48, X, 1.16, -0.15, 'kumas', 0x2a2d26); K.kutu(0.5, 0.62, 0.08, X, 1.52, 0.12, 'kumas', 0x2a2d26, { rx: 0.12 }); K.silindir(0.28, 0.28, 0.04, X, 0.74, -0.15, 'metal', 0x4a4d48, { s: 14 }); } K.kutu(1.6, 0.04, 0.12, 1.1, 2.97, -0.2, 'isik', 0xe8f4e0);
    /* çanak ve direk */ K.it(4.9, 0, -0.4); K.torna([[0.32, 0], [0.24, 0.3], [0.13, 0.4], [0.12, 2.0]], 0, 0, 0, 'metal', K2, { s: 18 }); for (let i = 0; i < 3; i++) K.cubuk([0, 0.5, 0], [Math.cos(i * 2.094) * 1.0, 0.03, Math.sin(i * 2.094) * 1.0], 0.04, 'metal', 0x7d837b); K.it(0, 2.15, 0, 0.4, -0.75); K.torna([[0.001, 0], [0.45, 0.06], [0.85, 0.22], [1.15, 0.42], [1.17, 0.42], [0.85, 0.19], [0.45, 0.03]], 0, 0, 0, 'saten', 0xc9ccc0, { s: 34 }); for (let i = 0; i < 3; i++) K.cubuk([Math.cos(i * 2.094) * 1.05, 0.36, Math.sin(i * 2.094) * 1.05], [0, 0.95, 0], 0.014, 'metal', 0x8d928d); K.silindir(0.06, 0.08, 0.16, 0, 0.95, 0, 'saten', KA); K.cek(); K.cek(); K.cubuk([-3.6, 0, -1.0], [-3.6, 7.2, -1.0], 0.05, 'metal', 0x9aa09d); for (let i = 0; i < 4; i++) K.cubuk([-4.1, 5.2 + i * 0.5, -1.0], [-3.1, 5.2 + i * 0.5, -1.0], 0.014, 'metal', 0x9aa09d);
    K.yaprak(2.6, 0.42, 1.2, 2.62, 1.335, 'atlas', 0xffffff, { uv: atlasCiz('yki-ad', 512, 84, (c, w, h) => { c.fillStyle = '#464f32'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe7c0'; c.font = '700 46px "Saira Condensed","Arial Narrow",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('YER KONTROL İSTASYONU', w / 2, h / 2 + 2); }) });
    K.bitir(g, yapiMalzemeleri(), { ad: 'yki', golgesiz: ['atlas', 'isik'] }); g.position.set(YKI.x, y0, YKI.z); D.kok.add(g); D.isinHedefleri?.push?.(...g.children.filter((n) => n.isMesh)); const k = (x0, x1, z0, z1, h = 3.1) => D.carpisanEkle(new THREE.Box3(V(YKI.x + x0, y0, YKI.z + z0), V(YKI.x + x1, y0 + h, YKI.z + z1))); k(-3.25, 3.25, -1.35, 1.35); k(4.4, 5.4, -0.9, 0.1, 2.6);
    this.iz = new RoketIzi(this.c.motor.sahne, D); for (const a of Object.values(this.U)) this._parkEt(a, true);
    const L = new THREE.PointLight(0xe8f4e0, 5, 5.5, 1.6); L.position.set(0.9, 2.7, -0.1); g.add(L); this.lamba = L; L.visible = false;
  }
  _model(a) {
    if (a.m) return a.m; const m = a.m = ihaYap(a.k); a.nesne = m.grup; m.grup.traverse((n) => { if (n.isMesh) { n.castShadow = !n.material.transparent; n.receiveShadow = true; n.userData.hava = a; } }); this.D.kok.add(m.grup); this.D.motor?.golge?.hareketli.add(m.grup); a.askida = []; let i = 0; for (const [t, n] of Object.entries(DOLU[a.k])) for (let q = 0; q < n; q++) { const g = muhimmatYap(t), y = m.aski[i++]; kanatcikAc(g, t === 'hava' ? 1 : 0); g.rotation.y = PI / 2; g.position.copy(y); m.ic.add(g); a.askida.push({ t, g, y }); } a.dunya = (x, y, z, o = V()) => a.nesne.localToWorld(o.set(x, y, z)); a.hasarAl = (h, tur) => this.hasarAl(a, h, tur); return m;
  }
  _askiYaz(a) { const N = { ...a.yuk }; for (const s of a.askida ?? []) { s.g.visible = (N[s.t] ?? 0) > 0; if (s.g.visible) N[s.t]--; } }
  _parkEt(a, ilk = false) {
    const [x, z, yaw] = PARK[a.k], gor = this.sahip.has(a.k); a.durum = 'park'; a.canli = true; a.can = a.enCan; a.yakit = 1; a.yuk = { ...DOLU[a.k] }; a.v = 0; a.gorunen = 0; if (!gor) { if (a.nesne) a.nesne.visible = false; return; } this._model(a); a.nesne.visible = true; a.p.set(x, this.D.zemin(x, 4, z) + a.m.pay, z); a.yaw = yaw; a.egim = a.yat = 0; a.alev = 0; this._takim(a, 1); this._askiYaz(a); this._yazDurus(a, 0); void ilk;
  }
  _takim(a, w) { a.tk = w; for (const [g, tur, s] of a.m.takim) { if (tur === 'on') g.rotation.z = (1 - w) * 1.55; else { g.rotation.x = s * (1 - w) * 1.5; } g.visible = w > 0.03; } }
  _kapak(a, w) { for (const [g, s] of a.m.kapak) g.rotation.x = s * w * 1.45; }

  yakin(k) { if (!this._kuruldu || this.a) return null; const x = YKI.x - 2.05, z = YKI.z + 2.1; return Math.abs(k.x - x) < 1.6 && k.z - z < 1.5 && k.z - z > -1.2 && k.y < 8 ? { tur: 'siha', metin: 'YER KONTROL İSTASYONU', p: V(x, k.y, z - 0.4) } : null; }

  /* ============================================================
     Seçim ekranı ve göstergeler
     ============================================================ */
  _ek() {
    this.menu = el('section', { id: 'siha-menu', 'aria-label': 'Yer kontrol istasyonu' }); this.tuval = el('canvas', { id: 'siha-tuval', 'aria-hidden': 'true' }); this.karinca = el('div', { id: 'siha-parazit', 'aria-hidden': 'true' }); this.serit = el('div', { id: 'siha-serit', 'aria-hidden': 'true' }); document.body.append(this.karinca, this.tuval, this.serit, this.menu);
  }
  menuAc() {
    if (this.menuAcik) return; this.kur(); this.menuAcik = true; this.c.girdi.kilidiBirak(); this.c.hud.goster(false); this.menu.classList.add('acik'); this._menuYaz(); ses.arayuz('sec');
  }
  menuKapat(sessiz = false) { if (!this.menuAcik) return; this.menuAcik = false; this.menu.classList.remove('acik'); if (!sessiz) { this.c.hud.goster(true); this.c.girdi.kilitle?.(); ses.arayuz('geri'); } }
  _menuYaz() {
    const kart = (a) => {
      const T = a.T, s = this.sahip.has(a.k), f = FIYAT[a.k], par = SERBEST.acik || (oyun.kunye.para ?? 0) >= f, im = el('img', { alt: '' }); vitrin()?.resimIste(im, 'iha:' + a.k, [], { en: 460, boy: 230, aci: -0.62, egim: 0.26 }); const D = a.durum === 'kayip' ? `Yedeği ${Math.ceil(a.yenile)} sn sonra hazır` : a.durum !== 'park' ? 'Havada' : s ? 'Hazır' : `${yazi(f)} ₺`;
      return el('article', { class: 'sm-kart' + (s ? '' : ' yok') }, im, el('h3', { metin: T.ad }), el('p', { metin: { muhur: 'Kuyruksuz, elektrikli, sessiz. Radar neredeyse görmez; iki mikro mühimmat taşır.', tb2: 'Havada uzun kalır, yavaş döner, iyi görür. Dört MAM-L taşır.', kizilelma: 'Jet hızında. İki güdümlü bomba ve iki hava füzesi gövdesinin içindedir.' }[a.k] }),
        el('dl', {}, ...[['Hız', `${Math.round(T.hiz[1] * 3.6)} km/sa`], ['Havada kalma', `${T.dk} dk`], ['Radar izi', T.iz > 0.6 ? 'Büyük' : T.iz > 0.3 ? 'Küçük' : 'Yok gibi'], ['Yük', Object.entries(DOLU[a.k]).map(([t, n]) => `${n} ${YUK[t].ad.toLocaleLowerCase('tr-TR').replace('mam-l', 'MAM-L')}`).join(', ')]].map(([q, w]) => el('div', {}, el('dt', { metin: q }), el('dd', { metin: w })))), el('span', { class: 'sm-durum', metin: D }),
        el('button', { type: 'button', class: 'dugme birincil', disabled: a.durum === 'kayip' || !s && !par, metin: !s ? (par ? 'Satın al' : 'Paran yetmiyor') : a.durum === 'park' ? 'Kaldır' : 'Kumandayı al', onClick: () => { if (!s) { if (!SERBEST.acik && !oyun.paraHarca(f)) { ses.arayuz('hata'); return; } this.sahip.add(a.k); this._parkEt(a); ses.arayuz('satin'); this._menuYaz(); return; } this.menuKapat(true); this.basla(a.k); } }));
    }; this.menu.replaceChildren(el('header', {}, el('h2', { metin: 'Yer kontrol istasyonu' }), el('button', { type: 'button', class: 'dugme ikincil', metin: 'Kalk', onClick: () => this.menuKapat() })), el('div', { class: 'sm-kartlar' }, ...['muhur', 'tb2', 'kizilelma'].map((k) => kart(this.U[k])))); this.menu.querySelector('.birincil:not(:disabled)')?.focus();
  }

  /* ============================================================
     Uçuş
     ============================================================ */
  basla(k) {
    const a = this.U[k], c = this.c, o = c.oyuncu; if (this.a || !a || a.durum === 'kayip') return false; this.kur(); this._model(a); this.sahip.add(k); this.a = a; o.ozel = this; o.hiz.set(0, 0, 0); c.motor.silahGizle = true; c.hud.goster(true); document.body.classList.add('siha-kip'); this.tuval.classList.add('acik'); c.pilot._gorus(true); if (!c.filo.yol.kuruldu) c.filo.yol.kur(); this._t = 0; this.zum = this.zumG = 2; this.kilit = null; this.nokta = null; this._perde();
    if (a.durum === 'park') { const m = c.havaDestegi.ucus.m; a.durum = 'kosu'; a.p.set(m.x0 + 30, m.y + a.m.pay, m.z); a.yaw = PI / 2; a.v = 0; a.gaz = 1; a.hy = this.yer(a.p) + a.T.ilk; a.mod = 'kalkis'; a.nesne.visible = true; this.gor = 'takip'; this.tk = { yaw: PI * 0.72, pitch: -0.16 }; c.hud.altyazi('Kule: Pist sizin, kalkış serbest.', 2600); } else this.gor = 'goz';
    this.bak = { yaw: a.yaw + PI, pitch: -0.5 }; this._ses(); c.girdi.kilitle?.(); this._ipucu(); return true;
  }
  _perde() { this.c.pilot.perde?.(); }
  /** Kumandayı bırakır: uçak oto pilotta kalır ya da eve döner. */
  birak(neden = null) { const a = this.a, c = this.c, o = c.oyuncu; if (!a) return; this._sm?.(); this._sm = null; this.a = null; if (o.ozel === this) o.ozel = null; c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); document.body.classList.remove('siha-kip'); for (const n of [this.tuval, this.karinca]) n.classList.remove('acik'); this._termalAyar(false); GORUS.k = 1; c.pilot._gorus(false); const k = c.motor.kamera; k.fov = ayarlar.al('gorusAlani'); k.updateProjectionMatrix(); this.serit.replaceChildren(); if (a.durum === 'ucus' && a.mod !== 'inis') { a.mod = 'inis'; a.ev = 0; if (!neden) c.hud.altyazi(`${a.T.kisa} eve dönüyor.`, 2200); } this._perde(); }
  bitir() { this.birak('zorla'); }
  /** Karşı radarın gördüğü uçak: iz, irtifa ve uzaklık belirler. */
  get hedef() { let en = null; for (const a of Object.values(this.U)) if (a.durum === 'ucus' && a.gorunen > 0.6 && (!en || a === this.a)) en = a; return en; }
  yer(p) { return this.c.pilot.yer(p.x, p.y, p.z); }
  _ses() { const a = this.a; this._sm?.(); this._sm = a.T.sessiz ? null : a.T.jet ? ses.jet?.(a.p, { kalin: 0.9 }) : ses.aracMotoru?.(a.p, { kalin: 1.7 }); }

  _ucur(a, dt, g) {
    const T = a.T, [v0, v1, v2] = T.hiz, bende = a === this.a; a.t = (a.t ?? 0) + dt; a.yakit = Math.max(0, a.yakit - (HILE.mermi ? 0 : dt / (T.dk * 60) * (0.55 + a.gaz * 0.9))); a.isik = Math.max(0, (a.isik ?? 0) - dt);
    if (a.durum === 'kosu') { a.v += (T.jet ? 13 : 6.5) * dt; a.p.x += a.v * dt; const kalk = v0 * 0.86; a.egim += ((a.v > kalk * 0.86 ? 0.16 : 0) - a.egim) * Math.min(1, dt * 2); if (a.v > kalk) { a.durum = 'ucus'; a.mod = 'kalkis'; a.vy = 1.5; } return; }
    let hYaw = a.yaw, hV = kar(v0, v2, a.gaz), don = 0;
    if (a.mod === 'kalkis') { a.hy = Math.max(a.hy, this.yer(a.p) + T.ilk * 0.8); if (a.p.y - this.yer(a.p) > T.ilk * 0.55 || a.t > 40) { a.mod = 'tur'; a.tur = V(a.p.x + Math.sin(a.yaw) * 160, 0, a.p.z - 220); if (bende) { this.gor = 'goz'; this.bak.yaw = a.yaw + PI; this.nokta = null; this._perde(); a.gaz = 0.35; } } }
    if (a.mod === 'inis') { this._inis(a, dt); return; }
    if (a.yakit < 0.07 || a.link <= 0) { a.mod = 'inis'; a.ev = 0; if (bende) this.c.hud.bildirim(a.yakit < 0.07 ? 'YAKIT BİTİYOR' : 'BAĞLANTI ZAYIF', `${T.kisa} kendi kendine eve dönüyor`, 'uyari', 4200, 'siha'); return; }
    if (g) { const v = g.hareketVektoru(); a.gaz = kistir(a.gaz - v.z * dt * 0.38, 0, 1); if (v.x) { don = -v.x * T.don; a.mod = 'el'; } if (g.eylem('zipla')) a.hy += T.tirman * 2.2 * dt; if (g.eylem('kos')) a.hy -= T.tirman * 2.4 * dt; }
    if (a.mod === 'tur' && !don) { const n = this.kilit?.p() ?? a.tur ?? a.p, R = Math.max(a.v / T.don * 1.25, T.jet ? 230 : T.sessiz ? 90 : 150), dx = a.p.x - n.x, dz = a.p.z - n.z, u = Math.hypot(dx, dz), t = Math.atan2(dx, dz) + PI / 2; hYaw = t + kistir((u - R) / R, -1, 1) * 1.25; don = kistir(fark(hYaw - a.yaw) * 1.6, -T.don, T.don); }
    /* harita kenarı */ const S = { x: 760, z0: -1240, z1: 860 }; if (Math.abs(a.p.x) > S.x + (a.p.x < 0 ? 380 : 0) || a.p.z < S.z0 || a.p.z > S.z1) don = kistir(fark(Math.atan2(-a.p.x, -200 - a.p.z) - a.yaw) * 2, -T.don, T.don);
    a.w = (a.w ?? 0) + (don - (a.w ?? 0)) * Math.min(1, dt * (T.jet ? 2.4 : 1.8)); a.yaw += a.w * dt; a.v += (hV - a.v) * Math.min(1, dt * (T.jet ? 0.5 : 0.35)); const y1 = this.c.pilot.yer(a.p.x + Math.sin(a.yaw) * a.v * 3, a.p.y, a.p.z + Math.cos(a.yaw) * a.v * 3), y0 = this.yer(a.p), alt = Math.max(y0, y1) + 28; a.hy = kistir(a.hy, alt, y0 + T.tavan); const hv = kistir((a.hy - a.p.y) * 0.5, -T.tirman * 1.2, a.p.y < alt ? T.tirman * 2.4 : T.tirman); a.vy = (a.vy ?? 0) + (hv - (a.vy ?? 0)) * Math.min(1, dt * 1.6);
    a.hz.set(Math.sin(a.yaw) * a.v, a.vy, Math.cos(a.yaw) * a.v); a.p.addScaledVector(a.hz, dt); a.yat += (kistir(-a.w / T.don * (T.jet ? 0.95 : 0.55), -1, 1) - a.yat) * Math.min(1, dt * 2.6); a.egim += (Math.atan2(a.vy, Math.max(8, a.v)) * 0.8 + 0.03 - a.egim) * Math.min(1, dt * 2.2); if (a.tk > 0) this._takim(a, Math.max(0, a.tk - dt * 0.55)); if (a.p.y < y0 + a.m.pay) { a.can = 0; this._dustu(a); }
  }
  /** Eve dönüş: piste hizalanır, süzülür, teker koyar, durur. */
  _inis(a, dt) {
    const m = this.c.havaDestegi.ucus.m, T = a.T, v0 = T.hiz[0], X = m.x1 + 420, ty = m.y + a.m.pay; let hx, hz, hy, hv; if (a.ev === 0) { hx = X; hz = m.z; hy = m.y + 95; hv = kar(v0, T.hiz[1], 0.8); if (Math.hypot(a.p.x - X, a.p.z - m.z) < 120) a.ev = 1; } else { hx = a.p.x - 160; hz = m.z; const u = Math.max(0, a.p.x - (m.x1 - 40)); hy = ty + u * 0.17; hv = v0 * 1.05; if (a.tk < 1) this._takim(a, Math.min(1, a.tk + dt * 0.5)); }
    if (a.ev === 2) { a.v = Math.max(0, a.v - dt * (T.jet ? 9 : 5)); a.p.x -= a.v * dt; a.p.y = ty; a.p.z += (m.z - a.p.z) * dt; a.yaw += fark(-PI / 2 - a.yaw) * Math.min(1, dt * 3); a.egim *= 1 - Math.min(1, dt * 3); a.yat *= 1 - Math.min(1, dt * 4); a.hz.set(-a.v, 0, 0); if (a.v < 1 || a.p.x < m.x0 + 15) { const ic = a === this.a; if (ic) this.birak('indi'); this._parkEt(a); this.c.hud.altyazi(`Kule: ${T.kisa} indi, yakıt ve mühimmat yükleniyor.`, 2800); } return; }
    const h = Math.atan2(hx - a.p.x, hz - a.p.z), d = kistir(fark(h - a.yaw) * 1.7, -T.don * 1.3, T.don * 1.3); a.w = (a.w ?? 0) + (d - (a.w ?? 0)) * Math.min(1, dt * 2.4); a.yaw += a.w * dt; a.v += (hv - a.v) * Math.min(1, dt * 0.6); const y0 = a.ev ? -1e9 : this.yer(a.p) + 30; hy = Math.max(hy, y0); a.vy = (a.vy ?? 0) + (kistir((hy - a.p.y) * 0.8, -T.tirman * 1.6, T.tirman * 1.5) - (a.vy ?? 0)) * Math.min(1, dt * 2.4); a.hz.set(Math.sin(a.yaw) * a.v, a.vy, Math.cos(a.yaw) * a.v); a.p.addScaledVector(a.hz, dt); a.yat += (kistir(-a.w / T.don * 0.6, -1, 1) - a.yat) * Math.min(1, dt * 2.6); a.egim += ((a.ev && a.p.y < ty + 5 ? 0.09 : Math.atan2(a.vy, a.v) * 0.8) - a.egim) * Math.min(1, dt * 2);
    if (a.ev === 1 && a.p.x < m.x1 - 20 && a.p.y < ty + 0.35) { a.ev = 2; a.p.y = ty; this.c.patlama.toz?.(a.p.x, m.y + 0.1, a.p.z, 2, 'beton', { sure: 1.2, hy: 0.6, t: 0.4 }); ses.isabet?.('metal', a.p); } else if (a.ev === 1 && a.p.x < m.x0) a.ev = 0;
  }
  _yazDurus(a, dt) {
    const n = a.nesne, m = a.m; n.position.copy(a.p); const ti = a.durum === 'ucus' ? Math.sin((a.t ?? 0) * 1.7) * 0.012 : 0; n.rotation.set(-a.egim + ti * 0.5, a.yaw, a.yat + ti); a.d = (a.d ?? 0) + dt * (a.durum === 'park' ? 0 : 52); for (const p of m.per) p.rotation.x = a.d; { const gz = a === this.a && this.gor === 'goz'; for (const [t, tur] of m.takim) if (tur === 'on') t.visible = !gz && a.tk > 0.03; } if (m.alev) { m.alev.visible = a.durum !== 'park' && a.gaz > 0.3; m.alev.scale.set(0.4 + a.gaz * 0.9 + Math.random() * 0.08, 0.7 + a.gaz * 0.35, 0.7 + a.gaz * 0.35); } if (m.isik.length) { const y = (a.t ?? 0) % 1.2 < 0.12; m.isik[m.isik.length - 1].visible = a.durum !== 'park' && (m.isik.length < 3 || y); }
    if (a.kp) { a.kp.t += dt; const w = a.kp.t < 0.35 ? yum(a.kp.t / 0.35) : a.kp.t < 1.6 ? 1 : 1 - yum((a.kp.t - 1.6) / 0.5); this._kapak(a, w); if (a.kp.t > 2.1) a.kp = null; }
    if (m.kure) m.kure.visible = a !== this.a || this.gor !== 'goz'; if (m.kure && a === this.a) { m.top.rotation.set(0, 0, 0); const q = Q1.setFromEuler(n.rotation).invert(), y = A.set(-Math.sin(this.bak.yaw) * Math.cos(this.bak.pitch), Math.sin(this.bak.pitch), -Math.cos(this.bak.yaw) * Math.cos(this.bak.pitch)).applyQuaternion(q); /* model içi +X ileri */ const yw = Math.atan2(y.x, y.z); m.kure.rotation.y = yw; m.top.rotation.z = Math.atan2(y.y, Math.hypot(y.x, y.z)); }
  }

  /* ============================================================
     Hedef bulma, kilit, atış
     ============================================================ */
  _hedefler() {
    const c = this.c, L = [], P = this.a.p, ek = (o, p, ad, tur, r, canli) => { const q = p(); if (q.distanceToSquared(P) < 1.7e6) L.push({ o, p, ad, tur, r, canli }); }; for (const d of c.dalgalar.aktifDusmanlar) if (d.canli) ek(d, () => (d._sp ??= V()).copy(d.konum).setY(d.konum.y + 1), 'PERSONEL', 'kisi', 0.9, () => d.canli); for (const a of c.filo.liste) if (a.volk && a.canli && !a.yok) ek(a, () => (a._sp ??= V()).copy(a.p).setY(a.p.y + 1.1), a.T.tur === 'tank' ? 'TANK' : a.T.fuze ? 'FÜZE ARACI' : 'ARAÇ', 'arac', a.T.d / 2, () => a.canli && !a.yok);
    const M = c.maresal; for (const u of [M.u, c.kasraq?.fetih ? null : c.kasraq?.u]) { if (!u) continue; for (const t of u.tesisler) if (t.enCan && t.can > 0) ek(t, () => (t._sp ??= V()).copy(t.konum).setY(Math.max(t.konum.y, this.D.yukseklik(kistir(t.konum.x, -920, 300), kistir(t.konum.z, -900, 540))) + 2.5), t.ad, 'yapi', Math.min(12, t.r ?? 8), () => t.can > 0); for (const q of u.ucaksavarlar ?? []) if (q.canli) ek(q, () => (q._sp ??= V()).copy(q.konum).setY(q.konum.y + 1.4), 'UÇAKSAVAR', 'arac', 2.2, () => q.canli); } for (const j of [...M.jetler, ...M.heliler]) if (j.nesne?.visible && !j.dustu && !j.oyuncuda && j.durum !== 'bizde') ek(j, () => j.p, j.ad ?? (j.yakici !== undefined || j.m ? 'UÇAK' : 'HELİKOPTER'), j.havada ? 'hava' : 'arac', 7, () => !j.dustu && j.nesne.visible); for (const i of c.volkIha?.L ?? []) if (i.canli && i.havada) ek(i, () => i.p, i.ad, 'hava', i.T.g / 2, () => i.canli); return L;
  }
  /** Bakış doğrultusunda yere ya da yapıya değen yer. */
  _degen(yon, uzak = 1600) { const p = this.a.p, r = this.c.balistik.isin; r.set(this._gozYer(this.a, C), yon); r.far = uzak; const h = r.intersectObjects(this.D.isinHedefleri, false).find((x) => x.distance > 6 && x.object.visible); if (h) return h.point.clone(); let u = 10; const q = V(); for (let i = 0; i < 260 && u < uzak; i++) { q.copy(p).addScaledVector(yon, u); const y = this.c.pilot.yer(q.x, q.y, q.z), f = q.y - y; if (f < 0.4) return q.setY(y); u += Math.max(0.8, f * 0.55); } return q; }
  _gozYer(a, o) { const k = a.m.gozYer ?? a.m.kure?.position ?? V(1, -0.5, 0); return a.m.ic.localToWorld(o.copy(k).setY(k.y - (a.m.kure ? 0.12 : 0))); }
  get yon() { const b = this.bak, c = Math.cos(b.pitch); return (this._yn ??= V()).set(-Math.sin(b.yaw) * c, Math.sin(b.pitch), -Math.cos(b.yaw) * c); }
  _kilitle() {
    if (this.kilit) { this.nokta = this.kilit.p().clone(); this.kilit = null; ses.arayuz('geri'); return; } const p = this._gozYer(this.a, V()), y = this.yon, esik = Math.max(0.010, 0.10 / this.zumG); let en = null, eu = esik; for (const h of this._hedefler()) { const q = B.copy(h.p()).sub(p), u = q.length(), a = Math.max(0, q.divideScalar(u).angleTo(y) - h.r / u * 0.6); if (a < eu && (h.tur === 'hava' || this.D.gorusAcikMi === undefined || u < 60 || this._acik(p, h.p()))) { eu = a; en = h; } }
    if (en) { this.kilit = en; ses.arayuz('sec'); if (this.a.mod === 'el' || this.a.mod === 'tur') this.a.tur = en.p().clone(); } else { const q = this._degen(y); this.kilit = { ad: 'NOKTA', tur: 'yer', r: 2, p: () => q, canli: () => true }; ses.arayuz('gez'); }
  }
  _acik(a, b) { const r = this.c.balistik.isin, y = V().copy(b).sub(a), u = y.length(); r.set(a, y.divideScalar(u)); r.far = u - 4; return !r.intersectObjects(this.D.isinHedefleri, false).some((x) => x.distance > 8); }
  _at() {
    const a = this.a, t = this.secili; if (!t || !(a.yuk[t] > 0)) { ses.kuruTetik?.(); this.c.hud.altyazi('Bu mühimmat bitti.', 1300); return; } const Y = YUK[t], k = this.kilit; if (a.durum !== 'ucus' || a.mod === 'kalkis') return; if ((this._ab ?? 0) > this._t) return; if (!k) { this.c.hud.altyazi('Önce sağ tıkla kilitle.', 1500); ses.arayuz('hata'); return; } if (t === 'hava' && k.tur !== 'hava') { this.c.hud.altyazi('Bu füze yalnız uçan hedefe gider.', 1700); ses.arayuz('hata'); return; } if (t !== 'hava' && k.tur === 'hava') { this.c.hud.altyazi('Uçana hava füzesi gerekir.', 1700); ses.arayuz('hata'); return; } const u = k.p().distanceTo(a.p); if (u > Y.menzil) { this.c.hud.altyazi('Menzil dışında, yaklaş.', 1500); ses.arayuz('hata'); return; }
    const s = a.askida.filter((q) => q.t === t && q.g.visible).at(-1); if (!s) return; this._ab = this._t + 0.9; if (!HILE.mermi) a.yuk[t]--; const cik = () => { s.g.visible = false; if (HILE.mermi) setTimeout(() => { s.g.visible = true; }, 1500); const g = (this._havuz ??= {})[t]?.pop() ?? muhimmatYap(t); s.g.updateWorldMatrix(true, false); g.position.setFromMatrixPosition(s.g.matrixWorld); g.quaternion.setFromRotationMatrix(s.g.matrixWorld.clone().setPosition(0, 0, 0)); g.visible = true; kanatcikAc(g, t === 'hava' ? 1 : 0); this.c.motor.sahne.add(g); const m = { t: 0, tur: t, Y, g, p: g.position.clone(), h: a.hz.clone().add(V(0, -1.6, 0)), k, a, y: V(0, 0, 1).applyQuaternion(g.quaternion), iz: null, yk: a.yaw }; this.M.push(m); this.sonM = m; ses.kapi?.('ac', a.p); ses.isabet?.('metal', a.p); };
    if (a.m.kapak.length) { a.kp = { t: a.kp ? Math.min(a.kp.t, 0.35) : 0 }; setTimeout(() => { if (a.durum === 'ucus') cik(); }, a.kp.t > 0.3 ? 10 : 420); } else cik(); this.c._benAttim = this.c.zaman;
  }
  _muhimmatlar(dt) {
    for (let i = this.M.length - 1; i >= 0; i--) {
      const m = this.M[i], Y = m.Y; m.t += dt; const serbest = Y.motor ? 0.55 : 0.75, ac = yum((m.t - 0.28) / 0.5); if (!Y.motor) kanatcikAc(m.g, ac); const hd = m.k.canli() ? (m.son = m.k.p().clone()) : m.son ?? m.k.p(); let v = m.h.length();
      if (m.t < serbest) { m.h.y -= 9.8 * dt; m.h.x *= 1 - dt * 0.12; m.h.z *= 1 - dt * 0.12; m.y.lerp(A.copy(m.h).normalize(), Math.min(1, dt * 1.2)).normalize(); }
      else { if (Y.motor && !m.iz) { m.iz = this.iz.ac(0.5); ses.fuzeKalkis?.(m.p, 0.4); m.alev = true; } v = Math.min(Y.hiz[1], v + (Y.motor ? 210 : 30 + Math.max(0, -m.h.y) * 0.35) * dt); v = Math.max(v, Y.hiz[0]); const d = A.copy(hd).sub(m.p), u = d.length(), ka = kistir(u / v, 0, 3), hz = m.k.o?.hiz ?? m.k.o?.hz; if (hz?.isVector3 && m.k.canli()) d.addScaledVector(hz, ka * 0.9); /* uzaktayken biraz yukarıda süzülür, sonra dalar */ if (!Y.motor && u > 60) d.y += Math.min(60, u * 0.10); d.normalize(); const y = m.y, a = y.angleTo(d), en = Y.don * dt * (u < 80 ? 2.6 : 1) * ac; if (a > 1e-4) y.lerp(d, Math.min(1, en / a)).normalize(); m.h.copy(y).multiplyScalar(v); }
      const adim = m.h.length() * dt, y = B.copy(m.h).normalize().clone(); let vr = null; if (m.k.tur === 'hava' && hd.distanceTo(m.p) < adim + 7) vr = { nokta: hd.clone(), hava: m.k.o }; if (!vr) vr = this.c.filo._isin(m.p, y, adim + 0.4, null); if (!vr && m.t > 0.5) { const r = this.c.balistik.isin; r.set(m.p, y); r.far = adim + 0.4; const h = r.intersectObjects(this.D.isinHedefleri, false)[0]; if (h) vr = { nokta: h.point.clone() }; } if (!vr) { const yy = this.c.pilot.yer(m.p.x, m.p.y, m.p.z); if (m.p.y <= yy + 0.1) vr = { nokta: V(m.p.x, yy, m.p.z) }; }
      if (!vr && m.t < 26) { m.p.addScaledVector(m.h, dt); m.g.position.copy(m.p); m.g.quaternion.setFromUnitVectors(C.set(0, 0, 1), m.y); m.g.rotateZ(m.t * 1.6); if (m.iz) this.iz.nokta(m.iz, C.copy(m.p).addScaledVector(m.y, -1.5), m.y); continue; }
      this.M.splice(i, 1); if (m.iz) this.iz.kapat(m.iz); m.g.visible = false; m.g.removeFromParent(); ((this._havuz ??= {})[m.tur] ??= []).push(m.g); if (vr) { const kc = this._say(); this.c.pilot._vurus({ tur: Y.etki }, vr); this.vurus = { p: vr.nokta.clone(), t: this._t, m: this._t }; const n = this._say(kc); this._rapor(n, vr); } if (this.sonM === m) this.sonM = this.M.at(-1) ?? null; if (this.gor === 'muhimmat' && !this.sonM) { this.gor = 'goz'; this.nokta = vr?.nokta.clone() ?? this.nokta; }
    } this.iz?.guncelle(dt);
  }
  _say(o = null) { const c = this.c, k = { d: c.dalgalar.aktifDusmanlar.filter((q) => q.canli).length, a: c.filo.liste.filter((q) => q.volk && q.canli).length, t: c.maresal.u.tesisler.filter((q) => q.enCan && q.can > 0).length + (c.kasraq?.u.tesisler.filter((q) => q.enCan && q.can > 0).length ?? 0) }; return o ? { d: o.d - k.d, a: o.a - k.a, t: o.t - k.t } : k; }
  _rapor(n, vr) { const L = []; if (vr.hava && vr.hava.can <= 0) L.push('uçak düştü'); if (n.d > 0) L.push(`${n.d} personel`); if (n.a > 0) L.push(`${n.a} araç`); if (n.t > 0) L.push(`${n.t} yapı`); this.sonuc = { t: this._t, m: L.length ? 'HEDEF İMHA: ' + L.join(', ') : 'İSABET' }; if (this.a) this.sonuc.b = L.length > 0; }

  /* ---------------- radar, hasar ---------------- */
  _radar(a, dt) {
    if ((a.rt = (a.rt ?? 0) - dt) > 0) return; a.rt = 0.5; const c = this.c, R = c.kalkan?.radar && (c.kalkan.susS ?? 0) <= 0, h = a.p.y - this.yer(a.p); let en = 0; if (a.p.z < 60 && a.mod !== 'kalkis') { const kaynak = [[-128, -694, 620]]; for (const q of c.maresal.u.ucaksavarlar ?? []) if (q.canli) kaynak.push([q.konum.x, q.konum.z, 300]); if (!R) kaynak.shift(); for (const [x, z, m] of kaynak) { const u = Math.hypot(a.p.x - x, a.p.z - z), men = m * (0.35 + a.T.iz * 0.95) * kistir(h / 90, 0.35, 1.25) * (a.kp ? 1.8 : 1) * (a.gaz > 0.85 ? 1.2 : 1); en = Math.max(en, 1.35 - u / men); } } a.gorunen = kistir(a.gorunen + (en > 0.35 ? 0.10 + en * 0.10 : -0.14), 0, 1); const s = a.gorunen > 0.6; if (s && !a._gr && a === this.a) { c.hud.bildirim('RADARA YAKALANDIN', 'Alçal, uzaklaş ya da X ile ışıldak at', 'tehlike', 3600, 'siha'); ses.arayuz('hata'); } a._gr = s;
    /* bağlantı: uzaklık ve dağ */ const u = Math.hypot(a.p.x - YKI.x, a.p.z - YKI.z); a.link = kistir(1.28 - u / (a.T.jet ? 2100 : a.T.sessiz ? 1350 : 1900) - (h < 22 && u > 400 ? 0.35 : 0), 0, 1);
  }
  hasarAl(a, h, tur) { if (a.durum !== 'ucus' || HILE.aracSaglam) return { oldurdu: false }; if (tur === 'fuze' && a.isik > 0 && Math.random() < 0.7) return { oldurdu: false }; if (tur === 'mermi') { if (a.p.y - this.yer(a.p) > 60) return { oldurdu: false }; h *= 0.4; } a.can -= h; if (a === this.a) this.sars = Math.min(1, (this.sars ?? 0) + h / 90); if (a.can > 0) return { oldurdu: false }; this._dustu(a); return { oldurdu: true }; }
  _dustu(a) { if (a.durum === 'kayip') return; const p = a.p.clone(), y = this.yer(a.p), c = this.c; a.durum = 'kayip'; a.canli = false; a.yenile = { muhur: 90, tb2: 150, kizilelma: 240 }[a.k]; a.gorunen = 0; c.havaDestegi._patlamaEfekti(p, a.T.jet ? 11 : 7, { hava: p.y - y > 6, zemin: 'metal' }); if (p.y - y > 6) setTimeout(() => c.aktif && c.havaDestegi._patlamaEfekti(V(p.x + a.hz.x * 0.8, y, p.z + a.hz.z * 0.8), 7, { zemin: 'toprak' }), 1500); a.nesne.visible = false; if (a === this.a) { this.karinca.classList.add('acik', 'koptu'); this._kop = 1.6; } c.hud.bildirim(`${a.T.kisa} DÜŞTÜ`, `Yedeği ${a.yenile} saniye sonra hazır`, 'tehlike', 5200, 'siha'); }
  _isildak(a) { if (a.isikN === 0 || a.isik > 0) return; a.isikN = (a.isikN ?? 5) - 1; a.isik = 4; this.c.pilot.heliIsik = 4; if (this.c.pilot.ucak) this.c.pilot.ucak.isikSure = Math.max(this.c.pilot.ucak.isikSure ?? 0, 4); for (let i = 0; i < 5; i++) setTimeout(() => { if (a.durum !== 'ucus') return; for (const s of [-1, 1]) this.c.balistik.parcacikEkle({ konum: a.p.clone(), hiz: a.hz.clone().multiplyScalar(0.6).add(V(Math.cos(a.yaw) * s * rastgele(8, 14), -rastgele(4, 9), -Math.sin(a.yaw) * s * rastgele(8, 14))), renk: new THREE.Color(0xffe6b0), boyut: 1.5, sure: 2.4, yercekimi: 0.6, surukleme: 0.5 }); ses.isabet?.('metal', a.p); }, i * 170); }

  /* ============================================================
     oyuncu.ozel: girdi, kare, kamera
     ============================================================ */
  girdi(g) {
    const a = this.a; if (!a) return; const t = (k) => g.bubasildi.has(k); if (this._kop > 0) return; if (g.eylemBasildi('etkilesim')) { this.birak(); return; } if (a.durum === 'kosu') { if (t('KeyV')) this.gor = this.gor === 'takip' ? 'goz' : 'takip'; return; }
    if (t('KeyV')) { const L = ['goz', 'takip', ...(this.sonM ? ['muhimmat'] : [])]; this.gor = L[(L.indexOf(this.gor) + 1) % L.length]; ses.arayuz('gez'); this._perde(); } if (t('KeyT')) { this._termalAyar(!this.termal); ses.arayuz('gez'); } if (t('Mouse2')) this._kilitle(); if (t('Mouse0')) this._at(); if (t('KeyR')) { a.mod = a.mod === 'tur' ? 'el' : 'tur'; if (a.mod === 'tur') a.tur = (this.kilit?.p() ?? this.nokta ?? a.p).clone(); ses.arayuz('sec'); } if (t('KeyL')) { a.mod = a.mod === 'inis' && a.ev < 2 ? 'el' : 'inis'; a.ev = 0; ses.arayuz('sec'); } if (t('KeyX')) this._isildak(a); const Y = Object.keys(DOLU[a.k]); for (let i = 0; i < Y.length; i++) if (t('Digit' + (i + 1))) { this.sec_ = Y[i]; ses.arayuz('gez'); } if (g.fare.tekerlek) { const i = ZUM.indexOf(this.zum); this.zum = ZUM[kistir(i + (g.fare.tekerlek > 0 ? -1 : 1), 0, ZUM.length - 1)]; ses.arayuz('gez'); }
  }
  get secili() { const a = this.a, Y = Object.keys(DOLU[a.k]); return Y.includes(this.sec_) ? this.sec_ : Y[0]; }
  /** Oyuncunun karesi: kamera uçaktadır, beden kabinde oturur. */
  guncelle(o, dt) {
    const a = this.a, c = this.c, g = c.girdi; if (!a) return; o.hiz.set(0, 0, 0); o.yerde = true; o.gozYuksekligi = 1.68; if (this._kop > 0) { this._kop -= dt; if (this._kop <= 0) { this.karinca.classList.remove('koptu'); this.birak('dustu'); } return; } if (a.durum === 'park' || a.durum === 'kayip') { this.birak('bitti'); return; }
    this.zumG += (this.zum - this.zumG) * Math.min(1, dt * 7); const hs = ayarlar.al('fareHassasiyeti') * 0.0022, dy = g.fare.dy * (ayarlar.al('dikeyTers') ? -1 : 1), dx = g.fare.dx; this._t += dt;
    if (this.gor === 'takip') { this.tk ??= { yaw: 0.6, pitch: -0.2 }; this.tk.yaw -= dx * hs; this.tk.pitch = kistir(this.tk.pitch - dy * hs, -1.3, 0.7); }
    else if (this.kilit) { if (!this.kilit.canli()) { this.nokta = this.kilit.p().clone(); this.kilit = null; } }
    else if (dx || dy) { const k = hs / this.zumG ** 0.86; this.bak.yaw -= dx * k; this.bak.pitch = kistir(this.bak.pitch - dy * k, -1.55, this.a.T.jet ? 0.6 : 0.25); this.nokta = null; this._nb = 0.12; }
    else if (!this.nokta && (this._nb = (this._nb ?? 0) - dt) <= 0) this.nokta = this._degen(this.yon);
    this._kamera(dt); this._sm?.(a.p, this.gor === 'takip' ? 0.35 + a.gaz * 0.3 : 0.05); this._ciz(dt);
  }
  /** Uçaklar her karede yürür; kumanda bende değilken de. */
  kare(dt) {
    if (!this._kuruldu) { if (this.c.aktif && (this._kb = (this._kb ?? 0) + dt) > 2.5) this.kur(); return; } const g = this.a && !this._kop && this.gor !== undefined ? this.c.girdi : null;
    for (const a of Object.values(this.U)) { if (a.durum === 'kayip') { if ((a.yenile -= dt) <= 0) { a.yenile = 0; this._parkEt(a); } continue; } if (a.durum === 'park' || !a.m) continue; this._ucur(a, dt, a === this.a && a.durum === 'ucus' && a.mod !== 'kalkis' ? g : null); if (a.durum === 'ucus') { this._radar(a, dt); if (a.can < a.enCan * 0.45 && Math.random() < dt * 14) this.c.patlama.toz?.(a.p.x, a.p.y, a.p.z, 1.6, 'beton', { sure: 1.6, hy: 0.6, t: 0.5 }); } if (a.durum !== 'kayip' && a.durum !== 'park') { this._yazDurus(a, dt); this._askiYaz(a); } }
    this._muhimmatlar(dt); this._ipucuSil(dt);
  }
  _kamera(dt) {
    const a = this.a, k = this.c.motor.kamera, o = this.c.oyuncu; this.sars = Math.max(0, (this.sars ?? 0) - dt * 1.6); a.nesne.updateMatrixWorld(true); let fov = 60; if (this.vurus) { const u = this._t - this.vurus.t; if (u < 0.5) this.sars = Math.max(this.sars, 0.12); }
    if (this.gor === 'muhimmat' && this.sonM) { const m = this.sonM, y = A.copy(m.y); k.position.copy(m.p).addScaledVector(y, m.Y.motor ? 1.7 : 0.75); k.lookAt(B.copy(k.position).add(y)); k.rotateZ(Math.sin(m.t * 5) * 0.008); fov = 52; this.goz = m.son ?? m.p; }
    else if (this.gor === 'takip') { const d = Math.max(4.4, a.T.g * (a.T.jet ? 2.1 : 1.35)), cp = Math.cos(this.tk.pitch), hd = A.copy(a.p).add(B.set(Math.sin(this.tk.yaw) * cp, -Math.sin(this.tk.pitch) + 0.12, Math.cos(this.tk.yaw) * cp).multiplyScalar(d)); const y = this.c.pilot.yer(hd.x, hd.y, hd.z) + 1; if (hd.y < y) hd.y = y; k.position.copy(hd); k.lookAt(B.copy(a.p).setY(a.p.y + a.T.g * 0.04)); fov = 58; this.goz = a.p; }
    else { const p = this._gozYer(a, A); const n = this.kilit?.p() ?? this.nokta; if (n) { const d = B.copy(n).sub(p), yw = Math.atan2(-d.x, -d.z), pt = Math.atan2(d.y, Math.hypot(d.x, d.z)), h = Math.min(1, dt * (this.kilit ? 9 : 30)); this.bak.yaw += fark(yw - this.bak.yaw) * h; this.bak.pitch += (pt - this.bak.pitch) * h; } k.position.copy(p); const s = (this.sars + 0.02 * (1 - a.link)) / this.zumG; E1.set(this.bak.pitch + isaretliRastgele(0.02) * s, this.bak.yaw + isaretliRastgele(0.02) * s, 0, 'YXZ'); k.quaternion.setFromEuler(E1); fov = 2 * Math.atan(Math.tan(27 * PI / 180) / this.zumG) * 180 / PI; this.goz = n ?? B.copy(p).addScaledVector(this.yon, 200).clone(); }
    GORUS.k = Math.tan(fov * PI / 360) / 0.66; if (Math.abs(k.fov - fov) > 0.005) { k.fov = fov; k.updateProjectionMatrix(); } k.updateMatrixWorld(true); k.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(k.position, o.ileriVektor, o.ustVektor, this.D);
  }
  _termalAyar(ac) { this.termal = ac; const v = ac ? 1.5 : 0; bedenIsisi(v); for (const a of this.c.filo.liste) if (a.boya) { a.boya.emissive?.setHex(ac && a.canli ? 0xffffff : 0); a.boya.emissiveIntensity = a.canli && ac ? (Math.abs(a.v) > 0.3 || a.koltuk.surucu ? 0.8 : 0.28) : 0; } const t = this.c.motor.render.domElement; t.style.filter = ac ? 'grayscale(1) contrast(1.35) brightness(.78)' : ''; }

  /* ============================================================
     Ekran: beyaz çizgili yer istasyonu göstergesi
     ============================================================ */
  _ipucu() { this._ipS = 16; this.serit.replaceChildren(...[['Sağ tık', 'kilit'], ['Sol tık', 'at'], ['Tekerlek', 'yakın'], ['T', 'ısıl'], ['R', 'tur'], ['A D', 'dön'], ['W S', 'gaz'], ['V', 'görüntü'], ['X', 'ışıldak'], ['L', 'in'], ['F', 'bırak']].map(([a, b]) => el('span', {}, el('kbd', { metin: a }), b))); this.serit.classList.add('acik'); }
  _ipucuSil(dt) { if (this._ipS > 0 && (this._ipS -= dt) <= 0) this.serit.classList.remove('acik'); }
  _ciz(dt) {
    const c = this.tuval, o = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; if (c.width !== Math.round(W * o)) { c.width = Math.round(W * o); } if (c.height !== Math.round(H * o)) c.height = Math.round(H * o); const g = c.getContext('2d'); g.setTransform(o, 0, 0, o, 0, 0); g.clearRect(0, 0, W, H); const a = this.a, T = a.T, X = W / 2, Y = H / 2, s = Math.max(0.8, Math.min(1.5, H / 900)), F = (n, k = 600) => { g.font = `${k} ${n * s}px "Saira Condensed","Arial Narrow",Arial`; }, B1 = '#f2f5ee', yz = (m, x, y, al = 'left', r = B1) => { g.textAlign = al; g.lineWidth = 3 * s; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(m, x, y); g.fillStyle = r; g.fillText(m, x, y); }, ciz = (f, k = 1.8, r = B1) => { g.beginPath(); f(); g.lineWidth = (k + 2) * s; g.strokeStyle = 'rgba(0,0,0,.4)'; g.stroke(); g.lineWidth = k * s; g.strokeStyle = r; g.stroke(); };
    g.textBaseline = 'middle'; const goz = this.gor !== 'takip', kam = this.c.motor.kamera, ekr = (p) => { A.copy(p).project(kam); return A.z < 1 && Math.abs(A.x) < 1.05 && Math.abs(A.y) < 1.05 ? [(A.x * 0.5 + 0.5) * W, (0.5 - A.y * 0.5) * H] : null; };
    /* hedef kutuları */ if (this.gor === 'goz' && ((this._hs = (this._hs ?? 0) - dt) <= 0 || !this._hL)) { this._hs = 0.35; const P = this._gozYer(a, V()), y = this.yon, e = Math.min(0.9, 0.55 / this.zumG + 0.03); this._hL = this._hedefler().filter((h) => { const q = B.copy(h.p()).sub(P), u = q.length(); return q.divideScalar(u).angleTo(y) < e && (h.tur !== 'kisi' || u / this.zumG < 130) && (h.tur === 'hava' || h.tur === 'yapi' || this._acik(P, h.p())); }).slice(0, 16); }
    if (goz) for (const h of this.gor === 'goz' ? this._hL ?? [] : []) { if (!h.canli() || h.o === this.kilit?.o) continue; const e = ekr(h.p()); if (!e) continue; const r = Math.max(9, h.r / h.p().distanceTo(kam.position) / Math.tan(kam.fov * PI / 360) * H * 0.55) + 3; const R = { kisi: '#ffd76a', arac: '#ff8e6a', hava: '#8fd3ff', yapi: '#e6e9e2' }[h.tur]; ciz(() => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(e[0] + i * r, e[1] + j * (r - 7 * s)); g.lineTo(e[0] + i * r, e[1] + j * r); g.lineTo(e[0] + i * (r - 7 * s), e[1] + j * r); } }, 1.5, R); if (this.zumG > 3 || h.tur !== 'kisi') { F(13); yz(h.ad, e[0], e[1] - r - 9 * s, 'center', R); } }
    if (this.gor === 'goz') {
      const r = this.kilit ? Math.max(20, Math.min(H * 0.32, (this.kilit.r ?? 2) / this.kilit.p().distanceTo(kam.position) / Math.tan(kam.fov * PI / 360) * H * 0.5 + 10)) : 30 * s, kr = this.kilit ? '#7dff9a' : B1; ciz(() => { g.moveTo(X, Y - r - 34 * s); g.lineTo(X, Y - r); g.moveTo(X, Y + r); g.lineTo(X, Y + r + 34 * s); g.moveTo(X - r - 34 * s, Y); g.lineTo(X - r, Y); g.moveTo(X + r, Y); g.lineTo(X + r + 34 * s, Y); }, 2, kr); if (this.kilit) { ciz(() => g.rect(X - r, Y - r, r * 2, r * 2), 2, kr); F(20, 700); yz(this.kilit.ad, X, Y - r - 50 * s, 'center', kr); } else ciz(() => { g.moveTo(X + 2, Y); g.arc(X, Y, 1.6 * s, 0, 7); }, 2);
      const n = this.kilit?.p() ?? this.nokta; if (n) { const u = n.distanceTo(a.p), y = YUK[this.secili]; F(19); yz(`${yazi(u)} m`, X + r + 44 * s, Y - 14 * s); F(15); yz(u > y.menzil ? 'MENZİL DIŞI' : this.kilit ? 'LAZER AÇIK' : 'YERE SABİT', X + r + 44 * s, Y + 10 * s, 'left', u > y.menzil ? '#ff9d84' : '#cfd6ca'); }
      /* burun yönü halkası */ const bx = X, by = H - 96 * s, b = -fark(this.bak.yaw - PI - a.yaw); ciz(() => g.arc(bx, by, 32 * s, 0, 7), 1.4); ciz(() => { g.moveTo(bx, by - 13 * s); g.lineTo(bx, by + 11 * s); g.moveTo(bx - 14 * s, by - 1 * s); g.lineTo(bx + 14 * s, by - 1 * s); g.moveTo(bx - 5 * s, by + 10 * s); g.lineTo(bx + 5 * s, by + 10 * s); }, 2.2, '#cfd6ca'); ciz(() => { g.moveTo(bx + Math.sin(b - 0.35) * 32 * s, by - Math.cos(b - 0.35) * 32 * s); g.lineTo(bx, by); g.lineTo(bx + Math.sin(b + 0.35) * 32 * s, by - Math.cos(b + 0.35) * 32 * s); }, 2, '#7dff9a');
    } else if (this.gor === 'muhimmat' && this.sonM) { ciz(() => { g.moveTo(X - 60 * s, Y); g.lineTo(X - 14 * s, Y); g.moveTo(X + 14 * s, Y); g.lineTo(X + 60 * s, Y); g.moveTo(X, Y - 60 * s); g.lineTo(X, Y - 14 * s); g.moveTo(X, Y + 14 * s); g.lineTo(X, Y + 60 * s); g.moveTo(X + 110 * s, Y); g.arc(X, Y, 110 * s, 0, 7); }, 2); }
    /* köşeler: uçak, görüntü, mühimmat, bağlantı */ const sx = 30 * s; let y = 40 * s; F(30, 700); yz(T.kisa, sx, y); F(17); y += 29 * s; yz({ kalkis: 'Kalkış', tur: 'Oto pilot: tur', el: 'Kumanda sende', inis: 'Eve dönüyor' }[a.durum === 'kosu' ? 'kalkis' : a.mod] ?? '', sx, y, 'left', a.mod === 'el' ? '#7dff9a' : '#ffd76a'); y += 34 * s; const agl = a.p.y - this.yer(a.p); for (const [q, w] of [['HIZ', `${yazi(a.v * 3.6)} km/sa`], ['İRTİFA', `${yazi(agl)} m`], ['GAZ', `%${Math.round(a.gaz * 100)}`]]) { F(15); yz(q, sx, y, 'left', '#cfd6ca'); F(21); yz(w, sx + 72 * s, y); y += 27 * s; }
    const cub = (ad, v, x, y2, r) => { F(15); yz(ad, x, y2, 'left', '#cfd6ca'); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 88 * s, y2 - 5 * s, 130 * s, 10 * s); g.fillStyle = r; g.fillRect(x + 88 * s, y2 - 5 * s, 130 * s * kistir(v, 0, 1), 10 * s); }; y += 4 * s; cub(T.sessiz ? 'BATARYA' : 'YAKIT', a.yakit, sx, y, a.yakit < 0.2 ? '#ff8e6a' : '#e6e9e2'); y += 23 * s; cub('GÖVDE', a.can / a.enCan, sx, y, a.can < a.enCan * 0.4 ? '#ff8e6a' : '#e6e9e2'); y += 23 * s; cub('BAĞLANTI', a.link ?? 1, sx, y, (a.link ?? 1) < 0.3 ? '#ff8e6a' : '#e6e9e2'); y += 23 * s; cub('RADAR', a.gorunen, sx, y, a.gorunen > 0.6 ? '#ff5a42' : '#ffd76a');
    let ry = 40 * s; const rx = W - 30 * s; F(22, 700); yz(KAME[this.gor], rx, ry, 'right'); ry += 28 * s; F(17); if (this.gor === 'goz') { yz(`${this.termal ? 'ISIL' : 'GÜNDÜZ'}, ${this.zumG.toFixed(1).replace('.', ',')}x`, rx, ry, 'right', '#cfd6ca'); } ry += 40 * s; Object.keys(DOLU[a.k]).forEach((t, i) => { const sc = t === this.secili, n = a.yuk[t]; F(20, sc ? 700 : 500); yz(`${i + 1}  ${YUK[t].ad}  ${n}`, rx, ry, 'right', !n ? '#8d948b' : sc ? '#7dff9a' : '#cfd6ca'); ry += 27 * s; }); F(15); yz(`Işıldak ${a.isikN ?? 5}`, rx, ry, 'right', '#cfd6ca');
    /* uçan mühimmat */ let my = H - 60 * s; for (const m of this.M) { const u = (m.son ?? m.k.p()).distanceTo(m.p), sn = u / Math.max(30, m.h.length()); F(24, 700); yz(`${m.Y.ad}  ${sn.toFixed(1).replace('.', ',')} sn`, rx, my, 'right', '#ffd76a'); my -= 32 * s; } if (this.sonuc && this._t - this.sonuc.t < 3.4) { F(34, 700); yz(this.sonuc.m, X, Y + H * 0.20, 'center', this.sonuc.b ? '#7dff9a' : B1); }
    /* pusula */ const yon = fark((this.gor === 'goz' ? this.bak.yaw : a.yaw + PI)) * -180 / PI; g.save(); g.beginPath(); g.rect(X - 190 * s, 14 * s, 380 * s, 44 * s); g.clip(); for (let d = -60; d <= 60; d += 5) { const h = Math.round((yon + d) / 5) * 5, x = X + (h - yon) * 5.2 * s; ciz(() => { g.moveTo(x, 18 * s); g.lineTo(x, (h % 15 ? 24 : 30) * s); }, 1.3); if (h % 15 === 0) { F(16); const q = ((h % 360) + 360) % 360; yz({ 0: 'K', 90: 'D', 180: 'G', 270: 'B' }[q] ?? String(q), x, 43 * s, 'center'); } } g.restore(); ciz(() => { g.moveTo(X - 7 * s, 8 * s); g.lineTo(X, 16 * s); g.lineTo(X + 7 * s, 8 * s); }, 2);
    const pz = kistir((0.34 - (a.link ?? 1)) * 2.4, 0, 0.8); this.karinca.classList.toggle('acik', pz > 0.02 || this._kop > 0); if (pz > 0.02) this.karinca.style.opacity = String(pz);
  }

  /* ---------------- kayıt ---------------- */
  sifirla() { if (this.a) this.birak('zorla'); for (const m of this.M) m.g.removeFromParent(); this.M.length = 0; this.sahip = new Set(['muhur']); if (this._kuruldu) for (const a of Object.values(this.U)) this._parkEt(a); }
  kayit() { return { s: [...this.sahip] }; }
  durumuYukle(k) { this.sahip = new Set(['muhur', ...(k?.s ?? [])]); if (this._kuruldu) for (const a of Object.values(this.U)) if (a.durum === 'park') this._parkEt(a); }
}


