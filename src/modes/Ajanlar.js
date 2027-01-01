/* ============================================================
   Ajanlar.js — ORDUYA SIZANLAR

   Karşı iki ülkeden gelmiş, bizden biri gibi görünen askerler.
   Adları, üniformaları, selamları aynıdır; kimse "ajan" yazmaz.
   Açık verirler ama seyrek ve belirsiz:

     künye    sicil kartındaki memleket; sohbette ona uymayan söz,
              ya da baraj altında kalmış bir köy
     atış     kendi ülkesinin askerine ıskalar: süre uzun, sicil boş
     gece     nöbetten ayrılıp tek başına uzaklaşır, kısa bir ışık
     merak    anahtarın, füzenin, nöbetin yerini sorar
              (masum asker de soru sorar)

   Rütbe aldıkça güçlenirler. Güç, sayı ve itibar bir araya gelirse
   günün birinde başa geçmeye kalkarlar (DARBE senaryoları). O an
   karargâhtaysan karşı koyabilirsin; değilsen ülke onlarındır ve
   peşine düşerler (modes/Surgun.js).
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { MEMLEKET, BATIK, IZ, MASUM_MERAK, SORGU, DARBE, SERVIS, SERVIS_KAC, SERVIS_IPUCU, GERCEK } from '../diyalog/AjanSozleri.js';

const ULKE = { volk: 'Volkarya', kas: 'Kasraq' }, sayi = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export class Ajanlar {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.sifirla(); }
  sifirla() { for (const a of this.L ?? []) a._ajan = null; this.L = []; this.dosya = []; this.t = rastgele(80, 160); this.soz = 0; this.d = null; this.ilk = rastgele(160, 320); this.sonDarbe = 0; this.iz = 0; }
  ajanMi(a) { return !!a?._ajan; }
  get canli() { return this.L.filter((a) => a.canli && a.durumKodu !== 'sehit'); }
  get guc() { return this.canli.reduce((t, a) => t + 1 + Math.max(0, (a.kimlik?.rutbe?.sira ?? 1) - 1) * 0.55, 0); }
  /** Her askerin künyesinde bir memleket yazar. */
  memleket(a) { if (a._ajan?.batik) return a._ajan.batik; return MEMLEKET[sayi(a.kimlik?.sicil ?? a.ad) % MEMLEKET.length][0]; }

  /* ---------------- sızma ---------------- */
  sizdir(a = null, ulke = null) {
    const c = this.c; if (this.canli.length >= 5) return null; a ??= rastgeleSec((c.birlik?.askerler ?? []).filter((q) => q.canli && q.durumKodu === 'gorevde' && !q._ajan && (q.sicil?.oldurme ?? 0) < 6)); if (!a || a._ajan) return null; const u = ulke ?? (Math.random() < 0.6 ? 'volk' : 'kas'); a._ajan = { u, batik: Math.random() < 0.28 ? rastgeleSec(BATIK) : null, gercek: rastgeleSec(GERCEK[u]), yil: 2 + ((Math.random() * 6) | 0), ip: 0 }; this.L.push(a); return a;
  }
  /** Yeni gelenlerin arasında biri bulunabilir. */
  katildi(a) { if (this.c.modAdi === 'cephe' && !this.c.online?.acik && Math.random() < 0.075) this.sizdir(a); }

  /* ---------------- küçük açıklar ---------------- */
  /** Sohbetten sonra söylenen söz: masum da konuşur, ajan da. */
  sohbetSozu(a) {
    if (this.soz > 0 || Math.random() > 0.42) return; this.soz = 25; const A = a._ajan, m = MEMLEKET.find((q) => q[0] === this.memleket(a)); let s; if (A) { const r = Math.random(); s = r < 0.34 && m ? m[2] : r < 0.55 ? rastgeleSec(A.u === 'kas' ? IZ.dilKas : IZ.dil) : r < 0.78 ? rastgeleSec(IZ.merak) : m ? m[1] : rastgeleSec(MASUM_MERAK); } else s = m && Math.random() < 0.55 ? m[1] : rastgeleSec(MASUM_MERAK); setTimeout(() => a.canli && this.c.aktif && this.c.hud.birlikSesi?.(a.ad, s), 900);
  }
  /** Atış isabeti: kendi ülkesinin askerine eli titrer. */
  atis(a, d) { const A = a._ajan; if (!A) return 1; const kas = d?.tur?.ulke === 'kas'; return (A.u === 'kas') === kas ? 0.12 : 1; }
  _iz() {
    const c = this.c, L = this.canli.filter((a) => a.durumKodu === 'gorevde' && !a.arac && !a.ceza && !a._ict && !a.hedefDusman && !a._izde); if (!L.length || c.dalgalar.aktifDusmanlar.length || c.surgun?.rejim) return; const a = rastgeleSec(L), h = this.D.zaman.saat, gece = h > 20.5 || h < 5, o = c.oyuncu.konum, u = a.konum.distanceTo(o);
    if (gece && u < 70 && Math.random() < 0.5) { ses._kisa?.(a.konum.clone().setY(a.konum.y + 1.2), 2600, 6, 0.05, 0.09, 1, 'bandpass'); setTimeout(() => ses._kisa?.(a.konum.clone().setY(a.konum.y + 1.2), 2600, 6, 0.10, 0.09, 1, 'bandpass'), 240); if (u < 40) c.hud.altyazi(rastgeleSec(IZ.gece), 3200); return; }
    /* nöbetten ayrılıp uzaklaşır, bir süre durur, döner */ const y = a._ajan.u === 'kas' ? -1 : 0, n = this.D.yolAgi.acikYer(a.konum.x + (y || (Math.random() - 0.5)) * 46, a.konum.z + (y ? 0 : -34) * (gece ? 1 : 0.6), 16, true); if (!n) return; a._izde = { p: n.clone(), t: rastgele(22, 40), geri: a.emir === 'konumlan' ? { h: a.emirHedef?.clone?.(), y: a.konumYaw } : null }; c.birlik.emirVer(a, 'konumlan', a._izde.p, y ? -Math.PI / 2 : Math.PI);
  }
  _izler(dt) { for (const a of this.L) { const z = a._izde; if (!z) continue; if (!a.canli || a.hedefDusman || a.ceza || a._ict) { a._izde = null; continue; } if (a.konum.distanceTo(z.p) < 1.6 || (z.y = (z.y ?? 0) + dt) > 50) { if ((z.t -= dt) <= 0) { a._izde = null; if (z.geri?.h) this.c.birlik.emirVer(a, 'konumlan', z.geri.h, z.geri.y); else this.c.birlik.emriKaldir(a); } } } }
  /** Komutanın sorgusu. */
  sorgula(a) {
    const c = this.c, A = a._ajan; c.hud.altyazi('SEN: Otur. Sana birkaç şey soracağım.', 1800); setTimeout(() => { if (!a.canli) return; if (A) { A.ip++; if (Math.random() < 0.16 + A.ip * 0.13) { c.hud.birlikSesi?.(a.ad, rastgeleSec(SORGU.cozuldu)); a._suc = { k: 'ajan', agir: 3, metin: `${a.ad} sorguda çözüldü: ${ULKE[A.u]} ajanı.`, iftira: false, gun: c.takvim?.gun ?? 1 }; A.cozuldu = true; c.hud.bildirim('AJAN ÇÖZÜLDÜ', `${a.ad} itiraf etti. Cezasını sen ver.`, 'tehlike', 7000, 'ajan'); c.itibar?.degis(3, 'Ajanı konuşturdun', true); return; } c.hud.birlikSesi?.(a.ad, rastgeleSec(SORGU.ajan)); } else { a._sorgu = (a._sorgu ?? 0) + 1; a.moral = kistir((a.moral ?? 1) - 0.08 * a._sorgu, 0.3, 1.5); if (a._sorgu > 2) c.itibar?.degis(-1, 'Masumu sorguya çekip durdun'); c.hud.birlikSesi?.(a.ad, rastgeleSec(SORGU.masum)); } }, 1700);
  }

  /* ---------------- açığa çıkma ---------------- */
  ifsa(a, neden) { const A = a._ajan; if (!A) return; this.L = this.L.filter((q) => q !== a); this.dosya.unshift({ ad: a.ad, u: A.u, ulke: ULKE[A.u], gercek: A.gercek, yil: A.yil, memleket: this.memleket(a), neden, yeni: true, kalan: this.canli.length }); a._ajan = null; if (this.d && this.canli.length < 1) this.d = null; /* kalanlar ürker, bir süre kıpırdamaz */ this.sonDarbe = this.c.zaman; }
  /** Mektup ya da olay bir iz bıraktı: istihbarata düşer. */
  ipucuDus(n = 1) { this.iz = (this.iz ?? 0) + n; const c = this.c; setTimeout(() => c.aktif && !c.surgun?.tuslu && c.hud.bildirim('İSTİHBARATA İZ DÜŞTÜ', 'İçeriye sızanlar hakkında servise sor', 'bilgi', 5200, 'ajaniz'), 2400); }
  /** İstihbarat servisindeki konuşma. @returns {string[]} */
  servis() {
    const d = this.dosya[0], n = this.canli.length, tah = Math.max(0, n + (Math.random() < 0.3 ? (Math.random() < 0.5 ? 1 : -1) : 0)), R = []; if (d?.yeni) { d.yeni = false; const S = [...SERVIS].sort(() => Math.random() - 0.5); R.push(SERVIS[0](d), S.find((q) => q !== SERVIS[0])(d)); if (tah) R.push(rastgeleSec(SERVIS_KAC)(tah)); else R.push('Yazışmalar onunla bitiyor Başkanım. Görünürde başka kimse kalmadı.'); } else if (n) R.push(rastgeleSec([`İçeride ${ULKE[this.canli[0]._ajan.u]} ile konuşan biri var Başkanım. Adını bilmiyoruz.`, 'Dinlediğimiz kanallarda bizim nöbet saatlerimiz okunuyor. Yani içeriden biri yazıyor.', rastgeleSec(SERVIS_KAC)(Math.max(1, tah))])); else { R.push('Şu an elimizde sağlam bir iz yok Başkanım. Ama iz olmaması da bir izdir, gözümüz açık.'); return R; }
    if (n) { const a = rastgeleSec(this.canli), A = a._ajan; R.push(rastgeleSec(SERVIS_IPUCU)({ memleket: this.memleket(a), batik: A.batik, ulke: ULKE[A.u] })); if (this.iz > 2) { this.iz -= 3; R.push(`Elimizdeki izler birleşti Başkanım. Künye numarası ${a.kimlik.sicil.slice(0, 3)} ile başlayan birini arıyoruz.`); } else if (this.iz > 0 && Math.random() < 0.5) { this.iz--; R.push(`Bir de şu var: Aradığımız kişi ${a.kimlik?.rutbe?.ad?.toLocaleLowerCase('tr-TR') ?? 'er'} rütbesinde.`); } } return R;
  }

  /* ---------------- başa geçme ---------------- */
  gunBitti() {
    const c = this.c; if (c.modAdi !== 'cephe' || c.surgun?.rejim || c.online?.acik) return; if (Math.random() < 0.22) this.sizdir(); const n = this.canli.length, gun = c.takvim?.gun ?? 1; if (n < 2 || gun < 3 || this.d) return; const i = c.itibar?.v ?? 50, p = kistir((this.guc - 3.2) * 0.045 + (50 - i) * 0.0045, 0, 0.34); if (Math.random() < p) this.darbeBaslat();
  }
  darbeBaslat(k = null) {
    const c = this.c, A = this.canli.sort((a, b) => (b.kimlik?.rutbe?.sira ?? 1) - (a.kimlik?.rutbe?.sira ?? 1)); if (!A.length) return null; const g = { itibar: c.itibar?.v ?? 50, gun: c.takvim?.gun ?? 1, ajan: A.length, guc: this.guc, baris: c.devlet?.durum !== 'savas' }, S = k ? DARBE.find((q) => q.k === k) : rastgeleSec(DARBE.filter((q) => (!q.sart || q.sart(g)) && q.k !== this._sonK)); if (!S) return null; this._sonK = S.k; this.d = { S, lider: A[0], u: A[0]._ajan.u, t: 0, n: 0, sure: rastgele(150, 260) }; return S;
  }
  _darbe(dt) {
    const d = this.d, c = this.c; if (!d) return; if (!d.lider.canli || !d.lider._ajan) { const y = this.canli[0]; if (!y || Math.random() < 0.6) { this.d = null; return; } d.lider = y; } if (c.isgal?.surer) return; d.t += dt; const I = d.S.isaret, a = d.sure / (I.length + 1); if (d.n < I.length && d.t > a * (d.n + 1)) { c.hud.altyazi(I[d.n++], 5200); ses._kisa?.(null, 300, 2, 0.2, 0.05, 1, 'lowpass'); } if (d.t < d.sure) return;
    /* an geldi */ this.d = null; const K = c.komutan?.konum, yakin = K && c.oyuncu.konum.distanceTo(K) < 62 && !c.oyuncu.arac?.binili; c.surgun.darbe({ lider: d.lider, u: d.u, S: d.S, yakin });
  }
  /** Ülke dışında, esirlik sırasında başa geçecek biri gerekiyorsa. */
  liderSec(u = null) { const a = this.canli.find((q) => !u || q._ajan.u === u) ?? this.sizdir(null, u); return a ?? null; }

  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe') return; this.soz -= dt; if (this.ilk > 0 && (this.ilk -= dt) <= 0 && (c.birlik?.askerler.length ?? 0) > 6) { this.sizdir(); if (Math.random() < 0.5) this.sizdir(); } this._izler(dt); this._darbe(dt); if ((this.t -= dt) <= 0) { this.t = rastgele(70, 170); this._iz(); }
  }
  durumuVer() { const B = this.c.birlik?.askerler ?? []; return { L: this.L.map((a) => [B.indexOf(a), a._ajan]).filter((q) => q[0] >= 0), d: this.dosya.slice(0, 6), i: this.ilk, z: this.iz }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; const B = this.c.birlik?.askerler ?? []; for (const [i, A] of k.L ?? []) if (B[i]) { B[i]._ajan = A; this.L.push(B[i]); } this.dosya = k.d ?? []; this.ilk = k.i ?? 0; this.iz = k.z ?? 0; }
}
void THREE;
