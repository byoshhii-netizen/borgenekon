/* ============================================================
   AnitYeri.js — meydana dikilebilecek anıtlar: ad, fiyat, süre,
   boy ve engel kutuları. Görünümleri modes/Anit.js çizer.
   ============================================================ */
import * as THREE from 'three';
import { tabelaUV } from './YapiMalzeme.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Drenova meydanının ortası. */
export const YER = V(0, 3.12, -1090);
export const ANITLAR = [
  { k: 'kapi', ad: 'Hudut Ateşi', not: 'Birbirine yaslanan iki kule, ortasında sönmeyen ateş', fiyat: 9000, saat: 3.5, boy: 26, kutu: [[13, 1.6, 9, 0.8], [3.4, 20, 4, 10, -3.6], [3.4, 20, 4, 10, 3.6]] },
  { k: 'nobetci', ad: 'Nöbetçi', not: 'On iki metrelik tunç asker, yüzü kuzeye dönük', fiyat: 14000, saat: 4.5, boy: 19, kutu: [[12, 1.8, 12, 0.9], [6, 6, 6, 3.6], [3.4, 11, 3, 12]] },
  { k: 'tak', ad: 'Zafer Takı', not: 'Sütunlu taş kemer, üstünde iki nöbetçi ve sancak', fiyat: 22000, saat: 6, boy: 25, kutu: [[5, 16, 7.4, 8, -6.2], [5, 16, 7.4, 8, 6.2]] }
];
/** Dünya kurulurken ızgaraya giren, inşaat bitince açılan engeller. */
export function anitKutulari(S) { anitYazi('KORHARTU', 5.6, 0.8); for (const m of NOBET_YAZI) anitYazi(m, 4.4, 0.62); return ANITLAR.map((A) => A.kutu.map(([g, h, d, y, x = 0]) => { const b = new THREE.Box3(V(YER.x + x - g / 2, YER.y + y - h / 2, YER.z - d / 2), V(YER.x + x + g / 2, YER.y + y + h / 2, YER.z + d / 2)); b.pasif = true; b.sert = true; S.carpisanlar.push(b); return b; })); }


/** Taş üstündeki altın yazı. Atlas hücreleri dünya kurulurken ayrılır, sonradan doku yeniden yüklenmez. */
export const anitYazi = (m, g, h) => tabelaUV(m, { zemin: '#3b3a37', yazi: '#e9c56a', kenar: '#a8823a', en: 512, boy: Math.max(48, Math.round(512 * h / g)) });
export const NOBET_YAZI = ['NÖBET BİZDE', 'KORHARTU', 'GEÇİT AÇIK KALMAZ', 'HUDUT BİRLİĞİ'];
