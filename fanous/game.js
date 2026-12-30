// «أبو فانوس» v3: five nights to bring Salem back. Clear steps, sudden scares from a director, a tent door that shuts and a place to hide.
// Positions are in Blender axes (x right, y towards the tent); w() converts to three.
const WOOD = [[4.6, -7.4], [7.4, -12.2], [-6.6, -9.2], [2.2, -14.4], [10.6, -10.8], [-11.2, -12.6], [-3.2, -17.6], [12.4, -15.2]], SEAT = [.95, -2.0];

export function game({ THREE, $, scene, cam, U, me, mv, ground, w, BL, info, bulbM, P, fp, lines, nz, sit, JN, PP, LAND }) {
  const V3 = THREE.Vector3, C = (r, g, b) => new THREE.Color(r, g, b), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, dt, s) => a + (b - a) * (1 - Math.exp(-dt * s));
  const at = (x, y, h = 0) => w(x, y, ground(x, y) + h);
  const canvas = (W, H, f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---------- props ----------
  scene.fog = new THREE.FogExp2(0x04060c, .004); scene.add(cam);
  P.traverse(o => { if (!o.isMesh) return; const m = o.material; m.envMap = scene.environment; m.envMapIntensity = .10; if (m.name === 'glass' || m.name === 'window_texture') m.envMapIntensity = .3; });
  const src = k => P.getObjectByName(k), blob = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.8)'); q.addColorStop(.55, 'rgba(0,0,0,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const blobM = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shade = (x, y, sx, sy, r = 0) => { const b = new THREE.Mesh(blobG, blobM); b.position.copy(at(x, y, .035)); b.scale.set(sx, 1, sy); b.rotation.y = r; b.renderOrder = 1; scene.add(b); return b; };
  function put(k, x, y, r = 0, s = 1, o = {}) { const g = src(k).clone(); g.position.copy(at(x, y, o.h || 0)); g.rotation.set(o.rx || 0, r, o.rz || 0); g.scale.multiplyScalar(s); scene.add(g); if (o.sh) shade(x, y, o.sh[0], o.sh[1], r); if (o.r) BL.push([x, y, o.r]); g.userData.live = o.live; g.traverse(m => { if (m.isMesh && o.env) { m.material = m.material.clone(); m.material.envMapIntensity = o.env; } }); return g; }
  // camp: cooking corner, chopping corner, camel, more coffee
  put('wooden_crate_01', -4.05, -.15, 1.45, 1, { sh: [1.2, .75], r: .45 }); put('brass_pot_01', -4.02, .06, .3, .9, { h: .335, env: .5 }); put('pot_enamel_01', -4.08, -.33, 1.1, 1, { h: .335, env: .3 });
  put('wooden_bucket_01', -3.75, -1.0, .8, .8, { sh: [.55, .55], r: .2 }); put('metal_jug', -4.55, -.95, .3, 1.35, { sh: [.45, .45], r: .15 }); put('barrel_03', 4.75, 1.05, .4, 1, { sh: [1, 1], r: .35 });
  put('tree_stump_01', 3.75, -2.35, .6, .5, { r: .4 }); put('wooden_axe', 3.72, -2.33, 1.2, 1, { h: .46, rx: 2.75 }); put('folding_wooden_stool', 2.35, -2.35, .75, .85, { sh: [.75, .75], r: .28 });
  put('dallah', -.78, .42, 2.2, .2, { h: .12, env: .7, sh: [.3, .3] }); put('camel', -6.3, -1.9, -.75, 1, { h: .02, sh: [3, 1.5], r: 1.2 });
  // desert landmarks
  put('well', -19.2, -15.6, .5, .85, { r: 1.3 }); put('taxi', 15.5, -17.5, .9, .72, { h: .40, rz: .03, r: 2, sh: [2.6, 5.4] });
  put('dead_quiver_trunk', 4.6, -30.4, .4, 1.9, { r: .3, sh: [1.4, 1.4] }); put('dead_quiver_trunk', -8.2, -21, 2, 1.5, { r: .25, rz: .12, sh: [1.1, 1.1] }); put('tree_stump_01', 9.6, -13.6, 2, 1, { r: .8 });
  [[6, -16, 14], [-14, -8, 18], [15, -7, 22], [-4, -25, 16], [-22, -20, 26], [21, -22, 24], [9, -27, 12], [-13, -27, 20]].forEach(([x, y, s], i) => put(i % 2 ? 'moon_rock_03' : 'moon_rock_05', x, y, i * 1.7, s * .7, { h: -.1, r: s * .035 }).traverse(m => { if (m.isMesh) m.material.color.setRGB(.42, .27, .16); }));
  // two floor seats that close the circle around the fire: sadu weave drawn here
  const weave = canvas(1024, 256, g => { const R = '#8f1519', K = '#17110f', S = '#e6d6bb', O = '#c9782f', N = '#1f3260'; g.fillStyle = R; g.fillRect(0, 0, 1024, 256);
    const tri = (y, h, n, a, b) => { g.fillStyle = a; g.fillRect(0, y, 1024, h); g.fillStyle = b; const q = 1024 / n; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(i * q, y + h); g.lineTo((i + .5) * q, y); g.lineTo((i + 1) * q, y + h); g.fill(); } }, dia = (y, h, n, a, b, c) => { g.fillStyle = a; g.fillRect(0, y, 1024, h); const q = 1024 / n; for (let i = 0; i < n; i++) for (const [f, z] of [[b, 1], [c, .5]]) { g.fillStyle = f; g.beginPath(); g.moveTo((i + .5) * q, y + h / 2 - h / 2 * z); g.lineTo((i + .5 + z / 2) * q, y + h / 2); g.lineTo((i + .5) * q, y + h / 2 + h / 2 * z); g.lineTo((i + .5 - z / 2) * q, y + h / 2); g.fill(); } };
    tri(14, 22, 32, K, S); dia(48, 50, 16, K, O, R); tri(108, 40, 24, N, S); dia(158, 50, 16, K, S, R); tri(220, 22, 32, S, K);
    for (let y = 0; y < 256; y += 2) { g.fillStyle = `rgba(0,0,0,${.10 + .10 * Math.random()})`; g.fillRect(0, y, 1024, 1); } for (let x = 0; x < 1024; x += 3) { g.fillStyle = 'rgba(255,235,200,.05)'; g.fillRect(x, 0, 1, 256); } });
  const cloth = new THREE.MeshStandardMaterial({ map: weave, roughness: .95, envMap: scene.environment, envMapIntensity: .10 });
  function pad(W, H, D) { const g = new THREE.BoxGeometry(W, H, D, 14, 5, 8), p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal, r = Math.min(H, D) * .42, v = new V3(), q = new V3(); for (let i = 0; i < p.count; i++) { const top = Math.abs(n.getY(i)) > .5; v.fromBufferAttribute(p, i); uv.setXY(i, v.x / 1.9 + .5, top ? v.z / D * .94 + .5 : .5 + v.y / H * .22); q.set(clamp(v.x, -W / 2 + r, W / 2 - r), clamp(v.y, -H / 2 + r, H / 2 - r), clamp(v.z, -D / 2 + r, D / 2 - r)); v.sub(q); if (v.length() > r) v.setLength(r); v.add(q); v.y += .012 * Math.sin(v.x * 9) * Math.cos(v.z * 11) * (n.getY(i) > .5); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
  const seatG = pad(1.75, .17, .74), backG = pad(1.7, .34, .17), armG = pad(.34, .2, .5);
  function seat(x, y) { const g = new THREE.Group(), a = Math.atan2(-x, y); g.position.copy(at(x, y)); g.rotation.y = a; for (const [G, X, Y, Z, R] of [[seatG, 0, .085, 0, 0], [backG, 0, .30, .36, .18], [armG, -.66, .25, .02, 0]]) { const m = new THREE.Mesh(G, cloth); m.position.set(X, Y, Z); m.rotation.x = R; g.add(m); } scene.add(g); shade(x, y, 2.4, 1.35, a); }
  seat(SEAT[0], SEAT[1] - .12); seat(-1.75, -2.25);

  const tmp = new V3(), tmp2 = new V3();
  // ---------- firewood, clues, footprints ----------
  const glint = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 16; i++) q.addColorStop(i / 16, `rgba(255,255,255,${(1 - i / 16) ** 2.8})`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const spr = (c, s, o = {}) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o })); m.scale.setScalar(s); m.renderOrder = 8; return m; };
  const wood = WOOD.map(([x, y], i) => { const g = new THREE.Group(), a = put('dry_branches_medium_01', x, y, i * 2.1, .95), b = put('dry_branches_medium_01', x + .1, y - .1, i * 2.1 + 2.2, .85, { h: .1 }), s = spr(C(.55, .7, 1), .5); s.position.copy(at(x, y, .45)); g.add(a, b, s, shade(x, y, 1.8, 1.8)); scene.add(g); g.visible = false; return { x, y, g, s, got: true }; });
  const near = ([x, y], d) => { const l = Math.hypot(x, y); return [x - x / l * d, y - y / l * d]; }; // the camp side of a landmark
  const clue = (k, [x, y], o, line, col) => { const g = new THREE.Group(), s = spr(col, .5); s.position.y = .3; g.add(o, s); g.position.copy(at(x, y, .01)); g.visible = false; scene.add(g); return { k, x, y, g, s, line }; };
  const phone = new THREE.Group(); {
    const b = new THREE.Mesh(new THREE.BoxGeometry(.085, .012, .17), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .3 }));
    const pic = canvas(64, 128, g => { g.fillStyle = '#0c1526'; g.fillRect(0, 0, 64, 128); const q = g.createRadialGradient(34, 60, 1, 34, 60, 26); q.addColorStop(0, '#fff2cf'); q.addColorStop(.25, '#ffae4a'); q.addColorStop(1, '#0c152600'); g.fillStyle = q; g.fillRect(0, 0, 64, 128); });
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.075, .155).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pic, color: C(1.6, 1.6, 1.8) })); sc.position.y = .008; phone.add(b, sc); phone.position.y = .06; phone.rotation.set(.25, .6, 0);
  }
  const jacket = new THREE.Mesh(pad(.62, .09, .5), new THREE.MeshStandardMaterial({ color: 0x173a2b, roughness: .9, envMap: scene.environment, envMapIntensity: .12 })); jacket.position.y = .05; jacket.rotation.y = .5;
  const oldLamp = src('Lantern_01').clone(); oldLamp.rotation.set(0, .7, 1.35); oldLamp.position.set(.1, .09, 0);
  const CL = {
    taxi: clue('taxi', near(LAND.taxi, 2.9), phone, 'آخر صورة بموبايله: ضوا بعيد… وبيه وجه.', C(.5, .8, 1.4)),
    well: clue('well', near(LAND.well, 2.2), jacket, 'جاكيته بعده دافي. سالم قريب.', C(.5, 1, .7)),
    tree: clue('tree', near(LAND.tree, 1.5), oldLamp, 'فانوس سالم. محفور عليه: القصر الطين.', C(1.2, .7, .3)) };
  const FN = 90, foot = new THREE.InstancedMesh(new THREE.PlaneGeometry(.12, .3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), FN), fm = new THREE.Matrix4(), fe = new THREE.Euler(), fq = new THREE.Quaternion(), one = new V3(1, 1, 1); foot.count = 0; foot.frustumCulled = false; scene.add(foot); let fi = 0, last = 0;

  // ---------- Salem (photo relief, lit by the real fire or the lantern) ----------
  const SAL = [-1.55, -2.15], CAGE = [LAND.fort[0] - 3.2, LAND.fort[1] - 2.6], { salem, scared, fake } = PP;
  const lay = (o, [x, y], h = .1) => { o.position.copy(at(x, y, h)); o.visible = false; scene.add(o); }; lay(salem, SAL); lay(fake, SAL); lay(scared, CAGE, .02); shade(CAGE[0], CAGE[1], 1.6, 1.1);
  const ppl = (o, from, I) => { o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); const u = o.userData.u; u.uT.value = U.t.value; u.uM.value = U.moon.value; u.uI.value = I; o.updateMatrixWorld(); u.uF.value.copy(o.worldToLocal(tmp.copy(from))); };

  // ---------- tent door: two wool curtains on a rope; his light glows through the cloth and his body blocks it ----------
  const doorY = 1.95, DU = { op: { value: 0 }, wv: { value: weave }, sil: { value: JN.figure.userData.u.mA.value }, gx: { value: new V3(0, 0, 9) }, gl: { value: 0 }, tug: { value: 0 }, gs: { value: .74 }, gy: { value: 0 } };
  const dm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...DU }, vertexShader: `uniform float op,t,tug;uniform vec3 gx;varying vec2 q;varying vec3 p;varying float f;
void main(){float s=sign(position.z),e=(position.x+1.65)/3.3,k=mix(.13,1.,op);vec3 v=vec3(s*(3.32-(1.-e)*3.36*k),position.y,0.);q=vec2((1.-e)*3.3*s,position.y);
f=sin(e*mix(60.,30.,op)+position.y*.7);v.z=f*mix(.11,.045,op)*smoothstep(2.1,1.4,position.y)+.02*sin(t*1.1+e*5.)*op;
float g=exp(-pow(abs(v.x-gx.x)*1.5,2.)-pow(abs(position.y-1.1)*1.3,2.));v.z-=tug*g*.34*(1.+.5*sin(t*31.));vec4 w=modelMatrix*vec4(v,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec2 q;varying vec3 p;varying float f;uniform sampler2D wv,sil;uniform vec3 gx,lp;uniform float fire,moon,lamp,li,gl,gs,gy;
void main(){vec3 a=texture2D(wv,vec2(q.x*.42,q.y*.5)).rgb;float band=step(.5,fract(q.y*.72+.08));a=mix(vec3(.035,.026,.022),a*a*1.1,band*.9);a*=.72+.28*f;float inside=cameraPosition.z<p.z?1.:0.;
vec3 L=p-lp;float r2=dot(p.xz,p.xz)+1.;vec3 o=a*(vec3(1.,.42,.125)*fire*mix(2.2,.22,inside)/r2+vec3(.5,.66,1.)*.05*moon*(1.-inside)+vec3(1.,.5,.17)*lamp*.05+vec3(1.,.56,.22)*li*1.3/(dot(L,L)+.5));
if(gl>.001){float h=2.95*gs,W=h*.5;vec2 uv=vec2((p.x-gx.x)*mix(1.,-1.,inside)/W+.502,(p.y-gy)/h);float k=1./(1.+gx.z*.9),b=.010+.05*gx.z,s=0.;
for(int i=0;i<5;i++){vec2 u=uv+b*vec2(sin(float(i)*2.4),cos(float(i)*2.4));if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)s+=texture2D(sil,u).a*.2;}
vec2 m=vec2(p.x-gx.x,p.y-gy-2.54*gs);float d2=dot(m,m);vec3 G=vec3(1.,.46,.14)*gl*k*(.75/(d2*1.1+.35))*(1.-.93*s);G+=vec3(1.,.62,.25)*gl*k*1.6*exp(-d2*60.);o+=G*(.16+a*3.4)*mix(.4,1.,inside);}
gl_FragColor=vec4(o,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(3.3, 2.06, 80, 14).translate(0, 1.03, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, s); const m = new THREE.Mesh(g, dm); m.position.copy(w(0, doorY, ground(0, doorY) - .02)); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 6.7, 6).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a452c, roughness: 1 })); m.position.copy(w(0, doorY, ground(0, doorY) + 2.03)); scene.add(m); }
  // the hiding place: a pile of wool blankets in the back corner
  const HIDE = [2.25, 3.35], pile = new THREE.Group();
  for (const [X, Y, Z, W, H, D, R] of [[0, .10, 0, 1.25, .2, .8, .1], [.08, .27, .05, 1.1, .18, .7, -.12], [-.1, .42, .02, .95, .15, .62, .2]]) { const m = new THREE.Mesh(pad(W, H, D), cloth); m.position.set(X, Y, Z); m.rotation.y = R; pile.add(m); } pile.position.copy(at(...HIDE)); scene.add(pile); shade(...HIDE, 1.9, 1.3);

  // ---------- hand lantern ----------
  const hand = new THREE.Group(), lan = src('Lantern_01').clone(); lan.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.envMapIntensity = .35; m.material.fog = false; } }); lan.position.y = -.2; const flame = spr(C(3, 1.5, .5), .13), flame2 = spr(C(.5, .22, .06), .5); flame.position.y = flame2.position.y = -.09; hand.add(lan, flame, flame2); hand.visible = false; cam.add(hand);
  const LL = new THREE.PointLight(C(1, .56, .22), 0, 0, 2), AL = new THREE.PointLight(C(1, .56, .22), 0, 0, 2); scene.add(LL, AL);

  // ---------- Abu Fanous: a light, and only a shape behind it ----------
  const { figure, bust } = JN, MOUTH = 2.54, ghost = new THREE.Group(), g1 = spr(C(4, 2, .7), .34), g2 = spr(C(.9, .42, .13), 2.6), g3 = spr(C(.16, .07, .02), 9);
  g1.position.z = .12; ghost.add(figure, bust, g1, g2, g3); ghost.visible = false; scene.add(ghost); const feet = new THREE.Mesh(blobG, blobM.clone()); feet.scale.set(1.3, 1, .9); feet.renderOrder = 6; feet.visible = false; scene.add(feet);
  const A = { st: 'off', lost: 0, x: 0, y: 0, k: 0, t: 0, calm: 0, d: 99, cool: 0 };

  // ---------- sound ----------
  let AC = null, master, amb = {}, buf = {}; const S = { on: true };
  async function audio() {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); const cp = AC.createDynamicsCompressor(); master.connect(cp).connect(AC.destination); master.gain.value = S.on ? 1 : 0;
      await Promise.all(['fire', 'wind', 'drone', 'salem', 'scream', 'sting2', 'jinn', 'warn', 'breath', 'snatch', 'chase', 'tug', 'curtain', 'steps', 'pick', 'lamp', 'howl'].map(async f => { try { buf[f] = await AC.decodeAudioData(await (await fetch(f + '.mp3')).arrayBuffer()); } catch (e) { console.warn('sound', f, e); } if (['fire', 'wind', 'drone'].includes(f) && buf[f]) { const s = AC.createBufferSource(), v = AC.createGain(); s.buffer = buf[f]; s.loop = true; v.gain.value = 0; s.connect(v).connect(master); s.start(); amb[f] = v.gain; } }));
    } catch (e) { console.warn('sound', e); }
  }
  function play(f, g = 1, pos, off = 0, dur, rate = 1) { const none = { gain: { value: 0 } }; if (!AC || !buf[f]) return none; const s = AC.createBufferSource(), v = AC.createGain(); s.buffer = buf[f]; s.playbackRate.value = rate; v.gain.value = g; let o = v; if (pos) { const p = AC.createPanner(); p.panningModel = 'HRTF'; p.refDistance = 5; p.rolloffFactor = .8; p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; v.connect(p); o = p; } s.connect(v); o.connect(master); if (pos?.far) { const d = AC.createDelay(1), q = AC.createGain(); d.delayTime.value = .31; q.gain.value = .42; o.connect(d); d.connect(q).connect(d); q.connect(master); } s.start(0, off, dur); return v; }
  function step() { if (!AC || !master) return; const n = AC.sampleRate * .16 | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) { const e = i / n; a[i] = (Math.random() * 2 - 1) * Math.min(1, e * 14) * (1 - e) ** 2 * (Math.random() < .5 ? 1 : .4); } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), v = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 900 + 500 * Math.random(); f.Q.value = .6; v.gain.value = .16 + .06 * Math.random(); s.connect(f).connect(v).connect(master); s.start(); }
  function beat(v) { if (!AC || !master) return; for (const [d, g] of [[0, 1], [.17, .7]]) { const T = AC.currentTime + d, o = AC.createOscillator(), e = AC.createGain(); o.frequency.setValueAtTime(74, T); o.frequency.exponentialRampToValueAtTime(38, T + .13); e.gain.setValueAtTime(.0001, T); e.gain.exponentialRampToValueAtTime(.55 * g * (.35 + .65 * v), T + .015); e.gain.exponentialRampToValueAtTime(.0001, T + .2); o.connect(e).connect(master); o.start(T); o.stop(T + .22); } }
  $('snd').onclick = () => { S.on = !S.on; if (master) master.gain.value = S.on ? 1 : 0; $('snd').textContent = S.on ? 'سكّت الصوت' : 'شغّل الصوت'; $('snd').setAttribute('aria-pressed', S.on); };
  document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); });

  // ---------- state, clock, on-screen guide ----------
  let q = [], subT = 0;
  const G = { st: 'gate', night: 1, step: 0, steps: [], fuel: 1, lock: false, lantern: false, n: 0, carry: 0, door: 0, doorTo: 0, shake: 0, speed: 2.5, danger: 0, hidden: false, breath: 1, hold: false, A, wood, CL, cool: 10 };
  const cue = (d, f) => q.push([d, f]), T = (s, d = 4) => { $('sub').textContent = s; subT = d; }, touch = matchMedia('(pointer:coarse)').matches;
  // voice lines: file, start, length, subtitle
  const VO = {
    hi: ['salem', .08, 5.5, 'هلا خوي! النار راح تموت، جيب حطبتين من يم الصخرة وارجعلي بسرعة.'], help: ['salem', 6.1, 2.8, 'خوي! خوي! الحگني!'], hush: ['salem', 9.0, 5.3, 'خوي؟ لا تحچي، هو يمّنا. ودّيني للنار، بسرعة!'], back: ['salem', 16.5, 1.7, 'رجعنا، رجعنا يا خوي!'], lure: ['salem', .08, .62, 'هلا خوي!'],
    come: ['jinn', .1, 3.1, 'يا وليدي، تعال… تعال يمّي.'], fire: ['jinn', 3.9, 2.8, 'النار هنا يا وليدي. وين رايح؟'], saw: ['jinn', 7.65, 2.9, 'شفتك. شفتك يا وليدي.'],
    run: ['warn', 5.0, 2.2, 'طفّي ضواك واركض، اركض للنار!'], not: ['warn', .1, 4.8, 'إذا شفت ضوا بالليل لا تلحگه. هذا مو فانوس!'] };
  const say = (k, pos, g = 1) => { const [f, o, d, s] = VO[k]; T(s, d + .7); play(f, g, pos, o, d); return d; }, far = (x, y, h) => Object.assign(at(x, y, h), { far: true });
  let actKey = ''; const act = (s, f, hold) => { const b = $('act'); G.act = f; G.holdBtn = !!hold; if (actKey !== s) { actKey = s; b.textContent = s; } b.hidden = !s; };
  const press = v => { if (G.holdBtn) G.hold = v; else if (v) G.act?.(); };
  $('act').addEventListener('pointerdown', e => { e.preventDefault(); press(true); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('act').addEventListener(n, () => { G.hold = false; }); $('act').addEventListener('contextmenu', e => e.preventDefault());
  const lampBtn = () => { $('lamp').hidden = !hand.visible; $('lamp').textContent = G.lantern ? 'طفّي الفانوس' : 'شعّل الفانوس'; $('lamp').setAttribute('aria-pressed', G.lantern); };
  const toggle = () => { if (!hand.visible || G.lock || G.st === 'shock') return; G.lantern = !G.lantern; play('lamp', .7); lampBtn(); }; $('lamp').onclick = toggle;
  G.key = (c, d) => { if (d && c === 'KeyF') toggle(); if (c === 'KeyE' || c === 'Space') { if (d) press(true); else G.hold = false; } };
  const face = (x, y) => Math.atan2(-(x - me.x), y - me.y), dist = (x, y) => Math.hypot(me.x - x, me.y - y), place = (x, y, yaw) => Object.assign(me, { x, y, yaw, pitch: -.03, vx: 0, vy: 0, h: 1.6, sit: false, low: false, goalYaw: null });
  const mem = (k, v) => { try { if (v == null) return +localStorage.getItem('fanous3_' + k) || 0; localStorage.setItem('fanous3_' + k, v); } catch { return 0; } };
  G.best = mem('best'); G.saved = Math.max(1, mem('night'));
  const UP = { lamp: ['فانوس أقوى', 'تشوف أبعد بالظلمة'], legs: ['رجل أسرع', 'تركض أسرع من يلحگك'], fire: ['نار أطول', 'النار تتحمّل أكثر قبل ما تموت'], lung: ['نفس أطول', 'تكتم نفسك أكثر باللبدة'] }, lv = k => mem('up_' + k);

  // ---------- the five nights ----------
  const PLAN = n => n === 1 ? [['wood', 2], ['feed'], ['snatch'], ['hide']] : n === 2 ? [['wood', 2], ['feed'], ['clue', 'taxi'], ['hide']] : n === 3 ? [['wood', 2], ['feed'], ['clue', 'well'], ['hide']] : n === 4 ? [['wood', 2], ['feed'], ['clue', 'tree'], ['camp'], ['hide']] : n === 5 ? [['wood', 3], ['feed'], ['fort'], ['escort']] : [['wood', 3], ['feed'], ['clue', ['taxi', 'well', 'tree'][n % 3]], ['hide']];
  const PLACE = { taxi: 'السيارة المهجورة', well: 'البير', tree: 'الشجرة الميتة' };
  const LABEL = ([k, v]) => ({ wood: `لمّ الحطب ${Math.min(G.n, v)}/${v}`, feed: 'ذبّه بالنار', clue: `دوّر أثر سالم يم ${PLACE[v]}`, camp: 'ارجع للمخيم', hide: 'سدّ الخيمة والتبد', fort: 'لگي سالم بالقصر الطين', escort: 'وصّل سالم للنار' })[k];
  const shown = () => G.steps.filter(s => s[0] !== 'snatch'), cur = () => G.steps[G.step]?.[0], arg = () => G.steps[G.step]?.[1];
  const list = () => { const now = cur() === 'snatch' ? -1 : G.step; $('goal').replaceChildren(...shown().map(s => { const i = G.steps.indexOf(s), d = document.createElement('div'); let l = LABEL(s); if (s[0] === 'wood' && i < G.step) l = 'لمّ الحطب'; d.className = i < G.step ? 'ok' : i === now ? 'now' : 'nx'; d.textContent = (i < G.step ? '✓ ' : '') + l; return d; })); };
  const card = (a, b) => { const c = $('card'); c.replaceChildren(document.createTextNode(a)); if (b) { const s = document.createElement('small'); s.textContent = b; c.append(s); } c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); };
  const TITLE = n => n > 5 ? `الليلة ${n}` : `الليلة ${n} من 5`, INTRO = { 1: 'أخوك سالم وياك. الليل طويل.', 2: 'سالم انخطف. دوّر أثره.', 3: 'الأثر يودّي للبير.', 4: 'لا تصدّگ كل صوت.', 5: 'سالم بالقصر الطين. رجّعه.' };
  function reset() {
    q = []; subT = 0; $('sub').textContent = ''; $('end').classList.remove('on'); $('dark').style.transition = ''; $('dark').style.opacity = 0; $('blanket').classList.remove('on'); $('br').hidden = true;
    Object.assign(G, { st: 'play', lock: false, hidden: false, hold: false, breath: 1, door: 0, doorTo: 0, shake: 0, mute: false, danger: 0, visit: null, low: false, cool: 9, last: '', watch: null, blow: null, burst: 0, fk: 0, hush: 0 });
    Object.assign(A, { st: 'off', k: 0, s: 1 }); ghost.visible = false; DU.tug.value = 0; fake.visible = false; lampK = 1; act('');
  }
  function startNight(n) { G.night = n; G.saved = n; mem('night', n); G.best = Math.max(G.best, n); mem('best', G.best); G.steps = PLAN(n); G.step = 0; G.n = G.carry = 0; G.fuel = n === 1 ? .6 : .72; foot.count = fi = 0; resume(true); card(TITLE(n), INTRO[n]); }
  // every step is a checkpoint: losing never sends you back to the start of the night
  function resume(first) {
    reset(); hand.visible = true; G.lantern = true; lampBtn(); const s = cur(), P0 = { hide: [.4, .9], camp: [3, -14], escort: [LAND.fort[0], LAND.fort[1] + 6.4] }[s] || SEAT;
    place(...P0, 0); me.yaw = face(...(s === 'hide' ? [0, 3] : [0, 0])); if (!first) G.fuel = Math.max(.8, G.fuel); salem.visible = (G.night === 1 && G.step < 3) || G.night > 5; scared.visible = false;
    for (const k in CL) CL[k].g.visible = false; wood.forEach(o => { o.got = true; o.g.visible = false; }); enter(!first);
  }
  function next() { G.step++; play('pick', .35, null, 0, undefined, 1.5); enter(); }
  function enter(again) {
    const s = cur(), v = arg(); if (s === 'wood') G.n = G.carry = 0; list(); $('goal').classList.remove('pop'); void $('goal').offsetWidth; $('goal').classList.add('pop'); G.cool = Math.min(G.cool, 9);
    if (s === 'wood') {
      const a = G.night === 1 ? [0, 1] : G.night < 4 ? [2, 3] : [4, 5, 6, 7].sort(() => Math.random() - .5); a.slice(0, v).forEach(i => { wood[i].got = false; wood[i].g.visible = true; });
      if (G.night === 1) { me.goalYaw = face(...SAL); cue(.7, () => say('hi', salem.position, 1.6)); cue(4.6, () => { me.goalYaw = face(...WOOD[0]); }); cue(6.4, () => { me.goalYaw = null; T(touch ? 'إصبع اليسار يمشّيك. امشي ورا العلامة.' : 'امشي بـWASD ورا العلامة.', 5); }); }
    }
    if (s === 'snatch') snatch();
    if (s === 'clue') { CL[v].g.visible = true; T(G.step && !again ? `دوّر يم ${PLACE[v]}. النار هي وكتك.` : `دوّر يم ${PLACE[v]}.`, 5); }
    if (s === 'camp') { salem.visible = true; cue(5.4, () => { say('lure', at(...SAL, 1), 5); T('هذا صوت سالم… من المخيم؟', 4); }); }
    if (s === 'hide') { G.arrive = (G.night === 1 ? 26 : G.night === 4 ? 17 : 21) + Math.max(0, dist(0, 0) - 5) / 2; cue(again ? .1 : .6, () => T('هو جاي. ادخل الخيمة، سدّ الباب، والتبد!', 5)); if (G.night > 1 && !again && dist(0, 0) > 12) cue(0, () => T(CL[G.steps[G.step - 1][1]]?.line || '', 4)); if (G.night > 1 && !again && dist(0, 0) > 12) cue(4.2, () => T('هو جاي. ارجع للخيمة، سدّ الباب، والتبد!', 5)); }
    if (s === 'fort') { scared.visible = true; T('وراك القصر الطين. سالم جوّه.', 4); }
    if (s === 'escort') { scared.visible = false; G.cool = 2.5; }
  }
  G.startNight = startNight; G.goStep = i => { G.step = i; resume(); }; G.start = () => { audio(); startNight(G.saved); };

  // ---------- night 1: Salem is taken ----------
  function snatch() {
    G.lock = true; act(''); me.goalYaw = face(...SAL); cue(1.1, () => { lampK = 0; play('lamp', 1); G.lantern = false; lampBtn(); G.blow = .05; }); cue(1.7, () => { play('snatch', 1.5, at(...SAL, 1)); salem.visible = false; G.shake = .6; });
    cue(2.1, () => { say('help', far(-3, -14, 1), 4); me.goalYaw = face(-3, -22); Object.assign(A, { st: 'flee', x: -2.4, y: -7, s: 1, t: 0 }); ghost.visible = true; });
    cue(5.2, () => { A.st = 'off'; ghost.visible = false; G.blow = null; G.lock = false; me.goalYaw = null; G.lantern = true; lampBtn(); card('خطف سالم!', 'وراح يرجع عليك'); cue(1.6, next); });
  }

  // ---------- director: silence, a sudden shock, then a breather (never the same scare twice in a row) ----------
  const ahead = (d, a = 0) => [me.x - Math.sin(me.yaw + a) * d, me.y + Math.cos(me.yaw + a) * d], jolt = (g = 1) => { play(Math.random() < .5 ? 'sting2' : 'scream', 1.25 * g); G.shake = 1; navigator.vibrate?.([90, 40, 160]); };
  const calmDown = (k = 1) => { G.cool = (G.night === 1 ? 20 : Math.max(9, 19 - 1.6 * G.night)) * k * (.75 + .5 * Math.random()); }, gone = () => { A.st = 'off'; ghost.visible = false; }, show = (st, x, y) => { Object.assign(A, { x, y, st, s: 1, t: 0, calm: 0, lost: 0, pass: null }); ghost.visible = true; };
  function flash(d = 2.7, then) { const was = G.lantern; G.lantern = false; play('lamp', 1); G.hush = 1.4; G.st = 'shock'; G.last = 'flash'; const a = .55 + .5 * Math.random(); cue(a, () => { show('flash', ...ahead(d)); jolt(); }); cue(a + .7, gone); cue(a + 1.2, () => { G.st = 'play'; G.lantern = was; lampBtn(); then?.(); }); }
  function hunt(d = 15) { const [x, y] = ahead(d, Math.PI + (Math.random() - .5) * .8); show('hunt', x, y); play('chase', 1.3, at(x, y, 1)); G.chaseT = 4.6; G.told = (G.told || 0) + 1; G.told < 3 ? say('run', null, .9) : say('saw', at(x, y, 1), 3); navigator.vibrate?.(140); }
  function behind() { G.last = 'behind'; G.watch = { yaw: me.yaw, t: 0 }; G.hush = 6; play('breath', 1.5, at(...ahead(1.2, Math.PI), 1.6)); T('أكو نفس وراك…', 3); }
  function call() { G.last = 'call'; const [x, y] = ahead(24, (Math.random() - .5) * .7); show('far', x, y); say(Math.random() < .5 ? 'come' : 'fire', far(x, y, 1.6), 3.2); if (!G.warned) { G.warned = 1; cue(3.4, () => say('not', null, .8)); } }
  function director(dt, R) {
    if (G.watch) { const W = G.watch, e = Math.abs(Math.atan2(Math.sin(me.yaw - W.yaw), Math.cos(me.yaw - W.yaw))); W.t += dt; if (e > 1.7 || W.t > 5) { G.watch = null; show('flash', ...ahead(1.9)); jolt(); G.st = 'shock'; cue(.6, gone); cue(1.1, () => { G.st = 'play'; Math.random() < .5 ? hunt(12) : calmDown(); }); } return; }
    if (A.st !== 'off' || R < 11 || (G.cool -= dt) > 0) return;
    if (G.night === 1) { if (!G.last) call(); return calmDown(9); } if (cur() === 'escort') { hunt(16); return calmDown(.6); }
    const o = ['flash', 'behind', 'call', 'hunt'].filter(k => k !== G.last), k = o[Math.random() * o.length | 0]; calmDown(); ({ flash: () => flash(2.7, () => Math.random() < .65 && hunt()), behind, call, hunt: () => { G.last = 'hunt'; hunt(17); } })[k]();
  }
  G.scare = { flash, hunt, behind, call }; G.target = target; // for tests

  function moveHim(dt) {
    const dx = A.x - me.x, dy = A.y - me.y, d = A.d = Math.hypot(dx, dy) || .01, R = Math.hypot(me.x, me.y), still = Math.hypot(me.vx, me.vy) < .2; A.t = (A.t || 0) + dt;
    if (A.st === 'flee') { A.x -= 1.5 * dt; A.y -= 11 * dt; }
    if (A.st === 'far') { if (d < 13) { gone(); play('lamp', .8); cue(.9, () => G.st === 'play' && flash(2.4, () => G.night > 1 && hunt(13))); } else if (A.t > 7.5) { gone(); play('lamp', .8, at(A.x, A.y, 1)); } }
    if (A.st === 'hunt') {
      A.calm = !G.lantern && still ? A.calm + dt : Math.max(0, A.calm - 2 * dt);
      if (A.calm > 1.3) { A.pass ||= [me.x - dx / d * 26 + dy / d * 9, me.y - dy / d * 26 - dx / d * 9]; const px = A.pass[0] - A.x, py = A.pass[1] - A.y, l = Math.hypot(px, py), v = 2.6 * dt; A.x += px / l * v; A.y += py / l * v; if ((A.lost += dt) > 5.5) { gone(); T('ضيّعك. امشي بسرعة.', 3); return calmDown(); } }
      else { A.pass = null; A.lost = 0; const v = Math.min(3.5, 2.72 + .13 * G.night) * (d > 18 ? 1.7 : 1) * dt; A.x -= dx / d * v; A.y -= dy / d * v; }
      if ((G.chaseT -= dt) < 0) { G.chaseT = 4.6; play('chase', 1.3, at(A.x, A.y, 1)); }
      if (R < 6.5) { gone(); play('howl', .7); T('النار حمتك.', 2.5); calmDown(); } else if (d < (A.pass ? .8 : 1.5)) caught('hunt'); else if (A.t > 24) { gone(); calmDown(); }
    }
  }

  // ---------- the tent: shut the door, get under the blankets, hold your breath ----------
  function hideSpot() { G.hidden = true; G.lock = true; if (G.lantern) { G.lantern = false; play('lamp', .6); } hand.visible = false; lampBtn(); Object.assign(me, { x: HIDE[0] - .1, y: HIDE[1] + .05, vx: 0, vy: 0, low: true, sit: false, pitch: .27 }); me.goalYaw = face(-.3, 1); cue(1, () => { me.goalYaw = null; }); $('blanket').classList.add('on'); play('curtain', .5, null, 0, undefined, .7); act(''); T('لا تتحرك. اسمع خطواته.', 3); G.arrive = Math.min(G.arrive, 4); }
  function tent(dt) {
    let V = G.visit; if (!V) { G.arrive -= dt; if (G.arrive > 0) return; if (!G.hidden) return caught('tent'); V = G.visit = { t: 0, ph: 'walk', bad: 0 }; lampK = 0; play('steps', 1.8, at(-3.5, .8, .6)); G.cap = 7.5 + 2 * lv('lung'); show('tent', -4.6, .9); A.s = .74; }
    V.t += dt; const go = (x, y, v) => { const dx = x - A.x, dy = y - A.y, l = Math.hypot(dx, dy); if (l < .05) return true; const m = Math.min(l, v * dt); A.x += dx / l * m; A.y += dy / l * m; return false; }, ph = p => { V.ph = p; V.t = 0; V.close = false; };
    if (V.ph === 'walk') { if (go(3.0, 1.05, .95)) ph('turn'); }
    else if (V.ph === 'turn') { if (go(.6, 1.35, 1.1)) { ph(G.doorTo ? 'tug' : 'enter'); if (G.doorTo) play('tug', 1.6, at(.6, 1.5, 1.2)); } }
    else if (V.ph === 'tug') { DU.tug.value = ease(DU.tug.value, Math.sin(V.t * 2.6) > -.3 ? 1 : .1, dt, 9); G.shake = Math.max(G.shake, .12); if (V.t > 3.6) { DU.tug.value = 0; if (G.night === 1) { ph('leave'); T('راح…', 2); } else { ph('enter'); G.doorTo = 0; G.door = .1; jolt(.8); } } }
    else if (V.ph === 'enter') { if (go(.75, 2.75, 1.5) || V.t > 2.2) { ph('look'); say('saw', at(A.x, A.y, 1.4), 1.6); } }
    else if (V.ph === 'look') { V.close = V.t % 6.4 < 4.4; go(V.close ? 1.45 : -.6, V.close ? 2.95 : 2.7, V.close ? .55 : .9); if (V.t > (G.night > 2 ? 11.2 : 4.6)) ph('leave'); }
    else if (V.ph === 'leave') { if (go(-1, -6, 1.7) || V.t > 3.6) { gone(); return won(); } }
    if (V.ph === 'enter' || V.ph === 'look') {
      act('اكتم نفسك (اضغط وابقى)', null, true); G.breath = clamp(G.breath + (G.hold ? -dt / G.cap : dt / 1.6), 0, 1); V.bad = V.close && V.t > 1.1 && (!G.hold || G.breath <= 0) ? V.bad + dt : Math.max(0, V.bad - dt * .4); if (V.bad > .9) return caught('breath');
      $('br').hidden = false; $('bri').style.transform = `scaleX(${G.breath.toFixed(3)})`; if (!V.told) { V.told = 1; cue(1.2, () => T('من يقرب: اكتم نفسك. من يبتعد: تنفّس.', 5)); }
    } else { act(''); G.hold = false; $('br').hidden = true; }
  }

  // ---------- losing and winning ----------
  const WHY = { hunt: ['لحگك.', 'من يركض وراك: طفّي الفانوس وأوگف، لو اركض للنار.'], fire: ['ماتت النار.', 'النار هي وكتك. لا تتأخر بالبر.'], tent: ['دخل عليك.', 'سدّ الباب أول، وبعدها التبد تحت البطانيات.'], breath: ['سمع نفسك.', 'اكتم نفسك بس من يقرب، وتنفّس من يبتعد.'] };
  function caught(why) {
    if (G.st === 'caught') return; G.st = 'caught'; q = []; subT = 0; $('sub').textContent = ''; $('br').hidden = true; navigator.vibrate?.([60, 200, 400]); G.lock = true; G.lantern = false; G.watch = null; act(''); A.st = 'hold'; ghost.visible = false; G.mute = true; play('lamp', 1);
    const t0 = why === 'fire' ? 1.6 : .28; cue(t0, () => { $('blanket').classList.remove('on'); me.pitch = 0; me.goalYaw = null; Object.assign(A, { st: 'face', ft: 0, s: 1 }); ghost.visible = true; hand.visible = false; lampBtn(); play('scream', 1.6); play('sting2', 1.2); G.shake = 1.3; });
    cue(t0 + 1.5, () => { $('dark').style.transition = 'none'; $('dark').style.opacity = 1; gone(); }); cue(t0 + 2.4, () => { const D = G.steps.slice(0, G.step).filter(s => s[0] !== 'snatch').length; end(...WHY[why], 'كمّل من نفس المكان', () => resume(), `${TITLE(G.night)} · خلّصت ${D} من ${shown().length}`); });
  }
  const DAWN = { 1: 'سالم بيده. باچر تدوّر أثره.', 2: 'الصورة بيها البير بالخلف.', 3: 'بجيب الجاكيت ورقة: الشجرة الميتة.', 4: 'القصر الطين. هناك سالم.' }, keep = n => { mem('night', n); G.saved = n; G.best = Math.max(G.best, n); mem('best', G.best); };
  function won() { G.st = 'won'; q = []; act(''); $('br').hidden = true; const n = G.night; cue(1.2, () => { $('dark').style.transition = 'opacity 1.3s'; $('dark').style.opacity = 1; }); cue(2.7, () => { keep(n + 1); end('طلع الفجر.', DAWN[n] || 'هو يتعلّم منك كل ليلة.', `ابدي الليلة ${n + 1}`, () => startNight(n + 1), n < 5 ? `رجعة سالم: ${n} من 5` : `عدّيت ${n} ليالي`, true); }); }
  function rescued() { G.st = 'won'; q = []; act(''); gone(); salem.visible = true; G.lock = true; G.burst = 1.3; me.goalYaw = face(...SAL); cue(.6, () => say('back', salem.position, 1.8)); cue(4, () => { me.goalYaw = null; $('dark').style.transition = 'opacity 1.5s'; $('dark').style.opacity = 1; }); cue(5.8, () => { keep(6); mem('done', 1); end('رجع سالم.', 'بس من عدّيتوا الگاعدين يم النار… طلعوا ثلاثة.', 'ابدي ليالي التحدّي', () => startNight(6), 'خلّصت القصة: 5 من 5', true); }); }
  // the ad slot: when a rewarded-ad provider is approved it defines window.fanousAd(done); until then the button just continues
  function end(h, p, b, f, score, win) {
    G.st = 'end'; $('endh').textContent = h; $('endp').textContent = p; $('score').textContent = score; $('again').textContent = b; $('share').textContent = 'تحدّى صاحبك'; $('end').classList.toggle('win', !!win); $('end').classList.add('on');
    $('dots').replaceChildren(...[1, 2, 3, 4, 5].map(i => { const d = document.createElement('i'); d.className = i < (win ? G.night + 1 : G.night) ? 'ok' : i === G.night ? 'now' : ''; return d; }));
    const up = $('up'); up.replaceChildren(); let picked = false; const ks = win ? Object.keys(UP).filter(k => lv(k) < 3).sort(() => Math.random() - .5).slice(0, 2) : []; $('again').disabled = ks.length > 0;
    if (ks.length) { const t = document.createElement('p'); t.textContent = 'اختار هديتك قبل الليلة الجاية:'; up.append(t); }
    for (const k of ks) { const c = document.createElement('button'), s = document.createElement('small'); c.textContent = UP[k][0]; s.textContent = UP[k][1]; c.append(s); c.onclick = () => { if (picked) return; picked = true; mem('up_' + k, lv(k) + 1); c.classList.add('sel'); play('pick', .8); $('again').disabled = false; }; up.append(c); }
    $('again').onclick = () => { !win && window.fanousAd ? window.fanousAd(f) : f(); };
  }
  $('share').onclick = async () => { const text = mem('done') ? 'رجّعت سالم من أبو فانوس بخمس ليالي. تگدر؟' : `وصلت لليلة ${G.best || 1} ويا أبو فانوس. تگدر تعدّيني؟`, url = location.href.split(/[?#]/)[0]; try { if (navigator.share) await navigator.share({ title: 'أبو فانوس', text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); $('share').textContent = 'اننسخ، دزّه لصاحبك'; } } catch (e) { if (e.name !== 'AbortError') $('share').textContent = 'ما گدرنا ننسخ الرابط'; } };

  // ---------- marker that always says where to go and how far ----------
  const mk = $('mark'), mv3 = new V3();
  function target() {
    const s = cur(); if (G.st !== 'play' || G.hidden) return null;
    if (s === 'wood') { let b = null, m = 1e9; for (const o of wood) if (!o.got && dist(o.x, o.y) < m) { m = dist(o.x, o.y); b = o; } return b && [b.x, b.y, .8]; }
    if (s === 'feed' || s === 'escort' || s === 'camp') return [0, 0, .9]; if (s === 'clue') return [CL[arg()].x, CL[arg()].y, .6];
    if (s === 'fort') return Math.abs(me.x - LAND.fort[0]) < 5 && Math.abs(me.y - LAND.fort[1]) < 5.4 ? [...CAGE, 1] : [LAND.fort[0], LAND.fort[1] + 5, 1.4];
    if (s === 'hide') return me.y < 1.95 ? [0, 2.4, 1.2] : !G.doorTo ? [0, 2.1, 1.2] : [...HIDE, .7]; return null;
  }
  function marker() {
    const g = target(); mk.hidden = !g; if (!g) return; const d = dist(g[0], g[1]); mv3.copy(at(g[0], g[1], g[2])).applyMatrix4(cam.matrixWorldInverse); const back = mv3.z > -.1, X0 = mv3.x; mv3.applyMatrix4(cam.projectionMatrix);
    let x = back ? Math.sign(X0 || 1) * 2 : mv3.x, y = back ? 0 : mv3.y; const off = Math.abs(x) > .86; x = clamp(x, -.84, .84); y = clamp(y, -.42, .55); mk.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - y) / 2 * innerHeight).toFixed(1)}px)`;
    const s = off ? (x > 0 ? '▶' : '◀') : '▼', m = d > 3 ? `${Math.round(d)} م` : ''; if (mk.dataset.s !== s + m) { mk.dataset.s = s + m; mk.firstChild.textContent = s; mk.lastChild.textContent = m; }
  }

  // ---------- one step of play: what the big button does ----------
  function play1(s, dt, t, R) {
    if (s === 'wood') { let nr = null; for (const o of wood) { if (o.got) continue; const d = dist(o.x, o.y); o.s.material.opacity = (.6 + .35 * Math.sin(t * 2.2 + o.x)) * clamp(d / 5, .15, 1); o.s.scale.setScalar(.45 + d * .035); if (d < 2) nr = o; } return nr ? act('شيل الحطب', () => { nr.got = true; nr.g.visible = false; G.n++; G.carry++; play('pick', .9); act(''); list(); if (G.n >= arg()) next(); }) : act(''); }
    if (s === 'feed') return R < 2.7 ? act('ذبّ الحطب بالنار', () => { G.carry = 0; G.fuel = 1; G.burst = 1.25; cue(1.2, () => { G.burst = 0; }); play('pick', 1); act(''); next(); }) : act('');
    if (s === 'clue') { const c = CL[arg()], d = dist(c.x, c.y); c.s.material.opacity = (.55 + .4 * Math.sin(t * 2.4)) * clamp(d / 4, .2, 1); c.s.scale.setScalar(.4 + d * .03); return d < 1.9 ? act('شوف شنو هذا', () => { c.g.visible = false; play('pick', .8); act(''); G.cool = 3.2; G.last = 'call'; next(); if (cur() !== 'hide') T(c.line, 5); }) : act(''); }
    if (s === 'camp') { act(''); if (R < 11 && !G.fk) { G.fk = 1; say('lure', at(...SAL, 1), 2); } if (dist(...SAL) > 3.1 && R > 2.2) return; G.st = 'shock'; G.lock = true; gone(); me.goalYaw = face(...SAL); lampK = 0; G.lantern = false; play('lamp', 1); G.hush = 3; cue(.75, () => { salem.visible = false; fake.visible = true; jolt(1.2); }); return cue(2.0, () => { fake.visible = false; G.lock = false; me.goalYaw = null; G.lantern = true; lampBtn(); G.st = 'play'; next(); T('هذا مو سالم! هو جاي، للخيمة!', 3); }); }
    if (s === 'fort') return dist(...CAGE) < 2.4 ? act('خذ سالم وياك', () => { act(''); gone(); G.st = 'shock'; G.lock = true; me.goalYaw = face(...CAGE); say('hush', scared.position, 2); cue(5.4, () => { $('dark').style.transition = 'opacity .35s'; $('dark').style.opacity = 1; }); cue(6, () => { $('dark').style.opacity = 0; G.lock = false; me.goalYaw = null; G.st = 'play'; next(); T('سالم وراك. اركض للنار!', 4); }); }) : act('');
    if (s === 'escort') return R < 2.9 && rescued();
    if (s === 'hide') { if (!G.hidden) { if (me.y > 1.95 && Math.abs(me.x) < 3.2 && !G.doorTo) act('سدّ باب الخيمة', () => { G.doorTo = 1; play('curtain', 1.1); act(''); T('هسه التبد بالزاوية.', 3); }); else if (dist(...HIDE) < 1.5) act('التبد تحت البطانيات', hideSpot); else act(''); } tent(dt); }
  }

  let lampK = 1, moon = 1;
  G.tick = (dt, t) => {
    q.forEach(c => { c[0] -= dt; }); const due = q.filter(c => c[0] <= 0).sort((a, b) => a[0] - b[0]); q = q.filter(c => c[0] > 0); for (const c of due) c[1]();
    if (subT > 0 && (subT -= dt) <= 0) $('sub').textContent = '';
    const R = Math.hypot(me.x, me.y), away = clamp((R - 6) / 12, 0, 1), sp = Math.hypot(me.vx, me.vy); G.shake = Math.max(0, G.shake - dt * 1.7); G.hush = Math.max(0, G.hush - dt); G.door = ease(G.door, G.doorTo, dt, 4); DU.op.value = G.door; G.speed = (A.st === 'hunt' ? 3.25 : 2.5) * (1 + .07 * lv('legs'));
    if (me.goalYaw != null) { const e = Math.atan2(Math.sin(me.goalYaw - me.yaw), Math.cos(me.goalYaw - me.yaw)); me.yaw += e * (1 - Math.exp(-dt * 3)); }
    if (G.st === 'play') play1(cur(), dt, t, R); if (G.st === 'play' && !G.lock) director(dt, R);
    const s = cur();
    if (G.st === 'play') { moveHim(dt); if (!['hide', 'snatch'].includes(s) && !(s === 'feed' && G.night === 1)) G.fuel = Math.max(G.night === 1 ? .3 : 0, G.fuel - dt / ((s === 'fort' || s === 'escort' ? 120 : 105) * (1 + .2 * lv('fire')))); if (G.fuel < .28 && !G.low && G.night > 1) { G.low = true; T('النار راح تموت! استعجل.', 4); } if (G.fuel > .5) G.low = false; if (G.st === 'play' && G.fuel <= 0) caught('fire'); }
    marker();
    // steps
    if (me.step - last > .78) { last = me.step; if (R > 1.2) step(); if (s === 'escort' && G.st === 'play') setTimeout(step, 190); if (Math.max(Math.abs(me.x), Math.abs(me.y)) > 3.4) { const k = fi % 2 ? .1 : -.1, x = me.x + Math.cos(me.yaw) * k, y = me.y + Math.sin(me.yaw) * k; fm.compose(at(x, y, .02), fq.setFromEuler(fe.set(0, Math.atan2(-me.vx, me.vy), 0)), one); foot.setMatrixAt(fi % FN, fm); foot.instanceMatrix.needsUpdate = true; fi++; foot.count = Math.min(FN, Math.max(foot.count, fi)); } }
    // lantern (it flickers when he is close)
    const ph = cam.aspect < 1; hand.scale.setScalar(ph ? .68 : .85); hand.position.set(ph ? .17 : .36, (ph ? -.20 : -.15) + .008 * Math.sin(me.step * 8.5), -.55); hand.rotation.z = .05 * Math.sin(t * 1.3) + .03 * Math.sin(me.step * 4.2) * Math.min(1, sp);
    const close = A.st === 'hunt' ? clamp((14 - A.d) / 12, 0, 1) : 0, fl = 1 + .08 * Math.sin(t * 11) * Math.sin(t * 6.3) - close * .45 * Math.max(0, Math.sin(t * 23) * Math.sin(t * 9)), on = G.lantern && hand.visible ? 1 : 0; G.lk = ease(G.lk || 0, on, dt, on ? 9 : 30); const li = G.lk * fl * 2.1 * (1 + .28 * lv('lamp')); U.li.value = li; cam.updateMatrixWorld(); U.lp.value.copy(tmp.set(hand.position.x, hand.position.y + .12, -.75).applyMatrix4(cam.matrixWorld)); LL.position.copy(U.lp.value); LL.intensity = li * 3; flame.material.opacity = G.lk; flame2.material.opacity = G.lk * .8;
    // people
    const fireP = tmp2.set(0, info.PZ + .5, 0); if (salem.visible) { ppl(salem, fireP, U.fire.value * 1.5); salem.userData.u.uL.value = .15; } if (fake.visible) { ppl(fake, fireP, U.fire.value * .5); fake.userData.u.uG.value = 1.6; } if (scared.visible) { ppl(scared, U.lp.value, li * 2.6); scared.userData.u.uL.value = .25; }
    // him
    if (A.st !== 'off') {
      const d = A.d = Math.hypot(A.x - me.x, A.y - me.y), S = A.s || 1, nr = A.st === 'flash' || A.st === 'face', bow = A.st === 'face' ? 0 : A.st === 'flash' ? .95 : A.st === 'hunt' ? clamp((7 - d) / 5, 0, 1) * .8 : A.st === 'tent' && A.y > 1.9 ? .35 : 0, shut = A.st === 'tent' && A.y < 1.95 && G.door > .5 && me.y > 2;
      ghost.scale.setScalar(S); ghost.position.copy(at(A.x, A.y, MOUTH * S)); ghost.position.y += (cam.position.y + .1 - ghost.position.y) * bow * .85 + (A.st === 'hunt' ? .10 * Math.abs(Math.sin(t * 9)) : 0); ghost.rotation.set(0, Math.atan2(cam.position.x - ghost.position.x, cam.position.z - ghost.position.z), A.st === 'hunt' ? .09 * Math.sin(t * 9) : A.st === 'flash' ? .07 * Math.sin(t * 38) : 0); figure.rotation.x = bow * .24;
      ghost.visible = A.st !== 'hold' && !shut; figure.visible = A.st !== 'face'; bust.visible = !figure.visible; g1.visible = g2.visible = g3.visible = figure.visible; feet.visible = figure.visible && ghost.visible; feet.position.copy(at(A.x, A.y, .03)); feet.material.opacity = clamp((20 - d) / 8, 0, 1);
      if (bust.visible) { A.ft += dt; const n = 1 - Math.exp(-A.ft * 3.2), z = .95 - .40 * n, o = clamp((A.ft - .06) / .2, 0, 1); ghost.position.set(cam.position.x - Math.sin(me.yaw) * z, cam.position.y - .16, cam.position.z - Math.cos(me.yaw) * z); ghost.rotation.set(0, me.yaw, .03 * Math.sin(t * 41)); bust.userData.u.uM.value = o * o * (3 - 2 * o); }
      const f = 1 + .18 * Math.sin(t * 7.3) * Math.sin(t * 3.1); g1.material.opacity = f * (nr ? 0 : clamp((d - 8) / 10, .05, 1)); g2.material.opacity = f * (nr ? .35 : 1) * clamp((d - 1.5) / 12, .1, 1); g3.material.opacity = f * clamp((d - 3) / 12, 0, 1); g1.scale.setScalar(.3 + d * .012);
      for (const o of [figure, bust]) { const u = o.userData.u; u.uT.value = t * (A.st === 'hunt' ? 4 : 1); u.uL.value = f; } figure.userData.u.uL.value = A.st === 'flash' ? 1.5 : f * (.42 + clamp((d - 6) / 45, 0, .5)); figure.userData.u.uA.value = A.st === 'tent' ? 1 : clamp((28 - d) / 8, 0, 1); bust.userData.u.uA.value = 1; bust.userData.u.uL.value = .35 + 2.1 * bust.userData.u.uM.value * (1 + .12 * Math.sin(t * 23));
      const o = shut ? 0 : bust.visible ? .06 + .94 * bust.userData.u.uM.value : 1; U.ap.value.copy(ghost.position); U.ai.value = o * f * (A.st === 'tent' ? 1.6 : 2.6); AL.position.copy(ghost.position); AL.intensity = o * f * 8;
      DU.gx.value.set(A.x, 0, Math.abs(A.y - doorY)); DU.gy.value = ground(A.x, A.y); DU.gs.value = S; DU.gl.value = A.y < doorY && !nr ? f * clamp((9 - Math.abs(A.y - doorY)) / 6, 0, 1) : 0;
    } else { U.ai.value = AL.intensity = DU.gl.value = 0; ghost.visible = feet.visible = false; }
    const V = G.visit, live = G.st === 'play' || G.st === 'shock', dn = live ? Math.max(A.st === 'hunt' ? .35 + .65 * close : A.st === 'flash' ? 1 : 0, V ? (V.close ? .95 : .5) : 0, s === 'hide' && !G.hidden ? .3 : 0, G.watch ? .5 : 0, G.night > 1 ? clamp((.22 - G.fuel) * 3, 0, .6) : 0) : 0; G.danger = ease(G.danger, dn, dt, 3); $('vig').style.opacity = (G.danger * (.68 + .2 * Math.sin(t * 5))).toFixed(2); if (G.danger > .12 && (G.hb = (G.hb || 0) - dt) <= 0) { G.hb = 1.05 - .55 * G.danger; beat(G.danger); }
    $('fire').hidden = !live; $('firei').style.transform = `scaleX(${G.fuel.toFixed(3)})`; $('fire').classList.toggle('low', G.fuel < .28 && G.night > 1); const eta = s === 'hide' && !G.hidden && G.st === 'play' ? Math.ceil(G.arrive) : 0; if (G.eta !== eta) { G.eta = eta; $('eta').textContent = eta ? `يوصل بعد ${eta}` : ''; }
    // night, fog, camp
    moon = ease(moon, G.st === 'caught' ? .1 : 1 - .42 * away, dt, 1.6); U.moon.value = moon; U.fd.value = 260 - 170 * away; scene.fog.density = .004 + .010 * away; U.lamp.value = ease(U.lamp.value, lampK, dt, 12); bulbM.color.setRGB(9 * U.lamp.value + .02, 4.6 * U.lamp.value + .01, 1.5 * U.lamp.value + .01); G.flame = ease(G.flame ?? 1, G.blow ?? (G.burst || (V ? Math.min(.4, G.fuel) : G.fuel)), dt, 5);
    // ears
    if (AC && AC.listener) { const L = AC.listener, p = cam.position, y = me.yaw; if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = -Math.sin(y); L.forwardY.value = 0; L.forwardZ.value = -Math.cos(y); L.upY.value = 1; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(-Math.sin(y), 0, -Math.cos(y), 0, 1, 0); } }
    const m = G.mute || G.st === 'end' ? 0 : 1, hush = G.hush > 0 ? .04 : 1; if (amb.fire) amb.fire.value = m * Math.min(.85, 1.4 * G.flame / (.6 + R ** 1.35)); if (amb.wind) amb.wind.value = ease(amb.wind.value, m * (.3 + .35 * away) * hush * (G.hidden ? .3 : 1), dt, hush < 1 ? 9 : 1.5); if (amb.drone) amb.drone.value = ease(amb.drone.value, m * hush * Math.max(.05 * away, .5 * G.danger), dt, 3);
  };
  return G;
}
