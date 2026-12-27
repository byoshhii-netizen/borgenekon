/* ============================================================
   SehirIndir.js — GERÇEK HARİTAYI TARAYICI İNDİRİR

   Oyun Node.js ile açıldıysa haritayı sunucusu indirir ve klasöre
   yazar. Python ile açıldıysa bu iş arka plandaki bir işçiye
   düşer: oyun takılmaz, sonuç tarayıcının deposunda kalır.
   ============================================================ */
const ISCI = `
  onmessage = async (e) => {
    const { kod, bolge, k } = e.data, m = { exports: {} }; new Function('module', 'exports', kod)(m, m.exports);
    const getir = async (u, { govde = null } = {}) => { const c = await fetch(u, govde ? { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: govde } : {}); if (!c.ok) throw new Error('HTTP ' + c.status); return new Uint8Array(await c.arrayBuffer()); };
    const coz = async (v) => new Uint8Array(await new Response(new Blob([v]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    try { const s = await m.exports.hazirla(bolge, { getir, coz, durum: {} }), d = await caches.open('borgenekon-harita'); await d.put('/harita/' + k, new Response(JSON.stringify(s), { headers: { 'Content-Type': 'application/json' } })); postMessage({ tamam: true, n: s.sayim }); } catch (h) { postMessage({ hata: h.message }); }
  };`;
export async function arkadaIndir(L) {
  if (!globalThis.caches || !globalThis.Worker || !L.length) return; const kod = await (await fetch('src/sehir/HaritaCekirdek.cjs')).text(), B = await (await fetch('assets/sehir/bolgeler.json')).json(), adr = URL.createObjectURL(new Blob([ISCI], { type: 'text/javascript' }));
  for (const k of L) await new Promise((tamam, hata) => { const w = new Worker(adr); w.onmessage = (e) => { w.terminate(); e.data.tamam ? tamam() : hata(new Error(B[k].ad + ': ' + e.data.hata)); }; w.onerror = (e) => { w.terminate(); hata(new Error(e.message)); }; w.postMessage({ kod, bolge: B[k], k }); });
  URL.revokeObjectURL(adr);
}
