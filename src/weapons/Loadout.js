/* ============================================================
   BORGENEKON — envanter / teçhizat
   4 yuva: 1 el · 2 birincil · 3 bıçak · 4 ikincil
   Sayı tuşları ve fare tekerleği ile geçiş.
   ============================================================ */

import { Silah } from './Weapon.js';
import { SILAHLAR } from './WeaponRegistry.js';
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';

/* Tekerlek sırası: envanter yuvalarının sırası */
export const YUVA_SIRASI = [1, 2, 3, 4, 5];

export class Tecizhat {
  constructor(motor, { birincil = 'm416', ikincil = 'glock19' } = {}) {
    this.motor = motor;
    this.yuvalar = new Map();
    this.aktifYuva = 2;
    this.gecisKilidi = 0;
    this.oncekiYuva = 2;

    /* Silaha TAKILI parçalar (sahip olunanların hepsi değil:
       atölyede yuva yuva seçilenler). */
    this.yuvaKur(1, 'el');
    if (birincil) this.yuvaKur(2, birincil, oyun.takiliAl(birincil));
    this.yuvaKur(3, 'bicak');
    if (ikincil) this.yuvaKur(4, ikincil, oyun.takiliAl(ikincil));

    this.aktif = this.yuvalar.get(2) ?? this.yuvalar.get(1);
    this.aktifYuva = this.aktif === this.yuvalar.get(2) ? 2 : 1;
    this.aktif.cek();
  }

  yuvaKur(no, silahAnahtari, takviyeler = []) {
    if (!SILAHLAR[silahAnahtari]) return null;
    const eski = this.yuvalar.get(no);
    if (eski) { eski.yikim(); this.yuvalar.delete(no); }
    const s = new Silah(silahAnahtari, this.motor, { takviyeler });
    this.yuvalar.set(no, s);
    return s;
  }

  /**
   * Bir silahın takviyelerini anında değiştirir ve silahı
   * yeniden kurar. Atölyeden (Y) çağrılır.
   * @returns {Silah|null} yeni silah örneği
   */
  takviyeleriUygula(silahAnahtari, takviyeler) {
    let hedefYuva = null;
    for (const [no, s] of this.yuvalar) {
      if (s.anahtar === silahAnahtari) { hedefYuva = no; break; }
    }
    if (hedefYuva === null) return null;
    const eski = this.yuvalar.get(hedefYuva);
    /* Mermi durumu korunsun: parça takmak şarjörü doldurmasın. */
    const mermi = { sarjor: eski.sarjordaki, yedek: eski.yedek };
    const aktifti = this.aktif === eski;
    const yeni = this.yuvaKur(hedefYuva, silahAnahtari, takviyeler);
    if (!yeni) return null;
    yeni.sarjordaki = Math.min(mermi.sarjor, yeni.tanim.sarjor);
    yeni.yedek = mermi.yedek;
    if (aktifti) {
      this.aktif = yeni;
      this.aktifYuva = hedefYuva;
      yeni.cek();
    } else {
      yeni.kaldir();
    }
    return yeni;
  }

  /** Yuvayı boşalt. */
  yuvaBosalt(no) {
    const s = this.yuvalar.get(no);
    if (!s) return;
    if (this.aktifYuva === no) this.gec(1);
    s.yikim();
    this.yuvalar.delete(no);
  }

  get doluYuvalar() {
    return YUVA_SIRASI.filter((n) => this.yuvalar.has(n));
  }

  /** Belirli yuvaya geç. */
  /** 5. yuvadaki sarf malzemeleri (sigara, sargı) arasında döner. */
  sarfDongusu() {
    const sira = (this.sarfSirasi ?? []).filter((a) => a);
    if (sira.length < 2) return false;
    const simdi = this.yuvalar.get(5)?.anahtar;
    const i = sira.indexOf(simdi);
    const sonraki = sira[(i + 1) % sira.length];
    if (!sonraki || sonraki === simdi) return false;
    this.yuvaKur(5, sonraki, []);
    return this.gec(5, true);
  }

  gec(no, zorla = false) {
    if (!this.yuvalar.has(no)) return false;
    /* 5'e tekrar basmak sarf malzemesini değiştirir:
       sigara ↔ sargı bezi. */
    if (no === 5 && no === this.aktifYuva && !zorla && this.gecisKilidi <= 0) {
      return this.sarfDongusu();
    }
    if (no === this.aktifYuva && !zorla) return false;
    if (this.gecisKilidi > 0 && !zorla) return false;

    this.oncekiYuva = this.aktifYuva;
    this.aktif?.kaldir();
    this.aktifYuva = no;
    this.aktif = this.yuvalar.get(no);
    this.aktif.cek();
    this.gecisKilidi = 0.25;
    ses.arayuz('gez');
    return true;
  }

  /** Önceki silaha dön. */
  oncekineGec() { return this.gec(this.oncekiYuva); }

  /** Tekerlek ile kaydır: yon = +1 ileri, -1 geri */
  kaydir(yon) {
    const dolu = this.doluYuvalar;
    if (!dolu.length) return false;
    let i = dolu.indexOf(this.aktifYuva);
    if (i < 0) i = 0;
    i = (i + yon + dolu.length) % dolu.length;
    return this.gec(dolu[i]);
  }

  /** Hızlı bıçak: bıçağa geç, savur, eski silaha dön. */
  hizliBicak(baglam) {
    const bicak = this.yuvalar.get(3);
    if (!bicak) return false;
    const geriDon = this.aktifYuva;
    if (this.aktifYuva !== 3) this.gec(3, true);
    bicak.tetikBasildi(baglam);
    this._hizliBicakGeri = { yuva: geriDon, sure: (bicak.tanim.savurmaSuresi ?? 0.45) + 0.12 };
    return true;
  }

  guncelle(dt, baglam) {
    this.gecisKilidi = Math.max(0, this.gecisKilidi - dt);
    if (this._hizliBicakGeri) {
      this._hizliBicakGeri.sure -= dt;
      if (this._hizliBicakGeri.sure <= 0) {
        this.gec(this._hizliBicakGeri.yuva, true);
        this._hizliBicakGeri = null;
      }
    }
    this.aktif?.guncelle(dt, baglam);
  }

  /** Tüm silahlara cephane doldur. */
  cephaneyiTamamla() {
    for (const s of this.yuvalar.values()) s.cephaneyiTamamla();
  }
  /** Aktif silahı yeniden kuşan; bekleyen silahların duruşunu da
      sıfırla (ölüm anında donmuş geri tepme/sürgü kalmasın). */
  yenidenKus() {
    for (const s of this.yuvalar.values()) {
      if (s === this.aktif) continue;
      s.kaldir();
      s.durusuSifirla?.();
    }
    this.aktif?.yenidenKus();
  }
  cephaneEkle(silahAnahtari, miktar) {
    for (const s of this.yuvalar.values()) {
      if (s.anahtar === silahAnahtari) return s.cephaneEkle(miktar);
    }
    return 0;
  }

  /** HUD için envanter şeridi verisi. */
  seritVerisi() {
    return YUVA_SIRASI.map((no) => {
      const s = this.yuvalar.get(no);
      return {
        no,
        var: !!s,
        aktif: no === this.aktifYuva,
        ad: s?.tanim.ad ?? '—',
        ikon: s?.tanim.ikon ?? null,
        anahtar: s?.anahtar ?? null,
        takili: s?.tanim.takviyeler ?? []
      };
    });
  }

  yikim() {
    for (const s of this.yuvalar.values()) s.yikim();
    this.yuvalar.clear();
  }
}
