/* One moon late: the island, the puzzles and the ending.
   All personal text lives in messages.js. */
{
const M = window.MESSAGES, NY = M.newYear, $ = id => document.getElementById(id);
const HER = (M.herName || '').trim(), HIM = (M.yourName || '').trim();
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (HER) $('lead').textContent = `${HER}, your birthday stopped the clock on this island, and it has waited a whole month for you to come and start it again.`;

/* ---------- saved progress (this browser only) ---------- */
const KEY = 'one-moon-late';
let S = { solved: [], notes: [], secrets: [], done: false, months: [], wishes: [] };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const reset = () => { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };

/* ---------- renderer ---------- */
const canvas = $('c');
let R;
try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('go').textContent = '3D is switched off in this browser'; throw e; }
const LOW = matchMedia('(pointer:coarse)').matches; // phones and tablets get a lighter island
let ratio = Math.min(devicePixelRatio || 1, LOW ? 1.75 : 2);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .15, 1700);
scene.fog = new THREE.Fog('#f0a59a', 120, 690);
const hemi = new THREE.HemisphereLight('#ffe3dc', '#2c6a62', 1.7), sun = new THREE.DirectionalLight('#ffd9b8', 2.4);
sun.castShadow = true; sun.shadow.mapSize.setScalar(LOW ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 });
scene.add(hemi, sun, sun.target);
function size() { R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < .8 ? 66 : 55; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

/* ---------- small building kit ---------- */
const mats = {};
const mat = (c, glow = 0) => mats[c + glow] ||= new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: glow ? c : '#000', emissiveIntensity: glow });
const add = (geo, m, x = 0, y = 0, z = 0, parent = scene, shadow = true) => {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z);
  o.castShadow = shadow; o.receiveShadow = shadow; parent.add(o); return o;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffffd0'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const glow = (c, s, x, y, z, parent = scene, o = .8) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.scale.setScalar(s); p.position.set(x, y, z); parent.add(p); return p; };
/* sample the filled pixels of some lettering as points in 0..1 space */
function letterPoints(lines, step) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), f = '900 60px "Arial Black",Arial,sans-serif';
  g.font = f; const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + 8, lh = 66;
  c.width = w; c.height = lh * lines.length; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, w / 2, lh * (i + .54)));
  const d = g.getImageData(0, 0, w, c.height).data, out = [];
  for (let y = 0; y < c.height; y += step) for (let x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) out.push([x / w - .5, .5 - y / c.height]);
  return { pts: out, ratio: c.height / w };
}

/* ---------- the land ---------- */
const HILL = [-34, -26], MIRR = [38, -20], POND = [34, 26], BELL = [-36, 22], MEAD = [-10, -31], ISLE = [0, -100];
const flats = [[0, 0, 11, 3.2], [...HILL, 8, 14], [...MIRR, 14, 3.4], [...POND, 13, 2.6], [...BELL, 9, 3], [...MEAD, 13, 3.6]];
const GARD = [-22, -1]; if (NY) flats.push([...GARD, 7.5, 2.9]); // the garden of twelve lights
const NT = Nature, det = NT.detailTexture();
/* spline roads: the island's own, then two that never end */
const ROADS = [[[0, 47], [2.2, 33], [-2, 19], [0, 0]], [[0, 0], [1.5, -18], [-1.2, -38], [0, -60]], [[0, 0], [11, -10], [22, -13], [34, -20]], [[0, 0], [12, 7], [18, 16], [26, 23]], [[0, 0], [-12, 9], [-23, 12], [-34, 20]], [[0, 0], [-9, -10], [-20, -13], [-31, -23]], [[-23, 12], [-29, 24], [-27, 36], [-30, 46]], ...(NY ? [[[-23, 12], [-22.6, 9], [-22, 6]]] : [])];
const roads = ROADS.flatMap(p => NT.curve(p, 7));
const plains = (x, z) => 4 + 13 * NT.fbm(x / 210 + 3.1, z / 210 + 7.7, 4) + 1.5 * NT.perlin(x / 31, z / 31);
const southX = NT.endless(80, 40, i => { const x = i <= 0 ? 0 : i === 1 ? 7 : 95 * NT.perlin(i * .43, 9.3), z = 40 + i * 80; return [x, i <= 0 ? 3 : i < 3 ? 1.7 : clamp(plains(x, z), 2.3, 26)]; });
const eastZ = NT.endless(100, 0, i => { const x = i * 100, z = 390 + 110 * NT.perlin(i * .37, 41.7); return [z, clamp(plains(x, z), 2.3, 26)]; });
/* distance to the nearest endless road, and how high it runs */
function wayAt(x, z) {
  let d = 1e9, h = 0, i = 0; if (z > 40) { const [cx, ch, k] = southX(z); d = Math.abs(x - cx) / Math.sqrt(1 + k * k); h = ch; }
  if (z > 200 && z < 600) { const [cz, ch, k] = eastZ(x), e = Math.abs(z - cz) / Math.sqrt(1 + k * k); if (e < d) { const w = sm(18, 2, d) * .5; h = lerp(ch, h, w); d = e; } else h = lerp(h, ch, sm(18, 2, e) * .5); }
  return [d, h];
}
const segD = (x, z, [a, b, c, d]) => { const vx = c - a, vz = d - b, t = clamp(((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz), 0, 1); return Math.hypot(x - a - vx * t, z - b - vz * t); };
const roadD = (x, z) => { let m = wayAt(x, z)[0]; if (x > -45 && x < 45 && z > -70 && z < 56) for (const s of roads) m = Math.min(m, segD(x, z, s)); return m; };
const inPond = (x, z, m = 0) => Math.abs(x - POND[0]) < 7.9 + m && Math.abs(z - POND[1]) < 7.9 + m;
/* the mainland: Perlin plains and lakes, with ridged-Perlin mountains rising behind */
function mainland(x, z) {
  const r = Math.hypot(x, z + 15), [d, wh] = wayAt(x, z), wob = 34 * NT.perlin(x / 95, z / 95), m = sm(148, 196, r + wob); let h = -3;
  if (m > 0) { const M = Math.max(sm(-.12, .4, NT.perlin(x / 460 + 1.7, z / 460 + 4.2)), sm(40, -170, z) * sm(1100, 500, r) * .85) * sm(185, 340, r + wob * .6) * sm(16, 190, d); h = lerp(-3, plains(x, z) + (M > .01 ? M * (105 + 60 * sm(500, 1100, r)) * NT.ridged(x / 175, z / 175) : 0), m); }
  return d < 17 ? lerp(h, wh, sm(17, 4, d) * sm(44, 54, z)) : h;
}
function land(x, z) {
  const far = Math.abs(x) > 85 || z > 85 || z < -120; if (far) return mainland(x, z);
  const r = Math.hypot(x, z), a = Math.atan2(z, x), edge = 68 + 6 * Math.sin(3 * a + 1) + 4 * Math.sin(5 * a + 2);
  const t = sm(0, 1, (edge - r) / 20);
  let h = -3 + 6.2 * t + t * t * (Math.sin(x * .13 + 1) * Math.cos(z * .11) * .9 + Math.sin(x * .31) * Math.sin(z * .27) * .25);
  h += 11 * sm(24, 6, Math.hypot(x - HILL[0], z - HILL[1])) * t;
  for (const [fx, fz, fr, fh] of flats) { const k = sm(fr + 7, fr, Math.hypot(x - fx, z - fz)); if (k) h = lerp(h, fh, k); }
  return Math.max(h, z > 42 ? mainland(x, z) : -3, -3 + 5 * sm(15, 8, Math.hypot(x - ISLE[0], z - ISLE[1])));
}
let chunks = null; const decks = [{ x: -30, w: 1.7, z0: 47, z1: 67, y: 1.5, on: () => true }, { x: 0, w: 1.9, z0: -94, z1: -57, y: 2.1, on: () => S.solved.length >= 5 }];
function ground(x, z) {
  let h = inPond(x, z) ? 2.62 : Math.abs(x) > 125 || z > 110 || z < -140 ? chunks.height(x, z) : land(x, z);
  for (const d of decks) if (d.on() && Math.abs(x - d.x) < d.w && z > d.z0 && z < d.z1) h = Math.max(h, d.y);
  return h;
}
let homeGeo;
{
  const N = 210, W = 250, g = new THREE.PlaneGeometry(W, W, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -15);
  const p = g.attributes.position, sp = new Float32Array(p.count * 4), pa = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) p.setY(i, inPond(p.getX(i), p.getZ(i)) ? 1.2 : land(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = p.getY(i); NT.weigh(h, g.attributes.normal.getY(i), x, z, sp, i * 4); pa[i] = Math.hypot(x, z) < 11.5 || inPond(x, z) ? 1 : h > .5 ? sm(2.7, 1.2, z > 52 ? wayAt(x, z)[0] - 1 : roadD(x, z)) : 0; }
  g.setAttribute('splat', new THREE.BufferAttribute(sp, 4)); g.setAttribute('path', new THREE.BufferAttribute(pa, 1)); homeGeo = g;
}

/* ---------- sky, moon and sea ---------- */
const MOON = V(.3, .33, -1).normalize(), time = { value: 0 };
const pal = [['#2f7f88', '#e39a9b', '#ffbda0'], ['#0b3340', '#2b6b76', '#ea9a97'], ['#2b7fc9', '#6db6e6', '#b5dcef']].map(a => a.map(c => new THREE.Color(c)));
const skyU = { top: { value: new THREE.Color(pal[0][0]) }, mid: { value: new THREE.Color(pal[0][1]) }, hor: { value: new THREE.Color(pal[0][2]) }, night: { value: 0 }, uPal: { value: .4 }, far: { value: 690 } };
if (!R.capabilities.isWebGL2) { $('go').textContent = 'This browser is too old for the island'; throw new Error('WebGL 2 needed'); }
const air = NT.makeSky(skyU, R, LOW);
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...skyU, time },
  vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 d;uniform float night,time;\n${NT.SKYFN}
  float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}
  void main(){vec3 n=normalize(d);float y=n.y;vec3 c=baseSky(vec3(n.x,max(y,.012),n.z));
  vec3 q=n*90.;vec3 i=floor(q);float s=h(i);vec3 f=fract(q)-.5;
  c+=step(.985,s)*smoothstep(.32,.0,length(f))*max(.35+night,0.)*smoothstep(.08,.4,y)*(.7+.3*sin(time*2.+s*900.));
  vec4 cl=cloudAt(n);c=c*(1.-cl.a)+cl.rgb;c+=(h(vec3(gl_FragCoord.xy,1.))-.5)/160.;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` }));
sky.renderOrder = -3; sky.frustumCulled = false; scene.add(sky);
const phase = { value: .08 };
const moon = new THREE.Mesh(new THREE.PlaneGeometry(184, 184), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...skyU, p: phase },
  vertexShader: `varying vec2 u;varying vec3 vD;void main(){u=uv*2.-1.;vD=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 u;varying vec3 vD;uniform float p;
${NT.SKYFN}
  float cr(vec2 c,float r){return smoothstep(r,r*.7,length(u-c));}
  void main(){float r=length(u);float a=smoothstep(1.,.98,r);if(a<.01)discard;
  float t=sqrt(max(0.,1.-u.y*u.y))*cos(3.14159*p);float l=smoothstep(t-.03,t+.03,u.x);
  float m=cr(vec2(-.3,.32),.3)+cr(vec2(.25,.45),.17)+cr(vec2(.38,-.12),.26)+cr(vec2(-.15,-.4),.22)+cr(vec2(-.6,-.12),.14);
  vec3 c=mix(vec3(1.,.93,.78),vec3(.95,.78,.66),min(m,1.)*.55);
  gl_FragColor=vec4(mix(vec3(.62,.38,.42),c,l),a*mix(.35,1.,l)*(1.-cloudAt(normalize(vD)).a*.8));
  #include <colorspace_fragment>
  }` }));
moon.renderOrder = -1; scene.add(moon);
const halo = glow('#ffd9b0', 600, 0, 0, 0, scene, .3); halo.renderOrder = -2;
/* daylight follows the clock of whoever is playing: 1 in full day, 0 after dark */
let clockFix = null; const daylight = () => { const d = new Date(), h = clockFix ?? d.getHours() + d.getMinutes() / 60; return sm(5.5, 7.5, h) * (1 - sm(17, 19, h)); };
let day = daylight(); const sunHalo = glow('#ffe9b0', 520, 0, 0, 0, scene, 0), sunDisc = glow('#fff6d8', 170, 0, 0, 0, scene, 0); sunHalo.renderOrder = sunDisc.renderOrder = -2;
let seaTex; const soil = NT.groundMaterial(skyU, det);
{
  const n = 256, d = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = clamp((land((i + .5) / n * 280 - 140, (j + .5) / n * 280 - 155) + 3) / 4 * 255, 0, 255);
  const tx = new THREE.DataTexture(d, n, n, THREE.RedFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
  /* the lake around the island, and the ground, share the sky's colours */
  seaTex = tx; const g = new THREE.PlaneGeometry(250, 250); g.rotateX(-Math.PI / 2); g.translate(0, 0, -15); scene.add(new THREE.Mesh(g, NT.waterMaterial(skyU, time, MOON, air, tx)));
  const o = new THREE.Mesh(homeGeo, soil); o.receiveShadow = true; scene.add(o);
}

/* ---------- plants ---------- */
const solids = [];                      // circles the rabbit bumps into: [x, z, r]
const NOTES = [                         // hiding place, and the journal's hint
  [13, 45, 'On the sand, east of where you woke up'],
  [0, -6.6, 'The clock has a back as well as a face'],
  [-39.5, -31, 'High up, on the wrong side of the dome'],
  [48, 6, 'A bottle on the eastern shore'],
  [23.500, -29, 'In the shadow of the lighthouse'],
  [-43, 27.500, 'Somewhere behind the singing flowers'],
  [-30, 65.500, 'At the very end of something wooden'],
  [18, 38.500, 'Beneath the biggest tree on the island'],
  [-7.500, -44, 'Past the meadow, where the flowers run out'],
  [-47.4, -6, 'Behind a rock on the western shore'],
  null,
  [5.500, -103.500, 'On an island you cannot reach yet']];
const HINT_SNAIL = 'Somebody slow is carrying it. Keep him company', TREE = [18, 41.500];
const wind = m => { m.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(uT*1.6+instanceMatrix[3].x*.25+instanceMatrix[3].z*.2)*position.y*.16;'); }; return m; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
function scatter(geo, m, list, shadow) { // list: [x, y, z, sx, sy, colour, rotY]
  const o = new THREE.InstancedMesh(geo, m, list.length);
  list.forEach(([x, y, z, sx, sy, c, r = 0], i) => { _m.compose(V(x, y, z), _q.setFromEuler(_e.set(0, r, 0)), V(sx, sy, sx)); o.setMatrixAt(i, _m); o.setColorAt(i, _c.set(c)); });
  o.castShadow = shadow; o.receiveShadow = shadow; o.frustumCulled = false; scene.add(o); return o;
}
const white = () => new THREE.MeshLambertMaterial({ color: '#fff', flatShading: true });
const seeU = { d: { value: 9 }, res: { value: new THREE.Vector2(1, 1) } }; // leaves in front of the rabbit dissolve
const leafy = () => { const m = white(); m.onBeforeCompile = s => { s.uniforms.uD = seeU.d; s.uniforms.uR = seeU.res; s.fragmentShader = 'uniform float uD;uniform vec2 uR;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec2 o=(gl_FragCoord.xy-uR*.5)/uR.y; float e=smoothstep(.34,.2,length(o))*step(vViewPosition.z,uD-.8); e=max(e,smoothstep(3.5,1.5,vViewPosition.z)); float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(n<e*.92)discard; }`); }; return m; };
{
  const trunks = [], blobs = [], firs = [], pinks = ['#f58fa3', '#ffb3ae', '#ee7790', '#ffc9bd'];
  const open = (x, z, m) => flats.every(f => Math.hypot(x - f[0], z - f[1]) > f[2] + m) && roadD(x, z) > 2.500 + m && segD(x, z, [...HILL, ...MEAD]) > 10 && Math.hypot(x, z - 47) > 9 && Math.hypot(x + 7.4, z - 36) > 8.5
    && NOTES.every(n => !n || Math.hypot(x - n[0], z - n[1]) > 3) && Math.hypot(x - TREE[0], z - TREE[1]) > 8 && Math.hypot(x + 15, z - 34) > 6;
  const blossom = (x, z, s) => {
    const y = land(x, z); trunks.push([x, y + 1.4 * s, z, s, s, '#7a4a4e', rnd() * 6]); solids.push([x, z, .5 * s]);
    [[0, 3.700, 0, 1.6], [1.1, 3.1, .3, 1.15], [-.9, 3.200, .6, 1.2], [.1, 3.1, -1.1, 1.1]].forEach(b => blobs.push([x + b[0] * s, y + b[1] * s, z + b[2] * s, b[3] * s, b[3] * s * .85, pinks[rnd() * 4 | 0], rnd() * 6]));
  };
  const discs = NT.poisson(132, 5.6, rnd).map(p => [p[0] - 66, p[1] - 66]); let k = 0; // Poisson-disc: never crowded, never in rows
  for (const [x, z] of discs) { const h = land(x, z); if (h < 1.9 || !open(x, z, 1.8)) continue; const pink = NT.perlin(x / 24 + 8, z / 24) > -.05; if (rnd() > .74) continue; if (pink) blossom(x, z, .8 + rnd() * .5); else { const s = .8 + rnd() * .7; k++; solids.push([x, z, .5]); trunks.push([x, h + .6 * s, z, s * .8, s * .6, '#5e4246']); [0, 1, 2].forEach(i => firs.push([x, h + (1.9 + i * 1.2) * s, z, (1.7 - i * .42) * s, 1.7 * s, i % 2 ? '#2f7f74' : '#276c68', rnd() * 6])); } }
  blossom(TREE[0], TREE[1], 2.300); if (NY) blossom(GARD[0], GARD[1], 1.5);
  scatter(cyl(.2, .34, 2.900, 6), leafy(), trunks, true); scatter(ball(1, 1), leafy(), blobs, true); scatter(cone(1, 1.200, 7), leafy(), firs, true);
  const rocks = []; for (let i = 0; i < 90; i++) { const a = rnd() * TAU, r = 44 + rnd() * 24, x = Math.cos(a) * r, z = Math.sin(a) * r, h = land(x, z); if (h > -1 && h < 1.700 && Math.hypot(x, z - 47) > 6 && NOTES.every(n => !n || Math.hypot(x - n[0], z - n[1]) > 3) && Math.abs(x) > 4) { const s = .4 + rnd() * 1.100; rocks.push([x, h, z, s, s * .8, rnd() > .5 ? '#a37d84' : '#8a7680', rnd() * 6]); if (s > .8) solids.push([x, z, s * .9]); } }
  rocks.push([-44.8, land(-44.8, -6), -6, 2, 1.900, '#a37d84', 1]); solids.push([-44.8, -6, 1.8]);
  scatter(new THREE.DodecahedronGeometry(1), white(), rocks, true);
  const fl = [];
  for (let i = 0; i < 1100; i++) { const x = (rnd() - .5) * 124, z = (rnd() - .5) * 124, h = land(x, z); if (h > 1.9 && roadD(x, z) > 2 && Math.hypot(x, z) > 12 && !inPond(x, z, .6) && Math.hypot(x - MIRR[0], z - MIRR[1]) > 12 && Math.hypot(x - MEAD[0], z - MEAD[1]) > 14) fl.push([x, h + .45, z, .7 + rnd() * .7, .7 + rnd() * .8, ['#ffd2c4', '#ff9a8b', '#fff3d6'][rnd() * 3 | 0], rnd() * 6]); }
  scatter(ball(.14, 0), wind(white()), fl, false);
  // flowers that can only be read from the hilltop
  const w = letterPoints([M.flowerWords], 3), words = w.pts.map(([u, v]) => { const x = MEAD[0] + v * 8, z = MEAD[1] + u * 27; return [x, ground(x, z) + .3, z, 1, 1, rnd() > .5 ? '#fff6ea' : '#ffe0dc', rnd() * 6]; });
  scatter(ball(.21, 0), new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#ffb0a8', emissiveIntensity: .35 }), words, false);
}

/* ---------- sound: everything is synthesised ---------- */
let AC, out, muted = false;
const N = { G: 392, A: 440, B: 493.88, C: 523.25, D: 587.33, E: 659.25, F: 698.46, g: 783.99 };
function audio() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  out = AC.createGain(); out.gain.value = .55; const dl = AC.createDelay(1), fb = AC.createGain(); dl.delayTime.value = .33; fb.gain.value = .32; out.connect(AC.destination); out.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(AC.destination);
  const b = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = l * .985 + (Math.random() * 2 - 1) * .015;
  const n = AC.createBufferSource(), ng = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(); n.buffer = b; n.loop = true; ng.gain.value = .5; lfo.frequency.value = .11; lg.gain.value = .3; lfo.connect(lg); lg.connect(ng.gain); n.connect(ng); ng.connect(out); n.start(); lfo.start();
  const scale = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25]; let i = 3;
  (function tune() { if (!hush && !document.hidden) { i = clamp(i + (Math.random() * 5 | 0) - 2, 0, 7); tone(scale[i], .07, 2.400); if (Math.random() < .3) tone(scale[Math.max(0, i - 3)] / 2, .09, 3.500); } setTimeout(tune, 480 * (1 + (Math.random() * 3 | 0))); })();
}
let hush = false;
function tone(f, v = .2, len = 1.200, at = 0, type = 'sine') {
  if (!AC) return; const t = AC.currentTime + at;
  [[1, 1], [3.010, .18]].forEach(([k, a]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len / Math.sqrt(k)); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .1); });
}
const good = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, .16, 1.600, i * .11)), bad = () => { tone(220, .14, .5); tone(196, .14, .7, .15); };
function birthday() { hush = true; let t = .2; 'G1 G1 A2 G2 C2 B4 G1 G1 A2 G2 D2 C4 G1 G1 g2 E2 C2 B2 A4 F1 F1 E2 C2 D2 C4'.split(' ').forEach(n => { const d = n[1] * .26; tone(N[n[0]], .2, 1.700, t); tone(N[n[0]] * 2, .06, 1.500, t); t += d; }); setTimeout(() => hush = false, t * 1000 + 2500); }
/* Auld Lang Syne, for the year that is about to start */
function auld() { hush = true; let t = .2; const F = { c: 261.63, d: 293.66, f: 349.23, g: 392, a: 440, C: 523.25, D: 587.33 }; 'c1 f1.5 f.5 f1 a1 g1.5 f.5 g1 a.5 g.5 f1.5 f.5 a1 C1 D3 D1 C1.5 a.5 a1 f1 g1.5 f.5 g1 a.5 g.5 f1.5 d.5 d1 c1 f3'.split(' ').forEach(n => { tone(F[n[0]], .2, 1.9, t); tone(F[n[0]] * 2, .06, 1.5, t); t += n.slice(1) * .42; }); setTimeout(() => hush = false, t * 1000 + 1500); }
$('bSound').onclick = () => { muted = !muted; if (AC) muted ? AC.suspend() : AC.resume(); $('waves').style.display = muted ? 'none' : ''; toast(muted ? 'Sound off' : 'Sound on'); };

/* ---------- interface ---------- */
let busy = false, playing = false, focus = null, toastT, openEl = null, onShut = null;
const setBusy = v => { busy = v; document.body.classList.toggle('busy', v); };
function toast(t, ms = 3200) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
function open(id, shut) { openEl = $(id); onShut = shut; openEl.hidden = false; openEl.scrollTop = 0; setBusy(true); keys.clear(); openEl.querySelector('.close').focus({ preventScroll: true }); }
function shut() { if (!openEl) return; openEl.hidden = true; openEl = null; setBusy(false); canvas.focus({ preventScroll: true }); const f = onShut; onShut = null; f && f(); }
document.querySelectorAll('.close').forEach(b => b.onclick = shut);
document.querySelectorAll('.veil').forEach(v => v.addEventListener('click', e => e.target === v && v.id !== 'letter' && shut()));
function talk(name, text, buttons) { // buttons: [label, fn, soft?]
  const t = $('talk'); setBusy(true); keys.clear(); t.hidden = false; t.querySelector('h3').textContent = name; t.querySelector('p').textContent = text;
  const row = t.querySelector('.row'); row.replaceChildren(...buttons.map(([l, f, soft]) => { if (l instanceof Node) return l; const b = document.createElement('button'); b.textContent = l; b.className = soft ? 'soft' : 'main'; b.onclick = f; return b; })); row.querySelector('.main')?.focus({ preventScroll: true });
}
const hushTalk = () => { $('talk').hidden = true; focus = null; setBusy(false); canvas.focus({ preventScroll: true }); };
function say(name, lines, then) { let i = 0; (function next() { if (i >= lines.length) { hushTalk(); then && then(); return; } talk(name, lines[i++], [[i < lines.length ? 'Next' : 'Okay', next]]); })(); }
function hud() {
  const n = S.solved.length, k = n / 5, rx = 18 * Math.cos(Math.PI * k); $('mooncount').textContent = `${n} of 5`;
  $('phase').setAttribute('d', n ? `M0-18A18 18 0 0 1 0 18A${Math.abs(rx)} 18 0 0 ${rx > 0 ? 0 : 1} 0-18Z` : ''); $('count').textContent = S.notes.length;
}
const SECRETS = { flowers: ['The meadow has something to say, but only to the hill', `The flowers spell “${M.flowerWords}”.`], ring: ['A ring of mushrooms, for rabbits who miss the moon', 'You jumped nearly all the way home.'], cat: ['Someone here is asleep. Be persistent', 'The cat has decided you may stay.'], ...(NY ? { garden: ['Twelve lights are waiting, west of the clock', 'All twelve months are lit. The year is ready for you.'] } : {}) };
function secret(id) { if (S.secrets.includes(id)) return; S.secrets.push(id); save(); good(); toast('Secret found. ' + SECRETS[id][1], 5000); }
function book() {
  const all = S.notes.length === 12; $('found').textContent = all ? 'All twelve. Now read the first letters.' : `${S.notes.length} of 12 notes found. Their first letters are worth keeping.`;
  $('line').replaceChildren(...M.notes.map((t, i) => { const e = document.createElement('i'); e.textContent = S.notes.includes(i) ? t[0].toUpperCase() : ''; return e; }));
  const li = (ok, t) => { const e = document.createElement('li'); e.textContent = t; if (!ok) e.className = 'no'; return e; };
  $('list').replaceChildren(...M.notes.map((t, i) => li(S.notes.includes(i), S.notes.includes(i) ? t : (NOTES[i] ? NOTES[i][2] : HINT_SNAIL))));
  const ex = Object.entries(SECRETS).map(([k, v]) => li(S.secrets.includes(k), S.secrets.includes(k) ? v[1] : v[0])); if (S.solved.includes('mirrors')) ex.push(li(false, 'The lighthouse has started blinking. Long and short, long and short')); if (NY) { ex.push(li(S.months.length === 12, `${S.months.length} of 12 months lit in the garden`)); S.wishes.forEach(w => ex.push(li(true, `Your wish for ${NY.year}: ${w}`))); } $('extra').replaceChildren(...ex);
  $('bLetter').hidden = !S.done; open('book');
}
$('bBook').onclick = () => busy || book(); $('bHelp').onclick = () => { if (busy) return; $('bHome').hidden = !away(); open('help'); }; $('bHome').onclick = () => { shut(); $('fade').classList.add('on'); setTimeout(() => { P.p.set(0, ground(0, 45), 45); P.v.set(0, 0, 0); look.yaw = 0; chunks.update(0, 45, true); $('fade').classList.remove('on'); }, 400); }; $('bLetter').onclick = () => { shut(); letter(); };
let sure = 0; $('bReset').onclick = () => { if (sure++) reset(); else $('bReset').textContent = 'Erase progress?'; };
$('fresh').onclick = reset;
function helpText() { const T = document.body.classList.contains('touch'); $('keys').replaceChildren(...(T ? [['Move', 'left thumb, anywhere low on the left'], ['Look', 'drag the right side'], ['Zoom', 'pinch'], ['Hop', 'the Hop button'], ['Touch things', 'the red button, or tap them'], ['Letter pond', 'tap the next stone']] : [['Move', 'W A S D or arrow keys'], ['Look', 'drag the mouse, scroll to zoom'], ['Hop', 'Space'], ['Touch things', 'E or Enter'], ['Journal', 'J']]).flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; })); }
function page(title, paras, sign, then) { $('letter').querySelector('h2').textContent = title; $('paras').replaceChildren(...paras.map(t => { const p = document.createElement('p'); p.textContent = t; return p; })); $('letter').querySelector('.sign').textContent = sign; $('letter').querySelector('.close').textContent = then ? 'One more page' : 'Stay a while'; open('letter', then); }
const yearPage = () => page(`And for ${NY.year}`, NY.letter, HIM || 'Yours');
function letter() { page(HER ? `Dear ${HER},` : 'To my favourite person,', M.letter, HIM || 'Yours', NY && yearPage); }

/* ---------- things you can touch ---------- */
const things = []; // {p, r, label, act, on}
const thing = (x, z, r, label, act, on = () => true, y = 1) => { const t = { p: V(x, ground(x, z) + y, z), r, label, act, on }; things.push(t); return t; };
const has = id => S.solved.includes(id), pillars = {};
const pillarGeo = cyl(.5, .9, 60, 12); pillarGeo.translate(0, 30, 0);
const pillar = (id, x, z) => { const o = add(pillarGeo, new THREE.MeshBasicMaterial({ color: '#ffe2b8', transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), x, ground(x, z), z, scene, false); pillars[id] = o; };
let shard = null;
function solve(id, x, y, z) {
  if (has(id)) return; S.solved.push(id); save(); hud(); good(); burst(x, y, z, '#ffe7b0', 90, 9);
  const g = glow('#fff0c0', 5, x, y, z); shard = { g, t: 0, from: V(x, y, z) }; const n = S.solved.length;
  setTimeout(() => finale || toast(M.moonLines[n - 1], 6500), 1300); if (n === 5) setTimeout(() => { if (finale) return; good(); toast(M.moonLines[4], 8000); }, 5000);
}

/* clock tower */
const hands = {}; let clock = has('clock') ? [11, 30] : [8, 5];
{
  const g = group(0, 3.200, 0); add(cyl(4.600, 5, .6, 8), '#c98f8c', 0, .2, 0, g); add(box(5, 9, 5), '#f6d3c0', 0, 4.800, 0, g); add(box(5.600, .6, 5.600), '#d93a26', 0, 9.400, 0, g); add(box(5.400, .4, 5.400), '#c98f8c', 0, 5.300, 0, g);
  const roof = add(cone(4.300, 4.200, 4), '#17545c', 0, 11.800, 0, g); roof.rotation.y = Math.PI / 4; add(ball(.4), mat('#fff3d6', .8), 0, 14.200, 0, g);
  add(box(1.700, 2.900, .2), '#17545c', 0, 1.900, 2.500, g); add(ball(.12), '#fff3d6', .5, 1.900, 2.660, g);
  const f = group(0, 7.300, 2.560, g), face = add(cyl(1.900, 1.900, .16, 28), '#17545c', 0, 0, 0, f); face.rotation.x = Math.PI / 2; const f2 = add(cyl(1.650, 1.650, .1, 28), mat('#fff3d6', .55), 0, 0, .08, f); f2.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, t = add(box(.09, i % 3 ? .18 : .38, .05), '#0f3d45', Math.sin(a) * 1.400, Math.cos(a) * 1.400, .16, f, false); t.rotation.z = -a; }
  [['h', .85, .17], ['m', 1.250, .1]].forEach(([k, l, w]) => { const h = group(0, 0, .2, f), b = add(box(w, l, .06), '#d93a26', 0, l / 2 - .1, 0, h, false); if (k === 'm') { b.material = mat('#0f3d45'); h.position.z = .26; } hands[k] = h; });
  solids.push([0, 0, 4.200]); pillar('clock', 0, 0);
  const bunt = ['#d93a26', '#fff3d6', '#f58fa3', '#17545c'];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5, x = Math.sin(a) * 10, z = Math.cos(a) * 10; add(cyl(.09, .12, 4.400, 6), '#7a4a4e', x, 2.200, z, g); add(ball(.34), mat('#ffb08a', 1), x, 4.500, z, g, false); solids.push([x, z, .3]);
    for (let j = 1; j < 10; j++) { const t = j / 10, q = add(cone(.24, .5, 3), bunt[j % 4], lerp(x, Math.sin(a) * 2.700, t), lerp(4.300, 9, t) - Math.sin(t * Math.PI) * 1.200, lerp(z, Math.cos(a) * 2.700, t), g, false); q.rotation.x = Math.PI; q.scale.z = .3; q.rotation.y = a; } }
}
const pad = n => String(n).padStart(2, '0');
thing(0, 5.200, 3.200, 'Look at the clock', () => {
  focus = { p: V(0, 9.500, 15), t: V(0, 8.600, 2) };
  if (has('clock')) return say('The clock', ['Half past eleven, and ticking. There is still time left in your day.']);
  const mk = (i, name) => { const d = document.createElement('div'); d.className = 'step'; const b = document.createElement('b'), show = () => b.textContent = i ? `${pad(clock[1])} min` : `${clock[0]} hr`; const bt = (s, k) => { const e = document.createElement('button'); e.textContent = s; e.setAttribute('aria-label', `${name} ${k > 0 ? 'forward' : 'back'}`); e.onclick = () => { clock[i] = i ? (clock[1] + k * 5 + 60) % 60 : (clock[0] - 1 + k + 12) % 12 + 1; tone(700, .06, .1); show(); }; return e; }; show(); d.append(bt('−', -1), b, bt('+', 1)); return [d]; };
  talk('A plate under the clock', 'Hour: all the moons in a year, minus the one I missed. Minutes: exactly half of it all.', [mk(0, 'Hour'), mk(1, 'Minutes'), ['Leave', hushTalk, 1], ['Wind it', () => { if (clock[0] === 11 && clock[1] === 30) { hushTalk(); solve('clock', 0, 11, 4); } else { bad(); $('talk').querySelector('p').textContent = 'It shudders, then stops. Hour: all the moons in a year, minus the one I missed. Minutes: exactly half of it all.'; } }]]);
});

/* singing flowers */
const bells = [], SONG = ['G', 'G', 'A', 'G', 'C', 'B']; let songAt = 0, listening = false;
{
  const [bx, bz] = BELL, cols = ['#d93a26', '#f58fa3', '#fff3d6', '#ff9a6b', '#8fd0c4'];
  'GABCD'.split('').forEach((n, i) => {
    const a = -1.900 + i * .95 + Math.PI, x = bx + Math.sin(a) * 5.500, z = bz - Math.cos(a) * -5.500, h = 2 + (4 - i) * .35, g = group(x, 3, z);
    add(cyl(.09, .14, h, 6), '#3b8076', 0, h / 2, 0, g); const cup = group(0, h, 0, g), m = new THREE.MeshLambertMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: .15, flatShading: true, side: THREE.DoubleSide });
    add(cyl(.95, .25, .95, 7), m, 0, .35, 0, cup).geometry = new THREE.CylinderGeometry(.95, .25, .95, 7, 1, true); add(ball(.24), mat('#fff3d6', .8), 0, .4, 0, cup, false);
    for (const s of [-1, 1]) { const lf = add(ball(.5, 0), '#4f9a78', s * .45, .5, 0, g); lf.scale.set(1, .25, .5); lf.rotation.z = s * .5; }
    solids.push([x, z, .35]); const b = { n, cup, m, ring: 0 }; bells.push(b); thing(x, z, 2.100, 'Ring it', () => ring(b, true), () => !listening, h);
  });
  add(cyl(.9, 1.200, .8, 7), '#a37d84', bx, 3.300, bz); solids.push([bx, bz, 1]); pillar('bells', bx, bz);
  thing(bx, bz, 2.200, 'Listen', () => { if (listening) return; listening = true; songAt = 0; toast('The flowers remember how a certain song begins. Watch, then ring it back.', 5200); SONG.forEach((n, i) => setTimeout(() => ring(bells.find(b => b.n === n)), 1200 + i * 720)); setTimeout(() => { listening = false; has('bells') || toast('Your turn: six notes.'); }, 1200 + 6 * 720 + 200); }, () => !listening);
}
function ring(b, mine) {
  b.ring = 1; tone(N[b.n], .28, 1.800); if (!mine || has('bells')) return;
  if (SONG[songAt] === b.n) { songAt++; toast(songAt < 6 ? '● '.repeat(songAt) + '○ '.repeat(6 - songAt) : 'Happy birthday to you…'); if (songAt === 6) { songAt = 0; setTimeout(() => solve('bells', BELL[0], 6, BELL[1]), 500); } }
  else { songAt = b.n === 'G' ? 1 : 0; setTimeout(bad, 250); toast('Not quite. The grey stone will sing it again.'); }
}

/* hilltop telescope: draw the heart in one line */
{
  const [x, z] = HILL, g = group(x - 2, 14, z - 2); add(cyl(2.900, 3.100, 2.800, 10), '#f6d3c0', 0, 1.400, 0, g); add(new THREE.SphereGeometry(2.900, 12, 6, 0, TAU, 0, Math.PI / 2), '#17545c', 0, 2.800, 0, g); add(box(.8, 3, .3), mat('#fff3d6', .6), 1.700, 4, 1.700, g).rotation.set(-.6, Math.PI / 4, 0); solids.push([x - 2, z - 2, 3.200]);
  const t = group(x + 4, 14, z - 2.500); [0, 1, 2].forEach(i => { const l = add(cyl(.05, .08, 1.900, 5), '#7a4a4e', Math.sin(i * 2.100) * .4, .85, Math.cos(i * 2.100) * .4, t); l.rotation.set(-Math.cos(i * 2.100) * .4, 0, Math.sin(i * 2.100) * .4); });
  const tube = add(cyl(.2, .34, 2.600, 9), '#d93a26', .2, 2.100, -.3, t); tube.rotation.set(-1, 0, -.3); solids.push([x + 4, z - 2.500, .7]); pillar('stars', x + 4, z - 2.500);
  add(box(.5, .14, 2.400), '#a85f55', x + 5.500, 14.600, z + 3.500); add(box(.4, .6, 2), '#7a4a4e', x + 5.500, 14.300, z + 3.500); solids.push([x + 5.500, z + 3.500, .8]);
  thing(x + 5.500, z + 3.500, 2.200, 'Sit and look', () => { focus = { p: V(x + 4.500, 18.500, z + 1), t: V(MEAD[0], 4, MEAD[1]) }; setTimeout(() => { say('The bench', ['From up here the meadow is not just flowers.']); secret('flowers'); }, 1500); setBusy(true); });
  thing(x + 4, z - 2.500, 2.600, 'Look through', () => { if (has('stars')) return say('The telescope', ['Your heart is still up there. Somebody has named it after you.']); trace = []; drawSky(); open('sky'); });
}
const ST = [[50, 90], [12, 42], [29, 13], [50, 31], [71, 13], [88, 42]], ED = ['01', '12', '23', '34', '45', '05', '13', '35', '15', '03']; let trace = [];
const ek = (a, b) => a < b ? '' + a + b : '' + b + a, used = () => trace.slice(1).map((v, i) => ek(trace[i], v));
function drawSky(msg) {
  const u = used(), at = trace[trace.length - 1], ln = (e, s) => `<line x1="${ST[e[0]][0]}" y1="${ST[e[0]][1]}" x2="${ST[e[1]][0]}" y2="${ST[e[1]][1]}" ${s}/>`;
  $('stars').innerHTML = ED.map(e => ln(e, u.includes(e) ? 'stroke="#ff8f7d" stroke-width="1.600" stroke-linecap="round"' : 'stroke="#fff" stroke-opacity=".42" stroke-width=".6" stroke-dasharray="1.500 1.800"')).join('') + ST.map((s, i) => `<g class="star" data-i="${i}" role="button" tabindex="0" aria-label="Star ${i + 1}"><circle cx="${s[0]}" cy="${s[1]}" r="9" fill="#fff" fill-opacity="0"/><circle cx="${s[0]}" cy="${s[1]}" r="${i === at ? 4.200 : 2.700}" fill="${i === at ? '#ff8f7d' : '#fff3d6'}"/></g>`).join('');
  $('skymsg').textContent = msg || (trace.length ? `${ED.length - u.length} lines left.` : 'Trace every line once, in one go. Tap a star to begin.');
}
function pickStar(i) {
  if (has('stars')) return; if (!trace.length) { trace = [i]; tone(500, .1, .8); return drawSky(); } const at = trace[trace.length - 1], e = ek(at, i); if (i === at) return;
  if (!ED.includes(e) || used().includes(e)) return drawSky(used().includes(e) ? 'That line is already drawn.' : 'No line runs between those two.');
  trace.push(i); tone(440 + trace.length * 55, .12, 1); const u = used(); drawSky();
  if (u.length === ED.length) { $('skymsg').textContent = 'A heart. Of course it is.'; setTimeout(() => { if (openEl === $('sky')) shut(); solve('stars', HILL[0] + 4, 17, HILL[1] - 2.500); }, 1400); }
  else { const c = trace[trace.length - 1]; if (!ED.some(q => q.includes(c) && !u.includes(q))) { bad(); drawSky('Stuck here with lines left over. Maybe begin somewhere else.'); } }
}
$('stars').addEventListener('click', e => { const s = e.target.closest('.star'); s && pickStar(+s.dataset.i); });
$('stars').addEventListener('keydown', e => { const s = e.target.closest('.star'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const i = +s.dataset.i; pickStar(i); $('stars').querySelector(`[data-i="${i}"]`)?.focus(); } });
$('skyreset').onclick = () => { trace = []; drawSky(); };

/* lighthouse and mirrors */
const [mx, mz] = MIRR, mirrors = [[7, -5, 0, 1], [7, 5, 0, 3], [1.500, 5, 2, 0], [-4, 5, 3, 1]].map(([x, z, k, w]) => ({ x: mx + x, z: mz + z, k: has('mirrors') ? w : k, a: 0 }));
const CR = [mx - 4, mz], beams = []; let lamp, crystal, beamHit = false;
{
  const g = group(mx - 11, 3.400, mz - 5); add(cyl(1.700, 2.400, 4, 10), '#fff0e4', 0, 2, 0, g); add(cyl(1.400, 1.700, 3.500, 10), '#d93a26', 0, 5.700, 0, g); add(cyl(1.150, 1.400, 3.500, 10), '#fff0e4', 0, 9.200, 0, g); add(cyl(1.900, 1.900, .3, 10), '#17545c', 0, 11, 0, g); lamp = add(cyl(.8, .8, 1.500, 8), new THREE.MeshBasicMaterial({ color: '#fff0c0' }), 0, 11.900, 0, g, false); add(cone(1.500, 1.300, 10), '#17545c', 0, 13.300, 0, g); lamp.halo = glow('#ffd9a0', 9, 0, 11.900, 0, g, .6); solids.push([mx - 11, mz - 5, 2.500]);
  const e = add(cyl(.42, .42, .8, 10), mat('#fff0c0', 1), 2.300, 1.600, 0, g, false); e.rotation.z = Math.PI / 2;
  mirrors.forEach(m => { const q = group(m.x, 3.400, m.z); add(cyl(.5, .7, .5, 8), '#a37d84', 0, .25, 0, q); m.g = group(0, 0, 0, q); add(box(2.300, 2, .16), '#17545c', 0, 1.600, 0, m.g); add(box(2, 1.700, .22), mat('#cfeae6', .35), 0, 1.600, 0, m.g); add(cyl(.08, .08, .6, 6), '#17545c', 0, .6, 0, m.g); m.a = -m.k * Math.PI / 4; m.g.rotation.y = m.a; solids.push([m.x, m.z, .8]);
    thing(m.x, m.z, 2.600, 'Turn mirror', () => { m.k = (m.k + 1) % 4; tone(330, .1, .4); trail(); }, () => !has('mirrors'), 1.500); });
  add(cyl(.8, 1, 1, 7), '#a37d84', CR[0], 3.900, CR[1]); crystal = add(new THREE.OctahedronGeometry(.75), new THREE.MeshLambertMaterial({ color: '#f58fa3', emissive: '#f58fa3', emissiveIntensity: .2, flatShading: true }), CR[0], 5.300, CR[1]); solids.push([CR[0], CR[1], .9]); pillar('mirrors', ...CR);
  thing(CR[0], CR[1], 2.200, 'Read the stone', () => say('Carved under the crystal', [has('mirrors') ? 'Even the long way round, it got to you.' : 'Light always finds you in the end. It just takes the long way round. Turn the mirrors and bring the beam here.']));
}
function trail() {
  beams.splice(0).forEach(b => { scene.remove(b); b.geometry.dispose(); }); beamHit = false; let x = mx - 9, z = mz - 5, d = [1, 0];
  for (let n = 0; n < 9; n++) {
    let best = null, L = 26; const see = (o, crys) => { const dx = o[0] - x, dz = o[1] - z, a = dx * d[0] + dz * d[1]; if (a > .1 && a < L && Math.abs(dx * d[1] - dz * d[0]) < .3) { L = a; best = { o, crys }; } };
    mirrors.forEach(m => see([m.x, m.z, m])); see(CR, true);
    const nx = x + d[0] * L, nz = z + d[1] * L, b = add(box(d[0] ? L : .16, .16, d[1] ? L : .16), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }), (x + nx) / 2, 5, (z + nz) / 2, scene, false); beams.push(b);
    if (!best) break; if (best.crys) { beamHit = true; break; } x = nx; z = nz;
    const a = best.o[2].k * Math.PI / 4, ux = Math.cos(a), uz = Math.sin(a), q = 2 * (d[0] * ux + d[1] * uz), r = [Math.round(q * ux - d[0]), Math.round(q * uz - d[1])]; if (r[0] === -d[0] && r[1] === -d[1]) break; d = r;
  }
  if (beamHit && !has('mirrors')) setTimeout(() => solve('mirrors', CR[0], 6, CR[1]), 500);
}

/* pond of letters */
const GRID = ['LBSOM', 'AIRTE', 'VNKHU', 'EOADP', 'CWYGF'], WAY = [[0, 1], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 2], [4, 2]], stones = []; let step = 0, sunk = 0;
{
  const water = add(new THREE.PlaneGeometry(17.400, 17.400), new THREE.MeshLambertMaterial({ color: '#2f8d92', transparent: true, opacity: .82, emissive: '#1d5c66', emissiveIntensity: .4 }), POND[0], 2.250, POND[1], scene, false); water.rotation.x = -Math.PI / 2;
  const geo = cyl(1.280, 1.400, .9, 9);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const g = group(POND[0] + (r - 2) * 3, 2.150, POND[1] + (c - 2) * 3), m = new THREE.MeshLambertMaterial({ color: '#e8b7ab', flatShading: true }); add(geo, m, 0, 0, 0, g);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.font = '900 96px "Arial Black",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#0f3d45'; x.fillText(GRID[r][c], 64, 70);
    const l = add(new THREE.PlaneGeometry(1.900, 1.900), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }), 0, .47, 0, g, false); l.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); stones.push({ g, m, r, c, dip: 0 });
  }
  pillar('pond', POND[0] + 6, POND[1]); const s = group(24.200, 2.600, 26); s.rotation.y = -Math.PI / 2; add(cyl(.08, .1, 1.600, 6), '#7a4a4e', 0, .8, 0, s); add(box(1.700, .9, .12), '#fff0e4', 0, 1.700, 0, s); solids.push([24.200, 26, .4]);
  thing(24.200, 26, 2.300, 'Read the sign', () => say('A damp little sign', [has('pond') ? 'You may cross any way you like now. The frogs have been told.' : 'Cross on the thing I missed, one letter at a time. Eight stones, no diagonals.' + (document.body.classList.contains('touch') ? ' Tap a stone to hop to it.' : '')]));
}
function pondStep() {
  if (!inPond(P.p.x, P.p.z) || P.air || has('pond')) return; const s = stones.find(s => Math.hypot(P.p.x - s.g.position.x, P.p.z - s.g.position.z) < 1.200); if (!s) return;
  const i = WAY.findIndex(w => w[0] === s.r && w[1] === s.c); if (i > -1 && i < step) return;
  if (i === step) { step++; s.m.color.set('#ffe39f'); s.m.emissive.set('#c98a3a'); s.m.emissiveIntensity = .5; tone(330 * Math.pow(1.122, i), .18, 1); toast('BIRTHDAY'.slice(0, step).split('').join(' ')); if (step === 8) solve('pond', s.g.position.x, 4.500, s.g.position.z); return; }
  s.dip = 1; sunk = .5; step = 0; bad(); burst(P.p.x, 2.600, P.p.z, '#bfeeea', 40, 5); $('fade').classList.add('on'); setTimeout(() => { P.p.set(23.500, 2.700, 23.500); P.v.set(0, 0, 0); stones.forEach(t => { t.m.color.set('#e8b7ab'); t.m.emissive.set('#000'); }); $('fade').classList.remove('on'); toast('Splash. The stones reset.'); }, 420);
}
if (has('pond')) stones.forEach(s => WAY.some(w => w[0] === s.r && w[1] === s.c) && s.m.color.set('#ffe39f'));

/* hidden notes */
const envs = NOTES.map((n, i) => {
  if (!n) return null; const [x, z] = n, y = ground(x, z), g = group(x, y + .5, z), b = i === 3;
  if (b) { const q = add(cyl(.2, .2, .8, 8), new THREE.MeshLambertMaterial({ color: '#8fd0c4', transparent: true, opacity: .75 }), 0, -.2, 0, g); q.rotation.z = 1.200; add(cyl(.09, .13, .35, 7), '#a85f55', -.52, -.01, 0, g).rotation.z = 1.200; }
  else { add(box(.8, .54, .06), mat('#fff0e4', .25), 0, 0, 0, g); add(ball(.1, 0), '#d93a26', 0, 0, .06, g, false); }
  g.halo = glow('#ffd0b0', 1.900, 0, 0, 0, g, .5); g.visible = !S.notes.includes(i); thing(x, z, 2.200, b ? 'Open the bottle' : 'Pick up the note', () => take(i), () => g.visible, .6); return g;
});
function take(i) {
  if (!S.notes.includes(i)) { S.notes.push(i); save(); hud(); } if (envs[i]) envs[i].visible = false; tone(660, .15, 1); tone(880, .12, 1.400, .12);
  $('note').querySelector('h2').textContent = `Note ${i + 1} of 12`; $('note').querySelector('p').textContent = M.notes[i];
  open('note', () => { if (S.notes.length === 12) toast('That was the last one. Open the journal and read the first letters.', 7000); });
}

/* pier, bridge, mushroom ring, cat, lamps */
const pierG = group(); for (let z = 48; z < 67; z += .9) add(box(3.200, .16, .74), z % 1.8 < .9 ? '#a85f55' : '#b87266', -30, 1.450, z, pierG); [50, 56, 62, 66.500].forEach(z => [-31.500, -28.500].forEach(x => add(cyl(.14, .16, 4, 6), '#7a4a4e', x, .2, z, pierG)));
const bridge = group(); for (let i = 0; i < 38; i++) { const b = add(box(3.400, .14, .8), new THREE.MeshLambertMaterial({ color: '#fff3d6', emissive: '#ffe0a8', emissiveIntensity: .7, transparent: true, opacity: .9 }), 0, 2, -57.400 - i, bridge, false); b.i = i; }
let bridgeT = S.solved.length >= 5 ? 9 : 0;
const RING = [-15, 34]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = RING[0] + Math.sin(a) * 2.200, z = RING[1] + Math.cos(a) * 2.200, g = group(x, land(x, z), z); g.scale.setScalar(.7 + (i % 3) * .2); add(cyl(.12, .17, .5, 6), '#fff0e4', 0, .25, 0, g); const c = add(new THREE.SphereGeometry(.38, 8, 4, 0, TAU, 0, Math.PI / 2), mat('#d93a26', .25), 0, .45, 0, g); add(ball(.07, 0), '#fff3d6', .15, .76, .1, c.parent, false); }
let pets = 0; const cat = group(17, land(17, -7), -7); { const c = '#41383f'; const b = add(ball(.8), c, 0, .42, 0, cat); b.scale.set(1.250, .65, .9); add(ball(.42), c, .85, .5, .3, cat); [-.18, .18].forEach(k => add(cone(.15, .32, 4), c, .85 + k, .95, .3, cat)); const t = add(new THREE.TorusGeometry(.7, .13, 5, 10, 2.600), c, 0, .25, .3, cat); t.rotation.x = Math.PI / 2; add(ball(.13, 0), '#fff3d6', .98, .42, .68, cat, false); cat.b = b; solids.push([17, -7, .9]); }
thing(17, -7, 2.500, 'Pet the cat', () => { pets++; tone(110, .2, 1.200, 0, 'triangle'); burst(17, 5, -7, '#f58fa3', 8, 2); if (pets === 3) secret('cat'); else toast(['Prrr.', 'One eye opens. It closes again.', '', 'Prrrrrrrr.'][pets - 1] ?? 'Prrrrrrrr.'); });
{ const L = []; ROADS.forEach(P => { let run = 5; NT.curve(P, 12).forEach(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b); run += l; if (run < 11) return; run = 0; const x = c - (d - b) / l * 2.6, z = d + (c - a) / l * 2.6; if (land(x, z) > 1 && Math.hypot(x, z) > 12 && !inPond(x, z, 1) && z < 44 && L.every(q => Math.hypot(q[0] - x, q[2] - z) > 7) && roadD(x, z) > 2.2 && [[4.5, 40], [4.5, 25], [6, 14], [6, -12], [3, -40]].every(q => Math.hypot(q[0] - x, q[1] - z) > 4) /* room for the snail */) L.push([x, land(x, z), z, 1, 1, '#fff']); }); }); scatter(cyl(.06, .09, 3, 5).translate(0, 1.500, 0), mat('#7a4a4e'), L, true); scatter(ball(.32).translate(0, 3, 0), new THREE.MeshLambertMaterial({ color: '#ffb08a', emissive: '#ff9a6b', emissiveIntensity: .9 }), L, false); L.forEach(l => solids.push([l[0], l[2], .2])); }

/* the new year, in lights beside the first path */
const YR = [-7.4, 36]; let show = null, wishAt = 0, yearOff = 0, wasLeft = null, board = null, rise = null; const hang = [], RAINBOW = ['#ff8f7d', '#ffd98a', '#8fe0cf', '#ffb3d1'];
const yearLeft = () => new Date(NY.year, 0, 1) - Date.now() - yearOff; // ms until midnight, by her own clock
/* fireworks and words in the sky, north of [x, z] */
function celebrate(words, x, z, then, up = 0) {
  setBusy(true); show = { t: 0, end: 13, x, z }; focus = { p: V(x, 7 + up, z + 17), t: V(x, 27 + up, z - 76) }; $('toast').classList.remove('on'); auld(); skyWords(words, x, 33 + up, z - 86, 103);
  setTimeout(then, calm ? 5000 : 9500);
}
const NEWYEAR = () => ['HAPPY', 'NEW YEAR', String(NY.year)];
function midnight() { const far = away(), x = far ? P.p.x : YR[0], z = far ? P.p.z - 7 : YR[1]; celebrate(NEWYEAR(), x, z, () => say(`It is ${NY.year}`, NY.midnight), far ? P.p.y : 0); }
function countdown() {
  const l = yearLeft(), s = Math.ceil(l / 1000), d = s / 86400 | 0, now = new Date(Date.now() + yearOff);
  const t = l > 0 ? `${d ? d + (d > 1 ? ' days ' : ' day ') : ''}${pad((s / 3600 | 0) % 24)}:${pad((s / 60 | 0) % 60)}:${pad(s % 60)} to go` : now.getFullYear() === NY.year ? `Day ${Math.round((new Date(NY.year, now.getMonth(), now.getDate()) - new Date(NY.year, 0, 1)) / 864e5) + 1} of ${NY.year}` : 'What a year it was';
  if (board && board.said !== t) { board.said = t; const c = board.c; c.fillStyle = '#17545c'; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#fff3d6'; c.font = '86px "Yusei Magic","Zen Maru Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 512, 84, 960); board.map.needsUpdate = true; }
  if (playing && !finale && wasLeft !== null) {
    if (l > 0 && !busy) { if (wasLeft > 3600e3 && l <= 3600e3) toast(`One hour until ${NY.year}. Stay up with me?`, 7000); if (wasLeft > 60e3 && l <= 60e3) toast(`One minute until ${NY.year}. Do not go anywhere.`, 7000); if (s <= 10 && Math.ceil(wasLeft / 1000) !== s) { toast(String(s), 1500); tone(s > 3 ? 440 : 587.33, .2, .5); } }
    if (wasLeft > 0 && l <= 0) countdown.due = true;
  }
  if (countdown.due && !busy && !show && !finale && playing) { countdown.due = false; midnight(); } wasLeft = l;
}
/* the wishes she hangs on the tree */
function hangWishes() { hang.forEach((h, i) => h.visible = i < S.wishes.length); }
function wishList() {
  $('hung').replaceChildren(...S.wishes.map((w, i) => { const e = document.createElement('li'), t = document.createElement('span'), b = document.createElement('button'); t.textContent = w; b.type = 'button'; b.className = 'soft'; b.textContent = 'Take down'; b.onclick = () => { S.wishes.splice(i, 1); save(); hangWishes(); wishList(); $('wishtext').focus({ preventScroll: true }); }; e.append(t, b); return e; }));
  const full = S.wishes.length >= hang.length; $('hangit').disabled = $('wishtext').disabled = full; $('wishnote').textContent = full ? 'The tree is full. Take one down to make room.' : `Only this phone or computer remembers these. ${HIM || 'Nobody else'} cannot see them unless you tell.`.replace('Nobody else cannot', 'Nobody else can');
}
if (NY) {
  const g = group(YR[0], land(...YR), YR[1]), SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], at = { a: [0, 2.6, 1], g: [0, 1.45, 1], d: [0, .3, 1], f: [-.55, 2.03, 0], b: [.55, 2.03, 0], e: [-.55, .87, 0], c: [.55, .87, 0] }; g.rotation.y = .3;
  add(box(8, .3, 1.5), '#c98f8c', 0, 0, 0, g); [...String(NY.year)].forEach((n, i, a) => [...SEG[+n]].forEach(k => { const [x, y, flat] = at[k]; add(flat ? box(1.4, .32, .4) : box(.32, 1.4, .4), mat(i % 2 ? '#ff8f7d' : '#ffd98a', .75), (i - (a.length - 1) / 2) * 1.9 + x, y + .25, 0, g, false); }));
  [-2.9, -1, 1, 2.9].forEach(x => solids.push([YR[0] + x * .955, YR[1] - x * .295, .95])); glow('#ffcf8a', 9, 0, 1.8, -.3, g, .28);
  thing(YR[0] + .6, YR[1] + 1.6, 4, `Welcome ${NY.year}`, () => {
    if (show) return; celebrate(NEWYEAR(), YR[0], YR[1], () => say(`A wish for ${NY.year}`, [NY.wishes[wishAt++ % NY.wishes.length]], () => toast(S.months.length < 12 ? 'Twelve lights are waiting in the garden, west of the clock.' : 'There are more wishes. Ask again whenever you like.', 5000)));
  }, () => !show);
  /* the countdown board above the number */
  [-3.7, 3.7].forEach(x => add(cyl(.09, .11, 4.6, 6), '#7a4a4e', x, 2.2, -.1, g)); add(box(7.8, 1.25, .16), '#d93a26', 0, 4.35, 0, g);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; board = { c: c.getContext('2d'), map, said: '' }; add(new THREE.PlaneGeometry(7.5, 1.17 * .85), new THREE.MeshBasicMaterial({ map, fog: false }), 0, 4.35, .1, g, false); document.fonts && document.fonts.load('86px "Yusei Magic"').then(() => board.said = '', () => {}); }
}

/* the garden of twelve lights, around the wishing tree */
if (NY) {
  const [gx, gz] = GARD, gy = land(gx, gz), MONTHS = 'January February March April May June July August September October November December'.split(' ');
  const torus = add(new THREE.TorusGeometry(6, .16, 5, 48), '#c98f8c', gx, gy + .04, gz, scene, false); torus.rotation.x = Math.PI / 2;
  MONTHS.forEach((name, i) => {
    const a = (i + .5) / 12 * TAU, x = gx + Math.sin(a) * 6, z = gz + Math.cos(a) * 6, g = group(x, land(x, z), z), colour = RAINBOW[i % 4]; g.rotation.y = a;
    add(cyl(.09, .13, 1.7, 6), '#7a4a4e', 0, .85, 0, g); add(box(.8, .12, .8), '#17545c', 0, 1.72, 0, g); const lamp = add(cyl(.34, .28, .75, 6), mat('#a79aa0').clone(), 0, 2.15, 0, g) /* own material: shared ones are merged into one mesh at load */; add(cone(.55, .4, 6), '#d93a26', 0, 2.72, 0, g);
    const h = glow(colour, 3, 0, 2.15, 0, g, .4), light = () => { const on = S.months.includes(i); if (on) { lamp.material.color.set(colour); lamp.material.emissive.set(colour); lamp.material.emissiveIntensity = .85; } h.visible = on; }; light(); solids.push([x, z, .25]);
    thing(x, z, 1.5, name, () => {
      const fresh = !S.months.includes(i); if (fresh) { S.months.push(i); save(); light(); tone([261.63, 293.66, 329.63, 392, 440, 523.25][i % 6] * (i > 5 ? 2 : 1), .25, 1.6); burst(x, gy + 2.4, z, colour, 26, 4); }
      say(`${name} ${NY.year}`, [NY.months[i] || ''], () => {
        if (S.months.length < 12) { if (fresh) toast(`${S.months.length} of 12 months lit`); return; } if (S.secrets.includes('garden')) return;
        celebrate(HER && HIM ? [HER.toUpperCase(), '+', HIM.toUpperCase()] : NEWYEAR(), gx, gz, () => say(`All of ${NY.year}`, [NY.allLit], () => secret('garden')), 4);
      });
    }, () => !show, 2);
  });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3, r = 1.5 + (i % 2) * .75, h = group(gx + Math.sin(a) * r, gy + 3.7 - (i % 2) * .35, gz + Math.cos(a) * r); add(cyl(.015, .015, .8, 3), mat('#fff0e4').clone(), 0, .4, 0, h, false); add(box(.42, .72, .04), mat(RAINBOW[i % 4], .5).clone(), 0, -.3, 0, h, false); h.rotation.y = a; hang.push(h); } hangWishes();
  thing(gx, gz, 3, 'Hang a wish on the tree', () => { wishList(); open('wishbox'); }, () => !show);
  $('wishform').onsubmit = e => { e.preventDefault(); const t = $('wishtext').value.trim().replace(/\s+/g, ' '); if (!t || S.wishes.length >= hang.length) return; S.wishes.push(t); save(); $('wishtext').value = ''; shut(); hangWishes(); good(); if (rise) scene.remove(rise.g); const l = group(gx, gy + 4, gz); add(cyl(.55, .4, 1.1, 6), new THREE.MeshBasicMaterial({ color: '#ffb27a' }), 0, 0, 0, l, false); glow('#ffb27a', 5, 0, 0, 0, l, .6); rise = { g: l, t: 0 }; toast('Your wish is on the tree, and its light is on the way up.', 5000); };
}

/* photo frames along the north road, if there are any */
(M.photos || []).slice(0, 6).forEach((ph, i) => { const x = i % 2 ? 3.400 : -3.400, z = -15 - i * 5, g = group(x, ground(x, z), z); g.rotation.y = i % 2 ? -.6 : .6; add(cyl(.08, .1, 1.500, 6), '#7a4a4e', 0, .7, 0, g); add(box(2.300, 1.800, .12), '#d93a26', 0, 2.100, 0, g); const m = new THREE.MeshBasicMaterial({ color: '#ffe6e0' }); add(new THREE.PlaneGeometry(2, 1.500), m, 0, 2.100, .07, g, false); if (location.protocol !== 'file:') new THREE.TextureLoader().load(ph.file, t => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.color.set('#fff'); m.needsUpdate = true; }); solids.push([x, z, .5]); thing(x, z, 2.500, 'Look at the photo', () => { const e = $('photo'); e.querySelector('img').src = ph.file; e.querySelector('p').textContent = ph.caption || ''; open('photo'); }); });

/* the snail: hints, one note, and the parcel that was meant to be on time */
const TRAIL = [[4.500, 40], [4.500, 25], [6, 14], [6, -12], [3, -40], [0, -60], [0, -91], [-5.5, -95.5]], stopAt = [0, 1, 2, 3, 4, 7]; let snailT = stopAt[Math.min(5, S.solved.length)], chats = 0; const asked = {};
const snail = group(); { const b = add(ball(.6), '#ffcfb0', 0, .3, .2, snail); b.scale.set(.75, .5, 1.900); add(ball(.36), '#ffcfb0', 0, .75, 1.100, snail); [-.18, .18].forEach(x => { add(cyl(.04, .05, .5, 5), '#ffcfb0', x, 1.200, 1.200, snail).rotation.x = .2; add(ball(.09), '#0f3d45', x, 1.460, 1.250, snail); }); const s = add(cyl(.85, .85, .6, 14), '#d9707c', 0, 1, -.2, snail); s.rotation.z = Math.PI / 2; const s2 = add(cyl(.5, .5, .72, 12), '#ffb3ae', 0, 1, -.2, snail); s2.rotation.z = Math.PI / 2; const g = group(0, 2.200, -.2, snail); add(box(.9, .7, .9), '#17545c', 0, 0, 0, g); add(box(.94, .72, .2), '#d93a26', 0, 0, 0, g); add(box(.2, .72, .94), '#d93a26', 0, 0, 0, g); [-.2, .2].forEach(x => add(ball(.2, 0), '#d93a26', x, .45, 0, g)); }
const HELP = {
  clock: ['The clock in the middle needs winding. There is a riddle on its plate.', 'A year has twelve moons. He missed one. You can do that sum faster than me.', 'Eleven hours, thirty minutes. I would have got there by spring.'],
  bells: ['The flowers in the southwest sing. Touch the grey stone to hear them.', 'It is the first line of the song everyone sings over a cake.', 'Red, red, pink, red, orange, cream. In that order.'],
  stars: ['There is a telescope on the hill, northwest. Something up there is unfinished.', 'Some stars have an odd number of lines. Those are where you must begin or end.', 'Begin at the very bottom star, and finish at the dip in the middle: bottom, left, top left, dip, top right, right, bottom, dip, left, right, dip.'],
  mirrors: ['By the lighthouse in the east, the light has lost its way. Turn the mirrors.', 'Three mirrors bend the light. One of them only needs to get out of the way.', 'Send it far, then south, then back west, then up to the pink crystal. The third mirror should lie flat along the beam.'],
  pond: ['The pond in the southeast has letters on its stones. Start from the west side.', 'What did he miss? Eight letters. You have one every year.', 'It spells BIRTHDAY. Begin on the B in the first row.'] };
const snailThing = { p: V(0, 0, 0), r: 3, label: 'Talk to the snail', on: () => true, act() {
  chats++; focus = { snail: 1 }; const lines = []; const giveIt = chats >= 3 && !S.notes.includes(10);
  if (S.done) lines.push('I got the parcel here. Only thirty days late. A personal best.');
  else if (S.solved.length >= 5) lines.push(snailT >= 7 ? 'I made it. Do not tell him I was early. Go on, blow out your candles.' : 'Look north! The bridge is lit. Go on, I will meet you there. Eventually.');
  else {
    if (chats === 1 && !S.solved.length) lines.push(`Oh! It's you. I have a birthday parcel for ${HER || 'you'}. I was given it on time. I am simply not a fast animal.`, 'The night fell to pieces while it waited. Five puzzles, five pieces of moon. Look for the pillars of light.', 'He hid notes everywhere, too. Behind things, mostly. Ask me again whenever you are stuck.');
    else { const id = Object.keys(HELP).filter(k => !has(k)).sort((a, b) => pillars[a].position.distanceTo(P.p) - pillars[b].position.distanceTo(P.p))[0], n = asked[id] = Math.min((asked[id] || 0) + 1, 3); lines.push(HELP[id][n - 1]); }
  }
  if (NY && chats === 2 && !S.done) lines.push(`Also, he planted a garden west of the clock. Twelve lights for ${NY.year}, and a tree that keeps wishes. I am told it is lovely. I am still on my way there.`);
  if (giveIt) lines.push('You keep stopping to talk to me. Nobody does that. Here, I was told to give you this.');
  say('The snail', lines, giveIt ? () => take(10) : null);
} }; things.push(snailThing);

/* ---------- the cake ---------- */
const flames = [], CAKE = V(ISLE[0], 2, ISLE[1]); let blown = S.done ? 99 : 0, blowing = false, cakeLight;
{
  const g = group(CAKE.x, CAKE.y, CAKE.z); add(cyl(3.400, 3.700, .5, 16), '#17545c', 0, .1, 0, g);
  [[2.700, 1.300, 1, '#fff0e4', '#f58fa3'], [1.950, 1.200, 2.250, '#f58fa3', '#fff3d6'], [1.250, 1.100, 3.400, '#fff0e4', '#d93a26']].forEach(([r, h, y, c, d]) => { add(cyl(r, r, h, 20), c, 0, y, 0, g); add(cyl(r + .08, r + .08, .25, 20), d, 0, y + h / 2, 0, g); const n = Math.round(r * 7); for (let i = 0; i < n; i++) { const a = i / n * TAU; add(ball(.17, 0), d, Math.sin(a) * r, y + h / 2 - .2 - (i % 3) * .08, Math.cos(a) * r, g, false).scale.y = 1.600; } });
  const n = clamp(M.candles | 0, 1, 12); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = n === 1 ? 0 : .85, x = Math.sin(a) * q, z = Math.cos(a) * q; add(cyl(.07, .07, .7, 6), i % 2 ? '#17545c' : '#d93a26', x, 4.350, z, g); const f = add(cone(.1, .34, 6), new THREE.MeshBasicMaterial({ color: '#ffe08a' }), x, 4.880, z, g, false); f.halo = glow('#ffb060', 1.300, x, 4.880, z, g, .7); flames.push(f); }
  cakeLight = new THREE.PointLight('#ffb070', 40, 16); cakeLight.position.set(0, 6, 0); g.add(cakeLight); solids.push([CAKE.x, CAKE.z, 3.500]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .4, x = Math.sin(a) * 7, z = Math.cos(a) * 7; if (Math.abs(x) < 2) continue; add(cyl(.02, .02, 3, 4), '#fff0e4', x, 1.500, z, g, false); const b = add(ball(.6, 2), ['#d93a26', '#f58fa3', '#fff3d6', '#8fd0c4'][i % 4], x, 3.400, z, g); b.scale.y = 1.200; }
  thing(CAKE.x, CAKE.z + 1, 6, 'Make a wish', () => {
    focus = { p: V(0, 7.500, -88.500), t: V(0, 5, -100) }; const b = document.createElement('button'); b.className = 'main'; b.textContent = 'Hold to blow'; b.style.touchAction = 'none';
    const on = e => { e.preventDefault(); blowing = true; }, off = () => blowing = false; b.onpointerdown = on; b.onpointerup = b.onpointerleave = b.onpointercancel = off; b.onkeydown = e => (e.key === ' ' || e.key === 'Enter') && on(e); b.onkeyup = off; b.oncontextmenu = e => e.preventDefault();
    talk('Your cake', 'It kept, somehow. Close your eyes, make a wish, and take a big breath.', [[b]].map(x => [x[0]])); b.focus({ preventScroll: true });
  }, () => !S.done && S.solved.length >= 5, 3);
}
let finale = 0;
function party() {
  blowing = false; S.done = true; save(); $('toast').classList.remove('on'); $('talk').hidden = true; finale = .001; focus = { p: V(0, 5.500, -84), t: V(0, 33, -170) }; birthday();
  if (NY) setTimeout(() => { skyWords(['HAPPY', 'NEW YEAR', String(NY.year)]); auld(); }, calm ? 5000 : 11500);
  setTimeout(() => { focus = null; setBusy(false); letter(); }, calm ? 10000 : NY ? 21000 : 13500);
}

/* ---------- particles ---------- */
const PN = 1600, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), pv = new Float32Array(PN * 3), pl = new Float32Array(PN); let pi = 0; pp.fill(-999);
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
const cloud = (g, size, o = 1) => { const p = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size, vertexColors: !!g.attributes.color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.frustumCulled = false; scene.add(p); return p; };
const near = cloud(pg, .38), far = cloud(pg, 3.200); far.visible = false;
function burst(x, y, z, c, n, s) { _c.set(c); for (let i = 0; i < n; i++) { const j = pi++ % PN, a = Math.random() * TAU, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), v = s * (.55 + Math.random() * .45); pp.set([x, y, z], j * 3); pv.set([Math.cos(a) * q * v, u * v, Math.sin(a) * q * v], j * 3); pc.set([_c.r, _c.g, _c.b], j * 3); pl[j] = 1 + Math.random() * .8; } }
let wish = null; function skyWords(lines = ['HAPPY LATE', 'BIRTHDAY', ...(HER ? [HER.toUpperCase()] : [])], cx = 0, base = 50, z = -174, D = 92) {
  if (wish) { scene.remove(wish.m); wish.m.geometry.dispose(); }
  const L = letterPoints(lines, HER.length > 12 ? 5 : 4), w = Math.min(84, 2 * D * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * .86) * (lines[0] === 'HAPPY' ? .8 : 1), n = L.pts.length, a = new Float32Array(n * 3), to = new Float32Array(n * 3), c = new Float32Array(n * 3);
  L.pts.forEach(([u, v], i) => { a.set([cx, base - 14, z], i * 3); to.set([cx + u * w, base + (v + .5) * w * L.ratio, z + Math.random()], i * 3); _c.set(['#e8b25c', '#e8747a', '#d9b98a'][i % 3]); c.set([_c.r, _c.g, _c.b], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); wish = { m: cloud(g, w / (lines[0] === 'HAPPY' ? 36 : 44)), a, to, n, t: 0 };
}
const PET = 150, petG = new THREE.BufferGeometry(), petP = new Float32Array(PET * 3).map(() => (Math.random() - .5) * 44); petG.setAttribute('position', new THREE.BufferAttribute(petP, 3)); const petals = new THREE.Points(petG, new THREE.PointsMaterial({ map: dot, color: '#ffc4c0', size: .3, transparent: true, depthWrite: false })); petals.frustumCulled = false; scene.add(petals);
const lanterns = new THREE.InstancedMesh(cyl(.55, .4, 1.100, 6), new THREE.MeshBasicMaterial({ color: '#ffb27a' }), 70), LP = Array.from({ length: 70 }, () => [(Math.random() < .5 ? -1 : 1) * (16 + Math.random() * 55), -Math.random() * 45, -Math.random() * 130 - 10, .8 + Math.random()]); lanterns.frustumCulled = false; lanterns.visible = S.done; scene.add(lanterns); if (S.done) LP.forEach(l => l[1] = Math.random() * 50 + 6);

/* ---------- glue everything that never moves into a few meshes ---------- */
{
  const moving = new Set([snail, hands.h, hands.m, crystal, lamp, cat.b, bridge, ...bells.map(b => b.cup), ...mirrors.map(m => m.g), ...envs.filter(Boolean), ...stones.map(s => s.g), ...flames, ...Object.values(pillars)]);
  const shared = new Set(Object.values(mats)), sets = new Map(); scene.updateMatrixWorld(true);
  (function walk(o) { if (moving.has(o)) return; if (o.isMesh && !o.isInstancedMesh && shared.has(o.material)) { const k = o.material.uuid + o.castShadow; sets.has(k) || sets.set(k, []); sets.get(k).push(o); } o.children.forEach(walk); })(scene);
  for (const list of sets.values()) {
    if (list.length < 2) continue; const parts = list.map(o => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld)), g = new THREE.BufferGeometry();
    for (const n of ['position', 'normal']) { const a = new Float32Array(parts.reduce((t, p) => t + p.attributes[n].array.length, 0)); let at = 0; parts.forEach(p => { a.set(p.attributes[n].array, at); at += p.attributes[n].array.length; }); g.setAttribute(n, new THREE.BufferAttribute(a, 3)); }
    const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; scene.add(m); list.forEach(o => { o.children.slice().forEach(c => o.parent.attach(c)); o.removeFromParent(); });
  }
}

/* ---------- the endless mainland, streamed in chunks ---------- */
const TILE = NT.poisson(NT.SIZE, 7.2, rnd), inkc = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
function fuse(parts) { // [geometry, colour] pieces into one coloured shape
  const g = new THREE.BufferGeometry(), P = [], N = [], K = []; for (const [q, c] of parts) { const e = q.index ? q.toNonIndexed() : q, k = inkc(c); P.push(...e.attributes.position.array); N.push(...e.attributes.normal.array); for (let i = 0; i < e.attributes.position.count; i++) K.push(...k); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
const wild = (() => {
  const T = (g, x, y, z) => g.translate(x, y, z), fir = fuse([[T(cyl(.2, .3, 1.6, 5), 0, .7, 0), '#5e4246'], [T(cone(1.75, 2.1, 7), 0, 2, 0), '#276c68'], [T(cone(1.3, 1.9, 7), 0, 3.2, 0), '#2f7f74'], [T(cone(.85, 1.7, 7), 0, 4.4, 0), '#3a8c7d']]);
  const pink = fuse([[T(cyl(.2, .34, 2.9, 5), 0, 1.4, 0), '#7a4a4e'], [T(ball(1.6), 0, 3.7, 0), '#f58fa3'], [T(ball(1.15), 1.1, 3.1, .3), '#ffb3ae'], [T(ball(1.2), -.9, 3.2, .6), '#ee7790'], [T(ball(1.1), .1, 3.1, -1.1), '#ffc9bd']]);
  const rock = fuse([[T(new THREE.DodecahedronGeometry(1), 0, .2, 0), '#9a8088']]), lamp = fuse([[T(cyl(.07, .1, 3, 5), 0, 1.5, 0), '#7a4a4e']]), bulb = T(ball(.34), 0, 3.1, 0);
  const m = () => { const q = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), k = leafy(); q.onBeforeCompile = s => { k.onBeforeCompile(s); NT.link(s, skyU); s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'varying vec3 vWp;\n' + NT.SKYFN + NT.hazed(s.fragmentShader); }; return q; };
  return { fir, pink, rock, lamp, bulb, m: m(), g: new THREE.MeshLambertMaterial({ color: '#ffb08a', emissive: '#ff9a6b', emissiveIntensity: .9 }) };
})();
function wildTrees(root, ci, cj, x0, z0, lod) {
  const L = { fir: [], pink: [], rock: [], lamp: [] }, hit = [], hash = n => { const v = Math.sin(n * 12.98 + ci * 78.23 + cj * 37.7) * 43758.5; return v - Math.floor(v); };
  TILE.forEach(([u, v], n) => {
    const a = hash(n), x = x0 + u, z = z0 + v, wood = NT.fbm(x / 130 + 20, z / 130, 2); if (a > .5 + wood * 1.5 - (lod === 2 ? .15 : 0)) return; const h = land(x, z); if (h < 2.1 || h > 37 || roadD(x, z) < 5.5) return;
    const b = hash(n + 500), sl = Math.hypot(land(x + 2, z) - h, land(x, z + 2) - h) / 2, s = .85 + b * .95, kind = sl > .62 || (b > .93) ? 'rock' : h > 15 || NT.perlin(x / 60, z / 60 + 5) > .02 ? 'fir' : 'pink'; if (kind === 'rock' && lod === 2) return;
    L[kind].push([x, h - .15, z, s, s * (.9 + a * .3), a * 6]); hit.push([x, z, kind === 'rock' ? s * .9 : .5]);
  });
  if (lod < 2) for (let s = Math.ceil(z0 / 26) * 26; s < z0 + NT.SIZE; s += 26) { if (s < 70) continue; const [cx, , k] = southX(s), q = Math.sqrt(1 + k * k), sd = (s / 26) % 2 ? 1 : -1, x = cx + 4.3 / q * sd, z = s - 4.3 * k / q * sd; if (x >= x0 && x < x0 + NT.SIZE) { L.lamp.push([x, land(x, z) - .1, z, 1, 1, 0]); hit.push([x, z, .2]); } }
  const put = (g, m, l, sh) => { if (!l.length) return; const o = new THREE.InstancedMesh(g, m, l.length); l.forEach(([x, y, z, a, b, t], i) => o.setMatrixAt(i, _m.compose(V(x, y, z), _q.setFromEuler(_e.set(0, t, 0)), V(a, b, a)))); o.castShadow = sh; o.computeBoundingSphere(); root.add(o); };
  ['fir', 'pink', 'rock', 'lamp'].forEach(k => put(wild[k], wild.m, L[k], lod === 0)); put(wild.bulb, wild.g, L.lamp, false); return hit;
}
/* a signpost every 240 metres of the south road */
function signs(root, x0, z0, size) {
  const out = []; for (let i = 3; 40 + i * 80 < z0 + size; i += 3) { const s = 40 + i * 80; if (s < z0) continue; const x = southX(s)[0] - 4.6; if (x < x0 || x >= x0 + size) continue; const n = i / 3 - 1, y = land(x, s), g = group(x, y, s, root), W = M.roadSigns || []; g.rotation.y = Math.PI + .35; add(cyl(.1, .13, 2, 6), '#7a4a4e', 0, 1, 0, g); add(box(2, 1.05, .14), '#fff0e4', 0, 2.1, .2, g); add(box(2.2, .16, .3), '#d93a26', 0, 2.7, 0, g);
    const t = { p: V(x, y + 1, s), r: 3, label: 'Read the signpost', on: () => true, act: () => say(`${Math.round(Math.hypot(x, s) / 10) * 10} steps from the island`, [W.length ? W[n % W.length] : 'Still going.']) }; things.push(t); out.push(t); } return out;
}
chunks = NT.makeChunks({ scene, land, road: roadD, ground: soil, water: NT.waterMaterial(skyU, time, MOON, air, null), trees: wildTrees, LOW, decorate: signs, undecorate: l => l.forEach(t => things.splice(things.indexOf(t), 1)) });
scene.fog.far = skyU.far.value = chunks.view; chunks.update(0, 34, true);
const carpet = NT.makeGrass(scene, skyU, det, time, LOW, (x, z) => { const h = ground(x, z); return h < 2 || h > 27 || roadD(x, z) < 2.3 || Math.hypot(x, z) < 12 || inPond(x, z, .5) || Math.hypot(x - MEAD[0], z - MEAD[1]) < 14 || Math.hypot(x, z + 100) < 4.5 ? null : h; });
const away = () => P.p.z > 75 || Math.hypot(P.p.x, P.p.z + 15) > 118;

/* ---------- the moon rabbit ---------- */
const P = { p: V(0, 3, 47), v: V(0, 0, 0), vy: 0, air: false, face: Math.PI, hop: 0, squash: 0 };
const bun = group(), body = group(0, 0, 0, bun); const ears = []; {
  const w = new THREE.MeshLambertMaterial({ color: '#fff8f0', emissive: '#ffd9cf', emissiveIntensity: .18 }), pk = '#f58fa3';
  const b = add(ball(.52, 3), w, 0, .52, 0, body); b.scale.set(.9, .92, 1.050); add(ball(.44, 3), w, 0, 1.180, .18, body); add(ball(.19, 2), w, 0, .5, -.6, body);
  [-1, 1].forEach(s => { const e = group(s * .19, 1.500, .08, body); const l = add(ball(.17, 2), w, 0, .42, 0, e); l.scale.set(.75, 2.800, .5); const i = add(ball(.1, 2), pk, 0, .42, .06, e, false); i.scale.set(.7, 3, .4); e.rotation.z = -s * .16; ears.push(e); add(ball(.055, 2), '#0f3d45', s * .17, 1.250, .57, body, false); add(ball(.07, 2), pk, s * .28, 1.120, .5, body, false).scale.z = .4; add(ball(.17, 2), w, s * .24, .12, .28, body).scale.set(.8, .6, 1.400); });
  add(ball(.04, 1), pk, 0, 1.170, .62, body, false); const sc = add(new THREE.TorusGeometry(.33, .1, 6, 14), '#d93a26', 0, .87, .06, body); sc.rotation.x = Math.PI / 2 - .15; const tail = add(box(.18, .5, .07), '#d93a26', .2, .66, -.38, body); tail.rotation.x = .5;
}
const lampP = new THREE.PointLight('#ffd0b0', 6, 9); bun.add(lampP); lampP.position.set(0, 2.200, 1);

/* ---------- input ---------- */
const keys = new Set(), look = { yaw: 0, pitch: .12, dist: 9 }; let stick = [0, 0], drag = null, moved = 0;
const setTouch = v => { document.body.classList.toggle('touch', v); helpText(); }; setTouch(matchMedia('(pointer:coarse)').matches);
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (openEl && openEl.id !== 'letter') shut(); return; } if (!playing || busy || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest && e.target.closest('#tools') && (e.key === 'Enter' || e.key === ' ')) return;
  const k = e.key.toLowerCase(); if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (e.repeat) return; keys.add(k); if (k === ' ') hop(); if (k === 'e' || k === 'enter') { e.preventDefault(); use(); } if (k === 'j') book();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
const fingers = new Map(); let pinch = 0;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(true); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { pinch = spread(); moved = 99; } try { canvas.setPointerCapture(e.pointerId); } catch (x) {} if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; });
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY;
  if (fingers.size === 2) { const d = spread(); look.dist = clamp(look.dist * pinch / Math.max(d, 1), 5, 16); pinch = d; if (drag && fingers.has(drag.id)) Object.assign(drag, fingers.get(drag.id)); return; }
  if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, q = e.pointerType === 'touch' ? 1.35 : 1; drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); look.yaw -= dx * .0055 * q; look.pitch = clamp(look.pitch + dy * .004 * q, -.42, 1.1);
});
const drop = e => { fingers.delete(e.pointerId); if (!drag || drag.id !== e.pointerId) return; if (e.type === 'pointerup' && moved < 12 && performance.now() - drag.t < 400) tap(e.clientX, e.clientY); drag = null; };
canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
const onScreen = (x, y, z) => { const v = V(x, y, z).project(cam); return v.z > 1 ? [-999, -999] : [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
/* tap a neighbouring stone to hop there, or tap the thing in front of you to use it */
let auto = null;
function tap(x, y) {
  if (!playing || busy) return; let best = null, bd = 60;
  for (const s of stones) { const p = s.g.position, dx = Math.abs(p.x - P.p.x), dz = Math.abs(p.z - P.p.z); if (Math.min(dx, dz) > 1.4 || Math.max(dx, dz) > 4.6 || Math.max(dx, dz) < 1.2) continue; const [a, b] = onScreen(p.x, 2.65, p.z), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = p; } }
  if (best) { auto = { x: best.x, z: best.z, t: 0 }; return; }
  if (target) { const [a, b] = onScreen(target.p.x, target.p.y + .6, target.p.z); if (Math.hypot(a - x, b - y) < 85) use(); }
}
canvas.addEventListener('wheel', e => { e.preventDefault(); look.dist = clamp(look.dist + e.deltaY * .008, 5, 16); }, { passive: false });
{ /* the pad appears under whichever spot the thumb lands on */
  const zone = $('zone'), s = $('stick'); let id = null, cx = 0, cy = 0, t0 = 0, ox = 0, oy = 0; // a quick tap here still counts as a tap on the world
  const mv = e => { if (e.pointerId !== id) return; let x = (e.clientX - cx) / 46, y = (e.clientY - cy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = l < .14 ? [0, 0] : [x, y]; $('nub').style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  const end = e => { if (e && e.pointerId !== id) return; id = null; stick = [0, 0]; $('nub').style.transform = s.style.transform = ''; };
  zone.onpointerdown = e => { if (id !== null) return; id = e.pointerId; t0 = performance.now(); ox = e.clientX; oy = e.clientY; try { zone.setPointerCapture(id); } catch (x) {} const r = s.getBoundingClientRect(); cx = Math.max(e.clientX, 66); cy = Math.min(e.clientY, innerHeight - 66); s.style.transform = `translate(${cx - r.left - r.width / 2}px,${cy - r.top - r.height / 2}px)`; mv(e); };
  zone.onpointermove = mv; zone.onpointerup = e => { const quick = e.pointerId === id && performance.now() - t0 < 300 && Math.hypot(e.clientX - ox, e.clientY - oy) < 12; end(e); quick && tap(e.clientX, e.clientY); }; zone.onpointercancel = zone.onlostpointercapture = end; addEventListener('blur', () => end());
}
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.target.closest('img') || e.preventDefault());
document.addEventListener('visibilitychange', () => { if (AC && !muted) document.hidden ? AC.suspend() : AC.resume(); });
document.addEventListener('pointerup', () => { if (AC && !muted && AC.state !== 'running') AC.resume(); });
const hop = () => { if (!P.air && !busy) { P.vy = 8.800; P.air = true; tone(300, .07, .25); tone(420, .05, .2, .06); } }; $('jump').onpointerdown = e => { e.preventDefault(); hop(); };
let target = null; const use = () => { if (target && !busy) { const t = target; target = null; t.act(); } }; $('act').onclick = use;

/* ---------- each frame ---------- */
const WALLS = [[0, 0, 4.200, 16], [HILL[0] - 2, HILL[1] - 2, 3.500, 20], [mx - 11, mz - 5, 2.700, 17], [CAKE.x, CAKE.z, 3.300, 6.500]];
const aimV = V(0, 1, 0); let T0 = -1; const camT = V(0, 4, 40), camP = V(6, 9, 62), tmp = V(0, 0, 0), want = V(0, 0, 0); let gallop = 0, told = false, view = [0, 0], k = S.solved.length / 5, shown = '', cue = 0;
const MORSE = (() => { const T = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' }; let s = ''; for (const c of (M.morse || '').toUpperCase()) s += c === ' ' ? '0000' : (T[c] || '').split('').map(d => d === '.' ? '1' : '111').join('0') + '000'; return s + '00000000'; })();
function update(dt) {
  time.value += dt; const T = time.value;
  /* rabbit */
  let ix = 0, iz = 0; if (playing && !busy) { ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + stick[0]; iz = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0) + stick[1]; }
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; } const cy = Math.cos(look.yaw), sy = Math.sin(look.yaw);  let pace = 8 * (1 + gallop * .95), wx = (ix * cy + iz * sy) * pace, wz = (iz * cy - ix * sy) * pace; gallop = clamp(gallop + (il > .8 && away() ? dt * .4 : -dt * 2), 0, 1); const ac = 1 - Math.exp(-dt * 10);
  if (auto) { const dx = auto.x - P.p.x, dz = auto.z - P.p.z, d = Math.hypot(dx, dz); auto.t += dt; if (il > .1 || busy || sunk > 0 || d < .2 || auto.t > 2) auto = null; else { const v = Math.min(6.5, d * 6); wx = dx / d * v; wz = dz / d * v; } }
  P.v.x += (wx - P.v.x) * ac; P.v.z += (wz - P.v.z) * ac; if (sunk > 0) { sunk -= dt; P.v.set(0, 0, 0); }
  const can = (x, z) => { const h = ground(x, z); return h > .02 && h - P.p.y < 1.300; }; let nx = P.p.x + P.v.x * dt, nz = P.p.z + P.v.z * dt; if (!can(nx, P.p.z)) nx = P.p.x; if (!can(nx, nz)) nz = P.p.z;
  for (const [sx, sz, r] of away() ? chunks.solidsAt(nx, nz) : solids) { const dx = nx - sx, dz = nz - sz, d = Math.hypot(dx, dz), m = r + .45; if (d < m && d > .001) { const ax = sx + dx / d * m, az = sz + dz / d * m; if (can(ax, az)) { nx = ax; nz = az; } else { nx = P.p.x; nz = P.p.z; } } }
  P.p.x = nx; P.p.z = nz; const gy = ground(nx, nz), sp = Math.hypot(P.v.x, P.v.z);
  if (P.air) { P.vy -= 23 * dt; P.p.y += P.vy * dt; if (P.p.y <= gy && P.vy < 0) { P.p.y = gy; P.air = false; P.squash = .35; } } else if (gy < P.p.y - .9) { P.air = true; P.vy = 0; } else P.p.y += (gy - P.p.y) * (1 - Math.exp(-dt * 18));
  if (!P.air && Math.hypot(nx - RING[0], nz - RING[1]) < 1.100 && playing) { P.vy = 25; P.air = true; good(); burst(nx, gy + .5, nz, '#ffb3ae', 40, 6); setTimeout(() => secret('ring'), 1100); }
  if (sp > .6) { const f = Math.atan2(P.v.x, P.v.z), d = ((f - P.face + Math.PI * 3) % TAU) - Math.PI; P.face += d * (1 - Math.exp(-dt * 12)); P.hop += dt * (5 + sp * .75); } else P.hop += (Math.round(P.hop / Math.PI) * Math.PI - P.hop) * Math.min(1, dt * 10);
  P.squash *= Math.exp(-dt * 9); const hh = P.air ? 0 : Math.abs(Math.sin(P.hop)) * Math.min(1, sp / 5); bun.position.set(P.p.x, P.p.y + hh * .5, P.p.z); bun.rotation.y = P.face; const st = hh * .12 - P.squash + (sp < .5 ? Math.sin(T * 2.500) * .015 : 0) + (P.air ? .1 : 0); body.scale.set(1 - st * .5, 1 + st, 1 - st * .5); body.rotation.x = P.air ? clamp(-P.vy * .025, -.3, .4) : hh * .12; ears.forEach((e, i) => e.rotation.x = -hh * .5 - sp * .04 + (P.air ? P.vy * .045 : 0) + Math.sin(T * 1.700 + i * 2) * .05);
  if (playing) pondStep(); { const a = playing ? P.p : V(0, 3, 34); chunks.update(a.x, a.z); carpet(a); }
  if (away() !== told) { told = !told; if (told) toast('The road never ends out here. Keep running to gallop. The ? button takes you back to the island.', 6500); }
  /* what is in reach */
  let best = null, bd = 99; if (playing && !busy) for (const t of things) { if (!t.on()) continue; const d = Math.hypot(t.p.x - P.p.x, t.p.z - P.p.z); if (d < t.r + .6 && d - t.r * .3 < bd && Math.abs(t.p.y - P.p.y) < 6) { bd = d - t.r * .3; best = t; } } target = best; const lb = best ? best.label : ''; if (lb !== shown) { shown = lb; $('act').hidden = !lb; if (lb) $('act').lastElementChild.textContent = lb; }
  /* snail */
  const goal = stopAt[Math.min(5, S.solved.length)]; snailT = Math.min(goal, snailT + dt * .12); { const i = Math.min(TRAIL.length - 2, snailT | 0), f = snailT - i, a = TRAIL[i], b = TRAIL[i + 1], x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f); snail.position.set(x, ground(x, z), z); const mv = snailT < goal; snail.scale.z = 1 + (mv ? Math.sin(T * 4) * .08 : Math.sin(T * 1.500) * .02); const f2 = mv ? Math.atan2(b[0] - a[0], b[1] - a[1]) : Math.atan2(P.p.x - x, P.p.z - z), d = ((f2 - snail.rotation.y + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; snail.rotation.y += d * Math.min(1, dt * 2); snailThing.p.copy(snail.position); }
  /* sky and light follow the moon */
  const kt = S.solved.length / 5; k += clamp(kt - k, -dt * .16, dt * .16); phase.value = .1 + .9 * k; day += clamp((finale || show ? 0 : daylight()) - day, -dt * .4, dt * .4); skyU.night.value = lerp(k, -.35, day); /* -.35 puts the stars out */ ['top', 'mid', 'hor'].forEach((n, i) => skyU[n].value.copy(pal[0][i]).lerp(pal[1][i], k).lerp(pal[2][i], day)); { /* the sun swings from high in the southwest to low in the northwest, then under */
    const e = lerp(lerp(3.2, -4.5, k), 38, day) / 360 * TAU, a = lerp(-.5, -2.32, sm(0, 1, day)); aimV.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); air.aim(aimV, lerp(lerp(2.6, .8, k), 1.25, day), k * (1 - day) * .85); if (T0 < 0) { air.all(T); T0 = T; } else air.tick(T); skyU.uPal.value = lerp(lerp(.64, .94, k), .22, day); air.haze(Math.atan2(camT.x - camP.x, camP.z - camT.z), scene.fog.color); } halo.material.opacity = (.12 + k * .4) * (1 - day * .8); sunHalo.material.opacity = lerp(.45, .5, day) * sm(-.03, .05, air.S.y); sunDisc.material.opacity = sm(-.02, .03, air.S.y); sunDisc.material.color.set('#ffb27a').lerp(_c.set('#fff6d8'), day); sunHalo.visible = sunDisc.visible = air.S.y > -.02; hemi.intensity = lerp(lerp(1.700, 1.250, k), 1.600, day); hemi.color.set('#ffe3dc').lerp(_c.set('#bfe0e6'), k).lerp(_c.set('#eef7ff'), day); sun.intensity = lerp(lerp(2.400, 1.700, k), 2.800, day); sun.color.set('#ffd0a8').lerp(_c.set('#ffe9d8'), k).lerp(_c.set('#fff3d9'), day);
  /* world bits */
  const mm = clock[1] + (has('clock') ? T / 60 : 0), hm = -mm / 60 * TAU, hr = -(clock[0] + mm / 60) / 12 * TAU; [['m', hm], ['h', hr]].forEach(([n, a]) => { const h = hands[n], d = ((a - h.rotation.z) % TAU + TAU * 1.5) % TAU - Math.PI; h.rotation.z += d * Math.min(1, dt * 7); });
  bells.forEach((b, i) => { b.ring *= Math.exp(-dt * 2.600); b.m.emissiveIntensity = .15 + b.ring * 1.300; b.cup.scale.setScalar(1 + b.ring * .3); b.cup.rotation.z = Math.sin(T * 1.300 + i) * .07 + Math.sin(T * 16) * b.ring * .2; });
  mirrors.forEach(m => { const w = -m.k * Math.PI / 4, d = ((w - m.a) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2; m.a += d * Math.min(1, dt * 9); m.g.rotation.y = m.a; }); crystal.rotation.y = T; crystal.position.y = 5.400 + Math.sin(T * 1.500) * .15; crystal.material.emissiveIntensity = beamHit ? 1.200 : .2; if (has('mirrors') && MORSE.length > 9) { const on = MORSE[(T / .28 | 0) % MORSE.length] === '1'; lamp.material.color.set(on ? '#fff0c0' : '#6b5a58'); lamp.halo.material.opacity = on ? .95 : .05; }
  stones.forEach(s => { s.dip = Math.max(0, s.dip - dt * .7); s.g.position.y = 2.150 - Math.sin(Math.min(1, s.dip * 1.500) * Math.PI / 2) * .9 + Math.sin(T * 1.200 + s.r + s.c * 2) * .02; });
  envs.forEach((g, i) => { if (g && g.visible) { g.rotation.y = Math.sin(T + i) * .7; g.position.y = ground(NOTES[i][0], NOTES[i][1]) + .7 + Math.sin(T * 1.800 + i) * .12; g.halo.material.opacity = .35 + Math.sin(T * 3 + i) * .2; } });
  for (const id in pillars) { pillars[id].visible = !has(id); pillars[id].material.blending = day > .5 ? THREE.NormalBlending : THREE.AdditiveBlending; pillars[id].material.opacity = .14 + day * .4 + Math.sin(T * 1.500) * .04; } cat.b.scale.y = .65 + Math.sin(T * 1.400) * .03;
  if (S.solved.length >= 5) bridgeT += dt; bridge.visible = bridgeT > 3; bridge.children.forEach(b => { const q = clamp((bridgeT - 3) * 9 - b.i, 0, 1); b.scale.set(q || .001, 1, 1); b.position.y = 2 - (1 - q) * 2 + Math.sin(T * 1.200 + b.i * .5) * .03; });
  if (shard) { shard.t += dt / 3.200; const t = shard.t; if (t >= 1) { scene.remove(shard.g); shard = null; } else { tmp.copy(cam.position).addScaledVector(MOON, 220); shard.g.position.lerpVectors(shard.from, tmp, t * t * t); shard.g.position.y += Math.sin(t * Math.PI) * 9; shard.g.scale.setScalar(3 + t * t * 26); } }
  if (!S.secrets.includes('flowers') && playing && !busy && Math.hypot(P.p.x - HILL[0] - 4, P.p.z - HILL[1]) < 8) { cam.getWorldDirection(tmp); want.set(MEAD[0], 3.600, MEAD[1]).sub(cam.position).normalize(); cue = tmp.dot(want) > .93 ? cue + dt : 0; if (cue > 1.200) secret('flowers'); }
  /* cake and finale */
  if (blowing) { blown += dt * flames.length / 2.200; if (blown >= flames.length && !finale) party(); } let lit = 0; flames.forEach((f, i) => { const on = i >= Math.floor(blown); f.visible = f.halo.visible = on; if (on) { lit++; f.scale.set(1, 1 + Math.sin(T * 13 + i * 2) * .18, 1); f.rotation.x = blowing ? -.8 : 0; } }); cakeLight.intensity = 40 * lit / flames.length;
  if (finale) { const was = finale; finale += dt; lanterns.visible = true; if (finale > 1.200 && was <= 1.200) skyWords(); if (finale < 26 && (finale / .55 | 0) !== (was / .55 | 0) && finale > .8) { burst((Math.random() - .5) * 110, 22 + Math.random() * 50, -160 - Math.random() * 50, ['#ffd9a0', '#f58fa3', '#ff6a50', '#9fe6da'][Math.random() * 4 | 0], calm ? 25 : 80, 24); tone(90, .12, .5, .1, 'triangle'); } }
  if (show) { const was = show.t; show.t += dt; if (show.t < show.end - 2 && (show.t / .5 | 0) !== (was / .5 | 0)) { burst(show.x + (Math.random() - .5) * 90, focus && focus.p ? focus.p.y + 15 + Math.random() * 38 : 30 + Math.random() * 30, show.z - 96 - Math.random() * 45, ['#ffd9a0', '#f58fa3', '#ff6a50', '#9fe6da'][Math.random() * 4 | 0], calm ? 25 : 80, 20); tone(90, .1, .5, .1, 'triangle'); } if (show.t > show.end && !busy) { show = null; if (wish) { scene.remove(wish.m); wish.m.geometry.dispose(); wish = null; } } }
  if (NY) { countdown(); hang.forEach((h, i) => h.rotation.z = Math.sin(T * 1.4 + i) * .14); if (rise) { rise.t += dt; rise.g.position.y += dt * (1 + rise.t * .35); rise.g.position.x += Math.sin(T * .8) * dt * .5; if (rise.t > 16) { scene.remove(rise.g); rise = null; } } }
  if (wish) { wish.t += dt; const e = 1 - Math.exp(-dt * 2.600); for (let i = 0; i < wish.n * 3; i++) wish.a[i] += (wish.to[i] - wish.a[i]) * e; wish.m.geometry.attributes.position.needsUpdate = true; wish.m.material.opacity = clamp(40 - wish.t, .55, 1) * (.92 + Math.sin(T * 5) * .08); }
  if (lanterns.visible) { LP.forEach((l, i) => { l[1] += l[3] * dt * 1.500; if (l[1] > 70) l[1] = -2; _m.makeTranslation(l[0] + Math.sin(T * .3 + i) * 2, l[1], l[2]); lanterns.setMatrixAt(i, _m); }); lanterns.instanceMatrix.needsUpdate = true; }
  for (let i = 0; i < PN; i++) if (pl[i] > 0) { pl[i] -= dt * (finale || show ? .7 : 1); const j = i * 3, f = Math.exp(-dt * 1.400); pv[j] *= f; pv[j + 1] = pv[j + 1] * f - dt * 4; pv[j + 2] *= f; pp[j] += pv[j] * dt; pp[j + 1] += pv[j + 1] * dt; pp[j + 2] += pv[j + 2] * dt; const q = Math.exp(-dt * .9); pc[j] *= q; pc[j + 1] *= q; pc[j + 2] *= q; if (pl[i] <= 0) pp[j + 1] = -999; } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true; far.visible = (finale > 0 && finale < 30) || !!show; near.visible = !far.visible;
  for (let i = 0; i < PET; i++) { const j = i * 3; petP[j] += dt * (.8 + Math.sin(T + i) * .7); petP[j + 1] -= dt * (.7 + i % 5 * .12); petP[j + 2] += Math.cos(T * .8 + i) * dt * .5; for (let q = 0; q < 3; q++) { const o = petP[j + q] - (q === 1 ? P.p.y + 8 : P.p.getComponent(q)), h = q === 1 ? 9 : 22; if (o > h) petP[j + q] -= h * 2; else if (o < -h) petP[j + q] += h * 2; } } petG.attributes.position.needsUpdate = true;
  /* camera */
  let e = 1 - Math.exp(-dt * 7);
  if (!playing) { const a = calm ? 0 : Math.sin(T * .12) * .16; const w = cam.aspect > 1; want.set((w ? -8 : -3) + Math.sin(a) * 12, 6.200, 60); tmp.set(w ? 2 : 4, w ? 8.500 : 5, 0); e = 1; }
  else if (focus && focus.p) { want.copy(focus.p); tmp.copy(focus.t); if (cam.aspect < .8 && !finale && !show) want.sub(tmp).multiplyScalar(1.350).add(tmp); e = 1 - Math.exp(-dt * 2.800); }
  else { tmp.set(P.p.x, P.p.y + 1.900, P.p.z); if (focus && focus.snail) tmp.lerp(snail.position, .5); const cp = Math.cos(look.pitch), d = look.dist; want.set(tmp.x + Math.sin(look.yaw) * cp * d, tmp.y + Math.sin(look.pitch) * d + .4, tmp.z + Math.cos(look.yaw) * cp * d); for (let f = .15; f <= 1; f += .05) { const x = lerp(tmp.x, want.x, f), y = lerp(tmp.y, want.y, f), z = lerp(tmp.z, want.z, f); if (WALLS.some(([a, b, c, h]) => y < h && Math.hypot(x - a, z - b) < c)) { want.set(lerp(tmp.x, want.x, f - .05), lerp(tmp.y, want.y, f - .05), lerp(tmp.z, want.z, f - .05)); break; } }
    want.y = Math.max(want.y, ground(want.x, want.z) + .7, .7); if (document.body.classList.contains('touch') && !drag && !auto && !inPond(P.p.x, P.p.z, 3) && sp > 3) { const back = Math.atan2(-P.v.x, -P.v.z), q = ((back - look.yaw + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; if (Math.abs(q) < 2.300) look.yaw += q * dt * .7; } }
  seeU.d.value = playing ? cam.position.distanceTo(P.p) : 0; R.getDrawingBufferSize(seeU.res.value); camP.lerp(want, e); camT.lerp(tmp, playing ? Math.min(1, e * 1.400) : 1); cam.position.copy(camP); cam.lookAt(camT); { const on = !$('talk').hidden, short = innerHeight < 520; view[0] += ((on && short ? .24 : 0) - view[0]) * Math.min(1, dt * 5); view[1] += ((on && !short && cam.aspect < .8 ? .1 : 0) - view[1]) * Math.min(1, dt * 5); if (view[0] + view[1] > .002) cam.setViewOffset(innerWidth, innerHeight, view[0] * innerWidth, view[1] * innerHeight, innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset(); }
  $('dial').setAttribute('transform', `rotate(${(-Math.atan2(camT.x - camP.x, camP.z - camT.z) * 360 / TAU).toFixed(1)})`); // north is -z
  sky.position.copy(cam.position); moon.position.copy(cam.position).addScaledVector(MOON, 840); moon.lookAt(cam.position); halo.position.copy(cam.position).addScaledVector(MOON, 860); sunHalo.position.copy(cam.position).addScaledVector(air.S, 860); sunDisc.position.copy(sunHalo.position);
  const fx = playing ? P.p.x : 0, fz = playing ? P.p.z : 34; sun.target.position.set(fx, 3, fz); sun.position.set(fx - 26, 48, fz + 30);
}
let last = 0, slow = 0, fr = 0, tick = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; update(clamp(raw, .001, .05)); if (LOW) { R.shadowMap.autoUpdate = false; if (++tick % 2) R.shadowMap.needsUpdate = true; } R.render(scene, cam);
  if (raw < .5 && ++fr > 60) { slow = raw > .03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 50) { slow = 0; if (ratio > .8) { ratio = Math.max(.75, ratio * .75); size(); } else if (R.shadowMap.enabled) { R.shadowMap.enabled = false; sun.castShadow = false; } } }
}
function start() { audio(); playing = true; $('title').hidden = true; $('hud').hidden = false; hud(); canvas.focus({ preventScroll: true }); if (!S.solved.length && !S.notes.length) setTimeout(() => toast(document.body.classList.contains('touch') ? 'Left thumb moves, right thumb looks. Say hello to the snail.' : 'W A S D to move, drag to look, Space to hop. Say hello to the snail.', 7000), 900); }
trail(); hud(); $('go').disabled = false; $('go').textContent = S.solved.length || S.notes.length ? 'Carry on' : 'Hop in'; $('fresh').hidden = !(S.solved.length || S.notes.length); $('go').onclick = start;
requestAnimationFrame(t => { last = t; frame(t); });
window.ISLAND = { set yearIn(ms) { yearOff = 0; yearOff = yearLeft() - ms; wasLeft = null; }, get board() { return board && board.said; }, celebrate, R, scene, skyU, chunks, away, land, air, cam, set hour(h) { clockFix = h; day = daylight(); }, ground, solids, NOTES, things, P, S, look, update, keys, solve, use, mirrors, trail, get target() { return target; }, info: () => R.info.render, ratio: () => ratio };
}
