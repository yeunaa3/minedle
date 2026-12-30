// Dẫn truyện: mở màn, hộp thoại radio, trang nhật ký
import { INTRO, TALK, NOTES } from '../../shared/story.js';
import { $, icon } from './ui.js';
import * as A from './audio.js';
const WHO = { h: ['Hạ, qua radio', 'radio'], n: ['', 'petal'] };
export class Story {
  constructor() { this.q = []; this.told = new Set(); this.cur = null; this.intro = null; }
  reset() { this.q = []; this.told.clear(); this.cur = null; $('#talk').hidden = true; this.endIntro(true); }
  tell(id) { if (this.told.has(id) || !TALK[id]) return; this.told.add(id); if (['siege', 'half', 'evac'].includes(id)) { this.q = []; this.cur = null; } for (const [w, x] of TALK[id]) this.q.push({ w, x }); }
  say(x, w = 'h') { this.q.push({ w, x }); }
  skip() { if (this.intro) return this.nextIntro(); if (!this.cur) return false; if (this.cur.n < this.cur.x.length) this.cur.n = this.cur.x.length; else this.cur.t = 0; return true; }
  startIntro(done) { this.told.add('intro'); this.intro = { i: -1, t: 0, done }; $('#intro').hidden = false; this.nextIntro(); }
  nextIntro() { const I = this.intro; if (!I) return; I.i++; if (I.i >= INTRO.length) return this.endIntro(); I.t = 2.2 + INTRO[I.i].length * .055; const p = document.createElement('p'); p.textContent = INTRO[I.i]; $('#intro div').replaceChildren(p); }
  endIntro(quiet) { const I = this.intro; this.intro = null; $('#intro').hidden = true; if (I && !quiet) I.done?.(); }
  update(dt) {
    if (this.intro) { if ((this.intro.t -= dt) < 0) this.nextIntro(); return; }
    const T = $('#talk'); if (!this.cur) { if (!this.q.length) { if (!T.hidden) T.hidden = true; return; } const c = this.cur = { ...this.q.shift(), n: 0 }; c.t = 2.4 + c.x.length * .03; T.className = c.w; T.hidden = false; T.querySelector('.face').replaceChildren(icon(WHO[c.w][1])); T.querySelector('b').textContent = WHO[c.w][0]; }
    const c = this.cur, o = Math.floor(c.n); if (c.n < c.x.length) { c.n = Math.min(c.x.length, c.n + dt * 42); const k = Math.floor(c.n); if (k !== o) { T.querySelector('p').textContent = c.x.slice(0, k); if (c.w === 'h' && k % 3 === 0 && c.x[k - 1] !== ' ') A.play('blip'); } } else { T.querySelector('p').textContent = c.x; if ((c.t -= dt) < 0) this.cur = null; }
  }
  journal(found, open) { // danh sách bên trái, trang đang đọc bên phải
    const S = $('#note'), n = NOTES[open]; S.replaceChildren(); const L = document.createElement('nav'), P = document.createElement('article'), h = document.createElement('h3'); h.textContent = `Nhật ký ${found.size}/${NOTES.length}`; L.append(h); NOTES.forEach((q, i) => { const b = document.createElement('button'); b.textContent = found.has(i) ? q.t : '???'; b.disabled = !found.has(i); b.className = i === open ? 'on' : ''; b.onclick = () => this.journal(found, i); L.append(b); });
    if (n && found.has(open)) { const t = document.createElement('h3'), w = document.createElement('small'); t.textContent = n.t; w.textContent = n.w; P.append(t, w); for (const x of n.x.split('\n\n')) { const p = document.createElement('p'); p.textContent = x; P.append(p); } } else { const p = document.createElement('p'); p.textContent = 'Tìm những cuốn sổ phát sáng ở trại, trong nhà và quanh nơi giữ linh kiện.'; P.append(p); } S.append(L, P);
  }
}
