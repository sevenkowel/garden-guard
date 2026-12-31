// 原创名字（2.34，在 check.sh 里）：别人作品里的名字不许再出现在给人看的字里；敌人叫「怪物」，坏习惯变的小怪叫「捣蛋虫」（用户 2026-12-27 定）
// 换过哪些、为什么换：docs/功能/原创清单.md。node scripts/test-own.mjs
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { ZOMBIES, ZTYPES, SKINS, SKIN_SERIES, PLANTS, BADGES, TITLES, BOSSES } from '../public/js/data.js';
import { THEMES } from '../public/js/dgcore.js'; import { habitName, ownName } from '../public/js/foes.js'; import { EVO_OLD, OWN_ART, ownArt } from '../public/js/redraw.js'; import { oldVoices } from './voice-old.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)); const bad = [];

// 一、别人作品的名字（清单里「必须改」那一档）
export const NAMES = `奥特曼 奥特之 赛罗 迪迦 戴拿 盖亚奥 雷欧奥 钳子星人 岩拳怪兽 角龙怪兽 黑角魔王 哥莫拉 巴尔坦 雷德王 杰顿
斗罗大陆 封号斗罗 魂环 武魂 唐三 小舞 蓝银皇 昊天锤 擎天柱 大黄蜂 威震天 变形金刚 高达 钢铁侠 初号机 葫芦娃 葫芦七兄弟 七龙珠 孙悟空 贝吉塔 比克大魔王 弗利萨 沙鲁 布欧 克林 龟仙人 布尔玛 赛亚人 赛亚战士 龟派气功 三角洲
植物大战 路障僵尸 铁桶僵尸 气球僵尸 撑杆僵尸 潜水僵尸 蝙蝠僵尸 巨人僵尸 僵尸王 豌豆射手 双发射手 双发豆 三发豆 寒冰守卫 寒冰射手 大喷菇 食人花 樱桃炸弹 宇宙机枪 火炬树桩
坦克大战 炸弹人 吃豆豆 吃豆人 雪球兄弟 黄金矿工 冰火兄弟 冰火人 森林冰火 飞机大战 挖洞淘金 超级玛丽 马里奥 魂斗罗 水果忍者 愤怒的小鸟
将臣 后卿 旱魃 赢勾`.split(/\s+/);
const NAME = new RegExp(NAMES.join('|'));
// 二、不查的：changelog.js 是老的更新记录（规矩：不许动）
const SKIP = /^public\/js\/changelog\.js/;
// 三、「僵尸」：哪儿都不叫了。只有把老记录、老名单里的旧名字换掉的那两处代码，和 Wiki 的「写 / 不写」对照表里可以有
const OLD_OK = new Set(['public/js/foes.js', 'server.js', 'docs/wiki/rule-copy.md']);
const files = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard', '-z', 'public/js', 'public/index.html', 'public/manifest.webmanifest', 'public/styles.css', 'docs/wiki', 'README.md', 'AGENTS.md', 'server.js', 'miniprogram/platform.js', 'miniprogram/app.json', 'miniprogram/dom', 'miniprogram/pages/web/web.wxml', 'miniprogram/dig/game'], { cwd: ROOT, maxBuffer: 1e8 }).toString().split('\0').filter((f) => /\.(m?js|json|html|css|md|wxml|webmanifest)$/.test(f) && !SKIP.test(f) && fs.existsSync(ROOT + f));
for (const f of files) {
  fs.readFileSync(ROOT + f, 'utf8').split('\n').forEach((l, i) => {
    const m = NAME.exec(l); if (m) bad.push(`${f}:${i + 1} 又有「${m[0]}」`);
    if (l.includes('僵尸') && !OLD_OK.has(f)) bad.push(`${f}:${i + 1} 敌人叫「怪物」，坏习惯那边叫「捣蛋虫」，不叫「僵尸」`);
  });
}
// 四、名单里的敌人、植物、皮肤，一个一个看显示的名字
const shown = [...Object.values(ZTYPES).map((z) => z.name), ...SKINS.flatMap((s) => [s.name, s.desc]), ...SKIN_SERIES.flatMap((s) => [s.name, s.desc]), ...Object.values(PLANTS).flatMap((p) => [p.name]), ...TITLES.map((t) => t.name), ...BOSSES.map((b) => b.name), ...THEMES.flatMap((t) => [ownName(t.name), ownName(t.boss[0]), ...t.mobs.map((x) => ownName(x[0]))])];
for (const n of shown) if (n && (NAME.test(n) || n.includes('僵尸'))) bad.push(`名单里的「${n}」`);
for (const z of ZOMBIES) if (!z.zombie.endsWith('捣蛋虫')) bad.push(`坏习惯「${z.label}」的小怪要叫某某捣蛋虫`);
if (habitName('赶走：匹诺曹僵尸') !== '赶走：长鼻子捣蛋虫' || habitName('拖延僵尸') !== '拖延捣蛋虫') bad.push('老记录里的旧名字没换过来（foes.js 的 habitName）');
for (const b of BADGES) if (NAME.test(`${b.name}${b.desc}`)) bad.push(`勋章「${b.name}」`);
// 五、换新图的登记（redraw.js）：写进名单的，两张图都要在；地址换得对
for (const k of OWN_ART) for (const t of k.startsWith('play/') ? [''] : ['', '_b']) if (!fs.existsSync(`${ROOT}public/sprites/${k}_own${t}.webp`)) bad.push(`redraw.js 写了 ${k}，可是没有 ${k}_own${t}.webp`);
OWN_ART.add('plants/zz').add('battle/zombie_zz').add('play/zz');
const same = (a, b) => { if (ownArt(a) !== b) bad.push(`换图地址不对：${a} → ${ownArt(a)}`); };
same('/sprites/plants/zz.webp', '/sprites/plants/zz_own.webp'); same('/sprites/plants/zz_b.webp', '/sprites/plants/zz_own_b.webp'); same('zombie_zz_b', 'zombie_zz_own_b'); same('plants/zz', 'plants/zz_own');
same('/sprites/play/zz.webp', '/sprites/play/zz_own.webp'); same('/sprites/play/zz_hero.webp', '/sprites/play/zz_hero.webp'); same('/sprites/plants/zz_own.webp', '/sprites/plants/zz_own.webp'); same('/sprites/plants/zzz.webp', '/sprites/plants/zzz.webp'); same('<b>x</b>', '<b>x</b>'); same(null, null);
// 万象进化借老图的大王：名字和新样子对不上的，一定要留着老图（钻头大王不许变成洗衣机），那条线也真的接着
{ const { BIG } = await import('../public/js/evo/data.js'); const KEEP = /makeStage\([^;]*keep: EVO_OLD/; const SAME = { '泡菜坛大王': 'cellar', '大蘑菇巫师': 'mush', '雪怪王': 'ice', '花盆巨人': 'lava', '怪物皇帝': 'castle' };
  for (const b of Object.values(BIG)) for (const s of [b.img, b.b].filter(Boolean)) { const u = `/sprites/${s}.webp`; const k = /boss_([a-z]+?)(_b)?\.webp$/.exec(u)?.[1]; if (ownArt(u) !== u && b.boss && !EVO_OLD.has(u) && SAME[b.n] !== k) bad.push(`万象进化的「${b.n}」会跟着换成别的大王（${ownArt(u)}）：写进 redraw.js 的 EVO_OLD`); }
  if (!KEEP.test(fs.readFileSync(`${ROOT}public/js/evo/view.js`, 'utf8'))) bad.push('evo/view.js 的画布没带 keep: EVO_OLD，钻头大王会变成洗衣机'); if (!fs.existsSync(`${ROOT}public/sprites/zombies/boss_mech.webp`)) bad.push('铁甲大王的老图不在了，钻头大王还在用'); }
// 六、改了字的台词，旧录音不许放出来
const { VOICE_OLD } = await import('../public/js/learn/voice-old.js'); const old = await oldVoices(); const now = new Set(old.map(([n]) => n));
if ([...now].some((n) => !VOICE_OLD.has(n)) || [...VOICE_OLD].some((n) => n && !now.has(n))) bad.push('没重录的名单不对了：跑一次 node scripts/voice-old.mjs');
if (bad.length) { console.log(bad.slice(0, 40).map((x) => `✗ ${x}`).join('\n')); console.log(`${bad.length} 处，换成什么看 docs/功能/原创清单.md`); process.exit(1); }
console.log(`✓ 原创名字：查了 ${files.length} 个文件、${shown.length} 个名字，没有别人的；${old.length} 句台词等重录，先不放旧录音`);
