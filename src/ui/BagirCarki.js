/* ============================================================
   BagirCarki.js — TAB: YAKINDAKİLERE BAĞIR

   Tab basılı tutulunca nişanın çevresinde emir halkası açılır.
   Fareyi emre doğru it, Tab'ı bırak: 160 metre içindekiler duyar.
   Yer isteyen emirlerde harita açılır, yeri oradan gösterirsin;
   Tab basılıyken sol tık ise baktığın yeri seçer, harita açılmaz.
   Oyun durmaz; yürümek serbesttir, bakış o an kilitlenir ki
   gösterilen yer kaymasın. Tekerlek düzeni, rakamlar mangayı değiştirir.
   ============================================================ */

import * as THREE from 'three';
import { $, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { MOBIL } from '../core/Donanim.js';
import { ORDU_EMIRLERI, DUZENLER, MANGALAR, mangaNolari, SES_MENZILI, duzenYerleri } from '../entities/Ordu.js';
import { duzenSimgesi } from './Radio.js';
import { adSor } from './AdSor.js';

const N = ORDU_EMIRLERI.length, DILIM = Math.PI * 2 / N;

/** Yere düşen önizleme: halka, yön oku ve askerlerin duracağı yerler. */
class YerIsareti {
  constructor(sahne, dunya) {
    this.D = dunya; const k = this.kok = new THREE.Group(); k.visible = false; k.name = 'emir-isareti'; const m = this.mal = new THREE.MeshBasicMaterial({ color: 0x8fc27a, transparent: true, opacity: 0.85, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.nokta = new THREE.InstancedMesh(new THREE.RingGeometry(0.2, 0.34, 20).rotateX(-Math.PI / 2), m, 48); this.nokta.frustumCulled = false; const s = new THREE.Shape(); s.moveTo(0, 1.5); s.lineTo(0.62, 0.5); s.lineTo(0.2, 0.62); s.lineTo(0.2, -0.5); s.lineTo(-0.2, -0.5); s.lineTo(-0.2, 0.62); s.lineTo(-0.62, 0.5);
    this.ok = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), m); this.alan = new THREE.Mesh(new THREE.RingGeometry(8.2, 8.5, 72).rotateX(-Math.PI / 2), m); k.add(this.nokta, this.ok, this.alan); sahne.add(k); this.kalan = 0; this.M = new THREE.Matrix4();
  }
  goster(p, yaw, gruplar, duzen, aralik, renk, alan) {
    const D = this.D, z = (x, y) => D.zemin(x, p.y + 1.2, y) + 0.07; this.kok.visible = true; this.mal.color.set(renk); this.mal.opacity = 0.85; this.ok.position.set(p.x, z(p.x, p.z) + 0.02, p.z); this.ok.rotation.y = yaw; this.ok.visible = !alan; this.alan.visible = !!alan; this.alan.position.set(p.x, z(p.x, p.z) + 0.25, p.z); let i = 0; const S = Math.sin(yaw), C = Math.cos(yaw);
    if (!alan) for (const [G, c] of gruplar) for (const [a, b] of duzenYerleri(duzen, G.length, aralik)) { if (i >= 48) break; const x = p.x + C * (a + c.yan) - S * (b + c.ileri), q = p.z - S * (a + c.yan) - C * (b + c.ileri); this.nokta.setMatrixAt(i++, this.M.makeTranslation(x, z(x, q), q)); } this.nokta.count = i; this.nokta.instanceMatrix.needsUpdate = true;
  }
  birak(s = 3.2) { this.kalan = s; }
  gizle() { this.kok.visible = false; this.kalan = 0; }
  guncelle(dt) { if (this.kalan > 0) { this.kalan -= dt; this.mal.opacity = 0.85 * Math.min(1, this.kalan); if (this.kalan <= 0) this.kok.visible = false; } }
}

export class BagirCarki {
  constructor(ordu, sahne) {
    this.ordu = ordu; this.c = ordu.c; this.kok = $('#bagir-carki'); this.acik = false; this.isaret = new YerIsareti(sahne, ordu.D); this.v = new THREE.Vector2(); this.halka = el('div', { class: 'bg-halka' }); this.orta = el('div', { class: 'bg-orta' }); this.alt = el('div', { class: 'bg-alt' }); this.kok.replaceChildren(this.halka, this.orta, this.alt);
    this.ogeler = ORDU_EMIRLERI.map((e, i) => { const a = i * DILIM, o = el('div', { class: 'bg-oge', stil: { '--er': e.renk, '--x': Math.sin(a), '--y': -Math.cos(a) } }, [el('b', { metin: e.ad })]); this.halka.append(o); return o; });
  }
  ac() { this.acik = true; this.v.set(0, 0); this.sec = -1; const n = this.c._bakilanNokta(220); this.nokta = new THREE.Vector3(n.x, 0, n.z); this.nokta.y = this.c.dunya.zemin(n.x, this.c.oyuncu.konum.y + 1, n.z); this.yaw = this.c.oyuncu.bakis.yaw; this.kok.classList.add('acik'); this._s = 0; this._son = null; ses.arayuz('gez'); }
  kapat(uygula, bakarak = false) {
    if (!this.acik) return; this.bakarak = bakarak; this.acik = false; this.kok.classList.remove('acik'); const e = ORDU_EMIRLERI[this.sec]; if (!uygula || !e) { this.isaret.gizle(); return; } const O = this.ordu, L = O.yakindakiler(), c = this.c;
    c.hud.altyazi('SEN: ' + e.soz, 2200); ses.bagir?.(); if (!L.length) { this.isaret.gizle(); c.hud.bildirim('SESİNİ DUYAN YOK', 'Uzaktaki birliğe telsizle ulaş: 6, sonra sol tık', 'uyari'); return; }
    if (e.k === 'sinav') { this.isaret.gizle(); const say = (n) => { O._sayan = L.reduce((a, b) => (b.konum.distanceToSquared(c.oyuncu.konum) < a.konum.distanceToSquared(c.oyuncu.konum) ? b : a)); O.emir(L, 'sinav', { sayi: n }); c.hud.altyazi(`SEN: ${n} şınav! Say!`, 2200); setTimeout(() => O.cevap(L, 'sinav'), 650); c.telsiz.yaz(`Bağırarak: ${n} şınav, ${L.length} asker.`); }; c.hizliSecim.ac({ baslik: `${L.length} asker kaç şınav çeksin?`, secenekler: [...[10, 20, 50, 100, 300].map((n) => ({ ad: `${n} şınav`, is: () => say(n) })), { ad: 'Kendim yazayım', is: async () => { const m = await adSor(c, { baslik: 'Kaç şınav?', ornek: '40', enCok: 4 }); if (c.aktif && !c.bitti) c.girdi.kilitle(); const n = Math.round(Number(String(m ?? '').replace(/\D/g, ''))); if (n > 0) say(n); } }] }); return; }
    if (e.isaret && !this.bakarak) { this.isaret.gizle(); c.telsizYer(L, e.k); return; }
    O.topluEmir(L, e.k, { nokta: e.isaret ? this.nokta.clone() : null, yon: this.yaw, ayri: L.length > 7 }); setTimeout(() => O.cevap(L, e.k), 650); if (e.isaret) this.isaret.birak(); else this.isaret.gizle(); c.telsiz.yaz(`Bağırarak: ${e.ad.toLocaleLowerCase('tr-TR')}, ${L.length} asker.`);
  }
  /** Tab basılıyken her karede. */
  isle(dt, g) {
    const O = this.ordu; this.v.x += g.fare.dx; this.v.y += g.fare.dy; g.fare.dx = g.fare.dy = 0; const u = this.v.length(); if (u > 130) this.v.multiplyScalar(130 / u); const once = this.sec; this.sec = u < 34 ? -1 : (Math.round(Math.atan2(this.v.x, -this.v.y) / DILIM) + N) % N; if (once !== this.sec && this.sec >= 0) ses.arayuz('gez');
    if (g.fare.tekerlek) { const i = DUZENLER.findIndex((d) => d.k === O.duzen); O.duzen = DUZENLER[(i + (g.fare.tekerlek > 0 ? 1 : DUZENLER.length - 1)) % DUZENLER.length].k; ses.arayuz('gez'); this._s = 0; }
    MANGALAR.forEach((m, k) => { const i = m.no; if (g.bubasildi.has('Digit' + (k + 1))) { O.secili.has(i) && O.secili.size > 1 ? O.secili.delete(i) : O.secili.add(i); O.yalniz = false; ses.arayuz('gez'); this._s = 0; } }); if (g.bubasildi.has('Digit9') && O.kisiler.size) { O.yalniz = !O.yalniz; ses.arayuz('gez'); this._s = 0; } if (g.bubasildi.has('Digit0')) { O.yalniz = false; mangaNolari().forEach((i) => O.secili.add(i)); this._s = 0; }
    if (once !== this.sec) this._s = 0; if ((this._s -= dt) > 0) return; this._s = 0.25; this._ciz();
  }
  _ciz() {
    const O = this.ordu, L = O.yakindakiler(), e = ORDU_EMIRLERI[this.sec], d = DUZENLER.find((x) => x.k === O.duzen), o = this.c.oyuncu.konum, m = Math.round(Math.hypot(this.nokta.x - o.x, this.nokta.z - o.z)); this.ogeler.forEach((x, i) => x.classList.toggle('aktif', i === this.sec));
    this.orta.replaceChildren(...[el('b', { metin: e ? e.ad : 'Emrini seç' }), el('p', { metin: e ? e.not : MOBIL ? 'Parmağını emre doğru kaydır, sonra düğmeye yine bas' : 'Fareyi emre doğru it, Tab tuşunu bırak' }), e?.isaret && L.length && !MOBIL ? el('p', { class: 'bg-ipucu', metin: 'Bırak: haritadan göster. Sol tık: baktığın yer' }) : null, el('span', { class: L.length ? '' : 'yok', metin: L.length ? `${L.length} asker duyuyor` + (e?.isaret ? `, hedef ${m} m` : '') : `${SES_MENZILI} m içinde asker yok, telsizi kullan` })].filter(Boolean));
    this.alt.replaceChildren(el('div', { class: 'bg-duzen' }, [duzenSimgesi(d.k, 7, 40), el('b', { metin: d.ad }), el('small', { metin: 'Tekerlek: düzen' })]), el('div', { class: 'bg-manga' }, [...MANGALAR.map((q, k) => el('span', { class: O.secili.has(q.no) && !(O.yalniz && O.kisiler.size) ? 'aktif' : '', stil: { '--mr': q.renk } }, [el('kbd', { metin: String(k + 1) }), q.ad])), O.kisiler.size ? el('span', { class: O.yalniz ? 'aktif' : '', stil: { '--mr': '#fff' } }, [el('kbd', { metin: '9' }), `Seçtiklerim (${O.kisiler.size})`]) : null]));
    if (e?.isaret && L.length) this.isaret.goster(this.nokta, this.yaw, O.dagilim(L, this.yaw, L.length > 7), O.duzen, O.aralik, e.renk, e.k === 'ates'); else this.isaret.gizle();
  }
}
