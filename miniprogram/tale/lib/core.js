// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 木剑传说的核心（12-26）：走路、说话、拿东西、开打、存档，全是计算，不碰画面。画面在 view.js；scripts/test-tale.mjs 用它自动通关
import { mapOf, portOf, D4 } from './maps.js';
import { MAPS, nowOf, CH } from './story.js';
import { CAST, GEAR, THING, CHARM, iconOf } from './base.js';
import { MEET, meetOf, deal } from './meet.js';
import * as F from './fight.js';
const { abs, hypot, min, max, floor } = Math;
export const fresh = () => ({ v: 1, map: 'wang', x: 17, y: 25, f: {}, bag: { 绿草药: 2, 小石子: 4 }, eq: { me: ['木剑', ''], yu: ['', ''], zhe: ['', ''] }, team: ['me', 'pet'], know: {}, xp: 0, zhu: 0, gone: {}, seen: [], sec: [], been: ['wang'], ch: 0, t: 0, trip: 0, meet: {}, win: 0 });
export const levelOf = (s) => min(13, 1 + floor(s.xp / 9));
// ui：画面要接的几件事 { show(对话 / 选择 / 机关 …) } 都放在 g.mode、g.say 里，view.js 每帧来读
export function makeGame(save, { pet = { name: '豆豆', img: 'plants/pea', k: 'atk' }, onSave, onSun, easy = false, rnd = Math.random } = {}) {
  const s = { ...fresh(), ...(save || {}) }; const g = { s, f: s.f, pet, mode: 'map', say: null, menu: null, puz: null, B: null, card: null, toast: [], ev: [], over: null, sound: null };
  let M = mapOf(s.map); const me = g.me = { x: s.x, y: s.y, px: s.x, py: s.y, dir: 'down', path: [], walk: 0 }; let goal = null; let queue = []; g.foes = [];
  const beep = (k) => { g.ev.push(k); }; g.note = (t, img) => { g.toast.push({ t, img, ms: 0 }); if (g.toast.length > 4) g.toast.shift(); };
  g.has = (k) => (GEAR[k] ? (g.s.own || []).includes(k) : s.bag[k] || 0); g.set = (k) => { s.f[k] = 1; }; g.once = (k) => (s.f[k] ? false : (s.f[k] = 1, true));
  Object.defineProperty(g, 'map', { get: () => M }); Object.defineProperty(g, 'level', { get: () => levelOf(s) }); Object.defineProperty(g, 'now', { get: () => nowOf(g) });
  g.save = () => { if (g.mode === 'map') { s.x = me.x; s.y = me.y; } onSave?.(s); };
  // ---------- 东西 ----------
  s.own ||= ['木剑']; const OLDN = { 竹剑: '竹叶剑穗', 风铃剑: '风铃剑穗', 春雷剑: '惊雷剑穗' }; s.own = [...new Set(s.own.map((k) => OLDN[k] || k))]; s.eq.me = s.eq.me.map((k) => OLDN[k] || k); // 12-26 改剧本：剑只有一把，捡到的是剑穗；老存档换名字
  g.give = (k, n = 1) => {
    if (k === '年轮果') { s.zhu++; g.note('吃了年轮果，大家血都多了 3 点', 'icons/seed_sunflower'); beep('levelup'); return; }
    if (GEAR[k]) { if (!s.own.includes(k)) s.own.push(k); const [who, slot, atk, hp] = GEAR[k]; const i = slot === 'w' ? 0 : 1; const old = GEAR[s.eq[who][i]]; if (hp > -10 && (!old || atk * 60 + hp > old[2] * 60 + old[3])) s.eq[who][i] = k; g.note(`拿到「${k}」`, iconOf(k)); beep('get'); return; }
    s.bag[k] = (s.bag[k] || 0) + n; g.note(`${k}${n > 1 ? ` ×${n}` : ''}`, iconOf(k)); beep(CHARM[k] ? 'levelup' : 'get');
  };
  g.take = (k, n = 1) => { s.bag[k] = max(0, (s.bag[k] || 0) - n); if (!s.bag[k]) delete s.bag[k]; };
  g.wear = (k) => { const [who, slot] = GEAR[k]; s.eq[who][slot === 'w' ? 0 : 1] = k; };
  g.nameOf = (id) => (id === 'pet' ? pet.name : { me: '我', yu: '谷雨', zhe: '惊蛰' }[id]);
  g.imgOf = (id) => (id === 'pet' ? pet.img : id === 'yu' ? CAST['谷雨'][1] : id === 'zhe' ? CAST['惊蛰'][1] : null);
  // ---------- 一段剧情一步一步走 ----------
  g.run = (steps) => { if (typeof steps === 'function') steps = steps(g); if (steps) queue = [...(Array.isArray(steps) ? steps : [steps]), ...queue]; next(); };
  function next() {
    for (;;) {
      if (!queue.length) { if (!g.over) { g.mode = 'map'; g.say = g.menu = g.puz = null; } g.save(); return; } const q = queue.shift(); if (!q) continue;
      if (typeof q === 'string') { const i = q.indexOf(':'); const who = i > 0 && i < 6 ? q.slice(0, i) : ''; g.say = { who, t: q.slice(who ? i + 1 : 0).replace(/(^|[^小])宠/g, `$1${pet.name}`), ms: 0 }; g.mode = 'talk'; return; }
      if (typeof q === 'function') { const r = q(g); if (r) queue = [...(Array.isArray(r) ? r : [r]), ...queue]; continue; }
      if (q.set) { g.set(q.set); continue; } if (q.get) { g.give(...q.get); continue; } if (q.lose) { g.take(...q.lose); continue; } if (q.know) { s.know[q.know] = 1; const v = Object.values(F.MOVES).find((x) => x.need === q.know); if (v) g.note(`学会「${v.name}」`, 'ui/st_crit_v2'); beep('levelup'); continue; }
      if (q.join) { if (!s.team.includes(q.join)) s.team.splice(s.team.length - 1, 0, q.join); g.note(`${g.nameOf(q.join)}跟我们一起走了`, g.imgOf(q.join)); beep('levelup'); continue; } if (q.leave) { s.team = s.team.filter((x) => x !== q.leave); continue; }
      if (q.secret) { if (!s.sec.includes(q.secret)) { s.sec.push(q.secret); g.note(`发现秘密 ${s.sec.length} 处`, 'icons/ui_star_gold'); beep('levelup'); } continue; }
      if (q.ch) { s.ch = max(s.ch, q.ch); g.card = { ch: q.ch, ms: 0 }; g.mode = 'card'; beep('win'); g.card.sun = onSun?.(`ch${q.ch - 1}`, `木剑传说：走完「${CH[q.ch - 1]}」`) || 0; return; }
      if (q.end) { s.f.end = 1; g.card = { ch: 0, ms: 0 }; g.mode = 'card'; beep('win'); g.card.sun = onSun?.(`ch${CH.length - 1}`, '木剑传说：全部走完') || 0; return; }
      if (q.go) { travel(q.go[0], q.go[1]); continue; } if (q.to) { place(...q.to); continue; }
      if (q.ask) { g.menu = { t: q.ask, opts: q.opts }; g.mode = 'ask'; return; } if (q.shop) { g.menu = { shop: q.shop, who: q.who }; g.mode = 'shop'; return; }
      if (q.pick) { g.puz = { ...q.pick, kind: 'pick', then: q.then, bad: '' }; g.mode = 'puz'; return; }
      if (q.order) { const o = q.order; g.puz = { ...o, ans: [...o.ans], kind: 'order', got: [], then: q.then, bad: '' }; g.mode = 'puz'; return; }
      if (q.fight) { fight(q.fight, { fl: q.fl, then: q.then, lose: q.lose }); return; }
    }
  }
  g.next = () => { if (g.mode === 'talk' || g.mode === 'card') { g.card = null; next(); } };
  g.choose = (i) => { if (g.mode !== 'ask') return; const [, st] = g.menu.opts[i]; g.menu = null; const r = typeof st === 'function' ? st(g) : st; queue = [...(r || []), ...queue]; next(); };
  g.buy = (i) => { const [a, n, b, m] = g.menu.shop[i]; if (g.has(a) < n) return false; g.take(a, n); g.give(b, m); return true; };
  g.shut = () => { if (['ask', 'shop', 'puz'].includes(g.mode)) { if (g.mode === 'ask' || g.mode === 'puz') queue = []; g.menu = g.puz = null; next(); } };
  g.answer = (i) => { const p = g.puz; if (!p) return false; if (p.kind === 'pick') { if (i !== p.ans) { p.bad = p.why?.[i] || '再想想'; beep('wrong'); return false; } } else { if (p.got.includes(i)) return false; if (p.pool[i] !== p.ans[p.got.length]) { p.got = []; p.bad = p.hint; beep('wrong'); return false; } p.got.push(i); p.bad = ''; if (p.got.length < p.ans.length) { beep('tap'); return true; } } beep('levelup'); g.puz = null; queue = [...(p.then || []), ...queue]; next(); return true; };
  // ---------- 地图 ----------
  const shown = g.shown = (o) => !(o.gone?.(g) || o.hide?.(g));
  g.openGate = (o) => !!(o.t === 'gate' ? s.f[o.need] : !o.need || s.f[o.need]);
  g.block = (x, y) => { if (M.wall(x, y)) return true; const o = M.solid.get(y * M.w + x); return !!o && shown(o) && !(o.t === 'gate' && g.openGate(o)); };
  function enter() { // 进一张图：摆怪、发奇遇
    if (!s.been.includes(s.map)) s.been.push(s.map); g.foes = M.obj.filter((o) => o.t === 'foe' && !s.gone[`${s.map}:${o.id}`]).map((o) => ({ ...o, hx: o.x, hy: o.y, px: o.x, py: o.y, w: 0, path: [], calm: 0 }));
    s.meet[s.map] ||= deal(s.map, M.d.th, s.seen, M.spots.length, rnd);
  }
  function place(id, x, y) { s.map = id; M = mapOf(id); if (M.wall(x, y) || M.solid.has(y * M.w + x)) { const q = M.near({ x, y }).find(([a, b]) => !M.wall(a, b) && !M.solid.has(b * M.w + a)); if (q) [x, y] = q; } me.x = me.px = x; me.y = me.py = y; me.path = []; goal = null; enter(); g.moved = 0; }
  function travel(id, port) { const [x, y] = portOf(id, port); place(id, x, y); beep('door'); g.arrive = { ms: 0, name: M.d.name }; }
  g.fly = (id) => { if (!g.has('蒲公英') || !s.been.includes(id) || g.mode === 'talk') return false; place(id, ...MAPS[id].at); g.mode = 'map'; beep('levelup'); g.arrive = { ms: 0, name: M.d.name }; g.save(); return true; };
  // 走到 (x, y)；去不了就走到旁边最近的地方
  g.find = (x, y, from = [me.x, me.y]) => {
    const key = (a, b) => b * M.w + a; const q = [from]; const prev = new Map([[key(...from), null]]); let best = from; let bd = 1e9;
    for (let i = 0; i < q.length; i++) { const [a, b] = q[i]; const d = abs(a - x) + abs(b - y) + (a === x && b > y ? -0.2 : 0); if (d < bd) { bd = d; best = q[i]; } if (!d) break; for (const [i2, j2] of D4) { const X = a + i2; const Y = b + j2; if (prev.has(key(X, Y)) || g.block(X, Y)) continue; const o = M.obj.find((e) => e.t === 'exit' && e.x === X && e.y === Y); if (o && !(X === x && Y === y)) continue; prev.set(key(X, Y), [a, b]); q.push([X, Y]); } }
    const p = []; for (let c = best; c && !(c[0] === from[0] && c[1] === from[1]); c = prev.get(key(...c))) p.unshift(c); return p;
  };
  g.objAt = (x, y) => M.obj.find((o) => o.t !== 'foe' && shown(o) && x >= o.x && x < o.x + o.bw && y >= o.y && y < o.y + o.bh);
  g.meetAt = (x, y) => { const i = M.spots.findIndex((q) => q.x === x && q.y === y); const k = s.meet[s.map]?.[i]; return k ? { i, k } : null; };
  // 点屏幕：点到东西就走过去跟它打交道
  g.goTo = (x, y) => { if (g.mode !== 'map') return; const o = g.objAt(x, y); let t = [x, y]; if (o && o.t !== 'exit' && !(o.t === 'gate' && g.openGate(o))) { let b = null; for (const [a, c] of M.near(o)) { if (g.block(a, c)) continue; const p = a === me.x && c === me.y ? [] : g.find(a, c); const end = p.length ? p[p.length - 1] : [me.x, me.y]; if (end[0] === a && end[1] === c && (!b || p.length < b.p.length)) b = { p, t: [a, c] }; } if (b) { goal = { o }; me.path = b.p; if (!b.p.length) reach(); return; } t = [o.x, o.y + o.bh]; } goal = { o, x, y }; me.path = g.find(...t); if (!me.path.length) reach(); };
  const face = (o) => { const cx = o.x + (o.bw || 1) / 2 - 0.5; const cy = o.y + (o.bh || 1) / 2 - 0.5; const dx = cx - me.x; const dy = cy - me.y; me.dir = abs(dx) > abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };
  function reach() { const q = goal; goal = null; if (!q?.o) return; const o = q.o; if (o.t === 'exit') { if (me.x === o.x && me.y === o.y) useExit(o); return; } if (!M.near(o).some(([a, b]) => a === me.x && b === me.y)) return; g.touch(o); }
  function useExit(o) { if (g.openGate(o)) { travel(...o.to); if (!queue.length) g.save(); return; } const [a, b] = portOf(s.map, o.id); me.x = me.px = a; me.y = me.py = b; me.path = []; g.run([o.no || '现在还过不去。']); }
  g.touch = (o) => { face(o); if (o.t === 'chest') { const id = `${s.map}:${o.id}`; if (s.gone[id]) { g.run(['空的，已经拿过了。']); return; } s.gone[id] = 1; g.give(o.get[0], o.get[1] || 1); beep('chest'); g.save(); return; } beep('tap'); g.run(typeof o.act === 'function' ? o.act(g) : o.act); };
  const meet = (h) => { const m = meetOf(h.k); delete s.meet[s.map][h.i]; const first = !s.seen.includes(h.k); if (first) s.seen.push(h.k); beep('meet'); g.run([...(first ? [(q) => { q.note(`奇遇：${m.name}`, m.img || CAST[m.who][1]); }] : []), ...m.run(g)]); };
  g.isOpen = (o) => !!s.gone[`${s.map}:${o.id}`];
  g.step = (dt) => {
    s.t += dt / 1000; for (const n of g.toast) n.ms += dt; g.toast = g.toast.filter((n) => n.ms < 2200); if (g.say) g.say.ms += dt; if (g.card) g.card.ms += dt; if (g.arrive) { g.arrive.ms += dt; if (g.arrive.ms > 1800) g.arrive = null; }
    if (g.mode === 'fight') { fightStep(dt); return; } if (g.mode !== 'map') return;
    let go = (dt / 1000) * (g.has('顺风鞋') ? 8 : g.has('草鞋') ? 6.6 : 5.6);
    while (go > 0 && me.path.length) {
      const [x, y] = me.path[0]; if (g.block(x, y)) { me.path = []; goal = null; break; } const dx = x - me.px; const dy = y - me.py; const d = abs(dx) + abs(dy); if (d) me.dir = dx > 0.01 ? 'right' : dx < -0.01 ? 'left' : dy < 0 ? 'up' : 'down'; const m = min(go, d); me.px += Math.sign(dx) * min(m, abs(dx)); me.py += Math.sign(dy) * min(m, abs(dy)); me.walk += m; go -= m || 0.001;
      if (d <= m + 1e-6) { me.x = me.px = x; me.y = me.py = y; me.path.shift(); const h = g.meetAt(x, y); if (h) { me.path = []; goal = null; meet(h); return; } if (!me.path.length) { reach(); if (g.mode !== 'map') return; } }
    }
    foesMove(dt);
  };
  function foesMove(dt) {
    for (const e of g.foes) {
      if (e.calm > 0) { e.calm -= dt; continue; } const near = hypot(e.px - me.px, e.py - me.py); e.w += dt;
      if (near < 0.85) { g.touchFoe(e); return; }
      // 平时在家附近晃；看见人（3 格内）慢慢凑过来，追不远。走开就能绕过去
      const see = near < 3.4 && hypot(e.hx - me.px, e.hy - me.py) < 5; const sp = (dt / 1000) * (see ? 2.3 : 0.9);
      if (see || e.r) { const [tx, ty] = see ? [me.px, me.py] : [e.hx + Math.sin(e.w / 1500 + e.hy) * e.r, e.hy + Math.cos(e.w / 2100 + e.hx) * e.r * 0.5]; const dx = tx - e.px; const dy = ty - e.py; const d = hypot(dx, dy) || 1; const nx = e.px + (dx / d) * min(sp, d); const ny = e.py + (dy / d) * min(sp, d); const free = (a, b) => !g.block(Math.round(a), Math.round(b)); if (free(nx, e.py)) e.px = nx; if (free(e.px, ny)) e.py = ny; if (abs(dx) > 0.15) e.flip = dx > 0; /* 正上正下追的时候别来回翻脸 */ }
    }
  }
  g.touchFoe = (e) => { me.path = []; goal = null; fight(e.foes, { foe: e, then: [] }); };
  // ---------- 战斗 ----------
  function fight(foes, o = {}) {
    const team = s.team.map((id) => ({ id, k: id === 'pet' ? pet.k : id, name: g.nameOf(id), img: g.imgOf(id) })); const gear = {}; const plus = s.zhu * 3 + (g.has('暖手炉') ? 14 : 0) + (g.has('红头绳') ? 3 : 0);
    for (const id of s.team) { let atk = 0; let hp = plus; for (const k of s.eq[id] || []) if (GEAR[k]) { atk += GEAR[k][2]; hp += GEAR[k][3]; } gear[id] = { atk, hp }; }
    const st = F.start({ team, L: g.level, FL: o.fl || M.d.lv, foes, know: s.know, gear, rnd, pass: { ease: (easy ? 0.78 : 1) * (1 - 0.08 * min(3, s.lose?.[foes.join()] || 0)), fog: !!g.has('看雾镜'), charm: !!g.has('清醒铃'), psn: !!g.has('萤火灯') } });
    g.B = { s: st, o: { ...o, foes }, aim: 0, cur: null, q: [], wait: 500, after: 0, foeNext: 0, item: false, boss: foes.some((k) => F.FOES[k].boss), show: {}, used: {} }; for (const m of st.mates) m.show = m.hp; for (const f of st.foes) f.show = f.hp; g.mode = 'fight'; beep(g.B.boss ? 'boss' : 'fight'); pickMate();
  }
  g.fight = fight;
  const pickMate = () => { const B = g.B; if (!F.canAct(B.s, B.cur)) B.cur = B.s.mates.find((m) => F.canAct(B.s, m.id))?.id || null; if (!(B.s.foes[B.aim]?.hp > 0)) B.aim = F.live(B.s.foes)[0]?.id ?? 0; if (!B.cur && !B.s.over) { B.wait = 400; B.foeNext = 1; } };
  const busy = () => !g.B || g.B.q.length > 0 || g.B.foeNext || g.B.after || !!g.B.s.over; g.busy = busy;
  const play = (ev) => { if (!ev) return false; g.B.q.push(...ev); g.B.after = 1; g.B.wait = 0; g.B.item = false; return true; };
  g.move = (k) => !busy() && play(F.act(g.B.s, g.B.cur, k, g.B.aim)); g.team = () => !busy() && play(F.together(g.B.s));
  g.use = (k, who) => { if (busy() || !s.bag[k]) return false; const ok = play(F.useItem(g.B.s, g.B.cur, k, { foe: g.B.aim, who })); if (ok) { g.take(k); g.B.used[k] = (g.B.used[k] || 0) + 1; } return ok; };
  g.pickMate = (id) => { if (!busy() && F.canAct(g.B.s, id)) g.B.cur = id; }; g.aimAt = (i) => { if (g.B.s.foes[i]?.hp > 0) g.B.aim = i; };
  const HOLD = { act: 260, item: 320, team: 620, hurt: 170, break: 700, wake: 380, guard: 380, weak: 220, qi: 220, heal: 110, steal: 420, rise: 300, foe: 300, ouch: 260, psn: 160, free: 260, mend: 320, call: 420, dizzy: 320, up: 200 };
  function fightStep(dt) {
    const B = g.B; B.wait -= dt; if (B.wait > 0) return;
    if (B.q.length) {
      const e = B.q.shift(); B.wait = e.e === 'foe' && e.act === 'charge' ? 620 : HOLD[e.e] ?? 200; const f = B.s.foes[e.foe]; const m = e.who && F.mateOf(B.s, e.who);
      if (e.e === 'hurt') f.show = max(0, f.show - e.n); else if (e.e === 'mend') f.show = min(f.max, f.show + e.n); else if (e.e === 'ouch') m.show = max(0, m.show - e.n); else if (e.e === 'heal') m.show = min(m.max, m.show + e.n); else if (e.e === 'rise') m.show = 1; else if (e.e === 'call') B.s.foes[e.foe].show = B.s.foes[e.foe].hp;
      if (e.e === 'steal') { const k = ['蘑菇', '铜扣子', '松脂', '绿草药', '大松果'][floor(rnd() * 5)]; g.give(k, 1); } B.on = { ...e, id: (B.n = (B.n || 0) + 1) }; const lead = g.fx?.(e); if (lead > 0) B.wait = lead; return;
    }
    if (B.s.over) { if (!B.end) { B.end = 1; B.wait = 650; return; } endFight(); return; }
    if (B.after) { B.after = 0; for (const m of B.s.mates) m.show = m.hp; for (const f of B.s.foes) f.show = f.hp; pickMate(); return; } if (B.foeNext) { B.foeNext = 0; B.q.push(...F.foeTurn(B.s)); B.after = 1; }
  }
  function endFight() {
    const B = g.B; const { o } = B; if (B.s.over !== 'win') { const k = o.foes.join(); (s.lose ||= {})[k] = (s.lose[k] || 0) + 1; /* 输一次，它的力气就悄悄小一点，最多小两成多 */ g.mode = 'lose'; beep('lose'); return; } g.B = null; s.win++; if (s.lose) delete s.lose[o.foes.join()]; const was = g.level; const cap = max(1, s.ch, M.d.lv) + 1; const gain = B.boss ? 7 : 1 + o.foes.length; if (was < cap || (s.xp + gain) / 9 < cap) s.xp = min(s.xp + gain, cap * 9 - 1);
    if (g.level > was) { g.note(`大家升到 ${g.level} 级`, 'ui/up_power_v2'); beep('levelup'); } else beep('win');
    if (o.foe) { s.gone[`${s.map}:${o.foe.id}`] = 1; g.foes = g.foes.filter((e) => e !== o.foe); for (const n of o.foes) { void n; const k = ['蘑菇', '铜扣子', '松脂', '铜扣子', '蘑菇'][floor(rnd() * 5)]; g.give(k, 1); } } g.mode = 'map'; g.run(o.then || []);
  }
  g.retry = () => { const { o } = g.B; for (const [k, n] of Object.entries(g.B.used)) s.bag[k] = (s.bag[k] || 0) + n; fight(o.foes, o); };
  g.back = () => { const { o } = g.B; for (const [k, n] of Object.entries(g.B.used)) s.bag[k] = (s.bag[k] || 0) + n; if (o.foe) { o.foe.calm = 2600; o.foe.px = o.foe.hx; o.foe.py = o.foe.hy; } g.B = null; queue = []; g.mode = 'map'; g.save(); }; // 撤：什么都不少，那只怪愣一会儿
  g.newTrip = () => { s.trip++; s.meet = {}; enter(); }; enter();
  g.MEET = MEET; g.THING = THING; return g;
}
