// 整棵重发自测（12-27）：node scripts/mini-test/bg-whole.mjs（约 25 秒）
//   走一遍「首页 → 游戏大厅 → 小游戏屋 → 开一局坦克 → 赢 → 关掉 → 撒一次彩带等它消失」，
//   看发给微信的每一次改动（setData）：除了刚打开那一次，不许再把整棵树重发（带 r 键 = 整页节点删掉重建、图片全部重新加载，孩子从小游戏回来卡的就是这一下）
//   新账号、记录很多的老账号各跑一遍；每一步打印最大的一次改了几处、多少 KB
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };

// 记录很多的账号：几千条课堂、打卡、小游戏记录（mg:end 后面必须带游戏名）
function richState() {
  const st = testState(); const s = JSON.parse(st['garden-guard-state-v1']); const now = Date.now(); const DAY = 864e5;
  const dayOf = (ts) => new Date(ts - new Date(ts).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  let n = 0; const add = (ago, o) => { const ts = now - ago * DAY - (n % 600) * 60000; s.events.push({ id: `rich${n++}`, ts, day: dayOf(ts), device: '自测', kid: 'k1', ...o }); };
  const units = ['4a1', '4a2', '4a3', '4a4', '4a5', '4a6', '4a7', '4a8'];
  for (let i = 0; i < 3000; i++) add(i % 200, { type: 'lesson', unit: units[i % units.length], correct: 4 + (i % 2), total: 5, sun: 0, wrong: [], label: '自测' });
  for (let i = 0; i < 2000; i++) add(i % 200, { type: 'task', key: ['read', 'hw_all', 'tidy', 'sleep'][i % 4], label: '自测打卡', cat: 'study', sun: 1, pending: false });
  const games = ['tank', 'bubble', 'gold', 'box', 'five', 'xq', 'snow', 'bomb', 'go', 'jungle', 'match', 'link', 'sudoku', 'pac', 'plane'];
  for (const g of games) { add(1, { type: 'rdup', key: `mg:pick:${g}`, label: '自测', sun: 0 }); add(1, { type: 'rdup', key: `mg:open:${g}`, label: '自测', sun: 0 }); }
  for (let i = 0; i < 1500; i++) { const g = games[i % games.length]; add(1 + (i % 200), { type: 'rdup', key: `mg:go:${g}`, label: '自测', sun: 0 }); add(1 + (i % 200), { type: 'rdup', key: `mg:end:${g}`, lv: 1 + (i % 20), win: i % 3 !== 0, score: 100, label: '自测', sun: 0 }); }
  for (let i = 0; i < 1000; i++) add(1 + (i % 200), { type: 'rdup', key: 'mg:end:tank', lv: 1 + (i % 30), win: true, score: 300, label: '自测', sun: 0 });
  st['garden-guard-state-v1'] = JSON.stringify(s);
  return { storage: st, n: s.events.length };
}

// compact() 本身：改动扎堆的只换那棵子树，到处都在变才整棵发；照着发出去的改动改一遍旧树，得到的要和新树一模一样
function unit(R) {
  let id = 0; const leaf = (s) => ({ i: ++id, n: 'v', c: 'n', s });
  const box = (n, s) => ({ i: ++id, n: 'v', c: 'n', s: '', k: Array.from({ length: n }, (_, j) => leaf(`${s}${j}`)) });
  const page = (shape) => { id = 0; return { i: ++id, n: 'v', c: 'n', s: '', k: shape.map(([n, s]) => box(n, s)) }; };
  // 像微信那样照路径改数据
  const apply = (data, patch) => { for (const [key, v] of Object.entries(patch)) { const segs = key.replace(/\[(\d+)\]/g, '.$1').split('.'); let o = data; for (let j = 0; j < segs.length - 1; j++) o = o[segs[j]]; o[segs[segs.length - 1]] = JSON.parse(JSON.stringify(v)); } return data; };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const run = (a, b) => { const old = page(a); const cur = page(b); const data = { r: JSON.parse(JSON.stringify(old)) }; const raw = R.diff(old, cur, 'r'); const out = R.compact(raw, cur); return { raw: Object.keys(raw).length, keys: Object.keys(out), out, cur, okData: same(apply(data, out).r, cur) }; };
  // 十块里只有第 7 块（彩带那一层）大变：400 片换了样子，别的块各变 2 处
  const A = Array.from({ length: 10 }, (_, j) => [j === 7 ? 400 : 20, 'a']); const B = A.map(([n], j) => [n, j === 7 ? 'b' : 'a']);
  const o1 = page(A); const c1 = page(B); for (let j = 0; j < 10; j++) if (j !== 7) { c1.k[j].k[0].s = 'x'; c1.k[j].k[1].s = 'y'; }
  const d1 = { r: JSON.parse(JSON.stringify(o1)) }; const raw1 = R.diff(o1, c1, 'r'); const p1 = R.compact(raw1, c1); const k1 = Object.keys(p1);
  ok(Object.keys(raw1).length === 418 && k1.length === 19 && p1['r.k[7]'] === c1.k[7] && !k1.some((k) => k.startsWith('r.k[7].')) && !('r' in p1), `compact：418 处改动里 400 处在一块 → 只整块换那一块，一共发 ${k1.length} 条`);
  ok(same(apply(d1, p1).r, c1), 'compact：照着改一遍，界面数据和新树一样');
  // 后面少了的（占位）：整块替换发出去的子树里带着占位，和留着下次比较的那份是同一个对象
  const r2 = run([[5, 'a'], [400, 'a'], [5, 'a']], [[5, 'a'], [3, 'b'], [5, 'a']]);
  ok(r2.raw > 300 && r2.keys.length === 2 /* 第三块编号跟着变了，也是整块 */ && !r2.keys.some((k) => k.startsWith('r.k[1].')) && r2.out['r.k[1]'] === r2.cur.k[1] && r2.cur.k[1].k.length === 400 && r2.cur.k[1].k[399].n === 'z' && r2.okData, `compact：一块里少了 397 个 → 整块换，占位都在（${r2.raw} 处 → ${r2.keys.length} 条）`);
  // 两块都大变：换两块；深的那块在浅的里面时只留浅的
  const r3 = run([[200, 'a'], [10, 'a'], [200, 'a'], [10, 'a'], [10, 'a'], [300, 'a']], [[200, 'b'], [10, 'a'], [200, 'b'], [10, 'a'], [10, 'a'], [300, 'a']]);
  ok(r3.keys.length <= 300 && !('r' in r3.out) && r3.okData && (r3.keys.includes('r.k[0]') || r3.keys.includes('r.k[2]')), `compact：两块大变、一大块没动 → 不整棵发（${r3.raw} 处 → ${r3.keys.length} 条）`);
  // 到处都在变：整棵发
  const r4 = run(Array.from({ length: 12 }, () => [30, 'a']), Array.from({ length: 12 }, () => [30, 'b']));
  ok(r4.keys.length === 1 && r4.keys[0] === 'r' && r4.out.r === r4.cur, `compact：12 块各变 30 处（没有扎堆的）→ 整棵发`);
  const r5 = run([[400, 'a'], [10, 'a']], [[400, 'b'], [10, 'a']]);
  ok(r5.keys.length === 1 && r5.keys[0] === 'r', 'compact：要换的那一块就占了整页的八成以上 → 整棵发');
  const r7 = run(Array.from({ length: 5 }, () => [100, 'a']), Array.from({ length: 5 }, () => [100, 'b']));
  ok(r7.keys.length <= 300 && r7.okData, `compact：五块各变 100 处 → 换掉几块、剩下的逐条发（${r7.raw} 处 → ${r7.keys.length} 条）`);
  // 改动不多：原样逐条发
  const r6 = run([[100, 'a'], [100, 'a']], [[100, 'b'], [100, 'a']]);
  ok(r6.keys.length === 100 && r6.raw === 100 && r6.okData, 'compact：100 处改动原样逐条发');
}

async function walk(name, storage, first1) {
  // 每一步：最大的一次改了几处、多少 KB；整棵重发了几次
  let step = '打开'; const stat = new Map(); const whole = []; let first = true; let nodes = 0;
  const count = (t) => (t ? 1 + (Array.isArray(t.k) ? t.k.reduce((a, c) => a + count(c), 0) : 0) : 0);
  const onData = (p) => {
    const keys = Object.keys(p).filter((k) => k === 'r' || k.startsWith('r.')); if (!keys.length) return;
    const kb = JSON.stringify(Object.fromEntries(keys.map((k) => [k, p[k]]))).length / 1024;
    const s = stat.get(step) || { n: 0, kb: 0, times: 0 }; s.times++; if (keys.length > s.n) s.n = keys.length; if (kb > s.kb) s.kb = kb; stat.set(step, s);
    if ('r' in p) { if (first) first = false; else whole.push(`${step}（${count(p.r)} 个节点，${kb.toFixed(0)}KB）`); }
  };
  // 空闲时预先下分包：假的下载接口，记下顺序、同时在下几个。第二遍换成只有 loadSubpackage 的手机，而且 cls 下不成
  const packs = []; let busy = 0; let most = 0; const api = first1 ? 'preDownloadSubpackage' : 'loadSubpackage';
  const wxMore = { [api]: (o) => { packs.push(o.name); busy++; most = Math.max(most, busy); setTimeout(() => { busy--; if (!first1 && o.name === 'cls') o.fail?.({ errMsg: '没下成' }); else o.success?.({}); }, 80); } };
  const t0 = Date.now(); const m = await boot({ storage, onData, wxMore });
  try {
    const H = m.load('play/lib/house.js'); const FX = m.load('web/fx.js'); await sleep(600);
    if (!first1) { // 切到后台：先不下；回来再接着下
      m.page.onHide(); await sleep(Math.max(0, 3600 - (Date.now() - t0))); ok(!packs.length, `${name}：小程序在后台时不下分包`); m.page.onShow();
    } else ok(!packs.length, `${name}：刚打开的头 3 秒不下分包`);
    const pops = async () => { for (let i = 0; i < 8; i++) { const b = [...m.$$('.modal-bg')].pop(); if (!b) break; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(300); } };
    await pops(); m.page.flush(); await sleep(100);
    ok(!first, `${name}：打开时整棵发了一次（这一次是应该的）`);
    step = '进游戏大厅'; m.load('web/app.js').go('sport'); await sleep(500); m.page.flush();
    step = '进小游戏屋'; await m.tap('[data-act="playhouse"]'); await sleep(600); m.page.flush(); nodes = count(m.page.prev);
    ok(m.$$('.ph-c').length > 0, `${name}：小游戏屋打开了（${m.$$('.ph-c').length} 张海报，整页 ${nodes} 个节点）`);
    step = '开一局坦克'; const X = await H.start('tank', 3, {}, () => {}); if (!X) throw new Error(`坦克打不开：${m.errors.join(' | ')}`);
    const frames = (n, dt = 33) => { for (let i = 0; i < n; i++) X.st.render(dt); }; frames(1); X.st.hold = true; await sleep(150); frames(120); m.page.flush();
    step = '打赢'; const D = X.g.dbg; for (let i = 0; i < 60 && !X.over; i++) { [...D.foes].forEach((f) => D.kill(f)); frames(40); if (D.me) D.me.god = 9999; }
    ok(!!X.over && !!X.over.win, `${name}：坦克打赢了`); frames(30); await sleep(200); m.page.flush();
    step = '关掉游戏'; X.close(); await sleep(400); m.page.flush(); await sleep(100); ok(!m.$('canvas.da-cv'), `${name}：游戏关掉了`);
    step = '撒彩带'; FX.confetti(70); await sleep(200); m.page.flush(); const bits = m.$$('#fx-layer .confetti').length; ok(bits > 0, `${name}：彩带撒出来了（${bits} 片）`);
    step = '彩带消失'; await sleep(4200); m.page.flush(); await sleep(100); ok(!m.$('#fx-layer .confetti'), `${name}：彩带都收走了`);
    // 连着三个好消息（过关 + 升级 + 勋章常常连着来，每个弹框各撒一批彩带）：孩子一个个点「好」，前一批还没落完后一批又来，中间夹一个飘字
    step = '连着三个好消息'; const win = m.load('dom/globals.js').window;
    for (let i = 0; i < 3; i++) { win.__celebrate(); await sleep(500); if (i === 1) FX.floatText(100, 100, '+5'); await pops(); }
    ok(m.$$('#fx-layer .confetti').length >= 3, `${name}：三批彩带同时在天上（${m.$$('#fx-layer .confetti').length} 片）`);
    await sleep(4600); m.page.flush(); await sleep(100); ok(!m.$('#fx-layer .confetti'), `${name}：三批彩带也都收走了`);
    // 最重的一种：打倒 Boss（110 片）+ 升级（70 片）+ 抽到传说卡（90 片）前后脚到。修之前第一批一删，后面两批全算「变了」，超过 300 处就整棵重发
    step = '三批大彩带'; FX.confetti(70); await sleep(350); FX.confetti(110); await sleep(350); FX.confetti(90); await sleep(300); m.page.flush();
    await sleep(4400); m.page.flush(); await sleep(100); ok(!m.$('#fx-layer .confetti'), `${name}：三批大彩带也都收走了`);
    for (const [k, s] of stat) console.log(`    ${k}：最大一次改 ${s.n} 处、${s.kb.toFixed(1)}KB（共 ${s.times} 次）`);
    ok(!whole.length, `${name}：打开以后没有整棵重发${whole.length ? `，却发了 ${whole.length} 次：${whole.join('、')}` : ''}`);
    const pw = m.app.perf && m.app.perf.whole; ok(pw === undefined || pw === 1, `${name}：perf.whole 记的是 ${pw}（只有打开那一次）`);
    const ps = m.app.perf.packs; const want = ['play', 'cls', 'dig', 'tale', 'evo'];
    ok(packs.join() === want.join() && most === 1, `${name}：空闲时按顺序下了其余分包（${packs.join(' → ')}），一次只下一个`);
    ok(ps.api === api && ps.fail.join() === (first1 ? '' : 'cls') && ps.done.length === (first1 ? 5 : 4), `${name}：${first1 ? '都下好了' : 'cls 没下成就跳过，别的照下'}（用的是 wx.${ps.api}）`);
    if (first1) unit(m.load('dom/render.js'));
    m.report(ok);
  } catch (e) { ok(false, e.stack || String(e)); m.end(); }
}

await walk('新账号', testState(), true);
const rich = richState(); await walk(`老账号（${rich.n} 条记录）`, rich.storage);
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
