/* ============================================================
   BORGENEKON — çantada taşınan, ele alınmayan eşyalar
   (yelekler, nükleer tesis parçaları). Silah ve erzak kendi
   tanımını WeaponRegistry'den alır.
   kullan(cephe) -> true: bir tane harcandı
   ============================================================ */
import { ESYALAR } from './WeaponRegistry.js';
import { PARCALAR, PARCA_SIRASI } from '../world/Nukleer.js';

const yelek = (anahtar) => ({
  ad: ESYALAR[anahtar].ad, sinif: 'Koruma', aciklama: ESYALAR[anahtar].aciklama, model: anahtar === 'zirh_agir' ? 'kutu:zirhAgir' : 'kutu:zirh', dugme: 'Giy',
  kullan(c) { const e = ESYALAR[anahtar].etki, o = c.oyuncu; if ((o.zirh ?? 0) >= e.zirh) return 'Üstündeki yelek daha sağlam'; o.zirhVer(e.zirh); o.zirhHareketCarpani = 1 + (e.hareketCarpan ?? 0); return true; }
});

const atom = (k) => ({ ad: PARCALAR[k].ad, sinif: 'Görev eşyası', aciklama: PARCALAR[k].tanim + ' Atom Araştırma Merkezi\'ndeki yuvasına takılacak.', model: 'parca:' + k, dugme: 'Yuvasına götür', gorev: true });

/** Ele alınan aletler: çantadan da kısayoldan da çıkar, harcanmaz, bırakılmaz. */
const olcer = { ad: 'RADYASYON ÖLÇER', sinif: 'Teçhizat', aciklama: 'Bulunduğun yerdeki radyasyonu gösterir. 7 ile eline al; elindeyken N ile göstergesini ekranın köşesine sabitle.', model: 'olcer', dugme: 'Eline al', gorev: true, kullan(c) { c.canta.kapat(); setTimeout(() => c._telsizEldeAyarla('olcer'), 30); return null; } };

export const CANTA_ESYA = { olcer, zirh_hafif: yelek('zirh_hafif'), zirh_agir: yelek('zirh_agir'), ...Object.fromEntries(PARCA_SIRASI.map((k) => ['atom_' + k, atom(k)])) };
export const cantaTanim = (a) => CANTA_ESYA[a] ?? null;
