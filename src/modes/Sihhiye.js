/* ============================================================
   Sihhiye.js — TELSİZLE SIHHİYE ÇAĞIRMAK (Ş)

   Helikopter ve uçak gibi: Ş'ye basılır, telsizle istenir. Bir
   sıhhiyeci koşarak gelir.
     sen yaralıysan      önce sana gelir, diz çöker, sarar; sonra
                         yakındaki yaralılara geçer
     sen sağlamsan       yerdeki yaralı askere ya da kasabalıya gider
     yaralı kimse yoksa  gelmez, merkez söyler
   Hastane yakınsa oradan, uzaktaysa en yakın noktadan, senin
   görmediğin bir yerden çıkar. İşi bitince döner. Vurulabilir.
   ============================================================ */
import * as THREE from 'three';
import { Asker, askerKimligiUret, GOREV } from '../entities/Friendly.js';
import { yurumeZemini } from '../entities/Yuruyus.js';
import { parca } from '../entities/FuzeModel.js';
import { atlasCiz } from '../world/YapiMalzeme.js';
import { ses } from '../core/Audio.js';
import { kistir, rastgeleSec } from '../core/Utils.js';

const BEKLEME = 40, KOSU = 5.7, YARALI_SAYILIR = 0.95, SARMA = { sen: 3.4, yarali: 4.2 }, UZAK = 160;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), yatay = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), A = V(), B = V();

/** Sıhhiye çantası: haki bez, kapağında ay işareti. Kalıbı bir kez kurulur. */
let CANTA = null;
function canta() {
  if (!CANTA) {
    const uv = atlasCiz('kizilay', 160, 160, (c, w) => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, w); c.fillStyle = '#c0211c'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.36, 0, 7); c.fill(); c.fillStyle = '#f4f2ea'; c.beginPath(); c.arc(w * 0.61, w / 2, w * 0.29, 0, 7); c.fill(); });
    CANTA = parca((K) => { K.kutu(0.34, 0.24, 0.15, 0, 0.12, 0, 'kumas', 0x5b6146); K.kutu(0.355, 0.09, 0.165, 0, 0.215, 0, 'kumas', 0x4c5239); for (const s of [-1, 1]) K.kutu(0.03, 0.2, 0.012, s * 0.1, 0.12, 0.08, 'kumas', 0x2f3324); K.yaprak(0.12, 0.12, 0, 0.13, 0.0835, 'atlas', 0xffffff, { uv }); K.boru([[-0.15, 0.24, 0], [-0.08, 0.31, 0], [0.08, 0.31, 0], [0.15, 0.24, 0]], 0.011, 'kumas', 0x2f3324, { s: 6, n: 10 }); }, { ad: 'sihhiye-cantasi' });
  }
  return CANTA.clone(true);
}

export class Sihhiye {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.s = null; this.sogu = 0; }
  sifirla() { this._bitir(); this.sogu = 0; }
  /** Vurulabilir, haritada görünür: yalnız ayaktayken. */
  get asker() { return this.s?.canli ? this.s : null; }

  /* ---------------- çağrı ---------------- */
  get senYarali() { const o = this.c.oyuncu; return !o.olu && o.can < o.enFazlaCan * YARALI_SAYILIR; }
  _yaralilar() {
    const c = this.c, L = []; if (c.serbestMod) return L;
    for (const a of c.birlik?.askerler ?? []) if (a.durumKodu === 'yarali') L.push(a);
    for (const s of c.halk?.yaralilar ?? []) L.push(s); return L;
  }
  _enYakin(p, r = Infinity) { let en = null, u = r; for (const y of this._yaralilar()) { if (y._sihhiyeAtla > this.c.zaman) continue; const d = yatay(y.konum, p); if (d < u) { u = d; en = y; } } return en; }
  /** Gelmeyecekse nedeni, gelecekse null. */
  engel() {
    const o = this.c.oyuncu; if (this.s) return this.s.canli ? 'Sıhhiye zaten yolda komutanım.' : 'Sıhhiyecimiz vuruldu, yenisini hazırlıyoruz.';
    const y = this.senYarali ? null : this._enYakin(o.konum); if (!this.senYarali && !y) return 'Yaralı yok komutanım. Sıhhiyeyi boşuna çıkarmıyoruz.';
    if (this.sogu > 0) return `Sıhhiye yeni döndü, ${Math.ceil(this.sogu)} saniyeye hazır.`;
    if (this.c.nukleer?.serpinti?.tehlikeli((y ?? o).konum, 0.12)) return 'Orada serpinti var, sıhhiyeyi gönderemeyiz.';
    return null;
  }
  /** Telsiz konuşması bitince çağrılır. */
  gonder() {
    const o = this.c.oyuncu, e = this.engel(); if (e) { this._merkez(e); return false; }
    this.sana = this.senYarali; this.y = this.sana ? null : this._enYakin(o.konum); const h = this.sana ? o.konum : this.y.konum, cik = this._cikis(h);
    const s = this.s = new Asker('sihhiyeci', this.D, { kimlik: askerKimligiUret({ rutbeAnahtari: 'er' }) }); s.ad = 'SIH. ' + s.kimlik.ad + ' ' + s.kimlik.soyad; s._etiketDurumu = null; s.gorev = GOREV.SIHHIYE; s.durumKodu = 'gorevde'; s.dogur(cik.clone()); s.dostIsareti.visible = false;
    this.canta = canta(); s.kok.add(this.canta); this._cantaYeri(false);
    this.ev = cik.clone(); this.asama = 'gidis'; this.t = this.sure = this.bekle = 0; this.rota = null; this.rt = 0; this.yon = Math.atan2(h.x - cik.x, h.z - cik.z); this.sarilan = 0; this.dus = 0; if (this.y) this.y._saran = s;
    this._de(this.sana ? 'Dayanın komutanım, geliyorum!' : 'Yaralıya gidiyorum komutanım.'); return true;
  }
  _merkez(m) { ses.arayuz('hata'); this.c.hud.altyazi('MERKEZ: ' + m, 3000); }
  _de(m, sn = 2400) { this.c.hud.altyazi(`${this.s?.ad ?? 'SIHHİYE'}: ${m}`, sn); }

  /** Hastane yakınsa kapısı; değilse 40-55 metre ötede, oyuncunun görmediği, yolu açık bir yer. */
  _cikis(h) {
    const c = this.c, H = c.birlik?.hastaneKapisi?.(), o = c.oyuncu; if (H && yatay(H, h) < 75) return H.clone();
    const a0 = H ? Math.atan2(H.x - h.x, H.z - h.z) : 0, bak = A.copy(o.ileriVektor).setY(0).normalize(); let yedek = null;
    for (const r of [44, 55, 34]) for (const d of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) {
      const p = this.D.yolAgi.acikYer(h.x + Math.sin(a0 + d) * r, h.z + Math.cos(a0 + d) * r, 8, true, V()); if (!p || yatay(p, o.konum) < 24) continue;
      if (c.dalgalar.aktifDusmanlar.some((q) => q.canli && yatay(q.konum, p) < 22)) continue; if (this.D.yolAgi.bul(p, h, { pay: 30 }) === null) { yedek ??= p; continue; }
      B.set(p.x - o.konum.x, 0, p.z - o.konum.z).normalize(); if (B.dot(bak) > 0.35 && this.D.gorusAcikMi(o.motor.kamera.position, V(p.x, p.y + 1.4, p.z))) { yedek ??= p; continue; } return p;
    }
    return yedek ?? H?.clone() ?? o.konum.clone();
  }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    const c = this.c, hud = c.hud; if (!this.s) { this.sogu = Math.max(0, this.sogu - dt); hud.sihhiyeGoster?.(1 - this.sogu / BEKLEME, ''); return; }
    const s = this.s, o = c.oyuncu, bag = this._bag ??= {}; bag.oyuncu = o; bag.kamera = c.motor.kamera; bag.zaman = c.zaman; bag.dusmanlar = c.dalgalar.aktifDusmanlar; bag.halk = c.halk;
    if (!s.canli) { /* vuruldu */ if (!this.dus) { this._birak(); this.canta.visible = false; c.hud.altyazi('MERKEZ: Sıhhiyecimiz vuruldu!', 3000); } this.dus += dt; s.guncelle(dt, bag); hud.sihhiyeGoster?.(0, 'Sıhhiye vuruldu'); if (this.dus > 16) this._bitir(); return; }
    this.sure += dt; let hiz = 0;
    if (this.asama === 'donus') { const u = yatay(s.konum, this.ev); hiz = u > 1 ? this._yuru(dt, this.ev, 0.6) : 0; if (u < 1.6 || this.sure > 60 || (this.sure > 3 && yatay(s.konum, o.konum) > 42)) { this._bitir(); return; } }
    else {
      const h = this._hedef(); if (!h) { this._sonraki(); if (!this.s) return; }
      else {
        const u = yatay(s.konum, h), menzil = this.sana ? 1.7 : 1.25, dy = Math.abs(s.konum.y - h.y), aracta = this.sana && (c.filo.binili || c.pilot.binili);
        if (this.asama === 'gidis') {
          if (u < menzil && dy < 1.7 && !aracta) { this.asama = 'tedavi'; this.t = 0; this.ilk = o.can; this._cantaYeri(true); if (this.sana) this._de(rastgeleSec(['Geldim komutanım. Kıpırdamayın, sarıyorum.', 'Durun komutanım, kanamayı keseyim.']), 2600); else this._de('Tamam aslanım, geldim. Dayan.', 2200); }
          else {
            hiz = u > (aracta ? 3.4 : menzil * 0.8) || dy > 1.7 ? this._yuru(dt, h, aracta ? 3.4 : menzil * 0.8) : 0;
            /* yol yok ya da araçtasın: dibinde bekler, sonra vazgeçer */ if (!hiz) { if ((this.bekle += dt) > 1 && !this._dedi) { this._dedi = true; if (this.sana) this._de(aracta ? 'Araçtan inin komutanım, sizi sarayım.' : 'Size ulaşamıyorum komutanım, yanıma gelin.', 3200); } } else this.bekle = Math.max(0, this.bekle - dt * 0.3);
            if (this.bekle > 24 || this.sure > 100) this._gec();
          }
        } else this._sar(dt, u, menzil);
      }
    }
    if (!this.s) return; const sariyor = this.asama === 'tedavi'; s.comelHedef = sariyor ? 1 : 0; s.konum.y = yurumeZemini(s, s.konum.x, s.konum.y, s.konum.z); s.kok.position.copy(s.konum); s.yaw = this.yon; s.kok.rotation.set(0, s.yaw, 0); s.hiz.set(Math.sin(this.yon) * hiz, 0, Math.cos(this.yon) * hiz); s.durum = hiz > 0.3 ? 'yaklasiyor' : 'bekliyor'; s._bakisYaw = s.yaw; s._animasyon(dt, c.zaman ?? 0);
    if (sariyor && s.kollar) { const f = this.t * 5.2; for (const [k, y] of [['sag', 1], ['sol', -1]]) { s.kollar[k].omuz.rotation.set(-0.95 + Math.sin(f + (y > 0 ? 0 : 2)) * 0.14, 0, -y * (0.10 + Math.sin(f * 0.7 + y) * 0.10)); s.kollar[k].dirsek.rotation.x = -0.75 + Math.cos(f + y) * 0.18; } }
    s._etiketGorunurluk(bag); hud.sihhiyeGoster?.(1, sariyor ? 'Tedavi ediyor' : this.asama === 'donus' ? 'Sıhhiye dönüyor' : `Sıhhiye yolda, ${Math.max(1, Math.round(yatay(s.konum, this._hedef() ?? s.konum)))} m`);
  }

  _hedef() { if (this.sana) return this.c.oyuncu.olu ? null : this.c.oyuncu.konum; return this.y?.durumKodu === 'yarali' ? this.y.konum : null; }
  _sar(dt, u, menzil) {
    const c = this.c, o = c.oyuncu, h = this._hedef(); if (u > 0.2) this._don(dt, Math.atan2(h.x - this.s.konum.x, h.z - this.s.konum.z));
    if (this.sana) {
      if (u > menzil + 1.1) { this.asama = 'gidis'; this._cantaYeri(false); c.hud.ilerlemeGizle(); this.rota = null; return; }
      this.t += dt; const k = kistir(this.t / SARMA.sen, 0, 1); o.can = Math.max(o.can, Math.min(o.enFazlaCan, this.ilk + (o.enFazlaCan - this.ilk) * k)); c.hud.ilerlemeGoster('TEDAVİ EDİLİYORSUN', k);
      if (k >= 1) { o.can = o.enFazlaCan; o.sakinlikVer(0.6); c.hud.ilerlemeGizle(); this.sana = false; this.sarilan++; this._de(rastgeleSec(['Tamamdır komutanım, turp gibisiniz.', 'Sardım komutanım. Ağrı kesici de yaptım, eliniz titremez.']), 2600); this._sonraki(); }
      return;
    }
    this.t += dt; if (this.t < SARMA.yarali) return; const y = this.y; y._saran = null; this.y = null; this.sarilan++;
    if (y.durumSivil) { y._siv = undefined; y.iyiles(null); } else { y._ilkYardim = 0; y.gorevaDon(); y.can = y.enFazlaCan * 0.7; y.yaraliDonus = true; y.gorev = y.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET; if (y.taktik) y.taktik._cekildi = false; }
    this._sonraki();
  }
  /** Sıradaki yaralı; yoksa geri döner. */
  _sonraki() {
    this._birak(); this._cantaYeri(false); this.t = this.sure = this.bekle = 0; this._dedi = false; this.rota = null; const y = this._enYakin(this.s.konum, UZAK);
    if (y) { this.y = y; y._saran = this.s; this.asama = 'gidis'; if (this.sarilan) this._de('Bir yaralımız daha var, ona geçiyorum.', 2200); } else { this.asama = 'donus'; }
  }
  /** Ulaşamadığını bırakır. */
  _gec() { if (this.y) this.y._sihhiyeAtla = this.c.zaman + 90; this.sana = false; this._sonraki(); }
  _birak() { if (this.y?._saran === this.s) this.y._saran = null; this.y = null; if (this.asama === 'tedavi') this.c.hud.ilerlemeGizle(); }
  _bitir() { if (!this.s) return; this._birak(); this.s.kok.remove(this.canta); this.s.yikim(); this.s = null; this.canta = null; this.sana = false; this.asama = null; this.sogu = BEKLEME; }
  /** Çanta yürürken belde, sararken yerde açık durur. */
  _cantaYeri(yerde) { const n = this.canta; if (!n) return; if (yerde) { n.position.set(0.48, 0.0, 0.42); n.rotation.set(0, -0.5, 0); } else { n.position.set(-0.27, 0.80, -0.04); n.rotation.set(0, -Math.PI / 2, 0); } }

  /* ---------------- yürüyüş ---------------- */
  _don(dt, y) { const f = ((y - this.yon + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yon += f * Math.min(1, dt * 7); }
  /** Rota boyunca bir adım. @returns {number} o anki hız; ulaşılmıyorsa 0 */
  _yuru(dt, h, dur) {
    const s = this.s, k = s.konum, u = yatay(k, h);
    if ((this.rt -= dt) <= 0 && (!this.rota || yatay(this.rh, h) > 2.2)) {
      let r = u < 3 && this.D.yolAgi.duzMu(k.x, k.z, h.x, h.z) ? [h.clone()] : this.D.yolBul(k, h, { pay: 34 });
      if (r === null) { const q = this.D.yolAgi.acikYer(h.x, h.z, 16, true, V()); r = q && yatay(q, k) > 1.2 ? this.D.yolBul(k, q, { pay: 40 }) : []; this.dar = true; } else if (r) this.dar = false;
      if (r !== undefined) { this.rota = r ?? []; this.no = 0; (this.rh ??= V()).copy(h); this.rt = 0.8; } else this.rt = 0.1;
    }
    if (!this.rota) return 0; while (this.no < this.rota.length && yatay(k, this.rota[this.no]) < (this.no === this.rota.length - 1 ? 0.35 : 0.9)) this.no++;
    const ara = this.rota[this.no] ?? (this.dar || u < dur ? null : h); if (!ara) return 0; const dx = ara.x - k.x, dz = ara.z - k.z, m = Math.hypot(dx, dz) || 1, hiz = Math.min(KOSU, 2.2 + u * 1.2), a = Math.min(m, hiz * dt);
    k.x += dx / m * a; k.z += dz / m * a; this._don(dt, Math.atan2(dx, dz)); return hiz;
  }
}
