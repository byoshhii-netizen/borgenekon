/* ============================================================
   Duruslar.js — ASKERİN UZUN SÜRE KORUDUĞU DURUŞLAR

     hazirol   topuk bitişik, kollar yanda
     rahat     ayak açık, eller arkada
     sinav     şınav; sayar
     tekayak   tek ayak üstünde, yoruldukça sallanır
     tutuklu   eller arkada, baş önde

   Friendly.guncelle `_durus` varken askeri yerinde tutar ve en
   sonda durusPozu'nu çağırır. Tüfek sırttadır.
   ============================================================ */
import * as THREE from 'three';
import { dik, sinavPozu } from './Pozlar.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SIRT = V(-0.08, 1.14, -0.175), QS = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7, 0.35, 1.45)), H = V(), D = V();
/** Tüfek sırtta (sinavda da öyle kalır). */
function sirtaAs(k, w) { const n = k.silahTasiyici; if (!n) return; n.visible = true; n.position.lerp(SIRT, w); n.quaternion.slerp(QS, w); }

export function durusPozu(k, S, dt) {
  S.t = (S.t ?? Math.random() * 9) + dt; S.w = Math.min(1, (S.w ?? 0) + dt * 1.7); const w = S.w, t = S.t, n = Math.sin(t * 1.35);
  if (S.tur === 'sinav') {
    /* on beşte bir nefes alır, sayı ilerledikçe ağırlaşır */ S.y = Math.min(1, (S.y ?? 0) + (S.dur ? -dt : dt) * 0.7); if (S.y < 0) S.y = 0; const yor = Math.min(1, (S.yapilan ?? 0) / 220), hz = 1.45 - yor * 0.55, din = S.dinlen > 0; if (din) S.dinlen -= dt; else if (S.y >= 1 && !S.dur) { S.f = (S.f ?? 0) + dt * hz * 0.5; if (S.f >= 1) { S.f -= 1; S.yapilan = (S.yapilan ?? 0) + 1; S.sayildi?.(S.yapilan); if (S.yapilan % 15 === 0) S.dinlen = 2 + yor * 5; } }
    const f = S.f ?? 0, inis = din ? 0.06 + 0.03 * Math.sin(t * 3) : 0.5 - 0.5 * Math.cos(f * Math.PI * 2); dik(k); sinavPozu(k, S.y, inis, t); sirtaAs(k, 1); return;
  }
  const eski = w < 1 ? [k.govde.quaternion.clone(), ...['sag', 'sol'].flatMap((y) => [k.bacaklar[y].kalca.quaternion.clone(), k.bacaklar[y].diz.quaternion.clone(), k.kollar[y].omuz.quaternion.clone(), k.kollar[y].dirsek.quaternion.clone()])] : null; dik(k); k.govde.position.y = n * 0.003;
  if (S.tur === 'rahat' || S.tur === 'tutuklu') { const tu = S.tur === 'tutuklu'; for (const [y, i] of [['sag', 1], ['sol', -1]]) { k.bacaklar[y].kalca.rotation.z = i * (tu ? 0.05 : 0.13); H.set(i * 0.045, 0.99, -0.185); D.set(i * 0.9, -0.1, -0.55); k._koluHedefe(y, H, null, D); } k.kafaGrup.rotation.set(tu ? 0.30 + n * 0.02 : 0, tu ? Math.sin(t * 0.3) * 0.12 : (S.bak ?? 0), 0); if (tu) k.govde.rotation.x = 0.05; }
  else if (S.tur === 'tekayak') { const y = S.ayak ?? 'sag', d = y === 'sag' ? 'sol' : 'sag', yor = Math.min(1, t / 160), s = Math.sin(t * 1.9) * (0.02 + yor * 0.05) + Math.sin(t * 5.3) * 0.008 * (1 + yor), tok = Math.pow(Math.max(0, Math.sin(t * 0.23 + 1)), 18) * yor; k.bacaklar[y].kalca.rotation.set(-1.18 + tok * 1.0 + n * 0.03, 0, (y === 'sag' ? 1 : -1) * 0.05); k.bacaklar[y].diz.rotation.set(1.62 - tok * 1.4, 0, 0); k.bacaklar[d].kalca.rotation.set(0.02, 0, 0); k.govde.rotation.set(0.03, 0, s * (y === 'sag' ? 1 : -1) + (y === 'sag' ? -0.03 : 0.03)); for (const [q, i] of [['sag', 1], ['sol', -1]]) { k.kollar[q].omuz.rotation.set(0.05, 0, i * (0.16 + Math.abs(s) * 6 + tok * 0.7)); k.kollar[q].dirsek.rotation.set(-0.22, 0, 0); } k.kafaGrup.rotation.set(0.08 + yor * 0.12, 0, -s * 0.6); }
  else { for (const [y, i] of [['sag', 1], ['sol', -1]]) { k.kollar[y].omuz.rotation.set(0.02, 0, i * 0.055); k.kollar[y].dirsek.rotation.set(-0.06, 0, 0); } k.kafaGrup.rotation.set(-0.03, S.bak ?? 0, 0); }
  sirtaAs(k, w); if (eski) { const e = w * w * (3 - 2 * w); let j = 0; const kar = (q) => { const y = q.quaternion.clone(); q.quaternion.slerpQuaternions(eski[j++], y, e); }; kar(k.govde); for (const y of ['sag', 'sol']) { kar(k.bacaklar[y].kalca); kar(k.bacaklar[y].diz); kar(k.kollar[y].omuz); kar(k.kollar[y].dirsek); } }
}
