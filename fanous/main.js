// «أبو فانوس»: horror game on top of the «كعدة بالبر» camp; the story and the light live in game.js. Light is baked in Blender into 3 channels per texel: R = fire, G = moon + sky, B = lamps.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VP, fit, goFull } from './view.js';
import { game } from './game.js';
import { loadJinn } from './jinn.js';
import { person } from './people.js';
import { world, dune, RIPPLE, LAND } from './world.js';
const $ = i => document.getElementById(i), touch = matchMedia('(pointer:coarse)').matches, V3 = THREE.Vector3;
if (!touch) $('turn').hidden = true, $('how').textContent = 'امشي بـWASD أو الأسهم، واسحب بالماوس حتى تتلفّت.';

// ---------- loading with real progress ----------
const FILES = ['geo.bin', 'geo.json', 'light.json', 'static_c.jpg', 'static_l.jpg', 'sq_c.jpg', 'sq_l.jpg', 'rg_c.jpg', 'rg_l.jpg', 'env.jpg', 'bush.jpg'], TOTAL = 17.3e6;
let got = 0;
const load = async f => {
  const r = await fetch(f); if (!r.ok) throw new Error(f);
  const rd = r.body.getReader(), parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; $('bar').firstChild.style.width = Math.min(97, got / TOTAL * 100) + '%'; }
  return new Blob(parts);
};
const data = {};
let PROPS;
let JN, PP;
try { const jn = loadJinn(THREE); jn.catch(() => {}); const pr = new GLTFLoader().loadAsync('props.gltf'); pr.catch(() => {}); await Promise.all(FILES.map(async f => { data[f] = await load(f); })); PROPS = await pr; JN = await jn; const pp = (f, H, neck, seed, glow) => person(THREE, f, { H, neck, seed, Z: H * .3, glow }); const [salem, scared, fake] = await Promise.all([pp('p_m3', 1.06, [.42, .70], 2.1), pp('p_s', 1.0, [.42, .72], 4.4), pp('p_jinn', 1.42, [.5, .62], 1.2, [.5, .74])]); PP = { salem, scared, fake }; } catch (e) { $('go').textContent = 'ما اكتمل التحميل، حدّث الصفحة'; throw e; }
const [GEO, LT, bin] = [JSON.parse(await data['geo.json'].text()), JSON.parse(await data['light.json'].text()), await data['geo.bin'].arrayBuffer()];
const info = GEO.info, w = (x, y, z) => new V3(x, z, -y);          // Blender -> three axes

// ---------- renderer, film tone (AgX + contrast) ----------
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\(\s*vec3 color\s*\)\s*\{\s*return color;\s*\}/,
  'vec3 CustomToneMapping(vec3 color){color=AgXToneMapping(color);float l=dot(color,vec3(.2126,.7152,.0722));color=mix(vec3(l),color,1.08);return pow(max(color,0.)*1.12,vec3(1.22));}');
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.CustomToneMapping; R.toneMappingExposure = 1.75;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .05, 900); cam.rotation.order = 'YXZ';
const maxT = R.capabilities.maxTextureSize, small = touch && (navigator.deviceMemory || 4) <= 4;
async function tex(f, srgb, cap = 4096) {
  let im = await createImageBitmap(data[f], { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const m = Math.min(cap, maxT); if (im.width > m) im = await createImageBitmap(im, { resizeWidth: m, resizeHeight: Math.round(im.height * m / im.width), resizeQuality: 'high' });
  const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
const T = {}; for (const [k, f, s, c] of [['sc', 'static_c.jpg', 1, small ? 2048 : 4096], ['sl', 'static_l.jpg', 0], ['qc', 'sq_c.jpg', 1], ['ql', 'sq_l.jpg', 0, small ? 2048 : 4096], ['rc', 'rg_c.jpg', 1], ['rl', 'rg_l.jpg', 0], ['bush', 'bush.jpg', 1]]) T[k] = await tex(f, s, c);
T.bush.wrapS = T.bush.wrapT = THREE.RepeatWrapping;

// 3D noise shared by flame, embers, steam and sand grain
const NZ = (() => { const n = 32, a = new Uint8Array(n ** 3 * 4); let s = 7; for (let i = 0; i < a.length; i++) { s = Math.imul(s, 1664525) + 1013904223 | 0; a[i] = s >>> 24; }
  const t = new THREE.Data3DTexture(a, n, n, n); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const U = { t: { value: 0 }, fire: { value: 1 }, nz: { value: NZ }, pz: { value: info.PZ }, lp: { value: new V3() }, li: { value: 0 }, ap: { value: new V3(0, -99, 0) }, ai: { value: 0 }, moon: { value: 1 }, lamp: { value: 1 }, fd: { value: 260 }, camp: { value: 1 }, hz: { value: new THREE.Color(.030, .030, .040) }, md: { value: w(-.80, -.24, .34).normalize() } };

// ---------- geometry ----------
function geom(k) {
  const m = GEO.geo[k], g = new THREE.BufferGeometry(), p = new Uint16Array(bin, m.pos, m.n * 4), P = new Float32Array(m.n * 3);
  for (let i = 0; i < m.n; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = m.lo[c] + p[i * 4 + c] / 65535 * (m.hi[c] - m.lo[c]);
  if (k === 'ring') for (let i = 0; i < m.n; i++) P[i * 3 + 1] += dune(P[i * 3], -P[i * 3 + 2]);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  if ('uv' in m) g.setAttribute('uv', m.uvf ? new THREE.BufferAttribute(new Float32Array(bin, m.uv, m.n * 2), 2) : new THREE.BufferAttribute(new Uint16Array(bin, m.uv, m.n * 2), 2, true));
  if ('nor' in m) g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, m.nor, m.n * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(m.i16 ? new Uint16Array(bin, m.idx, m.ni) : new Uint32Array(bin, m.idx, m.ni), 1)); if (k === 'ring' || k === 'sand') { g.computeVertexNormals(); const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) for (let i = 0; i < N.count * 3; i++) N.array[i] *= -1; } return g;
}
const TINT = 'const vec3 FC=vec3(1.,.42,.125),MC=vec3(.50,.66,1.),LC=vec3(1.,.50,.17);', END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function baked(col, light, M, o = {}) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: o.def || {}, uniforms: { ...U, c: { value: col }, l: { value: light }, m: { value: new V3(...M) } },
    vertexShader: 'varying vec2 u;varying vec3 p,vn;varying float d;void main(){u=uv;vn=vec3(0.,1.,0.);\n#ifdef SAND\nvn=normal;\n#endif\nvec4 q=modelMatrix*vec4(position,1.);p=q.xyz;q=viewMatrix*q;d=-q.z;gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec2 u;varying vec3 p,vn;varying float d;uniform sampler2D c,l;uniform vec3 m;uniform float t,fire,pz,li,ai,moon,lamp,fd;uniform vec3 lp,ap,hz,md;uniform mediump sampler3D nz;${TINT}
${RIPPLE}
float pl(vec3 q,vec3 n,float s){vec3 L=q-p;float e=dot(L,L);return (.3+.7*max(dot(n,L)/sqrt(e),0.))/(e+s);}
void main(){
#ifdef RING
if(max(abs(p.x),abs(p.z))<12.9)discard;
#endif
vec3 a=texture2D(c,u).rgb,s=texture2D(l,u).rgb;s=s*s*m;
#ifdef SAND
float g=texture(nz,p*vec3(5.,5.,5.)).r-.5,g2=texture(nz,p*1.9).g-.5;a*=1.+(g*.55+g2*.35)*smoothstep(7.,.5,d);float g3=texture(nz,p*.045).b;a*=mix(vec3(.80,.74,.68),vec3(1.16,1.10,1.02),smoothstep(.32,.68,g3));
#endif
float wob=1.+.16*(texture(nz,vec3(p.xz*.05,t*.09)).b-.5);
vec3 N=normalize(cross(dFdx(p),dFdy(p)));if(dot(N,cameraPosition-p)<0.)N=-N;
float ml=1.;
#ifdef SAND
N=ripN(p,normalize(vn),d,texture(nz,p*.11).g);ml=clamp(.30+.70*max(dot(N,md),0.)/md.y,.25,2.4);float gl=texture(nz,p*vec3(9.7,9.7,9.7)).a;ml+=smoothstep(.93,1.,gl)*3.*smoothstep(9.,2.,d);
#endif
vec3 o=a*(FC*s.r*fire*wob+MC*s.g*moon*ml+LC*s.b*lamp+vec3(1.,.56,.22)*(li*pl(lp,N,.5)+ai*pl(ap,N,1.)));
#ifndef SAND
float r=length(p-vec3(0.,pz+.07,0.));if(r<.26){float e=texture(nz,p*.8+vec3(0.,0.,t*.011)).r;o+=vec3(1.,.085,.004)*3.2*smoothstep(.24,.07,r)*smoothstep(.45,.72,e);}
#endif
o=mix(o,hz*(.34+.66*moon),(1.-exp(-d/fd))*.94);
gl_FragColor=vec4(o,1.);${END}}` });
}
const add = (g, m) => { const o = new THREE.Mesh(g, m); scene.add(o); return o; };
add(geom('static'), baked(T.sc, T.sl, LT.STATIC)); add(geom('sand'), baked(T.qc, T.ql, LT.SQ, { def: { SAND: 1 } })); add(geom('ring'), baked(T.rc, T.rl, LT.RG, { def: { SAND: 1, RING: 1 } })).frustumCulled = false;

scene.userData.px = [];

// ---------- coffee set: live metal, glass and porcelain lit by a captured panorama ----------
{
  const im = await createImageBitmap(data['env.jpg']), cv = new OffscreenCanvas(im.width, im.height), cx = cv.getContext('2d'); cx.drawImage(im, 0, 0);
  const s = cx.getImageData(0, 0, im.width, im.height).data, W = im.width, H = im.height, F = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (y * W + x) * 4, b = (y * W + (x + W / 4) % W) * 4; for (let c = 0; c < 3; c++) F[a + c] = (s[b + c] / 255) ** 2 * 16; F[a + 3] = 1; }
  const et = new THREE.DataTexture(F, W, H, THREE.RGBAFormat, THREE.FloatType); et.mapping = THREE.EquirectangularReflectionMapping; et.needsUpdate = true;
  scene.environment = new THREE.PMREMGenerator(R).fromEquirectangular(et).texture;
  const S = (color, roughness, metalness, x = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(...color), roughness, metalness, side: THREE.DoubleSide, ...x });
  const M = { brass: S([.80, .49, .16], .27, 1), brass_old: S([.60, .36, .12], .36, 1), coffee: S([.20, .11, .025], .08, 0), porcelain: S([.82, .79, .72], .18, 0), goldrim: S([.95, .62, .2], .2, 1), glass: S([1, .97, .92], .04, 0, { transparent: true, opacity: .16, depthWrite: false }), soot: S([.022, .02, .019], .5, .6), tea: S([.40, .05, .008], .05, 0, { transparent: true, opacity: .88 }) };
  const fp = new THREE.PointLight(new THREE.Color(1, .42, .125), 4.2, 0, 2), mn = new THREE.DirectionalLight(new THREE.Color(.5, .66, 1), .5); fp.position.copy(w(0, 0, info.PZ + .45)); mn.position.copy(w(-.80, -.24, .34)); scene.add(fp, mn); scene.userData.fp = fp;
  for (const k in M) { const o = add(geom('m_' + k), M[k]); o.renderOrder = k === 'glass' ? 2 : k === 'tea' ? 1 : 0; if (k !== 'soot') o.position.y = .016; }   // lift: rug wrinkles poked through the tray
}

// ---------- shrubs ----------
{
  const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, c: { value: T.bush } }, vertexShader: 'varying vec2 u;varying vec3 p;uniform float t;void main(){u=uv;vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);float h=max(position.y,0.);q.x+=h*.05*sin(t*2.1+q.z*2.);q.z+=h*.04*sin(t*1.7+q.x*2.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec2 u;varying vec3 p;uniform sampler2D c;uniform float fire,li,ai,moon;uniform vec3 lp,ap;${TINT}void main(){vec3 a=texture2D(c,u).rgb;float d2=dot(p,p)+1.;vec3 A=p-lp,B=p-ap;gl_FragColor=vec4(a*(FC*fire*2.6/d2+MC*.10*moon+vec3(1.,.56,.22)*.6*(li/(dot(A,A)+.5)+ai/(dot(B,B)+1.))),1.);${END}}` });
  scene.userData.bm = bm; const by = {}; for (const [v, m] of info.bush) (by[v === 'a' ? 'b' : v] ||= []).push(m);
  const C = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), Ci = C.clone().invert();
  for (const v in by) { const o = new THREE.InstancedMesh(geom('bush_' + v), bm, by[v].length); by[v].forEach((m, i) => o.setMatrixAt(i, C.clone().multiply(new THREE.Matrix4().set(...m)).multiply(Ci))); o.frustumCulled = false; scene.add(o); }
}

// ---------- bulbs, cords, lantern flames ----------
const glows = [], bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.5) });
{
  const o = new THREE.InstancedMesh(new THREE.SphereGeometry(.021, 10, 8), bulbM, info.bulbs.length), m = new THREE.Matrix4(); info.bulbs.forEach((b, i) => { o.setMatrixAt(i, m.setPosition(w(...b))); glows.push([w(...b), .17, .30]); }); scene.add(o);
  for (const c of info.cords) scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(c.map(p => w(...p))).getPoints(40)), new THREE.LineBasicMaterial({ color: 0x0b0908 })));
  for (const k in info.lights) if (/^(diya|wl|l1)/.test(k)) { const p = w(...info.lights[k]); glows.push([p, .30, .55], [p, .05, 3.5]); }
  glows.push([w(0, 0, info.PZ + .4), 2.3, .20]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(glows.flatMap(([p, r, s]) => [p.x, p.y, p.z, r])), 4)); g.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(glows.map(x => x[2])), 1));
  const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'attribute vec4 a;attribute float s;uniform float t,fire,lamp,camp;varying vec2 u;varying float k;void main(){u=position.xy;k=s*(a.w>1.?fire*camp:lamp*camp+.1*sin(t*7.+a.x*9.)*sin(t*4.3+a.z*5.));vec4 q=viewMatrix*vec4(a.xyz,1.);q.xy+=u*a.w;q.z+=.04;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u;varying float k;void main(){float r=length(u);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.46,.14)*k*pow(1.-r,2.6),1.);}' })); q.frustumCulled = false; q.renderOrder = 6; scene.add(q);
}

// ---------- live fire: the film's flame formula, ray-marched on a small card ----------
const face = [], quad = (wd, h, m, p, o = 5) => { const g = new THREE.PlaneGeometry(wd, h); g.translate(0, h / 2, 0); const q = add(g, m); q.position.copy(p); q.renderOrder = o; face.push(q); return q; };
quad(1.05, 1.3, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `varying vec3 p;uniform float t,fire,pz;uniform mediump sampler3D nz;
float wid(float q){return q<.1?mix(.12,.165,q*10.):q<.3?mix(.165,.135,(q-.1)*5.):q<.62?mix(.135,.062,(q-.3)/.32):mix(.062,0.,(q-.62)/.38);}
vec3 ramp(float h){return h<.3?mix(vec3(1.,.09,.005),vec3(1.,.20,.018),h/.3):h<.62?mix(vec3(1.,.20,.018),vec3(1.,.38,.065),(h-.3)/.32):mix(vec3(1.,.38,.065),vec3(1.,.62,.22),(h-.62)/.38);}
void main(){vec3 dir=normalize(p-cameraPosition),s=vec3(0.);const int N=${touch ? 18 : 28};float L=.62,st=L/float(N),j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
for(int i=0;i<N;i++){vec3 x=p+dir*((float(i)+j)*st-L*.5);x.y-=pz+.03;float q=x.y/(.95*(.75+.25*fire));if(q<0.||q>1.)continue;
vec3 lo=texture(nz,(x*vec3(4.5,1.9,4.5)-vec3(0.,t*2.4,0.)+t*vec3(.35,0.,.22))/32.).rgb-.5;vec2 h=x.xz+lo.rg*q*.42;float r=length(h);
float hi=mix(texture(nz,(x*vec3(12.,4.6,12.)-vec3(0.,t*7.8,0.)+t*.8)/32.).b,texture(nz,(x*vec3(25.,10.,25.)-vec3(0.,t*17.,0.))/32.).g,.3);
float f=clamp(1.7*(1.-r/max(wid(q)*1.15,.004)-(hi-.40)*(1.6+q*5.5)),0.,1.),k=f*(1.08-.75*q);s+=ramp(k)*pow(k,1.5)*46.*st;}
gl_FragColor=vec4(s,1.);${END}gl_FragColor.a=clamp(max(gl_FragColor.r,gl_FragColor.g)*1.1-.04,0.,1.);gl_FragColor.rgb*=smoothstep(0.,.10,gl_FragColor.a);}` }), w(0, 0, info.PZ));
{ // sparks
  const n = 110, A = new Float32Array(n * 4), B = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A.set([1.3 + 2.1 * Math.random(), 9 * Math.random(), .7 + .8 * Math.random(), 6.28 * Math.random()], i * 4); B[i * 3] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(B, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 4)); const px = { value: 1 }; scene.userData.px.push(px);
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, px }, vertexShader: 'attribute vec4 a;uniform float t,px,pz;uniform mediump sampler3D nz;varying float k;void main(){float T=t+a.y,g=floor(T/a.x),u=mod(T,a.x),q=u/a.x,s=position.x*37.+g*.31,w=.10+.42*q;vec3 n=textureLod(nz,vec3(u*.045,s,.2),0.).rgb-.5;vec3 p=vec3(.08*cos(a.w+g)+w*n.x*1.6+.1*q*q,pz+.2+a.z*u*(1.-.18*q),.08*sin(a.w+g)+w*n.y*1.6);k=sqrt(1.-q)*smoothstep(0.,.05,q);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*7./-v.z,1.2,px*7.);}', fragmentShader: 'varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.45,.12)*2.2*k*smoothstep(1.,.2,r),1.);}' })); o.frustumCulled = false; o.renderOrder = 7; scene.add(o);
}
info.steam.forEach((s, i) => quad(i === info.steam.length - 1 ? .15 : .085, i === info.steam.length - 1 ? .42 : .2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, s: { value: i * 3.3 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,s;uniform mediump sampler3D nz;void main(){float n=texture(nz,vec3(u.x*.11+s,u.y*.10-t*.045,t*.012+s)).r*.65+texture(nz,vec3(u.x*.24,u.y*.2-t*.09+s,t*.02)).g*.35;float x=max(1.-abs(u.x-.5)/(.1+.3*u.y),0.),y=min(u.y*7.,1.)*pow(1.-u.y,1.3);gl_FragColor=vec4(.80,.62,.48,x*y*smoothstep(.42,.72,n)*.42);}' }), w(...s), 8));

// ---------- walking ----------
const hm = GEO.geo.sand, HG = new Float32Array(bin, hm.h, 181 * 181), inv = v => { let t = v / 13; for (let i = 0; i < 5; i++) t -= (13 * (.45 * t + .55 * t ** 3) - v) / (13 * (.45 + 1.65 * t * t)); return t; };
const gSand = (x, y) => { const a = Math.min(179.99, Math.max(0, (inv(x) + 1) * 90)), b = Math.min(179.99, Math.max(0, (inv(y) + 1) * 90)), i = a | 0, j = b | 0, u = a - i, v = b - j, h = (q, r) => HG[r * 181 + q]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const RH = (() => { const m = GEO.geo.ring, p = new Uint16Array(bin, m.pos, m.n * 4), u = new Uint16Array(bin, m.uv, m.n * 2), H = new Float32Array(70 * 240); for (let i = 0; i < m.n; i++) { const L = c => m.lo[c] + p[i * 4 + c] / 65535 * (m.hi[c] - m.lo[c]); H[Math.round(u[i * 2 + 1] / 65535 * 69) * 240 + Math.round(u[i * 2] / 65535 * 239)] = L(1) + dune(L(0), -L(2)); } return H; })();
const gRing = (x, y) => { const a = Math.min(68.99, Math.max(0, Math.log(Math.hypot(x, y) / 12) / Math.log(35) * 69)), b = Math.min(238.99, ((Math.atan2(-y, -x) / 6.283185307 + 1) % 1) * 239), i = a | 0, j = b | 0, u = a - i, v = b - j, h = (q, r) => RH[q * 240 + r]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const ground = (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 12.9 ? gSand(x, y) : gRing(x, y);
const BL = [[0, 0, .72], [info.tray[0], info.tray[1], .42], [-2.55, 3.45, .62], [2.75, 1.25, .5], [2.85, .45, .32], [1.02, -.62, .22], [2.5, -.7, .55], [-2.95, 1.75, .3], [.55, 1.75, .25], [-.55, 1.8, .25], ...[-3.25, -1.1, 1.1, 3.25].map(x => [x, 1.78, .16]), [-1.1, 3, .16], [1.1, 3, .16], [-2.2, .5, .3], [2.05, .8, .3], [-3.7, -1.7, .16], [3.9, -1.2, .16], [5.6, 7.6, 2.6]];
const WD = world({ THREE, R, scene, U, w, ground, moonDir: U.md.value, small: touch }); BL.push(...WD.BL);
const me = { x: .7, y: -4.7, yaw: .08, pitch: .02, h: 1.6, vx: 0, vy: 0, sit: false, step: 0 }, key = {}, mv = { x: 0, y: 0 };
function solid() {
  for (const [x, y, r] of BL) { const dx = me.x - x, dy = me.y - y, d = Math.hypot(dx, dy), q = r + .2; if (d < q) { me.x = x + dx / (d || 1) * q; me.y = y + dy / (d || 1) * q; } }
  if (G.door > .35 && Math.abs(me.x) < 3.4 && Math.abs(me.y - 1.95) < .3) me.y = me.y > 1.95 ? 2.25 : 1.65;
  if (Math.abs(me.x) < 3.9 && me.y > 1.8 && me.y < 5.6) { if (Math.abs(me.x) < 3.3) { me.x = Math.max(-3, Math.min(3, me.x)); me.y = Math.min(me.y, me.y > 4.8 ? 9 : 3.85); if (me.y > 4.8) me.y = 5.6; } else me.x = Math.sign(me.x) * 3.9; }
  const d = Math.hypot(me.x, me.y); if (d > 58) { me.x *= 58 / d; me.y *= 58 / d; }
}
addEventListener('keydown', e => { key[e.code] = 1; if (e.code === 'KeyC') sit(); if (run && !e.repeat) G.key(e.code, 1); }); addEventListener('keyup', e => { key[e.code] = 0; if (run) G.key(e.code, 0); }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
const cv = $('c'), P = new Map(), st = $('stick');
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const X = VP.x(e), Y = VP.y(e); const mode = e.pointerType !== 'mouse' && X < VP.w / 2 && ![...P.values()].some(p => p.m) ? 1 : 0; P.set(e.pointerId, { m: mode, x: X, y: Y, x0: X, y0: Y }); if (mode) { st.style.cssText = `display:block;left:${X}px;top:${Y}px`; } });
cv.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const X = VP.x(e), Y = VP.y(e); if (p.m) { let dx = X - p.x0, dy = Y - p.y0; const l = Math.hypot(dx, dy), k = l > 48 ? 48 / l : 1; dx *= k; dy *= k; mv.x = dx / 48; mv.y = -dy / 48; st.firstChild.style.transform = `translate(${dx}px,${dy}px)`; } else { const k = e.pointerType === 'mouse' ? .0032 : .0052; me.yaw -= (X - p.x) * k; me.pitch = Math.max(-1.3, Math.min(1.4, me.pitch - (Y - p.y) * k)); } p.x = X; p.y = Y; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { const p = P.get(e.pointerId); P.delete(e.pointerId); if (p?.m) { mv.x = mv.y = 0; st.style.display = 'none'; st.firstChild.style.transform = ''; } });
function sit() { if (G.lock) return; me.sit = !me.sit; $('sit').textContent = me.sit ? 'قوم' : 'اكعد'; $('sit').setAttribute('aria-pressed', me.sit); }
$('sit').onclick = sit;

// ---------- the game ----------
const G = game({ THREE, $, scene, cam, U, me, mv, ground, w, BL, info, bulbM, P: PROPS.scene, fp: scene.userData.fp, nz: NZ, sit, JN, PP, LAND, WD });

// ---------- loop with automatic resolution ----------
let low = 0, run = false, dpr = Math.min(devicePixelRatio, touch ? 1.5 : 2), last = performance.now(), acc = 0, fr = 0;
function size() { R.setPixelRatio(dpr); R.setSize(VP.w, VP.h, false); cam.aspect = VP.w / VP.h; cam.fov = cam.aspect < 1 ? 74 : 58; cam.updateProjectionMatrix(); for (const p of scene.userData.px) p.value = dpr * (VP.h > 900 ? 1.15 : 1); }
VP.on.push(size); size();
const n1 = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 2.9 + s * 2.1) * .3 + Math.sin(t * 5.3 + s * 3.7) * .2;
function frame(now) {
  if (!window.camp?.hold) requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); acc += now - last; fr++; last = now; const t = U.t.value += dt;
  if (acc > 1000) { const f = fr * 1000 / acc; if (run) { $('fps').textContent = `${Math.round(f)} fps · ${dpr.toFixed(2)}x`; low = f < 40 && acc < 2500 ? low + 1 : 0; const d = low > 1 ? Math.max(.7, dpr * .85) : f > 57 && dpr < Math.min(devicePixelRatio, 2) ? Math.min(2, devicePixelRatio, dpr + .1) : dpr; if (d !== dpr && !(d > dpr && scene.userData.cap && d > scene.userData.cap)) { if (d < dpr) scene.userData.cap = d; dpr = d; size(); } } acc = fr = 0; }
  const fl = U.fire.value = (G.flame ?? 1) * (1 + .16 * n1(t * 2.6, 1) + .09 * n1(t * 6.7, 2)); scene.environmentIntensity = 1.3 + .3 * fl; scene.userData.fp.intensity = 4.2 * fl;
  if (run && !G.lock) {
    let x = mv.x + (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0), y = mv.y + (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l > .1 && me.sit) sit();
    const s = G.speed, c = Math.cos(me.yaw), n = Math.sin(me.yaw), k = 1 - Math.exp(-dt * 9); me.vx += ((x * c - y * n) * s - me.vx) * k; me.vy += ((x * n + y * c) * s - me.vy) * k; me.x += me.vx * dt; me.y += me.vy * dt; solid(); me.step += Math.hypot(me.vx, me.vy) * dt;
  } else if (!run) me.yaw = .08 + .05 * Math.sin(t * .25); else me.vx = me.vy = 0;
  me.h += ((me.low ? .42 : me.sit ? .82 : 1.6) - me.h) * (1 - Math.exp(-dt * 5)); cam.position.copy(w(me.x, me.y, ground(me.x, me.y) + me.h + .018 * Math.sin(me.step * 8.5))); { const k = G.shake; cam.rotation.set(me.pitch + k * .05 * Math.sin(t * 61), me.yaw + k * .05 * Math.sin(t * 47 + 1), k * .06 * Math.sin(t * 53)); }
  for (const q of face) q.rotation.y = Math.atan2(cam.position.x - q.position.x, cam.position.z - q.position.z);
  if (run) G.tick(dt, t); WD.tick(dt, t, cam);
  R.render(scene, cam);
}
requestAnimationFrame(frame);
$('bar').firstChild.style.width = '100%'; $('go').disabled = false; $('go').textContent = G.saved > 1 ? `كمّل من الليلة ${G.saved}` : 'ابدي الليلة 1';
const begin = () => { VP.play = true; fit(); goFull(); $('gate').classList.add('off'); $('hud').classList.add('on'); run = true; G.start(); }; $('go').onclick = begin;
window.camp = { G, WD, ground, scene, cam, me, U, R, frame, go: () => $('go').click() };   // for tests
