/* ============================================================
   KomutaMasasi.js — MERKEZ SIĞINAK KOMUTA ARAYÜZÜ

   1 numaralı sığınaktaki masaya geçince açılır. Üç bölümden
   oluşur:

     HARİTA    — hattın üstten görünüşü; düşman teması, dost
                 askerler, sığınaklar ve gedikler üstünde.
     TELSİZ    — bütün birliğe ya da seçilen bölüğe emir yayını.
     KAMERALAR — sınır gediklerinin canlı görüntüsü, kanal kanal.

   Buradan verilen emirler sahadaki askerlerin davranışını
   gerçekten değiştirir; baskını buradan yönetip kazanabilir ya
   da kaybedebilirsin.
   ============================================================ */

import { $, el, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

/** Telsizden yayınlanabilecek toplu emirler. */
export const YAYIN_EMIRLERI = [
  {
    anahtar: 'hattaTutun', ad: 'HATTA TUTUNUN',
    ozet: 'Mevzide kalın, geri çekilme yok',
    soz: 'Bütün birimler, hatta tutunun! Mevziyi terk etmek yok.',
    etki: { siper: 0.2, atesGucu: 1.0, dayaniklilik: 1.15 },
    renk: '#6fbf5a'
  },
  {
    anahtar: 'atesSerbest', ad: 'ATEŞ SERBEST',
    ozet: 'Menzile giren her hedefe ateş',
    soz: 'Ateş serbest! Menzile gireni vurun.',
    etki: { siper: -0.15, atesGucu: 1.35, dayaniklilik: 0.9 },
    renk: '#d9704a'
  },
  {
    anahtar: 'sipereGec', ad: 'SİPERE GEÇİN',
    ozet: 'Ateşi kesin, siperde kalın · kayıp azalır',
    soz: 'Sipere girin! Kafanızı çıkarmayın.',
    etki: { siper: 0.6, atesGucu: 0.55, dayaniklilik: 1.5 },
    renk: '#5fa8d3'
  },
  {
    anahtar: 'kanatSar', ad: 'KANATTAN SAR',
    ozet: 'Yarısı kanattan dolaşır · riskli, etkili',
    soz: 'Sağ kanat, dolanın! Ateşle destekleyin!',
    etki: { siper: -0.3, atesGucu: 1.55, dayaniklilik: 0.78 },
    renk: '#d9b05a'
  },
  {
    anahtar: 'geriCekil', ad: 'İKİNCİ HATTA ÇEKİL',
    ozet: 'Sığınak hattına çekilir · hat açılır',
    soz: 'İkinci hatta çekilin! Sığınakları tutun.',
    etki: { siper: 0.45, atesGucu: 0.6, dayaniklilik: 1.3, cekil: true },
    renk: '#9a8f7a'
  },
  {
    anahtar: 'yaralilariTopla', ad: 'YARALILARI TOPLA',
    ozet: 'Sıhhiyeciler öne alınır · kayıplar azalır',
    soz: 'Sıhhiye, yaralıları toplayın!',
    etki: { siper: 0.1, atesGucu: 0.8, dayaniklilik: 1.1, sihhiye: true },
    renk: '#c88ba0'
  }
];

export class KomutaMasasi {
  constructor() {
    this.kok = $('#komuta');
    this.acik = false;
    this.sekme = 'harita';
    this.kanal = 0;
    this.sonEmir = null;
    this.olaylar = {};
    this._tus = (ev) => this._tusIsle(ev);
  }

  /**
   * @param {object} baglam {birlik, dalgalar, dunya, takvim}
   */
  ac(baglam) {
    if (!this.kok || this.acik) return false;
    this.baglam = baglam;
    this.acik = true;
    this._ciz();
    this.kok.style.display = 'flex';
    this.kok.setAttribute('aria-hidden', 'false');
    void this.kok.offsetWidth;
    this.kok.classList.remove('gizli');
    window.addEventListener('keydown', this._tus, true);
    ses.arayuz('ac');
    return true;
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    if (this.kok.contains(document.activeElement)) document.activeElement.blur?.();
    this.kok.classList.add('gizli');
    this.kok.setAttribute('aria-hidden', 'true');
    clearTimeout(this._gizleme);
    this._gizleme = setTimeout(() => {
      if (!this.acik) this.kok.style.display = 'none';
    }, 220);
    window.removeEventListener('keydown', this._tus, true);
    ses.arayuz('kapat');
    this.olaylar.kapandi?.();
  }

  _tusIsle(ev) {
    if (!this.acik) return;
    if (ev.code === 'Escape' || ev.code === 'KeyF') ev.preventDefault();
    if (/^Digit[1-6]$/.test(ev.code)) {
      const i = Number(ev.code.slice(5)) - 1;
      if (this.sekme === 'telsiz' && YAYIN_EMIRLERI[i]) {
        ev.preventDefault();
        this._emirYayinla(YAYIN_EMIRLERI[i]);
      } else if (this.sekme === 'kamera') {
        ev.preventDefault();
        this.kanal = i % 4;
        this.olaylar.kanalDegisti?.(this.kanal);
        this._ciz();
      }
    }
  }

  /* ------------------------------------------------------------ */
  _ciz() {
    if (!this.kok) return;
    this.kok.innerHTML = '';

    const b = this.baglam ?? {};
    const takvim = b.takvim;
    const birlik = b.birlik;
    const dalgalar = b.dalgalar;

    /* --- başlık --- */
    const ust = el('div', { class: 'km-ust' },
      el('div', { class: 'km-baslik' }, '1 NUMARALI MERKEZ SIĞINAK',
        el('small', { metin: 'KOMUTA MASASI' })),
      el('div', { class: 'km-gun' },
        el('b', { metin: takvim?.baslik ?? '' }),
        el('small', { metin: takvim?.durumMetni ?? '' }))
    );
    this.kok.append(ust);

    /* --- sekmeler --- */
    const sekmeler = el('div', { class: 'km-sekmeler' });
    for (const [anahtar, ad] of [
      ['harita', 'HARİTA'], ['telsiz', 'TELSİZ'], ['kamera', 'KAMERALAR']
    ]) {
      const d = el('button', {
        class: 'km-sekme' + (this.sekme === anahtar ? ' aktif' : ''),
        metin: ad
      });
      d.addEventListener('click', () => { this.sekme = anahtar; this._ciz(); });
      sekmeler.append(d);
    }
    this.kok.append(sekmeler);

    const govde = el('div', { class: 'km-govde' });
    this.kok.append(govde);

    if (this.sekme === 'harita') this._haritaCiz(govde, birlik, dalgalar);
    else if (this.sekme === 'telsiz') this._telsizCiz(govde, birlik);
    else this._kameraCiz(govde);

    /* --- alt bilgi --- */
    const alt = el('div', { class: 'km-alt' },
      el('span', {}, 'Sayı tuşlarıyla seç'),
      el('span', {}, this.sonEmir
        ? 'Son emir: ' + this.sonEmir.ad : 'Henüz emir verilmedi'),
      el('span', {}, 'F / ESC — masadan kalk')
    );
    this.kok.append(alt);
  }

  _haritaCiz(govde, birlik, dalgalar) {
    const tuval = el('canvas', { class: 'km-harita' });
    tuval.width = 760; tuval.height = 420;
    govde.append(tuval);
    this._haritaTuval = tuval;
    this.haritayiCiz();

    const yan = el('div', { class: 'km-yan' });
    const sahada = birlik?.askerler?.filter((a) => a.sahadaMi) ?? [];
    const satir = (ad, deger, sinif = '') =>
      el('div', { class: 'km-satir ' + sinif },
        el('span', { metin: ad }), el('b', { metin: String(deger) }));
    yan.append(
      el('h4', { metin: 'DURUM' }),
      satir('Sahadaki asker', sahada.length),
      satir('Kayıp', birlik?.sehitSayisi ?? 0, (birlik?.sehitSayisi ?? 0) > 0 ? 'kotu' : ''),
      satir('Düşman teması', dalgalar?.aktifSayi ?? 0,
        (dalgalar?.aktifSayi ?? 0) > 6 ? 'kotu' : ''),
      satir('Gelecek', dalgalar?.dogacakKalan ?? 0),
      satir('Sızan', `${dalgalar?.sizan ?? 0} / 5`, (dalgalar?.sizan ?? 0) > 0 ? 'kotu' : ''),
      el('p', { class: 'km-not', metin:
        'Harita üzerindeki kırmızı işaretler temas, mavi işaretler kendi birliğin. '
        + 'Telsiz sekmesinden emir yayınlayarak hattı buradan yönetebilirsin.' })
    );
    govde.append(yan);
  }

  /** Harita tuvalini sahadaki duruma göre çizer. */
  haritayiCiz() {
    const t = this._haritaTuval;
    if (!t || !this.acik) return;
    const c = t.getContext('2d');
    const G = t.width, Y = t.height;
    const b = this.baglam ?? {};

    /* dünya -> tuval dönüşümü: x [-120,120], z [-40,130] */
    const px = (x) => (x + 120) / 240 * G;
    const pz = (z) => (130 - z) / 170 * Y;

    c.fillStyle = '#1d2219'; c.fillRect(0, 0, G, Y);
    /* arazi lekeleri */
    c.fillStyle = 'rgba(70,82,56,0.4)';
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 % G), rz = (i * 173 % Y);
      c.beginPath(); c.ellipse(rx, rz, 26 + (i % 5) * 9, 16 + (i % 4) * 7, i, 0, 6.3); c.fill();
    }
    /* ızgara */
    c.strokeStyle = 'rgba(140,160,120,0.12)'; c.lineWidth = 1;
    for (let x = 0; x <= G; x += G / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Y); c.stroke(); }
    for (let y = 0; y <= Y; y += Y / 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(G, y); c.stroke(); }

    /* sınır hattı */
    c.strokeStyle = '#b8503a'; c.lineWidth = 3; c.setLineDash([12, 7]);
    c.beginPath(); c.moveTo(0, pz(6)); c.lineTo(G, pz(6)); c.stroke();
    c.setLineDash([]);
    c.fillStyle = 'rgba(184,80,58,0.75)';
    c.font = 'bold 12px monospace';
    c.fillText('SINIR HATTI', 10, pz(6) - 8);

    /* sığınaklar */
    const kapilar = b.dunya?.yapilar?.siginakKapilari ?? [];
    for (const k of kapilar) {
      const x = px(k.dunyaKonum.x), y = pz(k.dunyaKonum.z);
      c.fillStyle = k.merkez ? '#e2b857' : '#9fb3c4';
      c.beginPath(); c.arc(x, y, 9, 0, 6.3); c.fill();
      c.fillStyle = '#121611';
      c.font = 'bold 11px monospace'; c.textAlign = 'center';
      c.fillText(String(k.no), x, y + 4);
      c.textAlign = 'left';
      c.fillStyle = k.kirik ? '#d9704a' : 'rgba(220,230,220,0.6)';
      c.font = '10px monospace';
      c.fillText(k.kirik ? 'KAPI KIRIK' : (k.acik ? 'AÇIK' : 'KAPALI'), x + 12, y + 4);
    }

    /* kasaba */
    c.fillStyle = 'rgba(200,190,150,0.5)';
    c.fillRect(px(-80), pz(236), px(80) - px(-80), pz(192) - pz(236));
    c.fillStyle = 'rgba(220,210,170,0.8)';
    c.font = '11px monospace';

    /* dost askerler */
    for (const a of (b.birlik?.askerler ?? [])) {
      if (!a.sahadaMi) continue;
      c.fillStyle = a.selamDuruyor ? '#8fd0f0' : '#5fa8d3';
      c.beginPath(); c.arc(px(a.konum.x), pz(a.konum.z), 4.5, 0, 6.3); c.fill();
    }
    /* düşmanlar */
    for (const d of (b.dalgalar?.dusmanlar ?? [])) {
      if (!d.canli) continue;
      c.fillStyle = '#d9402e';
      c.beginPath(); c.arc(px(d.konum.x), pz(d.konum.z), 4, 0, 6.3); c.fill();
    }
    /* oyuncu */
    const o = b.oyuncu;
    if (o) {
      c.fillStyle = '#ffe08a';
      c.beginPath(); c.arc(px(o.konum.x), pz(o.konum.z), 6, 0, 6.3); c.fill();
      c.strokeStyle = '#2a2a1a'; c.lineWidth = 2; c.stroke();
    }
  }

  _telsizCiz(govde, birlik) {
    const liste = el('div', { class: 'km-emirler' });
    YAYIN_EMIRLERI.forEach((e, i) => {
      const d = el('button', {
        class: 'km-emir' + (this.sonEmir?.anahtar === e.anahtar ? ' aktif' : '')
      },
        el('kbd', { metin: String(i + 1) }),
        el('div', {},
          el('b', { metin: e.ad }),
          el('small', { metin: e.ozet })));
      d.style.setProperty('--renk', e.renk);
      d.addEventListener('click', () => this._emirYayinla(e));
      liste.append(d);
    });
    govde.append(liste);

    const yan = el('div', { class: 'km-yan' });
    const sahada = birlik?.askerler?.filter((a) => a.sahadaMi).length ?? 0;
    yan.append(
      el('h4', { metin: 'SABİT TELSİZ' }),
      el('p', { class: 'km-not', metin:
        `Yayın ${sahada} askere birden ulaşır. Verdiğin emir birliğin `
        + 'ateş gücünü, siper kullanımını ve kayıp oranını değiştirir. '
        + 'Baskını buradan yöneterek kazanabilir ya da kaybedebilirsin.' }),
      this.sonEmir
        ? el('div', { class: 'km-songuncel' },
          el('b', { metin: 'YAYINDA: ' + this.sonEmir.ad }),
          el('small', { metin: '"' + this.sonEmir.soz + '"' }))
        : el('p', { class: 'km-not soluk', metin: 'Henüz emir yayınlanmadı.' })
    );
    govde.append(yan);
  }

  _kameraCiz(govde) {
    const sar = el('div', { class: 'km-kameralar' });
    for (let i = 0; i < 4; i++) {
      const d = el('button', {
        class: 'km-kanal' + (this.kanal === i ? ' aktif' : '')
      },
        el('kbd', { metin: String(i + 1) }),
        el('b', { metin: 'KAM-' + (i + 1) }));
      d.addEventListener('click', () => {
        this.kanal = i;
        this.olaylar.kanalDegisti?.(i);
        this._ciz();
      });
      sar.append(d);
    }
    govde.append(sar);
    const yan = el('div', { class: 'km-yan' });
    yan.append(
      el('h4', { metin: 'SINIR KAMERALARI' }),
      el('p', { class: 'km-not', metin:
        'Seçtiğin kanal masanın karşısındaki televizyonda yayınlanır. '
        + 'Masadan kalkıp ekrana bakarak gediği canlı izleyebilirsin.' })
    );
    govde.append(yan);
  }

  _emirYayinla(emir) {
    this.sonEmir = emir;
    this.olaylar.emirYayinlandi?.(emir);
    ses.arayuz('bildirim');
    this._ciz();
  }
}
