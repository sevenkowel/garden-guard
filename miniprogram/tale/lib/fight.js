// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 木剑传说（12-26，方案 docs/design/2026-12-26-寻春记方案.md）的战斗规则：纯计算，不碰画面。node scripts/test-tale.mjs 用它试难度
// 一回合：伙伴各动一次（点一个动一个）→ 怪动。怪要干什么，回合开始就亮在头顶，孩子想好再出招
//   劲头：每回合 +1，出招要花；默契：每动一次 +1，满了大家一起上；攒大招的怪，这一回合打够了就断，断了翻肚皮挨双倍
export const QI = 6; export const BOND = 8;
export const pow = (L) => 1 + 0.15 * (L - 1); // 我方每级涨多少；怪跟着地方涨，跟的是同一条线
const up = (n, p) => Math.max(1, Math.round(n * p));
// 招式：cost 劲头；n 打多少；x 打几下；all 打全部；heal 每人回多少；qi 加劲头；guard 替大家挡；weak 这只怪这回合伤害减半；seal 打断大招时顶两份；steal 顺一件东西；need 剧情里学会才有
export const MOVES = {
  sword: { name: '挥剑', cost: 0, n: 8 }, fly: { name: '三连斩', cost: 2, n: 6, x: 3 }, charm: { name: '贴叶子', cost: 1, n: 7, seal: 1, need: 'k_charm' }, wave: { name: '大风斩', cost: 3, n: 13, all: 1, need: 'k_wave' },
  petal: { name: '小雨点', cost: 0, n: 5, qi: 1 }, spring: { name: '细雨', cost: 2, heal: 9 }, fix: { name: '润万物', cost: 3, heal: 13, revive: 1, need: 'k_fix' }, twin: { name: '大雨点', cost: 2, n: 9, x: 2, need: 'k_twin' },
  knife: { name: '小闪电', cost: 0, n: 7 }, smoke: { name: '打哈欠', cost: 1, n: 3, weak: 1 }, steal: { name: '翻翻口袋', cost: 1, n: 5, steal: 1, need: 'k_steal' }, bugs: { name: '一声惊雷', cost: 3, n: 11, all: 1, need: 'k_bugs' },
  shot: { name: '豆子', cost: 0, n: 7 }, multi: { name: '连珠豆', cost: 2, n: 5, x: 3 },
  roll: { name: '滚一下', cost: 0, n: 5 }, guard: { name: '挡前面', cost: 1, guard: 1 },
  dew: { name: '攒露水', cost: 0, qi: 2 }, warm: { name: '暖光', cost: 2, heal: 7 },
  bub: { name: '泡泡', cost: 0, n: 4 }, daze: { name: '转晕它', cost: 1, n: 4, weak: 1 },
};
export function tipOf(k, p = 1) {
  const v = MOVES[k]; const l = []; if (v.n) l.push(`${v.all ? '全部' : '打'} ${up(v.n, p)}${v.x ? ` × ${v.x}` : ''}`); if (v.heal) l.push(`每人回 ${up(v.heal, p)}`); if (v.revive) l.push('倒下的站起来'); if (v.qi) l.push(`劲头 +${v.qi}`);
  if (v.guard) l.push('替大家挨打，只疼一半'); if (v.weak) l.push('它这回合力气减半'); if (v.seal) l.push('断大招顶两份'); if (v.steal) l.push('顺一件东西'); return l.join('，');
}
// 图标卡上的短字：num 伤害（白）、heal 回血（绿）、tag 最多三个字说特别的地方
export function tagOf(k, p = 1) {
  const v = MOVES[k]; return { num: v.n ? `${up(v.n, p)}${v.x ? `×${v.x}` : ''}` : '', heal: v.heal ? `+${up(v.heal, p)}` : '', qi: v.qi || 0, tag: v.all ? '打全部' : v.seal ? '断大招' : v.steal ? '顺东西' : v.weak ? '变没劲' : v.guard ? '护大家' : v.revive ? '扶起来' : v.heal ? '全回血' : '' };
}
// 伙伴。灵宠是孩子自己的植物，按本事分四种
export const MATES = {
  me: { name: '我', hp: 32, moves: ['sword', 'fly', 'charm', 'wave'] },
  yu: { name: '谷雨', hp: 26, moves: ['petal', 'spring', 'twin', 'fix'] },
  zhe: { name: '惊蛰', hp: 25, moves: ['knife', 'smoke', 'steal', 'bugs'] },
  atk: { name: '灵宠', hp: 26, moves: ['shot', 'multi'] }, tank: { name: '灵宠', hp: 40, moves: ['roll', 'guard'] }, heal: { name: '灵宠', hp: 25, moves: ['dew', 'warm'] }, trick: { name: '灵宠', hp: 26, moves: ['bub', 'daze'] },
};
// 能带进去用的东西：hurt 扔出去打多少（不跟等级涨，后面的更厉害）；all 全体；heal 回一个；qi；full 全队回满、倒下的站起来
export const USE = {
  小石子: { hurt: 14 }, 大松果: { hurt: 34 }, 月亮镖: { hurt: 62 }, 流星石: { hurt: 110 }, 樱桃雷: { hurt: 26, all: 1 },
  绿草药: { heal: 22 }, 烤红薯: { heal: 14 }, 大肉包: { heal: 45 }, 晨露: { qi: 4 }, 薄荷叶: { heal: 12, clean: 1 }, 百花蜜: { full: 1 },
};
// 怪：hp、每招伤害都是第 1 级的数，按地方的级数涨。plan 一招一招轮着来：
//   hit 打一个 / all 打全部 / charge 攒大招（n 是一回合打够多少就断）→ big 大招 / curl 缩起来减半 / poison 打一个还中毒 / fog 藏住下一招 / call 叫帮手 / mend 给自己回血 / charm 迷住一个，这回合动不了
const A = (hp, w, img, name, plan, o) => ({ hp, w, img, name, plan, ...o }); const D = 'dungeon/'; const Z = 'zombies/';
export const FOES = {
  rat: A(26, 78, `${D}mob_cellar_rat`, '偷萝卜鼠', [['hit', 5], ['hit', 6], ['curl']]),
  crow: A(22, 84, `${D}mob_cellar_crow`, '黑乌鸦', [['hit', 6], ['all', 3]]),
  squir: A(24, 80, `${D}mob_meadow_squirrel`, '捣蛋松鼠', [['hit', 5], ['mend', 5], ['hit', 8]]),
  stump: A(34, 80, `${D}mob_meadow_stump`, '树桩精', [['curl'], ['hit', 9], ['hit', 5]]),
  lamp1: A(30, 80, `${D}mob_moon_lantern`, '灯笼精', [['all', 3], ['hit', 6]]), owl: A(30, 86, `${D}mob_moon_owl`, '夜眼枭', [['fog'], ['hit', 8], ['all', 3]]), bat: A(24, 82, `${D}mob_mush_bat`, '洞蝙蝠', [['hit', 5], ['hit', 5], ['all', 3]]), moth: A(26, 84, `${D}mob_lava_moth`, '扑火蛾', [['all', 3], ['hit', 7]]),
  spore: A(26, 78, `${D}mob_mush_spore`, '瞌睡孢子', [['poison', 3], ['all', 3]]), snail: A(36, 86, `${D}mob_mush_snail`, '毒蜗牛', [['curl'], ['poison', 5], ['hit', 6]]), toad: A(38, 92, `${D}mob_mush_toad`, '毒蛤蟆', [['poison', 4], ['charge', 16], ['big', 14]]), pede: A(28, 96, `${Z}mon_centipede_a`, '大蜈蚣', [['poison', 5], ['hit', 6]]), hornet: A(22, 82, `${D}mob_orchard_hornet`, '马蜂', [['hit', 7], ['poison', 3]]), jar: A(34, 78, `${Z}mon_jar_a`, '咕嘟坛子', [['all', 3], ['poison', 4], ['mend', 6]]),
  hound: A(28, 92, `${D}mob_castle_hound`, '看家犬', [['hit', 7], ['hit', 7], ['curl']]), guard: A(36, 86, `${D}mob_castle_knight`, '铁皮守卫', [['hit', 7], ['curl'], ['hit', 8]]), drum: A(26, 80, `${D}mob_castle_drummer`, '乱敲的鼓手', [['call'], ['all', 3], ['hit', 5]]),
  jest: A(28, 80, `${D}mob_castle_jester`, '捣乱的小丑', [['hit', 6], ['fog'], ['hit', 9]]), stone: A(40, 84, `${Z}mon_stone_guard_a`, '石头守卫', [['curl'], ['charge', 15], ['big', 14]]), garg: A(36, 88, `${D}mob_castle_gargoyle`, '石像鬼', [['hit', 7], ['curl'], ['all', 4]]),
  scare: A(28, 80, `${D}mob_cellar_scarecrow`, '稻草人', [['hit', 6], ['charm']]), pumpk: A(32, 84, `${D}mob_cellar_pumpkin`, '南瓜头', [['all', 4], ['hit', 6]]), ghost: A(26, 78, `${Z}mon_pillow_ghost_a`, '飘飘鬼', [['charm'], ['all', 3], ['hit', 6]]), mummy: A(32, 76, `${Z}mon_mummy_a`, '布条人', [['hit', 7], ['mend', 7]]), lant: A(30, 74, `${Z}mon_lantern_a`, '提灯鬼', [['fog'], ['hit', 9], ['poison', 4]]),
  wolf: A(28, 92, `${D}mob_snow_husky`, '白毛狼', [['hit', 7], ['hit', 6], ['call']]), thorn: A(32, 88, `${Z}mon_thorn_knight_a`, '荆棘兵', [['hit', 7], ['curl'], ['poison', 4]]), croc: A(36, 104, `${Z}mon_croc_a`, '泥鳄', [['curl'], ['hit', 10]]), eel: A(26, 98, `${Z}mon_eel_a`, '海鳗', [['hit', 6], ['all', 4]]), crab: A(34, 88, `${Z}mon_crab_a`, '钳子蟹', [['curl'], ['hit', 8]]), jelly: A(26, 82, `${D}mob_mush_jelly`, '水母精', [['charm'], ['poison', 4]]), lob: A(32, 82, `${Z}mon_lobster_a`, '龙虾兵', [['hit', 7], ['charge', 14], ['big', 13]]),
  mant: A(30, 82, `${Z}mon_mantis_a`, '螳螂剑客', [['hit', 8], ['hit', 8], ['curl']]), golem: A(44, 90, `${D}mob_lava_golem`, '火山石人', [['curl'], ['charge', 18], ['big', 16]]), terra: A(34, 72, `${Z}mon_terracotta_a`, '陶俑兵', [['hit', 7], ['call'], ['hit', 7]]), scarab: A(30, 86, `${Z}mon_scarab_a`, '推球虫', [['hit', 9], ['curl']]), mage: A(28, 78, `${D}mob_castle_mage`, '念咒小妖', [['charm'], ['all', 4], ['mend', 8]]),
  // ---- 头目。boss：级数差再大也不会一下没了
  toadB: A(74, 150, 'tale/boss_toad', '报信蛤蟆', [['hit', 9], ['all', 4], ['charge', 18], ['big', 22], ['curl']], { boss: 1 }),
  strawB: A(108, 165, 'tale/boss_straw', '草帽队长', [['hit', 11], ['call'], ['charge', 22], ['big', 27], ['hit', 10]], { boss: 1, help: 'crow' }),
  snowB: A(134, 165, 'tale/boss_snow', '雪婆婆', [['all', 6], ['charm'], ['charge', 26], ['big', 30], ['mend', 12]], { boss: 1 }),
  capB: A(80, 140, 'tale/boss_cap', '大睡帽', [['charm'], ['hit', 9], ['all', 5], ['charm']], { boss: 1 }),
  catB: A(150, 170, 'tale/boss_cat', '鲶老大', [['fog'], ['hit', 12], ['all', 7], ['charge', 30], ['big', 34]], { boss: 1 }),
  wellB: A(124, 155, 'tale/boss_well', '井底王', [['call'], ['hit', 11], ['poison', 7], ['curl']], { boss: 1, help: 'mummy' }),
  cactB: A(170, 150, 'tale/boss_cact', '仙人掌将军', [['poison', 9], ['hit', 12], ['curl'], ['charge', 32], ['big', 37]], { boss: 1 }),
  clockB: A(186, 165, 'tale/boss_clock', '敲钟铁人', [['curl'], ['hit', 13], ['hit', 13], ['charge', 34], ['big', 40], ['all', 8]], { boss: 1 }),
  gullB: A(128, 120, 'tale/boss_gull', '海鸥队长', [['hit', 12], ['call'], ['all', 8], ['fog']], { boss: 1, help: 'crab' }),
  octoB: A(198, 175, 'tale/boss_octo', '八只手邮差', [['all', 8], ['poison', 9], ['charge', 35], ['big', 42], ['hit', 13], ['mend', 15]], { boss: 1 }),
  fogB: A(196, 180, 'tale/boss_fog', '大雾', [['fog'], ['hit', 14], ['charm'], ['charge', 36], ['big', 43], ['all', 8]], { boss: 1 }),
  treeB: A(236, 170, 'tale/boss_tree', '记事树', [['hit', 15], ['all', 9], ['charge', 40], ['big', 48], ['call'], ['curl'], ['mend', 16]], { boss: 1, help: 'stump' }),
};
const live = (l) => l.filter((x) => x.hp > 0); export { live };
// team：[{ k 本事, id 谁, name, img, hp? }]；L 我方级数；FL 怪的级数；add：{ atk, hp } 每人装备加多少（按人）；know：学会的本事；rnd 随机
export function start({ team, L = 1, foes, FL = 1, know = {}, gear = {}, qi = 3, rnd = Math.random, pass = {} }) {
  const p = pow(L); const s = { pass, round: 0, qi, bond: 0, over: '', rnd, FL, L, fog: 0,
    mates: team.map((m) => { const b = MATES[m.k]; const g = gear[m.id] || {}; const hp = up(b.hp, p) + (g.hp || 0); return { ...m, name: m.name || b.name, p: p * (1 + (g.atk || 0)), hp, max: hp, done: false, psn: 0, moves: b.moves.filter((v) => !MOVES[v].need || know[MOVES[v].need]) }; }),
    foes: foes.map((k, i) => makeFoe(k, i, FL)), n: team.length };
  begin(s); return s;
}
// 头目按我们几个人来：人多就更结实、更疼（自测里试出来的，改这四个数就能整体调难度）
const crowd = (n) => (n >= 4 ? 1.24 : n === 3 ? 1 : 0.72); const BH = 1.5; const BD = (n) => (n >= 4 ? 2.05 : n === 3 ? 1.68 : 1.38); const MD = 1.3;
function makeFoe(k, i, FL, n) { const f = FOES[k]; const hp = up(f.hp, pow(FL)); return { k, id: i, ...f, hp, max: hp, step: f.boss ? 0 : i, took: 0, curl: false, weak: false, fall: false, belly: false, ...(n || {}) }; }
function begin(s) {
  s.round++; if (s.round === 1) for (const f of s.foes) if (f.boss) { f.hp = f.max = Math.round(f.max * crowd(s.n) * BH); }
  s.guard = null; if (s.round > 1) s.qi = Math.min(QI, s.qi + 1); const ms = live(s.mates);
  for (const m of s.mates) m.done = m.hp <= 0;
  for (const f of live(s.foes)) {
    f.took = 0; f.curl = f.weak = false; f.belly = f.fall; f.fall = false; let [act, n = 0] = f.plan[f.step % f.plan.length]; if (act === 'call' && live(s.foes).length > 1) { act = 'hit'; n = 6; }
    f.hide = f.hideNext && !s.pass.fog; f.hideNext = false; f.act = act; f.n = up(n, act === 'charge' ? pow(s.L) * (s.n >= 4 ? 1.25 : s.n === 3 ? 1.05 : 0.8) : pow(s.FL) * (act === 'mend' ? (f.boss ? 1.6 : 1) : (f.boss ? BD(s.n) : MD) * (s.pass.ease || 1))); f.aim = ['hit', 'big', 'poison', 'charm'].includes(act) ? ms[(s.round + f.id) % ms.length].id : ''; if (act === 'curl') f.curl = true; if (f.belly) { f.act = 'belly'; f.aim = ''; f.hide = false; }
  }
  for (const f of live(s.foes)) if (f.act === 'charm' && !s.pass.charm) { const m = s.mates.find((x) => x.id === f.aim); if (m && live(s.mates).filter((x) => !x.held).length > 1) m.held = true; } // 亮着的时候就迷住了：打它或者抹清凉油能醒
}
function hurt(s, f, n, ev, seal = 0) {
  if (f.hp <= 0) return; if (f.curl) n = Math.ceil(n / 2); if (f.belly) n *= 2; f.hp = Math.max(0, f.hp - n); f.took += n * (seal ? 2 : 1); ev.push({ e: 'hurt', foe: f.id, n });
  if (f.act === 'charge' && !f.fall && f.took >= f.n && f.hp > 0) { f.fall = true; ev.push({ e: 'break', foe: f.id }); }
  if (f.act === 'charm') { const m = s.mates.find((x) => x.id === f.aim); if (m?.held) { m.held = false; ev.push({ e: 'free', who: m.id }); } }
  if (!f.hp) { ev.push({ e: 'wake', foe: f.id }); } if (!live(s.foes).length) s.over = 'win';
}
const mateOf = (s, id) => s.mates.find((m) => m.id === id); export { mateOf };
const target = (s, foe) => (s.foes[foe]?.hp > 0 ? s.foes[foe] : live(s.foes)[0]);
export const canAct = (s, id) => { const m = mateOf(s, id); return !!m && !m.done && !m.held && m.hp > 0 && !s.over; };
const fin = (s, m) => { m.done = true; s.bond = Math.min(BOND, s.bond + 1); };
const healOne = (m, n, ev) => { if (m.hp <= 0) return; const q = Math.min(n, m.max - m.hp); m.hp += q; ev.push({ e: 'heal', who: m.id, n: q }); };
export function act(s, id, mv, foe = 0) {
  const m = mateOf(s, id); const v = MOVES[mv]; if (!canAct(s, id) || !m.moves.includes(mv) || v.cost > s.qi) return null; const f = target(s, foe); const ev = [{ e: 'act', who: id, move: mv, foe: f?.id }]; s.qi -= v.cost; fin(s, m);
  if (v.guard) { s.guard = id; ev.push({ e: 'guard', who: id }); }
  if (v.weak && f) { f.weak = true; ev.push({ e: 'weak', foe: f.id }); }
  if (v.n) for (const t of v.all ? live(s.foes) : [f]) for (let i = 0; i < (v.x || 1); i++) hurt(s, t, up(v.n, m.p), ev, v.seal);
  if (v.qi) { s.qi = Math.min(QI, s.qi + v.qi); ev.push({ e: 'qi', who: id, n: v.qi }); }
  if (v.revive) for (const x of s.mates) if (x.hp <= 0) { x.hp = 1; x.done = true; x.psn = 0; ev.push({ e: 'rise', who: x.id }); }
  if (v.heal) for (const x of live(s.mates)) healOne(x, up(v.heal, m.p), ev);
  if (v.steal) ev.push({ e: 'steal', who: id });
  return ev;
}
// 用一件东西也算动了一次；who 给谁吃
export function useItem(s, id, item, { foe = 0, who = id } = {}) {
  const m = mateOf(s, id); const u = USE[item]; if (!u || !canAct(s, id)) return null; const ev = [{ e: 'item', who: id, item, foe: target(s, foe)?.id }]; fin(s, m);
  if (u.hurt) for (const t of u.all ? live(s.foes) : [target(s, foe)]) hurt(s, t, u.hurt, ev);
  if (u.heal) { const t = mateOf(s, who); if (t.hp > 0) healOne(t, up(u.heal, pow(s.L) ** 0.7), ev); } if (u.clean) for (const t of s.mates) { t.psn = 0; if (t.held) { t.held = false; ev.push({ e: 'free', who: t.id }); } }
  if (u.qi) { s.qi = Math.min(QI, s.qi + u.qi); ev.push({ e: 'qi', who: id, n: u.qi }); }
  if (u.full) for (const t of s.mates) { t.psn = 0; const q = t.max - t.hp; t.hp = t.max; ev.push({ e: 'heal', who: t.id, n: q }); }
  return ev;
}
export function together(s) { if (s.bond < BOND || s.over) return null; s.bond = 0; const n = up(6 * live(s.mates).length, pow(s.L)); const ev = [{ e: 'team' }]; for (const f of live(s.foes)) hurt(s, f, n, ev); return ev; }
export const idle = (s) => !s.mates.some((m) => canAct(s, m.id)); // 没人能动了：轮到怪
export function foeTurn(s) {
  const ev = []; const hit = (id, n, psn) => {
    let m = mateOf(s, id); const g = s.guard && mateOf(s, s.guard); const by = g?.hp > 0; if (by) { m = g; n = Math.ceil(n / 2); } if (!m || m.hp <= 0) m = live(s.mates)[0]; if (!m) return;
    m.hp = Math.max(0, m.hp - n); ev.push({ e: 'ouch', who: m.id, n, ...(by && { g: 1 }) }); if (psn && m.hp > 0) { m.psn = s.pass.psn ? 1 : 3; ev.push({ e: 'psn', who: m.id }); }
  };
  for (const f of live(s.foes)) {
    f.step++; if (f.fall) { ev.push({ e: 'dizzy', foe: f.id }); f.step++; continue; } if (f.act === 'belly') { ev.push({ e: 'up', foe: f.id }); f.step--; continue; } // 断了：跳过后面那一下大招
    ev.push({ e: 'foe', foe: f.id, act: f.act }); const n = f.weak ? Math.ceil(f.n / 2) : f.n;
    if (f.act === 'hit' || f.act === 'big') hit(f.aim, n); else if (f.act === 'poison') hit(f.aim, n, 1); else if (f.act === 'all') { const g = s.guard && mateOf(s, s.guard); if (g?.hp > 0) hit(g.id, n * 2); else for (const m of live(s.mates)) hit(m.id, n); }
    else if (f.act === 'fog') f.hideNext = true; else if (f.act === 'mend') { const q = Math.min(n, f.max - f.hp); f.hp += q; ev.push({ e: 'mend', foe: f.id, n: q }); }
    else if (f.act === 'call' && s.foes.length < 3) { const k = f.help || 'rat'; const x = makeFoe(k, s.foes.length, s.FL); x.hp = x.max = Math.round(x.max * 0.55); s.foes.push(x); ev.push({ e: 'call', foe: x.id }); }
    if (!live(s.mates).length) { s.over = 'lose'; return ev; }
  }
  for (const m of live(s.mates)) { m.held = false; if (m.psn > 0) { m.psn--; const n = Math.min(m.hp - 1, up(2, pow(s.FL))); if (n > 0) { m.hp -= n; ev.push({ e: 'ouch', who: m.id, n, p: 1 }); } } }
  begin(s); return ev;
}
