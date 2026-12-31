/* ============================================================
   ElDurbunu.js — ÇANTADAKİ DÜRBÜN (KARTAL GÖZÜ 8–20×50)

   Her askerin çantasında hazır gelir. 8 ile iki ele alınır.
     sağ tık   göze kaldır, indir        tekerlek  4 – 20 kat
     sol tık   baktığın yeri işaretle    B         gece görüşü
     Shift     nefesini tut, titreme durur
   Camın içinde: uzaklık, yön, yükseliş, kat, ızgara; ortadaki
   insan, araç ya da uçak adıyla yazılır.
   ============================================================ */
import * as THREE from 'three';
import { elYap, elYonu } from './El.js';
import { pahliKutu, torna } from './Shapes.js';
import { tufekMalzemeleri } from './TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { GORUS } from '../core/Ortam.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { el, kistir } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, A = V(), B = V(), yum = (t) => { t = kistir(t, 0, 1); return t * t * (3 - 2 * t); }, YON = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
const ARA = 0.0345;      // iki borunun eksenden uzaklığı

/** Dürbünün kendisi: göz camı +z'de, mercek -z'de. */
export function durbunKur() {
  const T = tufekMalzemeleri(), G = new THREE.Group(), mal = (r, p, m, y) => silahYuzeyi(new THREE.MeshStandardMaterial({ color: r, roughness: p, metalness: m }), y), kau = mal(0x3b4130, 0.86, 0.02, { tane: 0.34, asinma: 0.10 }), koyu = mal(0x17191a, 0.70, 0.10, { tane: 0.24 }), cel = T.celik, cam = new THREE.MeshStandardMaterial({ color: 0x1a2c4a, roughness: 0.04, metalness: 0.9, emissive: 0x160a24, emissiveIntensity: 0.6, side: THREE.DoubleSide }), gz = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.06, metalness: 0.6, side: THREE.DoubleSide });
  const tor = (p, m, x, y, z, n = 40) => { const q = torna(p, m, 0, 0, 0, n); q.rotation.y = PI / 2; q.position.set(x, y, z); G.add(q); return q; }, k = (g, y, d, m, x, yy, z, pah = 0.003) => { const q = pahliKutu(g, y, d, m, x, yy, z, pah); G.add(q); return q; };
  for (const s of [-1, 1]) {
    const x = s * ARA; /* boru: gözden merceğe açılan lastik gövde; [ileri, yarıçap] */
    tor([[-0.004, 0.0205], [0.000, 0.0212], [0.004, 0.0212], [0.012, 0.0208], [0.016, 0.0226], [0.024, 0.0232], [0.030, 0.0236], [0.040, 0.0270], [0.058, 0.0288], [0.086, 0.0290], [0.112, 0.0300], [0.130, 0.0318], [0.150, 0.0326], [0.158, 0.0326], [0.162, 0.0308], [0.162, 0.0286], [0.148, 0.0276]], kau, x, 0, 0);
    /* göz lastiği, dürbün halkası, mercek yuvası */ tor([[-0.014, 0.0150], [-0.015, 0.0178], [-0.012, 0.0198], [-0.004, 0.0204], [0.004, 0.0206]], koyu, x, 0, 0); tor([[-0.0085, 0.0001], [-0.0088, 0.0100], [-0.0100, 0.0152]], gz, x, 0, 0, 30); tor([[0.1555, 0.0001], [0.1540, 0.0120], [0.1500, 0.0286]], cam, x, 0, 0); tor([[0.1615, 0.0288], [0.1632, 0.0300], [0.1615, 0.0310]], cel, x, 0, 0);
    for (let i = 0; i < 6; i++) tor([[0.0165 + i * 0.0021, 0.0228], [0.0172 + i * 0.0021, 0.0236], [0.0180 + i * 0.0021, 0.0228]], koyu, x, 0, 0, 36); for (let i = 0; i < 7; i++) tor([[0.064 + i * 0.0055, 0.0288], [0.0655 + i * 0.0055, 0.0302], [0.067 + i * 0.0055, 0.0288]], kau, x, 0, 0, 40);
    /* kayış halkası */ const h = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0013, 8, 20), cel); h.position.set(s * (ARA + 0.0245), 0.008, -0.026); h.rotation.set(0.3, 0, 0); G.add(h);
  }
  /* köprü, menteşe, netlik tekeri, ortadaki lazer ölçer */
  k(0.034, 0.024, 0.040, kau, 0, 0.002, -0.056, 0.006); k(0.030, 0.021, 0.024, kau, 0, 0.001, -0.112, 0.005); const m2 = torna([[-0.055, 0.0001], [-0.055, 0.0105], [-0.053, 0.0118], [0.053, 0.0118], [0.055, 0.0105], [0.055, 0.0001]], koyu, 0, 0, 0, 26); m2.rotation.y = PI / 2; m2.position.set(0, 0.004, -0.080); G.add(m2);
  const teker = new THREE.Group(); { const c = torna([[-0.011, 0.0001], [-0.011, 0.0138], [-0.009, 0.0150], [0.009, 0.0150], [0.011, 0.0138], [0.011, 0.0001]], koyu, 0, 0, 0, 34); c.rotation.y = PI / 2; teker.add(c); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, d = pahliKutu(0.0018, 0.0018, 0.0185, cel, Math.cos(a) * 0.0150, Math.sin(a) * 0.0150, 0, 0.0004); d.rotation.z = a; teker.add(d); } } teker.position.set(0, 0.006, -0.024); teker.userData.birlestirme = false; G.add(teker);
  k(0.022, 0.016, 0.050, koyu, 0, -0.018, -0.128, 0.004); const lz = torna([[0.0012, 0.0001], [0.0008, 0.0050], [0, 0.0066], [-0.004, 0.0070]], cam, 0, 0, 0, 24); lz.rotation.y = PI / 2; lz.position.set(0, -0.018, -0.1535); G.add(lz); k(0.013, 0.0045, 0.012, mal(0x8c2f1c, 0.55, 0.05, { tane: 0.12 }), 0.026, 0.0292, -0.062, 0.0016); k(0.012, 0.0036, 0.010, koyu, -0.026, 0.0292, -0.062, 0.0014);
  /* levha */ const t = document.createElement('canvas'); t.width = 256; t.height = 64; const c = t.getContext('2d'); c.fillStyle = '#23271d'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#d9d2a8'; c.font = '700 30px "Saira Condensed","Arial Narrow",Arial'; c.textAlign = 'center'; c.fillText('8-20×50', 128, 30); c.font = '600 19px "Arial Narrow",Arial'; c.fillText('KARTAL GÖZÜ', 128, 54); const dk = new THREE.CanvasTexture(t); dk.colorSpace = THREE.SRGBColorSpace; const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 0.0066), new THREE.MeshStandardMaterial({ map: dk, roughness: 0.6 })); lv.rotation.x = -PI / 2; lv.position.set(0, 0.0148, -0.057); lv.userData.birlestirme = false; G.add(lv);
  grubuBirlestir(G, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } }); G.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; } }); return { grup: G, teker };
}

export class ElDurbunu {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.k = 0; this.g = 0; this.bk = 8; this.zg = 8; this.ac = false; this.gece = false; this.uni = V(); this.kok = new THREE.Group(); this.kok.name = 'el-durbunu'; this.kok.visible = false; cephe.motor.silahSahnesi.add(this.kok); }
  get elde() { return this.c._telsizElde === 'durbun'; }
  /** Gözde: dünya camdan görünüyor. */
  get gozde() { return this.elde && this.k > 0.93; }
  _kur() {
    if (this.m) return; this.m = durbunKur(); this.kok.add(this.m.grup); for (const [t, s] of [['sag', 1], ['sol', -1]]) { const e = this[t] = elYap(t); /* avuç borunun üst yanında, dört parmak üstünden köprüye dolanır, başparmak altta */ e.grup.position.set(s * 0.079, 0.020, -0.045); e.grup.rotation.copy(elYonu([-0.62 * s, 0.45, -0.64], [0.66 * s, 0.74, -0.10])); e.parmaklariAyarla([[0.40, 0.65, 0.45, 0.05], [0.45, 0.70, 0.45, 0], [0.50, 0.72, 0.45, -0.03], [0.56, 0.75, 0.45, -0.08]], [0.70, 0, 0.50, 0.40]); this.kok.add(e.grup); }
    const s = []; for (let i = -10; i <= 10; i++) { const x = 500 + i * 22, u = i % 5 ? 5 : 11; if (i) s.push(`<line x1="${x}" y1="${300 - u}" x2="${x}" y2="${300 + u}"/>`); if (i && i % 5 === 0) s.push(`<text x="${x}" y="328">${Math.abs(i * 2)}</text>`); } for (let i = 1; i <= 6; i++) s.push(`<line x1="${i % 2 ? 494 : 488}" y1="${300 + i * 20}" x2="${i % 2 ? 506 : 512}" y2="${300 + i * 20}"/>`);
    this.ek = el('div', { class: 'el-durbun', 'aria-hidden': 'true' }); this.ek.innerHTML = `<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="edg"><stop offset="0" stop-color="#000"/><stop offset=".90" stop-color="#000"/><stop offset=".965" stop-color="#555"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="edm"><rect x="-900" y="-600" width="2800" height="1800" fill="#fff"/><circle cx="404" cy="300" r="296" fill="url(#edg)"/><circle cx="596" cy="300" r="296" fill="url(#edg)"/><circle cx="404" cy="300" r="262"/><circle cx="596" cy="300" r="262"/><rect x="452" y="42" width="96" height="516"/></mask></defs><rect x="-900" y="-600" width="2800" height="1800" fill="#010202" mask="url(#edm)"/><g class="ed-c"><line x1="270" y1="300" x2="486" y2="300"/><line x1="514" y1="300" x2="730" y2="300"/><line x1="500" y1="314" x2="500" y2="430"/><circle cx="500" cy="300" r="2"/>${s.join('')}</g></svg><div class="ed-ust"><i></i><b></b><i></i></div><div class="ed-hedef"></div><div class="ed-alt"><b></b><span></span></div>`;
    (document.querySelector('#hud') ?? document.body).append(this.ek); this.yz = { yon: this.ek.querySelectorAll('.ed-ust i'), derece: this.ek.querySelector('.ed-ust b'), hedef: this.ek.querySelector('.ed-hedef'), uz: this.ek.querySelector('.ed-alt b'), ek: this.ek.querySelector('.ed-alt span') };
  }
  al() { const c = this.c; if (this.elde) { c._telsizEldeAyarla(false); return; } this._kur(); this.ac = false; this.k = 0; c._telsizEldeAyarla('durbun'); ses.esya?.('tablet'); if (!this._ip) { this._ip = true; c.hud.altyazi('Sağ tık: göze kaldır. Tekerlek: yaklaştır. Sol tık: işaretle. B: gece görüşü', 4600); } }

  /** Silahsız ele girdi. true: girdi burada biter. */
  girdi(g) {
    if (!this.elde) return false; const tut = ayarlar.al('nisanTutma') !== false; if (tut) this.ac = g.fareTusu(2); else if (g.bubasildi.has('Mouse2')) this.ac = !this.ac; if (this.c.oyuncu.kosuyor || this.c.oyuncu.oturma?.uyku) this.ac = false; if (!this.gozde) return false;
    const s = 1 / Math.max(1, this.zg * 0.62); g.fare.dx *= s; g.fare.dy *= s; if (g.fare.tekerlek) { this.bk = kistir(this.bk * (g.fare.tekerlek < 0 ? 1.2 : 1 / 1.2), 4, 20); g.fare.tekerlek = 0; if (this.m) this.m.teker.rotation.z += 0.4; ses.arayuz('gez'); }
    if (g.bubasildi.has('KeyB')) { this.gece = !this.gece; ses.arayuz('sec'); return true; } if (g.bubasildi.has('Mouse0')) { this._isaretle(); return true; } return false;
  }
  _isaretle() { const c = this.c, n = this.h ? this.h.p : this.nokta; if (!n) { c.hud.altyazi('Orada işaretlenecek bir yer yok.', 1500); return; } c.harita.isaretEkle(n.x, n.z); ses.arayuz('satin'); c.hud.altyazi(`${this.h ? this.h.ad + ', ' : ''}${Math.round(this.uz)} metre, ${c.harita._izgaraReferansi(n.x, n.z)}. Haritaya işaretledim.`, 2600); }
  /** Camın ortasındaki canlı, araç ya da uçak. */
  _hedef(p, y, en) {
    const c = this.c, ac = 0.020 * 8 / this.zg + 0.004; let b = null, u = 1e9, n = 0; const bak = (h, ad, r = 0, grup = false) => { A.copy(h).sub(p); const d = A.length(); if (d < 3 || d > en + r + 4) return; const f = A.divideScalar(d).angleTo(y) - r / d; if (f > ac) return; if (grup) n++; if (f < u) { u = f; b = { ad, d, p: h.clone(), grup }; } };
    if (c.online?.acik) { for (const q of c.online.oyuncular.values()) if (q.gorunur && q.k.canli) bak(B.copy(q.konum).setY(q.konum.y + 1.1), { korhartu: 'Korhartu askeri', volkarya: 'Volkarya askeri', kasraq: 'Kasraq askeri' }[q.kimlik.ulke] ?? 'Silahlı sivil', 0.4); } else { for (const d of c.dalgalar.aktifDusmanlar) if (d.canli && d.kok.visible) bak(B.copy(d.konum).setY(d.konum.y + 1.1), 'Düşman', 0.4, true); for (const a of c.birlik?.askerler ?? []) if (a.canli && a.kok.visible) bak(B.copy(a.konum).setY(a.konum.y + 1.1), a.etiketAd ?? 'Askerimiz', 0.3); }
    for (const a of c.filo.liste) if (!a.yok && a.nesne.visible) bak(B.copy(a.p).setY(a.p.y + 1), `${a.volk ? 'Düşman ' : ''}${(a.T.ad ?? 'araç').toLocaleLowerCase('tr-TR')}${a.canli ? '' : ', hurda'}`, 1.8); for (const h of c.maresal?.havaAraclari ?? []) if (h.havada && h.canli) bak(h.p, h.tur ? h.ad : 'Düşman hava aracı', 4); if (b?.grup && n > 1) b.ad = `${n} düşman`; if (b) b.ad = b.ad[0].toLocaleUpperCase('tr-TR') + b.ad.slice(1); return b;
  }

  guncelle(dt, baglam) {
    const e = this.elde; if (!e && this.g <= 0) { if (this.kok.visible) this.kok.visible = false; if (this._acik) this._goster(false); return; } this._kur(); this.g = kistir(this.g + (e ? dt / 0.32 : -dt / 0.2), 0, 1); this.k = kistir(this.k + (e && this.ac ? dt / 0.26 : -dt / 0.20), 0, 1); const g = yum(this.g), k = yum(this.k); this.zg += (this.bk - this.zg) * Math.min(1, dt * 10);
    const goz = this.gozde; if (goz !== !!this._acik) this._goster(goz); const M = this.kok; M.visible = !goz && !this.c.motor.silahGizle && this.g > 0.01; if (!M.visible) return;
    const z = baglam?.zaman ?? 0, hz = Math.min(1, (baglam?.hareketHizi ?? 0) / 4) * (1 - k * 0.7); this.uni.x += (-(baglam?.fareDx ?? 0) * 0.0012 - this.uni.x) * Math.min(1, dt * 8); this.uni.y += (-(baglam?.fareDy ?? 0) * 0.0012 - this.uni.y) * Math.min(1, dt * 8);
    M.position.set(0.012 * (1 - k) + this.uni.x + Math.sin(z * 7.2) * 0.010 * hz, -0.52 + 0.355 * g + 0.158 * k + this.uni.y + Math.sin(z * 1.4) * 0.0022 + Math.abs(Math.cos(z * 7.2)) * 0.010 * hz, -0.33 + 0.245 * k); M.rotation.set(0.46 * (1 - k) - (1 - g) * 0.7, 0.07 * (1 - k), 0.03 * (1 - k)); M.updateMatrixWorld(true); this.sag.kolBagla(A.set(0.34, -0.50 + 0.10 * k, 0.02)); this.sol.kolBagla(A.set(-0.34, -0.50 + 0.10 * k, 0.02));
  }
  /** Karenin sonunda: görüş daralır, uzak açılır, titreme eklenir. */
  sonKare(dt) {
    if (!this._acik) return; const c = this.c, m = c.motor, k = m.kamera, o = c.oyuncu, gc = this.D.zaman.geceOrani ?? 0; this.t = (this.t ?? 0) + dt;
    const nefes = c.girdi.eylem('kos') && (o.dayaniklilik ?? 50) > 4; if (nefes && o.dayaniklilik !== undefined) o.dayaniklilik = Math.max(0, o.dayaniklilik - dt * 12); this.tt = (this.tt ?? 1) + ((nefes ? 0.12 : 1) - (this.tt ?? 1)) * Math.min(1, dt * 4); const tt = this.tt * (o.yatmaOrani > 0.5 ? 0.35 : o.egilmeOrani > 0.5 ? 0.6 : 1) * (1 + Math.min(3, o.yatayHiz ?? 0) * 1.6) * 0.0034; k.rotateY((Math.sin(this.t * 1.27) + Math.sin(this.t * 3.1) * 0.35) * tt); k.rotateX((Math.sin(this.t * 1.71 + 1) + Math.sin(this.t * 4.3) * 0.3) * tt);
    const fov = 2 * Math.atan(Math.tan(ayarlar.al('gorusAlani') * PI / 360) / this.zg) * 180 / PI; k.fov = fov; k.updateProjectionMatrix(); k.updateMatrixWorld(true); GORUS.k = Math.tan(fov * PI / 360) / 0.66; m.pozKat = this.gece ? 1 + 3.4 * gc : 1; const y = k.getWorldDirection(this.y ??= V());
    if ((this._is = (this._is ?? 0) - dt) > 0) return; this._is = 0.10; const r = c.balistik.isin; r.set(k.position, y); r.far = 1600; const h = r.intersectObjects(this.D.isinHedefleri, false)[0]; this.nokta = h ? h.point.clone() : null; const H = this.h = this._hedef(k.position, y, h?.distance ?? 1600); this.uz = H?.d ?? h?.distance ?? 0; const de = ((Math.atan2(y.x, -y.z) * 180 / PI) + 360) % 360, yi = Math.round(de / 45) % 8, eg = Math.asin(kistir(y.y, -1, 1)) * 180 / PI, Z = this.yz, yaz = (n, s) => { if (n.textContent !== s) n.textContent = s; };
    yaz(Z.yon[0], YON[(yi + 7) % 8]); yaz(Z.derece, `${YON[yi]} ${String(Math.round(de) % 360).padStart(3, '0')}°`); yaz(Z.yon[1], YON[(yi + 1) % 8]); yaz(Z.hedef, H ? H.ad : ''); Z.hedef.classList.toggle('dus', !!H && /üşman|Volkarya|Kasraq/.test(H.ad)); yaz(Z.uz, this.uz ? `${Math.round(this.uz)} m` : 'uzak'); yaz(Z.ek, `${this.zg < 9.95 ? this.zg.toFixed(1).replace('.', ',') : Math.round(this.zg)}×   ${eg >= 0 ? '+' : '−'}${Math.abs(eg).toFixed(1).replace('.', ',')}°${this.nokta ? '   ' + c.harita._izgaraReferansi(this.nokta.x, this.nokta.z) : ''}`);
  }
  _goster(ac) {
    this._acik = ac; const c = this.c, m = c.motor, k = m.kamera; this.ek.classList.toggle('acik', ac); document.body.classList.toggle('el-durbunde', ac); if (ac) { ses.esya?.('tablet'); this._uz = !c.pilot.binili && !c.siha.a; if (this._uz) c.pilot._gorus(true); } else { if (this._uz) c.pilot._gorus(false); this._uz = false; GORUS.k = 1; m.pozKat = 1; k.fov = ayarlar.al('gorusAlani'); k.updateProjectionMatrix(); this.ek.classList.remove('gece'); this._gc = false; m.render.domElement.style.filter = ''; }
  }
  /** Gece görüşü perdesi: yeşil fosfor. */
  perde() { const g = !!this._acik && this.gece; if (g === !!this._gc) return; this._gc = g; this.ek?.classList.toggle('gece', g); this.c.motor.render.domElement.style.filter = g ? 'grayscale(1) sepia(1) hue-rotate(62deg) saturate(3.2) brightness(.95) contrast(1.1)' : ''; }
  kapat() { if (this.elde) this.c._telsizEldeAyarla(false); this.g = this.k = 0; if (this._acik) this._goster(false); this.kok.visible = false; }
}
