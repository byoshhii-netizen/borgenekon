/* ============================================================
   Karargah.js — KOMUTA SIĞINAĞININ İŞLERİ

   Masanın arkasındaki mantık; arayüz KomutaMasasi.js'tedir.
   Buradaki her düğmenin sahada karşılığı vardır:

     enerji    — jeneratörün gücü kameraya, dinlemeye, projektöre
                 ve hastaneye paylaştırılır; yakıt biter.
     tahkimat  — gediklere jiletli tel çekilir, düşmanı yavaşlatır.
     havan     — KOLAY: hazır atış planı. ZOR: istikameti, hakkı ve
                 yükselişi cetvelden bulup elle atış; rüzgâr sürükler.
     dinleme   — düşman telsizini frekansta yakala, şifresini çöz:
                 gelecek baskının asıl yönünü ÖNCEDEN öğrenirsin.
     kadro     — yorgunluk, istirahat, kesim, eğitim.
   ============================================================ */

import * as THREE from 'three';
import { kistir, rastgele, rastgeleTam } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { KESIMLER } from '../entities/Taktik.js';

const G = 9.81, D2R = Math.PI / 180;
/** Hak: atım hakkının namlu çıkış hızı (m/sn). */
export const HAKLAR = [{ ad: '1. hak', v: 26 }, { ad: '2. hak', v: 33 }, { ad: '3. hak', v: 41 }];
export const YUKSELIS = [45, 85];
export const ENERJI = {
  kamera: { ad: 'Kameralar', kat: ['Kapalı', 'Dört kanal, karlı', 'Bütün kanallar', 'Gece görüşü ve ısı'] },
  dinleme: { ad: 'Telsiz dinleme', kat: ['Kapalı', 'Zayıf alıcı', 'Güçlü alıcı'] },
  projektor: { ad: 'Projektörler', kat: ['Kapalı', 'Normal', 'Tam güç'] },
  hastane: { ad: 'Sahra hastanesi', kat: ['Yalnız ışık', 'Normal', 'Hızlı tedavi'] },
  siginak: { ad: 'Sığınak havalandırması', kat: ['Kapalı', 'Açık'] }
};
const YONLER = { '-124': 'BATI DIS GEDIK', '-58': 'BATI GEDIGI', 0: 'ANA GECIT', 58: 'DOGU GEDIGI', 124: 'DOGU DIS GEDIK' }, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const kaydir = (t, n) => [...t].map((c) => { const i = ABC.indexOf(c); return i < 0 ? c : ABC[(i + n + 260) % 26]; }).join('');

export class Karargah {
  constructor(cephe) {
    this.c = cephe; this.enerji = { kamera: 2, dinleme: 1, projektor: 1, hastane: 1, siginak: 1 }; this.yakit = 82; this.bidon = 3; this.malzeme = 6;
    this.tel = Object.fromEntries(KESIMLER.map((k) => [k.x, k.k.endsWith('2') ? 0 : 1])); this.isler = [];
    this.mermi = 12; this.dolum = 0; this.ucan = []; this.ruzgar = { yon: rastgele(0, 360), hiz: rastgele(1, 5) }; this.atislar = [];
    this._yeniYayin(); this.gunNo = 1; this.gunluk = [];
  }
  get alet() { return this.c.dunya.karargahAletleri; }
  get guc() { return Object.values(this.enerji).reduce((a, b) => a + b, 0); }
  /** Jeneratörün verebildiği en çok güç. */
  get kapasite() { return this.yakit <= 0 ? 0 : this.yakit < 18 ? 4 : 7; }
  /** Yakıt bittiyse ayar durur ama cihaz çalışmaz. */
  duzey(k) { return this.yakit > 0 ? this.enerji[k] : 0; }
  not(metin, tur = '') { this.gunluk.unshift({ metin, tur, saat: this.c.dunya.zaman?.saatMetni ?? '' }); if (this.gunluk.length > 24) this.gunluk.pop(); this.c.komutaMasasi?.yenile?.(); }

  /* ---------------- enerji ---------------- */
  enerjiVer(k, yon) { const n = this.enerji[k] + yon; if (n < 0 || n >= ENERJI[k].kat.length) return false; if (yon > 0 && this.guc >= this.kapasite) { this.not('Jeneratör daha fazlasını kaldırmıyor. Önce başka yerden kıs.', 'kotu'); return false; } this.enerji[k] = n; return true; }
  yakitDok() { if (this.bidon <= 0) return false; this.bidon--; this.yakit = Math.min(100, this.yakit + 34); this.not('Bidon jeneratöre boşaltıldı.'); return true; }
  ikmalAl(tur) { const F = { bidon: 350, mermi: 900, malzeme: 500 }, ad = { bidon: 'İki bidon mazot', mermi: 'Altı havan mermisi', malzeme: 'Dört top jiletli tel' }; if (!oyun.paraHarca(F[tur])) { this.not('İkmal için paran yetmiyor.', 'kotu'); return false; } if (tur === 'bidon') this.bidon += 2; if (tur === 'mermi') this.mermi += 6; if (tur === 'malzeme') this.malzeme += 4; this.not(`${ad[tur]} teslim alındı.`, 'iyi'); return true; }

  /* ---------------- tahkimat ---------------- */
  telCek(x) {
    if (this.tel[x] > 2.01) return this.not('Bu gedikteki tel zaten üç kat.', 'kotu'); if (this.malzeme < 1) return this.not('Jiletli tel kalmadı, ikmal iste.', 'kotu'); if (this.isler.some((i) => i.x === x)) return;
    const a = this.c.birlik.askerler.filter((a) => a.sahadaMi && !a.hedefDusman && !a.isi).sort((p, q) => Math.abs(p.konum.x - x) - Math.abs(q.konum.x - x))[0]; if (!a) return this.not('Tel çekecek boşta asker yok.', 'kotu');
    const n = new THREE.Vector3(x + rastgele(-2, 2), 0, 1.5); n.y = this.c.dunya.yukseklik(n.x, n.z); this.c.birlik.emirVer(a, 'konumlan', n, Math.PI); a.isi = 'tel'; this.malzeme--; this.isler.push({ x, asker: a, kalan: 24, yer: n }); this.not(`${a.ad} tel çekmeye gidiyor: ${KESIMLER.find((k) => k.x === x).ad}.`);
  }
  _isler(dt) {
    for (const i of [...this.isler]) {
      const a = i.asker, bitir = (tamam) => { this.isler.splice(this.isler.indexOf(i), 1); a.isi = null; if (a.durumKodu === 'gorevde') this.c.birlik.emriKaldir(a); if (tamam) { this.tel[i.x] = Math.min(3, Math.floor(this.tel[i.x] + 1.001)); this.alet.telAyarla(i.x, this.tel[i.x]); this.not(`Tel çekildi: ${KESIMLER.find((k) => k.x === i.x).ad}, ${Math.ceil(this.tel[i.x])}. kat.`, 'iyi'); } else { this.malzeme++; this.not('Tel çekme işi yarıda kaldı.', 'kotu'); } };
      if (!a.canli || a.durumKodu !== 'gorevde') { bitir(false); continue; } if (a.konum.distanceTo(i.yer) < 3.5 && !a.hedefDusman) i.kalan -= dt; i.sure = (i.sure ?? 0) + dt; if (i.kalan <= 0) bitir(true); else if (i.sure > 150) bitir(false);
    }
  }
  _telEtkisi() { for (const d of this.c.dalgalar.aktifDusmanlar) { const z = d.konum.z; if (z > -0.6 || z < -6.4) continue; for (const t of this.alet.telHatlari) { const n = this.tel[t.x]; if (n <= 0 || Math.abs(d.konum.x - t.x) > t.genislik / 2 + 0.6 || z < -3.8 - (Math.ceil(n) - 1) * 1.05) continue; d._yavas = 0.25; if (!d._telGecti) { d._telGecti = true; this.tel[t.x] = Math.max(0, n - 0.11); this.alet.telAyarla(t.x, this.tel[t.x]); } } } }

  /* ---------------- havan ---------------- */
  /** İki nokta arası istikamet: 0 = kuzey, saat yönünde. */
  istikamet(a, b) { return ((Math.atan2(b.x - a.x, -(b.z - a.z)) / D2R) + 360) % 360; }
  menzil(hak, yuk) { return HAKLAR[hak].v ** 2 * Math.sin(2 * yuk * D2R) / G; }
  ucusSuresi(hak, yuk) { return 2 * HAKLAR[hak].v * Math.sin(yuk * D2R) / G * 1.25; }
  /** Rüzgârın bu atışı ne kadar sürükleyeceği (m, dünya ekseni). */
  suruklenme(sure) { const a = this.ruzgar.yon * D2R, m = this.ruzgar.hiz * sure * 0.16; return { x: Math.sin(a) * m, z: -Math.cos(a) * m }; }
  /** ZOR: elle verilen değerlerle atış. */
  atis(istikamet, hak, yukselis, dagilim = 1.6) {
    if (this.dolum > 0 || this.mermi <= 0) return false; const m = this.menzil(hak, yukselis), t = this.ucusSuresi(hak, yukselis), h = this.alet.havan.konum, s = this.suruklenme(t), a = istikamet * D2R, r = Math.random() * 6.283, d = Math.sqrt(Math.random()) * dagilim;
    const hedef = new THREE.Vector3(h.x + Math.sin(a) * m + s.x + Math.cos(r) * d, 0, h.z - Math.cos(a) * m + s.z + Math.sin(r) * d); hedef.y = this.c.dunya.yukseklik(hedef.x, hedef.z);
    this.mermi--; this.dolum = 7; this.alet.namluYon(a, yukselis); this.ucan.push({ hedef, kalan: t, sure: t }); ses.patlama?.(h, 0.35); this._duman(h); return hedef;
  }
  /** KOLAY: hazır plan. Mürettebat kendisi nişan alır, dağılım geniştir. */
  planliAtis(x, z) { const h = this.alet.havan.konum, u = Math.hypot(x - h.x, z - h.z); for (let hak = 0; hak < 3; hak++) { const s = u * G / HAKLAR[hak].v ** 2; if (s > 0.98) continue; return this.atis(this.istikamet(h, { x, z }), hak, 90 - Math.asin(s) / D2R / 2, 8.5); } this.not('Hedef havanın menzili dışında.', 'kotu'); return false; }
  _duman(k) { for (let i = 0; i < 9; i++) this.c.balistik.parcacikEkle({ konum: k.clone().setY(k.y + 1.3), hiz: new THREE.Vector3(rastgele(-1, 1), rastgele(1, 4), rastgele(-1, 1)), renk: new THREE.Color(0xb9b2a6), boyut: rastgele(0.3, 0.9), sure: rastgele(0.7, 1.6), yercekimi: -0.04, surukleme: 1.5 }); }
  _havan(dt) {
    const once = this.dolum; this.dolum = Math.max(0, this.dolum - dt); if (once > 0 && !this.dolum) this.c.komutaMasasi?.yenile?.();
    for (const m of [...this.ucan]) { m.kalan -= dt; if (m.kalan > 0) continue; this.ucan.splice(this.ucan.indexOf(m), 1); const n = m.hedef, R = 9.5, c = this.c;
      c.havaDestegi._patlamaEfekti(n, R); c._patlama(n, R); const v = c.dalgalar.alanHasari(n, R, 210, {}), oldu = v.filter((q) => q.sonuc?.oldurdu); for (const q of oldu) c._dusmanOldu?.(q.dusman, 'havan', false);
      let dost = 0; for (const a of c.birlik.askerler) if (a.canli && a.durumKodu === 'gorevde') { const u = a.konum.distanceTo(n); if (u < R * 0.8) { dost++; a._vuran(130 * (1 - u / R), n, 'patlama'); } }
      for (const k of this.alet.kameralar) if (k.konum.distanceTo(n) < 5) this._kameraBoz(k, 7); const om = c.oyuncu.konum.distanceTo(n); if (om < 60) c.oyuncu.sarsintiEkle(kistir(1.3 - om / 60, 0.1, 1)); if (om < R) c.oyuncu.hasarAl(120 * (1 - om / R), n.clone(), 'patlama');
      this.atislar.unshift({ x: n.x, z: n.z, vuran: v.length, olen: oldu.length }); this.atislar.length = Math.min(6, this.atislar.length); this.not(`Düştü: ${c.harita?._izgaraReferansi(n.x, n.z) ?? ''}. ${oldu.length ? oldu.length + ' düşman etkisiz.' : v.length ? v.length + ' düşman yaralı.' : 'İsabet yok, düzelt.'}${dost ? ' DİKKAT: Kendi askerimizin yanına düştü!' : ''}`, dost ? 'kotu' : oldu.length ? 'iyi' : ''); }
  }

  /* ---------------- kamera arızası ---------------- */
  /** Çelik muhafazalı: tek mermiyle susmaz, darbe biriktirir. */
  _kameraBoz(k, guc = 1) { if (k.saglam <= 0) return; k.darbe = (k.darbe ?? 0) + guc; if (k.darbe < 14) return; k.darbe = 0; k.saglam = 0; this.not(`${k.ad} kamerasından görüntü kesildi.`, 'kotu'); this.c.hud?.bildirim('KAMERA SUSTU', k.ad, 'uyari', 3000, 'kamera'); }
  kameraOnar(k) { if (k.saglam > 0 || k.onarim) return; if (this.malzeme < 1) return this.not('Onarım için malzeme yok.', 'kotu'); this.malzeme--; k.onarim = 18; this.not(`${k.ad} kamerasına bakılıyor.`); }

  /* ---------------- telsiz dinleme ---------------- */
  _yeniYayin() { this.yayin = { frekans: Math.round(rastgele(138, 172) * 20) / 20, kilit: 0, kayma: rastgeleTam(3, 22), cozuldu: false, deneme: 0, metin: '', dalga: -1 }; }
  _yayinMetni() { const p = this.c.dalgalar.plan, b = p?.baskin; if (!b) return ''; const n = this.c.dalgalar.dalgaToplam ?? p.adet; return `ASIL KUVVET ${YONLER[b.asil]} OYALAMA ${YONLER[b.oyalama]} MEVCUT ${n}`; }
  /** Sinyal gücü 0..1 (seçili frekansta). */
  sinyal(f) { const g = this.duzey('dinleme'); if (!g) return 0; const u = Math.abs(f - this.yayin.frekans), en = g > 1 ? 1.5 : 0.8; return u > en ? 0 : (1 - u / en) ** 1.6 * (g > 1 ? 1 : 0.8); }
  sifreli(kay = 0) { const y = this.yayin; return kaydir(kaydir(y.metin, y.kayma), -kay); }
  coz(kay) {
    const y = this.yayin; if (y.kilit < 1 || y.cozuldu) return false; y.deneme++; if (kay !== y.kayma) { this.not('Anahtar tutmadı, metin anlamsız.', 'kotu'); return false; }
    y.cozuldu = true; const b = this.c.dalgalar.plan?.baskin; if (b) { this.c.birlik.akil.oncelik = b.asil; const k = KESIMLER.find((q) => q.x === b.asil); this.not(`Şifre çözüldü. Asıl kuvvet: ${k.ad}. Birlik şimdiden oraya kayıyor.`, 'iyi'); this.istihbarat = { asil: k.ad, oyalama: KESIMLER.find((q) => q.x === b.oyalama).ad, sayi: this.c.dalgalar.dalgaToplam }; oyun.paraEkle?.(400, 'istihbarat'); this.c.hud?.bildirim('İSTİHBARAT', `Asıl yüklenme: ${k.ad}`, 'basari', 5000, 'ist'); } return true;
  }

  /* ---------------- kadro ---------------- */
  kesimVer(a, k) { a.kesim = k; if (k && a.emir) this.c.birlik.emriKaldir(a); this.c.birlik.akil.sayac = 0; }
  dengele() { const L = this.c.birlik.askerler.filter((a) => a.sahadaMi && !a.dinleniyor && !a.isi), S = ['orta', 'dogu', 'bati', 'orta', 'dogu', 'bati', 'bati2', 'dogu2']; L.sort((a, b) => (b.turAnahtari === 'makineli') - (a.turAnahtari === 'makineli')).forEach((a, i) => this.kesimVer(a, S[i % S.length])); this.not('Birlik kesimlere eşit dağıtıldı.', 'iyi'); }
  serbestBirak() { for (const a of this.c.birlik.askerler) a.kesim = null; this.not('Kesimler kaldırıldı. Birlik tehdide göre kendi kayacak.'); }
  dinlendir(a, ver = !a.dinleniyor) { if (ver) { const k = this.c.dunya.yapilar.siginakKapilari?.[1]?.dunyaKonum ?? a.konum, n = new THREE.Vector3(k.x + rastgele(-4, 4), 0, k.z + 7 + rastgele(0, 3)); n.y = this.c.dunya.yukseklik(n.x, n.z); a.kesim = null; this.c.birlik.emirVer(a, 'siginak', n); a.dinleniyor = true; } else { a.dinleniyor = false; this.c.birlik.emriKaldir(a); } }
  egit(a) { if (a.yetenek >= 1.35) return this.not(`${a.ad} öğrenecek bir şey bırakmadı.`); if (!oyun.paraHarca(600)) return this.not('Eğitim atışı için 600 ₺ gerekiyor.', 'kotu'); a.yetenek = Math.min(1.35, (a.yetenek ?? 1) + 0.07); a.yorgunluk = Math.min(1, (a.yorgunluk ?? 0) + 0.12); this.not(`${a.ad} atış eğitimi yaptı.`, 'iyi'); }
  takviyeIste() { const b = this.c.birlik, a = b.adaylar.find((q) => q.gorev === 'aday'); if (!a) return this.not('Kışlada hazır asker yok. Biraz bekle.', 'kotu'); if (b.askerler.filter((q) => q.durumKodu !== 'sehit').length >= 30) return this.not('Hattın mevcudu dolu (30).', 'kotu'); b.orduyaKat(a); this.not(`${a.ad} kışladan hatta koşuyor.`, 'iyi'); }

  /* ------------------------------------------------------------ */
  guncelle(dt) {
    const c = this.c, z = c.dunya.zaman; if (!this.alet?.kameralar) return;
    if (this.yakit > 0) { const once = this.yakit; this.yakit = Math.max(0, this.yakit - dt * 0.006 * (0.5 + this.guc)); if (once > 18 && this.yakit <= 18) this.not('Jeneratörün yakıtı azaldı. Güç yarıya düştü.', 'kotu'); if (!this.yakit) { this.not('Jeneratör durdu.', 'kotu'); c.hud?.bildirim('SIĞINAKTA ELEKTRİK KESİLDİ', 'Jeneratöre yakıt lazım', 'uyari', 4200, 'enerji'); } }
    c.dunya.projektorGucu = [0, 1, 1.9][this.duzey('projektor')];
    this._isler(dt); this._telEtkisi(); this._havan(dt);
    this.ruzgar.yon = (this.ruzgar.yon + Math.sin(c.zaman * 0.03) * dt * 0.5 + 360) % 360; this.ruzgar.hiz = kistir(this.ruzgar.hiz + Math.sin(c.zaman * 0.071) * dt * 0.02, 0.4, 7);
    for (const k of this.alet.kameralar) if (k.onarim) { k.onarim -= dt; if (k.onarim <= 0) { k.onarim = 0; k.saglam = 1; this.not(`${k.ad} kamerası yeniden çalışıyor.`, 'iyi'); } }
    this._yavasSayac = (this._yavasSayac ?? 0) - dt; if (this._yavasSayac > 0) return; const D = 1 - this._yavasSayac; this._yavasSayac = 1;
    /* düşman kamerayı görürse sıkar */
    for (const d of c.dalgalar.aktifDusmanlar) for (const k of this.alet.kameralar) if (k.saglam > 0 && !d.nobet && Math.hypot(k.konum.x - d.konum.x, k.konum.z - d.konum.z) < 12 && Math.random() < 0.005) this._kameraBoz(k);
    const hiz = [0.5, 1, 2][this.duzey('hastane')] ?? 1, gece = z?.karanlikMi ? 1.7 : 1;
    for (const a of c.birlik.askerler) { if (a.durumKodu === 'tedavide') a.tedaviKalan -= (hiz - 1) * D; if (a.durumKodu !== 'gorevde') continue; a.yorgunluk = kistir((a.yorgunluk ?? 0) + (a.dinleniyor ? -0.011 * (this.duzey('siginak') ? 1 : 0.5) : a.hedefDusman ? 0.0016 : 0.00055 * gece) * D, 0, 1); if (a.dinleniyor && a.yorgunluk <= 0.01) { this.dinlendir(a, false); this.not(`${a.ad} dinlendi, hatta dönüyor.`); } }
    /* her baskının kendi yayını vardır */
    const dl = c.dalgalar; if (dl.plan && this.yayin.dalga !== dl.dalga) { this._yeniYayin(); this.yayin.dalga = dl.dalga; this.yayin.metin = this._yayinMetni(); this.istihbarat = null; c.birlik.akil.oncelik = null; }
    if ((c.takvim?.gun ?? 1) !== this.gunNo) { this.gunNo = c.takvim.gun; this.mermi = Math.min(24, this.mermi + 6); this.bidon = Math.min(6, this.bidon + 2); this.malzeme = Math.min(12, this.malzeme + 2); this.not(`${c.takvim.gunAdi.toLocaleLowerCase('tr-TR').replace(/^./, (h) => h.toLocaleUpperCase('tr-TR'))} ikmali geldi: mermi, mazot, tel.`); }
  }

  durumuVer() { return { e: this.enerji, y: Math.round(this.yakit), b: this.bidon, m: this.malzeme, t: this.tel, h: this.mermi, g: this.gunNo, k: this.alet?.kameralar?.map((k) => k.saglam) }; }
  durumuYukle(k) { if (!k) return; Object.assign(this.enerji, k.e); this.yakit = k.y ?? this.yakit; this.bidon = k.b ?? this.bidon; this.malzeme = k.m ?? this.malzeme; Object.assign(this.tel, k.t); this.mermi = k.h ?? this.mermi; this.gunNo = k.g ?? 1; (k.k ?? []).forEach((s, i) => { if (this.alet.kameralar[i]) this.alet.kameralar[i].saglam = s; }); this.sahayaIsle(); }
  /** Tel katlarını ve benzerini dünyaya yansıtır. */
  sahayaIsle() { for (const x in this.tel) this.alet?.telAyarla(+x, this.tel[x]); }
}
