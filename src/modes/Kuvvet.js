/* ============================================================
   Kuvvet.js — HER ŞEY BAŞTAN SENİN DEĞİL

   Harekât tüfek, birkaç asker ve sivil araçlarla başlar. Tank,
   helikopter, uçak, füze rampaları ve atom programı parayla
   kurulur (Makam › Kuvvet ya da generalin yanında). Gün şartı
   yoktur: tek sınır kasadır. Düşmandan kaçırılan
   araç her zaman kullanılabilir: ganimettir.
   ============================================================ */
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { FUZE_SIRASI } from '../entities/FuzeModel.js';

const R = (k, ad, fiyat, not) => ({ k, ad, fiyat, not, grup: 'Füze üssü', rampa: true });
export const KUVVETLER = [
  { k: 'cip', ad: 'Silahlı cip', fiyat: 2500, grup: 'Kara', not: 'Üstünde makineli olan arazi aracı.' },
  { k: 'zirhli', ad: 'Zırhlı bölük', fiyat: 24000, grup: 'Kara', not: 'Tank ve tırlar. Şoför verebilir, kendin de sürebilirsin.' },
  { k: 'fuzearac', ad: 'Füze ve hava savunma araçları', fiyat: 19000, grup: 'Kara', not: 'Sürüp istediğin yere kurduğun rampalı kamyonlar. Parktaki GÖKPERDE alarmda kendi kurulur.' },
  { k: 'heli', ad: 'Helikopter filosu', fiyat: 14000, grup: 'Hava', not: 'Destek çağır, seni alsın ya da kumandasına kendin geç.' },
  { k: 'ucak', ad: 'Taarruz uçağı', fiyat: 22000, grup: 'Hava', not: 'Telsizle çağırırsın, gösterdiğin yeri vurup döner.' },
  { k: 'pilot', ad: 'Savaş uçağı uçuşu', fiyat: 28000, grup: 'Hava', not: 'Uçağı hangardan alıp kendin kaldırırsın.' },
  R('dolu', 'Dolu rampası', 6500, 'On iki roketlik kamyon rampası. Geçidi döver.'), R('gokboru', 'Gökbörü rampası', 15000, 'Gelen uçağı ve füzeyi kendisi havada vurur.'), R('sahbaz', 'Şahbaz rampası', 12000, 'Nokta hedefe iki güdümlü füze.'), R('alaz', 'Alaz rampası', 17000, 'Düştüğü yeri yakar.'), R('kesisleme', 'Keşişleme rampası', 21000, 'Alçaktan uçar, Drenova\'ya ulaşır.'), R('zelzele', 'Zelzele rampası', 30000, 'Betonu deler, sığınağa işler.'), R('tulpar', 'Tulpar rampası', 42000, 'En ağır balistik füze.'),
  { k: 'tufan', ad: 'Atom programı', fiyat: 75000, grup: 'Atom merkezi', not: 'Atom merkezine başlık yaptırma yetkisi.' }
];
const BUL = Object.fromEntries(KUVVETLER.map((q) => [q.k, q])), TL = (n) => n.toLocaleString('tr-TR') + ' ₺';

export class Kuvvet {
  constructor(cephe) { this.c = cephe; this.var = new Set(); }
  acik(k) { if (this.c.online?.acik) return this.c.online.yetki(k); return !BUL[k] || this.c.modAdi !== 'cephe' || HILE.kuvvet || this.var.has(k) || (k === 'cip' && this.c.egitim?.etkin) || (BUL[k].rampa && HILE.fuzeSinirsiz); }
  /** Açılmamışsa neden ve nasıl açılacağı. */
  engel(k) { if (this.acik(k)) return null; const q = BUL[k]; if (this.c.online?.acik) return `${q.ad} için en az ${this.c.online.gerek(k)} olmalısın.`; return `${q.ad} henüz kurulmadı. Makamdaki Kuvvet sayfasından ${TL(q.fiyat)} ile kurulur, general de sana sunar.`; }
  /** Engel varsa söyler ve true döner. */
  yok(k) { const m = this.engel(k); if (!m) return false; ses.arayuz('hata'); this.c.hud.altyazi(m, 3800); return true; }
  /** Henüz alınmamış, parası yetenler önce: generalin sunduğu liste. */
  sunulan() { return KUVVETLER.filter((q) => !this.acik(q.k)).sort((a, b) => a.fiyat - b.fiyat); }
  aracTuru(a) { if (!a || a.volk) return null; const T = a.T ?? a; const tip = a.tip ?? T.tip; return T.fuze ? 'fuzearac' : tip === 'kalkan' || tip === 'tir' || T.tur === 'tank' ? 'zirhli' : tip === 'cip' ? 'cip' : null; }
  ucusTuru(tip) { return (this.c.online?.acik ? { heli: 'heli', kuzgun: 'heli', jet: 'pilot', vj: 'pilot' } : { heli: 'heli', jet: 'pilot' })[tip] ?? null; }

  al(k) {
    const q = BUL[k]; if (this.var.has(k)) return 'Zaten kurulu.'; if (!oyun.paraHarca(q.fiyat)) return 'Kasada bu iş için yeterli para yok.';
    this.var.add(k); if (q.rampa) { const F = this.c.fuzeler; F.stok[k] = (F.stok[k] ?? 0) + 2; F.yukle(k); } ses.arayuz('satin'); this.c.hud.bildirim(q.ad.toLocaleUpperCase('tr-TR'), 'Emrinizde', 'basari', 4600, 'kuvvet'); this.c._oturumKaydet?.(); return null;
  }
  hepsi() { for (const q of KUVVETLER) this.var.add(q.k); for (const k of FUZE_SIRASI) { const r = this.c.fuzeler.rampa[k]; this.c.fuzeler.stok[k] = Math.max(2, this.c.fuzeler.stok[k] ?? 0); if (r.durum === 'bos') this.c.fuzeler.yukle(k); } }
  /** Kapalı rampalar boş ve soğuktur. */
  rampaKapat() { const F = this.c.fuzeler; if (this.c.modAdi !== 'cephe') return; for (const k of FUZE_SIRASI) if (!this.acik(k)) { const r = F.rampa[k]; r.durum = 'bos'; r.t = 0; for (const f of r.yuk) f.visible = false; } }
  sifirla() { this.var.clear(); if (this.c.modAdi === 'cephe') { for (const k of FUZE_SIRASI) this.c.fuzeler.stok[k] = 0; this.rampaKapat(); } }
  durumuVer() { return [...this.var]; }
  durumuYukle(k) { this.var = new Set((k ?? []).filter((q) => BUL[q])); this.rampaKapat(); }
}
