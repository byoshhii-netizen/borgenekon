/* ============================================================
   Gorevler.js — HAREKÂT GÖREVLERİ

   Serbest modda gün hedefi yok. Garnizon Komutanlığı'ndaki
   harekât subayı iş verir; istersen alırsın, istersen kendi
   kafana göre takılırsın. Alınan görev saatin altında yazar.
   ============================================================ */
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';

const tesis = (id, ad, odul, soz) => ({ k: 'tesis-' + id, ad, odul, soz, sart: (c) => c.maresal.tesis(id)?.can > 0, bitti: (c) => c.maresal.tesis(id)?.can <= 0, yer: (c) => c.maresal.tesis(id)?.konum });
const rampaVar = (c) => Object.keys(c.fuzeler.rampa).some((k) => k !== 'gokboru' && c.kuvvet.acik(k));
export const GOREVLER = [
  tesis('radar', 'Volkarya radarını sustur', 4200, 'Pistin batı ucunda bir radarları var, dönüp duruyor. O durursa uçağımız rahat eder. Füzeyle de olur, elle de.'),
  tesis('yakit', 'Akaryakıt deposunu yak', 5000, 'Drenova\'nın doğusunda dört tank var. Yakıt biterse uçak kalkmaz, kamyon yürümez. Gerisini siz bilirsiniz Başkanım.'),
  tesis('cephane', 'Cephaneliklerini uçur', 5200, 'Kışlalarının arkasında iki sığınak. İçi dolu. Boşalırsa iki hafta mermi bulamazlar.'),
  tesis('telsiz', 'Telsiz direğini kes', 3800, 'Otuz metre direk. Düşerse iki gün birbirlerini bulamazlar.'),
  { k: 'avci', ad: 'Yirmi beş düşman etkisiz', odul: 3000, soz: 'Hat son günlerde kalabalık. Yirmi beş kişi eksilirse nefes alırız.', bas: () => ({ n: oyun.oturum.kill ?? 0 }), bitti: (c, b) => (oyun.oturum.kill ?? 0) - b.n >= 25, ilerleme: (c, b) => `${Math.min(25, (oyun.oturum.kill ?? 0) - b.n)} / 25` },
  { k: 'fuze', ad: 'Üç füze atışı yap', odul: 2800, soz: 'Füze üssü boşuna durmasın. Üç atış yapın, ekip elini alıştırsın.', sart: (c) => rampaVar(c), bas: (c) => ({ n: c.fuzeler.atilan }), bitti: (c, b) => c.fuzeler.atilan - b.n >= 3, ilerleme: (c, b) => `${Math.min(3, c.fuzeler.atilan - b.n)} / 3` },
  { k: 'ekip', ad: 'Bir teknisyen, bir koordinatör gönder', odul: 3500, soz: 'Füze üssünde adam eksik. Kışlada Yüzbaşı İlker\'e söyleyin, bir teknisyen, bir koordinatör yollasın.', sart: (c) => rampaVar(c) && !(c.fuzeler.koordinator && Object.values(c.fuzeler.rampa).some((r) => r.teknisyen)), bitti: (c) => !!c.fuzeler.koordinator && Object.values(c.fuzeler.rampa).some((r) => r.teknisyen) },
  { k: 'atom', ad: 'Enstitüden bir parça getir', odul: 6000, soz: 'Atom merkezindekiler benden çok şey istiyor, benim adamım yok. Drenova\'daki enstitüden bir parça gelirse gerisini onlar bilir.', sart: (c) => Object.values(c.atomGorevi.durum).includes('dusman'), bas: (c) => ({ n: c.atomGorevi.takili }), bitti: (c, b) => c.atomGorevi.takili > b.n, yer: () => ({ x: 207, z: -640 }) },
  { k: 'mevcut', ad: 'Hattın mevcudunu yirmi ikiye çıkar', odul: 2600, soz: 'Hatta adam az. Kışlanın önünde bekleyen çocuklar var, sağ tıkla işaret edin yürüsünler. Yirmi iki kişi olsa yeter.', sart: (c) => c.birlik.askerler.filter((a) => a.durumKodu !== 'sehit').length < 22, bitti: (c) => c.birlik.askerler.filter((a) => a.durumKodu !== 'sehit').length >= 22, ilerleme: (c) => `${c.birlik.askerler.filter((a) => a.durumKodu !== 'sehit').length} / 22` }
];

export class Gorevler {
  constructor(c) { this.c = c; this.simdi = null; this.biten = []; }
  teklif(n = 3) { const L = GOREVLER.filter((g) => g.k !== this.simdi?.g.k && (g.sart?.(this.c) ?? true) && this.biten.at(-1) !== g.k); return L.sort((a, b) => this.biten.filter((x) => x === a.k).length - this.biten.filter((x) => x === b.k).length || Math.random() - 0.5).slice(0, n); }
  al(g) { this.simdi = { g, b: g.bas?.(this.c) ?? {} }; ses.arayuz('bildirim'); this.c.hud.bildirim('GÖREV ALINDI', g.ad, 'basari', 4200, 'gorev'); const y = g.yer?.(this.c); if (y) this.c.harita.isaretEkle(y.x, y.z); this._yaz(); }
  birak() { this.simdi = null; this._yaz(); }
  _yaz() { const s = this.simdi, i = s && s.g.ilerleme?.(this.c, s.b); const ol = this.c.olaylar?.baslik; this.c.hud.gorevBasligi(ol ? ol : s ? s.g.ad + (i ? ` · ${i}` : '') : ''); }
  guncelle(dt) { if ((this._t = (this._t ?? 0) - dt) > 0) return; this._t = 1; if (!this.simdi) return; const { g, b } = this.simdi; if (g.bitti(this.c, b)) this.tamamla(); else this._yaz(); }
  tamamla() { if (!this.simdi) return false; const { g } = this.simdi; this.biten.push(g.k); if (this.biten.length > 30) this.biten.shift(); this.simdi = null; oyun.paraEkle(g.odul, 'gorev'); ses.arayuz('satin'); this.c.hud.bildirim('GÖREV TAMAM', `${g.ad} · +${g.odul.toLocaleString('tr-TR')} ₺`, 'basari', 6000, 'gorev'); this._yaz(); return true; }
  durumuVer() { return { s: this.simdi && [this.simdi.g.k, this.simdi.b], b: this.biten }; }
  durumuYukle(k) { this.simdi = null; this.biten = k?.b ?? []; const g = k?.s && GOREVLER.find((x) => x.k === k.s[0]); if (g) this.simdi = { g, b: k.s[1] ?? {} }; this._yaz(); }
}
