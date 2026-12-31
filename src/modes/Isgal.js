/* ============================================================
   Isgal.js — BAYRAK İNERSE

   Hat artık "düşüp oyunu bitirmez". Sızan düşman kaybolmaz,
   göndere yönelir. Savunma ayaktayken bayrağa dokunamazlar;
   savunma iyice zayıflar ve göndere ulaşırlarsa bayrağımızı
   indirip kendilerininkini çekerler. Oyun sürer:

     yürüyüş  düşman kolu kasabaya iner
     rehine   halk meydanda toplanır, esir tutulur; bekledikçe
              can kaybı olur (hiçbiri gösterilmez, sesi gelir)
     çekilme  talan bitince giderler, kasaba harap kalır
     yara     iki gün içinde toparlanır; şehitlerin adı meydanda

   Oyuncu her aşamada araya girebilir: kasabayı temizler, esirleri
   kurtarır, göndere gidip bayrağı geri çeker.
   ============================================================ */
import * as THREE from 'three';
import { rastgele, rastgeleSec, isaretliRastgele, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { parca } from '../entities/FuzeModel.js';
import { binek } from '../world/Araclar.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), MEYDAN = { x: -4.4, z: 233 };
export const DUSTU_SOZU = 'Komutanım, hattı tutamadık. Bayrağımızı indirdiler, gönderde onların bayrağı var. Emrinizi bekliyoruz.';
const KURTULUS = ['Bayrak yerinde. Dürbünle bakıyorum, valla yerinde.', 'Aferin lan sana. Aferin. Kaybettiklerimiz geri gelmez ama o direk boş kalmadı.', 'Biraz otur, su iç. Sonra hattı toparla.'];
const HATIRLAT = ['Bayrak hâlâ onların. Bunu her sabah görmek istemiyorum. Göndere git.', 'O direğe bakıyorum, içim almıyor. Ne zaman çekeceksin bizimkini?', 'Kasabalı soruyor, "bayrağımız nerede" diye. Ne diyeyim?'];

export class Isgal {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.sifirla(true); }
  sifirla(ilk = false) { this._no = (this._no ?? 0) + 1; this.temiz = false; this._cekiliyor = false; for (const s of this._gidenler ?? []) { this.c.halk.siviller.push(s); this.D.kok.add(s.kok); } this._gidenler = []; this.asama = 'yok'; this.t = 0; this.guc = 0; this.birlik = []; this.esirler = []; if (!ilk) { this._halkiGeriAl(); this._talanKaldir(); } this.sehitler = []; this.devriye = 0; this.talanGun = 0; this.indirme = 0; this.cekme = 0; this.perde = null; this.tim = []; this.halat = null; this._zs = 0; this._soguk = 0; this._yrm = false; this._anit(); }
  /** Bayrak onlarda mı? */
  get bayrakYok() { return !!this.D.depo.bayrakDusman; }
  get surer() { return ['yuruyus', 'rehine', 'cekilme'].includes(this.asama); }
  get gonder() { return this.D.depo.bayrakKonumu; }

  /* ---------------- sızan düşman ---------------- */
  sizdi(d) { const g = this.gonder; d.sizmaz = true; d.ustHedef = V(g.x + isaretliRastgele(5), g.y, g.z + isaretliRastgele(5)); d._hedefSec?.(); this.c.hud.bildirim('İÇERİ GİRDİLER', 'Bir düşman hattı geçti, bayrağa gidiyor', 'uyari', 3400, 'sizma'); }
  /** Hattı tutan sağlam asker sayısı. */
  _savunan() { return (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.durumKodu === 'gorevde' && Math.hypot(a.konum.x - this.gonder.x, a.konum.z - this.gonder.z) < 75).length; }
  zayif() { const g = this.gonder, s = this._savunan(), n = this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && !d.garnizon && d.konum.z > 2 && Math.hypot(d.konum.x - g.x, d.konum.z - g.z) < 60).length, o = this.c.oyuncu, ben = o.can > 0 && o.konum.distanceTo(g) < 22 ? 2 : 0; return n >= 3 && s + ben <= Math.max(2, n * 0.45); }

  /* ---------------- sancak: dört perde ----------------
     Hattı geçen iki kişi göndere varınca bayrak inmez. Sırayla:
       kol     hat gerçekten çökmüşse içlerinden sancak timi ayrılır
       çember  tim göndere varır, çevresini tutar; biz oradaysak tutamaz
       halat   bir halatçı ipe asılır. Vurulursa ip durur, yerine
               başkası geçene kadar bayrak indiği yerde kalır
       son an  bayrak indi, onlarınki henüz çekilmedi: bir dakikadan
               fazla vaktin var; çevreyi temizleyip ipi sen çekersen
               işgal hiç başlamaz                                     */
  get yarim() { return !this.bayrakYok && !this._cekiliyor && !this.cekme && (this.perde === 'son' || (this.D.depo.bayrakSeviye < 0.97 && !this._tim().length)); }
  get cekilebilir() { return !this.cekme && (this.bayrakYok || this.yarim); }
  _tim() { return (this.tim = (this.tim ?? []).filter((d) => d.canli && !d.geriCekil)); }
  _yakin(R) { const g = this.gonder; return this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && !d.garnizon && Math.hypot(d.konum.x - g.x, d.konum.z - g.z) < R).length; }
  /** Gönderin dibini tutan bizimkiler; oyuncu iki kişi sayılır. */
  _biz(R) { const g = this.gonder, o = this.c.oyuncu; let n = o.can > 0 && !o.olu && Math.hypot(o.konum.x - g.x, o.konum.z - g.z) < R ? 2 : 0; for (const a of this.c.birlik?.askerler ?? []) if (a.canli && a.durumKodu === 'gorevde' && Math.hypot(a.konum.x - g.x, a.konum.z - g.z) < R) n++; return n; }
  _perde(p, baslik, metin, tur = 'uyari', soz = null) { this.perde = p; this.pt = 0; if (baslik) this.c.hud.bildirim(baslik, metin, tur, 5600, 'bayrak'); if (soz) { ses.telsiz(true); this.c.hud.generalMesaji(soz, { sure: 6200, alt: 'TELSİZ' }); setTimeout(() => ses.telsiz(false), 6200); } }
  _timKur() {
    const g = this.gonder, L = this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && !d.garnizon && !d.nobet && !d.tur.intihar && !d.geriCekil && d.tur.silah !== 'nisanci' && d.tur.silah !== 'kasdrg' && d.konum.z > 0).sort((a, b) => a.konum.distanceToSquared(g) - b.konum.distanceToSquared(g)).slice(0, 5); this.tim = L; L.forEach((d, i) => { const a = i / L.length * PI * 2; d._sancak = i; d.sizmaz = true; d.ustHedef = V(g.x + Math.sin(a) * (i ? 5.2 : 1.1), g.y, g.z + Math.cos(a) * (i ? 5.2 : 1.1)); d._hedefSec?.(); }); return L.length;
  }
  _halatci(d) { if (this.halat === d) return; if (this.halat) this.halat._halat = false; this.halat = d; if (d) { const g = this.gonder; d._halat = true; d._akil = null; d.toplan = null; d.ustHedef = V(g.x + 0.62, g.y, g.z + 0.5); d.hedefNokta.copy(d.ustHedef); } }
  /** En yakın sağlam askerler gönderi tutmaya koşar. */
  _bekcileriCagir() { const g = this.gonder; (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.durumKodu === 'gorevde' && !a.gizli && !a.emir && a.can > a.enFazlaCan * 0.4).sort((a, b) => a.konum.distanceToSquared(g) - b.konum.distanceToSquared(g)).slice(0, 4).forEach((a, i) => { const q = i * PI / 2 + 0.6; a.savunma = V(g.x + Math.sin(q) * 7, g.y, g.z + Math.cos(q) * 7); a.rota = null; }); }
  _sancakBitti(iyi = true) { this._halatci(null); for (const d of this.tim ?? []) { d._sancak = undefined; if (d.canli) { d.ustHedef = null; } } this.tim = []; const once = this.perde; this.perde = null; this.pt = 0; if (iyi && once && once !== 'kol') this.c.hud.bildirim('SANCAK TİMİ DAĞITILDI', this.D.depo.bayrakSeviye < 0.97 ? 'Bayrak yarıda kaldı, göndere gidip yukarı çek' : 'Bayrak yerinde', 'basari', 4600, 'bayrak'); }
  _bayrak(dt) {
    const depo = this.D.depo, c = this.c; if (this.bayrakYok || this._cekiliyor) { if (this.perde) this._sancakBitti(false); return; } this.pt = (this.pt ?? 0) + dt; this._z = (this._z ?? 0) - dt; if (this._z <= 0) { this._z = 1; this._zayif = this.zayif(); this._zs = this._zayif ? (this._zs ?? 0) + 1 : Math.max(0, (this._zs ?? 0) - 2); this._n14 = this._yakin(13); this._b14 = this._biz(11); }
    const P = this.perde, T = P ? this._tim() : null;
    if (!P) { if (this._zs >= 14 && (this._soguk = (this._soguk ?? 0) - dt) <= 0 && this._timKur() >= 3) this._perde('kol', 'SANCAK TİMİ AYRILDI', `${this.tim.length} kişi göndere yöneldi`, 'tehlike', 'Komutanım, hattı yarmışlar. İçlerinden bir tim ayrıldı, birinin sırtında katlanmış bez var. Göndere gidiyorlar!'); else if (this._zs < 1 && depo.bayrakSeviye < 1 && !this.cekme && this._b14 > 0 && !this._n14) { /* bizimkiler oradaysa yarım kalanı kendileri çeker */ if ((this._kendi = (this._kendi ?? 0) + dt) > 12) depo.bayrakSeviye = Math.min(1, depo.bayrakSeviye + dt / 9); } else this._kendi = 0; return; }
    if (P !== 'son' && T.length < 2) { /* yedeği varsa tim tazelenir, yoksa iş biter */ if ((this._bos = (this._bos ?? 0) + dt) > 7) { this._bos = 0; if (!this._zayif || this._timKur() < 2) { this._soguk = 45; this._sancakBitti(); } } return; } this._bos = 0;
    if (P === 'kol') { if (this._n14 >= 3) { this._perde('cember', 'GÖNDERİN ÇEVRESİNİ SARDILAR', 'Yaklaş, tutunmalarına izin verme', 'tehlike'); this._bekcileriCagir(); if (!ses.sirenCaliyor) ses.siren(this.gonder, 7); this.tut = 0; } else if (this.pt > 95) { this._soguk = 30; this._sancakBitti(false); } return; }
    if (P === 'cember') { this.tut = Math.max(0, (this.tut ?? 0) + (this._n14 >= 2 && this._b14 < this._n14 * 0.6 ? dt : -dt * 1.4)); if (this.tut > 26) { this._perde('halat', 'BAYRAĞI İNDİRİYORLAR', 'İpe asılanı vur, yerine geçecek olan gelene kadar durur', 'tehlike', 'İpe asıldılar komutanım! Halattaki adamı indirin, bayrak dursun!'); this._hb = 0; } else if (this.pt > 90 && this.tut <= 0) { this._soguk = 40; this._sancakBitti(); } return; }
    if (P === 'halat') {
      if (!this.halat?.canli || this.halat.geriCekil) { this._halatci(null); if ((this._hb = (this._hb ?? 0) + dt) > 6) { this._hb = 0; const g = this.gonder, y = T.slice().sort((a, b) => a.konum.distanceToSquared(g) - b.konum.distanceToSquared(g))[0]; if (y) this._halatci(y); } return; }
      const h = this.halat, u = Math.hypot(h.konum.x - this.gonder.x, h.konum.z - this.gonder.z); h._ipte = u < 1.7 && h.bastirilma < 0.6; if (!h._ipte) return; /* elden ele: ip kısa kısa kayar */ const vur = Math.max(0, Math.sin(this.pt * 3.4)); depo.bayrakSeviye = Math.max(0, depo.bayrakSeviye - dt / 48 * vur * 1.9); if ((this._uy = (this._uy ?? 0) - dt) <= 0) { this._uy = 14; c.hud.bildirim('BAYRAK İNİYOR', `Yüzde ${Math.round(depo.bayrakSeviye * 100)}`, 'tehlike', 3200, 'bayrak'); }
      if (depo.bayrakSeviye <= 0.01) { this._halatci(null); this._perde('son', 'BAYRAK İNDİ', 'Kendi bezlerini bağlıyorlar. 75 saniyen var', 'tehlike', 'İndirdiler komutanım... Kendi bezlerini bağlıyorlar. Daha bitmedi, şimdi yüklenirsek geri alırız!'); ses.siren(this.gonder, 9); } return;
    }
    /* son an */ if (this._n14 === 0 && this._b14 > 0 && !T.length) { if (!this._bekU) { this._bekU = true; c.hud.bildirim('ÇEVRE TEMİZ', 'Göndere git, F ile bayrağı çek', 'basari', 5000, 'bayrak'); } if (this.pt > 160) { this.perde = null; this._kendi = 12; } return; }
    this._bekU = false; if (this._n14 > 0 && this.pt > 75) { this._sancakBitti(false); this._dustu(); }
  }
  _dustu() {
    const c = this.c, depo = this.D.depo; this._cekiliyor = true; this.indirme = 0; depo.bayrakSeviye = 0; let t = 0; const no = this._no, adim = () => { if (!c.aktif || no !== this._no) return; t += 0.05; if (t > 1.6 && !depo.bayrakDusman) { depo.dusmanBayragiCek(); depo.bayrakDusman = true; } if (t > 1.6) depo.bayrakSeviye = kistir((t - 1.6) / 4, 0, 1); if (t < 5.7) { setTimeout(adim, 50); return; } this._cekiliyor = false; ses.telsiz(true); c.hud.generalMesaji(DUSTU_SOZU, { sure: 9000, alt: 'TELSİZ' }); setTimeout(() => { ses.telsiz(false); if (!c.aktif || no !== this._no) return; if (c.modAdi === 'cephe') this.basla(); else c._gorevBasarisiz('BAYRAK İNDİRİLDİ', 'Bu bölümde hat tutulamadı.'); }, 9400); }; adim();
  }
  /** F: düşman bayrağını indirip bizimkini çek. Gönderin dibinde durulur. */
  geriCek() { const g = this.gonder, c = this.c; if (!this.cekilebilir) return; const yarim = !this.bayrakYok; if (c.dalgalar.aktifDusmanlar.some((d) => d.canli && Math.hypot(d.konum.x - g.x, d.konum.z - g.z) < 32)) { c.hud.bildirim('ÇEVRE TEMİZ DEĞİL', 'Gönderin etrafında hâlâ düşman var', 'uyari', 3600, 'bayrak'); return; } if (this.perde) this._sancakBitti(false); this.cekme = yarim ? 1 + this.D.depo.bayrakSeviye : 0.001; this._yrm = yarim; c.hud.bildirim(yarim ? 'BAYRAK ÇIKIYOR' : 'BAYRAK İNİYOR', 'Gönderin dibinden ayrılma', 'uyari', 5000, 'bayrak'); }
  _cek(dt) {
    if (!this.cekme) return; const o = this.c.oyuncu, g = this.gonder, depo = this.D.depo, c = this.c; if (Math.hypot(o.konum.x - g.x, o.konum.z - g.z) > 5.5 || o.can <= 0) { this.cekme = 0; if (this._yrm) { this._yrm = false; } else if (depo.bayrakDusman) depo.bayrakSeviye = 1; else { depo.dusmanBayragiCek(); depo.bayrakDusman = true; depo.bayrakSeviye = 1; } c.hud.bildirim('YARIDA KALDI', 'Gönderin yanından ayrıldın', 'uyari', 3000, 'bayrak'); return; }
    this.cekme += dt / 7; const u = this.cekme; if (u < 1) depo.bayrakSeviye = 1 - u; else { if (depo.bayrakDusman) depo.bayragiGeriCek(); depo.bayrakSeviye = Math.min(1, u - 1); } if (u < 2) return; this.cekme = 0; depo.bayrakSeviye = 1; if (this._yrm) { this._yrm = false; oyun.paraEkle?.(2500, 'bayrak'); c.hud.bildirim('BAYRAK YERİNDE', 'Son anda yetiştin', 'basari', 5200, 'bayrak'); this._telsiz(['Çektin mi? Çektin. Görüyorum buradan. Allah senden razı olsun.']); return; } oyun.paraEkle?.(8000, 'bayrak'); c.hud.gunDuyurusu?.('KÖZLÜPINAR HATTI', 'BAYRAĞIMIZ GÖNDERDE', 'Geri aldık'); this._telsiz(KURTULUS); if (c.kidemliler) c.kidemliler.moral += 6; if (!this.surer) this._hattiAc(); c._oturumKaydet?.();
  }
  _telsiz(L, i = 0) { const c = this.c; if (i >= L.length || !c.aktif) { ses.telsiz(false); return; } ses.telsiz(true); const s = 2200 + L[i].length * 58; c.hud.generalMesaji(L[i], { sure: s, alt: 'TELSİZ' }); setTimeout(() => this._telsiz(L, i + 1), s + 250); }
  _hattiAc() { const d = this.c.dalgalar; d.isgalde = false; if (d.dalgaDurumu !== 'aktif') d.sonrakiDalgayaGec(rastgele(80, 190), true); }

  /* ---------------- işgal ---------------- */
  basla() {
    const c = this.c, d = c.dalgalar; this.asama = 'yuruyus'; this.t = 0; this.sonraki = rastgele(170, 240); d.isgalde = true; d.dogacakKalan = 0; d.dalgaDurumu = 'gunSonu'; this.D.alarmAyarla(true); this.temiz = false;
    const L = d.aktifDusmanlar.filter((q) => q.canli && !q.garnizon); this.birlik = []; L.forEach((q) => this._isgalci(q)); let i = 0; const no = this._no, ek = () => { if (!c.aktif || !this.surer || this.birlik.length >= 13) return; if (no !== this._no) return; const y = this.D.yolAgi.acikYer(isaretliRastgele(5), -14 - (i % 3) * 3, 9, true)?.clone(); if (y) this._isgalci(d.dogurTur(rastgeleSec(['piyade', 'piyade', 'agirSilah', 'komando', 'zirhli']), y)); if (i++ < 14) setTimeout(ek, 1500); }; ek();
    c.halk?.panik(V(0, 0, 200), 400); c.hud.bildirim('KASABAYA İNİYORLAR', 'Düşman kolu Közlüpınar yolunda', 'tehlike', 6000, 'isgal'); c.kidemliler && (c.kidemliler.moral -= 5); c._oturumKaydet?.();
  }
  _isgalci(q) { const i = this.birlik.length; q.isgalci = true; q.sizmaz = true; q.nobet = null; q.ustHedef = null; q.toplan = null; q.geriCekil = false; const nokta = i % 5 === 4 ? this.gonder.clone().add(V(isaretliRastgele(6), 0, isaretliRastgele(6))) : i % 5 === 3 ? V(rastgeleSec([-46, 44, -60, 60]), 0, 215) : V(MEYDAN.x + Math.sin(i * 1.9) * 9.5, 0, MEYDAN.z + Math.cos(i * 1.9) * 7.6); q.garnizon = this.D.yolAgi.acikYer(nokta.x, nokta.z, 9, true)?.clone() ?? nokta; q._hedefSec?.(); this.birlik.push(q); }
  get kapali() { return this.asama === 'rehine' || this.asama === 'cekilme' || this.asama === 'yara'; }
  get _kasabada() { return this.birlik.filter((q) => q.canli && q.konum.z > 176 && q.konum.z < 268 && Math.abs(q.konum.x) < 100); }

  /** Halk meydana toplanır: çeşmenin çevresinde, yerde. */
  _topla() {
    const H = this.c.halk; if (!H) return; /* yalnız sokakta kalanlar: sığınaktaki, evine kapanan ya da kaçan rehin düşmez */ const L = H.siviller.filter((s) => !s.durumKodu && !s.tahliye && !s.siginiyor && !s.icerde && !s.evde && !s.gorevli && s.kok?.visible !== false && s.kisi && !s.uzman && !s.kisi.asker && (!s.yer || (s.dukkan && s.dukkan !== 'resmi')) && !s.resmi).sort((a, b) => a.konum.distanceToSquared(V(MEYDAN.x, 0, MEYDAN.z)) - b.konum.distanceToSquared(V(MEYDAN.x, 0, MEYDAN.z))).slice(0, this.tahliye || ['gir', 'iceride'].includes(this.c.siginma?.halk) ? 0 : 10); this.esirler = L; this.bos = !L.length; L.forEach((s, i) => { const a = i / L.length * PI * 2 + 0.3, x = MEYDAN.x + Math.sin(a) * 4.6, z = MEYDAN.z + Math.cos(a) * 4.6, y = this.D.zemin?.(x, this.D.yukseklik(x, z) + 1.4, z) ?? this.D.yukseklik(x, z); s.esirAl?.({ konum: V(x, y, z), yaw: a }); });
  }
  /** Jandarmanın tahliye planı işliyor mu? Halkın çoğu bodrumdadır, can kaybı olmaz. */
  get tahliye() { return (this.devriye ?? 0) >= (this.c.takvim?.gun ?? 1); }
  _halkiGeriAl() { for (const s of this.c.halk?.siviller ?? []) s.esirBirak?.(); this.esirler = []; }
  _kayip() {
    const A = this.esirler.filter((s) => s.kisi && s.turAnahtari !== 'cocuk' && s.kisi.k !== 'serife' && !s.kisi.gor?.cocuk && !s.dukkan); if (!A.length || this.tahliye || this.sehitler.length >= 4) return; const s = rastgeleSec(A), c = this.c; this.esirler.splice(this.esirler.indexOf(s), 1); this.sehitler.push(s.ad); ses.atis?.('tufek', V(MEYDAN.x, 2, MEYDAN.z)); setTimeout(() => ses.atis?.('tufek', V(MEYDAN.x, 2, MEYDAN.z)), 260); this._uzaklastir(s); c.hud.bildirim('MEYDANDAN SİLAH SESİ', `${s.ad} şehit edildi`, 'tehlike', 7000, 'sehit' + this.sehitler.length); setTimeout(() => c.aktif && c.hud.altyazi('Telsizde kimse konuşmuyor.', 3600), 2600); c._oturumKaydet?.();
  }
  _uzaklastir(s) { const H = this.c.halk, i = H.siviller.indexOf(s); if (i >= 0) H.siviller.splice(i, 1); s.esirBirak?.(); this.D.kok.remove(s.kok); this._gidenler.push(s); }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    const c = this.c; this._bayrak(dt); this._cek(dt); if (c.modAdi !== 'cephe') return; this.t += dt; this.birlik = this.birlik.filter((q) => q.canli && q.isgalci);
    if (this.asama === 'yuruyus') { if (this.t > 40 && this._kasabada.length >= 3) { this.asama = 'rehine'; this.t = 0; this._topla(); this._talanKur(); c.hud.bildirim('KASABA İŞGAL ALTINDA', this.bos ? 'Halkı bulamadılar, boş sokakları talan ediyorlar' : 'Sokakta kalanları meydanda topluyorlar', 'tehlike', 7000, 'isgal'); setTimeout(() => c.aktif && this.asama === 'rehine' && this._telsiz(this.bos ? ['Kasabaya girdiler ama sokaklar boş. Halk içeride, sağlam.', 'Dükkânları kırıyorlar. Girip atın şunları dışarı.'] : ['Kasabayı aldılar. İnsanları meydana dizmişler, dürbünle görüyorum.', 'Acele et ama aptallık etme. İçeride bizim insanımız var, füze falan atma oraya.']), 6000); c._oturumKaydet?.(); } else if (this.t > 20 && !this.birlik.length) this._kurtuldu(false); else if (this.t > 170 && this.birlik.length < 3) { /* kol dağıldı: kalanlar geri kaçar */ this.asama = 'cekilme'; this.t = 0; for (const q of this.birlik) { q.garnizon = null; q.geriCekil = true; q._hedefSec?.(); } c.hud.bildirim('KOL DAĞILDI', 'Kalanlar kasabaya varamadan geri dönüyor', 'basari', 5000, 'isgal'); } else if (this.t > 300) { for (const q of this.birlik) if (q.konum.z < 176) { const y = this.D.yolAgi.acikYer(rastgele(-40, 40), 186, 10, true); if (y && y.distanceTo(c.oyuncu.konum) > 40) q.konum.copy(y); } this.t = 240; } }
    else if (this.asama === 'rehine') {
      if (!this._kasabada.length && !this.temiz) { this.temiz = true; this._tz = 0; this.D.alarmAyarla(false); if (!this.esirler.length) { this._kurtuldu(!this.bos); return; } c.hud.bildirim('KASABADA DÜŞMAN KALMADI', 'Meydana git, esirlerin bağını çöz', 'basari', 6000, 'isgal'); }
      if (this.temiz) { this._tz += dt; if (this._tz > 150) this._kurtuldu(true); return; } if (this.t > this.sonraki) { this.sonraki = this.t + rastgele(150, 230); this._kayip(); } if ((this._d = (this._d ?? 0) - dt) <= 0) { this._d = 0.5; const o = c.oyuncu.konum, F = c.fuzeler?.duman; if (F && Math.hypot(o.x, o.z - 215) < 330) for (const [x, z] of this._duman ?? []) F.ekle(x + isaretliRastgele(1), this.D.yukseklik(x, z) + 5.5, z + isaretliRastgele(1), isaretliRastgele(0.5), rastgele(2.4, 4), isaretliRastgele(0.5), rastgele(3, 6), rastgele(8, 13), 0.06); }
      if (this.t > 780) { this.asama = 'cekilme'; this.t = 0; for (const q of this.birlik) { q.garnizon = null; q.geriCekil = true; q._hedefSec?.(); } this._halkiGeriAl(); c.hud.bildirim('KASABAYI BIRAKIP GİDİYORLAR', 'Ne bulduysa yüklenmişler, kuzeye dönüyorlar', 'uyari', 7000, 'isgal'); }
    } else if (this.asama === 'cekilme') { for (const q of this.birlik) if (q.konum.z < -150) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } if (!this.birlik.length || this.t > 260) { for (const q of this.birlik) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } this.birlik.length = 0; if (this.talan) this._bitir(); else { this.asama = 'yok'; this.D.alarmAyarla(false); if (!this.bayrakYok) this._hattiAc(); } } }
    if (this.asama === 'yara' && (c.takvim?.gun ?? 1) >= this.talanGun) { this.asama = 'yok'; this._talanKaldir(); c.hud.bildirim('KASABA TOPARLANDI', 'Dükkânlar yeniden açık', 'basari', 5000, 'isgal'); }
    if (this.bayrakYok && !this.surer && !this._cekiliyor && (this._ha = (this._ha ?? 200) - dt) <= 0) { this._ha = rastgele(200, 320); this._telsiz([rastgeleSec(HATIRLAT)]); }
  }
  /** F: kasaba temizse hepsi birden, değilse yanında durduğun esir. */
  coz(s = null) {
    if (this.asama !== 'rehine') return; if (this.temiz) { this._kurtuldu(true); return; } const i = this.esirler.indexOf(s); if (i < 0) return; this.esirler.splice(i, 1); this.cozulen = (this.cozulen ?? 0) + 1; const k = s.konum.clone(); s.esirBirak?.(); s.konum.copy(k);
    /* en yakın kapıya kaçar; düşman çekilene kadar orada kalır */ s.panikSure = 900; s.siginiyor = this._siginak(k); s.sohbetSure = 0; const c = this.c; ses.sarjor?.('kurma', k); c.hud.altyazi(`${s.ad}: ${rastgeleSec(['Allah razı olsun evladım.', 'Ellerim uyuşmuş... Sağ ol, sağ ol!', 'Ötekileri de çöz, ne olur.', 'Eve koşuyorum, sen dikkat et!'])}`, 2600);
    if (!this.esirler.length) { c.hud.bildirim('ESİRLERİN HEPSİ KURTULDU', 'Kasabadaki düşmanı temizle', 'basari', 5200, 'isgal'); c._oturumKaydet?.(); }
  }
  _siginak(k) { let en = null, u = 1e9; for (const q of this.D.kapilar?.kapilar ?? this.D.kapilar?.liste ?? []) { const d = Math.hypot(q.konum.x - k.x, q.konum.z - k.z); if (d > 9 && d < u && q.konum.z > 176) { u = d; en = q.konum; } } return en ? en.clone() : V(k.x + 24, 0, k.z + 10); }
  /** true: hepsi çözülebilir; Sehirli: yalnız bu kişi; null: yok. */
  get cozulur() { if (this.asama !== 'rehine') return null; const o = this.c.oyuncu.konum; if (this.temiz) return Math.hypot(o.x - MEYDAN.x, o.z - MEYDAN.z) < 8.5 ? true : null; let en = null, u = 2.4; for (const s of this.esirler) { const d = Math.hypot(s.konum.x - o.x, s.konum.z - o.z); if (d < u) { u = d; en = s; } } return en; }
  /** Ekrandaki yol işareti. */
  get isaret() { if (this.perde && this.perde !== 'kol' || this.yarim) return [this.gonder, 'GÖNDER']; if (this.asama === 'rehine') return [V(MEYDAN.x, this.D.yukseklik(MEYDAN.x, MEYDAN.z), MEYDAN.z), this.temiz ? 'ESİRLERİ ÇÖZ' : this.esirler.length ? 'ESİRLER, yanlarına git' : 'KASABA']; if (this.bayrakYok) return [this.gonder, 'GÖNDER']; return null; }
  _kurtuldu(esirli) { const girdi = esirli || this.asama === 'rehine', c = this.c, n = this.esirler.length + (this.cozulen ?? 0); this.cozulen = 0; for (const s of c.halk?.siviller ?? []) if (s.panikSure > 60) s.panikSure = 4; this._halkiGeriAl(); oyun.paraEkle?.(6000, 'kurtulus'); c.hud.gunDuyurusu?.('KÖZLÜPINAR', 'KASABA KURTULDU', esirli && n ? `${n} kişi meydandan sağ çıktı` : girdi ? 'Halktan kimseye dokunamadılar' : 'Kasabaya giremediler'); this._telsiz(this.bayrakYok ? [girdi ? 'Kasaba temiz, eline sağlık.' : 'Kasabaya giremediler, eline sağlık.', 'Şimdi göndere git. O bezi indir, bizimkini çek.'] : [girdi ? 'Kasaba temiz, eline sağlık.' : 'Kasabaya giremediler, eline sağlık.']); this.bos = false; if (!esirli && this.asama === 'yuruyus') { this._talanKaldir(); this.asama = 'yok'; if (!this.bayrakYok) this._hattiAc(); this._anit(); c._oturumKaydet?.(); return; } this._bitir(); }
  /** Her şeyi eski hâline döndürür (hile paneli). */
  duzelt() { const depo = this.D.depo; for (const q of this.birlik) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } this.birlik.length = 0; this.sifirla(); if (depo.bayrakDusman) depo.bayragiGeriCek(); depo.bayrakSeviye = 1; this.D.alarmAyarla(false); this._hattiAc(); }
  _bitir() { this.D.alarmAyarla(false); this.temiz = false; this.asama = 'yara'; this.t = 0; this.talanGun = (this.c.takvim?.gun ?? 1) + 2; this._anit(); if (!this.bayrakYok) this._hattiAc(); this.c._oturumKaydet?.(); }

  /* ---------------- görünüm: talan ve anıt ---------------- */
  _talanKur() {
    if (this.talan) return; const D = this.D; this._duman = [[-34, 248], [16, 227], [53, 202]]; this.talan = parca((K) => {
      const y = (x, z) => D.zemin?.(x, D.yukseklik(x, z) + 1.2, z) ?? D.yukseklik(x, z); let s = 7; const r = (a, b) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a); };
      for (const x0 of [-68, -56, -44, -37, -31, -26, -22, -16, -10, -3, 3, 8, 13, 17, 21, 25, 30, 35, 42, 54, 61, 66]) for (const z0 of [209.2, 211.6, 218.4, 220.6]) { if (r(0, 1) < 0.36) continue; const x = x0 + r(-2, 2), z = z0 + r(-0.6, 0.6), yy = y(x, z), t = r(0, 9) | 0; K.it(x, yy, z, r(0, 6)); if (t === 0) { K.kutu(0.7, 0.45, 0.5, 0, 0.22, 0, 'tahta', 0x8a6a45, { rz: r(-0.4, 0.4) }); K.kutu(0.6, 0.04, 0.12, 0.7, 0.03, 0.2, 'tahta', 0x7a5a38, { ry: 0.5 }); } else if (t === 1) { K.kutu(0.42, 0.05, 0.42, 0, 0.24, 0.1, 'cila', 0x8a5a30, { rx: 1.3 }); for (const q of [-1, 1]) K.kutu(0.04, 0.04, 0.45, q * 0.18, 0.1, -0.1, 'cila', 0x8a5a30); } else if (t === 2) for (let i = 0; i < 9; i++) K.kutu(0.21, 0.004, 0.29, r(-0.9, 0.9), 0.012 + i * 0.002, r(-0.7, 0.7), 'saten', i % 3 ? 0xe9e2cc : 0xc9bfa4, { ry: r(0, 3) }); else if (t === 3) for (let i = 0; i < 8; i++) K.kure(r(0.05, 0.09), r(-0.8, 0.8), 0.07, r(-0.6, 0.6), 'saten', [0xc2402a, 0xd98a2a, 0x7a9a3a][i % 3], { s: 8 }); else if (t === 5) { /* devrilmiş raf */ for (const q of [-0.45, 0.45]) K.kutu(0.05, 0.05, 1.9, q, 0.3, 0, 'saten', 0x9aa0a0, { rx: 0.06 }); for (let i = 0; i < 4; i++) K.kutu(0.9, 0.42, 0.03, 0, 0.24, -0.85 + i * 0.56, 'saten', 0xc9cdc9); for (let i = 0; i < 7; i++) K.silindir(0.045, 0.045, 0.12, r(-0.9, 0.9), 0.05, r(-1.2, 1.2), 'saten', [0xb5342b, 0x3a6a8a, 0xd9b23a][i % 3], { rz: PI / 2, ry: r(0, 3), s: 8 }); } else if (t === 6) { /* ters masa */ K.kutu(1.3, 0.05, 0.8, 0, 0.03, 0, 'cila', 0x6a4526); for (const a of [-0.58, 0.58]) for (const q of [-0.33, 0.33]) K.kutu(0.06, 0.68, 0.06, a, 0.38, q, 'cila', 0x5a3a20, { rz: r(-0.08, 0.08) }); } else if (t === 7) { /* un çuvalı dökülmüş */ K.kure(0.34, 0, 0.16, 0, 'kumas', 0xc9b48a, { s: 10, o: [1, 0.55, 1] }); K.silindir(0.85, 0.85, 0.012, 0.5, 0.012, 0.2, 'duz', 0xe8e2d4, { s: 14 }); } else if (t === 8) { /* cam kırığı ve pervaz */ for (let i = 0; i < 16; i++) K.kutu(r(0.05, 0.22), 0.006, r(0.04, 0.16), r(-1.2, 1.2), 0.012, r(-0.6, 0.6), 'cam', 0xbcd8dc, { ry: r(0, 3) }); K.kutu(1.7, 0.05, 0.07, 0, 0.05, 0.1, 'cila', 0x7a2f28, { ry: 0.35 }); } else { K.kutu(1.1, 0.03, 0.7, 0, 0.03, 0, 'kumas', 0x8a3a30); K.kutu(0.5, 0.2, 0.3, 0.6, 0.1, 0.3, 'kumas', 0xc2ab7e, { ry: 0.4 }); } K.cek(); }
      for (let i = 0; i < 26; i++) { const x = r(-60, 60), z = r(210.5, 219.5); K.silindir(0.035, 0.05, 0.16, x, y(x, z) + 0.04, z, i % 2 ? 'saten' : 'cam', i % 2 ? 0x7d8a58 : 0x9fd0c0, { rz: PI / 2, ry: r(0, 3), s: 7 }); }
    }, { ad: 'talan' });
    /* yakılmış araçlar: aynı araba, isli */
    const y = (x, z) => D.zemin?.(x, D.yukseklik(x, z) + 1.2, z) ?? D.yukseklik(x, z), yanik = parca((K) => { for (const [x, z, a] of [[-28, 214, 0.5], [30, 217, 2.2], [2, 212.6, 1.2]]) { K.it(x, y(x, z) - 0.07, z, a); binek(K, 0x6a5a4c, ''); K.silindir(2.6, 2.6, 0.01, 0, 0.09, 0, 'duz', 0x4a3f38, { s: 20 }); K.cek(); } }, { ad: 'yanik' });
    yanik.traverse((n) => { const c = n.geometry?.attributes?.color; if (!c) return; for (let i = 0; i < c.array.length; i++) c.array[i] *= 0.13; c.needsUpdate = true; }); this.talan.add(yanik); D.kasaba.nesne.add(this.talan);
  }
  _talanKaldir() { this._duman = null; if (this.talan) { this.D.kasaba.nesne.remove(this.talan); this.talan.traverse((n) => n.geometry?.dispose?.()); this.talan = null; } }
  /** Meydanda, şehit düşenler için küçük bir köşe. */
  _anit() {
    if (this.anit) { this.D.kasaba.nesne.remove(this.anit); this.anit.traverse((n) => n.geometry?.dispose?.()); this.anit = null; } if (!this.sehitler.length) return; const L = this.sehitler, D = this.D, x0 = MEYDAN.x + 8.6, z0 = MEYDAN.z + 7.4, y = D.zemin?.(x0, D.yukseklik(x0, z0) + 1.2, z0) ?? D.yukseklik(x0, z0);
    this.anit = parca((K) => { K.it(x0, y, z0, PI); K.kutu(2.6, 0.16, 0.9, 0, 0.08, 0, 'mermer', 0x8b8d88); K.kutu(1.9, 1.15, 0.14, 0, 0.73, -0.1, 'mermer', 0x3a3d40); K.kutu(1.96, 0.05, 0.2, 0, 1.33, -0.1, 'mermer', 0x8b8d88); for (let i = 0; i < 11; i++) { const x = -1.0 + i * 0.2, q = (i * 37 % 10) / 10; K.cubuk([x, 0.16, 0.2 + q * 0.12], [x + 0.03, 0.42 + q * 0.1, 0.12], 0.007, 'duz', 0x3f6a34, { s: 4 }); K.kure(0.035, x + 0.03, 0.44 + q * 0.1, 0.12, 'saten', 0xc22a26, { s: 7 }); } for (const s of [-1, 1]) K.kure(0.05, s * 1.12, 0.24, 0.24, 'isik', 0xffc26a, { s: 8 }); K.cek(); }, { ad: 'anit' });
    const t = document.createElement('canvas'); t.width = 512; t.height = 300; const g = t.getContext('2d'); g.fillStyle = '#383b3e'; g.fillRect(0, 0, 512, 300); g.fillStyle = '#d8c48a'; g.textAlign = 'center'; g.font = '700 30px "Saira Condensed", sans-serif'; g.fillText('ŞEHİTLERİMİZ', 256, 48); g.fillRect(156, 62, 200, 2); g.font = '600 32px "Saira Condensed", sans-serif'; L.forEach((s, i) => g.fillText(s, 256, 112 + i * 46));
    const T = new THREE.CanvasTexture(t); T.colorSpace = THREE.SRGBColorSpace; const yz = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.05), new THREE.MeshLambertMaterial({ map: T })); yz.position.set(x0, y + 0.75, z0 + 0.025); yz.rotation.y = PI; this.anit.add(yz); D.kasaba.nesne.add(this.anit); this._anitYeri = V(x0, y, z0);
  }

  /* ---------------- kayıt ---------------- */
  durumuVer() { return { a: this.asama, t: Math.round(this.t), b: this.bayrakYok, s: this.sehitler, d: this.devriye, g: this.talanGun, n: this.birlik.length, q: Math.round(this.sonraki ?? 0) }; }
  durumuYukle(k) {
    this.sifirla(); const depo = this.D.depo; if (depo.bayrakDusman) depo.bayragiGeriCek(); if (!k) return; if (k.b) { depo.dusmanBayragiCek(); depo.bayrakDusman = true; depo.bayrakSeviye = 1; } this.sehitler = [...(k.s ?? [])]; for (const s of [...(this.c.halk?.siviller ?? [])]) if (this.sehitler.includes(s.ad)) this._uzaklastir(s); this.talanGun = k.g ?? 0; this.devriye = k.d ?? 0; this.asama = k.a ?? 'yok'; this.t = k.t ?? 0; this.sonraki = k.q || 200; this._anit(); if (this.asama === 'yara') this._talanKur(); const nobetci = () => { for (let i = 0; i < 3; i++) { const g = this.gonder, y = this.D.yolAgi.acikYer(g.x + isaretliRastgele(7), g.z + isaretliRastgele(7), 9, true); if (y) { const q = this.c.dalgalar.dogurTur('piyade', y.clone()); this._isgalci(q); q.garnizon = y.clone(); } } };
    if (!this.surer) { this.c.dalgalar.isgalde = this.bayrakYok; if (this.bayrakYok) nobetci(); return; }
    this.c.dalgalar.isgalde = true; if (this.asama === 'cekilme') { this._talanKur(); this._bitir(); return; } const d = this.c.dalgalar; for (let i = 0; i < Math.max(4, k.n ?? 8); i++) { const y = this.asama === 'rehine' ? this.D.yolAgi.acikYer(MEYDAN.x + Math.sin(i * 1.9) * 10, MEYDAN.z + Math.cos(i * 1.9) * 8, 9, true) : this.D.yolAgi.acikYer(isaretliRastgele(10), 110 + i * 2, 9, true); if (y) this._isgalci(d.dogurTur(rastgeleSec(['piyade', 'agirSilah', 'komando']), y.clone())); } if (this.asama === 'rehine') { this._topla(); this._talanKur(); }
  }
}
