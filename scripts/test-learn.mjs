// 课堂出题自测：node scripts/test-learn.mjs [每个出题器跑几遍]。所有单元的每个出题器跑 N 遍，检查题目格式（选项里有答案、选项不重复、排序题能拼出答案、连线题左右不重复）
import { fileURLToPath } from 'node:url';
const N = Number(process.argv[2] || 200);
const D = fileURLToPath(new URL('../public/js/', import.meta.url));
const [m4, m1, m2, m3, m5, mx, en, ch] = await Promise.all(['learn/math4.js', 'learn/math1.js', 'learn/math2.js', 'learn/math3.js', 'learn/math5.js', 'learn/mathx.js', 'learn/english.js', 'learn/chinese.js'].map((f) => import(D + f)));
const L = {
  SUBJECTS: [{ name: '数学', units: [...m1.MATH1, ...m2.MATH2, ...m3.MATH3, ...m4.MATH4, ...m5.MATH5, ...mx.MATHX] }, { name: '英语', units: en.ENGLISH }, { name: '语文', units: ch.CHINESE }],
  sprintQ: mx.sprintQ,
  makeSet(id) { const u = this.SUBJECTS.flatMap((s) => s.units).find((x) => x.id === id); const out = []; const seen = new Set(); for (let t = 0; out.length < 5 && t < 80; t++) { const q = u.gens[t % u.gens.length](); if (!q || seen.has(q.q)) continue; seen.add(q.q); out.push(q); } return out; },
};
const allIds = L.SUBJECTS.flatMap((s) => s.units.map((u) => u.id)); if (new Set(allIds).size !== allIds.length) console.log('单元 id 重复！', allIds.filter((x, i) => allIds.indexOf(x) !== i));
const bad = {}; let total = 0; const types = {};
const note = (u, i, msg, q) => { const k = `${u.id} ${u.name} #${i}: ${msg}`; if (!bad[k]) bad[k] = JSON.stringify(q).slice(0, 220); };
for (const s of L.SUBJECTS) {
  for (const u of s.units) {
    u.gens.forEach((g, i) => {
      for (let t = 0; t < N; t++) {
        let q;
        try { q = g(); } catch (e) { note(u, i, `抛错 ${e.message}`, {}); break; }
        total++;
        if (!q || !q.q) { note(u, i, '空题', q); continue; }
        types[q.type] = (types[q.type] || 0) + 1;
        if (/undefined|NaN|\[object/.test(JSON.stringify(q))) note(u, i, '有 undefined / NaN', q);
        if (q.type === 'choice' || q.type === 'tf') {
          if (!q.opts.includes(String(q.a))) note(u, i, '选项里没有答案', q);
          if (new Set(q.opts).size !== q.opts.length) note(u, i, '选项重复', q);
          if (q.opts.length < 2) note(u, i, '选项不到 2 个', q);
          if (q.type === 'choice' && q.opts.length < 3 && !/多音字/.test(u.name) && !/形近字/.test(u.name)) note(u, i, `只有 ${q.opts.length} 个选项`, q);
        } else if (q.type === 'num') {
          if (!Number.isFinite(q.a) || q.a < 0) note(u, i, '填数答案不对', q);
          if (String(q.a).length > 12) note(u, i, '答案太长', q);
        } else if (q.type === 'order') {
          const pool = q.tokens.slice(); const parts = q.sep ? q.a.split(q.sep) : null;
          if (q.n < 2) note(u, i, '排序不到 2 个', q);
          if (q.tokens.length < q.n) note(u, i, 'token 不够', q);
          if (parts) { for (const p of parts) { const j = pool.indexOf(p); if (j < 0) note(u, i, '拼不出答案', q); else pool.splice(j, 1); } }
          // 有重复 token 时：换一种点法也能拼出同一个答案，没问题；但别有两种不同的正确顺序（这里查不了，只查能拼出）
        } else if (q.type === 'match') {
          const ls = q.pairs.map((p) => String(p[0])); const rs = q.pairs.map((p) => String(p[1]));
          if (q.pairs.length < 3) note(u, i, `只有 ${q.pairs.length} 对`, q);
          if (new Set(ls).size !== ls.length || new Set(rs).size !== rs.length) note(u, i, '连线左右有重复', q);
        } else note(u, i, `不认识的题型 ${q.type}`, q);
      }
    });
    // 一组练习能出满 5 题
    const set = L.makeSet(u.id);
    if (set.length < 5) note(u, 'set', `一组只出了 ${set.length} 题`, {});
  }
}
// 口算冲刺
for (let g = 1; g <= 5; g++) for (let t = 0; t < 500; t++) { const q = L.sprintQ(g); if (!/^\d+(\.\d)?$/.test(q.a) || /NaN|undefined|\d\.\d{2,}/.test(q.q)) { bad[`sprint g${g}`] = JSON.stringify(q); } }
console.log('units', L.SUBJECTS.map((s) => `${s.name} ${s.units.length}`).join('，'), '· 题目', total, JSON.stringify(types));
const ks = Object.keys(bad);
console.log(ks.length ? `✗ 有问题 ${ks.length} 处：` : '全部通过'); if (ks.length) process.exitCode = 1;
for (const k of ks.slice(0, 40)) console.log(' -', k, '\n    ', bad[k]);

// ---------- 错选项（2026-12-26 重出）：英语每句都有三句近似句；答错的提示写得出来；填数题认得出常见的错 ----------
{
  const { NEAR } = await import(D + 'learn/eng-near.js'); const { diagnose } = await import(D + 'learn/diag.js'); const { nearChars } = await import(D + 'learn/zh-near.js'); const e = [];
  const sents = en.ENGLISH.flatMap((u) => u.sents || []).filter((x) => Array.isArray(x) && x.length === 2);
  for (const [s, z] of sents) { const n = NEAR[s]; if (!n) { e.push(`没有近似句：${s}`); continue; } if (n.near.length !== 3 || new Set([s, ...n.near.map((x) => x[0])]).size < 4 || new Set([z, ...n.near.map((x) => x[1])]).size < 4) e.push(`近似句不对：${s}`); if (n.parts.some((p) => !p[0] || !p[1]) || n.parts.filter((p) => p[2]).length !== 1) e.push(`词块不对：${s}`); }
  for (const u of en.ENGLISH.filter((x) => x.sents?.length)) for (const g of u.gens) for (let t = 0; t < 10; t++) { const q = g(); if (!q?.mean) continue; for (const o of q.opts) if (o !== q.a && q.parts && (!q.mean[o] || !q.hints[o])) e.push(`选错没有话说：${q.q.slice(-20)} ${o}`); }
  for (const [q, a, v, want] of [['145 × 23 = ？', 3335, 725, '20'], ['145 × 23 = ？', 3335, 435, '没乘'], ['38 + 45 = ？', 83, 73, '进 1'], ['52 − 27 = ？', 25, 35, '借 1'], ['24 × 3 = ？', 72, 62, '进位'], ['30 × 40 = ？', 1200, 120, '0 的个数'], ['84 ÷ 4 = ？', 21, 22, '22 × 4'], ['6 × 7 = ？', 42, 13, '加法']]) if (!diagnose({ q, a }, v).includes(want)) e.push(`认错了：${q} 答 ${v} → ${diagnose({ q, a }, v)}`);
  if (nearChars('瑟')?.length < 3) e.push('形近字表坏了');
  console.log(e.length ? `错选项有问题 ${e.length} 处：` : '错选项全部通过'); e.slice(0, 20).forEach((x) => console.log(' -', x)); if (e.length) process.exitCode = 1;
}

// ---------- 教具题型（2026-12-08，learn/tools.js）：出题器跑 N 遍，画得出来，模拟点击走一遍「答对」「答错」 ----------
{
  const fs = await import('node:fs');
  const tl = await import(D + 'learn/tools.js'); const { QX } = await import(D + 'learn/qx.js'); const util = await import(D + 'learn/util.js');
  const { GUIDES } = await import('../public/js/learn/guides.js'); const units = new Map(L.SUBJECTS.flatMap((s) => s.units).map((u) => [u.id, GUIDES[u.id] ? { ...u, steps: { title: GUIDES[u.id][0], items: GUIDES[u.id][1] } } : u]));
  const tb = {}; let tn = 0; const tt = {};
  const tnote = (k, msg, q) => { const key = `${k}: ${msg}`; if (!tb[key]) tb[key] = JSON.stringify(q).slice(0, 260); };
  const btn = (ds) => ({ dataset: Object.fromEntries(Object.entries(ds).map(([k, v]) => [k, String(v)])) });
  // 按一下：返回 click 的结果（true 重画 / { done } 交卷）
  const press = (X, q, st, ds) => X.click(btn(ds), q, st);
  const typeNum = (X, q, st, n) => { for (const c of String(n)) press(X, q, st, { tlk: c }); return press(X, q, st, { tlgo: 1 }); };
  const stepTo = (X, q, st, key, target, big, small) => { for (let t = 0; t < 200 && st.v !== target; t++) { const d = target - st.v; press(X, q, st, { [key]: Math.abs(d) >= big ? Math.sign(d) * big : Math.sign(d) * small }); } };
  // 每种题型的「答对」走法
  const solve = {
    angle(X, q, st) { stepTo(X, q, st, 'tladd', q.deg, 10, 1); return press(X, q, st, { tlgo: 1 }); },
    clock(X, q, st) {
      if (q.mode === 'angle') { stepTo(X, q, st, 'tladd', q.deg, 30, 5); return press(X, q, st, { tlgo: 1 }); }
      for (let t = 0; t < 12 && st.m !== q.m; t++) press(X, q, st, { tlm: 5 });
      for (let t = 0; t < 12 && st.h % 12 !== q.h % 12; t++) press(X, q, st, { tlh: 1 });
      return press(X, q, st, { tlgo: 1 });
    },
    abacus(X, q, st) {
      if (q.mode === 'read') return typeNum(X, q, st, q.n);
      for (let k = 0; k < q.rods; k++) for (let t = 0; t < Math.floor(q.n / 10 ** k) % 10; t++) press(X, q, st, { tlrod: k, tlv: 1 });
      return press(X, q, st, { tlgo: 1 });
    },
    vertical(X, q, st) { let r; for (const c of st.plan.cells) r = press(X, q, st, { tlk: c.want }); return r; },
    grid(X, q, st) {
      if (q.mode === 'fig') return typeNum(X, q, st, q.ans);
      let w; let h; // 找一个合适的长方形
      for (h = 1; h <= 6; h++) { for (w = 1; w <= 8; w++) { if ((q.area ? w * h === q.area : true) && (q.peri ? 2 * (w + h) === q.peri : true) && (!q.sq || w === h)) break; } if (w <= 8) break; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) press(X, q, st, { tlg: y * 8 + x });
      return press(X, q, st, { tlgo: 1 });
    },
    build(X, q, st) { press(X, q, st, { tlpart: q.parts.indexOf(q.L) }); press(X, q, st, { tlpart: q.parts.indexOf(q.R) }); return press(X, q, st, { tlgo: 1 }); },
    listen(X, q, st) { const used = []; for (const p of q.a.split(' ')) { const i = q.tokens.findIndex((t, j) => t === p && !used.includes(j)); used.push(i); press(X, q, st, { qxtok: i }); } return press(X, q, st, { qxgo: 1 }); },
  };
  // 「答错」走法：一上来就交 / 拼反
  const wrong = {
    angle: (X, q, st) => { st.v = q.deg > 90 ? q.deg - 10 : q.deg + 10; return press(X, q, st, { tlgo: 1 }); },
    clock: (X, q, st) => { if (q.mode === 'angle') st.v = q.deg + 5; else { st.h = q.h; st.m = (q.m + 5) % 60; } return press(X, q, st, { tlgo: 1 }); },
    abacus: (X, q, st) => (q.mode === 'read' ? typeNum(X, q, st, q.n + 1) : (st.d = st.d.map((_, k) => Math.floor((q.n - 1) / 10 ** k) % 10), press(X, q, st, { tlgo: 1 }))),
    vertical: (X, q, st) => { const c0 = st.plan.cells[0]; press(X, q, st, { tlk: (c0.want + 1) % 10 }); press(X, q, st, { tlk: (c0.want + 3) % 10 }); if (!/位/.test(X.html(q, st, null))) return { done: true, ok: true }; let r; for (const c of st.plan.cells) r = press(X, q, st, { tlk: c.want }); return r; },
    grid: (X, q, st) => (q.mode === 'fig' ? typeNum(X, q, st, q.ans + 1) : (press(X, q, st, { tlg: 0 }), press(X, q, st, { tlg: 9 }), press(X, q, st, { tlgo: 1 }))),
    build: (X, q, st) => { press(X, q, st, { tlpart: q.parts.indexOf(q.R) }); press(X, q, st, { tlpart: q.parts.indexOf(q.L) }); return press(X, q, st, { tlgo: 1 }); },
    listen: (X, q, st) => { for (let i = 0; i < q.n; i++) press(X, q, st, { qxtok: i }); const v = st.picked.map((i) => q.tokens[i]).join(' '); const r = press(X, q, st, { qxgo: 1 }); return v === q.a ? { done: true, ok: false } : r; },
  };
  for (const [id, gens] of Object.entries(tl.TOOL_GENS)) {
    if (!units.has(id)) { tnote(id, '单元不存在', {}); continue; }
    gens.forEach((g, gi) => {
      for (let t = 0; t < N; t++) {
        const k = `${id} #${gi}`; let q;
        try { q = g(); } catch (e) { tnote(k, `抛错 ${e.message}`, {}); break; }
        tn++; tt[q.type] = (tt[q.type] || 0) + 1;
        const X = QX[q.type];
        if (!X || !tl.TOOL_TYPES.includes(q.type)) { tnote(k, `QX 里没有 ${q.type}`, q); break; }
        if (!q.q || q.a == null || q.a === '' || /undefined|NaN|\[object/.test(JSON.stringify(q))) tnote(k, '题目 / 答案不对', q);
        if (q.type === 'listen') {
          if (!/^<button class="lq-say ?" data-say="/.test(q.q)) tnote(k, '听力题开头不是读音按钮', q);
          const f = fileURLToPath(new URL('../public' + util.voiceUrl(q.a), import.meta.url)); if (!fs.existsSync(f)) tnote(k, `没有读音文件 ${f}`, q);
        }
        try {
          for (const [path, fn] of [['答对', solve], ['答错', wrong]]) {
            const st = X.init(q); const h0 = X.html(q, st, null);
            if (/undefined|NaN|\[object/.test(h0)) { tnote(k, `${path}前画出来有 undefined / NaN`, h0); }
            const r = fn[q.type](X, q, st);
            if (!r || !r.done) { tnote(k, `${path}没交卷`, q); continue; }
            if (r.ok !== (path === '答对')) tnote(k, `${path}判成了 ${r.ok}`, { q, st });
            const h1 = X.html(q, st, { ok: r.ok, pick: r.pick });
            if (/undefined|NaN|\[object/.test(h1)) tnote(k, `${path}后画出来有 undefined / NaN`, h1);
          }
        } catch (e) { tnote(k, `模拟点击抛错 ${e.stack.split('\n').slice(0, 2).join(' ')}`, q); break; }
      }
    });
  }
  // 讲解示意图
  for (const [id, steps] of Object.entries(tl.GUIDE_TOOL)) {
    const u = units.get(id); if (!u) { tnote(id, 'GUIDE_TOOL 单元不存在', {}); continue; }
    for (const [i, [kind, p]] of Object.entries(steps)) {
      if (!u.steps || Number(i) >= u.steps.items.length) tnote(id, `GUIDE_TOOL 第 ${i} 步不存在`, {});
      const h = tl.toolDemo(kind, p); if (/undefined|NaN|\[object|<button/.test(h)) tnote(id, `示意图 ${kind} 不对`, h);
    }
  }
  // 难点讲解（12-28）：一到五年级，每个年级至少 6 个单元；提问跟着哪一步、选项有没有重复；一、二年级一句不超过 14 个字
  const { SUBJECTS } = await import('../public/js/learn/units.js'); const ASK4 = (await import('../public/js/learn/math4.js')).GUIDE_ASK; const asksOf = (id) => (GUIDES[id] ? GUIDES[id][2].map(([at, q, opts]) => ({ at, q, opts })) : ASK4[id] || []); const cnt = {};
  for (const u of SUBJECTS[0].units.filter((x) => x.steps)) {
    cnt[u.id[0]] = (cnt[u.id[0]] || 0) + 1; const ask = asksOf(u.id); if (!ask.length) tnote(u.id, '难点讲解没有提问', {});
    for (const a of ask) if (!(a.at < u.steps.items.length) || new Set(a.opts).size !== a.opts.length || a.opts.length < 2) tnote(u.id, '难点讲解的提问不对', a);
    if (u.id[0] < 3) for (const t of [...u.steps.items, ...ask.map((a) => a.q)]) for (const w of t.split(/[。？]/)) if (w.replace(/[，：、\s]/g, '').length > 14) tnote(u.id, '这句超过 14 个字', w);
  }
  for (const g of [1, 2, 3, 4, 5]) if (!(cnt[g] >= 6)) tnote(`${g} 年级`, `难点讲解只有 ${cnt[g] || 0} 个，至少 6 个`, {}); for (const id of Object.keys(GUIDES)) if (!units.get(id)) tnote(id, '难点讲解的单元不存在', {});
  console.log('难点讲解', Object.entries(cnt).map(([g, n]) => `${g} 年级 ${n} 个`).join('、'));
  console.log('教具', Object.keys(tl.TOOL_GENS).length, '个单元 · 题目', tn, JSON.stringify(tt));
  const tk = Object.keys(tb);
  console.log(tk.length ? `教具有问题 ${tk.length} 处：` : '教具全部通过');
  for (const k of tk.slice(0, 40)) console.log(' -', k, '\n    ', tb[k]);
  if (tk.length) process.exitCode = 1;
}
