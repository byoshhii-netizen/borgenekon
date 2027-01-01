/* ============================================================
   Ictima.js — İÇTİMA VE GÜNLÜK TERFİ

   Telsizden "içtima" denince askerler seçilen sahaya koşar,
   manga manga dizilir, hazır olda bekler. Manga komutanı tekmil
   verir. Kürsüde F: selam, rahat, konuşma, terfi töreni, dağıl.

   Her gün üç asker terfi ettirmek komutanın görevidir. İlk üç
   terfi geri çevrilmez; gün eksik biterse itibar düşer.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { sonrakiRutbe } from '../entities/Rutbeler.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const GUNLUK_TERFI = 3;
const KONUSMA = [
  { ad: 'Moral ver', not: 'Bu toprak bize emanet', soz: ['Bu hat sizin sayenizde duruyor. Arkanızda uyuyan bir kasaba var, onu unutmayın.', 'Karşıdakiler kalabalık olabilir. Ama bizim döneceğimiz bir ev var, onların yok.'], m: 0.12, i: 0.8, cevap: ['Sağ ol!', 'Vatan sağ olsun!'] },
  { ad: 'Disiplin iste', not: 'Nöbet, temizlik, emir', soz: ['Nöbette uyuyan, silahını kirli bırakan karşısında beni bulur. Herkes işini yapacak.', 'Emir tekrarlanmaz. Duyan yapar, duymayan sorar.'], m: 0.03, i: 0.2, itaat: 0.12, cevap: ['Emredersiniz paşam!'] },
  { ad: 'Şehitleri an', not: 'Bir dakika sessizlik', soz: ['Aramızdan ayrılanlar için bir dakika susalım. Adlarını siz bilirsiniz.'], m: 0.08, i: 1.2, sus: true, cevap: ['Ruhları şad olsun.'] },
  { ad: 'İzin sözü ver', not: 'Tutmazsan unutmazlar', soz: ['Bu baskını da atlatalım, sırayla memlekete göndereceğim sizi.'], m: 0.2, i: 0.4, soz2: true, cevap: ['Sağ ol paşam!', 'Allah razı olsun paşam!'] }
];

export class Ictima {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.S = this.D.cezaAlani?.ictima ?? []; this.sifirla(); }
  sifirla() { this.bitir(); this.bugun = 0; this.gun = 0; this.izin = 0; this._uy = 0; }
  bitir() { for (const a of this.L ?? []) { if (a._ict !== this) continue; a._ict = null; a._durus = null; if (a._selamAktif) a.selamiBoz(); if (a.canli && a.durumKodu === 'gorevde' && this.c.birlik) { this.c.birlik.emriKaldir?.(a); } } this.L = []; this.hal = null; this.no = -1; }

  /* ---------------- çağrı ---------------- */
  /** @param {number} no saha @param {object[]|null} L yoksa bütün birlik. @returns {string|null} engel */
  topla(no, L = null) {
    const c = this.c, S = this.S[no]; if (!S) return 'Böyle bir içtima alanı yok.'; if (c.online?.acik) return 'Çevrimiçinde içtima yok.'; if (c.dalgalar.aktifDusmanlar.length || c.isgal?.surer) return 'Temas var paşam, şimdi içtima olmaz.';
    const A = (L?.length ? L : c.birlik.askerler).filter((a) => a.canli && a.durumKodu === 'gorevde' && !a.arac && !a.siginakIzni && !a.tulum && !a.ceza && !a._yanK && !a.hedefDusman); if (!A.length) return 'Gelebilecek asker yok.'; this.bitir();
    A.sort((a, b) => (a.manga ?? 1) - (b.manga ?? 1) || (b.kimlik?.rutbe?.sira ?? 0) - (a.kimlik?.rutbe?.sira ?? 0)); this.L = A; this.no = no; this.hal = 'geliyor'; this.t = 0; this.tekmil = false;
    /* sıra: en önde manga komutanları, arkada mangalar; boy hizası bozulmaz */ const n = A.length, en = Math.min(10, Math.max(4, Math.ceil(Math.sqrt(n * 2.6)))), ar = 1.35; A.forEach((a, i) => { const s = Math.floor(i / en), k = i % en, dolu = Math.min(en, n - s * en), x = (k - (dolu - 1) / 2) * ar, z = 1.6 - s * 1.5, p = S.ic(x, z); if (a._selamAktif) a.selamiBoz(); a._sm && (a._sm.kes = true); c.birlik.emirVer(a, 'konumlan', V(p.x, S.y, p.z), S.yon); a.sohbette = false; a._ict = this; a._ictY = p; a._ictV = false; });
    ses.siren && ses.arayuz('sec'); c.hud.altyazi(`TELSİZ: Bütün birlik ${S.ad.toLocaleLowerCase('tr-TR')} sahasında içtimaya!`, 3200); return null;
  }
  _hepsi(tur) { for (const a of this.L) if (a._ictV) { if (tur === 'selam') { a._durus = null; a.selamDur(true); } else { if (a._selamAktif) a.selamiBoz(); a._durus = { tur }; } } }

  guncelle(dt) {
    const c = this.c; if (!this.L?.length) return; this.t += dt; this.L = this.L.filter((a) => a.canli && a.durumKodu === 'gorevde' && a._ict === this && !a.arac); if (!this.L.length) { this.hal = null; return; } if (c.dalgalar.aktifDusmanlar.length || c.isgal?.surer) { c.hud.birlikSesi?.(this.L[0].ad, 'Baskın! Mevzilere!'); this.bitir(); return; }
    const S = this.S[this.no]; let v = 0; for (const a of this.L) { const u = Math.hypot(a.konum.x - a._ictY.x, a.konum.z - a._ictY.z); if (a._ictV) { v++; continue; } if (u < 0.55 || (this.t > 70 && c.oyuncu.konum.distanceTo(a.konum) > 30)) { a._ictV = true; a.konum.set(a._ictY.x, S.y, a._ictY.z); a.yaw = S.yon; a.hiz.set(0, 0, 0); a._durus = { tur: 'hazirol' }; v++; } }
    if (this.hal === 'geliyor' && (v === this.L.length || (this.t > 75 && v > this.L.length * 0.7))) { this.hal = 'hazir'; this.t = 0; c.hud.bildirim('İÇTİMA HAZIR', `${S.ad} sahasında ${v} asker seni bekliyor`, 'basari', 5000, 'ictima'); }
    if (this.hal === 'hazir') { const u = Math.min(c.oyuncu.konum.distanceTo(S.merkez), c.oyuncu.konum.distanceTo(S.kursu)); if (!this.tekmil && u < 13) { this.tekmil = true; const b = this.L[0]; c.hud.birlikSesi?.(b.ad, `Birlik ${v} asker mevcuduyla emir ve görüşlerinize hazırdır paşam!`); this._hepsi('selam'); this.sel = 5; } if (this.sel > 0 && (this.sel -= dt) <= 0) this._hepsi('hazirol'); if (this.t > 420 && u > 60) { c.hud.birlikSesi?.(this.L[0].ad, 'Paşam gelmediniz, birliği dağıtıyorum.'); this.bitir(); } }
  }

  /* ---------------- kürsü ---------------- */
  kursu(no) {
    const c = this.c, S = this.S[no], bura = this.no === no && this.L?.length, H = c.hizliSecim; if (!bura) { H.ac({ baslik: `${S.ad} içtima alanı`, secenekler: [{ ad: 'Bütün birliği içtimaya çağır', is: () => { const h = this.topla(no); if (h) { ses.arayuz('hata'); c.hud.altyazi(h, 2400); } } }, { ad: 'Vazgeç' }] }); return; }
    H.ac({ baslik: this.hal === 'geliyor' ? 'Askerler toplanıyor' : `${this.L.length} asker karşında`, secenekler: [{ ad: 'Dikkat, selam dur', is: () => { this._soz('Dikkat! Selam dur!'); this._hepsi('selam'); this.sel = 0; } }, { ad: 'Hazır ol', is: () => { this._soz('Hazır ol!'); this._hepsi('hazirol'); } }, { ad: 'Rahat', is: () => { this._soz('Rahat!'); this._hepsi('rahat'); } }, { ad: 'Konuşma yap', not: this._konustu === c.takvim?.gun ? 'Bugün konuştun' : 'Günde bir kez etkiler', is: () => H.ac({ baslik: 'Ne söyleyeceksin?', secenekler: KONUSMA.map((k) => ({ ad: k.ad, not: k.not, is: () => this._konus(k) })) }) }, { ad: 'Terfi töreni', not: `Bugün ${this.bugun}/${GUNLUK_TERFI}`, is: () => this.toren() }, { ad: 'Dağıl', is: () => { this._soz('Dağılabilirsiniz!'); this.c.hud.birlikSesi?.(this.L[0]?.ad ?? '', 'Sağ ol!'); this.bitir(); } }] });
  }
  _soz(m) { this.c.hud.altyazi('SEN: ' + m, 1900); ses.isabet?.('metal', this.c.oyuncu.konum); }
  _konus(k) { const c = this.c, g = c.takvim?.gun ?? 1; this._soz(rastgeleSec(k.soz)); this._hepsi(k.sus ? 'hazirol' : 'rahat'); setTimeout(() => { if (c.aktif && this.L?.length) { c.hud.birlikSesi?.('Birlik', rastgeleSec(k.cevap)); } }, k.sus ? 6000 : 3200); if (this._konustu === g) return; this._konustu = g; for (const a of this.L) a.moral = kistir((a.moral ?? 1) + k.m, 0.3, 1.5); c.itibar?.degis(k.i, 'İçtimada konuştun'); if (k.itaat) c.itaat?.pekistir?.(k.itaat); if (k.soz2) this.izin = g + 3; }

  /* ---------------- terfi ---------------- */
  adaylar(L = this.c.birlik?.askerler ?? []) { return L.filter((a) => a.canli && a.durumKodu === 'gorevde' && a.sicil && sonrakiRutbe(a) && !a.ceza).sort((a, b) => b.sicil.oldurme * 3 + b.sicil.baskin + b.sicil.kurtarma * 4 - (a.sicil.oldurme * 3 + a.sicil.baskin + a.sicil.kurtarma * 4)); }
  toren() {
    const c = this.c, A = this.adaylar(this.L?.length ? this.L : undefined).slice(0, 8); if (!A.length) { c.hud.altyazi('Terfi edecek asker yok.', 2000); return; } c.hizliSecim.ac({ baslik: `Kim terfi etsin? Bugün ${this.bugun}/${GUNLUK_TERFI}`, secenekler: [...A.map((a) => ({ ad: a.ad, not: `${sonrakiRutbe(a).ad ?? 'üst rütbe'}, ${a.sicil.oldurme} düşman, ${a.sicil.baskin} baskın`, is: () => { this.terfi(a); if (this.bugun < GUNLUK_TERFI) setTimeout(() => this.L?.length && c.aktif && this.toren(), 900); } })), { ad: 'Bitir' }] });
  }
  /** Günün ilk üç terfisi paşa takdiridir, geri çevrilmez. */
  terfi(a) { const c = this.c, n = sonrakiRutbe(a); if (!n) return false; a.rutbeVer(n); c.birlik.olaylar.terfi?.(a, false); if (a._ict === this) { a._durus = null; a.selamDur(true); setTimeout(() => { if (a._ict === this && a.canli) { a.selamiBoz(); a._durus = { tur: 'hazirol' }; } }, 3500); } setTimeout(() => a.canli && c.hud.birlikSesi?.(a.ad, rastgeleSec(['Sağ olun paşam, layık olacağım!', 'Vatana millete hayırlı olsun paşam!', 'Yüzünüzü kara çıkarmam paşam.'])), 500); ses.arayuz('satinAlma'); return true; }
  /** Her terfi buradan sayılır (Frontline terfi olayı). */
  terfiOldu(kendi) { if (kendi) return; this.bugun++; if (this.bugun === GUNLUK_TERFI) this.c.hud.bildirim('GÜNÜN TERFİLERİ TAMAM', 'Üç asker terfi etti', 'basari', 3600, 'terfi'); }
  get hakVar() { return this.bugun < GUNLUK_TERFI; }
  gunBitti() { const c = this.c, ek = GUNLUK_TERFI - this.bugun, var_ = Math.min(ek, this.adaylar().length); this.bugun = 0; if (this.izin && c.takvim.gun >= this.izin) { this.izin = 0; c.itibar?.degis(-3, 'Tutmadığın izin sözü', true); c.hud.birlikSesi?.(c.birlik.askerler.find((a) => a.canli)?.ad ?? 'Er', 'Paşam, izin demiştiniz. Kimse gitmedi.'); } if (var_ <= 0) return; c.itibar?.degis(-1.5 * var_, 'Yapılmayan terfiler', true); for (const a of c.birlik.askerler) if (a.canli) a.moral = kistir((a.moral ?? 1) - 0.03 * var_, 0.3, 1.5); c.hud.bildirim('TERFİLER EKSİK KALDI', `Dün ${var_} asker hak ettiği rütbeyi alamadı`, 'uyari', 5200, 'terfi'); }
  hatirlat() { const c = this.c, s = c.dunya.zaman?.saat ?? 12; if (this.hakVar && s > 17 && this.gun !== c.takvim?.gun && this.adaylar().length) { this.gun = c.takvim?.gun; c.hud.generalMesaji?.(`Başkanım, bugün ${GUNLUK_TERFI - this.bugun} terfi eksik. Gün bitmeden içtimada ya da askerin sicilinden yapmanız gerek.`, { sure: 6500 }); } }
  durumuVer() { return { b: this.bugun, k: this._konustu ?? 0, z: this.izin }; }
  durumuYukle(d) { this.bitir(); this.bugun = d?.b ?? 0; this._konustu = d?.k ?? 0; this.izin = d?.z ?? 0; }
}
