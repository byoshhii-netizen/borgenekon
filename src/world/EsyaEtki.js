/* ============================================================
   EsyaEtki.js — EVLERDEKİ EŞYAYI KULLANMAK

   Eşyalar binayla birlikte tek parça örülür; burada yalnız yerleri
   tutulur (ESYALAR). Oynayan şeyler (televizyon görüntüsü, akan su,
   dolap kapağı, buhar, alev) kullanıldığı anda ortak bir takımdan
   ödünç alınır: kullanılmayan yüzlerce eşya hiçbir yük getirmez.

   Dolapların içi: kapağın olduğu yere önce derinliği silen bir
   perde, ardından gerçek iç hacim çizilir. Yürüyüp uzaklaşınca
   kapak kendiliğinden kapanır.
   ============================================================ */

import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { icindeMi } from './YolAgi.js';
import { ESYALAR } from './EsyaKaydi.js';
import { kistir, rastgele } from '../core/Utils.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), PI = Math.PI, HUCRE = 4;
const sec = (L) => L[(Math.random() * L.length) | 0];

/** Renkli kutulardan tek geometri: [g,h,d,x,y,z,renk, rz?] */
function kutular(L) {
  const P = [], N = [], C = [], c = new THREE.Color(); for (const [g, h, d, x, y, z, r, rz = 0] of L) { const b = new THREE.BoxGeometry(g, h, d).toNonIndexed(); if (rz) b.rotateZ(rz); b.translate(x, y, z); P.push(...b.attributes.position.array); N.push(...b.attributes.normal.array); c.set(r); for (let i = 0; i < b.attributes.position.count; i++) C.push(c.r, c.g, c.b); b.dispose(); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return G;
}
/** İçi boş dolap: arka, yan, alt, üst. */
const kovuk = (g, h, d, y, z, r, t = 0.02) => [[g, h, t, 0, y, z - d + t / 2, r], [t, h, d, -g / 2 + t / 2, y, z - d / 2, r], [t, h, d, g / 2 - t / 2, y, z - d / 2, r], [g, t, d, 0, y - h / 2 + t / 2, z - d / 2, r], [g, t, d, 0, y + h / 2 - t / 2, z - d / 2, r]];

const KITAP = [
  ['Hudut Hatıraları', 'Yaşlı bir çavuşun defteri: "Gece nöbetinde en uzun saat, sabaha en yakın olandır."'],
  ['Bağcılık El Kitabı', 'Sayfanın kenarına kurşun kalemle yazılmış: üçüncü sıraya bu yıl gübre yok.'],
  ['Küçük Atlas', 'Volkarya sayfasında geçidin üstü kırmızı kalemle iki kez çizilmiş.'],
  ['Yemek Defteri', 'Tarhananın yanına not düşülmüş: Hasan askerden dönünce bol yapılacak.'],
  ['Eski Bir Roman', 'Ayraç hâlâ yetmişinci sayfada. Okuyan belli ki aceleyle kalkmış.'],
  ['Telsizcinin Rehberi', 'Kısa konuş, açık konuş, dinlemeyi unutma. Sayfanın yarısı çay lekesi.']
];
const CERCEVE = ['Köyün baraj yapılmadan önceki hâli.', 'Aile, bağ bozumunda. Arkadaki tepe şimdiki batı gözetleme.', 'Kasabanın eski çarşısı; ortadaki çınar hâlâ duruyor.', 'Karlı bir kış. Kapının önünde askerlik arkadaşları.'];
const DOLAP = ['Naftalin kokusu. Bir kışlık palto, iki gömlek.', 'En altta katlı bir asker üniforması, rütbesi sökülmüş.', 'Bayramlık elbiseler naylona sarılmış.', 'Yün yorganlar üst üste dizili.'];
const YEMEK = ['Peynir, zeytin, bir parça ekmek.', 'Soğuk yaprak sarma. Üç tane gitti.', 'Bir kâse yoğurt, üstüne pekmez.', 'Akşamdan kalan börek, soğuğu daha güzelmiş.', 'Bir salatalık, biraz tuz.'];
const DOSYA = ['Nöbet çizelgesi. Doğu gözetlemede bu ay en çok Kemal beklemiş.', 'İkmal fişi: kırk koli konserve, imza eksik.', 'Geçen yılın devriye raporları. Yarısı "olay yok" diye bitiyor.'];
const KANAL = ['haber', 'mac', 'belgesel', 'dizi'];

export class EsyaEtki {
  constructor(dunya, motor) {
    this.D = dunya; this.m = motor; this.izgara = new Map(); for (const e of ESYALAR) { const k = this._k(e.konum.x, e.konum.z); (this.izgara.get(k) ?? this.izgara.set(k, []).get(k)).push(e); } this.kok = new THREE.Group(); this.kok.name = 'esya-etki'; dunya.nesne?.add?.(this.kok) ?? motor.sahne.add(this.kok); if (!this.kok.parent) motor.sahne.add(this.kok); this.calisan = new Map(); this.gun = 0; this.t = 0; this._takim();
  }
  _k(x, z) { return Math.floor(x / HUCRE) + ':' + Math.floor(z / HUCRE); }

  /** Ortak parçalar önceden kurulur ki ilk kullanımda gölgelendirici derlenmesin. */
  _takim() {
    const gizli = (n) => { n.position.set(0, -60, 0); this.kok.add(n); return n; }; this.mal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
    this.perde = gizli(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'void main(){gl_FragDepth=0.999999;gl_FragColor=vec4(0.0);}' }))); this.perde.renderOrder = 900;
    this.ic = gizli(new THREE.Mesh(kutular([[0.1, 0.1, 0.1, 0, 0, 0, 0xffffff]]), this.mal)); this.ic.renderOrder = 901; this.kapak = [0, 1].map(() => { const k = gizli(new THREE.Mesh(this.ic.geometry, this.mal)); k.renderOrder = 902; return k; }); this.dolap = new THREE.Group(); this.kok.add(this.dolap); this.dolap.matrixAutoUpdate = false;
    const T = this.tvTuval = document.createElement('canvas'); T.width = 256; T.height = 200; this.tvDoku = new THREE.CanvasTexture(T); this.tvDoku.colorSpace = THREE.SRGBColorSpace; this.tvDoku.generateMipmaps = false; this.tvDoku.minFilter = THREE.LinearFilter; this.ekran = gizli(new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.35), new THREE.MeshBasicMaterial({ map: this.tvDoku })));
    this.su = [0, 1].map(() => gizli(new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.009, 1, 8, 1, true).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1 }))));
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.38)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const doku = new THREE.CanvasTexture(c);
    const P = (n, boy, ek) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-60), 3)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(G, new THREE.PointsMaterial({ size: boy, map: doku, transparent: true, depthWrite: false, vertexColors: true, ...ek })); p.frustumCulled = false; p.renderOrder = 903; this.kok.add(p); return { p, n, i: 0, z: Array.from({ length: n }, () => ({ k: 0, o: 1, x: 0, y: -60, w: 0, vx: 0, vy: 0, vz: 0, g: 0, r: [0, 0, 0] })) }; };
    this.duman = P(70, 0.13, { opacity: 0.16 }); this.kivilcim = P(120, 0.022, { opacity: 0.9, blending: THREE.AdditiveBlending });
    this.isik = [0, 1, 2].map(() => { const l = { konum: new THREE.Vector3(0, -60, 0), renk: new THREE.Color(0xffffff), guc: 0, mesafe: 5, sonum: 1.8, dis: false }; this.m._sanalIsiklar?.push(l); return l; });
    this.sonuk = gizli(new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.35 }), 24)); this.sonuk.position.set(0, 0, 0); this.sonuk.frustumCulled = false; this.sonuk.count = 0;
  }
  _zerre(H, x, y, z, vx, vy, vz, omur, renk, g = 0) { const q = H.z[H.i = (H.i + 1) % H.n]; Object.assign(q, { k: omur, o: omur, x, y, w: z, vx, vy, vz, g, r: renk }); H.canli = true; }
  _zerreler(H, dt) { if (!H.canli) return; let var_ = false; const A = H.p.geometry.attributes.position.array, C = H.p.geometry.attributes.color.array; H.z.forEach((q, i) => { if (q.k > 0) { var_ = true; q.k -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.w += q.vz * dt; } const o = q.k > 0 ? Math.min(1, q.k / q.o * 1.6, (q.o - q.k) * 6) : 0; A[i * 3] = q.x; A[i * 3 + 1] = q.k > 0 ? q.y : -60; A[i * 3 + 2] = q.w; for (let j = 0; j < 3; j++) C[i * 3 + j] = q.r[j] * o; }); H.p.geometry.attributes.position.needsUpdate = H.p.geometry.attributes.color.needsUpdate = true; H.canli = var_; }

  /** Bakılan eşya. dar: yalnız tam üstüne bakınca. */
  bul(oyuncu, dar = false) {
    const p = oyuncu.konum, goz = p.y + oyuncu.gozYuksekligi, i = oyuncu.ileriVektor; let en = null, u = dar ? 0.945 : 0.86; const hx = Math.floor(p.x / HUCRE), hz = Math.floor(p.z / HUCRE); if (oyuncu.hareket?.mod) return null; if (oyuncu.oturma) return { tur: 'esya', esya: oyuncu.oturma.esya, konum: p, yaricap: 3, metin: 'KALK' };
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const e of this.izgara.get(hx + a + ':' + (hz + b)) ?? []) { V.set(e.konum.x - p.x, e.konum.y - goz, e.konum.z - p.z); const m = V.length(); if (m > e.menzil || V.y < -2.2 || V.y > 1.9 || (e.tur === 'otur' && this._dolu(e))) continue; const n = V.dot(i) / m + (m < 1 ? 0.05 : 0); if (n > u && this._gorur(p, goz, e)) { u = n; en = e; } }
    return en ? { tur: 'esya', esya: en, konum: en.konum, yaricap: en.menzil, metin: this._metin(en) } : null;
  }
  /** Yerinde biri oturuyor mu? (uzun koltukta yer hep bulunur) */
  _dolu(e) { if (e.uzun > 0.3) return false; for (const k of this.c?.halk?.kisiler ?? []) if (k.konum && Math.abs(k.konum.x - e.konum.x) < 0.55 && Math.abs(k.konum.z - e.konum.z) < 0.55) return true; return false; }
  /** Arada ev duvarı var mı? Eşyanın kendi kutusu sayılmaz. */
  _gorur(p, goz, e) { const D = this.D, n = 7; for (let q = 1; q < n; q++) { const k = q / n * 0.9; V.set(p.x + (e.konum.x - p.x) * k, goz + (e.konum.y - goz) * k, p.z + (e.konum.z - p.z) * k); for (const c of D.yakinEngeller?.(V.x, V.z) ?? []) if (!c.pasif && !c.esya && V.y > c.min.y && V.y < c.max.y && icindeMi(c, V.x, V.z)) return false; } return true; }

  _metin(e) {
    const s = e.s ?? {}; switch (e.tur) {
      case 'tv': return !s.acik ? 'TELEVİZYONU AÇ' : s.kanal < KANAL.length - 1 ? 'KANALI DEĞİŞTİR' : 'TELEVİZYONU KAPAT'; case 'lamba': return s.kapali ? 'LAMBAYI YAK' : 'LAMBAYI SÖNDÜR'; case 'otur': return 'OTUR'; case 'yat': return 'UZANIP DİNLEN'; case 'musluk': return s.acik ? 'MUSLUĞU KAPAT' : e.lavabo ? 'YÜZÜNÜ YIKA' : 'SU İÇ';
      case 'ocak': return s.demli ? `ÇAY DOLDUR (${s.demli})` : s.yanik ? 'ÇAY DEMLENİYOR, OCAĞI KAPAT' : 'ÇAY KOY'; case 'buzdolabi': return !s.acik ? 'BUZDOLABINI AÇ' : s.gun === this.gun ? 'KAPAĞI KAPAT' : 'BİR ŞEYLER ATIŞTIR'; case 'gardirop': return s.acik ? 'DOLABI KAPAT' : 'DOLABI AÇ'; case 'soba': return s.harli > 0 ? 'SOBA GÜRÜL GÜRÜL' : 'SOBAYA ODUN AT'; case 'semaver': return 'SEMAVERDEN ÇAY AL';
      case 'oyun': return { satranc: 'SATRANÇ OYNA', dart: 'DART AT', torba: 'KUM TORBASINA VUR', resim: 'ÇOCUKLARLA RESİM YAP' }[e.oyun];
      case 'saksi': return s.gun === this.gun ? 'ÇİÇEK SULANDI' : 'ÇİÇEĞİ SULA'; case 'saat': return 'SAATE BAK'; case 'cerceve': return 'RESME BAK'; case 'kitap': return 'KİTAP KARIŞTIR'; case 'klozet': return 'SİFONU ÇEK'; case 'radyo': return s.acik ? 'RADYOYU KAPAT' : 'RADYOYU AÇ'; case 'dosya': return 'DOSYALARA BAK'; case 'ilac': return s.gun === this.gun ? 'İLAÇ DOLABI BOŞALDI' : 'SARGI AL'; default: return '';
    }
  }

  /** @param c cephe */
  uygula(e, c) {
    const s = e.s ??= {}, o = c.oyuncu, H = c.hud, not = (a, b) => H.bildirim(a, b, '', 4200, 'esya'), K = e.konum; if (o.oturma) { o.kalk(); return; }
    switch (e.tur) {
      case 'tv': if (!s.acik) { for (const x of this.calisan.keys()) if (x.tur === 'tv') this._kapat(x); s.acik = true; s.kanal = 0; this._yerlestir(this.ekran, e); this.calisan.set(e, { ses: ses.dongu?.('tv', K) }); } else if (s.kanal < KANAL.length - 1) s.kanal++; else { this._kapat(e); } s._cz = 0; ses.arayuz('gez'); break;
      case 'lamba': s.kapali = !s.kapali; this._lamba(e, s.kapali); ses.kapi?.('mandal', true, K); break;
      case 'otur': case 'yat': { const L = e.tur === 'yat', u = e.uzun ?? 0; V.copy(o.konum).applyMatrix4(W2.copy(e.m).invert()); const x = L ? 0 : kistir(V.x - (e.yerel?.x ?? 0), -u, u); V.set(x + (e.yerel?.x ?? 0), 0, L ? -0.62 : (e.yerel?.z ?? 0) + 0.02).applyMatrix4(e.m); W.set(0, 0, 1).transformDirection(e.m); o.otur({ esya: e, konum: V.clone(), yaw: Math.atan2(-W.x, -W.z), goz: L ? e.boy + 0.42 : e.boy + 0.74, yat: L }); if (o.oturma) o.oturma.c = c; break; }
      case 'musluk': if (s.acik) { this._kapat(e); break; } s.acik = true; s.kalan = 7; { const q = this.su.find((n) => !n.userData.e) ?? this.su[0]; if (q.userData.e) this._kapat(q.userData.e); q.userData.e = e; q.position.copy(K); q.scale.y = e.dus ?? 0.22; this.calisan.set(e, { su: q, ses: ses.dongu?.('su', K) }); } if (e.lavabo) { o.sakinlikVer?.(0.5); not('YÜZÜNÜ YIKADIN', 'Buz gibi. Ellerin durdu, nişanın toparlandı.'); } else if (!(s.son > this.t - 25)) { s.son = this.t; o.canVer?.(6); not('SU İÇTİN', '+6 can'); } break;
      case 'ocak': if (s.demli) { if (c._icecekVer('cay')) { s.demli--; H.envanteriGuncelle(c.tecizhat.seritVerisi()); not('ÇAYIN TAVŞAN KANI', s.demli ? `Demlikte ${s.demli} bardak kaldı` : 'Demlik boşaldı'); } if (!s.demli) this._kapat(e); } else if (s.yanik) this._kapat(e); else { s.yanik = true; s.sure = 0; this.calisan.set(e, { ses: ses.dongu?.('ocak', K), isik: this._isikAl(K, 0x6fa8ff, 0.8, 2.6) }); not('ÇAY OCAKTA', 'Su birazdan kaynar, uzaklaşma'); } break;
      case 'buzdolabi': if (!s.acik) this._dolapAc(e); else if (s.gun !== this.gun) { s.gun = this.gun; o.canVer?.(12); ses.isirik?.(K); not('BUZDOLABI', sec(YEMEK) + ' +12 can'); } else this._kapat(e); break;
      case 'gardirop': if (s.acik) this._kapat(e); else { this._dolapAc(e); not('GARDIROP', s.yazi ??= sec(DOLAP)); if (!s.bakildi) { s.bakildi = true; if (Math.random() < 0.3) { c._sohbetEtkisi?.({ esya: 'sargi' }); not('GARDIROP', 'Rafta temiz bir sargı bezi vardı, yanına aldın.'); } } } break;
      case 'soba': if (s.harli > 0) break; s.harli = 90; this.calisan.set(e, { ses: ses.dongu?.('ates', K), isik: this._isikAl(V.copy(K).add(W.set(0, 0.1, 0.5).transformDirection(e.m).multiplyScalar(0.45)), 0xff8a3a, 4, 6) }); not('SOBA HARLANDI', 'Oda birazdan ısınır, yanında dinlenmek iyi gelir'); break;
      case 'semaver': if (c._icecekVer('cay')) { H.envanteriGuncelle(c.tecizhat.seritVerisi()); for (let i = 0; i < 10; i++) this._zerre(this.duman, K.x, K.y, K.z, rastgele(-0.05, 0.05), rastgele(0.15, 0.3), rastgele(-0.05, 0.05), rastgele(0.8, 1.6), [1, 1, 1]); not('SEMAVERDEN ÇAY', 'Sağ tık basılı tut, yudumla'); } break;
      case 'oyun': c.siginakOyunu?.ac(e.oyun); break;
      case 'saksi': if (s.gun === this.gun) break; s.gun = this.gun; for (let i = 0; i < 40; i++) this._zerre(this.kivilcim, K.x + rastgele(-0.08, 0.08), K.y + 0.35, K.z + rastgele(-0.08, 0.08), 0, rastgele(-0.4, 0), 0, rastgele(0.25, 0.5), [0.5, 0.7, 0.8], 4); ses.damla?.(K); not('ÇİÇEK SULANDI', 'Toprak suyu hemen çekti.'); break;
      case 'saat': { const z = c.dunya.zaman; not('SAAT ' + (z?.saatMetni ?? ''), z?.karanlikMi ? 'Gecenin sessizliğinde tik takı duyuluyor.' : 'Duvar saati iki dakika geri kalmış.'); ses.tikTak?.(K); break; } case 'cerceve': not('DUVARDAKİ RESİM', CERCEVE[(e.no ?? 0) % 4]); break;
      case 'kitap': { const [a, b] = KITAP[s.i = ((s.i ?? ((Math.abs(K.x * 7 + K.z) | 0) % 6)) + 1) % KITAP.length]; o.sakinlikVer?.(0.25); ses.sayfa?.(K); not(a.toLocaleUpperCase('tr-TR'), b); break; } case 'klozet': ses.sifon?.(K); break; case 'dosya': ses.sayfa?.(K); not('DOSYA DOLABI', sec(DOSYA)); break;
      case 'radyo': if (s.acik) this._kapat(e); else { s.acik = true; s.n = 0; s.b = 0; this.calisan.set(e, {}); not('HUDUT RADYOSU', 'Akşam havaları çalıyor'); } break; case 'ilac': if (s.gun === this.gun) break; s.gun = this.gun; c._sohbetEtkisi?.({ esya: 'sargi' }); not('İLAÇ DOLABI', 'Bir paket sargı aldın'); break;
    }
  }

  _yerlestir(n, e) { n.matrixAutoUpdate = false; n.matrix.copy(e.m).multiply(W2.makeTranslation(e.yerel.x, e.yerel.y, e.yerel.z)); n.matrixWorldNeedsUpdate = true; n.visible = true; }
  _isikAl(k, renk, guc, mesafe) { const l = this.isik.find((x) => !x.guc) ?? this.isik[0]; l.konum.copy(k); l.renk.set(renk); l.guc = l.tam = guc; l.mesafe = mesafe; this.m._isikSayac = 0; return l; }
  _lamba(e, kapali) { const v = e.v ??= this.m._sanalIsiklar?.find((x) => x.kaynak && x.konum.distanceToSquared(e.konum) < 0.6); if (v) { v._g ??= v.guc; v.guc = kapali ? 0 : v._g; this.m._isikSayac = 0; } const S = this._sonuk ??= new Set(); kapali ? S.add(e) : S.delete(e); let i = 0; for (const x of S) if (i < 24) this.sonuk.setMatrixAt(i++, W2.makeTranslation(x.konum.x, x.konum.y, x.konum.z)); this.sonuk.count = i; this.sonuk.instanceMatrix.needsUpdate = true; }

  /* ---------------- açılan dolaplar ---------------- */
  _dolapAc(e) {
    for (const x of this.calisan.keys()) if (x.tur === 'buzdolabi' || x.tur === 'gardirop') this._kapat(x, true); const s = e.s ??= {}; s.acik = true; s.a = 0; const B = e.tur === 'buzdolabi', G = this.dolap; G.matrix.copy(e.m); G.matrixWorldNeedsUpdate = true; let g, h, y, z, L, kap;
    if (B) { g = 0.6; h = 1.12; y = 0.63; z = 0.327; L = kovuk(g, h, 0.5, y, z, 0xeef1ee); const R = [0xb5402f, 0xe2d3a5, 0x41665a, 0xd8a23a, 0xf2efe4, 0x7a3a5a, 0x8fae4a]; for (let k = 0; k < 3; k++) { const yy = 0.36 + k * 0.27; L.push([g - 0.05, 0.012, 0.42, 0, yy, z - 0.27, 0xc6d6d8]); let x = -0.24; for (let i = 0; x < 0.22; i++) { const w = 0.05 + ((i * 7 + k * 3) % 4) * 0.022, hh = 0.07 + ((i * 5 + k) % 4) * 0.035; L.push([w, hh, 0.09, x + w / 2, yy + 0.006 + hh / 2, z - 0.2 - (i % 2) * 0.1, R[(i * 3 + k) % 7]], [w * 0.7, 0.015, 0.07, x + w / 2, yy + 0.013 + hh, z - 0.2 - (i % 2) * 0.1, 0xe9e6dc]); x += w + 0.018; } } L.push([g - 0.08, 0.17, 0.36, 0, 0.17, z - 0.26, 0xbfd3d6], [0.12, 0.02, 0.01, 0, 0.21, z - 0.075, 0x8aa0a4], [0.16, 0.03, 0.02, 0, 1.165, z - 0.2, 0xfffbe8]);
      kap = [{ x: 0.3, yon: 1, L: [[0.6, 1.12, 0.045, -0.3, 0, 0.022, 0xf1f2ee], [0.025, 0.36, 0.035, -0.55, 0.35, 0.055, 0xb9b9b2], [0.52, 0.07, 0.07, -0.3, -0.38, -0.035, 0xd5dfe0], [0.52, 0.07, 0.07, -0.3, 0.1, -0.035, 0xd5dfe0], [0.075, 0.24, 0.06, -0.45, -0.26, -0.035, 0x3f6f4a], [0.075, 0.2, 0.06, -0.34, -0.28, -0.035, 0xf4f1ea], [0.07, 0.16, 0.06, -0.2, 0.2, -0.035, 0xa8352a], [0.05, 0.05, 0.05, -0.42, 0.16, -0.035, 0xf0e4cc], [0.05, 0.05, 0.05, -0.35, 0.16, -0.035, 0xeedfc4]] }]; }
    else { const E = e.g, HH = e.h, r = e.renk, n = Math.round(E / 0.5); g = Math.min(E - 0.02, E / n * 2); h = HH - 0.14; y = HH / 2 + 0.03; z = 0.3; const ox = -E / 2 + g / 2 + 0.01, R = [0x46503a, 0x7c3b34, 0x34556b, 0xd8cdb4, 0x2e2f33, 0x8a6a34, 0x5f4a72]; L = kovuk(g, h, 0.5, y, z, 0x7a5836); L.push([g - 0.04, 0.02, 0.44, 0, y + h * 0.36, z - 0.26, 0x8a643a], [g - 0.04, 0.02, 0.02, 0, y + h * 0.3, z - 0.26, 0xb9b9b2]); let x = -g / 2 + 0.09; for (let i = 0; x < g / 2 - 0.09; i++) { const u = 0.7 + ((i * 5) % 3) * 0.14; L.push([0.065, u, 0.38, x, y + h * 0.27 - u / 2, z - 0.27, R[(i + n) % 7]], [0.05, 0.07, 0.42, x, y + h * 0.27 - 0.02, z - 0.27, R[(i + n) % 7]], [0.008, 0.06, 0.008, x, y + h * 0.3 - 0.03, z - 0.27, 0xb9b9b2]); x += 0.095 + (i % 3) * 0.02; } for (let i = 0; i < 3; i++) L.push([g * 0.36, 0.07, 0.34, (i % 2 ? 1 : -1) * g * 0.22, y - h / 2 + 0.06 + (i >> 1) * 0.075, z - 0.26, [0xe6dcc6, 0x9a4a3a, 0x6f8a94][i]], [g * 0.4, 0.09, 0.36, (i - 1) * g * 0.27, y + h * 0.42, z - 0.27, [0x86602c, 0xd6cfc0, 0x3f5a52][i]]); L = L.map((q) => { const w = [...q]; w[3] += ox; return w; }); const w = g / 2; kap = [-1, 1].map((q) => ({ x: ox + q * g / 2, yon: q, L: [[w - 0.01, h, 0.022, -q * w / 2, 0, 0.011, r], [w - 0.13, h * 0.34, 0.012, -q * w / 2, h * 0.24, 0.026, 0x6b4c2e], [w - 0.13, h * 0.42, 0.012, -q * w / 2, -h * 0.22, 0.026, 0x6b4c2e], [0.018, 0.1, 0.03, -q * (w - 0.05), 0, 0.035, 0xc2ab6a]] })); this._ox = ox; }
    if (B) this._ox = 0; for (const n of [this.perde, this.ic, ...this.kapak]) G.add(n); this.perde.position.set(this._ox, y, z + 0.004); this.perde.scale.set(g, h, 1); this.ic.geometry.dispose(); this.ic.geometry = kutular(L); this.ic.position.set(0, 0, 0); this.kapak.forEach((k, i) => { k.visible = !!kap[i]; if (kap[i]) { k.geometry.dispose(); k.geometry = kutular(kap[i].L); k.position.set(kap[i].x, y, z + 0.005); k.userData.yon = kap[i].yon; k.rotation.y = 0; } }); this.perde.visible = this.ic.visible = true;
    this.calisan.set(e, { dolap: true, isik: B ? this._isikAl(V.set(0, 1.0, 0.45).applyMatrix4(e.m), 0xf2f6ff, 1.6, 2.8) : null, ses: B ? ses.dongu?.('motor', e.konum) : null }); ses.kapi?.('dolap', true, e.konum);
  }

  _kapat(e, hemen = false) {
    const w = this.calisan.get(e), s = e.s; if (!w) return; if (w.dolap && !hemen && !w.kapaniyor) { w.kapaniyor = true; s.acik = false; ses.kapi?.('dolap', false, e.konum); return; } w.ses?.(); if (w.isik) { w.isik.guc = 0; this.m._isikSayac = 0; } if (w.su) { w.su.userData.e = null; w.su.position.y = -60; } if (e.tur === 'tv') this.ekran.visible = false; if (w.dolap) for (const n of [this.perde, this.ic, ...this.kapak]) n.visible = false; s.acik = s.yanik = false; s.harli = 0; s.sure = 0; if (e.tur === 'ocak') s.demli = 0; this.calisan.delete(e);
  }

  guncelle(dt, c) {
    this.c = c; this.t += dt; this.gun = c.takvim?.gun ?? 0; const p = c.oyuncu.konum; this._zerreler(this.duman, dt); this._zerreler(this.kivilcim, dt);
    for (const [e, w] of this.calisan) {
      const s = e.s, K = e.konum, m = K.distanceTo(p);
      if (w.dolap) { s.a = kistir(s.a + (w.kapaniyor ? -dt : dt) * 2.1, 0, 1); const a = s.a * s.a * (3 - 2 * s.a); for (const k of this.kapak) if (k.visible) k.rotation.y = k.userData.yon * a * 1.85; if (w.isik) w.isik.guc = w.isik.tam * a; if (!w.kapaniyor && m > 3) this._kapat(e); else if (w.kapaniyor && s.a <= 0) this._kapat(e, true); continue; }
      if (m > 34) { this._kapat(e); continue; }
      if (e.tur === 'tv') { if ((s._cz = (s._cz ?? 0) - dt) <= 0 && m < 14) { s._cz = 0.125; this._tvCiz(KANAL[s.kanal], c, e); w.isik ??= this._isikAl(V.set(e.yerel.x, e.yerel.y, 0.5).applyMatrix4(e.m), 0x9fc4ff, 1.5, 4.5); w.isik.guc = 1.2 + Math.random() * 0.7; } }
      else if (e.tur === 'musluk') { w.su.scale.x = w.su.scale.z = 1 + Math.sin(this.t * 31) * 0.12; if (Math.random() < dt * 40) this._zerre(this.kivilcim, K.x + rastgele(-0.03, 0.03), K.y - (e.dus ?? 0.22), K.z + rastgele(-0.03, 0.03), rastgele(-0.3, 0.3), rastgele(0.2, 0.5), rastgele(-0.3, 0.3), 0.22, [0.35, 0.45, 0.5], 5); if ((s.kalan -= dt) <= 0) this._kapat(e); }
      else if (e.tur === 'ocak') { s.sure += dt; if (m < 9) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; this._zerre(this.kivilcim, K.x + Math.cos(a) * 0.055, K.y, K.z + Math.sin(a) * 0.055, Math.cos(a) * 0.05, rastgele(0.08, 0.2), Math.sin(a) * 0.05, 0.16, [0.18, 0.4, 1.1]); } if (s.sure > 14 && !s.demli) { s.demli = 3; if (m < 12) c.hud.bildirim('SU KAYNADI', 'Çay demini aldı, ocaktan doldur', 'basari', 3200, 'esya'); } if (s.sure > 9 && Math.random() < dt * 14) this._zerre(this.duman, K.x + 0.17, K.y + 0.2, K.z, rastgele(0.02, 0.1), rastgele(0.2, 0.4), rastgele(-0.05, 0.05), rastgele(0.9, 1.7), [1, 1, 1]); if (s.sure > 150) this._kapat(e); }
      else if (e.tur === 'soba') { s.harli -= dt; if (w.isik) w.isik.guc = 3.2 + Math.sin(this.t * 9) * 0.5 + Math.random() * 0.7; if (m < 9 && Math.random() < dt * 9) { V.set(rastgele(-0.06, 0.06), -0.02, 0.27).applyMatrix4(e.m); V.y = K.y + rastgele(-0.03, 0.02); this._zerre(this.kivilcim, V.x, V.y, V.z, rastgele(-0.1, 0.1), rastgele(0.2, 0.6), rastgele(-0.1, 0.1), 0.5, [1.3, 0.5, 0.12]); } if (m < 2.6) c.oyuncu.canVer?.(dt * 1.2); if (s.harli <= 0) this._kapat(e); }
      else if (e.tur === 'radyo') { if ((s.b -= dt) <= 0) { /* hicaz dizisinde kısa bir gezinti */ const D = [0, 1, 4, 5, 7, 8, 10, 12], E = [4, 3, 4, 5, 4, 3, 2, 1, 2, 3, 2, 1, 0, 0, 7, 6, 5, 4, 5, 4, 3, 2, 3, 2, 1, 0], S = [2, 1, 1, 2, 1, 1, 2, 2, 1, 1, 2, 2, 3, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 2, 4], i = s.n++ % E.length; ses.nota?.(220 * 2 ** (D[E[i]] / 12), S[i] * 0.24, K); s.b = S[i] * 0.24; } }
    }
  }

  /* ---------------- televizyon ---------------- */
  _tvCiz(k, c, e) {
    const g = this.tvTuval.getContext('2d'), W0 = 256, H0 = 200, t = this.t, vk = e.konum.z < -920; const yaz = (s, x, y, b = 14, r = '#fff', h = 'left') => { g.font = `700 ${b}px Arial`; g.fillStyle = r; g.textAlign = h; g.fillText(s, x, y); };
    if (k === 'haber') { const gr = g.createLinearGradient(0, 0, 0, H0); gr.addColorStop(0, vk ? '#4a1712' : '#12304e'); gr.addColorStop(1, vk ? '#8a3a22' : '#2f6a94'); g.fillStyle = gr; g.fillRect(0, 0, W0, H0); g.globalAlpha = 0.25; for (let i = 0; i < 6; i++) { g.fillStyle = '#fff'; g.fillRect((i * 60 + t * 12) % 330 - 40, 0, 18, H0); } g.globalAlpha = 1; const b = Math.sin(t * 7) * 1.5; g.fillStyle = '#22242c'; g.fillRect(68, 104, 82, 70); g.fillStyle = '#e9e6df'; g.beginPath(); g.moveTo(98, 104); g.lineTo(120, 104); g.lineTo(109, 134); g.fill(); g.fillStyle = '#9a2620'; g.fillRect(106, 106, 6, 28); g.fillStyle = '#d2a07c'; g.beginPath(); g.ellipse(109, 78 + b * 0.4, 17, 22, 0, 0, 7); g.fill(); g.fillStyle = '#2e211a'; g.beginPath(); g.ellipse(109, 63 + b * 0.4, 18, 11, 0, PI, 0); g.fill(); g.fillStyle = '#5b2620'; g.fillRect(103, 89 + b * 0.4, 12, 1.5 + Math.abs(b) * 1.6); g.fillStyle = '#22242c'; g.fillRect(102, 74, 4, 2.5); g.fillRect(112, 74, 4, 2.5); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(166, 28, 76, 58); g.fillStyle = '#6f7f55'; g.fillRect(168, 60, 72, 24); g.fillStyle = '#3f4a35'; g.beginPath(); g.moveTo(168, 64); g.lineTo(196, 42); g.lineTo(220, 58); g.lineTo(240, 48); g.lineTo(240, 70); g.lineTo(168, 70); g.fill();
      g.fillStyle = '#b3231b'; g.fillRect(0, 158, W0, 18); g.fillStyle = '#f2f0ea'; g.fillRect(0, 176, W0, 24); yaz(vk ? 'DRENOVA TV' : 'HUDUT TV', 8, 172, 13); const d = c.dalgalar, M = vk ? 'Mareşal: hudut yakında bizim olacak   •   Halk karne sırasında   •   Akaryakıt kısıtlaması sürüyor   •   ' : `${d?.aktifSayi > 0 ? 'SON DAKİKA: hudutta çatışma sürüyor' : `Hudut sakin, ${Math.max(0, (d?.dalga ?? 1) - 1)} baskın geri çevrildi`}   •   Gün ${this.gun}: kasabada pazar kuruldu   •   Havalimanında seferler sürüyor   •   Gece don bekleniyor   •   `; g.font = '700 14px Arial'; const w = g.measureText(M).width, x = -((t * 42) % w); yaz(M + M, x, 193, 14, '#16181a'); }
    else if (k === 'mac') { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f7a34' : '#38883c'; g.fillRect(i * 32, 0, 32, H0); } g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(12, 34, 232, 150); g.beginPath(); g.moveTo(128, 34); g.lineTo(128, 184); g.stroke(); g.beginPath(); g.arc(128, 109, 24, 0, 7); g.stroke(); const bx = 128 + Math.sin(t * 0.7) * 92 + Math.sin(t * 2.3) * 14, by = 109 + Math.sin(t * 1.1) * 52; for (let i = 0; i < 20; i++) { const q = i % 2, a = (i / 20) * 200 + 28, bb = 50 + ((i * 53) % 118), f = 0.32 + (i % 5) * 0.09, x = a + (bx - a) * f + Math.sin(t * 2 + i) * 5, y = bb + (by - bb) * f + Math.cos(t * 1.7 + i) * 5; g.fillStyle = q ? '#c4291f' : '#f3d23c'; g.fillRect(x - 3, y - 5, 6, 7); g.fillStyle = q ? '#fff' : '#1f2f7a'; g.fillRect(x - 3, y + 2, 6, 3); } g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(10,14,20,.82)'; g.fillRect(8, 6, 130, 20); yaz(`HUD ${1 + ((this.gun * 3) % 3)} - ${(this.gun * 5) % 3} KAS`, 14, 21, 13); yaz(String((t / 4 | 0) % 90 + 1) + "'", 132, 21, 12, '#f3d23c', 'right'); }
    else if (k === 'belgesel') { const gr = g.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, '#6fa6c8'); gr.addColorStop(1, '#f0d9b0'); g.fillStyle = gr; g.fillRect(0, 0, W0, H0); for (let q = 0; q < 3; q++) { g.fillStyle = ['#7f93a0', '#5f7a5c', '#3f5a34'][q]; g.beginPath(); g.moveTo(0, H0); for (let i = 0; i <= 32; i++) g.lineTo(i * 8, 74 + q * 34 + Math.sin(i * (0.5 + q * 0.13) + t * (0.1 + q * 0.12) + q) * (18 - q * 4)); g.lineTo(W0, H0); g.fill(); } g.strokeStyle = '#22211f'; g.lineWidth = 2.4; for (let i = 0; i < 5; i++) { const x = (i * 41 + t * 22) % 290 - 16, y = 40 + i * 9 + Math.sin(t + i) * 7, f = Math.sin(t * 6 + i) * 6; g.beginPath(); g.moveTo(x - 11, y - f); g.quadraticCurveTo(x - 4, y - 4, x, y); g.quadraticCurveTo(x + 4, y - 4, x + 11, y - f); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 170, W0, 22); yaz('Turnalar her güz bu vadiden geçer.', 128, 186, 12.5, '#f4efe0', 'center'); }
    else { g.fillStyle = '#3a2a24'; g.fillRect(0, 0, W0, H0); g.fillStyle = '#c98f55'; g.globalAlpha = 0.4; g.fillRect(150, 20, 60, 72); g.globalAlpha = 1; g.strokeStyle = '#2a1c16'; g.lineWidth = 4; g.strokeRect(150, 20, 60, 72); g.beginPath(); g.moveTo(180, 20); g.lineTo(180, 92); g.stroke(); const q = (t / 4 | 0) % 2; for (const [i, x, r, s] of [[0, 84, '#d0a07c', '#1f1a18'], [1, 172, '#dcae8a', '#5a2c1a']]) { const kk = i === q ? Math.sin(t * 8) * 2 : 0, L = i ? -1 : 1; g.fillStyle = i ? '#7a2f3a' : '#33465a'; g.beginPath(); g.ellipse(x, 192, 46, 62, 0, 0, 7); g.fill(); g.fillStyle = r; g.beginPath(); g.ellipse(x, 104 + kk * 0.4, 24, 31, 0, 0, 7); g.fill(); g.fillStyle = s; g.beginPath(); g.ellipse(x - L * 6, 86 + kk * 0.4, 27, i ? 24 : 16, 0, PI * 0.9, PI * 2.1); g.fill(); if (i) g.fillRect(x + 8, 84, 18, 58); g.fillStyle = '#2a1a16'; g.fillRect(x + L * 7 - 3, 100, 6, 3); g.fillStyle = '#8a3a34'; g.fillRect(x + L * 6 - 5, 119 + kk * 0.4, 11, 2 + Math.abs(kk)); } g.fillStyle = '#000'; g.fillRect(0, 0, W0, 14); g.fillRect(0, 178, W0, 22); yaz([['Bu mektubu neden sakladın?', 'Çünkü okusan gitmezdin.'], ['Tren sabah altıda.', 'O zaman bu gece uyumayalım.']][(t / 8 | 0) % 2][q], 128, 193, 12.5, '#f0e8c8', 'center'); }
    g.globalAlpha = 0.1; g.fillStyle = '#000'; for (let y = (t * 30 | 0) % 3; y < H0; y += 3) g.fillRect(0, y, W0, 1); g.globalAlpha = 0.05; g.fillStyle = '#fff'; g.fillRect(0, (t * 70) % 260 - 40, W0, 34); g.globalAlpha = 1; this.tvDoku.needsUpdate = true;
  }
}
const W2 = new THREE.Matrix4();
