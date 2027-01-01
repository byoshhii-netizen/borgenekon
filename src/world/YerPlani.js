/* ============================================================
   BORGENEKON — yer planı
   Hangi zemin hangi yapıya ait? Kaya, ağaç, varil, sandık gibi
   dekorlar rastgele serpildiği için evin duvarından, pistin
   ortasından, sığınak merdiveninden kaya çıkıyordu. Dekor artık
   önce buraya sorar.
   ============================================================ */

import { SIGINAK_LISTESI, CUKUR, SIGINAK_ODA } from './BunkerAlanlari.js';
import { YAPI_LISTESI } from './Buildings.js';
import { KARAKOL_LISTESI } from './Outpost.js';
import { DEPO_KONUM } from './Depot.js';
import { PIST_KONUM } from './Helipad.js';
import { DUKKAN_KONUM } from './Market.js';
import { KISLA_KONUM, HASTANE_KONUM } from './Kisla.js';
import { SEHIR_ALAN } from './Sehir.js';
import { FUZE_USSU } from './FuzeUssu.js';
import { ATOM_TESISI } from './Nukleer.js';
import { ARAC_PARKI } from './AracParki.js';
import { RESMI_LISTESI, GARNIZON_Z } from './Resmi.js';

/** Kasabanın doğusundaki halk sığınağı (bkz. BuyukSiginak.js). */
export const HALK_SIGINAGI = { x: 150, z: 244 };
let ALANLAR = null;
function alanlar() {
  if (ALANLAR) return ALANLAR;
  const kutu = (x, z, g, d, tur) => ({ tur, x0: x - g / 2, x1: x + g / 2, z0: z - d / 2, z1: z + d / 2 });
  ALANLAR = [
    ...YAPI_LISTESI.map((y) => kutu(y.x, y.z, y.g + 2, y.d + 4)),
    ...KARAKOL_LISTESI.map((k) => kutu(k.x, k.z, 12.5, 12)),
    kutu(DEPO_KONUM.x, DEPO_KONUM.z, 17, 20), kutu(PIST_KONUM.x, PIST_KONUM.z, 25, 23),
    kutu(DUKKAN_KONUM.x, DUKKAN_KONUM.z + 1.5, 12, 13),
    kutu(KISLA_KONUM.x + 8, KISLA_KONUM.z - 4, 44, 32), kutu(KISLA_KONUM.x, KISLA_KONUM.z + 23.5, 21, 24), kutu(-76, 119.5, 23, 18), kutu(HASTANE_KONUM.x, HASTANE_KONUM.z, 22, 20),
    kutu(DEPO_KONUM.x - 3, DEPO_KONUM.z - 14, 7, 10, 'dekor'),          // başlangıç noktasının önü
    { x0: SEHIR_ALAN.xMin, x1: SEHIR_ALAN.xMax, z0: SEHIR_ALAN.zMin + 4, z1: SEHIR_ALAN.zMax - 4, tur: 'sehir' },
    kutu(ARAC_PARKI.x, ARAC_PARKI.z, ARAC_PARKI.g + 4, ARAC_PARKI.d + 4, 'dekor'), kutu(-82, 82.5, 46, 36, 'dekor'), kutu(-98.8, 104.5, 30, 22, 'dekor'), kutu(-215, 330, 56, 64, 'dekor'), kutu(32, 122, 30, 22, 'dekor'), kutu(-110, 140, 32, 23, 'dekor'), kutu(29, 325, 31, 23, 'dekor'), kutu(-152, 106, 18, 16, 'dekor'), kutu(85, 117, 17, 18, 'dekor'), kutu(-9, 78, 16, 8, 'dekor'), kutu(-128, 474, 240, 92, 'dekor'), kutu(128, 472, 226, 90, 'dekor'), kutu(-158, 242, 134, 50, 'dekor'), ...[FUZE_USSU, ATOM_TESISI].map((t) => kutu(t.x, t.z, t.g + 6, t.d + 6, 'dekor')), ...RESMI_LISTESI.map((r) => kutu(r.x, r.z + 2, r.g + 4, r.d + 9)), kutu(0, GARNIZON_Z, 256, 11), kutu(-1, 128, 8, 78), /* köy yolları (KoyYolu.js) */ kutu(3.4, 24, 9, 84), kutu(1.5, 72, 11, 18), kutu(-40, 64.3, 92, 6.5), kutu(33, 77, 68, 7), kutu(69, 62, 8, 32), kutu(-101, 191, 18, 58), kutu(101, 191, 18, 58), kutu(120, 231, 36, 34), kutu(150, 244, 50, 62), kutu(-138, 65, 50, 62), kutu(-104, 64.5, 34, 8)
  ];
  /* sığınak: çukur + merdiven (oda yer altında, üstü serbest) */
  for (const s of SIGINAK_LISTESI) {
    const a = -CUKUR.arka - CUKUR.merdiven - 2.5, b = SIGINAK_ODA.baslangic + 1.5, y = CUKUR.yan + 1.8;
    const c = Math.cos(s.aci), n = Math.sin(s.aci), X = [], Z = [];
    for (const lx of [a, b]) for (const lz of [-y, y]) { X.push(s.x + lx * c + lz * n); Z.push(s.z - lx * n + lz * c); }
    ALANLAR.push({ x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) });
  }
  return ALANLAR;
}

/** (x,z) çevresinde `pay` metre boş mu? */
export function yerBosMu(x, z, pay = 1, ot = pay < 0) {
  for (const a of alanlar()) {
    /* ot, kasaba içinde ve deponun önünde de biter */
    if (ot && a.tur) continue;
    if (x > a.x0 - pay && x < a.x1 + pay && z > a.z0 - pay && z < a.z1 + pay) return false;
  }
  return true;
}
