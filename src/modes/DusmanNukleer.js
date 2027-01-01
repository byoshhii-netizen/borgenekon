/* ============================================================
   DusmanNukleer.js — KARŞI TARAF DÜĞMEYE BASARSA

   Volkarya'nın da başlığı var. İlişki dibe vurmuşsa, bizden artık
   korkmuyorsa ya da ilk biz atmışsak kullanabilir. İstihbarat
   ateşlendiğini haber verir, dört dakikalık sayım başlar; başlık
   sayımın bitmesine beş saniye kala düşer. O dört dakikada halk
   ve asker sığınağa iner. Son bir dakikada füze görünür: hava
   savunması ya da uçak onu vurabilir.
   ============================================================ */
import * as THREE from 'three';
import { el, isaretliRastgele, kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SURE = 240, ERKEN = 5, GORUNUR = 62;
const HEDEF = [['Köz kasabası', V(0, 0, 215)], ['Ana karargâh', V(0, 0, 45)], ['Havalimanı', V(-20, 0, 395)]];

export class DusmanNukleer {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.yazi = el('div', { id: 'nuk-sayim', 'aria-live': 'assertive' }, this.yU = el('span', { metin: 'NÜKLEER SALDIRI' }), this.yB = el('b'), this.yS = el('small')); document.body.append(this.yazi); this.sifirla(); }
  sifirla() { this.is = null; this.bak = 200; this.atilan = 0; this.yedik = 0; this.yazi.classList.remove('acik'); }
  durumuVer() { return { a: this.atilan, y: this.yedik, t: this.is ? [Math.round(this.is.t), this.is.i] : 0 }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; this.atilan = k.a ?? 0; this.yedik = k.y ?? 0; if (k.t) { this.at(k.t[1]); this.is.t = k.t[0]; } }
  /** Saatlik ihtimal; masadaki istihbarat satırı da bunu okur. */
  get tehlike() {
    const c = this.c, d = c.devlet, M = c.maresal; if (c.modAdi !== 'cephe' || c.online?.acik || HILE.dalgaYok || !d || d.yonetimde || d.durum === 'baris' || (M?.ateskes ?? 0) > 0 || M?.maresalOldu || (c.takvim?.gun ?? 1) < 3 || !M.ayakta('cephane')) return 0;
    const i = d.iliski, bizAttik = (c.nukleer.atilan ?? 0) + (c.aziz?.atilan ?? 0); let p = i > -45 ? 0 : kistir((-45 - i) / 55, 0, 1) * 0.10; if (bizAttik) p += 0.16; p *= 1.25 - d.korku / 100; if (c.nukleer.hazir) p *= 0.55; if (M.moral < 25) p *= 1.5; return kistir(p / (1 + this.atilan * 1.5), 0, 0.35);
  }
  at(i = null) {
    if (this.is) return; i ??= (Math.random() * HEDEF.length) | 0; const c = this.c, [ad, p] = HEDEF[i], h = p.clone(); h.x += isaretliRastgele(20); h.z += isaretliRastgele(20); h.y = this.D.yukseklik(h.x, h.z); this.is = { t: 0, i, ad, h, m: null }; this.atilan++; ses.siren?.(c.oyuncu.konum, 22); c.hud.bildirim('DRENOVA NÜKLEER ATEŞLEDİ', `Hedef: ${ad}. Dört dakika.`, 'tehlike', 9000, 'nuk'); c.hud.generalMesaji?.(rastgeleSec(['Başkanım, dinleme doğruladı: başlığı ateşlediler. Herkesi sığınağa indiriyorum, siz de inin.', 'Başkanım bu tatbikat değil. Dört dakikamız var. Kapıları açtım, halk iniyor.']), { sure: 7000 });
    const G = c.siginma; if (G) { if (G.halk === 'yok' && !c.isgal?.kapali) G.halkGir(); if (G.asker === 'yok') G.askerGir(); }
  }
  _fuze(S) {
    const c = this.c, F = c.dusmanFuze; F._kaldir({ h: () => S.h, nuk: true }); const m = F.ucan.at(-1); if (!m) return; m.h.copy(S.h); m.nuk = true; m.T = GORUNUR - ERKEN; m.t = 0; m.nesne.scale.setScalar(1.25); m.can = 5; const vur = m.hasarAl; m.hasarAl = () => { if (--m.can > 0 || !m.canli) return; vur(); this._onlendi(); }; S.m = m; c.hud.altyazi('TELSİZ: Radarda! Başlık tepede, vurabilen vursun!', 4200); ses.siren?.(c.oyuncu.konum, 14);
  }
  _onlendi() { if (!this.is) return; this.is = null; this.yazi.classList.remove('acik'); const c = this.c; c.hud.bildirim('BAŞLIK HAVADA VURULDU', 'Patlamadan parçalandı', 'basari', 9000, 'nuk'); c.itibar?.degis?.(8, 'nükleer önlendi'); setTimeout(() => c.hud.generalMesaji?.('Vuruldu Başkanım! Vuruldu… Bir sigara yakacağım, müsaadenizle.', { sure: 5200 }), 1800); }
  guncelle(dt) {
    const c = this.c; if (!this.is) { if ((this.bak -= dt) <= 0) { this.bak = 150; const p = this.tehlike; if (p > 0 && !c.isgal?.surer && !c.uyuyor && !c.nukleer.is && Math.random() < p) this.at(); } return; }
    const S = this.is; S.t += dt; const kal = Math.max(0, SURE - S.t), s = Math.ceil(kal), m = `${String((s / 60) | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; this.yazi.classList.add('acik'); if (this.yB.textContent !== m) { this.yB.textContent = m; if (s <= 15 || s % 30 === 0) ses.arayuz(s <= 15 ? 'hata' : 'gez'); if (s === 120 || s === 60) ses.siren?.(c.oyuncu.konum, 10); } const o = c.oyuncu.konum, ic = this.D.siginaktaMi(o.x, o.y, o.z); this.yS.textContent = ic ? 'Sığınaktasın, kapıyı kapat' : `Hedef ${S.ad} · ${Math.round(Math.hypot(o.x - S.h.x, o.z - S.h.z))} m · sığınağa in`; this.yazi.classList.toggle('guven', ic);
    if (!S.m && kal <= GORUNUR) this._fuze(S);
    if (kal <= ERKEN) { this.is = null; this.yazi.classList.remove('acik'); const F = c.dusmanFuze; if (S.m?.canli) F._sil(S.m); this.yedik++; c.nukleer._patla(S.h, 'DÜŞMAN BAŞLIĞI', true); }
  }
}
