/* ============================================================
   Gorevler.js — HAREKÂT GÖREVLERİ

   Serbest modda gün hedefi yok. Garnizon Komutanlığı'ndaki
   harekât subayı iş verir; istersen alırsın, istersen kendi
   kafana göre takılırsın. Alınan görev saatin altında yazar.

   Her görevin savaşta bir karşılığı vardır: vurulan tesis
   üretmez, kırılan kol yürümez, tutulan hat çözülmez, korunan
   maden para getirir. "Şunu üç kere yap" türü iş yoktur.
     sart  şu an anlamlı mı · bas  başlarken alınan ölçü
     bitti / ilerleme / yer · senaryo  modes/Olaylar.js işletir
   ============================================================ */
import { oyun } from '../core/GameState.js';
import { bpKazan } from '../market/Market.js';
import { ses } from '../core/Audio.js';

const tesis = (id, ad, odul, soz) => ({ k: 'tesis-' + id, ad, odul, soz, sart: (c) => c.maresal.tesis(id)?.can > 0, bitti: (c) => c.maresal.tesis(id)?.can <= 0, yer: (c) => c.maresal.tesis(id)?.konum });
const sahnede = (k, ad, odul, soz, ek = {}) => ({ k, ad, odul, soz, senaryo: k, ...ek, sart: (c) => !c.olaylar.aktif && !c.sanayi.yagma && !c.sanayi.eskort && c.dalgalar.dalgaDurumu !== 'aktif' && (c.takvim?.gun ?? 1) >= (ek.gun ?? 1) && (ek.kosul?.(c) ?? true) });
const say = (al, n) => ({ bas: (c) => ({ n: al(c) }), bitti: (c, b) => al(c) - b.n >= n, ilerleme: (c, b) => `${Math.min(n, Math.max(0, al(c) - b.n))} / ${n}` });
const hatta = (c) => c.birlik.askerler.filter((a) => a.durumKodu !== 'sehit').length;
export const GOREVLER = [
  /* --- hat --- */
  { k: 'hat', ad: 'Sıradaki baskını kimse geçmeden püskürt', odul: 5200, soz: 'Bir dahaki baskında tek adam içeri girmesin Başkanım. Giren olursa bir sonrakinde yine deneriz.', sart: (c) => c.maresal.ateskes <= 0, bas: () => ({ g: 0, s: 0 }),
    bitti: (c, b) => { const d = c.dalgalar, akt = d.dalgaDurumu === 'aktif'; if (akt && !b.g) { b.g = 1; b.s = d.sizan; } else if (!akt && b.g) { b.g = 0; if (d.sizan <= b.s) return true; c.hud.bildirim('İÇERİ GİREN OLDU', 'Görev sürüyor, bir sonraki baskında dene', 'uyari', 4600, 'gorev'); } return false; }, ilerleme: (c, b) => (b.g ? (c.dalgalar.sizan > b.s ? 'giren oldu' : 'hat tutuyor') : 'baskın bekleniyor') },
  { k: 'zirh', ad: 'Dört zırhlı aracı durdur', odul: 7800, soz: 'Tankları geçitten dizi hâlinde geliyor. Dört tanesi orada kalsın, gerisi bir daha o yola girmez.', sart: (c) => (c.takvim?.gun ?? 1) >= 2 && c.maresal.ayakta('yakit'), ...say((c) => c.zirhli.imha, 4) },
  { k: 'hava', ad: 'Üç hava aracını düşür', odul: 8400, soz: 'Uçakları bombayı bırakıp gidiyor. Üçü düşsün, pilotları bir düşünsün. Uçaksavar da olur, füze de, sizin uçak da.', sart: (c) => (c.takvim?.gun ?? 1) >= 2 && c.maresal.ayakta('yakit'), ...say((c) => c.maresal.dusenHava ?? 0, 3) },
  { k: 'general', ad: 'Baskını yöneten generali vur', odul: 9000, soz: 'Sıradaki baskının başında bir generalleri var. Geçidin ağzında, adamlarının arkasında durur. O giderse baskın dağılır.', sart: (c) => c.dalgalar.dalgaDurumu === 'ara' && !!c.dalgalar.plan?.cepheGenerali, bas: (c) => ({ n: c.maresal.gen.filter((g) => g.sag).length }), bitti: (c, b) => c.maresal.gen.filter((g) => g.sag).length < b.n, yer: () => ({ x: 0, z: -128 }) },
  { k: 'mevcut', ad: 'Hattı yirmi iki askere tamamla', odul: 2600, soz: 'Büyük taarruz yaklaşıyor, hatta adam eksik. Kışlanın önünde bekleyenlere işaret edin yürüsünler. Yirmi iki kişiyle bu hat tutar.', sart: (c) => hatta(c) < 20, bitti: (c) => hatta(c) >= 22, ilerleme: (c) => `${hatta(c)} / 22`, yer: (c) => c.dunya.tesisler?.kislaKapisi },
  /* --- maden ve petrol --- */
  { k: 'madenduzen', ad: 'Bor madenini tam kadro çalıştır', odul: 5600, soz: 'Maden yarım çalışıyor Başkanım. İşçi tam olsun, makineler sağlam olsun, içeride en az dört asker dursun. Ordunun parası oradan geliyor.', sart: (c) => { const t = c.sanayi.T.bor; return t.isci < c.sanayi.gerek('bor') || t.durum < 85 || c.sanayi.muhafizlar('bor').length < 4; }, bitti: (c) => { const I = c.sanayi, t = I.T.bor; return t.isci >= I.gerek('bor') && t.durum >= 85 && I.muhafizlar('bor').length >= 4; }, ilerleme: (c) => { const I = c.sanayi, t = I.T.bor; return `işçi ${t.isci}/${I.gerek('bor')}, makine %${Math.round(t.durum)}, muhafız ${I.muhafizlar('bor').length}/4`; }, yer: () => ({ x: -108, z: 446 }) },
  { k: 'yagma', ad: 'İki yağmayı önle', odul: 6000, soz: 'Çapulcular madene dadandı. İki kere eli boş dönerlerse üçüncüye gelmezler.', ...say((c) => c.sanayi.onlenen, 2), yer: () => ({ x: -66, z: 462 }) },
  sahnede('boreskort', 'Cevher kamyonuna refakat et', 3000, 'Bir haftalık bor yüklü kamyon var, şoför yalnız çıkmam diyor. Haklı. Madenin kapısında sizi bekliyor.', { yer: () => ({ x: -85, z: 434 }) }),
  sahnede('tankereskort', 'Yakıt tankerine refakat et', 3400, 'Petrol sahasında dolu bir tanker bekliyor. Yolda iki yerde pusu ihtimali var. Araçla gidin, tankerin önünden ayrılmayın.', { gun: 2, yer: () => ({ x: 33, z: 434 }) }),
  /* --- taarruz --- */
  sahnede('karakolbaskin', 'Karşı karakolu ele geçir', 5000, 'Geçidin ucundaki karakol. Dokuz kişiler. Yanınıza bir manga alın, telsizden 6 ile çağırırsınız. Alınca bir süre tutmanız gerekecek.', { gun: 2 }),
  sahnede('toplanmayeri', 'Taarruz birliğini yola çıkmadan vur', 5200, 'Geçidin ağzında toplanıyorlar. Orada vurulan her adam yarın hatta gelmeyecek adam demek.', { gun: 3 }),
  sahnede('mevzial', 'Geçitteki siperleri temizle', 4200, 'Her baskın o siperlerden çıkıyor. Temizleyip patlatın, açıktan yürümek zorunda kalsınlar.', { gun: 3 }),
  /* --- Volkarya'nın içi --- */
  tesis('radar', 'Volkarya radarını sustur', 6200, 'Pistin batı ucunda bir radarları var, dönüp duruyor. O durursa bataryaları füzemizi geç görür. Füzeyle de olur, elle de.'),
  tesis('yakit', 'Akaryakıt deposunu yak', 6800, 'Drenova\'nın doğusunda dört tank var. Yakıt biterse uçak kalkmaz, tank yürümez.'),
  tesis('cephane', 'Cephaneliklerini uçur', 7200, 'Kışlalarının arkasında iki sığınak. İçi dolu. Boşalırsa füze de atamazlar, topçu da susar.'),
  tesis('vdemir', 'Demir dökümhanesini durdur', 8800, 'Hava üssünün kuzeyinde ocak ve dökümhane var. Mermileri de zırhları da oradan çıkıyor. Yolu uzun, ama değer.'),
  tesis('vpetrol', 'Petrol sahasını yak', 9200, 'Dökümhanenin doğusunda kuyular. Depoyu yakarsan iki gün, kuyuyu yakarsan bir hafta yürüyemezler.'),
  tesis('telsiz', 'Telsiz direğini kes', 4800, 'Otuz metre direk. Düşerse birlikleri birbirini bulamaz, baskınlar dağınık gelir.'),
  { k: 'batarya', ad: 'İki hava savunma bataryasını sök', odul: 9800, soz: 'Füzelerimizin yarısı havada kalıyor. İki batarya susarsa kapı aralanır. Önce yemle yorun, sonra asıl füzeyi atın.', sart: (c) => c.maresal.u.tesisler.filter((t) => t.batarya && t.can > 0).length >= 3, bas: (c) => ({ n: c.maresal.u.tesisler.filter((t) => t.batarya && t.can > 0).length }), bitti: (c, b) => { const n = c.maresal.u.tesisler.filter((t) => t.batarya && t.can > 0).length; if (n > b.n) b.n = n; return b.n - n >= 2; }, ilerleme: (c, b) => `${Math.max(0, b.n - c.maresal.u.tesisler.filter((t) => t.batarya && t.can > 0).length)} / 2` },
  { k: 'atom', ad: 'Enstitüden bir parça getir', odul: 8000, soz: 'Atom merkezinin eksik parçaları Drenova\'daki enstitüde duruyor. Bir tanesi gelirse bizimkiler gerisini tamamlar.', sart: (c) => Object.values(c.atomGorevi.durum).includes('dusman') && (c.takvim?.gun ?? 1) >= 2, bas: (c) => ({ n: c.atomGorevi.takili }), bitti: (c, b) => c.atomGorevi.takili > b.n, yer: () => ({ x: 207, z: -640 }) }
];

export class Gorevler {
  constructor(c) { this.c = c; this.simdi = null; this.biten = []; }
  teklif(n = 3) { const L = GOREVLER.filter((g) => g.k !== this.simdi?.g.k && (g.sart?.(this.c) ?? true) && this.biten.at(-1) !== g.k); return L.sort((a, b) => this.biten.filter((x) => x === a.k).length - this.biten.filter((x) => x === b.k).length || Math.random() - 0.5).slice(0, n); }
  al(g) {
    if (g.senaryo) { /* sahnesi olan iş: olay yürütücüsüne geçer, ödül iki parçadır */ const S = this.c.olaylar.baslat(g.senaryo); if (!S) { this.c.hud.bildirim('ŞU AN OLMAZ', 'Süren bir iş var, bitince yine sor', 'uyari', 3600, 'gorev'); return; } this.simdi = { g, b: { n: this.c.olaylar.toplam } }; ses.arayuz('bildirim'); const y = g.yer?.(this.c); if (y) this.c.harita.isaretEkle(y.x, y.z); this._yaz(); return; }
    this.simdi = { g, b: g.bas?.(this.c) ?? {} }; ses.arayuz('bildirim'); this.c.hud.bildirim('GÖREV ALINDI', g.ad, 'basari', 4200, 'gorev'); const y = g.yer?.(this.c); if (y) this.c.harita.isaretEkle(y.x, y.z); this._yaz(); }
  birak() { if (this.simdi?.g.senaryo && this.c.olaylar.aktif) this.c.olaylar._kapat(); this.simdi = null; this._yaz(); }
  _yaz() { const s = this.simdi, i = s && s.g.ilerleme?.(this.c, s.b); const ol = this.c.olaylar?.baslik; this.c.hud.gorevBasligi(ol ? ol : s ? s.g.ad + (i ? ` · ${i}` : '') : ''); }
  guncelle(dt) { if ((this._t = (this._t ?? 0) - dt) > 0) return; this._t = 1; if (!this.simdi) return; const { g, b } = this.simdi;
    if (g.senaryo) { const O = this.c.olaylar; if (O.aktif) return; if (O.toplam > b.n) this.tamamla(); else { this.simdi = null; this.c.hud.bildirim('GÖREV BAŞARISIZ', g.ad, 'uyari', 5000, 'gorev'); this._yaz(); } return; }
    if (g.bitti(this.c, b)) this.tamamla(); else this._yaz();
  }
  tamamla() { if (!this.simdi) return false; const { g } = this.simdi; this.biten.push(g.k); if (this.biten.length > 30) this.biten.shift(); this.simdi = null; oyun.paraEkle(g.odul, 'gorev'); const bp = bpKazan('gorev'); ses.arayuz('satin'); this.c.hud.bildirim('GÖREV TAMAM', `${g.ad} · +${g.odul.toLocaleString('tr-TR')} ₺${bp ? `, +${bp} BorParası` : ''}`, 'basari', 6000, 'gorev'); this._yaz(); return true; }
  durumuVer() { return { s: this.simdi && [this.simdi.g.k, this.simdi.b], b: this.biten }; }
  durumuYukle(k) { this.simdi = null; this.biten = k?.b ?? []; const g = k?.s && GOREVLER.find((x) => x.k === k.s[0]); if (g && !g.senaryo) this.simdi = { g, b: k.s[1] ?? {} }; this._yaz(); }
}
