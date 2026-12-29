// 所有 AI 请求都走这里（2026-12-29，方案第 2.5 步）：选哪家哪个模型、主用的坏了换备用、记用量、算钱、看预算
// 现在用它的：试卷识别（paper-ai.js）。以后拍题、创作也用 hub.chat({ use, messages, name, schema })，别自己去 fetch
// 三个文件都在数据目录里，不进仓库：ai-keys.json 密钥（只有这个程序读得到，不往外给）、ai.json 设置、ai-log.json 用量（只有数字，没有题目、照片）
// 接口网址写死在这里，后台改不了：不然有人进了后台，把网址改成自己的就能骗走密钥
const fs = require('fs');
const path = require('path');

// 三家都是 OpenAI 那种 /chat/completions；网址、关思考的写法、价格是 12-29 照官方文档核对的
const PROVIDERS = {
  ark: { name: '火山引擎（豆包）', base: 'https://ark.cn-beijing.volces.com/api/v3', key: /^ark-[\w-]{10,}$/, console: 'https://console.volcengine.com/ark', max: 'max_completion_tokens' },
  deepseek: { name: 'DeepSeek', base: 'https://api.deepseek.com', key: /^sk-[\w-]{10,}$/, console: 'https://platform.deepseek.com', max: 'max_tokens', balance: '/user/balance' },
  tencent: { name: '腾讯云（混元）', base: 'https://tokenhub.tencentmaas.com/v1', key: /^[\w-]{16,}$/, console: 'https://console.cloud.tencent.com/tokenhub', max: 'max_tokens' },
};
// price：元 / 百万 token [输入, 输出, 缓存命中的输入]。分忙闲的按忙的算，宁可多估。json：schema 能按写好的格式回；object 只能保证是 JSON
const MODELS = [
  { id: 'doubao-seed-2-2-turbo-261215', p: 'ark', name: '豆包 Seed 2.2 turbo', img: true, json: 'schema', price: [3, 15, 0.15] },
  { id: 'doubao-seed-2-1-lite-260915', p: 'ark', name: '豆包 Seed 2.1 lite（便宜）', img: true, json: 'schema', price: [0.8, 2.7, 0.16] },
  { id: 'doubao-seed-2-1-pro-260915', p: 'ark', name: '豆包 Seed 2.1 pro（贵）', img: true, json: 'schema', price: [6, 30, 1.2] },
  { id: 'deepseek-flash', p: 'deepseek', name: 'DeepSeek Flash', img: true, json: 'object', price: [2, 8, 0.04] },
  { id: 'deepseek-v4-pro', p: 'deepseek', name: 'DeepSeek V4 Pro（不能看图）', img: false, json: 'object', price: [9, 27, 0.3] },
  { id: 'hy4', p: 'tencent', name: '混元 Hy4', img: true, json: 'object', price: [6, 18, 0.3] },
  { id: 'hy4-flash', p: 'tencent', name: '混元 Hy4 flash（便宜，先当不能看图）', img: false, json: 'object', price: [0.5, 2, 0.02] },
];
// local：在自己电脑上跑的，只报用量，不从这里走
const USES = {
  paper: { name: '试卷识别', img: true, model: process.env.PAPER_MODEL || 'doubao-seed-2-2-turbo-261215' },
  ask: { name: '拍题讲解', img: true, model: 'doubao-seed-2-2-turbo-261215' },
  voice: { name: '配音（电脑上跑的）', local: true }, music: { name: '配乐（电脑上跑的）', local: true },
  // 出图也在电脑上：scripts/art-use.mjs 数张数，归到这五样
  img_role: { name: '出图：植物、怪、皮肤、人物', local: true }, img_play: { name: '出图：小游戏和大厅游戏', local: true }, img_home: { name: '出图：界面、海报、勋章', local: true }, img_class: { name: '出图：课堂', local: true }, img: { name: '出图：别的', local: true },
};
// 出图用的工具，不是这里发请求的供应商：拿不到价钱，只有张数
const MAKERS = ['codex', 'doubao', 'hand'];
const ID = /^(?!__)[\w.:/-]{2,60}$/; const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
const money = (v, top = 1e6) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= top ? Math.round(n * 1e4) / 1e4 : null; };
const KEEP = 400; // 用量留多少天

// 一张小图：印着「3 + 4 = 」，蓝笔写了 8。试模型时看它是不是真的会看图、会判对错
const TRY_IMG = require('./ai-try.js');
const TRY = { name: 'try', schema: { type: 'object', properties: { kid: { type: 'string' }, right: { type: 'string' }, ok: { type: 'boolean' } }, required: ['kid', 'right', 'ok'], additionalProperties: false } };

module.exports = function makeHub({ dataDir, root = '', clock = Date.now }) {
  const at = (f) => path.join(dataDir, f); const read = (f, d) => { try { const o = JSON.parse(fs.readFileSync(at(f), 'utf8')); return o && typeof o === 'object' ? { ...d, ...o } : d; } catch (e) { if (e.code !== 'ENOENT') console.warn(`⚠️ ${f} 读不了，先按没有算：`, e.message); return d; } };
  const write = (f, o) => { fs.writeFileSync(`${at(f)}.tmp`, JSON.stringify(o), { mode: 0o600 }); fs.renameSync(`${at(f)}.tmp`, at(f)); };
  const C = read('ai.json', { off: {}, uses: {}, prices: {}, more: [], budget: {}, bills: {}, fixed: [], tried: {} }); const K = read('ai-keys.json', {}); const L = read('ai-log.json', { days: {}, ids: [] });
  const last = {}; const down = {}; let bal = null;
  const today = () => { const d = new Date(clock()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const base = (p) => (p === 'ark' && process.env.ARK_BASE) || process.env.AI_TEST_BASE || PROVIDERS[p].base;

  // 豆包的密钥以前放在环境变量或者文件里，后台没填时接着用
  function key(p) {
    if (K[p]) return K[p]; if (p !== 'ark') return ''; const pick = (t) => (/ark-[A-Za-z0-9-]+/.exec(t || '') || [''])[0]; if (pick(process.env.ARK_KEY)) return pick(process.env.ARK_KEY);
    for (const f of [at('ark-key'), root && path.join(root, '.ark-key')]) { try { const k = f && pick(fs.readFileSync(f, 'utf8')); if (k) return k; } catch { /* 没有这个文件 */ } } return '';
  }
  const models = () => [...MODELS, ...C.more].map((m) => ({ ...m, ...(C.prices[m.id] ? { price: C.prices[m.id].v, since: C.prices[m.id].since } : {}) }));
  const model = (id) => models().find((m) => m.id === id); const usable = (m) => !!m && !C.off[m.p] && !!key(m.p);
  const pick = (use) => { const c = C.uses[use] || {}; return [model(c.model || USES[use].model), model(c.backup)].filter(usable); };

  // ---------- 用量、预算 ----------
  function note({ use, id, p, fam = '', n = 1, fail = 0, tin = 0, tout = 0, img = 0, chars = 0, ms = 0, yuan = 0, nf = 0, day = today() }) {
    const k = `${use}|${id}`; const r = ((L.days[day] ||= {})[k] ||= { p, n: 0, fail: 0, in: 0, out: 0, img: 0, chars: 0, ms: 0, yuan: 0 });
    r.n += n; r.fail += fail; r.in += tin; r.out += tout; r.img += img; r.chars += chars; r.ms += ms; r.yuan = Math.round((r.yuan + yuan) * 1e6) / 1e6; if (nf) r.nf = (r.nf || 0) + nf; // nf：这里面有几次不知道多少钱
    if (fam) { const f = ((L.fam ||= {})[day.slice(0, 7)] ||= {}); f[fam] = Math.round(((f[fam] || 0) + yuan) * 1e6) / 1e6; } // 每家每月花了多少
    const old = Object.keys(L.days).sort(); for (const d of old.slice(0, Math.max(0, old.length - KEEP))) delete L.days[d];
    try { write('ai-log.json', L); } catch (e) { console.warn('⚠️ AI 用量没记到硬盘上：', e.code || e.message); }
  }
  function spent(month = today().slice(0, 7)) { const s = { all: 0 }; for (const [d, rs] of Object.entries(L.days)) if (d.startsWith(month)) for (const [k, r] of Object.entries(rs)) { s.all += r.yuan; for (const x of [`use:${k.split('|')[0]}`, `p:${r.p}`]) s[x] = (s[x] || 0) + r.yuan; } return s; }
  const nameOf = (k) => (k === 'all' ? '全部 AI' : k.startsWith('use:') ? USES[k.slice(4)]?.name : PROVIDERS[k.slice(2)]?.name) || k;
  const budgets = () => { const s = spent(); return Object.entries(C.budget).map(([k, top]) => ({ k, name: nameOf(k), top, used: Math.round((s[k] || 0) * 100) / 100 })); };
  const over = (use, p) => budgets().find((b) => (b.k === 'all' || b.k === `use:${use}` || b.k === `p:${p}`) && b.used >= b.top);

  // ---------- 发请求 ----------
  // 报错 → 给家长看的话。stop：再试也没用；slow：等一会儿就好；away：这一家现在用不了，换备用的（错误码见各家文档）
  function why(status, code) {
    const e = (msg, more) => Object.assign(new Error(msg), more); const stop = { stop: true, away: true };
    if (code === 'ModelNotOpen' || code === 'OperationDenied.ServiceNotOpen') return e('识别用的模型还没开通，要在火山方舟控制台开通', stop);
    if (code === 'SetLimitExceeded') return e('方舟的用量上限到了：去控制台「开通管理」关掉安心体验模式，或把上限调高', stop);
    if (/^(QuotaExceeded|AccountQuotaExceeded|ModelAccountTpd)/.test(code)) return e('方舟的额度用完了：去火山方舟控制台「开通管理」看一下', stop);
    if (/Overdue/.test(code) || status === 402 || code === '403004') return e(/Overdue/.test(code) ? '火山引擎账户欠费了，充值以后就能用' : 'AI 账户欠费了，充值以后就能用', stop);
    if (status === 429 || status === 503) return e('AI 这会儿太忙，自动试了几次都没成，过几分钟再点一次', { slow: true });
    if (status === 401 || status === 403) return e('识别服务的密钥不能用了', stop);
    return e('识别服务出错了，等一会儿再试', { stop: status === 400 || status === 404, away: status === 404 || status >= 500 });
  }
  const plain = (s) => String(s).replace(/^\s*```(?:json)?|```\s*$/g, '').trim();
  async function once(m, use, { messages, name, schema, max = 12000, wait = 100_000, fam = '' }) {
    const p = PROVIDERS[m.p]; let list = messages; let imgs = 0;
    // 只有豆包认 xhigh；别家用最清楚的那一档
    list = list.map((x) => (Array.isArray(x.content) ? { ...x, content: x.content.map((c) => { if (c.type !== 'image_url') return c; imgs++; return m.p === 'ark' ? c : { ...c, image_url: { ...c.image_url, detail: 'high' } }; }) } : x));
    if (imgs && !m.img) throw Object.assign(new Error('这个模型不能看图'), { stop: true, away: true });
    let format = { type: 'json_schema', json_schema: { name, schema, strict: true } };
    if (m.json !== 'schema') { format = { type: 'json_object' }; list = [{ role: 'system', content: `只输出一个 JSON，不要别的话。格式照这份 JSON Schema，字段一个不少：\n${JSON.stringify(schema)}` }, ...list]; }
    const t0 = Date.now(); const done = (o) => note({ use, fam, id: m.id, p: m.p, img: imgs, ms: Date.now() - t0, ...o });
    let res; let body;
    try {
      res = await fetch(`${base(m.p)}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key(m.p)}` }, signal: AbortSignal.timeout(wait), body: JSON.stringify({ model: m.id, messages: list, thinking: { type: 'disabled' }, [p.max]: max, response_format: format }) });
      body = await res.json().catch(() => ({}));
    } catch (e) { done({ fail: 1 }); last[m.p] = { at: clock(), ok: false, why: e.name === 'TimeoutError' ? '等太久没回' : '连不上' }; if (e.name === 'TimeoutError') throw e; throw Object.assign(new Error('连不上 AI 服务，等一会儿再试'), { away: true }); }
    if (!res.ok) { const code = text(body.error?.code, 60); console.warn(`⚠️ AI 请求失败（${use}，${m.id}）：`, res.status, code, text(body.error?.message, 200)); const e = why(res.status, code); done({ fail: 1 }); last[m.p] = { at: clock(), ok: false, why: `${e.message}（${res.status}${code ? ` ${code}` : ''}）` }; throw e; }
    const u = body.usage || {}; const tin = Number(u.prompt_tokens) || 0; const tout = Number(u.completion_tokens) || 0; const hit = Math.min(tin, Number(u.prompt_tokens_details?.cached_tokens) || 0); const [a, b, c = a] = m.price; const yuan = ((tin - hit) * a + hit * c + tout * b) / 1e6;
    let data = null; try { data = JSON.parse(plain(body.choices[0].message.content)); } catch { /* 下面一起报 */ }
    const good = data && typeof data === 'object' && (schema.required || []).every((k) => k in data); done({ tin, tout, yuan, fail: good ? 0 : 1 }); last[m.p] = { at: clock(), ok: true };
    if (!good) throw Object.assign(new Error('这次没认出来，换一张清楚的照片再试'), { yuan }); return { data, yuan, model: m.id };
  }
  // 用途 use 走哪个模型由后台定。没回成的也可能花了钱：看 e.yuan
  async function chat({ use, ...o }) {
    const list = pick(use); if (!list.length) throw Object.assign(new Error('服务器上还没放识别用的密钥'), { stop: true }); let err = null;
    const now = clock(); const ready = list.filter((m) => !(down[m.id] > now)); // 刚坏过的两分钟内先不试
    for (const m of ready.length ? ready : list) {
      const b = over(use, m.p); if (b) { err = Object.assign(new Error(`这个月${b.name}的预算用完了，下个月再用，或者在后台调高`), { stop: true }); continue; }
      try { return await once(m, use, o); } catch (e) { err = e; if (!e.away) throw e; down[m.id] = clock() + 120_000; }
    }
    throw err;
  }

  // ---------- 给后台用 ----------
  const view = () => ({
    providers: Object.entries(PROVIDERS).map(([id, p]) => ({ id, name: p.name, console: p.console, tail: key(id).slice(-4), old: !K[id] && !!key(id), off: !!C.off[id], last: last[id] || null, balance: p.balance ? (bal || {}) : null })),
    models: models().map((m) => ({ ...m, mine: C.more.some((x) => x.id === m.id), usable: usable(m), tried: C.tried[m.id] || null })),
    uses: Object.entries(USES).map(([id, u]) => ({ id, name: u.name, img: !!u.img, local: !!u.local, model: C.uses[id]?.model || u.model || '', backup: C.uses[id]?.backup || '' })),
    budget: C.budget, spent: spent(), bills: C.bills, fixed: C.fixed, today: today(), days: Object.fromEntries(Object.entries(L.days).sort().slice(-190)),
  });
  async function balance() { // 只有 DeepSeek 能用同一个密钥查余额；10 分钟查一次
    if (!key('deepseek') || C.off.deepseek || (bal && clock() - bal.at < 600_000)) return;
    try { const r = await fetch(`${base('deepseek')}/user/balance`, { headers: { Authorization: `Bearer ${key('deepseek')}` }, signal: AbortSignal.timeout(8000) }); const j = await r.json(); if (!r.ok) throw new Error(String(r.status)); bal = { at: clock(), list: (j.balance_infos || []).slice(0, 3).map((x) => ({ cur: text(x.currency, 5), v: text(x.total_balance, 12) })) }; } catch { bal = { at: clock(), bad: true }; }
  }
  const save = () => write('ai.json', C);
  const OPS = {
    key({ p, key: k }) { if (!Object.hasOwn(PROVIDERS, p)) return '没有这一家'; k = String(k || '').trim(); if (!PROVIDERS[p].key.test(k) || k.length > 200) return '密钥的样子不对，看看是不是少复制了一段'; K[p] = k; write('ai-keys.json', K); delete last[p]; bal = null; for (const m of models()) if (m.p === p) delete down[m.id]; return ''; },
    keyoff({ p }) { if (!K[p]) return '后台里没有存过这一家的密钥'; delete K[p]; write('ai-keys.json', K); delete last[p]; bal = null; return ''; },
    on({ p, on }) { if (!Object.hasOwn(PROVIDERS, p)) return '没有这一家'; if (on) delete C.off[p]; else C.off[p] = true; save(); return ''; },
    use({ id, model: a, backup: b }) {
      const u = Object.hasOwn(USES, id) && USES[id]; if (!u || u.local) return '没有这个用途'; const now = C.uses[id] || { model: u.model };
      for (const x of [a, b].filter(Boolean)) { const m = model(x); if (!m) return '没有这个模型'; if (u.img && !m.img) return `${m.name}：不能看图，这个用途用不了`; if (x !== now.model && x !== u.model && !C.tried[x]?.ok) return `${m.name}：先点「试一下」，试过了才能选`; }
      if (!a) return '要选一个主用的'; C.uses[id] = { model: a, backup: b && b !== a ? b : '' }; save(); return '';
    },
    price({ id, v }) { const m = model(id); const l = (Array.isArray(v) ? v : []).map((x) => money(x, 1000)); if (!m || l.length !== 3 || l.includes(null)) return '单价要填三个数字'; C.prices[id] = { v: l, since: today() }; save(); return ''; },
    add({ id, p, name, img, v }) { id = text(id, 60); const l = (Array.isArray(v) ? v : []).map((x) => money(x, 1000)); if (!ID.test(id) || !Object.hasOwn(PROVIDERS, p)) return '模型编号不对'; if (model(id)) return '已经有这个模型了'; if (l.length !== 3 || l.includes(null)) return '单价要填三个数字'; if (C.more.length >= 30) return '加得太多了'; C.more.push({ id, p, name: text(name, 30) || id, img: !!img, json: p === 'ark' ? 'schema' : 'object', price: l }); save(); return ''; },
    del({ id }) { if (Object.entries(C.uses).some(([, u]) => u.model === id || u.backup === id)) return '还在用着，先换成别的'; C.more = C.more.filter((m) => m.id !== id); delete C.prices[id]; delete C.tried[id]; save(); return ''; },
    budget({ k, v }) { if (k !== 'all' && !(k?.startsWith('use:') && Object.hasOwn(USES, k.slice(4))) && !(k?.startsWith('p:') && Object.hasOwn(PROVIDERS, k.slice(2)))) return '没有这一项'; if (v === '' || v === null) delete C.budget[k]; else { const n = money(v, 1e5); if (!n) return '预算要填大于 0 的数字；不限就空着'; C.budget[k] = n; } save(); return ''; },
    bill({ p, month, v }) { if (!Object.hasOwn(PROVIDERS, p) || !/^20\d\d-(0[1-9]|1[0-2])$/.test(month || '')) return '月份不对'; if (v === '' || v === null) delete C.bills[`${month}|${p}`]; else { const n = money(v); if (n === null) return '金额不对'; C.bills[`${month}|${p}`] = n; } save(); return ''; },
    fixed({ list }) { const out = []; for (const x of (Array.isArray(list) ? list : []).slice(0, 30)) { const y = money(x?.yuan); const name = text(x?.name, 30); if (!name || y === null) return '名字和金额都要填'; if (x.due && !/^20\d\d-\d\d-\d\d$/.test(x.due)) return '到期日不对'; out.push({ name, yuan: y, per: x.per === 'month' ? 'month' : 'year', due: x.due || '' }); } C.fixed = out; save(); return ''; },
    // 真的发一次很小的请求（不到一分钱）：能不能连上、会不会按格式回、会不会看图
    async try({ id }) {
      const m = model(id); if (!usable(m)) return '这一家还没填密钥，或者停用了'; const b = over('try', m.p); if (b) return `${b.name}的预算用完了`;
      const ask = m.img ? [{ type: 'image_url', image_url: { url: TRY_IMG, detail: 'high' } }, { type: 'text', text: '图里印着一道算式，后面是孩子写的得数。kid 照抄孩子写的得数（只写数字），right 写正确得数（只写数字），ok 孩子写得对不对。' }] : '算式「3 + 4 =」，孩子写的得数是 8。kid 写孩子的得数（只写数字），right 写正确得数（只写数字），ok 孩子写得对不对。';
      try { const { data } = await once(m, 'try', { messages: [{ role: 'user', content: ask }], ...TRY, max: 300, wait: 40_000 }); const ok = String(data.kid).trim() === '8' && String(data.right).trim() === '7' && data.ok === false; C.tried[id] = { at: clock(), ok }; save(); delete down[id]; return ok ? '' : `连上了，但答得不对（${text(JSON.stringify(data), 80)}）`; } catch (e) { C.tried[id] = { at: clock(), ok: false }; save(); return e.name === 'TimeoutError' ? '等了 40 秒没有回' : e.message; }
    },
  };
  const famSpent = (id, month = today().slice(0, 7)) => L.fam?.[month]?.[id] || 0;
  // 给某一家用的口子：花的钱记在它头上；cap() 是这家每月最多几块钱，null 不限、0 没开
  const forFam = (id, cap = () => null) => ({
    ready: (use) => cap() !== 0 && pick(use).length > 0, model: (use) => pick(use)[0]?.id || '',
    async chat(o) { const top = cap(); if (top === 0) throw Object.assign(new Error('这个家庭还没开 AI 功能'), { stop: true }); if (top !== null && famSpent(id) >= top) throw Object.assign(new Error('这个月的 AI 次数用完了，下个月再用'), { stop: true }); return chat({ ...o, fam: id }); },
  });
  return {
    chat, forFam, famSpent, view, balance, ready: (use) => pick(use).length > 0, model: (use) => pick(use)[0]?.id || '',
    async set(b) { const f = b && Object.hasOwn(OPS, b.op) && OPS[b.op]; return f ? f(b) : '不认识的操作'; },
    // 值班要看的：预算用了多少、哪样快到期
    alarm: () => ({ budgets: budgets(), due: C.fixed.filter((x) => x.due).map((x) => ({ name: x.name, days: Math.round((Date.parse(x.due) - Date.parse(today())) / 864e5) })) }),
    // 在自己电脑上跑的配音、配乐、出图报上来的用量（scripts/ai-report.mjs）；同一条报两遍只算一次
    take(list) { let n = 0; for (const x of (Array.isArray(list) ? list : []).slice(0, 5000)) { if (!x || typeof x.use !== 'string' || !/^[\w-]{6,40}$/.test(x.id) || L.ids.includes(x.id) || !USES[x.use]?.local || !(Object.hasOwn(PROVIDERS, x.p) || (MAKERS.includes(x.p) && x.use.startsWith('img'))) || !ID.test(x.model) || !/^20\d\d-\d\d-\d\d$/.test(x.day)) continue; L.ids.push(x.id); L.ids = L.ids.slice(-3000); const k = Math.round(money(x.n, 1e5) || 1); const free = x.yuan === null || MAKERS.includes(x.p); note({ use: x.use, id: x.model, p: x.p, n: k, img: x.use.startsWith('img') ? k : 0, nf: free ? k : 0, chars: money(x.chars, 1e9) || 0, yuan: free ? 0 : money(x.yuan, 1e4) || 0, day: x.day }); n++; } return n; },
  };
};
Object.assign(module.exports, { PROVIDERS, MODELS, USES });
