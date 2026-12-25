/* ============================================================
   BORGENEKON — SİLAH MASASI  (Y)

   Silahın kendisi teknik resim gibi ortada durur; altı yuvadan
   çıkan oklar silahın üstündeki gerçek yere değer ve silah
   döndükçe onu izler. Ölçü okları namlu ve toplam boyu verir.

   · Yuvaya tıkla → kamera o parçaya yaklaşır, seçenekler açılır.
   · Seçeneğin üstüne gel → parça silahta GÖRÜNÜR, çubuklar farkı
     gösterir. Tıkla → takılır; sahip değilsen yerinde alınır.
   · Silahı fareyle çevir, tekerlekle yaklaş.
   ============================================================ */

import { $, el, sayiBicim } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { SILAHLAR, TAKVIYELER, TAKVIYE_YUVALARI, uyumluTakviyeler, yuvalaraDagit, silahiHesapla } from '../weapons/WeaponRegistry.js';
import { vitrin } from './Vitrin.js';
import { OlcutCubuklari, SINIF_ADI, silahKunyesi, etkiListesi, PARCA_KARESI } from './SilahOlcut.js';

/* Kartların ekrandaki yeri (genişliğe ve yüksekliğe oran) ve
   okun karttan çıktığı kenar. */
const YER = { mermi: [0.330, 0.155, 'alt'], optik: [0.560, 0.155, 'alt'], namlu: [0.80, 0.155, 'alt'], dipcik: [0.330, 0.775, 'ust'], sarjor: [0.560, 0.775, 'ust'], altray: [0.80, 0.775, 'ust'] };
const YUVA_ADI = { optik: 'Optik', namlu: 'Namlu ucu', altray: 'Alt ray', sarjor: 'Şarjör', dipcik: 'Dipçik', mermi: 'Fişek' };
const NS = 'http://www.w3.org/2000/svg';
const cizgi = (sinif) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', sinif); return p; };

export class SilahAtolyesi {
  constructor() {
    this.kok = $('#atolye');
    this.acik = false;
    this.silah = null;
    this.tecizhat = null;
    this.olaylar = {};        // { degisti(silahAnahtari, takviyeler), kapandi() }
    this.yuva = null;
    if (!this.kok) return;
    this.cubuk = new OlcutCubuklari(); $('#at-olcutler').append(this.cubuk.kok);
    $('#at-kapat')?.addEventListener('click', () => this.geri());
    this.kok.addEventListener('mousedown', (ev) => ev.stopPropagation());
    this.kok.addEventListener('click', (ev) => ev.stopPropagation());
    this._tus = (ev) => this._tusIsle(ev);
  }

  /** @param {import('../weapons/Weapon.js').Silah} silah */
  ac(silah, tecizhat) {
    if (!silah || !this.kok) return false;
    const tanim = SILAHLAR[silah.anahtar];
    if (!tanim || tanim.sarjorsuz || tanim.tur !== 'atesli') return false;
    this.acik = true; this.silah = silah; this.tecizhat = tecizhat; this.yuva = null;
    this.vit = vitrin();
    this.vit.ac({ kay: [0.13, 0.045], oran: 0.50, izgara: 1, renk: 0x3d4a44, sallan: 0.05, alan: $('#at-alan') });
    this.kok.style.display = 'block';
    this.kok.setAttribute('aria-hidden', 'false');
    void this.kok.offsetWidth;
    this.kok.classList.remove('gizli');
    window.addEventListener('keydown', this._tus, true);
    this._ciz();
    this._dongu();
    ses.arayuz('ac');
    return true;
  }

  /** ESC: önce yuvadan çıkar, sonra masayı kapatır. true: kapandı. */
  geri() { if (this.yuva) { this._yuvaAc(null); ses.arayuz('geri'); return false; } this.kapat(); return true; }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    cancelAnimationFrame(this._rk);
    this.vit?.kapat();
    /* Odaklı düğme gizli bir kabın içinde kalamaz. */
    if (this.kok.contains(document.activeElement)) document.activeElement.blur?.();
    this.kok.classList.add('gizli');
    this.kok.setAttribute('aria-hidden', 'true');
    this.kok.style.display = 'none';
    window.removeEventListener('keydown', this._tus, true);
    ses.arayuz('geri');
    this.olaylar.kapandi?.();
  }

  /* ESC ve Y oyunun kendi tuş döngüsünde (Cephe) işlenir; burada
     yalnız panelin içine sızmaları engellenir. */
  _tusIsle(ev) {
    if (!this.acik) return;
    if (ev.code === 'Escape' || ev.code === 'KeyY') ev.preventDefault();
    const n = Number(ev.key); if (!this.yuva && n >= 1 && n <= this._kartlar.length) { ev.preventDefault(); ev.stopPropagation(); this._yuvaAc(this._kartlar[n - 1].yuva.anahtar); }
  }

  get _takili() { return [...(oyun.kunye.takili?.[this.silah.anahtar] ?? [])]; }

  /* ------------------------------------------------------------
     Çizim
     ------------------------------------------------------------ */
  _ciz() {
    const a = this.silah.anahtar, t = SILAHLAR[a], takili = this._takili;
    $('#at-ad').textContent = t.ad; $('#at-sinif').textContent = SINIF_ADI[t.sinif] ?? t.sinif;
    $('#at-kunye').replaceChildren(...silahKunyesi(a, takili).map(([k, v]) => el('div', {}, el('dt', { metin: k }), el('dd', { metin: v }))));
    $('#at-para').textContent = sayiBicim(oyun.kunye.para) + ' ₺';
    this.vit.koy(a, takili); this.cubuk.yaz(silahiHesapla(a, takili));
    this._kartlariKur(); if (this.yuva) this._secenekler();
  }

  _kartlariKur() {
    const a = this.silah.anahtar, U = uyumluTakviyeler(a), D = yuvalaraDagit(this._takili), kap = $('#at-kartlar'), svg = $('#at-cizim'); kap.replaceChildren(); svg.replaceChildren();
    this._kartlar = [];
    /* numaralar ekrandaki okuma sırasını izler */
    for (const y of Object.keys(YER).map((k) => TAKVIYE_YUVALARI.find((v) => v.anahtar === k))) {
      const S = U.filter((t) => t.yuva === y.anahtar); if (!S.length) continue;
      const tk = D[y.anahtar], img = el('img', { alt: '' }), no = this._kartlar.length + 1;
      const k = el('button', { class: 'at-kart' + (tk ? ' dolu' : ''), type: 'button', onClick: () => { ses.arayuz('sec'); this._yuvaAc(y.anahtar); }, onMouseenter: () => ses.arayuz('gez') },
        el('span', { class: 'ak-no', metin: String(no) }), el('span', { class: 'ak-ust', metin: YUVA_ADI[y.anahtar] }), el('b', { metin: tk ? TAKVIYELER[tk].ad : 'Standart' }), el('small', { metin: tk ? 'Takılı' : `${S.length} seçenek` }), img);
      const [px, py, yon] = YER[y.anahtar]; k.style.left = px * 100 + '%'; k.style.top = py * 100 + '%';
      kap.append(k); const p = cizgi('ok-yol'), u = cizgi('ok-uc'), g = cizgi('ok-golge'); svg.append(g, p, u);
      this._kartlar.push({ yuva: y, k, p, u, g, yon }); this._foto(img, y.anahtar, tk);
    }
    this._olcuCiz = [cizgi('olcu'), cizgi('olcu')]; this._olcuYazi = [0, 1].map(() => { const t = document.createElementNS(NS, 'text'); t.setAttribute('class', 'olcu-yazi'); return t; }); svg.append(...this._olcuCiz, ...this._olcuYazi);
    this._cizgileriYaz();
  }

  /** Kartın resmi: silahın o yuvasına yaklaşılıp çekilir. */
  _foto(img, yuva, parca) {
    const a = this.silah.anahtar;
    if (yuva === 'mermi') { this.vit.resimIste(img, 'fisek:' + (parca ?? (SILAHLAR[a].sinif === 'pompali' ? 'sacma' : SILAHLAR[a].sinif === 'tabanca' ? 'tabanca' : 'standart')), [], { en: 300, boy: 150, aci: -0.3, egim: 0.16 }); return; }
    const n = this.vit.yuk.noktalar?.[yuva]; this.vit.resimIste(img, a, parca ? [parca] : [], { en: 300, boy: 150, odak: n, yakin: PARCA_KARESI[yuva] ?? 0.5, aci: -0.34, egim: 0.10 });
  }

  _yuvaAc(ad) {
    this.yuva = ad; this.kok.classList.toggle('yuvada', !!ad);
    for (const c of this._kartlar) c.k.classList.toggle('secili', c.yuva.anahtar === ad);
    const n = ad && ad !== 'mermi' ? this.vit.yuk.noktalar?.[ad] : null; this.vit.koy(this.silah.anahtar, this._takili); this.vit.odakla(n, 0.62); this.vit.hKay.set(ad ? 0.0 : 0.13, ad ? 0 : 0.045, 0);
    if (ad) this._secenekler(); else this.cubuk.yaz(silahiHesapla(this.silah.anahtar, this._takili));
    $('#at-kapat').lastChild.textContent = ad ? ' Yuvalara dön' : ' Kapat';
  }

  _secenekler() {
    const a = this.silah.anahtar, y = this.yuva, tk = yuvalaraDagit(this._takili)[y], S = uyumluTakviyeler(a).filter((t) => t.yuva === y);
    $('#at-sec-ad').textContent = YUVA_ADI[y]; $('#at-sec-alt').textContent = tk ? 'Takılı parçaya yeniden tıklarsan çıkar.' : 'Üstüne gel, silahta gör. Tıkla, tak.';
    const kutu = $('#at-secenekler'); kutu.replaceChildren();
    const ekle = (t) => {
      const sahip = !t || oyun.takviyeSahip(a, t.anahtar), secili = t ? tk === t.anahtar : !tk, yeter = sahip || oyun.kunye.para >= t.fiyat, img = el('img', { alt: '' });
      const d = el('button', { class: 'at-sec' + (secili ? ' secili' : '') + (yeter ? '' : ' yetmez'), type: 'button' }, img,
        el('div', { class: 'as-govde' }, el('b', { metin: t ? t.ad : 'Standart' }), el('span', { class: 'as-durum', metin: secili ? 'Takılı' : sahip ? 'Sende var' : `${sayiBicim(t.fiyat)} ₺` }), t ? etkiListesi(t) : el('ul', { class: 'etki' }, el('li', { metin: 'Fabrika çıkışı parça' }))));
      d.addEventListener('mouseenter', () => { ses.arayuz('gez'); this._onizle(t?.anahtar ?? null); });
      d.addEventListener('mouseleave', () => this._onizle(undefined));
      d.addEventListener('click', () => { if (!sahip) { this._satinAl(t, d); return; } this._parcaSec(y, secili ? null : t?.anahtar ?? null); });
      kutu.append(d); this._foto(img, y, t?.anahtar ?? null);
    };
    ekle(null); for (const t of S) ekle(t);
  }

  /* ------------------------------------------------------------
     Oklar: her karede silahın üstündeki noktayı izler
     ------------------------------------------------------------ */
  _dongu() { if (!this.acik) return; this._cizgileriYaz(); this._rk = requestAnimationFrame(() => this._dongu()); }

  _cizgileriYaz() {
    const N = this.vit?.yuk?.noktalar; if (!N || !this._kartlar) return; const W = innerWidth, H = innerHeight;
    for (const c of this._kartlar) {
      const h = this.vit.ekranda(N[c.yuva.anahtar]), r = c._r ??= c.k.getBoundingClientRect(); if (!h) continue;
      if (c._w !== W || c._h !== H) { c._w = W; c._h = H; c._r = null; }
      const x = r.left + r.width * 0.5, y0 = c.yon === 'alt' ? r.bottom : r.top, s = c.yon === 'alt' ? 1 : -1, ky = y0 + s * Math.min(34, Math.abs(h.y - y0) * 0.35);
      /* karttan dik iner, eğik gider, uçta ok başı silaha değer */
      const dx = h.x - x, dy = h.y - ky, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, bx = h.x - ux * 13, by = h.y - uy * 13, yol = `M${x.toFixed(1)} ${y0.toFixed(1)}V${ky.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`;
      c.p.setAttribute('d', yol); c.g.setAttribute('d', yol);
      c.u.setAttribute('d', `M${h.x.toFixed(1)} ${h.y.toFixed(1)}L${(bx - uy * 5.5).toFixed(1)} ${(by + ux * 5.5).toFixed(1)}L${(bx + uy * 5.5).toFixed(1)} ${(by - ux * 5.5).toFixed(1)}Z`);
    }
    /* ölçü çizgileri: toplam boy (altta) ve namlu (üstte) */
    const o = this.vit.yuk.olcu; if (!o) return; const alt = this.vit.boyut.y * 0.5, dik = Math.abs(Math.cos(this.vit.aci)) > 0.93 && !this.yuva, kot = this.vit.merkez.y - alt - 0.035;
    [[o.arka, o.uc, kot, 'toplam'], [o.namluBas, o.uc, o.ust + 0.075, 'namlu']].forEach(([a, b, y, ad], i) => {
      const p = this.vit.ekranda([a, y]), q = this.vit.ekranda([b, y]), z = this._olcuYazi[i], c = this._olcuCiz[i]; c.style.opacity = z.style.opacity = dik ? 1 : 0; const s = q.x > p.x ? 1 : -1;
      c.setAttribute('d', `M${p.x} ${p.y - 6}V${p.y + 6}M${q.x} ${q.y - 6}V${q.y + 6}M${p.x} ${p.y}L${q.x} ${q.y}M${p.x + 9 * s} ${p.y - 4}L${p.x} ${p.y}L${p.x + 9 * s} ${p.y + 4}M${q.x - 9 * s} ${q.y - 4}L${q.x} ${q.y}L${q.x - 9 * s} ${q.y + 4}`);
      z.setAttribute('x', (p.x + q.x) / 2); z.setAttribute('y', (p.y + q.y) / 2 + (i ? -9 : 19)); z.textContent = `${ad} ${Math.round(Math.abs(b - a) * 1000)} mm`;
    });
  }

  /* ------------------------------------------------------------
     Etkileşim
     ------------------------------------------------------------ */
  /** undefined: takılı hâle dön; null: standart; ad: o parça. */
  _onizle(parca) {
    if (!this.acik || !this.yuva) return; const a = this.silah.anahtar, simdi = this._takili; clearTimeout(this._oz);
    if (parca === undefined) { this._oz = setTimeout(() => { if (this.acik) { this.vit.koy(a, this._takili); this.cubuk.yaz(silahiHesapla(a, this._takili)); } }, 90); return; }
    const yeni = simdi.filter((x) => TAKVIYELER[x]?.yuva !== this.yuva); if (parca) yeni.push(parca);
    this.vit.koy(a, yeni); this.cubuk.yaz(silahiHesapla(a, yeni), silahiHesapla(a, simdi));
  }

  _satinAl(t, d) {
    if (!oyun.paraHarca(t.fiyat)) { ses.arayuz('hata'); d.classList.remove('salla'); void d.offsetWidth; d.classList.add('salla'); d.querySelector('.as-durum').textContent = `${sayiBicim(t.fiyat - oyun.kunye.para)} ₺ eksik`; return; }
    oyun.takviyeAl(this.silah.anahtar, t.anahtar);
    ses.arayuz('satin');
    this._parcaSec(t.yuva, t.anahtar);          // alınan parça doğrudan takılır
  }

  _parcaSec(yuva, parca) {
    const a = this.silah.anahtar, yeni = this._takili.filter((x) => TAKVIYELER[x]?.yuva !== yuva); if (parca) yeni.push(parca);
    clearTimeout(this._oz); oyun.takiliAyarla(a, yeni);
    const s = this.tecizhat?.takviyeleriUygula(a, yeni); if (s) this.silah = s;
    ses.sarjor?.('tak');
    const kay = $('#at-secenekler').scrollTop; this._ciz(); $('#at-secenekler').scrollTop = kay;
    for (const c of this._kartlar) c.k.classList.toggle('secili', c.yuva.anahtar === this.yuva);
    this.olaylar.degisti?.(a, yeni);
  }
}
