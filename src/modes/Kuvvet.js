/* ============================================================
   Kuvvet.js — BÜTÜN KUVVETLER BAŞTAN EMRİNDE

   Tank, helikopter, uçak, füze rampaları ve atom programı ilk
   günden açıktır; ne para ne gün ister. Kilit yalnız çevrimiçindedir:
   orada her kuvvet bir rütbenin emrindedir (cevrimici/Veri.mjs YETKI).
   ============================================================ */
import { ses } from '../core/Audio.js';
import { FUZE_SIRASI } from '../entities/FuzeModel.js';

const R = (k, ad, not) => ({ k, ad, not, grup: 'Füze üssü', rampa: true });
export const KUVVETLER = [
  { k: 'cip', ad: 'Silahlı cip', grup: 'Kara', not: 'Üstünde makineli olan arazi aracı.' },
  { k: 'zirhli', ad: 'Zırhlı bölük', grup: 'Kara', not: 'Tank ve tırlar. Şoför verebilir, kendin de sürebilirsin.' },
  { k: 'fuzearac', ad: 'Füze ve hava savunma araçları', grup: 'Kara', not: 'Sürüp istediğin yere kurduğun rampalı kamyonlar. Parktaki GÖKPERDE alarmda kendi kurulur.' },
  { k: 'heli', ad: 'Helikopter filosu', grup: 'Hava', not: 'Destek çağır, seni alsın ya da kumandasına kendin geç.' },
  { k: 'ucak', ad: 'Taarruz uçağı', grup: 'Hava', not: 'Telsizle çağırırsın, gösterdiğin yeri vurup döner.' },
  { k: 'pilot', ad: 'Savaş uçağı uçuşu', grup: 'Hava', not: 'Uçağı hangardan alıp kendin kaldırırsın.' },
  R('dolu', 'Dolu rampası', 'On iki roketlik kamyon rampası. Geçidi döver.'), R('gokboru', 'Gökbörü rampası', 'Gelen uçağı ve füzeyi kendisi havada vurur.'), R('sahbaz', 'Şahbaz rampası', 'Nokta hedefe iki güdümlü füze.'), R('alaz', 'Alaz rampası', 'Düştüğü yeri yakar.'), R('kesisleme', 'Keşişleme rampası', 'Alçaktan uçar, Drenova\'ya ulaşır.'), R('zelzele', 'Zelzele rampası', 'Betonu deler, sığınağa işler.'), R('tulpar', 'Tulpar rampası', 'En ağır balistik füze.'),
  { k: 'tufan', ad: 'Atom programı', grup: 'Atom merkezi', not: 'Atom merkezine başlık yaptırma yetkisi.' }
];
const BUL = Object.fromEntries(KUVVETLER.map((q) => [q.k, q]));

export class Kuvvet {
  constructor(cephe) { this.c = cephe; }
  acik(k) { const O = this.c.online; return O?.acik ? O.yetki(k) : true; }
  /** Rütbe yetmiyorsa nedeni (yalnız çevrimiçi). */
  engel(k) { return this.acik(k) ? null : `${BUL[k].ad} için en az ${this.c.online.gerek(k)} olmalısın.`; }
  /** Engel varsa söyler ve true döner. */
  yok(k) { const m = this.engel(k); if (!m) return false; ses.arayuz('hata'); this.c.hud.altyazi(m, 3800); return true; }
  aracTuru(a) { if (!a || a.volk) return null; const T = a.T ?? a; const tip = a.tip ?? T.tip; return T.fuze ? 'fuzearac' : tip === 'kalkan' || tip === 'tir' || T.tur === 'tank' ? 'zirhli' : tip === 'cip' || T.mg ? 'cip' : null; }
  ucusTuru(tip) { return (this.c.online?.acik ? { heli: 'heli', kuzgun: 'heli', jet: 'pilot', vj: 'pilot' } : { heli: 'heli', jet: 'pilot' })[tip] ?? null; }
  /** Verilen rampaların deposunda en az iki füze olur, boş rampa dolmaya başlar. */
  _doldur(L) { const F = this.c.fuzeler; for (const k of L) { F.stok[k] = Math.max(2, F.stok[k] ?? 0); if (F.rampa[k].durum === 'bos') F.yukle(k); } }
  hepsi() { this._doldur(FUZE_SIRASI); }
  durumuVer() { return KUVVETLER.map((q) => q.k); }
  /** Eski kayıtta kilitli kalmış rampalar boştur: bir kereliğine doldurulur. */
  durumuYukle(k) { this._doldur(FUZE_SIRASI.filter((q) => !(k ?? []).includes(q))); }
}
