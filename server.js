import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Game } from './server/game.js';
import { TICK, MAX_PLAYERS } from './shared/defs.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), PORT = +process.env.PORT || 3000;
const MOUNT = { '/shared/': 'shared', '/vendor/three/': 'node_modules/three/build', '/fonts/vt323/': 'node_modules/@fontsource/vt323', '/fonts/handjet/': 'node_modules/@fontsource-variable/handjet' };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };

// File web được nén sẵn và nhớ theo ngày sửa; trình duyệt có bản cũ còn đúng thì chỉ nhận 304
const cache = new Map();
function load(f, done) {
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) return done(null); const c = cache.get(f); if (c && c.m === st.mtimeMs) return done(c);
    fs.readFile(f, (e, b) => { if (e) return done(null); const o = { m: st.mtimeMs, b, tag: '"' + createHash('sha1').update(b).digest('base64url') + '"' }; if (/\.(html|js|css|svg)$/.test(f)) zlib.gzip(b, (e, z) => { if (!e) o.z = z; cache.set(f, o); done(o); }); else { cache.set(f, o); done(o); } });
  });
}
const server = http.createServer((req, res) => {
  let u; try { u = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400).end(); return; }
  if (u === '/healthz') { res.writeHead(200).end('ok'); return; } if (u === '/') u = '/index.html';
  let base = path.join(ROOT, 'public'), rel = u;
  for (const [m, d] of Object.entries(MOUNT)) if (u.startsWith(m)) { base = path.join(ROOT, d); rel = u.slice(m.length); }
  const f = path.join(base, rel); if (f !== base && !f.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
  load(f, o => {
    if (!o) { res.writeHead(404).end('404'); return; } const h = { 'cache-control': 'no-cache', etag: o.tag, vary: 'accept-encoding' };
    if ((req.headers['if-none-match'] || '').includes(o.tag)) { res.writeHead(304, h).end(); return; }
    const z = o.z && /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (z) h['content-encoding'] = 'gzip';
    res.writeHead(200, { ...h, 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }).end(z ? o.z : o.b);
  });
});

const rooms = new Map(), wss = new WebSocketServer({ server, maxPayload: 4096, perMessageDeflate: { threshold: 200, zlibDeflateOptions: { level: 3, memLevel: 7 } } });
const newCode = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHKMNPRSTUVXY'[Math.floor(Math.random() * 19)]).join(''); while (rooms.has(c)); return c; };
wss.on('connection', ws => {
  let game = null, me = null, budget = 90; const send = o => { if (ws.readyState === 1 && ws.bufferedAmount < 1e6) ws.send(JSON.stringify(o)); };
  const iv = setInterval(() => { budget = 90; }, 1000);
  ws.alive = true; ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
  ws.on('message', d => {
    if (--budget < 0) return; let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    if (!game) {
      if (m.t !== 'join') return; let c = String(m.code || '').toUpperCase().trim();
      if (c) { game = rooms.get(c); if (!game) return send({ t: 'err', m: `Không tìm thấy phòng ${c.slice(0, 6)}` }); if (game.players.size >= MAX_PLAYERS) { game = null; return send({ t: 'err', m: 'Phòng đã đủ 4 người' }); } }
      else { if (rooms.size >= 20) return send({ t: 'err', m: 'Server đang đầy, thử lại sau' }); c = newCode(); game = new Game(c, Number.isInteger(m.seed) ? m.seed : 1 + Math.floor(Math.random() * 99999)); rooms.set(c, game); }
      game.idle = 0; me = game.join(send, m.name); return;
    }
    try { game.onMsg(me, m); } catch (e) { console.error('Lỗi xử lý tin nhắn', e); }
  });
  ws.on('close', () => { clearInterval(iv); if (game) game.leave(me); });
});
// Ai rớt mạng mà không báo thì gỡ ra sau tối đa 40 giây, để phòng không còn người ma
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20000);
let last = performance.now(), acc = 0;
setInterval(() => {
  const n = performance.now(); acc = Math.min(.25, acc + (n - last) / 1000); last = n;
  while (acc >= 1 / TICK) { acc -= 1 / TICK; for (const [c, g] of rooms) { if (!g.players.size) { g.idle = (g.idle || 0) + 1 / TICK; if (g.idle > 300) rooms.delete(c); continue; } try { g.step(1 / TICK); } catch (e) { console.error('Lỗi mô phỏng', c, e); } } }
}, 15);
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Cổng ${PORT} đang bận. Đóng cửa sổ game cũ hoặc đặt PORT khác.` : e); process.exit(1); });
server.listen(PORT, () => {
  console.log(`\n  MÙA HOA CUỐI\n  Chơi trên máy này:  http://localhost:${PORT}`);
  for (const l of Object.values(os.networkInterfaces())) for (const i of l || []) if (i.family === 'IPv4' && !i.internal) console.log(`  Bạn bè cùng mạng:   http://${i.address}:${PORT}`);
  console.log('');
});
