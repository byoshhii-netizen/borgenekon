/* ============================================================
   Bilinc.js — GÖZ KAPANIR, GÖZ AÇILIR

   Ölmek, bayılmak, uyumak ve uyanmak tek yerde:
     olum     vurulur, dizleri çöker, yere serilir; görüntü
              solar, göz kapanır, sıhhiyeciler gelir
     vicdan   kendi insanını öldüren karakter gözlerini kapatır,
              "Ben ne yaptım? O bizdendi." der, aynı yerde açar;
              üç buçuk saniye sürer, saat ve yer değişmez
     uyu      yatağın kenarına oturur, uzanır, gözlerini yumar;
              saat akar, aynı yatakta uyanıp doğrulur
     uyan     ölümden sonra sığınak yatağında

   Kamera hareketi Player.js'te (cokme, uyku, donuk), sesler
   core/SesSahne.js'te.
   ============================================================ */
import * as THREE from 'three';
import { oyun, DURUM } from '../core/GameState.js';
import { ses } from '../core/Audio.js';
import { $, el, kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { yatakBul } from '../world/Esya.js';

const YERLER = [[-330, 'Volkarya'], [-190, 'Sınırın ötesi'], [-70, 'Tel örgü'], [70, 'Kuzey hattı'], [150, 'Hattın gerisi'], [330, 'Kasaba'], [1e9, 'Hava üssü']];
export class Bilinc {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.k = 0; this.h = 0; this.hz = 1; this.bay = 0; this.bayH = 0; this.surer = false; this._sayi = 0; this._sira = [];
    this.goz = el('div', { id: 'goz' }, el('i'), el('i')); this.sozN = el('div', { id: 'ic-ses' });
    this.ekran = el('div', { id: 'olum' }, el('div', { class: 'ol-isik' }), el('div', { class: 'ol-ic' }, this.eUst = el('span', { class: 'ol-ust' }), this.eB = el('h1'), el('i', { class: 'ol-cizgi' }), this.eN = el('p', { class: 'ol-neden' }), this.eS = el('p', { class: 'ol-son' }), this.eD = el('dl', { class: 'ol-sayi' }), this.eT = el('div', { class: 'ol-tus' },
      el('button', { type: 'button', metin: 'Sığınakta uyan', onclick: () => this._sec('yeniden') }), el('button', { type: 'button', class: 'ikincil', metin: 'Ana menü', onclick: () => this._sec('anamenu') }))));
    document.body.append(this.goz, this.sozN, this.ekran);
  }
  _sec(e) { if (!this.eT.classList.contains('acik')) return; ses.arayuz('sec'); this.eT.classList.remove('acik'); this.c.olaylar.olumEylem?.(e); this._ekranKapat(); }

  /* ---------------- göz ---------------- */
  /** 0 açık, 1 kapalı; sure saniyede varır. */
  kapak(h, sure = 0.5) { this.h = h; this.hz = Math.abs(h - this.k) / Math.max(0.01, sure); if (sure <= 0) { this.k = h; this._yaz(); } }
  baygin(h) { this.bayH = h; }
  _yaz() { const a = this.k > 0.002; this.goz.style.visibility = a ? 'visible' : 'hidden'; if (a) { const e = this.k * this.k * (3 - 2 * this.k); this.goz.style.setProperty('--k', (e * 100).toFixed(2) + '%'); } const m = this.c.motor; if (m) m.bayginlik = this.bay; }
  guncelle(dt) {
    if (oyun.durum !== DURUM.DURAKLATILDI) for (let i = this._sira.length - 1; i >= 0; i--) { const q = this._sira[i]; if ((q[0] -= dt) <= 0) { this._sira.splice(i, 1); q[1](); } }
    if (this.k !== this.h || this.bay !== this.bayH) { const f = this.h - this.k; this.k = Math.abs(f) <= this.hz * dt ? this.h : this.k + Math.sign(f) * this.hz * dt; const g = this.bayH - this.bay; this.bay = Math.abs(g) < 0.004 ? this.bayH : this.bay + g * Math.min(1, dt * 1.6); this._yaz(); }
  }
  /** Oyun saatiyle bekler: kare düşse de sahne düşüşle birlikte yürür. */
  _ara(ms) { return new Promise((r) => this._sira.push([ms / 1000, r])); }
  _temiz(id) { return id === this._sayi && this.c.aktif; }
  sifirla() { this._sayi++; for (const q of this._sira.splice(0)) q[1](); this.surer = false; this.kapak(0, 0); this.bay = this.bayH = 0; this._yaz(); this._soz(''); this._ekranKapat(); ses.boguk?.(0, 0.4); const o = this.c.oyuncu; o.donuk = null; if (this._dok !== undefined) { o.dokunulmaz = this._dok; this._dok = undefined; } $('#uyku-perde')?.classList.remove('aktif'); }
  _soz(m) { this.sozN.classList.remove('acik'); if (!m) return; void this.sozN.offsetWidth; this.sozN.textContent = m; this.sozN.classList.add('acik'); }

  /* ---------------- ekran ---------------- */
  _ekranAc({ baslik, neden, son, sayilar = [], tus = false, tur = '' }) {
    const Z = this.D.zaman, z = this.c.sehitKonumu?.z ?? this.c.oyuncu.konum.z; this.ekran.className = tur; this.eUst.textContent = `${Z.saatMetni}  ·  ${YERLER.find(([q]) => z < q)[1]}`; this.eB.textContent = baslik; this.eN.textContent = neden; this.eS.textContent = son;
    this.eD.replaceChildren(...sayilar.map(([a, b]) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: String(b) })))); this.eT.hidden = !tus; this.eT.classList.remove('acik'); void this.ekran.offsetWidth; this.ekran.classList.add('acik');
  }
  _ekranKapat() { this.ekran.classList.remove('acik'); this.eT.classList.remove('acik'); }

  /* ---------------- ölüm ---------------- */
  /** Düşüş Player'da oynarken ses, solma ve ekran. */
  async olum(sebep, tur, sayilar) {
    const id = ++this._sayi; this.surer = true; ses.sehadet?.(tur); this.baygin(0.55); const hizli = tur === 'patlama' || tur === 'nukleer' || tur === 'gocuk' || tur === 'kaza';
    await this._ara(hizli ? 1300 : 2500); if (!this._temiz(id)) return; this.baygin(1); this.kapak(0.55, 0.9); await this._ara(850); if (!this._temiz(id)) return; this.kapak(0.25, 0.5); await this._ara(700); if (!this._temiz(id)) return; this.kapak(1, 1.3); await this._ara(1500); if (!this._temiz(id)) return;
    this._ekranAc({ ...sebep, sayilar, tus: true, tur: 'olu' }); await this._ara(1500); if (!this._temiz(id)) return; ses.sedye?.(5); await this._ara(1300); if (!this._temiz(id)) return; this.eT.classList.add('acik'); this.eT.firstChild.focus?.({ preventScroll: true });
  }

  /* ---------------- vicdan ---------------- */
  /** Uçarken göz kapanmaz; art arda vurulursa sahne üst üste binmez. */
  vicdan() { const c = this.c; if (this.surer || c.uyuyor || c.bitti || c.serbestMod || c.pilot.binili || c.oyuncu.parasut || c.oyuncu.olu || performance.now() - (this._vAn ?? -1e9) < 12000) return; this._vicdan(); }
  async _vicdan() {
    const c = this.c, o = c.oyuncu, id = ++this._sayi; this.surer = true; this._dok = o.dokunulmaz; o.dokunulmaz = true; ses.vicdan?.(); this.baygin(0.25);
    this.kapak(1, 0.45); await this._ara(420); if (!this._temiz(id)) return; this._soz('Ben ne yaptım?'); await this._ara(1350); if (!this._temiz(id)) return; this._soz('O bizdendi.'); await this._ara(1250); if (!this._temiz(id)) return;
    this._soz(''); this.baygin(0); this.kapak(0, 0.5); ses.boguk?.(0, 0.8); await this._ara(400); if (!this._temiz(id)) return; o.dokunulmaz = this._dok; this._dok = undefined; this.surer = false; this._vAn = performance.now();
  }

  /* ---------------- uyanmak ---------------- */
  /** Yatakta yatıyorken: göz açılır, tavan bulanık, doğrulur, kalkar. */
  async uyan(id = this._sayi, yatak = null, { agir = true } = {}) {
    const c = this.c, o = c.oyuncu; c.motor.silahGoster = false; c.hud.goster(false); this.kapak(1, 0); this.baygin(agir ? 0.8 : 0.25); this.bay = this.bayH; ses.boguk?.(agir ? 0.6 : 0.2, 0.1); await this._ara(500); if (!this._temiz(id)) return; if (agir) ses.nefes?.(0, 0.14, true);
    this.kapak(0.62, 0.8); await this._ara(700); if (!this._temiz(id)) return; this.kapak(0.95, 0.3); await this._ara(450); if (!this._temiz(id)) return; this.kapak(0.3, 0.7); this.baygin(0.35); ses.boguk?.(0, 3.5); await this._ara(900); if (!this._temiz(id)) return; this.kapak(0.85, 0.16); await this._ara(200); this.kapak(0, 0.5); await this._ara(agir ? 900 : 400); if (!this._temiz(id)) return;
    this.baygin(0); o.uykudanKalk(); ses.yataktan?.(); await this._ara(yatak ? 2700 : 1200); if (!this._temiz(id)) return;
    o.uyku = null; o.cokme = null; o.olu = false; c.tecizhat.yenidenKus(); c.motor.silahGoster = true; c._silahiHazirEt(); c.hud.goster(true); if (oyun.durum === DURUM.OYUN) c.girdi.kilitle();
  }

  /* ---------------- uyumak ---------------- */
  async uyu(eylem) {
    const c = this.c, o = c.oyuncu; if (c.uyuyor || c.bitti || this.surer) return; const id = ++this._sayi; c._havaRadyoKomutunuBitir(); c._telsizEldeAyarla(false); c.uyuyor = c._uyuyor = true; c._uykuKesildi = false; c.dalgalar.duraklatildi = true; c.tecizhat.aktif?.kaldir(); c.hud.goster(false);
    const perde = $('#uyku-perde'), metin = $('#uyku-metin'), Z = this.D.zaman, y = yatakBul(eylem?.konum ?? o.konum), yaz = (b, s) => { metin.innerHTML = `<b>${Z.saatMetni}</b><span>${b}</span><small>${s}</small>`; }; let gecen = 0;
    try {
      await this._ara(260); c.motor.silahGoster = false; if (y) o.yatagaYat(y); else o.uykuyaYat(null, o.bakis.yaw); ses.yataktan?.(); await this._ara(y ? 2900 : 1300); if (!this._temiz(id)) return;
      /* göz ağırlaşır */ if (!c._uykuKesildi) { ses.nefes?.(0, 0.10); ses.boguk?.(0.35, 3); this.kapak(0.5, 0.9); await this._ara(1000); this.kapak(0.22, 0.6); await this._ara(800); if (!this._temiz(id)) return; this.kapak(1, 1.3); await this._ara(1400); if (!this._temiz(id)) return; }
      const bas = Z.saatMetni; yaz('Uyuyorsun', `${bas}'de yattın`.replace(/'de/, ' saatinde')); perde.classList.add('aktif'); await this._ara(700);
      const rs = c.nukleer.serpinti, kirli = rs.tehlikeli(o.konum), saat = Z.saat, sure = kirli ? rastgele(9, 13) : saat > 20 || saat < 4 ? kistir((saat > 20 ? 30.6 - saat : 6.6 - saat) + rastgele(-0.4, 0.5), 3, 10) : rastgele(2.5, 5);
      while (gecen < sure && !c._uykuKesildi) {
        const p = Math.min(0.25, sure - gecen); Z.uyu(p); rs.ilerlet(p * 55); gecen += p; yaz('Uyuyorsun', ''); if (!kirli && Math.random() < 0.12 * p && c.dalgalar.dalgaDurumu === 'ara' && c.dalgalar.araSuresi > 6) c.dalgalar.araSuresi = 0.1; await this._ara(110); if (!this._temiz(id)) return;
      }
      const kes = c._uykuKesildi, sa = Math.floor(gecen), dk = Math.round((gecen - sa) * 60); o.canVer(kes ? 22 : 55); yaz(kes ? 'Baskın var!' : 'Uyandın', kes ? 'Siren seni uyandırdı' : `${sa ? sa + ' saat ' : ''}${dk ? dk + ' dakika ' : ''}uyudun`); await this._ara(kes ? 700 : 1300); if (!this._temiz(id)) return;
      perde.classList.remove('aktif'); await this._ara(500); if (!this._temiz(id)) return; await this.uyan(id, y, { agir: false }); if (!this._temiz(id)) return; c._oturumKaydet();
      if (kes) c.hud.bildirim('MEVZİYE!', 'Sınırdan siren geliyor', 'tehlike'); else c.hud.bildirim('DİNLENDİN', `Saat ${Z.saatMetni} · ${Z.havaBilgisi.ad.toLocaleLowerCase('tr-TR')}`, 'basari');
    } finally {
      /* akış nerede kesilirse kesilsin denetim geri verilir */ if (id === this._sayi) { c.uyuyor = c._uyuyor = c._uykuKesildi = false; c.dalgalar.duraklatildi = false; if (!c.bitti) { o.uyku = null; this.kapak(0, 0.4); this.baygin(0); ses.boguk?.(0, 1); perde.classList.remove('aktif'); c.motor.silahGoster = true; c.hud.goster(true); c._silahiHazirEt(); if (oyun.durum === DURUM.OYUN) c.girdi.kilitle(); } }
    }
  }
}
void THREE;
