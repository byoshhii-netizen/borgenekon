/* ============================================================
   Egitim.js — İLK GÜN

   Asıl oyundan önceki ayrı bölüm. Yeni komutanı acemi sahasına
   Uzman Çavuş Kadir alır: yürü, koş, sürün, vur, sar, işaretle, sür,
   mayın kur, emir ver, mektup aç. Sonunda küçük bir tatbikat.
   Her adımda tek iş vardır; yapılınca kendiliğinden ilerler.

   Eğitimde baskın yoktur, ölünmez. İstenince geçilir, sonra ana
   menüden yeniden oynanır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, el, rastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { ayarlar } from '../core/Settings.js';
import { tusAdi } from '../core/Input.js';
import { EGITIM } from '../world/EgitimAlani.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CAVUS = 'UZMAN ÇAVUŞ KADİR', T = (a) => tusAdi(ayarlar.al(a) ?? '');
const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Adımlar. kur(e): başlarken · bak(e, dt): 0-1 ilerleme · bitince sonraki */
const ADIMLAR = [
  { ad: 'Etrafına bak', soz: ['Komutanım, hoş geldiniz. Ben Kadir. Otuz yıldır acemi yetiştiririm, ilk defa benden rütbeliye denk geldim.', 'Önce boynunuzu açalım. Fareyle bir çevrenize bakın.'], is: () => 'Fareyi oynat, çevrene bak', kur: (e) => { e.y0 = e.o.bakis.yaw; e.top = 0; }, bak: (e) => { const f = Math.abs(Math.atan2(Math.sin(e.o.bakis.yaw - e.y0), Math.cos(e.o.bakis.yaw - e.y0))); e.y0 = e.o.bakis.yaw; e.top += Math.min(f, 0.4); return e.top / 5; } },
  { ad: 'Yürü', soz: ['Güzel. Şu sarı daireyi gördünüz mü? İçine girin.'], is: () => `${T('ileri')} ${T('sol')} ${T('geri')} ${T('sag')} ile sarı daireye yürü`, hedef: (e) => e.N.daire, bak: (e) => (uz(e.o.konum, e.N.daire) < 1.7 ? 1 : 0) },
  { ad: 'Koş ve atla', soz: ['Şimdi tempo. Koşu yolunda iki kütük var, dibine gelince zıplayın.', 'Takılırsanız gülmem. Belki biraz.'], is: () => `${T('kos')} basılı koş, ${T('zipla')} ile kütüklerden atla`, hedef: (e) => e.N.engel, bak: (e) => (uz(e.o.konum, e.N.engel) < 2.6 ? 1 : 0) },
  { ad: 'Yat ve sürün', soz: ['Üstümüzde tel var, kafanızı kaldırmayın. Yere yatıp altından geçin.', 'Acele etmeyin, teli severim ama saçınızı da severim.'], is: () => `${T('yat')} ile yere yat, telin altından sürün`, hedef: (e) => (e.surundu ? e.N.surunS : e.N.surunB), kur: (e) => { e.surundu = false; }, bak: (e) => { if (uz(e.o.konum, e.N.surunB) < 2.2) e.surundu = true; const s = kistir((e.N.surunB.z - e.o.konum.z) / (e.N.surunB.z - e.N.surunS.z), 0, 1); return e.surundu && s > 0.97 && Math.abs(e.o.konum.x - e.N.surunS.x) < 3 ? 1 : e.surundu ? s * 0.95 : 0; } },
  { ad: 'Ayağa kalk', soz: ['Oldu. Kalkın, üstünüzü silkelemeyin, toz yakışıyor.'], is: () => `${T('yat')} ile ayağa kalk, atış masasına gel`, hedef: (e) => e.N.atis, bak: (e) => (uz(e.o.konum, e.N.atis) < 3 && !e.o.yatiyor ? 1 : 0) },
  { ad: 'Yakın atış', soz: ['Tüfek elinizde. Yakındaki dört çelik adamı yatırın.', 'Sol tık. Namlu kalkarsa siz indirin, kendi inmez.'], is: (e) => `${T('yuva2')} ile tüfeği al, sol tıkla: ${e.v}/4 hedef`, kur: (e) => { e.hedefAc(false, 4); }, bakis: (e) => e.A.hedefler[1].p, bak: (e) => e.v / 4 },
  { ad: 'Nişan al', soz: ['Şimdi uzaktakiler. Sağ tıkla omuzlayın, nefesinizi tutun, sonra dokunun.'], is: (e) => `Sağ tık basılı nişan al, ${T('yatBekle')} nefesini tut: ${e.v}/3 hedef`, kur: (e) => { e.hedefAc(true, 3); }, bakis: (e) => e.A.hedefler[5].p, bak: (e) => e.v / 3 },
  { ad: 'Şarjör değiştir', soz: ['Boş tüfekle konuşan çok oldu, cevap alan görmedim. Şarjörü değiştirin.'], is: () => `${T('sarjorDegistir')} ile şarjör değiştir`, kur: (e) => { const s = e.c.tecizhat.aktif; if (s && s.sarjordaki > 4) s.sarjordaki = 4; e.sy = false; }, bak: (e) => { const s = e.c.tecizhat.aktif; if (s?.sarjorDegistiriyor) e.sy = true; return e.sy && !s?.sarjorDegistiriyor ? 1 : e.sy ? 0.5 : 0; } },
  { ad: 'Silah değiştir', soz: ['Tüfek bozulur, mermi biter. Tabanca bitmez, bitince de bıçak vardır.'], is: (e) => `${T('yuva4')} tabanca${e.sl.has(4) ? ' ✓' : ''}, ${T('yuva3')} bıçak${e.sl.has(3) ? ' ✓' : ''}, ${T('yuva2')} tüfek${e.sl.has(2) && e.sl.size > 2 ? ' ✓' : ''}`, kur: (e) => { e.sl = new Set(); }, bak: (e) => { const n = e.c.tecizhat.aktifYuva ?? e.c.tecizhat.aktifNo; if (n >= 2 && n <= 4) e.sl.add(n); return e.sl.size / 3; } },
  { ad: 'Yaranı sar', soz: ['Kolunuza bir çizik attım komutanım, kusura bakmayın, müfredatta var. Sargı bezini çıkarıp sarın.'], is: () => 'Sargı bezi eline verildi: sağ tık basılı, yaranı sar', kur: (e) => { e.o.can = Math.min(e.o.can, 55); e.c0 = e.o.can; e.c.tecizhat.ver('sargi', { adet: 2, kusan: true }); e.c.hud.envanteriGuncelle(e.c.tecizhat.seritVerisi()); }, bak: (e) => (e.o.can > e.c0 + 12 || e.o.can >= 95 ? 1 : 0) },
  { ad: 'Haritaya işaret koy', soz: ['Bir komutan her yeri aklında tutamaz. Haritayı açın, bir yere işaret koyun, adını yazın.', 'Koyduğunuz işaret siz silene kadar durur. Tünel, mayın, ne bulursanız yazın.'], is: () => `${T('harita')} ile haritayı aç, sağ tıkla işaret koy, kapat`, kur: (e) => { e.n0 = e.c.harita.isaretler.length; }, bak: (e) => (e.c.harita.isaretler.length > e.n0 ? (e.c.harita.buyukAcik ? 0.7 : 1) : 0) },
  { ad: 'Mayın kur', soz: ['Bu işte şaka yok. Mayını toprağa koyun, kadranı sonuna kadar çevirin, üstünü örtün.', 'Kadran yarıda kalırsa ne patlar ne patlamaz, en kötüsü odur.'], is: (e) => (e.c.mayin.etkin ? 'Sol tık basılı: kadranı sonuna kadar çevir' : 'Direklerin arasında yere bak, sol tıkla'), hedef: (e) => (uz(e.o.konum, e.N.mayin) > 7 ? e.N.mayin : null), kur: (e) => { e.m0 = e.c.mayin.L.length; e.c.tecizhat.ver('mayin', { adet: 2, kusan: true }); e.c.hud.envanteriGuncelle(e.c.tecizhat.seritVerisi()); }, bak: (e) => (e.c.mayin.L.length > e.m0 ? 1 : e.c.mayin.etkin ? 0.2 + 0.7 * (e.c.mayin.k.aci / (Math.PI * 1.5)) : 0), son: (e) => { const M = e.c.mayin; for (const q of [...M.L.slice(e.m0)]) { M._at(q); M.L.splice(M.L.indexOf(q), 1); } } },
  { ad: 'Cipi sür', soz: ['Mayını ben sökerim. Siz cipe binin, lastiklerin arasından geçip karşıdaki halkada durun.'], is: (e) => (e.c.filo.binili ? 'Halkaya sür ve dur' : `Cipin kapısında ${T('etkilesim')} ile bin`), hedef: (e) => (e.c.filo.binili ? e.N.halka : e.N.cip), kur: (e) => { const p = e.N.cip; if (!e.cip) { e.cip = e.c.filo.ekle('cip', { x: p.x, z: p.z, yaw: Math.PI, no: '00' }); e.cip.p.y = p.y; } }, bak: (e) => { const a = e.cip; if (!a) return 1; const u = uz(a.p, e.N.halka); return e.c.filo.binili === a && u < 3.4 && Math.abs(a.v) < 1 ? 1 : e.c.filo.binili === a ? kistir(1 - u / 40, 0.05, 0.92) : 0; } },
  { ad: 'İn ve emir ver', soz: ['Durdunuz, iyi. Durmak sürmekten zordur. Şimdi inin.', 'Şu eri size verdim. Yanına gidip onunla konuşun, emir verin. Sizi takip etsin.'], is: (e) => (e.c.filo.binili ? `${T('etkilesim')} ile in` : `Erin yanında ${T('etkilesim')}: emir çarkını aç, bir emir seç`), hedef: (e) => (e.c.filo.binili ? null : e.er?.konum), kur: (e) => { e.erGetir(); e.em = 0; }, bak: (e) => (e.er?.gorev && e.er.gorev !== e.g0 ? 1 : e.c.filo.binili ? 0 : 0.3) },
  { ad: 'Masanı aç', soz: ['Son ders savaşla ilgili değil, savaşı bitirmekle ilgili. Masanızı açın, mektuplara bakın.', 'Volkarya\'nın mareşali, Kasraq\'ın generali size buradan yazar. Bir cevapla baskın da çıkar, barış da.'], is: () => `${T('makam')} ile masanı aç, Mektuplar'a bak, kapat`, kur: (e) => { e.mk = false; }, bak: (e) => { if (e.c.makam.acik) e.mk = true; return e.mk ? (e.c.makam.acik ? 0.6 : 1) : 0; } },
  { ad: 'Tatbikat', soz: ['Buraya kadar oyundu komutanım. Şimdi telin öbür yanından dört kişi gelecek. Mermileri talim mermisi, ama niyetleri değil.', 'Sipere girin, ateş edin, durun, yer değiştirin.'], is: (e) => `Gelenleri durdur: ${e.tv}/4`, kur: (e) => { e.tatbikat(); }, bak: (e) => { e.tv = e.td.filter((d) => !d.canli).length; return e.tv / 4; } }
];

export class Egitim {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.A = this.D.egitimAlani; this.N = this.A.noktalar; this.i = -1; this.v = 0; this.tv = 0; this.td = []; this._ui(); }
  get etkin() { return this.i >= 0; }
  get o() { return this.c.oyuncu; }
  get yapildi() { return !!oyun.kunye.egitim; }

  _ui() {
    const U = this.ui = el('aside', { id: 'egitim-ui', 'aria-live': 'polite' }); this.no = el('span', {}); this.bas = el('h3', {}); this.is = el('p', {}); this.cub = el('i', {}); this.noktalar = el('div', { class: 'eg-noktalar' }, ...ADIMLAR.map(() => el('i', {}))); U.append(this.no, this.bas, this.is, el('div', { class: 'eg-cubuk' }, this.cub), this.noktalar, el('small', { metin: 'Eğitimi geçmek için Backspace\'i basılı tut' })); document.body.append(U); this.gec = 0;
    /* yol gösteren ışık sütunu */ const m = new THREE.MeshBasicMaterial({ color: 0xe9c46a, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false }); const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, 64); s.addColorStop(0, '#000'); s.addColorStop(1, '#fff'); g.fillStyle = s; g.fillRect(0, 0, 4, 64); m.alphaMap = new THREE.CanvasTexture(c); this.isik = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 5, 28, 1, true).translate(0, 2.5, 0), m); this.isik.visible = false; this.isik.raycast = () => {}; this.isik.renderOrder = 5; this.D.kok.add(this.isik);
  }
  /** Sahaya götürür, ilk adımı açar. */
  basla(bitince = null) {
    const c = this.c, o = this.o, p = this.N.basla; this.bitince = bitince; this.i = 0; this.gec = 0; c.dalgalar.duraklatildi = true; this._z0 = this.D.zaman.kayitVerisi?.(); this.D.zaman.kayittanYukle?.({ saat: 9.2, hava: 'acik' }); o.konum.set(p.x, this.D.zemin(p.x, p.y + 1, p.z), p.z); o.hiz.set(0, 0, 0); o.bakis.yaw = 0.35; o.bakis.pitch = 0; o.can = o.enFazlaCan ?? 100; this.ui.classList.add('acik'); document.body.classList.add('egitimde'); this.v = 0; this.A.beklet = false;
    this.A.vuruldu = (h) => { if (this.say && h.uzak === this.uzak) { this.v = Math.min(this.enV, this.v + 1); } ses.isabet?.('metal', h.p); }; if (!this._bag) { this._bag = true; const f = c.balistik.havaAraclari; c.balistik.havaAraclari = () => (this.sahada ? [...f(), ...this.A.hedefler] : f()); }
    this.cavusGetir(); this._ac();
  }
  /** Atış alanı eğitim dışında da çalışır. */
  get sahada() { const p = this.o.konum; return Math.abs(p.x - EGITIM.x) < 60 && Math.abs(p.z - EGITIM.z) < 50; }
  _ac() { const a = ADIMLAR[this.i]; this.t = 0; this.say = false; a.kur?.(this); this.bas.textContent = a.ad; this.no.textContent = `${this.i + 1} / ${ADIMLAR.length}`; [...this.noktalar.children].forEach((n, i) => { n.className = i < this.i ? 'oldu' : i === this.i ? 'simdi' : ''; }); this.ui.classList.remove('yeni'); void this.ui.offsetWidth; this.ui.classList.add('yeni'); this.sz = [...a.soz]; this.szT = 0; }
  hedefAc(uzak, n) { this.uzak = uzak; this.enV = n; this.v = 0; this.say = true; this.A.kaldir(); const s = this.c.tecizhat; s.gec?.(2); this.c.tecizhat.cephaneyiTamamla?.(); }
  cavusGetir() { const p = this.N.basla, b = this.c.birlik, a = b?.askerler.find((q) => q.canli && q.durumKodu === 'gorevde'); this.cv = a ?? null; if (!a) return; this._cv0 = a.konum.clone(); a.konum.set(p.x + 1.6, this.D.zemin(p.x + 1.6, p.y + 1, p.z - 2.4), p.z - 2.4); b.emirVer?.(a, 'koruma'); }
  erGetir() { const b = this.c.birlik, L = (b?.askerler ?? []).filter((q) => q.canli && q.durumKodu === 'gorevde' && q !== this.cv); const a = L[0] ?? this.cv; this.er = a; if (!a) return; const h = this.N.halka; a.konum.set(h.x - 6, this.D.zemin(h.x - 6, h.y + 1, h.z + 5), h.z + 5); a.emirNoktasi = a.konum.clone(); this.g0 = a.gorev; }
  tatbikat() { const d = this.c.dalgalar, h = this.N.atis; this.td = []; this.tv = 0; d.duraklatildi = false; d.isgalde = true; this._dog = 4; this._dt = 0.6; void h; }
  _tatbikatDog(dt) { if (!this._dog || (this._dt -= dt) > 0) return; this._dt = 1.1; this._dog--; const d = this.c.dalgalar, x = EGITIM.x + [-46, -48, -52, -44][this._dog], z = EGITIM.z + [-18, -4, 10, 22][this._dog], y = this.D.yolAgi.acikYer(x, z, 12, true) ?? V(x, 0, z); const q = d.dogurTur(this._dog % 2 ? 'kasMilis' : 'sizici', V(y.x, this.D.yukseklik(y.x, y.z), y.z)); q.sizmaz = true; q.olay = 'egitim'; q.gorevYeri = this.o.konum.clone().add(V(rastgele(-8, -4), 0, rastgele(-4, 4))); q.can = Math.min(q.can, 70); this.td.push(q); }

  /* ---------------- her kare ---------------- */
  /** Oyuncu burada ölmez. */
  _koru() { const o = this.o; if (o.can < 26) { o.can = 26; if (!this._kz || this.c.zaman - this._kz > 12) { this._kz = this.c.zaman; this.c.hud.altyazi(`${CAVUS}: Vuruldunuz! Talim mermisi, ama acıtır. Sipere girin, nefes alın.`, 3600); } } }
  guncelle(dt) {
    this.A.guncelle(dt); if (!this.etkin) { if (this.isik.visible) this.isik.visible = false; return; } const a = ADIMLAR[this.i], c = this.c; this.t += dt; this._koru(); c.kasraq.sonraki = Math.max(c.kasraq.sonraki, 60); c.kasraq.oteki = Math.max(c.kasraq.oteki, 60); c.devlet.sonra = Math.max(c.devlet.sonra, 40); if (c.maresal) c.maresal.akinS = Math.max(c.maresal.akinS, 60); c.dusmanFuze.bekle = Math.max(c.dusmanFuze.bekle, 60);
    /* çavuşun lafları sırayla */ if (this.sz.length && (this.szT -= dt) <= 0) { const m = this.sz.shift(); this.szT = 1.6 + m.length / 17; c.hud.altyazi(`${CAVUS}: ${m}`, this.szT * 1000 - 200); }
    if (a.ad === 'Tatbikat') this._tatbikatDog(dt); const u = kistir(a.bak(this, dt), 0, 1); this.is.textContent = a.is(this); this.cub.style.transform = `scaleX(${u})`;
    const h = a.hedef?.(this); this.isik.visible = !!h; if (h) { this.isik.position.set(h.x, this.D.zemin(h.x, (h.y ?? 0) + 1, h.z), h.z); this.isik.material.opacity = 0.22 + Math.sin(this.t * 3) * 0.07; c.harita.gorevNoktasi = { x: h.x, z: h.z }; } else c.harita.gorevNoktasi = null;
    if (u >= 1 && this.t > 0.6) { a.son?.(this); ses.arayuz('satin'); this.i++; if (this.i >= ADIMLAR.length) this.bitir(false); else this._ac(); return; }
    /* geç */ if (c.girdi.basili.has('Backspace')) { this.gec += dt; if (this.gec > 1.3) this.bitir(true); } else this.gec = 0; this.ui.style.setProperty('--gec', kistir(this.gec / 1.3, 0, 1));
  }
  bitir(gecildi) {
    if (!this.etkin) return; const c = this.c; this.i = -1; this.isik.visible = false; c.harita.gorevNoktasi = null; this.ui.classList.remove('acik'); document.body.classList.remove('egitimde'); this.say = false; this.A.kaldir(); if (c.mayin.etkin) c.mayin.bitir(true); for (const q of this.td) if (q.canli) { q.canli = false; q.can = 0; q.kok.visible = false; q.olumZamani = 20; } this.td = []; c.dalgalar.isgalde = false; c.dalgalar.duraklatildi = false; if (c.filo.binili) c.filo.in(true); if (this.cip) { this.cip.kaldir(); const i = c.filo.liste.indexOf(this.cip); if (i >= 0) c.filo.liste.splice(i, 1); this.cip = null; }
    if (this.cv && this._cv0) { c.birlik.emriKaldir?.(this.cv); this.cv.konum.copy(this._cv0); this.cv = null; } if (this.er) { c.birlik.emriKaldir?.(this.er); this.er = null; }
    const ilk = !oyun.kunye.egitim; oyun.kunye.egitim = 1; oyun.kaydet?.(); if (this._z0) this.D.zaman.kayittanYukle?.(this._z0); this.o.can = this.o.enFazlaCan ?? 100;
    if (!gecildi) { c.hud.gunDuyurusu?.('EĞİTİM TAMAM', 'HATTA HOŞ GELDİN', 'Uzman Çavuş Kadir selam durdu'); if (ilk) { oyun.paraEkle?.(5000, 'egitim'); c.hud.bildirim('EĞİTİM ÖDENEĞİ', '+5.000 ₺', 'basari', 5000, 'egitim'); } c.hud.altyazi(`${CAVUS}: Benden bu kadar komutanım. Gerisini hat öğretir. Allah utandırmasın.`, 5200); }
    const f = this.bitince; this.bitince = null; f?.();
  }
  iptal() { if (!this.etkin) return; this.bitince = null; this.bitir(true); }
}
