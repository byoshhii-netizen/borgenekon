/* ============================================================
   BORGENEKON — silah siluetleri (SVG)
   HUD'un sol altındaki silah kutusu, envanter şeridi ve
   market kartları bu siluetleri kullanır.
   ============================================================ */

const CIZ = '#cdd7de';
const GOV = '#2b3238';
const VUR = '#e2b857';

/* ---------------- M416 (gaz pistonlu modern tüfek) ---------------- */
export const IKON_M416 = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <!-- üst alıcı + taşıma rayı -->
    <path d="M44 24 H150 V32 H44 Z" fill="${GOV}"/>
    <path d="M46 20 H148" stroke-dasharray="3 3" stroke-width="2.4"/>
    <!-- namlu ve el kundağı -->
    <path d="M150 26 H178 V30 H150 Z" fill="${GOV}"/>
    <path d="M178 25.5 H190 V30.5 H178 Z" fill="${GOV}"/>
    <path d="M118 32 H152 V40 H118 Z" fill="${GOV}"/>
    <path d="M122 36 H148" stroke-dasharray="2 4"/>
    <!-- gaz blok + nişangâh kaidesi -->
    <path d="M152 20 L158 20 L158 26 L152 26 Z" fill="${GOV}"/>
    <!-- alıcı alt + şarjör kuyusu -->
    <path d="M62 32 H118 V44 H62 Z" fill="${GOV}"/>
    <!-- şarjör (kavisli) -->
    <path d="M84 44 C84 54 88 62 92 68 L106 66 C102 58 100 50 100 44 Z" fill="${GOV}"/>
    <!-- tetik korkuluğu -->
    <path d="M68 44 C68 52 74 54 80 52" />
    <!-- kabza -->
    <path d="M62 44 C58 52 54 60 52 68 L66 70 C68 60 70 52 72 46 Z" fill="${GOV}"/>
    <!-- dipçik (ayarlı) -->
    <path d="M16 26 H44 V38 H16 Z" fill="${GOV}"/>
    <path d="M8 24 H16 V40 H8 Z" fill="${GOV}"/>
    <path d="M22 38 L30 46 H40 L44 38" />
    <!-- dürbün/nişangâh -->
    <path d="M86 12 H112 V20 H86 Z" fill="${GOV}"/>
    <circle cx="99" cy="16" r="2.6" fill="${VUR}" stroke="none"/>
  </g>
</svg>`;

/* ---------------- .50 Magnum ---------------- */
const IKON_MAGNUM = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M44 16 H92 V30 H44 Z" fill="${GOV}"/>
    <path d="M92 16 H170 L166 27 H92 Z" fill="${GOV}"/>
    <path d="M92 27 H152 V31 H92 Z" fill="${GOV}"/>
    <path d="M98 14 H160" stroke-dasharray="3 3"/>
    <path d="M48 20 V28 M52 20 V28 M56 20 V28 M60 20 V28"/>
    <path d="M36 32 H152 V37 L100 39 H72 L62 66 H38 L46 40 L36 34 Z" fill="${GOV}"/>
    <path d="M72 39 C71 50 80 53 96 52 L100 39" />
    <path d="M84 40 C85 45 87 47 89 49"/>
    <path d="M44 22 L37 19 L35 23 L41 30" fill="${GOV}"/>
  </g>
</svg>`;

/* ---------------- Glock 19 ---------------- */
export const IKON_GLOCK = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <!-- sürgü -->
    <path d="M58 20 H154 L158 24 V32 H58 Z" fill="${GOV}"/>
    <path d="M118 24 H150" stroke-dasharray="2 3"/>
    <!-- gez / arpacık -->
    <path d="M64 18 H72 V20 H64 Z" fill="${VUR}" stroke="none"/>
    <path d="M146 18 H150 V20 H146 Z" fill="${VUR}" stroke="none"/>
    <!-- çerçeve -->
    <path d="M58 32 H132 V40 H58 Z" fill="${GOV}"/>
    <!-- ray -->
    <path d="M110 40 H130 V44 H110 Z" fill="${GOV}"/>
    <!-- tetik korkuluğu -->
    <path d="M78 40 C78 50 88 52 94 46" />
    <!-- kabza (eğimli) -->
    <path d="M58 40 C56 50 58 60 62 70 L84 68 C80 58 78 50 78 42 Z" fill="${GOV}"/>
    <path d="M64 48 H78 M65 54 H79 M66 60 H80" stroke-width="1.4"/>
    <!-- şarjör dibi -->
    <path d="M60 68 H86 V72 H60 Z" fill="${GOV}"/>
  </g>
</svg>`;

/* ---------------- Savaş bıçağı ---------------- */
export const IKON_BICAK = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <!-- bıçak sırtı ve kesici kenar -->
    <path d="M70 30 L166 22 L182 32 L166 42 L70 40 Z" fill="${GOV}"/>
    <path d="M86 32 L160 27" stroke="${VUR}" stroke-width="1.6"/>
    <!-- testere dişleri -->
    <path d="M100 30 l5 -2 l0 2 l5 -2 l0 2 l5 -2 l0 2 l5 -2 l0 2 l5 -2" stroke-width="1.4"/>
    <!-- balçak -->
    <path d="M62 22 H70 V48 H62 Z" fill="${GOV}"/>
    <!-- kabza -->
    <path d="M24 28 H62 V42 H24 Z" fill="${GOV}"/>
    <path d="M30 31 H56 M30 35 H56 M30 39 H56" stroke-width="1.3"/>
    <!-- kabza dibi -->
    <path d="M16 26 H24 V44 H16 Z" fill="${GOV}"/>
  </g>
</svg>`;

/* ---------------- El / yumruk ---------------- */
/* Yandan görünen kapalı yumruk: bilek bandı, parmak boğumları,
   başparmak dışarıda — ikon küçükken bile el olduğu anlaşılsın. */
export const IKON_EL = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <!-- sıkılmış eldivenli yumruk, önden: silah siluetleri gibi tek renk -->
  <g fill="#e9ece3">
    <path d="M71 21.5c0-4 2.6-6.8 6-6.8s6 2.8 6 6.800V33H71z"/>
    <path d="M84.600 15.400c0-4.300 2.800-7.200 6.500-7.200s6.500 2.900 6.500 7.200V33h-13z"/>
    <path d="M99.200 14c0-4.300 2.800-7.200 6.500-7.200s6.500 2.900 6.500 7.200v19h-13z"/>
    <path d="M113.800 17.400c0-4.200 2.700-7 6.300-7s6.300 2.800 6.300 7V33h-12.600z"/>
    <path d="M71 34.600h31.500c5.200 0 8 2.600 8 6.300s-2.800 6.300-8 6.300H93.500l-1.600 2h12.300c6.600 0 9.600-4.200 8.700-9.300-.4-2.300-1.300-4-2.600-5.300h16.100v7.600c0 6.300-3.400 10.600-7.400 13.200v2.200H82.400v-2.800C75.200 51 71 46.300 71 40.200z"/>
    <path d="M81 59.200h39.400v6.200c0 1-.8 1.800-1.800 1.800H82.800c-1 0-1.800-.8-1.800-1.800z"/>
  </g>
</svg>`;

/* ---------------- küçük envanter ikonları ---------------- */

/* ---------------- MPT-76 ---------------- */
export const IKON_MPT76 = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M44 28 H132 V40 H44 Z" fill="${GOV}"/>
    <path d="M50 22 H126 V28 H50 Z" fill="${GOV}"/>
    <path d="M132 32 H176 V37 H132 Z" fill="${GOV}"/>
    <path d="M176 29 H188 V40 H176 Z" fill="${GOV}"/>
    <path d="M100 40 H132 V48 H100 Z" fill="${GOV}"/>
    <path d="M62 40 L56 66 H74 L80 44 Z" fill="${GOV}"/>
    <path d="M80 44 H104 L108 70 H84 Z" fill="${GOV}"/>
    <path d="M44 30 H18 V42 H44 Z" fill="${GOV}"/>
    <path d="M18 28 H12 V46 H18 Z" fill="${GOV}"/>
    <path d="M56 20 H62 V22 H56 Z" fill="${VUR}" stroke="none"/>
    <path d="M168 24 H172 V32" />
  </g>
</svg>`;

/* ---------------- SAR 109T ---------------- */
export const IKON_SAR109T = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M52 28 H124 V40 H52 Z" fill="${GOV}"/>
    <path d="M58 22 H118 V28 H58 Z" fill="${GOV}"/>
    <path d="M124 31 H160 V38 H124 Z" fill="${GOV}"/>
    <path d="M160 29 H170 V40 H160 Z" fill="${GOV}"/>
    <path d="M68 40 L62 64 H80 L86 44 Z" fill="${GOV}"/>
    <path d="M86 44 H106 L109 66 H88 Z" fill="${GOV}"/>
    <path d="M52 30 H26 V40 H52 Z" fill="${GOV}"/>
    <path d="M26 27 H20 V45 H26 Z" fill="${GOV}"/>
    <path d="M62 20 H68 V22 H62 Z" fill="${VUR}" stroke="none"/>
    <path d="M130 30 H156" stroke-dasharray="3 4"/>
  </g>
</svg>`;

/* ---------------- AKM ---------------- */
export const IKON_AKM = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M56 28 H126 V42 H56 Z" fill="${GOV}"/>
    <path d="M126 32 H180 V38 H126 Z" fill="${GOV}"/>
    <path d="M180 28 H190 V40 H180 Z" fill="${GOV}"/>
    <path d="M128 24 H152 V32 H128 Z" fill="${GOV}"/>
    <path d="M70 42 L64 64 H82 L88 46 Z" fill="${GOV}"/>
    <path d="M92 42 C104 48 112 60 112 70 L90 70 C90 60 88 50 88 44 Z" fill="${GOV}"/>
    <path d="M56 30 L24 38 V48 L56 42 Z" fill="${GOV}"/>
    <path d="M66 22 H72 V28 H66 Z" fill="${VUR}" stroke="none"/>
    <path d="M168 22 H174 V30" />
  </g>
</svg>`;

/* ---------------- M24 ---------------- */
export const IKON_M24 = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M44 32 H124 V42 H44 Z" fill="${GOV}"/>
    <path d="M124 34 H186 V39 H124 Z" fill="${GOV}"/>
    <path d="M62 16 H132 V26 H62 Z" fill="${GOV}"/>
    <path d="M58 14 H62 V28 H58 Z" fill="${GOV}"/>
    <path d="M132 13 H138 V29 H132 Z" fill="${GOV}"/>
    <path d="M74 26 V32 M118 26 V32"/>
    <path d="M66 42 L60 64 H78 L84 46 Z" fill="${GOV}"/>
    <path d="M90 42 H106 V54 H90 Z" fill="${GOV}"/>
    <path d="M44 34 L14 40 V50 L44 44 Z" fill="${GOV}"/>
    <path d="M150 39 L144 58 M150 39 L158 58"/>
  </g>
</svg>`;

/* ---------------- Pompalı ---------------- */
export const IKON_POMPALI = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M52 28 H118 V42 H52 Z" fill="${GOV}"/>
    <path d="M118 28 H184 V36 H118 Z" fill="${GOV}"/>
    <path d="M118 38 H176 V46 H118 Z" fill="${GOV}"/>
    <path d="M128 38 H158 V46 H128 Z" fill="${VUR}" stroke="${CIZ}"/>
    <path d="M70 42 L64 64 H82 L88 46 Z" fill="${GOV}"/>
    <path d="M52 30 L20 40 V52 L52 44 Z" fill="${GOV}"/>
    <path d="M62 22 H68 V28 H62 Z" fill="${VUR}" stroke="none"/>
  </g>
</svg>`;


/* ---------------- Zarlement ---------------- */
export const IKON_SIGARA = `
<svg viewBox="0 0 200 72" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M36 14 H96 V62 H36 Z" fill="${GOV}"/>
    <path d="M36 14 H96 V24 H36 Z" fill="${VUR}" stroke="${CIZ}"/>
    <path d="M44 32 H88 M44 40 H88" stroke-width="2"/>
    <path d="M44 50 H88 V58 H44 Z" fill="#cfc9b6" stroke="${CIZ}"/>
    <path d="M110 34 H178 V46 H110 Z" fill="#e6e0d0" stroke="${CIZ}"/>
    <path d="M110 34 H132 V46 H110 Z" fill="#c19a5c" stroke="${CIZ}"/>
    <path d="M178 34 H188 V46 H178 Z" fill="${VUR}" stroke="${CIZ}"/>
    <path d="M186 28 C192 22 184 18 190 12" stroke-width="2"/>
  </g>
</svg>`;

export const KUCUK = {
  el: IKON_EL,
  m416: IKON_M416,
  glock19: IKON_GLOCK,
  magnum: IKON_MAGNUM,
  bicak: IKON_BICAK,
  mpt76: IKON_MPT76,
  sar109t: IKON_SAR109T,
  akm: IKON_AKM,
  m24: IKON_M24,
  pompali: IKON_POMPALI,
  sigara: IKON_SIGARA
};
/* çay ve kahve simgeleri aşağıda tanımlanır */
queueMicrotask(() => { KUCUK.cay = IKON_CAY; KUCUK.kahve = IKON_KAHVE; KUCUK.votka = IKON_VOTKA; });

/* ---------------- market eşya ikonları ---------------- */
export const IKON_CEPHANE = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M8 16 H52 V38 H8 Z" fill="${GOV}"/>
    <path d="M8 16 L14 8 H46 L52 16" fill="${GOV}"/>
    <path d="M22 24 H38 M22 30 H38" stroke="${VUR}"/>
  </g>
</svg>`;

export const IKON_ZIRH = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M30 4 L50 11 V24 C50 34 41 40 30 42 C19 40 10 34 10 24 V11 Z" fill="${GOV}"/>
    <path d="M30 12 V34 M20 20 H40" stroke="${VUR}"/>
  </g>
</svg>`;

export const IKON_SAGLIK = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M10 10 H50 V36 H10 Z" fill="${GOV}"/>
    <path d="M30 16 V30 M23 23 H37" stroke="#e05a44" stroke-width="4"/>
  </g>
</svg>`;

export const IKON_DURBUN = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M8 16 H46 V28 H8 Z" fill="${GOV}"/>
    <path d="M46 13 H54 V31 H46 Z" fill="${GOV}"/>
    <circle cx="50" cy="22" r="4" stroke="${VUR}"/>
    <path d="M16 30 H24 V34 H16 Z" fill="${GOV}"/>
  </g>
</svg>`;

export const IKON_SUSTURUCU = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M6 18 H16 V26 H6 Z" fill="${GOV}"/>
    <rect x="16" y="14" width="38" height="16" rx="5" fill="${GOV}"/>
    <path d="M24 18 V26 M32 18 V26 M40 18 V26" stroke="${VUR}" stroke-width="1.6"/>
  </g>
</svg>`;

export const IKON_HAVA = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M6 14 H54" stroke="${VUR}"/>
    <path d="M30 14 L30 22" />
    <path d="M18 24 H42 L46 30 H14 Z" fill="${GOV}"/>
    <path d="M26 30 V38 M34 30 V38"/>
  </g>
</svg>`;

export const IKON_KABZA = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M10 8 H50 V16 H10 Z" fill="${GOV}"/>
    <path d="M24 16 C22 24 22 32 24 40 L36 40 C34 32 34 24 36 16 Z" fill="${GOV}"/>
    <path d="M26 22 H34 M26 28 H34" stroke="${VUR}" stroke-width="1.4"/>
  </g>
</svg>`;

export const IKON_SARJOR = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round">
    <path d="M20 6 H40 L44 38 H24 Z" fill="${GOV}"/>
    <path d="M24 14 H40 M25 22 H41 M26 30 H42" stroke="${VUR}" stroke-width="1.4"/>
  </g>
</svg>`;

/* İnce belli bardak, tabağı ve kaşığıyla */
export const IKON_CAY = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M22 13 C22 21 25 22 25 26 C25 30 22 31 22 36 H38 C38 31 35 30 35 26 C35 22 38 21 38 13 Z" fill="#8c2f16"/>
    <path d="M21 8 C21 20 25 21 25 26 C25 30 22 31 22 36 H38 C38 31 35 30 35 26 C35 21 39 20 39 8 Z"/>
    <path d="M12 38 C18 42 42 42 48 38 Z" fill="${GOV}"/><path d="M27 2 c-2 1.6 2 2.4 0 4 M33 2 c-2 1.6 2 2.4 0 4" stroke-width="1.4"/>
  </g>
</svg>`;

/* Türk kahvesi fincanı */
export const IKON_VOTKA = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20 6 H40 L37 38 H23 Z" fill="${GOV}"/><path d="M21 16 H39"/><path d="M26.5 17 L27.6 37 M33.5 17 L32.4 37"/>
  </g>
</svg>`;
export const IKON_KAHVE = `
<svg viewBox="0 0 60 44" xmlns="http://www.w3.org/2000/svg">
  <g fill="none" stroke="${CIZ}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M17 15 H41 C41 27 37 35 33 35 H25 C21 35 17 27 17 15 Z" fill="${GOV}"/><path d="M41 18 C50 17 50 28 38.6 28"/>
    <ellipse cx="29" cy="15" rx="12" ry="3" fill="#4a2a18"/><path d="M9 37 C16 42 42 42 49 37 Z" fill="${GOV}"/>
    <path d="M25 4 c-2 2 2 3 0 5 M32 4 c-2 2 2 3 0 5" stroke-width="1.4"/>
  </g>
</svg>`;

export const ESYA_IKONLARI = {
  cay: IKON_CAY,
  kahve: IKON_KAHVE,
  votka: IKON_VOTKA,
  cephane: IKON_CEPHANE,
  sigara: IKON_SIGARA,
  zirh: IKON_ZIRH,
  saglik: IKON_SAGLIK,
  durbun: IKON_DURBUN,
  susturucu: IKON_SUSTURUCU,
  hava: IKON_HAVA,
  kabza: IKON_KABZA,
  sarjor: IKON_SARJOR
};
