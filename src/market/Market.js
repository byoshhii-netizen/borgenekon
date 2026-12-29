/* ============================================================
   Market.js — geçerli market düzeni ve BorParası kazancı

   Düzen sunucudan bir kez alınır (/cevrimici/market). Sunucu yoksa
   ya da cevap vermezse oyunla gelen tablo kullanılır; market bu
   yüzden hiç beklemez.
   ============================================================ */
import { VARSAYILAN, marketDuzelt } from './MarketVeri.mjs';
import { oyun } from '../core/GameState.js';

export const market = { v: structuredClone(VARSAYILAN) };
let is = null;
export function marketYukle(yeniden = false) { if (is && !yeniden) return is; return (is = fetch('cevrimici/market', { cache: 'no-store' }).then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : null)).then((v) => { if (v?.kasalar) market.v = marketDuzelt(v); return market.v; }).catch(() => market.v)); }
/** Oynayarak BorParası: baskın, görev, günün ilk girişi. @returns {number} eklenen */
export function bpKazan(neden, carpan = 1) { const n = Math.round((market.v.kazanc[neden] ?? 0) * carpan); if (n > 0) oyun.bpEkle(n); return n; }
/** İlk giriş armağanı ve günlük harçlık. @returns {{n:number, m:string}|null} */
export function bpGunluk() { const k = oyun.kunye, g = new Date().toLocaleDateString('sv'); if (!k.bpIlk) { k.bpIlk = true; k.bpGun = g; const n = bpKazan('ilk'); return n ? { n, m: 'Hoş geldin armağanı' } : null; } if (k.bpGun === g) return null; k.bpGun = g; const n = bpKazan('gunluk'); return n ? { n, m: 'Günün ilk girişi' } : null; }
