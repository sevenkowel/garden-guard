// 小节课：node scripts/mini-test/bg-lesson.mjs [课…]（全部约 45 秒，几节同时跑）。在假小程序里从头到尾真的点、真的拖一遍，再查记录和奖励
//   hall 大厅；field angle… 四年级的动手课，一节一段剧本；hand1 hand2 hand3 hand5 别的年级的动手课，照每一步交出来的 play 走；
//   g1 g2 g3 g5 curio 走模板的新课，一节不漏（四年级和好奇屋的老模板课由 test-courses.mjs 查）：动手板先故意做错一次（要有提示），再做对。这几组把等待时间缩到五分之一
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boot, sleep as sleep0, testState } from './bg-lib.mjs';
const ALL = ['hall', 'field', 'angle', 'window', 'river', 'melon', 'hand1', 'hand2', 'hand3', 'hand5', 'g1', 'g2', 'g3', 'g5', 'curio']; const args = process.argv.slice(2);
if (args.length !== 1) { // 几节分开跑，互不影响
  const me = fileURLToPath(import.meta.url); const out = await Promise.all((args.length ? args : ALL).map((k) => new Promise((r) => { let s = ''; const p = spawn(process.execPath, [me, k]); p.stdout.on('data', (d) => { s += d; }); p.stderr.on('data', (d) => { s += d; }); p.on('close', (c) => r([k, c, s])); })));
  for (const [k, , s] of out) console.log(`【${k}】\n${s.trim()}`); const n = out.filter((x) => x[1]).length; console.log(n ? `✗ ${n} 节没过` : '全部通过'); process.exit(n ? 1 : 0);
}
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; }; const id = args[0];
const many = /^(g\d|hand\d|curio)$/.test(id); const FAST = /^(g\d|curio)$/.test(id) ? 5 : 1; const sleep = (ms) => sleep0(ms); if (FAST > 1) { const T = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => T(f, (ms || 0) / FAST, ...a); }
const m = await boot({ storage: testState() }); const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out/lesson');
try {
  const S = m.load('web/store.js'); await sleep(500); if (m.$('[data-pick="k1"]')) { await m.tap('[data-pick="k1"]'); await sleep(700); }
  const top = () => [...m.$$('.modal-bg')].pop(); for (let i = 0; i < 8 && top(); i++) { await m.tap(top().querySelector('[data-a="ok"], .m-x, button')); await sleep(400); }
  if (id === 'hall') {
    await m.tap('#tabbar [data-tab="study"]'); await sleep(900); const g = S.gradeNum(); ok(!!m.$('.sh-curio'), '课堂大厅有好奇屋'); ok(!!m.$('.sh-today'), `${g} 年级：${m.$('.sh-today') ? '有' : '没有'}「今天这一节」`);
    { const P = m.load('cls/lib/study-pages.js'); const { lessonById } = m.load('web/lessons.js'); const p = S.profile(); const old = p.grade; for (const [n, t] of [...'一二三四五'].entries()) { p.grade = `${t}年级`; const l = lessonById(/sh-today[^>]*data-lesson="(\w+)"/.exec(P.studyTabHtml())?.[1]); ok(l?.grade === n + 1, `${t}年级第一次来，「今天这一节」是「${l?.name}」`); } p.grade = old; }
    await m.tap('.sh-today'); await sleep(900); ok(/先猜，不用算/.test(m.$('.cl')?.textContent || ''), '点「今天这一节」进了第一课'); await m.tap('.cl [data-quit]'); await sleep(500); ok(!m.$('.cl'), '叉号能关');
    await m.tap('[data-studysec="math"]'); await sleep(500); await m.tap('[data-unit="4a4"]'); await sleep(500); ok(!!m.$('[data-lesson="field"]'), '单元页里有小节课'); await m.tap('[data-lesson="field"]'); await sleep(900); ok(!!m.$('.cl .cl-cv'), '从单元页也能进去');
    m.load('dom/globals.js').window.history.back(); await sleep(500); ok(!m.$('.cl') && !!m.$('[data-go-practice]'), '返回键回到单元页');
    // 「今天要做」里点「课堂」也走得到；家长把玩法全关了、今天的游戏时间用完了，小节课照样能上（课堂不算玩）
    { const A = m.load('web/app.js'); const { PLAYS } = m.load('web/data.js'); const T = m.load('web/today.js');
      const until = async (f) => { for (let t = 0; t < 6000; t += 60) { const v = f(); if (v) return v; await sleep(60); } return null; }; S.setSettings({ appCapOn: true, appCap: 0, appCapRest: 0 }); PLAYS.forEach((p) => S.setPlayOff(p.key, true));
      ok(!T.shown('battle') && (S.derive().testAll || S.playOver()), '玩法全关、游戏时间用完');
      A.go('home'); await sleep(300); A.openToday(); const row = await until(() => m.$$('.td-row').find((x) => x.querySelector('b')?.textContent === '课堂')); ok(!!row, '「今天要做」里有「课堂」'); await m.tap(row); await m.tap(await until(() => m.$('.sh-today'))); ok(!!(await until(() => m.$('.cl .cl-hd'))), '从「今天要做」走到了今天这一节'); await m.tap('.cl [data-quit]'); }
  } else if (many) {
    const C = m.load('cls/lib/shell.js'); const { LESSONS, CURIO } = m.load('web/lessons.js'); const { courseOf } = m.load('cls/lib/courses.js'); const HAND = { 1: ['ten', 'pay'], 2: ['ruler', 'times'], 3: ['walk', 'cake'], 5: ['hundred', 'cut'] }; const own = [...Object.values(HAND).flat(), ...ALL];
    const list = id === 'curio' ? CURIO.map((x) => x.id) : id[0] === 'h' ? HAND[id[4]] : LESSONS.filter((x) => String(x.grade) === id[1]).map((x) => x.id); const text = () => m.$('.cl')?.textContent || ''; let n = 0;
    for (const k of list.filter((x) => id[0] === 'h' || (!own.includes(x) && courseOf(x).do))) {
      try {
        let done = null; const Q = await C.openLesson(k, { onDone: (r) => { done = r; } }); await sleep(120);
        const till = async (f, t) => { for (let i = 0; i < 160; i++) { if (f()) return; await sleep(25); } throw new Error(`第 ${Q.i + 1} 步等不到：${t}`); };
        const l = async (x) => { await till(() => m.$(`.cl [data-l="${x}"]`), x); await m.tap(`.cl [data-l="${x}"]`); }; const right = async () => { await till(() => m.$('.cl [data-lo]') && Q.K.opt, '选项'); await m.tap(`.cl [data-lo="${Q.K.list.findIndex((x) => x[1])}"]`); };
        const num = async (v) => { await till(() => m.$('.cl [data-lk]'), '数字键盘'); for (const c of [...String(v), '好']) await m.tap(`.cl [data-lk="${c}"]`); }; const go = () => !!m.$('.cl-dr .btn'); const next = async (i) => { await till(() => go() || Q.i !== i || m.$('.cl-end'), '讲解或下一步'); if (go()) { await m.tap('.cl-dr .btn'); await till(() => !go(), '下一步'); } };
        const at = (x, y) => { const r = m.$('.cl-cv').getBoundingClientRect(); const H = Q.K.st.g.H; const z = Math.min(r.width / 390, r.height / H); return [r.left + (r.width - 390 * z) / 2 + x * z, r.top + (r.height - H * z) * 0.4 + y * z]; };
        // 小程序里画布的位置要量两回才准，刚换步就按会按偏：连着三次一样了再动手
        const still = async () => { let last = ''; let same = 0; for (let i = 0; i < 60 && same < 3; i++) { const r = m.$('.cl-cv').getBoundingClientRect(); const k = [r.left, r.top, r.width, r.height].join(); same = r.height && k === last ? same + 1 : 0; last = k; await sleep(50); } };
        const drag = async (pts) => { await still(); const cv = m.$('.cl-cv'); m.touch(cv, 'start', [[1, ...at(...pts[0])]]); for (const p of pts.slice(1)) { await sleep(20); m.touch(cv, 'move', [[1, ...at(...p)]]); } await sleep(20); m.touch(cv, 'end', [[1, ...at(...pts[pts.length - 1])]]); await sleep(120); };
        while (!m.$('.cl-end')) {
          const i = Q.i;
          if (Q.h.play) { for (const a of Q.h.play) { if (a === 'pick') await right(); else if (a === 'dr') { await till(go, '讲解'); await m.tap('.cl-dr .btn'); await sleep(200); } else if (a.drag) await drag(a.drag); else if (Array.isArray(a)) await drag([a]); else if (a[0] === 'n') await num(a.slice(2)); else await l(a.slice(2)); } if (m.$('.cl-cv')) m.shot(m.$('.cl-cv'), path.join(OUT, `${k}_${i + 1}.png`)); } else if (i === 0 || i === 4) await right();
          else if (i === 1) { await l('clue0'); await l('clue1'); await l('ok'); } else if (i === 2) {
            const w = Q.h.bad?.(); if (w) { if (Q.h.pre) await l(Q.h.pre()); await l(w); if (!m.$('.cl-note .nq-tip')) throw new Error('做错了没有提示'); }
            for (let r = 0; r < 12; r++) { const more = Q.h.more?.(); for (const x of Q.h.keys()) await l(x); if (!more) break; const g = m.$('.cw-goal')?.textContent; await till(() => m.$('.cw-goal')?.textContent !== g, '下一个要求'); }
          } else { const t = courseOf(k).practice[0]; if (t.type === 'num') await num(t.a); else { if (!m.$('.cl [data-lo]')) await l('said'); await right(); } }
          await next(i); if (m.$('.cl-end')) break; await till(() => Q.i !== i, '下一步');
        }
        if (!/回家考考/.test(text())) throw new Error('学完页没有「回家考考」'); await m.tap('.cl [data-l="end"]'); await sleep(150); const e = S.derive().lessons.at(-1);
        if (done?.id !== k || m.$('.cl')) throw new Error('学完没关掉'); if (e.cls !== k && e.curio !== k) throw new Error('没有记下来'); if (!n && !(id === 'curio' ? e.insp === 2 && !e.sun : e.sun > 0)) throw new Error('今天第一节没给奖');
        // 动手课：每一步再故意做错一次，要说得出差在哪
        if (id[0] === 'h') for (let i = 0; i < Q.n; i++) { const q = await C.openLesson(k, { step: i }); await sleep(120); q.h.demo?.(); if (q.h.wrong) { q.h.wrong(); await sleep(60); if (!m.$('.cl-note .nq-tip')) throw new Error(`第 ${i + 1} 步做错了没有提示`); } await m.tap('.cl [data-quit]'); await sleep(150); }
        n++; if (id[0] === 'h') ok(true, `${k}：${Q.n} 步都走通，做错每步有提示`);
      } catch (e) { ok(false, `${k} ${e.message}`); if (m.$('.cl [data-quit]')) { await m.tap('.cl [data-quit]'); await sleep(300); } }
    }
    ok(n > 0, `${n} 节从头走到尾，都记下来了`);
  } else {
    const C = m.load('cls/lib/shell.js'); let done = null; const Q = await C.openLesson(id, { onDone: (r) => { done = r; }, hot: true }); await sleep(500); const cv = () => m.$('.cl-cv');
    const at = (x, y) => { const r = cv().getBoundingClientRect(); const H = Q.K.st.g.H; const k = Math.min(r.width / 390, r.height / H); return [r.left + (r.width - 390 * k) / 2 + x * k, r.top + (r.height - H * k) * 0.4 + y * k]; };
    const drag = async (pts) => { m.touch(cv(), 'start', [[1, ...at(...pts[0])]]); for (const p of pts.slice(1)) { await sleep(20); m.touch(cv(), 'move', [[1, ...at(...p)]]); } await sleep(20); m.touch(cv(), 'end', [[1, ...at(...pts[pts.length - 1])]]); await sleep(120); };
    const press = (x, y) => drag([[x, y]]); const has = (t) => (m.$('.cl')?.textContent || '').includes(t);
    const till = async (f, t) => { for (let i = 0; i < 80; i++) { if (f()) return true; await sleep(50); } ok(false, `等不到：${t}`); throw new Error('停在第 ' + (Q.i + 1) + ' 步'); };
    const dr = async (t) => { await till(() => m.$('.cl-dr .btn'), '讲解'); ok(has(t), `第 ${Q.i + 1} 步讲明白：${t}`); if (cv()) m.shot(cv(), path.join(OUT, `${id}_${Q.i + 1}.png`)); await m.tap('.cl-dr .btn'); await sleep(250); };
    const pick = async (t) => { await till(() => [...m.$$('.cl [data-lo]')].some((b) => b.textContent.trim() === t), `选项「${t}」`); await m.tap([...m.$$('.cl [data-lo]')].find((b) => b.textContent.trim() === t)); };
    const l = async (k) => { await till(() => m.$(`.cl [data-l="${k}"]`), k); await m.tap(`.cl [data-l="${k}"]`); };
    const num = async (n) => { for (const c of [...String(n), '好']) await m.tap(`.cl [data-lk="${c}"]`); };
    const arc = (cx, cy, a, b, r) => Array.from({ length: 13 }, (_, i) => { const d = ((a + ((b - a) * i) / 12) * Math.PI) / 180; return [cx + r * Math.cos(d), cy - r * Math.sin(d)]; });
    const PLAY = {
      async field() {
        await l('ok'); ok(has('先拖一下圆点'), '没猜就按：提醒先猜'); await drag([[45, 372], [120, 372], [195, 372]]); await l('ok'); ok(Q.K.G.guess === 3000, `猜的是 ${Q.K.G.guess}`);
        await drag([[360, 200], [360, 15 + 16.5 * 12]]); await l('ok'); ok(has('还是两位数'), '切在 12 行：说清为什么不好'); await drag([[360, 200], [360, 20 + 16.5 * 20]]); await l('ok'); await dr('切得好');
        await num(99); ok(has('拆成'), '算错了：给提示'); await num(435); await dr('435'); for (let i = 0; i < 9; i++) await l('ok'); await dr('2900');
        await drag([[200, 325], [180, 250], [170, 186]]); await press(200, 324); ok(has('黄色的 3 行'), '点错行：说清那是哪块'); await press(200, 362); await dr('一开始猜 3000');
        await press(180, 122); await l('ok'); ok(has('10 行'), '独立切分：先发现还没切出整十行');
        await press(180, 194); await l('ok'); await press(180, 178);
        for (const n of [426, 2130, 2556]) await num(n); await dr('2556'); await drag([[250, 300], [230, 300], [212, 300]]); await dr('690 变成了 2760');
      },
      async angle() {
        await drag(arc(96, 350, 0, 60, 180)); await dr('就是角'); await press(150, 150); ok(has('你猜红角大'), '先猜'); await drag([[285, 335], [180, 230], [86, 152]]); await dr('没想到吧');
        for (let i = 0; i < 7; i++) await l('more'); await l('ok'); ok(has('铺出去了'), '多铺了：看得出来'); await l('less'); await l('ok'); await dr('18 片小角');
        await drag([[200, 340], [195, 260], [190, 188]]); ok(has('第二步'), '红点对准了'); await drag(arc(190, 232, 0, 24, 120)); await dr('0 对边'); await drag(arc(195, 226, 0, 60, 172)); await dr('60°');
        await pick('比直角大'); await till(() => m.$('.cl [data-lk]'), '键盘'); await num(50); ok(has('比直角还小'), '读反了：和估的对不上'); await num(130); await dr('130°');
        await drag([[320, 200], [200, 200], [140, 200]]); await pick('没从 0 那头数，看成了另一圈'); await dr('教会了');
      },
      async window() {
        for (const [x, y] of [[90, 90], [230, 80], [347, 100], [200, 266]]) await press(x, y); await l('ok');
        await till(() => has('1 / 3'), '听音'); await press(90, 90); ok(has('这是 window'), '找错了：告诉它点的是什么'); await press(347, 100); await till(() => has('2 / 3'), '第二个'); await press(90, 90); await till(() => has('3 / 3'), '第三个'); await press(230, 80); await dr('black 是黑色');
        for (const n of [0, 1, 2]) await l(`p${n}`); await l('ok'); await pick('打开窗户'); ok(has('打开是 open'), '听错了：说清差在哪'); await pick('擦窗户'); await till(() => has('拿起抹布'), '抹布');
        const w = []; for (let y = 40; y < 345; y += 45) { w.push([40, y], [130, y], [220, y], [310, y], [350, y], [350, y + 22], [260, y + 22], [170, y + 22], [80, y + 22], [40, y + 22]); } await drag(w); await dr('擦亮了');
        for (const t of ['blackboard', 'desk', 'open']) { await pick(t); await sleep(1100); } await dr('换个词'); await l('said'); for (const n of [1, 0, 2, 3]) await l(`u${n}`); ok(has("用 Let's 开头"), '排错了：说清哪里不对'); for (const n of [3, 1, 0, 2]) await l(`u${n}`); await dr('你自己拼出来了');
        await l('w0'); ok(has('没写错'), '点错词：说明这个没错'); await l('w1'); await pick('clean'); await dr('教会了');
      },
      async river() {
        await l('ok'); await l('g1'); await l('g2'); await pick('太阳很高，光从头顶直直地照下来'); ok(has('快落山'), '选错了：说清差在哪'); await pick('太阳很低，光贴着江面，像一条带子平平地铺开'); await dr('很厉害');
        await drag([[300, 40], [300, 60]]); ok(has('再往下'), '拖一半：接着引导'); await drag([[300, 60], [300, 90], [300, 118]]); await pick('太阳很低，斜着照，只有一部分江面映着霞光'); await dr('是你让江水红起来的');
        await press(54, 80); ok(has('十五前后'), '选满月：说明不对'); await press(242, 80); await pick('一颗颗圆圆亮亮的珍珠'); await dr('可爱'); await l('v2'); ok(has('太阳还没落山'), '排错：给线索'); for (const n of [0, 1, 2, 3]) await l(`v${n}`); await dr('整首诗');
        for (const t of ['残', '瑟', '真']) { await pick(t); await sleep(1100); } await dr('三个字'); await l('proof1'); await l('proof3'); await pick('这里的「可怜」是「可爱」，诗人很喜欢这个晚上'); await dr('教会了');
      },
      async melon() {
        await pick('沉到底'); await sleep(500); for (const i of [0, 1, 2, 3]) { await press(56 + i * 92, 410); await sleep(1500); } await dr('和你猜的不一样'); await pick('西瓜'); ok(has('谁更重'), '猜错了：让它回想刚才'); await pick('一样大的水'); await dr('托起来'); await pick('猕猴桃'); await dr('一样大的水比');
        await pick('还是浮着'); await dr('反而沉下去'); await pick('小石子'); await dr('就是这样'); await pick('船里面有很多空的地方，整个算下来，比一样大的水轻'); await dr('一个道理'); await pick('西瓜那么重，却浮在水上'); await dr('教会了');
      },
    };
    const d0 = S.derive(); await PLAY[id](); await till(() => m.$('.cl-end'), '学完页'); const e = S.derive().lessons.at(-1); ok(has('回家考考'), '学完页：今天弄明白了 + 回家考考'); await m.tap('.cl [data-l="end"]'); await sleep(400); ok(done?.id === id && !m.$('.cl'), '点「好的」关掉，回到原来那页');
    if (id === 'melon') { ok(e.curio === id && e.insp === 2 && !e.sun, `好奇屋：第一次给 ${e.insp} 点灵感，不给阳光`); ok(!S.recordCurio({ id, name: '', correct: 5, total: 5 }).insp, '同一天第二次不再给'); ok(S.derive().math.leftToday === d0.math.leftToday, '不占每天有奖的 3 组'); }
    else {
      ok(e.cls === id && e.correct === 5 && e.sun > 0 && (id !== 'field' || (!e.independent && e.help.includes(5))), `记成一组：答对 ${e.correct}/${e.total}，阳光 ${e.sun}，灵感 ${e.insp}`); const d1 = S.derive(); ok(d1.math.leftToday === d0.math.leftToday - 1, '算今天有奖的一组'); ok((d1.math.units[e.unit]?.best || 0) === (d0.math.units[e.unit]?.best || 0), '单元的星星还是要做练习拿');
      const r = S.recordLesson({ unit: e.unit, name: '', correct: 5, total: 5, hot: true, extra: { cls: id } }); ok(r.repeat && r.sun < e.sun, `今天再学一遍：阳光减半（${r.sun}）`);
    }
  }
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); m.end(); }
process.exit(bad ? 1 : 0);
