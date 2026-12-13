/* ============================================================
   BORGENEKON — SİLAH ATÖLYESİ  (Y)

   Silahın parçalarını tek tek takıp çıkardığın ekran.

   · Sol sütun : silahın adı, sınıfı, künyesi ve canlı istatistik
                 çubukları. Bir parçanın üzerine gelince o parçanın
                 istatistiğe etkisi çubuklarda ön izleme olarak
                 görünür (yeşil = iyileşme, kırmızı = kayıp).
   · Sağ sütun : yuvalar (optik · namlu ucu · alt ray · şarjör ·
                 dipçik · fişek). Her yuvada tek parça durur.
                 Tıklayınca takılır, yine tıklayınca çıkar.
   · Ortada    : silahın kendisi. Parça taktığın an modelde belirir.

   Sahip olmadığın bir parçaya tıklarsan — paran yetiyorsa —
   yerinde satın alınır. Böylece markete gidip gelmek gerekmez.
   ============================================================ */

import { $, el, sayiBicim, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import {
  SILAHLAR, TAKVIYELER, TAKVIYE_YUVALARI,
  uyumluTakviyeler, yuvalaraDagit, silahiHesapla
} from '../weapons/WeaponRegistry.js';

const SINIF_ADI = {
  tufek: 'PİYADE TÜFEĞİ', karabina: 'KARABİNA', tabanca: 'TABANCA',
  keskinNisanci: 'KESKİN NİŞANCI', nisanciTufegi: 'NİŞANCI TÜFEĞİ',
  hafifMakineli: 'HAFİF MAKİNELİ', makineli: 'MAKİNELİ TÜFEK',
  pompali: 'POMPALI TÜFEK', yakin: 'YAKIN DÖVÜŞ'
};

/* Çubukta gösterilen ölçüler. ters:true olanlarda küçük iyidir. */
const OLCUTLER = [
  { ad: 'HASAR',      al: (s) => s.hasar,                      enCok: 220 },
  { ad: 'ATIŞ HIZI',  al: (s) => s.atisHizi,                   enCok: 1100 },
  { ad: 'İSABET',     al: (s) => s.sacilma.nisan,              enCok: 5, ters: true },
  { ad: 'DENGE',      al: (s) => s.geriTepme.dikey,            enCok: 5.5, ters: true },
  { ad: 'MENZİL',     al: (s) => (typeof s.menzil === 'object' ? s.menzil.tam : 0), enCok: 600 },
  { ad: 'ÇEVİKLİK',   al: (s) => s.hareketCarpan ?? 1,         enCok: 1.25 },
  { ad: 'NİŞAN HIZI', al: (s) => s.nisanSuresi ?? 0.2,         enCok: 0.6, ters: true },
  { ad: 'ŞARJÖR',     al: (s) => s.sarjor,                     enCok: 100 }
];

export class SilahAtolyesi {
  constructor() {
    this.kok = $('#atolye');
    this.acik = false;
    this.silah = null;
    this.tecizhat = null;
    this.olaylar = {};        // { degisti(silahAnahtari, takviyeler), kapandi() }

    this._parcalar = {
      ad: $('#at-ad'),
      sinif: $('#at-sinif'),
      kunye: $('#at-kunye'),
      olcutler: $('#at-olcutler'),
      yuvalar: $('#at-yuvalar'),
      aciklama: $('#at-aciklama'),
      para: $('#at-para')
    };

    $('#at-kapat')?.addEventListener('click', () => this.kapat());
    this.kok?.addEventListener('mousedown', (ev) => {
      if (ev.target === this.kok) this.kapat();
      ev.stopPropagation();
    });
    this.kok?.addEventListener('click', (ev) => ev.stopPropagation());
    this._tus = (ev) => this._tusIsle(ev);

    this._olcutSatirlari = [];
    this._olcutleriKur();
  }

  _olcutleriKur() {
    const kutu = this._parcalar.olcutler;
    if (!kutu) return;
    kutu.replaceChildren();
    for (const o of OLCUTLER) {
      const dolgu = el('i', { class: 'ao-dolgu' });
      const onizleme = el('i', { class: 'ao-onizleme' });
      const deger = el('b', { class: 'ao-deger', metin: '—' });
      const satir = el('div', { class: 'at-olcut' },
        el('span', { class: 'ao-ad', metin: o.ad }),
        el('div', { class: 'ao-cubuk' }, onizleme, dolgu),
        deger
      );
      kutu.append(satir);
      this._olcutSatirlari.push({ tanim: o, satir, dolgu, onizleme, deger });
    }
  }

  /** @param {import('../weapons/Weapon.js').Silah} silah */
  ac(silah, tecizhat) {
    if (!silah || !this.kok) return false;
    const tanim = SILAHLAR[silah.anahtar];
    if (!tanim || tanim.sarjorsuz || tanim.tur !== 'atesli') return false;

    this.acik = true;
    this.silah = silah;
    this.tecizhat = tecizhat;
    this._ciz();
    /* katmanGoster display:block veriyor; atölye flex düzen
       kullanıyor, o yüzden görünürlük burada elle yönetilir. */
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
    /* Odaklı düğme aria-hidden bir kabın içinde kalamaz:
       tarayıcı erişilebilirlik uyarısı veriyordu. Önce odak
       bırakılır. */
    if (this.kok.contains(document.activeElement)) document.activeElement.blur?.();
    this.kok.classList.add('gizli');
    this.kok.setAttribute('aria-hidden', 'true');
    clearTimeout(this._gizleme);
    this._gizleme = setTimeout(() => {
      if (!this.acik) this.kok.style.display = 'none';
    }, 220);
    window.removeEventListener('keydown', this._tus, true);
    ses.arayuz('geri');
    this.olaylar.kapandi?.();
  }

  /* HATA: atölye ESC ve Y'yi kendi pencere dinleyicisinde
     yakalayıp kapanıyordu; aynı karede Cephe de aynı tuşu
     okuyup DURAKLATMA menüsünü açıyor (ya da atölyeyi tekrar
     açıyor) idi. Tuşlar artık yalnızca Cephe'de işlenir;
     burada sadece panelin içine sızmaları engellenir. */
  _tusIsle(ev) {
    if (!this.acik) return;
    if (ev.code === 'Escape' || ev.code === 'KeyY') ev.preventDefault();
  }

  /* ------------------------------------------------------------
     Çizim
     ------------------------------------------------------------ */
  get _takili() {
    return [...(oyun.kunye.takili?.[this.silah.anahtar] ?? [])];
  }

  _ciz() {
    const anahtar = this.silah.anahtar;
    const tanim = SILAHLAR[anahtar];
    const takili = this._takili;
    const hesap = silahiHesapla(anahtar, takili);

    this._parcalar.ad.textContent = tanim.ad;
    this._parcalar.sinif.textContent = SINIF_ADI[tanim.sinif] ?? tanim.sinif;
    this._parcalar.kunye.innerHTML = '';
    const kunyeler = [
      ['SINIF', SINIF_ADI[tanim.sinif] ?? tanim.sinif],
      ['KAPASİTE', hesap.sarjor + ' FİŞEK'],
      ['ATIŞ MODU', (tanim.atisModlari ?? []).length + ' MOD'],
      ['MERMİ HIZI', (hesap.mermiHizi ?? 0) + ' M/SN'],
      ['TAKILI PARÇA', takili.length + ' / ' + TAKVIYE_YUVALARI.length]
    ];
    for (const [k, v] of kunyeler) {
      this._parcalar.kunye.append(
        el('div', { class: 'at-kunye-satir' },
          el('span', { metin: k }), el('b', { metin: String(v) }))
      );
    }

    this._olcutleriGuncelle(hesap, null);
    this._yuvalariCiz(hesap, takili);
    this._parcalar.para.textContent = sayiBicim(oyun.kunye.para) + ' ₺';
    this._parcalar.aciklama.textContent = tanim.aciklama ?? '';
  }

  _olcutleriGuncelle(hesap, onizlemeHesap) {
    for (const s of this._olcutSatirlari) {
      const o = s.tanim;
      const ham = o.al(hesap);
      const oran = kistir(o.ters ? 1 - ham / o.enCok : ham / o.enCok, 0, 1);
      s.dolgu.style.width = (oran * 100).toFixed(1) + '%';
      s.deger.textContent = o.ad === 'ÇEVİKLİK'
        ? Math.round(ham * 100) + '%'
        : (ham >= 100 ? Math.round(ham) : (Math.round(ham * 100) / 100));

      if (!onizlemeHesap) {
        s.onizleme.style.width = '0%';
        s.satir.classList.remove('artis', 'azalis');
        continue;
      }
      const yeniHam = o.al(onizlemeHesap);
      const yeniOran = kistir(o.ters ? 1 - yeniHam / o.enCok : yeniHam / o.enCok, 0, 1);
      const fark = yeniOran - oran;
      s.satir.classList.toggle('artis', fark > 0.004);
      s.satir.classList.toggle('azalis', fark < -0.004);
      /* Ön izleme çubuğu: iyileşmede dolgunun ÜSTÜNE, kayıpta
         dolgunun İÇİNE kadar uzanır. */
      s.onizleme.style.width = (Math.max(oran, yeniOran) * 100).toFixed(1) + '%';
      if (fark < 0) {
        s.dolgu.style.width = (yeniOran * 100).toFixed(1) + '%';
        s.onizleme.style.width = (oran * 100).toFixed(1) + '%';
      }
    }
  }

  _yuvalariCiz(hesap, takili) {
    const kutu = this._parcalar.yuvalar;
    kutu.replaceChildren();
    const anahtar = this.silah.anahtar;
    const uyumlu = uyumluTakviyeler(anahtar);
    const yuvaDurumu = yuvalaraDagit(takili);

    for (const yuva of TAKVIYE_YUVALARI) {
      const parcalar = uyumlu.filter((t) => t.yuva === yuva.anahtar);
      if (!parcalar.length) continue;

      const takiliParca = yuvaDurumu[yuva.anahtar];
      const basliksatir = el('div', { class: 'at-yuva-ust' },
        el('b', { metin: yuva.ad }),
        el('span', { class: 'at-yuva-durum',
          metin: takiliParca ? (TAKVIYELER[takiliParca]?.ad ?? '') : 'BOŞ' })
      );
      const satir = el('div', { class: 'at-yuva-satir' });

      /* "BOŞ" düğmesi: yuvadaki parçayı çıkarır. */
      const bos = el('button', {
        class: 'at-parca bos' + (takiliParca ? '' : ' secili'), type: 'button'
      },
        el('span', { class: 'ap-ikon', metin: '—' }),
        el('span', { class: 'ap-ad', metin: 'BOŞ' })
      );
      bos.addEventListener('click', () => this._parcaSec(yuva.anahtar, null));
      bos.addEventListener('mouseenter', () => this._onizle(yuva.anahtar, null,
        'Yuvayı boş bırak.'));
      bos.addEventListener('mouseleave', () => this._onizlemeyiBitir());
      satir.append(bos);

      for (const t of parcalar) {
        const sahip = oyun.takviyeSahip(anahtar, t.anahtar);
        const secili = takiliParca === t.anahtar;
        const alinabilir = !sahip && oyun.kunye.para >= t.fiyat;
        const dugme = el('button', {
          class: 'at-parca'
            + (secili ? ' secili' : '')
            + (sahip ? '' : (alinabilir ? ' satinalinabilir' : ' kilitli')),
          type: 'button'
        },
          el('span', { class: 'ap-ikon', metin: t.ad.slice(0, 1) }),
          el('span', { class: 'ap-ad', metin: t.ad }),
          sahip ? null : el('span', { class: 'ap-fiyat', metin: sayiBicim(t.fiyat) + ' ₺' })
        );
        dugme.addEventListener('click', () => {
          if (!sahip) { this._satinAl(t); return; }
          this._parcaSec(yuva.anahtar, secili ? null : t.anahtar);
        });
        dugme.addEventListener('mouseenter', () => this._onizle(
          yuva.anahtar, secili ? null : t.anahtar,
          t.aciklama + (sahip ? '' : `  ·  ${sayiBicim(t.fiyat)} ₺ — tıkla, satın al`)
        ));
        dugme.addEventListener('mouseleave', () => this._onizlemeyiBitir());
        satir.append(dugme);
      }

      kutu.append(el('div', { class: 'at-yuva' }, basliksatir, satir));
    }
  }

  /* ------------------------------------------------------------
     Etkileşim
     ------------------------------------------------------------ */
  _onizle(yuva, yeniParca, metin) {
    if (!this.acik) return;
    this._parcalar.aciklama.textContent = metin ?? '';
    const takili = this._takili.filter((a) => TAKVIYELER[a]?.yuva !== yuva);
    if (yeniParca) takili.push(yeniParca);
    const simdi = silahiHesapla(this.silah.anahtar, this._takili);
    const sonra = silahiHesapla(this.silah.anahtar, takili);
    this._olcutleriGuncelle(simdi, sonra);
  }

  _onizlemeyiBitir() {
    if (!this.acik) return;
    this._olcutleriGuncelle(silahiHesapla(this.silah.anahtar, this._takili), null);
    this._parcalar.aciklama.textContent = SILAHLAR[this.silah.anahtar]?.aciklama ?? '';
  }

  _satinAl(t) {
    if (!oyun.paraHarca(t.fiyat)) {
      ses.arayuz('hata');
      this._parcalar.aciklama.textContent = 'Paran yetmiyor.';
      return;
    }
    oyun.takviyeAl(this.silah.anahtar, t.anahtar);
    ses.arayuz('satinAlma');
    /* Satın alınan parça doğrudan takılır. */
    this._parcaSec(t.yuva, t.anahtar);
  }

  _parcaSec(yuva, parcaAnahtari) {
    const anahtar = this.silah.anahtar;
    const yeni = this._takili.filter((a) => TAKVIYELER[a]?.yuva !== yuva);
    if (parcaAnahtari) yeni.push(parcaAnahtari);

    oyun.takiliAyarla(anahtar, yeni);
    const silah = this.tecizhat?.takviyeleriUygula(anahtar, yeni);
    if (silah) this.silah = silah;
    ses.arayuz('sec');
    this._ciz();
    this.olaylar.degisti?.(anahtar, yeni);
  }
}
