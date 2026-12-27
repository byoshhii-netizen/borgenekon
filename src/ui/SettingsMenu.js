/* ============================================================
   BORGENEKON — ayarlar menüsü
   Şemadan otomatik üretilir; her denetim türü için ayrı
   bileşen. Açıklama paneli ve performans etiketi içerir.
   ============================================================ */

import { ayarlar, SEMA } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { tusAdi } from '../core/Input.js';
import { $, el, katmanGoster, kistir } from '../core/Utils.js';

const PERF_ETIKET = {
  dusuk: ['Ekran kartını az yorar', 'perf-dusuk'],
  orta: ['Ekran kartını orta yorar', 'perf-orta'],
  yuksek: ['Ekran kartını çok yorar', 'perf-yuksek']
};

export class AyarMenusu {
  constructor(girdi) {
    this.girdi = girdi;
    this.kok = $('#ayarlar-ekrani');
    this.sekmeKutu = $('#ayar-sekmeler');
    this.panel = $('#ayar-panel');
    this.aciklamaBaslik = $('#aciklama-baslik');
    this.aciklamaMetin = $('#aciklama-metin');
    this.aciklamaPerf = $('#aciklama-perf');
    this.aktifBolum = 'grafik';
    this.acik = false;
    this.olaylar = {};

    this._sekmeleriKur();
    this._dugmeleriBagla();

    ayarlar.dinle('toplu', () => { if (this.acik) this.ciz(); });
  }

  _sekmeleriKur() {
    this.sekmeKutu.innerHTML = '';
    for (const [anahtar, bolum] of Object.entries(SEMA)) {
      const d = el('button', {
        class: 'ayar-sekme' + (anahtar === this.aktifBolum ? ' aktif' : ''),
        metin: bolum.etiket,
        onClick: () => {
          this.aktifBolum = anahtar;
          for (const x of this.sekmeKutu.children) x.classList.remove('aktif');
          d.classList.add('aktif');
          ses.arayuz('gez');
          this.ciz();
        },
        onMouseenter: () => ses.arayuz('gez')
      });
      this.sekmeKutu.append(d);
    }
  }

  _dugmeleriBagla() {
    $('#ayar-kapat')?.addEventListener('click', () => this.kapat());
    $('#ayar-uygula')?.addEventListener('click', () => {
      ayarlar.kaydet();
      ses.arayuz('satin');
      this.olaylar.kaydedildi?.();
      this.kapat();
    });
    $('#ayar-sifirla')?.addEventListener('click', () => {
      ayarlar.varsayilanlaraDon(true, this.aktifBolum);
      ses.arayuz('geri');
      this.ciz();
    });
    $('#ayar-hepsini-sifirla')?.addEventListener('click', () => {
      ayarlar.varsayilanlaraDon(true);
      ses.arayuz('geri');
      this.ciz();
    });
  }

  /* ------------------------------------------------------------ */
  ac(bolum = null) {
    if (bolum) {
      this.aktifBolum = bolum;
      for (const [i, x] of Array.from(this.sekmeKutu.children).entries()) {
        x.classList.toggle('aktif', Object.keys(SEMA)[i] === bolum);
      }
    }
    this.acik = true;
    katmanGoster(this.kok, true);
    this.ciz();
    this._donanimYaz();
    ses.arayuz('sec');
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    ayarlar.kaydet();
    katmanGoster(this.kok, false);
    ses.arayuz('geri');
    this.olaylar.kapandi?.();
  }

  /* ------------------------------------------------------------ */
  _aciklamaGoster(tanim) {
    this.aciklamaBaslik.textContent = tanim.etiket;
    this.aciklamaMetin.textContent = tanim.aciklama ?? '';
    if (tanim.perf && PERF_ETIKET[tanim.perf]) {
      const [metin, sinif] = PERF_ETIKET[tanim.perf];
      this.aciklamaPerf.innerHTML = '';
      this.aciklamaPerf.append(el('span', { class: 'perf-etiket ' + sinif, metin }));
    } else {
      this.aciklamaPerf.innerHTML = '';
    }
  }

  ciz() {
    const bolum = SEMA[this.aktifBolum];
    this.panel.innerHTML = '';
    if (!bolum) return;

    for (const grup of bolum.gruplar) {
      const grupKutu = el('div', { class: 'ayar-grup' },
        el('div', { class: 'ayar-grup-baslik', metin: grup.ad })
      );
      for (const [anahtar, tanim] of Object.entries(grup.ayarlar)) {
        grupKutu.append(this._satir(anahtar, tanim));
      }
      this.panel.append(grupKutu);
    }
  }

  _satir(anahtar, tanim) {
    const satir = el('div', { class: 'ayar-satir' },
      el('div', { class: 'ayar-etiket' },
        tanim.etiket,
        tanim.aciklama ? el('small', { metin: this._kisaAciklama(tanim.aciklama) }) : null
      )
    );
    const kontrol = el('div', { class: 'ayar-kontrol' });

    switch (tanim.tur) {
      case 'anahtar': kontrol.append(this._anahtar(anahtar, tanim)); break;
      case 'kaydirici': kontrol.append(this._kaydirici(anahtar, tanim)); break;
      case 'secim': kontrol.append(this._secim(anahtar, tanim)); break;
      case 'tus': kontrol.append(this._tus(anahtar, tanim)); break;
    }

    satir.append(kontrol);
    satir.addEventListener('mouseenter', () => this._aciklamaGoster(tanim));
    return satir;
  }

  _kisaAciklama(metin) {
    const ilk = metin.split('.')[0];
    return ilk.length > 86 ? ilk.slice(0, 84) + '…' : ilk + '.';
  }

  /* ---------------- denetimler ---------------- */
  _anahtar(anahtar, tanim) {
    const d = el('div', {
      class: 'anahtar' + (ayarlar.al(anahtar) ? ' acik' : ''),
      role: 'switch',
      onClick: () => {
        ayarlar.ayarla(anahtar, !ayarlar.al(anahtar));
        d.classList.toggle('acik', !!ayarlar.al(anahtar));
        ses.arayuz('gez');
      }
    });
    return d;
  }

  _kaydirici(anahtar, tanim) {
    const kutu = el('div', { class: 'kaydirici' });
    const deger = el('div', { class: 'kaydirici-deger' });
    const bicimle = (v) => {
      if (tanim.yuzde) return Math.round(v * 100) + '%';
      const ondalik = tanim.adim < 1 ? (tanim.adim < 0.1 ? 2 : 2) : 0;
      return Number(v).toFixed(ondalik).replace(/\.00$/, '') + (tanim.birim ?? '');
    };
    const girdi = el('input', {
      type: 'range', min: tanim.min, max: tanim.max, step: tanim.adim,
      value: ayarlar.al(anahtar),
      onInput: (ev) => {
        const v = Number(ev.target.value);
        ayarlar.ayarla(anahtar, v);
        deger.textContent = bicimle(v);
        girdi.style.setProperty('--oran', ((v - tanim.min) / (tanim.max - tanim.min) * 100) + '%');
      },
      onChange: () => ses.arayuz('gez')
    });
    const v = ayarlar.al(anahtar);
    deger.textContent = bicimle(v);
    girdi.style.setProperty('--oran', ((v - tanim.min) / (tanim.max - tanim.min) * 100) + '%');
    kutu.append(girdi, deger);
    return kutu;
  }

  /** Hangi ekran kartı çalışıyor? Dizüstünde tarayıcı çoğu kez
      zayıf (tümleşik) kartı seçer; oyuncu bunu görmeden bilemez. */
  _donanimYaz() {
    const k = $('#ayar-donanim'), b = this.olaylar.donanim?.(); if (!k || !b) return;
    k.replaceChildren(el('b', { metin: b.ad }), el('span', { metin: `Şu an saniyede ${b.fps || '—'} kare, ${b.cozunurluk}. Bir kare: ${b.sure}.` }));
    if (b.tumlesik) k.append(el('div', { class: 'uyar', metin: 'Tarayıcı işlemcinin içindeki zayıf ekran kartını kullanıyor. Bilgisayarında ayrı bir kart varsa: Windows Ayarlar, Sistem, Ekran, Grafik bölümünden tarayıcını "Yüksek performans" yap ve oyunu yeniden aç.' }));
    if (b.yazilim) k.append(el('div', { class: 'uyar', metin: 'Donanım hızlandırma kapalı, görüntü işlemciyle çiziliyor. Tarayıcı ayarlarından "Donanım hızlandırma"yı aç.' }));
  }

  /* Dörtten çok seçenek yan yana sığmaz: oklu sayaç. */
  _sayac(anahtar, tanim) {
    const S = tanim.secenekler, bul = () => Math.max(0, S.findIndex(([d]) => String(d) === String(ayarlar.al(anahtar)))), ad = el('span', {}), iz = el('i', {}, ...S.map(() => el('s', {})));
    const yaz = () => { const i = bul(); ad.textContent = S[i][1]; [...iz.children].forEach((n, k) => n.classList.toggle('a', k === i)); };
    const git = (y) => { ayarlar.ayarla(anahtar, S[(bul() + y + S.length) % S.length][0]); ses.arayuz('gez'); yaz(); if (anahtar === 'hazirAyar') setTimeout(() => this.ciz(), 30); };
    yaz(); return el('div', { class: 'sayac' }, el('button', { type: 'button', metin: '‹', 'aria-label': 'Önceki', onClick: () => git(-1) }), el('div', {}, ad, iz), el('button', { type: 'button', metin: '›', 'aria-label': 'Sonraki', onClick: () => git(1) }));
  }

  _secim(anahtar, tanim) {
    if (tanim.secenekler.length > 4) return this._sayac(anahtar, tanim);
    const kutu = el('div', { class: 'secim' });
    const mevcut = ayarlar.al(anahtar);
    for (const [deger, etiket] of tanim.secenekler) {
      const d = el('button', {
        class: 'secim-oge' + (String(deger) === String(mevcut) ? ' aktif' : ''),
        metin: etiket,
        onClick: () => {
          ayarlar.ayarla(anahtar, deger);
          for (const x of kutu.children) x.classList.remove('aktif');
          d.classList.add('aktif');
          ses.arayuz('gez');
          // hazır ayar seçimi diğer satırları da değiştirir
          if (anahtar === 'hazirAyar') setTimeout(() => this.ciz(), 30);
        },
        onMouseenter: () => ses.arayuz('gez')
      });
      kutu.append(d);
    }
    return kutu;
  }

  _tus(anahtar, tanim) {
    const d = el('button', {
      class: 'tus-atama',
      metin: tusAdi(ayarlar.al(anahtar)),
      onClick: () => {
        d.classList.add('bekliyor');
        d.textContent = 'TUŞA BAS…';
        ses.arayuz('gez');
        this.girdi.atamaBasla(anahtar, (kod) => {
          d.classList.remove('bekliyor');
          if (kod) {
            // Aynı tuş başka bir eyleme atanmışsa onu temizle
            this._cakismaCoz(anahtar, kod);
            ayarlar.ayarla(anahtar, kod);
            ses.arayuz('sec');
            this.ciz();
          } else {
            d.textContent = tusAdi(ayarlar.al(anahtar));
            ses.arayuz('geri');
          }
        });
      }
    });
    return d;
  }

  _cakismaCoz(hedefAnahtar, kod) {
    for (const grup of SEMA.kontroller.gruplar) {
      for (const [a, t] of Object.entries(grup.ayarlar)) {
        if (a !== hedefAnahtar && ayarlar.al(a) === kod) {
          ayarlar.ayarla(a, null, true);
        }
      }
    }
  }
}
