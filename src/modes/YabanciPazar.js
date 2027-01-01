/* ============================================================
   YabanciPazar.js — DRENOVA VE RİMAL ÇARŞISINDA SATIŞ

   Satıcı düşman subayı değildir: parası olana satar. Aramız
   kötüyse pahalı satar, ülke bizimse ucuza. Her ülkenin kendi
   yiyeceği, kendi silahı vardır.
   ============================================================ */
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { SERBEST } from '../core/Utils.js';
import { rastgeleSec } from '../core/Utils.js';
import { Sehirli } from '../entities/Civilian.js';
import { SILAHLAR } from '../weapons/WeaponRegistry.js';

/** e: {can, sakin, ic: içecek, adet} */
const YEMEK = {
  volk: [
    { ad: 'Borş, üstünde smetana', f: 35, e: { can: 38, sakin: 0.3 }, not: 'Sıcak tabak, +38 can', soz: 'Tabağı sıyır, ayıptır yoksa.' },
    { ad: 'Votka, kesme bardakta', f: 30, e: { ic: 'votka' }, not: 'Ele gelir, yudumlanır', soz: 'Kara ekmeği koklamadan içme.' },
    { ad: 'Bir şişe votka', f: 120, e: { ic: 'votka', adet: 5 }, not: 'Beş bardak çıkar', soz: 'Yarısı yolda biter, biliyorum.' },
    { ad: 'Kvas', f: 14, e: { can: 10 }, not: 'Ekmekten yapılma, +10 can', soz: 'Çocuklara da veriyoruz bunu.' },
    { ad: 'Mantılı et suyu', f: 42, e: { can: 45 }, not: '+45 can', soz: 'Annemin tarifi. Annem iyi aşçı değildi, ben düzelttim.' },
    { ad: 'Füme balık ve kara ekmek', f: 26, e: { can: 24 }, not: '+24 can', soz: 'Kılçığına dikkat et.' },
    { ad: 'Semaver çayı', f: 8, e: { ic: 'cay' }, not: 'Ele gelir, yudumlanır', soz: 'Reçeli içine atma, kaşıkla ye.' }
  ],
  kas: [
    { ad: 'Hurma ve deve sütü', f: 22, e: { can: 24 }, not: '+24 can', soz: 'Çekirdeğini cebine koy, belki bir yere dikersin.' },
    { ad: 'Nohut ezmesi, sıcak pide', f: 24, e: { can: 28 }, not: '+28 can', soz: 'Kaşık yok. Pide kaşıktır.' },
    { ad: 'Közde kuzu, pilav', f: 48, e: { can: 50 }, not: '+50 can', soz: 'Otur da ye, ayakta yenmez bu.' },
    { ad: 'Falafel dürüm', f: 18, e: { can: 20 }, not: '+20 can', soz: 'Acısı bol, su yanda.' },
    { ad: 'Nar suyu', f: 12, e: { can: 10 }, not: '+10 can', soz: 'Gömleğine damlatma, çıkmaz.' },
    { ad: 'Naneli çay', f: 6, e: { ic: 'cay' }, not: 'Ele gelir, yudumlanır', soz: 'İlk bardak acı, ikinci tatlı, üçüncü hafif.' },
    { ad: 'Kakuleli kahve', f: 9, e: { ic: 'kahve' }, not: 'Ele gelir, yudumlanır', soz: 'Fincanı sallarsan yeter demektir.' }
  ]
};
const SILAH = { volk: ['vk9', 'vks', 'vk3', 'vk60'], kas: ['kas47', 'kasdrg', 'kasr', 'rpg7'] }, SARF = [
  { ad: 'Bir paket sigara', f: 55, k: 'sigara', not: 'Yirmi dal' }, { ad: 'Elindeki silaha mermi', f: 90, k: 'mermi', not: 'Dört şarjör' }, { ad: 'El bombası', f: 160, k: 'bomba', not: 'İki tane' }, { ad: 'Sargı bezi', f: 60, k: 'sargi', not: 'Sağ tıkla sarılır' }, { ad: 'Molotof', f: 110, k: 'molotof', not: 'İki şişe' }
];
const SELAM = { volk: ['Ne lazım? Çabuk ol, devriye geçer.', 'Para paradır, üniforma görmem ben.', 'Kapıyı kapat, soğuk giriyor.'], kas: ['Buyur, gölgeye gel.', 'Bakmak bedava, dokunmak pazarlık ister.', 'Uzaktan gelmişsin, ayakların söylüyor.'] };

export class YabanciPazar {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.N = []; }
  /** Ülke bizimse ucuz, aramız kötüyse pahalı. */
  kat(u) { const c = this.c; if (c.online?.acik) return c.online.sen?.ulke === { volk: 'volkarya', kas: 'kasraq' }[u] ? 0.8 : 1.15; const b = u === 'volk' ? c.devlet.yonetimde : c.kasraq.fetih, i = u === 'volk' ? c.devlet.iliski : c.kasraq.iliski; return b ? 0.8 : i > 30 ? 0.95 : i > -20 ? 1.15 : 1.5; }
  ac(e) {
    const u = e.carsi, c = this.c; this.kim = u === 'kas' ? 'Yasir' : e.raf ? 'Pavel' : 'Galina'; if (e.raf) return this._raf(u, e.raf); c.hud.altyazi(`${u === 'volk' ? 'Tezgâhtar Galina' : 'Bakkal Yasir'}: ${rastgeleSec(SELAM[u])}`, 2800);
    c.hizliSecim.ac({ baslik: () => `${u === 'volk' ? 'DRENOVA HALK MARKETİ' : 'RİMAL BAKKALI'}  ·  ${oyun.kunye.para.toLocaleString('tr-TR')} ₺`, vazgec: 'Çık', secenekler: () => [{ ad: 'Yiyecek ve içecek', not: u === 'volk' ? 'Borş, votka, kvas' : 'Hurma, pide, naneli çay', is: () => this._raf(u, 'yemek', true) }, { ad: 'Silahlar', not: 'Bu ülkenin kendi yapımı', is: () => this._raf(u, 'silah', true) }, { ad: 'Cephane, sigara, sargı', not: 'Tezgâhın altından', is: () => this._raf(u, 'sarf', true) }] });
  }
  _raf(u, r, geri = false) {
    const c = this.c, k = this.kat(u), F = (f) => Math.round(f * k), para = () => oyun.kunye.para, tl = (n) => `${n.toLocaleString('tr-TR')} ₺`;
    const L = () => (r === 'yemek' ? YEMEK[u].map((y) => ({ ad: y.ad, not: `${tl(F(y.f))} · ${y.not}`, kapali: para() < F(y.f), ayar: !y.e.ic, is: () => this._al(F(y.f), () => this._ye(y), u, y.soz) })) : r === 'silah' ? SILAH[u].map((a) => { const t = SILAHLAR[a], f = F(a === 'rpg7' ? 7200 : t.fiyat * 0.75), v = !!c.tecizhat.nerede(a); return { ad: t.tamAd ?? t.ad, not: v ? 'Sende var' : tl(f), kapali: v || para() < f, ayar: true, is: () => this._al(f, () => { const y = c.tecizhat.ver(a, {}); if (y) SERBEST.ag?.silah?.(a); return y ? t.ad : null; }, u, u === 'volk' ? 'Kayıt yok, fiş yok. Görmedin beni.' : 'Babamınkiydi. Herkese öyle derim.') }; }) : SARF.map((q) => ({ ad: q.ad, not: `${tl(F(q.f))} · ${q.not}`, kapali: para() < F(q.f), ayar: true, is: () => this._al(F(q.f), () => this._sarf(q.k), u) })));
    c.hizliSecim.ac({ baslik: () => `${{ yemek: 'YİYECEK VE İÇECEK', silah: 'SİLAHLAR', sarf: 'CEPHANE VE SARF' }[r]}  ·  ${tl(para())}`, vazgec: 'Çık', secenekler: () => [...L(), ...(geri ? [{ ad: 'Öbür raflar', is: () => this.ac({ carsi: u }) }] : [])] });
  }
  _al(f, ver, u, soz = null) { if (!oyun.paraHarca(f)) { ses.arayuz('hata'); return; } const c = this.c, ad = ver(); if (ad === null) { oyun.paraEkle(f, 'iade'); ses.arayuz('hata'); c.hud.altyazi('Bunu taşıyacak yerin yok.', 2200); return; } ses.arayuz('satinAlma'); c.hud.bildirim(ad.toLocaleUpperCase('tr-TR'), 'Alındı', 'basari', 2400, 'yabanci'); if (soz) c.hud.altyazi(`${this.kim}: ${soz}`, 3000); c.hud.envanteriGuncelle(c.tecizhat.seritVerisi()); if (u === 'kas' && Math.random() < 0.3) c.kasraq.degis?.(0.6); }
  _ye(y) { const c = this.c, e = y.e; if (e.can) { c.oyuncu.canVer?.(e.can); ses.yudum?.(); } if (e.sakin) c.oyuncu.sakinlikVer?.(e.sakin); if (e.ic) { c._icecekVer(e.ic); if (e.adet) c.tecizhat.ver(e.ic, { adet: e.adet - 1 }); } return y.ad; }
  _sarf(k) { const c = this.c, T = c.tecizhat; if (k === 'sigara') { c.market?._esyaUygula({ etki: { sigara: 20 } }); return 'Sigara'; } if (k === 'sargi') { c.market?._esyaUygula({ etki: { sargi: 1 } }); return 'Sargı bezi'; } if (k === 'bomba') { T.ver('elbombasi', { adet: 2 }); return 'El bombası'; } if (k === 'molotof') { T.ver('molotof', { adet: 2 }); return 'Molotof'; } const a = T.aktif; if (a?.tanim?.tur !== 'atesli') return null; return T.cephaneEkle(a.anahtar, (a.tanim.sarjor ?? 30) * 4) ? 'Mermi' : null; }

  /* ---------------- satıcılar ---------------- */
  _kur() { const D = this.D; for (const [u, S] of [['volk', D.ulke], ['kas', D.kasraq]]) for (const y of S.saticilar ?? []) this.N.push({ u, y, h: null }); this._kuruldu = true; }
  _dogur(q) { const v = q.u === 'volk', kisi = v ? (q.y.kantin ? { k: 'galina2', ad: 'KANTİNCİ PAVEL', gor: { ust: '#5f6c70', baslik: 'onlukkep' } } : { k: 'galina', ad: 'TEZGÂHTAR GALİNA', gor: { kadin: true, sac: '#b8925a', ust: '#35586a' } }) : null, h = v ? new Sehirli(q.y.kantin ? 'esnaf' : 'kadin', this.D, { kisi, yer: { konum: q.y.konum, yaw: q.y.yaw, dukkan: 'yabanci' } }) : new Sehirli('kasEsnaf', this.D, { yer: { konum: q.y.konum, yaw: q.y.yaw, dukkan: 'yabanci' } }); h.dogur(q.y.konum.clone()); h[v ? 'volk' : 'kas'] = true; this.D.kok.add(h.kok); q.h = h; }
  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe' && !c.online?.acik) return; if (!this._kuruldu) this._kur();
    if (this._sh > 0 || (this._sg ?? 0) > 0.001) { const o = c.oyuncu, t = c.zaman; this._sh = Math.max(0, (this._sh ?? 0) - dt); const h = Math.min(1, this._sh / 25) * Math.min(1, (this._n ?? 1) / 4); this._sg = (this._sg ?? 0) + (h - (this._sg ?? 0)) * Math.min(1, dt * 0.8); const g = this._sg, a = Math.sin(t * 0.9) * 0.05 * g, b = Math.sin(t * 0.63 + 1) * 0.03 * g; o.bakis.yaw += (a - (this._ea ?? 0)) * 0.55; o.bakis.pitch += (b - (this._eb ?? 0)) * 0.5; this._ea = a; this._eb = b; o.sarhosRoll = Math.sin(t * 0.7) * 0.075 * g; if (this._sh <= 0 && g < 0.002) { this._n = 0; o.sarhosRoll = 0; } }
    if ((this._s = (this._s ?? 0) - dt) <= 0) { this._s = 0.7; for (const q of this.N) { const u = q.y.konum.distanceTo(c.oyuncu.konum); if (!q.h && u < 70) { this._dogur(q); break; } if (q.h) q.h.kok.visible = u < 90; } } for (const q of this.N) if (q.h?.kok.visible) q.h.guncelle(dt, { zaman: c.zaman, oyuncu: c.oyuncu });
  }
  /** Votka yudumu: üç bardaktan sonra dünya belirgin sallanır. */
  sarhos(n = 1) { this._n = (this._n ?? 0) + n * 0.5; this._sh = Math.min(140, (this._sh ?? 0) + 16 * n); if (this._n > 3 && !this._uy) { this._uy = true; this.c.hud.altyazi('Başın dönüyor. Biraz yürü, geçer.', 3200); setTimeout(() => { this._uy = false; }, 6e4); } }
}
