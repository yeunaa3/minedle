// Mô phỏng một phòng chơi. Server quyết định mọi thứ trừ vị trí di chuyển của người chơi.
import { makeWorld, SIZE, HALF, EDGE, BIOMES, WADE, PART_POS, POI, clamp } from '../shared/world.js';
import * as D from '../shared/defs.js';

const TAU = Math.PI * 2, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1));
const angDiff = (a, b) => Math.abs(((a - b) % TAU + TAU + Math.PI) % TAU - Math.PI);
const r2 = v => Math.round(v * 100) / 100;
const HOLD = { lives: 5, bleed: 35, revive: 3, siege: 120 };
const navCache = new Map(), reachCache = new WeakMap();
const START = { water: 1, berry: 2 };

// Lưới đi được 1m cho zombie, dùng chung giữa các phòng cùng seed
function buildNav(w) {
  const g = new Uint8Array(SIZE * SIZE);
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const X = x - HALF + .5, Z = z - HALF + .5; if (Math.hypot(X, Z) >= EDGE) continue; const q = w.push(X, Z, .36), h = w.ground(X, Z);
    if (Math.hypot(q[0] - X, q[1] - Z) < .16 && h > -WADE && Math.abs(w.ground(X + 1, Z) - h) < 1.4 && Math.abs(w.ground(X, Z + 1) - h) < 1.4) g[z * SIZE + x] = 1;
  }
  return g;
}
// những ô đi bộ được từ trại, để không ai bị thả vào chỗ kẹt
function buildReach(g) {
  const S = new Uint8Array(SIZE * SIZE), q = [HALF * SIZE + HALF + 4]; for (let i = 0; i < 9 && !g[q[0]]; i++) q[0]++; S[q[0]] = 1;
  for (let h = 0; h < q.length; h++) for (const d of [1, -1, SIZE, -SIZE]) { const j = q[h] + d; if (g[j] && !S[j]) { S[j] = 1; q.push(j); } } return S;
}

export class Game {
  constructor(code, seed) {
    this.code = code; this.seed = seed; this.players = new Map(); this.nextId = 1; this.reset();
  }
  reset() {
    this.w = makeWorld(this.seed); this.w.trim();
    if (!navCache.has(this.seed)) { if (navCache.size > 6) navCache.clear(); navCache.set(this.seed, buildNav(this.w)); }
    const base = navCache.get(this.seed); if (!reachCache.has(base)) reachCache.set(base, buildReach(base)); this.reach = reachCache.get(base); this.nav = base.slice(); this.gath = 0; this.a0 = Math.random() * TAU;
    this.time = .32; this.day = 1; this.t = 0; this.mobs = new Map(); this.builds = new Map(); this.shots = []; this.fires = []; this.booms = []; this.fuels = null; this.ev = [];
    this.phase = 'explore'; this.parts = []; this.installed = false; this.siege = 0; this.lives = HOLD.lives; this.kills = 0;
    this.weather = 'clear'; this.weatherT = 90; this.gone = []; this.looted = new Set(); this.picked = new Set(); this.hurtProps = new Map();
    this.snapN = 0; this.spawnT = 3; this.nightCalled = false;
    this.seen = new Uint8Array(D.FOG.n ** 2); this.notes = new Set(); for (const d of this.w.doors) { d.hp = 260; this.w.setDoor(d.i, d.s); }
    this.partsLeft = new Set(Object.keys(PART_POS));
    for (const [b, [x, z]] of Object.entries(PART_POS)) { const s = this.openSpot(x, z, 3, 7); this.addMob(4, ...s, { skin: BIOMES.indexOf(b), home: [x, z] }); }
    for (const p of this.players.values()) this.initPlayer(p);
    this.resync = true;
  }
  openSpot(x, z, r0, r1) {
    for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r = rnd(r0, r1), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (this.walk(X, Z)) return [X, Z]; }
    return [x, z];
  }
  walk(x, z) { const X = Math.floor(x + HALF), Z = Math.floor(z + HALF); return X >= 0 && Z >= 0 && X < SIZE && Z < SIZE && this.nav[Z * SIZE + X] === 1; }

  // ---------- người chơi
  join(send, name) {
    const used = new Set([...this.players.values()].map(p => p.c)); let c = 0; while (used.has(c)) c++;
    const p = { id: this.nextId++, send, name: String(name || 'Người sống sót').replace(/[<>&]/g, '').slice(0, 14), c };
    this.players.set(p.id, p); this.initPlayer(p);
    this.sendWelcome(p); this.emit({ e: 'msg', m: `${p.name} đã vào phòng`, k: 'join' }); return p;
  }
  sendWelcome(p) {
    p.send({ t: 'hi', id: p.id, code: this.code, seed: this.seed, gone: this.gone, looted: [...this.looted], picked: [...this.picked, ...this.notes], doors: this.w.doors.map(d => d.s), day: this.day, tm: this.time, ph: this.phase, x: p.x, z: p.z, fog: this.seen.join('') });
    this.sendInv(p);
  }
  leave(p) { this.players.delete(p.id); this.emit({ e: 'msg', m: `${p.name} đã rời nhóm`, k: 'join' }); }
  spawnPoint() { const t = [...this.builds.values()].filter(b => b.k === 'tent').pop(); return t ? this.openSpot(t.x, t.z, 1.6, 3.5) : this.openSpot(0, 4, 1.5, 5); }
  farSpot(p) { // mỗi người tỉnh dậy ở một góc đồng hoa, cách trại chừng 60 m
    for (let i = 0; i < 80; i++) { const a = this.a0 + p.c * Math.PI / 2 + rnd(-.45, .45) * (1 + i / 40), r = rnd(54, 66), x = Math.sin(a) * r, z = Math.cos(a) * r; if (this.walk(x, z) && this.reach[Math.floor(z + HALF) * SIZE + Math.floor(x + HALF)] && this.w.biomeAt(x, z) === 0 && this.w.terrain(x, z) > .5) return [x, z]; }
    return this.spawnPoint();
  }
  initPlayer(p) {
    const far = this.day === 1 && this.time < .6 && this.phase === 'explore'; const [x, z] = far ? this.farSpot(p) : this.spawnPoint(); p.met = far ? 0 : 1;
    Object.assign(p, { x, z, a: 0, mv: 0, hp: 100, food: 100, thirst: 100, temp: 0, tox: 0, st: 'ok', bleed: 0, rev: 0, respawn: 0, fl: 0, cd: 0, rel: 0, inv: { ...START }, weps: { fist: 1 }, clip: {}, gear: {}, sel: 'fist', kills: 0, roll: 0, hurtT: 0, hs: 0, hid: 0, h: 0 });
  }
  sendInv(p) { p.send({ t: 'inv', inv: p.inv, weps: p.weps, clip: p.clip, gear: p.gear, sel: p.sel }); }
  give(p, k, n) { p.inv[k] = (p.inv[k] || 0) + n; p.send({ t: 'got', k, n }); p.dirty = 1; }
  arm(p, w) { // nhận vũ khí: bỏ tay không và món cũ kém hơn
    const W = D.WEAPONS[w]; p.weps[w] = 1; if (!W.melee) p.clip[w] = W.mag; else delete p.weps.fist; for (const [a, b] of Object.entries(D.BETTER)) if (b === w) delete p.weps[a]; p.sel = w; p.rel = 0; p.dirty = 1;
  }
  find(p, k, n) { // đạn chỉ rơi khi trong đội có súng hợp, nếu không thì là phế liệu
    const P = [...this.players.values()], ok = k === 'ammo' ? P.some(q => q.weps.pistol || q.weps.rifle) : k === 'shell' ? P.some(q => q.weps.shotgun) : 1; if (ok) this.give(p, k, n); else this.give(p, 'scrap', Math.max(1, Math.round(n / 5)));
  }
  station(p, k) { if (k === 'fire') return this.nearFire(p, 3.8); for (const b of this.builds.values()) if (b.k === k && dist(p, b) < 3.8) return true; return false; }
  meet() { // tụ họp: về tới trại hoặc gặp một người khác
    const P = [...this.players.values()]; for (const p of P) if (!p.met && p.st === 'ok' && (Math.hypot(p.x, p.z) < 13 || P.some(q => q !== p && q.st === 'ok' && dist(p, q) < 11))) { p.met = 1; if (P.length > 1) this.emit({ e: 'msg', m: `${p.name} đã tìm thấy nhóm`, k: 'good' }); }
    if (!this.gath && P.length && P.every(p => p.met)) { this.gath = 1; for (const p of P) this.give(p, 'bandage', 1); this.emit({ e: 'big', a: P.length > 1 ? 'Cả nhóm đã tụ họp' : 'Về tới trại', b: 'Gom gỗ, dựng bàn chế đồ trước khi trời tối' }); }
  }
  has(p, c) { return Object.entries(c).every(([k, n]) => (p.inv[k] || 0) >= n); }
  pay(p, c) { for (const [k, n] of Object.entries(c)) { p.inv[k] -= n; if (p.inv[k] <= 0) delete p.inv[k]; } p.dirty = 1; }
  tell(p, m, k = 'info') { p.send({ t: 'ev', l: [{ e: 'msg', m, k }] }); }
  emit(e) { this.ev.push(e); }

  onMsg(p, m) {
    if (m.t === 'm') { // cập nhật vị trí, có kiểm tra tốc độ
      if (p.st !== 'ok' && p.st !== 'down') return;
      if (![m.x, m.z, m.a].every(Number.isFinite) || m.sq !== (p.sq || 0)) return;
      const now = this.t, dt = Math.min(1, now - (p.mt ?? now) + .12), d = Math.hypot(m.x - p.x, m.z - p.z); p.mt = now;
      if (p.hs) return; if (d > D.SPEED.roll * dt * (p.yk > now ? 1.7 : 1) + 1.2) { p.send({ t: 'tp', x: p.x, z: p.z, sq: p.sq || 0 }); return; }
      p.x = clamp(m.x, -EDGE - 3, EDGE + 3); p.z = clamp(m.z, -EDGE - 3, EDGE + 3); p.a = m.a; p.mv = m.mv | 0; p.ac = m.ac > 0 && m.ac < D.ACTS.length ? m.ac | 0 : 0; { const g = this.w.ground(p.x, p.z); p.h = Number.isFinite(m.y) ? clamp(m.y - g, 0, 5) : 0; p.y = g + p.h; } if (p.mv === 3 && this.t - p.roll > .7) p.roll = this.t; return;
    }
    if (m.t === 'chat') { const s = String(m.m || '').replace(/[<>&]/g, '').slice(0, 90).trim(); if (s) this.emit({ e: 'chat', id: p.id, n: p.name, c: p.c, m: s }); return; }
    if (m.t === 'ping' && Number.isFinite(m.x) && Number.isFinite(m.z)) { this.emit({ e: 'ping', x: r2(m.x), z: r2(m.z), c: p.c, n: p.name }); return; }
    if (m.t === 'again' && (this.phase === 'lost' || this.phase === 'won')) { this.seed = ri(1, 99999); this.reset(); return; }
    if (p.st !== 'ok' || this.phase === 'lost' || this.phase === 'won') return;
    switch (m.t) {
      case 'atk': return this.attack(p, m.a);
      case 'rel': return this.reload(p);
      case 'sel': if (Object.hasOwn(p.weps, m.w)) { p.sel = m.w; p.rel = 0; p.cd = Math.min(p.cd, .2); } return;
      case 'fl': p.fl = m.v ? 1 : 0; return;
      case 'use': return this.use(p, m.k, m.a, m.d);
      case 'craft': return this.craft(p, m.id);
      case 'build': return this.build(p, m);
      case 'act': return this.act(p, m);
      case 'rev': { const o = this.players.get(m.id); if (o && o.st === 'down' && dist(p, o) < 2.6 && this.sees(p, o)) o.revT = this.t; return; }
      case 'share': { let o = null, bd = 6; for (const q of this.players.values()) if (q !== p && q.st === 'ok' && dist(p, q) < bd) { bd = dist(p, q); o = q; }
        if (!o) return this.tell(p, 'Đứng gần đồng đội để chia đồ'); if (!Object.hasOwn(D.ITEMS, m.k) || !p.inv[m.k]) return; const n = m.all ? p.inv[m.k] : 1; this.pay(p, { [m.k]: n }); this.give(o, m.k, n); this.tell(o, `${p.name} đưa bạn ${n} ${D.ITEMS[m.k]}`); return; }
    }
  }
  reload(p) {
    const W = D.WEAPONS[p.sel]; if (W.melee || p.rel > 0 || (p.clip[p.sel] || 0) >= W.mag || !p.inv[W.ammo]) return;
    p.rel = W.reload; this.emit({ e: 'rel', id: p.id });
  }
  attack(p, a) {
    if (p.hs) return;
    if (!Number.isFinite(a) || p.cd > .06 || p.rel > 0) return; const late = Math.max(-.06, p.cd); /* bù trễ nhịp server để súng nhanh không hụt phát */ const W = D.WEAPONS[p.sel]; p.a = a;
    if (W.melee) {
      p.cd = W.cd + late; let hit = 0;
      for (const m of [...this.mobs.values()]) { if (m.ug) continue; const M = D.MOBS[m.k], d = dist(p, m); if (d < W.range + M.r && (d < .8 || angDiff(Math.atan2(m.x - p.x, m.z - p.z), a) < W.arc) && this.sees(p, m)) { this.hurtMob(m, W.dmg, p, a, W.kb); hit = 1; } }
      if (!hit) { // chặt cây, đập đá
        let best = null, bd = 1e9;
        for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) for (const c of this.w.near(p.x + dx * 3, p.z + dz * 3) || []) {
          if (!c.on || c.id === undefined) continue; const q = this.w.props[c.id]; if (!D || !q || q.gone) continue; const pd = PDS[q.t]; if (!pd.hp) continue;
          const d = Math.hypot(q.x - p.x, q.z - p.z) - (c.r || Math.max(c.hw, c.hd)); if (d < 1.7 && d < bd && angDiff(Math.atan2(q.x - p.x, q.z - p.z), a) < 1.1) { bd = d; best = q; }
        }
        const rock = best && !!PDS[best.t].y?.stone, pow = best ? rock ? W.mine : W.chop : 0; if (best && !pow) { if ((p.tipT || 0) < this.t) { p.tipT = this.t + 4; this.tell(p, rock ? 'Cần rìu đá hoặc cuốc đá mới đập được' : 'Cần rìu mới chặt được. Nhặt cành, đá, cỏ sợi rồi nhấn Tab'); } this.emit({ e: 'mel', id: p.id, a: r2(a), h: 0 }); return; }
        if (best) { hit = 2; const pd = PDS[best.t], hp = (this.hurtProps.get(best.id) ?? pd.hp) - pow; this.hurtProps.set(best.id, hp); this.emit({ e: 'chop', i: best.id, a: r2(a), f: hp <= 0 ? 1 : 0 });
          if (hp <= 0) { this.w.removeProp(best.id); this.gone.push(best.id); this.openNav(best); for (const [k, n] of Object.entries(pd.y)) this.give(p, k, n + (best.s > 1.1 ? 1 : 0)); if (pd.y.wood) this.give(p, 'stick', 1); if (rock && p.sel === 'pick' && Math.random() < .35) this.give(p, 'iron', 1); } }
      }
      this.emit({ e: 'mel', id: p.id, a: r2(a), h: hit }); this.noise(p, 9);
    } else {
      if (!(p.clip[p.sel] > 0)) { this.reload(p); if (p.rel <= 0) this.emit({ e: 'dry', id: p.id }); p.cd = .3; return; }
      p.clip[p.sel]--; p.cd = W.cd + late; p.dirty = 1; const l = [];
      for (let i = 0; i < (W.pellets || 1); i++) {
        const an = a + (Math.random() + Math.random() - 1) * W.spread; let len = this.w.ray(p.x, p.z, an, W.range, p.y), tgt = null;
        const sx = Math.sin(an), sz = Math.cos(an);
        for (const m of this.mobs.values()) { if (m.ug) continue; const dx = m.x - p.x, dz = m.z - p.z, al = dx * sx + dz * sz; if (al < 0 || al > len) continue; if (Math.abs(dx * sz - dz * sx) < D.MOBS[m.k].r + .22) { len = al; tgt = m; } }
        if (tgt) this.hurtMob(tgt, W.dmg * (W.pellets && len < 5 ? 1.35 : 1), p, an, W.kb); else if (len < W.range - .3) { const x = p.x + sx * (len + .2), z = p.z + sz * (len + .2), o = (this.fuels ??= this.w.props.filter(o => o.t === 'fuel')).find(o => !o.gone && Math.hypot(o.x - x, o.z - z) < .75); if (o) this.booms.push({ q: o, t: .05, p }); } l.push([r2(an), r2(len)]);
      }
      this.emit({ e: 'shot', id: p.id, w: p.sel, l }); this.noise(p, W.noise); if (!p.clip[p.sel]) this.reload(p);
    }
  }
  boom(q, p) { // thùng xăng nổ, có thể nổ dây chuyền
    if (q.gone) return; this.w.removeProp(q.id); this.gone.push(q.id); this.openNav(q); this.emit({ e: 'boom', i: q.id, x: r2(q.x), z: r2(q.z) }); this.fires.push({ x: q.x, z: q.z, t: 4, o: p?.id });
    for (const m of [...this.mobs.values()]) { const d = Math.hypot(m.x - q.x, m.z - q.z); if (d < 5.5) this.hurtMob(m, 190 * (1 - d / 8), p, Math.atan2(m.x - q.x, m.z - q.z), 7, 1); } for (const o of this.players.values()) { const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < 4.6) this.hurtPlayer(o, 42 * (1 - d / 6), Math.atan2(o.x - q.x, o.z - q.z)); }
    this.noise(q, 40); for (const o of this.fuels ??= this.w.props.filter(o => o.t === 'fuel')) if (!o.gone && Math.hypot(o.x - q.x, o.z - q.z) < 4.5) this.booms.push({ q: o, t: .18, p });
  }
  openNav(q) { for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) { const X = Math.floor(q.x + x) + .5, Z = Math.floor(q.z + z) + .5, s = this.w.push(X, Z, .36); if (Math.hypot(s[0] - X, s[1] - Z) < .16 && this.w.ground(X, Z) > -WADE) this.nav[(Z + HALF - .5) * SIZE + X + HALF - .5] = 1; } }
  noise(p, r) { for (const m of this.mobs.values()) { const d = dist(p, m); if (d < r) { if (D.MOBS[m.k].animal) m.flee = this.t + 5; else if (!m.tgt && (m.k !== 4 || d < 14)) { m.tgt = p.id; m.aggro = this.t + 12; } } } }
  use(p, k, a, d) {
    if (k === 'food') k = D.EAT_ORDER.find(f => p.inv[f]); else if (k === 'heal') k = p.hp < 55 && p.inv.medkit && !p.inv.bandage ? 'medkit' : p.inv.bandage ? 'bandage' : 'medkit';
    if (!k || !Object.hasOwn(D.ITEMS, k) || !p.inv[k]) return this.tell(p, 'Bạn không có món đó');
    if (k === 'water') { p.thirst = Math.min(100, p.thirst + 45); }
    else if (Object.hasOwn(D.FOOD, k)) { const f = D.FOOD[k]; p.food = Math.min(100, p.food + f[0]); p.thirst = Math.min(100, p.thirst + f[1]); p.hp = clamp(p.hp + f[2], 1, 100); }
    else if (Object.hasOwn(D.HEAL, k)) { if (p.hp >= 100) return this.tell(p, 'Máu đang đầy'); p.hp = Math.min(100, p.hp + D.HEAL[k]); }
    else if (k === 'molotov') { if (!Number.isFinite(a)) return; const L = clamp(+d || 8, 2, 13), x = p.x + Math.sin(a) * L, z = p.z + Math.cos(a) * L; this.shots.push({ k: 'mol', x, z, t: .7, o: p.id }); this.emit({ e: 'throw', id: p.id, x: r2(x), z: r2(z), k: 'mol', d: .7 }); }
    else return;
    this.pay(p, { [k]: 1 }); if (k !== 'molotov') this.emit({ e: 'use', id: p.id, k });
  }
  craft(p, id) {
    const r = D.RECIPES.find(q => q.id === id); if (!r || r.b) return; if (!this.has(p, r.c)) return this.tell(p, 'Chưa đủ nguyên liệu');
    if (r.w && D.owns(p.weps, r.w) || r.g && p.gear[r.g]) return this.tell(p, 'Bạn đã có rồi'); if (r.at && !this.station(p, r.at)) return this.tell(p, `Phải đứng cạnh ${D.STATIONS[r.at]}`);
    this.pay(p, r.c); if (r.i) this.give(p, r.i, r.q); if (r.w) this.arm(p, r.w); if (r.g) p.gear[r.g] = 1; p.dirty = 1; this.emit({ e: 'craft', id: p.id, k: id });
  }
  build(p, m) {
    const r = D.RECIPES.find(q => q.b && q.b === m.k); if (!r || ![m.x, m.z, m.r].every(Number.isFinite)) return; const B = D.BUILDS[r.b]; if (B.part) return this.buildPart(p, r, B, D.snap(r.b, m.x, m.z, m.r));
    if (Math.hypot(m.x - p.x, m.z - p.z) > 6 || this.w.terrain(m.x, m.z) < -.2 || this.builds.size > 400) return this.tell(p, 'Không đặt được ở đây');
    const q = this.w.push(m.x, m.z, .4); if (B.r !== 0 && !B.box && Math.hypot(q[0] - m.x, q[1] - m.z) > .1) return this.tell(p, 'Vướng vật cản');
    if (!this.has(p, r.c)) return this.tell(p, 'Chưa đủ nguyên liệu');
    if (r.at && !this.station(p, r.at)) return this.tell(p, `Phải đứng cạnh ${D.STATIONS[r.at]}`);
    this.pay(p, r.c); const b = { id: this.nextId++, k: r.b, x: m.x, z: m.z, r: m.r, hp: B.hp, cd: 0 };
    if (B.r || B.box) b.col = this.w.addCol({ x: b.x, z: b.z, h: b.k === 'wall' ? 1 : .9, b: b.id, ...(B.box ? { hw: B.box[0], hd: B.box[1], c: Math.cos(m.r), s: Math.sin(m.r) } : { r: B.r }) });
    this.builds.set(b.id, b); this.emit({ e: 'build', ...this.packB(b), o: p.id });
  }
  sees(a, b) { return this.w.clear(a.x, a.z, b.x, b.z); }
  at(part, x, z) { for (const b of this.builds.values()) if (D.BUILDS[b.k].part === part && Math.abs(b.x - x) < .1 && Math.abs(b.z - z) < .1) return b; return null; }
  buildPart(p, r, B, s) {
    const no = t => this.tell(p, t), C = D.GRID, h = C / 2; if (Math.hypot(s.x - p.x, s.z - p.z) > 7.5 || this.builds.size > 400) return no('Không đặt được ở đây'); if (this.at(B.part, s.x, s.z)) return no('Chỗ này đã có rồi'); if (!this.has(p, r.c)) return no('Chưa đủ nguyên liệu');
    let y, clear = [];
    if (B.part === 'f') {
      const T = [[0, 0], [-h, -h], [h, -h], [-h, h], [h, h]].map(([a, b]) => this.w.terrain(s.x + a, s.z + b)), hi = Math.max(...T), lo = Math.min(...T); if (lo < -.2) return no('Không dựng nhà trên nước được'); if (hi - lo > 1.3) return no('Đất dốc quá, tìm chỗ phẳng hơn'); if (Math.hypot(s.x, s.z) < 4) return no('Chừa chỗ cho đống lửa');
      for (const o of this.w.props) { if (o.gone || Math.abs(o.x - s.x) > 8 || Math.abs(o.z - s.z) > 8) continue; const d = Math.max(Math.abs(o.x - s.x), Math.abs(o.z - s.z)); if (o.col.some(c => c.on && Math.max(Math.abs(c.x - s.x), Math.abs(c.z - s.z)) < h + (c.r || Math.max(c.hw, c.hd)) * .8)) return no('Vướng vật cản, chặt cây hoặc đập đá trước đã'); if (d < h + .3 && !o.col.length && PDS[o.t].o) clear.push(o); }
      y = hi + .16; for (const [a, b] of [[C, 0], [-C, 0], [0, C], [0, -C]]) { const n = this.at('f', s.x + a, s.z + b); if (n && n.y >= hi + .04 && n.y - lo < 1.8) { y = n.y; break; } } // nối liền với sàn bên cạnh
    } else {
      const N = B.part === 'w' ? s.r ? [[-h, 0], [h, 0]] : [[0, -h], [0, h]] : [[0, 0]], f = N.map(([a, b]) => this.at('f', s.x + a, s.z + b)).find(Boolean); if (!f) return no('Phải đặt sàn trước'); y = f.y;
      if (B.part === 'r' && this.edges(s.x, s.z).filter(Boolean).length < 2 && ![[C, 0], [-C, 0], [0, C], [0, -C]].some(([a, b]) => this.at('r', s.x + a, s.z + b))) return no('Mái cần ít nhất hai bức tường đỡ');
      if (B.part === 'w') for (const q of this.players.values()) if (q.st === 'ok') { const u = Math.abs(s.r ? q.x - s.x : q.z - s.z), v = Math.abs(s.r ? q.z - s.z : q.x - s.x); if (u < .3 && v < h) return no('Có người đang đứng ở đó'); }
    }
    this.pay(p, r.c); for (const o of clear) if (o.t !== 'note') { this.w.removeProp(o.id); this.gone.push(o.id); this.emit({ e: 'clear', i: o.id }); }
    const b = { id: this.nextId++, k: r.b, x: s.x, z: s.z, r: s.r, y, hp: B.hp, cd: 0, s: 1 }; if (B.box) b.col = this.w.addCol({ x: b.x, z: b.z, y, h: B.h, wl: B.h >= 2, b: b.id, hw: B.box[0], hd: B.box[1], c: Math.cos(b.r), s: Math.sin(b.r) });
    if (B.part === 'f') this.w.decks.push(b.deck = { x: b.x, z: b.z, hw: h, hd: h, c: 1, s: 0, y, own: b.id }); this.builds.set(b.id, b); this.emit({ e: 'build', ...this.packB(b), o: p.id });
  }
  edges(x, z) { const h = D.GRID / 2; return [[h, 0], [-h, 0], [0, h], [0, -h]].map(([a, b]) => this.at('w', x + a, z + b)); }
  room(p) { // nhà tự dựng có kín không: loang qua các ô, gặp chỗ hở hoặc thiếu mái là không kín
    const C = D.GRID, x = Math.round(p.x / C) * C, z = Math.round(p.z / C) * C; if (!this.at('f', x, z)) return 0; const Q = [[x, z]], S = new Set([x + ',' + z]);
    for (let i = 0; i < Q.length; i++) { if (i > 24) return 0; const [a, b] = Q[i]; if (!this.at('f', a, b) || !this.at('r', a, b)) return 0; const E = this.edges(a, b); [[C, 0], [-C, 0], [0, C], [0, -C]].forEach(([u, v], k) => { const w = E[k]; if (w && !(w.k === 'gate' && !w.s)) return; const n = (a + u) + ',' + (b + v); if (!S.has(n)) { S.add(n); Q.push([a + u, b + v]); } }); } return 1;
  }
  packB(b) { return { i: b.id, k: b.k, x: r2(b.x), z: r2(b.z), r: r2(b.r), ...(b.y !== undefined ? { y: r2(b.y), s: b.s } : {}) }; }
  act(p, m) {
    if (m.k === 'prop') {
      const q = this.w.props[m.i]; if (!q || q.gone || Math.hypot(q.x - p.x, q.z - p.z) > 5.6 || !this.sees(p, q)) return; const pd = PDS[q.t];
      if (pd.g && !this.picked.has(q.id)) { this.picked.add(q.id); for (const [k, n] of Object.entries(pd.g)) this.give(p, k, n); this.emit({ e: 'pick', i: q.id, id: p.id }); }
      else if (pd.loot && !this.looted.has(q.id)) {
        this.looted.add(q.id); if (q.t === 'safe') { if (!p.weps.pistol) this.arm(p, 'pistol'); this.give(p, 'medkit', 1); this.give(p, 'ammo', ri(24, 40)); this.find(p, 'shell', ri(6, 12)); this.give(p, 'scrap', ri(8, 14)); this.emit({ e: 'loot', i: q.id, id: p.id }); this.noise(p, 26); return; } let n = 0; const T = [...D.LOOT.base, ...D.LOOT[BIOMES[q.b]]];
        for (const [k, c, a, b] of T) if (Math.random() < c * .75 && n < 5) { this.find(p, k, ri(a, b)); n++; } if (!n) this.give(p, 'scrap', ri(1, 3));
        if ((q.t === 'car' || q.t === 'van' || q.t === 'bus')) this.give(p, 'scrap', ri(2, 4)); this.emit({ e: 'loot', i: q.id, id: p.id }); this.noise(p, 8);
      }
    } else if (m.k === 'door') {
      const d = this.w.doors[m.i]; if (!d || Math.hypot(d.x - p.x, d.z - p.z) > d.gap + 2.4) return;
      if (d.s === 2) { if ((p.inv.wood || 0) < 2) return this.tell(p, 'Cần 2 gỗ để sửa cửa'); this.pay(p, { wood: 2 }); d.hp = 260; } this.w.setDoor(d.i, d.s === 1 ? 0 : 1); this.emit({ e: 'door', i: d.i, s: d.s, id: p.id }); this.noise(p, 5);
    } else if (m.k === 'gate') {
      const b = this.builds.get(m.i); if (!b || b.k !== 'gate' || dist(p, b) > 4) return; b.s = b.s ? 0 : 1; b.col.on = !!b.s; this.emit({ e: 'gate', i: b.id, s: b.s, id: p.id }); this.noise(p, 5);
    } else if (m.k === 'raze') { // tháo đồ đã dựng, lấy lại một nửa
      const b = this.builds.get(m.i); if (!b || dist(p, b) > 4.5) return; for (const [k, n] of Object.entries(D.RECIPES.find(r => r.b === b.k).c)) if (n > 1) this.give(p, k, Math.floor(n / 2)); this.killBuild(b);
    } else if (m.k === 'hide') {
      const q = this.w.props[m.i]; if (!q || q.gone || !PDS[q.t].hide || p.hs || Math.hypot(q.x - p.x, q.z - p.z) > 3.4 || !this.sees(p, q)) return;
      if (this.phase !== 'explore') return this.tell(p, 'Tháp đang gọi chúng tới, trốn lúc này vô ích', 'bad');
      for (const z of this.mobs.values()) if (z.tgt === p.id && dist(z, p) < 9) return this.tell(p, 'Zombie đang bám theo, cắt đuôi trước đã', 'bad');
      if (q.t === 'locker' && [...this.players.values()].some(o => o.hs === q.id + 1)) return this.tell(p, 'Trong tủ có người rồi');
      p.hs = q.id + 1; p.hid = 2; p.mv = 0; p.fl = 0; for (const z of this.mobs.values()) if (z.tgt === p.id) z.tgt = 0; this.emit({ e: 'hide', id: p.id, i: q.id, v: 1 });
    } else if (m.k === 'rest') { // ngồi khúc gỗ hoặc nằm giường
      const bb = m.b && this.builds.get(m.i), q = bb ? bb.k === 'cot' && { t: 'bed', x: bb.x, z: bb.z } : this.w.props[m.i]; if (!q || q.gone || q.t !== 'log' && q.t !== 'bed' || Math.hypot(q.x - p.x, q.z - p.z) > 3.4 || !this.sees(p, q)) return; for (const z of this.mobs.values()) if (z.tgt === p.id && dist(z, p) < 14) return this.tell(p, 'Có zombie gần đây, chưa nghỉ được', 'bad');
      p.hp = Math.min(100, p.hp + (q.t === 'bed' ? 7 : 4)); if (q.t !== 'bed') return; p.slp = this.t + 2.4; const P = [...this.players.values()].filter(o => o.st === 'ok'), n = P.filter(o => o.slp > this.t).length; if (this.phase !== 'explore' || !D.isNight(this.time)) return;
      if (n < P.length) { if ((this.slpT || 0) < this.t) { this.slpT = this.t + 5; this.emit({ e: 'msg', m: `${n}/${P.length} người đang ngủ. Cả đội cùng ngủ thì trời sẽ sáng`, k: 'good' }); } return; }
      this.time = .2299; for (const o of P) { o.slp = 0; o.hp = 100; o.food = Math.max(5, o.food - 14); o.thirst = Math.max(5, o.thirst - 16); } for (const z of [...this.mobs.values()]) if (z.k !== 4 && !z.tgt) this.mobs.delete(z.id); this.emit({ e: 'sleep' });
    } else if (m.k === 'horn') {
      const q = this.w.props[m.i]; if (!q || q.gone || !['car', 'van', 'bus'].includes(q.t) || Math.hypot(q.x - p.x, q.z - p.z) > 6.5) return; if ((q.hornT || 0) > this.t) return this.tell(p, 'Bình điện yếu, chờ một lát'); q.hornT = this.t + 25; this.emit({ e: 'horn', i: q.id }); const lf = { x: q.x, z: q.z, h: 1 }; this.flow(lf);
      for (const z of this.mobs.values()) { const M = D.MOBS[z.k]; if (z.k === 4 || Math.hypot(z.x - q.x, z.z - q.z) > 48) continue; if (M.animal) { z.flee = this.t + 6; continue; } const t = this.players.get(z.tgt); if (t && dist(t, z) < 5) continue; z.tgt = 0; z.lure = this.t + 13; z.lf = lf; z.lx = q.x + rnd(-2.5, 2.5); z.lz = q.z + rnd(-2.5, 2.5); }
    } else if (m.k === 'radio') {
      const q = this.w.props[m.i]; if (!q || q.t !== 'radio' || Math.hypot(q.x - p.x, q.z - p.z) > 3.4 || (q.rT || 0) > this.t || !this.sees(p, q)) return; q.rT = this.t + 4; this.emit({ e: 'radio', i: q.id, n: Math.floor(Math.random() * 1e4) });
    } else if (m.k === 'pump') {
      const q = this.w.props[m.i]; if (!q || q.t !== 'pump' || Math.hypot(q.x - p.x, q.z - p.z) > 6) return; if ((q.pT || 0) > this.t) return this.tell(p, `Máy bơm cạn, chờ ${Math.ceil(q.pT - this.t)} giây`); q.pT = this.t + 75; this.give(p, 'molotov', 1); this.noise(p, 16);
    } else if (m.k === 'unhide') { this.unhide(p);
    } else if (m.k === 'note') {
      const q = this.w.props[m.i]; if (!q || !PDS[q.t].note || this.notes.has(q.id) || Math.hypot(q.x - p.x, q.z - p.z) > 3.2 || !this.sees(p, q)) return; this.notes.add(q.id); this.emit({ e: 'note', i: q.id, id: p.id, n: p.name });
    } else if (m.k === 'drink') {
      const a = p.a, x = p.x + Math.sin(a) * .8, z = p.z + Math.cos(a) * .8; if (Math.min(this.w.terrain(p.x, p.z), this.w.terrain(x, z)) > .12 && !this.nearWell(p)) return; const b = BIOMES[this.w.biomeAt(p.x, p.z)];
      if (b === 'coast' && this.w.samp(this.w.RDist, p.x, p.z) > 4) return this.tell(p, 'Nước biển mặn chát, không uống được'); if (p.drinkT > this.t) return; p.drinkT = this.t + .6;
      p.thirst = Math.min(100, p.thirst + 22); if (b === 'swamp') { p.hp = Math.max(1, p.hp - 7); this.tell(p, 'Nước đầm lầy bẩn, bạn đau bụng'); } this.emit({ e: 'use', id: p.id, k: 'water' });
    } else if (m.k === 'cook') {
      if (!this.nearFire(p, 3.2)) return; const n = p.inv.meat || 0; if (!n) return this.tell(p, 'Không có thịt để nướng'); this.pay(p, { meat: n }); this.give(p, 'cooked', n);
    } else if (m.k === 'part') {
      const at = PART_POS[m.b]; if (!at || !this.partsLeft.has(m.b) || Math.hypot(at[0] - p.x, at[1] - p.z) > 3.2 || !this.w.clear(p.x, p.z, at[0], at[1])) return;
      if ([...this.mobs.values()].some(z => z.k === 4 && z.skin === BIOMES.indexOf(m.b) && !z.siege)) return this.tell(p, 'Hạ thủ lĩnh canh giữ trước đã', 'bad');
      this.partsLeft.delete(m.b); this.parts.push(m.b); this.emit({ e: 'part', b: m.b, n: p.name, c: this.parts.length });
      if (!this.partsLeft.size) this.emit({ e: 'big', a: 'Đủ 5 linh kiện', b: 'Mang tới tháp phát sóng trên Đỉnh Tuyết Câm' });
    } else if (m.k === 'tower') {
      if (Math.hypot(POI.tower[0] - p.x, POI.tower[1] - p.z) > 4.5 || this.phase !== 'explore') return;
      if (this.partsLeft.size) return this.tell(p, `Còn thiếu ${this.partsLeft.size} linh kiện`, 'bad');
      this.phase = 'siege'; this.siege = HOLD.siege; this.emit({ e: 'big', a: 'Tín hiệu đã phát', b: `Cầm cự ${HOLD.siege} giây chờ trực thăng`, k: 'siege' });
    } else if (m.k === 'fix') {
      const b = this.builds.get(m.i); if (!b || dist(p, b) > 4) return; const max = D.BUILDS[b.k].hp; if (b.hp >= max) return; if (!p.inv.wood) return this.tell(p, 'Cần 1 gỗ để sửa'); this.pay(p, { wood: 1 }); b.hp = Math.min(max, b.hp + 80); this.emit({ e: 'fix', i: b.id });
    }
  }
  unhide(p) { if (!p.hs) return; this.emit({ e: 'hide', id: p.id, i: p.hs - 1, v: 0 }); p.hs = 0; p.hid = 0; p.mt = this.t; }
  nearWell(p) { return Math.hypot(p.x, p.z - 11.5) < 2.8; }
  nearFire(p, r) { if (Math.hypot(p.x, p.z) < r) return true; for (const b of this.builds.values()) if ((b.k === 'fire' || (b.k === 'torch' && r > 4)) && dist(p, b) < (b.k === 'torch' ? 2.5 : r)) return true; return false; }

  hurtPlayer(p, n, a) {
    if (p.st !== 'ok' || p.hs || this.t - p.roll < .38) return; if (p.gear.vest) n *= .7; p.hp -= n; p.hurtT = this.t; this.emit({ e: 'hurt', id: p.id, n: Math.round(n), a });
    if (p.hp <= 0) this.down(p);
  }
  down(p) {
    this.unhide(p); p.hp = 0; const mates = [...this.players.values()].some(q => q !== p && q.st === 'ok');
    if (mates) { p.st = 'down'; p.bleed = HOLD.bleed; p.rev = 0; this.emit({ e: 'msg', m: `${p.name} gục rồi! Tới cứu ngay`, k: 'bad' }); }
    else this.die(p);
  }
  die(p) {
    p.st = 'dead'; p.respawn = 8; this.lives--; this.emit({ e: 'die', id: p.id, n: p.name, l: Math.max(0, this.lives) });
    for (const k of Object.keys(p.inv)) { p.inv[k] = Math.ceil(p.inv[k] * .6); } p.dirty = 1;
    for (const q of this.players.values()) if (q.st === 'down' && ![...this.players.values()].some(o => o.st === 'ok')) { q.st = 'dead'; q.respawn = 8; this.lives--; }
    if (this.lives <= 0 && ![...this.players.values()].some(o => o.st === 'ok')) { this.phase = 'lost'; this.emit({ e: 'end', w: 0, d: this.day, k: this.kills }); }
  }

  // ---------- quái
  addMob(k, x, z, o = {}) {
    const M = D.MOBS[k], n = this.players.size, id = this.nextId++, hard = M.animal ? 1 : 1 + (this.day - 1) * .1 + Math.max(0, n - 1) * (k === 4 ? .45 : .12);
    const m = { id, k, x, z, a: Math.random() * TAU, hp: M.hp * hard, mh: M.hp * hard, st: 0, skin: o.skin ?? this.w.biomeAt(x, z), tgt: 0, aggro: 0, cd: 0, wind: 0, wx: x, wz: z, wt: 0, v: ri(0, 3), kx: 0, kz: 0, ...o };
    this.mobs.set(id, m); return m;
  }
  hurtMob(m, n, p, a, kb, raw) {
    const M = D.MOBS[m.k]; if (m.ug) return; let blk = 0; if (M.shield && p && !raw && m.st !== 3 && angDiff(a + Math.PI, m.a) < 1.05) { blk = 1; n *= .15; kb *= .3; }
    if (M.scream && m.sc && m.wind > 0) { m.wind = 0; m.sc = 0; m.cd = 5; } m.hp -= n; const f = kb / (M.heavy ? 5 : 1); m.kx += Math.sin(a) * f; m.kz += Math.cos(a) * f; if (M.animal) m.flee = this.t + 6; else if (p) { m.tgt = p.id; m.aggro = this.t + 14; if (!M.heavy && !blk) m.stun = this.t + .16; }
    this.emit({ e: 'hit', i: m.id, n: Math.round(n), x: r2(m.x), z: r2(m.z), a: r2(a), k: m.hp <= 0 ? 1 : 0, b: blk || undefined });
    if (m.hp <= 0) {
      this.mobs.delete(m.id); if (M.animal) { if (p) this.give(p, 'meat', M.meat); return; } this.kills++; if (p) p.kills++;
      if (p && Math.random() < .3) { const k = ['cloth', 'scrap', 'ammo', 'ammo'][ri(0, 3)]; this.find(p, k, k === 'ammo' ? ri(3, 8) : 1); }
      if (M.split) this.shots.push({ k: 'hatch', x: m.x, z: m.z, t: .2, n: M.split, tgt: p?.id || m.tgt, sk: m.skin }); if (M.burn) this.flame(m, 1.7, 3);
      if (M.boom) this.shots.push({ k: 'pus', x: m.x, z: m.z, t: .28, o: p?.id });
      if ((m.k === 2 || M.shield) && p) this.give(p, 'scrap', m.k === 2 ? 4 : 3);
      if (m.k === 4) { for (const q of this.players.values()) if (dist(q, m) < 40) { this.give(q, 'scrap', 6); if (!q.weps.pistol) this.arm(q, 'pistol'); this.give(q, 'ammo', 20); this.give(q, 'bandage', 1); } if (!m.siege) this.emit({ e: 'big', a: 'Thủ lĩnh đã gục', b: 'Nhặt linh kiện nó canh giữ' }); }
    }
  }
  flow(p) { // BFS quanh người chơi để zombie đi vòng qua nhà cửa
    const S = 96, H = 48, ox = Math.floor(p.x) + HALF - H, oz = Math.floor(p.z) + HALF - H, F = p.F || (p.F = new Uint16Array(S * S)), q = p.Q || (p.Q = new Int32Array(S * S)); F.fill(65535);
    let h = 0, t = 0; F[H * S + H] = 0; q[t++] = H * S + H;
    while (h < t) {
      const i = q[h++], x = i % S, z = i / S | 0, d = F[i] + 1; if (d > 62) break;
      for (let k = 0; k < 4; k++) { const X = x + (k === 0) - (k === 1), Z = z + (k === 2) - (k === 3); if (X < 0 || Z < 0 || X >= S || Z >= S) continue; const j = Z * S + X; if (F[j] !== 65535) continue; const gx = X + ox, gz = Z + oz; if (gx < 0 || gz < 0 || gx >= SIZE || gz >= SIZE || !this.nav[gz * SIZE + gx] && !(p.h > .4 && Math.abs(X - H) < 4 && Math.abs(Z - H) < 4)) continue; F[j] = d; q[t++] = j; }
    }
    p.fx = ox; p.fz = oz;
  }
  steer(m, p) {
    const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1; let clear = true;
    for (let t = .7; t < d && t < 14; t += .7) if (!this.walk(m.x + dx / d * t, m.z + dz / d * t)) { clear = false; break; }
    if (clear || !p.F) return [dx / d, dz / d];
    const X = Math.floor(m.x) + HALF - p.fx, Z = Math.floor(m.z) + HALF - p.fz; let b = 65535, bx = 0, bz = 0;
    for (let z = -1; z < 2; z++) for (let x = -1; x < 2; x++) { if (!x && !z) continue; const a = X + x, c = Z + z; if (a < 0 || c < 0 || a > 95 || c > 95) continue; if (x && z && (p.F[Z * 96 + a] === 65535 || p.F[c * 96 + X] === 65535)) continue; const v = p.F[c * 96 + a] + (x && z ? .4 : 0); if (v < b) { b = v; bx = a; bz = c; } }
    if (b >= 65535) return [dx / d, dz / d]; const ex = bx + p.fx - HALF + .5 - m.x, ez = bz + p.fz - HALF + .5 - m.z, e = Math.hypot(ex, ez) || 1; return [ex / e, ez / e];
  }
  stepMob(m, dt) {
    const M = D.MOBS[m.k], night = D.isNight(this.time); let vx = 0, vz = 0; m.cd -= dt;
    if (M.animal) {
      let near = null, bd = 9; for (const p of this.players.values()) if (p.st === 'ok') { const d = dist(p, m); if (d < (p.mv === 2 ? 11 : 7) && d < bd) { bd = d; near = p; } }
      if (near) { m.flee = this.t + 2.5; m.fa = Math.atan2(m.x - near.x, m.z - near.z) + rnd(-.3, .3); }
      if (m.flee > this.t) { m.st = 2; if (m.fa === undefined) m.fa = m.a; vx = Math.sin(m.fa) * M.sp; vz = Math.cos(m.fa) * M.sp; }
      else { m.wt -= dt; if (m.wt < 0) { m.wt = rnd(2, 7); m.go = Math.random() < .5; m.fa = Math.random() * TAU; } m.st = m.go ? 1 : 0; if (m.go) { vx = Math.sin(m.fa) * 1.3; vz = Math.cos(m.fa) * 1.3; } }
    } else {
      let p = this.players.get(m.tgt); if (p && (p.st !== 'ok' || p.hid === 2 || this.t > m.aggro && dist(p, m) > (p.hid ? 4 : 20))) { p = null; m.tgt = 0; }
      if (!p || (m.id + this.n) % 15 === 0) { let f = null, bd = this.phase === 'siege' ? 90 : m.k === 4 ? 13 : night ? 22 : 13; for (const q of this.players.values()) if (q.st === 'ok' && q.hid !== 2) { const d = dist(q, m) * (q.mv === 0 && !night ? 1.25 : 1) * (m.lure > this.t ? 2.5 : 1) * (q.hid && this.phase !== 'siege' ? 2.6 : 1); if (d < bd) { bd = d; f = q; } } if (f) { p = f; if (!m.tgt) this.emit({ e: 'growl', i: m.id, k: m.k }); m.tgt = p.id; m.aggro = this.t + 8; } }
      if (m.home && !m.siege && Math.hypot(m.x - m.home[0], m.z - m.home[1]) > 34) { p = null; m.tgt = 0; m.ret = this.t + 5; m.hp = Math.min(m.mh, m.hp + 200 * dt); }
      if (m.ret > this.t) p = null;
      if (m.ug && !p) { m.ug = 0; this.emit({ e: 'emerge', i: m.id }); }
      if (m.lp > 0) { // đang bay tới
        m.lp -= dt; vx = m.lvx; vz = m.lvz; m.st = 4; for (const q of this.players.values()) if (!m.lh && q.st === 'ok' && dist(q, m) < 1.05) { m.lh = 1; m.lp = Math.min(m.lp, .05); this.hurtPlayer(q, M.dmg * (1 + (this.day - 1) * .05), r2(m.a)); }
        if (m.lp <= 0) { m.stun = this.t + (m.lh ? .3 : .85); m.cd = 2.6; }
      }
      else if (m.wind > 0) { m.wind -= dt; m.st = 3; if (m.wind <= 0) this.strike(m, p, M); }
      else if (m.stun > this.t) m.st = 1;
      else if (M.dig && p && (m.ug || dist(p, m) > 4.5 && this.t > (m.up || 0))) { // chui ngầm tới sát chân rồi trồi lên
        if (!m.ug) { m.ug = 1; this.emit({ e: 'dig', i: m.id }); } const [sx, sz] = this.steer(m, p), d = dist(p, m); m.st = 5; m.a = Math.atan2(sx, sz); if (d < 1.9 && !(p.h > 1)) { m.ug = 0; m.up = this.t + 4.5; m.wind = .5; m.cd = 1.6; m.a = Math.atan2(p.x - m.x, p.z - m.z); this.emit({ e: 'emerge', i: m.id }); } else if (d > 1.2) { vx = sx * M.sp; vz = sz * M.sp; }
      }
      else if (p) {
        const d = dist(p, m), [sx, sz] = this.steer(m, p), face = Math.atan2(p.x - m.x, p.z - m.z); if (M.shield) { const e = ((face - m.a) % TAU + TAU + Math.PI) % TAU - Math.PI; m.a += clamp(e, -1.9 * dt, 1.9 * dt); } else m.a = face; const open = d > 8 || this.sees(m, p), see = () => this.w.ray(m.x, m.z, face, d) >= d - .5;
        if (m.bk > this.t) { vx = -sx * M.sp * .8; vz = -sz * M.sp * .8; m.a = Math.atan2(vx, vz); m.st = 2; }
        else if (M.boom && d < M.reach && !(p.h > 1)) { m.wind = .8; m.pop = 1; this.emit({ e: 'fuse', i: m.id }); }
        else if (M.scream && d < M.scream && d > 2 && m.cd <= 0 && see()) { m.wind = 1.1; m.sc = 1; m.cd = 14; this.emit({ e: 'inhale', i: m.id }); }
        else if (M.scream && open && d > 2 && d < 7) m.st = 0;
        else if (M.leap && d < M.leap && d > 3.2 && m.cd <= 0 && see()) { m.wind = .5; m.lw = 1; m.cd = 3; this.emit({ e: 'crouch', i: m.id }); }
        else if (M.grab && d < M.grab && d > 3 && m.cd <= 0 && see()) { m.wind = .6; m.gb = 1; m.cd = 5; this.emit({ e: 'gape', i: m.id }); }
        else if (M.spit && d < M.reach && d > 3 && m.cd <= 0 && open) { m.wind = .5; m.cd = 3; }
        else if (d < (M.spit ? 1.3 : M.reach) + (p.h > .5 ? .9 : 0) && m.cd <= 0 && open) { m.wind = M.heavy ? .55 : .32; m.cd = M.heavy ? 1.7 : 1.15; m.hitB = 0; }
        else if (!open || !(M.spit && d < 6) && d > M.reach * (M.shield ? .95 : .7)) { const s = (M.dig ? 2.2 : M.sp) * (night && !M.heavy ? this.day === 1 ? 1.08 : 1.18 : 1) * (M.burn && this.weather === 'rain' ? .6 : 1) * (this.w.terrain(m.x, m.z) < -.2 ? .7 : 1); vx = sx * s; vz = sz * s; m.st = 2; } else m.st = 0;
        if (M.burn && m.st === 2 && this.weather !== 'rain' && (m.trT || 0) < this.t) { m.trT = this.t + .7; this.flame(m, 1.05, 1.8); }
        if (m.k === 4 && d > 5 && d < 11 && m.cd <= 0) { m.cd = 3; m.kx += Math.sin(m.a) * 9; m.kz += Math.cos(m.a) * 9; this.emit({ e: 'roar', i: m.id }); }
      } else {
        const L = m.lure > this.t; if (L) { m.wx = m.lx; m.wz = m.lz; m.wt = 2; } else m.wt -= dt; if (m.wt < 0) { m.wt = rnd(3, 8); const o = m.home || [m.x, m.z]; m.wx = o[0] + rnd(-7, 7); m.wz = o[1] + rnd(-7, 7); }
        let dx = m.wx - m.x, dz = m.wz - m.z; const d = Math.hypot(dx, dz);
        if (L && m.lf) { if (d > 4.5) { const [a, b] = this.steer(m, m.lf); dx = a * d; dz = b * d; } else if (!this.walk(m.x + dx / d, m.z + dz / d)) { m.wx = m.lx = m.x; m.wz = m.lz = m.z; } } // nghe còi thì đi vòng qua tường
        if (L && m.lf && d > 4.5) { vx = dx / d * M.sp * .95; vz = dz / d * M.sp * .95; m.a = Math.atan2(dx, dz); m.st = 2; }
        else if (d > .8 && this.walk(m.x + dx / d, m.z + dz / d)) { const s = M.sp * (L ? .95 : .4); vx = dx / d * s; vz = dz / d * s; m.a = Math.atan2(dx, dz); m.st = L ? 2 : 1; } else m.st = 0;
      }
    }
    for (const o of this.mobs.values()) { if (o === m || o.ug || m.ug) continue; const dx = m.x - o.x, dz = m.z - o.z; if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5) continue; const d = Math.hypot(dx, dz) || .1, r = M.r + D.MOBS[o.k].r; if (d < r) { vx += dx / d * (r - d) * 6; vz += dz / d * (r - d) * 6; } }
    vx += m.kx * 3; vz += m.kz * 3; m.kx *= .8; m.kz *= .8;
    if (vx || vz) {
      const ox = m.x, oz = m.z; [m.x, m.z] = this.w.move(m.x, m.z, vx * dt, vz * dt, M.r > .6 ? .55 : .34); const mvd = Math.hypot(m.x - ox, m.z - oz), want = Math.hypot(vx, vz) * dt;
      if (M.animal) { if (mvd > .01) m.a = Math.atan2(m.x - ox, m.z - oz); if (mvd < want * .4) m.fa = (m.fa || 0) + rnd(1, 2.4); }
      else if (m.tgt && mvd < want * .45 && m.wind <= 0 && m.cd <= 0) for (const b of this.builds.values()) if (b.col && Math.hypot(b.x - m.x, b.z - m.z) < 1.5 + M.r) { m.wind = .4; m.cd = 1.2; m.hitB = b.id; m.a = Math.atan2(b.x - m.x, b.z - m.z); break; }
      if (!M.animal && (m.tgt || m.lure > this.t) && mvd < want * .45 && m.wind <= 0 && m.cd <= 0) for (const d of this.w.doors) if (d.s === 1 && Math.hypot(d.x - m.x, d.z - m.z) < d.gap + .9 + M.r) { m.wind = .4; m.cd = 1.2; m.hitD = d.i + 1; m.a = Math.atan2(d.x - m.x, d.z - m.z); break; }
    }
    for (const b of this.builds.values()) if (b.k === 'spikes' && !M.animal && !m.ug && Math.abs(b.x - m.x) < 1.1 && Math.abs(b.z - m.z) < 1.1 && (m.spk || 0) < this.t) { m.spk = this.t + .6; this.hurtMob(m, 20, null, m.a + Math.PI, 1); b.hp -= 7; if (b.hp <= 0) this.killBuild(b); }
    if (!M.animal && !M.burn && !m.ug) for (const f of this.fires) if (Math.hypot(f.x - m.x, f.z - m.z) < (f.r || 2.9) && (m.brn || 0) < this.t) { m.brn = this.t + .4; this.hurtMob(m, 17, this.players.get(f.o), 0, 0); }
  }
  strike(m, p, M) {
    if (m.hitD) { const d = this.w.doors[m.hitD - 1]; m.hitD = 0; if (d?.s === 1) { d.hp -= M.dmg * 1.3; if (d.hp <= 0) this.w.setDoor(d.i, 2); this.emit({ e: d.s === 2 ? 'door' : 'dhit', i: d.i, s: d.s }); } return; }
    if (m.hitB) { const b = this.builds.get(m.hitB); m.hitB = 0; if (b) { b.hp -= M.dmg * 1.4; this.emit({ e: 'bhit', i: b.id }); if (b.hp <= 0) this.killBuild(b); } return; }
    if (m.pop) { m.pop = 0; this.hurtMob(m, m.hp + 1, null, m.a, 0); return; }
    if (m.sc) { m.sc = 0; this.scream(m, p); return; }
    if (m.gb) { // phóng lưỡi: lộn hoặc nấp sau vật cản thì trượt
      m.gb = 0; m.stun = this.t + .55; if (!p || p.st !== 'ok') return; const d = dist(p, m), a = Math.atan2(p.x - m.x, p.z - m.z), hit = d < M.grab + 1.5 && this.t - p.roll > .4 && !p.hs && this.w.ray(m.x, m.z, a, d) >= d - .5; this.emit({ e: 'yank', i: m.id, id: p.id, x: r2(m.x + Math.sin(a) * 1.3), z: r2(m.z + Math.cos(a) * 1.3), h: hit ? 1 : 0 }); if (hit) { p.yk = this.t + 1; this.hurtPlayer(p, 6, r2(a)); } return;
    }
    if (m.lw) { m.lw = 0; if (!p) return; const d = Math.min(8.5, dist(p, m) + .5), v = d / .42; m.a = Math.atan2(p.x - m.x, p.z - m.z); m.lvx = Math.sin(m.a) * v; m.lvz = Math.cos(m.a) * v; m.lp = .42; m.lh = 0; m.st = 4; this.emit({ e: 'leap', i: m.id }); return; }
    if (M.pack) m.bk = this.t + rnd(.5, .9);
    if (M.spit && p && dist(p, m) > 2) { this.shots.push({ k: 'spit', x: p.x, z: p.z, t: .75 }); this.emit({ e: 'throw', i: m.id, x: r2(p.x), z: r2(p.z), k: 'spit', d: .75 }); return; }
    if (M.heavy) this.emit({ e: 'slam', x: r2(m.x + Math.sin(m.a)), z: r2(m.z + Math.cos(m.a)) });
    for (const q of this.players.values()) if (q.st === 'ok' && dist(q, m) < M.reach + .45 + (q.h > .5 ? .8 : 0) && angDiff(Math.atan2(q.x - m.x, q.z - m.z), m.a) < (M.heavy ? 1.3 : 1) && this.sees(m, q)) { this.hurtPlayer(q, M.dmg * (1 + (this.day - 1) * .05), r2(m.a)); if (m.skin === 2 && q.st === 'ok') q.temp -= 7; if (!M.heavy) break; }
  }
  scream(m, p) { // gọi mọi con trong 45 m, và kéo thêm hai con chạy nhanh
    this.emit({ e: 'scream', i: m.id }); if (!p) return; let n = 0; for (const z of this.mobs.values()) { if (D.MOBS[z.k].animal) { if (dist(z, m) < 30) z.flee = this.t + 5; continue; } n++; if (z.k !== 4 && z !== m && dist(z, m) < 45 && !z.tgt) { z.tgt = p.id; z.aggro = this.t + 14; } }
    if (n < 72) for (let i = 0; i < 2; i++) this.addMob(1, ...this.openSpot(p.x, p.z, 20, 28), { tgt: p.id, aggro: this.t + 16 });
  }
  pus(s) { // túi bào tử nổ: hại cả người lẫn zombie, nổ lây sang con phình khác
    const R = D.MOBS[6].boom, o = this.players.get(s.o); this.emit({ e: 'pus', x: r2(s.x), z: r2(s.z) });
    for (const q of this.players.values()) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < R) { const h = q.hp; this.hurtPlayer(q, D.MOBS[6].dmg * (1 - d / R * .5), r2(Math.atan2(q.x - s.x, q.z - s.z))); if (q.hp < h && !q.gear.mask) q.tox = Math.min(100, q.tox + 22); } }
    for (const m of [...this.mobs.values()]) { const d = Math.hypot(m.x - s.x, m.z - s.z); if (d < R + .5) this.hurtMob(m, 95 * (1 - d / 7), o, Math.atan2(m.x - s.x, m.z - s.z), 5, 1); }
    for (const b of [...this.builds.values()]) if (Math.hypot(b.x - s.x, b.z - s.z) < R) { b.hp -= 60; this.emit({ e: 'bhit', i: b.id }); if (b.hp <= 0) this.killBuild(b); }
    for (const d of this.w.doors) if (d.s === 1 && Math.hypot(d.x - s.x, d.z - s.z) < R) { d.hp -= 90; if (d.hp <= 0) this.w.setDoor(d.i, 2); this.emit({ e: d.s === 2 ? 'door' : 'dhit', i: d.i, s: d.s }); }
  }
  flame(m, r, t) { this.fires.push({ x: m.x, z: m.z, t, r }); this.emit({ e: 'trail', x: r2(m.x), z: r2(m.z), r, t }); }
  heat(x, z) { // 0 quanh trại ngày đầu, tăng theo ngày, theo đêm và khi đi xa
    if (this.phase === 'siege') return 9; const far = clamp((Math.hypot(x, z) - 90) / 90, 0, 1); return this.day - 1 + (D.isNight(this.time) ? .5 : 0) + far * .8 + (this.w.biomeAt(x, z) === 3 ? far * .4 : 0);
  }
  kind(sk, night, heat = 9) { // chọn loại theo vùng đất, giờ giấc và độ nguy hiểm
    const s = this.phase === 'siege', d = this.day, W = { 0: 40, 1: 17 + d * 3, 2: Math.min(12, d * 2) + (s ? 5 : 0), 3: sk === 6 ? 26 : 7, 5: sk === 6 || sk === 4 ? 12 : 7, 6: sk === 6 ? 12 : sk === 0 ? 5 : 7, 7: night || s ? 5 : 3, 8: sk === 3 ? 14 : s ? 8 : sk ? 3 : 0, 9: (sk === 1 || sk === 2 ? 11 : sk ? 4 : 0) + (night ? 4 : 0), 12: sk === 3 || sk === 6 ? 2 : 6,
      13: { 0: 4, 2: 8, 4: 14, 1: 5 }[sk] || 3, 14: { 6: 14, 3: 8, 5: 9, 1: 5 }[sk] || 2, 15: sk === 1 || sk === 5 ? 9 : 5, 17: { 4: 13, 3: 8, 1: 3 }[sk] || 0 };
    for (const k in W) if (D.UNLOCK[k] > heat) W[k] = 0; let t = 0; for (const k in W) t += W[k]; let r = Math.random() * t; for (const k in W) if ((r -= W[k]) < 0) return +k; return 0;
  }
  killBuild(b) { this.builds.delete(b.id); if (b.deck) this.w.decks.splice(this.w.decks.indexOf(b.deck), 1); if (b.col) b.col.on = false; this.emit({ e: 'unbuild', i: b.id }); }
  director(dt) {
    this.spawnT -= dt; if (this.spawnT > 0) return; this.spawnT = this.phase === 'siege' ? .9 : 1.1; const night = D.isNight(this.time), P = [...this.players.values()].filter(p => p.st !== 'dead'); if (!P.length) return;
    for (const m of this.mobs.values()) if (m.k !== 4 && P.every(p => dist(p, m) > 78)) this.mobs.delete(m.id);
    let nz = 0; for (const m of this.mobs.values()) if (!D.MOBS[m.k].animal && m.k !== 4) nz++;
    const base = { meadow: 3, forest: 7, snow: 7, city: 13, desert: 7, coast: 6, swamp: 9 };
    for (const p of P) {
      const near = [...this.mobs.values()].filter(m => dist(m, p) < 55), nzom = near.filter(m => !D.MOBS[m.k].animal).length, bi = this.w.biomeAt(p.x, p.z), blood = this.day % 3 === 0 && night;
      const heat = this.heat(p.x, p.z), calm = this.day === 1 && !night && Math.hypot(p.x, p.z) < 95; if (calm && this.t < 80) continue; // hơn một phút đầu yên ổn để nhặt đồ
      const want = this.phase === 'siege' ? 17 + this.day : calm ? 1.2 : base[BIOMES[bi]] * Math.min(1, .4 + heat * .35) * (night ? 1.7 : 1) * (blood ? 1.35 : 1) + (night ? Math.min(3, this.day) : 0) + (this.day - 1) * .8;
      if (nzom < want && nz < 72) {
        const a = Math.random() * TAU, d = rnd(27, 42), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
        if (this.walk(x, z) && P.every(q => Math.hypot(q.x - x, q.z - z) > 24) && (night || Math.hypot(x, z) > (this.day === 1 ? 32 : 24))) {
          const sk = this.w.biomeAt(x, z); let k = this.kind(sk, night, this.heat(x, z)); if (k === 7 && near.some(m => m.k === 7)) k = 0;
          for (let i = 0; i < (k === 12 ? 3 : 1); i++) { const s = i ? this.openSpot(x, z, 1, 3) : [x, z], m = this.addMob(k, ...s); nz++; if (night || this.phase === 'siege') { m.tgt = p.id; m.aggro = this.t + (this.phase === 'siege' ? 60 : 14); } }
        }
      }
      if (near.length - nzom < ([0, 1, 2].includes(bi) ? 4 : 1)) { const a = Math.random() * TAU, d = rnd(24, 40), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (this.walk(x, z) && this.w.terrain(x, z) > .4) this.addMob(Math.random() < .45 ? 10 : 11, x, z); }
    }
  }
  vitals(p, dt) {
    const bi = BIOMES[this.w.biomeAt(p.x, p.z)], dl = D.daylight(this.time), wet = this.w.ground(p.x, p.z) < -.25; let T = 0;
    if (bi === 'snow') T = lerpN(-105, -72, dl); else if (bi === 'desert') T = lerpN(-45, 85, dl); else T = lerpN(-38, 0, dl);
    if (this.weather === 'rain' && bi !== 'desert' && !p.hid) T -= 16; if (p.hid) T *= p.hid === 2 ? .2 : .55; if (wet) T -= 18; if (p.gear.coat && T < 0) T = Math.min(0, T + 72); if (p.gear.hat && T > 0) T *= .25; if (this.nearFire(p, 5) && T < 15) T = Math.max(T + 110, 15) > 20 ? 20 : T + 110;
    p.temp += clamp(T - p.temp, -2.4 * dt * (T < p.temp && p.temp > 0 ? 3 : 1), (T > p.temp && p.temp < 0 ? 12 : 2) * dt);
    p.tox = clamp(p.tox + (bi === 'swamp' && !p.gear.mask ? 1.35 : -5) * dt, 0, 100);
    const run = p.mv === 2 ? 1.6 : 1; p.food = Math.max(0, p.food - .17 * run * dt); p.thirst = Math.max(0, p.thirst - (.23 + (p.temp > 40 ? .3 : 0)) * run * dt);
    let dmg = 0; if (p.food <= 0) dmg += .8; if (p.thirst <= 0) dmg += 1.1; if (Math.abs(p.temp) > 70) dmg += 1.4; if (p.tox >= 100) dmg += 2.2;
    if (dmg) { p.hp -= dmg * dt; if (p.hp <= 0) this.down(p); } else if (p.food > 45 && p.thirst > 45 && this.t - p.hurtT > 6) p.hp = Math.min(100, p.hp + .9 * dt);
  }
  step(dt) {
    this.n = (this.n || 0) + 1; this.t += dt; const P = [...this.players.values()]; if (!P.length) return;
    if (this.phase !== 'lost' && this.phase !== 'won') {
      const prev = this.time; this.time += dt / D.DAY_LEN; if (this.time >= 1) this.time -= 1;
      if (prev < .23 && this.time >= .23) { this.day++; this.emit({ e: 'big', a: `Ngày ${this.day}`, b: this.day < 5 ? 'Đêm đã qua. Có loài mới xuất hiện' : 'Bạn đã sống qua đêm', k: 'dawn' }); this.picked.clear(); for (const i of [...this.looted]) if (Math.random() < .35) this.looted.delete(i); this.emit({ e: 'regrow', picked: [], looted: [...this.looted] }); }
      if (prev < .77 && this.time >= .77) this.emit({ e: 'big', a: this.day % 3 === 0 ? 'Đêm trăng máu' : 'Đêm buông', b: 'Zombie nhanh hơn và đông hơn', k: 'night' });
      this.weatherT -= dt; if (this.weatherT < 0) { this.weather = this.weather === 'clear' ? (Math.random() < .7 ? 'rain' : 'fog') : 'clear'; this.weatherT = this.weather === 'clear' ? rnd(110, 200) : rnd(45, 80); }
      if (this.phase === 'siege') {
        this.siege -= dt; if (!this.bossed && this.siege < HOLD.siege / 2) { this.bossed = 1; const s = this.openSpot(6, -216, 14, 26); this.addMob(4, ...s, { skin: 2, siege: 1, tgt: P[0].id, aggro: this.t + 200 }); this.emit({ e: 'msg', m: 'Một thủ lĩnh đang lao tới!', k: 'bad' }); }
        if (this.siege <= 0) { this.siege = 0; this.phase = 'evac'; this.emit({ e: 'big', a: 'Trực thăng đã tới', b: 'Cả đội lên bãi đáp', k: 'heli' }); }
      } else if (this.phase === 'evac') {
        const al = P.filter(p => p.st !== 'dead'); if (al.length && al.every(p => Math.hypot(p.x - POI.heli[0], p.z - POI.heli[1]) < 6.5)) { this.phase = 'won'; this.emit({ e: 'end', w: 1, d: this.day, k: this.kills }); }
      }
      for (const p of P) {
        p.cd -= dt; if (p.rel > 0) { p.rel -= dt; if (p.rel <= 0) { const W = D.WEAPONS[p.sel], n = Math.min(W.mag - (p.clip[p.sel] || 0), p.inv[W.ammo] || 0); if (n > 0) { p.clip[p.sel] = (p.clip[p.sel] || 0) + n; this.pay(p, { [W.ammo]: n }); } } }
        p.hid = p.hs ? 2 : this.w.indoors(p.x, p.z)?.s === 1 || p.room ? 1 : 0; if ((this.n + p.id) % 10 === 0) p.room = this.builds.size ? this.room(p) : 0; if (p.hs && (p.st !== 'ok' || this.phase !== 'explore')) this.unhide(p);
        if (p.st !== 'dead' && (this.n + p.id) % 10 === 0) D.reveal(this.seen, p.x, p.z); if (p.st === 'ok') { this.vitals(p, dt); if ((this.n + p.id * 3) % 8 === 0) this.flow(p); }
        else if (p.st === 'down') { if (this.t - (p.revT ?? -9) < .35) { p.rev += dt; if (p.rev >= HOLD.revive) { p.st = 'ok'; p.hp = 40; p.rev = 0; p.roll = this.t + .6; this.emit({ e: 'msg', m: `${p.name} đã đứng dậy`, k: 'good' }); } } else { p.rev = Math.max(0, p.rev - dt * 2); p.bleed -= dt; } if (p.bleed <= 0) this.die(p); }
        else if (p.st === 'dead' && this.lives > 0) { p.respawn -= dt; if (p.respawn <= 0) { const [x, z] = this.spawnPoint(); p.sq = (p.sq || 0) + 1; Object.assign(p, { x, z, st: 'ok', hp: 70, food: Math.max(45, p.food), thirst: Math.max(45, p.thirst), temp: 0, tox: 0, roll: this.t + 1.5 }); p.send({ t: 'tp', x, z, sq: p.sq }); } }
      }
      if (this.n % 10 === 0) this.meet();
      for (const m of [...this.mobs.values()]) if (this.mobs.has(m.id)) this.stepMob(m, dt);
      this.director(dt);
      if (this.booms.length) { const B = this.booms; this.booms = []; for (const b of B) { b.t -= dt; if (b.t > 0) this.booms.push(b); else this.boom(b.q, b.p); } }
      for (const s of this.shots) { s.t -= dt; if (s.t > 0) continue; if (s.k === 'mol') { this.fires.push({ x: s.x, z: s.z, t: 6, o: s.o }); this.emit({ e: 'burn', x: r2(s.x), z: r2(s.z) }); } else if (s.k === 'pus') this.pus(s); else if (s.k === 'hatch') { this.emit({ e: 'hatch', x: r2(s.x), z: r2(s.z) }); for (let i = 0; i < s.n; i++) this.addMob(16, ...this.openSpot(s.x, s.z, .4, 1.3), { tgt: s.tgt || 0, aggro: this.t + 14, skin: s.sk, stun: this.t + .5 }); } else { this.emit({ e: 'splat', x: r2(s.x), z: r2(s.z) }); for (const p of P) if (Math.hypot(p.x - s.x, p.z - s.z) < 1.5) { this.hurtPlayer(p, D.MOBS[3].dmg, 0); p.tox = Math.min(100, p.tox + (p.gear.mask ? 0 : 12)); } } }
      this.shots = this.shots.filter(s => s.t > 0); for (const f of this.fires) { f.t -= dt; for (const p of P) if (p.st === 'ok' && (p.h || 0) < .5 && Math.hypot(p.x - f.x, p.z - f.z) < Math.min(2.3, f.r || 9) && (p.brn || 0) < this.t) { p.brn = this.t + .5; this.hurtPlayer(p, 5, 0); } } this.fires = this.fires.filter(f => f.t > 0);
      for (const b of this.builds.values()) if (b.k === 'turret') { b.cd -= dt; if (b.cd > 0) continue; let t = null, bd = 15; for (const m of this.mobs.values()) { if (D.MOBS[m.k].animal || m.ug) continue; const d = dist(m, b); if (d < bd && this.w.ray(b.x, b.z, Math.atan2(m.x - b.x, m.z - b.z), d) >= d - .3) { bd = d; t = m; } } b.cd = t ? 1.1 : .3; if (t) { const a = Math.atan2(t.x - b.x, t.z - b.z); this.emit({ e: 'bolt', i: b.id, a: r2(a), l: r2(bd) }); this.hurtMob(t, 30, null, a, 1.5); } }
    }
    if (this.resync) { this.resync = false; for (const p of P) this.sendWelcome(p); }
    this.snapshot(P);
  }
  snapshot(P) {
    const ps = P.map(p => [p.id, p.name, p.c, r2(p.x), r2(p.z), r2(p.a), p.mv, Math.ceil(p.hp), p.st, p.sel, p.fl, (p.gear.coat ? 1 : 0) | (p.gear.hat ? 2 : 0) | (p.gear.mask ? 4 : 0) | (p.gear.vest ? 8 : 0), p.st === 'down' ? r2(p.rev / HOLD.revive) : 0, p.kills, r2(p.h || 0), p.ac || 0, p.hid || 0, p.met || 0]);
    const ev = this.ev; this.ev = []; const full = ++this.snapN % 20 === 0, bl = full ? [...this.builds.values()].map(b => ({ ...this.packB(b), h: r2(b.hp / D.BUILDS[b.k].hp) })) : undefined;
    for (const p of P) {
      const z = []; for (const m of this.mobs.values()) if (dist(m, p) < 62) z.push([m.id, m.k, r2(m.x), r2(m.z), r2(m.a), m.st, r2(m.hp / m.mh), m.skin, m.v]);
      p.send({ t: 's', T: r2(this.t), tm: Math.round(this.time * 1e5) / 1e5, d: this.day, w: this.weather, ph: this.phase, sg: Math.ceil(this.siege), li: this.lives, pt: this.parts, p: ps, z, b: bl, me: [r2(p.hp), Math.round(p.food), Math.round(p.thirst), Math.round(p.temp), Math.round(p.tox), p.rel > 0 ? 1 : 0, Math.ceil(p.st === 'down' ? p.bleed : p.respawn), p.sq || 0], ev });
      if (p.dirty) { p.dirty = 0; this.sendInv(p); }
    }
  }
}
const lerpN = (a, b, t) => a + (b - a) * t;
import { PD as PDS } from '../shared/world.js';
