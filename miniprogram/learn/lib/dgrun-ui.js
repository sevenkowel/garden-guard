// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 动作地下城 / 爬塔的画面（12-23）：竖着拿，左手拇指按哪儿哪儿就是摇杆，右下角是闪避、大招、法术、药
// 规则都在 dgrun.js；这里只管画、声音、手指。整趟（几层、几间房、三选一、石碑、商人）都在这一张画布里，中间不弹网页弹框
import { DgRun, TOWER_RULES, SPIN_R } from './dgrun.js';
import { BLESS, BLESS_Q } from './dgbless.js';
import { makeStage } from './raid-ui.js';
import { cvKit, BT } from './cv-kit.js';
import { makeMobs, mobImgs } from './mob-rig.js';
import { makeOdMan, odImgs, planted } from './od-man.js';
import { BURST, CUT } from './od-map.js';
import { plainQ } from './raid-q.js';
import { NODES } from './skilltree.js';
import { arenaImg } from '../../web/dgcore.js';
import * as S from '../../web/store.js';
import { learnQuiz } from '../../web/study.js';
import { plantImage, plantImageB, poseB, FXF } from '../../web/art.js'; import { FX4 } from '../../web/redraw.js';
import { sfx, startBgm, bgmFor, stopMusic, shakeK, calmFx } from '../../web/sound.js';
import { capsule } from '../../web/platform.js';

const DG = '/sprites/dungeon/'; const FX = BT; const IC = (n) => `/sprites/icons/${n}.webp`;
const { min, max, sin, cos, abs, PI, round, hypot } = Math; const W = 400;
const INK = '#4a3018'; const SUB = '#74553a';
// 子弹图：rot 是图自己朝哪边（0 = 朝右），add = 黑底发光图
const SHOT = {
  arrow: { i: 'fx_gl_arrow', s: 62 }, pea: { i: 'fx_pea_shot', s: 26 }, water: { i: 'fx_gl_tracer', s: 56 }, magic: { i: 'fx_gl_tracer', s: 50 }, light: { i: 'fx_el_light_shot', s: 44 }, star: { i: 'fx_star_bolt', s: 30, spin: 1 },
  fire: { i: 'fx_el_fire_shot', s: 40 }, ice: { i: 'fx_el_ice_shot', s: 44 }, thunder: { i: 'fx_el_electric_shot', s: 44 }, poison: { i: 'fx_el_poison_shot', s: 36 }, electric: { i: 'fx_el_electric_shot', s: 44 },
};
const BUL = { fire: ['fx_el_fire_shot', 0, '#ff5a2a'], ice: ['fx_el_ice_shot', 0, '#39b8ff'], poison: ['fx_el_poison_shot', 0, '#b04bff'], dark: ['fx_hex_mark', null, '#c03bff'] };
const HITC = { fire: 'fx_el_fire_hit', ice: 'fx_el_ice_hit', thunder: 'fx_el_electric_hit', poison: 'fx_el_poison_hit', light: 'fx_el_light_hit' };
const FALL = { fire: 'fx_ult_meteor', ice: 'fx_icicle', poison: 'fx_poison_bottle', rock: 'fx_boulder', dark: 'fx_hex_mark' };
const LAND = { fire: 'fx_cannon_boom', ice: 'fx_el_ice_hit', poison: 'fx_el_poison_hit', rock: 'fx_earth_crack', dark: 'fx_impact' };
const POOL = { fire: 'fx_lava_puddle', poison: 'fx_psn_puddle', slime: 'fx_slime_puddle', rock: 'fx_earth_crack' };
const BLAST = { boom: 'fx_explosion', splash: 'fx_impact', fol: 'fx_impact', counter: 'fx_shockwave', melt: 'fx_el_ice_hit' };
const ULT_NAME = { smash: '重击', all: '彗星雨', sun: '太阳光', vine: '缠绕', frost: '冰封', thunder: '连锁闪电' }; const ULT_IC = { smash: 'icons/bskill_slam', all: 'icons/skill_star_v2', sun: 'icons/sskill_light', vine: 'icons/skill_corn', frost: 'icons/mskill_freeze', thunder: 'battle/fx_el_electric_hit' };
const DOOR = { fight: ['node_fight', '打怪'], elite: ['node_elite_v2', '精英', '必掉装备'], boss: ['node_boss_v2', 'Boss', '打倒就通关'], camp: ['node_camp_v2', '营火', '回四成血'], shop: ['node_shop_v2', '商人', '阳光买装备'], quiz: ['ui_gradcap', '知识石碑', '答题升祝福'], down: ['pop_levelup', '下一层'], up: ['pop_levelup', '往上爬'], exit: ['node_chest', '停下', '带走东西'] };
const REW = { gear: ['node_chest', '得装备'], stone: ['ui_enhance_stone', '强化石多'], bless: ['sskill_light', '祝福两次'] };
// 12-24 codex 重画的特效（scripts/ship-dgfx.py 切），一行 4 格：起手、爆发、散开、收尾。大招和技能各用哪张：
const ULT_FX = { smash: 'smash', all: 'comet', sun: 'sunbeam', vine: 'vine', frost: 'frost', thunder: 'thunder' }; const CAST_FX = { whirl: 'whirl', breaker: 'breaker', seedBomb: 'seedbomb', sunBeam: 'sunbeam', seedShield: 'seedshield', earthWall: 'earthwall' };
const RAR = ['#e8e0d0', '#6fd36a', '#4aa8ff', '#c26bff', '#ffb02e'];

export function openDgRun({ mode, theme, floor = 1, hero, followers, look, hv = '', ease = 1, best = 0, drops, newbie = false, shopGoods, itemImg, itemText, balance = 0, onEnd }) {
  const root = document.createElement('div'); root.className = 'arena rd-arena da-arena'; root.innerHTML = '<canvas class="rd-cv da-cv" data-touch="1"></canvas>'; document.body.append(root); document.body.dataset.exercising = '1'; document.body.style.overflow = 'hidden';
  const st = makeStage(root.querySelector('canvas'), { turn: false }); const { ctx, tx, rr } = st; const { pic, stand, shadow, pill, bar, fxf, fxAll } = cvKit(st); st.start();
  const k = () => st.w / W; const HH = () => st.h / k(); const top = (() => { const c = capsule(); return c ? c.bottom / ((st.w || 390) / W) + 8 : 12; })();
  const g = new DgRun({ mode, theme, floor, hero, followers, hv, h: HH() || 860, top, drops, ease, best });
  const zoom = g.width / W;
  // 主角（2027-01-01 重画）：od-man.js 一格一个整张画的姿势 + 叠在拳头里的武器
  const who = look === 'girl' ? 'girl' : 'boy'; const rig = makeOdMan(); const ghost = makeOdMan(); const MK = { ctx, img: (s) => st.img(s), ok: (s) => st.ok(st.img(s)) }; let ran = 0; let at = null; let atkN = 0; let lostT = 0; const manNeed = odImgs(who, hv); manNeed.forEach((s) => st.img(s));
  const cutKey = CUT[`cut_${who}_${hv || 'shovel'}`] ? `/sprites/od/cut_${who}_${hv || 'shovel'}.webp` : hv ? `${DG}hero/hero_${who}_${hv}_cutin.webp` : `${DG}hero_${who}_cutin.webp`; st.img(cutKey); st.img('/sprites/od/cut_burst.webp');
  const rigD = (m, x, y, face, o) => m.draw(MK, { look: who, wear: hv, weapon: /^set_/.test(hv) ? hv : g.weapon || hv, x, y, h: 78, face, now: T, ...o });
  // 现在该做哪个动作
  const doing = (p, dt) => {
    if (g.over === 'lose') { lostT += dt; return { act: 'down', t: lostT }; } if (p.dashT > 0) return { act: 'dash', t: 200 - p.dashT, key: p.dx > 0 ? 1 : 0 }; const legs = p.moving ? ran / 66 : null;
    if (p.spin > 0) return { act: 'spin', a: spinA }; if (pose.k === 'atk') return { act: 'atk', t: pose.t, n: atkN, fin: pose.fin && g.w.wave, aim: pose.a, legs: pose.fin && g.w.wave ? null : legs }; if (pose.k === 'skill') return { act: 'skill', t: pose.t, T: pose.T, legs }; if (pose.k === 'hurt') return { act: 'hurt', t: pose.t, legs }; if (pose.k === 'win' && !p.moving) return { act: 'cheer', t: pose.t };
    return p.moving ? (g.phase === 'fight' && p.aim ? { act: 'ready', t: T, legs } : { act: 'run', t: 0, p: ran / 66 }) : g.phase === 'fight' && p.aim ? { act: 'ready', t: T } : { act: 'idle', t: T };
  };
  if (g.slots.includes('whirl')) st.img(`${DG}fx/whirl_end.webp`); ['cast', 'seedshield', ULT_FX[g.H.skill] || 'smash', ...g.slots.map((n) => CAST_FX[n]).filter(Boolean)].forEach((n) => st.img(`${DG}fx/${n}.webp`)); // 这趟用得到的先下好
  // 画一行 4 格里的第 f 格：s 是整格多宽，中心在 (x, y)
  const sheet = (n, f, x, y, s, a = 1, up = 0) => { const i = st.img(`${DG}fx/${n}.webp`); if (!st.ok(i) || a <= 0) return false; const w = i.width / 4; const h = (s * i.height) / w; ctx.globalAlpha = a; ctx.drawImage(i, w * min(3, max(0, Math.floor(f))), 0, w, i.height, x - s / 2, y - h * (0.5 + up), s, h); ctx.globalAlpha = 1; return true; };
  // 放一段 4 格的特效：from～to 是哪几格；tl 是每格到第几毫秒为止（不写就平均分）；up：往上抬几成高（底边踩在地上的用 0.46）；low：画在人和怪脚下；drop / dx：从上面（斜着）落下来
  const show = (n, x, y, s, T, o = {}) => add({ sheet: n, x, y, s, T, s0: 1, s1: 1, ...o }); const ground = (e, s, T) => show('sunbeam', e.x, e.y, s, T, { up: 0.46 });
  const mobs = makeMobs({ ctx, img: (x) => st.img(x), ok: (x) => st.ok(x), hero: () => g.p, od: true }); let stopT = 0; let heavyT = -300;
  const pimg = g.fol.map((f) => plantImage(f.key, 120, S.skinOf(f.key))); const pimgB = g.fol.map((f) => plantImageB(f.key, S.skinOf(f.key))); const fx = []; const nums = []; const talk = { t: 0, x: '', sub: '' }; let shake = 0; let stop = 0; let pose = { k: 'idle', t: 0 }; let T = 0; let fade = 420; let white = 0; let cut = 0; let joy = null; let pause = false; let quiz = null; let shop = null; let endT = 0; let shut = false; let tipT = newbie ? 9000 : 0; let bossE = null; let bossLag = 0; let byeT = 0; let trail = []; let pickT = 0; let heroHurt = 0; const swing = {};
  const H = (x, y, w, h, fn) => { const q = k(); st.hit(x * q, y * q, w * q, h * q, fn); };
  // 打中怪的爆光（HITS）：怪在主角后面时记 back，还挨着主角身子的画在主角后面，不糊住脸
  const HITS = { impact: 1, dmg: 1, blast: 1, die: 1, cut: 1, counter: 1, fall: 1 }; let ev0 = '';
  const back = (x, y) => { let q = null; let d = 100; for (const e of g.foes) { const k = hypot(e.x - x, e.y - e.size * 0.35 - y); if (k < d) { d = k; q = e; } } return !q || q.y <= g.p.y; };
  const near = (o) => o.back && abs(o.x - g.p.x) < 24 + o.s * 0.45 && o.y > g.p.y - 90 - o.s * 0.45 && o.y < g.p.y + 10;
  const add = (o) => { if (fx.length < 90) fx.push({ t: 0, T: 320, s0: 0.6, s1: 1.2, rot: 0, back: HITS[ev0] && back(o.x, o.y), ...o }); }; const num = (o) => { if (nums.length > 40) nums.shift(); nums.push({ t: 0, vx: (Math.random() - 0.5) * 34, ...o }); };
  const say = (x, sub = '', ms = 1500) => { talk.x = x; talk.sub = sub; talk.t = ms; }; const sh = (n) => { shake = max(shake, n * shakeK()); };
  const bg = () => arenaImg(mode, g.theme.key, g.floor); let bgm = ''; const music = () => { const b = g.room.k === 'boss' ? 'boss' : bgmFor('dungeon', g.theme.key); if (b !== bgm) { bgm = b; try { startBgm(b); } catch { /* 没有这首就算了 */ } } };
  const close = (over) => { if (shut) return; shut = true; st.stop(); stopMusic(); root.remove(); delete document.body.dataset.exercising; document.body.style.overflow = ''; onEnd?.({ ...g.got, over, cleared: !!g.cleared }); };

  // 要先下好的（12-27）：这一间要出来的怪、一动手就看得见的特效；同一处别的怪、Boss 等露出来以后再下
  const both = (u) => mobImgs(u, poseB(u)); const soon = () => crowd.flatMap((e) => both(e.img));
  const crowd = [...g.waves.flat(), ...g.spawns.map((o) => o.e), ...g.foes]; const now = [HITC[g.w.el], crowd.some((e) => e.trait === 'drum') && 'fx_aura_ring_haste', crowd.some((e) => e.trait === 'healAura') && 'fx_aura_ring_heal', crowd.some((e) => e.kind === 'elite' || e.elite) && 'fx_elite_aura'].filter(Boolean); // 暴击、光圈、掉出来的光球和心看运气才出来，也要先下好；ai 落地时才算，排队的怪只有 trait
  st.fresh(mode === 'tower' ? 'tower' : 'dg', { need: [...new Set([...manNeed, ...soon(), ...pimg, ...pimgB, FX('ui_xp_orb'), FX('ui_heart'), ...fxAll(['fx_dust', 'fx_poof', 'fx_impact', 'fx_impact_crit', 'fx_slash', 'fx_slash_crit', 'fx_ko', 'fx_warn_ring', 'fx_sun_hit', ...now, ...new Set(Object.values(SHOT).map((s) => s.i))])])].filter((u) => typeof u === 'string') });
  st.later([...(g.theme.mobs || []), g.theme.boss].filter(Boolean).flatMap((m) => both(m[1])));

  // ---------- 规则那边发生了什么 → 特效和声音 ----------
  function events() {
    for (const e of g.ev) {
      const F = EV[e.ev]; ev0 = e.ev; if (F) F(e); ev0 = '';
    } g.ev.length = 0;
  }
  const EV = {
    room(e) { fade = 420; soon().forEach((u) => st.img(u)); joy = null; mobs.clear(); g.move(0, 0); music(); trail = []; if (mode === 'tower') { const r = TOWER_RULES[e.rule]; say(`第 ${g.floor} 层`, r ? `${r.name}：${r.sub}` : '', r ? 2300 : 1300); } else say({ fight: `第 ${g.floor} 层`, elite: '精英来了', boss: '', camp: '营火旁歇一会儿', shop: '商人', quiz: '知识石碑' }[g.room.k], g.room.k === 'fight' ? `第 ${g.rm + 1} 间` : ''); if (g.room.k === 'quiz') startQuiz(); if (g.room.k === 'shop') shop = { goods: shopGoods(g.L) }; },
    break(e) { num({ x: e.x, y: e.y - 70, n: '破甲 +25%', c: '#ffda54', s: 20 }); add({ i: 'fx_shield_hit', x: e.x, y: e.y - 36, s: 120, T: 380 }); },
    aim(e) { num({ x: min(g.width - 78, max(78, g.p.x)), y: g.p.y - 86, n: e.marks ? '落石加重，快躲！' : '快离开！', s: 19, c: '#ffe27b' }); },
    bossIn(e) { say(e.name, g.dg ? '躲开红圈，闪避反击' : 'Boss', 2200); sfx.boss(); sh(9); }, spawn(e) { if (e.mini) { add({ i: 'fx_poof', x: e.x, y: e.y - 12, s: 56, T: 300 }); return; } add({ i: 'fx_dust', x: e.x, y: e.y + 2, s: e.size * 1.15, T: 340, s0: 0.7, s1: 1.25 }); if (e.boss) { add({ i: 'fx_shockwave', x: e.x, y: e.y, s: 230, T: 420 }); sh(12); sfx.boom(); } }, // 从上面跳下来，落地起一圈灰
    spinHit(e) { add({ i: 'fx_sk_whirl_cut', x: e.x + (Math.random() - 0.5) * 14, y: e.y, s: 58, T: 200, rot: Math.random() * 6.28, s0: 0.75, s1: 1.15 }); sfx.hit(); sh(2); }, cut(e) { add({ i: 'fx_impact', x: e.x, y: e.y, s: 34, T: 180 }); }, spinEnd(e) { show('whirl_end', e.x, e.y - 14, SPIN_R * 3.1, 460, { from: 1, s0: 0.8, s1: 1.08 }); stop = max(stop, 60); sh(8); sfx.skill(''); },
    swing(e) {
      pose = { k: 'atk', t: 0, fin: e.fin, a: e.a }; atkN++;
      if (e.fin) { sfx.swing(); add({ i: 'fx_sun_hit', x: g.p.x, y: g.p.y + 2, s: 58, T: 150, low: 1 }); /* 攒劲的火花铺在脚底下，不高过膝盖，不盖脸 */ }
      else sfx.shoot();
    },
    counter(e) {
      num({ x: max(66, min(g.width - 66, e.x)), y: e.y - 86, n: '闪避反击！', s: 22, c: '#9effed' });
      add({ i: 'fx_shockwave', x: e.x, y: e.y, s: 148, T: 300 }); sfx.crit(); stop = max(stop, 65);
    },
    dash(e) { add({ i: 'fx_dust', x: e.x, y: e.y, s: 74, T: 380 }); sfx.swing(); }, dmg(e) { if (e.k !== 'dot') mobs.hurt(e.e); const big = e.fin || e.crit || e.k === 'ult';
      if (e.k === 'ult' && T - heavyT > 160) {
        heavyT = T; sh(4); stop = max(stop, 38);
        if (!calmFx()) add({ i: 'fx_el_light_hit', s: 135, add: 1, x: e.x, y: e.y, rot: -PI / 2, T: 255 });
      }
      if (e.k !== 'dot' || e.n > 3) num({ x: e.x + (Math.random() - 0.5) * 18, y: e.y, n: e.n, s: big ? 23 : e.k === 'dot' ? 13 : 16, c: big ? '#ffd23f' : e.k === 'dot' ? '#ff9a4a' : e.k === 'zap' ? '#8fe3ff' : '#fff' }); if (e.crit && !e.fin) { stop = max(stop, 45); sfx.crit(); } },
    act(e) { mobs.act(e.e); if (!e.boss && !/shoot|fan|blink|ring/.test(e.e.ai)) return; const r = e.e.size * 0.36; add({ i: HITC[e.el] || 'fx_impact', x: e.e.x + cos(e.a) * r, y: e.e.y - e.e.size * 0.3 + sin(e.a) * r * 0.6, s: e.boss ? 86 : 44, T: 180, s0: 0.5, s1: 1.1 }); }, // 吐子弹那一下嘴边闪一下
    bite(e) { mobs.bite(e.e); const p = g.p; const a = Math.atan2(p.y - e.e.y, p.x - e.e.x); add({ i: 'fx_slash', x: p.x - cos(a) * 8, y: p.y - 30 - sin(a) * 6, s: 58, T: 190, rot: a + PI / 4, s0: 0.75, s1: 1.15 }); },
    impact(e) {
      if (e.fin && T - heavyT > 200) {
        heavyT = T; stop = max(stop, 60); sh(5); sfx.crit();
        add({ i: 'fx_impact_crit', x: e.x, y: e.y, s: 110, T: 245, rot: e.a });
        if (!calmFx()) add({ i: 'fx_el_light_hit', s: 135, add: 1, x: e.x, y: e.y, rot: e.a, T: 230 });
        return;
      }
      if (g.w.wave && T - stopT > 260) { stopT = T; stop = max(stop, 24); } add({ i: e.crit ? 'fx_impact_crit' : HITC[e.el] || 'fx_impact', x: e.x, y: e.y, s: e.crit ? 74 : 44, T: 190, rot: Math.random() * 6 }); sfx.hit(); },
    die(e) { mobs.die(e.e, e.e.st === 'air' ? 60 : mobs.fly(e.e, T)); add({ i: e.boss ? 'fx_cannon_boom' : 'fx_ko', x: e.x, y: e.y - 20, s: e.boss ? 260 : 88, T: e.boss ? 800 : 420 }); stop = max(stop, e.boss ? 260 : 40); sh(e.boss ? 14 : 3); sfx.zombieDown(); if (e.boss) { sfx.boom(); white = calmFx() ? 0 : 260; } },
    blast(e) { if (e.n === 'sun') { ground(e, 230, 640); sh(6); return; } if (e.n === 'smash' || e.n === 'comet') { const c = e.n === 'comet'; show(e.n, e.x, e.y - (c ? 10 : 18), e.r * (c ? 2.7 : 2.6), c ? 400 : 560, { from: 1, s0: 0.85, s1: 1.1 }); sh(c ? 4 : 12); if (!c) stop = max(stop, 70); sfx.boom(); return; } if (e.n === 'seed') { add({ sheet: 'seedbomb', from: 1, x: e.x, y: e.y - 14, s: e.r * 1.75, T: 520, s0: 0.7, s1: 1.12 }); sh(9); sfx.boom(); return; } const i = BLAST[e.n] || 'fx_explosion'; add({ i, x: e.x, y: e.y - 8, s: e.r * 2.1, T: 380 }); if (e.n === 'boom' || e.n === 'melt') { sfx.pop(); sh(2); } },
    fall(e) { if (e.n === 'comet') show('comet', e.x, e.y - 14, 120, 240, { to: 0, drop: 260, dx: 150 }); else show('smash', e.x, e.y - 34, 200, 210, { to: 0, drop: 230 }); },
    bolt(e) { show('thunder', e.x, e.y + 4, 128, 380, { up: 0.46, tl: [60, 170, 290] }); sfx.thunder(); sh(3); }, zap(e) { add({ zap: e, T: 150 }); },
    ult(e) { show('cast', g.p.x, g.p.y, 180, 620, { low: 1, on: 1 }); pose = { k: 'skill', t: 0, T: 620 }; cut = 560; stop = 420; talk.t = 0; sfx.skill({ frost: 'ice', thunder: 'thunder', sun: 'heal' }[e.sk]); }, cast(e) { show('cast', e.px, e.py, 150, 420, { low: 1, on: 1 }); if (e.sk === 'seedBomb') add({ sheet: 'seedbomb', to: 0, x: e.px, y: e.py - 26, s: 92, T: 270, drop: 190, s0: 1, s1: 1 }); pose = { k: 'skill', t: 0, T: 420 }; say(NODES[e.sk].name, '', 800); sfx.skill(e.sk === 'seedBomb' ? 'fire' : ''); if (e.sk === 'breaker' && e.x) { show('breaker', e.x, e.y - 44, 190, 150, { to: 0, drop: 90 }); show('breaker', e.x, e.y - 44, 190, 620, { from: 1, wait: 150 }); } if (e.sk === 'earthWall') { wallT = 0; sh(5); } if (e.sk === 'seedShield') shT = 0; },
    fx(e) { if (e.n === 'sun') { ground(e, 140, 560); return; } if (e.n === 'vine') { show('vine', e.x, e.y - e.s * 0.34, min(230, max(96, e.s * 1.5)), 1500, { tl: [160, 900, 1250] }); return; } if (e.n === 'ice') { show('frost', e.x, e.y - e.s * 0.34, min(240, max(100, e.s * 1.6)), 860, { tl: [130, 480, 660] }); sfx.freeze(); return; } const m = { poof: ['fx_poof', 70, 320], dig: ['fx_dust', 84, 380], guard: ['fx_shield_bubble', 90, 500], heal: ['fx_regen', 70, 600], }[e.n]; if (m) add({ i: m[0], x: e.x, y: e.y - 20, s: m[1], T: m[2], s0: 0.8, s1: 1.05 });  },
    ward(e) { add({ i: 'fx_shield_bubble', x: e.x, y: e.y, s: 76, T: 240 }); num({ x: e.x, y: e.y, n: '挡', s: 15, c: '#bfe6ff' }); }, rage(e) { const b = g.foes.find((q) => q.kind === 'boss'); if (b) mobs.roar(b); add({ i: 'fx_rage', x: e.x, y: e.y - 40, s: 240, T: 900 }); say('它发火了！', '', 1300); sfx.roar(); sh(10); }, rush(e) { add({ i: 'fx_dust', x: e.x, y: e.y, s: 80, T: 380 }); },
    land(e) { if (e.kind === 'cone') { add({ i: 'fx_fire_breath', x: e.x + cos(e.a) * e.r * 0.5, y: e.y - 10 + sin(e.a) * e.r * 0.5, s: e.r * 1.25, rot: e.a, T: 380, s0: 0.8, s1: 1.1 }); sfx.fire(); return; } add({ i: LAND[e.el] || 'fx_impact', x: e.x, y: e.y - 6, s: e.r * 2.2, T: 420 }); if (e.el === 'rock') add({ i: 'fx_dust', x: e.x, y: e.y + 6, s: e.r * 2.4, T: 460 }); sh(4); if (e.el === 'ice') sfx.freeze(); else sfx.pop(); },
    lob(e) { add({ lob: e, i: 'fx_pineapple_bomb', T: e.T, s: 30 }); }, lobFoe(e) { add({ lob: e, i: { ice: 'fx_snowball_shot', fire: 'fx_ult_meteor', poison: 'fx_poison_bottle' }[e.el] || 'fx_acorn', T: e.T, s: 32 }); }, fol(e) { swing[e.i] = 220; },
    hurt(e) { heroHurt = 260; pose = { k: 'hurt', t: 0, T: 240 }; num({ x: g.p.x, y: g.p.y - 62, n: `-${round(e.n)}`, s: 21, c: '#ff5a4e' }); sh(6); stop = max(stop, 55); sfx.wrong?.(); }, block(e) { num({ x: g.p.x, y: g.p.y - 58, n: '护盾', s: 15, c: '#8fd3ff' }); shHit = 200; }, miss() { num({ x: g.p.x, y: g.p.y - 58, n: '躲开', s: 16, c: '#e6ffb0' }); }, heal(e) { if (e.n > 2) num({ x: g.p.x + 14, y: g.p.y - 54, n: `+${e.n}`, s: 16, c: '#7dff8a' }); },
    potion() { add({ i: 'fx_regen', x: g.p.x, y: g.p.y - 26, s: 96, T: 700 }); sfx.heal(); }, camp() { add({ i: 'fx_regen', x: g.p.x, y: g.p.y - 26, s: 120, T: 900 }); say('血回来一些', '再给一瓶药', 1500); sfx.heal(); }, revive() { say('再站起来！', '', 1600); add({ i: 'fx_sun_hit', x: g.p.x, y: g.p.y - 26, s: 240, T: 700 }); white = calmFx() ? 0 : 200; sfx.levelup(); },
    pick(e) { if (e.o.k === 'gear') sfx.coin(); else if (e.o.k === 'heart') sfx.heal(); else if (T - pickT > 70) { pickT = T; sfx.pop(); } }, clear(e) { sfx.win(); say(e.perfect ? '一下没挨！' : '打完了', '', 1000); pose = { k: 'win', t: 0, T: 1100 }; }, win() { st.confetti(90); say('通关！', g.theme.name, 2600); pose = { k: 'win', t: 0, T: 2600 }; sfx.levelup(); }, bless() { bt = 0; sfx.tap(); }, gain(e) { say(`${BLESS[e.key].name}${g.B[e.key] > 1 ? ` ${g.B[e.key]} 级` : ''}`, '', 1100); add({ i: 'fx_regen', x: g.p.x, y: g.p.y - 26, s: 110, T: 700 }); sfx.levelup(); }, floor() { say(`第 ${g.floor} 层`); }, end(e) { endT = e.win ? 500 : 1500; if (!e.win) { sfx.lose(); say('这趟先到这里', '东西都带得走', 1600); } },
  }; let bt = 0;

  // ---------- 小工具 ----------
  const card = (x, y, w, h, line = '#b98a55', fill = '#fff4d8') => { rr(x, y + 3, w, h, 14); ctx.fillStyle = 'rgba(60,34,12,.45)'; ctx.fill(); rr(x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 2.5; ctx.stroke(); };
  const strip = (q, p) => { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a); ctx.fillStyle = 'rgba(255,60,40,.22)'; ctx.fillRect(0, -q.w / 2, q.len, q.w); ctx.fillStyle = 'rgba(255,60,40,.38)'; ctx.fillRect(0, -q.w / 2, q.len * p, q.w); ctx.strokeStyle = 'rgba(255,90,60,.9)'; ctx.lineWidth = 2; ctx.strokeRect(0, -q.w / 2, q.len, q.w); ctx.restore(); };

  // ---------- 画战场 ----------
  function world(dt) {
    const p = g.p; const hh = HH() * zoom; const q = k() / zoom; const W = g.width; const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0; const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0; st.at(q, sx, sy); shake *= 0.86; if (shake < 0.3) shake = 0;
    { const i = st.img(bg()); if (st.ok(i)) { const z = max(W / i.width, hh / i.height) * (g.dg ? 1.08 : 1.02); ctx.drawImage(i, W / 2 - (i.width * z) / 2, hh - i.height * z + 4, i.width * z, i.height * z); } }
    for (const o of g.pools) pic(FX(POOL[o.el] || 'fx_slime_puddle'), o.x, o.y, o.r * 2.3, o.r * 1.45, { a: min(1, o.t / 500) * 0.92 });
    // 预警：红圈从里往外填满就打下来
    for (const o of g.tele) { const r = min(1, o.t / o.T); if (o.k === 'line') strip(o, r); else if (o.k === 'cone') { ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, o.r, o.a - o.w, o.a + o.w); ctx.closePath(); ctx.fillStyle = 'rgba(255,60,40,.25)'; ctx.fill(); ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, o.r * r, o.a - o.w, o.a + o.w); ctx.closePath(); ctx.fillStyle = 'rgba(255,60,40,.4)'; ctx.fill(); } else { ctx.fillStyle = 'rgba(255,50,30,.2)'; ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r, o.r * 0.8, 0, 0, 6.29); ctx.fill(); ctx.fillStyle = 'rgba(255,50,30,.38)'; ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * r, o.r * 0.8 * r, 0, 0, 6.29); ctx.fill(); pic(FX('fx_warn_ring'), o.x, o.y, o.r * 2.12, o.r * 1.72, { a: 0.75 + 0.25 * sin(T / 70) }); } }
    for (const o of g.spawns) if (o.t < 520) shadow(o.x, o.y, g.sizeOf(o.e) * 0.3 * (1 - o.t / 520), 0.3); // 影子先变大，怪再跳下来
    doors(); drawFx(dt, true); mobs.corpses(dt, poseB);
    const list = [...g.foes.map((e) => ({ y: e.y, f: () => foe(e, dt) })), ...g.fol.map((f, i) => ({ y: f.y, f: () => folD(f, i, dt) })), ...g.spawns.filter((o) => o.t < 300).map((o) => ({ y: o.y, f: () => { const r = o.t / 300; const z = g.sizeOf(o.e); const y = o.y - r * r * (z > 120 ? 300 : 190); const a = min(1, (1 - r) * 3); if (!mobs.drop(o.e, o.x, y, z, a, 0.94, 1.08)) stand(o.e.img, o.x, y + z * 0.12, z, { sx: 0.94, sy: 1.08, a }); } })), { y: p.y, f: () => heroD(dt) }]; if (g.room.k === 'camp') list.push({ y: hh * 0.55, f: () => { shadow(W / 2, hh * 0.55, 56); stand(IC('node_camp_v2'), W / 2, hh * 0.55, 130); } }); if (g.room.k === 'shop') { byeT = g.phase === 'shop' ? 400 : max(0, byeT - dt); if (byeT > 0) list.push({ y: hh * 0.5, f: () => { ctx.save(); ctx.globalAlpha = byeT / 400; shadow(W / 2, hh * 0.5, 60); stand(IC('node_shop_v2'), W / 2, hh * 0.5, 150); ctx.restore(); } }); }
    list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    for (const o of g.tele) if (o.fall && o.T - o.t < 380) { const r = (o.T - o.t) / 380; pic(FX(FALL[o.el] || 'fx_boulder'), o.x + r * (o.el === 'fire' ? 150 : 0), o.y - 20 - r * 330, o.r * 1.35, null, { a: min(1, (1 - r) * 4) }); }
    for (const o of g.orbs) orbD(o); for (const b of g.shots) if (!behind(b)) shotD(b); for (const b of g.buls) { const [i, r, c] = BUL[b.el] || BUL.dark; ctx.globalAlpha = 0.32; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 7 + sin(T / 80) * 1.5, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2, 0, 6.29); ctx.stroke(); pic(FX(i), b.x, b.y, b.r * 3.9, null, { rot: r == null ? T / 160 : Math.atan2(b.vy, b.vx) + r }); }
    drawFx(dt, false); const B = g.B; if (B.orbit && g.phase === 'fight') for (let i = 0; i <= B.orbit; i++) { const a = g.t / 420 + (i * 2 * PI) / (B.orbit + 1); pic(FX('fx_star_bolt'), p.x + cos(a) * 58, p.y - 16 + sin(a) * 44, 30, null, { rot: T / 120 }); }
    if (g.rule === 'dark' && g.phase === 'fight') { const gr = ctx.createRadialGradient(p.x, p.y - 20, 70, p.x, p.y - 20, 190); gr.addColorStop(0, 'rgba(8,6,16,0)'); gr.addColorStop(1, 'rgba(8,6,16,.9)'); ctx.fillStyle = gr; ctx.fillRect(-10, -10, W + 20, hh + 20); for (const e of g.foes) if (e.st !== 'under') for (const s of [-5, 5]) { ctx.fillStyle = '#ffef6a'; ctx.beginPath(); ctx.arc(e.x + s, e.y - e.size * 0.5, 2.2, 0, 6.29); ctx.fill(); } }
    for (let i = nums.length - 1; i >= 0; i--) { const o = nums[i]; o.t += dt; if (o.t > 750) { nums.splice(i, 1); continue; } const r = o.t / 750; ctx.globalAlpha = r > 0.6 ? (1 - r) / 0.4 : 1; const s = o.s * (r < 0.14 ? 0.6 + (r / 0.14) * 0.65 : 1.25 - min(0.25, (r - 0.14) * 1.4)); tx(String(o.n), o.x + o.vx * r, o.y - 34 * (1 - (1 - r) ** 2), s, o.c, 'center', 900, true); ctx.globalAlpha = 1; }
    st.at(k());
  }
  // 旋风斩的刀光：三道月牙绕着人转。先压扁再转，圈就是平躺在地上的；后半圈画在人后面，前半圈画在人前面
  let spinV = 0; let spinA = 0; let spinT = 0;
  function blades(front) {
    // 新图：四格转 120 度，每格约 38 毫秒；圈的后半边画在人后面，前半边画在人前面
    { if (spinV <= 0) return; const p = g.p; ctx.save(); ctx.beginPath(); ctx.rect(p.x - 160, front ? p.y - 22 : p.y - 162, 320, 140); ctx.clip(); sheet('whirl', Math.floor(spinT / 38) % 4, p.x, p.y - 22, SPIN_R * 2.35 * (0.75 + 0.25 * spinV), spinV); ctx.restore(); }
  }
  // 大地屏障：石头围一圈，后半圈在人后面、前半圈在前面；冒出来 → 立着 → 快没了裂开 → 塌掉
  let wallT = 1e9; let wallOn = false; let shT = 1e9; let shOn = false; let shHit = 0;
  function ring(front, dt) {
    const p = g.p; wallT += dt; if (p.wall <= 0) { if (wallOn && !front) { wallOn = false; show('earthwall', p.x, p.y - 6, 156, 380, { from: 3 }); } return; } wallOn = true;
    ctx.save(); ctx.beginPath(); ctx.rect(p.x - 90, front ? p.y - 4 : p.y - 124, 180, 120); ctx.clip(); sheet('earthwall', wallT < 170 ? 0 : p.wall < 900 ? 2 : 1, p.x + (p.wall < 900 ? sin(T / 22) * 1.5 : 0), p.y - 6, 156); ctx.restore();
  }
  // 护盾：种子飞拢 → 透亮的罩子 → 挨打亮一下 → 打碎成叶子
  function bubble(dt) {
    const p = g.p; shT += dt; shHit -= dt; if (p.shield <= 0) { if (shOn) { shOn = false; show('seedshield', p.x, p.y - 34, 132, 400, { from: 3, s1: 1.25 }); } return; } if (!shOn) { shOn = true; shT = 0; }
    sheet('seedshield', shT < 200 ? 0 : shHit > 0 ? 2 : 1, p.x, p.y - 34, 126 * (shT < 200 ? 1.35 - shT * 0.00175 : 1 + 0.015 * sin(T / 240)), shHit > 0 || shT < 200 ? 1 : 0.72);
  }
  // 特效一帧一帧往前放；low 的先画，在人和怪脚底下
  function drawFx(dt, low) {
    for (let i = fx.length - 1; i >= 0; i--) { const o = fx[i]; if (low === 'back' ? !near(o) : !o.low !== !low || near(o)) continue; if (o.wait > 0) { o.wait -= dt; continue; } o.t += dt; if (o.t >= o.T) { fx.splice(i, 1); continue; } const r = o.t / o.T; if (o.sheet) { const n = o.from ?? 0; const m = (o.to ?? 3) - n + 1; const f = o.tl ? o.tl.filter((x) => o.t >= x).length : r * m; const d = o.drop ? (1 - r) ** 2 : 0; if (o.on) { o.x = g.p.x; o.y = g.p.y; } sheet(o.sheet, n + f, o.x + d * (o.dx || 0), o.y - d * (o.drop || 0), o.s * (o.s0 + (o.s1 - o.s0) * r), r > 0.8 && !o.drop ? (1 - r) / 0.2 : 1, o.up || 0); continue; } if (o.zap) { const { x, y, x2, y2 } = o.zap; pic(FX('fx_ltn_arc1'), (x + x2) / 2, (y + y2) / 2, hypot(x2 - x, y2 - y) + 14, 30, { rot: Math.atan2(y2 - y, x2 - x), a: 1 - r * 0.5 }); continue; } if (o.lob) { const l = o.lob; pic(FX(o.i), l.x + (l.x2 - l.x) * r, l.y + (l.y2 - l.y) * r - sin(r * PI) * 90, o.s, null, { rot: r * 7 }); continue; } const f4 = FXF[o.i] === 4 || FX4.has(o.i); const s = f4 ? 1.1 : o.s0 + (o.s1 - o.s0) * (1 - (1 - r) ** 2); pic(fxf(FX(o.i), r), o.x, o.y, (o.w || o.s) * s, o.h ? o.h * s : null, { rot: o.rot, a: f4 ? min(1, (1 - r) / 0.3) : r > 0.55 ? (1 - r) / 0.45 : 1, add: o.add }); }
  }
  function drawRig(p, dt, a) {
    const o = doing(p, dt); const f = p.dashT > 0 && abs(p.dx) > 0.2 ? (p.dx > 0 ? 1 : -1) : p.face; ctx.save(); ctx.globalAlpha *= a; const y = p.y + 4; const reach = pose.fin ? 15 : g.w.wave ? 8 : -5; // 近身武器往前递一步，远程的往回顿一下；转身的正脸在 od-man.js 里
    const jab = !planted(who, hv) && pose.k === 'atk' && p.dashT <= 0 && o.act === 'atk' ? reach * sin(PI * max(0, min(1, (pose.t - (pose.fin ? 90 : 45)) / 225))) : 0; const x = p.x + jab * cos(pose.a || 0); const y2 = y + jab * sin(pose.a || 0);
    const ok = rigD(rig, x, y2, f, o); if (ok && heroHurt > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * min(1, heroHurt / 120); rigD(ghost, x, y2, f, { ...o, bare: true }); } ctx.restore(); return ok;
  }
  function heroD(dt) {
    const p = g.p; pose.t += dt; if (pose.k === 'atk') { if (pose.t > (pose.fin && g.w.wave ? 490 : 330)) pose = { k: 'idle', t: 0 }; } else if (pose.k !== 'idle' && pose.t > (pose.T || 300)) pose = { k: 'idle', t: 0 };
    const spin = p.spin > 0; spinV = max(0, min(1, spinV + (spin ? dt / 110 : -dt / 140))); spinT += dt; if (spin) { const was = spinA; spinA += dt / 52; if (Math.floor(was / 6.283) !== Math.floor(spinA / 6.283)) { sfx.swing(); add({ i: 'fx_dust', x: p.x, y: p.y + 6, s: 92, T: 320, s0: 0.7, s1: 1.2 }); } }
    if (p.dashT > 0) { trail.push({ x: p.x, y: p.y, t: 170, f: abs(p.dx) > 0.2 ? p.dx : p.face }); } trail = trail.filter((o) => (o.t -= dt) > 0); if (at) { const dx = p.x - at[0]; const dy = p.y - at[1]; const go = hypot(dx, dy); if (go < 60) ran += go * (abs(dx) > abs(dy) * 0.7 && dx * p.face < 0 ? -1 : 1); } at = [p.x, p.y]; /* 边打边往后退时腿倒着走 */
    trail.forEach((o, i) => { if (i % 3) return; ctx.save(); ctx.globalAlpha = (o.t / 170) * 0.3; ghost.reset(); rigD(ghost, o.x, o.y + 4, o.f, { act: 'dash', t: 100, bare: true }); ctx.restore(); });
    shadow(p.x, p.y, 21); ring(false, dt);
    const bl = p.inv > 0 && p.inv < 1e6 && heroHurt <= 0 && p.dashT <= 0 && g.phase === 'fight' && T % 160 < 70 ? 0.62 : 1; heroHurt -= dt; for (const b of g.shots) if (behind(b)) shotD(b); drawFx(dt, 'back'); blades(false); drawRig(p, dt, bl); blades(true); ring(true, 0); bubble(dt); if (p.slow > 0) pic(FX('fx_frost'), p.x, p.y - 74, 26);
  }
  // 小伙伴（植物没有腿）：一蹦一蹦跟着走，出手先缩一下再弹出去
  const fv = [];
  function folD(f, i, dt) {
    if (swing[i] > 0) swing[i] -= dt; const v = (fv[i] ||= { x: f.x, y: f.y, ph: i * 0.37, amt: 0, f: 1 }); const go = hypot(f.x - v.x, f.y - v.y); v.x = f.x; v.y = f.y; v.amt += ((f.moving ? 1 : 0) - v.amt) * min(1, dt / 90); if (f.moving) v.ph += go / 34; else if (v.ph % 1 > 0.05) v.ph += dt / 420;
    const e = g.near(f.x, f.y, 400); const face = (e ? e.x < f.x : g.p.face < 0) ? -1 : 1; if (face !== v.f && !(v.tn > 0)) v.tn = 150; if (v.tn > 0) { v.tn -= dt; if (v.tn < 75) v.f = face; } /* 转身：小跳一下，在半空翻过来，不压扁 */ const u = v.ph % 1; const z = u > 0.25 && u < 0.75 ? (u - 0.25) * 2 : 0; const up = max(z ? z * (1 - z) * 44 : 0, v.tn > 0 ? sin((v.tn / 150) * PI) * 9 : 0); let sy = z ? 1.06 : 1 - 0.14 * v.amt * sin((u < 0.25 ? u * 4 : (u - 0.75) * 4) * PI); let dx = 0;
    if (swing[i] > 0) { const q = 1 - swing[i] / 220; if (q < 0.3) { sy *= 1 - 0.5 * q; dx = -16 * q; } else { const w = sin(((q - 0.3) / 0.7) * PI); sy *= 1 + 0.08 * w; dx = 6 * w; } } else sy *= 1 + sin(T / 300 + i) * 0.02;
    shadow(f.x, f.y, 14 - up * 0.25, 0.22); stand(pimg[i], f.x + face * dx, f.y - up, 50, { b: swing[i] > 0 && swing[i] < 160 ? pimgB[i] : null, flip: v.f < 0, sx: 2 - sy, sy });
  }
  function foe(e, dt) {
    if (e.st === 'under') { pic(FX('fx_dirt_mound'), e.x + sin(T / 28) * 2, e.y, 60); return; } const s = e.size; const air = e.st === 'air' ? sin(min(1, e.air / e.airT) * PI) * 110 : mobs.fly(e, T); const up = air + (mobs.of(e).up || 0); // 离地越高影子越小
    shadow(e.x, e.y, s * (0.32 - min(0.12, up * 0.0016)), 0.3 - min(0.16, up * 0.002)); if (e.kind === 'boss' && e.rage) pic(FX('fx_elite_aura'), e.x, e.y - s * 0.35, s * 1.35, null, { a: 0.55 + 0.2 * sin(T / 160) }); else if (e.kind === 'elite' || e.elite) pic(FX('fx_elite_aura'), e.x, e.y - s * 0.38, s * 1.2, null, { a: 0.6 }); if (e.ai === 'drum' || e.ai === 'heal') pic(FX(e.ai === 'drum' ? 'fx_aura_ring_haste' : 'fx_aura_ring_heal'), e.x, e.y, 120, 60, { a: 0.55 });
    const eb = poseB(e.img); if (eb) st.img(eb); ctx.save(); if (e.stun > 0 && e.ice > 0) ctx.globalAlpha *= 0.85; mobs.draw(e, dt, T, eb, air); ctx.restore(); // 怎么走、怎么出招都在 mob-rig.js
    if (e.st === 'rush' && T % 80 < dt) add({ i: 'fx_dust', x: e.x, y: e.y + 2, s: s * 0.6, T: 300, s0: 0.5, s1: 1.1, low: 1 });
    if (e.ice > 0) pic(FX('fx_ice_block'), e.x, e.y - s * 0.36, s * 0.95, null, { a: 0.7 }); else if (e.stun > 0) pic(FX('emo_dizzy'), e.x, e.y - s * 0.85, 30, 22); if (e.guard > 0 || e.ab > 0) pic(fxf(FX('fx_shield_bubble'), (T / 420) % 1), e.x, e.y - s * 0.4, s * 1.05, null, { a: 0.55 }); if (e.burn > 0) pic(FX(e.psn ? 'fx_psn_bubble' : 'fx_fire'), e.x + 4, e.y - s * 0.16 + sin(T / 90) * 2, min(34, s * 0.42), null, { a: 0.9 });
    if (e.kind !== 'boss' && e.hp < e.maxHp) { const w = s * 0.55; bar(e.x - w / 2, e.y - s * 0.95 - air, w, 5, e.hp / e.maxHp, e.kind === 'elite' ? '#ffa62e' : '#ff5a4e'); } if (e.st === 'wind') tx('!', e.x, e.y - s - 10, 26, '#ff4a36', 'center', 900, true);
  }
  // 自己打出去的：还挨着身子时画在人后面（朝上打的刀光要从头上过，画在前面会盖住脸），飞开了再画到最上面
  const behind = (b) => { if (b.fol) return false; const p = g.p; const [ox, oy] = from(b); const m = b.wave ? (b.fin ? 34 : 24) : 12; return abs(b.x + ox - p.x) < 30 + m && b.y + oy > p.y - 90 - m && b.y + oy < p.y + m; };
  // 刀光从剑身上出来，再并回真的路线；只挪画的位置，打得到哪儿不变
  function from(b) {
    if (!b.wave) return [0, 0]; b.l0 ??= b.left; if (!b.o0) { const f = g.p.face < 0 ? -1 : 1; b.o0 = [g.p.x + f * (b.fin ? 50 : 40) - b.x, g.p.y - (b.fin ? 28 : 34) - b.y]; }
    const k = max(0, 1 - (1 - b.left / b.l0) * 2.4) ** 2; return [b.o0[0] * k, b.o0[1] * k];
  }
  function shotD(b) { if (b.wave) { const [ox, oy] = from(b); const bx = b.x + ox; const by = b.y + oy; const u = min(1, 1 - b.left / b.l0); const s = (b.fin ? 1.45 : 1) * (40 + 40 * (1 - (1 - min(1, u * 2.4)) ** 2)); const al = (u < 0.5 ? 1 : 1 - (u - 0.5) * 2) * (b.hit.size ? 0.6 : 1); const im = FX(b.fin || b.crit ? 'fx_slash_crit' : 'fx_slash'); for (const [bk, k2, a2] of [[20, 0.72, 0.22], [10, 0.87, 0.45], [0, 1, 1]]) pic(im, bx - cos(b.a) * bk, by - sin(b.a) * bk, s * k2, s * k2, { rot: b.a + PI / 4, a: al * a2 }); /* 刀光：甩出去越张越大、带两道残影，过半就淡掉，砍中以后更淡 */ if (b.el) pic(FX(HITC[b.el] || 'fx_impact'), bx, by, 26, null, { rot: T / 90, a: 0.8 }); return; } const v = SHOT[b.img === 'pea' && b.el && SHOT[b.el] ? b.el : b.img] || SHOT.pea; pic((FX4.has(v.i) ? FX(v.i) : fxf(FX(v.i), (T / 160) % 1)), b.x, b.y, v.s * (b.fin ? 1.65 : b.crit ? 1.35 : 1) * (b.fol ? 0.72 : 1), null, { rot: v.spin ? T / 80 : b.a + (v.rot || 0), add: v.add }); if (v.add) pic(FX(v.i), b.x, b.y, v.s, null, { rot: b.a, add: 1, a: 0.6 }); }
  function orbD(o) { const y = o.y - 8 - (o.t < 450 ? sin((o.t / 450) * PI) * 26 : 0); if (o.k === 'gear') { const rr2 = o.it.rar || 0; if (o.t < 1300) { o.gx = o.x; o.gy = o.y; } else o.gx ??= o.x; if (o.t >= 430 && !o.lit) { o.lit = 1; add({ i: 'fx_dust', x: o.x, y: o.y + 4, s: 60, T: 300 }); if (rr2 >= 3) { add({ i: 'fx_sun_hit', x: o.x, y: o.y - 22, s: 120, T: 420 }); sfx.levelup(); } } const up = max(0, min(1, (o.t - 430) / 260)); const off = o.t > 1300 ? max(0, 1 - (o.t - 1300) / 260) : 1; if (up > 0 && off > 0) { const w = [58, 68, 76, 88, 100][rr2]; const w2 = w * 1.15; const h2 = w2 * 1.777 * (1 - (1 - up) ** 3); pic(`${DG}loot_${rr2}.webp`, o.gx, o.gy + 2 - h2 * 0.375, w2, h2, { a: off * (0.88 + 0.12 * sin(T / 220)) }); pic(`${DG}loot_${rr2}.webp`, o.gx, o.gy + 2 - h2 * 0.375, w2, h2, { a: off * (0.55 + 0.25 * sin(T / 160)), add: 1 }); } pic(itemImg(o.it), o.x, y - up * 18 - (o.t < 1300 ? sin(T / 300) * 2.5 : 0), 46); } else pic(o.k === 'heart' ? FX('ui_heart') : o.k === 'stone' ? IC('ui_enhance_stone') : FX('ui_xp_orb'), o.x, y, o.k === 'xp' ? 17 : 27); }
  function doors() {
    if (g.phase !== 'doors') return; for (const d of g.doors) { const [ic, n, s0] = DOOR[d.k]; const rw = REW[d.r]; const sub = rw ? rw[1] : s0; const b = sin(T / 260 + d.x) * 4; pic(FX('fx_sun_beam'), d.x, d.y - 88, 62, 226, { a: 0.75 }); pic(FX('fx_aura_ring_guard'), d.x, d.y + 4, 84, 43, { a: 0.8 }); pic(IC(rw ? rw[0] : ic), d.x, d.y - 48 + b, 62); const w = max(st.wide(n, 16, 900), sub ? st.wide(sub, 13, 700) : 0) + 26; const h = sub ? 42 : 27; pill(d.x - w / 2, d.y - 88 - h, w, h, 'rgba(28,16,8,.8)'); tx(n, d.x, d.y - 74 - h, 16, '#fff', 'center', 900); if (sub) tx(sub, d.x, d.y - 100, 13, '#ffe08a', 'center'); H((d.x - 62) / zoom, (d.y - 140) / zoom, 124 / zoom, 175 / zoom, () => { auto = d; }); pic(FX('fx_route_arrow'), d.x, d.y + 38 - b, 26, null, { rot: -PI / 2 }); }
  } let auto = null;

  // ---------- 状态栏和按钮 ----------
  function hud(dt) {
    const p = g.p; const hh = HH(); const y = top; const gr = ctx.createLinearGradient(0, 0, 0, y + 74); gr.addColorStop(0, 'rgba(20,10,4,.72)'); gr.addColorStop(1, 'rgba(20,10,4,0)'); ctx.fillStyle = gr; ctx.fillRect(-10, -10, W + 20, y + 90);
    pill(12, y, 38, 38, 'rgba(28,16,8,.75)'); ctx.fillStyle = '#fff'; ctx.fillRect(25, y + 11, 4.5, 16); ctx.fillRect(33, y + 11, 4.5, 16); H(6, y - 6, 50, 50, () => { if (g.phase !== 'end') { pause = true; sfx.tap(); } });
    pic(FX('ui_heart'), 72, y + 11, 25); bar(88, y + 3, 196, 15, p.hp / p.max, p.hp < p.max * 0.3 ? '#ff4a3a' : '#5fcf4a', undefined, p.shield / p.max); tx(`${round(p.hp)}/${p.max}`, 186, y + 11, 13, '#fff', 'center', 900, true);
    if (mode === 'tower') tx(`第 ${g.floor} 层${g.rule ? ` · ${TOWER_RULES[g.rule].name}` : ''}`, 64, y + 32, 14, '#fff', 'left', 900, true); else { tx(`${g.theme.name} ${g.floor} 层`, 64, y + 32, 14, '#fff', 'left', 900, true); const x0 = 72 + st.wide(`${g.theme.name} ${g.floor} 层`, 14, 900); for (let i = 0; i < g.rooms; i++) { ctx.fillStyle = i < g.rm ? '#ffd257' : i === g.rm ? '#fff' : 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(x0 + 6 + i * 15, y + 32, i === g.rm ? 5.5 : 4, 0, 6.29); ctx.fill(); } }
    let rx = 390; for (const [i, n] of [[IC('ui_enhance_stone'), g.got.stones], [IC('node_chest'), g.got.items.length]]) { if (!n) continue; const w = st.wide(String(n), 15, 900); tx(String(n), rx, y + 12, 15, '#fff', 'right', 900, true); pic(i, rx - w - 14, y + 11, 22); rx -= w + 34; }
    bossE = g.foes.find((e) => e.kind === 'boss') || g.foes.find((e) => e.kind === 'elite') || null; if (bossE) { const v = bossE.hp / bossE.maxHp; bossLag = bossE === hud.e ? max(v, bossLag - dt * 0.0004) : v; hud.e = bossE; tx(g.dg && bossE.kind === 'boss' ? `${bossE.name}  ${Math.ceil(v * 100)}%` : bossE.name, W / 2, y + 56, 15, '#fff', 'center', 900, true); bar(60, y + 68, 280, 12, v, bossE.rage ? '#ff3b2e' : '#ff8a2e', bossLag); }
    if (talk.t > 0 && talk.x) { talk.t -= dt; const r = min(1, talk.t / 260); ctx.globalAlpha = r; const yy = max(y + 122, hh * 0.27); const w = max(st.wide(talk.x, 28, 900), talk.sub ? st.wide(talk.sub, 16, 800) : 0) + 64; const h = talk.sub ? 74 : 50; const gg = ctx.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0); gg.addColorStop(0, 'rgba(24,12,4,0)'); gg.addColorStop(0.25, 'rgba(24,12,4,.78)'); gg.addColorStop(0.75, 'rgba(24,12,4,.78)'); gg.addColorStop(1, 'rgba(24,12,4,0)'); ctx.fillStyle = gg; ctx.fillRect(W / 2 - w / 2, yy - 24, w, h); tx(talk.x, W / 2, yy + 1, 28, '#fff', 'center', 900, true); if (talk.sub) tx(talk.sub, W / 2, yy + 30, 16, '#ffe08a', 'center', 800, true); ctx.globalAlpha = 1; }
    if (g.phase !== 'fight' && g.phase !== 'loot' && g.phase !== 'doors' && g.phase !== 'camp') return; const by = hh - 74;
    const btn = (x, yy, r, img, cd, mx, fn, { n = '', hot = false, label = '' } = {}) => { const ok = cd <= 0; ctx.fillStyle = 'rgba(28,16,8,.62)'; ctx.beginPath(); ctx.arc(x, yy, r, 0, 6.29); ctx.fill(); pic(img, x, yy, r * 1.3, r * 1.3, { a: ok ? 1 : 0.4 }); if (!ok) { ctx.fillStyle = 'rgba(10,6,2,.55)'; ctx.beginPath(); ctx.moveTo(x, yy); ctx.arc(x, yy, r, -PI / 2, -PI / 2 + 2 * PI * min(1, cd / mx)); ctx.closePath(); ctx.fill(); if (cd > 950) tx(String(Math.ceil(cd / 1000)), x, yy, r * 0.75, '#fff', 'center', 900, true); } ctx.strokeStyle = ok ? (hot ? `rgba(255,214,87,${0.75 + 0.25 * sin(T / 140)})` : 'rgba(255,255,255,.85)') : 'rgba(255,255,255,.35)'; ctx.lineWidth = hot && ok ? 4 : 2.5; ctx.beginPath(); ctx.arc(x, yy, r, 0, 6.29); ctx.stroke(); if (n !== '') { pill(x + r * 0.35, yy + r * 0.45, 21, 19, 'rgba(28,16,8,.92)'); tx(String(n), x + r * 0.35 + 10.5, yy + r * 0.45 + 10, 13, '#fff', 'center', 900); } if (label) { const w = st.wide(label, 12.5, 800) + 12; pill(x - w / 2, yy + r - 8, w, 18, 'rgba(28,16,8,.85)'); tx(label, x, yy + r + 1.5, 12.5, '#fff', 'center', 800); } H(x - r - 5, yy - r - 5, r * 2 + 10, r * 2 + 10, fn); };
    btn(342, by, 40, IC('eq_shoe_sneaker'), p.dash, g.dashMax, () => g.dash(), { label: '闪避' }); btn(258, by + 14, 33, `/sprites/${ULT_IC[g.H.skill] || ULT_IC.smash}.webp`, p.ult, g.ultMax, () => { if (!g.ult() && p.ult > 0) sfx.tap(); }, { hot: g.phase === 'fight', label: '大招' }); btn(360, by - 86, 26, FX('fx_fruit_apple'), p.potion > 0 ? 0 : 1, 1, () => { if (!g.potion() && p.hp >= p.max) say('血是满的', '', 700); }, { n: p.potion });
    g.slots.forEach((sk, i) => btn(296 - i * 62, by - 76 + i * 22, 26, `/sprites/${NODES[sk].img}.webp`, p.cds[i], g.slotMax(i), () => g.cast(i), {}));
    if (g.dg && g.phase === 'fight' && (!joy || hypot(joy.x - 170, joy.y - by) > 105)) {
      const ready = g.combo === 2;
      pill(128, by - 4, 84, 42, 'rgba(35,20,10,.76)');
      tx(ready ? g.finish : '三连击', 170, by + 9, 14, ready ? '#ffe082' : '#fff', 'center', 900);
      for (let i = 0; i < 3; i++) pill(138 + 22 * i, by + 23, 19, 6, i < g.combo || ready && i === 2 && T % 500 < 260 ? '#ffd458' : '#786658');
    }
    if (joy) { ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(joy.x, joy.y, 48, 0, 6.29); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(joy.x + joy.dx * 40, joy.y + joy.dy * 40, 21, 0, 6.29); ctx.fill(); } else if (tipT > 0 || g.phase === 'doors') { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(86, by, 44, 0, 6.29); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(86 + sin(T / 400) * 16, by, 19, 0, 6.29); ctx.fill(); }
    if (tipT > 0 && g.phase === 'fight') { tipT -= dt; const t = tipT > 5000 ? '按住左边拖着走，会自己打怪' : g.dg ? '闪避穿过攻击，下一招会变强' : '看见红圈就走开'; const w = st.wide(t, 15.5, 800) + 32; const ty = y + (bossE ? 92 : 58); pill(W / 2 - w / 2, ty, w, 34, 'rgba(28,16,8,.85)'); tx(t, W / 2, ty + 17, 15.5, '#fff', 'center', 800); }
    if (p.hp < p.max * 0.3 && g.phase === 'fight') { const a = 0.24 + 0.12 * sin(T / 180); const q = ctx.createRadialGradient(W / 2, hh / 2, hh * 0.32, W / 2, hh / 2, hh * 0.62); q.addColorStop(0, 'rgba(255,0,0,0)'); q.addColorStop(1, `rgba(255,20,0,${a})`); ctx.fillStyle = q; ctx.fillRect(0, 0, W, hh); }
  }
  const dim = (a = 0.62) => { ctx.fillStyle = `rgba(20,10,4,${a})`; ctx.fillRect(-10, -10, W + 20, HH() + 20); }; const big = (x, y, w, h, t, fn, { main = true, off = false } = {}) => { ctx.globalAlpha = off ? 0.45 : 1; rr(x, y + 3, w, h, h / 2); ctx.fillStyle = main ? '#b5701a' : '#a98a62'; ctx.fill(); rr(x, y, w, h, h / 2); ctx.fillStyle = main ? '#ffc83a' : '#fff0cf'; ctx.fill(); tx(t, x + w / 2, y + h / 2 + 1, 18, INK, 'center', 900); ctx.globalAlpha = 1; if (!off) H(x, y - 3, w, h + 8, fn); };
  // 三选一
  function blessD(dt) {
    bt += dt; const hh = HH(); dim(min(0.62, bt / 300)); const n = g.choices.length; const ch = 104; const y0 = hh * 0.5 - (n * (ch + 14)) / 2 + 10; tx('选一个祝福', W / 2, y0 - 34, 27, '#fff', 'center', 900, true);
    g.choices.forEach((key, i) => { const r = max(0, min(1, (bt - i * 80) / 240)); if (r <= 0) return; const b = BLESS[key]; const lv = (g.B[key] || 0) + 1; const x = 26 + (1 - (1 - (1 - r) ** 3)) * 240; const y = y0 + i * (ch + 14); ctx.globalAlpha = r; card(x, y, 348, ch, BLESS_Q[b.q]); rr(x + 12, y + 14, 76, 76, 14); ctx.fillStyle = `${BLESS_Q[b.q]}26`; ctx.fill(); pic(b.img, x + 50, y + 52, 62); tx(b.name, x + 102, y + 33, 22, INK, 'left', 900); if (lv > 1) { const w = st.wide(b.name, 22, 900); const t = `${lv} 级`; pill(x + 110 + w, y + 22, st.wide(t, 14, 900) + 16, 23, BLESS_Q[b.q]); tx(t, x + 118 + w, y + 34, 14, '#fff', 'left', 900); } tx(b.t(lv), x + 102, y + 67, 16, SUB, 'left', 700); ctx.globalAlpha = 1; if (r >= 1 && bt > 450) H(x, y, 348, ch, () => { sfx.confirm?.(); g.pick(key); }); });
    const own = Object.entries(g.B); if (own.length) { const w = min(38, 340 / own.length); const x0 = W / 2 - (own.length * w) / 2; own.forEach(([key, v], i) => { const y = y0 + n * (ch + 14) + 34; pic(BLESS[key].img, x0 + w * (i + 0.5), y, w - 8); if (v > 1) tx(String(v), x0 + w * (i + 0.5) + 11, y + 11, 13, '#fff', 'center', 900, true); }); }
  }
  // 知识石碑：3 道题，答对一道升一个祝福；答错看一眼答案就过，不罚
  async function startQuiz() {
    quiz = { i: 0, qs: null, res: null, got: 0, rec: { ru: {}, rightIds: [], wrong: [] }, start: false }; const mine = quiz; let qs = []; const txt = (t) => String(t).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
    try { qs = (await learnQuiz(12)).filter((q) => plainQ(q) && q.type !== 'order' && !/<button/.test(q.q)); } catch { /* 题没加载出来就直接过 */ } if (quiz !== mine) return;
    mine.qs = qs.slice(0, 3).map((q) => { let o = (q.opts || []).map(String); const a = String(q.a); if (q.type === 'num') { const v = Number(q.a); const d = a.includes('.') ? a.split('.')[1].length : 0; const st1 = d ? 10 ** -d : v >= 100 ? 10 : 1; const set = new Set([a]); for (const m of [1, -1, 2, -2, 3, 10].sort(() => Math.random() - 0.5)) if (set.size < 4 && v + m * st1 >= 0) set.add(d ? (v + m * st1).toFixed(d) : String(round(v + m * st1))); o = [...set].sort(() => Math.random() - 0.5); } else if (q.type === 'choice') o.sort(() => Math.random() - 0.5); return { q, t: txt(q.q), a, o: o.map((x) => [x, txt(x)]), why: txt(q.why || '') }; });
    if (!mine.qs.length) { quiz = null; say('石碑睡着了', '', 1200); g.leaveRoom(); }
  }
  const endQuiz = () => { const r = quiz.rec; const n = quiz.got; quiz = null; if (r.rightIds.length || r.wrong.length || Object.keys(r.ru).length) try { S.recordGameQuiz({ src: 'game', ...r }); } catch { /* 记不上不影响游戏 */ } for (let i = 0; i < n; i++) { const own = Object.keys(g.B).filter((x) => g.B[x] < BLESS[x].max); const pool = own.length ? own : Object.keys(BLESS).filter((x) => !g.B[x] && !BLESS[x].need && BLESS[x].q < 2); if (pool.length) g.gain(pool[Math.floor(Math.random() * pool.length)]); } if (n) say(`答对 ${n} 题`, `升了 ${n} 个祝福`, 1800); g.leaveRoom(); };
  function quizD() {
    const hh = HH(); dim(0.66); if (!quiz?.qs) { tx('石碑亮起来了…', W / 2, hh / 2, 20, '#fff', 'center', 800); return; } if (!quiz.start) { const y = hh * 0.3; card(26, y, 348, 262); pic(IC('ui_gradcap'), W / 2, y + 62, 88); tx('知识石碑', W / 2, y + 126, 24, INK, 'center', 900); tx('3 道题，答对一道升一个祝福', W / 2, y + 158, 16, SUB, 'center'); big(48, y + 190, 140, 50, '先走了', endQuiz, { main: false }); big(204, y + 190, 148, 50, '开始答', () => { quiz.start = true; sfx.tap(); }); return; }
    const q = quiz.qs[quiz.i]; const long = q.o.some(([, t]) => st.wide(t, 20, 800) > 138); const rows = long ? q.o.length : Math.ceil(q.o.length / 2); const oh = 58; const y = max(top + 60, hh * 0.24); const th = max(86, st.lines(q.t, 22, 304, 900).length * 30 + 28); const box = 58 + th + rows * (oh + 12) + (quiz.res ? 104 : 14); card(18, y, 364, box); tx(`第 ${quiz.i + 1} 题 / ${quiz.qs.length}`, 38, y + 28, 15, SUB, 'left', 800); if (quiz.got) tx(`已答对 ${quiz.got}`, 362, y + 28, 15, '#2e7d32', 'right', 900); st.wrapTx(q.t, W / 2, y + 48, 304, 23, 16, 5, INK, 'center', 900);
    q.o.forEach(([v, t], i) => { const w = long ? 328 : 158; const x = long ? 36 : 36 + (i % 2) * 170; const yy = y + 52 + th + (long ? i : Math.floor(i / 2)) * (oh + 12); const ok = quiz.res && v === q.a; const bad = quiz.res && quiz.res.v === v && !ok; rr(x, yy, w, oh, 13); ctx.fillStyle = ok ? '#c9efb4' : bad ? '#ffd0c4' : '#fffdf4'; ctx.fill(); ctx.strokeStyle = ok ? '#3f9a35' : bad ? '#d8503a' : '#cba26a'; ctx.lineWidth = 2.5; ctx.stroke(); st.fitTx(t, x + w / 2, yy + oh / 2 + 1, w - 20, 20, INK, 'center', 800); if (!quiz.res) H(x, yy, w, oh, () => answer(v)); });
    if (quiz.res) { const yy = y + 52 + th + rows * (oh + 12); if (!quiz.res.ok && q.why) st.wrapTx(q.why, W / 2, yy - 2, 320, 14, 12.5, 2, SUB, 'center', 700); else tx(quiz.res.ok ? '答对了！' : '没关系，记住正确的', W / 2, yy + 12, 17, quiz.res.ok ? '#2e7d32' : SUB, 'center', 900); big(110, yy + 46, 180, 44, quiz.i + 1 < quiz.qs.length ? '下一题' : '拿祝福', () => { sfx.tap(); quiz.res = null; if (++quiz.i >= quiz.qs.length) endQuiz(); }); }
  }
  const answer = (v) => { const q = quiz.qs[quiz.i]; const ok = v === q.a; quiz.res = { ok, v }; const r = quiz.rec; if (q.q.unit && /^[ce]?\d[ab]\d+$/.test(String(q.q.unit))) { const x = (r.ru[q.q.unit] ||= [0, 0]); x[1]++; if (ok) x[0]++; } if (ok) { quiz.got++; if (q.q.id) r.rightIds.push(q.q.id); sfx.win(); } else { r.wrong.push({ ...q.q, pick: v.slice(0, 60) }); sfx.wrong(); } };
  function shopD() {
    const hh = HH(); const left = balance - g.got.spent; dim(0.66); const y = max(top + 60, hh * 0.22); card(18, y, 364, 166 + shop.goods.length * 96); tx('商人', W / 2, y + 32, 24, INK, 'center', 900); pic('/sprites/ui/btn_sun.webp', 120, y + 62, 22); tx(`你有 ${left} 阳光`, 138, y + 62, 16, INK, 'left', 800); tx('花在这里，现实里能换的就少了', W / 2, y + 86, 13.5, SUB, 'center');
    shop.goods.forEach((o, i) => { const yy = y + 104 + i * 96; rr(34, yy, 332, 84, 13); ctx.fillStyle = '#fffdf4'; ctx.fill(); ctx.strokeStyle = RAR[o.it.rar]; ctx.lineWidth = 3; ctx.stroke(); pic(itemImg(o.it), 78, yy + 42, 60); const [a, b] = itemText(o.it); st.dotTx(a, 118, yy + 29, 128, 17, INK, 'left', 900); st.dotTx(b, 118, yy + 55, 128, 14, SUB); if (o.sold) tx('买了', 308, yy + 43, 17, '#2e7d32', 'center', 900); else big(256, yy + 20, 100, 44, `${o.price}`, () => { o.sold = true; g.got.spent += o.price; g.got.items.push(o.it); sfx.coin(); }, { off: left < o.price }); if (!o.sold) pic('/sprites/ui/btn_sun.webp', 276, yy + 42, 20); }); big(110, y + 106 + shop.goods.length * 96, 180, 44, '走了', () => { shop = null; sfx.tap(); g.leaveRoom(); }, { main: false });
  }
  function pauseD() { const hh = HH(); dim(0.66); const y = hh * 0.26; const own = Object.entries(g.B); const rows = Math.ceil(own.length / 2); card(26, y, 348, 266 + rows * 46); tx('歇一下', W / 2, y + 34, 25, INK, 'center', 900); if (!own.length) tx('打完一间房，能选一个祝福', W / 2, y + 74, 15.5, SUB, 'center'); own.forEach(([key, v], i) => { const x = 46 + (i % 2) * 160; const yy = y + 78 + Math.floor(i / 2) * 46; pic(BLESS[key].img, x + 16, yy, 34); tx(BLESS[key].name, x + 40, yy, 16, INK, 'left', 900); if (v > 1) tx(`${v} 级`, x + 46 + st.wide(BLESS[key].name, 16, 900), yy, 13.5, BLESS_Q[BLESS[key].q], 'left', 900); }); const yb = y + 106 + rows * 46; big(48, yb, 304, 52, '接着打', () => { pause = false; sfx.tap(); }); big(48, yb + 64, 304, 48, '离开', () => { pause = false; close('quit'); }, { main: false }); tx('离开也能带走已经拿到的东西', W / 2, yb + 134, 14, SUB, 'center'); }

  // ---------- 主循环和手指 ----------
  const keysMove = () => { const K = st.keys; const x = (K.has('d') || K.has('arrowright') ? 1 : 0) - (K.has('a') || K.has('arrowleft') ? 1 : 0); const y = (K.has('s') || K.has('arrowdown') ? 1 : 0) - (K.has('w') || K.has('arrowup') ? 1 : 0); return x || y ? [x, y] : null; };
  st.scene = {
    draw(dt) {
      g.resize(HH(), top); T += dt; const hold = pause || document.hidden; if (!hold) { if (stop > 0) stop -= dt; else { const kb = keysMove(); if (kb) { auto = null; g.move(...kb); } else if (joy) g.move(joy.dx, joy.dy); else if (auto && g.phase === 'doors') g.move(auto.x - g.p.x, auto.y - g.p.y); else { auto = null; g.move(0, 0); } if (g.phase !== 'doors') auto = null; g.step(dt); } events(); }
      st.at(k()); world(hold ? 0 : dt); hud(hold ? 0 : dt);
      if (cut > 0) { cut -= dt; const r = cut / 560; const x = r > 0.8 ? (1 - (r - 0.8) / 0.2) : r < 0.2 ? r / 0.2 : 1; const hh = HH(); const y = hh * 0.22; ctx.save(); ctx.globalAlpha = 0.86 * x; ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.moveTo(-10, y - 58); ctx.lineTo(W + 10, y - 92); ctx.lineTo(W + 10, y + 62); ctx.lineTo(-10, y + 92); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 3; ctx.stroke(); ctx.clip(); ctx.globalAlpha = x; pic(FX('fx_speed_lines'), W / 2, y, 460, 220, { a: 0.35 }); { const b = st.img('/sprites/od/cut_burst.webp'); const e = 560 - cut; const f = [70, 210, 350, 500].findIndex((v) => e < v); if (f >= 0 && st.ok(b)) { const [, w, h, ax, ay, c] = BURST; const z = 0.82; ctx.globalAlpha = f === 3 ? (500 - e) / 150 : 1; ctx.drawImage(b, (f % c) * w, Math.floor(f / c) * h, w, h, 150 - ax * z, y - ay * z, w * z, h * z); ctx.globalAlpha = x; } } { const c = st.img(cutKey); const x0 = 112 - (1 - x) * 120; if (/\/od\//.test(cutKey) && st.ok(c)) { const h = 218; const w = (h * c.width) / c.height; ctx.drawImage(c, x0 + 16 - w / 2, y + 104 - h, w, h); } else pic(cutKey, x0, y + 12, 200); } tx(ULT_NAME[g.H.skill] || '大招', 285 + (1 - x) * 120, y, 36, '#fff', 'center', 900, true); ctx.restore(); }
      if (white > 0) { white -= dt; ctx.fillStyle = `rgba(255,250,220,${max(0, white / 260) * 0.7})`; ctx.fillRect(-10, -10, W + 20, HH() + 20); } if (g.paused && g.phase !== 'end') st.hits.length = 0; if (g.phase === 'bless') blessD(dt); if (g.phase === 'quiz') quizD(); if (g.phase === 'shop' && shop) shopD(); if (pause) { st.hits.length = 0; pauseD(); }
      if (fade > 0) { fade -= dt; ctx.fillStyle = `rgba(14,7,3,${max(0, fade / 420)})`; ctx.fillRect(-10, -10, W + 20, HH() + 20); } if (g.phase === 'end') { endT -= dt; if (endT <= 0) close(g.over); }
    },
    down(id, x, y) { if (g.paused || pause) return; const q = k(); joy = { id, x: x / q, y: y / q, dx: 0, dy: 0 }; auto = null; }, move(id, x, y) { if (!joy || joy.id !== id) return; const q = k(); let dx = x / q - joy.x; let dy = y / q - joy.y; const d = hypot(dx, dy); if (d > 48) { joy.x += dx * (1 - 48 / d); joy.y += dy * (1 - 48 / d); dx *= 48 / d; dy *= 48 / d; } joy.dx = dx / 48; joy.dy = dy / 48; }, up(id) { if (joy?.id === id) joy = null; },
    key(c) { if (c === ' ' || c === 'shift') g.dash(); else if (c === 'j' || c === 'e') g.ult(); else if (c === 'k' || c === 'q') g.potion(); else if (c === 'u') g.cast(0); else if (c === 'i') g.cast(1); else if (c === 'escape' || c === 'p') pause = !pause; else if (g.phase === 'bless' && '123'.includes(c)) { const v = g.choices[c - 1]; if (v) g.pick(v); } },
  };
  music(); return { g, st, close, rig, get quiz() { return quiz; }, answer, endQuiz, pause(v) { pause = v; } };
}
