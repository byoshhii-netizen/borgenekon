/* ============================================================
   BORGENEKON — oyun içi arayüz
   Can, zırh, silah kutusu, envanter şeridi, görev paneli,
   nişangâh, isabet göstergesi, öldürme akışı, bildirimler,
   hasar sayıları, dalga duyurusu, performans göstergesi.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { $, el, kistir, karistir, sayiBicim, sureBicim } from '../core/Utils.js';
import { KUCUK } from '../weapons/Icons.js';

export class HUD {
  constructor(motor) {
    this.motor = motor;
    this.kok = $('#hud');

    /* --- öğe referansları --- */
    this.e = {
      nisangah: $('#nisangah'),
      isabet: $('#isabet-isareti'),
      hasarVinyet: $('#hasar-vinyet'),
      kanKatman: $('#kan-katman'),

      gorevBaslik: $('#gorev-baslik'),
      gorevDalga: $('#gorev-dalga'),
      gorevKill: $('#gorev-kill'),
      gorevSizan: $('#gorev-sizan'),
      gorevIlerleme: $('#gorev-ilerleme-dolgu'),

      para: $('#hud-para'),
      saat: $('#hud-saat'),
      hava: $('#hud-hava'),
      havaIkon: $('#hud-hava-ikon'),
      firarUyari: $('#firar-uyari'),
      firarSure: $('#firar-sure'),
      firarDolgu: $('#firar-dolgu'),
      paraKutu: $('.para-kutu'),
      dalgaSayac: $('#dalga-sayac'),
      dalgaSure: $('#dalga-sure'),

      canDolgu: $('#can-dolgu'),
      canGecikme: $('#can-gecikme'),
      canDeger: $('#can-deger'),
      zirhDolgu: $('#zirh-dolgu'),

      silahKutu: $('#silah-kutu'),
      silahSilueti: $('#silah-silueti'),
      silahAd: $('#silah-ad'),
      silahSarjor: $('#silah-sarjor'),
      silahYedek: $('#silah-yedek'),
      silahAtisModu: $('#silah-atis-modu'),
      reloadGosterge: $('#reload-gostergesi'),
      reloadDolgu: $('#reload-dolgu'),

      envanter: $('#envanter-seridi'),
      harita: $('#hud-harita'),
      killAkisi: $('#kill-akisi'),
      bildirimler: $('#bildirimler'),
      altyazi: $('#altyazi'),
      sigaraBar: $('#sigara-bar'),
      sigaraDolgu: $('#sigara-dolgu'),
      sigaraEtiket: $('#sigara-etiket'),
      durusKutu: $('#durus-kutu'),
      durusIkon: $('#durus-ikon'),
      durusMetin: $('#durus-metin'),
      etkilesim: $('#etkilesim'),
      etkilesimMetin: $('#etkilesim-metin'),
      havaDestek: $('#hava-destek'),
      havaDestekMetin: $('#hava-destek-metin')
    };

    this._sonSilahAnahtari = null;
    this._sonCan = 100;
    this._gecikmeCan = 100;
    this._killOgeleri = [];
    this._hasarSayilari = [];
    this._durbunKatman = null;
    this._perfKutu = null;
    this._envanterKur();
    this._durbunKur();
    this._perfKur();

    ayarlar.dinle('degisti', ({ anahtar }) => this._ayarUygula(anahtar));
    ayarlar.dinle('toplu', () => this._ayarUygula());
    this._ayarUygula();
  }

  /* ------------------------------------------------------------ */
  goster(gorunur = true) {
    this.kok.classList.toggle('aktif', gorunur);
  }
  sinematikGizle(gizle) {
    this.kok.classList.toggle('sinematik-gizle', gizle);
  }

  _ayarUygula(anahtar = null) {
    const tur = ayarlar.al('nisangahTuru');
    this.e.nisangah.classList.toggle('gizli-nisangah', tur === 'kapali');
    this.e.nisangah.classList.toggle('nokta-yok', tur === 'daire' || tur === 'artı');
    // çember türü: dört çizgiyi gizle, nokta büyüt
    this.e.nisangah.dataset.tur = tur;
    if (tur === 'nokta') {
      this.e.nisangah.querySelectorAll('.n-cizgi').forEach((n) => n.style.display = 'none');
      this.e.nisangah.querySelector('.n-nokta').style.display = 'block';
      this.e.nisangah.querySelector('.n-nokta').style.width = '4px';
      this.e.nisangah.querySelector('.n-nokta').style.height = '4px';
      this.e.nisangah.querySelector('.n-nokta').style.margin = '-2px 0 0 -2px';
    } else {
      this.e.nisangah.querySelectorAll('.n-cizgi').forEach((n) => n.style.display = '');
      const nokta = this.e.nisangah.querySelector('.n-nokta');
      nokta.style.display = tur === 'daire' ? 'block' : '';
      nokta.style.width = ''; nokta.style.height = ''; nokta.style.margin = '';
    }

    this.e.harita.style.display = ayarlar.al('minimapGoster') ? '' : 'none';
    this.e.killAkisi.style.display = ayarlar.al('killAkisi') ? '' : 'none';
    if (this._perfKutu) this._perfKutu.style.display = ayarlar.al('fpsGoster') ? '' : 'none';
    document.querySelector('.hud-sag-ust')?.classList.toggle('perf-kaydir', !!ayarlar.al('fpsGoster'));
  }

  /* ------------------------------------------------------------
     Envanter şeridi
     ------------------------------------------------------------ */
  _envanterKur() {
    this.e.envanter.innerHTML = '';
    this._envanterYuvalari = [];
    for (const no of [1, 2, 3, 4, 5]) {
      const yuva = el('div', { class: 'env-yuva yok' },
        el('span', { class: 'ey-tus', metin: String(no) }),
        el('span', { class: 'ey-ikon' }),
        el('span', { class: 'ey-ad', metin: '—' })
      );
      this.e.envanter.append(yuva);
      this._envanterYuvalari.push(yuva);
    }
  }

  envanteriGuncelle(serit) {
    serit.forEach((s, i) => {
      const yuva = this._envanterYuvalari[i];
      if (!yuva) return;
      yuva.classList.toggle('yok', !s.var);
      yuva.classList.toggle('aktif', !!s.aktif);
      yuva.querySelector('.ey-ad').textContent = s.var ? s.ad : '—';
      const ikon = yuva.querySelector('.ey-ikon');
      const yeniIkon = s.ikon ? KUCUK[s.ikon] ?? '' : '';
      if (ikon.dataset.ikon !== s.ikon) {
        ikon.innerHTML = yeniIkon;
        ikon.dataset.ikon = s.ikon ?? '';
      }
    });
  }

  /* ------------------------------------------------------------
     Dürbün katmanı
     ------------------------------------------------------------ */
  _durbunKur() {
    this._durbunKatman = el('div', {
      stil: {
        position: 'fixed', inset: '0', zIndex: '19', pointerEvents: 'none',
        opacity: '0', transition: 'opacity 90ms linear',
        background: 'radial-gradient(circle at 50% 50%, transparent 0 24vh, rgba(2,3,4,.985) 25vh)'
      }
    },
      el('div', {
        stil: {
          position: 'absolute', left: '50%', top: '50%',
          width: '48vh', height: '48vh', transform: 'translate(-50%,-50%)',
          borderRadius: '50%', boxShadow: 'inset 0 0 90px rgba(0,0,0,.85)'
        }
      }),
      // artı tel
      el('div', { stil: { position: 'absolute', left: '50%', top: '26%', width: '1.5px', height: '21%', background: 'rgba(14,16,14,.92)', transform: 'translateX(-50%)' } }),
      el('div', { stil: { position: 'absolute', left: '50%', bottom: '26%', width: '1.5px', height: '21%', background: 'rgba(14,16,14,.92)', transform: 'translateX(-50%)' } }),
      el('div', { stil: { position: 'absolute', top: '50%', left: '26%', height: '1.5px', width: '21%', background: 'rgba(14,16,14,.92)', transform: 'translateY(-50%)' } }),
      el('div', { stil: { position: 'absolute', top: '50%', right: '26%', height: '1.5px', width: '21%', background: 'rgba(14,16,14,.92)', transform: 'translateY(-50%)' } }),
      el('div', { stil: { position: 'absolute', left: '50%', top: '50%', width: '3px', height: '3px', marginLeft: '-1.5px', marginTop: '-1.5px', background: 'rgba(14,16,14,.95)', borderRadius: '50%' } })
    );
    // mil çizgileri
    for (let i = 1; i <= 5; i++) {
      const g = i % 2 === 0 ? '2.2%' : '1.2%';
      this._durbunKatman.append(el('div', {
        stil: {
          position: 'absolute', left: '50%', top: `calc(50% + ${i * 2.6}vh)`,
          width: g, height: '1.3px', background: 'rgba(14,16,14,.8)', transform: 'translateX(-50%)'
        }
      }));
    }
    document.body.append(this._durbunKatman);
  }

  /* ------------------------------------------------------------
     Performans göstergesi
     ------------------------------------------------------------ */
  _perfKur() {
    this._perfKutu = el('div', { class: 'perf-gosterge' },
      el('div', {}, 'FPS ', el('b', { id: 'perf-fps', metin: '0' })),
      el('div', {}, 'KARE ', el('b', { id: 'perf-ms', metin: '0' }), ' ms'),
      el('div', {}, 'ÇİZİM ', el('b', { id: 'perf-cizim', metin: '0' })),
      el('div', {}, 'ÜÇGEN ', el('b', { id: 'perf-ucgen', metin: '0' }))
    );
    this.kok.append(this._perfKutu);
    this._perf = {
      fps: this._perfKutu.querySelector('#perf-fps'),
      ms: this._perfKutu.querySelector('#perf-ms'),
      cizim: this._perfKutu.querySelector('#perf-cizim'),
      ucgen: this._perfKutu.querySelector('#perf-ucgen')
    };
  }

  /* ------------------------------------------------------------
     Güncelleme
     ------------------------------------------------------------ */
  guncelle(dt, veri) {
    const { oyuncu, silah, tecizhat, dalgalar, para, etkilesim, zaman,
            zamanSistemi, firar } = veri;

    /* --- can --- */
    const canOran = kistir(oyuncu.can / oyuncu.enFazlaCan, 0, 1);
    this.e.canDolgu.style.width = (canOran * 100) + '%';
    this.e.canDolgu.classList.toggle('az', canOran < 0.3);
    this.e.canDeger.textContent = Math.ceil(oyuncu.can);
    this._gecikmeCan = Math.min(this._gecikmeCan, oyuncu.can);
    if (oyuncu.can > this._gecikmeCan) this._gecikmeCan = karistir(this._gecikmeCan, oyuncu.can, dt * 3);
    this.e.canGecikme.style.width = (kistir(this._gecikmeCan / oyuncu.enFazlaCan, 0, 1) * 100) + '%';

    const zirhOran = oyuncu.enFazlaZirh > 0 ? kistir(oyuncu.zirh / oyuncu.enFazlaZirh, 0, 1) : 0;
    this.e.zirhDolgu.style.width = (zirhOran * 100) + '%';

    /* --- düşük can efekti --- */
    // can %55'in altına inince göz kararmaya başlar, %10'da neredeyse kapanır
    const tehlike = kistir(1 - canOran / 0.55, 0, 1);
    const cokme = oyuncu.cokme ? kistir(oyuncu.cokme.t / 1.1, 0, 1) : 0;
    this.motor.kanDurumu(Math.max(tehlike * 0.92, cokme));
    this.e.kanKatman.style.opacity = tehlike * 0.5;

    /* --- silah kutusu --- */
    if (silah) {
      const h = silah.hudVerisi();
      if (this._sonSilahAnahtari !== silah.anahtar) {
        this._sonSilahAnahtari = silah.anahtar;
        this.e.silahSilueti.innerHTML = KUCUK[h.ikon] ?? '';
        this.e.silahKutu.classList.remove('degisti');
        void this.e.silahKutu.offsetWidth;
        this.e.silahKutu.classList.add('degisti');
      }
      this.e.silahAd.textContent = h.ad;
      this.e.silahSarjor.textContent = h.sarjor;
      this.e.silahYedek.textContent = h.yedek;
      this.e.silahSarjor.classList.toggle('bos', h.bos);
      this.e.silahAtisModu.textContent = h.atisModu;

      this.e.reloadGosterge.classList.toggle('gizli', !h.sarjorDegistiriyor);
      if (h.sarjorDegistiriyor) {
        this.e.reloadDolgu.style.width = (kistir(h.sarjorIlerleme, 0, 1) * 100) + '%';
      }

      /* --- nişangâh yayılması --- */
      const yayilma = 5 + h.sacilma * 5.5;
      this.e.nisangah.style.setProperty('--yayilma', yayilma.toFixed(1) + 'px');
      // nişan alırken nişangâhı gizle
      const nisanda = h.nisanOrani > 0.55;
      this.e.nisangah.style.opacity = nisanda ? 0 : 1;

      /* --- dürbün --- */
      this._durbunKatman.style.opacity = h.durbunEkrani ? 1 : 0;
      this.motor.vinyet(h.durbunEkrani ? 0.1 : karistir(0.32, 0.5, h.nisanOrani));
    }

    /* --- envanter --- */
    if (tecizhat) this.envanteriGuncelle(tecizhat.seritVerisi());

    /* --- görev paneli --- */
    if (dalgalar) {
      this.e.gorevDalga.textContent = dalgalar.dalga;
      this.e.gorevKill.textContent = dalgalar.oldurulen;
      const sinir = ayarlar.zorluk.sizmaSiniri;
      this.e.gorevSizan.textContent = `${dalgalar.sizan} / ${sinir}`;
      this.e.gorevSizan.classList.toggle('kotu', dalgalar.sizan > 0);
      const kalan = dalgalar.dalgaToplam > 0
        ? 1 - (dalgalar.dogacakKalan + dalgalar.aktifSayi) / dalgalar.dalgaToplam : 0;
      this.e.gorevIlerleme.style.width = (kistir(kalan, 0, 1) * 100) + '%';

      if (dalgalar.dalgaDurumu === 'ara' && dalgalar.araSuresi > 0) {
        this.e.dalgaSayac.classList.remove('gizli');
        this.e.dalgaSure.textContent = Math.ceil(dalgalar.araSuresi) + ' sn';
      } else {
        this.e.dalgaSayac.classList.add('gizli');
      }
    }

    /* --- para --- */
    if (para !== undefined) {
      const yeni = sayiBicim(para);
      if (this.e.para.textContent !== yeni) {
        this.e.para.textContent = yeni;
      }
    }

    /* --- saat ve hava --- */
    if (zamanSistemi) {
      const sm = zamanSistemi.saatMetni;
      if (this.e.saat.textContent !== sm) this.e.saat.textContent = sm;
      const hb = zamanSistemi.havaBilgisi;
      if (this.e.hava.textContent !== hb.ad) {
        this.e.hava.textContent = hb.ad;
        this.e.havaIkon.textContent = hb.ikon;
      }
    }

    /* --- firar sayacı --- */
    if (firar && firar.aktif) {
      this.e.firarUyari.classList.remove('gizli');
      const k = Math.max(0, firar.kalan);
      const dk = Math.floor(k / 60), sn = Math.floor(k % 60);
      this.e.firarSure.textContent = `${String(dk).padStart(2, '0')}:${String(sn).padStart(2, '0')}`;
      this.e.firarDolgu.style.width = (kistir(k / firar.toplam, 0, 1) * 100) + '%';
    } else {
      this.e.firarUyari.classList.add('gizli');
    }

    /* --- etkileşim --- */
    /* duruş göstergesi: yalnız ayakta değilken görünür */
    if (oyuncu) {
      const yat = oyuncu.yatiyor;
      const egik = oyuncu.egilmekIstiyor;
      const yan = Math.abs(oyuncu.yanEgim ?? 0) > 0.25
        ? ((oyuncu.yanEgim > 0 ? ' · SAĞA YASLI' : ' · SOLA YASLI')) : '';
      const metin = yat ? 'YATIYOR' : (egik ? 'EĞİLMİŞ' : 'AYAKTA');
      const gorunur = yat || egik || yan !== '';
      this.e.durusKutu.classList.toggle('gorunur', gorunur);
      if (gorunur) {
        this.e.durusIkon.textContent = yat ? '▬' : (egik ? '◆' : '▲');
        this.e.durusMetin.textContent = metin + yan;
      }
    }

    this.sigaraBari(silah?.sigaraDurum ?? null);

    if (etkilesim) {
      this.e.etkilesim.classList.remove('gizli');
      this.e.etkilesimMetin.textContent = etkilesim;
    } else {
      this.e.etkilesim.classList.add('gizli');
    }

    /* --- hasar sayıları --- */
    this._hasarSayilariGuncelle(dt);

    /* --- performans --- */
    if (ayarlar.al('fpsGoster') && this._perf) {
      const o = this.motor.olcumler;
      this._perf.fps.textContent = o.fps;
      this._perf.fps.className = o.fps >= 55 ? '' : (o.fps >= 30 ? 'orta' : 'kotu');
      this._perf.ms.textContent = o.kareSuresi.toFixed(1);
      this._perf.cizim.textContent = o.cizimCagri;
      this._perf.ucgen.textContent = sayiBicim(o.ucgen);
    }
  }

  /* ------------------------------------------------------------
     Olaylar
     ------------------------------------------------------------ */
  isabetIsareti(oldurme = false, kafa = false) {
    if (!ayarlar.al('isabetGostergesi')) return;
    const n = this.e.isabet;
    n.classList.remove('goster', 'oldurme');
    void n.offsetWidth;
    n.classList.add('goster');
    if (oldurme || kafa) n.classList.add('oldurme');
  }

  hasarAldi(yon) {
    this.e.hasarVinyet.style.opacity = 0.75;
    setTimeout(() => { this.e.hasarVinyet.style.opacity = 0; }, 90);

    if (!ayarlar.al('dusmanIsareti') || !yon) return;
    // yön göstergesi: ekran kenarında kısa bir çizgi
    const kam = this.motor.kamera;
    const yerel = yon.clone().applyQuaternion(kam.quaternion.clone().invert());
    const aci = Math.atan2(yerel.x, -yerel.z);
    const gosterge = el('div', {
      stil: {
        position: 'absolute', left: '50%', top: '50%',
        width: '3px', height: '46px',
        marginLeft: '-1.5px', marginTop: '-23px',
        background: 'linear-gradient(180deg, rgba(239,81,55,.95), rgba(239,81,55,0))',
        transformOrigin: '50% 128px',
        transform: `rotate(${aci + Math.PI}rad) translateY(-105px)`,
        transition: 'opacity 700ms ease', opacity: '1', pointerEvents: 'none'
      }
    });
    this.kok.append(gosterge);
    setTimeout(() => { gosterge.style.opacity = '0'; }, 420);
    setTimeout(() => gosterge.remove(), 1200);
  }

  hasarSayisi(dunyaKonumu, miktar, kafa = false) {
    if (!ayarlar.al('hasarSayilari')) return;
    const n = el('div', {
      class: 'hasar-sayi' + (kafa ? ' kafa' : ''),
      metin: Math.round(miktar)
    });
    this.kok.append(n);
    this._hasarSayilari.push({ n, konum: dunyaKonumu.clone(), omur: 0 });
    setTimeout(() => n.remove(), 800);
  }

  _hasarSayilariGuncelle(dt) {
    const kam = this.motor.kamera;
    const g = window.innerWidth, y = window.innerHeight;
    for (let i = this._hasarSayilari.length - 1; i >= 0; i--) {
      const h = this._hasarSayilari[i];
      h.omur += dt;
      if (h.omur > 0.78) { this._hasarSayilari.splice(i, 1); continue; }
      const p = h.konum.clone().project(kam);
      if (p.z > 1) { h.n.style.display = 'none'; continue; }
      h.n.style.display = '';
      h.n.style.left = ((p.x * 0.5 + 0.5) * g) + 'px';
      h.n.style.top = ((-p.y * 0.5 + 0.5) * y) + 'px';
    }
  }

  killAkisiEkle({ tur, odul, kafa = false, silah = '' }) {
    if (!ayarlar.al('killAkisi')) return;
    const n = el('div', { class: 'kill-oge' + (kafa ? ' kafa' : '') },
      el('span', { class: 'ko-tur', metin: (kafa ? '⊙ ' : '') + tur }),
      el('span', { class: 'ko-odul', metin: '+' + sayiBicim(odul) + ' ₺' })
    );
    this.e.killAkisi.prepend(n);
    this._killOgeleri.push(n);
    if (this._killOgeleri.length > 5) {
      const eski = this._killOgeleri.shift();
      eski.classList.add('cikis');
      setTimeout(() => eski.remove(), 340);
    }
    setTimeout(() => {
      n.classList.add('cikis');
      setTimeout(() => {
        n.remove();
        const i = this._killOgeleri.indexOf(n);
        if (i >= 0) this._killOgeleri.splice(i, 1);
      }, 340);
    }, 4200);

    // para artış animasyonu
    this.e.paraKutu.classList.remove('artis');
    void this.e.paraKutu.offsetWidth;
    this.e.paraKutu.classList.add('artis');
  }

  /** Karakterin kendi sesi: ekranın altında kısa bir satır. */
  altyazi(metin, sure = 2000) {
    const e = this.e.altyazi;
    if (!e) return;
    e.textContent = metin;
    e.classList.add('gorunur');
    clearTimeout(this._altyaziZaman);
    this._altyaziZaman = setTimeout(() => e.classList.remove('gorunur'), sure);
  }

  /** Sigara nefes / atma barı. */
  sigaraBari(durum) {
    const b = this.e.sigaraBar;
    if (!b) return;
    if (!durum || !durum.dalVar || (durum.nefes < 0.02 && durum.atmaBar < 0.02)) {
      b.classList.add('gizli');
      return;
    }
    b.classList.remove('gizli');
    const atiyor = durum.atmaBar > durum.nefes;
    this.e.sigaraEtiket.textContent = atiyor ? 'AT' : 'NEFES';
    this.e.sigaraDolgu.style.width = ((atiyor ? durum.atmaBar : durum.nefes) * 100) + '%';
  }

  /** Birlikten telsiz/komut sesi — kısa, soluk bir satır. */
  birlikSesi(ad, metin) {
    this.bildirim(ad, metin, 'birlik');
  }

  /**
   * "Basılı tut" ilerleme çubuğu (cephane alma gibi işler).
   * @param {string} metin
   * @param {number} oran 0-1
   */
  ilerlemeGoster(metin, oran) {
    const kok = this._tutKok ??= $('#tut-ilerleme');
    if (!kok) return;
    kok.classList.remove('gizli');
    const etiket = this._tutMetin ??= $('#tut-ilerleme-metin');
    const dolgu = this._tutDolgu ??= $('#tut-ilerleme-dolgu');
    if (etiket && etiket.textContent !== metin) etiket.textContent = metin;
    if (dolgu) dolgu.style.width = Math.round(Math.max(0, Math.min(1, oran)) * 100) + '%';
  }

  ilerlemeGizle() {
    const kok = this._tutKok ??= $('#tut-ilerleme');
    kok?.classList.add('gizli');
  }

  /**
   * Hava desteği hazırlık çubuğu.
   * @param {number} oran 0-1
   * @param {boolean} gorevde destek şu anda havada mı
   */
  havaSayaciGuncelle(oran, gorevde = false) {
    const kok = this._havaSayacKok ??= $('#hava-sayac');
    if (!kok) return;
    const dolgu = this._havaSayacDolgu ??= $('#hava-sayac-dolgu');
    const metin = this._havaSayacMetin ??= $('#hava-sayac-metin');

    const yuzde = Math.round(Math.max(0, Math.min(1, oran)) * 100);
    if (dolgu && this._sonHavaYuzde !== yuzde) {
      dolgu.style.width = yuzde + '%';
      this._sonHavaYuzde = yuzde;
    }
    const hazir = yuzde >= 100 && !gorevde;
    const anahtar = gorevde ? 'gorevde' : (hazir ? 'hazir' : 'dolu');
    if (this._sonHavaDurum === anahtar) return;
    this._sonHavaDurum = anahtar;

    kok.classList.toggle('hazir', hazir);
    kok.classList.toggle('gorevde', gorevde);
    if (metin) {
      metin.textContent = gorevde ? 'HAVA UNSURU GÖREVDE'
        : (hazir ? 'HAVA DESTEĞİ HAZIR' : 'HAVA DESTEĞİ');
    }
  }

  bildirim(metin, altMetin = '', tur = '') {
    const n = el('div', { class: 'bildirim ' + tur },
      metin,
      altMetin ? el('small', { metin: altMetin }) : null
    );
    this.e.bildirimler.append(n);
    ses.arayuz(tur === 'uyari' ? 'hata' : 'bildirim');
    setTimeout(() => {
      n.classList.add('cikis');
      setTimeout(() => n.remove(), 320);
    }, 2600);
    return n;
  }

  dalgaDuyurusu(dalga, altMetin = '') {
    const n = el('div', { class: 'dalga-duyuru' },
      el('div', { class: 'dd-ust', metin: 'DÜŞMAN HAREKETİ' }),
      el('div', { class: 'dd-ana', metin: 'DALGA ' + dalga }),
      el('div', { class: 'dd-alt', metin: altMetin })
    );
    this.kok.append(n);
    ses.arayuz('dalga');
    setTimeout(() => n.remove(), 2700);
  }

  havaDestegiGoster(metin, gorunur = true) {
    this.e.havaDestek.classList.toggle('gizli', !gorunur);
    if (metin) this.e.havaDestekMetin.textContent = metin;
  }

  gorevBasligi(metin) {
    this.e.gorevBaslik.textContent = metin;
  }

  temizle() {
    this.e.killAkisi.innerHTML = '';
    this.e.bildirimler.innerHTML = '';
    this._killOgeleri.length = 0;
    for (const h of this._hasarSayilari) h.n.remove();
    this._hasarSayilari.length = 0;
    this.e.hasarVinyet.style.opacity = 0;
    this.e.kanKatman.style.opacity = 0;
    this.motor.kanDurumu(0);
  }
}
