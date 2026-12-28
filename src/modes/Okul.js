/* ============================================================
   Okul.js — OKULDAN KIŞLAYA

   Derslikte bir başçavuş ders anlatır, arkada bir uzman gezer,
   acemiler sıralarda dinler; atölyede ikişer kişi tüfek söker.
   Dersini bitiren acemi kalkar, okulun kapısından çıkar ve
   kışlanın önündeki sıraya girer; yerine yenisi oturur. Kışlanın
   sınırı yoktur, kalabalıklaştıkça yeni mezun seyrekleşir.
   ============================================================ */
import { rastgele, rastgeleSec } from '../core/Utils.js';
import { Sehirli } from '../entities/Civilian.js';

const AD = ['Emir', 'Yiğit', 'Kaan', 'Berat', 'Arda', 'Umut', 'Taha', 'Mirza', 'Efe', 'Doruk', 'Çınar', 'Alp', 'Görkem', 'Tuna', 'Eymen', 'Koray'], SAC = ['#2b1d14', '#19130e', '#4a3322', '#1f1712'];
const LAF = [['Siperde baş yukarıda durulmaz, kask cama benzer.', 'Mermi bitti mi önce yat, sonra şarjör ara.', 'Arkadaşın düştüyse önce ateş, sonra sargı.', 'Tetiği çekme, sık. Sıkınca silah oynamaz.', 'Gece ışık yakan, yerini bağırmış olur.'], ['Not al evladım.', 'Uyuyan var mı orada?', 'Sırtını dik tut.']];
const kisi = (k, ad, ust, bere, selam, konu) => ({ k, ad, tur: 'isci', gor: { asker: true, ust, bere, sac: rastgeleSec(SAC), sacTip: 0 }, tanis: [selam[0]], selam: { her: selam }, konular: konu, veda: ['Sağ olun komutanım.', 'Emredersiniz komutanım.'] });

export class Okul {
  constructor(c) { this.c = c; this.D = c.dunya; this.O = c.dunya.okul; this.L = []; this.t = 15; this.mezun = 0; this.lafT = 8; }
  get aralik() { return (15 + this.c.birlik.adaylar.length * 1.4) * (this.c.itibar?.gonullu ?? 1); }
  _ek(k, yer, oturak) { const s = new Sehirli('isci', this.D, oturak ? { kisi: k, oturak: { konum: yer.konum.clone(), yaw: yer.yaw } } : { kisi: k, yer: { konum: yer.konum.clone(), yaw: yer.yaw, dukkan: 'resmi' } }); s.dogur(yer.konum.clone()); s.konum.copy(yer.konum); s.yaw = s.hedefYaw = yer.yaw; s.okullu = true; s.dukkan = 'resmi'; s.resmi = 'egitim'; this.D.kok.add(s.kok); this.c.halk?.siviller.push(s); return s; }
  _kur() {
    const O = this.O; this.ogretmen = this._ek(kisi('okulBascavus', 'Başçavuş Rıfat', '#545c46', '#22324a', ['Komutanım! Ders dört, siper. Buyurun, arkadan izleyin.', 'Komutanım. Çocuklar iyi, biraz acele ediyorlar o kadar.'], [
      { k: 'nasil', s: 'Çocuklar nasıl?', a: ['Üçte biri çok iyi, üçte biri iyi, üçte biri aç. Öğleden sonra hepsi iyi.', 'Hatta gidince iş başka, onu burada öğretemem. Ama siperde baş eğmeyi öğretirim.'], y: ['Bu dönem fena değil komutanım.'] }, { k: 'sure', s: 'Ne kadar sürüyor eğitim?', a: ['Hepsi aynı gün bitmez. Öğrenen çıkar, sıraya girer. Kışlanın önünde görürsünüz.', 'Er olarak çıkarlar. Gerisi sahada, sizin elinizde.'], y: ['Bitiren çıkıyor komutanım, bekletmiyorum.'] }]), O.tahta); this.uzman = this._ek(kisi('okulUzman', 'Uzman Çavuş Seyit', '#59604a', '#2f3a28', ['Komutanım.', 'Buyurun komutanım, uyuyanı arıyorum.'], [{ k: 'is', s: 'Sen ne iş yapıyorsun burada?', a: ['Arka sıra bende. Uyuyan, konuşan, simit yiyen. Hepsini görürüm.'], y: ['Arka sıra sakin bugün.'] }]), O.arka); this.usta = this._ek(kisi('okulTufekci', 'Tüfekçi Usta Nazmi', '#565e44', '#3a3d38', ['Komutanım hoş geldiniz. Gözü kapalı söktürüyorum bunlara.', 'Yağ kokusuna alışırsınız.'], [{ k: 'silah', s: 'Silahı ne kadar tanıyorlar?', a: ['Önce sök tak, sonra karanlıkta sök tak. Hatta elleri kendisi bulsun diye.'], y: ['Bugünkü rekor kırk iki saniye.'] }]), O.atolye);
    O.sandalyeler.forEach((y, i) => { if (i % 5 === 4) return; const o = this._ogrenci(y, true); o.ders = rastgele(20, 160); }); for (const y of O.atolyeEr) this._ogrenci(y, false);
  }
  _ogrenci(yer, oturur) { const ad = rastgeleSec(AD), s = this._ek(kisi('acemi' + this.L.length, `Acemi er ${ad}`, rastgeleSec(['#666a50', '#6a6d54', '#61664c']), '#5c6349', ['Komutanım! Rahat mı, hazır ol mu, şaşırdım.', 'Emredin komutanım!', 'Ders var komutanım, ama durabilirim.'], [{ k: 'nasil', s: 'Nasıl gidiyor?', a: ['Dördüncü ders komutanım. Koşudan iyi.', 'Annem her akşam arıyor. Buradakiler duymasın diye bahçede konuşuyorum.'], y: ['İyi komutanım, az kaldı.'] }, { k: 'hat', s: 'Hatta gitmeye hazır mısın?', a: ['Başçavuş hazırsın derse hazırım komutanım.', 'Korkuyorum biraz. Söylemesi ayıp mı?'], y: ['Hazırım komutanım.'] }]), yer, oturur), o = { s, ogr: true, yer, oturur, ders: rastgele(40, 200), bos: 0 }; this.L.push(o); return o; }

  guncelle(dt) {
    const c = this.c; if (!this.O || !c.halk) return; if (c.halk !== this._halk) { this._halk = c.halk; this.L.length = 0; this._kur(); } if (c.modAdi !== 'cephe') return; const kapali = c.isgal?.kapali || c.birlik.kirli; for (const o of this.L) { if (o.bos > 0) { o.bos -= dt; if (o.bos <= 0) { o.s.icerde = false; o.ders = rastgele(70, 210); } } else o.ders -= dt; }
    if ((this.t -= dt) <= 0 && !kapali) { this.t = this.aralik * rastgele(0.8, 1.2); const L = this.L.filter((o) => o.oturur && !(o.bos > 0) && o.ders <= 0 && !o.s.oyuncuyaDonuk); const o = L[0]; if (o) { const a = c.birlik._adayUret({ kapi: this.O.cikis, tur: null }); if (a) { o.bos = rastgele(14, 40); o.s.icerde = true; o.s.kok.visible = false; this.mezun++; } } }
    if ((this.lafT -= dt) <= 0) { this.lafT = rastgele(9, 17); const k = c.oyuncu.konum; if (!c.diyalog?.aktif && k.distanceTo(this.O.merkez) < 10) { const arka = Math.random() < 0.25; c.hud.altyazi(`${arka ? 'Uzman Seyit' : 'Başçavuş Rıfat'}: ${rastgeleSec(LAF[arka ? 1 : 0])}`, 3200); } }
  }
  durumuVer() { return { m: this.mezun }; }
  durumuYukle(d) { this.mezun = d?.m ?? 0; }
}
