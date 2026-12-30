// Seated friends for the reel «منو الخامس؟»: photo + depth relief, lit by the real fire, with a puppet neck and laughing shoulders. Reel only; the game does not load it.
const VS = `uniform sampler2D d;uniform float uZ,uT,uL,uN,uS,uX;uniform vec2 uK;varying vec2 vUv;varying vec3 vP;
void main(){vUv=uv;vec3 p=position;p.z+=texture2D(d,uv).r*uZ;float up=smoothstep(.12,.75,uv.y);
float b=sin(uT*13.+uS)*.5+sin(uT*17.3+uS*2.)*.5;p.y+=uL*.011*b*up;p.x+=up*(.010*sin(uT*.9+uS)+uL*.012*sin(uT*3.1+uS));p.z+=up*(.012*sin(uT*.7+uS*3.)+uL*.03*sin(uT*2.3+uS));
float h=smoothstep(uK.y-.035,uK.y+.035,uv.y),a=h*(.035*sin(uT*1.1+uS*1.7)+uL*.06*sin(uT*2.7+uS)+uN);vec2 c=vec2(uK.x,uK.y)*uSZ-vec2(uSZ.x*.5,0.);vec2 q=p.xy-c;p.xy=c+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));p.x+=h*uX*(.4+texture2D(d,uv).r);
vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`.replace('uniform vec2 uK;', 'uniform vec2 uK,uSZ;');
const FS = `uniform sampler2D m,d;uniform vec2 uPx,uSZ;uniform vec3 uF;uniform float uZ,uI,uM,uG,uA;uniform vec2 uGc;varying vec2 vUv;varying vec3 vP;
void main(){vec4 c=texture2D(m,vUv);float a=c.a*uA;if(a<.3)discard;vec2 e=uPx*2.5;float dx=texture2D(d,vUv-vec2(e.x,0.)).r-texture2D(d,vUv+vec2(e.x,0.)).r,dy=texture2D(d,vUv-vec2(0.,e.y)).r-texture2D(d,vUv+vec2(0.,e.y)).r;
vec3 n=normalize(vec3(dx*uZ/(2.*e.x*uSZ.x),dy*uZ/(2.*e.y*uSZ.y),1.));vec3 l=uF-vP;float r=length(l);float w=max(0.,.22+.78*dot(n,l/r))/(.55+r*r*.42);
vec3 g=vec3(uGc*uSZ-vec2(uSZ.x*.5,0.),uZ*.6)-vP;float gr=length(g);float gw=uG*max(0.,.35+.65*dot(n,g/gr))/(1.+7.*gr*gr);float hot=uG*smoothstep(.16,.5,c.r-c.b)*smoothstep(.3,.05,gr);
vec3 o=c.rgb*(vec3(.030,.042,.068)*uM+vec3(1.,.47,.17)*w*uI+vec3(1.,.5,.19)*gw)+c.rgb*c.rgb*hot*vec3(3.,2.,1.3);gl_FragColor=vec4(o*(.45+.55*smoothstep(0.,.16,vUv.y)),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export async function person(THREE, f, { H, neck, seed, Z = .5, glow = null }) {
  const L = new THREE.TextureLoader(), a = await L.loadAsync(f + '.webp'), d = await L.loadAsync(f + '_d.webp'); a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8;
  const W = H * a.image.width / a.image.height, v = x => ({ value: x }), g = new THREE.PlaneGeometry(W, H, 90, Math.round(90 * H / W)).translate(0, H / 2, -Z * .5);
  const u = { m: v(a), d: v(d), uZ: v(Z), uT: v(0), uL: v(0), uN: v(0), uX: v(0), uS: v(seed), uK: v(new THREE.Vector2(...neck)), uSZ: v(new THREE.Vector2(W, H)), uPx: v(new THREE.Vector2(1 / d.image.width, 1 / d.image.height)), uF: v(new THREE.Vector3()), uI: v(1), uM: v(1), uA: v(1), uG: v(glow ? 1 : 0), uGc: v(new THREE.Vector2(...(glow || [.5, .7]))) };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true })); o.renderOrder = 3; o.frustumCulled = false; o.userData.u = u; return o;
}
