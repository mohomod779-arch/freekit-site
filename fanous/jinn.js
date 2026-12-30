// Abu Fanous in the game: the same old man as in the film shots, as depth-displaced relief meshes lit by the light in his own mouth.
// figure = whole body (far, near, rush); bust = face to face, jaw drops from closed to open. Built by tools/relief.py.
const VS = `uniform sampler2D dA,dB;uniform float uM,uZ,uS,uT;varying vec2 vUv;varying vec3 vP;
void main(){vUv=uv;float d=mix(texture2D(dA,uv).r,texture2D(dB,uv).r,uM);vec3 p=position;p.z+=d*uZ;float k=uv.y*uv.y;p.x+=uS*k*(sin(uT*.8+uv.y*1.3)+.35*sin(uT*2.1+uv.y*4.));p.z+=uS*k*.6*sin(uT*.6);vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FS = `uniform sampler2D mA,mB,dA,dB;uniform vec2 uPx,uSz;uniform vec3 uG;uniform float uM,uZ,uA,uL,uD,uF;varying vec2 vUv;varying vec3 vP;
float D(vec2 u){return mix(texture2D(dA,u).r,texture2D(dB,u).r,uM);}
void main(){vec4 c=mix(texture2D(mA,vUv),texture2D(mB,vUv),uM);float a=c.a*uA*mix(1.,smoothstep(.0,.05,vUv.y),uF)*smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x);if(c.a<.35||a<.01)discard;c.rgb+=vec3(.060,.036,.020)*(1.-smoothstep(.0,.22,dot(c.rgb,vec3(.33))))*step(1.5,uSz.y);
vec2 e=uPx*2.5;vec3 n=normalize(vec3((D(vUv-vec2(e.x,0.))-D(vUv+vec2(e.x,0.)))*uZ/(2.*e.x*uSz.x),(D(vUv-vec2(0.,e.y))-D(vUv+vec2(0.,e.y)))*uZ/(2.*e.y*uSz.y),1.));
vec3 l=uG-vP;float r=length(l);float w=max(0.,.35+.65*dot(n,l/r))/(1.+uD*r*r);
float hot=smoothstep(.16,.5,c.r-c.b)*smoothstep(.55,.1,r/uSz.y*2.2);
vec3 col=c.rgb*(vec3(.030,.040,.062)+.05*vec3(.5,.66,1.)*max(0.,n.y)+vec3(1.,.50,.19)*w*uL)+c.rgb*c.rgb*hot*uL*vec3(3.2,2.2,1.4);
gl_FragColor=vec4(col,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export async function loadJinn(THREE) {
  const L = new THREE.TextureLoader(), T = async (f, col) => { const t = await L.loadAsync(f + '.webp'); if (col) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const [fc, fd, cc, cd, oc, od] = await Promise.all([T('jinn_f', 1), T('jinn_f_d'), T('jinn_c', 1), T('jinn_c_d'), T('jinn_o', 1), T('jinn_o_d')]);
  // H = height in metres, m = mouth (u, v from the top), Z = relief depth in metres
  function relief(a, da, b, db, { H, m, Z, sway, fall, foot }) {
    const W = H * a.image.width / a.image.height, g = new THREE.PlaneGeometry(W, H, 72, Math.round(72 * H / W)).translate(W * (.5 - m[0]), H * (m[1] - .5), -Z * .7);
    const u = { mA: { value: a }, mB: { value: b }, dA: { value: da }, dB: { value: db }, uM: { value: 0 }, uZ: { value: Z }, uS: { value: sway }, uT: { value: 0 }, uA: { value: 0 }, uL: { value: 1 }, uD: { value: fall }, uF: { value: foot }, uG: { value: new THREE.Vector3(0, 0, Z * .55) }, uPx: { value: new THREE.Vector2(1 / da.image.width, 1 / da.image.height) }, uSz: { value: new THREE.Vector2(W, H) } };
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true })); o.renderOrder = 7; o.frustumCulled = false; o.userData.u = u; return o;
  }
  return { figure: relief(fc, fd, fc, fd, { H: 2.95, m: FIG, Z: .42, sway: .035, fall: 2.2, foot: 1 }), bust: relief(cc, cd, oc, od, { H: 1.0, m: BUST, Z: .34, sway: .006, fall: 7, foot: 1 }) };
}
const FIG = [.502, .139], BUST = [.498, .583]; // glow centres printed by relief.py
