// Sinh thế giới tất định từ seed: server dùng để va chạm / AI, client dùng để vẽ.
import { NOTES } from './story.js';
export const SIZE = 600, HALF = 300, EDGE = 281, N = SIZE + 1, WADE = 1.15, LEDGE = .34;
export const BIOMES = ['meadow', 'forest', 'snow', 'city', 'desert', 'coast', 'swamp'];
export const BIOME_NAMES = {
  meadow: ['Đồng Hoa Anh Đào', 'Nơi cuối cùng còn bình yên'],
  forest: ['Rừng Thu Lửa', 'Lá đỏ che kín dấu chân'],
  snow: ['Đỉnh Tuyết Câm', 'Lạnh thấu xương - hãy giữ ấm'],
  city: ['Phố Dây Leo', 'Thiên nhiên đã đòi lại tất cả'],
  desert: ['Hẻm Cát Đỏ', 'Nắng cháy da - mang theo nước'],
  coast: ['Bờ Biển Lặng', 'Hải đăng vẫn còn quay'],
  swamp: ['Đầm Nấm Sáng', 'Khí độc bốc lên từ bùn'],
};
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function makeNoise(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const n = (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = h(X, Y), b = h(X + 1, Y), c = h(X, Y + 1), d = h(X + 1, Y + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y) => n(x, y) * .55 + n(x * 2.1 + 9, y * 2.1 + 4) * .3 + n(x * 4.3 + 3, y * 4.3 + 7) * .15;
  return { h, n, fbm };
}

// r: bán kính va chạm, o: khoảng trống cần, hp/y: chặt được, g: hái được, loot: lục được
export const PD = {
  oak: { r: .4, o: 1.9, h: 4, hp: 6, y: { wood: 4 } }, birch: { r: .3, o: 1.6, h: 4, hp: 5, y: { wood: 3 } },
  pine: { r: .4, o: 1.8, h: 4, hp: 6, y: { wood: 4 } }, spruce: { r: .42, o: 1.9, h: 4, hp: 7, y: { wood: 5 } },
  sakura: { r: .45, o: 2.6, h: 4, hp: 8, y: { wood: 4 } }, bigsakura: { r: 1.2, o: 6, h: 6 },
  palm: { r: .3, o: 2, h: 4, hp: 5, y: { wood: 3 } }, dead: { r: .35, o: 1.6, h: 3, hp: 4, y: { wood: 3 } },
  willow: { r: .5, o: 2.8, h: 4, hp: 8, y: { wood: 5 } }, cactus: { r: .35, o: 1.6, h: 3, hp: 4, y: { water: 1 } },
  shroom: { r: .4, o: 2, h: 3, hp: 5, y: { mushroom: 2, herb: 1 } }, log: { r: 0, box: [1.7, .4], o: 1.8, h: .8, hp: 5, y: { wood: 4 } },
  rock: { r: .75, o: 1.3, h: 1, hp: 6, y: { stone: 4 } }, boulder: { r: 1.7, o: 2.4, h: 2.4 }, crystal: { r: .7, o: 1.5, h: 2, hp: 6, y: { stone: 5 } },
  bush: { r: 0, o: 1, g: { berry: 3 } }, herb: { r: 0, o: .8, g: { herb: 2 } }, fungus: { r: 0, o: .8, g: { mushroom: 2 } },
  twig: { r: 0, o: .55, g: { stick: 2 } }, pebble: { r: 0, o: .5, g: { stone: 2 } }, flax: { r: 0, o: .6, g: { fiber: 2 } },
  crate: { r: 0, box: [.5, .4], o: 1, h: .8, loot: 1 }, locker: { r: 0, box: [.45, .35], o: .8, h: 1.8, loot: 1, hide: 1 }, cellar: { r: 0, box: [1, .8], o: 2.2, h: .7, hide: 1 }, note: { r: 0, o: .5, note: 1 }, bed: { r: 0, o: 0, use: 1 }, radio: { r: 0, o: 0, use: 1 }, safe: { r: 0, box: [.45, .4], o: 1, h: .95, loot: 1 }, fuel: { r: .36, o: .8, h: 1.25 }, fridge: { r: 0, box: [.45, .4], o: .8, h: 1.8, loot: 1 },
  car: { r: 0, box: [1.05, 2.2], o: 2.6, h: 1.5, loot: 1 }, van: { r: 0, box: [1.15, 2.7], o: 3, h: 2.3, loot: 1 }, bus: { r: 0, box: [1.4, 4.6], o: 5, h: 2.8, loot: 1 },
  barrel: { r: .35, o: .7, h: 1 }, tire: { r: .5, o: .8, h: .5 }, lamp: { r: .15, o: .6, h: 5 }, hydrant: { r: .2, o: .5, h: .8 }, signal: { r: .15, o: .6, h: 5 },
  sign: { r: .12, o: .6, h: 2 }, billboard: { r: 0, box: [2.6, .25], o: 3, h: 5 }, fence: { r: 0, box: [1.5, .12], o: .5, h: 1 }, scare: { r: .2, o: .8, h: 2 },
  hay: { r: .8, o: 1.1, h: 1.3 }, well: { r: 1, o: 1.6, h: 1 }, grave: { r: 0, box: [.4, .15], o: .7, h: 1 }, statue: { r: 1, o: 2, h: 4 }, pillar: { r: .5, o: 1, h: 3 },
  bones: { r: 0, o: 2.4 }, pump: { r: 0, box: [.9, 2.2], o: 3, h: 3 }, windmill: { r: 1.7, o: 4, h: 9 }, lighthouse: { r: 2.7, o: 4, h: 14 },
  tower: { r: 0, box: [1.7, 1.7], o: 3, h: 20 }, watch: { r: 0, o: 3, h: 7 }, plane: { r: 0, o: 8 }, ship: { r: 0, box: [3.2, 7.5], o: 8, h: 4 },
  umbrella: { r: .1, o: 1.5, h: 2 }, boat: { r: 0, box: [.8, 1.8], o: 2, h: .7 }, tent0: { r: 1.2, o: 2, h: 1.6 }, snowman: { r: .5, o: 1, h: 1.5 },
  house: { r: 0, o: 0 }, block: { r: 0, o: 0 }, station: { r: 0, o: 0 }, deck: { r: 0, o: 0 }, camper: { r: 0, box: [1.4, 3], o: 4, h: 2.6 }, cone: { r: 0, o: .4 }, vending: { r: 0, box: [.5, .4], o: .8, h: 1.9, loot: 1 },
};

const PATHS = [
  { k: 'snow', w: 1.7, p: [[2, -12], [10, -55], [18, -105], [10, -150], [4, -190], [2, -216]] },
  { k: 'city', w: 3.6, road: 1, p: [[14, -6], [52, -26], [95, -55], [125, -80], [146, -100]] },
  { k: 'desert', w: 1.8, p: [[14, 6], [56, 26], [105, 58], [148, 86], [170, 94]] },
  { k: 'coast', w: 1.7, p: [[0, 14], [8, 60], [-4, 110], [6, 160], [14, 192], [32, 212], [42, 228]] },
  { k: 'swamp', w: 1.7, p: [[-12, 6], [-60, 22], [-110, 50], [-148, 84], [-169, 94]] },
  { k: 'forest', w: 1.7, p: [[-12, -4], [-65, -26], [-115, -62], [-148, -90], [-170, -98]] },
  { k: 'a', w: 1.5, p: [[204, -68], [204, -36], [194, 20], [174, 92]] },
  { k: 'b', w: 1.4, p: [[-166, -106], [-144, -122], [-110, -165], [-50, -205], [0, -216]] },
  { k: 'c', w: 1.4, p: [[-166, 102], [-140, 112], [-105, 165], [-35, 188], [14, 192]] },
  { k: 'd', w: 1.4, p: [[-115, -62], [-128, -5], [-110, 50]] },
  { k: 'e', w: 1.4, p: [[95, -55], [118, 0], [105, 58]] },
];
// mỗi khu xa trại được dời nguyên cụm ra ngoài theo hướng của nó
const O = { snow: [0, -78], city: [62, -36], desert: [68, 38], coast: [8, 80], swamp: [-68, 38], forest: [-66, -40] };
const RIVER = [[-33, -116], [-45, -75], [-58, -30], [-45, 22], [-57, 75], [-45, 135], [-36, 188], [-39, 248]];
export const LAKE = { x: -33, z: -120, r: 20 };
export const POI = { camp: [0, 0], tower: [-4, -228], heli: [24, -210], forest: [-174, -104], city: [189, -115], desert: [176, 98], coast: [44, 236], swamp: [-174, 100] };
export const PART_POS = { forest: [-174, -100.5], city: [189, -115], desert: [171.5, 100], coast: [44, 231.5], swamp: [-174, 96] };
export const STREET_X = [144, 174, 204, 234], STREET_Z = [-130, -100, -70];

function spline(p, step = 1.2) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    for (let j = 0; j < n; j++) {
      const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]); return out;
}

export function makeWorld(seed) {
  const R = rng(seed), nz = makeNoise(seed);
  const H = new Float32Array(N * N), W = BIOMES.map(() => new Float32Array(N * N));
  const PDist = new Float32Array(N * N).fill(99), ADist = new Float32Array(N * N).fill(99), RDist = new Float32Array(N * N).fill(99);
  const idx = (x, z) => clamp(Math.round(z + HALF), 0, SIZE) * N + clamp(Math.round(x + HALF), 0, SIZE);
  const stamp = (F, pts, off, rad) => {
    for (const [px, pz] of pts) for (let z = Math.max(0, Math.floor(pz + HALF - rad)); z <= Math.min(SIZE, pz + HALF + rad); z++)
      for (let x = Math.max(0, Math.floor(px + HALF - rad)); x <= Math.min(SIZE, px + HALF + rad); x++) {
        const d = Math.hypot(x - HALF - px, z - HALF - pz) - off, i = z * N + x; if (d < F[i]) F[i] = d;
      }
  };
  const paths = PATHS.map(p => ({ ...p, s: spline(p.p) })), river = spline(RIVER);
  for (const p of paths) stamp(p.road ? ADist : PDist, p.s, p.w, 10);
  stamp(RDist, river, 4.2, 14); stamp(RDist, [[LAKE.x, LAKE.z]], LAKE.r, LAKE.r + 10);

  // --- công trình cố định (cần san nền trước)
  const bld = [];
  const C = (k, t, x, z, ...o) => B(t, x + O[k][0], z + O[k][1], ...o);
  const B = (t, x, z, rot, w, d, h, style, x2) => { const b = { t, x, z, rot, w, d, h, style, ...x2 }; bld.push(b); return b; };
  B('house', 26, -24, 2, 9, 8, 4, 'barn'); B('house', 27, 27, 3, 8, 7, 3, 'farm');
  C('forest', 'house', -92, -80, 0, 7, 6.4, 2.9, 'cabin'); C('forest', 'house', -124, -46, 1, 7, 6.4, 2.9, 'cabin'); C('forest', 'house', -130, -92, 0, 7, 6.4, 2.9, 'cabin');
  C('snow', 'house', -22, -148, 1, 7.4, 6.6, 2.9, 'snowcabin'); C('snow', 'house', 12, -156, 0, 9, 7, 3, 'station'); C('snow', 'house', 42, -112, 3, 7, 6.4, 2.9, 'snowcabin');
  C('desert', 'station', 84, 34, 0, 10, 7, 3, 'gas'); C('desert', 'house', 128, 80, 3, 8, 7, 3, 'shack'); C('desert', 'house', 96, 88, 2, 7, 6.4, 2.9, 'shack');
  C('coast', 'house', -14, 104, 0, 6.6, 6, 2.8, 'beach'); C('coast', 'house', 50, 112, 0, 6.6, 6, 2.8, 'beach'); C('coast', 'house', 78, 104, 0, 6.6, 6, 2.8, 'beach');
  C('swamp', 'house', -124, 76, 1, 6.6, 6.2, 2.8, 'hut'); C('swamp', 'house', -84, 86, 2, 6.6, 6.2, 2.8, 'hut'); C('swamp', 'house', -132, 44, 0, 6.6, 6.2, 2.8, 'hut');
  // xóm nhỏ trên đường đi, giữa trại và các khu xa
  B('house', -96, -80, 1, 7, 6.4, 2.9, 'cabin'); B('house', -146, -34, 1, 7, 6.4, 2.9, 'cabin'); B('house', 40, -132, 3, 7, 6.4, 2.9, 'snowcabin'); B('house', -28, -170, 1, 7.4, 6.6, 2.9, 'snowcabin');
  B('house', 74, -74, 0, 8, 7, 3, 'farm'); B('house', 94, -22, 1, 8, 7, 3, 'farm'); B('house', 140, -16, 0, 9, 8, 3.4, 'shop'); B('house', 84, 78, 2, 7, 6.4, 2.9, 'shack'); B('house', 142, 36, 3, 8, 7, 3, 'shack');
  B('house', -16, 128, 1, 6.6, 6, 2.8, 'beach'); B('house', 38, 138, 3, 6.6, 6, 2.8, 'beach'); B('house', -88, 74, 2, 6.6, 6.2, 2.8, 'hut'); B('house', -150, 30, 1, 6.6, 6.2, 2.8, 'hut');
  // khu phố
  const cityOK = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x) * 57.3; return x > 114 && z > -160 && z < -40 && r > 118 && r < 258 && a > -56 && a < -8; };
  const cx = [129, 159, 189, 219, 249], cz = [-145, -115, -85, -55];
  let bi = 0;
  for (const x of cx) for (const z of cz) {
    if (!cityOK(x, z) || x === 129 && z === -85) continue; // chừa lối cho đường nhựa vào phố
    if (x === 189 && z === -115) { B('house', x, z, 0, 15, 12, 3.6, 'hospital'); continue; }
    const k = bi++ % 5;
    if (k === 1) { B('house', x - 4, z - 3, 0, 9, 8, 3.4, 'shop'); B('block', x + 6, z + 4, 0, 6, 9, 6 + R() * 3, 'brick'); }
    else if (k === 3) { B('house', x + 4, z + 3, 2, 10, 8, 3.4, 'market'); B('block', x - 6, z - 3, 0, 6, 11, 7, 'office'); }
    else if (k === 4) { B('block', x - 5, z, 0, 7.5, 15, 5 + R() * 3, 'brick'); B('block', x + 5, z - 3, 0, 7.5, 9, 9 + R() * 3, 'office'); }
    else B('block', x, z, 0, 13 + R() * 3, 12 + R() * 3, 7 + R() * 5, k ? 'office' : 'brick');
  }

  // --- trọng số vùng & độ cao
  const flat = bld.filter(b => b.style === 'shack' || b.style === 'gas');
  const sect = [[1, 210], [2, -90], [3, -30], [4, 30], [5, 90], [6, 150]];
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const i = iz * N + ix, x = ix - HALF, z = iz - HALF;
    if (x * x + z * z > 9e4) { H[i] = 22; W[1][i] = 1; continue; } const wx = x + (nz.fbm(x * .03, z * .03) - .5) * 34, wz = z + (nz.fbm(x * .03 + 50, z * .03 + 50) - .5) * 34;
    const wr = Math.hypot(wx, wz), a = Math.atan2(wz, wx) * 57.29578, r = Math.hypot(x, z);
    const m = 1 - smooth(62, 78, wr); let sum = m; W[0][i] = m;
    for (const [b, c] of sect) { const da = Math.abs(((a - c) % 360 + 540) % 360 - 180), w = smooth(-7, 7, (30 - da) / 57.3 * wr) * (1 - m); W[b][i] = w; sum += w; }
    for (let b = 0; b < 7; b++) W[b][i] /= sum || 1;
    const f = nz.fbm(x * .035 + 7, z * .035), f2 = nz.fbm(x * .09, z * .09 + 20), pd = Math.min(PDist[i], ADist[i]), off = smooth(1, 6, pd);
    let dry = 1; if (W[4][i] > .001) for (const b of flat) dry *= smooth(9, 14, Math.hypot(x - b.x, z - b.z)); const mesa = W[4][i] <= .001 || r < 88 ? 0 : smooth(.6, .635, nz.fbm(x * .045 + 31, z * .045 + 77)) * off * smooth(88, 102, r) * smooth(12, 18, Math.hypot(x - 176, z - 98)) * dry;
    let h = W[0][i] * (1.6 + f * 1.4) + W[1][i] * (1.4 + f * 5.5 * (.35 + .65 * off) + f2) + W[2][i] * (1.7 + 6 * smooth(105, 165, r) + f * 3.2 * (.4 + .6 * off))
      + W[3][i] * (2.1 + f2 * .25) + W[4][i] * (1.6 + f * 2 + f2 * .8 + mesa * (6 + f2 * 2)) + W[5][i] * lerp(1.7 + f * .7, -4.2, smooth(202, 240, r + (f2 - .5) * 14))
      + (W[6][i] <= 0 ? 0 : W[6][i]) * clamp(W[6][i] <= .001 ? 0 : .55 + (nz.fbm(x * .075, z * .075 + 90) - .5) * 5, -.75, 1.5);
    if (W[6][i] > .4 && pd < 3) h = Math.max(h, lerp(.55, h, smooth(0, 3, pd)));
    if (W[5][i] > .2) { h = lerp(3, h, smooth(9, 17, Math.hypot(x - 44, z - 236))); if (pd < 4 && r > 185) h = Math.max(h, lerp(1.5, h, smooth(.5, 4, pd))); }
    const rd = RDist[i]; if (rd < 6) h = lerp(rd < -9 ? -1.7 : lerp(-.35, -.8, smooth(0, -4, rd)), h, smooth(-1, 3.4, rd));
    h = lerp(1.9, h, smooth(13, 22, r));
    for (const [px, pz, pr, ph] of [[24, -210, 8, 8.6], [-4, -228, 8, 8.8], [176, 98, 9, 2.6], [-174, 100, 8, .9], [-174, -104, 6, 4]]) { const d = Math.hypot(x - px, z - pz); if (d < pr + 7) h = lerp(ph, h, smooth(pr, pr + 7, d)); }
    if (r > 262) h += smooth(262, 287, r) * (1 - smooth(.15, .6, W[5][i])) * (11 + nz.fbm(x * .06, z * .06) * 16);
    H[i] = h;
  }
  for (const b of bld) { // san phẳng nền nhà
    const hw = (b.rot & 1 ? b.d : b.w) / 2 + 1.2, hd = (b.rot & 1 ? b.w : b.d) / 2 + 1.2, base = Math.max(.7, H[idx(b.x, b.z)]); b.y = base;
    for (let z = Math.floor(b.z - hd - 5); z <= b.z + hd + 5; z++) for (let x = Math.floor(b.x - hw - 5); x <= b.x + hw + 5; x++) {
      const d = Math.max(Math.abs(x - b.x) - hw, Math.abs(z - b.z) - hd); if (d < 5) { const i = idx(x, z); H[i] = lerp(base, H[i], smooth(0, 5, d)); }
    }
  }
  const samp = (F, x, z) => {
    x = clamp(x + HALF, 0, SIZE - .001); z = clamp(z + HALF, 0, SIZE - .001); const X = x | 0, Z = z | 0, u = x - X, v = z - Z, i = Z * N + X;
    return (F[i] * (1 - u) + F[i + 1] * u) * (1 - v) + (F[i + N] * (1 - u) + F[i + N + 1] * u) * v;
  };
  const terrain = (x, z) => samp(H, x, z);
  const BM = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) { let b = 0; for (let k = 1; k < 7; k++) if (W[k][i] > W[b][i]) b = k; BM[i] = b; }
  const biomeAt = (x, z) => BM[idx(x, z)];
  const inStreet = (x, z) => cityOK(x, z) && (STREET_X.some(s => Math.abs(x - s) < 4.5) || STREET_Z.some(s => Math.abs(z - s) < 4.5));

  // --- vật thể & va chạm
  const props = [], cells = new Map(), occ = new Map(), decks = [], doors = [];
  const key = (x, z) => (Math.floor((z + HALF) / 4) + 8) * 256 + Math.floor((x + HALF) / 4) + 8;
  // độ cao mặt đứng được của từng vật (đo theo hình), lz = toạ độ dọc thân vật
  const STAND = { crate: () => .82, log: () => .72, rock: () => .9, boulder: () => 2.6, hay: () => 1.38, tire: () => .48, barrel: () => .95, boat: () => .46, camper: () => 2.68, bus: () => 2.42, car: z => Math.abs(z) < 1.3 ? 1.63 : .92, van: z => z < 1.5 ? 2.38 : 1.1 };
  const topOf = (c, x, z) => c.y + (c.st ? c.st(clamp((x - c.x) * (c.s || 0) + (z - c.z) * (c.c ?? 1), -9, 9)) * c.k : c.h);
  function addCol(c) {
    c.y ??= ground(c.x, c.z);
    const e = c.r || Math.hypot(c.hw, c.hd); c.on = true;
    for (let z = Math.floor((c.z - e + HALF) / 4); z <= Math.floor((c.z + e + HALF) / 4); z++) for (let x = Math.floor((c.x - e + HALF) / 4); x <= Math.floor((c.x + e + HALF) / 4); x++) {
      const k = (z + 8) * 256 + x + 8; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(c);
    }
    return c;
  }
  const free = (x, z, r) => {
    for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { const l = occ.get(key(x + dx * 4, z + dz * 4)); if (l) for (const o of l) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + r) ** 2) return false; }
    for (const b of bld) { const hw = (b.rot & 1 ? b.d : b.w) / 2 + r, hd = (b.rot & 1 ? b.w : b.d) / 2 + r; if (Math.abs(x - b.x) < hw && Math.abs(z - b.z) < hd + .6) return false; }
    return true;
  };
  const claim = (x, z, r) => { const k = key(x, z); let l = occ.get(k); if (!l) occ.set(k, l = []); l.push([x, z, r]); };
  function add(t, x, z, o = {}) {
    const d = PD[t], p = { id: props.length, t, x, z, y: o.y ?? terrain(x, z), rot: o.rot ?? R() * 6.283, s: o.s ?? 1, v: o.v ?? R(), ...o, b: biomeAt(x, z) };
    p.col = []; props.push(p); if (d.o) claim(x, z, d.o * p.s);
    if (d.r) p.col.push(addCol({ x, z, r: d.r * p.s, h: d.h * p.s, id: p.id, y: p.y, st: STAND[t], k: p.s }));
    if (d.box) p.col.push(addCol({ x, z, hw: d.box[0] * p.s, hd: d.box[1] * p.s, c: Math.cos(p.rot), s: Math.sin(p.rot), h: d.h, id: p.id, y: p.y, st: STAND[t], k: p.s }));
    return p;
  }
  const local = (p, lx, lz) => { const c = Math.cos(p.rot), s = Math.sin(p.rot); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
  const addBox = (p, lx, lz, hw, hd, h) => { const [x, z] = local(p, lx, lz); p.col.push(addCol({ x, z, hw, hd, c: Math.cos(p.rot), s: Math.sin(p.rot), h, id: p.id, wl: h >= 2 })); };
  const addDeck = (p, lx, lz, hw, hd, y) => { const [x, z] = local(p, lx, lz); decks.push({ x, z, hw, hd, c: Math.cos(p.rot), s: Math.sin(p.rot), y }); };

  for (const b of bld) {
    const rot = b.rot * Math.PI / 2, p = add(b.t, b.x, b.z, { ...b, rot, bd: 1, y: b.y }), w = b.w / 2, d = b.d / 2;
    if (b.t === 'block') { addBox(p, 0, 0, w, d, 9); continue; }
    addDeck(p, 0, 0, w, d, b.y + .18);
    const T = .18, gap = b.w > 12 ? 1.6 : 1.05;
    addBox(p, 0, -d + T, w, T, 3); addBox(p, -w + T, 0, T, d, 3); addBox(p, w - T, 0, T, d, 3);
    const seg = (w - gap) / 2; addBox(p, -gap - seg, d - T, seg, T, 3); addBox(p, gap + seg, d - T, seg, T, 3);
    { const [x, z] = local(p, 0, d - T), D0 = { i: doors.length, x, z, rot, gap, y: b.y + .16, style: b.style, hx: b.x, hz: b.z, hw: w, hd: d, s: b.style === 'hospital' || p.v < .25 ? 0 : 1 }; D0.col = addCol({ x, z, hw: gap, hd: .15, c: Math.cos(rot), s: Math.sin(rot), h: 3, wl: true }); D0.col.on = false; doors.push(D0); }
    const inside = (t, lx, lz, r = 0) => { const [x, z] = local(p, lx, lz); add(t, x, z, { rot: rot + r, y: b.y + .18 }); };
    inside('locker', -w + .8, -d + .75); inside('crate', w - 1, -d + .9); if (['shop', 'market', 'hospital', 'station', 'gas'].includes(b.style)) inside('fridge', 0, -d + .75);
    const flat = ['shop', 'market', 'hospital', 'gas', 'station'].includes(b.style); if (flat) { inside('safe', w - .85, b.style === 'hospital' ? 3.4 : .8, -1.57); } else { const [x, z] = local(p, -b.w * .2, -b.d * .28); add('bed', x, z, { rot, y: b.y + .18 }); if (p.v < .55) { const [a, c] = local(p, b.w * .2 - .28, .2); add('radio', a, c, { rot, y: b.y + .86, v: .2 }); } }
    if (b.style === 'hospital') { for (const i of [0, 2]) { const [x, z] = local(p, 4.2 + i * .9, -4.2); add('bed', x, z, { rot, y: b.y + .18 }); } addBox(p, -3.2, 1, .15, 2.6, 3); addBox(p, 3.2, 1, .15, 2.6, 3); inside('locker', -w + .8, 1, 1.57); inside('locker', w - .8, 1, -1.57); inside('crate', -5, 3.6); }
  }

  // trại & các điểm mốc
  add('bigsakura', -7, -8, { rot: 0 }); add('camper', 8, -6, { rot: .5 }); add('tent0', 6, 6, { rot: 2.4 }); add('tent0', -6, 5, { rot: -2.2, v: .2 }); add('well', 0, 11.5, { rot: 0 });
  add('log', 2.6, -2.8, { rot: -.6 }); add('log', -3, 2.4, { rot: .7 + 1.57 }); add('crate', 9.5, 1, { rot: .3 }); add('crate', -9.5, -1, { rot: 1.3 }); add('barrel', 10.6, .4); add('sign', 11, -9, { rot: -.6 });
  add('windmill', 40, 6, { rot: -.8 }); add('scare', 38, 34); for (let i = 0; i < 7; i++) add('hay', 33 + (i % 3) * 3.2, -29 + Math.floor(i / 3) * 3, { s: .9 });
  for (const [x0, z0, x1, z1] of [[31, 16, 58, 16], [58, 16, 58, 44], [31, 44, 58, 44]]) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 3); for (let i = 0; i < n; i++) if (R() > .16) { const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); if (free(x, z, .3) && samp(PDist, x, z) > .8) add('fence', x, z, { rot: x0 === x1 ? 1.5708 : 0 }); } }
  NOTES.forEach((n, i) => { let [x, z] = n.at || [0, 0], y; if (n.house) { const h = props.find(q => q.bd && q.x === n.house[0] && q.z === n.house[1]); [x, z] = local(h, n.house[2], n.house[3]); y = h.y + .18; } add('note', x, z, { rot: .4 + i, v: .5, n: i, ...(y ? { y } : {}) }); });
  add('radio', -2.4, -4.6, { rot: .5, v: .9 }); for (const [x, z] of [[145.6, 80], [146.5, 80.7], [158.8, 79.6]]) add('fuel', x, z);
  for (const [x, z] of [[-17, 13], [19, -13]]) add('cellar', x, z, { rot: x > 0 ? -.9 : .8, v: .5 });
  const w = add('watch', ...POI.forest, { rot: 0 }); for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) p4(w, a, b);
  function p4(p, a, b) { const [x, z] = local(p, a, b); p.col.push(addCol({ x, z, r: .28, h: 5, id: p.id })); }
  add('tower', ...POI.tower, { rot: 0 }); add('snowman', 8, -219); add('tent0', 14, -218, { v: .5 }); add('crate', 16.5, -220);
  const hp = add('deck', ...POI.heli, { rot: 0, k: 'heli', y: terrain(...POI.heli) }); addDeck(hp, 0, 0, 6, 6, hp.y + .25);
  const pl = add('plane', ...POI.desert, { rot: .7 }); addBox(pl, 0, -6, 1.9, 4.2, 3); addBox(pl, 0, 5.5, 1.9, 3, 3); addBox(pl, 5.5, -3.4, 3.6, 1.1, .7); addBox(pl, -5, -3.4, 3.2, 1.1, .7);
  add('crate', 172, 104); add('crate', 181, 93); add('locker', 183.5, 100);
  add('lighthouse', 44, 236, { rot: 0 }); add('crate', 48, 232); add('crate', 40, 233);
  const sh = add('ship', -62, 208, { rot: 1.1, y: -.6 }); sh.y = -.5; add('crate', -54, 201); add('crate', -67, 199);
  const pier = add('deck', 16, 222, { rot: 0, k: 'pier', w: 3, d: 26, y: 1.25 }); addDeck(pier, 0, 0, 1.5, 13, 1.25); add('crate', 16, 233.5, { y: 1.25 });
  add('statue', ...POI.swamp, { rot: .3 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; const x = -174 + Math.cos(a) * 7.5, z = 100 + Math.sin(a) * 7.5; if (samp(PDist, x, z) > .6) add('pillar', x, z, { s: 1 }); } add('crate', -177, 97);
  for (const [x, z] of [[190, 74], [208, 90], [160, 114], [112, 84]]) if (free(x, z, 3)) add('pump', x, z);
  // cầu
  const bridges = [];
  for (const p of paths) { let best = 9, at = -1; p.s.forEach((q, i) => { for (const v of river) { const d = Math.hypot(q[0] - v[0], q[1] - v[1]); if (d < best) { best = d; at = i; } } }); if (best < 1.5) { const a = p.s[Math.max(0, at - 5)], c = p.s[Math.min(p.s.length - 1, at + 5)], q = p.s[at]; bridges.push([q[0], q[1], Math.atan2(c[0] - a[0], c[1] - a[1])]); } }
  for (const [x, z, rot] of bridges) {
    const e = 9.6, sx = Math.sin(rot) * e, cz2 = Math.cos(rot) * e, y = Math.max(terrain(x + sx, z + cz2), terrain(x - sx, z - cz2), 1.1) + .06;
    const p = add('deck', x, z, { rot, k: 'bridge', w: 3.6, d: 20, y }); addDeck(p, 0, 0, 1.8, 10, y); addBox(p, -1.75, 0, .12, 8.2, 1); addBox(p, 1.75, 0, .12, 8.2, 1);
    for (let i = -8; i <= 8; i += 3) claim(x + sx / 9.6 * i, z + cz2 / 9.6 * i, 2.4);
  }
  claim(0, 0, 3); claim(24, -210, 7); claim(-4, -224, 4);

  // vật dụng đường phố
  for (const sx of STREET_X) for (let z = -156; z < -40; z += 13) if (cityOK(sx, z) && !STREET_Z.some(s => Math.abs(s - z) < 6)) { if (free(sx + 5.1, z, .5)) add('lamp', sx + 5.1, z, { rot: Math.PI, v: R() }); if (R() < .75) { const x = sx + (R() < .5 ? -2 : 2); if (free(x, z + 4, 2.4)) add(R() < .2 ? 'van' : 'car', x, z + 4, { rot: (R() - .5) * .9 + (R() < .5 ? Math.PI : 0) }); } }
  for (const sz of STREET_Z) for (let x = 118; x < 258; x += 13) if (cityOK(x, sz) && !STREET_X.some(s => Math.abs(s - x) < 6)) { if (free(x, sz + 5.1, .5)) add('lamp', x, sz + 5.1, { rot: Math.PI / 2, v: R() }); if (R() < .65) { const z = sz + (R() < .5 ? -2 : 2); if (free(x + 4, z, 2.4)) add('car', x + 4, z, { rot: 1.57 + (R() - .5) * .9 }); } }
  for (const x of STREET_X) for (const z of STREET_Z) if (cityOK(x, z)) { if (free(x + 5.2, z + 5.2, .5)) add('signal', x + 5.2, z + 5.2, { rot: 0 }); if (free(x - 5.2, z - 5.2, .4)) add('hydrant', x - 5.2, z - 5.2); for (let i = 0; i < 3; i++) { const a = x + R() * 6 - 3, b = z + R() * 6 - 3; if (free(a, b, .3)) add('cone', a, b); } }
  add('bus', 158, -99, { rot: 1.75 }); add('billboard', 112, -56, { rot: .7 }); add('billboard', 182, -58, { rot: 0, v: .8 }); add('billboard', 74, 52, { rot: -.6, v: .5 });
  for (let i = 0; i < 34; i++) { const p = bld[Math.floor(R() * bld.length)]; if (!['shop', 'market', 'hospital', 'gas'].includes(p.style)) continue; const x = p.x + p.w / 2 * (R() < .5 ? 1 : -1) * .7, z = p.z + (p.rot === 2 ? -1 : 1) * (p.d / 2 + .8); if (free(x, z, .2)) add('vending', x, z, { rot: p.rot === 2 ? Math.PI : 0 }); }
  for (let i = 0; i < 9; i++) { const t = .16 + i * .095, q = paths[1].s[Math.floor(t * paths[1].s.length)], x = q[0] + (R() - .5) * 4, z = q[1] + (R() - .5) * 4; if (free(x, z, 2.2)) add('car', x, z, { rot: 2.2 + R() }); }

  // --- rải tự nhiên
  const sc = (biome, t, count, o = {}) => {
    count = Math.round(count * (biome === 'meadow' ? 1.35 : o.one || o.r0 ? 1 : t === 'crate' ? 1.6 : 2.2)); const ts = Array.isArray(t) ? t : [t], bIdx = BIOMES.indexOf(biome);
    for (let k = 0, tries = 0; k < count && tries < count * 45; tries++) {
      const r = o.r0 !== undefined ? o.r0 + R() * (o.r1 - o.r0) : (biome === 'meadow' ? 13 + Math.sqrt(R()) * 66 : Math.sqrt(R()) * 212 + 62), a = R() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (r > 276) continue; const i = idx(x, z); if (W[bIdx][i] < (o.w ?? .5)) continue;
      const h = terrain(x, z); if (h < (o.min ?? .35) || h > (o.max ?? 40)) continue;
      const pd = Math.min(PDist[i], ADist[i]), tt = ts[Math.floor(R() * ts.length)], d = PD[tt];
      if (pd < (o.pd ?? 1.2) || inStreet(x, z)) continue;
      if (o.clump && nz.fbm(x * .05 + 60, z * .05 + (o.cs || 0)) < o.clump) continue;
      const slope = Math.abs(terrain(x + 1, z) - terrain(x - 1, z)) + Math.abs(terrain(x, z + 1) - terrain(x, z - 1)); if (slope > (o.slope ?? 1.8)) continue;
      const s = (o.s0 ?? .8) + R() * (o.s1 ?? .55); if (!free(x, z, d.o * s)) continue;
      add(tt, x, z, { s }); k++;
    }
  };
  sc('meadow', 'sakura', 34, { s0: .75 }); sc('meadow', 'birch', 14); sc('meadow', 'rock', 16, { s0: .6 }); sc('meadow', 'bush', 26); sc('meadow', 'herb', 14); sc('meadow', 'crate', 5, { s0: 1, s1: 0 }); sc('meadow', 'boulder', 4, { s0: .6, s1: .3 });
  sc('forest', ['oak', 'oak', 'oak', 'pine', 'birch'], 470); sc('forest', 'log', 22, { s0: 1, s1: .2 }); sc('forest', 'rock', 36, { s0: .6, s1: .7 }); sc('forest', 'boulder', 12, { s0: .7 }); sc('forest', 'bush', 40); sc('forest', 'fungus', 38); sc('forest', 'herb', 22); sc('forest', 'crate', 9, { s0: 1, s1: 0 }); sc('forest', 'tent0', 6, { s0: 1, s1: 0, one: 1 });
  sc('snow', 'spruce', 300, { clump: .4 }); sc('snow', 'dead', 26); sc('snow', 'rock', 44, { s0: .6, s1: .8 }); sc('snow', 'crystal', 34, { clump: .5, cs: 9 }); sc('snow', 'boulder', 14); sc('snow', 'crate', 9, { s0: 1, s1: 0 }); sc('snow', 'log', 9, { s0: 1, s1: 0 });
  sc('city', ['birch', 'oak', 'sakura'], 90, { s0: .7, s1: .4 }); sc('city', 'bush', 26); sc('city', 'barrel', 24, { s0: 1, s1: 0 }); sc('city', 'crate', 16, { s0: 1, s1: 0 }); sc('city', 'tire', 20, { s0: 1, s1: 0 }); sc('city', 'herb', 10);
  sc('desert', 'cactus', 90, { s0: .7, s1: .7 }); sc('desert', 'rock', 60, { s0: .6, s1: .9 }); sc('desert', 'boulder', 26, { s0: .7, s1: .6 }); sc('desert', 'dead', 26); sc('desert', 'bones', 9, { s0: 1, s1: .4, one: 1 }); sc('desert', ['barrel', 'tire'], 30, { s0: 1, s1: 0 }); sc('desert', 'car', 12, { s0: 1, s1: 0 }); sc('desert', 'crate', 10, { s0: 1, s1: 0 });
  sc('coast', 'palm', 95, { min: .7 }); sc('coast', 'umbrella', 14, { min: .5, max: 1.6, s0: 1, s1: 0, r0: 194, r1: 220 }); sc('coast', 'boat', 9, { min: .1, max: 1.3, s0: 1, s1: .2, r0: 197, r1: 224 }); sc('coast', 'rock', 40, { min: -1, s0: .6, s1: .8 }); sc('coast', 'boulder', 10, { min: -2.5, s0: .6, s1: .6 }); sc('coast', 'bush', 18); sc('coast', 'crate', 10, { s0: 1, s1: 0 }); sc('coast', 'herb', 8);
  sc('swamp', 'willow', 74, { min: -.2 }); sc('swamp', 'dead', 74, { min: -.6 }); sc('swamp', 'shroom', 78, { min: -.2, s0: .6, s1: .9 }); sc('swamp', 'fungus', 34); sc('swamp', 'herb', 40); sc('swamp', 'grave', 26, { s0: 1, s1: 0, clump: .45 }); sc('swamp', 'log', 16, { s0: 1, s1: 0, min: -.4 }); sc('swamp', 'rock', 24, { min: -.6 }); sc('swamp', 'crate', 9, { s0: 1, s1: 0 });

  for (const [b, n] of [['city', 16], ['desert', 12], ['snow', 7], ['forest', 6], ['coast', 7], ['swamp', 6]]) sc(b, 'fuel', n, { s0: 1, s1: 0, pd: .8 });
  for (const [b, n] of [['forest', 4], ['snow', 3], ['desert', 4], ['coast', 3], ['swamp', 3]]) sc(b, 'cellar', n + 1, { s0: 1, s1: 0, slope: 1, min: .6, max: b === 'desert' ? 4.4 : 40, pd: 2.4, one: 1 });
  // đồ nhặt tay không: cành khô, đá cuội, cỏ sợi. Đồng hoa quanh trại nhiều nhất để ai cũng chế được món đầu tiên
  for (const [b, a, c, f] of [['meadow', 64, 54, 50], ['forest', 60, 26, 26], ['snow', 26, 34, 8], ['city', 22, 22, 24], ['desert', 24, 44, 8], ['coast', 30, 32, 24], ['swamp', 36, 16, 38]]) { const o = { s0: .85, s1: .4, pd: .4, min: .3, one: 1 }; const k = b === 'meadow' ? 1 : 1.3; sc(b, 'twig', a * k, o); sc(b, 'pebble', c * k, o); sc(b, 'flax', f * k, o); }

  // --- truy vấn
  const setDoor = (i, v) => { const d = doors[i]; if (d) { d.s = v; d.col.on = v === 1; } };
  const indoors = (x, z) => doors.find(d => { const a = x - d.hx, b = z - d.hz, c = Math.cos(d.rot), n = Math.sin(d.rot); return Math.abs(a * c - b * n) < d.hw && Math.abs(a * n + b * c) < d.hd; });
  function ground(x, z) {
    let h = terrain(x, z);
    for (const d of decks) { const dx = x - d.x, dz = z - d.z; if (dx * dx + dz * dz > 260) continue; const lx = dx * d.c - dz * d.s, lz = dx * d.s + dz * d.c; if (Math.abs(lx) < d.hw && Math.abs(lz) < d.hd && d.y > h) h = d.y; }
    return h;
  }
  const near = (x, z) => cells.get(key(x, z));
  function push(x, z, r, skip, y) { // đẩy hình tròn ra khỏi vật cản
    for (let it = 0; it < 2; it++) {
      const seen = near(x, z), lists = [seen];
      for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const l = near(x + a, z + b); if (l && !lists.includes(l)) lists.push(l); }
      for (const l of lists) if (l) for (const c of l) {
        if (!c.on || c === skip || y !== undefined && topOf(c, x, z) <= y + LEDGE) continue; const dx = x - c.x, dz = z - c.z;
        if (c.r) { const R2 = c.r + r, d2 = dx * dx + dz * dz; if (d2 < R2 * R2) { const d = Math.sqrt(d2) || .01; x = c.x + dx / d * R2; z = c.z + dz / d * R2; } }
        else {
          const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = clamp(lx, -c.hw, c.hw), qz = clamp(lz, -c.hd, c.hd); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), nx = lx, nzz = lz;
          if (d >= r) continue;
          if (d > 1e-5) { nx = qx + ex / d * r; nzz = qz + ez / d * r; } else { const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz); if (px < pz) nx = Math.sign(lx || 1) * (c.hw + r); else nzz = Math.sign(lz || 1) * (c.hd + r); }
          x = c.x + nx * c.c + nzz * c.s; z = c.z - nx * c.s + nzz * c.c;
        }
      }
    }
    return [x, z];
  }
  function canStep(x, z, nx, nz2) {
    const a = ground(x, z), b = ground(nx, nz2), d = Math.hypot(nx - x, nz2 - z);
    if (b < -WADE && b < a) return false;
    if (b - a > Math.max(.45, d * 1.5)) return false;
    const e = .6 / (d || 1), c = ground(nx + (nx - x) * e, nz2 + (nz2 - z) * e); return c - b < 1.05;
  }
  function move(x, z, dx, dz, r) {
    const L = Math.hypot(dx, dz), n = Math.ceil(L / .35) || 1;
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sz = dz / n;
      if (canStep(x, z, x + sx, z + sz)) { x += sx; z += sz; } else if (canStep(x, z, x + sx, z)) x += sx; else if (canStep(x, z, x, z + sz)) z += sz;
      const q = push(x, z, r); if (canStep(x, z, q[0], q[1]) || Math.hypot(q[0] - x, q[1] - z) < .5) [x, z] = q;
    }
    const rr = Math.hypot(x, z); if (rr > EDGE) { x *= EDGE / rr; z *= EDGE / rr; }
    return [x, z];
  }
  // ---- người chơi: có độ cao chân riêng nên nhảy và đứng được lên đồ vật
  function floor(x, z, y) {
    let h = ground(x, z); const l = near(x, z);
    if (l) for (const c of l) { if (!c.on || !c.st) continue; const dx = x - c.x, dz = z - c.z, m = .16; if (c.r ? dx * dx + dz * dz > (c.r + m) ** 2 : Math.abs(dx * c.c - dz * c.s) > c.hw + m || Math.abs(dx * c.s + dz * c.c) > c.hd + m) continue; const t = topOf(c, x, z); if (t <= y + LEDGE && t > h) h = t; }
    return h;
  }
  function walk(x, z, y, dx, dz, r, air) {
    const n = Math.ceil(Math.hypot(dx, dz) / .3) || 1, ok = (nx, nz2) => { const b = floor(nx, nz2, y), d = Math.hypot(nx - x, nz2 - z); if (b < -WADE && b < ground(x, z)) return false; if (b - y > (air ? LEDGE : Math.max(.45, d * 1.5))) return false; if (air) return true; const e = .6 / (d || 1); return ground(nx + (nx - x) * e, nz2 + (nz2 - z) * e) - Math.max(b, y) < 1.05; };
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sz = dz / n; if (ok(x + sx, z + sz)) { x += sx; z += sz; } else if (ok(x + sx, z)) x += sx; else if (ok(x, z + sz)) z += sz;
      const q = push(x, z, r, undefined, y); if (ok(q[0], q[1]) || Math.hypot(q[0] - x, q[1] - z) < .5) [x, z] = q; if (!air) { const b = floor(x, z, y); if (y - b < .5) y = b; }
    }
    const rr = Math.hypot(x, z); if (rr > EDGE) { x *= EDGE / rr; z *= EDGE / rr; } return [x, z];
  }
  function ray(x, z, a, len, y) { // khoảng cách tới vật cản cao đầu tiên
    const dx = Math.sin(a), dz = Math.cos(a), y0 = (y ?? ground(x, z)) + 1.1;
    for (let t = .4; t < len; t += .25) {
      const px = x + dx * t, pz = z + dz * t; if (terrain(px, pz) > y0 + .3) return t; const l = near(px, pz);
      if (l) for (const c of l) { if (!c.on || c.h < 1.2 || y !== undefined && topOf(c, px, pz) < y0) continue; const ex = px - c.x, ez = pz - c.z; if (c.r ? ex * ex + ez * ez < c.r * c.r : Math.abs(ex * c.c - ez * c.s) < c.hw && Math.abs(ex * c.s + ez * c.c) < c.hd) return t; }
    }
    return len;
  }
  // tường và cửa đóng có nằm giữa hai điểm không (đồ đạc, cây, rào thấp thì không tính)
  function clear(x, z, X, Z) {
    const L = Math.hypot(X - x, Z - z), n = Math.ceil(L / .12); for (let i = 1; i < n; i++) { const px = x + (X - x) * i / n, pz = z + (Z - z) * i / n, l = near(px, pz); if (l) for (const c of l) { if (!c.on || !c.wl) continue; const ex = px - c.x, ez = pz - c.z; if (Math.abs(ex * c.c - ez * c.s) < c.hw && Math.abs(ex * c.s + ez * c.c) < c.hd) return false; } } return true;
  }
  function removeProp(id) { const p = props[id]; if (!p || p.gone) return; p.gone = true; for (const c of p.col) c.on = false; }
  return { seed, nz, H, W, PDist, ADist, RDist, props, decks, doors, setDoor, indoors, bridges, cells, terrain, ground, biomeAt, trim() { W.length = 0; } /* server không cần trọng số vùng, bỏ cho nhẹ */, samp, idx, inStreet, push, move, walk, floor, ray, clear, canStep, addCol, removeProp, free, near };
}
