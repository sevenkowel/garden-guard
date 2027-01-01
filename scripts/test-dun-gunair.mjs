// 枪手打不打得到半空的怪（2027-01-01）：node scripts/test-dun-gunair.mjs（约 2 秒，在 check.sh 里）
//   改枪手的站姿、枪口多高、子弹画在哪儿，都只许改画面。规则里子弹的高度（s.z）管着打不打得到半空的怪，改了它孩子就会突然打不着
//   四把枪 × 每一招 × 怪离地几种高度 × 三种远近，打到了几下，要和改站姿以前（952b6858）记下来的一模一样。真的要改规则时，加 --出 打印新的一份，换掉下面的 WAS
//   DUN=别的/public/js/dun 量别的版本
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const at = process.env.DUN ? `${pathToFileURL(path.resolve(process.env.DUN)).href}/` : new URL('../public/js/dun/', import.meta.url).href;
const { makeRun } = await import(`${at}core.js`); const { useCls } = await import(`${at}cls.js`); const { ownSkills } = await import(`${at}data.js`); useCls('gun');
const HIGH = [0, 40, 70, 90, 110, 130, 150, 180, 215, 260]; const FAR = [70, 180, 320]; const GUN = { 左轮: 'katana', 步枪: 'great', 手炮: 'mace', 弩: 'ext' };
const SK = ownSkills(60); const tap = (...l) => (g, i) => { for (const [t, k] of l) if (i === t) g.press(k); }; // 一次只出一枪，不然快慢差一两帧，打几下就会变
const MOVE = { 普攻: tap([2, 'atk']), 后跳: tap([2, 'back'], [6, 'atk']), 大子弹: tap([2, 'back'], [60, 'atk']), 跳: tap([2, 'jump'], [14, 'atk']), 滑铲: tap([2, 'dodge'], [7, 'atk']) };
const NO = new Set(['s9', 'sn', 'ult']); /* 空中支援要先挨一下、狙击要自己瞄，这里放不出来 */ const ALL = [...Object.keys(MOVE), ...SK.filter((k) => !NO.has(k)), 'ult'];
const one = (ty, mv, z, far) => { const g = makeRun({ seed: 7, dun: 'f1', diff: 0, cls: 'gun', easy: 0, room: 0, stat: { lv: 60, aw: 1, atk: 1000, hp: 99999, crit: 0, critD: 60, wtype: ty, sk: Object.fromEntries([...SK, 'ult'].map((k) => [k, { lv: 3 }])), slots: MOVE[mv] ? SK.slice(0, 7) : [mv], pas: {} } });
  g.foes.length = 0; g.boss = null; g.props = []; g.lock = [60, 1500]; g.wave = 9; const h = g.h; Object.assign(h, { x: 400, y: 55, face: 1 }); g.held = {}; g.input = { mx: 0, my: 0 }; const f = g.spawn('grunt', 0, 1); Object.assign(f, { hp: 1e9, max: 1e9 }); g.st = 'fight'; g.ev.length = 0; g.gauge = 100; let n = 0; let used = 0;
  for (let i = 0, rest = 0; i < 300 && rest < 50; i++) { Object.assign(f, { x: 400 + far, y: 55, z, vx: 0, vz: 0, cd: 99, st: z ? 'hurt' : 'move', act: z ? 'float' : '', t: 100, stunD: 1200 }); /* 钉在半空，只看打不打得到 */ h.hp = h.max; if (MOVE[mv]) MOVE[mv](g, i); else { g.held[mv] = i < 60; if (i === 2) g.press(mv); } const was = f.hp; g.step(1 / 60); g.ev.length = 0; if (h.act) used = 1; rest = i < 70 || h.act || g.shots.length || g.later2?.length || g.col ? 0 : rest + 1; if (f.hp < was) { n++; rest = 0; } }
  return [n, used]; };
const now = {}; const idle = []; for (const [nm, ty] of Object.entries(GUN)) for (const mv of ALL) { let u = 0; now[`${nm} ${mv}`] = FAR.map((d) => HIGH.map((z) => { const [n, used] = one(ty, mv, z, d); u |= used; return n > 15 ? 'g' : n.toString(16); }).join('')).join(' '); if (!u) idle.push(`${nm} ${mv}`); }
if (process.argv.includes('--出')) { const out = {}; for (const mv of ALL) { const v = Object.keys(GUN).map((nm) => now[`${nm} ${mv}`]); if (new Set(v).size === 1) out[mv] = v[0]; else Object.keys(GUN).forEach((nm, i) => { out[`${nm} ${mv}`] = v[i]; }); } console.log(JSON.stringify(out, null, 2)); process.exit(0); }
// 改站姿以前记下来的。一串 10 个数是怪离地 0、40、70、90、110、130、150、180、215、260 时打中几下（16 进制），三串是怪在 70、180、320 远；四把枪一样的只写一次
const WAS = {
  "左轮 普攻": "1111111111 1111111111 1111111111",
  "步枪 普攻": "1111111111 1111111111 1111111111",
  "手炮 普攻": "1111111111 1111111111 1111111111",
  "弩 普攻": "2222222222 2222222222 2222222222",
  "后跳": "1111100000 1111100000 1111100000",
  "左轮 大子弹": "1111111111 1111111111 0000000000",
  "步枪 大子弹": "1111111111 1111111111 1111111111",
  "手炮 大子弹": "1111111111 1111111111 0000000000",
  "弩 大子弹": "2222222222 2222222222 0000000000",
  "跳": "1111111000 1111110000 1110000000",
  "滑铲": "1111000000 1111000000 1111000000",
  "s1": "1111000000 2222111100 1111111100",
  "s2": "1111110000 1111110000 1111110000",
  "s6": "5555555500 5555555500 5555555500",
  "s5": "1111111100 1111111100 1111111100",
  "s8": "7777777700 7777777700 7777777700",
  "s4": "1111111100 1111111100 1111111100",
  "s3": "ffffffff00 ffffffff00 0000000000",
  "s0": "3333333300 3333333300 3333333300",
  "s7": "1111111100 1111111100 0000000000",
  "nk": "2222222200 2222222200 2222222200",
  "fg": "5555555500 5555555500 4444444400",
  "ig": "5555555500 5555555500 4444444400",
  "ult": "aaaaaaaa00 aaaaaaaa00 aaaaaaaa00"
};
let bad = 0; for (const [k, v] of Object.entries(now)) { const was = WAS[k] ?? WAS[k.split(' ')[1]]; if (v !== was) { bad++; console.log(`✗ ${k}：以前 ${was}，现在 ${v}`); } } if (idle.length) { bad++; console.log(`✗ 没放出来：${idle.join('、')}`); }
console.log(bad ? `✗ ${bad} 招打不打得到半空的怪，和改站姿以前不一样` : `✓ 四把枪 ${ALL.length} 招，打不打得到半空的怪，和改站姿以前一样（查了 ${Object.keys(now).length * HIGH.length * FAR.length} 种）`); process.exit(bad ? 1 : 0);
