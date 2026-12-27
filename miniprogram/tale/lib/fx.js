// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 木剑传说的招式特效（12-26 用户：放技能没有特效，直接出伤害）。每个招一段：起手 → 飞过去 → 打中那一下才跳数字。
//   只排时间和位置，画在 view.js；图全用现成的（battle/fx_*、招式图标）。每段返回「多少毫秒以后打中」
const P = 'battle/fx_'; const { min, max, floor, sin, cos, atan2, PI } = Math; const fr = (k, n = 4) => Array.from({ length: n }, (_, i) => `${P}${k}_f${i}`); const one = (k) => [P + k]; const mv = (k) => [`tale/mv_${k}`];
// 打中的那几组从第二格开始：第一格只是个小亮点，数字都跳了它还没炸开
export const FR = { hit: fr('hit').slice(1), imp: fr('impact').slice(1), crit: fr('impact_crit').slice(1), boom: fr('explosion').slice(1), wash: fr('wash'), petal: fr('petal_whirl'), bolt: fr('sky_bolt'), crack: fr('earth_crack'), wave: fr('shockwave'), whirl: fr('sk_whirl'), elec: fr('el_electric_hit', 2), ice: fr('el_ice_hit', 2), light: fr('el_light_hit', 2), psn: fr('el_poison_hit', 2), earth: fr('el_earth_hit', 2), fire: fr('el_fire_hit', 2), sound: fr('sound_hit', 2), star: fr('star_hit', 2), guard: fr('shield_bubble', 2), block: fr('shield_hit', 2), poof: one('poof') };
// 我们打中那一下：[哪组图, 多大, 声音, 震多少]
export const HIT = {
  sword: ['hit', 120, 'hit', 4], fly: ['hit', 110, 'hit', 3], charm: ['light', 150, 'crit', 4], wave: ['whirl', 170, 'hit', 6], petal: ['wash', 110, 'hit', 2], twin: ['wash', 160, 'slam', 5], knife: ['elec', 120, 'hit', 3], smoke: ['poof', 90, 'pop', 1], steal: ['star', 120, 'hit', 2], bugs: ['elec', 180, 'boom', 8],
  shot: ['hit', 95, 'hit', 2], multi: ['hit', 95, 'hit', 2], roll: ['imp', 130, 'slam', 5], bub: ['wash', 90, 'pop', 1], daze: ['star', 130, 'pop', 2], team: ['boom', 230, 'boom', 9], item: ['imp', 120, 'hit', 3], cherry: ['boom', 170, 'boom', 6],
};
// 怪的大招和打全部长什么样：[飞过来的图, 宽, 打中, 声音, 怎么来 fly 飞 / fall 从天上掉 / grow 从地里长]
const TH = {
  toadB: [fr('sound_shot', 2), 120, 'sound', 'roar'], strawB: [one('fa_tornado'), 130, 'whirl', 'swing'], snowB: [fr('el_ice_shot', 2), 130, 'ice', 'freeze'], capB: [one('spore_cloud'), 130, 'poof', 'pop'], catB: [fr('wash').slice(0, 2), 170, 'wash', 'slam'], wellB: [fr('wash').slice(0, 2), 140, 'wash', 'slam'], cactB: [fr('el_earth_shot', 2), 120, 'earth', 'slam'],
  clockB: [one('bell_drop'), 130, 'sound', 'clang', 'fall'], gullB: [one('fa_tornado'), 110, 'whirl', 'swing'], octoB: [['ui/wh_envelope'], 64, 'star', 'shoot'], fogB: [one('blizzard'), 170, 'ice', 'freeze'], treeB: [one('ult_vines'), 150, 'crack', 'slam', 'grow'],
  toad: [fr('el_poison_shot', 2), 100, 'psn', 'shoot'], stone: [one('boulder'), 90, 'earth', 'slam'], golem: [one('ult_meteor'), 130, 'boom', 'fire', 'fall'], lob: [fr('wash').slice(0, 2), 120, 'wash', 'slam'], moth: [fr('el_fire_shot', 2), 84, 'fire', 'fire'], lamp1: [fr('el_fire_shot', 2), 84, 'fire', 'fire'], pumpk: [fr('el_fire_shot', 2), 84, 'fire', 'fire'], mage: [fr('el_electric_shot', 2), 84, 'elec', 'thunder'], eel: [fr('el_electric_shot', 2), 84, 'elec', 'thunder'], spore: [one('spore_cloud'), 90, 'psn', 'pop'], drum: [fr('sound_shot', 2), 84, 'sound', 'slam'],
};
const TH0 = [one('boulder'), 76, 'earth', 'slam']; export const themeOf = (k) => TH[k] || TH0;
// 一件特效：d 等多久再出来，T 一共多久；从 x,y 到 x2,y2，arc 往上拱多高；w → w2 变大；aim 头朝着飞的方向；foot 脚踩着 y
export function paintFx(e, pic) {
  if (e.t < 0) return; const p = min(1, e.t / e.T); const z = e.ease === 'in' ? p * p : e.ease === 'out' ? 1 - (1 - p) ** 2 : p; const dx = (e.x2 ?? e.x) - e.x; const dy = (e.y2 ?? e.y) - e.y; const arc = e.arc || 0;
  const a = (e.a ?? 1) * (e.keep ? 1 : p > 0.7 ? (1 - p) / 0.3 : 1) * (e.soft ? min(1, p / 0.2) : 1); const rot = e.aim ? atan2(dy - arc * PI * cos(PI * z), dx || 1e-3) : (e.rot || 0) + (e.spin || 0) * p;
  pic(e.f[min(e.f.length - 1, floor(p * e.f.length))], e.x + dx * z, e.y + dy * z - arc * sin(PI * z), e.w + ((e.w2 ?? e.w) - e.w) * z, { a: max(0, a), rot, foot: e.foot, flip: e.flip });
}
// add 放一件；snd(名字, 等多久)。me 出招的（身子中间）、to 打的那只 [x, y, 宽]、foes 活着的怪、team 站着的伙伴
export function castFx(k, { add, snd, me, to, foes, team, H }) {
  const [x, y] = me; const [fx, fy, fw] = to || [200, H * 0.4, 100]; const near = [fx + (fx > 200 ? -1 : 1) * 34, fy + fw * 0.42 + 44];
  const dash = (stay, more) => ({ x: near[0], y: near[1], out: 230, stay, back: 210, ...more }); const cut = (d, rot, w, flip, f = fr('slash')) => add({ d, T: 230, f, x: fx - 14, y: fy + 8, x2: fx + 12, y2: fy - 4, w: w * 0.7, w2: w, rot, spin: flip ? -0.7 : 0.7, flip, ease: 'out' });
  const fly = (f, w, T, o) => add({ T, f, x, y, x2: fx, y2: fy, w, keep: 1, ...o });
  switch (k) {
    case 'sword': cut(200, -0.5, 150); snd('swing', 180); return { ms: 270, go: dash(170) };
    case 'fly': cut(200, -0.5, 140); cut(390, 0.4, 150, 1); cut(570, 0, 180, 0, fr('slash_crit')); for (const d of [180, 370, 560]) snd('swing', d); return { ms: 270, gap: 190, go: dash(560) };
    case 'charm': fly(mv('charm'), 46, 380, { w2: 74, spin: PI * 4, arc: 60 }); add({ d: 380, T: 620, f: mv('charm'), x: fx, y: fy - fw * 0.22, w: 74, w2: 80 }); snd('shoot', 0); return { ms: 390 };
    case 'wave': add({ T: 620, f: FR.whirl.slice(1, 3), x: x, y: y, x2: 200, y2: fy + 30, w: 90, w2: 250, ease: 'out' }); for (const d of [0, 110, 220]) add({ d, T: 430, f: one('speed_lines'), x: -60, y: fy - 50 + d * 0.5, x2: 460, y2: fy - 60 + d * 0.5, w: 220, a: 0.85, keep: 1 }); snd('swing', 0); snd('skill', 140); return { ms: 470, go: { x: 200, y: y + 10, out: 200, stay: 330, back: 200 } };
    case 'petal': fly(mv('petal'), 34, 340, { w2: 52, arc: 70 }); snd('shoot', 0); return { ms: 345 };
    case 'twin': for (const i of [0, 1]) add({ d: 60 + i * 210, T: 300, f: mv('twin'), x: fx + (i ? 18 : -18), y: fy - 260, x2: fx + (i ? 12 : -12), y2: fy, w: 84, w2: 104, ease: 'in', keep: 1 }); snd('shoot', 0); return { ms: 360, gap: 210 };
    case 'spring': team.forEach(([a, b], i) => { add({ d: i * 50, T: 980, f: mv('spring'), x: a, y: b - 86, y2: b - 78, w: 60, w2: 84, soft: 1 }); add({ d: 300 + i * 50, T: 700, f: one('regen'), x: a, y: b, y2: b - 26, w: 92 }); }); snd('heal', 160); return { ms: 460 };
    case 'fix': team.forEach(([a, b], i) => { add({ d: i * 60, T: 520, f: FR.wash.slice(2), x: a, y: b + 26, w: 70, w2: 118 }); add({ d: 120 + i * 60, T: 900, f: mv('fix'), x: a, y: b + 40, w: 26, w2: 96, foot: 1, ease: 'out' }); add({ d: 340 + i * 60, T: 700, f: one('regen'), x: a, y: b - 6, y2: b - 40, w: 110 }); }); snd('levelup', 260); return { ms: 580 };
    case 'knife': fly(fr('el_electric_shot', 2), 74, 230, { aim: 1 }); snd('shoot', 0); return { ms: 235 };
    case 'smoke': fly(mv('smoke'), 40, 420, { w2: 92, arc: 40 }); for (const i of [0, 1, 2]) add({ d: 380 + i * 60, T: 700, f: one('spore_cloud'), x: fx + (i - 1) * 34, y: fy + (i % 2) * 22 - 10, x2: fx + (i - 1) * 46, w: 60, w2: 108, a: 0.9, soft: 1 }); snd('pop', 0); return { ms: 430 };
    case 'steal': add({ d: 280, T: 820, f: mv('steal'), x: fx, y: fy, x2: x, y2: y - 46, arc: 70, w: 44, w2: 66, ease: 'out' }); snd('swing', 100); return { ms: 260, go: dash(90) };
    case 'bugs': foes.forEach(([a, b, w], i) => { add({ d: 0, T: 900, f: one('ltn_cloud'), x: a, y: b - w * 0.5 - 118, y2: b - w * 0.5 - 108, w: 60, w2: 150, ease: 'out', soft: 1 }); add({ d: 400 + i * 50, T: 460, f: FR.bolt, x: a, y: b + w * 0.55, w: max(170, w * 1.5), foot: 1 }); }); add({ T: 480, f: mv('bugs'), x, y: y - 40, y2: y - 80, w: 30, w2: 76 }); snd('thunder', 380); return { ms: 480 };
    case 'shot': fly(one('pea_shot'), 34, 240, {}); snd('shoot', 0); return { ms: 245 };
    case 'multi': for (const i of [0, 1, 2]) { fly(one('pea_shot'), 32, 240, { d: i * 150, x2: fx + (i - 1) * 14 }); snd('shoot', i * 150); } return { ms: 245, gap: 150 };
    case 'roll': for (const d of [40, 120, 200]) add({ d, T: 380, f: one('dust'), x: x + (near[0] - x) * d / 230, y: y + 30 + (near[1] - y - 30) * d / 230, w: 50, w2: 84, a: 0.85 }); snd('swing', 0); return { ms: 240, go: dash(80, { spin: PI * 4 }) };
    case 'guard': add({ T: 900, f: [...FR.guard, ...FR.guard], x, y, w: 70, w2: 116, ease: 'out' }); add({ T: 760, f: mv('guard'), x, y, y2: y - 14, w: 30, w2: 70, ease: 'out' }); snd('clang', 60); return { ms: 260 };
    case 'dew': for (const i of [0, 1]) add({ d: i * 130, T: 520, f: mv('qi'), x: x + (i ? 14 : -14), y, x2: 40 + i * 25, y2: H - 176, arc: 70, w: 30, w2: 24, keep: 1 }); add({ T: 520, f: mv('dew'), x, y: y - 40, y2: y - 70, w: 34, w2: 66 }); snd('drop', 0); return { ms: 540 };
    case 'warm': add({ T: 900, f: mv('warm'), x, y: y - 60, y2: y - 86, w: 40, w2: 92, spin: 0.5 }); team.forEach(([a, b], i) => { add({ d: 160 + i * 50, T: 800, f: one('aura_sun'), x: a, y: b + 30, w: 60, w2: 120 }); add({ d: 260 + i * 50, T: 700, f: one('regen'), x: a, y: b, y2: b - 26, w: 92 }); }); snd('heal', 120); return { ms: 440 };
    case 'bub': for (const i of [0, 1, 2]) fly(one('hero_bubble'), 16, 400, { w2: 44 - i * 9, arc: 40 + i * 26, x2: fx + (i - 1) * 24, y2: fy + (i - 1) * 14 }); snd('pop', 0); return { ms: 405 };
    case 'daze': fly(mv('daze'), 30, 360, { w2: 76, spin: PI * 3 }); add({ d: 360, T: 760, f: mv('daze'), x: fx, y: fy - fw * 0.5, w: 76, w2: 88, spin: PI * 3 }); snd('skill', 0); return { ms: 365 };
    default: return { ms: 260 };
  }
}
export function teamFx({ add, snd, foes, team, H }) { // 一起上：四个人蹦到中间，手叠手亮一下，再全体砸下去
  const y = H * 0.5; add({ T: 760, f: mv('team'), x: 200, y, w: 60, w2: 190, ease: 'out' }); team.forEach(([a, b], i) => add({ d: i * 40, T: 460, f: fr('star_shot', 2), x: a, y: b, x2: 200, y2: y, w: 60, aim: 1, keep: 1 }));
  foes.forEach(([a, b], i) => { for (const n of [0, 1, 2]) add({ d: 480 + n * 70 + i * 30, T: 260, f: fr('star_shot', 2), x: 200, y, x2: a + (n - 1) * 22, y2: b, w: 84, aim: 1, keep: 1 }); add({ d: 760, T: 620, f: FR.petal, x: a, y: b, w: 170, w2: 240, spin: 1 }); }); snd('fusion', 0); snd('skill', 460); return 780;
}
export function itemFx(item, icon, u, { add, snd, me, to, eat, foes, team }) {
  const [x, y] = me; if (u.hurt) { for (const [a, b] of u.all ? foes : [to]) add({ T: 380, f: [icon], x, y, x2: a, y2: b, arc: 110, w: 34, w2: 46, spin: PI * 4, keep: 1 }); snd('swing', 0); return 385; }
  for (const [a, b] of u.full ? team : [eat || me]) { add({ T: 760, f: [icon], x: a, y: b - 40, y2: b - 74, w: 30, w2: 52 }); add({ d: 200, T: 700, f: one('regen'), x: a, y: b, y2: b - 26, w: 92 }); } snd('heal', 160); return 360;
}
// 怪出招。hits：这一下打到的伙伴 [x, y]；返回打中要等多久、要不要自己扑过去、打中用哪组图
export function foeFx(f, act, { add, snd, me, hits, H }) {
  const [x, y, w] = me; const [shot, sw, hk, sd, how] = themeOf(f.k); const h0 = hits[0] || [200, H - 260];
  const send = ([a, b], d, T, z) => { if (how === 'fall') add({ d, T, f: shot, x: a, y: b - 330, x2: a, y2: b - 10, w: z, ease: 'in', keep: 1 }); else if (how === 'grow') add({ d, T: T + 420, f: shot, x: a, y: b + 44, w: z * 0.3, w2: z, foot: 1, ease: 'out' }); else add({ d, T, f: shot, x, y, x2: a, y2: b, w: z * 0.7, w2: z, aim: !!shot[1] && !/wash/.test(shot[0]), spin: /boulder|envelope/.test(shot[0]) ? PI * 3 : 0, ease: 'in', keep: 1 }); };
  if (act === 'hit') { snd('swing', 120); return { ms: 250, go: { x: h0[0], y: h0[1] - 34, out: 230, stay: 90, back: 230 }, hit: ['imp', 110, 'hit', 5] }; }
  if (act === 'big') { add({ T: 460, f: one('sk_charge'), x, y: y + w * 0.3, w: w * 0.9, w2: w * 1.45, soft: 1 }); const n = /envelope/.test(shot[0]) ? 5 : 1; for (let i = 0; i < n; i++) send([h0[0] + (i - (n - 1) / 2) * 16, h0[1]], 300 + i * 55, 380, sw * (n > 1 ? 1 : 1.35)); snd('roar', 0); snd(sd, 420); return { ms: 690 + (n - 1) * 30, hit: [hk, 230, 'boom', 12], more: 'crit' }; }
  if (act === 'all') { add({ T: 460, f: FR.wave, x, y: y + w * 0.42, w: w * 1.2, w2: w * 2.2 }); hits.forEach((q, i) => send(q, 160 + i * 50, 320, sw * 0.72)); snd(sd, 200); return { ms: 490, gap: 60, hit: [hk, 120, 'hit', 6] }; }
  if (act === 'poison') { add({ T: 360, f: fr('el_poison_shot', 2), x, y, x2: h0[0], y2: h0[1], w: 90, aim: 1, keep: 1 }); snd('shoot', 0); return { ms: 365, hit: ['psn', 130, 'hit', 3] }; }
  if (act === 'charge') { for (const i of [0, 1]) add({ d: i * 260, T: 560, f: one('sk_charge'), x, y: y + w * 0.3, w: w * 0.8, w2: w * 1.5, soft: 1 }); snd('roar', 0); return { ms: 660 }; }
  if (act === 'curl') { add({ T: 760, f: [...FR.guard, ...FR.guard], x, y, w: w * 0.9, w2: w * 1.35, ease: 'out' }); snd('clang', 0); return { ms: 380 }; }
  if (act === 'fog') { for (let i = 0; i < 5; i++) add({ d: i * 60, T: 800, f: FR.poof, x: x + (i - 2) * w * 0.16, y: y + (i % 2 ? -1 : 1) * 16, x2: x + (i - 2) * w * 0.3, w: w * 0.4, w2: w * 0.9, a: 0.92, soft: 1 }); snd('pop', 0); return { ms: 460 }; }
  if (act === 'charm') { add({ T: 760, f: one('hex_mark'), x, y: y - w * 0.4, w: 50, w2: 110, spin: PI * 3, soft: 1 }); snd('skill', 0); return { ms: 420 }; }
  if (act === 'mend') { add({ T: 900, f: one('aura_ring_heal'), x, y: y + w * 0.4, w: w * 0.8, w2: w * 1.4 }); add({ d: 80, T: 900, f: one('regen'), x, y, y2: y - 34, w: w * 1.1 }); return { ms: 340 }; }
  return { ms: 320 };
}
// 一场要用到的图，开打时先下好，第一下就看得见
export const warmFx = (moves, foes) => { const l = ['slash', 'regen', 'poof', 'sk_charge', 'aura_ring_heal', 'hex_mark'].map((k) => P + k); const got = (f) => l.push(...f); const probe = { add: (e) => got(e.f), snd() {}, me: [0, 0, 90], to: [0, 0, 90], foes: [[0, 0, 90]], team: [[0, 0]], hits: [[0, 0]], H: 800 };
  for (const k of moves) { castFx(k, probe); if (HIT[k]) got(FR[HIT[k][0]]); } teamFx(probe); for (const f of foes) for (const [a] of f.plan) { const r = foeFx(f, a, probe); if (r.hit) got(FR[r.hit[0]]); } for (const k of ['boom', 'imp', 'guard', 'block', 'light', 'star']) got(FR[k]); return [...new Set(l)]; };
