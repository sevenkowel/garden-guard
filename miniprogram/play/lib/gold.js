// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 钩钩挖宝（12-25）：钩子左右甩，点一下放出去；越重收得越慢。60 秒里挖够钱就过关
import { rng, W } from './kit.js';
import { gdPic, gdSrc, popOf } from './gd.js';
const { min, max, floor, hypot, sin, cos, abs } = Math;
// n：大图里第几格；r 半径；v 值多少；w 多重（收绳速度除以它）；old 老图
const ITEM = { g3: { n: 0, r: 34, v: 500, w: 5, c: '#ffc52e' }, g2: { n: 1, r: 23, v: 200, w: 2.6, c: '#ffc52e' }, g1: { n: 2, r: 14, v: 80, w: 1.4, c: '#ffc52e' }, dia: { n: 3, r: 12, v: 600, w: 1.1, c: '#6fd8ff' }, s2: { n: 4, r: 30, v: 30, w: 6, old: '/sprites/raid/sn_rock.webp' }, s1: { n: 5, r: 18, v: 15, w: 3.4, old: '/sprites/raid/sn_rock.webp' }, bag: { n: 6, r: 18, v: 0, w: 1.8, old: '/sprites/dungeon/bag_all.webp' }, rat: { n: 7, r: 15, v: 620, w: 1.2, old: '/sprites/plants/nut.webp' } };
export const goalOf = (lv) => (lv > 20 ? 2700 + (lv - 20) * 20 : Math.round((500 + lv * 110) / 50) * 50);
// 第 21 关起：石头山（石头多，钻石也多）、老鼠洞（叼着钻石跑的老鼠多）、藏宝洞（钱袋多）
const CAVE = [{ g3: 2, dia: 3, rat: 2, bag: 1, s2: 8, s1: 5 }, { g3: 2, dia: 1, rat: 4, bag: 1, s2: 4, s1: 3 }, { g3: 4, dia: 3, rat: 1, bag: 3, s2: 4, s1: 3 }];
export function layout(lv, H, y0) {
  const R = rng(lv * 53 + 9); const out = []; const top = y0 + 190; const bot = H - 46; const add = (k) => { const I = ITEM[k]; for (let i = 0; i < 80; i++) { const deep = I.v >= 500 ? 0.35 : 0; const x = I.r + 12 + R() * (W - I.r * 2 - 24); const y = top + (bot - top) * (deep + R() * (1 - deep)); if (y + I.r < H - 16 && out.every((o) => hypot(o.x - x, o.y - y) > o.r + I.r + 8)) { out.push({ k, x, y, r: I.r, v: I.v, w: I.w, dir: R() < 0.5 ? 1 : -1 }); return; } } };
  const goal = goalOf(lv); if (lv > 20) { for (const [k, n] of Object.entries(CAVE[min(2, floor((lv - 21) / 10))])) for (let i = 0; i < n; i++) add(k); while (out.reduce((a, o) => a + o.v, 0) < goal * 1.75 && out.length < 28) add(R() < 0.55 ? 'g2' : 'g1'); return out; }
  add('g3'); if (lv > 6) add('g3'); if (lv > 3) add('dia'); if (lv > 9) add('dia'); if (lv > 5) add('rat'); if (lv > 13) add('rat'); add('bag'); for (let i = 0; i < 2 + floor(lv / 4); i++) add('s2'); for (let i = 0; i < 3; i++) add('s1');
  while (out.reduce((a, o) => a + o.v, 0) < goal * 1.75 && out.length < 26) add(R() < 0.55 ? 'g2' : 'g1'); return out;
}
export const IMGS = [gdSrc('gm_mole')];
export function make(K, lv, { easy = false } = {}) {
  const goal = Math.round((goalOf(lv) * (easy ? 0.7 : 1)) / 10) * 10; let items = null; let left = 60000; let money = 0; let T = 0; let len = 34; let state = 'swing'; let ang = 0; let got = null; let end = 0; let speed = 1; let yay = -9999; const ani = {}; const px = W / 2; const py = () => K.y0 + 96;
  const L0 = 34; const tip = () => [px + sin(ang) * len, py() + cos(ang) * len];
  const drop = () => { if (state === 'swing' && !end) { state = 'out'; K.sfx.drop?.(); } };
  return {
    get right() { return `${Math.ceil(left / 1000)} 秒`; }, now: () => money, dbg: { drop, get items() { return items; }, get money() { return money; }, get state() { return state; }, get ang() { return ang; }, px, py, set left(v) { left = v; } },
    step(dt) {
      items ||= layout(lv, K.H, K.y0); if (end) { end -= dt; if (end <= 0) K.end({ win: money >= goal, score: money, text: money >= goal ? `挖到 ${money}，超过目标 ${goal}` : `挖到 ${money}，还差 ${goal - money}。先抓大金块和钻石` }); return; } left -= dt; if (left <= 0) { left = 0; end = 500; return; }
      for (const o of items) if (o.k === 'rat') { o.x += o.dir * dt * 0.045; if (o.x < 26 || o.x > W - 26) o.dir *= -1; }
      if (state === 'swing') { T += dt; ang = sin(T / 620) * 1.22; } else if (state === 'out') { len += dt * 0.34; const [x, y] = tip(); const o = items.find((q) => hypot(q.x - x, q.y - y) < q.r + 9); if (o) { got = o; items.splice(items.indexOf(o), 1); state = 'back'; K.sfx.hit(); if (o.k === 'bag') { const u = Math.random(); o.v = u < 0.4 ? 50 : u < 0.8 ? 300 : 700; if (u > 0.9) { o.v = 100; speed = 2; } } } else if (x < 8 || x > W - 8 || y > K.H - 12) state = 'back'; }
      else { len -= (dt * 0.44 * speed) / (got ? got.w : 0.8); if (len <= L0) { len = L0; state = 'swing'; if (got) { money += got.v; K.num(got.k === 'bag' && speed > 1 ? '大力水！' : `+${got.v}`, px + 70, py() - 24, '#ffe27a', 26); (got.v >= 200 ? K.sfx.coin : K.sfx.pop)(); if (got.v >= 500) { K.sfx.levelup(); yay = K.T; } got = null; if (money >= goal && !this.said) { this.said = 1; K.say('够了！还能多挖一点'); } if (!items.length) end = 500; } } }
    },
    draw() {
      const { ctx } = K; const g0 = K.y0 + 128; const bgi = K.has('gold_bg') && K.img(K.src('gold_bg')); if (bgi) { if (K.ok(K.src('gold_bg'))) { const h = max((K.H - g0) / 0.8, W * bgi.height / bgi.width); const w = (h * bgi.width) / bgi.height; ctx.drawImage(bgi, (W - w) / 2, g0 - h * 0.165, w, h); } } else { ctx.fillStyle = '#bfe6fb'; ctx.fillRect(0, 0, W, g0); [['#a8713c', 0], ['#94602f', 0.3], ['#7e4f25', 0.6], ['#6b411d', 0.84]].forEach(([c, u]) => { ctx.fillStyle = c; ctx.fillRect(0, g0 + (K.H - g0) * u, W, K.H); }); ctx.fillStyle = '#7fbf3f'; ctx.fillRect(0, g0 - 8, W, 14); }
      for (const o of items || []) this.thing(o, o.x, o.y); const [x, y] = tip();
      const pull = state === 'back' && got; const heavy = pull && got.w / speed > 1.6; const face = (end && money >= goal) || K.T - yay < 1000 ? 5 : state === 'out' ? 1 : state === 'back' ? (heavy ? 4 : 2 + (floor(len / 13) % 2)) : 0; const [qx, qy] = popOf(ani, face === 3 ? 2 : face, K.T, 0.06); const br = face === 0 ? sin(K.T / 340) * 0.01 : 0; if (!gdPic(K, 'gm_mole', face, px + (face === 4 ? 27 : 24) + (heavy ? sin(K.T / 34) * 1.3 : 0), g0 - 2, 0.31, { sx: qx - br * 0.6, sy: qy + br }) && !K.cell('gold_miner', pull ? 1 : 0, 2, 1, px, g0 - 2, 108, { foot: 1 })) K.pic('/sprites/zombies/mon_mole_a.webp', px, g0 - 2, 92, { foot: 1, rot: pull ? sin(K.T / 60) * 0.05 : 0 });
      const mole = K.ok(gdSrc('gm_mole')); for (const [w, c] of mole ? [[5, '#4a2c10'], [2.4, '#e3a43c']] : [[3, '#4a2c10']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.beginPath(); if (mole) { ctx.moveTo(px, g0 - 30); ctx.lineTo(px, max(g0 - 30, py())); } else ctx.moveTo(px, py()); ctx.lineTo(x, y); ctx.stroke(); } if (got) this.thing(got, x + sin(ang) * got.r * 0.8, y + cos(ang) * got.r * 0.8 + 4);
      if (!K.cell('gold_hook', got || state === 'back' ? 1 : 0, 2, 1, x, y, 38, { rot: -ang })) { ctx.save(); ctx.translate(x, y); ctx.rotate(-ang); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#5b6470'; const w = got ? 0.6 : 1; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 0); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-16 * w, 2, -11 * w, 16); ctx.moveTo(0, 0); ctx.quadraticCurveTo(16 * w, 2, 11 * w, 16); ctx.stroke(); ctx.restore(); }
      K.paper(12, K.y0 + 10, 116, 54); K.tx('挖到', 28, K.y0 + 25, 13, '#74553a', 'left'); K.tx(String(money), 28, K.y0 + 47, 21, money >= goal ? '#3c8a1e' : '#b26a00', 'left'); K.paper(W - 128, K.y0 + 10, 116, 54); K.tx('目标', W - 112, K.y0 + 25, 13, '#74553a', 'left'); K.tx(String(goal), W - 112, K.y0 + 47, 21, '#7a4416', 'left'); if (T < 4500 && state === 'swing') K.tx('点一下，放钩子', W / 2, K.H - 40, 20, '#fff', 'center', { line: '#4a2c10' });
      const s = left / 1000; if (s < 10) K.tx(String(Math.ceil(s)), W / 2, K.y0 + 24, 30, '#e2442b', 'center', { line: '#fff', lw: 5 }); void abs; void min; void max;
    },
    thing(o, x, y) { const I = ITEM[o.k]; const s = o.r * 2.15; if (K.cell('gold_item', I.n, 4, 2, x, y, s, { flip: o.k === 'rat' && o.dir > 0 })) return; const { ctx } = K; if (I.old) { K.pic(I.old, x, y, s, { flip: o.dir > 0 }); if (o.k === 'rat') { ctx.fillStyle = '#6fd8ff'; ctx.beginPath(); ctx.arc(x, y + 6, 6, 0, 6.29); ctx.fill(); } return; } ctx.beginPath(); const n = o.k === 'dia' ? 4 : 8; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (n === 4 ? 0 : 0.3); const r = o.r * (n === 4 ? 1.05 : [1, 0.9, 1.05, 0.86, 1, 0.95, 1.04, 0.88][i]); ctx.lineTo(x + cos(a) * r, y + sin(a) * r * 0.86); } ctx.closePath(); ctx.fillStyle = I.c; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#7a4a0c'; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(x - o.r * 0.3, y - o.r * 0.32, o.r * 0.26, o.r * 0.14, -0.5, 0, 6.29); ctx.fill(); },
    down(x, y) { if (y > K.y0) drop(); }, press(id) { if (id === 'a') drop(); },
  };
}
