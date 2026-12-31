// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动「守到天亮」（12-27，代替原来的「开始行动」）：白天搜箱子、捡材料、搭营地，天黑守住小树苗；一局两天两夜，营地存着下次接着守
//   白天 3 分钟：营地附近没有怪，远处几只打瞌睡的；天黑约 1 分半：怪分三拨冲着小树苗来，从哪边来白天就画在地上；天亮热气球来接，走还是再守一夜自己定
//   树苗倒了：这一夜不算、塔坏一点，90 秒内跑到热气球还能带走东西。搭和打的部分在 raid-build.js；改了数值跑 node scripts/sim-camp.mjs
import { W, H, FOES, rollItems } from './raid-map.js';
import { makeBuilds, openOf, maxOf, wallOf, MATS, BK, BENCH, buildImages } from './raid-build.js';
import { G, GOLD, RED, clamp } from './raid-ui.js';
import { sfx } from '../../web/sound.js';

const hyp = Math.hypot; const any = (l) => l[Math.floor(Math.random() * l.length)]; const BAL = '/sprites/hall1/b_balloon.webp';
export const SPOT = { town: [700, 1420], snow: [1400, 1440] }; // 营地在哪：四面都来得了怪、周围空
export const DAY = 180000; export const NIGHT = 90000; export const START = [16, 10, 3]; export const ROUNDS = 2; const LASTDAY = 60000;
const DIRS = [['北', 0, -1], ['东', 1, 0], ['南', 0, 1], ['西', -1, 0]];
// 第 n 夜来几只、多结实、从几面来
export const nightOf = (n, low = false) => ({ foes: Math.min(low ? 20 : 30, Math.round((low ? 6 : 8) + n * (low ? 1.3 : 2))), hp: (low ? 1.07 : 1.105) ** (n - 1) * (low ? 1 : 1.045 ** Math.max(0, n - 6)), /* 围栏单独算数量以后好守多了，第 6 夜往后补一点 */ dmg: 1 + Math.min(1.5, (n - 1) * 0.04), dirs: n < 3 ? 1 : n < 7 ? 2 : 3, boss: n % 5 === 0, tree: 240 + Math.min(200, n * 12) });

// 把地图腾出一块空地来搭营地：附近的树、空地、箱子、半路小门都让开
export function campMap(m) { const [cx, cy] = SPOT[m.key]; const far = (x, y, d) => hyp(x - cx, y - cy) > d; return { ...m, camp: [cx, cy], deco: m.deco.filter((d) => far(d.x, d.y, d.r ? 225 : 70)), sites: m.sites.filter(([x, y]) => far(x, y, 400)), mids: m.mids.filter(([x, y]) => far(x, y, 560)), vaults: m.vaults.filter(([x, y]) => far(x, y, 300)), drops: m.drops.filter(([x, y]) => far(x, y, 250)), spots: m.spots.filter(([, x, y]) => far(x, y, 150)), spawns: [[cx + 60, cy + 70]] }; }
// 白天的怪：营地 750 以内没有，远处留 9 只，两只隔开 330 以上（惹一只不会来一群），看得近、反应慢；首领还在石门那边
export const campFoes = (l, m, easy) => { const all = l.filter(([k, x, y]) => !FOES[k].boss && hyp(x - m.camp[0], y - m.camp[1]) > 750).sort(() => Math.random() - 0.5); const far = []; for (const f of all) if (far.length < (easy > 1.2 ? 12 : 9) && far.every((g) => hyp(g[1] - f[1], g[2] - f[2]) > 330)) far.push(f); return [...l.filter(([k]) => FOES[k].boss), ...far]; };

// save：上次存的营地 { n 守住几夜, b 搭的东西, r 材料 }；best：最多守到第几夜（决定能搭什么）
export const campMode = ({ save = null, best = 0, more = [] } = {}) => ({
  key: 'camp', name: '守到天亮', go: '出发去营地', map: campMap, foes: campFoes, limit: ROUNDS * (DAY + NIGHT) + LASTDAY + 5000, images: buildImages, lines: ['先捡材料搭营地，天黑守住小树苗', `一局两夜，营地下次还在`],
  make(C) {
    const { st, ctx, tx, me, foes, boxes, exits, map, fx, say, banner, stat, mk, push, low, easy, lv, snow } = C; const T = () => C.clock(); const [cx, cy] = map.camp; let n = save?.n || 0; let tier = Math.max(best, n);
    const S = makeBuilds(C, { at: { x: cx, y: cy, hp: nightOf(n + 1, low).tree, name: '小树苗', w: 96 }, list: save?.b || [], mats: save?.r || START, open: openOf(tier, more), max: maxOf(tier), maxW: wallOf(tier) });
    const bench = { x: cx - 92, y: cy + 14, used: false }; C.round.push({ x: bench.x, y: bench.y - 8, r: 22 });
    let ph = 'day'; let left = DAY; let day = 1; let spec = nightOf(n + 1, low); let dirs = []; let pulses = []; let home = null; let told = 0; let won = 0; let dim = 0; let tip = 0;
    const pickDirs = () => { spec = nightOf(n + 1, low); dirs = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, spec.dirs); }; pickDirs(); const gate = (i) => S.flow.near(clamp(cx + DIRS[i][1] * 640, 90, W - 90), clamp(cy + DIRS[i][2] * 620, 140, H - 90)); const where = () => dirs.map((i) => `${DIRS[i][0]}边`).join('、');
    // 材料：一半散在营地外一圈（伸手就够得着），一半往远处撒
    const scatter = (k) => { for (let i = 0; i < k; i++) { const near = i < k * 0.55; const a = Math.random() * 6.283; const r = near ? 200 + Math.random() * 260 : 480 + Math.random() * 520; const [x, y] = S.flow.near(clamp(cx + Math.cos(a) * r, 90, W - 90), clamp(cy + Math.sin(a) * r, 150, H - 90)); S.drop(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 24, i % 9 === 4 || i % 9 === 8 ? 2 : i % 9 < 4 ? 0 : 1, near ? 2 : 3); } }; scatter(low ? 26 : 23);
    const lazy = (z) => { z.f = { ...z.f, see: z.f.see * 0.62, dmg: z.f.dmg * (n < 3 ? 0.65 : 0.85) }; }; foes.forEach(lazy); // 白天的怪在打瞌睡

    const dusk = () => { ph = 'night'; left = NIGHT; S.night = true; S.on = false; const k = spec.foes; pulses = [[0, 0.3], [24000, 0.33], [50000, 0.37]].map(([at, p]) => ({ at: T() + at, k: Math.max(1, Math.round(k * p)) })); if (spec.boss) pulses[2].boss = true; if (home) { exits.splice(exits.indexOf(home), 1); home = null; } for (const z of foes) if (z.st === 'chase' && !z.siege && hyp(z.x - cx, z.y - cy) > 500) z.st = 'idle'; banner(`第 ${n + 1} 夜`, `怪从${where()}来了，守住小树苗！`, '#ffb454'); sfx.groan(true); if (hyp(me.x - cx, me.y - cy) > 420) say('快回营地！', '#ffb454', 3000); };
    const spawn = (k, boss) => { for (let i = 0; i < k; i++) { const [gx, gy] = gate(dirs[i % dirs.length]); const kind = Math.random() < Math.min(0.3, n * 0.035) ? map.guard : any(map.crew); const z = mk(kind, clamp(gx + (Math.random() - 0.5) * 190, 80, W - 80), clamp(gy + (Math.random() - 0.5) * 150, 120, H - 80)); siege(z, spec.hp); } if (boss) { const [gx, gy] = gate(dirs[0]); const b = mk(map.key === 'snow' ? 'icelord' : 'knight', gx, gy); siege(b, 0.45 + n * 0.05); banner('首领来了', '它最能拆塔，先集中打它', RED); sfx.roar(); } };
    const siege = (z, k) => { z.siege = true; z.small = !z.f.boss; z.st = 'chase'; z.hp = z.max = z.max * k; z.f = { ...z.f, dmg: z.f.dmg * spec.dmg }; push(z, 14); foes.push(z); return z; };
    const balloon = (x, y, o = {}) => { const [a, b] = S.flow.near(x, y); const e = { key: 'home', name: '接你的热气球', img: BAL, x: a, y: b, w: 112, r: 62, open: true, need: 4000, woke: true, ...o }; exits.push(e); return e; };
    const dawn = () => {
      n++; won++; tier = Math.max(tier, n); S.night = false; S.tree.hp = S.tree.max; for (const z of foes) if (z.siege && !z.dead) { z.dead = true; fx.push({ i: '/sprites/battle/fx_poof.webp', x: z.x, y: z.y - 16, s: 80, at: T(), ms: 420 }); } for (const b of S.all) b.hp = Math.min(b.max, b.hp + b.max * 0.5);
      const had = S.open; S.open = openOf(tier, more); S.max = maxOf(tier); S.maxW = wallOf(tier); const fresh = [...S.open].filter((k) => !had.has(k)).map((k) => BK[k].name); S.give([7 + Math.min(8, n), 5 + Math.min(8, n), 2 + Math.min(4, n >> 1)], cx, cy);
      const big = n % 5 === 0; const b = C.box1('watch', cx + 74, cy + 66, rollItems(big ? 'vault' : 'watch', C.luck + Math.min(0.3, n * 0.03), lv)); boxes.push(b); home = balloon(cx + 250, cy + 170); stat.nights = won; stat.night = n; sfx.win();
      if (day >= ROUNDS) { ph = 'last'; left = LASTDAY; banner(`第 ${n} 夜守住了！`, '热气球来接你了，拿上宝箱回家', GOLD); return; }
      day++; ph = 'day'; left = DAY; bench.used = false; pickDirs(); scatter(low ? 20 : 17); refill(); banner(`第 ${n} 夜守住了！`, fresh.length ? `能搭${fresh.join('、')}了。坐热气球回家，或者再守一夜` : '坐热气球回家，或者再守一夜', GOLD); };
    // 第二天：搜空的箱子又有东西了，远处再来几只
    const refill = () => { const l = boxes.filter((b) => b.open && !b.items.length && b.place && b.kind !== 'red'); for (const b of l.slice(0, 10)) { b.open = false; b.seen = 0; b.t = 0; b.items = rollItems(b.kind === 'safe' ? 'tool' : b.kind, C.luck + 0.1, lv).map((k) => ({ k })); } for (let i = foes.filter((z) => !z.f.boss).length; i < 8; i++) { const p = any(map.foes.filter(([k, x, y]) => !FOES[k].boss && hyp(x - cx, y - cy) > 750 && hyp(x - me.x, y - me.y) > 520)); if (!p) break; const z = mk(p[0], p[1], p[2]); lazy(z); push(z, 14); foes.push(z); } };
    C.fell = () => { ph = 'lost'; left = 90000; S.night = false; pulses = []; for (const z of foes) if (z.siege) z.st = 'chase'; for (const b of S.all) b.hp = Math.max(b.max * 0.2, b.hp - b.max * 0.25); const a = Math.random() * 6.28; home = balloon(clamp(cx + Math.cos(a) * 560, 160, W - 160), clamp(cy + Math.sin(a) * 520, 240, H - 160)); banner('小树苗倒下了', '别灰心，营地还在。快跑去热气球！', RED); sfx.lose(); };
    const workshop = () => { bench.used = true; C.ask('mag', (right) => { if (!right) { say('没关系，材料给你 3 份', '#fff', 2600); S.give([2, 1, 0]); return; } const l = S.all.filter((b) => b.lv < 3 && b.b.hp > 1).sort((a, b) => (b.b.range ? 1 : 0) - (a.b.range ? 1 : 0) || a.lv - b.lv); if (l.length && S.up(l[0], true)) say(`${l[0].b.name}升到 ${l[0].lv} 级了`, G, 2600); else S.give([4, 5, 2]); }, { t: '工匠台', s: '答对，一座塔免费升一级' }, { away: '先不修', quit: () => { bench.used = false; } }); };

    const step = (dt) => {
      left -= dt; dim += ((ph === 'night' ? 1 : ph === 'day' && left < 25000 ? (25000 - left) / 32000 : 0) - dim) * Math.min(1, dt / 900); S.step(dt);
      if (ph === 'day') { const s = left < 11000 ? 3 : left < 31000 ? 2 : left < 90000 ? 1 : 0; if (s > told) { told = s; if (s === 1) say('还有一分半天黑', '#fff', 2400); if (s === 2) { say(`快天黑了，怪会从${where()}来`, '#ffb454', 3200); sfx.confirm(); } if (s === 3) { say('天马上黑了！', RED, 2400); sfx.wrong(); } } if (left <= 0) { told = 0; dusk(); }
        if (!tip && !S.all.length && T() > 9000 && !C.panel()) { tip = 1; say('点左下的「搭建」，在小树苗旁边搭塔', G, 4200); } }
      else if (ph === 'night') { for (let i = pulses.length - 1; i >= 0; i--) if (T() >= pulses[i].at) { const [p] = pulses.splice(i, 1); spawn(p.k, p.boss); if (pulses.length < 2) say(pulses.length ? '又来了一拨' : '最后一拨！', '#ffb454'); } if (left <= 0 || (!pulses.length && !foes.some((z) => z.siege && !z.dead))) dawn(); }
      else if (left <= 0) C.finish(ph === 'last' ? 'ok' : 'time');
    };
    const near = () => { if (ph !== 'day') return null; if (!bench.used && hyp(bench.x - me.x, bench.y + 16 - me.y) < 62) return { t: '工匠台：答题升一座塔', go: workshop }; if (left < DAY - 8000 && hyp(cx - me.x, cy - me.y) < 78) return { t: '准备好了，现在天黑', go: () => { left = Math.min(left, 3000); told = 3; sfx.confirm(); } }; return null; };
    const ground = (inV) => { S.ground(inV); if (ph !== 'day') return; const p = (T() / 900) % 1; for (const i of dirs) { const [, a, b] = DIRS[i]; const hot = left < 31000; for (let j = 0; j < 3; j++) { const d = 365 - ((j + p) % 3) * 32; const x = cx + a * d; const y = cy + b * d; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(-b, -a)); ctx.globalAlpha = (hot ? 0.85 : 0.5) * (1 - Math.abs(((j + p) % 3) - 1.5) / 1.7); ctx.beginPath(); ctx.moveTo(-9, -17); ctx.lineTo(11, 0); ctx.lineTo(-9, 17); ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = hot ? RED : '#ffb454'; ctx.stroke(); ctx.restore(); } } };
    const sort = (list, inV) => { S.sort(list, inV); if (inV(bench)) list.push([bench.y, () => { const i = C.img(BENCH); if (!C.ok(i)) return; C.shadow(bench.x, bench.y, 34, 9); ctx.drawImage(i, bench.x - 36, bench.y - 46, 72, (72 * i.height) / i.width); if (!bench.used && ph === 'day' && hyp(bench.x - me.x, bench.y - me.y) < 190) tx('工匠台', bench.x, bench.y - 58, 12.5, '#fff', 'center', 800, true); }]); };
    const mini = (px, py, r, f) => { S.mini(px, py, r, f); if (ph === 'day' || ph === 'night') for (const i of dirs) { const [x, y] = gate(i); f(x, y, RED); } };
    const mmss = () => { const s = Math.max(0, Math.ceil(left / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const clockTx = () => [`${{ day: '天黑', night: '天亮', last: '起飞', lost: '快跑' }[ph]} ${mmss()}`, ph !== 'day' || left < 30000 ? '#ffb454' : '#fff'];
    const hud = (L, { cx: mx0, top }) => { let mx = mx0; const { u } = st; const on = S.on; S.drawMats(on ? st.TL : st.TL + 112 * u, top, on); const y = on ? top + 11 * u : top + 42 * u; const s = 13 * u; const alive = foes.filter((z) => z.siege && !z.dead).length; const t = on ? `${clockTx()[0]}　怪从${dirs.map((i) => DIRS[i][0]).join('、')}边来` : ph === 'day' ? `第 ${n + 1} 夜前　今晚怪从${where()}来` : ph === 'night' ? `第 ${n + 1} 夜　还有 ${alive + pulses.reduce((a, p) => a + p.k + (p.boss ? 1 : 0), 0)} 只` : ph === 'last' ? '守住了，坐热气球回家' : '快去热气球'; const a = st.wide(t, s, 800) + 26 * u; if (on) mx = Math.max(mx, st.TL + 182 * u + a / 2); ctx.fillStyle = 'rgba(6,14,14,.66)'; ctx.fillRect(mx - a / 2, y - 11 * u, a, 22 * u); tx(t, mx, y + 0.5, s, ph === 'night' || ph === 'lost' ? '#ffcf8f' : '#fff', 'center', 800);
      if (ph === 'night') { const bw = 200 * u; const by = y + 14 * u; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(mx - bw / 2 - 2, by, bw + 4, 11 * u); const p = S.tree.hp / S.tree.max; ctx.fillStyle = p < 0.35 ? RED : '#8fe36a'; ctx.fillRect(mx - bw / 2, by + 2, bw * p, 11 * u - 4); st.fit(S.tree.img || '/sprites/raid/camp_tree.webp', mx - bw / 2 - 25 * u, by - 6 * u, 22 * u, 22 * u); if (T() - S.tree.hurtAt < 900 && Math.floor(T() / 150) % 2) tx('小树苗挨打了！', mx, by + 21 * u, 13 * u, RED, 'center', 900, true); } };
    const sky = (w, h) => { if (dim < 0.02) return; ctx.fillStyle = `rgba(10,16,62,${0.5 * dim})`; ctx.fillRect(0, 0, w, h); };
    const box = (b) => { if (!['wood', 'tool', 'safe', 'air', 'short', 'word'].includes(b.kind)) return; const k = b.kind === 'wood' || b.kind === 'word' ? 1 : 2; S.give([2 * k, 1 + k, b.kind === 'wood' ? (Math.random() < 0.4 ? 1 : 0) : k]); };
    const kill = (z) => { if (!z.siege || Math.random() > 0.3) return; S.drop(z.x, z.y, Math.random() < 0.5 ? 0 : Math.random() < 0.75 ? 1 : 2); };
    return { S, box, kill, step, near, ground, sort, mini, hud, sky, clockTx, above: S.above, foe: S.foe, slow: S.slowOf, shotHit: S.shotHit, mineHit: S.mineHit, down: S.tap, move: S.move, up: S.lift, key: S.keyTap, get building() { return S.on; }, get look() { return S.on ? S.look() : null; }, bar: S.drawBar, button: S.drawBtn, calm: () => ph === 'day' && left > 40000, spots: (z) => z.siege && hyp(z.x - cx, z.y - cy) < 430, get ph() { return ph; }, get left() { return left; }, set left(v) { left = v; }, get n() { return n; }, get dirs() { return dirs; }, bench, dusk, get home() { return home; },
      end: () => ({ camp: { m: map.key, n, b: S.save(), r: S.have.map((x) => Math.min(80, x)) }, nights: won }) };
  },
});
