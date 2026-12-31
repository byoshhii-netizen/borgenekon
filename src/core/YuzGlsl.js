/* ============================================================
   YuzGlsl.js — yüzün piksel boyası (core/Yuzey.js bedenYuzeyi içine)

   vYz.x < 0 olan köşeler yüzdür: -(1 + kıl + 8·iris + 32·bayrak).
   bayrak: 1 başlık altında kısa saç, 2 kır saç, 4 asker (kir, ter).
   Konumlar kafa duruş uzayındadır; göz çizgisi y = 1.6815.
   Ölçüler Yuz.js ile aynıdır.
   ============================================================ */
/** Köşe: göz kırpma, çene, bakış. On üçüncü kemik ağ taşımaz, yalnız bu dört sayıyı taşır (bkz. Devinim.js yuzCanlandir). */
export const YUZ_KOSE = /* glsl */`
  vYd = vec4(1., 0., 0., 0.);
  #ifdef USE_SKINNING
  if (aYuzey.x < -.5) {
    vYd = getBoneMatrix(12.)[0]; float s = position.x < 0. ? -1. : 1.; vec3 g = position - vec3(s * .0318, 1.6815, .0665);
    if (aYuzey.y > .2 && dot(g, g) < .0150 * .0150 && g.z > .002 && g.y > -.0012 && abs(g.x) < .0152) { float r = length(g.yz), a = atan(g.y, g.z), u = g.x / .0146; a -= vYd.x * .66 * max(0., 1. - u * u) * (1. - smoothstep(.34, 1.02, a)); transformed.y = 1.6815 + r * sin(a); transformed.z = .0665 + r * cos(a); }
    float y = position.y - 1.6815, w = smoothstep(-.0600, -.0622, y) * smoothstep(-.150, -.104, y) * smoothstep(-.010, .045, position.z); if (aYuzey.y > .54 && aYuzey.y < .60) w = step(y + .0605 - position.x * position.x * 1.31, -.0003); transformed.y -= vYd.y * .0085 * w; transformed.z -= vYd.y * .0030 * w;
  }
  #endif
`;
export const YUZ_GLSL = /* glsl */`
  float kd = floor(-vYz.x - .5), fl = floor(kd / 32.), gzr = floor(mod(kd, 32.) / 8.), kil = floor(mod(kd, 8.) + .5), kisa = mod(fl, 2.), kir = mod(floor(fl / 2.), 2.), ask = step(4., mod(fl, 8.)), tamS = step(8., mod(fl, 16.)), kul = step(16., fl);
  vec3 f = vYp - vec3(0., 1.6815, 0.); float ax = abs(f.x), erk = step(kil, 5.5), yk = clamp(1.3 - length(vViewPosition) * .10, 0., 1.);
  vec3 ten = diffuseColor.rgb; float tl = dot(ten, vec3(.3, .59, .11));
  if (vYz.y < .2) {
    /* göz: beyaz, damar, iris lifleri, gözbebeği, kapak gölgesi */
    vec2 e = vec2(ax - .0315 - sign(f.x) * vYd.z, f.y - .0002 - vYd.w); float r = length(e), w = fwidth(r) + .00015;
    vec3 ak = vec3(.375, .335, .305); ak *= 1. - .30 * smoothstep(.0055, .0125, abs(e.x)); ak = mix(ak, vec3(.30, .13, .10), smoothstep(.0085, .0130, -e.x) * .75 + smoothstep(.60, .75, yzN(vec3(e.x * 260., e.y * 1500., 4.))) * smoothstep(.0065, .012, abs(e.x)) * .30);
    vec3 ic = gzr < .5 ? vec3(.052, .024, .010) : gzr < 1.5 ? vec3(.070, .056, .022) : gzr < 2.5 ? vec3(.058, .086, .105) : vec3(.040, .082, .040); float lf = yzN(vec3(atan(e.y, e.x) * 11., r * 420., 2.)); ic *= .55 + 1.0 * lf; ic *= mix(1.35, .30, smoothstep(.0034, .0060, r));
    vec3 g = mix(ak, ic, smoothstep(.0061 + w, .0061 - w, r)); g = mix(g, vec3(.004), smoothstep(.0026 + w, .0026 - w, r)); g *= mix(.30, 1., smoothstep(.0052, .0012, f.y)) * mix(.65, 1., smoothstep(-.0052, -.0028, f.y));
    diffuseColor.rgb = vYd.x > .985 && vYd.y < .001 ? mix(vec3(.17, .095, .065), vec3(.05, .025, .02), smoothstep(.0012, .0003, abs(f.y + .0030))) : g;
  } else if (vYz.y > .54 && vYz.y < .60) {
    /* dudak: dikey ince çatlaklar, ağız aralığı karanlık */
    float l = yzN(vec3(f.x * 900., f.y * 160., 1.)); diffuseColor.rgb *= vec3(.92, .88, .86) * (.84 + .30 * l) * mix(.30, 1., smoothstep(.0001, .0011, abs(f.y + .0605 - f.x * f.x * 1.3))); yzYy = l * .00022 * yk; yzR = -.12;
  } else if (vYz.y > .605 && vYz.y < .65) {
    float on = smoothstep(.020, .060, f.z), n1 = yzN(vYp * 46.), n2 = yzN(vYp * 130.), p = yzN(vYp * 900.);
    /* kan: yanak, burun, kulak, göz kapağı; damar; ten lekesi */
    float yn = exp(-pow((ax - .046) / .020, 2.) - pow((f.y + .032) / .020, 2.)) * on, br = exp(-pow(f.x / .015, 2.) - pow((f.y + .034) / .014, 2.)) * on, ka = smoothstep(.074, .082, ax), gc = exp(-pow((ax - .032) / .019, 2.) - pow((f.y + .001) / .0125, 2.)) * on, kn = clamp(yn * .55 + br * .75 + ka * .6 + gc * .35, 0., 1.);
    ten *= mix(vec3(1.), vec3(1.13, .80, .76), kn * .75); ten *= 1. + (n1 - .5) * vec3(.14, .22, .24) + (n2 - .5) * .10 + (p - .5) * .12 * yk;
    /* göz çukuru ve göz altı morluğu */ ten *= 1. - gc * .20; ten *= mix(vec3(1.), vec3(.86, .78, .80), exp(-pow((ax - .030) / .015, 2.) - pow((f.y + .0165) / .0050, 2.)) * on * .75);
    /* kapak kıvrımı */ float kv = exp(-pow((f.y - .0098 + pow((ax - .032) / .022, 2.) * .0050) / .0009, 2.)) * smoothstep(.020, .012, abs(ax - .032)) * on; ten *= 1. - kv * .42; yzYy -= kv * .0004;
    /* burun deliği, kanat kıvrımı, ağız köşesi, gülme çizgisi */
    ten = mix(ten, mix(vec3(.020, .006, .005), vec3(.30, .27, .22), smoothstep(-.06066, -.06052, f.y) * step(.04, vYd.y) * (.7 + .3 * step(.12, fract(ax * 150.)))), smoothstep(-.0590, -.0594, f.y) * smoothstep(-.0646, -.0640, f.y) * smoothstep(.0232, .0212, ax + abs(f.y + .0614) * 2.) * step(.06, f.z)); ten *= 1. - .90 * exp(-pow((ax - .0062) / .0030, 2.) - pow((f.y + .0432) / .0026, 2.)) * smoothstep(.080, .092, f.z); float kc = exp(-pow((length(vec2(ax - .0105, (f.y + .0360))) - .0088) / .0014, 2.)) * smoothstep(.008, .013, ax) * on; ten *= 1. - kc * .30;
    vec2 a0 = vec2(.0185, -.0330), b0 = vec2(.0330, -.0640), pa = vec2(ax, f.y) - a0, ba = b0 - a0; float hh = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.), dg = length(pa - ba * hh); float gl = exp(-pow(dg / .0020, 2.)) * on * erk; ten *= 1. - gl * .20 * (1. - hh * .4); yzYy -= gl * .0009;
    /* alın, kaş arası ve göz kenarı çizgileri */
    if (erk > .5) { float y0 = f.y + (n1 - .5) * .004 + ax * ax * 1.2, al = 0.; for (int i = 0; i < 3; i++) al += exp(-pow((y0 - .0360 - float(i) * .0095) / .0008, 2.)); al *= smoothstep(.045, .020, ax) * on; float kz = 0.; for (int i = 0; i < 3; i++) kz += exp(-pow((f.y - .0010 - (ax - .049) * (float(i) - 1.) * .75 + (n1 - .5) * .002) / .0006, 2.)); kz *= smoothstep(.049, .052, ax) * smoothstep(.063, .056, ax) * step(.02, f.z); float ks = exp(-pow((ax - .0052 - (f.y - .018) * .12) / .0008, 2.)) * smoothstep(.010, .014, f.y) * smoothstep(.030, .024, f.y) * on; float cz = al * .7 + kz * .7 + ks; ten *= 1. - cz * .16; yzYy -= cz * .00035; }
    /* kıl: kaş, sakal, bıyık, başlık altındaki saç */
    vec3 kl = kir > .5 ? vec3(.26, .245, .225) : clamp(ten * vec3(.062, .046, .038), 0., 1.); float h = 0.;
    { float u = (ax - .0115) / .0410, yb = .0168 + .0052 * sin(clamp(u, 0., 1.) * 2.35) - .0050 * u * u, th = mix(.0060, .0026, clamp(u, 0., 1.)) * (kil > 5.5 ? .55 : 1.), ts = yzN(vec3(f.x * 340. + f.y * 900. * sign(f.x), f.y * 380., 5.)); float ks = smoothstep(th * 1.25, th * .35, abs(f.y - yb) + (ts - .5) * .0028) * smoothstep(-.03, .06, u) * smoothstep(1.06, .90, u) * on; h = max(h, ks * (.80 + .20 * ts)); yzYy += ks * ts * .0004; }
    if (erk > .5) {
      float ts = yzN(vec3(vYp.x * 760., vYp.y * 210., vYp.z * 760.)), nk = yzN(vYp * vec3(1500., 900., 1500.)), ya = mix(-.026, -.0500, smoothstep(.015, .078, f.z)), kb = (n1 - .5) * .010 + (ts - .5) * .008;
      float sk = smoothstep(ya + .006, ya - .007, f.y + kb) * smoothstep(-.146, -.112, f.y + kb) * smoothstep(-.006, .010, f.z + kb), fv = smoothstep(.034, .026, ax) * smoothstep(-.0415, -.0455, f.y + kb * .4) * smoothstep(.055, .070, f.z), fa = smoothstep(.033, .024, ax) * step(-.066, f.y) * fv, sb = smoothstep(.048, .060, ax) * smoothstep(.034, .016, f.z) * smoothstep(-.012, .000, f.z + kb) * smoothstep(-.040, -.020, f.y) * smoothstep(.050, .040, f.y);
      float bolge = clamp(max(sk, fv), 0., 1.) * (1. - .8 * exp(-pow(f.x / .0050, 2.) - pow((f.y + .073) / .0050, 2.)));
      float dl = kil < .5 ? .20 : kil < 1.5 ? .26 : kil < 2.5 ? .92 : kil < 3.5 ? .74 : kil < 4.5 ? .46 : .96; if (kil > .5 && kil < 1.5) dl = mix(dl, .95, fa);
      float yg = kil < 1.5 && fa * kil < .5 || kil > 3.5 && kil < 4.5 ? mix(.55, .30 + .55 * smoothstep(.40, .66, nk), yk) : mix(.95, .72 + .5 * ts, yk); h = max(h, bolge * dl * yg); h = max(h, sb * (.55 + .5 * ts) * .9); yzYy += bolge * dl * ts * .0005;
      ten = mix(ten, ten * vec3(.80, .84, .90), bolge * .35);
      if (kisa > .5) { float en = smoothstep(.030, .004, f.z - (f.y + .0) * .5 + kb) * smoothstep(-.055, -.018, f.y - f.z * .18 + kb); en *= mix(smoothstep(.050, .020, f.y), 1., ask); h = max(h, min(1., en) * (.62 + .4 * ts)); }
    }
    if (tamS > .5) { float kb = (n1 - .5) * .012 + (n2 - .5) * .006, ar = smoothstep(.02, -.03, f.z), /* önde alın çizgisi; ensede kulak altından düz iner, berber işi incelerek biter */ hy = mix(mix(.0640, .0180, smoothstep(.030, .062, ax)) + smoothstep(.020, .0, ax) * .003, -.0420 - .0100 * smoothstep(.055, .010, ax), ar) + kb * .8, en = smoothstep(mix(-.003, -.012, ar), mix(.004, .011, ar), f.y - hy + (n2 - .5) * .006 * ar), t2 = yzN(vec3(vYp.x * 900., vYp.y * 260. + vYp.z * 260., vYp.z * 700. - vYp.x * 200.)); en = min(1., en); h = max(h, en * (.80 + .3 * t2)); kl *= mix(1., .55 + .9 * t2, en); yzYy += en * t2 * .0009; }
    /* cepheden gelen kir ve ter */ if (ask > .5) { float kt = smoothstep(.52, .74, yzN(vYp * 21. + 4.) * .6 + yzN(vYp * 60.) * .4); ten = mix(ten, ten * vec3(.52, .46, .40), kt * .55); }
    h *= 1. - kul; ten = mix(ten, kl, clamp(h, 0., 1.)); diffuseColor.rgb = ten; yzYy += (p - .5) * .00010 * yk + (n2 - .5) * .00022;
    yzR = -.10 * clamp(br + smoothstep(.02, .05, f.y) * on * .8 + yn * .5, 0., 1.) + h * .12;
  } else if (vYz.y > .50 && vYz.y < .54) { float ts = yzN(vec3(vYp.x * 620., vYp.y * 95., vYp.z * 620.)), t2 = yzN(vec3(vYp.x * 1500., vYp.y * 240., vYp.z * 1500.)); diffuseColor.rgb *= .45 + .80 * ts + .45 * (t2 - .5); yzYy = (ts * .0011 + t2 * .0004) * yk; }
  yzYuz = 1.;
`;
