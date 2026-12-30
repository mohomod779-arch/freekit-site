// The desert around the camp: baked Milky Way sky, stars, moon, meteors, dunes, ripples, grass, stones, drifting sand, mud fort.
// Milky Way structure (domain warp, ridged dust, extinction, bulge) adapted from the MIT three.js skill pack by Scott Sun
// (threejs-raymarched-space-effects / celestial-spheres.js). Dune profile follows its terrain skill: long windward side, sharp crest, steep slip face.
const HASH = `float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p,int o){float a=.5,s=0.,t=0.;for(int i=0;i<6;i++){if(i>=o)break;s+=a*vn(p);t+=a;p*=2.03;a*=.5;}return s/t;}
float rid(vec3 p,int o){float a=.5,s=0.,t=0.;for(int i=0;i<6;i++){if(i>=o)break;float n=1.-abs(2.*vn(p)-1.);s+=a*n*n;t+=a;p=p*2.11+7.3;a*=.55;}return s/t;}
vec3 wp(vec3 p,float k,float s){return p+k*vec3(fbm(p+s,2),fbm(p+s+19.7,2),fbm(p+s+41.3,2));}`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---------- dunes (Blender axes): used for the mesh and for walking, so feet never sink ----------
export const LAND = { rock: [6, -16], taxi: [15.5, -17.5], well: [-19.2, -15.6], tree: [4.6, -30.4], fort: [33, -31] };
const flat = [[...LAND.taxi, 5, 11], [...LAND.well, 4, 9], [...LAND.tree, 2.5, 7], [...LAND.fort, 9, 17], [-8.2, -21, 1.5, 5]];
const ridge = p => { p -= Math.floor(p); return p < .72 ? (p / .72) ** 1.5 : 1 - ss(0, 1, (p - .72) / .28); };
export function dune(x, y) {
  const r = Math.hypot(x, y); if (r < 14) return 0;
  const u = x * .86 + y * .51, v = -x * .51 + y * .86, amp = (s) => .55 + .45 * Math.sin(v * .037 * s + 1.7 * Math.sin(u * .021 * s));
  let h = 2.3 * ss(15, 30, r) * (1 - .55 * ss(90, 200, r)) * ridge(u / 27 + .32 * Math.sin(v * .071) + .13 * Math.sin(v * .19 + 1)) * amp(1);
  h += 15 * ss(75, 210, r) * ridge(u / 118 + .30 * Math.sin(v * .017 + 2) + .1 * Math.sin(v * .043)) * amp(.35);
  for (const [a, b, i, o] of flat) h *= ss(i, o, Math.hypot(x - a, y - b)); return h;
}

// GLSL used by the sand material: wind ripples as a real normal, so both the moon and the lantern draw them
export const RIPPLE = `vec3 ripN(vec3 p,vec3 n,float d,float g){vec2 W=vec2(.86,-.51);float w=(g-.5)*7.,k=smoothstep(17.,2.5,d)*smoothstep(4.2,7.5,length(p.xz));float a=dot(p.xz,W);
float c=cos(a*46.+w+sin(dot(p.xz,vec2(.51,.86))*2.3)*1.3)*.34+cos(a*19.+w*.6)*.12;n.xz-=W*c*k;return normalize(n);}`;

export function world({ THREE, R, scene, U, w, ground, moonDir, bush, small }) {
  const V3 = THREE.Vector3, at = (x, y, h = 0) => w(x, y, ground(x, y) + h); let seed = 41; const r = () => (seed = Math.imul(seed, 1664525) + 1013904223 | 0, (seed >>> 0) / 4294967296), gs = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
  const core = w(-.10, .80, .59).normalize(), pole = core.clone().cross(w(.74, .22, .63)).normalize();

  // ---------- sky: painted once on the GPU into a dome texture, then one lookup per pixel ----------
  const SW = small ? 2048 : 4096, SH = SW / 4, rt = new THREE.WebGLRenderTarget(SW, SH, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  const bm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { pole: { value: pole }, core: { value: core }, md: { value: moonDir } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform vec3 pole,core,md;${HASH}
void main(){float a=(u.x-.5)*6.2831853,e=u.y*u.y*1.5707963;vec3 D=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));
float sb=dot(D,pole),cd=dot(D,core),lon=.40+.60*smoothstep(-.6,.95,cd),H=.165,disc=exp(-.5*sb*sb/(H*H)),dpl=exp(-.5*sb*sb/(.105*.105)),bulge=pow(max(cd,0.),5.)*exp(-.5*sb*sb/(.13*.13));
vec3 qd=wp(D*2.6+4.,.55,3.1);float fil=rid(qd*1.7,6),bulk=smoothstep(.28,.80,fbm(D*1.9+6.8,4));
float tau=2.6*dpl*lon*(.35*bulk+1.35*smoothstep(.32,.86,fil)*(.35+.65*bulk));vec3 ext=exp(-tau*vec3(1.,1.18,1.40));
vec3 qm=wp(D*3.4+3.6,.34,11.3);float cl=.42+1.05*fbm(qm*1.6,6),mil=disc*lon*cl+1.7*bulge;
vec3 c=.074*mil*mix(vec3(.62,.74,1.),vec3(1.,.80,.58),clamp(.05+1.2*bulge+.8*(cl-.7),0.,1.))*ext;
float reg=smoothstep(.46,.78,fbm(D*1.7+8.4,3));vec3 qn=wp(D*4.2-5.2,.7,23.9);float hii=reg*smoothstep(.52,.92,rid(qn*1.25,4));
c+=.050*disc*lon*(vec3(1.,.26,.34)*hii+vec3(.30,.46,1.)*.8*smoothstep(.5,.88,fbm(qn*.8+31.,4)))*sqrt(ext);
float gr=h13(floor(D*900.));c+=vec3(.8,.88,1.)*.05*disc*lon*ext*smoothstep(.80,1.,gr);
float y=max(D.y,0.),air=1./(1.+14.*y);c*=smoothstep(-.02,.26,y);
c+=mix(vec3(.0046,.0078,.0190),vec3(.0125,.0185,.0350),pow(1.-y,3.));
c+=vec3(.040,.026,.017)*pow(1.-y,16.)*(.75+.5*fbm(vec3(D.xz*2.2,1.),3));
c+=vec3(.008,.020,.013)*exp(-pow((y-.17)/.085,2.))*(.5+.9*fbm(vec3(D.x*3.,y*9.,D.z*3.),4));
float mg=max(dot(D,md),0.);c+=vec3(.55,.68,1.)*(.040*pow(mg,24.)+.09*pow(mg,300.));
float hz=fbm(vec3(D.x*4.,y*34.,D.z*4.)+9.,5);c=mix(c,vec3(.020,.024,.036),.55*smoothstep(.50,.78,hz)*smoothstep(.20,.02,y));
gl_FragColor=vec4(sqrt(clamp(c*2.6,0.,1.))+(h13(vec3(gl_FragCoord.xy,3.))-.5)/255.,1.);}` });
  const bs = new THREE.Scene(), bc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bm); bq.frustumCulled = false; bs.add(bq);
  const bakeSky = () => { const old = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false; rt.scissorTest = true; for (let i = 0; i < 16; i++) { rt.scissor.set(i * SW / 16, 0, SW / 16, SH); R.setRenderTarget(rt); R.render(bs, bc); } rt.scissorTest = false; R.setRenderTarget(old); R.autoClear = ac; }; bakeSky();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, s: { value: rt.texture } }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader: `varying vec3 v;uniform sampler2D s;uniform float moon;void main(){vec3 d=normalize(v);vec3 c=textureLod(s,vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt(max(asin(clamp(d.y,0.,1.))/1.5707963,0.))),0.).rgb;gl_FragColor=vec4(c*c/2.6*(.34+.66*moon),1.);${END}}` })); sky.renderOrder = -3; sky.frustumCulled = false; scene.add(sky);

  // ---------- stars: real brightness law (few bright, many faint), denser along the band, twinkling low down ----------
  const n = small ? 5200 : 9000, P = new Float32Array(n * 3), A = new Float32Array(n * 4), C = [[.70, .80, 1], [.86, .91, 1], [1, .96, .90], [1, .84, .62], [1, .70, .48]];
  for (let i = 0; i < n; i++) { const a = r() * 6.2832, y = .02 + .98 * r(), q = Math.sqrt(1 - y * y), v = new V3(q * Math.cos(a), y, q * Math.sin(a)); if (i > n * .42) { v.addScaledVector(pole, -v.dot(pole) + gs() * .15).normalize(); if (v.y < .02) v.y = .04 - v.y; }
    P.set([v.x * 650, v.y * 650, v.z * 650], i * 3); const flux = Math.min(9, .085 * Math.max(.002, r()) ** -.6667), c = C[Math.min(4, r() * r() * 6 | 0)], e = .25 + .75 * ss(.0, .28, v.y); A.set([c[0], c[1], c[2], flux * e], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 4)); const px = { value: 1 }; scene.userData.px.push(px);
  const st = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, px }, vertexShader: 'attribute vec4 a;uniform float t,px;varying vec4 c;varying float z;void main(){c=a;float lo=1.-smoothstep(0.,300.,position.y);c.a*=1.+(.12+.45*lo)*sin(t*(2.+fract(position.x)*5.)+position.z);z=clamp(1.5+1.5*sqrt(a.a),1.6,7.5);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_PointSize=px*z;}', fragmentShader: 'varying vec4 c;varying float z;uniform float moon;void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*z*z*.55)+.10*exp(-r*r*5.)*step(3.,z);gl_FragColor=vec4(c.rgb*c.a*k*1.7*(.45+.55*moon)*smoothstep(1.,.8,r),1.);}' })); st.frustumCulled = false; st.renderOrder = -2; scene.add(st);

  // ---------- crescent moon exactly where the baked moonlight comes from ----------
  const mo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=position.xy*2.;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;}', fragmentShader: `varying vec2 u;uniform float moon;${HASH}
void main(){float r=length(u)*3.2;float e=fwidth(r)*1.2,m=smoothstep(1.+e,1.-e,r);vec2 q=u*3.2;vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));float l=smoothstep(-.02,.32,dot(n,normalize(vec3(.72,-.52,-.18))));float f=fbm(n*3.1+2.,5),cr=rid(n*7.+3.,3);vec3 c=vec3(1.,.95,.86)*(.55+.6*f-.22*cr)*(l*2.6+.018);
float h=exp(-max(r-1.,0.)*3.2)*.012+exp(-max(r-1.,0.)*1.1)*.05;h*=smoothstep(3.2,1.6,r)*(1.-.95*m);float la=m*clamp(l*2.5,0.,1.);gl_FragColor=vec4((c*la+vec3(.72,.82,1.)*h)*(.35+.65*moon),0.);${END}gl_FragColor.a=la;}` })); mo.scale.setScalar(650 * .05 * 3.2); mo.renderOrder = -1; mo.frustumCulled = false; scene.add(mo);

  // ---------- shooting stars ----------
  const mt = { value: 9 }, me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: mt }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float h=1.-abs(u.y-.5)*2.;float a=pow(u.x,3.)*h*h*smoothstep(0.,.15,k)*smoothstep(1.,.55,k);gl_FragColor=vec4(vec3(.8,.92,1.)*a*2.2,1.);}' })); me.visible = false; me.frustumCulled = false; me.renderOrder = -1; scene.add(me);
  let next = 5, m0 = new V3(), m1 = new V3();

  // ---------- dry grass ----------
  const free = (x, y) => Math.hypot(x, y) > 7.5 && !(Math.abs(x) < 7 && y > -1 && y < 9);
  { const B = 13, pos = [], tip = [], idx = []; for (let b = 0; b < B; b++) { const a = r() * 6.28, l = .22 + .30 * r(), o = .02 + .10 * r(), W = .007 + .004 * r(), bx = Math.cos(a) * o, bz = Math.sin(a) * o, k = .25 + .5 * r(), sx = -Math.sin(a) * W, sz = Math.cos(a) * W; const i = pos.length / 3; for (let s = 0; s < 3; s++) { const q = s / 2.6, X = bx + Math.cos(a) * k * l * q * q, Z = bz + Math.sin(a) * k * l * q * q, Y = l * q * (1 - .18 * q); pos.push(X - sx * (1 - q), Y, Z - sz * (1 - q), X + sx * (1 - q), Y, Z + sz * (1 - q)); tip.push(q, q); } pos.push(bx + Math.cos(a) * k * l, l * .82, bz + Math.sin(a) * k * l); tip.push(1); idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4, i + 3, i + 5, i + 4, i + 4, i + 5, i + 6); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('q', new THREE.Float32BufferAttribute(tip, 1)); G.setIndex(idx); const N = small ? 700 : 1300, gm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute float q;varying float Q;varying vec3 p;varying float s;uniform float t;void main(){Q=q;vec4 v=instanceMatrix*vec4(position,1.);s=fract(instanceMatrix[3].x*7.13);float g=sin(t*1.6+v.x*.35+v.z*.2)+.5*sin(t*4.3+v.x*1.7);v.xz+=vec2(.86,-.51)*g*.05*q*q;p=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}',
      fragmentShader: `varying float Q,s;varying vec3 p;uniform float fire,li,ai,moon,fd;uniform vec3 lp,ap,hz;void main(){vec3 a=mix(vec3(.20,.13,.06),vec3(.62,.48,.25),Q)*(.65+.6*s);vec3 A=p-lp,B=p-ap;float d=distance(p,cameraPosition);vec3 o=a*(vec3(1.,.42,.125)*fire*2.6/(dot(p,p)+1.)+vec3(.5,.66,1.)*(.05+.13*Q)*moon+vec3(1.,.56,.22)*.75*(li/(dot(A,A)+.5)+ai/(dot(B,B)+1.)));o=mix(o,hz*moon,(1.-exp(-d/fd))*.94);gl_FragColor=vec4(o,1.);${END}}` });
    const M = new THREE.InstancedMesh(G, gm, N), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(); let i = 0; while (i < N) { const a = r() * 6.2832, R0 = 8 + 50 * Math.sqrt(r()), cx = R0 * Math.cos(a), cy = R0 * Math.sin(a), k = 2 + r() * 7 | 0; for (let j = 0; j < k && i < N; j++) { const x = cx + gs() * .8, y = cy + gs() * .8; if (!free(x, y)) continue; const s = .7 + 1.1 * r(); m.compose(at(x, y, -.015), q.setFromEuler(e.set(0, r() * 6.28, 0)), new V3(s, s * (.7 + .6 * r()), s)); M.setMatrixAt(i++, m); } } M.frustumCulled = false; scene.add(M); }

  // ---------- stones: faceted, half buried, in gravel patches ----------
  { const mat = new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: .96, flatShading: true, envMap: scene.environment, envMapIntensity: .10 }), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
    for (let v = 0; v < 3; v++) { const G = new THREE.IcosahedronGeometry(1, 1), p = G.attributes.position, a = new V3(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const k = .82 + .3 * Math.sin(a.x * 3.1 + v * 2) * Math.cos(a.y * 2.7 + v) + .14 * Math.sin(a.z * 5 + v * 4); p.setXYZ(i, a.x * k * 1.25, Math.max(-.5, a.y * k * .62), a.z * k); } G.computeVertexNormals(); const N = small ? 160 : 300, M = new THREE.InstancedMesh(G, mat, N), c = new THREE.Color(); let i = 0; while (i < N) { const a0 = r() * 6.2832, R0 = 7.8 + 50 * r() ** .7, cx = R0 * Math.cos(a0), cy = R0 * Math.sin(a0), k = 3 + r() * 9 | 0; for (let j = 0; j < k && i < N; j++) { const x = cx + gs() * 1.1, y = cy + gs() * 1.1; if (!free(x, y)) continue; const s = .025 + .11 * r() ** 3 + (r() < .03 ? .22 : 0); m.compose(at(x, y, -s * .12), q.setFromEuler(e.set((r() - .5) * .5, r() * 6.28, (r() - .5) * .5)), new V3(s, s * (.7 + .5 * r()), s)); M.setMatrixAt(i, m); M.setColorAt(i++, c.setRGB(.75 + .5 * r(), .72 + .45 * r(), .68 + .4 * r())); } } M.frustumCulled = false; scene.add(M); } }

  // ---------- more shrubs further out ----------
  if (bush) { const N = small ? 24 : 46, M = new THREE.InstancedMesh(bush.g, bush.m, N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < N;) { const a = r() * 6.2832, R0 = 13 + 44 * Math.sqrt(r()), x = R0 * Math.cos(a), y = R0 * Math.sin(a); if (!free(x, y)) continue; const s = 1.1 + 2.2 * r(); m.compose(at(x, y, -.02), q.setFromEuler(e.set(0, r() * 6.28, 0)), new V3(s, s * (.8 + .4 * r()), s)); M.setMatrixAt(i++, m); } M.frustumCulled = false; scene.add(M); }

  // ---------- sand creeping along the ground with the wind ----------
  const N = small ? 26 : 46, dg = new THREE.InstancedBufferGeometry(), dp = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); dg.index = dp.index; dg.attributes.position = dp.attributes.position; dg.attributes.uv = dp.attributes.uv; const D = new Float32Array(N * 4); for (let i = 0; i < N; i++) D.set([r() * 60, r() * 60, 3 + 6 * r(), r() * 9], i * 4); dg.setAttribute('d', new THREE.InstancedBufferAttribute(D, 4)); const dY = { value: 0 }, wnd = { value: .6 };
  const dr = new THREE.Mesh(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, gy: dY, wnd }, vertexShader: 'attribute vec4 d;uniform float t,gy;varying vec2 u;varying float s,far;varying vec3 p;void main(){u=uv;s=d.w;vec2 W=vec2(.86,-.51),q=d.xy+W*t*(2.2+fract(d.w)*1.6);vec2 o=mod(q-cameraPosition.xz,60.)-30.;vec2 l=position.x*W*d.z+position.z*vec2(.51,.86)*1.1;p=vec3(cameraPosition.x+o.x+l.x,gy+.05+.05*fract(d.w*3.),cameraPosition.z+o.y+l.y);far=length(o);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec2 u;varying float s,far;varying vec3 p;uniform float t,moon,li,fire,wnd;uniform vec3 lp;uniform mediump sampler3D nz;void main(){float n=texture(nz,vec3(u.x*.09-t*.02,u.y*.24+s,s*.3+t*.01)).r;vec3 A=p-lp;float a=smoothstep(.46,.72,n)*u.x*(1.-u.x)*4.*pow(1.-abs(u.y-.5)*2.,1.2)*smoothstep(28.,14.,far)*smoothstep(5.,9.,length(p.xz))*.30*wnd;vec3 c=vec3(.50,.40,.30)*(vec3(.5,.66,1.)*.16*moon+vec3(1.,.56,.22)*li*.5/(dot(A,A)+1.)+vec3(1.,.42,.12)*fire*1.4/(dot(p,p)+4.));gl_FragColor=vec4(c,a);${END}}` })); dr.frustumCulled = false; dr.renderOrder = 4; scene.add(dr);

  // ---------- abandoned mud fort: thick eroded walls, a gate gap, a corner tower ----------
  const BL = []; {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#8a6847'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const k = r(); x.fillStyle = `rgba(${k > .5 ? '190,150,105' : '60,40,24'},${.05 + .16 * r()})`; x.fillRect(r() * 256, r() * 256, 1 + 9 * r(), 1 + 2 * r()); } for (let y = 0; y < 256; y += 21) { x.fillStyle = 'rgba(40,26,15,.22)'; x.fillRect(0, y + 2 * r(), 256, 1.6); } x.strokeStyle = 'rgba(30,18,10,.5)'; for (let i = 0; i < 9; i++) { x.beginPath(); let X = r() * 256, Y = r() * 256; x.moveTo(X, Y); for (let j = 0; j < 7; j++) x.lineTo(X += gs() * 9, Y += 5 + 9 * r()); x.stroke(); }
    const mud = new THREE.CanvasTexture(cv); mud.wrapS = mud.wrapT = THREE.RepeatWrapping; mud.colorSpace = THREE.SRGBColorSpace; mud.anisotropy = 4; const mat = new THREE.MeshStandardMaterial({ map: mud, bumpMap: mud, bumpScale: 2.2, roughness: 1, envMap: scene.environment, envMapIntensity: .10 }), [X0, Y0] = LAND.fort;
    const top = (s, k) => .5 * Math.sin(s * 1.3 + k) + .3 * Math.sin(s * 3.1 + k * 2) + .16 * Math.sin(s * 7.7 + k);
    const wall = (ax, ay, bx, by, H, drop = .5, T = .62) => { const L = Math.hypot(bx - ax, by - ay), nx = Math.max(6, L * 3 | 0), G = new THREE.BoxGeometry(L, 1, T, nx, 12, 2), p = G.attributes.position, uv = G.attributes.uv; for (let i = 0; i < p.count; i++) { const s = p.getX(i), v = p.getY(i) + .5, h = Math.max(.5, H + drop * top(s, ax + by)), y = v * h - .5, t = p.getZ(i) * (1.25 - .45 * v) + .05 * Math.sin(s * 5 + y * 4) * Math.cos(y * 6 + s); p.setXYZ(i, s, y, t); uv.setXY(i, s * .42 + .3 * p.getZ(i), y * .42); } G.computeVertexNormals(); const m = new THREE.Mesh(G, mat); m.position.copy(at(X0 + (ax + bx) / 2, Y0 + (ay + by) / 2)); m.rotation.y = Math.atan2(by - ay, bx - ax); scene.add(m); for (let s = 0; s <= L; s += .7) BL.push([X0 + ax + (bx - ax) * s / L, Y0 + ay + (by - ay) * s / L, .5]); };
    wall(-5, -5, 5, -5, 3.4); wall(5, -5, 5, 5, 3.0, .8); wall(-5, -5, -5, 5, 2.7, 1); wall(-5, 5, -1.3, 5, 3.1, .45); wall(1.3, 5, 5, 5, 2.3, .9); wall(-5, -.4, -1.6, -.4, 1.6, .7);
    const tw = new THREE.CylinderGeometry(1.35, 1.8, 5.2, 22, 14, true), p = tw.attributes.position, uv = tw.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + .03 * Math.sin(a * 5 + y * 3); p.setXYZ(i, p.getX(i) * k, y > 2.55 ? y + .5 * top(a * 2, 3) : y, p.getZ(i) * k); uv.setXY(i, uv.getX(i) * 4, y * .42); } tw.computeVertexNormals(); const tm = new THREE.Mesh(tw, mat.clone()); tm.material.side = THREE.DoubleSide; tm.position.copy(at(X0 + 5, Y0 - 5, 2.3)); scene.add(tm); BL.push([X0 + 5, Y0 - 5, 1.9]);
  }

  return { BL, bakeSky, wnd, tick(dt, t, cam) {
    mo.position.copy(cam.position).addScaledVector(moonDir, 640); mo.quaternion.copy(cam.quaternion); mo.rotation.setFromQuaternion(cam.quaternion); mo.lookAt(cam.position); dY.value = cam.position.y - 1.62;
    if (mt.value < 1) { mt.value += dt / .75; const k = Math.min(1, mt.value); me.position.copy(m0).lerp(m1, k).add(cam.position); } else if ((next -= dt) < 0) { next = 7 + 11 * Math.random(); const a = Math.random() * 6.28, y = .35 + .4 * Math.random(); m0.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)).multiplyScalar(600); m1.copy(m0).add(new V3((Math.random() - .5) * 260, -120 - 80 * Math.random(), (Math.random() - .5) * 260)); const X = m1.clone().sub(m0).normalize(), Z = m0.clone().normalize().negate(), Y = Z.clone().cross(X).normalize(); Z.crossVectors(X, Y); me.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); me.scale.set(95, 1.9, 1); mt.value = 0; me.visible = true; } if (mt.value >= 1) me.visible = false;
  } };
}
