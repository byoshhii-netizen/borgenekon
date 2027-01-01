/* ============================================================
   Baglanti.js — ÇEVRİMİÇİ HAT

   Sunucuyla tek WebSocket. Metin iletiler olaydır; konum, araç ve
   ses ikilidir. Hat koparsa kendi kendine yeniden bağlanır.
   ============================================================ */
import { OlayYayici } from '../core/Utils.js';
import { ILETI, DURUM_BOY, ARAC_BOY, durumYaz, durumOku, aracYaz, aracOku } from './Veri.mjs';

const ANAHTAR = 'borgenekon.cevrimici.cihaz';
/** Hesap sistemi olmayan (yerel) sunucuda oyuncuyu tanıtan rastgele anahtar. */
function cihaz() { try { let a = localStorage.getItem(ANAHTAR); if (!/^[a-f0-9]{32}$/.test(a ?? '')) { a = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(ANAHTAR, a); } return a; } catch { return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); } }

export async function sunucuDurumu() { try { const c = await fetch('/cevrimici/durum', { cache: 'no-store' }); if (!c.ok || !/json/.test(c.headers.get('content-type') ?? '')) return { acik: false, neden: 'Bu sunucuda çevrimiçi mod kurulu değil.' }; return await c.json(); } catch { return { acik: false, neden: 'Sunucuya ulaşılamadı.' }; } }

/** Hile paneli bu kişide açık mı? Yalnız yönetim panelinden açılır; sunucu yoksa kapalıdır. */
export async function hileSor() { try { const c = await fetch('/cevrimici/hile?c=' + cihaz(), { cache: 'no-store', credentials: 'same-origin' }); return c.ok && /json/.test(c.headers.get('content-type') ?? '') ? (await c.json()).izin === true : false; } catch { return false; } }

export class Baglanti extends OlayYayici {
  constructor() { super(); this.ws = null; this.istenen = false; this.deneme = 0; this.ping = 0; this._db = new ArrayBuffer(1 + DURUM_BOY); this._dv = new DataView(this._db); this._ab = new ArrayBuffer(1 + ARAC_BOY); this._av = new DataView(this._ab); this._pb = new ArrayBuffer(9); this._pv = new DataView(this._pb); this.fark = null; }
  get acik() { return this.ws?.readyState === 1; }
  ac() {
    this.istenen = true; clearTimeout(this._t); const w = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/cevrimici?c=${cihaz()}`); w.binaryType = 'arraybuffer';
    w.onopen = () => { this.deneme = 0; this.fark = null; this.yay('acildi'); clearInterval(this._p); this._p = setInterval(() => this._pingle(), 4000); }; w.onmessage = (e) => { if (this.ws !== w) return; if (typeof e.data === 'string') { let o; try { o = JSON.parse(e.data); } catch { return; } if (o.t === 'at') { this.istenen = false; } this.yay(o.t, o); } else this._ikili(e.data); };
    w.onclose = (e) => { if (this.ws !== w) return; clearInterval(this._p); this.ws = null; this.yay('kapandi', { kod: e.code, yeniden: this.istenen && e.code < 4000 }); if (this.istenen && e.code < 4000) { this.deneme++; this._t = setTimeout(() => { if (this.istenen) this.ac(); }, Math.min(12000, 700 * 1.7 ** Math.min(6, this.deneme))); } }; w.onerror = () => {};
  }
  kapat() { this.istenen = false; clearTimeout(this._t); clearInterval(this._p); const w = this.ws; this.ws = null; w?.close(1000); }
  yolla(t, o = {}) { if (this.acik) this.ws.send(JSON.stringify({ t, ...o })); }
  durum(q) { if (!this.acik || this.ws.bufferedAmount > 40000) return; this._dv.setUint8(0, ILETI.DURUM); durumYaz(this._dv, 1, q); this.ws.send(this._db); }
  arac(id, q) { if (!this.acik || this.ws.bufferedAmount > 40000) return; this._av.setUint8(0, ILETI.ARAC); aracYaz(this._av, 1, id, q); this.ws.send(this._ab); }
  ses(b) { if (this.acik && this.ws.bufferedAmount < 24000) this.ws.send(b); }
  _pingle() { if (!this.acik) return; this._pv.setUint8(0, ILETI.PING); this._pv.setFloat64(1, performance.now(), true); this.ws.send(this._pb); }
  _ikili(b) {
    const v = new DataView(b), t = v.getUint8(0); if (t === ILETI.TOPLU) {
      const z = v.getUint32(1, true), f = performance.now() - z; /* sunucu saati: en hızlı gelen paket esas alınır */ this.fark = this.fark === null ? f : f < this.fark ? f : this.fark + (f - this.fark) * 0.004; for (let o = 5; o + 2 + DURUM_BOY <= b.byteLength; o += 2 + DURUM_BOY) this.durumGeldi?.(v.getUint16(o, true), durumOku(v, o + 2, {}), z);
    } else if (t === ILETI.SES) this.sesGeldi?.(v.getUint16(3, true), v.getUint8(1), v.getUint8(2), new Uint8Array(b, 5)); else if (t === ILETI.ARAC) this.aracGeldi?.(aracOku(v, 1, {})); else if (t === ILETI.PONG) this.ping = performance.now() - v.getFloat64(1, true); else if (t === ILETI.PING) { const c = new Uint8Array(b.slice(0)); c[0] = ILETI.PONG; this.ws?.send(c); }
  }
  /** Sunucunun şu anki saati (konumlar buna göre dizilir). */
  get simdi() { return this.fark === null ? 0 : performance.now() - this.fark; }
}
