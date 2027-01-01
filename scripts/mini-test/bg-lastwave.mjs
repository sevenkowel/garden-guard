// 每日对战真的打到底（2027-01-01，约 5 秒）：node scripts/mini-test/bg-lastwave.mjs
// 10 波一波不少，第 5、第 10 波的大王都要走出来，打完才算赢。以前的自测只打到第 6 波：新一波开始时去下「第 11 波」的怪图，报错，最后一波没出来就算赢了，没人发现
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() }); setInterval(() => { const e = m.errors.find((q) => /^(报错|没接住)/.test(q)); if (!e) return; console.log(`✗ 脚本停了：${String(e).slice(0, 500)}`); process.exit(2); }, 200).unref(); // 假环境会把报错收走，不看一眼就会一直空等
m.$$('.modal-bg').forEach((x) => x.remove()); const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const { BATTLE } = m.load('web/data.js'); const { runBattle } = m.load('learn/lib/arena.js');
win.__auto = { speed: 1, prefer: ['pea'] }; // 自动选卡、自动种；植物加很多力气、心一直补满，只看波数走没走完
runBattle({ deck: ['pea', 'star', 'nut', 'corn', 'sunflower'], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 3, map: 'meadow' }, onEnd() {} });
for (let i = 0; i < 200 && !win.__battleTest?.ultNow; i++) await sleep(10);
const b = win.__battle; const T = win.__battleTest; m.mute(m.$('canvas.game'), true); const foes = {}; const boss = new Set(); let pow = 0;
for (let i = 0; i < 20000 && !b.state.finished; i++) {
  const s = b.state; const n = T.plants().length; if (n > pow) { pow = n; T.pow(3); } T.heal();
  foes[s.wave] = Math.max(foes[s.wave] || 0, s.foes.length); if (s.foes.some((f) => f.boss)) boss.add(s.wave); b.run(165); await sleep(0);
}
const s = b.state; ok(s.finished && !!win.__autoResult?.won, `打完了：第 ${s.wave} 波，${win.__autoResult?.won ? '赢了' : '没赢'}`);
const miss = Array.from({ length: BATTLE.waves }, (_, i) => i + 1).filter((n) => !foes[n]); ok(!miss.length, miss.length ? `第 ${miss.join('、')} 波一只怪都没出来` : `${BATTLE.waves} 波每一波都有怪`);
for (const n of [5, BATTLE.waves]) ok(boss.has(n), `第 ${n} 波的大王${boss.has(n) ? '出来了' : '没出来'}`);
m.report(ok); process.exit(bad ? 1 : 0);
