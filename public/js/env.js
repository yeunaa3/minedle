// Môi trường: mặt đất, cỏ hoa, nước, thời tiết, ngày đêm, đèn và các vật thể động.
import * as THREE from 'three';
import { U, Builder, solidMat, terrainMat, cardMat, cardDepthMat, waterMat, makeAtlas } from './gfx.js';
import { buildProp } from './props.js';
import { BIOMES, SIZE, HALF, N, STREET_X, STREET_Z, LAKE, POI, lerp, clamp, smooth, rng } from '../../shared/world.js';
import { daylight } from '../../shared/defs.js';

const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const TONES = [ // đất từng vùng: 3 sắc + đá
  [0x7cb34c, 0x8fc455, 0xa9d463, 0x8c8a7c], [0x94803c, 0xb08a3e, 0xbf6a34, 0x7a6a5a], [0xdde9f6, 0xecf4fc, 0xc6d8ec, 0x8696b0], [0x7f9468, 0x93a676, 0x8c9488, 0x80857f],
  [0xdf9f5e, 0xeab270, 0xcd8a4c, 0xb8623c], [0xecd8a2, 0xf5e6ba, 0xddc48a, 0xa8977a], [0x55693a, 0x647a40, 0x465836, 0x56604c]].map(a => a.map(hex));
export const TEX = 3072;

export async function bakeGround(w, onP) {
  const S = TEX, d = new Uint8Array(S * S * 4), nz = w.nz, k = SIZE / S, B = new Uint8Array(N * N), SL = new Float32Array(N * N);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const i = z * N + x; let b = 0; for (let q = 1; q < 7; q++) if (w.W[q][i] > w.W[b][i]) b = q; B[i] = b; const X = Math.min(x + 1, N - 1), x0 = Math.max(0, x - 1), Z = Math.min(z + 1, N - 1), z0 = Math.max(0, z - 1); SL[i] = Math.hypot(w.H[z * N + X] - w.H[z * N + x0], w.H[Z * N + x] - w.H[z0 * N + x]) / 2; }
  for (let py = 0; py < S; py++) {
    if (py % 256 === 0) { onP?.(py / S); await new Promise(r => setTimeout(r)); }
    const z = py * k - HALF;
    for (let px = 0; px < S; px++) {
      const x = px * k - HALF, r = nz.h(px, py), n1 = nz.n(x * .22, z * .22), n2 = nz.n(x * .9 + 40, z * .9), jx = (nz.n(x * .5, z * .5 + 9) - .5) * 5 + (r - .5) * 1.6, jz = (nz.n(x * .5 + 99, z * .5) - .5) * 5 + (nz.h(py, px) - .5) * 1.6;
      const i = clamp(Math.round(z + jz + HALF), 0, SIZE) * N + clamp(Math.round(x + jx + HALF), 0, SIZE), b = B[i]; let T = TONES[b];
      const h = w.samp(w.H, x, z), v = n1 * .6 + n2 * .4 + (r - .5) * .16; let c = v > .6 ? T[2] : v > .42 ? T[1] : T[0], m = 1;
      if (b === 5 && h > 1.75) c = v > .5 ? TONES[0][1] : TONES[0][0];
      if (b === 5 && h < .55) c = hex(h < .22 ? 0xc4a871 : 0xd9c08a);
      if (b === 1 && r > .93) c = hex(r > .97 ? 0xe85a38 : 0xf0b040); // lá rụng
      if (b === 0 && r > .985) c = hex(0xffc0d6); if (b === 2 && r > .985) c = hex(0xffffff);
      if (b === 4) { const rp = Math.sin((x * .8 + z * .5 + n1 * 5) * 2.4); if (rp > .72) c = T[2]; }
      if (b === 6 && h < .42) c = v > .5 ? hex(0x4a4a30) : hex(0x3c4230);
      const pd = w.samp(w.PDist, x, z) + (n2 - .5) * 1.4 + (r - .5) * .5, ad = w.samp(w.ADist, x, z) + (n2 - .5) * .9;
      if (pd < 0 && h > .1) { c = hex([0xb98f5e, 0x8a6a45, 0xbccbdd, 0x9c9a88, 0xf0c48a, 0xd6bb84, 0x6d5f42][b]); if (v > .55) m = .92; if (r > .94) m = 1.12; } else if (pd < .5 && h > .1) m = .9;
      if (x > 32.5 && x < 57 && z > 17 && z < 43) { c = hex(0xa5743f); m = Math.sin(z * 4.2) > .2 ? .88 : 1.04; } // ruộng lúa
      const st = w.inStreet(x, z);
      if (ad < 0 || st) {
        const worn = nz.fbm(x * .13 + 5, z * .13); if (worn < .63) { c = hex(v > .5 ? 0x5d626b : 0x535861); if (nz.n(x * .35, z * 2.1) > .86) m = .8; if (r > .97) m = 1.15; if (st) { for (const s of STREET_X) if (Math.abs(x - s) < .16 && Math.sin(z * 1.6) > 0) c = hex(0xe8dca0); for (const s of STREET_Z) { if (Math.abs(z - s) < .16 && Math.sin(x * 1.6) > 0) c = hex(0xe8dca0); } } else if (ad > -3.75 && ad < -3.35 && worn < .55 && Math.sin((x - z) * 1.1) > 0) c = hex(0xe8dca0); }
      } else if (b === 3 && Math.abs(x) + Math.abs(z) > 0 && (w.inStreet(x + 2.4, z) || w.inStreet(x - 2.4, z) || w.inStreet(x, z + 2.4) || w.inStreet(x, z - 2.4)) && n1 < .7) { c = hex(0xb3b5aa); if (Math.abs(x % 1.5) < .14 || Math.abs(z % 1.5) < .14) m = .84; }
      const cr = Math.hypot(x, z) + (n2 - .5) * 2; if (cr < 5.5) { c = hex(v > .5 ? 0xb88f60 : 0xa67d50); m = 1; }
      const sl = SL[clamp(Math.round(z + HALF), 0, SIZE) * N + clamp(Math.round(x + HALF), 0, SIZE)]; if (sl > .85 && Math.hypot(x, z) < HALF) { c = T[3]; m = .92 + .16 * (v > .5); }
      if (h < .3 && b !== 5 && b !== 6 && sl < .85) c = hex(h < 0 ? 0x8b8a63 : 0xb7a673);
      m *= .97 + r * .06; const o = (py * S + px) * 4; d[o] = Math.min(255, c[0] * m); d[o + 1] = Math.min(255, c[1] * m); d[o + 2] = Math.min(255, c[2] * m); d[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, S, S); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
export function drawMap(w, tex, S = 256) { // bản đồ nhỏ
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), D = tex.image.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S * SIZE - HALF, Z = y / S * SIZE - HALF, o = (y * S + x) * 4, s = (Math.floor(y / S * TEX) * TEX + Math.floor(x / S * TEX)) * 4, h = w.terrain(X, Z), sh = clamp(1 + (w.terrain(X - 1.5, Z - 1.5) - h) * -.16, .6, 1.3); let r = D[s] * sh, q = D[s + 1] * sh, b = D[s + 2] * sh; if (h < 0) { const k = w.biomeAt(X, Z) === 6 ? [74, 92, 58] : h < -1 ? [38, 104, 140] : [72, 168, 176]; [r, q, b] = k; } im.data[o] = r; im.data[o + 1] = q; im.data[o + 2] = b; im.data[o + 3] = Math.hypot(X, Z) > HALF - 4 ? 0 : 255; }
  g.putImageData(im, 0, 0); for (const p of w.props) if (p.bd) { g.fillStyle = '#3a2f33'; const a = (p.x + HALF) / SIZE * S, b = (p.z + HALF) / SIZE * S; const q = p.rot % Math.PI > .5, W = (q ? p.d : p.w) / SIZE * S, H = (q ? p.w : p.d) / SIZE * S; g.fillRect(Math.round(a - W / 2), Math.round(b - H / 2), Math.ceil(W), Math.ceil(H)); } return c;
}

export const CH = 20, NC = SIZE / CH;
const KEY = [ // giờ, màu nắng, cường độ, trời, đất, màu xa
  [0, 0x7f9fff, .75, 0x34477c, 0x1c2442, 0x141d3c], [.2, 0x8fa4ff, .7, 0x3c4a80, 0x222848, 0x232c54], [.255, 0xff9a6a, 1.5, 0x8a78a8, 0x5c4a5c, 0xe8a08c], [.33, 0xffe6c4, 2.5, 0x9fb8d6, 0x7c7a68, 0xbcdcea],
  [.5, 0xfff3d8, 2.9, 0xa9c6e6, 0x8a8870, 0xbfe2f2], [.66, 0xffe2a8, 2.6, 0xa6b8d2, 0x86785e, 0xd2dfe0], [.735, 0xff8f4e, 1.9, 0x9a7a9a, 0x62485a, 0xf0a878], [.79, 0x9a86e0, .8, 0x4c4c84, 0x2a2848, 0x4a3f70], [1, 0x7f9fff, .75, 0x34477c, 0x1c2442, 0x141d3c]];
const MOOD = { // sương xa, sương đất, tia nắng, sắc, bão hoà, bóng mây
  meadow: [.2, 0xffffff, .0, .35, [1.02, .99, 1.02], 1.02, .3], forest: [.4, 0xffd9a0, .2, 1, [1.07, .99, .92], 1.16, .2], snow: [.42, 0xf2f8ff, .26, .1, [1, 1.04, 1.12], 1.08, .2], city: [.44, 0xd6dfc8, .22, .5, [.99, 1.02, .97], 1.05, .34],
  desert: [.38, 0xffd9a8, .18, .0, [1.03, 1, .97], 1, .1], coast: [.2, 0xffffff, .06, .1, [1.01, 1.02, 1.03], 1.18, .28], swamp: [.6, 0x9fc88a, .72, .55, [.93, 1.06, .92], 1.08, .3] };
const FARC = { meadow: 0xcfe6e8, forest: 0xe8b878, snow: 0xd6e6f6, city: 0xb8c8b8, desert: 0xf2bf8a, coast: 0xbfe6f0, swamp: 0x7f9a78 };
const PART = { // số, màu A, màu B, vận tốc, đung đưa, cỡ, phát sáng (âm = chỉ ban đêm)
  meadow: [150, 0xffc4da, 0xffe9f1, [.7, -.55, .3], .9, 2, 0], forest: [130, 0xf0802e, 0xf2c23c, [.6, -.75, .25], 1.2, 2, 0], snow: [420, 0xffffff, 0xdfeeff, [1.6, -1.7, .5], .5, 1.6, 0], city: [90, 0xf2f0d0, 0xbccf9a, [.4, .05, .2], .5, 1, 0], desert: [200, 0xf6cf96, 0xe0a468, [3.6, .05, 1.2], .4, 1, 0], coast: [40, 0xffffff, 0xe6f8ff, [1.2, .1, .4], .5, 1, 0], swamp: [130, 0xc8ff6a, 0x7affd0, [.12, .14, .1], 1.1, 2, 1] };

export class Env {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; U.uAtlas.value = makeAtlas(); this.mSolid = solidMat(); this.mActor = solidMat({}, false); this.mCard = cardMat(); this.mCardD = cardDepthMat(); this.root = new THREE.Group(); scene.add(this.root);
    this.sun = new THREE.DirectionalLight(0xffffff, 2); const s = this.sun.shadow; s.mapSize.set(1536, 1536); Object.assign(s.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150 }); s.bias = -.0006; s.normalBias = .05; this.sun.castShadow = true; this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(this.sun, this.sun.target, this.hemi);
    this.pool = Array.from({ length: 8 }, () => { const l = new THREE.PointLight(0xffaa55, 0, 12, 1.2); scene.add(l); return l; });
    this.cur = { b: 'meadow', far: new THREE.Color(FARC.meadow), mist: new THREE.Color(0xffffff), v: [.3, 0, .3, 1, 1, 1, 1.1, .3] }; this.dl = 1; this.rain = 0; this.fogW = 0; this.col = { sun: new THREE.Color(), sky: new THREE.Color(), gr: new THREE.Color(), far: new THREE.Color() };
    this.initParticles(); this.initRain();
  }
  async load(w, onP) {
    this.root.clear(); this.w = w; this.chunks = new Map(); this.queue = []; this.dyn = []; this.lights = []; this.flames = []; U.uGround.value?.dispose(); U.uHeight.value?.dispose();
    U.uGround.value = this.tex = await bakeGround(w, onP);
    const hd = new Uint16Array(N * N * 4), f = THREE.DataUtils.toHalfFloat; for (let i = 0; i < N * N; i++) { const x = i % N - HALF, z = Math.floor(i / N) - HALF; hd[i * 4] = f(w.H[i]); hd[i * 4 + 1] = f(smooth(.35, .7, w.W[6][i]) * smooth(0, 4, w.RDist[i])); hd[i * 4 + 2] = f(w.W[5][i] > .3 && Math.hypot(x, z) > 196 ? 1 : 0); hd[i * 4 + 3] = f(1); }
    const ht = new THREE.DataTexture(hd, N, N, THREE.RGBAFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true; U.uHeight.value = ht;
    this.mTer?.dispose(); this.mTer = terrainMat(); this.byChunk = new Map(); for (const p of w.props) this.addTo(p);
    for (let z = 0; z < NC; z++) for (let x = 0; x < NC; x++) this.terrainChunk(x, z); await new Promise(r => setTimeout(r));
    if (!this.water) this.water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE, 1, 1).rotateX(-Math.PI / 2), waterMat()); this.water.renderOrder = 5; this.root.add(this.water);
    this.wet = new Uint8Array(3600); for (let i = 0; i < N * N; i++) if (w.H[i] < .1) this.wet[Math.min(59, Math.floor((i / N | 0) / 10)) * 60 + Math.min(59, Math.floor(i % N / 10))] = 1;
    this.makeDynamic();
  }
  ck(x, z) { return clamp(Math.floor((z + HALF) / CH), 0, NC - 1) * NC + clamp(Math.floor((x + HALF) / CH), 0, NC - 1); }
  addTo(p) { const k = this.ck(p.x, p.z); let l = this.byChunk.get(k); if (!l) this.byChunk.set(k, l = []); l.push(p); const L = (y, c, i, d, o = {}) => { const s = Math.sin(p.rot), q = Math.cos(p.rot), lx = o.lx || 0, lz = o.lz || 0; this.lights.push({ x: p.x + lx * q + lz * s, y: p.y + y, z: p.z - lx * s + lz * q, c: new THREE.Color(c), i, d, n: 1, p, ...o }); };
    if (p.t === 'lamp' && p.v > .35) L(4, 0xffdf9a, 26, 13, { lx: -1.1, fl: p.v > .8 ? 2 : 0 }); if (p.t === 'shroom' && p.v * 100 % 3 < 1.2) L(1.5, [0x4fe0d0, 0xb884f2, 0xf27ab0][Math.floor(p.v * 3)], 9, 8); if (p.t === 'crystal') L(1.6, 0x8fdcff, 9, 8); if (p.t === 'house' || p.t === 'station') L(2, 0xffc47a, 15, 10, { n: .55 }); if (p.t === 'station') L(3.4, 0xfff0d0, 26, 13, { lz: 8.6 }); if (p.t === 'watch') L(6, 0xffb04a, 26, 16); if (p.t === 'statue') L(1.4, 0x9ff5d8, 14, 10, { lz: 1.6 }); if (p.t === 'lighthouse') L(3, 0xfff0b0, 26, 18, { lz: -4 }); if (p.t === 'note' && !p.empty) L(1.1, 0xffd890, 7, 5); if (p.t === 'camper') L(2, 0xffc47a, 14, 9, { lx: -2.4 }); if (p.t === 'bigsakura') L(3, 0xffa0c0, 24, 13, { lx: 2 }); if (p.t === 'tower') L(1.6, 0x7affc0, 12, 10, { lz: 3 }); if (p.t === 'deck' && p.k === 'heli') L(2, 0xff9a7a, 14, 14); if (p.t === 'vending' || p.t === 'signal') L(1.6, 0xff9a8a, 7, 6); if (p.t === 'grave' && p.v > .6) L(.6, 0xffb04a, 5, 5); }
  terrainChunk(cx, cz) {
    const w = this.w, n = CH + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), ix = []; const x0 = cx * CH, z0 = cz * CH, h = (x, z) => w.H[clamp(z, 0, SIZE) * N + clamp(x, 0, SIZE)];
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const i = z * n + x, X = x0 + x, Z = z0 + z; pos.set([X - HALF, h(X, Z), Z - HALF], i * 3); const a = h(X - 1, Z) - h(X + 1, Z), b = h(X, Z - 1) - h(X, Z + 1), l = Math.hypot(a, 2, b); nor.set([a / l, 2 / l, b / l], i * 3); uv.set([X / SIZE, Z / SIZE], i * 2); if (x < CH && z < CH) ix.push(i, i + n, i + 1, i + 1, i + n, i + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, this.mTer); m.receiveShadow = true; m.castShadow = true; this.root.add(m);
  }
  mesh(b, cast = true, parent = this.root, mat = this.mSolid) { const o = []; if (b.p.length) { const m = new THREE.Mesh(b.solid(), mat); m.castShadow = cast; m.receiveShadow = true; o.push(m); } if (b.cp.length) { const m = new THREE.Mesh(b.cards(), this.mCard); m.customDepthMaterial = this.mCardD; m.castShadow = cast; m.receiveShadow = true; o.push(m); } for (const m of o) parent.add(m); return o; }
  buildChunk(k) {
    const old = this.chunks.get(k); if (old?.props) for (const m of old.props) { this.root.remove(m); m.geometry.dispose(); }
    const b = new Builder(); for (const p of this.byChunk.get(k) || []) if (!p.gone) buildProp(b, p); const e = old || {}; e.props = this.mesh(b); if (!e.decor) e.decor = this.decor(k); this.chunks.set(k, e);
  }
  redecor(x, z) { for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { const k = this.ck(x + a, z + b), e = this.chunks.get(k); if (e?.decor) { for (const m of e.decor) { this.root.remove(m); m.geometry.dispose(); } e.decor = null; if (!this.queue.includes(k)) this.queue.push(k); } } } // dựng lại cỏ để không đâm xuyên sàn nhà
  dirty(p) { const k = this.ck(p.x, p.z); if (this.chunks.has(k) && !this.queue.includes(k)) this.queue.unshift(k); }
  decor(k) {
    const w = this.w, R = rng(k * 991 + 5), b = new Builder(), cx = (k % NC) * CH - HALF, cz = Math.floor(k / NC) * CH - HALF, nz = w.nz, up = [0, 1, 0]; const put = (x, y, z, c, s, sp, wd) => b.card(x, y - .04, z, ...up, c, s, sp, wd, 1);
    const own = w.decks.filter(d => d.own && Math.abs(d.x - cx - CH / 2) < CH && Math.abs(d.z - cz - CH / 2) < CH);
    const n = CH * CH * 2.9; for (let i = 0; i < n; i++) {
      const x = cx + R() * CH, z = cz + R() * CH, r = Math.hypot(x, z); if (r > 288) continue; if (own.some(d => Math.abs(x - d.x) < 1.65 && Math.abs(z - d.z) < 1.65)) continue; const h = w.terrain(x, z), bi = w.biomeAt(x, z), q = w.idx(x, z), r1 = R(), cl = nz.n(x * .17 + 3, z * .17 + 8), cl2 = nz.n(x * .11 + 70, z * .11);
      const reed = h < .22 && h > -.5 && (bi === 6 || w.RDist[q] < 4 && bi !== 2 && bi !== 5); if (reed) { if (r1 < (bi === 6 ? .3 : .5) && cl > .4) put(x, h, z, 0x7f9a4a, .95 + R() * .5, r1 < .16 ? 9 : 1, .07); continue; }
      if (h < .18) { if (bi === 5 && h < -.4 && r1 < .06) put(x, h, z, 0x3f8f6a, .7, 15, .1); continue; }
      if (x > 32.5 && x < 57 && z > 17 && z < 43) { if (w.free(x, z, .2) && Math.sin(z * 4.2) < .5) put(x, h, z, r1 < .5 ? 0xf0cc5c : 0xe0b044, 1.05 + R() * .25, 2, .12); continue; }
      const pd = Math.min(w.PDist[q], w.ADist[q]); if (pd < .25 && r1 > .04 || r < 4.6) continue; const st = w.inStreet(x, z); if (st && (nz.fbm(x * .13 + 5, z * .13) < .6 && r1 > .06)) continue; const slope = Math.abs(w.terrain(x + .7, z) - h) + Math.abs(w.terrain(x, z + .7) - h); if (slope > .9) continue; if (r1 < .5 && !w.free(x, z, -.9)) continue;
      if (bi === 0) { if (r1 < .7) put(x, h, z, 0, .42 + R() * .3 + cl * .2, r1 < .5 ? 0 : 1, .06); else if (cl > .54) put(x, h, z, [0xff7fa8, 0xffffff, 0xffd84e, 0xb49aff, 0xff8f5a][Math.floor(cl2 * 5.99) % 5], .5 + R() * .2, r1 < .85 ? 3 : 4, .07); }
      else if (bi === 1) { if (r1 < .3) put(x, h, z, 0, .4 + R() * .3, 0, .05); else if (r1 < .42 && cl > .48) put(x, h, z, [0xc9843a, 0x8f9a44, 0xb0552e][Math.floor(R() * 3)], .75 + R() * .4, 5, .05); else if (r1 < .6) put(x, h, z, [0xe8653a, 0xf2b63c, 0xc63c34][Math.floor(R() * 3)], .5, 14, .01); else if (r1 < .615) put(x, h, z, 0xe86a4a, .45, 10, 0); }
      else if (bi === 2) { if (r1 < .035) put(x, h, z, 0x8a7a68, .5 + R() * .3, r1 < .02 ? 11 : 1, .06); else if (r1 < .06) put(x, h, z, 0xffffff, .5, 14, 0); }
      else if (bi === 3) { if (r1 < .5) put(x, h, z, 0, .4 + R() * .45, r1 < .3 ? 0 : 1, .06); else if (r1 < .6 && cl > .5) put(x, h, z, [0xffd84e, 0xffffff, 0xff9a5a][Math.floor(cl2 * 3)], .5, 4, .06); else if (r1 < .66) put(x, h, z, 0x86b84e, .7, 5, .05); }
      else if (bi === 4) { if (r1 < .03) put(x, h, z, 0xc9a050, .5 + R() * .35, r1 < .018 ? 1 : 11, .08); else if (r1 < .06) put(x, h, z, 0xb06a44, .45, 14, 0); }
      else if (bi === 5) { if (h > 1.6 && r1 < .6) put(x, h, z, 0, .45 + R() * .35, r1 < .4 ? 0 : 1, .09); else if (r1 < .03) put(x, h, z, 0xfff2e0, .4, 14, 0); else if (h > 1.2 && r1 < .1) put(x, h, z, 0xb8b060, .7, 1, .1); }
      else if (r1 < .5) put(x, h, z, 0, .5 + R() * .45, r1 < .26 ? 0 : 1, .05); else if (r1 < .58) put(x, h, z, 0x5f8a46, .85, 5, .05); else if (r1 < .61 && cl > .4) put(x, h, z, cl2 > .5 ? 0x5affd6 : 0xc08aff, .5, 10, 0);
    }
    const o = this.mesh(b, false); for (const m of o) m.layers.set(1); return o;
  }
  makeDynamic() {
    const w = this.w, D = (o, f) => { this.root.add(o); this.dyn.push({ o, f }); return o; };
    for (const p of w.props) {
      if (p.t === 'windmill') { const b = new Builder(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.bar(Math.sin(a) * 1.7, Math.cos(a) * 1.7, 0, .13, 3.4, .1, 0x5b3c2a, { rz: -a }); for (let k = 0; k < 5; k++) b.bar(Math.sin(a) * (1 + k * .48) + Math.cos(a) * .3, Math.cos(a) * (1 + k * .48) - Math.sin(a) * .3, .05, .62, .4, .05, k % 2 ? 0xfff4de : 0xf2d9b8, { rz: -a }); } const g = new THREE.Group(); this.mesh(b, true, g); const h = new THREE.Group(); h.add(g); h.position.set(p.x + Math.sin(p.rot) * 1.95, p.y + 5.4, p.z + Math.cos(p.rot) * 1.95); h.rotation.y = p.rot; D(h, t => { g.rotation.z = -t * .5; }); }
      if (p.t === 'lighthouse') { const g = new THREE.CylinderGeometry(4.6, .35, 46, 10, 1, true).translate(0, 23, 0).rotateX(Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: .15, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), o = new THREE.Mesh(g, m); o.position.set(p.x, p.y + 11.4, p.z); o.renderOrder = 8; D(o, t => { o.rotation.set(.12, t * .5, 0, 'YXZ'); m.opacity = .03 + .2 * U.uNight.value; }); }
    }
    { // thác nước đổ từ cao nguyên tuyết xuống hồ
      const x = LAKE.x, z = LAKE.z - LAKE.r - 1.2, top = Math.max(2, w.terrain(x, z - 3)) + .15, g = new THREE.PlaneGeometry(6.5, 1, 12, 10); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = a.getY(i) + .5; a.setXYZ(i, a.getX(i), lerp(-.1, top, v), lerp(2.6, -1.6, v * v)); } g.computeVertexNormals();
      const m = new THREE.ShaderMaterial({ side: 2, uniforms: { uTime: U.uTime, uL: { value: this.wfl = new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 v; void main(){v=vec2(position.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v; uniform float uTime; uniform vec3 uL; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} void main(){vec2 q=vec2(floor(v.x*5.),floor(v.y*22.+uTime*13.)); float n=h(vec2(q.x,floor(q.y/5.+h(vec2(q.x,1.))*5.))); vec3 c=n>.62?vec3(.92,.99,1.):n>.3?vec3(.55,.85,.93):vec3(.3,.66,.82); if(v.y<.14)c=vec3(.96,1.,1.); gl_FragColor=vec4(c*uL,1.);}` }); const o = new THREE.Mesh(g, m); o.position.set(x, 0, z); this.root.add(o); this.falls = { x, z: z + 3 };
    }
    { // trực thăng
      const b = new Builder(); b.box(0, .6, 0, 2.2, 1.9, 4.2, 0x5f8a6a, { t: 1 }); b.box(0, .9, 2.2, 1.9, 1.3, .9, 0x3d5566); b.bar(0, 1.9, -3.7, .55, .6, 4, 0x5f8a6a); b.box(0, 1.6, -5.4, .15, 1.6, .9, 0xe2564a); for (const s of [-1, 1]) { b.bar(s * 1, .1, 0, .12, .12, 4, 0x3a4248); b.bar(s * 1, .4, 1, .1, .6, .1, 0x3a4248); b.bar(s * 1, .4, -1, .1, .6, .1, 0x3a4248); b.box(s * 1.11, 1.1, -.2, .03, .9, 1.4, 0xffe2a0, { e: -1 }); } b.box(0, 2.5, 0, .3, .5, .3, 0x3a4248); this.heli = new THREE.Group(); this.mesh(b, true, this.heli); const r = new Builder(); r.bar(0, 0, 0, 9, .07, .34, 0x2b3035); r.bar(0, 0, 0, .34, .07, 9, 0x2b3035); const rg = new THREE.Group(); this.mesh(r, true, rg); rg.position.y = 3; this.heli.add(rg); this.heli.visible = false; this.heliT = 0; D(this.heli, (t, dt) => { rg.rotation.y += dt * 22; if (this.heli.visible) { this.heliT = Math.min(1, this.heliT + dt / 7); const k = 1 - this.heliT, e = k * k; this.heli.position.set(POI.heli[0] + e * 60, w.ground(...POI.heli) + e * 26 + .05, POI.heli[1] - e * 50); this.heli.rotation.set(e * .3, 2.2 + e, 0); } });
    }
    { // chim bay theo bầy
      const b = new Builder(); b.bar(0, 0, 0, .14, .12, .5, 0xffffff); b.bar(0, .02, .3, .08, .08, .14, 0xf2b63c); const wL = new Builder(); wL.bar(.3, 0, 0, .6, .04, .24, 0xf4f6f6); this.birds = []; for (let i = 0; i < 9; i++) { this.birds.push({ a: i * .7, q: rng(i + 3)() }); } const im = (q, n) => { const m = new THREE.InstancedMesh(q.solid(), this.mSolid, n); m.frustumCulled = false; m.castShadow = true; m.count = 0; this.root.add(m); return m; }; this.bBody = im(b, 9); this.bWing = im(wL, 18); this.flock = { x: 0, z: 0, a: 1 };
    }
    { const b = new Builder(); b.rock(0, .35, 0, .5, .35, .5, 0xb08a50, { t: 6 }); for (let i = 0; i < 5; i++) b.bar(0, .35, 0, .9, .05, .05, 0xc9a262, { ry: i, rz: i * .7 }); this.tumble = Array.from({ length: 5 }, (_, i) => { const g = new THREE.Group(), q = new THREE.Group(); this.mesh(b, true, q); q.children.forEach(m => m.position.y = -.35); g.add(q); this.root.add(g); return { g, q, x: 100 + i * 9, z: 40 + i * 13, s: 1 + i * .15 }; }); }
    { const b = new Builder(); buildFire(b); this.campfire = new THREE.Group(); this.mesh(b, true, this.campfire); this.campfire.position.set(0, w.terrain(0, 0), 0); this.root.add(this.campfire); this.addFire(0, w.terrain(0, 0), 0, 1); }
    // đèn dây quanh trại
    const sb = new Builder(); const pts = [[-6, 5], [8, -6], [6, 6], [-7, -8]]; for (let k = 0; k < 4; k++) { const a = pts[k], c = pts[(k + 1) % 4], y = w.terrain(0, 0) + 3; for (let i = 0; i <= 14; i++) { const t = i / 14, x = lerp(a[0], c[0], t), z = lerp(a[1], c[1], t), h = y - Math.sin(t * Math.PI) * .7; sb.box(x, h, z, .11, .15, .11, [0xffd98a, 0xff9ab8, 0x9affd8][i % 3], { e: -2.4 }); sb.bar(x, h + .17, z, .04, .03, .5, 0x3a2f33, { ry: Math.atan2(c[0] - a[0], c[1] - a[1]) }); } sb.box(a[0], w.terrain(a[0], a[1]), a[1], .1, 3.2, .1, 0x5b3c2a); } this.mesh(sb, false);
  }
  addFire(x, y, z, s, id) { const f = { x, y, z, s, id }; this.flames.push(f); const l = { x, y: y + 1.2, z, c: new THREE.Color(0xff8a3a), i: 34 * s, d: 15 * s, n: 0, fl: 1, id }; this.lights.push(l); return f; }
  removeFire(id) { this.flames = this.flames.filter(f => f.id !== id); this.lights = this.lights.filter(l => l.id !== id || id === undefined); }

  initParticles() {
    const n = 460, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { p[i] = Math.random(); r[i] = Math.random(); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 3));
    this.pu = { uC: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uTime: U.uTime, uSw: { value: 1 }, uSz: { value: 2 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uL: { value: new THREE.Color() }, uE: { value: 0 }, uF: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.pu, transparent: true, depthWrite: false, vertexShader: `uniform vec3 uC,uOff,uA,uB,uL; uniform float uTime,uSw,uSz,uE; attribute vec3 aR; varying vec3 vC; varying float vA; void main(){vec3 B=vec3(56.,16.,56.); vec3 p=position*B+uOff*(.6+aR.y*.8)+vec3(sin(uTime*(.6+aR.x)+aR.z*6.),sin(uTime*.9+aR.x*6.)*.4,cos(uTime*(.5+aR.y)+aR.x*6.))*uSw; p=mod(p-uC+B*.5,B)-B*.5+uC+vec3(0.,5.,0.); vA=1.; float bl=uE>0.?smoothstep(-.2,.6,sin(uTime*(1.+aR.z*2.)+aR.x*20.)):1.; vC=mix(uA,uB,step(.5,aR.z))*mix(uL,vec3(2.2),uE)*bl; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=max(1.,floor(uSz*(.7+aR.x*.8)+.5)); if(bl<.05)gl_Position.z=9.;}`, fragmentShader: 'varying vec3 vC; uniform float uF; void main(){gl_FragColor=vec4(vC,uF);}' });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 10; this.scene.add(this.pts); this.pb = null; this.poff = new THREE.Vector3();
  }
  initRain() {
    const n = 520, p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
    this.ru = { uC: this.pu.uC, uTime: U.uTime, uL: this.pu.uL, uK: { value: 0 } }; const m = new THREE.ShaderMaterial({ uniforms: this.ru, transparent: true, depthWrite: false, vertexShader: `uniform vec3 uC; uniform float uTime; attribute float aE; void main(){vec3 B=vec3(48.,20.,48.);vec3 p=position*B+vec3(2.,-22.,1.)*uTime;p=mod(p-uC+B*.5,B)-B*.5+uC+vec3(0.,7.,0.);p+=vec3(-.09,1.,-.045)*aE*.8;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'uniform vec3 uL; uniform float uK; void main(){gl_FragColor=vec4(vec3(.72,.85,1.)*(uL+.25),uK*.55);}' }); this.rainM = new THREE.LineSegments(g, m); this.rainM.frustumCulled = false; this.rainM.renderOrder = 11; this.rainM.visible = false; this.scene.add(this.rainM);
  }
  needReflection(c) { const r = 2, X = Math.floor((c.x + HALF) / 10), Z = Math.floor((c.z + HALF) / 10); for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (this.wet[clamp(Z + z, 0, 59) * 60 + clamp(X + x, 0, 59)]) return true; return false; }

  // c: tâm nhìn, st: {tm, weather, siege}
  update(dt, t, c, st, post, snap) {
    const w = this.w; if (!w) return; U.uTime.value = t; const bi = BIOMES[w.biomeAt(c.x, c.z)], K = 1 - Math.exp(-dt * 1.5); this.biome = bi;
    // tải các mảnh quanh tâm nhìn
    let best = -1, bd = snap ? 62 : 66; if (this.queue.length && !snap) this.buildChunk(this.queue.shift()); else for (let guard = 0; guard < (snap ? 60 : 2); guard++) { best = -1; bd = 64; for (let k = 0; k < NC * NC; k++) if (!this.chunks.has(k)) { const dx = Math.max(0, Math.abs((k % NC + .5) * CH - HALF - c.x) - CH / 2), dz = Math.max(0, Math.abs((Math.floor(k / NC) + .5) * CH - HALF - c.z) - CH / 2), d = Math.hypot(dx, dz); if (d < bd) { bd = d; best = k; } } if (best < 0) break; this.buildChunk(best); }
    // giờ trong ngày
    const T = st.tm; let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] <= T) i++; const A = KEY[i], B = KEY[i + 1], f = clamp((T - A[0]) / (B[0] - A[0]), 0, 1), C = this.col, mix = (o, k) => o.setHex(A[k]).lerp(tmp.setHex(B[k]), f);
    mix(C.sun, 1); mix(C.sky, 3); mix(C.gr, 4); mix(C.far, 5); const dl = this.dl = daylight(T); this.rain += ((st.weather === 'rain' && bi !== 'desert' && bi !== 'snow' ? 1 : 0) - this.rain) * K * .7; this.fogW += ((st.weather === 'fog' ? 1 : 0) - this.fogW) * K * .4; this.storm = (this.storm || 0) + ((st.weather === 'rain' && (bi === 'snow' || bi === 'desert') ? 1 : 0) - (this.storm || 0)) * K * .7;
    const dim = 1 - this.rain * .5 - this.fogW * .3 - this.storm * .25; U.uNight.value = clamp(1 - dl + this.rain * .25 * dl, 0, 1); const blood = st.day % 3 === 0 && dl < .3 ? 1 - dl : 0; this.blood = (this.blood || 0) + (blood - (this.blood || 0)) * K;
    if (this.blood > .01) { C.sun.lerp(tmp.setHex(0xff6a6a), this.blood * .7); C.far.lerp(tmp.setHex(0x3c1026), this.blood * .8); C.sky.lerp(tmp.setHex(0x5c2f58), this.blood * .5); }
    this.sun.color.copy(C.sun); this.sun.intensity = lerp(A[2], B[2], f) * dim * .92; this.hemi.color.copy(C.sky); this.hemi.groundColor.copy(C.gr); this.hemi.intensity = lerp(1.9, 1.35, dl) * (1 - this.rain * .1);
    const day = T > .22 && T < .78, a = day ? (T - .22) / .56 : ((T + .22) % 1) / .44, az = lerp(-1.25, 1.25, a) + .5, el = .5 + Math.sin(a * Math.PI) * .55, L = this.sun, px = 68 / 1536; dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * .75).normalize();
    r3.crossVectors(Y, dir).normalize(); u3.crossVectors(dir, r3); const ca = Math.round(c.dot(r3) / px) * px, cb = Math.round(c.dot(u3) / px) * px, cd = c.dot(dir); if (this.r.shadowMap.needsUpdate = snap || (this.fn = (this.fn || 0) + 1) % 2 === 0) { L.target.position.copy(r3).multiplyScalar(ca).addScaledVector(u3, cb).addScaledVector(dir, cd); L.position.copy(L.target.position).addScaledVector(dir, 75); L.target.updateMatrixWorld(); }
    // không khí từng vùng
    const M = MOOD[bi], v = this.cur.v, tg = [M[0], M[2], M[3], ...M[4], M[5], M[6]]; for (let k = 0; k < tg.length; k++) v[k] += (tg[k] - v[k]) * (snap ? 1 : K); this.cur.far.lerp(tmp.setHex(FARC[bi]), snap ? 1 : K); this.cur.mist.lerp(tmp.setHex(M[1]), snap ? 1 : K);
    const u = post.u; u.uFar.value.copy(this.cur.far).lerp(C.far, .25 + (1 - dl) * .75).multiplyScalar(lerp(.6, 1, dl)); u.uFarA.value = v[0] + this.fogW * .35 + this.storm * .4 + this.rain * .15; const nightMist = (1 - dl) * .22; u.uMist.value.copy(this.cur.mist).multiplyScalar(lerp(.16, .85, dl)).lerp(tmp.setHex(0x3c4f86), (1 - dl) * .5); u.uMistA.value = v[1] + nightMist + this.fogW * .38 + this.rain * .1 + this.storm * .4;
    u.uRay.value = v[2] * dl * (1 - this.rain) * (1 + (T < .36 || T > .66 ? .5 : 0)); u.uRayC.value.copy(C.sun); u.uTint.value.setRGB(lerp(1, v[3], .5 + dl * .5), lerp(1, v[4], .5 + dl * .5), lerp(1, v[5], .5 + dl * .5)); u.uSat.value = v[6] - this.rain * .18; u.uCloud.value = v[7] * (1 - this.rain); u.uP.value.copy(c); u.uExp.value = lerp(1.12, 1, dl);
    U.uWind.value = 1 + this.rain * .9 + this.storm * 1.6 + (bi === 'coast' ? .3 : 0);
    const wu = this.water.material.uniforms; wu.uSun.value.copy(C.sun).multiplyScalar(L.intensity * .28); wu.uAmb.value.copy(C.sky).multiplyScalar(this.hemi.intensity * .42); wu.uRain.value = this.rain; this.pu.uL.value.copy(wu.uSun.value).add(wu.uAmb.value).multiplyScalar(1.05); this.wfl.copy(this.pu.uL.value);
    // hạt không khí
    if (this.pb !== bi) { this.pfade = (this.pfade ?? 0) - dt * 1.6; if (this.pfade <= 0 || snap) { this.pb = bi; const P = PART[bi]; this.pts.geometry.setDrawRange(0, P[0]); this.pu.uA.value.setHex(P[1]); this.pu.uB.value.setHex(P[2]); this.pvel = P[3]; this.pu.uSw.value = P[4]; this.pu.uSz.value = P[5] * post.w / 640; this.pu.uE.value = P[6]; this.pfade = 0; } } else this.pfade = Math.min(1, this.pfade + dt * 1.2); this.pu.uF.value = clamp(this.pfade, 0, 1) * .92; const g = 1 + this.storm * 2.2 + this.rain; this.poff.x += this.pvel[0] * dt * g; this.poff.y += this.pvel[1] * dt; this.poff.z += this.pvel[2] * dt * g; this.pu.uOff.value.copy(this.poff); this.pu.uC.value.copy(c); this.rainM.visible = this.rain > .03; this.ru.uK.value = this.rain;
    // đèn
    const cand = []; for (const l of this.lights) { if (l.p?.gone) continue; const n = l.n === 0 ? .55 + .45 * U.uNight.value : l.n === .55 ? .25 + .75 * U.uNight.value : U.uNight.value; if (n < .05) continue; const d = Math.hypot(l.x - c.x, l.z - c.z); if (d < 34) cand.push([d - l.i * .1, l, n]); } cand.sort((p, q) => p[0] - q[0]); this.pool.forEach((o, k) => { const q = cand[k]; if (!q) { o.intensity = 0; return; } const l = q[1]; let s = 1; if (l.fl === 1) s = .85 + .1 * Math.sin(t * 11 + l.x) + .08 * Math.sin(t * 23); if (l.fl === 2) s = Math.sin(t * 17) * Math.sin(t * 5.3) > .35 ? .15 : 1; o.position.set(l.x, l.y, l.z); o.color.copy(l.c); o.distance = l.d * 1.35; o.intensity = l.i * q[2] * s * smooth(34, 26, Math.hypot(l.x - c.x, l.z - c.z)); });
    for (const d of this.dyn) d.f(t, dt);
    // chim & cỏ lăn
    const F = this.flock; F.x += Math.sin(F.a) * dt * 6; F.z += Math.cos(F.a) * dt * 6; if (Math.hypot(F.x - c.x, F.z - c.z) > 48) { const q = Math.random() * 6.28; F.x = c.x + Math.sin(q) * 42; F.z = c.z + Math.cos(q) * 42; F.a = q + Math.PI + (Math.random() - .5); } const cB = bi === 'coast' || bi === 'meadow' ? 1 : bi === 'swamp' || bi === 'city' ? .5 : .75; let bn = 0; for (const [k, b] of this.birds.entries()) {
      if (dl < .25 || k >= 9 * cB) continue; bv.set(F.x + Math.sin(b.a * 3 + t * .4) * 3 + (k % 3) * 1.6, c.y + 6.5 + b.q * 2.5 + Math.sin(t + b.a) * .4, F.z + Math.cos(b.a * 2 + t * .3) * 3 + k * .7); const fl = Math.sin(t * 9 + b.a * 4) * .75; bm.makeRotationY(F.a).setPosition(bv); this.bBody.setMatrixAt(bn, bm);
      this.bWing.setMatrixAt(bn * 2, bw.makeRotationZ(fl).premultiply(bm)); this.bWing.setMatrixAt(bn * 2 + 1, bw.makeRotationY(Math.PI).multiply(bx.makeRotationZ(fl)).premultiply(bm)); bn++;
    } this.bBody.count = bn; this.bWing.count = bn * 2; this.bBody.visible = this.bWing.visible = bn > 0; this.bBody.instanceMatrix.needsUpdate = this.bWing.instanceMatrix.needsUpdate = true;
    for (const b of this.tumble) { b.x += dt * 3.2 * b.s; b.z += dt * 1.1; if (Math.hypot(b.x - c.x, b.z - c.z) > 40) { b.x = c.x - 34 + Math.random() * 6; b.z = c.z + (Math.random() - .5) * 46; } const h = w.terrain(b.x, b.z), ok = w.biomeAt(b.x, b.z) === 4 && h < 6; b.g.visible = ok; if (ok) { b.g.position.set(b.x, h + .4 + Math.abs(Math.sin(t * 3.4 * b.s)) * .5, b.z); b.q.rotation.z = -t * 4 * b.s; } }
    if (st.phase === 'evac' || st.phase === 'won') this.heli.visible = true; else { this.heli.visible = false; this.heliT = 0; }
  }
}
function buildFire(b) { for (let i = 0; i < 9; i++) b.rock(Math.sin(i * .7) * .8, .06, Math.cos(i * .7) * .8, .24, .2, .24, 0x8d9494, { ry: i, t: 1 }); for (let i = 0; i < 5; i++) b.bar(0, .2, 0, .15, .15, 1.2, 0x4a3226, { ry: i * .63, rx: .28 }); b.box(0, .06, 0, .5, .12, .5, 0xff7a2a, { e: 2 }); for (const s of [-1, 1]) b.box(s * 1.05, 0, 0, .08, 1.35, .08, 0x5b3c2a); b.bar(0, 1.35, 0, 2.3, .08, .08, 0x5b3c2a); b.cyl(0, .8, 0, .2, .26, .32, 0x3a4248, { n: 8 }); b.bar(0, 1.22, 0, .03, .25, .03, 0x3a4248); }
const tmp = new THREE.Color(), dir = new THREE.Vector3(), r3 = new THREE.Vector3(), u3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const bv = new THREE.Vector3(), bm = new THREE.Matrix4(), bw = new THREE.Matrix4(), bx = new THREE.Matrix4();
