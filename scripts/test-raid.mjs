// 花园行动出题自测：node scripts/test-raid.mjs [每种场景出几题]。五个年级 × 数学 / 语文 × 换弹 / 开锁，查题目在画布上能不能画、能不能答对
import { fileURLToPath } from 'node:url';
const N = Number(process.argv[2] || 400);
globalThis.location ||= { search: '' }; globalThis.window ||= globalThis; globalThis.addEventListener ||= () => {}; globalThis.document ||= { addEventListener() {}, querySelector() { return null; } };
const D = fileURLToPath(new URL('../public/js/learn/', import.meta.url));
const [m4, m1, m2, m3, m5, mx, ch, rq] = await Promise.all(['math4', 'math1', 'math2', 'math3', 'math5', 'mathx', 'chinese', 'raid-q'].map((f) => import(`${D}${f}.js`)));
const ALL = { math: [...m1.MATH1, ...m2.MATH2, ...m3.MATH3, ...m4.MATH4, ...m5.MATH5, ...mx.MATHX], chn: ch.CHINESE };
const bad = new Map(); let total = 0; const modes = {};
const note = (k, q) => { if (!bad.has(k)) bad.set(k, JSON.stringify({ t: q.title, m: q.mode, a: q.a, o: q.opts, l: q.tiles, u: q.item?.unit }).slice(0, 240)); };
for (const subj of ['math', 'chn']) for (let g = 1; g <= 5; g++) for (const half of ['上', '下']) {
  const units = ALL[subj].filter((u) => { const x = Number(/\d/.exec(u.id)[0]); return x < g || (x === g && (half === '下' || u.book !== '下')); });
  const maker = (o = {}) => rq.makeAsker({ subj, units, grade: g, zh: { can: () => true, say() {} }, ...o }); const A = maker(); const rep = new Set(); let dup = 0; const seen = new Set();
  for (let i = 0; i < N; i++) {
    const kind = ['mag', 'easy', 'mag', 'lock', 'mag', 'hard'][i % 6]; const q = A.next(kind); total++; const w = `${subj} ${g}${half} ${kind} ${q.mode}`; modes[`${subj}${g}${half} ${kind} ${q.mode}`] = (modes[`${subj}${g}${half} ${kind} ${q.mode}`] || 0) + 1;
    if (seen.has(q.title)) dup++; seen.add(q.title); if (seen.size > 40) seen.delete(seen.values().next().value);
    if (!q.title || /undefined|NaN|\[object|<\/|<[a-z]|&[a-z]+;/.test(q.title + q.why)) note(`${w} 题目里有怪字`, q);
    if (/lq-|mq-|<img/.test(q.rec.q)) if (!/lq-(py|say)/.test(q.rec.q)) note(`${w} 要看图的题`, q);
    if (/上图|下图|图中|看图|如图/.test(q.title)) note(`${w} 提到图`, q);
    if (q.mode === 'pick' && (!q.opts.includes(q.a) || new Set(q.opts).size !== q.opts.length || q.opts.length > 4)) note(`${w} 选项不对`, q);
    if (q.mode === 'num' && !/^\d+(\.\d+)?$/.test(q.a)) note(`${w} 键盘按不出来`, q);
    if (q.mode === 'spell') { const t = q.tiles.slice(); for (const c of q.ans) { const j = t.indexOf(c); if (j < 0) { note(`${w} 拼不出来`, q); break; } t.splice(j, 1); } }
    if (!units.some((u) => u.id === q.item.unit)) note(`${w} 单元不对`, q);
    if (i < 3) { A.miss(q); rep.add(q.title); }
  }
  if (dup > N * 0.12) note(`${subj} ${g}${half} 重复太多 ${dup}/${N}`, {});
  // 上次做错的题：认领背包时考它；错题本里的题带着编号回来
  const w1 = { ...units[units.length - 1].gens[0](), unit: units[units.length - 1].id }; if (rq.plainQ(w1, true)) { const q = maker({ lost: [w1], mistakes: [{ ...w1, id: 'x:0' }] }).next('lost'); if (q.rec.id !== 'x:0') note(`${subj} ${g}${half} 上次的错题没考到`, q); }
}
// 12-24 局里的题：字短、选项不重复、有正确答案；数学是一个算式两扇门，英语是三个箱子
{ const say2 = (k, x) => { if (!bad.has(k)) bad.set(k, JSON.stringify(x).slice(0, 240)); }; const ev2 = (e) => Function(`return ${e.replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/（/g, '(').replace(/）/g, ')')}`)();
  for (let g = 1; g <= 5; g++) { const units = ALL.math.filter((u) => Number(/\d/.exec(u.id)[0]) <= g); const A = rq.makeAsker({ subj: 'math', units, grade: g, zh: { can: () => true, say() {} } }); let none = 0; let easy = 0; for (let i = 0; i < 150; i++) { const q = A.scene(); total++; if (!q) { none++; continue; } if (g >= 3 && /(^|\D)[01](\D|$)/.test(q.sum)) easy++; if (q.opts.length !== 2 || new Set(q.opts).size !== 2 || !q.opts.includes(String(q.a)) || Math.abs(ev2(q.sum) - Number(q.a)) > 1e-6 || q.sum.length > 12 || q.opts.some((o) => !/^\d+$/.test(o)) || !q.item?.unit || !q.rec?.q) say2(`石门 ${g} 年级`, q); } if (easy > 3) say2(`石门 ${g} 年级太简单 ${easy}/150`, {}); if (none > 15) say2(`石门 ${g} 年级出不来 ${none}`, {}); }
  const en = await import(`${D}english.js`); const EU = Object.values(en).find((v) => Array.isArray(v) && v[0]?.words); if (!EU) say2('英语单元没找到', Object.keys(en)); else for (let g = 1; g <= 5; g++) { const A = rq.makeAsker({ subj: 'eng', units: EU.slice(0, 6 + g * 4), grade: g }); for (let i = 0; i < 150; i++) { const q = A.scene(); total++; if (!q || q.opts.length !== 3 || new Set(q.opts).size !== 3 || !q.opts.includes(q.a) || !q.voice || !q.item?.unit || !q.rec?.q || (g <= 2 && q.rev)) say2(`英语箱子 ${g} 年级`, q); } } }
// 12-22 压弹：应急题要一眼能答；换掉的题下一局先还；答错的过三题出同类；练熟了升级；拆开算每一步都对
const C = await import(`${D}raid-calc.js`); const say = (k, x = {}) => { if (!bad.has(k)) bad.set(k, JSON.stringify(x).slice(0, 240)); }; const ev = (e) => Function(`return ${e.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')}`)();
for (const subj of ['math', 'chn']) for (let g = 1; g <= 5; g++) { const units = ALL[subj].filter((u) => Number(/\d/.exec(u.id)[0]) <= g); const A = rq.makeAsker({ subj, units, grade: g, zh: { can: () => true, say() {} }, fast: () => false }); let slow = 0; for (let i = 0; i < 80; i++) { const q = A.next('urgent'); total++; if (q.mode === 'spell' || q.title.length > 34) say(`${subj} ${g} 应急题太长`, q.title); if (!C.glance(q)) slow++; if (C.needWork(q)) say(`${subj} ${g} 应急题要列竖式`, q.title); } if (slow > 8) say(`${subj} ${g} 应急题不是一眼能答的有 ${slow}/80`);
  const f = units[units.length - 1]; const B2 = rq.makeAsker({ subj, units, grade: g, zh: { can: () => true, say() {} }, focus: f.id }); let n = 0; for (let i = 0; i < 80; i++) if (B2.next('mag').item.unit === f.id) n++; if (f.gens.some((x) => rq.plainQ({ ...x() })) && n < 16) say(`${subj} ${g} 部门任务的题太少 ${n}/80 ${f.name}`);
  const one = B2.next('mag'); const B3 = rq.makeAsker({ subj, units, grade: g, zh: { can: () => true, say() {} }, skipped: [{ ...one.rec, unit: one.item.unit }] }); if (!Array.from({ length: 8 }, () => B3.next('mag').title).includes(one.title)) say(`${subj} ${g} 换掉的题没还回来`, one.title);
  B3.miss(one); const back = Array.from({ length: 7 }, () => B3.next('mag')); if (!back.some((q) => q.item.unit === one.item.unit)) say(`${subj} ${g} 答错的没再考`, one.title); }
{ let split = 0; for (let g = 3; g <= 5; g++) { const units = ALL.math.filter((u) => Number(/\d/.exec(u.id)[0]) === g); const A = rq.makeAsker({ subj: 'math', units, grade: g, zh: null }); for (let i = 0; i < 1500; i++) { const q = A.next(i % 2 ? 'mag' : 'lock'); const st = C.stepsOf(q); const col = C.colOf(q); if (st) { split++; if (st.length < 2 || st.some((x) => !Number.isFinite(Number(x.a)) || Number(x.a) < 0 || !x.t)) say('拆开算的步骤不对', { t: q.title, st }); const w = st[st.length - 1]; const m = /^([\d.\s+−×÷()]+)=/.exec(w.t); if (m && Math.abs(ev(m[1]) - Number(w.a)) > 1e-6) say('拆开算最后一步算错', { t: q.title, w }); if (Number(w.a) !== Number(q.a)) say('拆开算最后一步不是答案', { t: q.title, a: q.a, w }); } if (col && !col.order?.length) say('竖式没有格子', q.title); if (!C.hintOf(q, '0')) say('没有提示', q.title); } } if (split < 100) say(`能拆开算的题太少 ${split}`); }
{ let s = null; for (const c of ['fff', 'xx']) { s = C.learnFast(s, c); if (c === 'fff' && !s.on) say('连着三次秒答没升级', s); } if (s.on) say('连错两次没退回来', s); }
{ const { EASY, easyWord } = await import('../public/js/learn/raid-words.js'); for (const [a, b] of EASY) { if (EASY.some(([x]) => b.includes(x))) say('低年级的说法里还有大人词', b); if (easyWord(`去${a}看看`) !== easyWord(easyWord(`去${a}看看`))) say('低年级的说法换两遍不一样', a); }
  const E2 = await import('../public/js/learn/raid-eco.js'); const B2 = await import('../public/js/learn/raid-base.js'); const all = [...E2.LEVELS.map((x) => x.name), ...B2.STATIONS.flatMap((x) => [x.name, ...x.ups])].map(easyWord); for (const t of all) if (/理赔|军需处|战备值|契约|机密|绝密|工时|特勤处|密匣/.test(t)) say('低年级还看得到大人词', t); }
console.log(`花园行动出题 ${total} 道`); if (process.argv[3]) console.log(modes);
for (const [k, v] of bad) console.log(' -', k, '\n    ', v); console.log(bad.size ? `有问题 ${bad.size} 处` : '全部通过'); process.exit(bad.size ? 1 : 0);
