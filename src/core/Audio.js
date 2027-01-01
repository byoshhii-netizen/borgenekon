/* ============================================================
   BORGENEKON — ses motoru
   Çatışma sesleri Web Audio API ile çalışma anında sentezlenir.
   Açık alan ve kapalı mekân akustiği konuma göre ayarlanır.
   ============================================================ */

import { ayarlar } from './Settings.js';
import { rastgele, kistir } from './Utils.js';
import { bankayiBagla } from './SesBankasi.js';

const DINAMIK = {
  gece:   { esik: -34, oran: 12, kazanc: 1.15 },
  tv:     { esik: -22, oran: 5,  kazanc: 1.0 },
  sinema: { esik: -12, oran: 2,  kazanc: 0.92 }
};

export class SesMotoru {
  constructor() {
    this.ctx = null;
    this.hazir = false;
    this.kanallar = {};
    this._gurultuTamponu = null;
    this._muzik = null;
    this._yankiTamponu = null;
    this._dunya = null;
    this._dinleyiciKonum = null;
    this._dinleyiciKapali = false;
    this._akustikDunya = null;
    this._akustikHucreX = null;
    this._akustikHucreY = null;
    this._akustikHucreZ = null;
  }

  /** Tarayıcı kuralı: kullanıcı etkileşiminden sonra çağrılmalı. */
  baslat() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { console.warn('Web Audio desteklenmiyor'); return; }
    this.ctx = new AC({ latencyHint: 'interactive' });

    // Ana zincir: kanallar -> kompresör -> ana kazanç -> çıkış
    this.kompresor = this.ctx.createDynamicsCompressor();
    this.anaKazanc = this.ctx.createGain();
    this.kompresor.connect(this.anaKazanc);
    this.anaKazanc.connect(this.ctx.destination);

    for (const ad of ['efekt', 'muzik', 'arayuz', 'diyalog']) {
      const g = this.ctx.createGain();
      g.connect(this.kompresor);
      this.kanallar[ad] = g;
    }

    // Yankı (convolution) — açık arazi
    this.yanki = this.ctx.createConvolver();
    this.yankiKazanc = this.ctx.createGain();
    this.yankiKazanc.gain.value = 0.28;
    this.yanki.buffer = this._duruYanki(2.4, 0.5);
    this.yanki.connect(this.yankiKazanc);
    this.yankiKazanc.connect(this.kompresor);

    this._gurultuTamponu = this._gurultuUret(2);
    this.hazir = true;
    this.sirenYukle();
    this.seviyeleriGuncelle();

    ayarlar.dinle('degisti', ({ anahtar }) => {
      if (anahtar.includes('Ses') || anahtar === 'dinamikAralik' || anahtar === 'silahYankisi') {
        this.seviyeleriGuncelle();
      }
    });
    ayarlar.dinle('toplu', () => this.seviyeleriGuncelle());
  }

  seviyeleriGuncelle() {
    if (!this.hazir) return;
    const d = DINAMIK[ayarlar.al('dinamikAralik')] ?? DINAMIK.tv;
    this.kompresor.threshold.value = d.esik;
    this.kompresor.ratio.value = d.oran;
    this.kompresor.attack.value = 0.004;
    this.kompresor.release.value = 0.22;
    this.anaKazanc.gain.value = d.kazanc;
    for (const ad of Object.keys(this.kanallar)) {
      this.kanallar[ad].gain.value = ayarlar.sesSeviyesi(ad);
    }
    this.yankiKazanc.gain.value = ayarlar.al('silahYankisi') ? 0.3 : 0.0;
  }

  /* ---------------- yardımcılar ---------------- */

  _gurultuUret(saniye) {
    const n = Math.floor(this.ctx.sampleRate * saniye);
    const tampon = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const v = tampon.getChannelData(0);
    for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1;
    return tampon;
  }

  /**
   * Dürtü yanıtı. Eskiden düz sönümlenen beyaz gürültüydü;
   * "teneke" bir yankı veriyordu. Artık erken yansımalar +
   * giderek yoğunlaşan, tizleri daha hızlı sönen dağınık kuyruk
   * üretiliyor — açık arazi akustiğine çok daha yakın.
   */
  _duruYanki(sure, bozulma) {
    const sr = this.ctx.sampleRate;
    const n = Math.floor(sr * sure);
    const tampon = this.ctx.createBuffer(2, n, sr);
    // erken yansımalar (ms cinsinden gecikmeler)
    const yansimalar = [11, 19, 27, 38, 53, 71, 96, 128, 167];
    for (let k = 0; k < 2; k++) {
      const v = tampon.getChannelData(k);
      let alcak = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const sonum = Math.pow(1 - t, 2.2 + bozulma * 1.8);
        const ham = (Math.random() * 2 - 1) * sonum;
        /* tek kutuplu alçak geçiren: zamanla tizler sönsün */
        const a = 0.34 + t * 0.5;
        alcak += (ham - alcak) * (1 - a);
        /* kuyruğun başı seyrek, sonu yoğun olsun */
        const yogunluk = Math.min(1, 0.12 + t * 4);
        v[i] = (Math.random() < yogunluk ? alcak : alcak * 0.25);
      }
      for (const ms of yansimalar) {
        const i = Math.floor(sr * ms / 1000) + (k ? 37 : 0);
        if (i < n) v[i] += (Math.random() * 2 - 1) * 0.55 * Math.pow(1 - i / n, 1.4);
      }
    }
    return tampon;
  }

  /**
   * Yumuşak doyum (soft-clip) eğrisi. Sentetik atış sesleri
   * "cılız" duruyordu çünkü hiç doğrusal olmayan bir aşama
   * yoktu: gerçek bir namlu patlaması mikrofonu doyurur.
   * @param {number} miktar 1..40
   */
  _doyumEgrisi(miktar = 12) {
    this.__doyum = this.__doyum || new Map();
    const a = Math.round(miktar);
    if (this.__doyum.has(a)) return this.__doyum.get(a);
    const n = 1024, egri = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      egri[i] = (1 + a) * x / (1 + a * Math.abs(x));
    }
    this.__doyum.set(a, egri);
    return egri;
  }

  _doyum(miktar = 12) {
    const d = this.ctx.createWaveShaper();
    d.curve = this._doyumEgrisi(miktar);
    d.oversample = '2x';
    return d;
  }

  _gurultuKaynak(hiz = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = this._gurultuTamponu;
    s.playbackRate.value = hiz;
    s.loop = true;
    return s;
  }

  /** 3B konumlandırıcı; konumsal ses kapalıysa basit kazanç döner. */
  _konum(konum, dinleyici) {
    if (!konum) return null;
    const p = this.ctx.createPanner();
    p.panningModel = ayarlar.al('konumsalSes') ? 'HRTF' : 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = 6;
    p.maxDistance = 650;
    p.rolloffFactor = 1.1;
    try {
      p.positionX.value = konum.x; p.positionY.value = konum.y; p.positionZ.value = konum.z;
    } catch { p.setPosition(konum.x, konum.y, konum.z); }
    return p;
  }

  /** Dinleyici konumunu kamera ile eşler. */
  dinleyiciGuncelle(konum, ileri, yukari, dunya = null) {
    if (!this.hazir) return;
    if (dunya) this._dunya = dunya;
    this._dinleyiciKonum = { x: konum.x, y: konum.y, z: konum.z };
    const hucreX = Math.floor(konum.x * 2);
    const hucreY = Math.floor(konum.y * 2);
    const hucreZ = Math.floor(konum.z * 2);
    if (this._akustikDunya !== this._dunya
      || hucreX !== this._akustikHucreX || hucreY !== this._akustikHucreY
      || hucreZ !== this._akustikHucreZ) {
      this._dinleyiciKapali = !!this._dunya?.akustikKapaliMi(konum.x, konum.y, konum.z);
      this._akustikDunya = this._dunya;
      this._akustikHucreX = hucreX;
      this._akustikHucreY = hucreY;
      this._akustikHucreZ = hucreZ;
    }
    const siren = this._siren;
    if (siren?.akustikFiltre && this.ctx.currentTime - siren.akustikGuncelleme > 0.1) {
      this._akustikUygula(
        this._akustikProfili(siren.konum), siren.akustikFiltre, siren.akustikKazanc
      );
      siren.akustikGuncelleme = this.ctx.currentTime;
    }
    const l = this.ctx.listener;
    try {
      l.positionX.value = konum.x; l.positionY.value = konum.y; l.positionZ.value = konum.z;
      l.forwardX.value = ileri.x; l.forwardY.value = ileri.y; l.forwardZ.value = ileri.z;
      l.upX.value = yukari.x; l.upY.value = yukari.y; l.upZ.value = yukari.z;
    } catch {
      l.setPosition(konum.x, konum.y, konum.z);
      l.setOrientation(ileri.x, ileri.y, ileri.z, yukari.x, yukari.y, yukari.z);
    }
  }

  _akustikProfili(konum) {
    if (!konum || !this._dinleyiciKonum) return null;
    const dx = konum.x - this._dinleyiciKonum.x;
    const dy = konum.y - this._dinleyiciKonum.y;
    const dz = konum.z - this._dinleyiciKonum.z;
    const uzaklik = Math.hypot(dx, dy, dz);
    const kaynakKapali = !!this._dunya?.akustikKapaliMi(konum.x, konum.y, konum.z);
    const duvarArkasinda = kaynakKapali !== this._dinleyiciKapali;
    const frekans = Math.max(850, 20000 * Math.exp(-uzaklik / 250));
    return {
      etkin: duvarArkasinda || frekans < 19500,
      frekans: duvarArkasinda ? Math.min(frekans, 680) : frekans,
      kazanc: duvarArkasinda ? 0.24 : 1
    };
  }

  _akustikUygula(profil, filtre, kazanc) {
    const t = this.ctx.currentTime;
    const frekans = profil?.frekans ?? 20000;
    const seviye = profil?.kazanc ?? 1;
    if (Math.abs(filtre.frequency.value - frekans) > 250) {
      filtre.frequency.setTargetAtTime(frekans, t, 0.12);
    }
    if (Math.abs(kazanc.gain.value - seviye) > 0.04) {
      kazanc.gain.setTargetAtTime(seviye, t, 0.12);
    }
  }

  /* ------------------------------------------------------------
     SES DOSYASI ALTYAPISI

     Projeye eklenen mp3/ogg/wav dosyalarını yükler ve çalar.
     Dosya yoksa sessizce vazgeçilir; oyun sentezlenmiş sesle
     çalışmaya devam eder. Böylece ses dosyaları isteğe bağlı
     kalır, eksik dosya oyunu bozmaz.
     ------------------------------------------------------------ */
  async dosyaYukle(yol) {
    this._tamponlar ??= new Map();
    if (this._tamponlar.has(yol)) return this._tamponlar.get(yol);

    const soz = (async () => {
      if (!this.ctx) return null;
      try {
        const cevap = await fetch(yol, { cache: 'force-cache' });
        if (!cevap.ok) throw new Error('bulunamadı: ' + cevap.status);
        const ham = await cevap.arrayBuffer();
        return await this.ctx.decodeAudioData(ham);
      } catch {
        return null;   // dosya yok: sorun değil
      }
    })();
    this._tamponlar.set(yol, soz);
    return soz;
  }

  /**
   * Tek seferlik ses dosyası çalar (diyalog, emir vb.).
   * @returns {Promise<boolean>} dosya bulunup çalındı mı
   */
  async dosyaCal(yol, { ses: seviye = 1, kanal = 'diyalog' } = {}) {
    if (!this.hazir) return false;
    const tampon = await this.dosyaYukle(yol);
    if (!tampon) return false;
    const kaynak = this.ctx.createBufferSource();
    kaynak.buffer = tampon;
    const g = this.ctx.createGain();
    g.gain.value = seviye;
    kaynak.connect(g).connect(this.kanallar[kanal] ?? this.kanallar.diyalog);
    kaynak.start();
    return true;
  }

  /** Listeden rastgele birini çalar (ilk bulunan dosya kazanır). */
  async rastgeleDosyaCal(yollar, secenek) {
    const karisik = [...yollar].sort(() => Math.random() - 0.5);
    for (const y of karisik) {
      if (await this.dosyaCal(y, secenek)) return true;
    }
    return false;
  }

  /**
   * Döngülü müzik dosyası. Çalıyorsa tekrar başlatmaz.
   * @returns {Promise<boolean>} dosya bulundu mu
   */
  async muzikDosyasi(yol, { ses: seviye = 0.85 } = {}) {
    if (!this.hazir) return false;
    if (this._dosyaMuzik?.yol === yol) return true;
    const tampon = await this.dosyaYukle(yol);
    if (!tampon) return false;

    this.muzikDosyasiniDurdur();
    this._muzikDurdur();            // sentezlenmiş müzik sussun

    const kaynak = this.ctx.createBufferSource();
    kaynak.buffer = tampon;
    kaynak.loop = true;
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(seviye, t + 1.6);
    kaynak.connect(g).connect(this.kanallar.muzik);
    kaynak.start();
    this._dosyaMuzik = { yol, kaynak, g };
    return true;
  }

  muzikDosyasiniDurdur(sonumMs = 900) {
    const m = this._dosyaMuzik;
    if (!m) return;
    this._dosyaMuzik = null;
    try {
      const t = this.ctx.currentTime;
      m.g.gain.cancelScheduledValues(t);
      m.g.gain.setValueAtTime(m.g.gain.value, t);
      m.g.gain.linearRampToValueAtTime(0, t + sonumMs / 1000);
      m.kaynak.stop(t + sonumMs / 1000 + 0.05);
    } catch { /* yoksay */ }
  }

  /* ------------------------------------------------------------
     SİREN — baskın alarmı
     Proje kökündeki siren.mp3 varsa onu çalar; yoksa sentezler.
     Sınır kapısına konumlandırılır, uzaklaştıkça kısılır.
     ------------------------------------------------------------ */
  async sirenYukle(yol = './siren.mp3') {
    if (this._sirenTampon !== undefined) return this._sirenTampon;
    this._sirenTampon = null;
    try {
      const cevap = await fetch(yol, { cache: 'force-cache' });
      if (!cevap.ok) throw new Error('bulunamadı');
      const ham = await cevap.arrayBuffer();
      this._sirenTampon = await this.ctx.decodeAudioData(ham);
      console.info('[BORGENEKON] siren.mp3 yüklendi');
    } catch (e) {
      this._sirenTampon = null;   // sentez kullanılacak
    }
    return this._sirenTampon;
  }

  /**
   * Sireni çalar; mesafe ve kapalı mekân akustiği uygulanır.
   * @param {THREE.Vector3|null} konum
   * @param {number} sure saniye
   */
  siren(konum = null, sure = 9) {
    if (!this.hazir) return null;
    this.sirenDurdur();

    const kazanc = this.ctx.createGain();
    kazanc.gain.value = 0;
    kazanc.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.4);

    const akustikFiltre = this.ctx.createBiquadFilter();
    akustikFiltre.type = 'lowpass';
    akustikFiltre.Q.value = 0.55;
    const akustikKazanc = this.ctx.createGain();
    this._akustikUygula(this._akustikProfili(konum), akustikFiltre, akustikKazanc);
    kazanc.connect(akustikFiltre);
    akustikFiltre.connect(akustikKazanc);
    let cikis = akustikKazanc;

    // Konumlandırma: uzakta ve kapalı mekândan dinlenince farklılaşır.
    if (konum) {
      const pan = this.ctx.createPanner();
      pan.panningModel = ayarlar.al('konumsalSes') ? 'HRTF' : 'equalpower';
      pan.distanceModel = 'inverse';
      pan.refDistance = 45;        // 45 m'ye kadar tam ses
      pan.maxDistance = 900;
      pan.rolloffFactor = 0.85;
      try {
        pan.positionX.value = konum.x; pan.positionY.value = konum.y + 6; pan.positionZ.value = konum.z;
      } catch { pan.setPosition(konum.x, konum.y + 6, konum.z); }
      cikis.connect(pan);
      cikis = pan;
    }
    cikis.connect(this.kanallar.efekt ?? this.kompresor);
    cikis.connect(this.yanki);

    const bitis = this.ctx.currentTime + sure;
    let kaynak;
    if (this._sirenTampon) {
      kaynak = this.ctx.createBufferSource();
      kaynak.buffer = this._sirenTampon;
      kaynak.loop = true;
      kaynak.connect(kazanc);
      kaynak.start();
    } else {
      // sentez: iki tonlu yükselip alçalan alarm
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      o1.type = 'sawtooth'; o2.type = 'square';
      const suz = this.ctx.createBiquadFilter();
      suz.type = 'lowpass'; suz.frequency.value = 1700; suz.Q.value = 1.1;
      const t0 = this.ctx.currentTime;
      for (let t = 0; t < sure; t += 2.6) {
        o1.frequency.setValueAtTime(420, t0 + t);
        o1.frequency.linearRampToValueAtTime(860, t0 + t + 1.3);
        o1.frequency.linearRampToValueAtTime(420, t0 + t + 2.6);
        o2.frequency.setValueAtTime(212, t0 + t);
        o2.frequency.linearRampToValueAtTime(432, t0 + t + 1.3);
        o2.frequency.linearRampToValueAtTime(212, t0 + t + 2.6);
      }
      const k2 = this.ctx.createGain();
      k2.gain.value = 0.32;
      o1.connect(suz); o2.connect(k2); k2.connect(suz);
      suz.connect(kazanc);
      o1.start(); o2.start();
      o1.stop(bitis + 0.3); o2.stop(bitis + 0.3);
      kaynak = o1;
    }

    kazanc.gain.setTargetAtTime(0, bitis - 1.2, 0.45);
    this._siren = {
      kaynak, kazanc, bitis, akustikFiltre, akustikKazanc, konum,
      akustikGuncelleme: this.ctx.currentTime
    };
    setTimeout(() => this.sirenDurdur(), sure * 1000 + 600);
    return this._siren;
  }

  /** Nefes verme / duman üfleme. */
  nefes(konum = null) {
    if (!this.hazir) return;
    const t0 = this.ctx.currentTime;
    const kaynak = this.ctx.createBufferSource();
    kaynak.buffer = this._gurultuTamponu;
    kaynak.playbackRate.value = 0.55;
    const suz = this.ctx.createBiquadFilter();
    suz.type = 'bandpass'; suz.frequency.value = 760; suz.Q.value = 0.65;
    const k = this.ctx.createGain();
    k.gain.setValueAtTime(0.0001, t0);
    k.gain.exponentialRampToValueAtTime(0.1, t0 + 0.09);
    k.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
    kaynak.connect(suz); suz.connect(k);
    this._bagla(k, 'efekt', konum, 0.1);
    kaynak.start(t0); kaynak.stop(t0 + 1);
  }

  /** Öksürük — fazla kaçırınca. */
  oksuruk(konum = null) {
    if (!this.hazir) return;
    const t0 = this.ctx.currentTime;
    const zamanlar = [0, 0.33, 0.62, 0.98];
    for (const g of zamanlar) {
      const kaynak = this.ctx.createBufferSource();
      kaynak.buffer = this._gurultuTamponu;
      kaynak.playbackRate.value = 0.78 + Math.random() * 0.25;
      const suz = this.ctx.createBiquadFilter();
      suz.type = 'bandpass';
      suz.frequency.setValueAtTime(420, t0 + g);
      suz.frequency.exponentialRampToValueAtTime(190, t0 + g + 0.22);
      suz.Q.value = 2.1;
      const k = this.ctx.createGain();
      k.gain.setValueAtTime(0.0001, t0 + g);
      k.gain.exponentialRampToValueAtTime(0.38, t0 + g + 0.025);
      k.gain.exponentialRampToValueAtTime(0.0001, t0 + g + 0.3);
      // boğuk gövde tonu
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(128, t0 + g);
      o.frequency.exponentialRampToValueAtTime(74, t0 + g + 0.2);
      const ok = this.ctx.createGain();
      ok.gain.setValueAtTime(0.0001, t0 + g);
      ok.gain.exponentialRampToValueAtTime(0.2, t0 + g + 0.03);
      ok.gain.exponentialRampToValueAtTime(0.0001, t0 + g + 0.26);
      kaynak.connect(suz); suz.connect(k);
      o.connect(ok);
      this._bagla(k, 'efekt', konum, 0.18);
      this._bagla(ok, 'efekt', konum, 0.18);
      kaynak.start(t0 + g); kaynak.stop(t0 + g + 0.35);
      o.start(t0 + g); o.stop(t0 + g + 0.3);
    }
  }

  /** Karakterin kısa sözlü tepkisi (sentez: boğuk homurtu). */
  tepki(tur = 'kotu', konum = null) {
    if (!this.hazir) return;
    const t0 = this.ctx.currentTime;
    const desen = tur === 'kotu'
      ? [[150, 0.0, 0.17], [108, 0.19, 0.28]]
      : [[180, 0.0, 0.2]];
    for (const [frk, bas, sure] of desen) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(frk, t0 + bas);
      o.frequency.linearRampToValueAtTime(frk * 0.72, t0 + bas + sure);
      const suz = this.ctx.createBiquadFilter();
      suz.type = 'lowpass'; suz.frequency.value = 900;
      const k = this.ctx.createGain();
      k.gain.setValueAtTime(0.0001, t0 + bas);
      k.gain.exponentialRampToValueAtTime(0.26, t0 + bas + 0.03);
      k.gain.exponentialRampToValueAtTime(0.0001, t0 + bas + sure);
      o.connect(suz); suz.connect(k);
      this._bagla(k, 'diyalog', konum, 0.12);
      o.start(t0 + bas); o.stop(t0 + bas + sure + 0.05);
    }
  }

  /** Şehadet: kalp atışı yavaşlar, uzun alçalan bir ton. */
  sehadet() {
    if (!this.hazir) return;
    this.sirenDurdur();
    const t0 = this.ctx.currentTime;
    // alçalan ton
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(220, t0);
    o.frequency.exponentialRampToValueAtTime(42, t0 + 4.2);
    const k = this.ctx.createGain();
    k.gain.setValueAtTime(0, t0);
    k.gain.linearRampToValueAtTime(0.5, t0 + 0.3);
    k.gain.setTargetAtTime(0, t0 + 3.4, 0.9);
    o.connect(k); k.connect(this.kanallar.efekt ?? this.kompresor);
    o.start(t0); o.stop(t0 + 6);
    // yavaşlayan kalp atışı
    let an = t0 + 0.25, aralik = 0.62;
    for (let i = 0; i < 7; i++) {
      const v = this.ctx.createOscillator();
      v.type = 'sine';
      v.frequency.setValueAtTime(62, an);
      v.frequency.exponentialRampToValueAtTime(34, an + 0.18);
      const vk = this.ctx.createGain();
      vk.gain.setValueAtTime(0.0001, an);
      vk.gain.exponentialRampToValueAtTime(0.62 * (1 - i / 8), an + 0.03);
      vk.gain.exponentialRampToValueAtTime(0.0001, an + 0.3);
      v.connect(vk); vk.connect(this.kanallar.efekt ?? this.kompresor);
      v.start(an); v.stop(an + 0.35);
      an += aralik; aralik *= 1.22;
    }
  }

  sirenDurdur() {
    const s = this._siren;
    if (!s) return;
    this._siren = null;
    try {
      s.kazanc.gain.cancelScheduledValues(this.ctx.currentTime);
      s.kazanc.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
      setTimeout(() => { try { s.kaynak.stop(); } catch (e) { /* zaten durdu */ } }, 500);
    } catch (e) { /* yok say */ }
  }

  get sirenCaliyor() { return !!this._siren; }

  _bagla(dugum, kanal, konum, yankiMiktar = 0) {
    const hedef = this.kanallar[kanal] ?? this.kompresor;
    const pan = this._konum(konum);
    const profil = this._akustikProfili(konum);
    let cikis = dugum;
    if (profil?.etkin) {
      const filtre = this.ctx.createBiquadFilter();
      filtre.type = 'lowpass';
      filtre.Q.value = 0.55;
      filtre.frequency.value = profil.frekans;
      cikis.connect(filtre);
      cikis = filtre;
      if (profil.kazanc < 1) {
        const kazanc = this.ctx.createGain();
        kazanc.gain.value = profil.kazanc;
        cikis.connect(kazanc);
        cikis = kazanc;
      }
    }
    /* Yankı miktarı eskiden AÇIK/KAPALI gibi davranıyordu:
       0.1 ile 1.6 aynı miktarda yankı alıyordu. Artık gerçekten
       ölçekleniyor — mesafeli, mekânlı bir ses için şart. */
    const kaynak = pan ? (cikis.connect(pan), pan) : cikis;
    kaynak.connect(hedef);
    if (yankiMiktar > 0 && this.yanki) {
      const yk = this.ctx.createGain();
      yk.gain.value = Math.min(2, yankiMiktar);
      kaynak.connect(yk);
      yk.connect(this.yanki);
    }
  }

  /* ---------------- silah sesleri ---------------- */

  /**
   * Atış sesi. tur: 'tufek' | 'tabanca'
   * Katmanlar: namlu patlaması (gürültü), gövde (düşük frekans), mekanik klik
   */
  atis(tur = 'tufek', konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const tufek = tur === 'tufek';
    const sure = tufek ? 0.30 : 0.22;
    const tonFark = rastgele(0.94, 1.07);     // her atış biraz farklı

    /* 1) ÇATLAMA — mermi namludan çıkarken kulağı yırtan,
       2-4 ms'lik çok tiz dürtü. Eskiden hiç yoktu; sesin
       "oyuncak gibi" durmasının asıl sebebi buydu. */
    const c = this._gurultuKaynak(rastgele(2.6, 3.3));
    const cHp = this.ctx.createBiquadFilter();
    cHp.type = 'highpass'; cHp.frequency.value = tufek ? 2600 : 3200;
    const cKaz = this.ctx.createGain();
    c.connect(cHp); cHp.connect(cKaz);
    cKaz.gain.setValueAtTime(tufek ? 0.62 : 0.42, t);
    cKaz.gain.exponentialRampToValueAtTime(0.0006, t + 0.028);
    this._bagla(cKaz, 'efekt', konum, 0.25);
    c.start(t); c.stop(t + 0.05);

    /* 2) PATLAMA — doyuma sokulmuş geniş bantlı gövde. */
    const g = this._gurultuKaynak(rastgele(0.88, 1.06));
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = (tufek ? 900 : 1500) * tonFark;
    bp.Q.value = 0.55;
    const tepe = this.ctx.createBiquadFilter();
    tepe.type = 'peaking';
    tepe.frequency.value = tufek ? 420 : 640;
    tepe.Q.value = 1.1; tepe.gain.value = 7;
    const doyum = this._doyum(tufek ? 22 : 14);
    const gKaz = this.ctx.createGain();
    g.connect(bp); bp.connect(tepe); tepe.connect(doyum); doyum.connect(gKaz);
    gKaz.gain.setValueAtTime(0, t);
    gKaz.gain.linearRampToValueAtTime(tufek ? 0.9 : 0.66, t + 0.003);
    gKaz.gain.exponentialRampToValueAtTime(0.0008, t + sure);
    this._bagla(gKaz, 'efekt', konum, 0.9);
    g.start(t); g.stop(t + sure + 0.05);

    /* 3) GÖVDE VURUŞU — göğüste hissedilen alçak frekans. */
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime((tufek ? 180 : 235) * tonFark, t);
    o.frequency.exponentialRampToValueAtTime(tufek ? 42 : 68, t + 0.12);
    const oDoyum = this._doyum(6);
    const oKaz = this.ctx.createGain();
    oKaz.gain.setValueAtTime(tufek ? 0.85 : 0.55, t);
    oKaz.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    o.connect(oDoyum); oDoyum.connect(oKaz);
    this._bagla(oKaz, 'efekt', konum, 0.5);
    o.start(t); o.stop(t + 0.22);

    /* 4) MEKANİK — sürgü/iğne sesi, patlamadan hemen sonra. */
    const k = this._gurultuKaynak(rastgele(2.1, 2.7));
    const kf = this.ctx.createBiquadFilter();
    kf.type = 'highpass'; kf.frequency.value = 3800;
    const kKaz = this.ctx.createGain();
    k.connect(kf); kf.connect(kKaz);
    kKaz.gain.setValueAtTime(0, t + 0.014);
    kKaz.gain.linearRampToValueAtTime(0.17, t + 0.02);
    kKaz.gain.exponentialRampToValueAtTime(0.0005, t + 0.085);
    this._bagla(kKaz, 'efekt', konum, 0);
    k.start(t); k.stop(t + 0.11);

    /* 5) KUYRUK — açık arazide sesin dağ/ova yankısı. Atışa
       ağırlık ve mekân hissi veren katman. */
    const kuy = this._gurultuKaynak(rastgele(0.45, 0.62));
    const kuyLp = this.ctx.createBiquadFilter();
    kuyLp.type = 'lowpass';
    kuyLp.frequency.setValueAtTime(tufek ? 1700 : 1300, t);
    kuyLp.frequency.exponentialRampToValueAtTime(260, t + 0.55);
    const kuyKaz = this.ctx.createGain();
    kuy.connect(kuyLp); kuyLp.connect(kuyKaz);
    kuyKaz.gain.setValueAtTime(0, t + 0.02);
    kuyKaz.gain.linearRampToValueAtTime(tufek ? 0.26 : 0.15, t + 0.05);
    kuyKaz.gain.exponentialRampToValueAtTime(0.0004, t + (tufek ? 0.72 : 0.5));
    this._bagla(kuyKaz, 'efekt', konum, 1.6);
    kuy.start(t); kuy.stop(t + 0.9);
  }

  /** Kuru tetik (şarjör boş). */
  kuruTetik(konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const k = this._gurultuKaynak(3);
    const kf = this.ctx.createBiquadFilter();
    kf.type = 'bandpass'; kf.frequency.value = 2600; kf.Q.value = 2.2;
    const kaz = this.ctx.createGain();
    k.connect(kf); kf.connect(kaz);
    kaz.gain.setValueAtTime(0.3, t);
    kaz.gain.exponentialRampToValueAtTime(0.0008, t + 0.06);
    this._bagla(kaz, 'efekt', konum, 0);
    k.start(t); k.stop(t + 0.08);
  }

  /** Şarjör değiştirme sesleri: 'cikar' | 'tak' | 'kurma' */
  sarjor(asama, konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const ayar = {
      cikar: { f: 1400, q: 1.6, kaz: 0.3, sure: 0.11, hiz: 1.4 },
      tak:   { f: 900,  q: 1.1, kaz: 0.45, sure: 0.14, hiz: 1.1 },
      kurma: { f: 2200, q: 2.4, kaz: 0.4, sure: 0.17, hiz: 1.8 }
    }[asama] ?? { f: 1200, q: 1.5, kaz: 0.3, sure: 0.12, hiz: 1.2 };

    const k = this._gurultuKaynak(ayar.hiz);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = ayar.f; f.Q.value = ayar.q;
    const kaz = this.ctx.createGain();
    k.connect(f); f.connect(kaz);
    kaz.gain.setValueAtTime(ayar.kaz, t);
    kaz.gain.exponentialRampToValueAtTime(0.0006, t + ayar.sure);
    this._bagla(kaz, 'efekt', konum, 0.15);
    k.start(t); k.stop(t + ayar.sure + 0.03);
  }

  /** Kovanın yere çarpma tıngırtısı. */
  kovanCarpti(konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = rastgele(1800, 4200);
      const kaz = this.ctx.createGain();
      kaz.gain.setValueAtTime(0.055, t + i * 0.012);
      kaz.gain.exponentialRampToValueAtTime(0.0004, t + 0.07 + i * 0.012);
      o.connect(kaz);
      this._bagla(kaz, 'efekt', konum, 0);
      o.start(t + i * 0.012); o.stop(t + 0.1 + i * 0.012);
    }
  }

  /** İsabet: 'toprak' | 'metal' | 'beton' | 'et' */
  /** Cam ve porselen: kırılma, kıymık tıkırtısı, tabağın düşmesi ve kenarında dönmesi. */
  kirilma(tur = 'cay', konum = null) {
    if (!this.hazir) return; const t = this.ctx.currentTime, buyuk = tur === 'cay' || tur === 'kahve', cam = tur === 'cay' || tur === 'tik';
    const cin = (an, f, sure, kaz) => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + an); g.gain.exponentialRampToValueAtTime(kaz, t + an + 0.0015); g.gain.exponentialRampToValueAtTime(0.0002, t + an + sure); o.connect(g); this._bagla(g, 'efekt', konum, 0.2); o.start(t + an); o.stop(t + an + sure + 0.02); };
    if (buyuk) {
      const k = this._gurultuKaynak(1.4), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); f.type = 'highpass'; f.frequency.value = cam ? 3400 : 1700; g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.16); k.connect(f); f.connect(g); this._bagla(g, 'efekt', konum, 0.25); k.start(t); k.stop(t + 0.2);
      for (let i = 0; i < 15; i++) cin(i < 6 ? rastgele(0, 0.02) : rastgele(0.02, 0.34), cam ? rastgele(2900, 9200) : rastgele(1500, 5200), rastgele(0.03, cam ? 0.22 : 0.10), rastgele(0.02, 0.085));
    } else if (tur === 'tabak') { for (const [q, a] of [[1, 0.10], [2.32, 0.07], [3.9, 0.04]]) cin(0, rastgele(1380, 1520) * q, 0.24, a); }
    else if (tur === 'tikirti') cin(0, rastgele(1650, 1900), 0.05, 0.035); else cin(0, rastgele(4200, 8800), 0.06, 0.022);
  }

  isabet(yuzey = 'toprak', konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const ayar = {
      toprak: { f: 420, q: 0.8, kaz: 0.4, sure: 0.16, tip: 'lowpass' },
      beton:  { f: 1600, q: 1.1, kaz: 0.45, sure: 0.13, tip: 'bandpass' },
      metal:  { f: 3200, q: 3.6, kaz: 0.4, sure: 0.3, tip: 'bandpass' },
      et:     { f: 620, q: 1.4, kaz: 0.5, sure: 0.12, tip: 'lowpass' }
    }[yuzey] ?? { f: 800, q: 1, kaz: 0.35, sure: 0.14, tip: 'bandpass' };

    /* Çarpma anı: keskin bir dürtü + yüzeyin kendi tınısı.
       Tek bir süzülmüş gürültü patlaması "pıf" gibi duruyordu. */
    const vur = this._gurultuKaynak(rastgele(2.8, 3.6));
    const vurHp = this.ctx.createBiquadFilter();
    vurHp.type = 'highpass'; vurHp.frequency.value = 2200;
    const vurKaz = this.ctx.createGain();
    vur.connect(vurHp); vurHp.connect(vurKaz);
    vurKaz.gain.setValueAtTime(ayar.kaz * 0.7, t);
    vurKaz.gain.exponentialRampToValueAtTime(0.0004, t + 0.022);
    this._bagla(vurKaz, 'efekt', konum, 0.15);
    vur.start(t); vur.stop(t + 0.04);

    const k = this._gurultuKaynak(rastgele(0.8, 1.3));
    const f = this.ctx.createBiquadFilter();
    f.type = ayar.tip; f.frequency.value = ayar.f * rastgele(0.9, 1.12); f.Q.value = ayar.q;
    const doy = this._doyum(5);
    const kaz = this.ctx.createGain();
    k.connect(f); f.connect(doy); doy.connect(kaz);
    kaz.gain.setValueAtTime(ayar.kaz, t);
    kaz.gain.exponentialRampToValueAtTime(0.0005, t + ayar.sure);
    this._bagla(kaz, 'efekt', konum, 0.45);
    k.start(t); k.stop(t + ayar.sure + 0.04);

    if (yuzey === 'metal') {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = rastgele(2400, 3800);
      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.1, t); g2.gain.exponentialRampToValueAtTime(0.0004, t + 0.35);
      o.connect(g2); this._bagla(g2, 'efekt', konum, 0.4);
      o.start(t); o.stop(t + 0.4);
    }
  }

  /** Bıçak savurma / yumruk. */
  savur(tur = 'bicak', konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const k = this._gurultuKaynak(1);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(tur === 'bicak' ? 900 : 480, t);
    f.frequency.exponentialRampToValueAtTime(tur === 'bicak' ? 2600 : 900, t + 0.12);
    f.Q.value = 1.4;
    const kaz = this.ctx.createGain();
    k.connect(f); f.connect(kaz);
    kaz.gain.setValueAtTime(0.0, t);
    kaz.gain.linearRampToValueAtTime(0.28, t + 0.05);
    kaz.gain.exponentialRampToValueAtTime(0.0005, t + 0.2);
    this._bagla(kaz, 'efekt', konum, 0.1);
    k.start(t); k.stop(t + 0.24);
  }

  /** Adım sesi. */
  adim(kosuyor = false, konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const k = this._gurultuKaynak(rastgele(0.7, 1.1));
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = rastgele(520, 980); f.Q.value = 0.6;
    const kaz = this.ctx.createGain();
    k.connect(f); f.connect(kaz);
    const seviye = (kosuyor ? 0.2 : 0.11) * rastgele(0.8, 1.2);
    kaz.gain.setValueAtTime(seviye, t);
    kaz.gain.exponentialRampToValueAtTime(0.0004, t + 0.14);
    this._bagla(kaz, 'efekt', konum, 0.1);
    k.start(t); k.stop(t + 0.18);
  }

  /** Kapı: tür 'ahsap' | 'demir' | 'cam'. Önce mandal, sonra menteşe. */
  kapi(tur = 'ahsap', acilis = true, konum = null) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime, agir = tur === 'demir';
    const tik = (an, f0, guc, sure) => {
      const k = this._gurultuKaynak(rastgele(0.9, 1.3)), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = agir ? 5 : 2.2;
      k.connect(f); f.connect(g);
      g.gain.setValueAtTime(guc, an); g.gain.exponentialRampToValueAtTime(0.0004, an + sure);
      this._bagla(g, 'efekt', konum, 0.2); k.start(an); k.stop(an + sure + 0.02);
    };
    if (acilis) tik(t, agir ? 1500 : 2300, 0.32, 0.05);
    /* menteşe gıcırtısı: yavaşça kayan dar bantlı testere */
    if (tur !== 'cam') {
      const o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(), b = agir ? 62 : 150;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(b, t + 0.05); o.frequency.linearRampToValueAtTime(b * rastgele(1.15, 1.5), t + 0.24); o.frequency.linearRampToValueAtTime(b * 0.9, t + 0.46);
      f.type = 'bandpass'; f.frequency.value = agir ? 620 : 1350; f.Q.value = 7;
      g.gain.setValueAtTime(0, t + 0.04); g.gain.linearRampToValueAtTime(agir ? 0.2 : 0.09, t + 0.14); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.5);
      o.connect(f); f.connect(g); this._bagla(g, 'efekt', konum, 0.25); o.start(t + 0.04); o.stop(t + 0.52);
    }
    if (!acilis) { tik(t + 0.4, agir ? 340 : 520, agir ? 0.8 : 0.45, 0.13); tik(t + 0.44, agir ? 1900 : 2600, 0.25, 0.04); }
  }

  /** Patlama (hava desteği / el bombası). */
  patlama(konum = null, buyukluk = 1) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const sure = 1.2 * buyukluk;

    const k = this._gurultuKaynak(0.6);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(1800, t);
    f.frequency.exponentialRampToValueAtTime(110, t + sure * 0.7);
    const kaz = this.ctx.createGain();
    k.connect(f); f.connect(kaz);
    kaz.gain.setValueAtTime(0, t);
    kaz.gain.linearRampToValueAtTime(1.1 * buyukluk, t + 0.01);
    kaz.gain.exponentialRampToValueAtTime(0.0008, t + sure);
    this._bagla(kaz, 'efekt', konum, 1);
    k.start(t); k.stop(t + sure + 0.1);

    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(92, t);
    o.frequency.exponentialRampToValueAtTime(26, t + 0.5);
    const oKaz = this.ctx.createGain();
    oKaz.gain.setValueAtTime(0.9 * buyukluk, t);
    oKaz.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    o.connect(oKaz);
    this._bagla(oKaz, 'efekt', konum, 0.5);
    o.start(t); o.stop(t + 0.75);
  }

  /** Helikopter pervane döngüsü; durdurma fonksiyonu döner. */
  /** Düşen top mermisinin ıslığı. */
  dusenMermi(konum) { if (!this.hazir) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), p = this._konum(konum); o.type = 'sine'; o.frequency.setValueAtTime(1700, t); o.frequency.exponentialRampToValueAtTime(420, t + 1.3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 1.32); o.connect(g); if (p) { p.refDistance = 18; g.connect(p); p.connect(this.kanallar.efekt); } else g.connect(this.kanallar.efekt); o.start(t); o.stop(t + 1.4); }

  /** Füze kalkışı: patlak, kalın gürleme, sonra uzaklaşan hırıltı. Dönen: (konum, guc) günceller, () susturur. */
  fuzeKalkis(konum, k = 1) {
    if (!this.hazir) return null; const t = this.ctx.currentTime; this.patlama(konum, 0.55 * k); const j = this.jet(konum, { kalin: 1 + k * 0.7 }), o = this.ctx.createOscillator(), g = this.ctx.createGain(), p = this._konum(konum); o.type = 'sawtooth'; o.frequency.setValueAtTime(54 / k, t); o.frequency.linearRampToValueAtTime(31, t + 3); const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55 * k, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + 4.5); o.connect(f); f.connect(g); if (p) { p.refDistance = 34; g.connect(p); p.connect(this.kanallar.efekt); } else g.connect(this.kanallar.efekt); o.start(t); o.stop(t + 4.6); return j;
  }

  /** Jet motoru: gövde uğultusu, hava sesi, kompresör ıslığı. Dönen: (konum, guc) günceller, () susturur. */
  jet(konum, { kalin = 1 } = {}) {
    if (!this.hazir) return () => {};
    const c = this.ctx, t = c.currentTime, k = this._gurultuKaynak(1.6); k.loop = true; const al = c.createBiquadFilter(), ba = c.createBiquadFilter(), kz = c.createGain(), ig = c.createGain(), o = c.createOscillator();
    al.type = 'lowpass'; al.frequency.value = 500; ba.type = 'peaking'; ba.frequency.value = 140 / kalin; ba.gain.value = 12; o.type = 'triangle'; o.frequency.value = 900; ig.gain.value = 0.006; kz.gain.value = 0;
    k.connect(al); al.connect(ba); ba.connect(kz); o.connect(ig); ig.connect(kz); const pan = this._konum(konum); if (pan) { pan.refDistance = 26; pan.rolloffFactor = 0.9; kz.connect(pan); pan.connect(this.kanallar.efekt); } else kz.connect(this.kanallar.efekt); k.start(t); o.start(t);
    return (p, guc = 0.5) => { const s = c.currentTime; if (p) { if (pan) try { pan.positionX.value = p.x; pan.positionY.value = p.y; pan.positionZ.value = p.z; } catch {} kz.gain.setTargetAtTime(0.1 + guc * 0.85, s, 0.2); al.frequency.setTargetAtTime(260 + guc * 1500, s, 0.25); o.frequency.setTargetAtTime(500 + guc * 1500, s, 0.4); return; } kz.gain.setTargetAtTime(0, s, 0.3); k.stop(s + 1.4); o.stop(s + 1.4); };
  }

  /**
   * Döner namlulu top: ayrı ayrı atış değil, tek uzun yırtılma sesi.
   * Dönen: (konum, dönüş 0-1, ateş 0-1) günceller, () susturur.
   */
  akkor(konum) {
    if (!this.hazir) return () => {}; const c = this.ctx, t = c.currentTime;
    const T = this._akkorT ??= (() => { const sr = c.sampleRate, n = Math.round(sr * 0.64), B = c.createBuffer(1, n, sr), d = B.getChannelData(0), k = 32, ad = n / k; let al = 0; for (let i = 0; i < k; i++) { const b = Math.floor(i * ad), g = 0.82 + Math.random() * 0.36, f = 88 + Math.random() * 14; for (let j = 0; j < ad * 2.4; j++) { const q = (b + j) % n, s = j / sr, r = Math.random() * 2 - 1; al += (r - al) * 0.34; d[q] += g * (r * Math.exp(-s * 900) * 0.9 + al * Math.exp(-s * 150) * 0.95 + Math.sin(6.283 * f * s) * Math.exp(-s * 62) * 0.75); } } for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.5) * 0.8; return B; })();
    const s = c.createBufferSource(), al = c.createBiquadFilter(), ba = c.createBiquadFilter(), ates = c.createGain(), cik = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), ig = c.createGain(), dl = c.createDelay(1), dg = c.createGain(), df = c.createBiquadFilter(); s.buffer = T; s.loop = true; al.type = 'lowpass'; al.frequency.value = 7200; ba.type = 'lowshelf'; ba.frequency.value = 170; ba.gain.value = 7; ates.gain.value = 0; ig.gain.value = 0; cik.gain.value = 1.15;
    o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = o2.frequency.value = 60; const of = c.createBiquadFilter(); of.type = 'bandpass'; of.frequency.value = 900; of.Q.value = 0.8; dl.delayTime.value = 0.31; dg.gain.value = 0.26; df.type = 'lowpass'; df.frequency.value = 1100;
    s.connect(al); al.connect(ba); ba.connect(ates); ates.connect(cik); ates.connect(dl); dl.connect(df); df.connect(dg); dg.connect(cik); dg.connect(dl); o.connect(of); o2.connect(of); of.connect(ig); ig.connect(cik); const pan = this._konum(konum); if (pan) { pan.refDistance = 14; pan.rolloffFactor = 0.75; cik.connect(pan); pan.connect(this.kanallar.efekt); } else cik.connect(this.kanallar.efekt); s.start(t); o.start(t); o2.start(t);
    return (p, don = 0, at = 0) => { const n = c.currentTime; if (p) { if (pan) try { pan.positionX.value = p.x; pan.positionY.value = p.y; pan.positionZ.value = p.z; } catch {} ates.gain.setTargetAtTime(at, n, at ? 0.012 : 0.045); s.playbackRate.setTargetAtTime(0.86 + don * 0.16, n, 0.06); ig.gain.setTargetAtTime(don * 0.05, n, 0.05); o.frequency.setTargetAtTime(60 + don * 640, n, 0.05); o2.frequency.setTargetAtTime(90 + don * 963, n, 0.05); return; } ates.gain.setTargetAtTime(0, n, 0.04); ig.gain.setTargetAtTime(0, n, 0.2); for (const q of [s, o, o2]) q.stop(n + 1.8); setTimeout(() => cik.disconnect(), 2200); };
  }

  /** Dizel motor (paletlide zincir şıkırtısı). Dönen: (konum, guc) günceller, () susturur. */
  aracMotoru(konum, { kalin = 1, palet = false } = {}) {
    if (!this.hazir) return () => {};
    const c = this.ctx, t = c.currentTime, o1 = c.createOscillator(), o2 = c.createOscillator(), n = this._gurultuKaynak(0.7), f = c.createBiquadFilter(), nf = c.createBiquadFilter(), ng = c.createGain(), kz = c.createGain(), dl = c.createOscillator(), dg = c.createGain(), ek = [];
    o1.type = 'sawtooth'; o2.type = 'square'; const T = 34 * kalin; o1.frequency.value = T; o2.frequency.value = T * 0.503; f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 1.6; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = palet ? 900 : 420; nf.Q.value = 0.8; ng.gain.value = 0.05; kz.gain.value = 0; dl.frequency.value = 9; dg.gain.value = 1.4; dl.connect(dg); dg.connect(o1.frequency);
    if (palet) { const k = c.createOscillator(), kg = c.createGain(); k.type = 'square'; k.frequency.value = 5; kg.gain.value = 0.05; k.connect(kg); kg.connect(ng.gain); k.start(t); ek.push(k); this._sonPalet = k; } const ko = ek[0];
    const og = c.createGain(); og.gain.value = 0.5; o1.connect(og); o2.connect(og); og.connect(f); f.connect(kz); n.connect(nf); nf.connect(ng); ng.connect(kz); const pan = this._konum(konum); if (pan) { pan.refDistance = palet ? 14 : 9; pan.rolloffFactor = 1.1; kz.connect(pan); pan.connect(this.kanallar.efekt); } else kz.connect(this.kanallar.efekt); for (const q of [o1, o2, n, dl]) q.start(t);
    return (p, g = 0.4) => { const s = c.currentTime; if (p) { if (pan) try { pan.positionX.value = p.x; pan.positionY.value = p.y; pan.positionZ.value = p.z; } catch {} kz.gain.setTargetAtTime(0.10 + g * 0.24, s, 0.15); const h = T * (1 + g * 1.9); o1.frequency.setTargetAtTime(h, s, 0.18); o2.frequency.setTargetAtTime(h * 0.503, s, 0.18); f.frequency.setTargetAtTime(210 + g * 620, s, 0.2); ng.gain.setTargetAtTime(0.03 + g * (palet ? 0.5 : 0.2), s, 0.2); dl.frequency.setTargetAtTime(8 + g * 18, s, 0.2); ko?.frequency.setTargetAtTime(2 + g * 16, s, 0.2); return; } kz.gain.setTargetAtTime(0, s, 0.18); for (const q of [o1, o2, n, dl, ...ek]) q.stop(s + 1); };
  }
  /** Her aracın kendi kornası: binek ince, tır havalı, tank kısık ve hırıltılı. */
  korna(konum, kalin = false, tur = null) {
    if (!this.hazir) return; const T = { araba: [[415, 523], 0.42, 0.075, 2600], cip: [[330, 415], 0.46, 0.085, 2100], traktor: [[294], 0.5, 0.07, 1300], tir: [[147, 185, 220, 294], 1.05, 0.10, 1500], kamyon: [[185, 233, 277], 0.72, 0.09, 1600], zirhli: [[208, 262], 0.62, 0.10, 1250], tank: [[98, 131, 139], 0.85, 0.12, 760], col: [[349, 440, 466], 0.30, 0.08, 2900, 3], volk: [[165, 196, 247], 0.66, 0.10, 1150, 2] }[tur] ?? [kalin ? [185, 233, 277] : [415, 523], 0.6, 0.09, 2400], [F, s, g0, kes, kez = 1] = T, c = this.ctx, t0 = c.currentTime;
    for (let n = 0; n < kez; n++) { const t = t0 + n * (s * 0.62 + 0.09), u = kez > 1 ? s * 0.62 : s, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(kes * 0.5, t); lp.frequency.linearRampToValueAtTime(kes, t + 0.06); lp.Q.value = 1.2; for (const f of F) for (const d of [0.997, 1.004]) { const o = c.createOscillator(); o.type = tur === 'tank' || tur === 'traktor' ? 'square' : 'sawtooth'; o.frequency.setValueAtTime(f * d * 0.96, t); o.frequency.linearRampToValueAtTime(f * d, t + 0.05); o.connect(lp); o.start(t); o.stop(t + u + 0.05); } lp.connect(g); const b = g0 / Math.sqrt(F.length); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(b, t + 0.03); g.gain.setValueAtTime(b, t + u - 0.08); g.gain.linearRampToValueAtTime(0, t + u); this._bagla(g, 'efekt', konum, 0.25); }
  }

  helikopter(konumNesnesi) {
    if (!this.hazir) return () => {};
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = 17;
    const kapi = this.ctx.createGain();
    kapi.gain.value = 0;
    const k = this._gurultuKaynak(0.5);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 420;
    const kaz = this.ctx.createGain();
    kaz.gain.setValueAtTime(0, t);
    kaz.gain.linearRampToValueAtTime(0.4, t + 1.2);
    k.connect(f); f.connect(kapi); kapi.connect(kaz);
    const lfoKaz = this.ctx.createGain();
    lfoKaz.gain.value = 0.5;
    o.connect(lfoKaz); lfoKaz.connect(kapi.gain);
    kapi.gain.value = 0.5;
    const pan = this._konum(konumNesnesi);
    const akustikFiltre = this.ctx.createBiquadFilter();
    akustikFiltre.type = 'lowpass';
    akustikFiltre.Q.value = 0.55;
    const akustikKazanc = this.ctx.createGain();
    this._akustikUygula(this._akustikProfili(konumNesnesi), akustikFiltre, akustikKazanc);
    kaz.connect(akustikFiltre);
    akustikFiltre.connect(akustikKazanc);
    if (pan) { akustikKazanc.connect(pan); pan.connect(this.kanallar.efekt); this._helikopterPan = pan; }
    else akustikKazanc.connect(this.kanallar.efekt);
    k.start(t); o.start(t);
    let akustikGuncelleme = t;
    return (konum) => {
      if (konum && pan) {
        try { pan.positionX.value = konum.x; pan.positionY.value = konum.y; pan.positionZ.value = konum.z; } catch {}
        if (this.ctx.currentTime - akustikGuncelleme > 0.1) {
          this._akustikUygula(this._akustikProfili(konum), akustikFiltre, akustikKazanc);
          akustikGuncelleme = this.ctx.currentTime;
        }
        return;
      }
      const s = this.ctx.currentTime;
      kaz.gain.cancelScheduledValues(s);
      kaz.gain.setValueAtTime(kaz.gain.value, s);
      kaz.gain.linearRampToValueAtTime(0, s + 0.8);
      k.stop(s + 0.9); o.stop(s + 0.9);
    };
  }

  /* ---------------- arayüz sesleri ---------------- */

  arayuz(tur = 'gez') {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const ayar = {
      gez:    { f1: 760,  f2: 760,  kaz: 0.1,  sure: 0.05, tip: 'sine' },
      sec:    { f1: 430,  f2: 880,  kaz: 0.18, sure: 0.13, tip: 'triangle' },
      geri:   { f1: 620,  f2: 300,  kaz: 0.15, sure: 0.12, tip: 'triangle' },
      hata:   { f1: 220,  f2: 160,  kaz: 0.2,  sure: 0.2,  tip: 'square' },
      satin:  { f1: 660,  f2: 1320, kaz: 0.2,  sure: 0.22, tip: 'sine' },
      bildirim:{f1: 980,  f2: 1460, kaz: 0.14, sure: 0.18, tip: 'sine' },
      dalga:  { f1: 160,  f2: 110,  kaz: 0.3,  sure: 0.9,  tip: 'sawtooth' }
    }[tur] ?? { f1: 600, f2: 600, kaz: 0.12, sure: 0.08, tip: 'sine' };

    const o = this.ctx.createOscillator();
    o.type = ayar.tip;
    o.frequency.setValueAtTime(ayar.f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, ayar.f2), t + ayar.sure);
    const kaz = this.ctx.createGain();
    kaz.gain.setValueAtTime(0, t);
    kaz.gain.linearRampToValueAtTime(ayar.kaz, t + 0.008);
    kaz.gain.exponentialRampToValueAtTime(0.0004, t + ayar.sure);
    o.connect(kaz);
    kaz.connect(this.kanallar.arayuz);
    o.start(t); o.stop(t + ayar.sure + 0.03);
  }

  /** Diyalog harf sesi (radyo cızırtısı karakterinde). */
  /** Harf sesi. perde: konuşanın ses kalınlığı (0.6 kalın .. 1.8 çocuk). */
  konusmaTik(perde = 1) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = rastgele(150, 235) * perde;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = rastgele(700, 1400) * Math.sqrt(perde); f.Q.value = 3;
    const kaz = this.ctx.createGain();
    kaz.gain.setValueAtTime(0.045, t);
    kaz.gain.exponentialRampToValueAtTime(0.0003, t + 0.045);
    o.connect(f); f.connect(kaz); kaz.connect(this.kanallar.diyalog);
    o.start(t); o.stop(t + 0.05);
  }

  /** Süregiden ev sesi; dönen işlev durdurur. */
  dongu(tur, konum) {
    if (!this.hazir) return () => {}; const c = this.ctx, t = c.currentTime, n = this._gurultuKaynak({ su: 1.5, tv: 0.7, ocak: 0.8, ates: 0.6, motor: 0.3 }[tur] ?? 1), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), ek = [];
    f.type = 'bandpass'; [f.frequency.value, f.Q.value] = { su: [2600, 0.6], tv: [620, 1.6], ocak: [900, 0.5], ates: [420, 0.5], motor: [110, 3] }[tur] ?? [800, 1]; const s = { su: 0.16, tv: 0.1, ocak: 0.05, ates: 0.13, motor: 0.12 }[tur] ?? 0.1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s, t + 0.2); l.frequency.value = { su: 7, tv: 4.3, ates: 2.7 }[tur] ?? 1.3; lg.gain.value = s * (tur === 'tv' ? 0.75 : 0.35); l.connect(lg); lg.connect(g.gain); n.connect(f); f.connect(g);
    if (tur === 'tv') { const o = c.createOscillator(), og = c.createGain(), of = c.createBiquadFilter(), l2 = c.createOscillator(), l2g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 128; of.type = 'bandpass'; of.frequency.value = 720; of.Q.value = 2; og.gain.value = 0.16; l2.frequency.value = 0.9; l2g.gain.value = 26; l2.connect(l2g); l2g.connect(o.frequency); o.connect(of); of.connect(og); og.connect(g); o.start(t); l2.start(t); ek.push(o, l2); }
    this._bagla(g, 'efekt', konum, 0.1); n.start(t); l.start(t); return () => { const s2 = c.currentTime; g.gain.cancelScheduledValues(s2); lg.gain.setValueAtTime(0, s2); g.gain.setValueAtTime(s, s2); g.gain.linearRampToValueAtTime(0, s2 + 0.2); for (const x of [n, l, ...ek]) x.stop(s2 + 0.25); };
  }
  _kisa(konum, f, q, sure, guc, hiz = 1, tip = 'bandpass', gec = 0) { if (!this.hazir) return; const c = this.ctx, t = c.currentTime + gec, n = this._gurultuKaynak(hiz), F = c.createBiquadFilter(), g = c.createGain(); F.type = tip; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + Math.min(0.03, sure * 0.2)); g.gain.exponentialRampToValueAtTime(0.0005, t + sure); n.connect(F); F.connect(g); this._bagla(g, 'efekt', konum, 0.1); n.start(t); n.stop(t + sure + 0.05); }
  /** Sigara paketi: kapağın karton çıtı, yaldız hışırtısı, dalın çekilişi. */
  paket(is) {
    const n = (f, q, s, g, h = 1, tip = 'bandpass', gec = 0) => this._kisa(null, f, q, s, g, h, tip, gec);
    if (is === 'ac') { n(1250, 1.6, 0.045, 0.34, 1.1); n(2900, 1.2, 0.030, 0.20, 1.6, 'bandpass', 0.016); for (let i = 0; i < 5; i++) n(5200 + i * 620, 2.5, 0.020, 0.07, 2.2, 'bandpass', 0.05 + i * 0.035 + Math.random() * 0.02); }
    else if (is === 'cek') { n(2300, 0.7, 0.22, 0.15, 1.3); for (let i = 0; i < 4; i++) n(6100 + i * 300, 3, 0.016, 0.06, 2.4, 'bandpass', i * 0.05 + Math.random() * 0.02); }
    else { n(980, 1.8, 0.040, 0.36, 1); n(2300, 1.4, 0.026, 0.16, 1.5, 'bandpass', 0.008); }
  }
  /** Çakmak: kapağın çınlaması, çarkın hışırtısı, alevin pofu, sallama, kapanış. */
  cakmak(is) {
    const n = (f, q, s, g, h = 1, tip = 'bandpass', gec = 0) => this._kisa(null, f, q, s, g, h, tip, gec);
    if (is === 'ac') { n(1900, 3, 0.03, 0.34, 1.4); n(4300, 26, 0.24, 0.42, 2); n(6900, 34, 0.32, 0.34, 2.4); n(2750, 20, 0.12, 0.26, 1.6, 'bandpass', 0.012); }
    else if (is === 'cak') { n(3600, 0.9, 0.085, 0.42, 1.9); n(5800, 1.6, 0.06, 0.26, 2.3, 'bandpass', 0.02); n(420, 0.7, 0.26, 0.40, 0.8, 'lowpass', 0.075); }
    else if (is === 'kor') { n(2600, 0.8, 0.42, 0.055, 1.1); for (let i = 0; i < 4; i++) n(3400 + i * 500, 5, 0.012, 0.12, 2, 'bandpass', 0.05 + i * 0.08 + Math.random() * 0.03); }
    else if (is === 'salla') for (let i = 0; i < 4; i++) n(620 + i * 60, 0.8, 0.09, 0.17 - i * 0.03, 0.9, 'bandpass', i * 0.10);
    else { n(1500, 2.4, 0.035, 0.52, 1.3); n(3300, 14, 0.07, 0.36, 1.8); n(820, 2, 0.05, 0.36, 1, 'bandpass', 0.006); }
  }
  /** El bombası: pim çekilişi (tel sürtmesi, halka tıkırtısı) ve fırlayan mandal. */
  pim() { const n = (f, q, s, g, h = 1, tip = 'bandpass', gec = 0) => this._kisa(null, f, q, s, g, h, tip, gec); n(3100, 5, 0.09, 0.26, 2.2); n(5200, 18, 0.10, 0.30, 2.2, 'bandpass', 0.07); n(7400, 26, 0.16, 0.20, 2.6, 'bandpass', 0.09); n(1500, 3, 0.03, 0.22, 1.4, 'bandpass', 0.075); }
  mandal(k = null) { const n = (f, q, s, g, h = 1, tip = 'bandpass', gec = 0) => this._kisa(k, f, q, s, g, h, tip, gec); n(2400, 9, 0.12, 0.42, 1.8); n(4100, 22, 0.30, 0.34, 2.2, 'bandpass', 0.008); n(1100, 3, 0.03, 0.30, 1.2); }
  sayfa(k) { for (let i = 0; i < 3; i++) this._kisa(k, 3400 - i * 500, 0.7, 0.16, 0.13, 1.8, 'bandpass', i * 0.2); }
  isirik(k) { for (let i = 0; i < 4; i++) this._kisa(k, 1500, 1.4, 0.07, 0.2, 1.2, 'bandpass', i * 0.24); }
  damla(k) { this._kisa(k, 2300, 0.8, 0.8, 0.14, 1.5); }
  sifon(k) { this._kisa(k, 700, 0.5, 3.2, 0.34, 0.9); this._kisa(k, 2600, 0.6, 1.8, 0.12, 1.4); }
  tikTak(k) { for (let i = 0; i < 4; i++) this._kisa(k, i % 2 ? 3100 : 2500, 9, 0.04, 0.5, 2, 'bandpass', i * 0.5); }
  /** Radyodan tek nota: bağlama tınısı, dar bantlı hoparlör. */
  nota(fr, sure, konum) { if (!this.hazir) return; const c = this.ctx, t = c.currentTime, F = c.createBiquadFilter(), g = c.createGain(); F.type = 'bandpass'; F.frequency.value = 1100; F.Q.value = 0.6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0006, t + sure + 0.3); for (const [k, v, tp] of [[1, 1, 'sawtooth'], [1.005, 0.6, 'triangle'], [0.5, 0.35, 'triangle']]) { const o = c.createOscillator(), og = c.createGain(); o.type = tp; o.frequency.value = fr * k; og.gain.value = v; o.connect(og); og.connect(F); o.start(t); o.stop(t + sure + 0.35); } F.connect(g); this._bagla(g, 'efekt', konum, 0.2); }

  /** Emir bağırışı: üç kısa hece, gırtlaktan. */
  bagir() {
    if (!this.hazir) return; const t0 = this.ctx.currentTime, c = this.ctx, cik = c.createGain(); cik.gain.value = 0.5; cik.connect(this.kanallar.diyalog);
    [[0, 0.13, 168, 640, 1250], [0.17, 0.11, 190, 520, 1700], [0.31, 0.34, 212, 760, 1180]].forEach(([b, s, f, a1, a2], i) => { const t = t0 + b, o = c.createOscillator(), n = this._gurultuKaynak(1.1), g = c.createGain(), ng = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * rastgele(0.96, 1.04), t); o.frequency.linearRampToValueAtTime(f * (i === 2 ? 0.8 : 1.06), t + s); ng.gain.value = 0.16; n.connect(ng); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.025); g.gain.exponentialRampToValueAtTime(0.001, t + s);
      for (const [q, k] of [[a1, 1], [a2, 0.55], [2700, 0.2]]) { const F = c.createBiquadFilter(), G = c.createGain(); F.type = 'bandpass'; F.frequency.value = q; F.Q.value = 5; G.gain.value = k; o.connect(F); ng.connect(F); F.connect(G); G.connect(g); } g.connect(cik); o.start(t); o.stop(t + s + 0.03); n.start?.(t); n.stop?.(t + s + 0.03); });
  }

  /** Telsiz açılış/kapanış cızırtısı. */
  telsiz(acilis = true) {
    if (!this.hazir) return;
    const t = this.ctx.currentTime;
    const k = this._gurultuKaynak(1.6);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 2000; f.Q.value = 1.2;
    const kaz = this.ctx.createGain();
    k.connect(f); f.connect(kaz); kaz.connect(this.kanallar.diyalog);
    if (acilis) {
      kaz.gain.setValueAtTime(0.0, t);
      kaz.gain.linearRampToValueAtTime(0.16, t + 0.02);
      kaz.gain.exponentialRampToValueAtTime(0.0004, t + 0.14);
    } else {
      kaz.gain.setValueAtTime(0.12, t);
      kaz.gain.exponentialRampToValueAtTime(0.0004, t + 0.1);
    }
    k.start(t); k.stop(t + 0.2);
  }

  /* ---------------- müzik ---------------- */

  /** Ortam müziği: tur 'menu' | 'cephe' | 'gerilim' | null (durdur) */
  muzik(tur) {
    if (!this.hazir) return;

    /* Tür için bir müzik DOSYASI varsa (ses/menu.mp3 gibi) onu
       çal; yoksa aşağıdaki sentezlenmiş müziğe düşülür. */
    const dosyalar = { menu: 'ses/menu.mp3', cephe: 'ses/cephe.mp3', gerilim: 'ses/gerilim.mp3' };
    /* Ana menüde sentezlenmiş uğultu İSTENMİYOR: menu.mp3 yoksa
       menü sessiz kalır. Diğer türlerde dosya yoksa sentez devreye
       girer. */
    /* sahada da uğultu yok: ortamı rüzgâr, kuş ve böcek kurar (SesBankasi.ortam) */
    const sentezeDus = { menu: false, cephe: false, gerilim: false };
    let yol = tur ? dosyalar[tur] : null;
    /* Sunucu hangi müzik dosyalarının VAR olduğunu bildiriyorsa
       (bkz. /surum), olmayanı hiç istemeyiz. Eskiden her açılışta
       üç tane 404 düşüyor, konsol hata doluyordu. */
    const mevcut = globalThis.__BORGENEKON_MUZIK;
    if (yol && Array.isArray(mevcut) && !mevcut.includes(yol.replace('ses/', ''))) {
      yol = null;
      this._istenenMuzik = tur;
      this.muzikDosyasiniDurdur();
      if (sentezeDus[tur]) this._sentezMuzik(tur);
      else this._muzikDurdur();
      return;
    }

    if (yol) {
      this._istenenMuzik = tur;
      this.muzikDosyasi(yol).then((bulundu) => {
        if (this._istenenMuzik !== tur) return;     // arada tür değişti
        if (bulundu) { this._muzikDurdur(); return; }
        this.muzikDosyasiniDurdur();
        if (sentezeDus[tur]) this._sentezMuzik(tur);
        else this._muzikDurdur();
      });
      return;
    }

    this._istenenMuzik = tur;
    this.muzikDosyasiniDurdur();
    this._sentezMuzik(tur);
  }

  _sentezMuzik(tur) {
    if (!this.hazir) return;
    if (this._muzik?.tur === tur) return;
    this._muzikDurdur();
    if (!tur) return;

    const t = this.ctx.currentTime;
    const kok = this.ctx.createGain();
    kok.gain.setValueAtTime(0, t);
    kok.gain.linearRampToValueAtTime(1, t + 2.2);
    kok.connect(this.kanallar.muzik);

    const dugumler = [];
    const akor = {
      menu:    [55, 82.41, 110, 164.81],
      cephe:   [49, 73.42, 98, 146.83],
      gerilim: [46.25, 69.3, 92.5, 123.47]
    }[tur] ?? [55, 82.41, 110];

    akor.forEach((frekans, i) => {
      const o = this.ctx.createOscillator();
      o.type = i === 0 ? 'sine' : (i === akor.length - 1 ? 'triangle' : 'sine');
      o.frequency.value = frekans;
      o.detune.value = rastgele(-7, 7);
      const g = this.ctx.createGain();
      g.gain.value = (i === 0 ? 0.3 : 0.1) / (i + 1);
      // yavaş genlik dalgası
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = rastgele(0.03, 0.09);
      const lfoKaz = this.ctx.createGain();
      lfoKaz.gain.value = g.gain.value * 0.55;
      lfo.connect(lfoKaz); lfoKaz.connect(g.gain);
      o.connect(g); g.connect(kok);
      o.start(t); lfo.start(t);
      dugumler.push(o, lfo);
    });

    // hafif rüzgâr/gürültü katmanı
    const ruzgar = this._gurultuKaynak(0.25);
    const rf = this.ctx.createBiquadFilter();
    rf.type = 'bandpass'; rf.frequency.value = 340; rf.Q.value = 0.4;
    const rg = this.ctx.createGain(); rg.gain.value = 0.055;
    ruzgar.connect(rf); rf.connect(rg); rg.connect(kok);
    ruzgar.start(t);
    dugumler.push(ruzgar);

    if (tur === 'gerilim') {
      // düzenli nabız
      const nabiz = this.ctx.createOscillator();
      nabiz.type = 'sine'; nabiz.frequency.value = 1.6;
      const nk = this.ctx.createGain(); nk.gain.value = 0.16;
      const hedef = this.ctx.createGain(); hedef.gain.value = 0;
      const alt = this.ctx.createOscillator();
      alt.type = 'sine'; alt.frequency.value = 41;
      alt.connect(hedef); hedef.connect(kok);
      nabiz.connect(nk); nk.connect(hedef.gain);
      nabiz.start(t); alt.start(t);
      dugumler.push(nabiz, alt);
    }

    this._muzik = { tur, kok, dugumler };
  }

  _muzikDurdur() {
    if (!this._muzik) return;
    const { kok, dugumler } = this._muzik;
    const t = this.ctx.currentTime;
    kok.gain.cancelScheduledValues(t);
    kok.gain.setValueAtTime(kok.gain.value, t);
    kok.gain.linearRampToValueAtTime(0, t + 1.1);
    for (const d of dugumler) { try { d.stop(t + 1.3); } catch {} }
    this._muzik = null;
  }

  duraklat() { if (this.ctx?.state === 'running') this.ctx.suspend(); }
  devamEt() { if (this.ctx?.state === 'suspended') this.ctx.resume(); }

  /** Dövüş yoğunluğuna göre müziği değiştirir. */
  yogunlukAyarla(yogunluk) {
    const hedef = yogunluk > 0.55 ? 'gerilim' : 'cephe';
    if (this._muzik && this._muzik.tur !== hedef && this._muzik.tur !== 'menu') {
      this.muzik(hedef);
    }
  }
}

bankayiBagla(SesMotoru);
export const ses = new SesMotoru();
