// 真对局比几株植物的强弱（2027-01-01）：N=30 LV=10 node scripts/mini-test/fight-look.mjs 植物,植物…
// 同一支队只换一株，假人自动选卡、自动种，怪会走、会死，打满 10 波或者输掉；一株一行：赢几局、平均打到第几波、剩几颗心、它打出多少伤害、占全队几成
// 队友 MATES=…（默认四株基础植物），卡片等级 LV（五株一样），FROM=从第几局起（同一局号的随机数一样，能分几段跑），HARD=3 怪的血再乘几倍（四株都稳赢时比不出高低，加到会输）；用的是编的存档
import { boot, sleep, testState } from './bg-lib.mjs';
const N = +process.env.N || 30; const LV = +process.env.LV || 10; const FROM = +process.env.FROM || 0; const keys = (process.argv[2] || 'gp_run').split(','); const mates = (process.env.MATES || 'sunflower,nut,star,corn').split(',');
process.on('unhandledRejection', (e) => { console.log('✗', e?.stack || e); process.exit(1); });
const box = testState(); const sv = JSON.parse(box['garden-guard-state-v1']); const e0 = sv.events[0];
for (const k of [...mates, ...keys]) sv.events.push({ ...e0, id: `up_${k}`, type: 'upgrade', kind: undefined, key: k, level: LV, sun: 0, label: '自测' });
box['garden-guard-state-v1'] = JSON.stringify(sv);
const m = await boot({ storage: box }); setInterval(() => { const e = m.errors.find((q) => /^(报错|没接住)/.test(q)); if (!e) return; console.log(`✗ 脚本停了：${String(e).slice(0, 600)}`); process.exit(2); }, 200).unref(); /* 假环境会把报错收走，不看一眼就会一直空等 */ m.$$('.modal-bg').forEach((x) => x.remove()); const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const { PLANTS, BATTLE } = m.load('web/data.js'); const { runBattle } = m.load('learn/lib/arena.js');
const ST = S.battleStatus(S.derive()); ST.hard *= +process.env.HARD || 1; /* 只算一次：赢多了难度会往上调，每一局都用一开始的 */ const GM = BATTLE.constructor.constructor('return Math')(); /* 游戏代码用的是它自己那份 Math */ const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MAPS = ['meadow', 'farm', 'beach']; const avg = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); let bad = 0;
for (const k of keys) {
  const R = [];
  for (let g = FROM; g < FROM + N; g++) {
    GM.random = seeded(1000 + g); win.__auto = { speed: 1, prefer: [k] }; win.__autoResult = null; win.__battle = win.__battleTest = null;
    runBattle({ deck: [k, ...mates], st: { ...ST, night: false, bonusPicks: 2, map: MAPS[g % MAPS.length] }, onEnd() {} });
    for (let i = 0; i < 200 && !win.__battleTest?.ultNow; i++) await sleep(10);
    const b = win.__battle; const T = win.__battleTest; m.mute(m.$('canvas.game'), true); let turn = 0; let P = []; let born = null;
    while (!b.state.finished && turn++ < 6000) { if (b.state.paused) { (m.$('[data-a="introok"]') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); await sleep(2); } b.run(660); if ((process.env.DBG || turn > 3000) && turn % 400 === 0) console.log('  场上', g, turn, b.state.wave, JSON.stringify(T.foes().slice(0, 5)), JSON.stringify(T.plants().slice(0, 3))); if (process.env.DBG && turn % 200 === 0) console.log(turn, JSON.stringify(T.st()), b.state.wave, Math.round(performance.now()), JSON.stringify(b.state.foes.slice(0, 4)), b.state.placing, (m.$('#bt-overlay')?.textContent || '').slice(0, 60)); P = T.plants(); if (born == null && P.some((p) => p.k === k)) born = b.state.clock; await sleep(0); }
    const s = b.state; const me = P.filter((p) => p.k === k); const d = me.reduce((a, p) => a + p.d, 0); const all = P.reduce((a, p) => a + p.d, 0); const min = (s.clock - (born || 0)) / 60000;
    if (!s.finished) { bad++; console.log(`✗ ${k} 第 ${g} 局一直没打完：第 ${s.wave} 波`); }
    R.push({ won: !!win.__autoResult?.won, wave: s.wave, hearts: Math.max(0, s.hearts), d, per: d / Math.max(0.2, min) / Math.max(1, me.length), share: d / Math.max(1, all), n: me.length, min: s.clock / 60000 });
    if (process.env.ALL) console.log(g, JSON.stringify(R.at(-1))); else if ((g - FROM) % 3 === 2) console.log(`  打完 ${g - FROM + 1} 局`);
    b.stop?.(); m.$$('.modal-bg').forEach((q) => q.remove()); m.$$('.battle, #battle').forEach((q) => q.remove());
  }
  const f = (key) => avg(R.map((r) => +r[key]));
  console.log(`${k} ${PLANTS[k]?.name} ${PLANTS[k]?.rarity}，${LV} 级${process.env.HARD ? `，怪血 ${process.env.HARD} 倍` : ''}，${R.length} 局：赢 ${R.filter((r) => r.won).length}，平均第 ${f('wave').toFixed(1)} / ${BATTLE.waves} 波，剩 ${f('hearts').toFixed(1)} 颗心；每株每分钟打 ${Math.round(f('per'))}，一局打 ${Math.round(f('d'))}，占全队 ${Math.round(f('share') * 100)}%，场上 ${f('n').toFixed(1)} 株，一局 ${f('min').toFixed(1)} 分钟`);
}
const e = [...new Set(m.errors)]; if (e.length) console.log(`✗ 报错 ${e.slice(0, 2).join(' | ')}`); m.end(); process.exit(e.length || bad ? 1 : 0);
