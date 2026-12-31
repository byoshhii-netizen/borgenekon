/* ============================================================
   BORGENEKON — oyun içi arayüz
   Can, zırh, silah kutusu, envanter şeridi, görev paneli,
   nişangâh, isabet göstergesi, öldürme akışı, bildirimler,
   hasar sayıları, dalga duyurusu, performans göstergesi.
   ============================================================ */

import { KONUSAN } from '../entities/Devinim.js';
import { DurbunEkrani } from './Durbun.js';
import { oyun } from '../core/GameState.js';
import { vitrin } from './Vitrin.js';
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { tusAdi } from '../core/Input.js';
import { gecikme } from '../core/Ping.js';
import { AVATAR_KOMUTAN as AVATAR_GENERAL } from './Dialogue.js';
import { ses } from '../core/Audio.js';
import { $, el, bpSimge, kistir, karistir, sayiBicim, sureBicim, paraYaz } from '../core/Utils.js';
import { KUCUK } from '../weapons/Icons.js';

/* ------------------------------------------------------------
   DOM yazma koruyucuları

   HUD her karede ~30 DOM özelliği yazıyordu. Değer aynı olsa
   bile yazmak tarayıcıya stil/yerleşim işi çıkarıyor; yoğun
   anlarda kare süresine gözle görülür bir yük biniyordu.
   Aşağıdaki yardımcılar yalnızca gerçekten değişeni yazar.
   ------------------------------------------------------------ */
function metinYaz(d, deger) {
  if (!d) return;
  const m = String(deger);
  if (d.__sonMetin === m) return;
  d.__sonMetin = m;
  d.textContent = m;
}
/** Sınıfın canlandırmasını baştan başlatır; sayfayı o anda yeniden dizdirmez. */
function yenidenOynat(d, sinif) { if (!d) return; d.classList.remove(sinif); cancelAnimationFrame(d.__oynat); d.__oynat = requestAnimationFrame(() => { d.__oynat = requestAnimationFrame(() => d.classList.add(sinif)); }); }
function genislikYaz(d, oran) {
  if (!d) return;
  const y = Math.round(oran * 1000) / 10;
  if (d.__sonGenislik === y) return;
  d.__sonGenislik = y;
  d.style.width = y + '%';
}
function stilYaz(d, ozellik, deger) {
  if (!d) return;
  const anahtar = '__stil_' + ozellik;
  if (d[anahtar] === deger) return;
  d[anahtar] = deger;
  d.style[ozellik] = deger;
}
function sinifYaz(d, sinif, acik) {
  if (!d) return;
  const anahtar = '__sinif_' + sinif;
  if (d[anahtar] === acik) return;
  d[anahtar] = acik;
  d.classList.toggle(sinif, acik);
}

/** Oyuncunun yapacağı bir şey olmayan haberler: hiç yazılmaz. */
const SUSAN = new Set(['HAVA UNSURU GÖREVDE', 'HAVA DESTEĞİ GELDİ', 'HAVA DESTEĞİ HAKKI KAZANILDI', 'HAVA DESTEĞİ HAZIR', 'TAARRUZ UÇAĞI HAZIR', 'TELSİZ ÇAĞRISI', 'TELSİZ YAYINI', 'TELSİZ',
  'BİRLİK HUZURSUZ', 'BİRLİK TOPARLANDI', 'HAT TEMASTA', 'TAKVİYE YOLDA', 'KIDEMLİ GELİYOR', 'DÜŞMAN ÇEKİLİYOR', 'KUZGUN ÇEKİLİYOR', 'KAMERA SUSTU', 'BASKIN', 'ÖDENEK', 'ORDUYA KATILDI', 'GANİMET', 'SU İÇİLDİ', 'ZARLEMENT', 'KUZGUN HATTA YAKLAŞIYOR', 'KIŞLADAN TAKVİYE', 'KOL DAĞILDI', 'HÜCRE SORUMLUSU ETKİSİZ']);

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
      gorevGunDurum: $('#gorev-gun-durum'),
      gorevKill: $('#gorev-kill'),
      gorevSizan: $('#gorev-sizan'),

      para: $('#hud-para'), bp: $('#hud-bp'),
      saat: $('#hud-saat'),
      hava: $('#hud-hava'),
      havaIkon: $('#hud-hava-ikon'),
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
    this._perfSeviyeUygula();
  }

  /* ------------------------------------------------------------
     Envanter şeridi
     ------------------------------------------------------------ */
  _envanterKur() {
    this.e.envanter.innerHTML = '';
    this._envanterYuvalari = [];
    for (const no of [1, 2, 3, 4, 5]) {
      const ad = el('span', { class: 'ey-ad', metin: '—' });
      const ikon = el('span', { class: 'ey-ikon' });
      const yuva = el('div', { class: 'env-yuva yok' },
        el('span', { class: 'ey-tus', metin: String(no) }),
        ikon, ad
      );
      this.e.envanter.append(yuva);
      /* Referanslar bir kez tutulur: eskiden her karede beş yuva
         için querySelector çağrılıyordu. */
      this._envanterYuvalari.push({ yuva, ad, ikon });
    }
  }

  /** Simge, silahın gerçek modelinden çıkar; takılı parçalar da
      görünür. (Eskiden on silah aynı tüfek çizimini paylaşıyor,
      çayın ve kahvenin simgesi hiç yoktu.) */
  _simge(kap, anahtar, takili = [], ikon = null) {
    if (!anahtar) { kap.replaceChildren(); return; } if (anahtar === 'bicak') anahtar = 'bicak:' + (oyun.kunye.bicak ?? 'sungu');
    const v = vitrin();
    /* erzak küçük ve karanlık bir gölge olarak okunmuyordu: kendi fotoğrafı konur */
    if (v && /^(durbun|olcer|cay|kahve|sargi|sigara|molotof|elbombasi|dinamit|c4|mayinp?)$/.test(anahtar)) { const im = document.createElement('img'); im.alt = ''; im.className = anahtar === 'durbun' ? 'renkli koyu' : 'renkli'; im.src = v.resim(anahtar, [], { en: 150, boy: 100, aci: -0.35, egim: 0.12, yakin: anahtar === 'sigara' ? 0.86 : 1 }); kap.replaceChildren(im); return; }
    if (!v || anahtar === 'el') { kap.innerHTML = KUCUK[ikon] ?? ''; return; }
    try { v.siluetKoy(kap, anahtar, takili); } catch (e) { console.warn('[simge]', e); kap.innerHTML = KUCUK[ikon] ?? ''; }
  }

  envanteriGuncelle(serit) {
    for (let i = 0; i < serit.length; i++) {
      const y = this._envanterYuvalari[i];
      if (!y) continue;
      const s = serit[i];
      sinifYaz(y.yuva, 'yok', !s.var);
      sinifYaz(y.yuva, 'aktif', !!s.aktif);
      metinYaz(y.ad, s.var ? (s.adet > 1 ? `${s.ad} ×${s.adet}` : s.ad) : '');
      const im = s.anahtar ? s.anahtar + (s.anahtar === 'bicak' ? oyun.kunye.bicak : '') + (s.takili ?? []).join() : '';
      if (y.ikon.dataset.ikon !== im) { y.ikon.dataset.ikon = im; this._simge(y.ikon, s.anahtar, s.takili, s.ikon); }
    }
  }

  /* ------------------------------------------------------------
     Dürbün katmanı
     ------------------------------------------------------------ */
  _durbunKur() { this.durbun = new DurbunEkrani(); this._durbunKatman = this.durbun.kok; }

  /* ------------------------------------------------------------
     Performans göstergesi
     ------------------------------------------------------------ */
  _perfKur() {
    /* Performans paneli: FPS, kare süresi, %1 kötü kare, çizim
       çağrıları, üçgen sayısı, bellek, otomatik kalite kademesi,
       ping ve kare süresi grafiği. Detay seviyesi ayarlardan
       seçilir; kapalıyken hiç güncellenmez. */
    this._kareGecmisi = new Float32Array(160);
    this._kareGecmisiIndis = 0;

    const satir = (etiket, id) => el('div', { class: 'pg-satir' },
      el('span', { class: 'pg-etiket', metin: etiket }),
      el('b', { id, metin: '—' })
    );

    this._perfGrafik = el('canvas', { class: 'pg-grafik', width: 160, height: 38 });

    this._perfKutu = el('div', { class: 'perf-gosterge' },
      el('div', { class: 'pg-fps' },
        el('b', { id: 'perf-fps', metin: '0' }),
        el('span', { class: 'pg-birim', metin: 'FPS' })
      ),
      el('div', { class: 'pg-govde' },
        satir('KARE', 'perf-ms'),
        satir('%1 KÖTÜ', 'perf-dusuk'),
        satir('ÇİZİM', 'perf-cizim'),
        satir('ÜÇGEN', 'perf-ucgen'),
        satir('DOKU', 'perf-doku'),
        satir('BELLEK', 'perf-bellek'),
        satir('KALİTE', 'perf-kalite'),
        satir('ÇÖZÜNÜRLÜK', 'perf-coz')
      ),
      this._perfGrafik,
      el('div', { class: 'pg-ping' },
        el('span', { class: 'pg-etiket', metin: 'PING' }),
        el('b', { id: 'perf-ping', metin: '—' })
      )
    );
    this.kok.append(this._perfKutu);

    const q = (id) => this._perfKutu.querySelector('#' + id);
    this._perf = {
      fps: q('perf-fps'),
      ms: q('perf-ms'),
      dusuk: q('perf-dusuk'),
      cizim: q('perf-cizim'),
      ucgen: q('perf-ucgen'),
      doku: q('perf-doku'),
      bellek: q('perf-bellek'),
      kalite: q('perf-kalite'),
      coz: q('perf-coz'),
      ping: q('perf-ping'),
      satirlar: {
        ms: q('perf-ms')?.parentElement,
        dusuk: q('perf-dusuk')?.parentElement,
        cizim: q('perf-cizim')?.parentElement,
        ucgen: q('perf-ucgen')?.parentElement,
        doku: q('perf-doku')?.parentElement,
        bellek: q('perf-bellek')?.parentElement,
        kalite: q('perf-kalite')?.parentElement,
        coz: q('perf-coz')?.parentElement
      },
      pingKutu: this._perfKutu.querySelector('.pg-ping')
    };
  }

  /** Göstergenin hangi satırlarının görüneceğini seviyeye göre ayarlar. */
  _perfSeviyeUygula() {
    const seviye = ayarlar.al('performansGosterge') ?? 'kapali';
    const acik = seviye !== 'kapali';
    if (this._perfKutu) this._perfKutu.style.display = acik ? '' : 'none';
    document.querySelector('.hud-sag-ust')?.classList.toggle('perf-kaydir', acik);
    if (!acik || !this._perf) return;

    const goster = (d, g) => { if (d) d.style.display = g ? '' : 'none'; };
    const s = this._perf.satirlar;
    goster(s.ms, seviye !== 'sade');
    goster(s.dusuk, seviye !== 'sade');
    goster(s.cizim, seviye === 'detay');
    goster(s.ucgen, seviye === 'detay');
    goster(s.doku, seviye === 'detay');
    goster(s.bellek, seviye === 'detay');
    goster(s.kalite, seviye === 'detay');
    goster(s.coz, seviye === 'detay');
    goster(this._perfGrafik, !!ayarlar.al('kareGrafigi') && seviye !== 'sade');
    goster(this._perf.pingKutu, !!ayarlar.al('pingGoster'));
    this._perfKutu.classList.toggle('sade', seviye === 'sade');
  }

  /** Kare süresi grafiğini çizer. */
  _perfGrafigiCiz() {
    const tuval = this._perfGrafik;
    if (!tuval || tuval.style.display === 'none') return;
    const c = this._perfGrafikC ?? (this._perfGrafikC = tuval.getContext('2d'));
    const g = tuval.width, y = tuval.height;
    c.clearRect(0, 0, g, y);
    c.fillStyle = 'rgba(6,10,8,.55)';
    c.fillRect(0, 0, g, y);

    /* 16,7 ms (60 FPS) çizgisi referans olarak çizilir. */
    const enFazla = 50;    // ms — grafiğin tavanı
    const cizgi60 = y - (16.7 / enFazla) * y;
    c.strokeStyle = 'rgba(226,184,87,.35)';
    c.beginPath(); c.moveTo(0, cizgi60); c.lineTo(g, cizgi60); c.stroke();

    const n = this._kareGecmisi.length;
    for (let i = 0; i < n; i++) {
      const v = this._kareGecmisi[(this._kareGecmisiIndis + i) % n];
      if (!v) continue;
      const h = Math.min(y, (v / enFazla) * y);
      c.fillStyle = v > 33 ? '#e05a3c' : (v > 20 ? '#e0b43c' : '#6fcf6a');
      c.fillRect((i / n) * g, y - h, Math.max(1, g / n), h);
    }
  }

  /** Her karede çağrılır: ölçümleri toplar ve paneli günceller. */
  _perfGuncelle(dt) {
    const seviye = ayarlar.al('performansGosterge') ?? 'kapali';

    /* Kare süreleri gösterge kapalıyken de toplanır: düşük kare
       uyarısı ve otomatik kalite için gerekli. */
    const ms = dt * 1000;
    this._kareGecmisi[this._kareGecmisiIndis] = ms;
    this._kareGecmisiIndis = (this._kareGecmisiIndis + 1) % this._kareGecmisi.length;

    if (ayarlar.al('pingGoster')) {
      gecikme.guncelle(dt, Number(ayarlar.al('pingAraligi')) || 5);
    }

    /* --- düşük kare hızı uyarısı --- */
    if (ayarlar.al('dusukKareUyarisi')) {
      const yavas = dt > 1 / 28;
      this._yavasSure = yavas ? (this._yavasSure ?? 0) + dt : 0;
      this._uyariSogumasi = Math.max(0, (this._uyariSogumasi ?? 0) - dt);
      if (this._yavasSure > 5 && this._uyariSogumasi <= 0) {
        this._yavasSure = 0;
        this._uyariSogumasi = 60;
        this.bildirim('KARE HIZI DÜŞÜK',
          'Ayarlar → Grafik: gölge kalitesini ve çözünürlük ölçeğini düşür', 'uyari');
      }
    }

    if (seviye === 'kapali' || !this._perf) return;

    /* Panel saniyede 5 kez tazelenir: her karede DOM yazmak
       göstergenin kendisini pahalı hâle getiriyordu. */
    this._perfTazeleme = (this._perfTazeleme ?? 1) + dt;
    if (this._perfTazeleme < 0.2) return;
    this._perfTazeleme = 0;

    const o = this.motor.olcumler;
    metinYaz(this._perf.fps, o.fps);
    this._perf.fps.className = o.fps >= 55 ? '' : (o.fps >= 30 ? 'orta' : 'kotu');

    if (seviye !== 'sade') {
      metinYaz(this._perf.ms, o.kareSuresi.toFixed(1) + ' ms' + (seviye === 'detay' ? ` · kart ${this.motor._gpuMs?.toFixed(1) ?? '?'} · işlemci ${(this.motor._islemci ?? 0).toFixed(1)}` : ''));
      /* %1 kötü kare: son 160 karenin en yavaş %1'i. Ortalama
         FPS iyi görünse bile takılmaları burada görürsün. */
      const sirali = Array.from(this._kareGecmisi).filter((v) => v > 0).sort((a, b) => b - a);
      const kotu = sirali.length ? sirali[Math.min(sirali.length - 1, Math.floor(sirali.length * 0.01))] : 0;
      metinYaz(this._perf.dusuk, kotu ? Math.round(1000 / kotu) + ' FPS' : '—');
      this._perf.dusuk.className = kotu && kotu < 25 ? '' : (kotu < 40 ? 'orta' : 'kotu');
      this._perfGrafigiCiz();
    }

    if (seviye === 'detay') {
      metinYaz(this._perf.cizim, o.cizimCagri);
      metinYaz(this._perf.ucgen, sayiBicim(o.ucgen));
      const bilgi = this.motor.render?.info;
      metinYaz(this._perf.doku, bilgi ? bilgi.memory.textures : '—');
      const bellek = performance?.memory?.usedJSHeapSize;
      metinYaz(this._perf.bellek, bellek ? Math.round(bellek / 1048576) + ' MB' : '—');
      const kademe = this.motor._okKademe ?? 0;
      metinYaz(this._perf.kalite, kademe === 0
        ? (ayarlar.al('hazirAyar') ?? 'özel').toUpperCase()
        : 'OTO −' + kademe);
      metinYaz(this._perf.coz, (this.motor._sonPg ?? 0) + '×' + (this.motor._sonPy ?? 0));
    }

    if (ayarlar.al('pingGoster')) {
      metinYaz(this._perf.ping, gecikme.metin);
      this._perf.ping.className = gecikme.sinif;
    }
  }

  /* ------------------------------------------------------------
     Güncelleme
     ------------------------------------------------------------ */
  /** İtibar ve ilişki çubukları; değişince kısa bir an artı eksi yazar. */
  itibarYaz(v, ad, il, ilAd) {
    const k = this._ik ??= { kutu: $('#itibar-kutu'), a: $('#ik-itibar'), b: $('#ik-iliski') }; if (!k.kutu) return; if (k.kutu.hidden) k.kutu.hidden = false; const x = `${Math.round(v)}|${ad}|${Math.round(il)}|${ilAd}`; if (x === k.son) return; k.son = x;
    k.a.querySelector('i').style.width = kistir(v, 2, 100) + '%'; k.a.querySelector('strong').textContent = ad; k.a.dataset.hal = v < 30 ? 'kotu' : v < 55 ? 'orta' : 'iyi'; this._iliskiCiz(k.b, il, ilAd);
  }
  /** İki uçlu gösterge: sol uç düşman, sağ uç dost; ibre bugünkü yer. */
  _iliskiCiz(n, v, ad, renk = null) { n.querySelector('i').style.left = `${(kistir(v, -100, 100) + 100) / 2}%`; n.querySelector('strong').textContent = ad; n.dataset.hal = renk ?? (v < -15 ? 'kotu' : v < 15 ? 'orta' : 'iyi'); }
  kasraqYaz(il, ad, ittifak, fetih) { const k = this._ik; if (!k) return; const n = k.c ??= $('#ik-kasraq'), x = `${Math.round(il)}|${ad}|${ittifak}|${fetih}`; if (!n || k.sonK === x) return; k.sonK = x; this._iliskiCiz(n, fetih ? 100 : il, ittifak === 'volk' ? 'Volkarya ile birlik' : ad, ittifak === 'volk' ? 'kotu' : ittifak === 'biz' || fetih ? 'iyi' : null); }
  itibarOynat(hangi, f) { const k = this._ik?.[hangi === 'itibar' ? 'a' : hangi === 'kasraq' ? 'c' : 'b'], b = k?.querySelector('b'); if (!b || Math.abs(f) < 0.5) return; b.textContent = (f > 0 ? '+' : '−') + Math.max(1, Math.round(Math.abs(f))); b.className = f > 0 ? 'arti' : 'eksi'; void b.offsetWidth; b.classList.add('acik'); }
  guncelle(dt, veri) {
    const { oyuncu, silah, tecizhat, dalgalar, para, etkilesim, zaman,
            zamanSistemi } = veri;

    /* --- can --- */
    const canOran = kistir(oyuncu.can / oyuncu.enFazlaCan, 0, 1);
    genislikYaz(this.e.canDolgu, canOran);
    sinifYaz(this.e.canDolgu, 'az', canOran < 0.3);
    metinYaz(this.e.canDeger, Math.ceil(oyuncu.can));
    this._gecikmeCan = Math.min(this._gecikmeCan, oyuncu.can);
    if (oyuncu.can > this._gecikmeCan) this._gecikmeCan = karistir(this._gecikmeCan, oyuncu.can, dt * 3);
    genislikYaz(this.e.canGecikme, kistir(this._gecikmeCan / oyuncu.enFazlaCan, 0, 1));

    const zirhOran = oyuncu.enFazlaZirh > 0 ? kistir(oyuncu.zirh / oyuncu.enFazlaZirh, 0, 1) : 0;
    genislikYaz(this.e.zirhDolgu, zirhOran);

    /* --- düşük can efekti --- */
    // can %55'in altına inince göz kararmaya başlar, %10'da neredeyse kapanır
    const tehlike = kistir(1 - canOran / 0.55, 0, 1);
    const cokme = oyuncu.cokme ? kistir(oyuncu.cokme.t / 1.1, 0, 1) : 0;
    this.motor.kanDurumu(oyuncu.cokme ? 0.22 : Math.max(tehlike * 0.92, cokme));
    stilYaz(this.e.kanKatman, 'opacity', (tehlike * 0.5).toFixed(3));

    /* --- silah kutusu --- */
    if (silah) {
      const h = silah.hudVerisi();
      const im = silah.anahtar + (silah.anahtar === 'bicak' ? oyun.kunye.bicak : '') + h.takili.join();
      if (this._sonSilahAnahtari !== im) {
        this._sonSilahAnahtari = im;
        this._simge(this.e.silahSilueti, silah.anahtar, h.takili, h.ikon);
        yenidenOynat(this.e.silahKutu, 'degisti');
      }
      const elBos = silah.anahtar === 'el' || !!silah.alet; /* boş elin mermisi, atış modu olmaz */
      metinYaz(this.e.silahAd, elBos && !silah.alet ? 'BOŞ EL' : h.ad);
      metinYaz(this.e.silahSarjor, elBos ? '' : h.sarjor);
      metinYaz(this.e.silahYedek, elBos ? '' : h.yedek);
      sinifYaz(this.e.silahSarjor, 'bos', !!h.bos);
      metinYaz(this.e.silahAtisModu, elBos ? '' : h.atisModu);

      sinifYaz(this.e.reloadGosterge, 'gizli', !h.sarjorDegistiriyor);
      if (h.sarjorDegistiriyor) {
        genislikYaz(this.e.reloadDolgu, kistir(h.sarjorIlerleme, 0, 1));
      }

      /* --- nişangâh yayılması ---
         HATA: yayılma uydurma bir katsayıyla (5 + saçılma*5.5)
         çiziliyordu; gerçek saçılma koninin ekrandaki karşılığının
         yarısı kadardı. Bu yüzden mermiler "nişangâhın gösterdiği
         yere değil", çok daha dışına gidiyor gibi duruyordu.
         Artık FOV'dan gerçek piksel yarıçapı hesaplanıyor:
         nişangâh ne gösteriyorsa mermi oraya düşer. */
      const yariFov = ((this.motor?.kamera?.fov ?? 75) * 0.5) * Math.PI / 180;
      const yariYuk = (this.motor?._sonY      /* clientHeight sorulmaz: tarayıcıya o anda bütün sayfayı yeniden dizdirir */
        ?? window.innerHeight) * 0.5;
      const yayilma = 3 + Math.tan(Math.min(h.sacilma, 25) * Math.PI / 180)
        / Math.max(0.05, Math.tan(yariFov)) * yariYuk;
      const yayilmaMetni = yayilma.toFixed(1) + 'px';
      if (this._sonYayilma !== yayilmaMetni) {
        this._sonYayilma = yayilmaMetni;
        this.e.nisangah.style.setProperty('--yayilma', yayilmaMetni);
      }
      // nişan alırken nişangâhı gizle
      const nisanda = h.nisanOrani > 0.55 || (h.kosuOrani ?? 0) > 0.35;      // koşarken namlu ortaya bakmaz
      stilYaz(this.e.nisangah, 'opacity', nisanda ? '0' : '1');

      /* --- dürbün --- */
      this.durbun.guncelle(h, silah, dt); this.motor.durbunBulanik(h.durbunEkrani ? 0.405 : 0, 0.5 + this.durbun.tx, 0.5 - this.durbun.ty);
      this.motor.vinyet(h.durbunEkrani ? 0.1 : karistir(0.32, 0.5, h.nisanOrani));
    }

    /* --- envanter --- */
    if (tecizhat) this.envanteriGuncelle(tecizhat.seritVerisi());

    /* --- görev paneli --- */
    if (dalgalar) {
      /* "DALGA 7" yerine "SALI · 2. HAFTA" yazar; altında da
         günün durumu (temas var/yok, kaç baskın kaldı). */
      const tk = dalgalar.takvim;
      metinYaz(this.e.gorevDalga, tk ? tk.baslik : dalgalar.dalga);
      if (this.e.gorevGunDurum && tk) metinYaz(this.e.gorevGunDurum, tk.durumMetni);
      metinYaz(this.e.gorevKill, dalgalar.oldurulen);
      metinYaz(this.e.gorevSizan, dalgalar.sizan);
    }

    /* --- para --- */
    if (para !== undefined) { metinYaz(this.e.para, sayiBicim(para)); metinYaz(this.e.bp, sayiBicim(oyun.kunye.bp ?? 0)); if (!this._bpS) { this._bpS = true; this.e.bp?.before(bpSimge()); } }

    /* --- saat ve hava --- */
    if (zamanSistemi) {
      metinYaz(this.e.saat, zamanSistemi.saatMetni);
      const hb = zamanSistemi.havaBilgisi;
      if (this.e.hava.__sonMetin !== hb.ad) {
        metinYaz(this.e.hava, hb.ad);
        metinYaz(this.e.havaIkon, hb.ikon);
      }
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
        metinYaz(this.e.durusIkon, yat ? '▬' : (egik ? '◆' : '▲'));
        metinYaz(this.e.durusMetin, metin + yan);
      }
    }

    /* sigarada gösterge yok: göz kararır, öksürürsün */ this.sigaraBari((silah?.icecekDurum ? { dalVar: true, nefes: silah.icecekDurum.firlat ?? 0, atmaBar: 0, ad: 'FIRLAT' } : null));

    if (etkilesim) {
      this.e.etkilesim.classList.remove('gizli');
      metinYaz(this.e.etkilesimMetin, etkilesim); const dg = veri.etkilesimDiger, di = dg?.join('|') ?? ''; if (di !== this._etDiger) { this._etDiger = di; this._etEk ??= this.e.etkilesim.appendChild(Object.assign(document.createElement('div'), { className: 'etk-ek' })); this._etEk.replaceChildren(...(dg ?? []).map((m) => Object.assign(document.createElement('span'), { textContent: m }))); }
    } else {
      this.e.etkilesim.classList.add('gizli');
    }

    /* --- hasar sayıları --- */
    this._hasarSayilariGuncelle(dt);

    /* --- performans --- */
    this._perfGuncelle(dt);
  }

  /* ------------------------------------------------------------
     Olaylar
     ------------------------------------------------------------ */
  isabetIsareti(oldurme = false, kafa = false) {
    if (!ayarlar.al('isabetGostergesi')) return;
    const n = this.e.isabet;
    n.classList.toggle('oldurme', !!(oldurme || kafa));
    yenidenOynat(n, 'goster');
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
      el('span', { class: 'ko-odul', metin: '+' + paraYaz(odul) })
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
    yenidenOynat(this.e.paraKutu, 'artis');
  }

  /** Karakterin kendi sesi: ekranın altında kısa bir satır. */
  altyazi(metin, sure = 2000) {
    { const i = typeof metin === 'string' ? metin.indexOf(':') : -1; if (i > 1 && i < 34) { KONUSAN.ad = metin.slice(0, i).trim(); KONUSAN.bit = performance.now() + Math.min(sure, 500 + (metin.length - i) * 62); } }
    const e = this.e.altyazi;
    if (!e) return;
    if (ayarlar.al('altyaziGoster') === false) return;
    e.textContent = metin;
    e.classList.add('gorunur');
    clearTimeout(this._altyaziZaman);
    this._altyaziZaman = setTimeout(() => e.classList.remove('gorunur'), sure);
  }

  /* ------------------------------------------------------------
     General mesajı

     Harekâta her girişte açılan tam ekran diyalog sahnesi hem
     oyunu kesiyor hem de tıklama bekliyordu. Onun yerine oyun
     akarken ekranın altında beliren, kendiliğinden kapanan bir
     telsiz kartı gösterilir: oyuncu ilk saniyeden itibaren
     kontrolde kalır.
     ------------------------------------------------------------ */
  generalMesaji(metin, { sure = 3600, baslik = 'GENERAL', alt = 'ŞİFRELİ HAT' } = {}) {
    let k = this._generalKart;
    if (!k) {
      k = this._generalKart = el('div', { class: 'general-kart' },
        el('div', { class: 'gk-avatar', html: AVATAR_GENERAL }),
        el('div', { class: 'gk-govde' },
          el('div', { class: 'gk-ust' },
            el('b', { class: 'gk-ad' }),
            el('span', { class: 'gk-etiket' })
          ),
          el('p', { class: 'gk-metin' })
        ),
        el('div', { class: 'gk-sure' }, el('i'))
      );
      this.kok.append(k);
      this._generalParca = {
        ad: k.querySelector('.gk-ad'),
        etiket: k.querySelector('.gk-etiket'),
        metin: k.querySelector('.gk-metin'),
        sure: k.querySelector('.gk-sure i')
      };
    }
    const p = this._generalParca;
    p.ad.textContent = baslik;
    p.etiket.textContent = alt;
    p.metin.textContent = '';
    k.classList.remove('acik');
    void k.offsetWidth;
    k.classList.add('acik');

    /* Harf harf yazma.

       Kaç harf yazılacağı GEÇEN SÜREYE göre hesaplanır, sabit
       adımla değil: kare hızı düştüğünde zamanlayıcı seyrek
       çalışıyor ve yazı yarıda kalıyordu. Yazma, mesaj
       süresinin ilk üçte birinde tamamlanır. */
    clearInterval(this._generalYazma);
    clearTimeout(this._generalKapatma);
    const baslangic = performance.now();
    const yazmaSuresi = Math.max(400, sure * 0.34);
    p.metin.textContent = '';
    this._generalYazma = setInterval(() => {
      const oran = Math.min(1, (performance.now() - baslangic) / yazmaSuresi);
      const n = Math.ceil(metin.length * oran);
      p.metin.textContent = metin.slice(0, n);
      if (oran >= 1) clearInterval(this._generalYazma);
    }, 40);

    p.sure.style.transition = 'none';
    p.sure.style.width = '100%';
    void p.sure.offsetWidth;
    p.sure.style.transition = `width ${sure}ms linear`;
    p.sure.style.width = '0%';

    this._generalKapatma = setTimeout(() => {
      clearInterval(this._generalYazma);
      k.classList.remove('acik');
    }, sure);
  }

  generalMesajiKapat() {
    clearInterval(this._generalYazma);
    clearTimeout(this._generalKapatma);
    this._generalKart?.classList.remove('acik');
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
    this.e.sigaraEtiket.textContent = durum.ad ?? (atiyor ? 'AT' : 'NEFES');
    this.e.sigaraDolgu.style.width = ((atiyor ? durum.atmaBar : durum.nefes) * 100) + '%';
  }

  /** Askerin sana verdiği cevap: ekranın altında kısa bir satır. */
  birlikSesi(ad, metin) { this.altyazi(`${ad}: ${metin}`, 1800); }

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

  /** Sargı sarma çubuğu (sıhhiye paketi). */
  sargiBari(durum) {
    if (!durum || durum.bar <= 0.005) {
      if (this._sargiAcik) { this._sargiAcik = false; this.ilerlemeGizle(); }
      return;
    }
    this._sargiAcik = true;
    this.ilerlemeGoster('YARA SARILIYOR', durum.bar);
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

  /**
   * Taarruz uçağı (U) göstergesi.
   * @param {number} oran hazırlık oranı 0-1
   * @param {boolean} gorevde uçak şu an havada mı
   * @param {number} kalanSure görevdeyse kalan saniye
   */
  ucakSayaciGuncelle(oran, gorevde = false, kalanSure = 0, durum = '') {
    const kok = this._ucakKok ??= $('#ucak-sayac');
    if (!kok) return;
    const dolgu = this._ucakDolgu ??= $('#ucak-sayac-dolgu');
    const metin = this._ucakMetin ??= $('#ucak-sayac-metin');

    /* Görevdeyken çubuk KALAN SÜREYİ gösterir: uçağın daha ne
       kadar sahada olduğu görünsün. */
    const yuzde = gorevde ? 100 : Math.round(Math.max(0, Math.min(1, oran)) * 100);
    if (dolgu && this._sonUcakYuzde !== yuzde) {
      dolgu.style.width = yuzde + '%';
      this._sonUcakYuzde = yuzde;
    }
    const hazir = yuzde >= 100 && !gorevde;
    const anahtar = gorevde ? 'gorevde:' + durum
      : (hazir ? 'hazir' : 'dolu');
    if (this._sonUcakDurum === anahtar) return;
    this._sonUcakDurum = anahtar;
    kok.classList.toggle('hazir', hazir);
    kok.classList.toggle('gorevde', gorevde);
    if (metin) {
      metin.textContent = gorevde
        ? (durum || 'Uçak görevde').toLocaleUpperCase('tr-TR')
        : (hazir ? 'TAARRUZ UÇAĞI HAZIR' : 'TAARRUZ UÇAĞI');
    }
  }

  /** Sıhhiye çağrısı (Ş). gorev boşsa hazırlık çubuğu, doluysa ne yaptığı yazar. */
  sihhiyeGoster(oran, gorev = '') {
    const kok = this._sihKok ??= $('#sihhiye-sayac'); if (!kok) return; this._sihDolgu ??= $('#sihhiye-sayac-dolgu'); this._sihMetin ??= $('#sihhiye-sayac-metin'); this._sihTus ??= $('#sihhiye-sayac-tus');
    genislikYaz(this._sihDolgu, kistir(oran, 0, 1)); sinifYaz(kok, 'hazir', !gorev && oran >= 1); sinifYaz(kok, 'gorevde', !!gorev); metinYaz(this._sihMetin, gorev || (oran >= 1 ? 'SIHHİYE HAZIR' : 'SIHHİYE')); metinYaz(this._sihTus, tusAdi(ayarlar.al('sihhiyeCagir')));
  }

  /**
   * Ekranda HER AN TEK bildirim olur. Kartlar alt alta dizilmez: aynı
   * iş tazelenir, daha önemlisi eskisinin yerini alır, önemsizi sırada
   * bekler ve bayatlarsa hiç gösterilmez.
   * @param {string} anahtar aynı anahtarlı bildirim var olanı tazeler
   */
  bildirim(metin, altMetin = '', tur = '', sure = 2600, anahtar = '') {
    if (SUSAN.has(metin)) return null;
    const simdi = performance.now(), B = this._bil ??= { kart: null, sira: [], son: new Map() }, kim = anahtar || metin, a = B.kart;
    const is = { metin, altMetin, tur, sure: Math.min(sure, 4600), anahtar, kim, t: simdi, onem: tur === 'tehlike' ? 2 : tur === 'uyari' ? 1 : 0 };
    if (a && a.is.kim === kim) { this._bilYaz(a, is); return a; }
    /* aynı söz az önce söylendi */
    if (!anahtar && simdi - (B.son.get(kim) ?? -1e9) < 9000 && tur !== 'uyari') return null;
    if (a && simdi - a.is.t < 1100 && is.onem <= a.is.onem) { B.sira = B.sira.filter((q) => q.kim !== kim).concat(is).slice(-2); return null; }
    return this._bilGoster(is);
  }
  _bilGoster(is) {
    const B = this._bil, eski = B.kart; if (eski) { clearTimeout(eski._sayac); eski.remove(); }
    const n = B.kart = el('div', { class: 'bildirim ' + is.tur }, is.metin); this.e.bildirimler.append(n); B.son.set(is.kim, performance.now()); if (B.son.size > 60) B.son.delete(B.son.keys().next().value);
    if (!is.anahtar) ses.arayuz(is.tur === 'uyari' ? 'hata' : 'bildirim'); this._bilYaz(n, is); return n;
  }
  _bilYaz(n, is) {
    n.is = is; is.t = performance.now(); n.className = 'bildirim ' + is.tur; if (n.firstChild.nodeValue !== is.metin) n.firstChild.nodeValue = is.metin; let k = n.querySelector('small'); if (is.altMetin) { if (!k) n.append(k = el('small', {})); if (k.textContent !== is.altMetin) k.textContent = is.altMetin; } else k?.remove();
    clearTimeout(n._sayac); n._sayac = setTimeout(() => { n.classList.add('cikis'); setTimeout(() => { n.remove(); const B = this._bil; if (B.kart !== n) return; B.kart = null; const s = B.sira.pop(); B.sira.length = 0; if (s && performance.now() - s.t < 6000) this._bilGoster(s); }, 260); }, is.sure);
  }

  /** Gün başlığı: "SALI · 2. HAFTA / TEMAS BEKLENMİYOR". */
  gunDuyurusu(baslik, ana, altMetin = '') {
    const n = el('div', { class: 'dalga-duyuru gun' },
      el('div', { class: 'dd-ust', metin: baslik }),
      el('div', { class: 'dd-ana', metin: ana }),
      el('div', { class: 'dd-alt', metin: altMetin })
    );
    this.kok.append(n);
    ses.arayuz('bildirim');
    setTimeout(() => n.remove(), 4200);
  }

  dalgaDuyurusu(dalga, altMetin = '', gunBaslik = '') {
    const n = el('div', { class: 'dalga-duyuru' },
      el('div', { class: 'dd-ust', metin: gunBaslik || 'DÜŞMAN HAREKETİ' }),
      el('div', { class: 'dd-ana', metin: 'BASKIN' }),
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

  /** Görev panelindeki ilk satırın adı: cephede 'Gün', hikâyede 'Aşama'. */
  gorevKipi(ad) {
    this.kok.classList.toggle('hikayede', ad !== 'Gün');
  }

  gorevBasligi(metin) {
    metinYaz(this.e.gorevBaslik, metin);
  }

  temizle() {
    this.e.killAkisi.innerHTML = '';
    this.e.bildirimler.innerHTML = ''; if (this._bil) { this._bil.kart = null; this._bil.sira.length = 0; }
    this._killOgeleri.length = 0;
    for (const h of this._hasarSayilari) h.n.remove();
    this._hasarSayilari.length = 0;
    this.e.hasarVinyet.style.opacity = 0;
    this.e.kanKatman.style.opacity = 0;
    this.motor.kanDurumu(0);
  }
}
