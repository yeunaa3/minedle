import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './game.js';
import { PART_POS, POI } from '../shared/world.js';
import { WEAPONS, UNLOCK } from '../shared/defs.js';
const mk = () => { const g = new Game('TEST', 7), out = []; const p = g.join(m => out.push(m), 'A'), q = g.join(() => {}, 'B'); return { g, p, q, out }; };
const ready = g => { for (let i = 0; i < 12; i++) g.step(.05); };
const run = (g, s) => { for (let i = 0; i < s * 20; i++) g.step(.05); };

test('chạy trọn một ngày đêm không lỗi, số zombie có giới hạn', () => {
  const { g, p, q, out } = mk(); let max = 0;
  for (let i = 0; i < 9600; i++) { for (const o of [p, q]) { o.hp = 100; o.food = 90; o.thirst = 90; o.st = 'ok'; o.temp = 0; } g.step(.05); max = Math.max(max, g.mobs.size); }
  assert.equal(g.day, 2); assert.ok(max > 10 && max < 110, 'max ' + max); assert.ok(out.some(m => m.t === 's' && m.z.length));
  for (const m of g.mobs.values()) assert.ok(Number.isFinite(m.x + m.z + m.hp));
});
test('gục, được cứu, rồi chết và hồi sinh', () => {
  const { g, p, q } = mk(); ready(g); q.x = p.x; q.z = p.z; g.hurtPlayer(p, 999, 0); assert.equal(p.st, 'down');
  for (let i = 0; i < 70; i++) { g.onMsg(q, { t: 'rev', id: p.id }); g.step(.05); } assert.equal(p.st, 'ok');
  p.roll = -9; g.hurtPlayer(p, 999, 0); run(g, 37); assert.equal(p.st, 'dead'); assert.equal(g.lives, 4); run(g, 9); assert.equal(p.st, 'ok');
});
test('đi hết nhiệm vụ: linh kiện, tháp, cầm cự, lên trực thăng', () => {
  const { g, p, q } = mk();
  for (const [b, [x, z]] of Object.entries(PART_POS)) { p.x = x; p.z = z; g.onMsg(p, { t: 'act', k: 'part', b }); assert.ok(g.partsLeft.has(b), 'thủ lĩnh phải chặn'); for (const m of [...g.mobs.values()]) if (m.k === 4) { const d = Math.hypot(m.x - x, m.z - z); if (d < 12) g.hurtMob(m, 1e5, p, 0, 0); } g.onMsg(p, { t: 'act', k: 'part', b }); assert.ok(!g.partsLeft.has(b), b); }
  p.x = POI.tower[0]; p.z = POI.tower[1] + 2.5; g.onMsg(p, { t: 'act', k: 'tower' }); assert.equal(g.phase, 'siege');
  for (let i = 0; i < 2500; i++) { p.hp = q.hp = 100; p.st = q.st = 'ok'; g.step(.05); } assert.equal(g.phase, 'evac');
  for (const o of [p, q]) { o.x = POI.heli[0]; o.z = POI.heli[1]; } g.step(.05); assert.equal(g.phase, 'won');
  g.onMsg(p, { t: 'again' }); assert.equal(g.phase, 'explore'); g.step(.05);
});
test('chế tạo, xây dựng, dữ liệu xấu', () => {
  const { g, p } = mk(); p.inv = { wood: 90, stone: 40, scrap: 60, cloth: 20, herb: 9, iron: 40, rope: 20, stick: 40, fiber: 20 }; p.x = 20; p.z = 4; g.onMsg(p, { t: 'craft', id: 'rifle' }); assert.ok(!p.weps.rifle, 'súng cần bàn chế đồ'); g.onMsg(p, { t: 'build', k: 'bench', x: 20, z: 6, r: 0 });
  for (const id of ['bandage', 'machete', 'rifle', 'mask']) g.onMsg(p, { t: 'craft', id }); assert.ok(p.weps.rifle && p.weps.machete && p.gear.mask && p.inv.bandage);
  let n = g.builds.size; for (const k of ['fire', 'wall', 'spikes', 'turret']) g.onMsg(p, { t: 'build', k, x: 19 + g.builds.size * 1.3, z: 2, r: 0 }); assert.ok(g.builds.size > n + 2);
  for (const m of [{ t: 'm', x: 'a' }, { t: 'sel', w: '__proto__' }, { t: 'use', k: 'constructor' }, { t: 'atk' }, { t: 'build' }, { t: 'act' }, { t: 'act', k: 'part', b: 'x' }, { t: 'share', k: 'toString' }]) g.onMsg(p, m); g.step(.05);
  assert.equal(p.sel, 'rifle');
});
test('đánh rìu và mọi loại súng đều trúng, tốn đạn, đúng nhịp', () => {
  const { g, p } = mk(); ready(g); g.mobs.clear(); p.x = 20; p.z = 4; p.inv.ammo = 300; p.inv.shell = 300;
  for (const [w, W] of Object.entries(WEAPONS)) {
    g.mobs.clear(); p.weps[w] = 1; p.clip[w] = W.mag; p.sel = w; p.cd = p.rel = 0; p.hp = 100; p.st = 'ok';
    const m = g.addMob(0, p.x, p.z + 1.2); m.hp = 1e6; g.onMsg(p, { t: 'atk', a: 0 }); assert.ok(m.hp < 1e6, w + ' không gây sát thương');
    if (!W.melee) assert.equal(p.clip[w], W.mag - 1, w);
  }
  g.mobs.clear(); p.sel = 'rifle'; p.clip.rifle = 30; p.cd = p.rel = 0;
  for (let i = 0; i < 20; i++) { p.hp = 100; g.onMsg(p, { t: 'atk', a: 0 }); g.step(.05); }
  const n = 30 - p.clip.rifle; assert.ok(n >= 8 && n <= 10, 'súng trường bắn ' + n + ' phát/giây');
});
const setup = () => { const r = mk(); ready(r.g); r.g.director = () => {}; r.g.mobs.clear(); r.g.time = .4; return r; }, put = (p, x, z) => { p.x = x; p.z = z; }, keep = o => { o.hp = 100; o.food = o.thirst = 90; o.temp = 0; };
test('cửa: đóng thì chặn, zombie đập vỡ, sửa được', () => {
  const { g, p, q } = setup(), d = g.w.doors.find(d => d.style === 'barn'); put(p, d.hx, d.hz); put(q, 0, 0); g.w.setDoor(d.i, 0); put(p, d.x, d.z); g.onMsg(p, { t: 'act', k: 'door', i: d.i }); assert.equal(d.s, 1);
  put(p, d.hx, d.hz); run(g, .2); assert.equal(p.hid, 1); const a = Math.atan2(d.x - d.hx, d.z - d.hz), m = g.addMob(0, d.x + Math.sin(a) * 1.6, d.z + Math.cos(a) * 1.6);
  for (let i = 0; i < 60; i++) { keep(p); m.tgt = p.id; m.aggro = g.t + 5; g.step(.05); } assert.equal(d.s, 1); assert.equal(p.hurtT < 1, true, 'cửa phải chặn'); assert.ok(d.hp < 260, 'zombie phải đập cửa'); for (let i = 0; i < 900 && d.s === 1; i++) { keep(p); m.tgt = p.id; m.aggro = g.t + 5; g.step(.05); } assert.equal(d.s, 2);
  g.mobs.clear(); p.inv.wood = 5; put(p, d.x, d.z); g.onMsg(p, { t: 'act', k: 'door', i: d.i }); assert.equal(d.s, 1); assert.equal(p.inv.wood, 3);
});
test('trốn: zombie mất dấu, không trốn được khi đang bị bám', () => {
  const { g, p, q } = setup(), c = g.w.props.find(o => o.t === 'cellar'); put(q, 150, 0); put(p, c.x + 1.6, c.z); const m = g.addMob(0, c.x + 5, c.z); m.tgt = p.id; m.aggro = g.t + 9; g.onMsg(p, { t: 'act', k: 'hide', i: c.id }); assert.ok(!p.hs);
  m.tgt = 0; g.onMsg(p, { t: 'act', k: 'hide', i: c.id }); assert.ok(p.hs); run(g, 4); assert.equal(m.tgt, 0); assert.equal(p.hp, 100); g.onMsg(p, { t: 'act', k: 'unhide' }); assert.ok(!p.hs);
});
test('thùng xăng nổ, còi dụ zombie, két sắt, ngủ qua đêm', () => {
  const { g, p, q } = setup(), f = g.w.props.find(o => o.t === 'fuel' && !g.w.props.some(b => b !== o && b.col?.length && Math.hypot(b.x - o.x, b.z - o.z) < 6)); put(q, 150, 0); put(p, f.x + 5.5, f.z); const m = g.addMob(0, f.x - 1.5, f.z); p.weps.rifle = 1; p.sel = 'rifle'; p.clip.rifle = 30; p.cd = 0;
  for (let i = 0; i < 12 && !f.gone; i++) { p.cd = 0; g.onMsg(p, { t: 'atk', a: -Math.PI / 2 }); g.step(.05); g.step(.05); } assert.ok(f.gone, 'phải nổ'); assert.ok(!g.mobs.has(m.id));
  const car = g.w.props.find(o => o.t === 'car'); put(p, car.x + 3, car.z); g.onMsg(p, { t: 'act', k: 'horn', i: car.id }); put(p, car.x + 40, car.z); g.mobs.clear(); const hs = Array.from({ length: 10 }, () => g.addMob(1, ...g.openSpot(car.x, car.z, 14, 18))); car.hornT = 0; put(p, car.x + 3, car.z); g.onMsg(p, { t: 'act', k: 'horn', i: car.id }); put(p, -20, 40); const D = h => Math.hypot(h.x - car.x, h.z - car.z), d0 = hs.map(D); for (let i = 0; i < 200; i++) { keep(p); g.step(.05); } const ok = hs.filter((h, i) => D(h) < d0[i] - 4).length; assert.ok(ok >= 7, 'zombie phải tới chỗ còi, chỉ có ' + ok);
  g.mobs.clear(); const sf = g.w.props.find(o => o.t === 'safe'); put(p, sf.x, sf.z); g.onMsg(p, { t: 'act', k: 'prop', i: sf.id }); assert.ok(p.inv.medkit >= 1);
  const bed = g.w.props.find(o => o.t === 'bed'), day = g.day; g.time = .9; g.mobs.clear(); put(p, bed.x, bed.z); put(q, bed.x, bed.z); g.onMsg(p, { t: 'act', k: 'rest', i: bed.id }); assert.equal(g.time, .9); g.onMsg(q, { t: 'act', k: 'rest', i: bed.id }); run(g, 1.5); assert.ok(g.time > .22 && g.time < .3); assert.equal(g.day, day + 1);
});
test('mọi nhật ký, két sắt, giường, hầm và linh kiện đều tới được', () => {
  for (const seed of [7, 42, 9001]) { const g = new Game('T', seed), N = g.nav, S = new Uint8Array(360000), q = [300 * 600 + 304]; for (let r = 0; r < 9 && !N[q[0]]; r++) q[0]++; S[q[0]] = 1; for (let h = 0; h < q.length; h++) for (const d of [1, -1, 600, -600]) { const j = q[h] + d; if (N[j] && !S[j]) { S[j] = 1; q.push(j); } }
    const near = (x, z, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (S[(Math.floor(z + b) + 300) * 600 + Math.floor(x + a) + 300]) return true; return false; };
    for (const o of g.w.props) if (['note', 'safe', 'bed', 'cellar', 'radio'].includes(o.t)) assert.ok(near(o.x, o.z, 1), `${seed} ${o.t} ${o.n ?? ''} ${o.x.toFixed(1)},${o.z.toFixed(1)}`); for (const [x, z] of Object.values(PART_POS)) assert.ok(near(x, z, 2)); }
});
test('các loại zombie: phình nổ, hú gọi bầy, giáp chắn trước, vồ nhảy, chó đi đàn', () => {
  const { g, p, q } = setup(); put(q, 150, 0); const S = () => { g.mobs.clear(); g.shots.length = 0; put(p, 4, 9); keep(p); }, st = (n = 1) => { for (let i = 0; i < n; i++) g.step(.05); };
  S(); let m = g.addMob(6, 5.2, 9), v = g.addMob(0, 6.5, 9); v.stun = 1e9; st(40); assert.ok(!g.mobs.has(m.id), 'phình phải tự nổ'); assert.ok(p.hp < 100 && p.tox > 5); assert.ok(!g.mobs.has(v.id) || v.hp < v.mh);
  S(); m = g.addMob(7, 12, 9); m.tgt = p.id; m.aggro = 1e9; const far = g.addMob(0, 30, 9); st(40); assert.equal(far.tgt, p.id, 'tiếng hú phải gọi bầy'); assert.ok(g.mobs.size >= 4);
  S(); m = g.addMob(7, 12, 9); m.tgt = p.id; m.aggro = 1e9; st(8); assert.ok(m.sc); g.hurtMob(m, 5, p, 0, 1); st(30); assert.equal(g.mobs.size, 1, 'đánh trúng phải ngắt tiếng hú');
  S(); m = g.addMob(8, 6, 9); m.a = -Math.PI / 2; const h = m.hp; g.hurtMob(m, 40, p, Math.PI / 2, 0); assert.ok(h - m.hp < 10, 'khiên phải chắn'); m.a = Math.PI / 2; g.hurtMob(m, 40, p, Math.PI / 2, 0); assert.ok(h - m.hp > 40, 'sau lưng phải trúng');
  S(); m = g.addMob(9, 10, 9); m.tgt = p.id; m.aggro = 1e9; let leapt = 0; for (let i = 0; i < 40; i++) { st(); if (m.st === 4) leapt = 1; } assert.ok(leapt && p.hp < 100, 'phải nhảy vồ trúng người đứng yên');
  S(); m = g.addMob(12, 7, 9); m.tgt = p.id; m.aggro = 1e9; let back = 0; for (let i = 0; i < 60; i++) { st(); if (m.bk > g.t) back = 1; } assert.ok(back && p.hp < 100);
  const c = new Set(); for (let b = 0; b < 7; b++) for (let i = 0; i < 400; i++) c.add(g.kind(b, i % 2)); assert.equal(c.size, Object.keys(UNLOCK).length); for (let i = 0; i < 300; i++) assert.equal(g.kind(i % 7, 0, 0), 0, 'ngày đầu quanh trại chỉ có loại thường');
});
test('bản đồ: lúc đầu tối, đi tới đâu mở tới đó, người vào sau nhận phần đã mở', () => {
  const { g, p, q } = mk(); ready(g); const n = () => g.seen.reduce((a, v) => a + (v === 2), 0), a = n(); assert.ok(a > 0 && a < 640, 'mở ' + a); p.x = 100; p.z = -64; ready(g); assert.ok(n() > a);
  let hi; g.join(m => { if (m.t === 'hi') hi = m; }, 'C'); assert.equal(hi.fog, g.seen.join('')); g.reset(); assert.equal(n(), 0);
});
test('khởi đầu: tay không, mỗi người một nơi, tụ họp rồi mới tính', () => {
  for (const seed of [7, 42, 9001]) { const g = new Game('T', seed), P = [0, 1, 2, 3].map(i => g.join(() => {}, 'P' + i)); ready(g);
    for (const p of P) { assert.deepEqual(Object.keys(p.weps), ['fist']); assert.ok(!p.inv.ammo && !p.met); const r = Math.hypot(p.x, p.z); assert.ok(r > 50 && r < 70, 'cách trại ' + r); for (const q of P) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 25, 'hai người quá gần'); }
    run(g, 60); assert.equal([...g.mobs.values()].filter(m => m.k !== 4 && (m.k < 10 || m.k > 11)).length, 0, 'phút đầu không có zombie');
    P.forEach((p, i) => put(p, 2 + i, 4)); run(g, 1); assert.ok(P.every(p => p.met) && g.gath); assert.ok(P[0].inv.bandage); }
});
test('từ tay không tới súng: nhặt, chế, chặt, nung, rèn', () => {
  const { g, p, q } = setup(); put(q, 150, 0); const near = (t, ok = () => 1) => { const o = g.w.props.filter(o => o.t === t && !o.gone && !g.picked.has(o.id) && ok(o)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; return o; };
  const tree = near('sakura'), hitP = o => { put(p, o.x + 1.4, o.z); p.cd = 0; g.onMsg(p, { t: 'atk', a: -Math.PI / 2 }); }; hitP(tree); assert.ok(!g.hurtProps.has(tree.id), 'tay không không chặt được');
  const pick = (t, n) => { for (let i = 0; i < n; i++) { const o = near(t); put(p, o.x, o.z); g.onMsg(p, { t: 'act', k: 'prop', i: o.id }); } }, craft = id => g.onMsg(p, { t: 'craft', id });
  pick('twig', 8); pick('pebble', 8); pick('flax', 14); craft('stoneaxe'); assert.ok(p.weps.stoneaxe && !p.weps.fist); craft('rope'); craft('rope'); craft('rope'); craft('pick'); assert.ok(p.weps.pick);
  p.sel = 'stoneaxe'; for (let i = 0; i < 40 && (p.inv.wood || 0) < 14; i++) hitP(near('sakura')); assert.ok(p.inv.wood >= 12, 'gỗ ' + p.inv.wood);
  put(p, 0, 2.5); p.inv.stone = 10; g.onMsg(p, { t: 'build', k: 'bench', x: 3, z: 4.6, r: 0 }); assert.ok([...g.builds.values()].some(b => b.k === 'bench'), 'phải đặt được bàn'); p.inv.scrap = 40; p.inv.wood = 30; for (let i = 0; i < 9; i++) craft('iron'); assert.ok(p.inv.iron >= 9); craft('axe'); assert.ok(p.weps.axe && !p.weps.stoneaxe, 'rìu sắt thay rìu đá'); craft('stoneaxe'); assert.ok(!p.weps.stoneaxe); craft('pistol'); assert.ok(p.weps.pistol); 
});
test('zombie mới: chui đất, lưỡi kéo, đẻ con, vệt lửa', () => {
  const { g, p, q } = setup(); put(q, 150, 0); const S = () => { g.mobs.clear(); g.shots.length = 0; g.fires.length = 0; put(p, 4, 9); p.roll = -9; keep(p); }, st = n => { for (let i = 0; i < n; i++) g.step(.05); }, far = (k, d) => { const m = g.addMob(k, 4 + d, 9); m.tgt = p.id; m.aggro = 1e9; return m; };
  S(); let m = far(13, 8); st(4); assert.ok(m.ug, 'phải chui xuống'); const h = m.hp; g.hurtMob(m, 30, p, 0, 0); assert.equal(m.hp, h); let up = 0; for (let i = 0; i < 80; i++) { st(1); if (!m.ug) up = 1; } assert.ok(up && p.hp < 100, 'phải trồi lên đánh'); 
  S(); g.ev.length = 0; m = far(14, 7); let y = 0; const emit = g.emit.bind(g); g.emit = e => { if (e.e === 'yank' && e.h) y = e; emit(e); }; st(20); g.emit = emit; assert.ok(y && y.id === p.id, 'phải kéo trúng'); assert.ok(p.hp < 100);
  S(); m = far(15, 3); g.hurtMob(m, 1e4, p, 0, 0); st(6); assert.equal([...g.mobs.values()].filter(z => z.k === 16).length, 3);
  S(); g.weather = 'clear'; g.weatherT = 99; m = far(17, 12); st(30); assert.ok(g.fires.length > 0, 'phải để lại lửa'); assert.equal(m.hp, m.mh, 'không tự cháy');
});
test('xây nhà: sàn, tường, cửa, mái, kín hơi, tháo ra', () => {
  const { g, p, q } = setup(); put(q, 150, 0); p.inv = { wood: 200, stone: 60, rope: 9, fiber: 40, stick: 20 }; let X = 0, Z = 0; for (let x = 12; x < 60 && !X; x += 3) for (let z = -30; z < 30; z += 3) { put(p, x, z); g.onMsg(p, { t: 'build', k: 'floor', x, z, r: 0 }); if (g.at('f', x, z)) { X = x; Z = z; break; } } assert.ok(X);
  const B = (k, x, z, r = 0) => { put(p, x, z + (Math.abs(z - Z) < .1 ? .6 : 0)); if (g.at('f', x, z)) put(p, X, Z); else put(p, X, Z); g.onMsg(p, { t: 'build', k, x, z, r }); };
  B('plank', X + 9, Z); assert.equal(g.builds.size, 1, 'tường phải có sàn'); B('roof', X, Z); assert.equal(g.builds.size, 1); B('plank', X + 1.2, Z); B('brick', X - 1.2, Z); B('window', X, Z - 1.2); B('gate', X, Z + 1.2); B('roof', X, Z); assert.equal(g.builds.size, 6); B('plank', X + 1.2, Z); assert.equal(g.builds.size, 6, 'không chồng lên nhau');
  put(p, X, Z); run(g, 1.1); assert.equal(p.hid, 1, 'nhà kín'); const [nx] = g.w.move(X, Z, 3, 0, .34); assert.ok(nx < X + 1.4, 'tường phải chặn'); const gate = [...g.builds.values()].find(b => b.k === 'gate'); g.onMsg(p, { t: 'act', k: 'gate', i: gate.id }); run(g, 1.1); assert.equal(p.hid, 0, 'mở cửa thì hở'); assert.ok(g.w.move(X, Z, 0, 3, .34)[1] > Z + 2, 'cửa mở phải đi qua được');
  g.onMsg(p, { t: 'act', k: 'gate', i: gate.id }); const m = g.addMob(0, X, Z + 3); for (let i = 0; i < 1200 && g.builds.has(gate.id); i++) { keep(p); m.tgt = p.id; m.aggro = g.t + 5; g.step(.05); } assert.ok(!g.builds.has(gate.id), 'zombie phải phá được cửa'); const w = p.inv.wood, pl = [...g.builds.values()].find(b => b.k === 'plank'); g.onMsg(p, { t: 'act', k: 'raze', i: pl.id }); assert.equal(p.inv.wood, w + 2);
});
test('tường chắn: cửa đóng không đi xuyên, không lục, trốn, đánh qua tường', () => {
  const { g, p } = mk(); let n = 0;
  for (const d of g.w.doors) {
    const s = Math.sin(d.rot), c = Math.cos(d.rot), go = k => { let x = d.x + s * 1.2 * k, z = d.z + c * 1.2 * k; const y = g.w.ground(x, z); for (let i = 0; i < 30; i++) [x, z] = g.w.walk(x, z, y, -s * .08 * k, -c * .08 * k, .34); return (x - d.x) * s + (z - d.z) * c; };
    g.w.setDoor(d.i, 1); assert.ok(go(1) > .2, `cửa ${d.i} đóng mà vào được`); assert.ok(go(-1) < -.2, `cửa ${d.i} đóng mà ra được`); g.w.setDoor(d.i, 0); assert.ok(go(1) < -.5, `cửa ${d.i} mở mà kẹt`); g.w.setDoor(d.i, 1);
    const q = g.w.props.find(o => o.t === 'locker' && Math.abs(o.x - d.hx) < 9 && Math.abs(o.z - d.hz) < 9 && g.w.indoors(o.x, o.z) === d); if (!q) continue; n++;
    let out = null, inn = null; for (let a = 0; a < 6.28; a += .2) for (const r of [1, 1.3, 1.6]) { const x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (g.w.indoors(x, z) === d) { if (g.w.clear(x, z, q.x, q.z)) inn = [x, z]; } else out = [x, z]; }
    if (!out) continue; assert.ok(inn, 'đứng trong nhà phải lục được'); [p.x, p.z] = out; g.onMsg(p, { t: 'act', k: 'prop', i: q.id }); assert.ok(!g.looted.has(q.id), 'lục xuyên tường'); g.onMsg(p, { t: 'act', k: 'hide', i: q.id }); assert.ok(!p.hs, 'trốn xuyên tường'); [p.x, p.z] = inn; g.onMsg(p, { t: 'act', k: 'prop', i: q.id }); assert.ok(g.looted.has(q.id));
  } assert.ok(n > 10);
  const d = g.w.doors[0], s = Math.sin(d.rot), c = Math.cos(d.rot); g.w.setDoor(d.i, 1); g.mobs.clear(); p.x = d.x - s * .75; p.z = d.z - c * .75; p.cd = 0; const m = g.addMob(0, d.x + s * .75, d.z + c * .75), h = m.hp; g.onMsg(p, { t: 'atk', a: d.rot }); assert.equal(m.hp, h, 'đánh xuyên cửa');
  for (let i = 0; i < 1200 && d.s === 1; i++) { p.food = p.thirst = 90; m.tgt = p.id; m.aggro = g.t + 5; g.step(.05); assert.ok(d.s !== 1 || p.hp > 95, 'zombie cắn xuyên cửa'); for (const o of g.mobs.values()) if (o !== m) g.mobs.delete(o.id); } assert.equal(d.s, 2, 'zombie phải phá cửa');
});
