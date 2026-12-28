/* ============================================================
   SilahOlcut.js — silah ölçüleri ve parça etkilerinin düz yazısı
   Cephanelik ile silah masası aynı sayıları gösterir.
   ============================================================ */
import { el, kistir, sayiBicim } from '../core/Utils.js';
import { SILAHLAR, silahiHesapla } from '../weapons/WeaponRegistry.js';

export const SINIF_ADI = {
  tufek: 'Piyade tüfeği', karabina: 'Karabina', tabanca: 'Tabanca', keskinNisanci: 'Keskin nişancı', nisanciTufegi: 'Nişancı tüfeği',
  hafifMakineli: 'Hafif makineli', makineli: 'Makineli tüfek', pompali: 'Pompalı tüfek', roketatar: 'Roketatar', yakin: 'Yakın dövüş'
};

/* ters: küçük olan iyidir. yaz: ekrandaki birimli hâli. */
export const OLCUTLER = [
  { ad: 'Hasar', al: (s) => s.hasar, enCok: 200, us: 0.6, yaz: (v) => Math.round(v) },
  { ad: 'Atış hızı', al: (s) => s.atisHizi, enCok: 1100, yaz: (v) => `${Math.round(v)} /dk` },
  { ad: 'İsabet', al: (s) => s.sacilma.nisan, enCok: 3, ters: true, yaz: (v) => `${v.toFixed(2).replace('.', ',')}° dağılma` },
  { ad: 'Tepme', al: (s) => s.geriTepme.dikey, enCok: 5.5, ters: true, yaz: (v) => v.toFixed(2).replace('.', ',') },
  { ad: 'Menzil', al: (s) => (typeof s.menzil === 'object' ? s.menzil.tam : 0), enCok: 420, us: 0.6, yaz: (v) => `${Math.round(v)} m` },
  { ad: 'Çeviklik', al: (s) => s.hareketCarpan ?? 1, enAz: 0.6, enCok: 1.2, yaz: (v) => '%' + Math.round(v * 100) },
  { ad: 'Nişan alma', al: (s) => s.nisanSuresi ?? 0.2, enCok: 0.6, ters: true, yaz: (v) => `${v.toFixed(2).replace('.', ',')} sn` },
  { ad: 'Şarjör', al: (s) => s.sarjor, enCok: 120, us: 0.6, yaz: (v) => `${v} fişek` }
];
const oranla = (o, ham) => { const a = o.enAz ?? 0, t = kistir((ham - a) / (o.enCok - a), 0, 1); return kistir((o.ters ? 1 - t : t) ** (o.us ?? 1), 0.02, 1); };

/** Çubuk takımı. yaz(şimdiki, öteki): öteki verilirse fark renklenir. */
export class OlcutCubuklari {
  constructor() {
    this.sat = OLCUTLER.map((o) => { const d = el('i', { class: 'oc-dolu' }), f = el('i', { class: 'oc-fark' }), v = el('b', {}), n = el('em', {}); return { o, d, f, v, n, k: el('div', { class: 'oc-satir' }, el('span', { metin: o.ad }), v, n, el('div', { class: 'oc-yol' }, f, d)) }; });
    this.kok = el('div', { class: 'oc' }, ...this.sat.map((s) => s.k));
  }
  /** a: çubuğun gösterdiği silah, b: karşılaştırılan (temel). */
  yaz(a, b = null) {
    for (const s of this.sat) {
      const x = s.o.al(a), p = oranla(s.o, x), q = b ? oranla(s.o, s.o.al(b)) : p, iyi = p > q + 0.004, kotu = p < q - 0.004;
      s.v.textContent = s.o.yaz(x); s.d.style.width = Math.min(p, q) * 100 + '%'; s.f.style.width = Math.max(p, q) * 100 + '%';
      s.k.classList.toggle('iyi', iyi); s.k.classList.toggle('kotu', kotu);
      const y = b ? s.o.al(b) : x, yuz = y ? Math.round((x / y - 1) * 100) : 0; s.n.textContent = iyi || kotu ? (yuz ? (yuz > 0 ? '+' : '−') + Math.abs(yuz) + '%' : '') : '';
    }
  }
}

/** Silahın kısa künyesi: kalibre, şarjör, mermi hızı. */
export function silahKunyesi(anahtar, takili = []) {
  const s = silahiHesapla(anahtar, takili), t = SILAHLAR[anahtar], kal = (t.tamAd.split('·')[1] ?? t.tamAd).replace(/\(.*\)/, '').trim().toLocaleLowerCase('tr-TR').replace('×', '×');
  return [['Kalibre', /\d/.test(kal) ? kal : t.tamAd], ['Mermi hızı', s.mermiHizi ? `${sayiBicim(s.mermiHizi)} m/sn` : '—'], ['Atış biçimi', (t.atisModlari ?? []).map((m) => ({ TEKLI: 'tekli', TEKLİ: 'tekli', OTOMATIK: 'otomatik', PATLAMALI: 'üçlü', SURGULU: 'sürgülü' }[m] ?? String(m).toLocaleLowerCase('tr-TR'))).join(', ')], ['Dolu değiştirme', s.reloadSure ? `${s.reloadSure.dolu.toFixed(1).replace('.', ',')} sn` : '—']];
}

/** Parçanın getirdikleri ve götürdükleri: [{m, iyi}] */
export function parcaEtkileri(t) {
  const e = t.etki ?? {}, L = [], y = (v) => '%' + Math.round(Math.abs(v) * 100), ek = (v, az, cok, tersIyi = false) => { if (v) L.push({ m: v < 0 ? az : cok, iyi: tersIyi ? v < 0 : v > 0 }); };
  if (e.buyutme > 1) L.push({ m: `${e.buyutme} kat büyütür`, iyi: true });
  if (e.hasar) ek(e.hasar, '', `Hasar +${e.hasar}`); ek(e.hasarCarpan, `Hasar ${y(e.hasarCarpan)} düşer`, `Hasar ${y(e.hasarCarpan)} artar`);
  ek(e.geriTepmeDikey, `Dikey tepme ${y(e.geriTepmeDikey)} azalır`, `Dikey tepme ${y(e.geriTepmeDikey)} artar`, true); ek(e.geriTepmeYatay, `Yana tepme ${y(e.geriTepmeYatay)} azalır`, `Yana tepme ${y(e.geriTepmeYatay)} artar`, true);
  ek(e.toparlanma, 'Namlu geç toparlanır', 'Namlu çabuk toparlanır'); ek(e.sacilmaNisan, 'Nişanda daha isabetli', 'Nişanda dağılır', true); ek(e.sacilmaBel, 'Belden daha isabetli', 'Belden dağılır', true); ek(e.sacilmaHareket, 'Yürürken daha isabetli', 'Yürürken dağılır', true);
  ek(e.nisanSuresi, 'Daha çabuk nişan alır', 'Nişan alması yavaşlar', true); ek(e.hareketCarpan, `Hareket ${y(e.hareketCarpan)} yavaşlar`, `Hareket ${y(e.hareketCarpan)} hızlanır`); ek(e.sarjor, '', `Şarjör ${y(e.sarjor)} büyür`); ek(e.reloadSure, `Şarjör ${y(e.reloadSure)} çabuk değişir`, `Şarjör ${y(e.reloadSure)} geç değişir`, true);
  ek(e.menzilTam, `Menzil ${-e.menzilTam} m kısalır`, `Menzil ${e.menzilTam} m uzar`); ek(e.mermiHizi, 'Mermi yavaşlar', 'Mermi hızlanır'); if (e.zirhDelme) L.push({ m: 'Yelek ve ince siper deler', iyi: true }); if (e.yatmaBonusu) L.push({ m: 'Yatarken tepme neredeyse sıfır', iyi: true }); if (e.lazer) L.push({ m: 'Kırmızı lazer nokta', iyi: true }); if (e.fener) L.push({ m: 'Önünü aydınlatır', iyi: true });
  if (e.fark) L.push({ m: e.fark < 0 ? 'Düşman seni daha zor fark eder' : 'Düşman seni daha kolay fark eder', iyi: e.fark < 0 }); if (e.alevCarpan) L.push({ m: e.alevCarpan < 1 ? 'Namlu alevi küçülür' : 'Namlu alevi büyür', iyi: e.alevCarpan < 1 });
  return L.filter((x) => x.m);
}
export const etkiListesi = (t, enCok = 9) => el('ul', { class: 'etki' }, ...parcaEtkileri(t).sort((a, b) => b.iyi - a.iyi).slice(0, enCok).map((x) => el('li', { class: x.iyi ? 'iyi' : 'kotu', metin: x.m })));

/** Kart fotoğrafının çerçevesi: parça, silahın o yuvasına yaklaşılarak çekilir. */
export const PARCA_KARESI = { optik: 0.42, namlu: 0.42, altray: 0.46, sarjor: 0.5, dipcik: 0.5 };
