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
const olcer = { ad: 'RADYASYON ÖLÇER', kisa: 'ÖLÇER', sinif: 'Teçhizat', aciklama: 'Bulunduğun yerdeki radyasyonu gösterir. Bir yuvaya sürükle ya da 7 ile eline al; elindeyken N ile göstergesini ekranın köşesine sabitle.', model: 'olcer', dugme: 'Eline al', gorev: true, kullan(c) { c.canta.kapat(); setTimeout(() => c._telsizEldeAyarla('olcer'), 30); return null; } };

const durbun = { ad: 'KARTAL GÖZÜ DÜRBÜN', kisa: 'DÜRBÜN', sinif: 'Teçhizat', aciklama: '4 ile 20 kat arası yaklaştırır, uzaklığı ve yönü camın içinde yazar, baktığın yeri haritaya işaretler. Gece görüşü vardır. Bir yuvaya sürükle ya da 8 ile eline al, sağ tıkla göze kaldır.', model: 'durbun', dugme: 'Eline al', gorev: true, kullan(c) { c.canta.kapat(); setTimeout(() => { if (!c.elDurbun.elde) c.elDurbun.al(); }, 30); return null; } };

/** Üstte ya da çantada duran koruyucu parçalar: kullanınca giyilir ya da çıkarılır. */
export const KORU = { k: null };
const koru = (tur, anahtar, model) => ({ ad: ESYALAR[anahtar].ad, sinif: 'Koruma', aciklama: ESYALAR[anahtar].aciklama, model, gorev: true, get dugme() { const k = KORU.k; return tur === 'giysi' ? (k?.giyili ? 'Çıkar' : 'Giy') : k?.takili ? 'Çıkar' : 'Tak'; }, kullan(c) { c.canta.kapat(); setTimeout(() => { const k = c.koruyucu; tur === 'giysi' ? (k.giyili ? k.soyun() : k.giyin()) : k.maskeTus(); }, 40); return null; } });
export const CANTA_ESYA = { olcer, durbun, rad_giysi: koru('giysi', 'rad_giysi', 'kutu:giysi'), rad_maske: koru('maske', 'rad_maske', 'kutu:maske'), zirh_hafif: yelek('zirh_hafif'), zirh_agir: yelek('zirh_agir'), ...Object.fromEntries(PARCA_SIRASI.map((k) => ['atom_' + k, atom(k)])) };
export const cantaTanim = (a) => CANTA_ESYA[a] ?? null;
