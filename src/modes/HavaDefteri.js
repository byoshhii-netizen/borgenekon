/* ============================================================
   HavaDefteri.js — GÖKTE NE VARSA, NE OLDUYSA

   Uçak, helikopter, insansız, füze, önleyici: kim havalandı, nereye
   gitti, düştü mü, vurdu mu. Saniyede beş kez göğe bakılır; yeni
   gelen ve kaybolan her şey oyun saatiyle deftere yazılır. Radar
   sayfası (ui/RadarSayfa.js) da canlı izlemeyi buradan alır.
   ============================================================ */
import * as THREE from 'three';

const EN_COK = 160, YER = [[-46, 80, 'batarya mevzisi'], [150, 160, 'füze sahası'], [-20, 395, 'havalimanı'], [0, 6, 'sınır hattı'], [0, 40, 'üs bölgesi'], [0, 225, 'Közlüpınar'], [-34, 326, 'yer istasyonu'], [0, -1090, 'Drenova'], [-1240, -1220, 'Rimal'], [-1260, 262, 'Akgöl'], [0, -200, 'ara bölge'], [0, -520, 'ara bölge'], [-700, -400, 'plato'], [-700, 200, 'plato']];
const IHA_AD = { tb2: 'TB2', kizilelma: 'KIZILELMA', muhur: 'MÜHÜR' };

export class HavaDefteri {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = []; this.no = 0; this.V = new Map(); this.t = 0; }
  sifirla() { this.L.length = 0; this.V.clear(); }

  /** En yakın bilinen yerin adı. */
  yerAdi(x, z) {
    let en = 'açık arazi', u = 260; const bak = (a, b, ad, k = 1) => { const m = Math.hypot(a - x, b - z) * k; if (m < u) { u = m; en = ad; } }; for (const [a, b, ad] of YER) bak(a, b, ad); for (const t of this.c.maresal?.u?.tesisler ?? []) if (t.konum && t.ad && Math.hypot(t.konum.x - x, t.konum.z - z) < 45) return t.ad.toLocaleLowerCase('tr-TR').replace(/^./, (h) => h.toLocaleUpperCase('tr-TR')); return en;
  }
  yaz(m, tur = '', ek = {}) { const Z = this.D.zaman; this.L.push({ no: ++this.no, saat: Z?.saatMetni ?? '', gun: this.c.takvim?.gun ?? 1, m, tur, ...ek }); if (this.L.length > EN_COK) this.L.splice(0, this.L.length - EN_COK); this.yeni = true; }
  son(n = 7) { return this.L.slice(-n).reverse(); }

  /** Şu anda havada olan her şey. */
  _tara() {
    const c = this.c, O = [], ek = (o, ad, sinif, biz, p, ozel = {}) => { if (p) O.push({ o, ad, sinif, biz, p, ...ozel }); }, ag = c.online?.acik;
    for (const m of c.fuzeler?.ucan ?? []) if (!m.bitti) ek(m, m.F.ad, m.F.ucus === 'hava' ? 'onleyici' : 'fuze', true, m.p, { yon: m.yon, h: m.h, T: m.T, m }); for (const m of c.dusmanFuze?.ucan ?? []) ek(m, m.kc ? 'Düşman roketi' : 'Düşman füzesi', 'fuze', false, m.p, { yon: m.yon, h: m.h, T: m.T, m }); for (const m of c.dusmanFuze?.dost ?? []) ek(m, 'Dost füzesi', 'fuze', true, m.p, { yon: m.yon, h: m.h, T: m.T, m }); for (const o of c.kalkan?.onlem ?? []) ek(o.n, 'Volkarya önleyicisi', 'onleyici', false, o.p, { yon: o.v, sessiz: true });
    if (ag) { for (const h of c.online.gok.L.values()) if (h.nesne.visible) ek(h, `${h.ad}, ${c.online.oyuncular.get(h.cvUcus)?.ad ?? 'oyuncu'}`, h.k === 'heli' || h.k === 'kuzgun' ? 'heli' : h.k === 'jet' || h.k === 'vj' ? 'ucak' : 'iha', c.online.oyuncular.get(h.cvUcus)?.kimlik.ulke === c.online.sen?.ulke, h.p, { hz: h.hiz }); }
    else for (const a of c.maresal?.havaAraclari ?? []) { if (!a.havada || !a.p) continue; const iha = !!a.tur; ek(a, a.tur ? a.ad : c.maresal.heliler.includes(a) ? 'Kuzgun helikopteri' : 'VJ-31', iha ? 'iha' : c.maresal.heliler.includes(a) ? 'heli' : 'ucak', false, a.p, { hz: a.hizV, grup: a.tur === 'zipkin' ? 'zipkin' : null }); }
    for (const a of Object.values(c.siha?.U ?? {})) if (a.nesne && !['park', 'kayip'].includes(a.durum) && a.p.y - this.D.yukseklik(a.p.x, a.p.z) > 3) ek(a, IHA_AD[a.k] ?? a.T.kisa, 'iha', true, a.p, { hz: a.hz }); for (const m of c.siha?.M ?? []) ek(m, m.Y.ad, 'muhimmat', true, m.p, { yon: m.y, h: m.son });
    const H = c.havaDestegi, h = H?.helikopter; if (h?.visible && !['park', 'bekle', 'yok'].includes(H.helikopterDurum) && h.position.y - this.D.yukseklik(h.position.x, h.position.z) > 4) ek(h, 'KARAKUŞ', 'heli', true, h.position, { nesne: h }); const u = H?.ucus; if (u?.nesne?.visible && u.p.y - (u.m?.y ?? 0) > 6) ek(u, 'F-16', 'ucak', true, u.p, { hz: u.hiz?.isVector3 ? u.hiz : null }); const s = c.sivilHava?.u; if (s?.nesne?.visible && s.p.y - (s.m?.y ?? 0) > 8) ek(s, 'Yolcu uçağı', 'sivil', null, s.p, {});
    return O;
  }
  _canli(k) { const o = k.o; return o.canli !== false && !(o.can <= 0) && !(o.dustu); }

  guncelle(dt) {
    this.dt = (this.dt ?? 0) + dt; if ((this.t -= dt) > 0) return; this.t = 0.2; const g = this.dt; this.dt = 0; const L = this._tara(), Y = new Set(); let zip = 0;
    for (const k of L) {
      Y.add(k.o); let v = this.V.get(k.o); if (!v) { v = { ...k, t: 0, iz: [], hiz: 0, no: ++this.no }; this.V.set(k.o, v); if (!k.sessiz) this._geldi(v, () => zip++); }
      v.p = k.p; v.t += g; if (k.h) v.h = k.h; const s = v.sp; if (s) { const u = Math.hypot(k.p.x - s.x, k.p.y - s.y, k.p.z - s.z) / Math.max(g, 0.05); if (u < 900) v.hiz += (u - v.hiz) * 0.35; } (v.sp ??= new THREE.Vector3()).copy(k.p); if ((v.it = (v.it ?? 0) - g) <= 0) { v.it = 0.6; v.iz.push([k.p.x, k.p.z]); if (v.iz.length > 40) v.iz.shift(); }
    }
    for (const [o, v] of this.V) if (!Y.has(o)) { this.V.delete(o); v.bitti = this.c.zaman; v.sp && (v.p = v.sp.clone()); if (!v.sessiz) this._gitti(v); this.sonBiten = v; }
    if (zip) this.yaz(`${zip} insansızın sürüsü hattı aşıyor`, 'kotu');
  }
  _geldi(v, zip) {
    const yer = v.h ? this.yerAdi(v.h.x, v.h.z) : '', son = this._sonAt; if (v.sinif === 'fuze') { /* salvo tek satır */ if (son && son.ad === v.ad && son.biz === v.biz && this.c.zaman - son.z < 6) { son.n++; son.s.m = v.biz ? `${son.n} ${v.ad} ateşlendi, hedef ${son.yer}` : `${son.n} ${v.ad.toLocaleLowerCase('tr-TR')} yolda, hedef ${son.yer}`; son.z = this.c.zaman; this.yeni = true; return; } this.yaz(v.biz ? `${v.ad} ateşlendi, hedef ${yer}` : `${v.ad} kalktı, hedef ${yer}`, v.biz ? 'iyi' : 'kotu', { sinif: 'fuze' }); this._sonAt = { ad: v.ad, biz: v.biz, z: this.c.zaman, n: 1, s: this.L.at(-1), yer }; return; }
    if (v.sinif === 'muhimmat') { this.yaz(`${v.ad} bırakıldı`, 'iyi'); return; } if (v.sinif === 'onleyici') { this.yaz(`${v.ad} önlemeye kalktı`, v.biz ? 'iyi' : 'kotu'); return; } if (v.grup === 'zipkin') { zip(); return; } this.yaz(v.biz === null ? `${v.ad} havalandı` : v.biz ? `${v.ad} havalandı` : `${v.ad} radarda, ${this.yerAdi(v.p.x, v.p.z)} üstünde`, v.biz === null ? '' : v.biz ? 'iyi' : 'kotu');
  }
  _gitti(v) {
    const m = v.m, p = v.p, yer = this.yerAdi(p.x, p.z); if (v.sinif === 'fuze' || v.sinif === 'muhimmat') { const vardi = !m || !Number.isFinite(v.T) ? true : m.t >= v.T - 0.25; if (vardi) this.yaz(`${v.ad} yere vurdu: ${v.h ? this.yerAdi(v.h.x, v.h.z) : yer}`, v.biz ? 'iyi' : 'kotu', { x: p.x, z: p.z }); else this.yaz(v.biz ? `${v.ad} havada vuruldu, ${yer} üstünde` : `${v.ad} düşürüldü, ${yer} üstünde`, v.biz ? 'kotu' : 'iyi', { x: p.x, z: p.z }); return; }
    if (v.sinif === 'onleyici') { const a = m?.ucak; this.yaz(a && !(a.canli && a.havada) ? `${v.ad} hedefini vurdu` : `${v.ad} ıskaladı`, a && !(a.canli && a.havada) ? 'iyi' : ''); return; } if (v.grup === 'zipkin') return; if (!this._canli(v)) this.yaz(`${v.ad} düştü, ${yer}`, v.biz ? 'kotu' : 'iyi', { x: p.x, z: p.z }); else this.yaz(v.biz === false ? `${v.ad} sahadan çıktı` : `${v.ad} indi`, '');
  }
  /** İzlenebilecekler: füzeler önde. */
  get gokte() { const S = { fuze: 0, muhimmat: 0, onleyici: 1, ucak: 2, heli: 3, iha: 4, sivil: 5 }; return [...this.V.values()].sort((a, b) => S[a.sinif] - S[b.sinif] || b.no - a.no); }
  kayit() { return this.L.slice(-90); }
  durumuYukle(k) { this.sifirla(); if (Array.isArray(k)) { this.L = k.filter((q) => q && typeof q.m === 'string'); this.no = Math.max(0, ...this.L.map((q) => q.no || 0)); } }
}
