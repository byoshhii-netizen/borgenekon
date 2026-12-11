/* ============================================================
   BORGENEKON — asker emirleri

   Oyuncu bir askerin yanına gidip F'ye bastığında açılan emir
   çarkı ve emirlerin tanımı. Her emrin kendi diyalog cümlesi ve
   kendi ses dosyası vardır; ses dosyası yoksa oyun sentezlenmiş
   telsiz sesiyle devam eder.

   Ses dosyaları (isteğe bağlı, Borgenekon/ses/emir/ altına):
     siginaga-gonder.mp3
     koruma-gorevlendir.mp3
     konumlandir.mp3
     selam-dur.mp3
     cevap-emredersiniz.mp3 · cevap-anlasildi.mp3 · cevap-basustune.mp3
   ============================================================ */

export const EMIR_SESI_KOKU = 'ses/emir/';

/** Askerin onay cevapları — rastgele biri çalınır. */
export const CEVAP_SESLERI = [
  EMIR_SESI_KOKU + 'cevap-emredersiniz.mp3',
  EMIR_SESI_KOKU + 'cevap-anlasildi.mp3',
  EMIR_SESI_KOKU + 'cevap-basustune.mp3'
];

export const CEVAP_METINLERI = [
  'Emredersiniz!',
  'Anlaşıldı komutanım.',
  'Başüstüne!',
  'Emriniz olur.'
];

/**
 * Emirler. Sıra, çarkta görünme sırasıdır.
 *  anahtar : iç ad
 *  ad      : çarkta yazan
 *  ipucu   : altındaki açıklama
 *  soz     : oyuncunun söylediği cümle (altyazı)
 *  ses     : oyuncunun sesi için dosya
 *  renk    : çark rengi
 */
export const EMIRLER = [
  {
    anahtar: 'siginak',
    ad: 'SIĞINAĞA GÖNDER',
    ipucu: 'En yakın sığınağa çekilir ve orada bekler',
    soz: 'Sığınağa çekil, orada mevzilen!',
    ses: EMIR_SESI_KOKU + 'siginaga-gonder.mp3',
    renk: '#5fa8d3'
  },
  {
    anahtar: 'koruma',
    ad: 'KORUMA GÖREVLENDİR',
    ipucu: 'Peşinden gelir, seni korur',
    soz: 'Yanımdan ayrılma, beni koru.',
    ses: EMIR_SESI_KOKU + 'koruma-gorevlendir.mp3',
    renk: '#6fbf5a'
  },
  {
    anahtar: 'konumlan',
    ad: 'KONUMLANDIR',
    ipucu: 'Baktığın noktaya mevzilenir ve orada kalır',
    soz: 'Burayı tut, buradan ayrılma.',
    ses: EMIR_SESI_KOKU + 'konumlandir.mp3',
    renk: '#d9b05a'
  },
  {
    anahtar: 'selam',
    ad: 'SELAM DUR',
    ipucu: 'Hazır ol, selam durur',
    soz: 'Selam dur asker!',
    ses: EMIR_SESI_KOKU + 'selam-dur.mp3',
    renk: '#c2b280'
  }
];

export function emirBul(anahtar) {
  return EMIRLER.find((e) => e.anahtar === anahtar) ?? null;
}
