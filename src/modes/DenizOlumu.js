/* ============================================================
   DenizOlumu.js — SUYA GİRMEK

   Tufan'dan beri deniz zehirlidir. Suya giren herkes gibi oyuncu
   da birkaç saniyede ölür: su yükselir, ışık yukarıda kalır, kafa
   sesi boğuklaşır, kabarcıklar yüzeye kaçar. Ölüm ekranı normal
   akışla gelir, ama arkasında deniz durur.
   ============================================================ */
import { $, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

export class DenizOlumu {
  constructor(cephe) { this.c = cephe; this.t = -1; this.perde = null; }
  sifirla() { this.t = -1; this.perde?.classList.remove('acik', 'derin'); document.body.classList.remove('denizde'); }
  /** Su yüzeyinin altındaki derinlik; kıyının karasında eksi döner. */
  _derin(p, pay = 0) { const s = this.c.dunya.sehir.bul(p.x, p.z); return !s || s.kiyiUzak(p.x, p.z) > -0.5 ? -1 : -p.y + pay; }
  guncelle(dt) {
    const c = this.c, o = c.oyuncu; if (this.t < 0) {
      if (c.bitti || o.olu || o.dokunulmaz) return; const a = c.filo?.binili ?? null, h = c.pilot?.binili ?? null, u = h ? this._derin(h.p, h.tip === 'heli' ? 0.4 : 1.2) : a ? this._derin(a.p, -0.5) : this._derin(o.konum, -0.12); if (u > 0) this._basla(!!(a || h)); return;
    }
    this.t += dt; if (o.dokunulmaz && !o.olu) { this.sifirla(); return; } if (this.t > 0.35 && !o.olu && !this._vurdu) { this._vurdu = true; o.arac = null; o.zirh = 0; o.hasarAl(1e5, null, 'deniz'); }
    if (!o.olu && this._vurdu && this.t > 14) this.sifirla();
  }
  _basla(aracta) {
    const c = this.c; this.t = 0; this._vurdu = false; if (aracta) { if (c.filo.binili) c.filo.in(true); if (c.pilot.binili) { c.pilot._kaza(c.pilot.binili); c.pilot._parasutBit?.(); } }
    if (!this.perde) { this.tuval = el('canvas', { width: 480, height: 270 }); this.perde = el('div', { class: 'deniz-perde', 'aria-hidden': 'true' }, el('div', { class: 'dz-isik' }), this.tuval, el('div', { class: 'dz-zehir' })); document.body.append(this.perde); this.k = Array.from({ length: 46 }, () => ({ x: Math.random(), y: 1 + Math.random(), r: 1 + Math.random() * 5, h: 0.12 + Math.random() * 0.3, f: Math.random() * 6 })); }
    document.body.classList.add('denizde'); this.perde.classList.remove('derin'); void this.perde.offsetWidth; this.perde.classList.add('acik'); requestAnimationFrame(() => this.perde.classList.add('derin')); /* ölünce oyun durur, su durmaz: kendi saati vardır */ let on = performance.now(), gt = 0; const don = (s) => { if (this.t < 0) return; const dt = Math.min(0.05, (s - on) / 1000); on = s; gt += dt; this._ciz(dt, gt); requestAnimationFrame(don); }; requestAnimationFrame(don); ses.denizeDustu?.();
  }
  _ciz(dt, t) {
    const g = this.tuval.getContext('2d'), W = 480, H = 270; g.clearRect(0, 0, W, H);
    /* yukarıda kalan yüzey: kırılan ışık hüzmeleri */ g.globalCompositeOperation = 'lighter'; g.filter = 'blur(7px)'; const s = Math.max(0, 1 - t / 7); for (let i = 0; i < 9; i++) { const x = W * (0.12 + i * 0.095) + Math.sin(t * 0.7 + i * 1.9) * 16, w = 10 + 9 * Math.sin(t * 1.1 + i * 2.3) ** 2, q = g.createLinearGradient(0, 0, 0, H * 0.85); q.addColorStop(0, `rgba(150,215,190,${0.20 * s})`); q.addColorStop(1, 'rgba(120,200,180,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - w * 0.4, 0); g.lineTo(x + w * 0.4, 0); g.lineTo(x + w * 2 + (x - W / 2) * 0.5, H); g.lineTo(x - w * 2 + (x - W / 2) * 0.5, H); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.filter = 'none'; const c = Math.max(0.12, 1 - t / 6); for (const k of this.k) { k.y -= k.h * dt * Math.max(0.5, 1.4 - t * 0.08); if (k.y < -0.05) { k.y = 1.05 + Math.random() * 0.3; k.x = 0.5 + (Math.random() - 0.5) * (0.3 + t * 0.09); } const x = (k.x + Math.sin(t * 2.2 + k.f) * 0.008) * W, y = k.y * H; g.strokeStyle = `rgba(215,240,232,${0.55 * c})`; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, k.r, 0, 7); g.stroke(); g.fillStyle = `rgba(200,235,225,${0.12 * c})`; g.fill(); g.fillStyle = `rgba(255,255,255,${0.6 * c})`; g.beginPath(); g.arc(x - k.r * 0.35, y - k.r * 0.4, k.r * 0.2, 0, 7); g.fill(); }
  }
}
void $;
