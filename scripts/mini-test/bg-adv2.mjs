// 冒险困难 / 噩梦真打（12-24）：node scripts/mini-test/bg-adv2.mjs [关卡:难度…]（几关同时打，约 50 秒），截图在 out/adv2/；REAL=1 真的下图，只拍 16 张不打完（一次最多两关），看怪走路、挨打、倒下（平常不下图，截图里没有地图和怪）
// 机器人看最前面那只怕什么就做什么；查：打得过、次数和预计的差不多、怪说话、噩梦中途歇一次、记进存档、图鉴点开的详情
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { boot, sleep, testState } from './bg-lib.mjs';
const OUT = fileURLToPath(new URL('./out/adv2/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const list = process.argv.slice(2).length ? process.argv.slice(2) : ['day-1:hard', 'night-10:hard', 'day-10:nm', 'night-2:nm', 'tomb-1:nm'];
const shut = (m) => { for (const x of m.$$('.modal-bg')) x.remove(); };

async function play(spec) {
  const [id, mode] = spec.split(':'); const said = [];
  const wxMore = (wx0, real = wx0.downloadFile) => ({ downloadFile: (o) => ((process.env.REC || process.env.REAL) && !/\.mp3/.test(o.url) ? real(o) : setTimeout(() => o.success?.({ statusCode: 200, tempFilePath: o.url }), 1)), /* 录动图（clip.mjs）时图要真的下 */ createInnerAudioContext: () => ({ set src(u) { const k = /voice\/(?:cam|line)\/(\w+)\.mp3/.exec(u); if (k) said.push(k[1]); }, play() {}, stop() {}, pause() {}, destroy() {}, onEnded() {}, onError() {}, onCanplay() {} }) });
  const m = await boot({ storage: testState(), wxMore }); shut(m);
  const D = m.load('web/data.js'); const A = m.load('web/adventure.js');
  const l0 = D.LEVELS.find((l) => l.id === id); const lv = D.modeLevel(l0, mode); const sc = A.levelScale(l0, mode);
  const { window: win } = m.load('dom/bom.js'); win.location.search = '?nosync'; // 让 adv-run 把怪物列表挂出来
  m.load('learn/lib/adv-run.js').runLevel(l0, { manual: true, mode });
  const n = () => lv.moves.reduce((a, k) => a + Number(m.$(`#cnt-${k}`)?.textContent || 0), 0);
  let pics = 0; let far = 0; let rest = 0; let bossShot = false; let shot = false; let last = 0; const seen = new Set(); const t0 = Date.now(); const canvas = () => m.$('canvas.game');
  while (Date.now() - t0 < 110000) {
    await sleep(60);
    const over = m.$('#adv-overlay'); if ((over && !over.hidden) || m.$('.modal-bg')) break;
    if (m.$('#adv-cue')?.classList.contains('rest')) { if (!rest++) await sleep(300); continue; }
    if (process.env.REAL && pics < 16 && Date.now() - t0 > 4000 + pics * 700) m.shot(canvas(), `${OUT}${id}_${mode}_r${++pics}.jpg`);
    if (process.env.REAL && pics >= 16) { m.end(); console.log(`  ${id} ${mode}：拍了 16 张`); return; }
    const zs = (win.__advTest?.zombies || []).filter((z) => !z.dead).sort((a, b) => a.x - b.x);
    for (const z of zs) if (z.talk) seen.add(z.type);
    const z = zs.find((q) => q.hp - q.incoming > 0); if (!z) continue;
    if (process.env.REAL && z.x > (far = Math.max(far, z.x)) * 0.62) continue; // 拍照时让怪先走一段再打
    if (zs.length > 1 && !shot && Date.now() - t0 > 11000) { shot = true; m.shot(canvas(), `${OUT}${id}_${mode}.jpg`); }
    if (z.boss && !bossShot && z.hp < z.maxHp * 0.7) { bossShot = true; m.shot(canvas(), `${OUT}${id}_${mode}_boss.jpg`); }
    if (Date.now() - last < 200) continue; last = Date.now();
    const ph = z.boss ? z.phases[Math.min(z.phases.length - 1, Math.floor((1 - z.hp / z.maxHp) * z.phases.length))] : z.mv;
    await m.tap(`[data-move="${z.shield > 0 ? z.shieldMove : ph}"]`);
  }
  const name = `${D.ADV_MODES[mode].name} ${lv.place || ''}第 ${lv.n} 关`;
  ok(!!m.$('.modal-bg') || /过关/.test(m.$('#adv-overlay')?.textContent || ''), `${name}：打赢了，${Math.round((Date.now() - t0) / 1000)} 秒`); // 手动要家长确认：弹出来就是赢了
  if (mode === 'normal' && lv.boss) console.log(`· ${name}：做了 ${n()} 下，预计 ${sc.target} 下（普通难度的 Boss 会叫帮手、开护盾，老算法没算进去，只写出来）`); else ok(Math.abs(n() - sc.target) <= Math.max(6, sc.target * 0.3), `${name}：做了 ${n()} 下，预计 ${sc.target} 下`);
  ok(!lv.mode || seen.size > 0, `${name}：说话的有 ${[...seen].join('、')}；${said.filter((k) => /^[mb]_/.test(k)).length} 句出了声`);
  ok((mode === 'nm' && sc.sec >= 45) === rest > 0, `${name}：${rest ? '中途歇了一次' : '不用歇'}`);
  ok(!m.errors.length, `${name}：没有报错 ${[...new Set(m.errors)].slice(0, 4).join('\n')}`); m.end();
}

async function dex() {
  const m = await boot({ storage: testState() }); shut(m);
  const D = m.load('web/data.js'); const S = m.load('web/store.js'); m.load('web/app.js');
  for (const l of D.LEVELS) S.finishAdventure(l.id, 3, { jack: 1 }, 'normal', 'pea'); for (const l of D.LEVELS.slice(0, 9)) S.finishAdventure(l.id, 1, { jack: 1 }, 'hard', 'pea');
  S.finishAdventure('day-1', 1, { knee: 20 }, 'hard', 'pea'); S.finishAdventure('day-10', 1, { knee: 20, side: 5 }, 'hard', 'pea');
  ok(S.derive().moves2.knee === 40 && S.derive().moves2.side === 5, '新动作次数记进成绩');
  const X = m.load('learn/lib/mobdex.js'); const { ztypeSvg } = m.load('web/art.js'); const d = S.derive(); let good = 0; const all = [];
  for (const [k, a] of Object.entries(D.ADV2)) { for (const t of a.z.split(' ')) all.push([`adv2:${k}:${t}`, D.ZTYPES[t].name, t]); all.push([`boss2:${k}`, a.bossName, a.boss]); }
  for (const [id, name, t] of all) {
    X.openDex(id, { id, on: true, rar: '稀有', name, sub: '', art: (n) => ztypeSvg(t, n) }, d);
    const el = m.$('.md-modal'); const c = el?.textContent || '';
    if (el && c.includes(name) && el.querySelectorAll('[data-line]').length === 4 && el.querySelectorAll('.md-pair').length === 2 && /怎么打/.test(c)) good++; else console.log('  不对：', id, c.slice(0, 60));
    shut(m);
  }
  ok(good === all.length, `图鉴详情：${good} / ${all.length} 只点开都有两张图、故事、打法和 4 句台词`);
  ok(!m.errors.length, `图鉴没有报错 ${m.errors.slice(0, 3).join('\n')}`); m.end();
}

const jobs = list.map((x, i) => sleep(i * 250).then(() => play(x)).catch((e) => ok(false, `${x} ${e.stack}`)));
if (!process.argv[2]) jobs.push(dex().catch((e) => ok(false, e.stack)));
await Promise.all(jobs);
process.exit(bad ? 1 : 0);
