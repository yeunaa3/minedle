// Số liệu cân bằng dùng chung cho server và client.
export const TICK = 20;            // nhịp mô phỏng / giây
export const DAY_LEN = 480;        // giây cho một ngày đêm
export const MAX_PLAYERS = 4;
export const SPEED = { walk: 4.6, run: 7.6, roll: 12 };
export const JUMP = { v: 8, g: 22 };           // nhảy cao khoảng 1,45 m
export const ACTS = ['', 'search', 'pick', 'lever', 'build', 'drink', 'revive', 'sit', 'sleep'];

export const ITEMS = {
  stick: 'Cành khô', stone: 'Đá', fiber: 'Sợi cây', wood: 'Gỗ', rope: 'Dây bện', scrap: 'Phế liệu', iron: 'Thỏi sắt', cloth: 'Vải', herb: 'Thảo dược',
  berry: 'Quả rừng', mushroom: 'Nấm', meat: 'Thịt sống', cooked: 'Thịt nướng', can: 'Đồ hộp',
  water: 'Nước sạch', arrow: 'Mũi tên', ammo: 'Đạn', shell: 'Đạn ghém', bandage: 'Băng gạc', medkit: 'Túi cứu thương', molotov: 'Bom xăng',
};

export const FOOD = {              // no, khát, máu
  cooked: [45, 0, 8], can: [35, 5, 0], berry: [9, 6, 0], mushroom: [12, 0, 0], meat: [14, 0, -12],
};
export const EAT_ORDER = ['cooked', 'can', 'berry', 'mushroom', 'meat'];
export const HEAL = { bandage: 35, medkit: 100 };

// chop: sức chặt cây, mine: sức đập đá (0 = không làm được)
export const WEAPONS = {
  fist: { n: 'Tay không', melee: 1, dmg: 8, range: 1.7, arc: .9, cd: .4, chop: 0, mine: 0, kb: 2 },
  club: { n: 'Gậy gỗ', melee: 1, dmg: 17, range: 2.3, arc: 1.1, cd: .5, chop: 0, mine: 0, kb: 4 },
  machete: { n: 'Mã tấu', melee: 1, dmg: 46, range: 2.5, arc: 1.35, cd: .36, chop: 1, mine: 0, kb: 2 },
  stoneaxe: { n: 'Rìu đá', melee: 1, dmg: 19, range: 2.1, arc: 1.05, cd: .54, chop: 2, mine: 1, kb: 2.5 },
  axe: { n: 'Rìu sắt', melee: 1, dmg: 32, range: 2.3, arc: 1.1, cd: .5, chop: 4, mine: 1, kb: 2.5 },
  pick: { n: 'Cuốc đá', melee: 1, dmg: 16, range: 2.1, arc: .9, cd: .58, chop: 1, mine: 3, kb: 2.5 },
  spear: { n: 'Giáo', melee: 1, dmg: 26, range: 3.3, arc: .5, cd: .55, chop: 0, mine: 0, kb: 3 },
  bow: { n: 'Cung', dmg: 40, cd: .3, mag: 1, ammo: 'arrow', spread: .015, range: 30, reload: .75, kb: 2, noise: 7 },
  pistol: { n: 'Súng lục', dmg: 34, cd: .26, mag: 12, ammo: 'ammo', spread: .035, range: 34, reload: 1.1, kb: 1.5, noise: 30 },
  shotgun: { n: 'Shotgun', dmg: 19, pellets: 7, cd: .85, mag: 6, ammo: 'shell', spread: .2, range: 17, reload: 1.7, kb: 4, noise: 42 },
  rifle: { n: 'Súng trường', dmg: 30, cd: .11, mag: 30, ammo: 'ammo', spread: .06, range: 42, reload: 1.6, kb: 1.2, noise: 40, auto: 1 },
};
export const WEAPON_ORDER = ['fist', 'club', 'machete', 'stoneaxe', 'axe', 'pick', 'spear', 'bow', 'pistol', 'shotgun', 'rifle'];
export const BETTER = { club: 'machete', stoneaxe: 'axe' };                  // chế món sau thì bỏ món trước
export const owns = (weps, w) => !!(weps[w] || weps[BETTER[w]]);
export const myWeapons = weps => WEAPON_ORDER.filter(w => weps[w]);           // phím số chọn theo thứ tự này

export const GEAR = {
  coat: { n: 'Áo lông', d: 'Chống rét ở vùng tuyết và ban đêm' },
  hat: { n: 'Nón lá', d: 'Chống nắng nóng sa mạc' },
  vest: { n: 'Giáp ngực', d: 'Giảm 30% sát thương nhận vào' },
  mask: { n: 'Mặt nạ phòng độc', d: 'Chống khí độc đầm lầy' },
};

// out: i = vật phẩm, w = vũ khí, g = trang bị, b = công trình. at: phải đứng cạnh bàn chế đồ hoặc lửa trại
export const STATIONS = { bench: 'bàn chế đồ', fire: 'lửa trại' };
export const RECIPES = [
  { id: 'stoneaxe', w: 'stoneaxe', c: { stick: 2, stone: 2, fiber: 2 }, d: 'Chặt được cây. Món nên làm đầu tiên' },
  { id: 'pick', w: 'pick', c: { stick: 3, stone: 4, rope: 1 }, d: 'Đập đá nhanh gấp ba, có khi ra sắt' },
  { id: 'axe', w: 'axe', at: 'bench', c: { iron: 2, wood: 3, rope: 1 }, d: 'Chặt cây nhanh gấp đôi rìu đá' },
  { id: 'rope', i: 'rope', q: 1, c: { fiber: 3 }, d: 'Buộc cán giáo, dây cung, lều' },
  { id: 'iron', i: 'iron', q: 1, at: 'fire', c: { scrap: 2, wood: 1 }, d: 'Nung phế liệu để rèn đồ sắt' },
  { id: 'club', w: 'club', c: { stick: 4, fiber: 1 }, d: 'Đánh bật zombie ra xa' },
  { id: 'spear', w: 'spear', c: { stick: 4, stone: 2, rope: 1 }, d: 'Đâm xa, giữ được khoảng cách' },
  { id: 'bow', w: 'bow', c: { stick: 5, rope: 3 }, d: 'Bắn xa, rất êm, không gọi bầy' },
  { id: 'arrow', i: 'arrow', q: 6, c: { stick: 2, stone: 1 }, d: 'Cho cung' },
  { id: 'machete', w: 'machete', at: 'bench', c: { iron: 3, wood: 2, rope: 1 }, d: 'Chém nhanh, rộng' },
  { id: 'pistol', w: 'pistol', at: 'bench', c: { iron: 4, wood: 2, scrap: 4 }, d: 'Súng đầu tiên. Tiếng nổ gọi zombie' },
  { id: 'shotgun', w: 'shotgun', at: 'bench', c: { iron: 7, wood: 6, scrap: 4 }, d: 'Quét sạch tầm gần' },
  { id: 'rifle', w: 'rifle', at: 'bench', c: { iron: 11, wood: 6, scrap: 6 }, d: 'Bắn liên thanh' },
  { id: 'ammo', i: 'ammo', q: 14, at: 'bench', c: { scrap: 3 }, d: 'Cho súng lục, súng trường' },
  { id: 'shell', i: 'shell', q: 5, at: 'bench', c: { scrap: 3 }, d: 'Cho shotgun' },
  { id: 'molotov', i: 'molotov', q: 2, c: { cloth: 1, scrap: 1, wood: 1 }, d: 'Đốt cháy cả bầy' },
  { id: 'bandage', i: 'bandage', q: 1, c: { cloth: 2, herb: 1 }, d: 'Hồi 35 máu' },
  { id: 'medkit', i: 'medkit', q: 1, at: 'bench', c: { bandage: 2, herb: 2, scrap: 2 }, d: 'Hồi đầy máu' },
  { id: 'hat', g: 'hat', c: { fiber: 8 }, d: GEAR.hat.d },
  { id: 'coat', g: 'coat', c: { cloth: 8, rope: 1 }, d: GEAR.coat.d },
  { id: 'vest', g: 'vest', at: 'bench', c: { iron: 3, cloth: 3, rope: 2 }, d: GEAR.vest.d },
  { id: 'mask', g: 'mask', at: 'bench', c: { scrap: 6, cloth: 4 }, d: GEAR.mask.d },
  { id: 'fire', b: 'fire', c: { stick: 4, stone: 4 }, d: 'Sưởi ấm, nướng thịt, nung sắt' },
  { id: 'bench', b: 'bench', c: { wood: 6, stone: 4, rope: 1 }, d: 'Đứng cạnh để rèn đồ sắt và súng' },
  { id: 'torch', b: 'torch', c: { stick: 3, fiber: 2 }, d: 'Chiếu sáng quanh trại' },
  { id: 'wall', b: 'wall', c: { wood: 4 }, d: 'Chặn đường zombie' },
  { id: 'spikes', b: 'spikes', c: { stick: 6, rope: 1 }, d: 'Gây sát thương khi giẫm' },
  { id: 'turret', b: 'turret', at: 'bench', c: { iron: 4, wood: 6, rope: 2 }, d: 'Nỏ tự động bắn' },
  { id: 'floor', b: 'floor', c: { wood: 3 }, d: 'Đặt trước tiên. Tường và mái dựng trên sàn' },
  { id: 'plank', b: 'plank', c: { wood: 4 }, d: 'Tự khớp vào cạnh sàn gần nhất' },
  { id: 'window', b: 'window', c: { wood: 3, stick: 2 }, d: 'Bắn được qua ô cửa' },
  { id: 'gate', b: 'gate', c: { wood: 4, rope: 1 }, d: 'Nhấn E để đóng mở' },
  { id: 'brick', b: 'brick', c: { stone: 8, wood: 1 }, d: 'Bền gấp ba tường gỗ' },
  { id: 'roof', b: 'roof', c: { wood: 2, fiber: 3 }, d: 'Đủ tường, cửa, mái thì ấm và kín hơi' },
  { id: 'cot', b: 'cot', at: 'bench', c: { cloth: 3, wood: 4, rope: 1 }, d: 'Ngủ qua đêm ngay trong nhà mình' },
  { id: 'tent', b: 'tent', c: { cloth: 5, stick: 5, rope: 2 }, d: 'Điểm hồi sinh của cả đội' },
];
export const BUILDS = {
  fire: { n: 'Lửa trại', hp: 120, r: .6 },
  bench: { n: 'Bàn chế đồ', hp: 220, box: [.95, .5] },
  torch: { n: 'Cột đuốc', hp: 60, r: .2 },
  wall: { n: 'Rào gỗ', hp: 240, box: [1.25, .22] },
  spikes: { n: 'Bẫy chông', hp: 160, r: 0 },
  turret: { n: 'Nỏ tự động', hp: 180, r: .5 },
  tent: { n: 'Lều', hp: 200, r: 1.1 },
  cot: { n: 'Giường', hp: 120, box: [.5, .95] },
  // mảnh nhà, khớp theo ô 3 m. part: f sàn, w cạnh ô, r mái
  floor: { n: 'Sàn gỗ', hp: 400, r: 0, part: 'f' },
  plank: { n: 'Tường gỗ', hp: 320, part: 'w', box: [1.5, .13], h: 2.4 },
  window: { n: 'Cửa sổ', hp: 280, part: 'w', box: [1.5, .13], h: 1.1 },
  gate: { n: 'Cửa gỗ', hp: 300, part: 'w', box: [1.5, .13], h: 2.4 },
  brick: { n: 'Tường đá', hp: 950, part: 'w', box: [1.5, .16], h: 2.4 },
  roof: { n: 'Mái lá', hp: 200, r: 0, part: 'r' },
};
export const GRID = 3;
export function snap(k, x, z, r) { // đưa mảnh nhà về đúng ô hoặc đúng cạnh ô
  const P = BUILDS[k]?.part; if (!P) return { x, z, r }; const i = Math.round(x / GRID), j = Math.round(z / GRID), u = x / GRID - i, v = z / GRID - j;
  if (P !== 'w') return { x: i * GRID, z: j * GRID, r: P === 'r' ? (Math.round(r / (Math.PI / 2)) % 2 + 2) % 2 * Math.PI / 2 : 0 };
  return Math.abs(u) > Math.abs(v) ? { x: (i + Math.sign(u || 1) / 2) * GRID, z: j * GRID, r: Math.PI / 2 } : { x: i * GRID, z: (j + Math.sign(v || 1) / 2) * GRID, r: 0 };
}

// type: 0 đi bộ, 1 chạy, 2 đồ tể, 3 phun độc, 4 thủ lĩnh, 10 nai, 11 thỏ
// Bản đồ sương mù: lưới 120×120 ô, mỗi ô 5 m. 0 chưa biết, 1 mới thấy mờ, 2 đã đi qua
export const FOG = { n: 120, cell: 5, near: 24, far: 32 };
export function reveal(F, x, z) {
  const { n, cell, near, far } = FOG, cx = (x + n * cell / 2) / cell, cz = (z + n * cell / 2) / cell, r = Math.ceil(far / cell); let ch = false;
  for (let b = Math.max(0, Math.floor(cz) - r); b <= Math.min(n - 1, Math.floor(cz) + r); b++) for (let a = Math.max(0, Math.floor(cx) - r); a <= Math.min(n - 1, Math.floor(cx) + r); a++) { const d = Math.hypot(a + .5 - cx, b + .5 - cz) * cell, v = d < near ? 2 : d < far ? 1 : 0, i = b * n + a; if (v > F[i]) { F[i] = v; ch = true; } }
  return ch;
}
export const MOBS = {
  0: { hp: 70, sp: 2.1, dmg: 11, r: .4, reach: 1.35, s: 1 },
  1: { hp: 48, sp: 5.3, dmg: 9, r: .36, reach: 1.35, s: .94 },
  2: { hp: 330, sp: 2.5, dmg: 28, r: .7, reach: 2, s: 1.5, heavy: 1 },
  3: { hp: 60, sp: 2.3, dmg: 12, r: .4, reach: 11, s: 1, spit: 1 },
  4: { hp: 900, sp: 3.3, dmg: 34, r: .95, reach: 2.6, s: 2.05, heavy: 1 },
  5: { hp: 45, sp: 3, dmg: 10, r: .42, reach: 1.35, s: 1 },                       // bò lết
  6: { hp: 85, sp: 1.8, dmg: 26, r: .6, reach: 1.8, s: 1.12, boom: 3.2 },         // phình: tới gần hoặc chết là nổ bào tử
  7: { hp: 55, sp: 2.7, dmg: 8, r: .36, reach: 1.35, s: 1.04, scream: 14 },       // hú: gọi bầy, đánh trúng thì ngắt được
  8: { hp: 130, sp: 2, dmg: 15, r: .48, reach: 1.45, s: 1.06, shield: 1 },        // giáp: chắn phía trước, xoay chậm
  9: { hp: 55, sp: 3.7, dmg: 18, r: .38, reach: 1.3, s: .98, leap: 8.5 },         // vồ: nhảy bổ từ xa
  12: { hp: 32, sp: 6.3, dmg: 8, r: .36, reach: 1.3, s: 1, pack: 1 },             // chó hoang: đi đàn, cắn rồi lùi
  13: { hp: 75, sp: 4.3, dmg: 17, r: .42, reach: 1.5, s: 1.02, dig: 1 },          // đào đất: chui ngầm, trồi lên sát chân
  14: { hp: 80, sp: 2.2, dmg: 9, r: .42, reach: 1.4, s: 1.08, grab: 9 },          // lưỡi dài: quấn từ xa kéo lại
  15: { hp: 120, sp: 1.9, dmg: 15, r: .58, reach: 1.6, s: 1.15, split: 3 },       // mẹ bầy: chết thì đẻ ra ba con non
  16: { hp: 16, sp: 5, dmg: 5, r: .26, reach: 1.05, s: .56 },                     // con non
  17: { hp: 70, sp: 3.1, dmg: 12, r: .4, reach: 1.35, s: 1, burn: 1 },            // than hồng: để lại vệt lửa, sợ mưa
  10: { hp: 50, sp: 7, r: .5, s: 1, animal: 1, meat: 3 },
  11: { hp: 14, sp: 6.4, r: .25, s: 1, animal: 1, meat: 1 },
};

export const isAnim = k => k >= 10 && k <= 12;   // chó, nai, thỏ dùng thân bốn chân
// Độ nguy hiểm cần có để một loại xuất hiện. Xem Game.heat: tăng theo ngày, đêm và khoảng cách tới trại
export const UNLOCK = { 0: 0, 5: .3, 1: .5, 12: .9, 3: .9, 15: 1.1, 9: 1.2, 6: 1.3, 13: 1.4, 7: 1.6, 17: 1.6, 14: 1.8, 8: 2, 2: 2.2 };

export const LOOT = {              // [món, xác suất, min, max]
  base: [['scrap', .7, 1, 4], ['cloth', .55, 1, 3], ['can', .32, 1, 1], ['water', .3, 1, 1], ['ammo', .4, 5, 12]],
  meadow: [['can', .3, 1, 2]],
  forest: [['cloth', .5, 1, 3], ['herb', .4, 1, 2]],
  snow: [['medkit', .16, 1, 1], ['ammo', .5, 8, 18], ['shell', .4, 3, 7]],
  city: [['scrap', .8, 2, 6], ['bandage', .4, 1, 2], ['shell', .3, 2, 6], ['medkit', .08, 1, 1]],
  desert: [['water', .6, 1, 2], ['scrap', .7, 3, 6]],
  coast: [['can', .5, 1, 2], ['cloth', .6, 2, 4]],
  swamp: [['herb', .7, 1, 3], ['bandage', .3, 1, 1]],
};

export const PART_NAMES = { forest: 'Ăng-ten', city: 'Bo mạch', desert: 'Bộ phát sóng', coast: 'Thấu kính', swamp: 'Ắc quy' };
export const PLAYER_COLORS = [0xe2534a, 0x3f8fd8, 0xf2b63c, 0x58b368];

// Độ sáng ban ngày 0..1 theo thời điểm (0 = nửa đêm, .5 = giữa trưa)
export const daylight = t => {
  const s = Math.max(0, Math.min(1, (.27 - Math.abs(t - .5) + .03) / .08));
  return s * s * (3 - 2 * s);
};
export const isNight = t => t < .23 || t > .77;
