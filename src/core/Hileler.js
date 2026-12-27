/* ============================================================
   Hileler.js — GİZLİ KOMUTLAR

   Konsola (tire tuşu) yazılır. Oyunun hiçbir ekranında
   listelenmez; bilinmeyen komut sessizce yutulur, "yok" bile
   demez. Hepsini tek panelde gösteren ana parola da bir hiledir.

   Aç-kapa hileler oturumluktur. Para ve cephanelik hileleri
   eski hâlinin yedeğini künyeye yazar; oyun kapanıp açılsa da
   geri alınabilir.
   ============================================================ */

import { YENILER, OTO } from '../entities/FuzeArge.js';
import { gecitX } from '../world/Terrain.js';
import { HALLER } from '../entities/HavaKalkani.js';
import { SENARYOLAR } from '../diyalog/Senaryolar.js';
import * as THREE from 'three';
import { HILE } from './HileDurumu.js';
import { PARK_YERLERI } from '../world/AracParki.js';
import { oyun } from './GameState.js';
import { ayarlar } from './Settings.js';
import { kistir, rastgele } from './Utils.js';
import { SILAHLAR, TAKVIYELER } from '../weapons/WeaponRegistry.js';
import { DUSMAN_TURLERI } from '../entities/Enemy.js';
import { KESIMLER } from '../entities/Taktik.js';
import { BICAK_SIRASI, BICAKLAR } from '../weapons/BicakTurleri.js';
import { FUZE_SIRASI } from '../entities/FuzeModel.js';
import { PARCA_SIRASI } from '../world/Nukleer.js';

const sayi = (m, v, a, u) => { const n = Number(String(m ?? '').replace(',', '.')); return Number.isFinite(n) && m !== '' && m != null ? kistir(n, a, u) : v; };
const HAVA = { acik: 'acik', açık: 'acik', parcali: 'parcali', parçalı: 'parcali', kapali: 'kapali', kapalı: 'kapali', sis: 'sis', yagmur: 'yagmur', yağmur: 'yagmur', firtina: 'firtina', fırtına: 'firtina' };
const SADE = (s) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');

/* bayrak: HILE'deki aç-kapa anahtarı; ac/kapat: geçişte yapılan iş;
   is: bir kerelik iş, bildirim metni döndürür (false = olmadı) */
export const LISTE = [
  { grup: 'Baskınlar' },
  { kod: 'denizcarsafgibi', ad: 'Baskınları kapat', not: 'Süren baskın biter, açık kaldıkça yenisi gelmez', bayrak: 'dalgaYok', ac: (h) => h.hepsiniVur() },
  { kod: 'dalgagel', ek: 'sayı', ad: 'İstediğin baskını başlat', not: 'dalgagel 7', is: (h, a) => { const n = Number(a[0]); if (!Number.isInteger(n) || n < 1 || n > 100) return false; HILE.dalgaYok = false; h.c.dalgaAyarla(n); return `${n}. baskın hazırlanıyor`; } },
  { kod: 'gelsinler', ad: 'Baskını hemen başlat', not: 'Beklemeyi atlar, ateşkeste bile', is: (h) => { const d = h.d; HILE.dalgaYok = false; if (d.dalgaDurumu === 'aktif') return 'Baskın zaten sürüyor'; if (d.dalgaDurumu !== 'ara') d.sonrakiDalgayaGec(0.2, true); d.araSuresi = 0.2; return 'Geliyorlar'; } },
  { kod: 'nezamanulan', ad: 'Baskın ne zaman?', not: 'Gizli sayacı ve asıl yönü söyler', is: (h) => h.bilgi() },
  { kod: 'dagilinlan', ad: 'Sahadaki düşmanı temizle', is: (h) => `${h.hepsiniVur()} düşman etkisiz` },
  { kod: 'kipirdamayin', ad: 'Düşmanı dondur', bayrak: 'dondur' },
  { kod: 'gozumekumkacti', ad: 'Düşman ıskalasın', not: 'Ateş ederler, vuramazlar', bayrak: 'kor' },
  { kod: 'misafirvar', ek: 'tür adet', ad: 'Önüne düşman getir', not: `misafirvar sizici 5. Türler: ${Object.keys(DUSMAN_TURLERI).map(SADE).join(', ')}`, is: (h, a) => h.dogur(a) },

  { grup: 'Sen' },
  { kod: 'aciktimciddenyahu', ad: 'Ölümsüzlük', get: (h) => h.c.oyuncu.dokunulmaz, set: (h, v) => { h.c.oyuncu.dokunulmaz = v; } },
  { kod: 'benyokum', ad: 'Görünmezlik', not: 'Düşman seni hedef almaz', bayrak: 'gorunmez' },
  { kod: 'mermibedava', ad: 'Sonsuz mermi', bayrak: 'mermi' },
  { kod: 'tektiklapaket', ad: 'Tek atışta indir', bayrak: 'tekAtis' },
  { kod: 'tasgibiel', ad: 'Tepme ve dağılma yok', bayrak: 'tepmesiz' },
  { kod: 'tavukgibikos', ek: 'kat', ad: 'Hızlı koş', not: 'tavukgibikos 3 (1,5 ile 6 arası)', deger: 'hiz', v: 2.2, a: 1.5, u: 6 },
  { kod: 'ziplazipla', ek: 'kat', ad: 'Yüksek zıpla', not: 'Düşünce canın yanmaz', deger: 'zipla', v: 2, a: 1.2, u: 5 },
  { kod: 'duvarneki', ad: 'Duvardan geç ve uç', not: 'Boşluk yükselir, eğilme tuşu alçalır, koşma hızlandırır', bayrak: 'hayalet' },
  { kod: 'dedeminilaci', ad: 'Can ve zırhı doldur', is: (h) => { const o = h.c.oyuncu; o.can = o.enFazlaCan; o.enFazlaZirh = Math.max(100, o.enFazlaZirh ?? 0); o.zirh = o.enFazlaZirh; return 'Turp gibisin'; } },

  { grup: 'Cephanelik ve para' },
  { kod: 'hoi4bokumuyesin', ad: 'Para', not: 'Kapatınca eski paran döner', get: () => oyun.kunye.hileYedek?.para !== undefined, set: (h, v) => { const k = oyun.kunye, y = (k.hileYedek ??= {}); if (v) { y.para = k.para; k.para = 99999999; } else { k.para = y.para; delete y.para; } oyun.kaydet(); } },
  { kod: 'cephanelikbenim', ad: 'Bütün silahlar ve parçalar', not: 'Kapatınca kendi envanterin döner', get: () => !!oyun.kunye.hileYedek?.silah, set: (h, v) => { const k = oyun.kunye, y = (k.hileYedek ??= {}); if (v) { y.silah = [...k.sahipSilahlar]; y.takviye = structuredClone(k.takviyeler); const L = Object.keys(SILAHLAR).filter((s) => [2, 4].includes(SILAHLAR[s].yuva)); k.sahipSilahlar = [...new Set([...k.sahipSilahlar, ...L])]; for (const s of L) k.takviyeler[s] = [...new Set([...(k.takviyeler[s] ?? []), ...Object.keys(TAKVIYELER)])]; } else { k.sahipSilahlar = y.silah; k.takviyeler = y.takviye; delete y.silah; delete y.takviye; } oyun.kaydet(); } },
  { kod: 'bileykasi', ad: 'Bütün bıçaklar', not: 'Hepsi senin olur, kasadan çıkmış gibi kalır', is: () => { oyun.kunye.bicaklar = [...BICAK_SIRASI]; oyun.kaydet(); return `${BICAK_SIRASI.length} bıçak sende`; } },
  { kod: 'bicakver', ek: 'ad', ad: 'Eline bıçak ver', not: `bicakver karambit. ${BICAK_SIRASI.join(', ')}`, is: (h, a) => { const k = SADE(a[0] ?? ''); if (!BICAKLAR[k]) return false; oyun.bicakAl(k); oyun.kunye.bicak = k; oyun.kaydet(); h.c.tecizhat.takviyeleriUygula('bicak', []); return BICAKLAR[k].ad; } },
  { kod: 'ortalikyangin', ek: 'adet', ad: 'Molotof, dinamit ve C4', not: 'ortalikyangin 10', is: (h, a) => { const n = Math.round(sayi(a[0], 5, 1, 50)); for (const k of ['c4', 'dinamit', 'molotof']) h.c.tecizhat.ver(k, { adet: n }); return `Her birinden ${n} tane çantanda`; } },
  { kod: 'silahver', ek: 'ad', ad: 'Eline silah ver', not: `silahver akm. ${Object.keys(SILAHLAR).filter((s) => [2, 4].includes(SILAHLAR[s].yuva)).join(', ')}`, is: (h, a) => { const s = Object.keys(SILAHLAR).find((k) => k.toLowerCase() === (a[0] ?? '').toLowerCase() && [2, 4].includes(SILAHLAR[k].yuva)); if (!s) return false; const t = h.c.tecizhat; t.ver(s, { kusan: true }); return SILAHLAR[s].ad; } },

  { grup: 'Birlik ve sığınak' },
  { kod: 'demirbirlik', ad: 'Askerler ölmesin', bayrak: 'birlik' },
  { kod: 'ayagakalkin', ad: 'Yaralı ve kayıpları geri getir', is: (h) => h.kaldir() },
  { kod: 'takviyegel', ek: 'adet', ad: 'Hatta asker getir', not: 'takviyegel 4 (en çok 8)', is: (h, a) => h.takviye(sayi(a[0], 2, 1, 8) | 0) },
  { kod: 'gokyuzubizim', ad: 'Hava desteği hep hazır', bayrak: 'hava' },
  { kod: 'depolardolu', ad: 'Sığınak kaynakları bitmesin', not: 'Yakıt, havan mermisi, tel', bayrak: 'depo' },
  { kod: 'sahingozu', ad: 'Düşmanı duvarın ardından gör', not: 'Haritada da görünür', bayrak: 'rontgen' },

  { grup: 'Dünya' },
  { kod: 'saatkac', ek: 'saat', ad: 'Saati ayarla', not: 'saatkac 21:30', is: (h, a) => { const [s, d] = (a[0] ?? '').split(/[:.]/).map(Number); if (!Number.isFinite(s) || s < 0 || s > 24) return false; h.z.saatiAyarla(s + (Number.isFinite(d) ? d : 0) / 60); return 'Saat ' + h.z.saatMetni; } },
  { kod: 'havadanbahset', ek: 'hava', ad: 'Havayı değiştir', not: 'acik, parcali, kapali, sis, yagmur, firtina', is: (h, a) => { const v = HAVA[a[0]]; if (!v) return false; h.z.havaAyarla(v, true); return 'Hava: ' + a[0]; } },
  { kod: 'agircekim', ek: 'hız', ad: 'Oyun hızı', not: 'agircekim 0,3 yavaşlatır, agircekim 3 hızlandırır', deger: 'zaman', v: 0.35, a: 0.1, u: 4 },
  { kod: 'ucurbeni', ek: 'yer', ad: 'Işınlan', not: `hat, gonder, siginak, depo, kisla, hastane, pist, bakkal, kasaba, meydan, havalimani, garnizon, fuze, atom, garaj, zirhli, gecit, drenova, enstitu, saray, isaret, ya da ucurbeni 20 40. Büyük şehirler: samsun, murmansk ya da mahallenin, sokağın adı (ucurbeni atakum)`, is: (h, a) => h.isinla(a) },
  { kod: 'sabaholdu', ad: 'Ertesi güne geç', is: (h) => { const o = h.c.takvim.gunuBitir(); h.hepsiniVur(); h.d.yeniGun(); h.z.saatiAyarla(6.2); return o.baslik; } },

  { grup: 'Ordular' },
  { kod: 'maresalnedusunur', ad: 'Düşman karargâhını dinle', not: 'Mareşalin er, mühimmat, yakıt, moral durumu ve sıradaki planı', is: (h) => h.c.maresal.rapor().map((r) => r.join(': ')).join(', ') },
  { kod: 'baskomutan', ek: 'sayı', ad: 'Kıta takviyesi', not: 'baskomutan 12: hatta yeni asker, mangalara paylaştırılır', is: (h, a) => { const n = kistir(Math.round(Number(a[0]) || 12), 1, 40), r = h.takviye(n); h.c.ordu.mangala(); return r; } },
  { kod: 'havalarbizim', ad: 'Düşman hava araçlarını düşür', is: (h) => { let n = 0; for (const u of [...h.c.maresal.jetler, h.c.maresal.heli]) if (u.havada) { u.hasarAl(1e5); n++; } return n ? n + ' hava aracı düştü' : 'Havada düşman yok'; } },
  { kod: 'jetgelsin', ad: 'Düşman uçağı kaldır', is: (h) => { h.c.maresal.yakit = 90; return h.c.maresal._jetKaldir(0) === false ? 'Uçak hazır değil' : 'Volkarya uçağı kalkışa gidiyor'; } },
  { kod: 'kuzgungelsin', ad: 'Düşman helikopteri çağır', not: 'kuzgungelsin indir: geriye komando bırakır', is: (h, a) => { h.c.maresal.yakit = 90; return h.c.maresal._kuzgun(0, a[0] === 'indir') ? 'Kuzgun kalkıyor' : 'Helikopter hazır değil'; } },
  { kod: 'baristayiz', ek: 'gün', ad: 'Ateşkes', is: (h, a) => { h.c.maresal.ateskes = kistir(Math.round(Number(a[0]) || 3), 0, 99); return h.c.maresal.ateskes + ' gün ateşkes'; } },

  { grup: 'Araçlar ve gökyüzü' },
  { kod: 'demirdendag', ad: 'Bindiğin araç hasar almasın', not: 'Kara ve hava, mühimmatı da bitmez', bayrak: 'aracSaglam' },
  { kod: 'garajadon', ad: 'Bütün araçlar yenilensin', not: 'Yok olanlar parka, uçak ve helikopter yerine döner', is: (h) => h.filoYenile() },
  { kod: 'arabamnerede', ek: 'tür', ad: 'Önüne araç getir', not: 'tank, tir, kamyon, cip, araba', is: (h, a) => h.aracGetir(a[0] ?? 'tank') },
  { kod: 'pilotbenim', ek: 'ucak', ad: 'Olduğun yerden hava aracına bin', not: 'pilotbenim helikopter ya da pilotbenim ucak', is: (h, a) => h.pilotYap(a[0]) },
  { kod: 'demirgelsin', ek: 'şehir', ad: 'Düşmanın zırhlı kolu gelsin', not: 'demirgelsin sehir: kasabayı almaya gelirler', is: (h, a) => { const s = a[0] === 'sehir'; h.c.zirhli.kolKur({ tank: s ? 3 : 2, kamyon: s ? 3 : 1, cip: 2, sehir: s }); return s ? 'Hedefleri kasaba' : 'Zırhlı kol yola çıktı'; } },
  { kod: 'hurdayacikti', ad: 'Düşman araçlarını yok et', is: (h) => { let n = 0; for (const a of [...h.c.filo.liste]) if (a.volk && a.canli) { a.hasarAl(1e6, 'top'); n++; } return n + ' araç hurda'; } },
  { kod: 'devrilsin', ad: 'Baktığın binayı yık', is: (h) => h.binaYik() },
  { kod: 'ustalargeldi', ad: 'Yıkılan her şeyi onar', is: (h) => { const S = h.c.dunya.sehir, n = h.c.yikim.kayit().length + Object.values(S.kayit()).reduce((t, q) => t + q.L.length, 0); h.c.yikim.hepsiniOnar(); S.onar(); return n + ' yapı ayakta'; } },

  { grup: 'Füze, atom, işgal' },
  { kod: 'bacayasigmaz', ad: 'Füzeler bitmesin', not: 'Depo eksilmez, boş rampa hemen dolar', bayrak: 'fuzeSinirsiz' },
  { kod: 'hocamgeldi', ad: 'Teknisyen ve koordinatör hazır', not: 'Yedi rampaya teknisyen, salona koordinatör', is: (h) => { const f = h.c.fuzeler; let n = 0; for (const k of FUZE_SIRASI) if (!f.rampa[k].teknisyen) { const u = f.uzmanlar.find((q) => q.tur === 'teknisyen' && !q.yer) ?? f.uzmanEkle('teknisyen'); if (u) { f.gorevVer(u, k); n++; } } if (!f.koordinator) { const u = f.uzmanlar.find((q) => q.tur === 'koordinator') ?? f.uzmanEkle('koordinator'); if (u) { f.gorevVer(u, 'salon'); n++; } } return `${n} kişi görev başında`; } },
  { kod: 'profesorum', ad: 'Atom parçaları çantaya', is: (h) => { const a = h.c.atomGorevi; let n = 0; for (const k of PARCA_SIRASI) if (a.durum[k] === 'dusman') { a.durum[k] = 'canta'; h.c.tecizhat.ver('atom_' + k); n++; } a._goster(); return n ? n + ' parça çantanda' : 'Alınacak parça kalmamış'; } },
  { kod: 'tufankoptu', ad: 'Atom başlığını rampaya tak', not: 'Atıldıktan sonra da yeniden kurar', is: (h) => { const a = h.c.atomGorevi, N = h.c.nukleer; if (N.hazir) return 'Zaten rampada'; if (a.asama >= 2) { N.stok = 1; N.uretim = 0; N._rampaYaz(); return 'Yeni başlık rampada'; } if (a.asama === 1) return 'Vinç çalışıyor'; for (const k of PARCA_SIRASI) { if (a.durum[k] === 'canta') h.c.tecizhat.esyaAl('atom_' + k); a.durum[k] = 'takili'; } a.asama = 1; a.t = 0; a._goster(); return 'Vinç kalkıyor'; } },
  { kod: 'kapilaracik', ad: 'Bayrak düşsün, işgal başlasın', is: (h) => { const i = h.c.isgal; if (i.bayrakYok || i.surer) return 'Zaten sürüyor'; i._dustu(); return 'Bayrak iniyor'; } },
  { kod: 'evinizedonun', ad: 'İşgali bitir, kasabayı düzelt', is: (h) => { h.c.isgal.duzelt(); return 'Kasaba eski hâline döndü, bayrak gönderde'; } },
  { grup: 'Korhartu ve Volkarya' },
  { kod: 'postacigeldi', ek: 'mektup', ad: 'Hemen mektup gelsin', not: 'postacigeldi ya da postacigeldi kis gibi mektup adıyla', is: (h, a) => { const d = h.c.devlet, n = d.gelen.length; if (a[0]) d.gelsin(a[0]); else d._rastgeleMektup(); return d.gelen.length > n || d.gelen[0] ? 'Masanda mektup var' : false; } },
  { kod: 'kankaolduk', ek: 'puan', ad: 'Volkarya ile ilişki', not: 'kankaolduk 80 dost, kankaolduk -80 düşman', is: (h, a) => { h.c.devlet.iliski = kistir(Math.round(Number(a[0]) || 60), -100, 100); return 'İlişki ' + h.c.devlet.iliski; } },
  { kod: 'halkseniseviyor', ad: 'Halkın güveni tam', is: (h) => { h.c.devlet.halk = 100; h.c.devlet.sempati = 80; return 'Kasabada herkes seni konuşuyor'; } },
  { kod: 'kasadoldu', ek: 'tutar', ad: 'Generalin kasası dolsun', not: 'kasadoldu 50000', is: (h, a) => { h.c.devlet.kasa += kistir(Math.round(Number(a[0]) || 50000), 1, 5e6); return 'Generale kasayı sor'; } },
  { kod: 'drenovabizim', ad: 'Drenova yönetimi bize geçsin', is: (h) => { const d = h.c.devlet; if (d.yonetimde) return 'Zaten bizde'; d._teslim(); return 'Drenova artık Korhartu\'nun'; } },
  { kod: 'baristisak', ad: 'Barış imzalansın', is: (h) => { h.c.devlet.barisYap(); return 'Barış imzalandı'; } },
  { kod: 'mareseltutuklu', ad: 'Mareşal hücreye', not: 'Ana kışla sığınağında, 1. hücre', is: (h) => { const d = h.c.devlet; if (d.mahkumVar) return 'Zaten hücrede'; d._mahkumEt(0); return 'Mareşal hücrede'; } },
  { kod: 'muhendisbeyler', ad: 'Bütün füze araştırmaları bitsin', not: 'Kademeler, yeni füzeler, otomatik yükleyici', is: (h) => { const A = h.c.fuzeler.arge; A.is = null; for (const k in A.kademe) A.kademe[k] = { menzil: 3, guc: 3, isabet: 3, dolum: 3 }; for (const k in YENILER) A.acik[k] = true; A.oto = OTO.length; h.c.fuzeler._on = {}; return 'Hepsi hazır'; } },
  { kod: 'havatertemiz', ad: 'Radyasyonu temizle', is: (h) => { h.c.nukleer.serpinti.L.length = 0; return 'Hava temiz'; } },
  { kod: 'herkesiceri', ad: 'Halkı sığınağa al ya da çıkar', is: (h) => { const S = h.c.siginma; return (S.halk === 'iceride' ? S.halkCik() : S.halkGir()) ?? 'Emir verildi'; } },
  { grup: 'Kuvvet, savunma, senaryo' },
  { kod: 'hepsibenimolsun', ad: 'Bütün kuvvetler açılsın', not: 'Tank, helikopter, uçak, yedi rampa, atom programı', is: (h) => { h.c.kuvvet.hepsi(); return 'Hepsi emrinde'; } },
  { kod: 'gokyuzukimin', ek: 'hâl', ad: 'Volkarya hava savunmasının hâli', not: `gokyuzukimin kor. Hâller: ${Object.keys(HALLER).join(', ')}`, is: (h, a) => { if (!HALLER[a[0]]) return false; h.c.kalkan.halSec(a[0], true); return HALLER[a[0]].ad; } },
  { kod: 'pesimdekiler', ad: 'Düşman avcıları peşine takılsın', not: 'Uçakta ya da helikopterdeyken', is: (h) => { const A = h.c.havaAvi; if (!h.c.pilot.hedef) return 'Önce havalan'; h.c.maresal.yakit = 90; h.c.maresal.moral = Math.max(60, h.c.maresal.moral); A.gorulme = 999; A.bekle = 0; A.ara = 0; return 'Drenova\'ya haber gitti'; } },
  { kod: 'supurgemnerede', ad: 'Bütün enkaz kalksın', is: (h) => { const E = h.c.enkaz; if (!E.etkin) return 'Enkaz yok'; let n = 0; while (E.L.length && n++ < 2000) E._al(E.L[0], 9); return 'Her yer tertemiz'; } },
  { kod: 'dagilsinortalik', ad: 'Ortalık enkazla dolsun', not: 'Bomba atmadan temizlik ekibini görmek için', is: (h) => { const n = h.c.enkaz.savur({ x: 0, y: 0, z: 90 }); return n + ' yığın'; } },
  { kod: 'kapicaliyor', ek: 'senaryo', ad: 'Hemen bir senaryo başlat', not: 'kapicaliyor ya da kapicaliyor dugun gibi adıyla', is: (h, a) => { const O = h.c.olaylar; if (O.O) O._kapat(); O.zorla = true; const S = O.baslat(a[0] ?? null); return S ? S.ad : false; } },
  { kod: 'senaryolarneymis', ad: 'Senaryo adlarını yaz', is: () => SENARYOLAR.map((s) => s.k).join(', ') },
  { grup: 'Görev' },
  { kod: 'gorevbittiabi', ad: 'Aldığın görevi tamamla', is: (h) => h.c.gorevler.tamamla() ? 'Görev tamam' : 'Üstünde görev yok' },
  { kod: 'cantamagir', ad: 'Bütün silahlar çantaya', is: (h) => { let n = 0; for (const s of Object.keys(SILAHLAR)) if ([2, 4].includes(SILAHLAR[s].yuva)) { h.c.tecizhat.ver(s); n++; } return n + ' silah çantanda'; } },

  { grup: 'Geliştirici' },
  { kod: 'motorukaldir', ad: 'Ölçüm paneli', not: 'Kare süresi, çizim, bellek, konum, baskın sayacı', get: (h) => !!h.olcum, set: (h, v) => h.olcumPaneli(v) },
  { kod: 'kutukutupense', ad: 'Çarpışma kutularını göster', not: 'Kırmızı duvar, sarı basamak, mavi kapı, yeşil siper', get: (h) => !!h.kutu, set: (h, v) => h.kutular(v) },
  { kod: 'telkafes', ad: 'Tel kafes görünüm', get: (h) => !!h.tel, set: (h, v) => h.telKafes(v) },
  { kod: 'temizcekim', ad: 'Arayüzü ve silahı gizle', not: 'Ekran görüntüsü için', get: () => document.body.classList.contains('temiz-cekim'), set: (h, v) => { document.body.classList.toggle('temiz-cekim', v); h.c.motor.silahGizle = v; } },
  { kod: 'buradayazsin', ad: 'Konumu panoya kopyala', is: (h) => { const o = h.c.oyuncu, m = `${o.konum.x.toFixed(2)}, ${o.konum.y.toFixed(2)}, ${o.konum.z.toFixed(2)}, bakış ${o.bakis.yaw.toFixed(3)} ${o.bakis.pitch.toFixed(3)}`; navigator.clipboard?.writeText(m).catch(() => {}); return m; } },
  { kod: 'defteryaz', ad: 'Oyunu şimdi kaydet', is: (h) => { h.c._oturumKaydet(true); oyun.kaydiBosalt?.(); return 'Kaydedildi'; } },
  { kod: 'herseyieskihaline', ad: 'Bütün hileleri kapat', is: (h) => { h.hepsiniKapat(); return 'Hepsi kapandı'; } }
];
const KOMUTLAR = LISTE.filter((k) => k.kod);
export const ANA_PAROLA = 'kumandabende';

export class Hileler {
  constructor(ana) { this.ana = ana; }
  get c() { return this.ana.cephe; } get d() { return this.c.dalgalar; } get z() { return this.ana.dunya.zaman; }

  acikMi(k) { return k.bayrak ? HILE[k.bayrak] : k.deger ? HILE[k.deger] !== 1 : k.get ? !!k.get(this) : false; }

  /** @returns {{ad, acik, metin}|null} null: böyle bir komut yok */
  calistir(girdi) {
    const [ilk, ...a] = SADE(girdi.trim()).split(/\s+/); if (ilk === ANA_PAROLA) return { panel: true };
    const k = KOMUTLAR.find((q) => q.kod === ilk); if (!k) return null;
    if (k.is) { const m = k.is(this, a); return m === false ? null : { ad: k.ad, acik: true, metin: String(m), tek: true }; }
    if (k.deger) { const v = a.length ? sayi(a[0], k.v, k.a, k.u) : this.acikMi(k) ? 1 : k.v; HILE[k.deger] = v; return { ad: k.ad, acik: v !== 1, metin: v === 1 ? '' : `${String(v).replace('.', ',')} kat` }; }
    const v = !this.acikMi(k); if (k.bayrak) HILE[k.bayrak] = v; else k.set(this, v); if (v) k.ac?.(this); return { ad: k.ad, acik: v, metin: '' };
  }
  hepsiniKapat() { for (const k of KOMUTLAR) { if (!this.acikMi(k)) continue; if (k.deger) HILE[k.deger] = 1; else if (k.bayrak) HILE[k.bayrak] = false; else k.set?.(this, false); } }

  /* ---------------- işler ---------------- */
  hepsiniVur() { let n = 0; if (this.d.dalgaDurumu === 'aktif') this.d.dogacakKalan = 0; for (const x of this.d.dusmanlar) if (x.canli && !x.garnizon) { x.nobet = null; x.oldur(new THREE.Vector3(rastgele(-1, 1), 0, 1), 'govde', 'hile'); n++; } return n; }
  bilgi() {
    const d = this.d, b = d.plan?.baskin, yer = (x) => KESIMLER.find((k) => k.x === x)?.ad ?? '';
    if (d.dalgaDurumu === 'aktif') return `Baskın sürüyor: ${d.aktifSayi} sahada, ${d.dogacakKalan} yolda`; if (d.dalgaDurumu !== 'ara') return 'Şu an baskın kurulmuyor (ateşkes ya da işgal)';
    return `${Math.ceil(d.araSuresi)} saniye sonra, ${d.dogacakKalan} kişi, asıl yön ${yer(b?.asil)}${HILE.dalgaYok ? ' (baskınlar kapalı, sayaç durdu)' : ''}`;
  }
  dogur(a) {
    const tur = Object.keys(DUSMAN_TURLERI).find((k) => SADE(k) === (a[0] ?? 'sizici')); if (!tur) return false; const n = sayi(a[1], 1, 1, 20) | 0, o = this.c.oyuncu, D = this.ana.dunya;
    for (let i = 0; i < n; i++) { const y = o.bakis.yaw + rastgele(-0.35, 0.35), u = rastgele(16, 24), p = new THREE.Vector3(o.konum.x - Math.sin(y) * u, 0, o.konum.z - Math.cos(y) * u); p.y = D.yukseklik(p.x, p.z); D.carpismaCoz(p, 0.5, 1.8, 0.4); const d = this.d.dogurTur(tur, p); d.sizmaz = true; }
    return `${n} ${DUSMAN_TURLERI[tur].ad.toLocaleLowerCase('tr-TR')} geldi`;
  }
  kaldir() {
    const b = this.c.birlik; let n = 0; for (const e of b.sedyeEkipleri) e.temizle(); b.sedyeEkipleri.length = 0;
    for (const a of b.askerler) { if (a.durumKodu === 'gorevde') { a.can = a.enFazlaCan; a.yorgunluk = 0; continue; } const yer = b._bosNobetNoktasi(); a.gorevaDon(yer); a.kok.visible = true; a.nobetNoktasi = yer.clone(); a.emirNoktasi = yer.clone(); a.kok.quaternion.identity(); n++; }
    return n ? `${n} asker ayağa kalktı` : 'Herkes ayakta, yaraları sarıldı';
  }
  takviye(n) { const b = this.c.birlik; let g = 0; for (let i = 0; i < n; i++) { const a = b.adaylar.find((q) => q.gorev === 'aday') ?? b.adaylar[0] ?? b._adayUret(); if (!a) break; if (b.orduyaKat(a)) { const y = a.nobetNoktasi; a.konum.copy(y); a.kok.position.copy(y); a.rotayiTemizle?.(); g++; } } return g ? `${g} asker hatta` : false; }
  filoYenile() {
    const F = this.c.filo, P = this.c.pilot, u = this.c.havaDestegi.ucus; let n = 0; for (const a of F.liste) if (!a.volk && a.canli) { a.can = a.T.can; a.mermi = a.T.mermi ?? a.mermi; }
    for (let i = 0; i < PARK_YERLERI.length; i++) if (!F.liste.some((a) => a.parkNo === i && a.canli)) { F._parkaKoy(i); n++; } F.yerine.length = 0; if (P.heliYok > 0) { P.heliYok = 0.001; n++; } if (u.dustu) { u.yenile(); n++; } return n ? n + ' araç yerine geldi' : 'Hepsinin bakımı yapıldı';
  }
  aracGetir(t) { const tip = { tank: 'kalkan', tir: 'tir', kamyon: 'kamyon', cip: 'cip', araba: 'araba' }[t]; if (!tip) return false; const o = this.c.oyuncu, y = o.bakis.yaw, x = o.konum.x - Math.sin(y) * 9, z = o.konum.z - Math.cos(y) * 9; this.c.filo.ekle(tip, { x, z, yaw: y + Math.PI / 2, no: '99' }); return 'Anahtarı üstünde'; }
  pilotYap(t = 'helikopter') { const P = this.c.pilot, u = this.c.havaDestegi.ucus; if (this.c.filo.binili) this.c.filo.in(true); if (P.binili) return false; if (/^uc|^jet/.test(t)) { if (u.dustu || !u.hazir) u.yenile(); P.bin('jet'); } else { const H = this.c.havaDestegi; P.heliYok = 0; H.helikopter.visible = true; if (H.helikopterDurum === 'yok' || !H.aktif) { H.helikopter.position.copy(H.parkNoktasi); H.helikopterDurum = 'park'; } if (H.helikopterDurum !== 'park') return 'Helikopter görevde'; P.bin('heli'); } return 'İyi uçuşlar'; }
  binaYik() { const o = this.c.oyuncu, Y = this.c.yikim, p = new THREE.Vector3(); for (let u = 2; u < 160; u += 1) { p.copy(o.goz ?? o.konum).addScaledVector(o.ileriVektor, u); const b = Y._yer(p.x, p.z, 0.5); if (b && p.y < b.y + 30) { Y.yik(b, p); return 'Yıkıldı'; } const S = this.c.dunya.sehir, s = S.bul(p.x, p.z), n = s ? s.yapiBul(p.x, p.z) : -1; if (n >= 0 && s.hasar[n] < 255 && p.y < s.taban(n) + s.boy(n) + 1) { S.yik(s, n, o.konum); return 'Yıkıldı'; } } return 'Bakış yönünde bina yok'; }
  isinla(a) {
    const D = this.ana.dunya, o = this.c.oyuncu, T = D.tesisler, sg = D.yapilar.siginakKapilari?.find((k) => k.merkez)?.dunyaKonum, is = this.ana.harita.isaretler.at(-1);
    const Y = { hat: { x: 0, z: 14 }, garaj: { x: -38, z: 72 }, zirhli: { x: -34, z: -640 }, havalimani: { x: 44, z: 274 }, gonder: { x: D.depo.bayrakKonumu.x + 4, z: D.depo.bayrakKonumu.z + 5 }, meydan: { x: 5, z: 226 }, garnizon: { x: -30, z: 160 }, fuze: { x: 160, z: 178 }, atom: { x: -160, z: 176 }, enstitu: { x: 190, z: -612 }, gecit: { x: gecitX(-230), z: -230 }, drenova: { x: 0, z: -430 }, saray: { x: 0, z: -520 }, siginak: sg && { x: sg.x + 3, z: sg.z + 5 }, depo: D.depo.etkilesimKonumu, kisla: T?.kislaKapisi && { x: T.kislaKapisi.x, z: T.kislaKapisi.z - 5 }, hastane: T?.hastaneKapisi && { x: T.hastaneKapisi.x, z: T.hastaneKapisi.z - 13 }, pist: D.pist?.konum, bakkal: D.dukkan?.etkilesimKonumu, kasaba: { x: 0, z: 214 }, isaret: is };
    const x = Number(a[0]), z = Number(a[1]), S = D.sehir; let p = Number.isFinite(x) && Number.isFinite(z) && a.length > 1 ? S.bul(x, z) ? S.acikYer(x, z) : { x: kistir(x, -290, 290), z: kistir(z, -900, 530) } : Y[a[0]], ad = '';
    /* büyük şehirlerde her mahalle, sokak, okul adıyla: ucurbeni atakum, ucurbeni samsun lise caddesi */
    if (!p) { const s0 = S.S.find((q) => q.k === a[0]), kal = (s0 ? a.slice(1) : a).join(' ') || (s0 ? { samsun: 'atakum', murmansk: 'октябрьский' }[s0.k] : ''), y = s0 ? s0.ara(kal) ?? { ...s0.giris, ad: s0.ad } : S.ara(kal); if (y && Number.isFinite(y.x)) { p = S.acikYer(y.x, y.z); ad = y.ad; } }
    if (!p) return false;
    o.konum.set(p.x, D.zemin(p.x, D.yukseklik(p.x, p.z) + 0.6, p.z), p.z); D.carpismaCoz(o.konum, 0.4, 1.7, 0.3); o.konum.y = D.zemin(o.konum.x, o.konum.y + 0.4, o.konum.z); o.hiz.set(0, 0, 0); return ad || `${Math.round(o.konum.x)}, ${Math.round(o.konum.z)}`;
  }

  /* ---------------- geliştirici görünümleri ---------------- */
  olcumPaneli(v) { this.olcum?.remove(); this.olcum = null; if (!v) return; this.olcum = document.createElement('pre'); this.olcum.id = 'olcum-paneli'; document.body.append(this.olcum); this._os = 0; }
  kutular(v) { if (this.kutu) { this.kutu.parent?.remove(this.kutu); this.kutu.geometry.dispose(); this.kutu.material.dispose(); this.kutu = null; } if (!v) return; this.kutu = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.85, toneMapped: false, fog: false })); this.kutu.frustumCulled = false; this.kutu.renderOrder = 998; this.kutu.raycast = () => {}; this.c.motor.sahne.add(this.kutu); this._ks = 0; }
  _kutuDoldur() {
    const o = this.c.oyuncu.konum, P = [], R = []; const ek = (k, r) => { const d = !!k.aciY, cs = d ? Math.cos(k.aciY) : 1, sn = d ? Math.sin(k.aciY) : 0, nk = (i) => { if (!d) return [i & 1 ? k.max.x : k.min.x, i & 2 ? k.max.y : k.min.y, i & 4 ? k.max.z : k.min.z]; const x = (i & 1 ? 1 : -1) * k.yx, z = (i & 4 ? 1 : -1) * k.yz; return [k.mx + x * cs + z * sn, i & 2 ? k.max.y : k.min.y, k.mz - x * sn + z * cs]; }; for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) { P.push(...nk(a), ...nk(b)); R.push(...r, ...r); } };
    for (const k of this.ana.dunya.carpisanlar) { if (k.max.x < o.x - 22 || k.min.x > o.x + 22 || k.max.z < o.z - 22 || k.min.z > o.z + 22) continue; ek(k, k.pasif ? [0.4, 0.4, 0.4] : k.kapi ? [0.3, 0.6, 1] : k.basamak ? [1, 0.85, 0.2] : [1, 0.25, 0.2]); }
    for (const s of this.ana.dunya.siperler) if (s.konum.distanceToSquared(o) < 900) ek({ min: { x: s.konum.x - 0.15, y: s.konum.y, z: s.konum.z - 0.15 }, max: { x: s.konum.x + 0.15, y: s.konum.y + 1.6, z: s.konum.z + 0.15 } }, [0.3, 1, 0.4]);
    const g = this.kutu.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(R, 3));
  }
  telKafes(v) { this.tel = v; const M = new Set(); this.c.motor.sahne.traverse((n) => { for (const m of [].concat(n.material ?? [])) if (m && 'wireframe' in m) M.add(m); }); for (const m of M) m.wireframe = v; }

  /** Her karede, oyun sahnedeyken. */
  guncelle(dt) {
    const c = this.c, m = c.motor;
    if (HILE.hava) { c.havaSayaci = 1e3; c.ucakSayaci = 1e3; }
    if (HILE.depo && c.karargah) { const k = c.karargah; k.yakit = 100; k.mermi = Math.max(12, k.mermi); k.malzeme = Math.max(6, k.malzeme); k.bidon = Math.max(3, k.bidon); }
    if (HILE.rontgen || this._isaretli) { this._isaretli = HILE.rontgen; for (const d of this.d.dusmanlar) { if (HILE.rontgen && !d._roz) { d._roz = new THREE.Sprite(ROZET()); d._roz.scale.set(0.022, 0.022, 1); d._roz.position.y = 1.15; d._roz.renderOrder = 1000; d._roz.layers.set(1); d.kok.add(d._roz); } if (d._roz) d._roz.visible = HILE.rontgen && d.canli; } }
    if (this.kutu && (this._ks -= dt) <= 0) { this._ks = 0.4; this._kutuDoldur(); }
    if (this.olcum && (this._os -= dt) <= 0) { this._os = 0.25; const i = m.render.info, o = c.oyuncu, f = m.olcumler ?? {}, d = this.d; this.olcum.textContent = [`${f.fps ?? '-'} kare/sn   ${(f.kareSuresi ?? 0).toFixed(1)} ms   çözünürlük %${Math.round((m._oran ?? 1) * 100)}   kademe ${m.sonIslem?.kis ?? 0}`, `çizim ${i.render.calls}   üçgen ${(i.render.triangles / 1000).toFixed(0)} bin   doku ${i.memory.textures}   geometri ${i.memory.geometries}   gölgelendirici ${i.programs?.length ?? '-'}`, `konum ${o.konum.x.toFixed(1)}  ${o.konum.y.toFixed(1)}  ${o.konum.z.toFixed(1)}   bakış ${(o.bakis.yaw * 57.3).toFixed(0)}°  ${(o.bakis.pitch * 57.3).toFixed(0)}°   hız ${o.yatayHiz.toFixed(1)}`, `baskın ${d.dalga} ${d.dalgaDurumu}   sahada ${d.aktifSayi}   yolda ${d.dogacakKalan}   sayaç ${Math.max(0, d.araSuresi ?? 0).toFixed(0)}`, `asker ${c.birlik.askerler.filter((a) => a.sahadaMi).length}   sızan ${d.sizan}   gün ${c.takvim.gun}   ${this.z.saatMetni}   ${ayarlar.al('hazirAyar')}`, performance.memory ? `bellek ${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : ''].join('\n'); }
  }
}
let ROZ = null;
function ROZET() { if (!ROZ) { const t = document.createElement('canvas'); t.width = t.height = 64; const g = t.getContext('2d'); g.beginPath(); g.moveTo(32, 6); g.lineTo(58, 32); g.lineTo(32, 58); g.lineTo(6, 32); g.closePath(); g.lineWidth = 9; g.strokeStyle = 'rgba(10,4,2,.8)'; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ff6a55'; g.stroke(); const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; ROZ = new THREE.SpriteMaterial({ map: d, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, fog: false }); } return ROZ; }
