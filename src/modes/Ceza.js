/* ============================================================
   Ceza.js — DİSİPLİN: ŞINAV, TEK AYAK, AĞACA SELAM, İNFAZ

   Askere yakından sağ tık (ya da F listesinden "Cezalandır").
   Sayıyı sen belirlersin; asker sen yokken de bitirene kadar yapar.

   İdam ve kurşuna dizme hemen olmaz: asker nöbetçilerle alana
   götürülür, sana haber gelir. Alanda F infaz eder, C affeder.
   İnfaz anı gösterilmez: ekran kararır, sonrasında üstü örtülü
   sedye kalır.

   Suçlu ya da ajan çıkarsa haklısındır. Suçsuzsa itibarın yıkılır
   ve askerler bunu günlerce yüzüne vurur.
   ============================================================ */
import * as THREE from 'three';
import { el, kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { adSor } from '../ui/AdSor.js';
import { agacKaydi } from '../world/Bitki.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** agir: 1 kabahat, 2 suç, 3 idamlık. Metinde {a} suçlanan. */
export const SUCLAR = [
  { k: 'uyku', agir: 1, m: ['{a} gece nöbetinde uyuyakalmış.', '{a} nöbette gözünü kapatmış, iki kişi yanından geçmiş.'] }, { k: 'kirli', agir: 1, m: ['{a} silahını üç gündür temizlemiyor.', '{a} şarjörlerini kumun içinde bırakmış.'] },
  { k: 'izinsiz', agir: 1, m: ['{a} izinsiz kasabaya inmiş, sabaha karşı dönmüş.', '{a} yoklamada yoktu, çarşıda görenler var.'] }, { k: 'kavga', agir: 1, m: ['{a} yemekhanede kavga çıkarmış.', '{a} koğuşta bir eri dövmüş.'] },
  { k: 'calma', agir: 2, m: ['{a} depodan konserve çalıp çarşıda satmış.', '{a} şehit arkadaşının saatini almış.'] }, { k: 'cephane', agir: 2, m: ['{a} iki sandık mühimmatın yerini söyleyemiyor.', 'Kayıp el bombaları {a} zimmetinde görünüyor.'] },
  { k: 'gasp', agir: 2, m: ['{a} köylünün koyununu zorla almış.', '{a} yol kesip haraç istemiş, şoför şikâyetçi.'] }, { k: 'cinayet', agir: 3, m: ['{a} bir köylüyü vurmuş, olayı gizlemeye çalışmış.'] }, { k: 'firar', agir: 3, m: ['{a} baskın sırasında silahını atıp kaçmış, arkasındaki iki er bu yüzden düşmüş.'] }
];
const KISA = { sinav: 'şınav', tekayak: 'tek ayak', agac: 'ağaca selam' };
const LAF = ['{n} masumdu paşam. Hepimiz biliyoruz.', 'Bir gün bizi de sehpaya çıkarırsınız herhalde paşam.', '{n} bana borçluydu. Artık ödeyemez, sayenizde.', 'Emredersiniz paşam. {n} de hep emredersiniz derdi.', '{n} için anasına mektup yazacak biri arıyoruz paşam. Siz yazar mısınız?', 'Düşmandan korkmam paşam. Bu aralar başka şeyden korkuyorum.', 'Koğuşta bir yatak boş paşam. {n} yatardı orada.', 'Suçu neydi paşam? Soran olursa ne diyelim?', '{n} dün geceki nöbeti benim yerime tutmuştu. Sıra bana gelmedi paşam, siz yetiştiniz.', 'Selam duruyorum paşam. Başka bir şey beklemeyin benden.'];
const SON = { masum: ['Paşam, yemin ederim ben bir şey yapmadım!', 'Anama deyin ki korkmadım.', 'Yanlış adamı astınız deyin bir gün, yeter.', 'Vatan sağ olsun paşam. Siz bilirsiniz.'], suclu: ['Hakkımı aradım, bulamadım. Aldım.', 'Bir daha olsa yine yapardım.', 'Affedin paşam, şeytana uydum.'], ajan: ['Siz bir kişiyi buldunuz. Kaç kişi kaldığımızı bilmiyorsunuz.', 'Benden sonrakini tanıyorsunuz paşam. Her sabah selam veriyor size.', 'Rapor dün gece gitti. Geç kaldınız.', 'Görevimi yaptım.'] };

export class Ceza {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.Y = this.D.cezaAlani; this.sifirla(); }
  sifirla() { for (const a of this.c.birlik?.askerler ?? []) { if (a.ceza) { a.ceza = null; a._durus = null; } a._suc = null; } this.L = []; this.is = null; this.laf = null; this.bek = rastgele(260, 420); this.ortu && (this.ortu.visible = false); this.perde?.remove(); this.perde = null; }

  /* ---------------- seçim ---------------- */
  /** Sağ tık: burnunun dibindeki asker. @returns {boolean} menü açıldı mı */
  sagTik() {
    const c = this.c, o = c.oyuncu, f = o.ileriVektor; if (c.online?.acik || c.hizliSecim.acik || c.dalgalar.aktifDusmanlar.length || c.tecizhat?.aktif?.model?.sigara || o.arac) return false; let en = null, u = 2.7; for (const a of c.birlik?.askerler ?? []) { if (!a.canli || a.durumKodu !== 'gorevde' || a.arac) continue; const dx = a.konum.x - o.konum.x, dz = a.konum.z - o.konum.z, m = Math.hypot(dx, dz); if (m > u || Math.abs(a.konum.y - o.konum.y) > 1.4 || (dx * f.x + dz * f.z) / (m || 1) < 0.955) continue; u = m; en = a; } if (!en) return false; this.ac(en); return true;
  }
  ac(a) {
    const c = this.c, H = c.hizliSecim, s = a._suc; H.ac({ baslik: `${a.ad}: ${a.ceza ? `${KISA[a.ceza.tur] ?? 'infaz bekliyor'} cezasında` : 'ne ceza verilsin?'}`, secenekler: [...(a.ceza ? [{ ad: 'Cezayı kaldır', is: () => this.kaldir(a, true) }] : []), ...(c.ajanlar && !a.ceza ? [{ ad: 'Sorguya çek', not: `Künyesinde memleketi: ${c.ajanlar.memleket(a)}`, is: () => c.ajanlar.sorgula(a) }] : []), { ad: 'Şınav çektir', not: 'Sayısını sen söyle', is: () => this._sayi(a, 'sinav') }, { ad: 'Tek ayak üstünde beklet', not: 'Süresini sen söyle', is: () => this._sayi(a, 'tekayak') }, { ad: 'Ağaca selam verdir', not: 'Kaç kez, sen söyle', is: () => this._sayi(a, 'agac') }, { ad: 'Astır', not: s?.agir >= 3 ? s.metin : 'İnfaz alanına götürülür', tehlike: true, is: () => this._emin(a, 'as') }, { ad: 'Kurşuna dizdir', not: 'Atış duvarına götürülür', tehlike: true, is: () => this._emin(a, 'kursun') }, { ad: 'Vazgeç' }] });
  }
  _sayi(a, tur) {
    const c = this.c, dk = tur === 'tekayak', L = dk ? [10, 30, 60, 120, 240] : tur === 'agac' ? [20, 50, 100, 300, 1000] : [20, 50, 100, 300, 1000], ad = (n) => dk ? (n < 60 ? `${n} dakika` : `${n / 60} saat`) : `${n.toLocaleString('tr-TR')} ${tur === 'agac' ? 'selam' : 'şınav'}`;
    c.hizliSecim.ac({ baslik: dk ? 'Ne kadar beklesin?' : 'Kaç tane?', secenekler: [...L.map((n) => ({ ad: ad(n), not: this._sureMetni(tur, n), is: () => this.ver(a, tur, n) })), { ad: 'Kendim yazayım', is: async () => { const m = await adSor(c, { baslik: dk ? 'Kaç dakika?' : 'Kaç tane?', ornek: '250', enCok: 5 }); if (c.aktif && !c.bitti) c.girdi.kilitle(); const n = Math.round(Number(String(m ?? '').replace(/\D/g, ''))); if (n > 0) this.ver(a, tur, Math.min(99999, n)); } }] });
  }
  /** Oyun saatiyle ne kadar sürer. */
  _sn(tur, n) { return tur === 'tekayak' ? n / 0.3 : tur === 'agac' ? n * 4.2 : n * (1.6 + Math.min(1, n / 220) * 0.9); }
  _sureMetni(tur, n) { const d = Math.round(this._sn(tur, n) * 0.3); return d < 60 ? `yaklaşık ${Math.max(1, d)} dakika sürer` : `yaklaşık ${Math.floor(d / 60)} saat ${d % 60 ? `${d % 60} dakika ` : ''}sürer`; }
  _emin(a, tur) { this.c.hizliSecim.ac({ baslik: `${a.ad} ${tur === 'as' ? 'asılsın' : 'kurşuna dizilsin'} mi?`, secenekler: [{ ad: 'Evet, alana götürün', not: a._suc ? a._suc.metin : 'Hakkında kayıtlı suç yok', tehlike: true, is: () => this.infazaYolla(a, tur) }, { ad: 'Hayır' }] }); }

  /* ---------------- hafif cezalar ---------------- */
  ver(a, tur, n) {
    const c = this.c; if (!a.canli || a.durumKodu !== 'gorevde') return; this.kaldir(a); a._kd = null; if (a._ict) { a._ict.L = a._ict.L.filter((q) => q !== a); a._ict = null; } if (a._selamAktif) a.selamiBoz(); a.sohbette = false; const C = { tur, n, y: 0, t: 0, hal: 'yap' };
    if (tur === 'agac') { let en = null, u = 90; for (const g of agacKaydi) { const d = Math.hypot(g.x - a.konum.x, g.z - a.konum.z); if (d < u && d > 0.6) { const ax = (a.konum.x - g.x) / d, az = (a.konum.z - g.z) / d, r = 1.5; if (!this.D.yolAgi.durulurMu(g.x + ax * r, g.z + az * r)) continue; u = d; en = { g, p: V(g.x + ax * r, 0, g.z + az * r) }; } } if (!en) { c.hud.altyazi('Yakında ağaç yok.', 1800); ses.arayuz('hata'); return; } C.yer = en.p; C.yer.y = this.D.yukseklik(en.p.x, en.p.z); C.bak = Math.atan2(en.g.x - en.p.x, en.g.z - en.p.z); C.hal = 'git'; c.birlik.emirVer(a, 'konumlan', C.yer, C.bak); }
    a.ceza = C; this.L.push(a); if (C.hal === 'yap') this._basla(a); const sy = tur === 'tekayak' ? `${n} dakika tek ayak!` : tur === 'agac' ? `Şu ağaca ${n} kere selam vereceksin!` : `${n} şınav! Say!`; c.hud.altyazi(`SEN: ${sy}`, 2200); setTimeout(() => a.canli && a.ceza === C && c.hud.birlikSesi?.(a.ad, rastgeleSec(n >= 300 ? ['Emredersiniz… paşam.', 'Sabaha kadar sürer paşam. Emredersiniz.'] : ['Emredersiniz paşam!', 'Başüstüne!'])), 900);
    const s = a._suc; if (!s) { if (n >= 100) { c.itibar?.degis(-1.2, 'Sebepsiz ceza'); a.moral = kistir((a.moral ?? 1) - 0.2, 0.3, 1.5); } } else if (s.agir <= 2) { s.cezali = true; c.itibar?.degis(0.8, 'Suçu cezasız bırakmadın'); }
  }
  _basla(a) { const C = a.ceza; C.hal = 'yap'; a._cezaY = a.konum.clone(); if (C.tur === 'sinav') a._durus = { tur: 'sinav', yapilan: C.y, sayildi: (k) => { C.y = k; if (k % 10 === 0 && this.c.oyuncu.konum.distanceTo(a.konum) < 9) this.c.hud.birlikSesi?.(a.ad, `${k}!`); } }; else if (C.tur === 'tekayak') a._durus = { tur: 'tekayak', ayak: Math.random() < 0.5 ? 'sag' : 'sol' }; else a._durus = { tur: 'hazirol' }; }
  kaldir(a, soz = false) { const i = this.L.indexOf(a); if (i >= 0) this.L.splice(i, 1); if (this.is?.a === a) this._infazBirak(false); if (!a.ceza) return; a.ceza = null; a._durus = null; if (a._selamAktif) a.selamiBoz(); if (a.canli) this.c.birlik.emriKaldir(a); if (soz) this.c.hud.birlikSesi?.(a.ad, 'Sağ olun paşam.'); }
  _hafif(dt) {
    for (const a of [...this.L]) {
      const C = a.ceza; if (!C || !a.canli || a.durumKodu !== 'gorevde') { if (C) a.ceza = null; a._durus = null; this.L.splice(this.L.indexOf(a), 1); continue; } if (C.tur === 'as' || C.tur === 'kursun') continue; if (a.hedefDusman) continue;
      if (C.hal === 'git') { C.t += dt; if (Math.hypot(a.konum.x - C.yer.x, a.konum.z - C.yer.z) < 0.7 || C.t > 60) { a.konum.copy(C.yer); a.yaw = C.bak; this._basla(a); C.t = 0; } continue; } C.t += dt;
      if (C.tur === 'tekayak') C.y = C.t * 0.3; else if (C.tur === 'agac') { a.yaw = C.bak; const f = C.t % 4.2; if (f < 2.5 && !a._selamAktif) { a._durus = null; a.selamDur(true); } else if (f >= 2.5 && a._selamAktif) { a.selamiBoz(); a._durus = { tur: 'hazirol', w: 1 }; C.y++; } }
      if (C.y >= C.n) { const y = this.c.oyuncu.konum.distanceTo(a.konum) < 40; this.kaldir(a); this.c.hud.birlikSesi?.(a.ad, y ? rastgeleSec(['Bitti paşam. Bir daha olmaz.', 'Tamamladım paşam.', 'Sayı tamam paşam.']) : 'Ceza tamam paşam, görev yerime dönüyorum.'); a.yorgunluk = Math.min(100, (a.yorgunluk ?? 0) + 45); }
    }
  }

  /* ---------------- infaz ---------------- */
  infazaYolla(a, tur) {
    const c = this.c; if (this.is) { ses.arayuz('hata'); c.hud.altyazi('Alanda bekleyen bir mahkûm var.', 2200); return; } this.kaldir(a); const Y = tur === 'as' ? this.Y.sehpa : this.Y.duvar; if (a._selamAktif) a.selamiBoz(); a.ceza = { tur, n: 1, y: 0, t: 0, hal: 'git' }; this.L.push(a);
    const n = tur === 'as' ? 2 : 5, yer = tur === 'as' ? Y.muhafiz : Y.manga, G = c.birlik.askerler.filter((s) => s !== a && s.canli && s.durumKodu === 'gorevde' && !s.arac && !s.ceza && !s._ict && !s.hedefDusman).sort((x, y) => x.konum.distanceToSquared(a.konum) - y.konum.distanceToSquared(a.konum)).slice(0, n); G.forEach((s, i) => { if (s._selamAktif) s.selamiBoz(); c.birlik.emirVer(s, 'konumlan', yer[i], tur === 'as' ? 0 : Math.PI); s._muh = true; }); const on = tur === 'as' ? V(Y.yer.x + 3.6, Y.merkez.y + 0.06, Y.yer.z + 3.0) : Y.yer; c.birlik.emirVer(a, 'konumlan', on, 0); a._infYol = true; this.is = { a, tur, Y, G, yer, on, t: 0, hal: 'yol' }; c.hud.birlikSesi?.(a.ad, rastgeleSec(['Paşam! Paşam durun, ne yaptım ben?', 'Yanlışlık var paşam!', '…'])); c.hud.altyazi('SEN: Götürün.', 1600);
  }
  _infazBirak(sag) { const I = this.is; if (!I) return; this.is = null; I.a._infYol = false; for (const s of I.G) { s._muh = false; s._durus = null; if (s.canli && s.durumKodu === 'gorevde') this.c.birlik.emriKaldir(s); } if (sag) { const a = I.a, p = I.tur === 'as' ? I.on : I.Y.yer; a.konum.copy(p); this.kaldir(a); } }
  get bekleyen() { return this.is?.hal === 'hazir' ? this.is : null; }
  /** Alandaki yazı. */
  metin(yer) { const I = this.bekleyen; return I && I.tur === yer ? `${I.a.ad} · İNFAZ ET   [C] ${yer === 'as' ? 'İPTEN AL' : 'VAZGEÇ'}` : null; }
  _infaz(dt) {
    const I = this.is; if (!I) return; const c = this.c, a = I.a; I.t += dt; if (!a.canli || a.durumKodu !== 'gorevde') { this._infazBirak(false); return; } if (I.hal !== 'son' && (c.dalgalar.aktifDusmanlar.length || c.isgal?.surer) && I.hal === 'yol') return;
    if (I.hal === 'yol') { const u = Math.hypot(a.konum.x - I.on.x, a.konum.z - I.on.z), uz = c.oyuncu.konum.distanceTo(a.konum) > 60; if (u < 1 || (I.t > 90 && uz) || I.t > 240) { a.konum.copy(I.Y.yer); a.yaw = I.Y.yon; a.hiz.set(0, 0, 0); a._durus = { tur: 'tutuklu' }; a.ceza.hal = 'bekle'; I.hal = 'hazir'; I.t = 0; c.hud.bildirim(I.tur === 'as' ? 'SEHPA HAZIR' : 'MANGA HAZIR', `${a.ad} infaz alanında, kararını bekliyor`, 'tehlike', 7000, 'infaz'); } }
    if (I.hal !== 'yol') I.G.forEach((s, i) => { if (!s._durus && s.canli && Math.hypot(s.konum.x - I.yer[i].x, s.konum.z - I.yer[i].z) < 0.8) { s.yaw = I.tur === 'as' ? 0 : Math.PI; s._durus = { tur: 'hazirol' }; } });
    if (I.hal === 'hazir' && I.t > 420) { I.t = 0; c.hud.generalMesaji?.(`Başkanım, ${a.ad} hâlâ infaz alanında bekliyor. Kararınızı verin, asker huzursuz.`, { sure: 6000 }); }
  }
  affet() { const I = this.bekleyen; if (!I) return false; const a = I.a, ajan = !!this.c.ajanlar?.ajanMi?.(a); this._infazBirak(true); this.c.hud.altyazi(I.tur === 'as' ? 'SEN: İndirin onu.' : 'SEN: Silahları indirin.', 2000); setTimeout(() => a.canli && this.c.hud.birlikSesi?.(a.ad, ajan ? 'Sağ olun… paşam.' : rastgeleSec(['Allah razı olsun paşam! Bir daha yüzünüzü kara çıkarmam.', 'Canımı size borçluyum paşam.'])), 1200); this.c.itibar?.degis(a._suc?.agir >= 3 ? -1.5 : 2, 'Affettiğin asker'); a.moral = 1.2; return true; }
  async infazEt() {
    const I = this.bekleyen; if (!I) return; const c = this.c, a = I.a, ajan = !!c.ajanlar?.ajanMi?.(a), suclu = !ajan && a._suc?.agir >= 3 && !a._suc.iftira; I.hal = 'son'; const bek = (ms) => new Promise((r) => setTimeout(r, ms)); c.hud.altyazi(I.tur === 'as' ? 'SEN: Son sözün var mı?' : 'SEN: Manga, dikkat!', 2400); await bek(2600); if (this.is !== I) return; c.hud.birlikSesi?.(a.ad, rastgeleSec(SON[ajan ? 'ajan' : suclu ? 'suclu' : 'masum'])); await bek(4200); if (this.is !== I) return;
    /* karanlık: infaz anı gösterilmez */ const P = this.perde = el('div', { class: 'infaz-perde' }); document.body.append(P); void P.offsetWidth; P.classList.add('kapali'); await bek(900); if (I.tur === 'as') { ses.isabet?.('ahsap', I.Y.yer); await bek(350); ses.kapi?.('ahsap', false, I.Y.yer); } else { for (let i = 0; i < 5; i++) setTimeout(() => ses.atis?.('tufek', I.yer[i]), i * 22); } await bek(2300);
    if (this.is !== I) { P.remove(); return; } a.canli = false; a.can = 0; a.durumKodu = 'sehit'; a._ceset = true; a.infaz = I.tur; a._durus = null; a.ceza = null; a.kok.visible = false; if (a.isimEtiketi) a.isimEtiketi.visible = false; a._etiketiTazele?.(); this._ortu(I); this._infazBirak(false); P.classList.remove('kapali'); setTimeout(() => P.remove(), 1600); this.perde = null; this._sonuc(a, ajan, suclu, I.tur);
  }
  _ortu(I) {
    if (!this.ortu) { const g = this.ortu = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xc9c4b2, roughness: 0.96 }), t = new THREE.MeshStandardMaterial({ color: 0x59633f, roughness: 0.8 }); const G = new THREE.PlaneGeometry(0.78, 2.0, 14, 30).rotateX(-Math.PI / 2), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = Math.abs(x) / 0.39, h = 0.20 * Math.max(0, 1 - u * u) * (0.62 + 0.38 * Math.exp(-(((z + 0.78) / 0.16) ** 2)) + 0.12 * Math.exp(-(((z + 0.35) / 0.3) ** 2))); p.setY(i, 0.24 + h - Math.max(0, u - 0.8) * 0.5 + Math.sin(x * 31 + z * 17) * 0.004); } G.computeVertexNormals(); g.add(new THREE.Mesh(G, m)); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.5, 8).rotateX(Math.PI / 2), t); c.position.set(s * 0.33, 0.20, 0); g.add(c); } g.traverse((n) => { n.castShadow = true; n.receiveShadow = true; n.raycast = () => {}; }); this.D.kok.add(g); }
    const Y = I.Y; this.ortu.position.set(Y.seyir.x - 2.4, Y.merkez.y + 0.06, Y.seyir.z - (I.tur === 'as' ? 1.6 : 9)); this.ortu.rotation.y = 0.2; this.ortu.visible = true; this.ortuT = 150;
  }
  _sonuc(a, ajan, suclu, tur) {
    const c = this.c, ad = a.ad; if (ajan) { c.itibar?.degis(10, 'Ajanı ortaya çıkardın', true); setTimeout(() => c.aktif && c.hud.generalMesaji?.(`Başkanım, haklıydınız. ${ad} üstünden şifre defteri çıktı. Ayrıntılar istihbarat servisinde, bir uğrayın.`, { sure: 8000 }), 5000); c.ajanlar?.ifsa?.(a, 'infaz'); return; }
    if (suclu) { c.itibar?.degis(3, 'Adalet yerini buldu', true); setTimeout(() => c.aktif && c.hud.generalMesaji?.(`Mahkeme kararı yerinde bulmuş Başkanım. ${ad} dosyası kapandı.`, { sure: 6000 }), 5000); return; }
    c.itibar?.degis(-24, 'Suçsuz askeri öldürttün', true); for (const s of c.birlik.askerler) if (s.canli) s.moral = kistir((s.moral ?? 1) - 0.32, 0.3, 1.5); this.laf = { ad: ad.replace(/^(\S+\.\s+)+|^ER\s+/, ''), t: rastgele(18, 34), n: 16 }; setTimeout(() => c.aktif && c.hud.generalMesaji?.(rastgeleSec([`Başkanım… ${ad} dosyasında hiçbir şey çıkmadı. Asker konuşuyor.`, `${ad} suçsuzmuş Başkanım. Bunu birliğe nasıl anlatacağız?`]), { sure: 7500 }), 6000);
  }
  /** Askerler unutmaz. */
  _lafSok(dt) { const L = this.laf; if (!L || (L.t -= dt) > 0) return; const c = this.c, o = c.oyuncu.konum; if (c.dalgalar.aktifDusmanlar.length || o.y === undefined) { L.t = 20; return; } const s = (c.birlik?.askerler ?? []).filter((a) => a.canli && a.durumKodu === 'gorevde' && !a.arac && a.konum.distanceTo(o) < 9)[0]; if (!s) { L.t = 6; return; } c.hud.birlikSesi?.(s.ad, rastgeleSec(LAF).replace('{n}', L.ad)); L.t = rastgele(70, 170); if (--L.n <= 0) this.laf = null; }

  /* ---------------- suç ve şikâyet ---------------- */
  sucla(a, S = null, iftira = Math.random() < 0.25) { const s = S ?? rastgeleSec(SUCLAR.filter((q) => q.agir < 3 || Math.random() < 0.3)); a._suc = { k: s.k, agir: s.agir, metin: rastgeleSec(s.m).replace('{a}', a.ad), iftira, gun: this.c.takvim?.gun ?? 1 }; return a._suc; }
  _sikayet(dt) {
    const c = this.c; if ((this.bek -= dt) > 0) return; this.bek = rastgele(420, 760); if (c.dalgalar.aktifDusmanlar.length || c.modAdi !== 'cephe' || c.online?.acik) { this.bek = 60; return; } const L = (c.birlik?.askerler ?? []).filter((a) => a.canli && a.durumKodu === 'gorevde' && !a._suc && !a.ceza); if (L.length < 6 || c.birlik.askerler.filter((a) => a._suc && !a._suc.cezali && a.canli).length >= 3) return; const a = rastgeleSec(L), k = rastgeleSec(L.filter((q) => q !== a)), s = this.sucla(a); c.hud.bildirim('ŞİKÂYET', s.metin, 'uyari', 6000, 'sikayet'); c.hud.birlikSesi?.(k.ad, `Paşam, söylemesem olmaz. ${s.metin}`);
  }
  gunBitti() { const g = this.c.takvim?.gun ?? 1; for (const a of this.c.birlik?.askerler ?? []) if (a._suc && a.canli) { if (a._suc.iftira && !a._suc.duyuldu && Math.random() < 0.4) { a._suc.duyuldu = true; this.c.hud.birlikSesi?.('Çavuş', `Paşam, ${a.ad} hakkında söylenen yalan çıktı. Aralarında husumet varmış.`); if (a._suc.cezali) this.c.itibar?.degis(-1.5, 'Yalana inanıp ceza verdin'); a._suc = null; } else if (!a._suc.cezali && g - a._suc.gun >= 2) { this.c.itibar?.degis(-0.8 * a._suc.agir, 'Cezasız kalan suç'); a._suc = null; } else if (a._suc.cezali && g - a._suc.gun >= 3) a._suc = null; } }

  guncelle(dt) { this._hafif(dt); this._infaz(dt); this._lafSok(dt); this._sikayet(dt); if (this.ortuT > 0 && (this.ortuT -= dt) <= 0) this.ortu.visible = false; }
  durumuVer() { return { l: this.laf, s: (this.c.birlik?.askerler ?? []).map((a, i) => (a._suc && a.canli ? [i, a._suc] : null)).filter(Boolean) }; }
  durumuYukle(d) { this.sifirla(); if (!d) return; this.laf = d.l ?? null; for (const [i, s] of d.s ?? []) { const a = this.c.birlik?.askerler[i]; if (a) a._suc = s; } }
}
