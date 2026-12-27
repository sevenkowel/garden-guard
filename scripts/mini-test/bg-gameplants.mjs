// 小程序后台自测 · 小游戏限定植物：node scripts/mini-test/bg-gameplants.mjs [植物…]（不写就全部，分 4 份同时跑，约 1 分钟）
// 1. 解锁规则：局数、关数、1000 局送觉醒卡、碎片；2. 每株打法放一遍：查报错，和「按身体算的老打法」比伤害（倍数），截 4 张拼成 out/gp/<植物>.jpg
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const { createCanvas } = createRequire(import.meta.url)('@napi-rs/canvas');
const OUT = fileURLToPath(new URL('./out/gp/', import.meta.url));
const args = process.argv.slice(2);
process.on('unhandledRejection', (e) => { console.log('✗ 没接住的错误', e?.stack || e); process.exit(1); });
let bad = 0;
const ok = (c, t) => { if (!c) { bad++; console.log(`✗ ${t}`); } };
if (args[0] !== '--one') {
  const D = await import('../../public/js/data.js');
  const keys = args.length ? args : D.GAME_PLANTS.map((g) => g.key);
  const n = Math.min(4, keys.length);
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise((r) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', ...(i ? [] : ['--rule']), ...keys.filter((_k, j) => j % n === i)], { stdio: 'inherit' });
    c.on('exit', (code) => { if (code) bad++; r(); });
  })));
  console.log(bad ? `✗ 有 ${bad} 份没过` : `✓ ${D.GAME_PLANTS.length} 株的规则和打法都过了（这次放了 ${keys.length} 株）`); process.exit(bad ? 1 : 0);
}
const m = await boot({ storage: testState() });
m.$$('.modal-bg').forEach((x) => x.remove());
m.load('dom/globals.js').location.search = '?nosync';
const win = m.load('dom/globals.js').window; const S = m.load('web/store.js'); const D = m.load('web/data.js'); const { runBattle } = m.load('learn/lib/arena.js');
fs.mkdirSync(OUT, { recursive: true });

if (args.includes('--rule')) { // 解锁规则：直接喂事件给 derive 的那段
  const has = () => S.derive(); const add = (key, o = {}) => S.addEvent({ type: 'rdup', key, ...o });
  const tst = has().testAll; const st0 = has();
  ok(st0.mg && typeof st0.mg.all === 'number', '总局数没算出来');
  if (!tst) {
    ok(!st0.unlockedPlants.has('gp_gold'), '没玩过就有姜块矿工');
    for (let i = 0; i < 9; i++) add('mg:go:gold'); ok(!has().unlockedPlants.has('gp_gold'), '9 局就送了');
    add('mg:go:gold'); ok(has().unlockedPlants.has('gp_gold'), '10 局没送姜块矿工');
    add('mg:end:tank', { lv: 11, win: true }); ok(!has().unlockedPlants.has('gp_tank'), '第 11 关就送了');
    add('mg:end:tank', { lv: 40, win: false }); ok(!has().unlockedPlants.has('gp_tank2'), '没过关也送了第 2 株');
    add('mg:end:tank', { lv: 40, win: true }); const d = has(); ok(d.unlockedPlants.has('gp_tank') && d.unlockedPlants.has('gp_tank2'), '过第 40 关没送两株'); ok((d.shards.gp_tank || 0) === 15, `碎片应该 15，现在 ${d.shards.gp_tank}`);
    add('mg:end:five', { lv: 2, win: true, two: true }); ok(!has().unlockedPlants.has('gp_five'), '两个人下棋赢了不该算打败难度 2');
    const n0 = has().mg.all; for (let i = n0; i < 999; i++) add('mg:go:road'); ok(!has().unlockedPlants.has('gp_all'), '999 局就送了'); add('mg:go:road'); const e = has(); ok(e.unlockedPlants.has('gp_all') && e.awakened.has('gp_all'), '1000 局没送觉醒的四叶草掌柜');
  }
  // 界面：名字对得上、大厅的总局数、小页里的进度、选中那一关说送什么、锁着的卡能点过去
  const R = m.load('play/lib/rules.js'); const H = m.load('play/lib/house.js'); const card = fs.readFileSync(new URL('../../public/js/learn/card.js', import.meta.url), 'utf8');
  const NONE = ['tower', 'bridge']; /* 还没有限定植物的游戏 */ ok(R.GAMES.every((g) => NONE.includes(g.key) || card.includes(`${g.key}: '${g.name}'`)), 'card.js 的 PLAY_NAME 和 rules.js 的游戏名对不上');
  ok(D.GAME_PLANTS.every((g) => g.game === 'all' || (R.GAME[g.game] && g.lv <= R.GAME[g.game].levels)), '有植物要的关数比游戏的关还多');
  ok(R.GAMES.every((g) => NONE.includes(g.key) || D.GAME_PLANTS.some((x) => x.game === g.key)), '有游戏一株限定植物都没有');
  const shutSay = () => m.$$('.modal').some((x) => /家长中心里打开它/.test(x.textContent)); S.setMiniOn('bubble', false); H.openFor('bubble'); await sleep(400); ok(shutSay(), '家长关掉的游戏，要说请爸爸妈妈打开'); m.$$('.modal-bg').forEach((x) => x.remove()); S.setMiniOn('bubble', true); H.openFor('bubble'); await sleep(400); ok(!shutSay(), '没关的游戏不该说请爸爸妈妈打开'); ok(/局/.test(m.$('.ph-all')?.textContent || ''), '大厅没有总局数'); const one = m.$$('.ph-one').at(-1); ok(!!one, '没打开泡泡射手的小页'); const gpT = one?.querySelector?.('.ph-gp')?.textContent || (m.$('.ph-one .ph-gp') || {}).textContent || ''; console.log(`  小页写着：「${gpT.trim()}」`);
  m.$$('.modal-bg').forEach((x) => x.remove());
  const P = m.load('web/app.js'); const lock = D.GAME_PLANTS.find((g) => !S.derive().unlockedPlants.has(g.key)); if (lock) { P.openLockedPlant(lock.key); await sleep(700); const t = m.$('.lk-how')?.textContent || ''; ok(/过第|打赢|玩满/.test(t), `锁着的卡没说怎么拿：${t}`); console.log(`  锁着的卡写着：「${t.replace(/\s+/g, ' ').trim()}」`); m.$$('.modal-bg').forEach((x) => x.remove()); }
  console.log(`${bad ? '✗' : '✓'} 解锁规则${tst ? '（这份存档是全解锁，只查了局数）' : ''}`);
}

const go = (b) => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
for (const k of args.slice(1).filter((x) => x !== '--rule')) {
  try {
    const out = {}; const shots = []; const e0 = m.errors.length;
    win.__battle = null; win.__battleTest = null; let over = false;
    runBattle({ deck: [k], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, onEnd: () => { over = true; } });
    for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
    const b = win.__battle; const T = win.__battleTest; await sleep(200);
    for (let i = 0; i < 200 && !(go(b) && b.state.clock > 300); i++) { b.run(33); await sleep(6); }
    const D0 = T.dims(); const L = T.slots(); const mid = (q) => Math.hypot(q.x * D0.unit - D0.w / 2, q.y * D0.unit - D0.h / 2); const si = L.reduce((a, q, i) => (mid(q) < mid(L[a]) ? i : a), 0); // 离场地中间最近的坑
    for (const off of [true, false]) { // 同一局里先量老打法、再量新打法，各 30 秒
      T.mvOff(off); T.wipe(); T.put(si, k); T.pin(si, 'bucket', 5, 0.09); T.pin(si, 'bat', 1); T.hold(); T.tough(9000);
      const a = b.state.clock; let i = 0;
      while (b.state.clock - a < 30000 && i++ < 1600 && !b.state.finished) {
        if (!go(b)) await sleep(4); b.run(33); T.heal();
        if (!off && shots.length < 4 && b.state.clock - a > [2600, 5200, 7900, 11300][shots.length] && T.mvs().length) { b.draw(); await sleep(40); b.draw(); const cv = m.$$('canvas.game').at(-1); const f = cv.width / D0.w; const R = D0.unit * 0.42; const c = createCanvas(360, 360); c.getContext('2d').drawImage(cv._off || cv, (L[si].x * D0.unit - R) * f, (L[si].y * D0.unit - R * 1.05) * f, R * 2 * f, R * 2 * f, 0, 0, 360, 360); shots.push(c); }
      }
      const p = T.plants().sort((x, y) => y.d - x.d)[0]; /* 开局自动种的那株也是它，取打得多的 */ const sec = (b.state.clock - a) / 1000; out[off ? 'old' : 'neu'] = Math.round((p?.d || 0) / sec * 10) / 10; if (!off) out.atk = p?.atk;
      ok(sec > 25, `${k}：只量了 ${sec.toFixed(0)} 秒`);
    }
    const fr = b.frames()[1];
    m.$('#bt-quit')?.onclick?.(); for (let j = 0; j < 20 && !over; j++) { await sleep(20); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); }
    ok(out.neu > 0, `${k}：30 秒一点伤害都没有`); ok(m.errors.length === e0, `${k} 报错：${[...new Set(m.errors.slice(e0))].slice(0, 3).join(' | ')}`); ok(!fr, `${k}：画面出错 ${fr} 次`);
    const r = out.neu / Math.max(0.1, out.old); console.log(`${k.padEnd(12)} ${D.PLANTS[k].name.padEnd(7, '　')} 新打法每秒 ${String(out.neu).padStart(7)} / 老打法 ${String(out.old).padStart(7)} = ${r.toFixed(2)} 倍，出手 ${out.atk} 下`);
    if (shots.length) { const h = shots[0].height; const o = createCanvas(shots.length * 364, h); const g = o.getContext('2d'); shots.forEach((s, i) => g.drawImage(s, i * 364, 0)); fs.writeFileSync(`${OUT}${k}.jpg`, o.toBuffer('image/jpeg', 85)); }
  } catch (e) { ok(false, `${k} 中断：${e.stack.split('\n').slice(0, 4).join(' ')}`); }
}
const miss = [...m.lost].filter((x) => !/voice\/line\/gp_/.test(x)); ok(!miss.length, `缺图：${miss.slice(0, 8).join('、')}`);
m.end(); process.exit(bad ? 1 : 0);
