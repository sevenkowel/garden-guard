// 自测顺手录动图（12-28，Wiki 每个游戏的「全部内容」用）：REC=组名 node scripts/mini-test/bg-xxx.mjs，每次截图（m.shot）就从那一刻往下录 3 秒，存成横着一长条
//   → public/_mock/wiki/clips/gx_<组名>_<截图名>.webp，几格、多久记在 gx_<组名>.json。不写 REC 什么都不做。一起跑哪些见 scripts/wiki-play.mjs
//   REC_RUN=1：截图时当场往下走 3 秒（花园行动的自测平时只算不画，不这样录不到）；REC_PART 同一组分几片跑时各写各的索引
//   REC_MS 录多久（毫秒）、REC_SKIP 名字符合的不录（正则）、REC_ONLY 只录哪几个（正则）
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { createCanvas } from '@napi-rs/canvas';
const E = process.env; const DIR = fileURLToPath(new URL('../../public/_mock/wiki/clips/', import.meta.url)); const MS = +(E.REC_MS || 3000); const N = 26; const GAP = MS / N;
const SKIP = new RegExp(E.REC_SKIP || '^$'); const ONLY = new RegExp(E.REC_ONLY || '.'); const live = new Map(); const seen = new Set(); const idx = {};
export const REC = E.REC || '';
// 一格一格的画布拼成一长条存下来：名字、格子、一共多少毫秒
export const save = (name, f, ms) => { const a = f[0]; const n = f.length; const o = createCanvas(a.width * n, a.height); const g = o.getContext('2d'); f.forEach((x, i) => g.drawImage(x, i * a.width, 0)); fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(`${DIR}gx_${REC}_${name}.webp`, o.toBuffer('image/webp', 48)); idx[name] = { n, t: Math.round(ms), r: `${a.width}/${a.height}` }; fs.writeFileSync(`${DIR}gx_${REC}${E.REC_PART ? `+${E.REC_PART}` : ''}.json`, JSON.stringify(idx)); };
const done = (c) => { const r = live.get(c); if (!r) return; live.delete(c); clearInterval(r.timer); if (r.f.length >= 8) save(r.name, r.f, r.f.length * GAP); };
const grab = (c, r) => { const flat = c.width > c.height; const turn = r.turn && !flat; const [w, h] = turn ? [c.height, c.width] : [c.width, c.height]; const W = w > h ? 330 : 200; const k = W / w; const o = createCanvas(W, Math.round(h * k)); const g = o.getContext('2d'); g.fillStyle = '#243018'; g.fillRect(0, 0, o.width, o.height); g.scale(k, k); if (turn) { g.translate(0, c.width); g.rotate(-Math.PI / 2); } g.drawImage(c, 0, 0); r.f.push(o); if (r.f.length >= N) done(c); };
// 截图那一刻开始录；live 的画布下次画的时候再存一格
export const mark = (c, file, turn) => { if (!REC || !c) return; const name = file.split('/').pop().replace(/\.jpg$/, '').replace(/^bg-(play-)?/, ''); if (seen.has(name) || SKIP.test(name) || !ONLY.test(name)) return; if (live.has(c)) return; seen.add(name); const r = { name, turn, f: [], t: 0, staged: c._staged }; live.set(c, r); grab(c, r); if (E.REC_RUN && c._staged) { const st = c._staged; for (let i = 0; i < 400 && live.get(c) === r; i++) { const me = st.scene?.me; if (me?.max) me.hp = me.max; st.render(16); } } if (!c._staged) r.timer = setInterval(() => { if (live.get(c) === r) grab(c, r); }, GAP); };
// 舞台（raid-ui 的 makeStage）按游戏里的时间存格子，假人快进也不会跳
export const wrapStage = (make) => (el, opt) => { const st = make(el, opt); const r0 = st.render; const c = () => el._off || el; c()._staged = st; st.render = (dt) => { const q = c(); q._staged = st; const r = live.get(q); if (!r) return r0(dt); const was = q._mute; q._mute = false; try { r0(dt); } finally { q._mute = was; } r.t += dt; if (r.t >= GAP) { r.t %= GAP; grab(q, r); } return undefined; }; const s0 = st.stop; if (s0) st.stop = (...a) => { done(c()); return s0(...a); }; return st; };
process.on('exit', () => { for (const c of [...live.keys()]) done(c); });
