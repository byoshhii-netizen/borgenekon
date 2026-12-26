/* ============================================================
   HileDurumu.js — açık hilelerin bayrakları

   Oyunun iç parçaları yalnız buraya bakar; komutlar, panel ve
   bildirimler Hileler.js içindedir. Oturumluktur, kaydedilmez.
   ============================================================ */
export const HILE = {
  kuvvet: false,       // tank, uçak, rampa... baştan açık
  dalgaYok: false,     // yeni baskın çıkmaz
  fuzeSinirsiz: false, // rampalar hemen dolar, depo bitmez
  dondur: false,       // düşman kıpırdamaz
  kor: false,          // düşman ıskalar
  gorunmez: false,     // düşman oyuncuyu görmez
  mermi: false,        // şarjör ve yedek azalmaz
  tekAtis: false,
  tepmesiz: false,
  hiz: 1, zipla: 1, zaman: 1,
  hayalet: false,      // duvardan geçerek uçar
  birlik: false,       // askerler ölmez
  hava: false,         // hava desteği hep hazır
  depo: false,         // sığınak kaynakları bitmez
  aracSaglam: false,   // bindiğin araç hasar almaz, mühimmatı bitmez
  rontgen: false       // düşman her yerden görünür
};
