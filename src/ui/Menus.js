/* ============================================================
   BORGENEKON — yükleme ekranı, ana menü, duraklatma menüsü,
   künye ve görev sonu ekranı
   ============================================================ */

import { ses } from '../core/Audio.js';
import { oyun, RUTBELER } from '../core/GameState.js';
import { $, $$, el, katmanGoster, sayiBicim, sureBicim, kareBekle, paraYaz } from '../core/Utils.js';
import { GUNLER } from '../core/Takvim.js';
import { ACIK } from '../cevrimici/Acik.mjs';

/* ------------------------------------------------------------
   Rütbe nişanı: er ve erbaşlarda kol sırması, subaylarda yıldız
   ------------------------------------------------------------ */
export function rutbeNisani(sira) {
  const y = (cx, cy, r) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, u = i % 2 ? r * 0.4 : r; p += (i ? 'L' : 'M') + (cx + Math.cos(a) * u).toFixed(1) + ' ' + (cy + Math.sin(a) * u).toFixed(1); } return `<path d="${p}Z"/>`; };
  const s = (n) => Array.from({ length: n }, (_, i) => `<path d="M8 ${20 + i * 8 - n * 3}L20 ${28 + i * 8 - n * 3}L32 ${20 + i * 8 - n * 3}V${24.6 + i * 8 - n * 3}L20 ${32.6 + i * 8 - n * 3}L8 ${24.6 + i * 8 - n * 3}Z"/>`).join('');
  const ic = [`<path d="M8 17h24v5H8z"/>`, s(1), s(2), s(3), y(13, 20, 6.5) + y(27, 20, 6.5), y(20, 12, 6) + y(12, 26, 6) + y(28, 26, 6),
    y(20, 14, 8.5) + '<path d="M8 28h24v3.6H8z"/>', y(20, 11, 6.5) + y(12, 23.4, 5.4) + y(28, 23.4, 5.4) + '<path d="M8 32h24v3H8z"/>'][Math.min(7, Math.max(0, sira))];
  return `<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">${ic}</svg>`;
}

/* ------------------------------------------------------------
   Yükleme ekranı
   ------------------------------------------------------------ */
const IPUCLARI = [
  ['Siper', 'Eğilmek ve yatmak dağılmayı daraltır. Uzak hedefe ayakta ateş etme.'],
  ['Birlik', 'Telsizle çağırdığın asker çatışmadan sağ çıkmaya çalışır; sipersiz yere gönderme.'],
  ['Bıçak', 'Sağ tık ağır saplar, F bıçağı parmağında çevirir. Arkadan yaklaşırsan tek hamle yeter.'],
  ['Silah menüsü', 'Y ile silahını parçalarına ayır. Her parçanın bir bedeli vardır; çubuklara bak.'],
  ['Komuta', 'Merkez sığınaktaki masa kameraları, nöbeti ve ikmali yönetir. Uzak bölgeleri ihmal etme.'],
  ['Hava desteği', 'G kısa basınca helikopteri çağırır, basılı tutunca hedefi sen gösterirsin.'],
  ['Yaralılar', 'Yaralı askeri bırakma: sıhhiye hastaneye taşır, iyileşince hatta döner.']
];
export class YuklemeEkrani {
  constructor() {
    this.kok = $('#yukleme-ekrani');
    this.dolgu = $('#yukleme-dolgu');
    this.oran = $('#yukleme-oran');
    let i = Math.floor(Math.random() * IPUCLARI.length);
    const yaz = () => { const [b, m] = IPUCLARI[i++ % IPUCLARI.length], k = $('#yk-ipucu'); if (k) k.replaceChildren(el('b', { metin: b }), el('span', { metin: m })); };
    yaz(); this._ipucu = setInterval(yaz, 5200);
  }

  async ilerlemeAyarla(oran) {
    this.dolgu.style.width = (oran * 100).toFixed(1) + '%';
    if (this.oran) this.oran.textContent = Math.round(oran * 100) + '%';
    await kareBekle();
  }

  kapat() {
    clearInterval(this._ipucu);
    katmanGoster(this.kok, false);
  }
}

/* ------------------------------------------------------------
   Ana menü
   ------------------------------------------------------------ */
export class AnaMenu {
  constructor() {
    this.kok = $('#ana-menu');
    this.liste = $('#menu-liste');
    this.detay = $('#menu-detay');
    if (!ACIK) $('[data-eylem="online"]', this.liste)?.remove();
    this.ogeler = $$('.menu-ogesi', this.liste);
    this.secili = 0;
    this.acik = false;
    this.olaylar = {};
    this._bagla();
  }

  _bagla() {
    this.ogeler.forEach((d, i) => {
      d.addEventListener('mouseenter', () => { if (this.secili !== i) this._seciliYap(i, true); });
      d.addEventListener('focus', () => { if (this.secili !== i) this._seciliYap(i, false); });
      d.addEventListener('click', () => {
        if (d.classList.contains('devre-disi')) { ses.arayuz('hata'); return; }
        ses.arayuz('sec');
        this.olaylar.eylem?.(d.dataset.eylem);
      });
    });

    this._tusDinleyici = (ev) => {
      if (!this.acik) return;
      /* üstte başka bir pencere açıksa oklar oraya aittir */
      if (document.querySelector('#market2.acik,#ayarlar-ekrani.aktif,#kunye-ekrani.aktif,#hesap-ekrani.aktif')) return;
      const etkin = this.ogeler.filter((d) => !d.classList.contains('devre-disi'));
      if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(ev.code)) {
        ev.preventDefault();
        const yon = ev.code === 'ArrowDown' || ev.code === 'ArrowRight' ? 1 : -1;
        let i = etkin.indexOf(this.ogeler[this.secili]);
        if (i < 0) i = 0;
        i = (i + yon + etkin.length) % etkin.length;
        this._seciliYap(this.ogeler.indexOf(etkin[i]), true);
      } else if (ev.code === 'Enter') {
        ev.preventDefault();
        this.ogeler[this.secili]?.click();
      }
    };
    window.addEventListener('keydown', this._tusDinleyici);

    $('#kunye-kapat')?.addEventListener('click', () => {
      katmanGoster('kunye-ekrani', false);
      ses.arayuz('geri');
      this.olaylar.kunyeKapandi?.();
    });
  }

  _seciliYap(i, sesCal = true) {
    this.secili = i;
    this.ogeler.forEach((d, k) => d.classList.toggle('secili', k === i));
    if (sesCal) ses.arayuz('gez');
    this._detayYaz();
  }

  /** Sağ alttaki künye: seçili modun GERÇEK durumu. */
  _detayYaz() {
    if (!this.detay) return;
    const k = oyun.kunye, o = oyun.devamEdenOturum, e = this.ogeler[this.secili]?.dataset.eylem;
    const saat = (s) => String(Math.floor(s)).padStart(2, '0') + '.' + String(Math.floor((s % 1) * 60)).padStart(2, '0');
    const gun = o?.takvim?.gun;
    const D = {
      cephe: ['Serbest mod', o ? 'Harekât kaldığın yerden sürer: birliğin, silahların ve hattaki durum olduğu gibi bekliyor.' : 'Korhartu\'nun başında sen varsın. Hat, kasaba, füzeler, mektuplar, Volkarya ve Kasraq tek haritada.',
        o ? [['Gün', gun ? `${gun}. gün, ${GUNLER[(gun - 1) % 7]?.toLocaleLowerCase('tr-TR') ?? ''}` : `${o.dalga ?? 1}. baskın`], ['Saat', o.zaman ? saat(o.zaman.saat) : '—'], ['Hattaki asker', String(o.birlik?.askerler?.length ?? '—')], ['Sızan', String(o.sizan ?? 0)]]
          : [['En uzun direniş', k.rekorDalga ? `${k.rekorDalga}. baskın` : 'Henüz yok'], ['En çok etkisiz', String(k.rekorKill ?? 0)]]],
      hikaye: ['Hikâye', 'Yakında. Üzerinde çalışılıyor.', []],
      takilma: ['Takılmaca', 'Asker yok, halk yok, para yok. Boş haritada bütün silahlar, araçlar, füzeler ve bombalar açık. Volkarya\'nın savunmasını da sen yönetirsin.', []],
      egitim: ['Eğitim', 'Acemi sahasında on altı kısa ders: yürü, vur, sar, sür, mayın kur, emir ver. Sonunda küçük bir tatbikat. İlk bitirişte ödenek var.', k.egitim ? [['Durum', 'Tamamlandı']] : [['Süre', 'Yaklaşık 6 dakika']]],
      market: ['Market', 'Sekiz bıçak kasası, kırk bıçak. Kasalar BorParası ile açılır, şanslar kasanın yanında yazar.', [['BorParan', String(k.bp ?? 0)], ['Bıçakların', String((k.bicaklar ?? ['sungu']).length)]]],
      hesap: ['Hesap', $('#menu-hesap-alt')?.textContent ?? '', []],
      ayarlar: ['Ayarlar', 'Görüntü kalitesi, ses, fare ve tuşlar.', []],
      kunye: ['Künye', 'Oyunu yapanlar ve sürüm.', []],
      online: ['Çevrimiçi', 'Normal oyunun aynısı, karşında gerçek oyuncular. Karakterini kur, ülkeni seç; rütben yükseldikçe tank, uçak ve füze emrine girer.', []]
    }[e];
    if (!D) return;
    this.detay.replaceChildren(el('h3', { metin: D[0] }), el('p', { metin: D[1] }),
      el('dl', {}, ...D[2].map(([a, b]) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: b })))));
  }

  ac() {
    this.acik = true;
    this.kunyeGuncelle();
    katmanGoster(this.kok, true);
    this._seciliYap(this.secili, false);
    ses.muzik('menu');
  }
  kapat() {
    this.acik = false;
    katmanGoster(this.kok, false);
  }

  kunyeGuncelle() {
    const r = oyun.rutbe, i = Math.max(0, RUTBELER.findIndex((x) => x.ad === r.ad)), s = RUTBELER[i + 1], t = oyun.kunye.toplamKill ?? 0;
    $('#menu-rutbe').innerHTML = rutbeNisani(i);
    $('#menu-rutbe-ad').textContent = 'Saha rütbesi: ' + r.ad.toLocaleLowerCase('tr-TR');
    $('#menu-para').textContent = paraYaz(oyun.kunye.para);
    $('#menu-rekor').textContent = s ? `${t - r.esik} / ${s.esik - r.esik}` : 'En yüksek rütbe';
    const c = $('#menu-rutbe-dolgu'); if (c) c.style.width = (s ? Math.min(1, (t - r.esik) / (s.esik - r.esik)) * 100 : 100).toFixed(1) + '%';
    if (this.acik) this._detayYaz();
  }

  kunyeEkraniGoster() {
    katmanGoster('kunye-ekrani', true);
  }

  /** Hikâye kapısı: karanlık ekranda tek söz. Bir tuş ya da tıklama kapatır. */
  hikayeYakinda() {
    if (this._yk) return; const D = this._yk = el('div', { id: 'hikaye-yakinda', role: 'dialog', 'aria-label': 'Hikâye yakında' }, el('div', {}, el('h2', { metin: 'YAKINDA' }), el('p', { metin: 'Hikâye daha yazılıyor.' }), el('button', { type: 'button' }, 'Geri dön'))); document.body.append(D); void D.offsetWidth; D.classList.add('acik'); ses.bogukVurus?.();
    const kapat = (e) => { if (e?.type === 'keydown') { if (!['Escape', 'Enter', 'Space', 'Backspace'].includes(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); } window.removeEventListener('keydown', kapat, true); D.classList.remove('acik'); ses.arayuz('geri'); setTimeout(() => { D.remove(); this._yk = null; }, 420); }; window.addEventListener('keydown', kapat, true); D.querySelector('button').addEventListener('click', kapat); setTimeout(() => D.querySelector('button')?.focus(), 60);
  }

  /** Menünün sağ üstünde kısa bir bildirim gösterir. */
  yakindaBildir(baslik, aciklama = '') {
    this._bildirim?.remove();
    const n = el('div', { class: 'menu-yakinda', role: 'status' },
      el('div', { class: 'my-baslik', metin: baslik }),
      aciklama ? el('div', { class: 'my-aciklama', metin: aciklama }) : null
    );
    this.kok.append(n);
    this._bildirim = n;
    ses.arayuz('gez');
    setTimeout(() => {
      n.classList.add('cikis');
      setTimeout(() => n.remove(), 380);
    }, 3600);
  }
}

/* ------------------------------------------------------------
   Duraklatma menüsü
   ------------------------------------------------------------ */
export class DuraklatmaMenusu {
  constructor() {
    this.kok = $('#duraklatma');
    this.ozet = $('#duraklatma-ozet');
    this.acik = false;
    this.olaylar = {};

    for (const d of $$('.duraklatma-dugmeler .dr-oge')) {
      d.addEventListener('click', () => {
        ses.arayuz(d.dataset.eylem === 'devam' ? 'sec' : 'gez');
        this.olaylar.eylem?.(d.dataset.eylem);
      });
      d.addEventListener('mouseenter', () => ses.arayuz('gez'));
    }
  }

  ac(bilgi = {}) {
    this.acik = true;
    $('#dr-durum').textContent = bilgi.baslik ?? 'Duraklatıldı';
    $('#dr-hedef').textContent = bilgi.hedef || 'Hattı tut.';
    this.kok.classList.toggle('canli', !!bilgi.canli); this.kok.querySelector('.dr-oge[data-eylem="yeniden"]')?.toggleAttribute('hidden', !!bilgi.canli);
    this.ozet.replaceChildren(...[
      ['Etkisiz', bilgi.kill ?? 0], ['Sızan', bilgi.sizan ?? 0], ['Hattaki asker', bilgi.asker ?? '—'], ['Yaralı', bilgi.yarali ?? 0],
      ['İsabet', bilgi.isabet ?? '—'], ['Kafa', bilgi.kafa ?? 0], ['Süre', sureBicim(bilgi.sure ?? 0)], ['Para', paraYaz(oyun.kunye.para)]
    ].filter(([a]) => !bilgi.canli || !['Sızan', 'Hattaki asker', 'Yaralı', 'İsabet'].includes(a)).map(([a, b]) => el('div', {}, el('b', { metin: String(b) }), el('span', { metin: a }))));
    katmanGoster(this.kok, true);
    const c = $('#dr-harita-tuval'); if (c && bilgi.haritaCiz) { try { bilgi.haritaCiz(c); } catch (e) { console.warn('[harita]', e); } }
  }

  kapat() {
    this.acik = false;
    katmanGoster(this.kok, false);
  }
}

/* ------------------------------------------------------------
   Görev sonu ekranı
   ------------------------------------------------------------ */
export class GorevSonu {
  constructor() {
    this.kok = $('#gorev-sonu');
    this.baslik = $('#gs-baslik');
    this.altBaslik = $('#gs-alt-baslik');
    this.istatistik = $('#gs-istatistik');
    this.olaylar = {};
    for (const d of $$('.gs-dugmeler .dugme')) {
      d.addEventListener('click', () => {
        ses.arayuz('sec');
        this.olaylar.eylem?.(d.dataset.eylem);
      });
      d.addEventListener('mouseenter', () => ses.arayuz('gez'));
    }
  }

  ac({ basarili, baslik, altBaslik, istatistikler, yenidenMetni = 'TEKRAR DENE' }) {
    this.baslik.textContent = baslik;
    this.baslik.classList.toggle('basarisiz', !basarili);
    this.altBaslik.textContent = altBaslik ?? '';
    const yeniden = this.kok.querySelector('.gs-dugmeler [data-eylem="yeniden"]');
    if (yeniden) yeniden.textContent = yenidenMetni;
    this.istatistik.innerHTML = '';
    const sayaclar = [];
    istatistikler.forEach(([etiket, deger], i) => {
      const b = el('b', { metin: String(deger) });
      this.istatistik.append(el('div', { class: 'sat', stil: { animationDelay: 320 + i * 70 + 'ms' } }, el('span', { metin: etiket }), b));
      if (/^\d{1,6}$/.test(String(deger)) && Number(deger) > 2) { sayaclar.push([b, Number(deger), 420 + i * 70]); b.textContent = '0'; }
    });
    katmanGoster(this.kok, true);
    ses.arayuz(basarili ? 'satin' : 'hata');
    /* sayılar yerine sayarak oturur */
    const t0 = performance.now(), say = () => {
      const t = performance.now() - t0; let sur = false;
      for (const [b, n, g] of sayaclar) { const p = Math.min(1, Math.max(0, (t - g) / 700)); b.textContent = String(Math.round(n * (1 - (1 - p) ** 3))); if (p < 1) sur = true; }
      if (sur && this.kok.classList.contains('aktif')) requestAnimationFrame(say); else for (const [b, n] of sayaclar) b.textContent = String(n);
    };
    if (sayaclar.length) requestAnimationFrame(say);
  }

  kapat() { katmanGoster(this.kok, false); }
}
