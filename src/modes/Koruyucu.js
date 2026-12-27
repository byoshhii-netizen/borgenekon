/* ============================================================
   Koruyucu.js — RADYASYON GİYSİSİ VE GAZ MASKESİ

   İki ayrı parça: giysi (tulum, lastik eldiven) ve maske.
     yok     hiç alınmadı
     cantada yanında duruyor
     ustte   giyili / takılı
   Bütün sığınaklardaki askıdan ve ikmal marketinden alınır.
   Giysi elleri ve kolları değiştirir (weapons/El.js). Maske
   takılınca dünya vizörden görülür (ui/MaskeCami.js), nefes
   maskenin içinden duyulur. M ile her yerde takılıp çıkarılır.

   Koruma: maske + giysi serpintinin yüzde 94'ünü tutar; yalnız
   maske 65'ini, yalnız giysi 40'ını. Filtre radyasyonda dolar,
   yedeği varsa kendiliğinden değişir.
   ============================================================ */
import { el, kistir, $ } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { elGiysisi } from '../weapons/El.js';
import { MaskeCami } from '../ui/MaskeCami.js';

export const FILTRE_OMRU = 900;      // tam dozda saniye

export class Koruyucu {
  constructor(cephe) { this.c = cephe; this.cam = new MaskeCami(); this.perde = el('div', { id: 'giysi-perde' }); document.body.append(this.perde); this.yazi = $('#maske-kisayol'); this.is = null; this.nefesS = 0; this.sifirla(); }
  sifirla() { this.giysi = 'yok'; this.maske = 'yok'; this.filtre = 1; this.yedek = 0; this.is = null; this._uygula(true); }

  get giyili() { return this.giysi === 'ustte'; }
  get takili() { return this.maske === 'ustte'; }
  /** Serpintinin ne kadarı içeri geçer: 1 korumasız. */
  get gecen() { const m = this.takili && this.filtre > 0; return m && this.giyili ? 0.06 : m ? 0.35 : this.giyili ? 0.6 : 1; }

  /* ---------------- görünüm ---------------- */
  _uygula(hemen = false) { elGiysisi(this.giyili); this.cam.ayarla(this.takili, hemen); ses.maske?.(this.takili); this._yaz(); }
  _yaz() {
    const y = this.yazi; if (!y) return; y.style.display = this.maske === 'yok' ? 'none' : ''; const f = Math.ceil(this.filtre * 100), m = `${this.takili ? 'MASKE' : 'MASKE TAK'}|${f}|${this.yedek}`; if (m === this._son) return; this._son = m;
    y.classList.toggle('aktif', this.takili); y.classList.toggle('az', this.filtre < 0.2); y.replaceChildren(el('kbd', { metin: 'M' }), this.takili ? ` FİLTRE %${f}${this.yedek ? ` +${this.yedek}` : ''}` : ' MASKE TAK');
  }

  /* ---------------- giyinme ---------------- */
  /** Kısa bir iş: t saniye sürer, `an` anında f çalışır. */
  _basla(sure, an, f, ek = {}) { if (this.is) return false; this.is = { t: 0, sure, an, f, ...ek }; return true; }
  _hazir() { const c = this.c, o = c.oyuncu; if (this.is) return false; if (o.can <= 0 || o.cokme || c.bilinc?.surer) return false; return true; }

  maskeTus() {
    if (!this._hazir()) return; if (this.maske === 'yok') { this.c.hud.altyazi('Masken yok. Sığınaktaki askıdan ya da ikmal marketinden alabilirsin.', 3200); ses.arayuz('hata'); return; } this.takili ? this.maskeCikar() : this.maskeTak();
  }
  maskeTak(sonra = null) {
    if (!this._hazir() || this.takili) return false; const a = this.c.tecizhat.aktif; if (a?.model?.sigara && a._sg?.yandi && !a._sg.firladi) { this.c.hud.altyazi('Önce sigaranı at.', 2400); ses.arayuz('hata'); return false; }
    ses.maskeTak?.(true); this._basla(1.05, 0.62, () => { this.maske = 'ustte'; this._uygula(); if (this.filtre <= 0) this._filtreDegis() || this.c.hud.altyazi('Bu maskenin filtresi dolu, korumaz. Yenisini al.', 3600); sonra?.(); }, { tur: 'maske' }); this.cam.gelis(0.62); return true;
  }
  maskeCikar(yer = 'cantada') { if (!this._hazir() || !this.takili) return false; ses.maskeTak?.(false); this._basla(0.7, 0.1, () => { this.maske = yer; this._uygula(); }, { tur: 'maske' }); return true; }
  giyin(sonra = null) { if (!this._hazir() || this.giyili) return false; ses.giyin?.(true); this.perde.classList.add('acik'); this._basla(2.5, 1.3, () => { this.giysi = 'ustte'; this._uygula(); this.perde.classList.remove('acik'); }, { tur: 'giysi', sonra }); return true; }
  soyun(yer = 'cantada', sonra = null) { if (!this._hazir() || !this.giyili) return false; ses.giyin?.(false); this.perde.classList.add('acik'); this._basla(2.1, 1.1, () => { this.giysi = yer; this._uygula(); this.perde.classList.remove('acik'); }, { tur: 'giysi', sonra }); return true; }

  /** Sığınaktaki askı. Eksik olan giyilir; ikisi de üstündeyse filtre yenilenir ya da asılır. */
  askiMetni() { if (!this.giyili && !this.takili) return 'GİYSİYİ VE MASKEYİ GİY'; if (!this.giyili) return 'KORUYUCU GİYSİYİ GİY'; if (!this.takili) return 'GAZ MASKESİNİ TAK'; return this.filtre < 0.98 ? 'YENİ FİLTRE TAK' : 'GİYSİYİ VE MASKEYİ AS'; }
  aski() {
    if (!this._hazir()) return; const soz = (m) => this.c.hud.altyazi(m, 3800);
    if (this.giyili && this.takili) { if (this.filtre < 0.98) { this.filtre = 1; ses.maskeTak?.(false); this._yaz(); soz('Filtreyi yeniledin.'); return; } this.maskeCikar('yok'); this.is.sonra = () => this.soyun('yok', () => soz('Giysiyi ve maskeyi askıya astın.')); return; }
    this.filtre = 1; const maske = () => this.maskeTak(() => soz(`Filtre temiz havada dolmaz, serpintide yaklaşık ${Math.round(FILTRE_OMRU / 60)} dakika dayanır. M ile maskeyi çıkarırsın.`)); this.giyili ? maske() : this.giyin(this.takili ? null : maske);
  }
  /** Marketten: tür 'giysi' | 'maske' | 'filtre'. Pencere açıkken bekletmeden giyilir. */
  market(tur) {
    if (tur === 'filtre') { this.yedek += 2; if (this.filtre <= 0) this._filtreDegis(); } else if (tur === 'giysi') this.giysi = this.giyili ? 'cantada' : 'ustte'; else { if (!this.takili) this.filtre = Math.max(this.filtre, this.maske === 'yok' ? 1 : this.filtre); this.maske = this.takili ? 'cantada' : 'ustte'; } this._uygula(); ses.arayuz('sec');
  }
  marketDugme(tur) { return tur === 'filtre' ? 'Al' : tur === 'giysi' ? (this.giyili ? 'Çıkar' : this.giysi === 'cantada' ? 'Giy' : 'Al ve giy') : this.takili ? 'Çıkar' : this.maske === 'cantada' ? 'Tak' : 'Al ve tak'; }

  _filtreDegis() { if (this.yedek < 1) return false; this.yedek--; this.filtre = 1; ses.maskeTak?.(false); this.c.hud.altyazi(`Yedek filtreyi taktın.${this.yedek ? ` ${this.yedek} tane daha var.` : ' Bu sonuncuydu.'}`, 3400); this._yaz(); return true; }
  /** Serpintinin içinde: d etkin doz. */
  tuket(dt, d) { if (!this.takili || this.filtre <= 0) return; const e = this.filtre; this.filtre = Math.max(0, e - dt / FILTRE_OMRU * kistir(d * 2.5, 0.5, 1.6)); if (e >= 0.15 && this.filtre < 0.15) this.c.hud.altyazi(this.yedek ? 'Filtre dolmak üzere, yedeğin var.' : 'Filtre dolmak üzere. Sığınağa dön ya da yeni filtre bul.', 4200); if (this.filtre <= 0 && !this._filtreDegis()) { this.c.hud.bildirim('FİLTRE DOLDU', 'Maske artık korumuyor', 'tehlike', 6500, 'filtre'); } }
  /** Maskeyle yenmez, içilmez. @returns {boolean} engellendi mi */
  agizKapali(basildi) { if (!this.takili) return false; if (basildi) { const t = performance.now(); if (t - (this._ag ?? -9e9) > 2600) { this._ag = t; this.c.hud.altyazi('Maske takılıyken olmaz. M ile çıkar.', 2400); ses.arayuz('hata'); } } return true; }

  guncelle(dt) {
    const I = this.is; if (I) { I.t += dt; if (!I.oldu && I.t >= I.an) { I.oldu = true; I.f(); } if (I.t >= I.sure) { this.is = null; I.sonra?.(); } }
    /* soluk: koşunca, yaralanınca, korkunca sıklaşır */ const o = this.c.oyuncu; if (this.takili) { const hiz = kistir((o.yatayHiz ?? 0) / 7, 0, 1), zor = kistir(1 - (o.can ?? 100) / (o.enFazlaCan || 100), 0, 1); this.efor = (this.efor ?? 0) + (Math.max(hiz, zor * 0.8) - (this.efor ?? 0)) * (1 - Math.exp(-dt * (hiz > (this.efor ?? 0) ? 0.35 : 0.12))); if ((this.nefesS -= dt) <= 0) { const T = 4.3 - this.efor * 2.7; this.nefesS = T; ses.maskeNefes?.(T, 0.55 + this.efor * 0.6); this.nefesT = 0; this.nefesB = T; } this.nefesT = (this.nefesT ?? 0) + dt; }
    const u = (this.nefesT ?? 0) / (this.nefesB || 4), ver = u > 0.45 ? Math.exp(-((u - 0.62) ** 2) / 0.02) : 0; this.cam.guncelle(dt, { bugu: this.takili ? 0.10 + (this.efor ?? 0) * 0.34 + ver * (0.16 + (this.efor ?? 0) * 0.2) : 0, hiz: o.yatayHiz ?? 0, yaw: o.bakis?.yaw ?? 0, pitch: o.bakis?.pitch ?? 0, yagmur: this.c.dunya.siginaktaMi?.(o.konum.x, o.konum.y, o.konum.z) ? 0 : this.c.dunya.zaman.aktifHava?.yagmur ?? 0, zaman: this.c.zaman }); if ((this._y = (this._y ?? 0) - dt) <= 0) { this._y = 0.5; this._yaz(); }
  }

  durumuVer() { return this.giysi === 'yok' && this.maske === 'yok' && !this.yedek ? undefined : { g: this.giysi, m: this.maske, f: Math.round(this.filtre * 1000) / 1000, y: this.yedek }; }
  durumuYukle(k, eski = 0) { this.sifirla(); if (k) { this.giysi = k.g ?? 'yok'; this.maske = k.m ?? 'yok'; this.filtre = k.f ?? 1; this.yedek = k.y ?? 0; } else if (eski > 0) { this.giysi = this.maske = 'ustte'; this.filtre = eski; } this._uygula(true); }
}
