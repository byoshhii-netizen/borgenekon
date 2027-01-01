/* ============================================================
   Vilayet.js — ALINAN ÜLKEYİ YÖNETMEK

   Drenova ya da Rimal bizim olunca tabletin o sayfası dolar:
     yapılar    boş arsalara gerçekten dikilir: iskele, inşaat, bina
     fabrikalar gelir, çay, sigara ve mühimmat üretir
     yatırım    beş alanda beşer basamak
     yasalar    her birinin iki yüzü vardır, halkı yakınlaştırır ya da iter
     halk       kendi haline bırak, gönüllü yerleşim, ya da zorla göç;
                zorla göçün bedeli ağırdır: direniş, itibar, iki komşu
     yenileme   eski mahalle yıkılır, yerine bizim evlerimiz kurulur

   Hesap dakikaya göre işler, para kasaya (Devlet.kasa) yazılır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { hizliIsin } from '../core/Isin.js';
import { parca } from '../entities/FuzeModel.js';
import { binaCiz, binaOlcu, iskeleCiz } from '../world/VilayetYapi.js';
import { yerBosMu } from '../world/YerPlani.js';

export const VILAYET = { volk: { ad: 'Drenova', ulke: 'Volkarya', kutu: [-235, 235, -1330, -1000], nufus: 6400 }, kas: { ad: 'Rimal', ulke: 'Kasraq', kutu: [-1470, -1110, -1420, -1140], nufus: 5200 } };
/** e: dakikadaki etki {refah, sadakat, direnis, erzak}, para: dakikada, iz: kurulunca bir kez */
export const YAPILAR = [
  { k: 'konut', ad: 'Toplu konut', f: 9000, s: 70, not: 'Herkese kapısı olan bir ev', e: { refah: 0.5, sadakat: 0.25 }, yer: 400 },
  { k: 'okul', ad: 'Okul', f: 8000, s: 65, not: 'Çocuk dersteyse sokak sakindir', e: { sadakat: 0.6, direnis: -0.35 }, para: -60 },
  { k: 'hastane', ad: 'Hastane', f: 14000, s: 90, not: 'Hangi dilden konuşursa konuşsun iyileşir', e: { refah: 0.7, sadakat: 0.6 }, para: -120 },
  { k: 'pazar', ad: 'Kapalı çarşı', f: 7000, s: 55, not: 'Esnaf kazanır, kasa kazanır', e: { refah: 0.35 }, para: 320 },
  { k: 'su', ad: 'Su arıtma ve kule', f: 8500, s: 60, not: 'Kuyruk biter', e: { refah: 0.55, direnis: -0.2 } },
  { k: 'santral', ad: 'Güneş santrali', f: 16000, s: 90, not: 'Fabrikalar dörtte bir hızlanır', e: { refah: 0.3 }, hiz: 0.25 },
  { k: 'karakol', ad: 'Jandarma karakolu', f: 6000, s: 45, not: 'Asayiş gelir, bakışlar sertleşir', e: { direnis: -0.9, sadakat: -0.15 }, para: -80 },
  { k: 'kutuphane', ad: 'Halk evi ve kütüphane', f: 6500, s: 55, not: 'İki dilde kitap', e: { sadakat: 0.7 }, para: -40 },
  { k: 'park', ad: 'Meydan parkı', f: 3500, s: 35, not: 'Havuz, çardak, gölge', e: { sadakat: 0.3, direnis: -0.1 } },
  { k: 'gida', ad: 'Gıda fabrikası', f: 15000, s: 85, fab: true, not: 'Un, konserve, çay', e: { refah: 0.3, erzak: 2.2 }, para: 520, urun: ['cay_bardagi', 'kahve_fincani'] },
  { k: 'tekstil', ad: 'Dokuma fabrikası', f: 13000, s: 80, fab: true, not: 'Üniforma ve kumaş', e: { refah: 0.2 }, para: 680 },
  { k: 'tutun', ad: 'Tütün fabrikası', f: 12000, s: 75, fab: true, not: 'Zarlement\'in ikinci şubesi', para: 560, urun: ['sigara_paket'] },
  { k: 'muhimmat', ad: 'Mühimmat fabrikası', f: 22000, s: 110, fab: true, not: 'Askerin şarjörü dolu kalır, halk bundan hoşlanmaz', e: { sadakat: -0.25, direnis: 0.15 }, para: 260, ordu: true },
  { k: 'celik', ad: 'Çelikhane', f: 26000, s: 120, fab: true, not: 'En çok kazandıran, en çok duman çıkaran', e: { refah: -0.15 }, para: 1150 }
];
const YB = Object.fromEntries(YAPILAR.map((y) => [y.k, y]));
export const YATIRIM = [
  { k: 'tarim', ad: 'Tarım', not: 'Erzak ve refah', e: { erzak: 0.9, refah: 0.12 } }, { k: 'sanayi', ad: 'Sanayi', not: 'Fabrika geliri her basamakta beşte bir artar' }, { k: 'saglik', ad: 'Sağlık', not: 'Refah ve bağlılık', e: { refah: 0.2, sadakat: 0.15 } }, { k: 'egitim', ad: 'Eğitim', not: 'Yavaş ama kalıcı bağlılık', e: { sadakat: 0.3, direnis: -0.08 } }, { k: 'haberlesme', ad: 'Haberleşme ve güvenlik', not: 'Direnişi önceden duyarsın', e: { direnis: -0.35 } }
];
export const YATIRIM_F = [3000, 6000, 11000, 18000, 28000];
/** [değer, ad, not, dakikadaki etki] */
export const YASALAR = [
  { k: 'dil', ad: 'Resmî dil', sec: [['iki', 'İki dil', 'Tabelalar çift dilli', { sadakat: 0.35 }], ['biz', 'Yalnız bizimki', 'Düzen kolaylaşır, gönüller kırılır', { sadakat: -0.4, direnis: 0.3, para: 120 }], ['onlar', 'Yalnız onlarınki', 'Memurlar tercüman arar', { sadakat: 0.5, para: -120 }]] },
  { k: 'meclis', ad: 'Yerel meclis', sec: [['yok', 'Yok', 'Her karar senden', {}], ['danisma', 'Danışma meclisi', 'Dinlersin, sen karar verirsin', { sadakat: 0.3 }], ['secim', 'Seçilmiş meclis', 'Bazen sana hayır derler', { sadakat: 0.7, direnis: -0.4, para: -150 }]] },
  { k: 'basin', ad: 'Gazeteler', sec: [['serbest', 'Serbest', 'Kızdırır ama ısıtır', { sadakat: 0.3, direnis: 0.1 }], ['denetim', 'Denetimli', 'Manşetler sakin', { direnis: -0.2, sadakat: -0.15 }], ['kapali', 'Kapalı', 'Fısıltı gazetesi çıkar', { direnis: 0.35, sadakat: -0.5 }]] },
  { k: 'calisma', ad: 'Çalışma saati', sec: [['sekiz', 'Sekiz saat', 'Akşam yemeği evde yenir', { refah: 0.3, sadakat: 0.2 }], ['on', 'On saat', 'Fabrikalar hızlanır', { fab: 0.15, refah: -0.2 }], ['oniki', 'On iki saat', 'Çok üretir, çabuk yorar', { fab: 0.35, refah: -0.6, direnis: 0.4 }]] },
  { k: 'silah', ad: 'Silah toplama', sec: [['yok', 'Dokunma', 'Evlerde ne var bilmiyoruz', { direnis: 0.15 }], ['odul', 'Ödüllü teslim', 'Getirene para', { direnis: -0.35, para: -140 }], ['arama', 'Ev ev arama', 'Çabuk sonuç, uzun öfke', { direnis: -0.6, sadakat: -0.7 }]] },
  { k: 'af', ad: 'Eski askerler', sec: [['kamp', 'Kampta tut', 'Masraflı ve sessiz', { para: -100, sadakat: -0.2 }], ['af', 'Genel af', 'Evlerine dönerler', { sadakat: 0.6, direnis: 0.15 }], ['ise', 'İşe al', 'Çekiç tutan tüfek tutmaz', { sadakat: 0.45, refah: 0.2, para: -60 }]] },
  { k: 'vergiV', ad: 'Vergi', sec: [['yok', 'Alma', 'Kasaya girmez', { refah: 0.25 }], ['hafif', 'Hafif', 'Makul', { para: 420 }], ['agir', 'Ağır', 'Çok gelir, çok öfke', { para: 1300, refah: -0.6, direnis: 0.6, sadakat: -0.5 }]] }
];
export const ISKAN = [
  ['serbest', 'Kendi hâline bırak', 'Kimse yerinden edilmez'],
  ['donus', 'Kaçanlar dönsün', 'Savaşta gidenlere kapı açılır, refah ister'],
  ['gonullu', 'Gönüllü yerleşim', 'Korhartu\'dan isteyen aileler gelir, ev ister'],
  ['zorla', 'Zorla göç ettir', 'Halk ülkeden çıkarılır, yerine bizimkiler gelir. Direniş ve itibar ağır öder']
];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), yeni = (u) => ({ yerli: VILAYET[u].nufus, biz: 0, refah: 38, sadakat: 24, direnis: 44, erzak: 45, yasa: Object.fromEntries(YASALAR.map((y) => [y.k, y.sec[0][0]])), tekno: {}, yapi: [], iskan: 'serbest', yenile: 0, top: 0, akis: 0, kacan: 0 });

export class Vilayet {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.S = {}; this.N = []; this.sifirla(); }
  sifirla() { for (const q of this.N) this._sok(q); this.N.length = 0; this.S = { volk: yeni('volk'), kas: yeni('kas') }; this.t = 1; this._uyari = 0; this._kuyruk = []; }
  bizde(u) { return u === 'volk' ? !!this.c.devlet?.yonetimde : !!this.c.kasraq?.fetih; }

  /* ---------------- arsalar ---------------- */
  /** Şehrin içindeki ve kıyısındaki boş yerler; dünya aynı olduğu için sıra hep aynıdır. */
  arsalar(u) {
    if ((this._A ??= {})[u]) return this._A[u]; const [x0, x1, z0, z1] = VILAYET[u].kutu, D = this.D, L = [], k = V(), ek = D.carpisanlar; void ek; for (let z = z0; z <= z1 && L.length < 26; z += 7) for (let x = x0; x <= x1; x += 7) { if (L.some((q) => Math.abs(q.x - x) < 26 && Math.abs(q.z - z) < 23)) continue; let a = 1e9, b = -1e9, ok = true; for (let i = -10; i <= 10 && ok; i += 2.5) for (let j = -9; j <= 9; j += 2.25) { const y = D.arazi.yukseklik(x + i, z + j); a = Math.min(a, y); b = Math.max(b, y); if (b - a > 1.6 || !yerBosMu(x + i, z + j, 0.5) || this._yolda(x + i, z + j)) { ok = false; break; } k.set(x + i, y + 0.7, z + j); D.carpismaCoz(k, 1.4, 2.4, 0); if (Math.hypot(k.x - x - i, k.z - z - j) > 0.05) { ok = false; break; } } if (ok) L.push({ x, z, y: b }); }
    const m = u === 'volk' ? [0, -1120] : [-1240, -1230]; L.sort((a, b) => Math.hypot(a.x - m[0], a.z - m[1]) - Math.hypot(b.x - m[0], b.z - m[1])); return (this._A[u] = L);
  }
  _yolda(x, z) { const L = this._yl ??= [this.D.ulke, this.D.kasraq].flatMap((s) => s.yolAlanlari); return L.some((o) => { const a = x - o.x, c = z - o.z; return Math.abs(a * o.c - c * o.s) < o.yarimG + 1.5 && Math.abs(a * o.s + c * o.c) < o.yarimD + 1.5; }); }
  bos(u) { const d = new Set(this.S[u].yapi.filter((y) => y.no >= 0).map((y) => y.no)); return this.arsalar(u).map((_, i) => i).filter((i) => !d.has(i)); }

  /* ---------------- kararlar ---------------- */
  kur(u, k) {
    const s = this.S[u], Y = YB[k]; if (!this.bizde(u)) return 'Burası henüz bizim değil.'; if (s.yapi.filter((y) => y.s > 0).length >= 3) return 'Aynı anda üç inşaat yürür. Birinin bitmesini bekle.'; const b = this.bos(u); if (!b.length) return 'Boş arsa kalmadı. Eski mahalleyi yenileyebilirsin.'; if (!oyun.paraHarca(Y.f)) return 'Para yetmiyor.'; const no = b[0], A = this.arsalar(u)[no], y = { k, no, s: Y.s, t: Y.s, x: A.x, z: A.z, a: 0 }; s.yapi.push(y); this._dik(u, y); ses.arayuz('satinAlma'); this.c.hud.bildirim('İNŞAAT BAŞLADI', `${Y.ad}, ${VILAYET[u].ad}`, 'basari', 4200, 'insaat'); this.c._oturumKaydet?.(); return null;
  }
  yatir(u, k) { const s = this.S[u], n = s.tekno[k] ?? 0, f = YATIRIM_F[n]; if (!f) return 'Bu alanda son basamaktasın.'; if (!oyun.paraHarca(f)) return 'Para yetmiyor.'; s.tekno[k] = n + 1; ses.arayuz('satinAlma'); return null; }
  yasa(u, k, v) { this.S[u].yasa[k] = v; }
  iskan(u, v) {
    const s = this.S[u], c = this.c; if (v === s.iskan) return null; if (v === 'zorla') { s.direnis = kistir(s.direnis + 18, 0, 100); s.sadakat = kistir(s.sadakat - 22, 0, 100); c.itibar?.degis(-9, 'Halkı yurdundan çıkarma kararı', true); c.devlet.iliski = kistir(c.devlet.iliski - 14, -100, 100); c.kasraq?.degis?.(u === 'volk' ? -6 : -14); for (const a of c.birlik?.askerler ?? []) a.moral = kistir((a.moral ?? 1) - 0.12, 0.3, 1.5); c.hud.bildirim('GÖÇ KARARI', 'Yollar kalabalık, kimse konuşmuyor. Komşular bunu unutmayacak.', 'tehlike', 8000, 'goc'); } s.iskan = v; return null;
  }
  /** Eski mahalleyi yıkıp yeniden kurar: sırayla beş bina. */
  yenile(u) {
    const s = this.S[u], [x0, x1, z0, z1] = VILAYET[u].kutu, L = (this.c.yikim?.liste ?? []).filter((b) => !b.yikik && !b.kalici && b.x > x0 && b.x < x1 && b.z > z0 && b.z < z1 && /^(volkev|karskev|kerpicev|ambar|volkkisla)$/.test(b.ad) && Math.hypot(b.x - this.c.oyuncu.konum.x, b.z - this.c.oyuncu.konum.z) > 22 && b.g < 30); if (!this.bizde(u)) return 'Burası henüz bizim değil.'; if (this._kuyruk.length) return 'Yıkım sürüyor.'; if (!L.length) return 'Yenilenecek eski bina kalmadı.'; if (!oyun.paraHarca(24000)) return 'Para yetmiyor.'; for (const b of L.sort(() => Math.random() - 0.5).slice(0, 5)) this._kuyruk.push({ u, b, t: 4 + this._kuyruk.length * 9 }); s.yenile++; s.sadakat = kistir(s.sadakat - 4, 0, 100); ses.arayuz('satinAlma'); this.c.hud.bildirim('MAHALLE BOŞALTILIYOR', 'Beş eski bina sırayla yıkılacak, yerine bizimkiler kurulacak', 'uyari', 6000, 'yenile'); return null;
  }

  /* ---------------- bina ---------------- */
  _dik(u, y) {
    const D = this.D, kok = u === 'volk' ? D.ulke.nesne : D.kasraq.nesne, O = y.g ? { g: y.g, d: y.d, h: 9 } : binaOlcu(y.k), yer = new THREE.Group(), no = y.no < 0 ? Math.round(Math.abs(y.x * 7 + y.z)) : y.no; let a = 1e9, b = -1e9; const c = Math.cos(y.a), s = Math.sin(y.a); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const q = D.arazi.yukseklik(y.x + i * O.g / 2 * c + j * O.d / 2 * s, y.z - i * O.g / 2 * s + j * O.d / 2 * c); a = Math.min(a, q); b = Math.max(b, q); } yer.position.set(y.x, b + 0.02, y.z); yer.rotation.y = y.a; yer.name = 'vilayet-yapi'; const bina = parca((K) => binaCiz(K, y.k, { u, no, dip: b - a + 0.6, g: y.g, d: y.d }), { ad: 'vilayet' }); yer.add(bina); kok.add(yer); const q = { u, y, yer, bina, isk: null, kutu: null, mesh: [] }; if (y.s > 0) { q.isk = parca((K) => iskeleCiz(K, O), { ad: 'iskele' }); yer.add(q.isk); } this.N.push(q); this._boy(q);
    if (O.h > 0.8) { const ex = (O.g * Math.abs(c) + O.d * Math.abs(s)) / 2, ez = (O.g * Math.abs(s) + O.d * Math.abs(c)) / 2, t = { min: V(y.x - ex, a - 1, y.z - ez), max: V(y.x + ex, b + O.h, y.z + ez), vilayet: true }; if (Math.abs(Math.sin(2 * y.a)) > 2e-3) Object.assign(t, { aciY: y.a, mx: y.x, mz: y.z, yx: O.g / 2, yz: O.d / 2 }); q.kutu = t; D.carpisanlar.push(t); D._izgara?.ekle(t); D._gorusIzgarasi?.ekle(t); if (D.yolAgi) D.yolAgi.eski = true; }
    yer.updateMatrixWorld(true); bina.traverse((n) => { if (n.isMesh && !n.material?.userData?.mermiGecirir) { q.mesh.push(n); D.isinHedefleri.push(n); hizliIsin(n); } }); D.motor?.golge?.tazele?.();
  }
  _molozsuz(b) { if (b.moloz) b.moloz.visible = false; for (const k of b.molozKutu ?? []) k.pasif = true; const L = this.D.isinHedefleri; b.moloz?.traverse((n) => { const j = n.isMesh ? L.indexOf(n) : -1; if (j >= 0) L.splice(j, 1); }); }
  _boy(q) { const k = q.y.s > 0 ? kistir(1 - q.y.s / q.y.t, 0.04, 1) : 1; q.bina.scale.y = k < 1 ? 0.06 + k * 0.94 : 1; if (q.isk && q.y.s <= 0) { q.isk.removeFromParent(); q.isk.traverse((n) => n.geometry?.dispose?.()); q.isk = null; } q.bina.updateMatrixWorld?.(true); }
  _sok(q) { q.yer.removeFromParent(); q.yer.traverse((n) => n.geometry?.dispose?.()); if (q.kutu) q.kutu.pasif = true; const S = new Set(q.mesh), L = this.D.isinHedefleri; for (let i = L.length - 1; i >= 0; i--) if (S.has(L[i])) L.splice(i, 1); }

  /* ---------------- hesap ---------------- */
  /** Dakikadaki değişimler. */
  hesap(u) {
    const s = this.S[u], t = { refah: -0.25, sadakat: -0.12, direnis: 0.35, erzak: -1.1, para: 0, fab: 1 }, ek = (e, k = 1) => { for (const q in e ?? {}) if (q in t) t[q] += e[q] * k; }; for (const Y of YASALAR) ek(Y.sec.find((q) => q[0] === s.yasa[Y.k])?.[3]); for (const T of YATIRIM) ek(T.e, s.tekno[T.k] ?? 0); let hz = t.fab + (s.tekno.sanayi ?? 0) * 0.2, gel = 0; const B = s.yapi.filter((y) => !(y.s > 0)); for (const y of B) hz += YB[y.k]?.hiz ?? 0; const isgucu = kistir((s.yerli + s.biz) / 4200, 0.3, 1.3) * kistir(0.5 + s.refah / 100, 0.5, 1.2); for (const y of B) { const Y = YB[y.k]; if (!Y) continue; ek(Y.e); if (Y.para > 0 && Y.fab) gel += Y.para * hz * isgucu; else t.para += Y.para ?? 0; } t.para += gel; t.gelir = gel;
    if (s.erzak < 18) { t.refah -= 0.9; t.direnis += 0.7; } if (s.refah > 65) { t.sadakat += 0.4; t.direnis -= 0.5; } if (s.refah < 22) t.direnis += 0.6; if (s.sadakat > 60) t.direnis -= 0.6; const n = s.biz / Math.max(1, s.biz + s.yerli); if (s.iskan === 'zorla') { t.direnis += 1.6; t.sadakat -= 1.0; t.para -= 300; } if (n > 0.5) t.direnis -= 0.9; return t;
  }
  _nufus(u, dk) {
    const s = this.S[u], ev = 2600 + s.yapi.filter((y) => !(y.s > 0) && (y.k === 'konut' || y.k === 'ev')).length * 420, bos = Math.max(0, ev + 4200 - s.yerli - s.biz); if (s.iskan === 'donus' && s.refah > 30) { const n = Math.min(bos, 70 * dk * (s.refah / 50)); s.yerli += n; s.sadakat = kistir(s.sadakat + 0.2 * dk, 0, 100); } else if (s.iskan === 'gonullu') { const n = Math.min(bos, 60 * dk * (0.4 + s.refah / 60)); s.biz += n; s.direnis = kistir(s.direnis + 0.25 * dk, 0, 100); } else if (s.iskan === 'zorla') { const n = Math.min(s.yerli - 120, 300 * dk); if (n > 0) { s.yerli -= n; s.kacan += n; s.biz += n * 0.34; } else s.iskan = 'gonullu'; } if (s.refah < 14 && s.yerli > 900) s.yerli -= 40 * dk;
  }
  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe' || c.online?.acik) return;
    for (const q of this.N) if (q.y.s > 0) { q.y.s -= dt; if (((q._b = (q._b ?? 0) - dt)) <= 0 || q.y.s <= 0) { q._b = 0.5; this._boy(q); if (q.y.s <= 0) { q.y.s = 0; this._boy(q); const Y = YB[q.y.k]; if (Y) { c.hud.bildirim(Y.ad.toLocaleUpperCase('tr-TR') + ' HAZIR', `${VILAYET[q.u].ad} bugün biraz değişti`, 'basari', 4600, 'insaat'); if (!Y.fab) this.S[q.u].sadakat = kistir(this.S[q.u].sadakat + 2, 0, 100); } c._oturumKaydet?.(); } else if (c.oyuncu.konum.distanceTo(q.yer.position) < 90 && Math.random() < 0.4) c.patlama?.toz?.(q.y.x + rastgele(-6, 6), q.yer.position.y + 0.4, q.y.z + rastgele(-6, 6), 1.6, 'beton', { t: 0.35 }); } }
    for (let i = this._kuyruk.length - 1; i >= 0; i--) { const q = this._kuyruk[i]; if ((q.t -= dt) > 0) continue; if (!q.y) { q.y = true; q.t = 7; q.b.kalici = true; if (!q.b.yikik) c.yikim.yik(q.b); continue; } this._kuyruk.splice(i, 1); const b = q.b; this._molozsuz(b); const y = { k: 'ev', no: -1, s: 40, t: 40, x: b.x, z: b.z, a: b.aci, g: kistir(b.g, 7, 20), d: kistir(b.d, 6, 14) }; this.S[q.u].yapi.push(y); this._dik(q.u, y); }
    if ((this.t -= dt) > 0) return; this.t = 1; const dk = 1 / 60; for (const u of ['volk', 'kas']) {
      if (!this.bizde(u)) continue; const s = this.S[u], h = this.hesap(u), k = (v) => kistir(v, 0, 100); s.refah = k(s.refah + h.refah * dk); s.sadakat = k(s.sadakat + h.sadakat * dk); s.direnis = k(s.direnis + h.direnis * dk); s.erzak = k(s.erzak + h.erzak * dk); s.akis = h.para; c.devlet.kasa += h.para * dk; if (c.devlet.kasa < 0) { oyun.paraHarca(Math.min(oyun.kunye.para, Math.ceil(-c.devlet.kasa))); c.devlet.kasa = 0; } s.top += h.para * dk; this._nufus(u, dk);
      /* ürünler rafa, mühimmat askere */ for (const y of s.yapi) { const Y = YB[y.k]; if (!Y || y.s > 0) continue; if (Y.urun && (y.u = (y.u ?? 0) + 1) > 46) { y.u = 0; const r = c.fabrika?.raf, a = rastgeleSec(Y.urun); if (r && r[a] < 60) r[a]++; } if (Y.ordu && (y.u = (y.u ?? 0) + 1) > 90) { y.u = 0; c.tecizhat?.aktif?.tanim?.tur === 'atesli' && c.tecizhat.cephaneEkle?.(c.tecizhat.aktif.anahtar, 30); for (const a of c.birlik?.askerler ?? []) a.moral = kistir((a.moral ?? 1) + 0.01, 0.3, 1.5); } }
      /* Drenova'nın eski göstergeleri de buradan beslenir */ if (u === 'volk') { const y = c.devlet.y; y.guven = k(y.guven + (s.sadakat - y.guven) * 0.002); y.direnis = k(y.direnis + (s.direnis - y.direnis) * 0.0015); y.erzak = k(y.erzak + h.erzak * 0.25 * dk); }
      if (s.direnis > 78 && (this._uyari -= 1) <= 0) { this._uyari = 260; c.hud.bildirim(`${VILAYET[u].ad.toLocaleUpperCase('tr-TR')} KAYNIYOR`, 'Direniş yükseliyor. Yasaları ya da göç kararını gözden geçir.', 'tehlike', 7000, 'vilayet'); if (s.direnis > 90) { if (u === 'volk') c.devlet._ayaklanma?.(8); else c.kasraq.direnis = Math.min(c.kasraq.direnis ?? 60, 20); s.direnis -= 16; const Y = s.yapi.filter((y) => !(y.s > 0) && y.no >= 0); if (Y.length && Math.random() < 0.5) { const y = rastgeleSec(Y), q = this.N.find((w) => w.y === y); if (q) { c.havaDestegi?._patlamaEfekti?.(V(y.x, q.yer.position.y + 3, y.z), 9); y.s = y.t = 60; if (!q.isk) { q.isk = parca((K) => iskeleCiz(K, binaOlcu(y.k)), { ad: 'iskele' }); q.yer.add(q.isk); } this._boy(q); c.hud.bildirim('SABOTAJ', `${YB[y.k].ad} ağır hasar aldı, yeniden yapılıyor`, 'tehlike', 6000, 'sabotajV'); } } } }
    }
  }
  durumuVer() { return Object.fromEntries(Object.entries(this.S).map(([u, s]) => [u, { ...s, yapi: s.yapi.map((y) => ({ ...y, s: Math.max(0, Math.round(y.s)) })) }])); }
  durumuYukle(k) { this.sifirla(); if (!k) return; for (const u of ['volk', 'kas']) { if (!k[u]) continue; this.S[u] = { ...yeni(u), ...k[u], yasa: { ...yeni(u).yasa, ...k[u].yasa } }; for (const y of this.S[u].yapi) { if (y.no < 0) { const b = this.c.yikim?.liste.find((q) => Math.abs(q.x - y.x) < 1 && Math.abs(q.z - y.z) < 1); if (b) { b.kalici = true; if (!b.yikik) this.c.yikim.yik(b, null, { sessiz: true }); this._molozsuz(b); } } this._dik(u, y); } } }
}
