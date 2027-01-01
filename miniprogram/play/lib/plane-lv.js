// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园飞行队的 50 关（12-26 重排）：十个地方，一个地方五关，前四关打精英，第五关打那里的 Boss。怎么打在 plane.js，这里只排
//   一关写成「队形|机关|Boss」。队形、机关的名字见下面 build，Boss：e0～e4 是五种飞机的精英版，fly 是那里的大怪鸟，m 开头是请来的老 Boss，end 是那里的 Boss
import { rng, soft } from './kit.js'; import { posePics } from './boss-act.js';
const Z = (n) => `/sprites/zombies/boss_${n}.webp`; const D = (n) => `/sprites/dungeon/mob_${n}.webp`;
// pat：平时轮着用的招；ult：大招；ride：不会飞的站在飞盘上
const E = [
  { n: '木板机王', cell: 0, pat: ['aim', 'rain', 'fan'], ult: 'rocks' },
  { n: '红闪电机王', cell: 1, pat: ['snipe', 'fan', 'aim'], ult: 'dash' },
  { n: '铁壳机王', cell: 2, pat: ['rain', 'ring', 'drop'], ult: 'beam' },
  { n: '炸弹气球王', cell: 3, pat: ['drop', 'ring', 'fan'], ult: 'wave' },
  { n: '飞碟王', cell: 4, pat: ['spiral', 'snipe', 'ring'], ult: 'spin' },
];
const M = {
  giant: { n: '草坪巨人', img: ['giant', 'giant_b'], ride: 1, pat: ['drop', 'fan', 'ring'], ult: 'rocks' }, kraken: { n: '海怪大王', img: ['kraken', 'kraken_b'], ride: 1, pat: ['flower', 'rain', 'snipe'], ult: 'wave' },
  hanba: { n: '火角大王', img: ['hanba', 'hanba_b'], ride: 1, pat: ['fan', 'drop', 'ring'], ult: 'rocks' }, batking: { n: '蝙蝠王', img: ['batking', 'batking_b'], pat: ['adds', 'fan', 'flower'], ult: 'dash' },
  curlhorn: { n: '弯角大王', img: ['curlhorn', 'curlhorn_b'], ride: 1, pat: ['fan', 'drop', 'snipe'], ult: 'rocks' }, mech: { n: '铁甲大王', img: ['mech', 'mech_b'], ride: 1, pat: ['snipe', 'rain', 'ring'], ult: 'beam' },
  clipper: { n: '钳钳大王', img: ['clipper', 'clipper_b'], ride: 1, pat: ['spiral', 'fan', 'adds'], ult: 'spin' }, houqing: { n: '黄符大王', img: ['houqing', 'houqing_b'], ride: 1, pat: ['ring', 'flower', 'aim'], ult: 'bolt' },
  yinggou: { n: '紫翼大王', img: ['yinggou', 'yinggou_b'], pat: ['flower', 'snipe', 'adds'], ult: 'dash' }, bluemail: { n: '蓝甲大王', img: ['bluemail', 'bluemail_b'], ride: 1, pat: ['spiral', 'snipe', 'ring'], ult: 'beam' },
};
export const REG = [
  { n: '金色麦田', sky: ['day', 'hard_day'], fly: [D('orchard_hornet'), '大马蜂'], foes: [0, 0, 1], end: { n: '怪物大飞艇', ship: 1, pat: ['aim', 'rain', 'ring'], ult: ['beam', 'adds2'] }, lv: ['line pair|cargo|e0', 'vee line|rock|fly', 'snake cross|cargo gate|e1', 'pair uturn|swarm rock|mgiant', 'vee snake|cargo gate|end'] },
  { n: '泳池湾', sky: ['pool', 'hard_pool'], fly: [D('beach_gull'), '海鸥'], foes: [0, 1, 2], end: { n: '台风鲨鱼船长', img: ['shark_captain_a', 'shark_captain_b'], ride: 1, pat: ['fan', 'rain', 'drop'], ult: ['wave', 'storm'] }, lv: ['cross vee|mine|e2', 'uturn pair|swarm mine|fly', 'loop line|tank cargo|e3', 'snake hover|mine swarm|mkraken', 'loop cross|mine tank|end'] },
  { n: '大沙海', sky: ['tomb', 'hard_tomb'], fly: ['/sprites/zombies/mon_rocketbug_a.webp', '火箭虫'], foes: [0, 2, 3], end: { n: '沙暴法老', img: ['sand_pharaoh_a', 'sand_pharaoh_b'], pat: ['spiral', 'fan', 'snipe'], ult: ['storm', 'rocks'] }, lv: ['line hover|tank|e4', 'vee rush|wind|fly', 'cross uturn|tank gate|e0', 'pair loop|wind cargo|mhanba', 'snake rush|tank wind|end'] },
  { n: '月光林', sky: ['night', 'hard_night'], fly: [D('moon_owl'), '猫头鹰'], foes: [1, 2, 3], end: { n: '红月狼王', img: ['wolf_king_a', 'wolf_king_b'], ride: 1, pat: ['snipe', 'fan', 'adds'], ult: ['dash', 'bolt'] }, lv: ['snake pair|rock swarm|e1', 'cross hover|ace|fly', 'loop vee|rock mine|e2', 'rush uturn|swarm ace|mbatking', 'hover snake|ace rock|end'] },
  { n: '恐龙谷', sky: ['kaiju', 'hard_kaiju'], fly: [D('lava_moth'), '火蛾'], foes: [0, 2, 4], end: { n: '火山双头龙', img: ['twin_dragon_a', 'twin_dragon_b'], ride: 1, pat: ['fan', 'flower', 'drop'], ult: ['rocks', 'beam'] }, lv: ['vee cross|rock tank|e3', 'line loop|gate rock|fly', 'hover rush|tank cargo|e4', 'uturn snake|rock gate|mcurlhorn', 'loop hover|rock tank|end'] },
  { n: '雷雨云', sky: ['hard_day', 'hard_day'], fly: ['/sprites/battle/zombie_bat.webp', '扑翅怪'], foes: [1, 3, 4], end: { n: '雷公稻草王', img: ['scarecrow_king_a', 'scarecrow_king_b'], ride: 1, pat: ['ring', 'snipe', 'rain'], ult: ['bolt', 'storm'] }, lv: ['rush pair|bolt|e0', 'snake cross|bolt swarm|fly', 'vee hover|wind bolt|e1', 'loop uturn|bolt ace|mmech', 'cross rush|bolt wind|end'] },
  { n: '荆棘园', sky: ['nm_day', 'nm_night'], fly: [D('mush_bat'), '蘑菇蝙蝠'], foes: [1, 2, 4], end: { n: '荆棘女王', img: ['thorn_queen_a', 'thorn_queen_b'], pat: ['flower', 'ring', 'adds'], ult: ['spin', 'adds2'] }, lv: ['hover snake|gate mine|e2', 'pair rush|swarm gate|fly', 'uturn loop|mine tank|e3', 'cross vee|gate ace|mclipper', 'snake hover|mine gate|end'] },
  { n: '深海', sky: ['nm_pool', 'hard_pool'], fly: ['/sprites/zombies/mon_flyfish_a.webp', '飞鱼'], foes: [2, 3, 4], end: { n: '深海灯笼鱼王', img: ['angler_king_a', 'angler_king_b'], pat: ['flower', 'fan', 'rain'], ult: ['wave', 'beam'] }, lv: ['uturn line|mine cargo|e4', 'loop rush|mine swarm|fly', 'cross snake|tank mine|e0', 'hover pair|swarm bolt|mhouqing', 'vee loop|mine ace|end'] },
  { n: '石头冥殿', sky: ['nm_tomb', 'nm_tomb'], fly: ['/sprites/zombies/mon_pillow_ghost_a.webp', '小幽灵'], foes: [1, 3, 4], end: { n: '玉石龙', img: ['jade_dragon_a', 'jade_dragon_b'], pat: ['spiral', 'snipe', 'flower'], ult: ['bolt', 'spin'] }, lv: ['rush cross|gate tank|e1', 'snake uturn|ace gate|fly', 'loop vee|bolt gate|e2', 'hover rush|gate swarm|myinggou', 'cross snake|gate bolt|end'] },
  { n: '熔岩星球', sky: ['nm_kaiju', 'hard_kaiju'], fly: ['/sprites/zombies/mon_meteor_a.webp', '小陨石怪'], foes: [2, 3, 4], end: { n: '星核机甲王', img: ['core_mech_a', 'core_mech_b'], ride: 1, pat: ['spiral', 'snipe', 'ring', 'flower'], ult: ['beam', 'rocks', 'spin'] }, lv: ['loop hover|rock bolt|e3', 'rush snake|ace mine|fly', 'uturn vee|tank rock|e4', 'cross loop|bolt gate|mbluemail', 'rush hover|rock bolt|end'] },
];
const EV = { cargo: '运输机来了', rock: '石头雨', gate: '铁墙挡路', swarm: '一大群飞过来了', mine: '水雷阵', tank: '地面有炮车', wind: '大风吹过来了', ace: '王牌小队', bolt: '小心打雷' };
export const LV = REG.length * 5;
export const regionOf = (lv) => REG[Math.min(REG.length - 1, Math.floor((lv - 1) / 5))];
// 一关：L 难度（后面慢慢爬）、list 按时间排好的出场单、boss
export function build(lv) {
  const g = regionOf(lv); const i = (lv - 1) % 5; const [forms, evs, bk] = g.lv[i].split('|').map((s) => s.split(' ')); const R = rng(lv * 131 + 7); const L = soft(lv, 18, 0.5); const list = []; const put = (t, o) => list.push({ t, ...o }); let a = 1500; let n = 0;
  const kind = () => { const m = Math.min(g.foes.length, 1 + Math.floor(n / 3)); return g.foes[Math.floor(R() * m)]; };
  // 一队：名字 → 几架、从哪儿来、怎么飞（mv）
  const wave = (f) => {
    const k = kind(); const c = [5, 5, 3, 3, 2][k] + (L > 10 && k < 3 ? 1 : 0); const x = 60 + R() * 280; const s = R() < 0.5 ? 1 : -1; n++;
    for (let j = 0; j < c; j++) { const u = (j - (c - 1) / 2);
      if (f === 'line') put(a + j * 330, { k, x }); else if (f === 'pair') put(a + (j >> 1) * 460, { k, x: 200 + (j % 2 ? 1 : -1) * (70 + (n % 3) * 32) }); else if (f === 'vee') put(a + Math.abs(u) * 260, { k, x: 200 + u * 56 });
      else if (f === 'snake') put(a + j * 260, { k, x: 200, mv: 'snake', p: s }); else if (f === 'cross') put(a + j * 340, { k, x: j % 2 ? -40 : 440, y: 60 + j * 34, mv: 'cross', p: j % 2 ? 1 : -1 }); else if (f === 'uturn') put(a + j * 300, { k, x: s > 0 ? 60 : 340, mv: 'uturn', p: s });
      else if (f === 'loop') put(a + j * 280, { k, x: 200 - s * 60, mv: 'loop', p: s }); else if (f === 'hover') put(a + j * 200, { k: k === 1 ? 2 : k, x: 200 + u * 72, mv: 'hover', p: j % 2 }); else if (f === 'rush') put(a + j * 420, { k: j % 2 ? k : 1, x: 50 + R() * 300 });
    }
    a += Math.max(2300, 3300 - L * 30) + (k > 2 ? 500 : 0);
  };
  const event = (e) => {
    put(a, { say: EV[e] }); a += 900;
    if (e === 'cargo') { put(a, { k: 9, x: -60, y: 130, mv: 'cross', p: 1 }); wave(forms[0]); a += 1200; }
    else if (e === 'rock') { for (let j = 0; j < 16 + L * 0.4; j++) put(a + j * 520, { k: 7, x: 30 + R() * 340 }); a += 9500; }
    else if (e === 'mine') { for (let r = 0; r < 5; r++) { const hole = Math.floor(R() * 6); for (let j = 0; j < 7; j++) if (j !== hole && j !== hole + 1) put(a + r * 2100, { k: 8, x: 32 + j * 56 }); } a += 11500; }
    else if (e === 'gate') { for (let r = 0; r < 4; r++) { const hole = 1 + Math.floor(R() * 6); for (let j = 0; j < 8; j++) put(a + r * 2700, { k: 6, x: 25 + j * 50, p: j === hole ? 1 : 0 }); } a += 11500; }
    else if (e === 'tank') { for (let j = 0; j < 7; j++) put(a + j * 1500, { k: 10, x: [70, 330, 200, 110, 290, 70, 330][j] }); a += 3000; wave(forms[1] || forms[0]); a += 3500; }
    else if (e === 'swarm') { for (let j = 0; j < 26; j++) { const s = j < 13 ? 1 : -1; put(a + j * 330, { k: 5, x: s > 0 ? 90 : 310, mv: j % 13 < 7 ? 'snake' : 'uturn', p: s }); } a += 10500; }
    else if (e === 'ace') { for (let r = 0; r < 4; r++) for (let j = 0; j < 3; j++) put(a + r * 2300 + j * 190, { k: 1, x: [90, 310, 200, 200][r] + (j - 1) * 54, ace: 1 }); a += 9500; }
    else if (e === 'wind') { put(a, { wind: R() < 0.5 ? 1 : -1, ms: 9500 }); wave(forms[0]); wave(forms[1] || forms[0]); a += 2500; }
    else if (e === 'bolt') { for (let r = 0; r < 6; r++) { const c = Math.floor(R() * 5); put(a + r * 1700, { bolt: c }); put(a + r * 1700, { bolt: (c + 2 + Math.floor(R() * 2)) % 5 }); } wave(forms[0]); a += 8000; }
    a += 600;
  };
  const f = (j) => forms[j % forms.length]; const m = 5 + Math.min(2, Math.floor(lv / 8)); let q = 0;
  for (let j = 0; j < m; j++) wave(f(q++)); event(evs[0]); for (let j = 0; j < m; j++) wave(f(q++)); if (evs[1]) event(evs[1]); else wave(f(q++)); for (let j = 0; j < (i === 4 ? 3 : 4); j++) wave(f(q++)); put(a, { gift: 1 }); a += 3800;
  const b = bk[0]; const end = b === 'end'; const def = end ? { ...g.end, final: 1 } : b === 'fly' ? { n: `${g.fly[1]}王`, pic: g.fly[0], pat: ['adds', 'fan', 'flower'], ult: 'dash' } : b[0] === 'm' ? M[b.slice(1)] : E[Number(b[1])];
  const extra = ['ring', 'snipe', 'flower', 'spiral', 'drop'][Math.floor(lv / 5) % 5]; const pat = lv > 5 && !end && !def.pat.includes(extra) ? [...def.pat, extra] : def.pat;
  const boss = { ...def, pat, ult: [].concat(def.ult), imgs: def.img ? def.img.map(Z) : def.pic ? [def.pic] : [] };
  list.sort((p, z) => p.t - z.t); return { lv, L, g, i, list, bossAt: a, boss, name: `${g.n} ${i + 1}`, end };
}
// 这一关要先下好的图
export const picsOf = (lv) => { const x = build(lv); return [...new Set([...x.g.sky.slice(0, x.end ? 2 : 1).map((k) => `/sprites/play/sky_${k}.webp`), x.g.fly[0], ...x.boss.imgs, ...(x.boss.img ? posePics(x.boss) : [])])]; };
