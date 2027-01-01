// 第一次进雾海传说，假小程序里真的点一遍（TAI-110）：node scripts/mini-test/bg-dunhow.mjs [sword|fist|gun]  （约 20 秒；SIZE=375x667 换屏幕，SHOT=1 存图到 out/dunhow/）
//   选人 → 四步图（点卡片就翻）→ 镇上指着船长 → 走到收掉 → 关了再进什么都不弹；看到第 3 步关掉，从第 3 步接着；打过的老存档不弹。看样子、读音在 dun-first.mjs（真浏览器）
import fs from 'node:fs'; import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, s) => { console.log(c ? '✓' : '✗', s); if (!c) bad++; }; for (const k of ['unhandledRejection', 'uncaughtException']) process.on(k, (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); });
const who = process.argv[2] || 'gun'; const NAME = { sword: '剑客', fist: '格斗家', gun: '枪手' }[who]; const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number); const out = new URL('./out/dunhow/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const m = await boot({ width: W, height: H, storage: testState() }); const G = m.load('dun/lib/gate.js'); const S = m.load('web/store.js'); const errs = []; const ce = console.error; console.error = (...a) => { errs.push(a.map((x) => x?.stack || x).join(' ')); ce(...a); };
let X = null; const R = (n = 1, dt = 33) => { for (let i = 0; i < n; i++) { const c = X.st.ctx.canvas._off || X.st.ctx.canvas; m.mute(c, i < n - 1); X.st.render(dt); m.mute(c, false); } }; const till = async (f, n = 400) => { for (let i = 0; i < n && !f(); i++) { R(); await sleep(8); } return !!f(); };
const shot = async (n) => { if (process.env.SHOT) { R(2); await sleep(60); R(2); m.shot(X.st.ctx.canvas, `${out}${who}_${W}_${n}.jpg`); } };
const open = async (o = {}) => { X = await G.openGate(() => {}, o); await till(() => X.page === 'town' && X.st.w > X.st.h); R(12); await sleep(30); R(12); }; const F = () => X.town.first; const at = () => `${X.town.pages.page || ''}|${F().s ? F().s.s + (F().s.n ?? '') : ''}`;
const tap = async (id) => { const { ui } = X.town; const k = X.info().U * ui.s; const q = ui.hits.findLast((e) => e.id === id); if (!q) return false; X.st.down(1, (q.x + q.w / 2) * k, (q.y + q.h / 2) * k); R(1); X.st.scene.up(1); R(6); await sleep(20); R(16); return true; }; const dn = () => S.derive(S.currentKid()).events.filter((e) => e?.key?.startsWith('dn:') && e.key !== 'dn:book').map((e) => e.key).join(',');
const walk = async () => { X.town.walkTo(3200, 60); await till(() => !F().s, 900); };

await open(); ok(at() === 'cls|pick', `第一次进来先选人（${at()}）`); await shot('0选人'); await tap(`cl${who}`); await shot('0选中'); ok(await tap(`op就选${NAME}`), `点「就选${NAME}」`); ok(at() === '|how0' && X.o.cls() === who, `选好了，开始看图（${at()}）`);
await till(() => F().look()?.ok); await shot('1'); await tap('hcard0'); ok(at() === '|how1', `点卡片翻一张（${at()}）`); await shot('2'); await tap('op上一步'); ok(at() === '|how0', '能翻回去'); await tap('hcard0'); await tap('hcard1'); ok(at() === '|how2', `第 3 步（${at()}）`); await till(() => F().look()?.ok); await shot('3');
X.close(); await sleep(60); await open(); ok(at() === '|how2' && X.o.cls() === who, `看到一半关掉，接着第 3 步（${at()}）`); await tap('hcard2'); await shot('4'); await tap('op去镇上'); ok(at() === '|go', `进镇，指着船长（${at()}）`); await shot('5指引');
const before = dn(); await walk(); ok(at() === '|', `走到船长跟前，收掉（${at()}）`); await shot('6到了'); ok(dn() === before && (who === 'sword' ? before === '' : before === 'dn:cls'), `存档里只有换人那一条（${dn() || '空'}）`);
X.close(); await sleep(60); await open(); ok(at() === '|', `再进来什么都不弹（${at()}）`); X.close(); await sleep(60);
// 打过的老存档，这台机器上没有记号
m.store.delete('garden-guard-guide-k1'); S.addEvent({ type: 'rdup', kid: S.currentKid(), sun: 0, key: 'dn:end', dun: 'f1', diff: 0, win: true, seed: 7, rooms: 3, grade: 'A', loot: [] }); await open(); ok(at() === '|', `打过的老存档不弹（${at()}）`); X.close();
ok(!errs.length, `没有报错 ${errs.slice(0, 2).join(' | ').slice(0, 300)}`); console.log(bad ? `✗ ${bad} 处不对` : '✓ 全过'); process.exit(bad ? 1 : 0);
