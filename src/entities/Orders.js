/* ============================================================
   BORGENEKON — asker emirleri

   Oyuncu bir askerin yanında bir süre durup F'ye bastığında
   açılan emir listesi. Liste askerin o anki durumuna göre
   değişir: selam duran bir askere "selam dur" değil "selamı boz"
   önerilir, emir altındaki askere "emri kaldır" seçeneği çıkar.

   Ses dosyaları (isteğe bağlı, Borgenekon/ses/emir/ altına):
     siginaga-gonder.mp3 · koruma-gorevlendir.mp3 · konumlandir.mp3
     selam-dur.mp3 · kalici-selam.mp3 · selami-boz.mp3 · rahat.mp3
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
  'Anlaşıldı paşam.',
  'Başüstüne!',
  'Emriniz olur.'
];

/**
 * Bütün emirler.
 *  anahtar : iç ad
 *  ad      : listede yazan
 *  ipucu   : altındaki açıklama
 *  soz     : oyuncunun söylediği cümle (altyazı)
 *  ses     : oyuncunun sesi için dosya
 *  renk    : liste rengi
 *  isaret  : true ise seçildikten sonra haritada/arazide nokta
 *            işaretlenmesi beklenir
 *  gorunur : (asker) => boolean — hangi durumda listelenir
 */
export const EMIRLER = [
  {
    anahtar: 'siginak',
    ad: 'SIĞINAĞA GÖNDER',
    ipucu: 'En yakın sığınağa çekilir ve orada bekler',
    soz: 'Sığınağa çekil, orada mevzilen!',
    ses: EMIR_SESI_KOKU + 'siginaga-gonder.mp3',
    renk: '#5fa8d3',
    gorunur: (a) => !a.selamDuruyor
  },
  {
    anahtar: 'koruma',
    ad: 'KORUMA GÖREVLENDİR',
    ipucu: 'Peşinden gelir, seni korur',
    soz: 'Yanımdan ayrılma, beni koru.',
    ses: EMIR_SESI_KOKU + 'koruma-gorevlendir.mp3',
    renk: '#6fbf5a',
    gorunur: (a) => !a.selamDuruyor
  },
  {
    anahtar: 'konumlan',
    ad: 'KONUMLANDIR',
    ipucu: 'Bir nokta işaretle; oraya gidip işaretlediğin yöne bakarak mevzilenir',
    soz: 'Şurayı tut, oradan ayrılma.',
    ses: EMIR_SESI_KOKU + 'konumlandir.mp3',
    renk: '#d9b05a',
    isaret: true,
    gorunur: (a) => !a.selamDuruyor
  },
  {
    anahtar: 'selam',
    ad: 'SELAM DUR',
    ipucu: 'Silahını omzuna alır, selam durur · uzaklaşınca selamı biter',
    soz: 'Selam dur asker!',
    ses: EMIR_SESI_KOKU + 'selam-dur.mp3',
    renk: '#c2b280',
    gorunur: (a) => !a.selamDuruyor
  },
  {
    anahtar: 'kaliciSelam',
    ad: 'KALICI SELAM VER',
    ipucu: 'Sen "selamı boz" diyene kadar ne olursa olsun selamda kalır',
    soz: 'Ben bozana kadar selamda kalacaksın!',
    ses: EMIR_SESI_KOKU + 'kalici-selam.mp3',
    renk: '#e2b857',
    gorunur: (a) => !(a.selamDuruyor && a._selamKalici)
  },
  {
    anahtar: 'selamBoz',
    ad: 'SELAMI BOZ',
    ipucu: 'Rahat — asker selamı bırakıp görevine döner',
    soz: 'Rahat asker, selamı boz.',
    ses: EMIR_SESI_KOKU + 'selami-boz.mp3',
    renk: '#9aa7b0',
    gorunur: (a) => a.selamDuruyor
  },
  {
    anahtar: 'emriKaldir',
    ad: 'EMRİ KALDIR',
    ipucu: 'Verdiğin emri iptal eder, günlük düzenine döner',
    soz: 'Emri kaldırıyorum, görevine dön.',
    ses: EMIR_SESI_KOKU + 'rahat.mp3',
    renk: '#8a99a4',
    gorunur: (a) => !!a.emir && !a.selamDuruyor
  },
  {
    anahtar: 'rutbe',
    ad: 'RÜTBE VE SİCİL',
    ipucu: 'Siciline bak, hak ettiyse terfi ettir',
    soz: '',
    renk: '#e0b95a',
    gorunur: (a) => !!a.sicil
  },
  {
    anahtar: 'ceza',
    ad: 'CEZALANDIR',
    ipucu: 'Şınav, tek ayak, ağaca selam, infaz · yakından sağ tık da açar',
    soz: '',
    renk: '#c8553d',
    gorunur: () => true
  },
  {
    anahtar: 'aracSur',
    ad: 'ARAÇ SÜR',
    ipucu: 'İmleçle bir araç seç, sağ tıkla; işini kendi bilir',
    soz: '',
    renk: '#9fe07a',
    gorunur: (a) => !a.selamDuruyor
  },
  {
    anahtar: 'konus',
    ad: 'KONUŞ',
    ipucu: 'Emir değil, sohbet: memleketini, evini, hâlini sor',
    soz: '',
    renk: '#e6d9b8',
    gorunur: (a) => !a.selamDuruyor
  }
];

/** Askerin durumuna göre gösterilecek emirler. */
export function emirListesi(asker) {
  if (!asker) return [];
  return EMIRLER.filter((e) => (e.gorunur ? e.gorunur(asker) : true));
}

export function emirBul(anahtar) {
  return EMIRLER.find((e) => e.anahtar === anahtar) ?? null;
}
