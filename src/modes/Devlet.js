/* ============================================================
   Devlet.js — GENELKURMAY MASASI

   Oyuncu Korhartu'nun Genelkurmay Başkanıdır. Burada tutulur:
     diplomasi  Volkarya ile ilişki, korku, sözümüzün ağırlığı;
                gelen ve giden mektuplar, süren hikâyeler
     kasa       hattın ve şehirlerin geliri; aktarma emirle olur
     yönetim    Drenova bizimken şehrin huzuru, güveni, erzakı,
                direnişi; politikalar ve olaylar
     esir       karşı tarafın genelkurmay başkanı

   İçerik diyalog/Mektuplar.js'te düz veridir, ekran
   ui/Makam.js'tedir.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { MEKTUPLAR, KISILER, KONULAR } from '../diyalog/Mektuplar.js';
import { KONULAR_KAS } from '../diyalog/MektuplarKasraq.js';
import { VOLK_HALK, mahkumKisi } from '../diyalog/Volkarya.js';
import { Sehirli } from '../entities/Civilian.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MAX_KUTU = 40;
export const POLITIKALAR = [
  { k: 'erzak', ad: 'Ekmek', sec: [['yok', 'Dağıtma', 'Asker kendi payını yer'], ['karne', 'Karneyle', 'Az ama herkese'], ['bol', 'Bol dağıt', 'Kasadan gider, güven gelir']] },
  { k: 'vergi', ad: 'Vergi', sec: [['yok', 'Alma', 'Gelir yok, şehir rahatlar'], ['hafif', 'Hafif', 'Biraz gelir'], ['agir', 'Ağır', 'Çok gelir, çok öfke']] },
  { k: 'sokak', ad: 'Gece', sec: [[false, 'Serbest', 'İnsanlar gezer'], [true, 'Sokağa çıkma yasağı', 'Sakin ama gergin']] },
  { k: 'okul', ad: 'Okul', sec: [[false, 'Kapalı', 'Bina askerde'], [true, 'Açık', 'Çocuklar derste']] },
  { k: 'imar', ad: 'Onarım', sec: [[false, 'Beklesin', 'Para harcanmaz'], [true, 'Yıkılanı yap', 'Pahalı, kalıcı güven']] }
];

export class Devlet {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.sifirla(true); }
  sifirla(ilk = false) {
    if (!ilk) this._volkTopla(); this.iliski = -20; this.korku = 20; this.guven = 0; this.halk = 60; this.sempati = 20; this.b = {}; this.gelen = []; this.giden = []; this.kuyruk = []; this.gorulen = new Set(); this.sonra = 55; this.no = 1; this.gelir = 0; this.kasa = 0; this.demir = 0; this.istihbarat = 0; this.zayif = 1; this.durum = 'savas'; this.yazS = 0;
    this.yonetimde = false; this.yGun = 0; this.y = { huzur: 45, guven: 35, erzak: 40, direnis: 35 }; this.politika = { erzak: 'yok', vergi: 'yok', sokak: false, okul: false, imar: false }; this.ozerk = false; this.birlesik = false; this.teslimci = null; this.mahkumVar = false; this.yS = 20; this.kampS = 0;
  }

  /* ---------------- okunan değerler (mektup koşulları) ---------------- */
  get M() { return this.c.maresal; }
  get K() { return this.c.kasraq; }
  get maresalAd() { return this.M.ad === 'Vekil komutan' ? 'Vekil Mareşal' : this.M.ad; }
  get maresalYok() { return this.mahkumVar || this.M.vekil > 0; }
  get gun() { return Math.max(0, (this.c.takvim?.gun ?? 1) - 1) + (this.c.zaman > 900 ? 1 : 0) + (this.c.zaman > 2100 ? 1 : 0); }
  get olen() { return this.c.dalgalar?.oldurulen ?? 0; }
  get volkGuc() { const M = this.M; return kistir((M.er / 130) * 0.6 + (M.moral / 100) * 0.4, 0, 1); }
  get iliskiAd() { const i = this.iliski; return this.durum === 'baris' ? 'Barış' : i > 45 ? 'Dostça' : i > 15 ? 'Yumuşak' : i > -15 ? 'Mesafeli' : i > -50 ? 'Gergin' : 'Kanlı bıçaklı'; }
  get okunmamis() { return this.gelen.filter((m) => !m.okundu).length; }
  get kasaToplam() { return Math.round(this.kasa + oyun.bekleyenHesap.odul); }

  /* ============================================================
     Mektup trafiği
     ============================================================ */
  _metin(M) { const m = typeof M.m === 'function' ? M.m(this) : M.m; return m.map((q) => (typeof q === 'function' ? q(this) : q)); }
  _cek(L) { for (const [k, s, p] of L ?? []) { const i = typeof p === 'function' ? p(this) : p; if (Math.random() < i) return [k, s]; } return null; }
  _zincir(L) { let ek = 0; for (const [k, s, p] of L ?? []) { ek = Math.max(ek, s); if (Math.random() < (typeof p === 'function' ? p(this) : p)) { this.kuyruk.push({ k, s: Math.max(20, ek * rastgele(0.8, 1.2)) }); return; } } }
  /** Mektup masaya düşer. */
  gelsin(k) {
    const M = MEKTUPLAR[k]; if (!M || (M.tek && this.gorulen.has(k))) return; if (this.mahkumVar && M.kim === 'maresal' && !M.yonetim && !/^nuk/.test(k)) return; if (M.kim === 'kgeneral' && (this.K.fetih || this.K.vekil > 0 && k !== 'k_yeni')) return; if (/^k_/.test(k) && this.K.fetih !== !!M.fetih && KISILER[M.kim]?.unvan.startsWith('Rimal')) return; this.gorulen.add(k); const P = KISILER[M.kim]; this.gelen.unshift({ id: this.no++, k, ad: P.ad(this), unvan: P.unvan, muhur: P.muhur, konu: M.konu, metin: this._metin(M), saat: this.D.zaman?.saatMetni ?? '', gun: this.c.takvim?.gun ?? 1, okundu: false, cevap: null }); if (this.gelen.length > MAX_KUTU) this.gelen.length = MAX_KUTU;
    if (M.e) this.etki(M.e); ses.sayfa?.(this.c.oyuncu.konum.clone().setY(this.c.oyuncu.konum.y + 1.4)); this.c.hud.bildirim('MEKTUP VAR', `${P.ad(this)}: ${M.konu} · J ile aç`, 'mektup', 6500, 'mektup'); this.degisti?.(); this.c._oturumKaydet?.();
  }
  secenekler(m) { return MEKTUPLAR[m.k]?.sec ?? []; }
  /** Cevap seçildi. */
  cevapla(m, i) {
    const s = this.secenekler(m)[i]; if (!s || m.cevap !== null) return; m.cevap = i; m.okundu = true; if (s.c) { this.giden.unshift({ kime: m.ad, konu: m.konu, metin: s.c, saat: this.D.zaman?.saatMetni ?? '', gun: this.c.takvim?.gun ?? 1 }); this.giden.length = Math.min(this.giden.length, MAX_KUTU); ses.sayfa?.(null); } this.etki(s.e); this._zincir(s.son); this.degisti?.(); this.c._oturumKaydet?.();
  }
  /** Bizim yazdığımız mektup. */
  gonder(konu, ton) {
    const kas = KONULAR_KAS.some((q) => q.k === konu); if (this.yazS > 0) return `Kurye yolda. ${Math.ceil(this.yazS)} saniye sonra yenisini gönderebilirsin.`; const K = (kas ? KONULAR_KAS : KONULAR).find((q) => q.k === konu), t = K?.ton[ton]; if (!t || (K.sart && !K.sart(this))) return 'Bu mektup şu an gönderilemez.'; this.yazS = 45; this.giden.unshift({ kime: kas ? this.K.ad : this.maresalAd, konu: K.ad, metin: t.c, saat: this.D.zaman?.saatMetni ?? '', gun: this.c.takvim?.gun ?? 1 }); this.etki(t.e); this._zincir(t.son); ses.sayfa?.(null); this.degisti?.(); this.c._oturumKaydet?.(); return null;
  }

  /* ---------------- etkiler ---------------- */
  etki(e = {}) {
    const c = this.c, M = this.M, k100 = (v) => kistir(v, 0, 100); if (!e) return; c.kasraq?.etki(e); if (e.iliski) this.iliski = kistir(this.iliski + e.iliski, -100, 100); if (e.korku) this.korku = k100(this.korku + e.korku); if (e.guven) this.guven = kistir(this.guven + e.guven, -8, 8); if (e.halk) this.halk = k100(this.halk + e.halk); if (e.sempati) this.sempati = k100(this.sempati + e.sempati);
    if (e.itibar) c.itibar?.degis(e.itibar, 'Verdiğin karar', true); if (e.moral) M.moral = kistir(M.moral + e.moral, 5, 100); if (e.er) M.er = Math.max(5, M.er + e.er); if (e.muhimmatV) M.muhimmat = Math.max(0, M.muhimmat + e.muhimmatV); if (e.bayrak) this.b[e.bayrak] = 1; if (e.gelir) this.gelir += e.gelir; if (e.demir) this.demir++; if (e.istihbarat) this.istihbarat++; if (e.zayif) this.zayif = e.zayif; if (e.can) c.oyuncu.canVer?.(e.can);
    if (e.para) { if (e.para > 0) oyun.paraEkle?.(e.para, 'diplomasi'); else { const h = Math.min(-e.para, oyun.kunye.para); oyun.paraHarca(h); } }
    if (e.politika) Object.assign(this.politika, e.politika); if (e.y) for (const [k, v] of Object.entries(e.y)) this.y[k] = k100(this.y[k] + v); if (e.kasaAl) this.kasaAktar(); if (e.kasaYari) { const t = this.kasaToplam; this.kasaAktar(0.5); void t; } if (e.askerMoral) for (const a of c.birlik?.askerler ?? []) a.moral = kistir((a.moral ?? 1) + e.askerMoral * 0.2, 0.3, 1.5);
    if (e.ajanIpucu) c.ajanlar?.ipucuDus(e.ajanIpucu); if (e.ajanGelsin) c.ajanlar?.sizdir(); if (e.parca) c.aziz?.parcaGeldi(1); if (e.parcaAl) { const f = this.K.iliski > 45 ? 0 : 18000; if (f && !oyun.paraHarca(f)) c.hud.altyazi('Kasada bu iş için yeterli para yok.', 2600); else c.aziz?.parcaGeldi(1); }
    if (e.ateskes) this.ateskesYap(e.ateskes); if (e.saldiri) this.saldir(e.saldiri); if (e.asker) this._askerDon(e.asker); if (e.generalSil) { const g = M.gen.find((q) => q.ad === e.generalSil); if (g) g.sag = false; if (!M.gen.some((q) => q.sag)) M.gen[0].sag = true; } if (e.yeniMaresal) M.adNo++; if (e.sokum) { c.nukleer.stok = 0; c.nukleer.uretim = 0; c.atomGorevi.asama = 3; c.nukleer._rampaYaz(); this.b.sokuldu = 1; }
    if (e.baris) this.barisYap(); if (e.teslim) this._teslim(); if (e.ozerk) this.ozerk = true; if (e.bagimsiz) this._bagimsiz(); if (e.birlesik) { this.birlesik = true; c.hud.gunDuyurusu?.('KORHARTU VE VOLKARYA', 'TEK ÜLKE', 'Haritada iki isim vardı, şimdi bir sofra var'); } if (e.ayaklanma) this._ayaklanma(e.ayaklanma); if (e.mahkumBirak) this._mahkumBirak();
  }
  ateskesYap(n) { const M = this.M, d = this.c.dalgalar; M.ateskes = Math.max(M.ateskes, n); this.durum = this.durum === 'baris' ? 'baris' : 'ateskes'; if (this.c.takvim) this.c.takvim.ateskes = true; if (d.dalgaDurumu === 'aktif' && M.baskin) M._geriCek('Ateşkes. Birlikler geri dönsün.'); else if (d.dalgaDurumu === 'ara') { d.dalga--; d.dalgaDurumu = 'gunSonu'; d.dogacakKalan = 0; } }
  /** Mektup savaşı kızıştırdı: güçlendirilmiş baskın yola çıkar. */
  saldir(k) {
    const M = this.M, d = this.c.dalgalar; if (this.yonetimde || this.c.modAdi !== 'cephe') return; this.durum = 'savas'; M.ateskes = 0; if (this.c.takvim) this.c.takvim.ateskes = false; M.er = Math.min(190, M.er + 30 * k); M.moral = kistir(M.moral + 12, 5, 100); if (d.dalgaDurumu === 'aktif') { d.dogacakKalan += Math.round(5 * k * this.zayif); this.zayif = 1; return; }
    if (d.dalgaDurumu !== 'ara') d.sonrakiDalgayaGec(rastgele(35, 110), true); else d.araSuresi = Math.min(d.araSuresi, rastgele(35, 110)); d.dogacakKalan = Math.round(d.dogacakKalan * k * this.zayif); if (d.plan) { d.plan.adet = d.dogacakKalan; d.dalgaToplam = d.dogacakKalan; } this.zayif = 1;
  }
  barisYap() { this.durum = 'baris'; this.M.ateskes = 9999; this.ateskesYap(9999); this.c.hud.gunDuyurusu?.('KORHARTU · VOLKARYA', 'BARIŞ İMZALANDI', 'Geçit boş, dere ortak, esirler evinde'); oyun.paraEkle?.(30000, 'baris'); this.c.muzikBaris?.(); }
  _askerDon(n) { const b = this.c.birlik; for (let i = 0; i < n; i++) { const a = b?._adayUret?.(); if (a) this.c.hud.bildirim(i ? `${n} ESİR DÖNDÜ` : 'ESİRDEN DÖNEN VAR', 'Kışlanın önünde seni bekliyor', 'basari', 5000, 'esirdonus'); } }
  kasaAktar(oran = 1) { const { kill, odul } = oyun.hesabiKapat(), ek = Math.round(this.kasa); this.kasa = 0; const t = odul + ek; if (oran < 1 && odul) oyun.paraHarca(Math.min(oyun.kunye.para, Math.round(odul * (1 - oran)))); if (ek) oyun.paraEkle?.(Math.round(ek * oran), 'kasa'); return { kill, toplam: Math.round(t * oran), hepsi: t }; }

  /* ---------------- nükleer ---------------- */
  nukleerAtildi() { this.korku = 100; }
  nukleerPatladi(h, { as, sv }) { this.iliski = kistir(this.iliski - 60, -100, 100); this.guven = kistir(this.guven - 3, -8, 8); this.sempati = kistir(this.sempati - 35, 0, 100); if (h.z < -920) { this.kuyruk.push({ k: 'nuk_sonrasi', s: 70 }); this.halk = kistir(this.halk - 6, 0, 100); } else if (h.z > -100) { this.halk = kistir(this.halk - 14 - sv * 2 - as, 0, 100); if (h.z > 60) this.kuyruk.push({ k: 'nuk_kendi', s: 80 }); } this.durum = this.durum === 'baris' ? 'savas' : this.durum; if (this.M.ateskes > 100) this.M.ateskes = 1; }

  /* ============================================================
     Fetih, esir komutan
     ============================================================ */
  /** Mareşal yaralanınca ya da yalnız kalınca silahını bırakır. */
  _maresaliIzle() {
    const M = this.M, g = M.maresalN; if (this.teslimci || !g?.canli || this.mahkumVar) return; if (!g._tslm) { g._tslm = true; const f = g.hasarAl.bind(g); g.hasarAl = (h, ...a) => { const s = g.can - h, e = g.enFazlaCan ?? 100; if (g.canli && h < 1e4 && s < e * 0.34) { g.can = Math.max(1, e * 0.34); this._teslimAl(g); return { oldurdu: false, hasar: 0 }; } return f(h, ...a); }; }
    const o = this.c.oyuncu.konum; if (o.distanceTo(g.konum) < (g.nobet ? 6 : 13) && !M.garnizon.some((q) => q !== g && q.canli && q.konum.distanceTo(g.konum) < 30)) this._teslimAl(g);
  }
  _teslimAl(g) {
    if (this.teslimci) return; const M = this.M, p = g.konum.clone(), y = g.yaw, ad = this.maresalAd; g.canli = false; g.can = 0; g.kok.visible = false; g.olumZamani = 20; M.maresalN = null; M.maresalOldu = true; const s = this.teslimci = new Sehirli('isci', this.D, { kisi: mahkumKisi(ad) }); s.dogur(p.clone()); s.konum.copy(p); s.yaw = s.hedefYaw = y; s.esirAl({ konum: p.clone(), yaw: y }); s.maresalAd = ad; this.D.kok.add(s.kok);
    this.c.hud.bildirim('MAREŞAL TESLİM OLDU', 'Yanına git, ne yapacağına karar ver', 'basari', 8000, 'maresal'); this.c.hud.altyazi(`${ad.toLocaleUpperCase('tr-TR')}: Yeter. Çocuklarıma ateş kestirin, ben geliyorum.`, 5200); for (const q of M.garnizon) if (q.canli && q.konum.distanceTo(p) < 24 && Math.random() < 0.6) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } M.moral = 8;
  }
  get teslimYakin() { const s = this.teslimci; return s && s.konum.distanceTo(this.c.oyuncu.konum) < 3.2 ? s : null; }
  /** Seçim: hangi sığınağa, yoksa serbest mi? */
  mahkumSec() {
    const s = this.teslimci; if (!s) return; this.c.hizliSecim.ac({ baslik: `${s.maresalAd} ne olsun?`, secenekler: [{ ad: 'Ana kışla sığınağı, 1. hücre', not: 'Mahkûm', is: () => this._mahkumEt(0) }, { ad: 'Ana kışla sığınağı, 2. hücre', not: 'Mahkûm', is: () => this._mahkumEt(1) }, { ad: 'Evinde göz hapsi', not: 'Drenova bunu unutmaz', is: () => this._gozHapsi() }, { ad: 'Serbest bırak', not: 'Ordusu toparlanabilir', is: () => { this._teslimSil(); this.etki({ iliski: 40, guven: 2, sempati: 20, korku: -20 }); this.M.maresalOldu = false; this.M.vekil = 0; this.c.hud.bildirim('MAREŞAL SERBEST', 'Sana bir baktı, bir şey demeden yürüdü', '', 5000, 'maresal'); } }] });
  }
  _teslimSil() { const s = this.teslimci; if (!s) return null; this.teslimci = null; this.D.kok.remove(s.kok); return s.maresalAd; }
  _mahkumEt(no) { const ad = this._teslimSil() ?? this.maresalAd ?? 'Mareşal Dreth'; this.mahkumVar = true; this.mahkumAd = ad; this.mahkumNo = no; this.M.maresalOldu = true; this.M.vekil = 9999; this.c.siginma.mahkumEt(mahkumKisi(ad), no); oyun.paraEkle?.(20000, 'maresal'); this.halk = kistir(this.halk + 12, 0, 100); this.c.hud.bildirim('MAHKÛM YOLA ÇIKTI', `${ad} ana kışla sığınağına götürülüyor`, 'basari', 7000, 'maresal'); this._yonetimBak(); this.c._oturumKaydet?.(); }
  _gozHapsi() { const ad = this._teslimSil() ?? this.maresalAd ?? 'Mareşal Dreth'; this.M.maresalOldu = true; this.M.vekil = 9999; this.b.gozHapsi = 1; this.etki({ iliski: 25, sempati: 22, y: { direnis: -12, guven: 10 } }); this.c.hud.bildirim('GÖZ HAPSİ', `${ad} evinde, kapısında iki nöbetçi var`, 'basari', 6000, 'maresal'); this._yonetimBak(); }
  _mahkumBirak() { this.mahkumVar = false; const s = this.c.siginma.mahkumlar[0]; if (s) setTimeout(() => this.c.siginma.mahkumBirak(s), 1500); this.c.hud.bildirim('KAPI AÇILDI', `${this.mahkumAd ?? 'Mareşal'} evine gidiyor`, 'basari', 6000, 'maresal'); }
  _teslim() { const M = this.M; M.fetih = true; M._bayrakYaz(true); if (!this.mahkumVar && !this.b.gozHapsi) { this.b.gozHapsi = 1; M.maresalOldu = true; M.vekil = 9999; } this.yonetimBasla(true); }

  /** Bayrak indi mi, şehirde yeterli askerimiz var mı? */
  get sehirdekiAsker() { return (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.durumKodu === 'gorevde' && a.konum.z < -1000).length; }
  _yonetimBak() {
    if (this.yonetimde || !this.M.fetih) return; const n = this.sehirdekiAsker, sag = !this.mahkumVar && !this.b.gozHapsi && !this.M.maresalOldu; if (n >= 6 && !sag) { this.yonetimBasla(); return; }
    if ((this._yb = (this._yb ?? 0) - 1) <= 0) { this._yb = 90; this.c.hud.bildirim('DRENOVA HENÜZ BİZİM DEĞİL', [n < 6 ? `Şehre ${6 - n} asker daha getir` : '', sag ? 'mareşali teslim al' : ''].filter(Boolean).join(', '), 'uyari', 7000, 'fetih'); }
  }
  yonetimBasla(teslim = false) {
    if (this.yonetimde) return; const M = this.M; this.yonetimde = true; this.durum = 'yonetim'; this.yGun = 0; M.fetih = true; M.ateskes = 9999; this.ateskesYap(9999); this.durum = 'yonetim'; M._bayrakYaz(true); if (!this.c.direnis?.biz && !(this.c.direnis?.bay > 0)) this.c.direnis?.bayrakCekildi(); for (const q of M.garnizon) if (q.canli) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } M.garnizon.length = 0; M.kuyruk = null; this.y = { huzur: teslim ? 60 : 38, guven: kistir(20 + this.sempati * 0.5 + this.guven * 3, 5, 80), erzak: 35, direnis: kistir((teslim ? 25 : 48) - this.sempati * 0.3, 5, 80) };
    this.c.hud.gunDuyurusu?.('DRENOVA', 'YÖNETİM KORHARTU\'DA', 'Şehir artık senin sorumluluğunda'); oyun.paraEkle?.(25000, 'fetih'); this.kuyruk = this.kuyruk.filter((q) => MEKTUPLAR[q.k]?.yonetim); this.kuyruk.push({ k: 'y_ilk', s: 25 }); this.halk = kistir(this.halk + 15, 0, 100); this.c._oturumKaydet?.(); this.degisti?.();
  }
  _bagimsiz() { this.yonetimde = false; this.barisYap(); this.M.fetih = false; this.M._bayrakYaz(false); this.c.direnis?.bayraklar(false); this.c.anit?.volkKur(); this.M.garnizonAcik = false; this.b.bagimsiz = 1; if (this.mahkumVar) this._mahkumBirak(); this.c.hud.gunDuyurusu?.('VOLKARYA', 'YENİDEN BAĞIMSIZ', 'Askerlerimiz el sallayarak döndü'); }
  politikaSec(k, v) { this.politika[k] = v; this.degisti?.(); }

  _ayaklanma(n) { const d = this.c.dalgalar, M = this.M; let k = 0; for (let i = 0; i < n; i++) { const y = this.D.yolAgi.acikYer(isaretliRastgele(50), -1090 + isaretliRastgele(50), 10, true); if (!y) continue; const g = d.dogurTur(rastgeleSec(['piyade', 'piyade', 'kesif', 'roketci']), y.clone()); g.sizmaz = true; g.garnizon = V(isaretliRastgele(18), 0, -1120); M.garnizon.push(g); k++; } if (k) { ses.siren?.(V(0, 6, -1090), 8); this.c.hud.bildirim('DRENOVA\'DA AYAKLANMA', `${k} silahlı kişi meydana indi`, 'tehlike', 7000, 'isyan'); this.isyan = 150; } }

  /* ---------------- Drenova'nın sakinleri ---------------- */
  /** Volkarya sokağındaki yakın kişi (konuşmak için). */
  yakinVolk(k, uygun = null) { let en = null, u = 9; for (const s of this.volk ?? []) { const m = s.konum.distanceToSquared(k); if (m < u && Math.abs(s.konum.y - k.y) < 2 && !s.durumKodu && (!uygun || uygun(s))) { u = m; en = s; } } return en; }
  _volkKur() { if (this.volk) return; const Y = [[-9, -1067], [12, -1072], [-22, -1090], [24, -1096], [6, -1120], [-14, -1132], [4, -1150]]; this.volk = VOLK_HALK.map((kisi, i) => { const [x, z] = Y[i], p = this.D.yolAgi.acikYer(x, z, 12, true)?.clone() ?? V(x, 0, z); p.y = this.D.yukseklik(p.x, p.z); const yol = kisi.k === 'v-genc' || kisi.k === 'v-nine' ? [p, V(p.x + 16, p.y, p.z + 4), V(p.x - 8, p.y, p.z + 14)].map((q) => { q.y = this.D.yukseklik(q.x, q.z); return q; }) : null, s = new Sehirli(kisi.tur, this.D, { kisi, yol, yer: yol ? null : { konum: p.clone(), yaw: rastgele(-1, 1), dukkan: 'volk' } }); s.dogur(p.clone()); s.volk = true; this.D.kok.add(s.kok); return s; }); }
  _volkTopla() { for (const s of this.volk ?? []) this.D.kok.remove(s.kok); this.volk = null; this._teslimSil?.(); }
  _volkAdim(dt) { const o = this.c.oyuncu.konum, ac = o.z < -920; if (ac && this.c.modAdi === 'cephe') this._volkKur(); for (const s of this.volk ?? []) { const g = ac && s.konum.distanceToSquared(o) < 8100; s.kok.visible = g && (s.durumKodu !== 'oldu' || !!s._dusuyor); if (g) s.guncelle(dt, { zaman: this.c.zaman, oyuncu: this.c.oyuncu }); } if (this.teslimci) { const g = this.teslimci.konum.distanceToSquared(o) < 14400; this.teslimci.kok.visible = g; if (g) this.teslimci.guncelle(dt, { zaman: this.c.zaman, oyuncu: this.c.oyuncu }); } }

  /* ============================================================
     Her kare
     ============================================================ */
  guncelle(dt) {
    if (this.c.modAdi !== 'cephe') return; this.yazS = Math.max(0, this.yazS - dt); this._volkAdim(dt); if ((this._t = (this._t ?? 0) - dt) > 0) return; const g = 1; this._t = g; this._maresaliIzle(); this._yonetimBak();
    if (this.durum === 'ateskes' && this.M.ateskes <= 0) this.durum = 'savas'; this.korku = kistir(this.korku - 0.02, 0, 100); this.kasa += this.gelir / 240;
    for (const q of [...this.kuyruk]) if ((q.s -= g) <= 0 && this.okunmamis < 4) { this.kuyruk.splice(this.kuyruk.indexOf(q), 1); this.gelsin(q.k); this.sonra = Math.max(this.sonra, 90); break; }
    if (this.c.nukleer?.hazir && !this.b.tufanMektup && !this.yonetimde && this.durum !== 'baris') { this.b.tufanMektup = 1; this.kuyruk.push({ k: 'tufanHazir', s: 60 }); }
    if ((this.sonra -= g) <= 0) { this.sonra = rastgele(105, 210); if (this.okunmamis < 3) this._rastgeleMektup(); } if (this.yonetimde) this._yonetimAdim(g); if (this.isyan > 0 && (this.isyan -= g) <= 0) { if (!this.M.garnizon.some((q) => q.canli)) { this.y.huzur = kistir(this.y.huzur + 15, 0, 100); this.y.direnis = kistir(this.y.direnis - 20, 0, 100); } }
  }
  _rastgeleMektup() { if (!this.gorulen.has('ilk') && !this.yonetimde) { this.gelsin('ilk'); return; } const L = Object.entries(MEKTUPLAR).filter(([k, m]) => m.sart && (!!m.yonetim === this.yonetimde || (/^[kd]_/.test(k) && !m.yonetim)) && (this.durum !== 'baris' || ['elif', 'muhtar', 'genel', 'anne'].includes(k) || /^k_|^d_(izin|yemek|gazete|hasat|fuze|cocuk|saat|posta|kaptan|uyari)/.test(k)) && (!KISILER[m.kim]?.kas || !this.K.fetih) && !(m.tek && this.gorulen.has(k)) && !(this._sonKs ??= []).includes(k) && m.sart(this)); if (!L.length) return; const t = L.reduce((a, [, m]) => a + (m.agir ?? 3), 0); let r = Math.random() * t; for (const [k, m] of L) if ((r -= m.agir ?? 3) <= 0) { this._sonKs.push(k); if (this._sonKs.length > 9) this._sonKs.shift(); this.gelsin(k); return; } }
  _yonetimAdim(g) {
    const y = this.y, p = this.politika, s = g / 60, n = this.sehirdekiAsker; let huzur = (n >= 10 ? 2 : n >= 6 ? 0.6 : n >= 3 ? -1 : -4), guven = 0, erzak = -4, direnis = n >= 6 ? -0.4 : 1.6, para = 0;
    if (p.erzak === 'karne') { erzak += 4.6; guven += 0.5; para -= 400; } if (p.erzak === 'bol') { erzak += 10; guven += 1.8; direnis -= 1; para -= 1100; } if (p.vergi === 'hafif') { para += 900; guven -= 0.4; } if (p.vergi === 'agir') { para += 2600; guven -= 2.6; direnis += 2.2; } if (p.vergi === 'yok') guven += 0.4; if (p.sokak) { huzur += 2.4; guven -= 1; direnis += 0.5; } if (p.okul) { guven += 1.2; huzur += 0.4; para -= 200; } if (p.imar) { guven += 1.6; direnis -= 0.8; para -= 900; }
    if (y.erzak < 20) { guven -= 3; direnis += 3; huzur -= 2; } if (y.guven > 60) direnis -= 1.4; if (this.birlesik) { para += 1200; direnis -= 2; } if (this.ozerk) direnis -= 1.5; const k = (v) => kistir(v, 0, 100); y.huzur = k(y.huzur + huzur * s); y.guven = k(y.guven + guven * s); y.erzak = k(y.erzak + erzak * s); y.direnis = k(y.direnis + direnis * s); this.akis = para; if (para > 0) this.kasa += para * s; else if (para < 0) { const h = -para * s; if (this.kasa >= h) this.kasa -= h; else if (oyun.kunye.para > 0) { this._pb = (this._pb ?? 0) + h; if (this._pb >= 25) { oyun.paraHarca(Math.min(oyun.kunye.para, Math.round(this._pb))); this._pb = 0; } } else { this.politika.erzak = p.erzak === 'bol' ? 'karne' : 'yok'; this.politika.imar = false; } }
    this._yg = (this._yg ?? 0) + g; if (this._yg > 420) { this._yg = 0; this.yGun++; }
  }

  /* ---------------- kayıt ---------------- */
  durumuVer() { const { iliski, korku, guven, halk, sempati, b, gelen, giden, kuyruk, sonra, no, gelir, kasa, istihbarat, zayif, durum, yonetimde, yGun, y, politika, ozerk, birlesik, mahkumVar, mahkumAd, mahkumNo } = this; return { iliski, korku, guven, halk, sempati, b, gelen, giden, kuyruk, sonra, no, gelir, kasa, istihbarat, zayif, durum, yonetimde, yGun, y, politika, ozerk, birlesik, mahkumVar, mahkumAd, mahkumNo, gorulen: [...this.gorulen] }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; const { gorulen, ...x } = structuredClone(k); Object.assign(this, x); this.gorulen = new Set(gorulen); if (this.mahkumVar) this.c.siginma.mahkumEt(mahkumKisi(this.mahkumAd ?? 'Mareşal'), this.mahkumNo ?? 0); if (this.yonetimde) this.M._bayrakYaz(true); }
}
