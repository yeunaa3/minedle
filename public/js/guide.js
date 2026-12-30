// Người dẫn: Hạ chỉ từng thao tác, có mũi tên tới vật gần nhất, và nhắc đúng lúc cần
import { PD } from '../../shared/world.js';
import { RECIPES, ITEMS, isNight, owns } from '../../shared/defs.js';
import { $, icon } from './ui.js';
import * as A from './audio.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
const SRC = { stick: 'twig', stone: 'pebble', fiber: 'flax', wood: 'tree' };
const TREES = ['oak', 'birch', 'pine', 'spruce', 'sakura', 'palm', 'dead', 'willow'];
// need: gom đủ món này. craft: chế hoặc dựng món này. done: điều kiện khác. at: chỗ mũi tên chỉ tới
const STEPS = [
  { id: 'move', t: 'Đi lại', x: 'Đi thử vài bước. Nhân vật luôn nhìn theo con chuột.', k: ['W', 'A', 'S', 'D'], done: g => g.walked > 6, p: g => [g.walked, 6] },
  { id: 'run', t: 'Chạy', x: 'Giữ Shift khi đang đi. Thanh vàng góc trái là sức, cạn thì phải nghỉ.', k: ['Shift'], done: g => g.ran > 1, p: g => [g.ran, 1] },
  { id: 'look', t: 'Xoay góc nhìn', x: 'Bị cây hay nhà che thì xoay. Cuộn chuột để phóng to, thu nhỏ.', k: ['Q', 'C'], done: g => g.turned },
  { id: 'stick', t: 'Nhặt cành khô', x: 'Theo mũi tên, đứng sát rồi giữ E.', k: ['E'], need: ['stick', 2] },
  { id: 'stone', t: 'Nhặt đá', x: 'Đá cuội nằm rải trên cỏ. Cũng giữ E.', k: ['E'], need: ['stone', 2] },
  { id: 'fiber', t: 'Hái cỏ sợi', x: 'Bụi cỏ vàng cao. Dùng để buộc và bện dây.', k: ['E'], need: ['fiber', 2] },
  { id: 'axe', t: 'Chế rìu đá', x: 'Mở ba lô, chọn Rìu đá rồi bấm Chế tạo.', k: ['Tab'], craft: 'stoneaxe', done: g => g.axe() },
  { id: 'wood', t: 'Chặt cây lấy gỗ', x: 'Quay mặt vào cây, giữ chuột trái tới khi cây đổ.', k: ['Chuột trái'], need: ['wood', 6] },
  { id: 'camp', t: 'Về trại', x: 'Trại ở gốc anh đào lớn, chấm hồng trên bản đồ. Cả nhóm hẹn nhau ở đó.', k: ['M'], kt: 'xem bản đồ', at: () => [0, 0], done: g => g.me?.[17] },
  { id: 'drink', t: 'Uống nước giếng', x: 'Giếng ở ngay trong trại, uống bao nhiêu cũng được. Giữ E.', k: ['E'], at: () => [0, 11.5], done: g => g.S.me[2] >= 90 },
  { id: 'spear', t: 'Làm giáo', x: 'Bện dây trước ở thẻ Công cụ, rồi chế Giáo ở thẻ Vũ khí. Đâm được từ xa.', k: ['Tab'], craft: 'spear', done: g => ['spear', 'machete', 'pistol', 'shotgun', 'rifle'].some(w => g.V.weps[w]) },
  { id: 'bench', t: 'Dựng bàn chế đồ', x: 'Trong thẻ Trại. Bấm Đặt xuống, trỏ chuột rồi bấm chuột trái. Đứng cạnh bàn mới rèn được đồ sắt và súng.', k: ['Tab'], craft: 'bench', done: g => g.has('bench') || g.ui.bench },
  { id: 'floor', t: 'Xây nhà: đặt sàn', x: 'Thẻ Xây nhà, chọn Sàn gỗ. Tìm chỗ đất phẳng, trống cây.', k: ['Tab'], craft: 'floor', done: g => g.has('floor') },
  { id: 'plank', t: 'Xây nhà: dựng tường', x: 'Trỏ gần cạnh sàn, tường tự khớp vào. Dựng ba mặt, chừa một mặt làm cửa.', k: ['Tab'], craft: 'plank', done: g => g.has('plank', 'brick', 'window') >= 3, p: g => [g.has('plank', 'brick', 'window'), 3] },
  { id: 'gate', t: 'Xây nhà: lắp cửa', x: 'Đặt vào mặt còn trống. Nhấn E để đóng mở, zombie phải phá mới vào được.', k: ['Tab'], craft: 'gate', done: g => g.has('gate') },
  { id: 'roof', t: 'Xây nhà: lợp mái', x: 'Đủ tường, cửa đóng và mái thì nhà kín: ấm, khô, zombie khó thấy. Đặt nhầm thì trỏ vào và nhấn B hai lần để tháo.', k: ['Tab'], craft: 'roof', done: g => g.has('roof') },
];
// nhắc một lần, chỉ khi chuyện đó đang xảy ra
const TIPS = [
  { id: 'zom', t: 'Zombie ở gần', x: 'Chuột trái để đánh. Chuột phải hoặc X để lộn né khi nó giơ tay.', k: ['Chuột trái', 'X'], on: g => g.zom < 11 },
  { id: 'hp', t: 'Bạn bị thương', x: 'Nhấn H để băng bó. Hết băng thì chế từ vải và thảo dược.', k: ['H'], on: g => g.S.me[0] < 60 },
  { id: 'thirst', t: 'Bạn đang khát', x: 'Nhấn V để uống nước mang theo, hoặc giữ E ở giếng và bờ sông.', k: ['V'], on: g => g.S.me[2] < 45 },
  { id: 'food', t: 'Bạn đang đói', x: 'Nhấn G để ăn. Hái quả ở bụi, săn thú rồi nướng thịt bên lửa.', k: ['G'], on: g => g.S.me[1] < 45 },
  { id: 'cold', t: 'Lạnh quá', x: 'Đứng cạnh lửa trại hoặc vào nhà. Áo lông giúp chịu lạnh lâu hơn.', k: ['Tab'], on: g => g.S.me[3] < -45 },
  { id: 'hot', t: 'Nóng quá', x: 'Vào bóng mát hoặc xuống nước. Nón lá giúp chịu nắng.', k: ['Tab'], on: g => g.S.me[3] > 45 },
  { id: 'gun', t: 'Bạn có súng', x: 'Nhấn R để nạp đạn, phím số để đổi vũ khí. Tiếng súng gọi zombie tới.', k: ['R', '1-9'], on: g => ['pistol', 'shotgun', 'rifle'].some(w => g.V.weps[w]) },
  { id: 'bow', t: 'Bạn có cung', x: 'Trỏ chuột rồi bấm chuột trái để bắn. Tên chế từ cành và đá, bắn không gây tiếng động.', k: ['Chuột trái'], on: g => g.V.weps.bow },
  { id: 'door', t: 'Cửa nhà', x: 'Nhấn E để mở. Vào rồi đóng lại, zombie sẽ mất một lúc mới phá được.', k: ['E'], on: g => g.W.doors.some(d => d.s !== 2 && Math.hypot(d.x - g.m.x, d.z - g.m.z) < 4.5) },
  { id: 'night', t: 'Trời tối rồi', x: 'Nhấn F để bật đèn pin. Ban đêm zombie đông và nhanh hơn, nên ở gần lửa hoặc trong nhà.', k: ['F'], on: g => isNight(g.S.tm) },
  { id: 'iron', t: 'Nung sắt', x: 'Đứng cạnh lửa trại, mở ba lô, nung phế liệu thành thỏi sắt. Có sắt thì ra bàn rèn rìu, giáp, súng.', k: ['Tab'], on: g => (g.V.inv.scrap || 0) >= 2 && g.near('fire') },
];
export class Guide {
  constructor(G, ui, store) { this.G = G; this.ui = ui; this.store = store; this.off = store('guide') === 'off'; this.arrow = el('div', 'garrow'); this.arrow.append(el('i'), el('span')); this.arrow.hidden = true; $('#world-ui').append(this.arrow); this.tips = new Set((store('tips') || '').split(',').filter(Boolean)); this.reset(); }
  get on() { return !this.off && !this.over; }
  get V() { return this.ui.inv; } get S() { return this.G.snap; } get m() { return this.G.me; } get W() { return this.G.w; } get me() { return this.S.p.find(q => q[0] === this.G.id); }
  reset() { this.ok = new Set(); this.over = false; this.walked = this.ran = this.t = 0; this.turned = this.tip = this.cur = null; this.key = ''; this.lx = undefined; this.src = null; $('#guide').hidden = true; this.arrow.hidden = true; }
  set(on) { this.off = !on; this.store('guide', on ? 'on' : 'off'); if (on) { this.tips.clear(); this.store('tips', ''); this.reset(); } else { $('#guide').hidden = true; this.arrow.hidden = true; } this.ui.gk = ''; }
  axe() { return owns(this.V.weps, 'stoneaxe'); }
  has(...k) { let n = 0; for (const b of this.G.builds.values()) if (k.includes(b.k)) n++; return n; }
  near(k) { return !!this.ui.near[k]; }
  skip() { if (!this.on || !this.cur || $('#guide').hidden) return; if (this.tip) { this.tip = null; return; } this.ok.add(this.cur.id); this.t = 0; A.play('ui'); }
  // còn thiếu gì để làm bước này: [món, đang có, cần]
  lack(s) { const I = this.V.inv; if (s.need) return [[s.need[0], I[s.need[0]] || 0, s.need[1]]]; if (!s.craft) return []; const c = { ...RECIPES.find(r => r.id === s.craft).c }; if (c.rope > (I.rope || 0)) { c.fiber = (c.fiber || 0) + (c.rope - (I.rope || 0)) * 3; } return Object.entries(c).map(([k, n]) => [k, I[k] || 0, n]); }
  recipe() { const s = this.on && this.cur; if (!s?.craft) return null; const c = RECIPES.find(r => r.id === s.craft).c; return c.rope > (this.V.inv.rope || 0) ? 'rope' : s.craft; }
  find(k) { // vật gần nhất cho nguyên liệu k
    if (!this.src || this.src.w !== this.W) { this.src = { w: this.W }; for (const t of ['twig', 'pebble', 'flax']) this.src[t] = this.W.props.filter(p => p.t === t); this.src.tree = this.W.props.filter(p => TREES.includes(p.t) && PD[p.t].y?.wood); }
    const l = this.src[SRC[k]]; if (!l) return null; let b = null, bd = 1e9; for (const p of l) { if (p.gone || p.empty) continue; const d = Math.hypot(p.x - this.m.x, p.z - this.m.z); if (d < bd) { bd = d; b = p; } } return b && [b.x, b.z];
  }
  update(dt, project, busy) {
    if (!this.on || !this.S || !this.me) return; const G = this.G, m = this.m; if (this.lx !== undefined && !busy) { const d = Math.hypot(m.x - this.lx, m.z - this.lz); if (d < 1) { this.walked += d; if (m.mv === 2) this.ran += dt; } } this.lx = m.x; this.lz = m.z; if (this.yaw === undefined) this.yaw = G.yawT; if (G.yawT !== this.yaw) { if (this.cur?.id === 'look') this.turned = 1; this.yaw = G.yawT; }
    if (this.tip && (this.tipT -= dt) < 0) this.tip = null;
    if ((this.t -= dt) <= 0) {
      this.t = .25; if (this.S.ph !== 'explore') { $('#guide').hidden = this.arrow.hidden = true; return; }
      this.zom = 99; for (const z of G.mobs.values()) if (z.k !== 10 && z.k !== 11) this.zom = Math.min(this.zom, Math.hypot(z.x - m.x, z.z - m.z));
      for (const s of STEPS) if (!this.ok.has(s.id) && (s.need ? (this.V.inv[s.need[0]] || 0) >= s.need[1] || s.id !== 'wood' && this.axe() || s.id === 'wood' && this.has('bench') : s.id === 'look' || s.id === 'drink' ? this.cur === s && s.done(this) : s.done(this))) { this.ok.add(s.id); if (this.cur === s) A.play('got'); }
      const c = STEPS.find(s => !this.ok.has(s.id)); if (!c) { this.over = true; this.store('guide', 'off'); this.off = true; $('#guide').hidden = this.arrow.hidden = true; this.ui.gk = ''; this.ui.big('Bạn đã biết cách sống sót', 'Giờ thì đi tìm 5 linh kiện, chấm vàng trên bản đồ'); return; }
      if (c !== this.cur) { this.cur = c; A.play('blip'); if (!$('#bag').hidden) this.focusBag(); }
      if (!this.tip) { const q = TIPS.find(q => !this.tips.has(q.id) && q.on(this)); if (q) { this.tip = q; this.tipT = 9; this.tips.add(q.id); this.store('tips', [...this.tips].join()); A.play('blip'); } }
      this.lk = this.lack(c); const miss = this.lk.find(([k, a, n]) => a < n && SRC[k]); this.to = c.at ? c.at() : miss && !G.place ? this.find(miss[0]) : null; this.draw();
    }
    this.point(project);
  }
  draw() {
    const s = this.tip || this.cur, L = this.tip ? [] : this.lk, p = !this.tip && s.p?.(this), enough = L.every(([k, a, n]) => a >= n || k === 'rope'), braid = enough && L.some(([k, a, n]) => k === 'rope' && a < n), i = STEPS.indexOf(this.cur) + 1, key = [s.id, ...L.flat(), p ? p.map(v => Math.floor(v * 10)) : '', !!this.G.place].join(); const P = $('#guide'); P.hidden = false; if (key === this.key) return; this.key = key;
    const h = el('header'), f = el('div', 'face'); f.append(icon('radio')); const tt = el('div'); tt.append(el('small', '', this.tip ? 'Hạ nhắc' : `Hạ hướng dẫn ${i}/${STEPS.length}`), el('b', '', s.t)); h.append(f, tt);
    const miss = !enough && s.craft, x = el('p', '', miss ? 'Gom đủ đồ bên dưới trước đã. Đi theo mũi tên.'  : braid ? 'Bện dây trước: mở ba lô, Dây bện đã được chọn sẵn, bấm Chế tạo.' : s.x), ks = el('div', 'ks'); for (const k of miss ? [SRC[L.find(([k, a, n]) => a < n && SRC[k])[0]] === 'tree' ? 'Chuột trái' : 'E'] : this.G.place && s.craft ? ['Chuột trái'] : s.k) ks.append(el('i', 'k', k)); if (s.kt) ks.append(el('span', '', s.kt));
    P.className = this.tip ? 'tip' : ''; P.replaceChildren(h, x, ks); if (L.length) { const n = el('div', 'nd'); for (const [k, a, b] of L) { const r = el('div', a >= b ? 'ok' : ''); r.append(icon(k), el('span', '', ITEMS[k]), el('em', '', `${Math.min(a, b)}/${b}`)); n.append(r); } P.append(n); } if (p) { const b = el('div', 'pb'), u = el('u'); u.style.width = Math.min(100, p[0] / p[1] * 100) + '%'; b.append(u); P.append(b); }
    const ft = el('footer'); ft.append(el('i', 'k', 'N'), el('span', '', this.tip ? 'đã hiểu' : 'bỏ qua bước này')); P.append(ft);
  }
  point(project) {
    const a = this.arrow; if (!this.to || !$('#bag').hidden || this.S.ph !== 'explore') { a.hidden = true; return; } const [x, z] = this.to, d = Math.hypot(x - this.m.x, z - this.m.z); if (this.cur.id === 'camp' ? d < 6 : d < .6) { a.hidden = true; return; }
    const q = project(x, this.W.ground(x, z) + 1.3, z); if (!q) return; const cx = innerWidth / 2, cy = innerHeight / 2, X = q[0] - cx, Y = q[1] - cy, k = Math.min(1, (cx * .62) / Math.abs(X || 1), (cy * .6) / Math.abs(Y || 1)), far = k < 1, l = far ? Math.min(210, cy * .5) / Math.hypot(X, Y) : 1; a.hidden = false; a.style.left = cx + X * l + 'px'; a.style.top = cy + Y * l + 'px'; /* ngoài màn hình thì xoay quanh nhân vật */ a.firstChild.style.transform = `rotate(${far ? Math.atan2(Y, X) - Math.PI / 2 : 0}rad)`; a.lastChild.textContent = Math.round(d) + ' m'; a.classList.toggle('far', far);
  }
  focusBag() { const r = this.recipe(); if (r) this.ui.openRecipe(r); }
}
