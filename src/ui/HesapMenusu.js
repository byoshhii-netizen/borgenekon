/* ============================================================
   BORGENEKON — hesap arayüzü

   İki ekran:
   · Giriş / Kayıt penceresi
   · Hesap ayarları (kullanıcı bilgisi, bulut durumu, şifre
     değiştirme, çıkış, hesap silme)

   Hesap sistemi kapalıysa (oyun dosyadan açıldıysa veya
   sunucuda veritabanı yoksa) menüde "ÇEVRİMDIŞI" yazar ve
   pencere açılmaz.
   ============================================================ */

import { $, el, katmanGoster, buyukTR } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { hesap, HESAP_DURUMU } from '../core/Hesap.js';

function tarihBicim(d) {
  if (!d) return '—';
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return '—';
  return t.toLocaleString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export class HesapMenusu {
  constructor() {
    this.kok = $('#hesap-ekrani');
    this.govde = $('#hesap-govde');
    this.baslik = $('#hesap-baslik');
    this.acik = false;
    this.sekme = 'giris';          // giris | kayit | ayarlar
    this.olaylar = {};             // {girisYapildi, cikisYapildi, hesapSilindi}
    this._mesaj = null;
    /* Hata mesajı gösterilince form yeniden çizilir; yazılanlar
       kaybolmasın diye taslakta tutulur. */
    this._taslak = { ad: '', sifre: '', sifre2: '' };

    $('#hesap-kapat')?.addEventListener('click', () => { ses.arayuz('geri'); this.kapat(); });
    this.kok?.addEventListener('mousedown', (ev) => {
      if (ev.target === this.kok) this.kapat();
    });
    window.addEventListener('keydown', (ev) => {
      if (this.acik && ev.code === 'Escape') { ev.preventDefault(); this.kapat(); }
    });

    hesap.dinle('degisti', () => { if (this.acik) this._ciz(); });
  }

  /* ---------------- açma / kapama ---------------- */
  ac(sekme = null) {
    if (!hesap.hesapVarMi) return false;
    this.sekme = sekme || (hesap.girisliMi ? 'ayarlar' : 'giris');
    this.acik = true;
    this._mesaj = null;
    this._taslak = { ad: hesap.sonKullaniciAdi || '', sifre: '', sifre2: '' };
    katmanGoster(this.kok, true);
    this._ciz();
    return true;
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    katmanGoster(this.kok, false);
    this.olaylar.kapandi?.();
  }

  /* ---------------- çizim ---------------- */
  _ciz() {
    if (hesap.girisliMi && this.sekme !== 'ayarlar') this.sekme = 'ayarlar';
    if (!hesap.girisliMi && this.sekme === 'ayarlar') this.sekme = 'giris';

    this.baslik.textContent = this.sekme === 'ayarlar' ? 'HESAP AYARLARI' : 'HESAP';
    this.govde.replaceChildren();

    if (this.sekme === 'ayarlar') this._ayarlariCiz();
    else this._girisCiz();

    if (this._mesaj) {
      this.govde.append(el('div', {
        class: 'hesap-mesaj ' + this._mesaj.tur, metin: this._mesaj.metin
      }));
    }
  }

  _mesajVer(tur, metin) {
    this._mesaj = { tur, metin };
    this._ciz();
  }

  /* ---------------- giriş / kayıt ---------------- */
  _girisCiz() {
    const kayitMi = this.sekme === 'kayit';

    const sekmeler = el('div', { class: 'hesap-sekmeler' },
      el('button', {
        class: 'hesap-sekme' + (!kayitMi ? ' aktif' : ''), type: 'button', metin: 'GİRİŞ YAP'
      }),
      el('button', {
        class: 'hesap-sekme' + (kayitMi ? ' aktif' : ''), type: 'button', metin: 'KAYIT OL'
      })
    );
    sekmeler.children[0].addEventListener('click', () => {
      ses.arayuz('gez'); this.sekme = 'giris'; this._mesaj = null;
      this._taslak.sifre = ''; this._taslak.sifre2 = ''; this._ciz();
    });
    sekmeler.children[1].addEventListener('click', () => {
      ses.arayuz('gez'); this.sekme = 'kayit'; this._mesaj = null;
      this._taslak.sifre = ''; this._taslak.sifre2 = ''; this._ciz();
    });

    const ad = el('input', {
      class: 'hesap-girdi', type: 'text', id: 'hesap-ad',
      autocomplete: 'username', maxlength: '20',
      placeholder: 'kullanıcı adı'
    });
    ad.value = this._taslak.ad || '';
    ad.addEventListener('input', () => { this._taslak.ad = ad.value; });

    const sifre = el('input', {
      class: 'hesap-girdi', type: 'password', id: 'hesap-sifre',
      autocomplete: kayitMi ? 'new-password' : 'current-password',
      placeholder: 'şifre'
    });
    sifre.value = this._taslak.sifre || '';
    sifre.addEventListener('input', () => { this._taslak.sifre = sifre.value; });

    const sifre2 = kayitMi ? el('input', {
      class: 'hesap-girdi', type: 'password', id: 'hesap-sifre2',
      autocomplete: 'new-password', placeholder: 'şifre (tekrar)'
    }) : null;
    if (sifre2) {
      sifre2.value = this._taslak.sifre2 || '';
      sifre2.addEventListener('input', () => { this._taslak.sifre2 = sifre2.value; });
    }

    const gonder = el('button', {
      class: 'dugme birincil hesap-gonder', type: 'submit',
      metin: kayitMi ? 'HESAP OLUŞTUR' : 'GİRİŞ YAP'
    });

    const form = el('form', { class: 'hesap-form' },
      el('label', { class: 'hesap-etiket', metin: 'KULLANICI ADI' }), ad,
      el('label', { class: 'hesap-etiket', metin: 'ŞİFRE' }), sifre,
      ...(kayitMi ? [el('label', { class: 'hesap-etiket', metin: 'ŞİFRE (TEKRAR)' }), sifre2] : []),
      gonder
    );

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (gonder.disabled) return;
      const k = ad.value.trim();
      const s = sifre.value;

      if (kayitMi && s !== sifre2.value) {
        ses.arayuz('hata');
        this._mesajVer('hata', 'Şifreler birbirini tutmuyor.');
        return;
      }

      gonder.disabled = true;
      gonder.textContent = kayitMi ? 'OLUŞTURULUYOR…' : 'GİRİŞ YAPILIYOR…';
      try {
        if (kayitMi) await hesap.kayitOl(k, s);
        else await hesap.girisYap(k, s);
        ses.arayuz('satinAlma');
        this._mesaj = null;
        this._taslak = { ad: '', sifre: '', sifre2: '' };
        await this.olaylar.girisYapildi?.(kayitMi);
        this.kapat();
      } catch (e) {
        ses.arayuz('hata');
        gonder.disabled = false;
        gonder.textContent = kayitMi ? 'HESAP OLUŞTUR' : 'GİRİŞ YAP';
        this._mesajVer('hata', e.mesaj || e.message || 'İşlem tamamlanamadı.');
      }
    });

    const bilgi = el('p', { class: 'hesap-bilgi' },
      kayitMi
        ? 'Kullanıcı adı 3-20 karakter: harf, rakam ve alt çizgi. Şifre en az 8 karakter olmalı ve bir harf ile bir rakam içermeli.'
        : 'Giriş yaptığında paran, silahların ve rütben bu hesaba kaydedilir. Çıkış yapmadıkça bu cihazda açık kalırsın.'
    );

    const misafir = el('div', { class: 'hesap-misafir' },
      el('span', { metin: 'Hesapsız da oynayabilirsin — ilerleme yalnızca bu cihazda durur.' }),
      el('button', { class: 'dugme ikincil', type: 'button', metin: 'MİSAFİR OLARAK DEVAM ET' })
    );
    misafir.querySelector('button').addEventListener('click', () => {
      ses.arayuz('geri'); this.kapat();
    });

    this.govde.append(sekmeler, form, bilgi, misafir);
    setTimeout(() => (ad.value ? sifre : ad).focus(), 30);
  }

  /* ---------------- hesap ayarları ---------------- */
  _ayarlariCiz() {
    const k = hesap.kullanici ?? {};
    const o = hesap.ozet();

    const senkronMetin = {
      bekleme: o.sonSenkron ? 'Kaydedildi · ' + tarihBicim(o.sonSenkron) : 'Bekleniyor',
      yaziliyor: 'Kaydediliyor…',
      hata: 'Bağlantı yok — ilerleme cihazda tutuluyor',
      kapali: 'Çevrimdışı'
    }[o.senkronDurumu] || '—';

    const kart = el('div', { class: 'hesap-kart' },
      el('div', { class: 'hk-avatar', metin: buyukTR((k.kullaniciAdi || '?').slice(0, 2)) }),
      el('div', { class: 'hk-bilgi' },
        el('b', { metin: k.kullaniciAdi || '—' }),
        el('small', { metin: 'Hesap açılışı: ' + tarihBicim(k.olusturma) }),
        el('small', { class: 'hk-senkron ' + o.senkronDurumu, metin: 'Bulut: ' + senkronMetin })
      )
    );

    /* --- şimdi kaydet --- */
    const simdiKaydet = el('button', {
      class: 'dugme ikincil', type: 'button', metin: 'ŞİMDİ KAYDET'
    });
    simdiKaydet.addEventListener('click', async () => {
      simdiKaydet.disabled = true;
      simdiKaydet.textContent = 'KAYDEDİLİYOR…';
      await hesap.hemenKaydet();
      simdiKaydet.disabled = false;
      simdiKaydet.textContent = 'ŞİMDİ KAYDET';
      ses.arayuz('sec');
      this._mesajVer('basari', 'İlerleme buluta yazıldı.');
    });

    /* --- şifre değiştirme --- */
    const eski = el('input', { class: 'hesap-girdi', type: 'password', autocomplete: 'current-password', placeholder: 'mevcut şifre' });
    const yeni = el('input', { class: 'hesap-girdi', type: 'password', autocomplete: 'new-password', placeholder: 'yeni şifre' });
    const yeni2 = el('input', { class: 'hesap-girdi', type: 'password', autocomplete: 'new-password', placeholder: 'yeni şifre (tekrar)' });
    const sifreBtn = el('button', { class: 'dugme birincil', type: 'submit', metin: 'ŞİFREYİ DEĞİŞTİR' });
    const sifreForm = el('form', { class: 'hesap-form dar' }, eski, yeni, yeni2, sifreBtn);
    sifreForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (yeni.value !== yeni2.value) {
        ses.arayuz('hata');
        return this._mesajVer('hata', 'Yeni şifreler birbirini tutmuyor.');
      }
      sifreBtn.disabled = true;
      try {
        await hesap.sifreDegistir(eski.value, yeni.value);
        ses.arayuz('satinAlma');
        this._mesajVer('basari', 'Şifren değişti. Diğer cihazlardaki oturumlar kapatıldı.');
      } catch (e) {
        ses.arayuz('hata');
        sifreBtn.disabled = false;
        this._mesajVer('hata', e.mesaj || 'Şifre değiştirilemedi.');
      }
    });

    /* --- çıkış --- */
    const cikis = el('button', { class: 'dugme ikincil', type: 'button', metin: 'ÇIKIŞ YAP' });
    cikis.addEventListener('click', async () => {
      cikis.disabled = true;
      await hesap.hemenKaydet();
      await hesap.cikisYap(false);
      ses.arayuz('geri');
      await this.olaylar.cikisYapildi?.();
      this.kapat();
    });

    const cikisHepsi = el('button', {
      class: 'dugme ikincil', type: 'button', metin: 'TÜM CİHAZLARDAN ÇIK'
    });
    cikisHepsi.addEventListener('click', async () => {
      cikisHepsi.disabled = true;
      await hesap.hemenKaydet();
      await hesap.cikisYap(true);
      ses.arayuz('geri');
      await this.olaylar.cikisYapildi?.();
      this.kapat();
    });

    /* --- hesap silme --- */
    const silSifre = el('input', { class: 'hesap-girdi', type: 'password', autocomplete: 'current-password', placeholder: 'şifren' });
    const silOnay = el('input', { class: 'hesap-girdi', type: 'text', placeholder: 'HESABIMI SİL' });
    const silBtn = el('button', { class: 'dugme tehlike', type: 'submit', metin: 'HESABI KALICI OLARAK SİL' });
    const silForm = el('form', { class: 'hesap-form dar' }, silSifre, silOnay, silBtn);
    silForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      silBtn.disabled = true;
      try {
        await hesap.hesabiSil(silSifre.value, silOnay.value.trim());
        ses.arayuz('hata');
        await this.olaylar.hesapSilindi?.();
        this.kapat();
      } catch (e) {
        silBtn.disabled = false;
        ses.arayuz('hata');
        this._mesajVer('hata', e.mesaj || 'Hesap silinemedi.');
      }
    });

    const bolum = (baslik, aciklama, ...icerik) => el('section', { class: 'hesap-bolum' },
      el('h3', { metin: baslik }),
      aciklama ? el('p', { class: 'hesap-bilgi', metin: aciklama }) : null,
      ...icerik
    );

    this.govde.append(
      kart,
      bolum('BULUT KAYDI',
        'Para, silahlar, rütbe ve ayarların her değişiklikte buluta yazılır. Başka bir bilgisayarda giriş yaptığında kaldığın yerden devam edersin.',
        el('div', { class: 'hesap-dugmeler' }, simdiKaydet)),
      bolum('ŞİFRE DEĞİŞTİR', 'Şifreni değiştirince diğer cihazlardaki oturumlar kapanır.', sifreForm),
      bolum('OTURUM', 'Çıkış yaparsan misafir kaydına dönersin; hesabındaki ilerleme bulutta durur.',
        el('div', { class: 'hesap-dugmeler' }, cikis, cikisHepsi)),
      bolum('TEHLİKELİ BÖLGE',
        'Hesabını silersen buluttaki tüm ilerlemen kalıcı olarak kaybolur. Onaylamak için kutuya "HESABIMI SİL" yaz.',
        silForm)
    );
  }
}

export { HESAP_DURUMU };
