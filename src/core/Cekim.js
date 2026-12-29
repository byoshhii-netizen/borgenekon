/* ============================================================
   Cekim.js — DÜNYANIN İKİNCİ GÖZLERİ

   · kuşbakışı fotoğraf: harekât haritasının zemini, oyunun kendi
     dünyasıdır (dik kamerayla bir kez çekilir).
   · güvenlik kameraları: seçilen noktadan GERÇEK görüntü. Her
     çağrıda dünya küçük bir hedefe çizilir; görüntü işlemciye
     hiç inmez, ekran kartında kalır.
   ============================================================ */

import * as THREE from 'three';

const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** Kamera görüntüsü: pozlama, tarama çizgisi, parazit, gece kipi. */
export function kameraMalzemesi(doku, { yuzey = false, ...ek } = {}) {
  return new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false, transparent: true, ...ek,
    uniforms: { t: { value: doku }, uZ: { value: 0 }, uGece: { value: 0 }, uIsi: { value: 0 }, uParazit: { value: 0 }, uCiz: { value: 1 }, uLin: { value: 0 }, uPoz: { value: 1 } },
    vertexShader: yuzey ? 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' : VS,
    fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D t; uniform float uZ, uGece, uIsi, uParazit, uCiz, uLin, uPoz;
      float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 al(vec2 u){ return max(texture2D(t, clamp(u, 0.0, 1.0)).rgb, vec3(0.0)); }
      void main(){
        vec2 u = v, m = u - 0.5; u += m * dot(m, m) * 0.10;
        float yirt = step(0.985, n(vec2(floor(u.y * 34.0), floor(uZ * 9.0)))) * (0.2 + uParazit); u.x += yirt * 0.035 * (n(vec2(uZ, 3.0)) - 0.5);
        vec3 c = vec3(al(u + vec2(0.0016, 0.0)).r, al(u).g, al(u - vec2(0.0016, 0.0)).b);
        c *= mix(1.15, 9.0, uGece) * uPoz; if (uIsi > 0.5) { float q = dot(c, vec3(0.3, 0.59, 0.11)); c = vec3(q > 40.0 ? 40.0 : min(q, 1.4) * 0.6); } c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); c = pow(c, vec3(1.0 / 2.2));
        float g = dot(c, vec3(0.30, 0.59, 0.11));
        c = mix((mix(vec3(g), c, 0.74) - 0.5) * 1.14 + 0.49, vec3(0.42, 1.0, 0.55) * (g * 1.15 + 0.035), step(0.5, uGece));
        c = mix(c, mix(vec3(0.04, 0.03, 0.10), vec3(1.0, 0.86, 0.45), smoothstep(0.15, 0.95, g)), uIsi);
        c *= 1.0 - uCiz * 0.06 * step(0.5, fract(gl_FragCoord.y * 0.34)); c += (n(v * 911.0 + fract(uZ)) - 0.5) * (0.05 + uGece * 0.07 + uParazit * 0.55);
        c *= 1.0 - dot(m, m) * 0.95; c *= 0.97 + 0.03 * sin(uZ * 31.0);
        if (uLin > 0.5) c = pow(max(c, vec3(0.0)), vec3(2.2)) * 0.5;
        gl_FragColor = vec4(c, 1.0);
      }`
  });
}

export class Cekim {
  constructor(motor) {
    this.motor = motor; this.kamera = new THREE.PerspectiveCamera(58, 16 / 9, 0.3, 1200); this.kamera.layers.mask = 27;
    this.ekran = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sahne = new THREE.Scene(); this.dortgen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.dortgen.frustumCulled = false; this.sahne.add(this.dortgen);
    this.kanallar = [];
  }

  /** Kanal hedefi: küçük, tek örnekli. */
  kanal(i, en = 512, boy = 288) {
    const h = this.kanallar[i]; if (h && h.width === en && h.height === boy) return h; h?.dispose();
    return (this.kanallar[i] = new THREE.WebGLRenderTarget(en, boy, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }));
  }

  /** Dünyayı verilen gözden hedefe çizer. Gölge haritasına dokunmaz. */
  cek(hedef, konum, bakis, fov = 58, sicak = null) {
    const m = this.motor, R = m.render, k = this.kamera, eski = R.getRenderTarget(), S = R.shadowMap; k.fov = fov; k.aspect = hedef.width / hedef.height; k.updateProjectionMatrix(); k.position.copy(konum); k.lookAt(bakis); k.updateMatrixWorld(true);
    const g = S.enabled && m.golge; if (g) m.golge.atla = true;
    R.setRenderTarget(hedef); R.clear(true, true, true); R.render(m.sahne, k);
    /* ısı kipi: canlılar aynı derinlikle, tek parlak renkte yeniden çizilir */
    if (sicak?.length) { const s = this._sicak ??= Object.assign(new THREE.Scene(), { overrideMaterial: new THREE.MeshBasicMaterial({ color: new THREE.Color(90, 90, 90), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, fog: false, toneMapped: false }) }), oto = R.autoClear; s.children = sicak; R.autoClear = false; R.render(s, k); R.autoClear = oto; s.children = []; }
    R.setRenderTarget(eski); if (g) m.golge.atla = false;
  }

  /** Ekranın bir dikdörtgenine malzeme çizer (CSS pikseli). */
  yapistir(mal, r) {
    const R = this.motor.render, c = R.domElement, sx = c.width / innerWidth, sy = c.height / innerHeight; R.setRenderTarget(null);
    const v = this._v ??= new THREE.Vector4(), s = this._s ??= new THREE.Vector4(); R.getViewport(v); R.getScissor(s); const st = R.getScissorTest(), pr = R.getPixelRatio();
    const x = r.left * sx / pr, y = (innerHeight - r.bottom) * sy / pr, w = r.width * sx / pr, h = r.height * sy / pr; R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.setScissorTest(true);
    this.dortgen.material = mal; R.render(this.sahne, this.ekran); R.setViewport(v); R.setScissor(s); R.setScissorTest(st);
  }

  /** Kuşbakışı fotoğraf: `kapsam` metrelik kare, `boy` piksel tuval. */
  kusbakisi(dunya, kapsam, boy = 2048, mx = 0, mz = 0, dis = false) {
    const m = this.motor, R = m.render, z = dunya.zaman, yedek = z.kayitVerisi(), sis = m.sahne.fog?.density, gizli = [];
    z.kayittanYukle({ saat: 10.4, hava: 'acik' });
    if (m.sahne.fog) m.sahne.fog.density = 0; m.golgeTakip?.(new THREE.Vector3(mx, 0, mz + (mz ? 0 : 60))); m.golge?.tazele?.();
    /* yukarıdan ince çizgi gibi duran kart yapraklar yerine haritada
       daire basılır; çim, gökyüzü ve canlılar da kareye girmez */
    m.sahne.traverse((n) => { if (n.visible && (/agac-yaprak|cimen|cali|bulut/i.test(n.name) || n.isSprite || m.golge?.hareketli?.has(n) || n === dunya.gokyuzu.nesne || n === dunya.sizmaMalzeme)) { n.visible = false; gizli.push(n); } });
    const bolge = [dunya.ulke, dunya.havalimani, dunya.kasaba, ...(dunya.devlet ?? [])].filter(Boolean).map((b) => [b.nesne, b.nesne.visible]); if (dis && dunya.disArazi) { dunya.disArazi.kur(); bolge.push([dunya.disArazi.nesne, dunya.disArazi.nesne.visible]); } for (const [n] of bolge) n.visible = true;      // uzak bölgeler gizli olabilir
    const y = kapsam / 2, k = new THREE.OrthographicCamera(-y, y, y, -y, 1, 760); k.layers.mask = 27; k.position.set(mx, 380, mz); k.up.set(0, 0, -1); k.lookAt(mx, 0, mz); k.updateMatrixWorld(true);
    const ham = new THREE.WebGLRenderTarget(boy, boy, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: 4 }), son = new THREE.WebGLRenderTarget(boy, boy);
    const eski = R.getRenderTarget(); R.setRenderTarget(ham); R.clear(true, true, true); R.render(m.sahne, k);
    this.dortgen.material = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: ham.texture }, p: { value: 1 / boy } }, vertexShader: VS,
      fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D t; uniform float p;
        vec3 a(vec2 o){ vec3 c = max(texture2D(t, v + o * p).rgb, 0.0) * 1.35; return pow(clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0), vec3(1.0 / 2.2)); }
        void main(){ vec3 c = a(vec2(0.0)); c += (c * 4.0 - a(vec2(1.0, 0.0)) - a(vec2(-1.0, 0.0)) - a(vec2(0.0, 1.0)) - a(vec2(0.0, -1.0))) * 0.22; float g = dot(c, vec3(0.3, 0.59, 0.11)); gl_FragColor = vec4(clamp(mix(vec3(g), c, 0.62), 0.0, 1.0), 1.0); }` });
    R.setRenderTarget(son); R.render(this.sahne, this.ekran);
    const bayt = new Uint8Array(boy * boy * 4); R.readRenderTargetPixels(son, 0, 0, boy, boy, bayt); R.setRenderTarget(eski); this.dortgen.material.dispose(); ham.dispose(); son.dispose();
    const c = document.createElement('canvas'); c.width = c.height = boy; const g = c.getContext('2d'), im = g.createImageData(boy, boy); for (let s = 0; s < boy; s++) im.data.set(bayt.subarray((boy - 1 - s) * boy * 4, (boy - s) * boy * 4), s * boy * 4); g.putImageData(im, 0, 0);
    for (const n of gizli) n.visible = true; for (const [n, v] of bolge) n.visible = v; if (m.sahne.fog) m.sahne.fog.density = sis; z.kayittanYukle(yedek); m.golge?.tazele?.();
    return c;
  }
}

let TEK = null;
export const cekim = (motor = null) => (TEK ??= motor ? new Cekim(motor) : null);
