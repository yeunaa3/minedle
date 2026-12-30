// Số liệu cân bằng dùng chung cho server và client.
export const TICK = 20;            // nhịp mô phỏng / giây
export const DAY_LEN = 480;        // giây cho một ngày đêm
export const MAX_PLAYERS = 4;
export const SPEED = { walk: 4.6, run: 7.6, roll: 12 };
export const JUMP = { v: 8, g: 22 };           // nhảy cao khoảng 1,45 m
export const ACTS = ['', 'search', 'pick', 'lever', 'build', 'drink', 'revive', 'sit', 'sleep'];

export const ITEMS = {
  wood: 'Gỗ', stone: 'Đá', scrap: 'Phế liệu', cloth: 'Vải', herb: 'Thảo dược',
  berry: 'Quả rừng', mushroom: 'Nấm', meat: 'Thịt sống', cooked: 'Thịt nướng', can: 'Đồ hộp',
  water: 'Nước sạch', ammo: 'Đạn', shell: 'Đạn ghém', bandage: 'Băng gạc', medkit: 'Túi cứu thương', molotov: 'Bom xăng',
};

export const FOOD = {              // no, khát, máu
  cooked: [45, 0, 8], can: [35, 5, 0], berry: [9, 6, 0], mushroom: [12, 0, 0], meat: [14, 0, -12],
};
export const EAT_ORDER = ['cooked', 'can', 'berry', 'mushroom', 'meat'];
export const HEAL = { bandage: 35, medkit: 100 };

export const WEAPONS = {
  axe: { n: 'Rìu', melee: 1, dmg: 26, range: 2.3, arc: 1.1, cd: .5, chop: 3, kb: 2.5 },
  machete: { n: 'Mã tấu', melee: 1, dmg: 46, range: 2.5, arc: 1.35, cd: .36, chop: 1, kb: 2 },
  pistol: { n: 'Súng lục', dmg: 34, cd: .26, mag: 12, ammo: 'ammo', spread: .035, range: 34, reload: 1.1, kb: 1.5, noise: 30 },
  shotgun: { n: 'Shotgun', dmg: 19, pellets: 7, cd: .85, mag: 6, ammo: 'shell', spread: .2, range: 17, reload: 1.7, kb: 4, noise: 42 },
  rifle: { n: 'Súng trường', dmg: 30, cd: .11, mag: 30, ammo: 'ammo', spread: .06, range: 42, reload: 1.6, kb: 1.2, noise: 40, auto: 1 },
};
export const WEAPON_ORDER = ['axe', 'machete', 'pistol', 'shotgun', 'rifle'];

export const GEAR = {
  coat: { n: 'Áo lông', d: 'Chống rét ở vùng tuyết và ban đêm' },
  hat: { n: 'Nón lá', d: 'Chống nắng nóng sa mạc' },
  mask: { n: 'Mặt nạ phòng độc', d: 'Chống khí độc đầm lầy' },
};

// out: i = vật phẩm, w = vũ khí, g = trang bị, b = công trình
export const RECIPES = [
  { id: 'bandage', i: 'bandage', q: 1, c: { cloth: 2, herb: 1 }, d: 'Hồi 35 máu' },
  { id: 'medkit', i: 'medkit', q: 1, c: { bandage: 2, herb: 2, scrap: 2 }, d: 'Hồi đầy máu' },
  { id: 'molotov', i: 'molotov', q: 2, c: { cloth: 1, scrap: 1, wood: 1 }, d: 'Đốt cháy cả bầy' },
  { id: 'ammo', i: 'ammo', q: 14, c: { scrap: 3 }, d: 'Cho súng lục, súng trường' },
  { id: 'shell', i: 'shell', q: 5, c: { scrap: 3 }, d: 'Cho shotgun' },
  { id: 'machete', w: 'machete', c: { scrap: 8, wood: 4 }, d: 'Chém nhanh, rộng' },
  { id: 'shotgun', w: 'shotgun', c: { scrap: 18, wood: 8 }, d: 'Quét sạch tầm gần' },
  { id: 'rifle', w: 'rifle', c: { scrap: 32, wood: 10 }, d: 'Bắn liên thanh' },
  { id: 'coat', g: 'coat', c: { cloth: 8 }, d: GEAR.coat.d },
  { id: 'hat', g: 'hat', c: { wood: 4, cloth: 3 }, d: GEAR.hat.d },
  { id: 'mask', g: 'mask', c: { scrap: 6, cloth: 4 }, d: GEAR.mask.d },
  { id: 'fire', b: 'fire', c: { wood: 5, stone: 3 }, d: 'Sưởi ấm, nướng thịt' },
  { id: 'torch', b: 'torch', c: { wood: 2, cloth: 1 }, d: 'Chiếu sáng quanh trại' },
  { id: 'wall', b: 'wall', c: { wood: 4 }, d: 'Chặn đường zombie' },
  { id: 'spikes', b: 'spikes', c: { wood: 4, scrap: 1 }, d: 'Gây sát thương khi giẫm' },
  { id: 'turret', b: 'turret', c: { scrap: 14, wood: 6 }, d: 'Nỏ tự động bắn' },
  { id: 'tent', b: 'tent', c: { cloth: 6, wood: 4 }, d: 'Điểm hồi sinh của cả đội' },
];
export const BUILDS = {
  fire: { n: 'Lửa trại', hp: 120, r: .6 },
  torch: { n: 'Cột đuốc', hp: 60, r: .2 },
  wall: { n: 'Rào gỗ', hp: 240, box: [1.25, .22] },
  spikes: { n: 'Bẫy chông', hp: 160, r: 0 },
  turret: { n: 'Nỏ tự động', hp: 180, r: .5 },
  tent: { n: 'Lều', hp: 200, r: 1.1 },
};

// type: 0 đi bộ, 1 chạy, 2 đồ tể, 3 phun độc, 4 thủ lĩnh, 10 nai, 11 thỏ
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
  10: { hp: 50, sp: 7, r: .5, s: 1, animal: 1, meat: 3 },
  11: { hp: 14, sp: 6.4, r: .25, s: 1, animal: 1, meat: 1 },
};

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
