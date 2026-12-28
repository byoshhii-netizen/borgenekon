/* ============================================================
   Donanim.js — BU MAKİNE NE KADAR GÜÇLÜ?

   Ekran kartının adı bir kez, oyun kurulmadan önce okunur ve dört
   sınıftan birine konur. Sınıf yalnız BAŞLANGIÇ ayarını seçer;
   oyuncu Ayarlar'dan ne isterse onu kullanır.

     0 mobil   telefon, tablet
     1 zayıf   tümleşik kartlar; RX 460/550/560, GTX 750/1050 gibi
               2-4 GB'lık eski kartlar
     2 orta    GTX 1060, RX 570/580, GTX 1650...
     3 güçlü   üstü
   ============================================================ */
const ZAYIF = /Intel(?!.*Arc)|Iris|UHD|HD Graphics|Radeon ?(\(TM\))? ?(Graphics|Vega \d+|R[2-7]\b|HD ?\d|R7|R5|RX ?(4[56]0|5[45]0|560|6400|6500M?))|(Quadro|NVS|MX ?\d{3}|GT ?\d{3,4}\b|GTX ?(4|5|6|75\d|8\dM|9[4-6]\d|1050))|Mali|Adreno|PowerVR|Apple GPU|llvmpipe|SwiftShader|Basic Render/i;
const ORTA = /GTX ?(7[6-8]0|9[78]0|1060|16[356]0)|RTX ?(2050|3050)|RX ?(470|480|570|580|590|5500|6500 ?XT|6600M)|R9|Arc A3|Apple M1\b/i;

const dokun = typeof window !== 'undefined' && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) && Math.max(navigator.maxTouchPoints ?? 0, 0) > 0;
/* fareli dizüstünde dokunmatik ekran olabilir: asıl işaretçi fareyse telefon sayılmaz */
const fareVar = typeof window !== 'undefined' && matchMedia('(any-pointer: fine)').matches && matchMedia('(any-hover: hover)').matches;
const zorla = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('mobil') : null;
export const MOBIL = zorla === '1' || (zorla !== '0' && ((dokun && !fareVar) || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)));

if (MOBIL && typeof document !== 'undefined') document.body?.classList.add('mobil');

function kartAdi() {
  try {
    const t = document.createElement('canvas'); t.width = t.height = 1; const g = t.getContext('webgl2', { powerPreference: 'high-performance' }) ?? t.getContext('webgl'); if (!g) return '';
    const u = g.getExtension('WEBGL_debug_renderer_info'), ad = String(u ? g.getParameter(u.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return ad;
  } catch { return ''; }
}
export const KART = kartAdi();
export const SINIF = MOBIL ? 0 : ZAYIF.test(KART) ? 1 : ORTA.test(KART) ? 2 : KART ? 3 : 2;
/** On yıldan eski tümleşik kartlar: doğrudan en hafif ayar. */
const COK_ZAYIF = /Intel.*(HD Graphics( [2-6]\d{2,3})?\b|HD [2-6]\d{3}|GMA)(?!.*(Xe|Iris))|Radeon.*(HD ?[2-8]\d{3}|R[2-5]\b)|GeForce.*(GT ?[1-7]\d{2}\b|\d{3}M\b)|llvmpipe/i;
export const SINIF_AYARI = SINIF === 1 && COK_ZAYIF.test(KART) ? 'patates' : ['mobil', 'akici', 'orta', 'yuksek'][SINIF];
