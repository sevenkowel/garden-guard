// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 打砖块（12-25）：手指左右拖木板接球，把砖打光。石头砖打两下，金砖打不坏也不用打；会掉宝贝
import { W, FX, rng, soft } from './kit.js';
const { min, max, abs, floor, hypot, sin, cos, PI, random } = Math; const COLS = 9; const BW = 42; const BH = 22; const X0 = (W - COLS * BW) / 2;
// 每关一个样子：给第几列第几行，返回有没有砖（1 普通 2 石头 3 金）
const SHAPE = [(c, r) => r < 4, (c, r) => r < 6 && (c + r) % 2 === 0, (c, r) => r < 6 && abs(c - 4) <= r, (c, r) => r < 7 && (c % 3 !== 1 || r === 3) && 1, (c, r) => r < 7 && abs(c - 4) + abs(r - 3) < 5 && 1, (c, r) => r < 6 && (r === 0 || r === 5 || c === 0 || c === 8 ? 1 : c > 2 && c < 6 && r > 1 && r < 4 ? 2 : 0), (c, r) => r < 7 && (r % 2 === 0 ? 1 : c % 4 === 0 ? 2 : 0), (c, r) => r < 7 && (['011000110', '111101111', '111111111', '111111111', '011111110', '001111100', '000111000'][r][c] === '1' ? 1 : 0), (c, r) => r < 7 && (c === r || c === 8 - r || r === 6 ? 2 : (c + r) % 3 ? 1 : 0), (c, r) => r < 7 && (r === 6 && c % 4 === 2 ? 3 : r === 6 ? 0 : 1)];
// 第 21～44 关拼成一幅画（a～f 是六种颜色，2 石头，3 金砖）；45 关起左右对称的花样，每关不一样
const PICS = [ // 笑脸、小鱼、小房子、大树、火箭、雨伞、皇冠、小猫、蘑菇、小船、蝴蝶、星星、糖果、机器人、冰淇淋、小鸟、奖杯、乌龟、彩虹、汽车、小花、幽灵、城堡、礼物
  '..ccccc../.ccccccc./cc2ccc2cc/ccccccccc/c2ccccc2c/.c22222c./..ccccc..',
  '...eee..e/.eeeeeee./e2eeeeece/eeeeeeee./.eeeeeeee/...eee..e',
  '....a..../...aaa.../..aaaaa../.aaaaaaa./.ccccccc./.cecdcec./.cccdccc.',
  '...ddd.../.ddddddd./ddadddadd/.ddddddd./...ddd.../....2..../...222...',
  '....a..../...aaa.../...cec.../...ccc.../..ccccc../.accccca./.a.bbb.a.',
  '....2..../..aacaa../.aacccaa./aacccccaa/....2..../....2..../..222....',
  'c...c...c/cc.ccc.cc/ccccccccc/cacececac/ccccccccc/222222222',
  'b.......b/bb.....bb/bbbbbbbbb/b2bbbbb2b/bbbbabbbb/.bbb2bbb./..bbbbb..',
  '...aaa.../.aacaaca./aaaaacaaa/acaaaaaac/..fffff../..f2f2f../..fffff..',
  '....c..../....cc.../....ccc../....2..../22222222./.bbbbbb../eeeeeeeee',
  'ff.....ff/fff.2.fff/fcff2ffcf/.fff2fff./fff.2.fff/fcf.2.fcf/.f.....f.',
  '....c..../...ccc.../ccccccccc/.ccc2ccc./..ccccc../.ccc.ccc./.c.....c.',
  'e..aaa..e/eea2c2aee/eeacccaee/eea2c2aee/e..aaa..e',
  '.2222222./.2e222e2./.2222222./...bbb.../.bbbbbbb./b.bcbcb.b/..bb.bb..',
  '...aaa.../..aafaa../.fffffff./.ffcffff./..bbbbb../...bbb.../....b....',
  '...eee.../..e2eeee./bbeeeeeee/..eeeccee/...eeeee./....2.2..',
  'ccccccccc/c.ccccc.c/c.cc2cc.c/..ccccc../...ccc.../....c..../..22222..',
  '...ddd.../..d2d2d../.dd2d2dd./dddddddd./2222222dd/.d.d.d.d.',
  '.aaaaaaa./aacccccaa/accdddcca/acdeeedca/acde.edca/acd...dca',
  '..aaaaa../.aeeaeea./aaaaaaaaa/aacaaacaa/aaaaaaaaa/.22...22.',
  '..ff.ff../.fffcfff./..fcccf../.fffcfff./..ff.ff../.d..d..d./..dddddd.',
  '..fffff../.fffffff./ff2fff2ff/fffffffff/fffffffff/ff.fff.ff/f...f...f',
  '2.2.2.2.2/222222222/.bbbbbbb./.bebbbeb./.bbbbbbb./.bbbcbbb./.bbbcbbb.',
  '..c...c../...c.c.../aaaacaaaa/aaaacaaaa/ccccccccc/aaaacaaaa/aaaacaaaa',
];
const LET = 'abcdef'; const picOf = (lv, R) => { if (lv < 45) { const rows = PICS[lv - 21].split('/'); return (c, r) => { const v = rows[r]?.[c] || '.'; return v === '.' ? null : LET.includes(v) ? [1, LET.indexOf(v)] : [Number(v), 0]; }; } const den = 0.62 + (lv - 45) * 0.012; const hue = floor(R() * 6); const half = Array.from({ length: 8 }, (_, r) => Array.from({ length: 5 }, (_, c) => (R() > den ? null : R() < 0.24 ? [2, 0] : r === 7 && c % 2 && R() < 0.5 ? [3, 0] : [1, (hue + r + (lv % 2 ? c : 0)) % 6]))); return (c, r) => half[r]?.[min(c, 8 - c)] || null; };
export function make(K, lv, { easy = false } = {}) {
  const R = rng(lv * 37 + 1); const L = soft(lv, 20); const art = lv > 20 ? picOf(lv, R) : null; const f = SHAPE[(lv - 1) % SHAPE.length]; const again = lv > SHAPE.length; const b = []; for (let r = 0; r < 8; r++) for (let c = 0; c < COLS; c++) { const at = art?.(c, r); let v = art ? at?.[0] || 0 : Number(f(c, r)) || 0; if (!art && v === 1 && again && R() < 0.18 + (lv - 10) * 0.012) v = 2; if (v) b.push({ c, r, v, hp: v === 2 ? 2 : 1, k: v === 1 ? (art ? at[1] : (r + c * (lv % 3)) % 6) : v === 2 ? 6 : 7, t: 0, item: v !== 3 && R() < 0.13 ? floor(R() * 4) : -1 }); }
  const V0 = min(430, 330 + L * 5) * (easy ? 0.86 : 1); let V = V0; const all = b.filter((o) => o.v !== 3).length; const pad = { x: W / 2, w: 0, big: 0, fire: 0 }; let lives = easy ? 4 : 3; let balls = [{ x: W / 2, y: 0, vx: 0, vy: 0, on: true, dx: 14 }]; let items = []; let score = 0; let endT = 0; let win = false; let combo = 0; let t = 0; let still = 0; const top = () => K.y0 + 44; const PY = () => K.y1 - 100; const left = () => b.filter((o) => o.v !== 3).length; const pw = () => (pad.big > 0 ? 136 : easy ? 104 : 92); const bx = (o) => [X0 + (o.c + 0.5) * BW, top() + 40 + (o.r + 0.5) * BH];
  const shoot = () => { for (const q of balls) if (q.on) { q.on = false; const a = -PI / 2 + (q.dx / 60) + 0.12; q.vx = cos(a) * V; q.vy = sin(a) * V; K.sfx.shoot?.(); } };
  const smash = (o) => { o.hp--; o.t = 120; if (o.v === 3) { K.sfx.clang?.(); return; } still = 0; if (o.hp > 0) { K.sfx.hit(); return; } b.splice(b.indexOf(o), 1); combo++; score += 10 * min(8, combo); const [x, y] = bx(o); K.fx({ i: FX('fx_poof'), x, y, s: 48, T: 240 }); K.sfx.pop(); if (o.item >= 0) items.push({ k: o.item, x, y }); if (!left() && !endT) { endT = 700; win = true; } };
  return {
    now: () => score, dbg: { b, get balls() { return balls; }, pad, shoot, left, PY, smash, get items() { return items; }, get lives() { return lives; } },
    step(dt) {
      t += dt; const q = dt / 1000; pad.big -= dt; pad.fire -= dt; if (K.joy[0]) pad.x += K.joy[0] * 420 * q; const w = pw(); pad.x = min(W - w / 2 - 4, max(w / 2 + 4, pad.x)); const py = PY(); if (endT) { if ((endT -= dt) <= 0) K.end({ win, score, text: win ? `砖全打光了，得了 ${score} 分` : `还剩 ${left()} 块。球快到的时候，用木板边上接能打得更斜` }); return; } for (const o of b) o.t = max(0, o.t - dt);
      V = V0 * (1 + (easy ? 0.2 : 0.4) * (1 - left() / all)); // 砖越少球越快，下次碰到木板就换上新速度
      still += dt; for (const l of balls) { if (l.on) { l.x = pad.x + l.dx; l.y = py - 15; continue; } const n = 1 + floor((V * q) / 7); for (let s = 0; s < n; s++) { l.x += (l.vx * q) / n; l.y += (l.vy * q) / n; if (l.x < 12) { l.x = 12; l.vx = abs(l.vx); } if (l.x > W - 12) { l.x = W - 12; l.vx = -abs(l.vx); } if (l.y < top() + 10) { l.y = top() + 10; l.vy = abs(l.vy); }
          if (l.vy > 0 && l.y > py - 15 && l.y < py + 8 && abs(l.x - pad.x) < w / 2 + 7) { const u = (l.x - pad.x) / (w / 2); const a = -PI / 2 + max(-1.05, min(1.05, u * 1.05)); l.vx = cos(a) * V; l.vy = sin(a) * V; l.y = py - 15; combo = 0; K.sfx.tap(); }
          for (const o of b) { const [x, y] = bx(o); const dx = l.x - x; const dy = l.y - y; const ox = BW / 2 + 7 - abs(dx); const oy = BH / 2 + 7 - abs(dy); if (ox > 0 && oy > 0) { smash(o); if (pad.fire <= 0 || o.v === 3) { if (ox < oy) l.vx = abs(l.vx) * Math.sign(dx || 1); else l.vy = abs(l.vy) * Math.sign(dy || 1); } break; } } } if (abs(l.vy) < V * 0.2) { l.vy = V * 0.24 * Math.sign(l.vy || 1); const h = hypot(l.vx, l.vy); l.vx *= V / h; l.vy *= V / h; } if (still > 9000) { still = 6000; const a = -PI / 2 + (random() - 0.5) * 1.4; l.vx = cos(a) * V; l.vy = sin(a) * V; } if (l.y > K.H + 10) l.dead = 1; }
      balls = balls.filter((l) => !l.dead); if (!balls.length && !endT) { lives--; K.sfx.wrong(); K.shake(6); pad.big = 0; pad.fire = 0; if (lives <= 0) { endT = 500; win = false; } else balls = [{ x: pad.x, y: 0, vx: 0, vy: 0, on: true, dx: 14 }]; }
      for (const i of items) { i.y += 130 * q; if (i.y > py - 22 && i.y < py + 20 && abs(i.x - pad.x) < w / 2 + 16) { i.dead = 1; K.sfx.coin(); K.num(['木板变长', '三个球', '火球穿透', '多一条命'][i.k], i.x, py - 40, '#ffe27a', 20); if (i.k === 0) pad.big = 14000; else if (i.k === 1) { const l = balls.find((z) => !z.on) || balls[0]; if (l.on) shoot(); for (const a of [-0.5, 0.5]) { const h = Math.atan2(l.vy, l.vx) + a; if (balls.length < 9) balls.push({ x: l.x, y: l.y, vx: cos(h) * V, vy: sin(h) * V }); } } else if (i.k === 2) pad.fire = 7000; else lives = min(5, lives + 1); } else if (i.y > K.H + 20) i.dead = 1; } items = items.filter((i) => !i.dead);
    },
    draw() {
      const { ctx } = K; if (!K.cover(K.src('brick_bg'), 0, 0, W, K.H)) { ctx.fillStyle = '#9ccbe6'; ctx.fillRect(0, 0, W, K.H); } const tp = top(); ctx.fillStyle = 'rgba(109,67,32,.9)'; ctx.fillRect(0, tp - 2, W, 5);
      for (const o of b) { const [x, y] = bx(o); K.cell('brick_set', o.k, 4, 2, x + (o.t ? (random() - 0.5) * 3 : 0), y, BW * 1.02); if (o.v === 2 && o.hp === 1) { ctx.fillStyle = 'rgba(40,24,10,.28)'; K.rr(x - BW / 2 + 3, y - BH / 2 + 3, BW - 6, BH - 6, 5); ctx.fill(); } } for (const i of items) K.cell('brick_item', i.k, 4, 1, i.x, i.y, 36);
      const py = PY(); const w = pw(); K.shadow(pad.x, py + 14, w * 0.46, 0.2); if (pad.big > 0) K.cell('brick_pad', 1, 1, 3, pad.x, py, w * 1.04); else K.cell('brick_pad', 0, 1, 3, pad.x, py, w * 1.56); for (const l of balls) { if (pad.fire > 0) K.pic(FX('fx_el_fire_hit'), l.x, l.y, 44); K.cell('brick_pad', 2, 1, 3, l.x, l.y, 132); }
      for (let a = 0; a < lives; a++) K.cell('brick_item', 3, 4, 1, 22 + a * 26, K.y0 + 20, 25); K.pill(W - 116, K.y0 + 6, 104, 28, 'rgba(255,250,236,.95)'); K.tx(`${score} 分`, W - 64, K.y0 + 21, 16, '#5a3414'); if (balls.some((l) => l.on)) { K.pill(W / 2 - 100, py + 26, 200, 34, 'rgba(255,250,236,.95)'); K.tx('左右拖木板，松手发球', W / 2, py + 44, 16, '#7a4416'); }
    },
    down(x) { this.lx = x; }, move(x) { if (this.lx != null) { pad.x += (x - this.lx) * 1.2; this.lx = x; } }, up() { this.lx = null; if (!endT) shoot(); }, press() { shoot(); },
  };
}
