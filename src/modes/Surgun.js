/* ============================================================
   Surgun.js — ESİRLİK, KULÜBE, DÜŞEN ÜLKE

   Düşman toprağında yanında kimse yokken düşersen ölmezsin:
     esir     gözünü hücrede açarsın. Üstünde bir paket sigaradan
              başka şey yoktur. O ülkenin komutanı gelir, konuşur,
              sen uyursun; kaç gece süreceği belli değildir
     kulübe   bir sabah çöldeki kulübede uyanırsın. Telefonda bir
              mesaj: içerideki adamın seni nasıl çıkardığı yazar
     ülke     itibarın yüksekse asker dayanmıştır, general bekler.
              düşükse içerideki ajanlar başa geçmiştir

   Ülke ajanların elindeyken askerin çoğu seni görünce yakalamak
   zorundadır; yakalanırsan başa geçenle yüzleşir, yine kulübeye
   sürülürsün. Kalan vatanseverleri telefonla bulur, kâğıt haritayla
   yönetirsin. Karargâhı temizleyip masadaki telsizle tableti alınca
   yönetim yeniden senindir, eldivenlerin de.

   Telsiz, tablet ve eldiven birlikte gider, birlikte gelir (cihaz).
   ============================================================ */
import * as THREE from 'three';
import { $, el, kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';
import { elCiplak } from '../weapons/El.js';
import { yatakBul } from '../world/Esya.js';
import { Sehirli } from '../entities/Civilian.js';
import { BASKAN } from './Benlik.js';
import { mahkumKisi } from '../diyalog/Volkarya.js';
import { DUZEN } from '../diyalog/AjanSozleri.js';
import { avatarUret } from '../diyalog/Avatar.js';
import { HUCRE, KACIS, KULUBE_NOT, TEL_NOT, generalDustu, generalDayandi, generalTekrar, HAIN, yoldasTel, YOLDAS_BULUSMA, ZORUNLU, SAF_DEGISTIR } from '../diyalog/Esaret.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GENERAL_NO = '05321907', PI = Math.PI;
/** Vatanseverlerin saklandığı yerler: [x, z, tarif] */
const SAKLI = [[-1014, -222, 'Kaçak yolun başındaki kayalıktayım, geçidin hemen batısında'], [-930, -158, 'Uzun yolun kıyısında, çölden sonra ilk düzlükteyim'], [-640, -164, 'Uzun yolun ortasında, yolun güneyindeki çukurdayım'], [-340, -136, 'Sınırın dibindeyim, yolun kuzeyinde, çalıların orada'], [-262, -120, 'Batı kanadında, eski mevzinin arkasındayım'], [-246, 190, 'Bizim tarafta, batıdaki tepenin eteğindeyim'], [-1052, 222, 'Akçakavak köyünün girişindeyim, duvarın dibinde'], [-1092, -700, 'Çölde, kulübenin kuzeyindeki sırtın altındayım']];

export class Surgun {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.sifirla(true); }
  sifirla(ilk = false) {
    if (!ilk) { this._sehirliSil(); this._eskiKilik(); for (const a of this.c.birlik?.askerler ?? []) { a._zorla = a._kovala = false; a._karar = null; } if (this.rejim) this._generalGeri(); } this.hal = null; this.esir = null; this.cihaz = true; this.rejim = null; this.yoldaslar = []; this.sandik = null; this.mesajlar = []; this.rehber = []; this.aramalar = []; this.cekim = 4; this.pil = 0.86; this.calip = false; this.gKonustu = false; this.kulubeBilinir = false; this.catisma = null; this.hainler = []; this.temiz = false; this.yk = 0; this.t = 0; this.duzenS = 60; this.pikap = null; this.mesgul = false; this._son = {}; this._uygula();
  }
  /** Telsiz ve tablet yok mu? (tuşlu telefon ve kâğıt harita devrede) */
  get tuslu() { return !this.cihaz; }
  _uygula() { elCiplak(this.tuslu); document.body.classList.toggle('surgunde', this.tuslu); if (BASKAN.gor.eldivensiz !== this.tuslu) { BASKAN.gor.eldivensiz = this.tuslu; const c = this.c; c.disGorunum?._yenile?.(); c.benlik?.birak?.(); if (c.hareket?.k) c.hareket._kim = null; } }
  get kulube() { return this.D.surgunYeri; }
  mesaj(kim, metin) { this.mesajlar.unshift({ kim, metin, okundu: false }); this.mesajlar.length = Math.min(14, this.mesajlar.length); this.c.tusluTel?.mesajGeldi(); this.c.hud.altyazi(`Telefon titredi: ${kim}`, 2600); }
  _itibar() { return this.c.itibar?.v ?? 50; }

  /* ============================================================
     Düşünce
     ============================================================ */
  /** Oyuncu vuruldu. @returns {boolean} bu sistem üstlendi mi */
  dustu() {
    const c = this.c, o = c.oyuncu, p = o.konum; if (c.modAdi !== 'cephe' || c.online?.acik || c.dalgalarAcik === false || c.egitim?.etkin || this.mesgul) return false; const s = o.sonVuran?.tur, volk = p.z < -600 && p.x > -320, kas = p.x < -985 && p.z < -90;
    if (['nukleer', 'radyasyon'].includes(s)) { if (!this.tuslu) return false; this._kulubede('yara'); return true; } const yakin = (c.birlik?.askerler ?? []).some((a) => a.canli && a.durumKodu === 'gorevde' && !a._zorla && a.konum.distanceTo(p) < 55);
    if (this.rejim && p.z > -170 && p.x > -330) { this._yakalandi(); return true; } if (!yakin && ((volk && !c.devlet.yonetimde && !c.maresal.fetih) || (kas && !c.kasraq.fetih && !c.kasraq.dost))) { this._esirDus(volk ? 'volk' : 'kas'); return true; } if (this.tuslu) { this._kulubede('yara'); return true; } return false;
  }
  _arac() { const c = this.c; if (c.siha.a) c.siha.birak('zorla'); c.siha.menuKapat(true); if (c.pilot.binili) { c.pilot._kaza(c.pilot.binili); c.pilot._parasutBit(); } if (c.filo.binili) c.filo.in(true); c.agir.in(true); c._havaRadyoKomutunuBitir(); c.telsiz.kapat?.(); c.tablet?.kapat?.(); c.harita.buyukKapat?.(); c.kagitHarita?.kapat(); c.tusluTel?.kapat(); c.makam.kapat?.(); c.canta.kapat?.(); c.hizliSecim.acik && c.hizliSecim.kapat(true); c._telsizEldeAyarla(false); }
  /** Ekran kararır, iş görülür, göz yeniden açılır. */
  async _karart(is, { once = 1500, kal = 1600, yazi = '' } = {}) {
    const c = this.c, o = c.oyuncu, B = c.bilinc, id = ++B._sayi; this.mesgul = true; o.dokunulmaz = true; if (c.diyalog.aktif) { c.diyalog.atla?.(); c.diyalog.kapat?.(); } c.girdi.sustur = true; c.hud.goster(false); c.tecizhat.aktif?.kaldir(); c.motor.silahGoster = false; c.uyuyor = true; B.kapak(1, once / 1000); ses.boguk?.(0.6, 0.6); await B._ara(once + 250); if (!B._temiz(id)) { this.mesgul = false; return false; } if (yazi) B._soz(yazi); await B._ara(kal * 0.4); await is?.(); await B._ara(kal * 0.6); B._soz(''); return B._temiz(id) ? id : false;
  }
  _ac(id) { const c = this.c, o = c.oyuncu, B = c.bilinc; if (!B._temiz(id)) return; o.olu = false; o.cokme = null; o.dokunulmaz = false; c.girdi.sustur = false; c.uyuyor = false; c.bitti = false; B.baygin(0); B.kapak(0, 1.1); ses.boguk?.(0, 1.4); c.tecizhat.yenidenKus(); c.motor.silahGoster = true; c.hud.goster(true); this.mesgul = false; if (oyun.durum === DURUM.OYUN) c.girdi.kilitle(); }
  _yatir(yer) { const o = this.c.oyuncu; o.olu = false; o.cokme = null; o.can = Math.max(o.can, 38); o.konum.copy(yer); o.hiz.set(0, 0, 0); const y = yatakBul(yer); if (y) o.yatagaYat(y, true); }

  /* ---------------- eşya ---------------- */
  _esyaAl(sakla) {
    const T = this.c.tecizhat, S = {}; for (const [no, s] of T.yuvalar) if (!s.alet) S[no] = { anahtar: s.anahtar, sarjordaki: s.sarjordaki, yedek: s.yedek }; if (sakla) { const e = this.sandik; this.sandik = { S, canta: [...T.cantaVerisi(), ...(e ? [...Object.values(e.S).map((k) => ({ tur: 'silah', ...k })), ...e.canta] : [])] }; } for (const no of [...T.yuvalar.keys()]) { T.yuvalar.get(no).kaldir?.(); T.yuvalar.get(no).yikim(); T.yuvalar.delete(no); } T.canta = []; T._bosEl(); T.ver('sigara', { adet: 20 }); this.cihaz = false; this._uygula(); this.c.koruyucu?.sifirla?.();
  }
  /** Kulübede bulunanlar: KS-47, mermi, bıçak, dürbün, ölçer, sigara. */
  _kulubeEsya() { const T = this.c.tecizhat; T.ver('kas47'); const k = T.nerede('kas47'), s = k?.no ? T.yuvalar.get(k.no) : T.canta[k?.i]; if (s) { s.sarjordaki = 30; s.yedek = 210; } for (const a of ['bicak', 'durbun', 'olcer']) if (!T.nerede(a)) T.ver(a); if (T.canta.filter((q) => q.anahtar === 'sigara').length < 2) T.ver('sigara', { adet: 40 }); }
  sandikAc() {
    const S = this.sandik, T = this.c.tecizhat, c = this.c; if (!S) { c.hud.altyazi('Sandık boş. Dibinde bir avuç kum var.', 2200); ses.arayuz('hata'); return; } this.sandik = null; ses.kapi?.('ahsap', true, this.kulube.sandikYer); let n = 0; for (const k of [...Object.values(S.S), ...S.canta]) { if (!k?.anahtar) continue; n++; const v = T.nerede(k.anahtar); if (k.tur === 'esya') { T.ver(k.anahtar, { adet: k.adet ?? 1 }); continue; } if (v && k.anahtar !== 'sigara') { const s = v.no ? T.yuvalar.get(v.no) : T.canta[v.i]; if (Number.isFinite(k.yedek)) s.yedek = (s.yedek ?? 0) + k.yedek; continue; } T.canta.push({ tur: 'silah', anahtar: k.anahtar, sarjordaki: k.sarjordaki, yedek: k.yedek ?? 0 }); } c.hud.bildirim('EŞYALARIN', `${n} parça çantanda. I ile kuşan.`, 'basari', 5000, 'sandik'); c._oturumKaydet?.();
  }

  /* ============================================================
     Esirlik
     ============================================================ */
  async _esirDus(u) {
    const c = this.c; this._arac(); c.bitti = true; const id = await this._karart(() => { this.hal = 'esir'; this.esir = { u, gece: 0, kalan: 2 + Math.floor(Math.random() * 3), L: [...HUCRE[u]].sort(() => Math.random() - 0.5).map((q) => q.k), sira: 'konus', rutbe: this._itibar() }; this._esyaAl(true); this._hucreye(); c._sonHal = null; }, { once: 2200, kal: 3600, yazi: rastgeleSec(['Birileri kollarımdan çekiyor…', 'Bir kamyonun kasası. Ayak sesleri. Yabancı bir dil.', 'Yaşıyor mu diye sordular. Keşke anlamasaydım.']) }); if (!id) return; this._ac(id); await c.bilinc.uyan(c.bilinc._sayi, null, { agir: true }); c.hud.bildirim('ESİRSİN', u === 'volk' ? 'Drenova, askerî cezaevi' : 'Rimal, ordugâh hapishanesi', 'tehlike', 6500, 'esir'); this.esir.bek = 5; c._oturumKaydet?.();
  }
  _hucreye() { const H = this.D.hucreler[this.esir.u]; this._yatir(H.yatak); this.c.dalgalar.duraklatildi = false; }
  _sehirliSil() { const s = this.komutanN; if (!s) return; this.komutanN = null; this.D.kok.remove(s.kok); s.kok.removeFromParent?.(); }
  _komutanGetir() {
    const u = this.esir.u, c = this.c, H = this.D.hucreler[u], kisi = u === 'volk' ? mahkumKisi(c.devlet.maresalAd) : { k: 'kasgen', ad: c.kasraq.ad.toLocaleUpperCase('tr-TR'), perde: 0.62, tur: 'isci', gor: { asker: 'duz', ust: '#6b6040', alt: '#5a5136', biyik: true, sakal: true, bere: '#6d1a1a', gozluk: true } }; if (!this.komutanN) { const s = this.komutanN = new Sehirli('isci', this.D, { kisi }); s.dogur(H.komutan.clone()); s.konum.copy(H.komutan); s.kisiVeri = kisi; s._svg = avatarUret(kisi.gor ?? {}, kisi.k); this.D.kok.add(s.kok); } const s = this.komutanN; s.yaw = s.hedefYaw = Math.atan2(c.oyuncu.konum.x - s.konum.x, c.oyuncu.konum.z - s.konum.z); ses.kapi?.('celik', true, H.komutan); return s;
  }
  async _hucreKonus() {
    const E = this.esir, c = this.c; E.sira = 'suruyor'; const s = this._komutanGetir(); await new Promise((r) => setTimeout(r, 1300)); if (this.esir !== E || !c.aktif) return; const k = E.L[E.gece % E.L.length], K = HUCRE[E.u].find((q) => q.k === k); await this._oyna(K.D, s, E.u === 'volk' ? 'Drenova, askerî cezaevi' : 'Rimal, ordugâh hapishanesi', E.u === 'volk' ? c.devlet.maresalAd : c.kasraq.ad); if (this.esir !== E) return; E.sira = 'uyku'; setTimeout(() => this.esir === E && this._sehirliSil(), 2600); c.hud.altyazi('Yatağa uzanıp uyuyabilirsin.', 4200);
  }
  /** Düğümlü konuşmayı yüz yüze oynatır. */
  async _oyna(D, npc, yer, ad) {
    const c = this.c, d = c.diyalog; if (d.aktif) return; c.girdi.kilidiBirak(); c._sohbetBasla(npc); d.ac({ yer, portre: 'yuz' }); try { let k = 'bas', n = 0; while (D[k] && n++ < 24) { const q = D[k]; let atla = false; for (const m of Array.isArray(q.m) ? q.m : [q.m]) { const ey = m.startsWith('('), r = await d.konus(ad, ey && m.endsWith(')') ? m.slice(1, -1) : m, { avatar: 'ozel:' + (npc?.kisiVeri?.k ?? 'hain'), svg: npc?._svg, eylem: ey && m.endsWith(')'), perde: npc?.kisiVeri?.perde ?? 0.9 }); if (r === 'atla') { atla = true; break; } } if (atla) break; if (q.s?.length) { const i = await d.cevapSor(q.s.map(([metin], deger) => ({ metin, deger }))), s = q.s[i] ?? q.s[0]; if (s[2]) this._etki(s[2]); k = s[1]; } else k = q.son; } } catch (e) { console.warn('Konuşma yarıda kaldı', e); } d.kapat?.(); c._sohbetBitir(npc); if (c.aktif && !c.bitti && oyun.durum === DURUM.OYUN) c.girdi.kilitle();
  }
  _etki(e) { const c = this.c; if (e.kas) c.kasraq.degis(e.kas); const { kas, ...x } = e; if (Object.keys(x).length) c.devlet.etki(x); void kas; }
  /** Hücredeki yatak. */
  async esirUyu() {
    const E = this.esir, c = this.c; if (!E || this.mesgul) return; if (E.sira !== 'uyku') { c.hud.altyazi(E.sira === 'suruyor' ? 'Şimdi olmaz.' : 'Uyku tutmuyor. Koridorda ayak sesleri var.', 2200); return; } E.gece++; E.kalan--; const son = E.kalan <= 0; if (son) { this._kulubede('kacis'); return; }
    const y = yatakBul(c.oyuncu.konum); if (y) c.oyuncu.yatagaYat(y); const id = await this._karart(() => { this.D.zaman.uyu(rastgele(15, 22)); c.oyuncu.canVer(20); this._yatir(this.D.hucreler[E.u].yatak); }, { once: 2600, kal: 2600, yazi: rastgeleSec([`${E.gece}. gece.`, 'Duvara bir çizik daha.', 'Rüyamda hattaydım. Kimse bana bakmıyordu.', 'Uzakta bir kamyon. Uzaklaşıyor.']) }); if (!id) return; this._ac(id); await c.bilinc.uyan(c.bilinc._sayi, null, { agir: false }); E.sira = 'konus'; E.bek = rastgele(4, 9); c._oturumKaydet?.();
  }

  /* ============================================================
     Kulübe
     ============================================================ */
  /** neden: 'kacis' esirlikten, 'surgun' yakalanınca, 'yara' yolda düşünce */
  async _kulubede(neden) {
    const c = this.c; this._arac(); const E = this.esir; if (neden === 'yara') c.bitti = true; const id = await this._karart(() => {
      this._sehirliSil(); if (neden === 'surgun') this._esyaAl(false); if (neden === 'yara' && !this.tuslu) this._esyaAl(true); this.hal = 'surgun'; this.esir = null; this.cihaz = false; this._uygula(); this.kulubeBilinir = true; this._yatir(this.kulube.yatak); this._kulubeEsya(); this._pikapKoy(); this.D.zaman.uyu(rastgele(9, 17)); c.oyuncu.canVer(60); this.rehberEkle('General', GENERAL_NO);
      if (neden === 'kacis') this._ulkeNeOldu(E);
    }, { once: 2600, kal: 4200, yazi: neden === 'kacis' ? rastgeleSec(['Biri adımı fısıldadı. Sonra karanlık.', 'Soğuk bir el, yabancı bir palto. "Sessiz olun."', 'Tekerlek sesi. Yüzümde kum.']) : neden === 'surgun' ? 'Uzun bir yol. Gözlerim bağlı.' : 'Birileri beni taşıyor. Güneş yüzümde.' }); if (!id) return; this._ac(id); await c.bilinc.uyan(c.bilinc._sayi, null, { agir: true }); c.hud.bildirim('KULÜBE', neden === 'yara' ? 'Bir çoban seni yolda bulup getirmiş' : 'Kasraq çölü, kaçak yolun kıyısı', 'bilgi', 6000, 'kulube');
    if (neden === 'kacis') setTimeout(() => c.aktif && this._kacisMesaji(E), 4200); else if (neden === 'surgun' && !this.mesajlar.length) setTimeout(() => c.aktif && this.mesaj('Gizli numara', rastgeleSec(TEL_NOT)), 4200); setTimeout(() => c.aktif && this.tuslu && c.hud.bildirim('TUŞLU TELEFON', `${c.girdi.tusAdi?.('telsiz') ?? 'Telsiz tuşu'} ile eline al. H kâğıt haritayı açar.`, 'bilgi', 7000, 'tuslu'), 9000); c._oturumKaydet?.();
  }
  _kacisMesaji(E) { const L = KACIS[E.u], g = this._son[E.u]; let i; do i = Math.floor(Math.random() * L.length); while (i === g && L.length > 1); this._son[E.u] = i; this.mesaj('Gizli numara', `${L[i](rastgeleSec(KULUBE_NOT))}`); setTimeout(() => this.c.aktif && this.mesaj('Gizli numara', rastgeleSec(TEL_NOT)), 9000); }
  _pikapKoy() { const c = this.c, y = this.kulube.pikapYer, e = c.filo.liste.find((a) => a.surgunMu && !a.yok && a.canli) ?? c.filo.liste.find((a) => a.tip === 'pikapbos' && !a.yok && a.canli && Math.hypot(a.p.x - y.x, a.p.z - y.z) < 40); if (e) { e.surgunMu = true; this.pikap = e; } if (e && Math.hypot(e.p.x - y.x, e.p.z - y.z) < 30) return; try { const a = c.filo.ekle('pikapbos', { x: y.x, z: y.z, yaw: y.yaw, no: '07', renk: 0xb9a87e }); a.surgunMu = true; this.pikap = a; } catch (h) { console.warn('Pikap konamadı', h); } }
  rehberEkle(ad, no) { if (!this.rehber.some((q) => q.no === no)) this.rehber.push({ ad, no }); }

  /* ---------------- ülke ne oldu? ---------------- */
  _ulkeNeOldu(E) {
    const v = this._itibar(), A = this.c.ajanlar, p = kistir((56 - v) / 40 + A.guc * 0.03, 0, 1); if (this.rejim) return; if (Math.random() < p) { const l = A.liderSec(E.u); this.rejimKur({ lider: l, u: E.u, S: { tutum: Math.random() < 0.5 ? 'iyi' : 'kotu', an: 'Siz yokken karargâhı aldılar.' } }); } else { /* dayandılar: bedeli var */ const b = this.c.birlik; let n = Math.floor(rastgele(1, 4)); for (const a of b?.askerler ?? []) if (n > 0 && a.canli && a.durumKodu === 'gorevde' && !a._ajan) { a.hastaneyeYatir?.(b.bosYatak(), rastgele(60, 160)); n--; } }
  }
  /** Ajanlar karargâhı almaya kalktı. */
  darbe({ lider, u, S, yakin }) {
    const c = this.c; if (this.rejim || this.hal === 'esir') return; if (!yakin) { this.rejimKur({ lider, u, S }); c.hud.bildirim('KARARGÂH DÜŞTÜ', S.an, 'tehlike', 11000, 'darbe'); ses.siren?.(V(0, 6, 120)); setTimeout(() => c.aktif && this.rejim && c.hud.altyazi('Yabancı bir ses telsizde: "Eski başkanı gören yakalayacak. Emirdir."', 6000), 7000); return; }
    const K = c.komutan.konum; this.catisma = { lider, u, S, t: 0 }; this._lideriAyir(lider); this._hainDogur(K.clone(), 5, lider.ad); c.hud.bildirim('İHANET', 'Karargâhta silah sesi! Generali koru', 'tehlike', 8000, 'darbe'); c.hud.altyazi(`GENERAL: Başkanım! ${lider.ad} bizden değil! Yere yatın!`, 4600); c.elYaz = null;
  }
  _lideriAyir(a) { if (!a) return; a.canli = false; a.can = 0; a.durumKodu = 'sehit'; a._ceset = true; a.kok.visible = false; if (a.isimEtiketi) a.isimEtiketi.visible = false; const A = this.c.ajanlar; A.L = A.L.filter((q) => q !== a); }
  _hainDogur(m, n, ad) {
    const c = this.c, D = c.dalgalar; for (let i = 0; i <= n; i++) { const g = i / (n + 1) * PI * 2, y = this.D.yolAgi.acikYer(m.x + Math.cos(g) * (i ? rastgele(6, 15) : 3), m.z + Math.sin(g) * (i ? rastgele(6, 15) : 3), 12, true); if (!y) continue; const d = D.dogurTur(i ? 'hain' : 'hainBasi', y.clone(), { nobet: !this.catisma, gorus: 46 }); d.sizmaz = true; d.olay = true; d.hainMi = true; d.garnizon = m.clone(); if (!i) { d.adi = ad; this.basi = d; } this.hainler.push(d); }
  }

  /* ============================================================
     Düşen ülke
     ============================================================ */
  rejimKur({ lider, u, S }) {
    const c = this.c, d = c.dalgalar; this.catisma = null; this._lideriAyir(lider); this.rejim = { ad: lider?.ad ?? 'Binbaşı Kerem Öz', u, tutum: S.tutum ?? 'kotu', an: S.an, t: 0 }; this.hal = 'surgun'; this.temiz = false; this.gKonustu = false; this.calip = false; for (const a of c.birlik?.askerler ?? []) { a._zorla = !a._yoldas; a._karar = null; if (a._zorla && a.canli && a.durumKodu === 'gorevde') { a.hedefDusman = null; } } d.rejim = true; if (d.dalgaDurumu !== 'aktif') { d.dalgaDurumu = 'gunSonu'; d.dogacakKalan = 0; } this._generalGizle(); this.duzenS = rastgele(50, 110); c.ceza?.sifirla?.(); c.ictima?.bitir?.(); c._oturumKaydet?.();
    if (this.cihaz) { /* kaçak: telsiz elinde ama emrini dinleyen yok */ c.hud.altyazi('Telsizindeki kanallar birer birer sustu.', 4200); }
  }
  _generalGizle() { const K = this.c.komutan; if (!K || this._gEv) return; this.c.generalCagri?.sifirla(); this._gEv = (K.evi ?? K.konum).clone(); K.konum.set(this._gEv.x, -400, this._gEv.z); K.asker.konum.copy(K.konum); K.asker.kok.visible = false; }
  _generalGeri() { const K = this.c.komutan; if (!K || !this._gEv) return; K.konum.copy(this._gEv); K.asker.konum.copy(this._gEv); K.asker.kok.visible = true; K.yol = null; this._gEv = null; }
  get hq() { return this._gEv ?? this.c.komutan?.evi ?? this.c.komutan?.konum ?? V(0, 0, 100); }

  /* ---------------- telefon ---------------- */
  ara(no) {
    const c = this.c; if (no === GENERAL_NO) { if (this.gKonustu && this.rejim) { this.calip = true; return 'mesgul'; } if (this.rejim) { const Y = this._yoldasSec(); return generalDustu({ n: Y.length, lider: this.rejim.ad, tutum: this.rejim.tutum, numara: () => { for (const y of Y) { this.yoldaslar.push(y); this.rehberEkle(y.ad, y.no); } if (Y.length) this._yeniNo = Y.length; }, bitti: () => { this.gKonustu = true; } }); } if (!this.tuslu) return 'mesgul'; if (this.gKonustu) return { bas: { m: rastgeleSec(generalTekrar) } }; this.gKonustu = true; return generalDayandi(); }
    const y = this.yoldaslar.find((q) => q.no === no); if (y) { if (!y.a?.canli) return 'yok'; if (y.yaninda) return { bas: { m: 'Paşam, yanınızdayım. Kontörünüz bitmesin.' } }; return yoldasTel({ ad: y.ad, yer: y.tarif, is: () => { if (y.bilinir) return; y.bilinir = true; c.kagitHarita?.ciz(); } }); } return 'yok';
  }
  aramaBitti(no, ben) { if (no === GENERAL_NO && this.rejim) { if (!this.gKonustu && !this.yoldaslar.length) return; this.gKonustu = true; this.calip = true; if (this._yeniNo) { const n = this._yeniNo; this._yeniNo = 0; setTimeout(() => this.c.aktif && this.mesaj('General', `${this.yoldaslar.slice(-n).map((y) => `${y.ad}: ${y.no}`).join('\n')}\nHepsi rehberine kaydedildi. Vatan sağ olsun.`), 2600); this.c._oturumKaydet?.(); } } const y = this.yoldaslar.find((q) => q.no === no); if (y?.bilinir && !y._tg) { y._tg = true; this.c.hud.bildirim(y.ad.toLocaleUpperCase('tr-TR'), 'Yeri kâğıt haritana işaretlendi', 'basari', 4600, 'yoldas'); } void ben; }
  /** Generalin kefil olduğu askerler: itibara göre iki ile beş kişi. */
  _yoldasSec() {
    const B = (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.durumKodu === 'gorevde' && !a._ajan && !a._yoldas && !a.arac).sort((a, b) => (b.moral ?? 1) + (b.sicil?.oldurme ?? 0) * 0.02 - (a.moral ?? 1) - (a.sicil?.oldurme ?? 0) * 0.02), n = Math.min(B.length, Math.round(kistir(1.6 + this._itibar() / 24 + isaretliRastgele(0.7), 1, 5))), Y = [...SAKLI].sort(() => Math.random() - 0.5); return B.slice(0, n).map((a, i) => { const [x, z, tarif] = Y[i], p = this.D.yolAgi.acikYer(x, z, 16, true)?.clone() ?? V(x, 0, z); p.y = this.D.zemin(p.x, this.D.yukseklik(p.x, p.z) + 0.6, p.z); this._yoldasYap(a); a.konum.copy(p); a.kok.position.copy(p); this.c.birlik.emirVer(a, 'konumlan', p.clone(), rastgele(-3, 3)); const ad = a.ad.replace(/^(\S+\.\s+)+|^ER\s+/, '').toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (h) => h.toLocaleUpperCase('tr-TR')); return { a, ad, kisa: ad.split(' ')[0], no: '05' + String(30 + i * 7) + String(1000 + Math.floor(Math.random() * 8999)), p, tarif, bilinir: false, yaninda: false }; });
  }
  /** Sivil kılığı: kamuflaj pantolon ve asker botu kalır, belli olur. */
  _yoldasYap(a) { a._yoldas = true; a._zorla = a._kovala = false; if (!a._eskiG) a._eskiG = a.gorunum; const v = Math.floor(Math.random() * 6), g = { ...a._eskiG, kalip: 'sivil', baslik: ['yok', 'kasket', 'poşu', 'takke', 'yok', 'poşu'][v], ozellik: v % 2 ? 'atki' : '', desen: 'alt', renkler: { ...a._eskiG.renkler, ust: ['#6e5a3a', '#4f6a72', '#7a4a38', '#8a8272', '#3d4a5c', '#5c6a4a'][v], alt: '#4f5842', bot: '#15110d', bere: '#4a4438', sargi: '#8d7a56' } }; a.gorunum = g; a._lod = -1; }
  _eskiKilik() { for (const a of this.c.birlik?.askerler ?? []) if (a._eskiG) { a.gorunum = a._eskiG; a._eskiG = null; a._yoldas = false; a._lod = -1; } }
  /** Kâğıt haritadan emir. L: yoldaş kayıtları */
  emir(L, k, x = 0, z = 0) {
    const c = this.c, b = c.birlik; if (!L.length) return; L.forEach((y, i) => { if (!y.a?.canli) return; y.hedef = null; if (k === 'takip') b.emirVer(y.a, 'takip'); else if (k === 'dur') b.emirVer(y.a, 'konumlan', y.a.konum.clone(), y.a.yaw); else { const g = i * 2.4, r = i ? 1.6 + (i >> 2) : 0, p = this.D.yolAgi.acikYer(x + Math.cos(g) * r, z + Math.sin(g) * r, 14, true)?.clone() ?? V(x, 0, z); p.y = this.D.yukseklik(p.x, p.z); y.hedef = p; b.emirVer(y.a, 'konumlan', p, undefined); } }); const ad = L.length > 1 ? 'YOLDAŞLAR' : L[0].ad.toLocaleUpperCase('tr-TR'); c.hud.altyazi(`${ad}: ${k === 'takip' ? 'Arkanızdayız paşam.' : k === 'dur' ? 'Bekliyoruz paşam.' : rastgeleSec(['Yola çıktık paşam.', 'Emredersiniz paşam, oradayız.', 'Sizden önce varırız paşam.'])}`, 2400);
  }
  _yoldasKat(a, soz) { let y = this.yoldaslar.find((q) => q.a === a); if (!y) { const ad = a.ad.replace(/^(\S+\.\s+)+|^ER\s+/, '').toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (h) => h.toLocaleUpperCase('tr-TR')); y = { a, ad, kisa: ad.split(' ')[0], no: '', bilinir: true, yaninda: false }; this.yoldaslar.push(y); } a._yoldas = true; a._zorla = a._kovala = false; y.bilinir = y.yaninda = true; this.c.birlik.emirVer(a, 'takip'); this.c.hud.birlikSesi?.(a.ad, soz); this.c.hud.bildirim(y.ad.toLocaleUpperCase('tr-TR'), 'Yanında. H ile kâğıt haritadan yönet.', 'basari', 4600, 'yoldas'); this.c.kagitHarita?.ciz(); }

  /* ---------------- zorla peşine düşenler ---------------- */
  _kovalama(dt) {
    const c = this.c, o = c.oyuncu, p = o.konum; if (this.mesgul || o.olu) return; if ((this._kt = (this._kt ?? 0) - dt) > 0) return; this._kt = 0.35; const A = (c.birlik?.askerler ?? []).filter((a) => a._zorla && a.canli && a.durumKodu === 'gorevde' && !a.arac); let n = 0, tut = null; const arac = !!o.arac?.binili, menzil = (arac ? 30 : 42) * (o.egilmeOrani > 0.5 ? 0.6 : 1) * (this.D.zaman.saat > 20.5 || this.D.zaman.saat < 5.5 ? 0.65 : 1);
    for (const a of A.sort((x, y) => x.konum.distanceToSquared(p) - y.konum.distanceToSquared(p))) {
      const u = a.konum.distanceTo(p); if (u > menzil * (a._kovala ? 1.5 : 1)) { if (a._kovala && (a._kyb = (a._kyb ?? 0) + 0.35) > 5) { a._kovala = false; a._kyb = 0; c.birlik.emriKaldir(a); } continue; } if (n >= 4) break; const on = (Math.sin(a.yaw) * (p.x - a.konum.x) + Math.cos(a.yaw) * (p.z - a.konum.z)) / (u || 1); if (!a._kovala && (u > 7 && on < 0.1 || !this.D.gorusAcikMi(V(a.konum.x, a.konum.y + 1.5, a.konum.z), V(p.x, p.y + 1.2, p.z)))) continue; a._kyb = 0;
      if (!a._karar) { a._karar = Math.random() < kistir(this._itibar() / 260, 0.03, 0.3) ? 'vatan' : 'zorla'; if (a._karar === 'vatan') { this._yoldasKat(a, rastgeleSec(SAF_DEGISTIR)); continue; } if ((this._zs ?? 0) < c.zaman) { this._zs = c.zaman + 9; c.hud.birlikSesi?.(a.ad, rastgeleSec(ZORUNLU)); } } n++; a._kovala = true; if (!a._kh || a._kh.distanceTo(p) > 1.2) { a._kh = V(p.x, p.y, p.z); c.birlik.emirVer(a, 'konumlan', a._kh, undefined); } if (u < 1.9 && !arac) tut = a;
    }
    if (tut) { this.yk += 0.35; if (this.yk < 0.5) c.hud.altyazi(`${tut.ad}: Ellerinizi göreyim paşam. Affedin.`, 1800); if (this.yk > 1.5) this._yakalandi(); } else this.yk = Math.max(0, this.yk - 0.35);
  }
  async _yakalandi() {
    const c = this.c; if (this.mesgul) return; this.yk = 0; this._arac(); const R = this.rejim; if (!R) { this._kulubede('surgun'); return; } for (const a of c.birlik.askerler) if (a._kovala) { a._kovala = false; c.birlik.emriKaldir(a); } c.bitti = true; const H = this.D.hucreler[R.u]; let s = null; const id = await this._karart(() => { /* yüzleşme: karargâhın arka odası yerine boş bir hücre */ c.oyuncu.olu = false; c.oyuncu.cokme = null; c.oyuncu.can = Math.max(40, c.oyuncu.can); c.oyuncu.konum.copy(H.ic); c.oyuncu.hiz.set(0, 0, 0); s = new Sehirli('isci', this.D, { kisi: { k: 'hain', ad: R.ad, perde: 0.92, tur: 'isci', gor: { asker: true, ust: '#5a634b', alt: '#4a523f', bere: '#1d2c44', biyik: true } } }); s.dogur(H.komutan.clone()); s.konum.copy(H.komutan); s.kisiVeri = { k: 'hain', perde: 0.92 }; s._svg = avatarUret({ asker: true, ust: '#5a634b', bere: '#1d2c44', biyik: true }, 'hain'); s.yaw = s.hedefYaw = Math.atan2(H.ic.x - H.komutan.x, H.ic.z - H.komutan.z); this._sehirliSil(); this.komutanN = s; this.D.kok.add(s.kok); c.oyuncu.bakis.yaw = Math.atan2(-(H.komutan.x - H.ic.x), -(H.komutan.z - H.ic.z)); c.oyuncu.bakis.pitch = 0; }, { once: 1200, kal: 1800, yazi: 'Kelepçe soğuk. Askerler yüzüme bakmıyor.' }); if (!id) return; this._ac(id); this.mesgul = true; c.tecizhat.aktif?.kaldir(); await new Promise((r) => setTimeout(r, 1200)); let i; do i = Math.floor(Math.random() * HAIN.length); while (i === this._son.hain && HAIN.length > 1); this._son.hain = i; await this._oyna(HAIN[i]({ ad: R.ad, ulke: R.u, tutum: R.tutum }).D ?? HAIN[i]({ ad: R.ad, ulke: R.u, tutum: R.tutum }), s, 'Kapalı bir oda', R.ad); this.mesgul = false; if (!c.aktif) return; this._kulubede('surgun');
  }

  /* ---------------- karargâh ---------------- */
  _karargah() {
    const c = this.c, K = this.hq, u = c.oyuncu.konum.distanceTo(K), canli = this.hainler.filter((d) => d.canli && d.hainMi); if (this.catisma) { const C = this.catisma; C.t += 0.5; if (!canli.length && C.t > 1) { this.catisma = null; this.hainler.length = 0; c.itibar?.degis(12, 'Darbeyi bastırdın', true); c.hud.gunDuyurusu?.('KARARGÂH', 'DARBE BASTIRILDI', 'Askerler adını bağırıyor'); c.ajanlar.dosya.unshift({ ad: C.lider.ad, u: C.u, ulke: C.u === 'kas' ? 'Kasraq' : 'Volkarya', gercek: 'Bilinmiyor', yil: 4, memleket: '-', yeni: true, kalan: c.ajanlar.canli.length }); setTimeout(() => c.aktif && c.hud.generalMesaji?.('Başkanım, sıyırdı geçti, iyiyim. İçimizdeydi, yıllarca. İstihbarata bir uğrayın, defterini buldular.', { sure: 8000 }), 4000); return; } if (u > 130 || C.t > 260) { const q = { lider: null, u: C.u, S: C.S }; for (const d of canli) this._sil(d); this.hainler.length = 0; this.rejimKur(q); this.rejim.ad = C.lider.ad; c.hud.bildirim('KARARGÂH DÜŞTÜ', C.S.an, 'tehlike', 9000, 'darbe'); } return; }
    if (this.rejim && !this.temiz) { if (u < 170 && !this.hainler.length) this._hainDogur(K, 7, this.rejim.ad); else if (u > 300 && this.hainler.length) { for (const d of canli) this._sil(d); this.hainler.length = 0; } else if (this.hainler.length && !canli.length) { this.temiz = true; c.hud.bildirim('KARARGÂH TEMİZ', 'Masadaki telsizi ve tableti al', 'basari', 9000, 'hq'); c.itibar?.degis(6, 'Karargâhı temizledin'); } }
  }
  _sil(d) { d.canli = false; d.can = 0; d.kok.visible = false; d.olumZamani = 20; d.hainMi = false; }
  /** Karargâh masası: telsiz, tablet, eldivenler. */
  get masa() { const c = this.c; if (this.mesgul || this.hal === 'esir' || (!this.tuslu && !this.rejim)) return null; const K = this.hq, p = c.oyuncu.konum; if (Math.hypot(K.x - p.x, K.z - p.z) > 3.6 || Math.abs(K.y - p.y) > 2) return null; if (this.rejim && !this.temiz) return null; return { tur: 'surgunMasa', metin: 'TELSİZİ, TABLETİ VE ELDİVENLERİ AL', konum: K }; }
  masadanAl() {
    const c = this.c, R = this.rejim; if (!this.masa) return; this._eskiKilik(); for (const a of c.birlik?.askerler ?? []) { a._zorla = a._kovala = a._yoldas = false; a._karar = null; if (a.canli && a.durumKodu === 'gorevde' && R) c.birlik.emriKaldir(a); } this.cihaz = true; this.hal = null; this.rejim = null; this.hainler.length = 0; this.temiz = false; this.yoldaslar.length = 0; this.rehber.length = 0; this.mesajlar.length = 0; this.aramalar.length = 0; this.gKonustu = this.calip = false; c.tusluTel?.sifirla(); c._telsizEldeAyarla(false); this._uygula(); const d = c.dalgalar; d.rejim = false; this._generalGeri(); ses.esya?.('tablet'); ses.telsiz?.(true); setTimeout(() => ses.telsiz?.(false), 900);
    if (R) { c.hud.gunDuyurusu?.('KORHARTU', 'YÖNETİM YENİDEN SENDE', 'Bayrağın ipini askerler çekiyor'); c.itibar?.degis(14, 'Ülkeyi geri aldın', true); if (d.dalgaDurumu === 'gunSonu') d.sonrakiDalgayaGec(rastgele(120, 240)); setTimeout(() => c.aktif && c.hud.generalMesaji?.('Ben garnizondan yeni atanan general, Başkanım. Eskisinin yerini dolduramam ama sandalyesini boş bırakmam. Emrinizdeyim.', { sure: 9000 }), 6000); } else { c.hud.gunDuyurusu?.('KARARGÂH', 'HOŞ GELDİN PAŞAM', 'Telsizde herkes aynı anda konuşuyor'); c.itibar?.degis(5, 'Esirlikten döndün', true); setTimeout(() => c.aktif && c.hud.generalMesaji?.('Başkanım, sandalyeyi çekiyorum, yerinize oturun. Hat sizi bekliyordu.', { sure: 7000 }), 4500); } c._oturumKaydet?.();
  }

  /* ============================================================
     Her kare
     ============================================================ */
  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe') return; if (this.komutanN) { const s = this.komutanN; s.guncelle(dt, { zaman: c.zaman, oyuncu: c.oyuncu }); s.kok.visible = true; } c.tusluTel?.guncelle(dt, { zaman: c.zaman }); c.kagitHarita?.guncelle(dt);
    if (this.hal === 'esir') { const E = this.esir, H = this.D.hucreler[E.u]; c.oyuncu.can = Math.max(c.oyuncu.can, 20); if (!this.mesgul && c.oyuncu.konum.distanceTo(H.ic) > 7) c.oyuncu.konum.copy(H.ic); if (E.sira === 'konus' && !this.mesgul && !c.diyalog.aktif && (E.bek -= dt) <= 0) this._hucreKonus(); return; }
    if ((this.t -= dt) <= 0) { this.t = 0.5; if (this.rejim || this.catisma) this._karargah(); if (this.tuslu) this._yakinYoldas(); this.cekim = 2 + Math.round(1.5 + 1.5 * Math.sin(c.oyuncu.konum.x * 0.01 + c.oyuncu.konum.z * 0.013)); this.pil = Math.max(0.16, this.pil - 0.00004); }
    if (this.rejim) { this._kovalama(dt); if ((this.duzenS -= dt) <= 0) { this.duzenS = rastgele(130, 240); const L = DUZEN[this.rejim.tutum], m = rastgeleSec(L.filter((q) => q !== this._sm)); this._sm = m; if (this.tuslu) this.mesaj('Muhtar Cemal', m); else c.hud.altyazi(`Radyo: ${m}`, 5200); if (this.rejim.tutum === 'kotu') c.itibar?.degis(0.6, 'Seni özleyenler'); } }
  }
  _yakinYoldas() { const c = this.c, p = c.oyuncu.konum; for (const y of this.yoldaslar) { if (y.yaninda || !y.a?.canli) continue; if (y.a.konum.distanceTo(p) < 7) this._yoldasKat(y.a, rastgeleSec(YOLDAS_BULUSMA)); } }

  /* ---------------- kayıt ---------------- */
  durumuVer() { const B = this.c.birlik?.askerler ?? []; return { hal: this.hal, esir: this.esir && { ...this.esir, sira: this.esir.sira === 'suruyor' ? 'konus' : this.esir.sira }, cihaz: this.cihaz, rejim: this.rejim, sandik: this.sandik, mesajlar: this.mesajlar, rehber: this.rehber, aramalar: this.aramalar, gk: this.gKonustu, calip: this.calip, kb: this.kulubeBilinir, son: this._son, harita: this.c.kagitHarita?.durumuVer(), Y: this.yoldaslar.filter((y) => y.a?.canli).map((y) => ({ i: B.indexOf(y.a), ad: y.ad, kisa: y.kisa, no: y.no, tarif: y.tarif, b: y.bilinir, n: y.yaninda })) }; }
  durumuYukle(k) {
    this.sifirla(); if (!k) return; const c = this.c, B = c.birlik?.askerler ?? []; Object.assign(this, { hal: k.hal, esir: k.esir, cihaz: k.cihaz !== false, sandik: k.sandik, mesajlar: k.mesajlar ?? [], rehber: k.rehber ?? [], aramalar: k.aramalar ?? [], gKonustu: !!k.gk, calip: !!k.calip, kulubeBilinir: !!k.kb, _son: k.son ?? {} }); c.kagitHarita?.durumuYukle(k.harita); if (k.rejim) { this.rejim = k.rejim; c.dalgalar.rejim = true; this._generalGizle(); for (const a of B) a._zorla = true; } for (const y of k.Y ?? []) { const a = B[y.i]; if (!a) continue; this._yoldasYap(a); this.yoldaslar.push({ a, ad: y.ad, kisa: y.kisa, no: y.no, tarif: y.tarif, p: a.konum.clone(), bilinir: y.b, yaninda: y.n }); } this._uygula(); if (this.hal === 'surgun') this._pikapKoy(); if (this.hal === 'esir' && this.esir) { this.esir.bek = 5; c.oyuncu.konum.copy(this.D.hucreler[this.esir.u].ic); }
  }
}
void $; void el;
