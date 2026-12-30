/* The natural world of One moon late.
   Perlin noise (mountains), spline roads, splat mapping (grass, rock, snow, sand), water shader (lakes),
   Poisson scatter (trees), wind shader (grass), volumetric clouds, atmospheric scattering (sky),
   chunk streaming (a world that never ends). game.js calls into this file. */
window.Nature = (() => {
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- 1. Perlin noise ---------- */
const PERM = new Uint8Array(512); { let s = 1031; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const GX = [], GY = []; for (let i = 0; i < 16; i++) { GX.push(Math.cos(i / 16 * TAU) * 1.41); GY.push(Math.sin(i / 16 * TAU) * 1.41); }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
/* wrap > 0 makes the noise tile every `wrap` cells */
function perlin(x, y, wrap = 0) {
  const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, w = wrap ? n => ((n % wrap) + wrap) % wrap : n => n & 255;
  const x0 = w(X) & 255, x1 = w(X + 1) & 255, y0 = w(Y) & 255, y1 = w(Y + 1) & 255, a = PERM[PERM[x0] + y0] & 15, b = PERM[PERM[x1] + y0] & 15, c = PERM[PERM[x0] + y1] & 15, d = PERM[PERM[x1] + y1] & 15, s = fade(u);
  return lerp(lerp(GX[a] * u + GY[a] * v, GX[b] * (u - 1) + GY[b] * v, s), lerp(GX[c] * u + GY[c] * (v - 1), GX[d] * (u - 1) + GY[d] * (v - 1), s), fade(v));
}
const fbm = (x, y, o = 4, wrap = 0) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * perlin(x, y, wrap); x *= 2; y *= 2; wrap *= 2; a *= .5; } return s; };
const ridged = (x, y, o = 5) => { let s = 0, a = .55, p = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(perlin(x, y)) * 1.5; n = Math.max(n, 0); n *= n; s += a * n * p; p = n; x = x * 2.03 + 5.3; y = y * 2.03 + 1.7; a *= .5; } return s; };

/* ---------- 2. Splines ---------- */
const catmull = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/* a Catmull-Rom curve through [x, z] points, returned as short straight pieces */
function curve(pts, n = 9) { const out = []; let p = pts[0]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let j = 1; j <= n; j++) { const q = [catmull(a[0], b[0], c[0], d[0], j / n), catmull(a[1], b[1], c[1], d[1], j / n)]; out.push([p[0], p[1], q[0], q[1]]); p = q; } } return out; }
/* an endless spline whose control points are computed on demand */
function endless(gap, start, ctrl) { const memo = new Map(), at = i => { let v = memo.get(i); if (!v) memo.set(i, v = ctrl(i)); return v; }; return s => { const f = (s - start) / gap, i = Math.floor(f), t = f - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return [catmull(a[0], b[0], c[0], d[0], t), catmull(a[1], b[1], c[1], d[1], t), (catmull(a[0], b[0], c[0], d[0], t + .02) - catmull(a[0], b[0], c[0], d[0], t)) / (.02 * gap)]; }; }

/* ---------- 6. Poisson-disc scatter (Bridson, wrapping so tiles join cleanly) ---------- */
function poisson(size, r, rnd, tries = 18) {
  const n = Math.floor(size / (r / Math.SQRT2)), cs = size / n, grid = new Array(n * n), pts = [], live = [];
  const put = p => { pts.push(p); live.push(p); grid[Math.floor(p[1] / cs) * n + Math.floor(p[0] / cs)] = p; };
  const clear = p => { const gx = Math.floor(p[0] / cs), gy = Math.floor(p[1] / cs); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = grid[(gy + j + n) % n * n + (gx + i + n) % n]; if (q) { let dx = Math.abs(q[0] - p[0]), dy = Math.abs(q[1] - p[1]); dx = Math.min(dx, size - dx); dy = Math.min(dy, size - dy); if (dx * dx + dy * dy < r * r) return false; } } return true; };
  put([rnd() * size * .999, rnd() * size * .999]);
  while (live.length) { const i = rnd() * live.length | 0, p = live[i]; let hit = false; for (let k = 0; k < tries; k++) { const a = rnd() * TAU, d = r * (1 + rnd()), q = [((p[0] + Math.cos(a) * d) % size + size) % size, ((p[1] + Math.sin(a) * d) % size + size) % size]; if (clear(q)) { put(q); hit = true; break; } } if (!hit) live.splice(i, 1); }
  return pts;
}

/* one tiling texture, four channels: grass strokes, rock, snow, soft noise (also drives the wind) */
function detailTexture() {
  const n = 256, d = new Uint8Array(n * n * 4), b = v => clamp(v * 255, 0, 255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = (y * n + x) * 4, r = 1 - Math.abs(fbm(u * 6, v * 6, 4, 6)) * 2.6; d[i] = b(.5 + perlin(u * 48, v * 24, 24 * 2) * .45 + fbm(u * 12, v * 12, 2, 12) * .5); d[i + 1] = b(r * r * .9); d[i + 2] = b(.6 + fbm(u * 5, v * 5, 4, 5) * .8); d[i + 3] = b(.5 + fbm(u * 4, v * 4, 4, 4) * .95); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---------- 9. Atmospheric scattering: Rayleigh + Mie + ozone, integrated into a small sky map ---------- */
const PR = 6371e3, AR = 6471e3, BR = [5.8e-6, 13.5e-6, 33.1e-6], BO = [.65e-6, 1.881e-6, .085e-6], BM = 5e-6;
const exit = (y, m) => -y * m + Math.sqrt(Math.max(0, y * y * (m * m - 1) + AR * AR));
const oz = h => Math.max(0, 1 - Math.abs(h - 25e3) / 15e3);
function depth(r, mu, n) { const L = exit(r, mu), s = L / n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const t = (i + .5) * s, h = Math.sqrt(r * r + t * t + 2 * r * t * mu) - PR; if (h < 0) return null; a += Math.exp(-h / 8e3); b += Math.exp(-h / 1200); c += oz(h); } return [a * s, b * s, c * s]; }
function scatter(dx, dy, dz, S, gain, out) {
  const r0 = PR + 60, n = 12, L = exit(r0, dy), mu = dx * S.x + dy * S.y + dz * S.z, pr = .0597 * (1 + mu * mu), g = .76, pm = .1194 * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5)); let a = 0, b = 0, c = 0, t0 = 0; out[0] = out[1] = out[2] = 0;
  for (let i = 0; i < n; i++) { const t1 = L * Math.pow((i + 1) / n, 2), ds = t1 - t0, t = (t0 + t1) / 2; t0 = t1; const r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * t * dy), h = r - PR, hr = Math.exp(-h / 8e3) * ds, hm = Math.exp(-h / 1200) * ds, ho = oz(h) * ds; a += hr; b += hm; c += ho; const q = depth(r, clamp((t * mu + r0 * S.y) / r, -1, 1), 5); if (!q) continue; for (let k = 0; k < 3; k++) out[k] += Math.exp(-(BR[k] * (a + q[0]) + BM * 1.1 * (b + q[1]) + BO[k] * (c + q[2]))) * (hr * BR[k] * pr + hm * BM * pm); }
  for (let k = 0; k < 3; k++) out[k] = 1 - Math.exp(-out[k] * gain);
}
function sunlight(S) { const q = depth(PR + 1500, Math.max(S.y, .012), 12) || [2e5, 2e4, 3e4]; return BR.map((b, k) => Math.exp(-(b * q[0] + BM * 1.1 * q[1] + BO[k] * q[2]))); }

const SKYFN = `uniform sampler2D uLut,uCloud;uniform vec3 top,mid,hor;uniform float uPal;
vec2 skyUV(vec3 d){return vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt(clamp(asin(clamp(d.y,0.,1.))/1.5707963,0.,1.)));}
vec3 baseSky(vec3 n){float y=max(n.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.15,.7,y));return mix(texture2D(uLut,skyUV(n)).rgb,c,uPal);}
vec4 cloudAt(vec3 n){vec4 c=texture2D(uCloud,skyUV(n));c.rgb*=c.rgb;return c*smoothstep(.0,.05,n.y);}
`;
function makeSky(U, R, LOW) {
  const W = 96, H = 40, px = new Uint16Array(W * H * 4), raw = new Float32Array(W * H * 3), lut = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.HalfFloatType), half = THREE.DataUtils.toHalfFloat, o = [0, 0, 0];
  lut.wrapS = THREE.RepeatWrapping; lut.magFilter = lut.minFilter = THREE.LinearFilter; U.uLut = { value: lut };
  const S = new THREE.Vector3(0, 1, 0), sunCol = new THREE.Color(), MOONLIT = new THREE.Color(.3, .4, .42); let row = H, gain = 20;
  const rows = n => { for (; n-- && row < H; row++) { const e = Math.pow((row + .5) / H, 2) * Math.PI / 2, ce = Math.cos(e), se = Math.sin(e); for (let i = 0; i < W; i++) { const a = ((i + .5) / W - .5) * TAU, j = row * W + i; scatter(Math.sin(a) * ce, se, -Math.cos(a) * ce, S, gain, o); for (let k = 0; k < 3; k++) { raw[j * 3 + k] = o[k]; px[j * 4 + k] = half(o[k]); } px[j * 4 + 3] = half(1); } } lut.needsUpdate = true; };
  /* clouds: rays marched through a tiling 3D noise, painted a few rows a frame into a panorama */
  const CW = LOW ? 1024 : 1536, CH = LOW ? 256 : 384, mk = () => { const t = new THREE.WebGLRenderTarget(CW, CH, { depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping; t.scissorTest = true; return t; };
  let read = mk(), write = mk(), band = 0; const BANDS = LOW ? 32 : 20, N3 = 40, vol = new Uint8Array(N3 ** 3), cells = [];
  for (const c of [5, 10]) { const a = []; for (let i = 0; i < c ** 3; i++) { const f = n => { const s = Math.sin(i * n + c) * 43758.5; return s - Math.floor(s); }; a.push([f(12.99), f(78.23), f(37.72)]); } cells.push([c, a]); }
  const worley = (x, y, z, [c, a]) => { x *= c; y *= c; z *= c; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = a[((Z + k + c) % c * c + (Y + j + c) % c) * c + (X + i + c) % c], dx = X + i + p[0] - x, dy = Y + j + p[1] - y, dz = Z + k + p[2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return 1 - Math.sqrt(m); };
  for (let z = 0, q = 0; z < N3; z++) for (let y = 0; y < N3; y++) for (let x = 0; x < N3; x++) vol[q++] = clamp((worley(x / N3, y / N3, z / N3, cells[0]) * .68 + worley(x / N3, y / N3, z / N3, cells[1]) * .32) * 255, 0, 255);
  const v3 = new THREE.Data3DTexture(vol, N3, N3, N3); v3.format = THREE.RedFormat; v3.wrapS = v3.wrapT = v3.wrapR = THREE.RepeatWrapping; v3.magFilter = v3.minFilter = THREE.LinearFilter; v3.unpackAlignment = 1; v3.needsUpdate = true;
  const CU = { vol: { value: v3 }, sun: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, amb: { value: new THREE.Color() }, t: { value: 0 } }, qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: CU, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `precision highp sampler3D;varying vec2 u;uniform sampler3D vol;uniform vec3 sun,sc,amb;uniform float t;
    float den(vec3 p){float h=(p.y-900.)/900.;if(h<0.||h>1.)return 0.;vec3 q=p;q.x+=t*9.;q.z+=t*4.;
    float cover=texture(vol,vec3(q.xz*.000055,.31)).r;float b=texture(vol,q*.00021).r;float d=b*.72+cover*.62-.77+.1*(1.-h);
    d-=(1.-texture(vol,q*.0011+vec3(.3)).r)*.14;return clamp(d*4.2,0.,1.)*smoothstep(0.,.14,h)*smoothstep(1.,.45,h);}
    void main(){float e=u.y*u.y*1.5707963,a=(u.x-.5)*6.2831853;vec3 d=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));if(d.y<.035){gl_FragColor=vec4(0.);return;}
    float t0=900./d.y,t1=min(1800./d.y,t0+5200.),ds=(t1-t0)/26.,T=1.;vec3 c=vec3(0.);float mu=dot(d,sun);
    float ph=.55+.75*pow(max(mu,0.),6.)+1.4*pow(max(mu,0.),40.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.54);
    vec3 L=normalize(vec3(sun.x,max(sun.y,.06),sun.z));
    for(int i=0;i<26;i++){vec3 p=d*(t0+(float(i)+j)*ds);float k=den(p);if(k>.01){float s=0.;for(int n=1;n<5;n++)s+=den(p+L*float(n*n)*38.);
    float li=exp(-s*1.15)*(1.-.55*exp(-k*4.));float h=(p.y-900.)/900.;vec3 col=sc*li*ph*1.55+amb*(.62+.45*h);float al=1.-exp(-k*ds*.0085);c+=col*al*T;T*=1.-al;if(T<.03)break;}}
    float al=(1.-T)*smoothstep(.035,.13,d.y);c*=smoothstep(.035,.13,d.y);gl_FragColor=vec4(sqrt(min(c/(1.+c*.35),1.)),al);}` })); quad.frustumCulled = false; qs.add(quad); U.uCloud = { value: read.texture };
  const paint = (rt, y, h) => { rt.scissor.set(0, y, CW, h); rt.viewport.set(0, 0, CW, CH); const ac = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(qs, qc); R.setRenderTarget(null); R.autoClear = ac; };
  const latch = t => { CU.t.value = t; CU.sun.value.copy(S); CU.sc.value.copy(sunCol); CU.amb.value.copy(U.mid.value).lerp(U.top.value, .5).multiplyScalar(.8); };
  return {
    S, sunCol,
    aim(v, bright, moonlit) { const g = lerp(34, 20, clamp(v.y * 5, 0, 1)); if (row >= H && (v.distanceToSquared(S) > 2e-6)) { S.copy(v); gain = g; row = 0; const c = sunlight(S); sunCol.setRGB(c[0], c[1], c[2]).multiplyScalar(bright).lerp(MOONLIT, moonlit); } },
    all(t) { rows(H); latch(t); paint(read, 0, CH); paint(write, 0, CH); U.uCloud.value = read.texture; },
    tick(t) { if (row < H) rows(3); if (band === 0) latch(t); const h = Math.ceil(CH / BANDS); paint(write, band * h, h); if (++band >= BANDS) { band = 0; [read, write] = [write, read]; U.uCloud.value = read.texture; } },
    /* sky colour near the horizon in a given heading, for the haze */
    haze(az, c) { const i = ((Math.floor((az / TAU + .5) * W) % W) + W) % W, j = (5 * W + i) * 3; return c.setRGB(raw[j], raw[j + 1], raw[j + 2]).lerp(U.hor.value, U.uPal.value); }
  };
}

/* ---------- 4. Splat mapping: per-point weights blend four painted grounds plus the road ---------- */
const C = c => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
const HAZE = `#ifdef USE_FOG
  vec3 hz=normalize(vWp-cameraPosition);hz.y=max(hz.y,.012);gl_FragColor.rgb=mix(gl_FragColor.rgb,baseSky(hz),smoothstep(fogNear,fogFar,vFogDepth)*.45+.55*pow(clamp(vFogDepth/fogFar,0.,1.),3.));
#endif`;
const link = (s, U) => Object.assign(s.uniforms, { uLut: U.uLut, uCloud: U.uCloud, top: U.top, mid: U.mid, hor: U.hor, uPal: U.uPal });
/* haze uses linear light, so it goes in before the colour-space step */
const hazed = f => f.replace('#include <fog_fragment>', '').replace('#include <colorspace_fragment>', HAZE + '\n#include <colorspace_fragment>');
function groundMaterial(U, det) {
  const m = new THREE.MeshLambertMaterial({ flatShading: true });
  m.onBeforeCompile = s => {
    link(s, U); s.uniforms.uDet = { value: det };
    s.vertexShader = 'attribute vec4 splat;attribute float path;varying vec4 vSp;varying float vPa;varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp=splat;vPa=path;vWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'uniform sampler2D uDet;varying vec4 vSp;varying float vPa;varying vec3 vWp;\n' + SKYFN + hazed(s.fragmentShader).replace('#include <color_fragment>', `
    vec4 d1=texture2D(uDet,vWp.xz*.085),d2=texture2D(uDet,vWp.zx*.013);float rk=texture2D(uDet,vec2(vWp.x+vWp.z*.8,vWp.y*1.6)*.021).g;
    vec4 w=vSp*vec4(.5+d1.a,.55+d1.r,.35+rk*1.3,.5+d1.b);w=pow(max(w,vec4(0.)),vec4(3.));w/=max(w.x+w.y+w.z+w.w,1e-4);
    vec3 sand=${C('#f4c9a4')}*(.9+.2*d1.a),grass=mix(${C('#4b9474')},${C('#6db486')},smoothstep(.3,.7,d2.a))*(.8+.4*d1.r),rock=mix(${C('#6e5f70')},${C('#b0989c')},rk)*(.85+.3*d2.a),snow=mix(${C('#dfe3f0')},${C('#fffaf6')},d1.b);
    vec3 gc=sand*w.x+grass*w.y+rock*w.z+snow*w.w;gc=mix(gc,${C('#efbfa3')}*(.86+.28*d1.a),smoothstep(.36,.64,vPa+(d1.a-.5)*.4));diffuseColor.rgb=gc;`);
  };
  return m;
}
const weigh = (h, ny, x, z, a, i) => { const sand = 1 - sm(1.1, 2, h), snow = sm(31, 41, h + 9 * perlin(x / 26, z / 26)) * sm(.42, .66, ny), rock = Math.max(sm(.84, .68, ny), sm(20, 34, h) * .55) * (1 - snow) * sm(1.2, 2, h); a[i] = sand; a[i + 1] = Math.max(0, 1 - sand - snow - rock); a[i + 2] = rock; a[i + 3] = snow; };

/* ---------- 5. Water: depth tint, foam at the shore, sky and clouds in the reflection ---------- */
function waterMaterial(U, time, moon, sky, tex) {
  return new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, h: { value: tex }, time, moon: { value: moon }, sun: { value: sky.S }, sunC: { value: sky.sunCol }, far: U.far }, defines: tex ? { HOME: 1 } : {},
    vertexShader: `attribute float gh;varying float vG;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;
    #ifndef HOME
    vG=gh;
    #endif
    gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 w;varying float vG;uniform sampler2D h;uniform float time,night,far;uniform vec3 moon,sun,sunC;\n${SKYFN}
    void main(){float g;
    #ifdef HOME
    g=texture2D(h,(w.xz+vec2(140.,155.))/280.).r*4.-3.;
    #else
    g=vG;
    #endif
    float wob=sin(w.x*.5+time)*.5+sin(w.z*.6-time*.8)*.5;
    vec3 deep=mix(vec3(.03,.2,.24),vec3(.01,.09,.13),night),shal=mix(vec3(.12,.46,.45),vec3(.05,.27,.32),night);vec3 c=mix(deep,shal,smoothstep(-3.,-.3,g));
    float D=length(w-cameraPosition),q=1./(1.+D*.022);vec2 a=vec2(0.);for(int i=0;i<6;i++){float k=float(i),t=k*2.4+.7;vec2 e=vec2(cos(t),sin(t));float fr=.5+k*.37;a+=e*cos(dot(w.xz,e)*fr+time*(.8+k*.21)+k*1.9+1.4*sin(dot(w.zx,e)*.13+k))*.034;}
    vec3 n=normalize(vec3(a.x*q,1.,a.y*q)),v=normalize(w-cameraPosition),rf=reflect(v,n);rf.y=abs(rf.y);float f=.06+.94*pow(1.-max(dot(-v,n),0.),4.);
    vec4 cl=cloudAt(rf);vec3 sk=baseSky(rf);sk=sk*(1.-cl.a)+cl.rgb;c=mix(c,sk*.92,f*.85);
    c+=vec3(1.,.82,.65)*pow(max(dot(rf,moon),0.),90.)*(.5+max(night,0.))*.8+sunC*pow(max(dot(rf,sun),0.),160.)*1.5*step(0.,sun.y);
    float line=smoothstep(.12,.0,abs(g+.28+wob*.12))+smoothstep(.1,.0,abs(g+.95+wob*.2+sin(time*.6)*.15))*.5;c=mix(c,vec3(1.,.9,.86),clamp(line,0.,1.)*.75*smoothstep(160.,60.,D));
    vec3 hz=v;hz.y=.012;c=mix(c,baseSky(hz),smoothstep(120.,far,D)*.45+.55*pow(clamp(D/far,0.,1.),3.));
    gl_FragColor=vec4(c,mix(.9,1.,smoothstep(-.3,-1.5,g)));
    #include <colorspace_fragment>
    }` });
}

/* ---------- 7. Wind: a carpet of grass that follows the rabbit, combed by travelling gusts ---------- */
function makeGrass(scene, U, det, time, LOW, allow) {
  const n = LOW ? 3600 : 9000, S = LOW ? 46 : 60, g = new THREE.InstancedBufferGeometry(), v = [], ip = new Float32Array(n * 4), who = { value: new THREE.Vector3(0, -99, 0) };
  for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * .16, z = Math.sin(a) * .16, dx = Math.cos(a + 1) * .055, dz = Math.sin(a + 1) * .055, h = .42 + i * .1; v.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 1.9, h, z * 1.9); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const at = new THREE.InstancedBufferAttribute(ip, 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ip', at); g.instanceCount = n;
  for (let i = 0; i < n; i++) { ip[i * 4] = 1e6 + Math.random() * S; ip[i * 4 + 2] = 1e6 + Math.random() * S; }
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    link(s, U); Object.assign(s.uniforms, { uDet: { value: det }, uT: time, who, uS: { value: S / 2 } });
    s.vertexShader = 'attribute vec4 ip;uniform sampler2D uDet;uniform float uT,uS;uniform vec3 who;varying float vH,vR;varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', `
    float rr=fract(sin(dot(ip.xz,vec2(12.98,78.23)))*43758.5),an=rr*6.283;vec3 transformed=vec3(position.x*cos(an)-position.z*sin(an),position.y,position.x*sin(an)+position.z*cos(an))*ip.w*smoothstep(uS,uS*.72,length(ip.xz-who.xz));
    float hh=transformed.y,gust=texture2D(uDet,ip.xz*.011-vec2(uT*.045,uT*.02)).a;float bend=(gust-.36)*.95+sin(uT*3.1+ip.x*.7+ip.z*.5)*.09;transformed.xz+=vec2(.92,.4)*bend*hh*hh*1.5;transformed.y-=abs(bend)*hh*.16;
    vec2 aw=ip.xz-who.xz;float cl=smoothstep(1.3,.2,length(aw))*smoothstep(1.5,.0,abs(who.y-ip.y));transformed.xz+=normalize(aw+.001)*cl*hh*.9;transformed.y*=1.-cl*.5;vH=position.y;vR=rr+gust*.5;transformed+=ip.xyz;vWp=transformed;`);
    s.fragmentShader = 'varying float vH,vR;varying vec3 vWp;\n' + SKYFN + hazed(s.fragmentShader).replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <color_fragment>', `diffuseColor.rgb=mix(${C('#3f8a6b')},mix(${C('#74c08c')},${C('#a6d79a')},clamp(vR-.3,0.,1.)),smoothstep(0.,.75,vH));`);
  };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; scene.add(o);
  return p => { who.value.copy(p); const lx = p.x - S / 2, lz = p.z - S / 2; let hit = false; for (let i = 0; i < n * 4; i += 4) { const x = ip[i], z = ip[i + 2]; if (x >= lx && x < lx + S && z >= lz && z < lz + S) continue; const nx = x - Math.floor((x - lx) / S) * S, nz = z - Math.floor((z - lz) / S) * S, h = allow(nx, nz); ip[i] = nx; ip[i + 2] = nz; ip[i + 1] = h === null ? -50 : h - .03; ip[i + 3] = h === null ? 0 : .75 + ((i * 7919) % 100) / 140; hit = true; } if (hit) at.needsUpdate = true; };
}

/* ---------- 10. Chunk streaming ---------- */
const SIZE = 125, OZ = -15, FINE = 40;          // the hand-made island fills the four middle chunks
const isHome = (i, j) => (i === 0 || i === -1) && (j === 0 || j === -1);
function makeChunks({ scene, land, road, ground, water, trees, LOW, decorate, undecorate }) {
  const VIEW = LOW ? 4.6 : 6, live = new Map(), queue = []; let ci = 1e9, cj = 1e9;
  const lodFor = (i, j, x, z) => { const d = Math.hypot((i + .5) * SIZE - x, (j + .5) * SIZE + OZ - z) / SIZE; return d > VIEW ? -1 : d < 1.55 ? 0 : d < 3 ? 1 : 2; };
  function build(i, j, lod) {
    const n = [FINE, 20, 10][lod], c = SIZE / n, x0 = i * SIZE, z0 = j * SIZE + OZ, m = n + 3, H = new Float32Array(m * m);
    for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) H[b * m + a] = land(x0 + (a - 1) * c, z0 + (b - 1) * c);
    const s = n + 1, rim = s * 4, cnt = s * s + rim, pos = new Float32Array(cnt * 3), sp = new Float32Array(cnt * 4), pa = new Float32Array(cnt), idx = [], g = new THREE.BufferGeometry(); let low = 99;
    for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const k = b * s + a, q = (b + 1) * m + a + 1, h = H[q], x = x0 + a * c, z = z0 + b * c, dx = (H[q + 1] - H[q - 1]) / (2 * c), dz = (H[q + m] - H[q - m]) / (2 * c); pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; low = Math.min(low, h); weigh(h, 1 / Math.sqrt(1 + dx * dx + dz * dz), x, z, sp, k * 4); pa[k] = h > .5 ? sm(3.9, 1.9, road(x, z)) : 0; if (a < n && b < n) idx.push(k, k + s, k + 1, k + 1, k + s, k + s + 1); }
    /* a skirt hides the cracks between detail levels */
    let e = s * s; const edge = f => { const st = e; for (let t = 0; t < s; t++, e++) { const k = f(t); pos.set([pos[k * 3], pos[k * 3 + 1] - 5, pos[k * 3 + 2]], e * 3); sp.set(sp.subarray(k * 4, k * 4 + 4), e * 4); pa[e] = pa[k]; if (t < n) { const k2 = f(t + 1), q = st + t; idx.push(k, q, k2, k2, q, q + 1, k, k2, q, k2, q + 1, q); } } };
    edge(t => t); edge(t => n * s + t); edge(t => t * s); edge(t => t * s + n);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('splat', new THREE.BufferAttribute(sp, 4)); g.setAttribute('path', new THREE.BufferAttribute(pa, 1)); g.setIndex(idx); g.computeVertexNormals();
    const root = new THREE.Group(), t = new THREE.Mesh(g, ground); t.receiveShadow = lod === 0; root.add(t); const own = [g];
    if (low < .3) { const wg = new THREE.PlaneGeometry(SIZE, SIZE, n, n); wg.rotateX(-Math.PI / 2); wg.translate(x0 + SIZE / 2, 0, z0 + SIZE / 2); const gh = new Float32Array(s * s); for (let k = 0; k < s * s; k++) gh[k] = pos[k * 3 + 1]; wg.setAttribute('gh', new THREE.BufferAttribute(gh, 1)); root.add(new THREE.Mesh(wg, water)); own.push(wg); }
    const solids = trees(root, i, j, x0, z0, lod); scene.add(root); return { root, own, lod, solids, i, j };
  }
  const drop = c => { scene.remove(c.root); c.own.forEach(g => g.dispose()); c.root.traverse(o => o.isInstancedMesh && o.dispose()); c.extra && undecorate(c.extra); };
  const make = (i, j, lod) => { const k = i + ',' + j, old = live.get(k), c = build(i, j, lod); if (old) drop(old); if (lod === 0) c.extra = decorate(c.root, i * SIZE, j * SIZE + OZ, SIZE); live.set(k, c); };
  function plan(x, z) {
    const r = Math.ceil(VIEW); queue.length = 0; for (const [k, c] of live) if (lodFor(c.i, c.j, x, z) < 0) { drop(c); live.delete(k); }
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (isHome(i, j)) continue; const l = lodFor(i, j, x, z); if (l < 0) continue; const c = live.get(i + ',' + j); if (!c || c.lod !== l) queue.push([i, j, l, l * 100 + Math.hypot(i + .5 - x / SIZE, j + .5 - (z - OZ) / SIZE)]); }
    queue.sort((a, b) => a[3] - b[3]);
  }
  let px = 1e9, pz = 1e9;
  return {
    live, view: VIEW * SIZE - 60,
    update(x, z, all) { if (Math.hypot(x - px, z - pz) > 20) { px = x; pz = z; ci = Math.floor(x / SIZE); cj = Math.floor((z - OZ) / SIZE); plan(x, z); } const t0 = performance.now(); while (queue.length) { const [i, j, l] = queue.shift(); make(i, j, l); if (!all && performance.now() - t0 > 3) break; } },
    solidsAt(x, z) { const c = live.get(Math.floor(x / SIZE) + ',' + Math.floor((z - OZ) / SIZE)); return c ? c.solids : []; },
    /* the height of the drawn ground, so feet meet it exactly */
    height(x, z) { const c = SIZE / FINE, a = Math.floor(x / c), b = Math.floor((z - OZ) / c), u = x / c - a, v = (z - OZ) / c - b, H = (i, j) => land(i * c, j * c + OZ), p = H(a + 1, b), q = H(a, b + 1); if (u + v < 1) { const o = H(a, b); return o + (p - o) * u + (q - o) * v; } const o = H(a + 1, b + 1); return o + (q - o) * (1 - u) + (p - o) * (1 - v); }
  };
}
return { perlin, fbm, ridged, curve, endless, poisson, detailTexture, makeSky, SKYFN, link, hazed, groundMaterial, weigh, waterMaterial, makeGrass, makeChunks, SIZE, OZ, sm };
})();
