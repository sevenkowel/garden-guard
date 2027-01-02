// 二十四个被动，一个一个摆给人看（2027-01-02）：同一个场面，先「没学」再「学满」。看画面（pas-film.mjs）、技能页的小动画都用这一份
//   ty 手里拿哪种（kat 太刀这些的代号是 katana / great / mace / ext）；n 几帧；x 人站哪；boss 打大王；pre 摆怪；each 每一帧做什么；cut 排图看哪一段；from 技能页的小动画从第几帧开始（一共 120 帧），vw 拍多宽、dx 人离左边多远；vs 左边没学、右边学满一起放（t 底下数什么：dmg 伤害、n 打中几枪）；say 一句话告诉人看哪里
const put = (g, d, y = 50, k = 'grunt', o = {}) => { g.lock ||= [0, 1200]; const f = g.spawn(k, 0, 1); Object.assign(f, { x: g.h.x + d, y, z: 0, st: 'move', act: '', hp: 1e6, max: 1e6, cd: 1e9, face: d > 0 ? -1 : 1, ...o }); return f; };
const at = (i, l, V) => { const k = l.find(([t]) => t === i); if (k) V.press(k[1]); }; const joy = (V, x, y = 0) => { V.joy.id = x || y ? 'demo' : null; V.joy.dx = x; V.joy.dy = y; };
const hitOn = (i, V, t = 4, from = 10) => { if (i > from && i % t === 0) V.press('atk'); }; const pin = (g, a, b) => { for (const f of g.foes) { if (b != null && f.x > b) f.x = b; if (f.x < a) f.x = a; } };
const hurt = (g, d = 60, k = 'grunt') => { const f = put(g, d, 50, k); f.cd = 0; return f; };
const poor = (g, l) => { for (const f of g.foes) f.hp = f.max * l; };
const boss = (g, x = 560) => { const b = g.boss; Object.assign(b, { x, y: 50, st: 'move', act: '', hp: 1e7, max: 1e7, cd: 1e9 }); g.h.y = 50; };
const calm = (g) => { if (g.boss) { g.boss.cd = 1e9; if (g.boss.st === 'atk') g.boss.st = 'move'; } };
export const SC = {
  // ---------- 剑客 ----------
  whet: { vs: { vw: 214, dx: 52, t: 'dmg' }, n: 150, x: 400, pre: (g) => { put(g, 82); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 500); }, cut: [20, 110], say: '看怪头上的数字变大' },
  crit: { from: 24, n: 260, x: 400, pre: (g) => { put(g, 82); put(g, 104, 66); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 520); }, cut: [30, 150], say: '等一道金光，数字翻倍' },
  wave: { vw: 440, dx: 90, from: 30, n: 230, x: 300, pre: (g) => { put(g, 84); put(g, 210, 64); put(g, 270, 36); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 590); }, cut: [20, 130], say: '挥剑有机会，一大道剑气飞出去' },
  leech: { from: 14, n: 260, x: 400, pre: (g) => { for (const d of [80, 104, 128]) put(g, d, 40 + (d % 30), 'grunt', { hp: 1500, max: 3000 }); g.h.hp = g.h.max * 0.45; }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 540); if (i === 120) for (const d of [70, 110]) put(g, d, 46 + d / 10, 'grunt', { hp: 1500, max: 3000 }); }, cut: [20, 140], say: '打倒一只，红光飞回来' },
  rage: { from: 100, n: 260, x: 400, pre: (g) => { put(g, 84); g.h.hp = g.h.max * 0.9; }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 505); g.h.hp = g.h.max * Math.max(0.12, 0.9 - i * 0.0045); }, cut: [60, 200], say: '血越来越少，剑越来越红' },
  scar: { from: 20, n: 240, x: 400, pre: (g) => { put(g, 84); put(g, 112, 66); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 520); }, cut: [20, 140], say: '剑痕一道道变多，突然裂开' },
  shade: { vw: 400, dx: 130, from: 170, n: 420, x: 400, pre: (g) => { put(g, 84); put(g, 116, 66); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 525); }, cut: [150, 290], say: '砍 10 下，影子出来一起砍' },
  swords: { vw: 440, dx: 150, from: 24, n: 300, x: 330, pre: (g) => { put(g, 150, 50.6, 'grunt'); put(g, 220, 64); put(g, 262, 36); g.way.swords = 5; }, each: (i, g, V) => { if (i === 12) g.way.swords = 6; /* 攒满那一下 */ if (i > 200) hitOn(i, V); pin(g, 0, 600); if (i === 50) g.press('swords'); }, cut: [44, 140], say: '攒满 6 把，按「万剑」一起飞出去' },
  wanhold: { vw: 440, dx: 150, n: 300, x: 330, pre: (g) => { put(g, 150, 50.6, 'grunt'); put(g, 220, 64); put(g, 262, 36); g.way.swords = 6; }, each: (i, g) => pin(g, 0, 600), cut: [200, 210], say: '攒满了不放：平时浮着的样子' },
  wanholdboss: { boss: 1, vw: 440, dx: 150, n: 300, x: 380, pre: (g) => { g.way.swords = 6; }, each: () => {}, cut: [200, 210], say: '攒满了不放：大王场的深色地面' },
  wanboss: { boss: 1, vw: 440, dx: 150, from: 24, n: 300, x: 380, pre: (g) => { g.way.swords = 6; }, each: (i, g) => { if (i === 50) g.press('swords'); }, cut: [44, 140], say: '打大王：大剑插在它身后' },
  wanleft: { vw: 440, dx: 150, n: 300, x: 620, pre: (g) => { put(g, -96); put(g, -170, 64); put(g, -230, 36); g.h.face = -1; g.way.swords = 6; }, each: (i, g) => { if (i === 50) g.press('swords'); }, cut: [44, 140], say: '朝左放' },
  shadewall: { n: 300, x: 560, pre: (g) => { g.lock = [40, 960]; g.h.x = 830; put(g, 84); put(g, 110, 66); g.way.shade = 8; }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 940); }, cut: [20, 200], say: '怪贴着墙，影子贴着怪的后沿站' },
  shadeturn: { n: 300, x: 480, pre: (g) => { put(g, 84, 50, 'grunt', { hp: 9000 }); put(g, -100); g.way.shade = 8; }, each: (i, g, V) => { if (!g.foes.some((f) => !f.dead && f.x > g.h.x)) { g.h.face = -1; if (i % 9 === 0) joy(V, -1); else joy(V, 0); } hitOn(i, V); }, cut: [20, 200], say: '右边的打死了，转身打左边的，影子跳过去' },
  // ---------- 格斗家 ----------
  iron: { n: 260, x: 420, pre: (g) => { hurt(g, 62); hurt(g, -60); }, each: (i, g) => { for (const f of g.foes) if (f.st !== 'atk' && f.cd > 0.5 && i % 70 === 0) f.cd = 0; g.h.hp = Math.max(g.h.hp, g.h.max * 0.3); }, cut: [10, 130], say: '挨打时闪一下铁光，掉血变少' },
  crack: { n: 260, x: 400, pre: (g) => { put(g, 64); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 480); }, cut: [20, 150], say: '裂纹变多，最后碎开' },
  combo: { from: 130, n: 420, x: 400, pre: (g) => { put(g, 64); put(g, 88, 64); put(g, 92, 38); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 490); }, cut: [240, 360], say: '数字变黄变红，越打越快' },
  godstep: { vw: 400, dx: 150, from: 20, n: 240, x: 160, pre: (g) => { put(g, 420); }, each: (i, g, V) => { const f = g.foes[0]; const d = f.x - g.h.x; joy(V, i < 200 && d > 74 ? 44 : 0); if (d < 84 && i % 4 === 0) V.press('atk'); if (i === 238) joy(V, 0); }, cut: [20, 130], say: '跑过去的第一下，砰地撞上' },
  stand: { vw: 420, dx: 190, from: 14, n: 240, x: 420, pre: (g) => { hurt(g, 58); put(g, -62); put(g, 96, 66); g.h.hp = 1; }, each: (i, g, V) => { if (i > 60) hitOn(i, V); }, cut: [6, 120], say: '血打光了，也不倒下' },
  blast: { from: 45, n: 260, x: 400, pre: (g) => { put(g, 64); put(g, 104, 68); put(g, 112, 34); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 512); }, cut: [30, 150], say: '第 4 拳，砰砰炸开两下' },
  chain: { vw: 420, dx: 80, from: 8, n: 230, x: 330, pre: (g) => { for (const d of [62, 120, 170, 220, 268]) put(g, d, 50 + ((d * 7) % 13) - 6); }, each: (i, g, V) => at(i, [[16, 's2'], [110, 's1']], V), cut: [10, 110], say: '踢飞一只，撞倒一排' },
  wargod: { vw: 500, dx: 210, from: 300, n: 620, x: 400, pre: (g) => { put(g, 64); put(g, 100, 68); put(g, 112, 34); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 512); }, cut: [300, 450], say: '打完 3 套，武神出来' },
  // ---------- 枪手 ----------
  quick: { vs: { vw: 232, dx: 46, t: 'n' }, n: 240, x: 240, pre: (g) => { put(g, 112); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 355); }, cut: [30, 130], say: '子弹连成一串' },
  pierce: { vw: 470, dx: 70, n: 240, x: 200, pre: (g) => { for (const d of [150, 200, 250, 300]) put(g, d, 50 + ((d / 50) % 2) * 8); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 505); }, cut: [20, 120], say: '后面的怪也跳数字' },
  hop: { vw: 460, dx: 70, n: 260, x: 220, pre: (g) => { put(g, 170); put(g, 250, 84); put(g, 260, 22); put(g, 330, 50); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 555); }, cut: [20, 140], say: '金色子弹弹来弹去' },
  shield: { from: 205, n: 520, x: 420, pre: (g) => { g.h.hp = g.h.max * 0.8; }, each: (i, g) => { if (i === 240) hurt(g, 62); if (i > 240) for (const f of g.foes) if (f.st !== 'atk' && i % 60 === 0) f.cd = 0; }, cut: [205, 330], say: '护盾长出来，替你挡一下' },
  bull: { vw: 400, dx: 90, n: 260, x: 240, pre: (g) => { put(g, 190); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 440); }, cut: [20, 140], say: '怪头上出现靶心' },
  missile: { vw: 460, dx: 90, n: 300, x: 220, pre: (g) => { put(g, 170); put(g, 270, 80); put(g, 300, 24); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 530); }, cut: [110, 240], say: '导弹拐弯追过去' },
  elem: { vw: 400, dx: 90, n: 240, x: 240, pre: (g) => { put(g, 170); put(g, 220, 66); g.h.hp = g.h.max * 0.5; }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 460); }, cut: [20, 140], say: '子弹换颜色' },
  arsenal: { vw: 520, dx: 140, n: 900, x: 240, pre: (g) => { put(g, 180); put(g, 250, 74); put(g, 270, 30); }, each: (i, g, V) => { hitOn(i, V); pin(g, 0, 515); }, cut: [480, 620], say: '大炮咔咔展开' },
};
export const SL = { sword: ['s1', 's2', 's3', 's5', 's6', 's8', 's4'], fist: ['s1', 's2', 's3', 's5', 's0', 'flash', 'cradle'], gun: ['s2', 's5', 's4', 's3', 's7', 's0', 's1'] };
/** 把这一关换成这个场面：怪清空、人站好、冷却清零 */
export const set = (k, g) => { const c = SC[k]; if (!c.boss) { g.foes = []; g.wave = 99; } g.lock = c.boss ? [0, 1040] : [40, 960]; Object.assign(g.h, { x: c.x, y: 50, face: 1, act: '', st: '' }); for (const q in g.cd) g.cd[q] = 0; if (c.boss) boss(g); c.pre(g); };
export const step = (k, i, g, V) => { if (!i) joy(V, 0); /* 上一段推着的摇杆先松开 */ calm(g); SC[k].each(i, g, V); }; export { put, boss, poor };
