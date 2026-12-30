// Vật liệu, bộ dựng hình khối và chuỗi hậu kỳ tạo chất pixel art 3D.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWind: { value: 1 }, uGround: { value: null }, uAtlas: { value: null }, uHeight: { value: null },
  uCut: { value: new THREE.Vector3() }, uCutV: { value: new THREE.Vector3() }, uCutR: { value: 0 }, uSnow: { value: 0 },
};
const grad = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0, 120, 190, 245, 255]), 8, 1, THREE.RedFormat); grad.needsUpdate = true;
grad.minFilter = grad.magFilter = THREE.NearestFilter;

const COMMON = `
uniform float uTime,uNight,uCutR; uniform vec3 uCut,uCutV; varying vec3 vWP;
float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float bay(vec2 p){ivec2 q=ivec2(mod(p,4.));int i=q.x+q.y*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.;}
void cutaway(vec3 vp){if(uCutR>0.&&vWP.y>uCut.y+1.15&&vp.z<-uCutV.z-.7){float d=length((-vp.xy-uCutV.xy-vec2(0.,.6))*vec2(1.,.85));if(d<uCutR&&bay(gl_FragCoord.xy)>smoothstep(uCutR*.6,uCutR,d))discard;}}`;
const TEXEL = `
varying vec3 vLP; varying vec3 vLN; varying vec2 vTx;
float texel(float id,vec3 p,vec3 n){
  vec3 a=abs(n); vec2 uv=a.y>.6?p.xz:(a.x>a.z?p.zy:p.xy); uv+=.001; vec2 q=floor(uv*8.); float r=hh(vec3(q,floor(id)+a.y*3.)); float k=1.;
  if(id<.5)return 1.;
  if(id<1.5)return .9+.1*step(.35,r)+.1*step(.8,r);
  if(id<2.5){float w=uv.y/.3,row=floor(w);k=.88+.2*hh(vec3(row,3.,1.));k*=fract(w)>.8?.7:1.;k*=.94+.1*step(.5,hh(vec3(floor(uv.x*2.5),q.y,2.)));return k;}
  if(id<3.5){float row=floor(uv.y/.25);float u=uv.x/.5+.5*mod(row,2.);k=.82+.3*hh(vec3(floor(u),row,5.));if(fract(uv.y/.25)>.74||fract(u)>.88)k=.66;return k;}
  if(id<4.5){float row=floor(uv.y/.36);float u=uv.x/.36+.5*mod(row,2.);k=.85+.25*hh(vec3(floor(u),row,7.));if(fract(uv.y/.36)<.22)k*=.7;return k;}
  if(id<5.5){float s=hh(vec3(floor(uv*1.6),4.));k=.93+.09*s+.05*step(.6,r);float c=abs(fract(uv.x*.27+sin(floor(uv.y*4.)*1.7)*.07)-.5);if(c<.012)k*=.7;return k*mix(.8,1.,smoothstep(0.,1.6,p.y));}
  if(id<6.5){float c=hh(vec3(floor(uv.x*9.),floor(uv.y*2.2),6.));return .78+.34*c;}
  if(id<7.5){return fract(uv.x*3.2)>.5?1.05:.84;}
  float y=p.y+sin(uv.x*.7)*.16; return .8+.34*hh(vec3(floor(y*2.4),8.,1.))+.05*step(.6,r);
}`;

export function solidMat(o = {}, cut = true) {
  const m = new THREE.MeshToonMaterial({ gradientMap: grad, vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aTex; varying vec2 vTx; varying vec3 vLP,vLN,vWP;`)
      .replace('#include <project_vertex>', `vTx=aTex; vLP=position; vLN=normal;
      vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}${TEXEL}\nuniform float uSnow;`)
      .replace('#include <map_fragment>', `${cut ? 'cutaway(vViewPosition);' : ''} diffuseColor.rgb*=texel(vTx.x,vLP,normalize(vLN));`)
      .replace('#include <opaque_fragment>', `{float e=vTx.y; outgoingLight+=diffuseColor.rgb*(e>0.?e:-e*uNight)*1.7;}\n#include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `gl_FragColor.a=1.;`);
  };
  m.customProgramCacheKey = () => 'solid' + cut;
  return m;
}
export function terrainMat() {
  const m = new THREE.MeshToonMaterial({ gradientMap: grad, map: U.uGround.value });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vSl;`)
      .replace('#include <project_vertex>', `vWP=(modelMatrix*vec4(transformed,1.)).xyz; vSl=normal.y;\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}\nvarying float vSl;`)
      .replace('#include <map_fragment>', `cutaway(vViewPosition);\n#include <map_fragment>
        if(vSl<.8){float y=vWP.y+sin(vWP.x*.5+vWP.z*.4)*.25;float b=hh(vec3(floor(y*2.6),2.,9.)),r=hh(vec3(floor(vWP.x*5.),floor(y*5.),floor(vWP.z*5.)));diffuseColor.rgb*=.74+.42*b+.08*step(.6,r);}
        if(vWP.y<.12)diffuseColor.rgb*=mix(.62,.86,smoothstep(-1.,.12,vWP.y));`)
      .replace('#include <dithering_fragment>', `gl_FragColor.a=1.;`);
  };
  return m;
}
const CARDV = `
attribute vec3 iPos,iNor,iCol; attribute vec4 iDat; uniform float uTime,uWind; uniform vec3 uCut; uniform sampler2D uGround;
varying vec2 vAt; varying vec3 vCol,vGr,vWP;`;
const CARDP = `
vec4 cw=modelMatrix*vec4(iPos,1.); vWP=cw.xyz; float anc=floor(iDat.w),ph=fract(iDat.w); vec2 cq=position.xy; cq.y+=anc*.5;
vAt=(vec2(mod(iDat.y,8.),floor(iDat.y/8.))+vec2(uv.x,1.-uv.y)*.998+.001)/vec2(8.,4.);
float sw=sin(uTime*1.6+cw.x*.32+cw.z*.21+ph*2.)*.6+sin(uTime*3.7+ph*6.283)*.4; float bend=(anc>.5?cq.y:1.)*iDat.z*sw*uWind;
vec4 mvPosition=viewMatrix*cw; mvPosition.xy+=cq*iDat.x; mvPosition.x+=bend;
if(anc>.5){vec2 pd=cw.xz-uCut.xz;float pl=length(pd);if(pl<1.1&&abs(cw.y-uCut.y)<1.){mvPosition.x+=(mvPosition.x>(viewMatrix*vec4(uCut,1.)).x?1.:-1.)*(1.1-pl)*.5*cq.y;mvPosition.y-=(1.1-pl)*.3*cq.y;}}
gl_Position=projectionMatrix*mvPosition;`;
export function cardMat() {
  const m = new THREE.MeshToonMaterial({ gradientMap: grad, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${CARDV}`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=iNor;`)
      .replace('#include <begin_vertex>', `vec3 transformed=iPos+(iDat.w<1.?iNor*.45:vec3(0.,.05,0.)); vCol=iCol; vGr=textureLod(uGround,(modelMatrix*vec4(iPos,1.)).xz/600.+.5,0.).rgb;`)
      .replace('#include <project_vertex>', CARDP);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}\nuniform sampler2D uAtlas; varying vec2 vAt; varying vec3 vCol,vGr;`)
      .replace('#include <map_fragment>', `vec4 sp=texture2D(uAtlas,vAt); if(sp.a<.5)discard; cutaway(vViewPosition); diffuseColor.rgb=mix(vGr,vCol,sp.g)*(sp.r*1.35);`)
      .replace('#include <normal_fragment_begin>', `float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;`)
      .replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*sp.b*1.6;\n#include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `gl_FragColor.a=0.;`);
  };
  return m;
}
export function cardDepthMat() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${CARDV}`).replace('#include <begin_vertex>', 'vec3 transformed=iPos;').replace('#include <project_vertex>', CARDP);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uAtlas; varying vec2 vAt;`).replace('#include <map_fragment>', `if(texture2D(uAtlas,vAt).a<.5)discard;`);
  };
  return m;
}

export function waterMat() {
  return new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...U, uRefl: { value: null }, uRM: { value: new THREE.Matrix4() }, uSun: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uRefOn: { value: 1 }, uRain: { value: 0 } },
    vertexShader: `varying vec3 vWP; varying vec4 vR; uniform mat4 uRM; void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vR=uRM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform sampler2D uHeight,uRefl; uniform float uTime,uNight,uRefOn,uRain; uniform vec3 uSun,uAmb; varying vec3 vWP; varying vec4 vR;
    float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){
      vec2 w=floor(vWP.xz*7.)/7.; vec4 H=texture2D(uHeight,(w+300.5)/601.); float d=max(0.,-H.r),sw=H.g,sea=H.b; if(H.r>.25)discard;
      float t=uTime,n=vn(w*.9+vec2(t*.25,t*.18)),n2=vn(w*2.3-vec2(t*.4,-t*.3));
      vec3 sh=mix(vec3(.16,.62,.60),vec3(.23,.27,.09),sw),dp=mix(vec3(.02,.17,.32),vec3(.05,.10,.05),sw);
      float k=floor(clamp(d*.75+(n-.5)*.18,0.,1.)*5.)/5.; vec3 c=mix(sh,dp,k); c*=.9+.16*step(.58,n2);
      vec3 L=uAmb+uSun*.75; c*=L;
      vec2 ru=vR.xy/vR.w; ru+=vec2(n-.5,(n2-.5)*.6)*.02; vec3 rf=texture2D(uRefl,ru).rgb; c=mix(c,rf,(.3+.16*k)*uRefOn*(1.-sw*.35));
      float foam=0.; float e=.10+.05*sin(t*1.3+n*7.); if(d<e)foam=1.;
      float wv=fract(d*(sea>.5?1.15:2.2)+t*(sea>.5?.16:.1)+n*.35); if(wv<(sea>.5?.13:.07)&&d<(sea>.5?1.9:.75)&&n2>.32)foam=max(foam,.75);
      if(sw>.5)foam*=.25; c=mix(c,vec3(.93,.98,.96)*L*1.15,foam);
      float gl=step(.968,h2(floor(vWP.xz*5.)+floor(t*2.2)))*step(.55,n)*(1.-uNight*.6); c+=gl*(uSun+.15)*(1.-sw*.7)*.9;
      if(uRain>.1){vec2 rc=floor(vWP.xz*1.4),rf2=fract(vWP.xz*1.4)-.5;float rh=h2(rc),rt=fract(t*1.4+rh*7.);float rr=abs(length(rf2)-rt*.4);if(rr<.05&&rt<.7)c+=.16*L*uRain;}
      gl_FragColor=vec4(c,max(foam,clamp(.55+d*.42+sw*.2,0.,.96)));
      gl_FragColor.a=max(gl_FragColor.a,.55);
    }`,
  });
}

// ---------- sprite atlas vẽ bằng mã (r = sáng, g = 1 dùng màu riêng / 0 dùng màu đất, b = tự phát sáng)
export function makeAtlas() {
  const S = 16, W = 8 * S, H = 4 * S, d = new Uint8Array(W * H * 4); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const px = (i, x, y, l, g = 1, b = 0) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x > 15 || y > 15) return; const o = (((i >> 3) * S + y) * W + (i % 8) * S + x) * 4; d[o] = l * 255; d[o + 1] = g * 255; d[o + 2] = b * 255; d[o + 3] = 255; };
  const blade = (i, x, h, lean, g) => { for (let y = 0; y < h; y++) { const t = y / h; px(i, x + lean * t * t, 15 - y, .62 + .3 * t, g); if (t < .45) px(i, x + 1 + lean * t * t, 15 - y, .6 + .2 * t, g); } };
  for (let k = 0; k < 7; k++) blade(0, 2 + k * 2, 5 + R() * 5, (R() - .5) * 6, 0);
  for (let k = 0; k < 5; k++) blade(1, 3 + k * 2.4, 7 + R() * 7, (R() - .5) * 8, 0);
  for (let k = 0; k < 6; k++) { const x = 2 + k * 2.3, h = 10 + R() * 4; blade(2, x, h, (R() - .5) * 4, 1); px(2, x, 15 - h, 1); px(2, x + 1, 16 - h, .95); px(2, x, 14 - h, 1); } // lúa
  const flower = (i, x, y, big) => { for (let k = y; k < 16; k++) px(i, x, k, .6, 0); if (big) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]]) px(i, x + a, y + b, 1); px(i, x, y, .55); } else { px(i, x, y, 1); px(i, x + 1, y, .9); px(i, x, y - 1, .95); } };
  flower(3, 4, 7, 1); flower(3, 10, 5, 1); flower(3, 13, 10, 0); flower(3, 7, 11, 0);
  flower(4, 3, 9, 0); flower(4, 6, 6, 0); flower(4, 9, 8, 0); flower(4, 12, 6, 0); flower(4, 14, 11, 0);
  for (const sg of [-1, 1]) for (let k = 0; k < 8; k++) { const x = 8 + sg * k, y = 13 - Math.sqrt(k) * 3.6; px(5, x, y, .8); px(5, x, y + 1, .65); px(5, x, y + 2, .5); if (k % 2) px(5, x, y - 1, .95); } for (let y = 5; y < 16; y++) px(5, 8, y, .7); // dương xỉ
  const cl = (i, n, r, sq) => { for (let k = 0; k < n; k++) { const a = R() * 6.283, q = Math.sqrt(R()) * r, x = 8 + Math.cos(a) * q, y = 8 + Math.sin(a) * q * sq, l = .62 + .36 * (1 - y / 15) + (R() - .5) * .14; px(i, x, y, l); px(i, x + 1, y, l); px(i, x, y + 1, l * .84); if (R() < .4) px(i, x + 1, y + 1, l * .8); } };
  cl(6, 74, 7, .95); cl(7, 48, 7.2, .8); cl(12, 60, 6.4, 1);
  for (let k = 0; k < 46; k++) { const x = R() * 15, y = 3 + R() * 9 - Math.abs(x - 7.5) * -.35, l = .55 + R() * .4; px(8, x, y, l); px(8, x, y + 1, l * .8); px(8, x + (x > 7 ? 1 : -1), y + 1, l * .9); } // lá kim
  for (let k = 0; k < 4; k++) { const x = 3 + k * 3, h = 9 + R() * 5; blade(9, x, h, (R() - .5) * 3, 0); if (k % 2) for (let y = 0; y < 4; y++) { px(9, x, 16 - h + y, .8); px(9, x + 1, 16 - h + y, .65); } } // lau sậy
  for (const [x, y] of [[4, 11], [9, 8], [13, 12]]) { for (let k = y; k < 16; k++) px(10, x, k, .9, 1); for (let a = -2; a < 3; a++) { px(10, x + a, y, 1, 1, .5); if (Math.abs(a) < 2) px(10, x + a, y - 1, 1, 1, .7); } } // nấm nhỏ
  for (const [a, h] of [[-5, 7], [-2, 11], [2, 9], [5, 6]]) for (let k = 0; k < h; k++) px(11, 8 + a * k / h, 15 - k, .6 + .2 * (k % 2)); // cành khô
  for (let k = 0; k < 6; k++) { const x = 1 + k * 2.6, h = 6 + R() * 9; for (let y = 0; y < h; y++) { px(13, x + Math.sin(y * .7 + k) * .8, y, .9 - y / 26); if (y % 2) px(13, x + 1, y, .7 - y / 30); } } // rêu rủ
  for (let k = 0; k < 9; k++) { const x = R() * 13, y = 11 + R() * 4; px(14, x, y, .9); px(14, x + 1, y, .8); px(14, x, y + 1, .6); } // sỏi, lá rụng
  for (const x of [4, 8, 11]) for (let y = 3 + R() * 5; y < 16; y++) { px(15, x + Math.sin(y * .8 + x) * 1.6, y, .6 + (15 - y) * .025); px(15, x + 1 + Math.sin(y * .8 + x) * 1.6, y, .55); }
  const t = new THREE.DataTexture(d, W, H); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}

// ---------- bộ dựng khối
const T3 = { box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed().attributes.position.array, blob: new THREE.IcosahedronGeometry(1, 1).attributes.position.array, rock: new THREE.IcosahedronGeometry(1, 0).attributes.position.array };
const RB = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed().attributes.position.array; const cyl = {}; const cylT = (n, a, b) => cyl[`${n}|${a}|${b}`] ||= new THREE.CylinderGeometry(b, a, 1, n, 1).toNonIndexed().attributes.position.array;
const cc = new Map(), tmpC = new THREE.Color(); export const col = h => { let c = cc.get(h); if (!c) { tmpC.setHex(h); cc.set(h, c = [tmpC.r, tmpC.g, tmpC.b]); } return c; };
const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), X = new THREE.Matrix4(), V = new THREE.Vector3();
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.cp = []; this.cn = []; this.cc = []; this.cd = []; this.xf = new THREE.Matrix4(); this.s = 1; }
  at(x, y, z, r = 0, s = 1) { this.xf.makeRotationY(r).scale(P.set(s, s, s)).setPosition(x, y, z); this.s = s; return this; }
  prim(A, x, y, z, w, h, d, c, o = {}) {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); X.compose(P.set(x, y, z), Q.setFromEuler(E), Sc.set(w, h, d)); M.multiplyMatrices(this.xf, X); const e = M.elements, k = typeof c === 'number' ? col(c) : c, b = this.p.length, t = o.t || 0, em = o.e || 0;
    for (let i = 0; i < A.length; i += 3) { const a = A[i], f = A[i + 1], g = A[i + 2]; this.p.push(e[0] * a + e[4] * f + e[8] * g + e[12], e[1] * a + e[5] * f + e[9] * g + e[13], e[2] * a + e[6] * f + e[10] * g + e[14]); this.c.push(k[0], k[1], k[2]); this.t.push(t, em); }
    const p = this.p; for (let i = b; i < p.length; i += 9) { const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); }
    return this;
  }
  box(x, y, z, w, h, d, c, o) { return this.prim(T3.box, x, y + h / 2, z, w, h, d, c, o); }       // y = đáy
  bar(x, y, z, w, h, d, c, o) { return this.prim(T3.box, x, y, z, w, h, d, c, o); }               // y = tâm
  cyl(x, y, z, r0, r1, h, c, o = {}) { const m = Math.max(r0, r1); return this.prim(cylT(o.n || 6, +(r0 / m).toFixed(2), +(r1 / m).toFixed(2)), x, y + h / 2, z, m, h, m, c, o); }
  tube(x, y, z, r0, r1, h, c, o = {}) { return this.cyl(x, y - h / 2, z, r0, r1, h, c, o); } // y = tâm, dùng khi xoay
  blob(x, y, z, a, b, d, c, o) { return this.prim(T3.blob, x, y, z, a, b, d, c, o); }
  rock(x, y, z, a, b, d, c, o) { return this.prim(T3.rock, x, y, z, a, b, d, c, o); }
  // khối bo tròn với pháp tuyến mượt; o.r = bán kính bo, o.tp = độ thuôn phía trên
  soft(x, y, z, w, h, d, c, o = {}) {
    const A = RB, r = Math.min(o.r ?? .2, Math.min(w, h, d) * .499), hx = w / 2, hy = h / 2, hz = d / 2, k = typeof c === 'number' ? col(c) : c, tp = o.tp ?? 1;
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); X.compose(P.set(x, y, z), Q.setFromEuler(E), Sc.set(1, 1, 1)); M.multiplyMatrices(this.xf, X);
    const g = (v, H) => Math.abs(v) > .4 ? Math.sign(v) * H : Math.sign(v) * (H - r), cl = (v, H) => Math.max(-(H - r), Math.min(H - r, v));
    for (let i = 0; i < A.length; i += 3) {
      const a = g(A[i], hx), b = g(A[i + 1], hy), e = g(A[i + 2], hz), ix = cl(a, hx), iy = cl(b, hy), iz = cl(e, hz); let nx = a - ix, ny = b - iy, nz = e - iz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const yy = iy + ny * r, t = 1 + (tp - 1) * (yy / h + .5); V.set((ix + nx * r) * t, yy, (iz + nz * r) * t).applyMatrix4(M); this.p.push(V.x, V.y, V.z); V.set(nx, ny, nz).transformDirection(M); this.n.push(V.x, V.y, V.z); this.c.push(k[0], k[1], k[2]); this.t.push(o.t || 0, o.e || 0);
    } return this;
  }
  card(x, y, z, nx, ny, nz, c, size, sp, wind = .06, anc = 0) {
    V.set(x, y, z).applyMatrix4(this.xf); this.cp.push(V.x, V.y, V.z); const e = this.xf.elements, s = this.s; let a = (e[0] * nx + e[4] * ny + e[8] * nz) / s, b = (e[1] * nx + e[5] * ny + e[9] * nz) / s, d = (e[2] * nx + e[6] * ny + e[10] * nz) / s; const l = Math.hypot(a, b, d) || 1;
    this.cn.push(a / l, b / l, d / l); const k = typeof c === 'number' ? col(c) : c; this.cc.push(k[0], k[1], k[2]); this.cd.push(size * s, sp, wind, anc + ((V.x * 7.13 + V.z * 3.71) % 1 + 1) % 1 * .98); return this;
  }
  solid() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aTex', new THREE.Float32BufferAttribute(this.t, 2)); return g; }
  cards() {
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('normal', q.attributes.normal);
    for (const [k, a, n] of [['iPos', this.cp, 3], ['iNor', this.cn, 3], ['iCol', this.cc, 3], ['iDat', this.cd, 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n)); g.instanceCount = this.cp.length / 3;
    const b = new THREE.Box3(); for (let i = 0; i < this.cp.length; i += 3) b.expandByPoint(V.set(this.cp[i], this.cp[i + 1], this.cp[i + 2])); b.expandByScalar(1.5); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return g;
  }
}

// ---------- hậu kỳ
const VS = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Post {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    this.u = {
      tC: { value: null }, tD: { value: null }, uR: { value: new THREE.Vector2() }, uIVP: { value: new THREE.Matrix4() }, uRange: { value: 1 }, uTime: U.uTime, uNight: U.uNight, uP: { value: new THREE.Vector3() }, uPD: { value: 0 }, uFar: { value: new THREE.Color(0x9fc4d8) }, uFarA: { value: .3 },
      uMist: { value: new THREE.Color(0xffffff) }, uMistA: { value: 0 }, uCloud: { value: .3 }, uRay: { value: 0 }, uRayC: { value: new THREE.Color(0xffe2a0) }, uTint: { value: new THREE.Color(1, 1, 1) }, uSat: { value: 1.12 }, uHurt: { value: 0 }, uEdge: { value: new THREE.Vector4(0, 0, 0, 0) }, uExp: { value: 1 }, uFlash: { value: 0 },
    };
    const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.mMain = mk(`varying vec2 vUv; uniform sampler2D tC,tD; uniform vec2 uR; uniform mat4 uIVP; uniform float uRange,uTime,uNight,uPD,uFarA,uMistA,uCloud,uRay,uSat,uHurt,uExp,uFlash; uniform vec3 uP,uFar,uMist,uRayC,uTint; uniform vec4 uEdge;
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float bay(vec2 p){ivec2 q=ivec2(mod(p,4.));int i=q.x+q.y*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.;}
      float D(vec2 o){return texture2D(tD,vUv+o/uR).r*uRange;} float A(vec2 o){return texture2D(tC,vUv+o/uR).a;}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
        vec4 s=texture2D(tC,vUv); vec3 c=s.rgb; float d=D(vec2(0)),l=D(vec2(-1,0)),r=D(vec2(1,0)),u=D(vec2(0,1)),b=D(vec2(0,-1));
        vec4 wp=uIVP*vec4(vUv*2.-1.,d/uRange*2.-1.,1.); vec3 w=wp.xyz; float sky=step(uRange*.995,d);
        if(s.a>.5){ float lx=l+r-2.*d,ly=u+b-2.*d; float far=max(max(l,r),max(u,b))-d;
          float am=min(min(A(vec2(-1,0)),A(vec2(1,0))),min(A(vec2(0,1)),A(vec2(0,-1))));
          if(far>.75&&max(lx,ly)>.6)c*=.5; else if(am>.5){ float cv=max(lx,ly),cc=min(lx,ly); if(cv>.075&&cv<.9)c=c*1.24+.012; else if(cc<-.075)c*=.76; } }
        float cl=smoothstep(.5,.6,vn(w.xz*.035+uTime*.022)*.65+vn(w.xz*.09-uTime*.03)*.35); c*=1.-cl*uCloud*(1.-uNight);
        float vd=d-uPD; vec2 mp=floor(w.xz*3.)/3.; float fa=smoothstep(3.,30.,vd)*uFarA; c=mix(c,uFar,floor(fa*22.+bay(gl_FragCoord.xy))/22.);
        if(uMistA>0.){float m=vn(mp*.11+vec2(uTime*.07,uTime*.03))*.6+vn(mp*.3-uTime*.09)*.4; m=smoothstep(.3,.8,m)*exp(-max(0.,w.y-uP.y+.5)*.8)*uMistA; c=mix(c,uMist,floor(clamp(m,0.,.85)*18.+bay(gl_FragCoord.xy))/18.);}
        if(uRay>.01){vec2 g=(vUv-.5)*vec2(uR.x/uR.y,1.); float x=g.x*.86+g.y*.5+uP.x*.02; float ry=vn(vec2(x*7.+uTime*.05,1.))*vn(vec2(x*17.-uTime*.09,5.)); ry=smoothstep(.12,.7,ry)*smoothstep(-.6,.55,g.y+.12*g.x); c+=uRayC*floor(ry*uRay*8.+bay(gl_FragCoord.xy))/8.*.2;}
        c*=uTint*uExp; c=aces(c*.92); float lum=dot(c,vec3(.3,.59,.11)); c=mix(vec3(lum),c,uSat); c=pow(clamp(c,0.,1.),vec3(1./2.2));
        vec2 v=vUv-.5; float vg=dot(v,v); c*=1.-vg*.55;
        float eg=smoothstep(.16,.62,vg*1.5+vn(floor(vUv*uR/3.)*.12)*.2-.06); c=mix(c,uEdge.rgb,floor(eg*uEdge.a*6.+bay(gl_FragCoord.xy))/6.); c=mix(c,vec3(.72,.06,.08),floor(eg*uHurt*6.+bay(gl_FragCoord.xy))/6.);
        c+=uFlash; float q=36.; c=floor(c*q+(bay(gl_FragCoord.xy)-.5)*.5+.5)/q; gl_FragColor=vec4(c,1.);
      }`, this.u);
    this.uB = { tC: { value: null }, uD: { value: new THREE.Vector2() }, uT: { value: 0 } };
    this.mBlur = mk(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uD; uniform float uT; void main(){vec3 s=vec3(0.);float w[5]=float[5](.2,.17,.13,.08,.04);for(int i=-4;i<5;i++){vec3 c=texture2D(tC,vUv+uD*float(i)).rgb;if(uT>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uT,uT+1.,l);c=min(c,vec3(3.));}s+=c*w[abs(i)];}gl_FragColor=vec4(s,1.);}`, this.uB);
    this.uF = { tC: { value: null }, tB: { value: null }, uS: { value: 3 }, uO: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2() }, uBl: { value: .5 } };
    this.mOut = mk(`uniform sampler2D tC,tB; uniform float uS,uBl; uniform vec2 uO,uR; void main(){vec2 p=floor(gl_FragCoord.xy/uS+1.+uO)+.5; vec3 c=texture2D(tC,p/uR).rgb,b=texture2D(tB,p/uR).rgb; c=1.-(1.-c)*(1.-clamp(pow(b,vec3(.7))*uBl,0.,1.)); gl_FragColor=vec4(c,1.);}`, this.uF);
  }
  resize(W, H, lines) {
    const s = Math.max(1, Math.round(H / lines)); this.scale = s; this.w = Math.ceil(W / s) + 2; this.h = Math.ceil(H / s) + 2; for (const t of [this.a, this.b, this.c1, this.c2, this.refl]) t?.dispose();
    const o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType };
    this.a = new THREE.WebGLRenderTarget(this.w, this.h, o); this.a.depthTexture = new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType);
    this.b = new THREE.WebGLRenderTarget(this.w, this.h, { ...o, type: THREE.UnsignedByteType, depthBuffer: false });
    const l = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType, depthBuffer: false }; this.c1 = new THREE.WebGLRenderTarget(this.w >> 1, this.h >> 1, l); this.c2 = new THREE.WebGLRenderTarget(this.w >> 1, this.h >> 1, l);
    this.refl = new THREE.WebGLRenderTarget(this.w >> 1, this.h >> 1, o); this.u.uR.value.set(this.w, this.h); this.uF.uR.value.set(this.w, this.h); this.uF.uS.value = s;
  }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(camera, off) {
    const u = this.u; u.tC.value = this.a.texture; u.tD.value = this.a.depthTexture; u.uRange.value = camera.far - camera.near; u.uIVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); this.pass(this.mMain, this.b);
    const b = this.uB; b.tC.value = this.a.texture; b.uD.value.set(1.6 / this.w, 0); b.uT.value = 1.25; this.pass(this.mBlur, this.c1); b.uT.value = 0; b.tC.value = this.c1.texture; b.uD.value.set(0, 2.2 / this.h); this.pass(this.mBlur, this.c2);
    b.tC.value = this.c2.texture; b.uD.value.set(3.4 / this.w, 0); this.pass(this.mBlur, this.c1); b.tC.value = this.c1.texture; b.uD.value.set(0, 3.4 / this.h); this.pass(this.mBlur, this.c2);
    const f = this.uF; f.tC.value = this.b.texture; f.tB.value = this.c2.texture; f.uO.value.copy(off); this.pass(this.mOut, null);
  }
}
