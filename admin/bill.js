// 自动拉账单（2026-12-29，TAI-32）：每天去火山引擎、腾讯云问一次「这个月、上个月每样产品花了多少」，和游戏服务器的估算对一对
// 放在后台、不放在游戏服务器：钱的事和孩子玩的程序分开，更新后台就能用，不用动游戏
// 只会「查」：两家各调一个只读接口。密钥要单独建、只给看账单的权限：火山引擎 BillingCenterBillReadOnlyAccess，腾讯云 QcloudFinanceBillReadOnlyAccess
//   https://docs.volcengine.com/docs/6269/1127843（接口）、https://docs.volcengine.com/docs/6269/1186807（权限）、https://docs.volcengine.com/docs/6369/67270（签名）
//   https://cloud.tencent.com/document/product/555/35761（接口）、https://cloud.tencent.com/document/product/555/61542（权限）、https://cloud.tencent.com/document/api/213/30654（签名）
// 什么时候出全：火山引擎次月 2 号 12 点后；腾讯云次月 1 号 19 点，当月的晚一天（https://cloud.tencent.com/document/product/555/61402）。所以一天拉一次就够
// 两个文件都在 ADMIN_DATA：bill-keys.json 密钥（只有后台程序读得到，不往外给、不写日志），bill.json 拉到的数。网址写死，后台改不了
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const HOUR = 36e5; const TOO_LONG = 20_000;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex'); const mac = (k, s, how) => crypto.createHmac('sha256', k).update(s).digest(how);
const cn = (t) => new Date(t + 8 * HOUR); const dayOf = (t) => cn(t).toISOString().slice(0, 10); // 账期按北京时间
const prev = (m) => { const [y, n] = m.split('-').map(Number); return new Date(Date.UTC(y, n - 2, 1)).toISOString().slice(0, 7); };
const full = (m) => { const [y, n] = m.split('-').map(Number); return Date.UTC(y, n, 2, 5); }; // 这个月的账单什么时候算出全了：次月 2 号下午 1 点
const cent = (n) => Math.round(n * 100) / 100;

// ---------- 签名 ----------
function signVolc({ id, secret, host, query, body = '', method = 'POST', region = 'cn-north-1', service = 'billing', at, extra = {} }) {
  const date = new Date(at).toISOString().replace(/[-:]|\.\d{3}/g, ''); const day = date.slice(0, 8); const h = { host, 'x-date': date, ...extra }; const names = Object.keys(h).sort();
  const q = Object.keys(query).sort().map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`).join('&');
  const plain = [method, '/', q, ...names.map((k) => `${k}:${h[k]}`), '', names.join(';'), sha(body)].join('\n'); const scope = `${day}/${region}/${service}/request`;
  const sig = mac(mac(mac(mac(mac(secret, day), region), service), 'request'), ['HMAC-SHA256', date, scope, sha(plain)].join('\n'), 'hex');
  return { q, sig, headers: { 'X-Date': date, ...extra, Authorization: `HMAC-SHA256 Credential=${id}/${scope}, SignedHeaders=${names.join(';')}, Signature=${sig}` } };
}
function signTencent({ id, secret, host, action, body, service = 'billing', at }) {
  const ts = Math.floor(at / 1000); const day = new Date(at).toISOString().slice(0, 10); const type = 'application/json; charset=utf-8'; const names = 'content-type;host;x-tc-action'; const scope = `${day}/${service}/tc3_request`;
  const plain = ['POST', '/', '', `content-type:${type}`, `host:${host}`, `x-tc-action:${action.toLowerCase()}`, '', names, sha(body)].join('\n');
  const sig = mac(mac(mac(mac(`TC3${secret}`, day), service), 'tc3_request'), ['TC3-HMAC-SHA256', ts, scope, sha(plain)].join('\n'), 'hex');
  return { sig, headers: { 'Content-Type': type, 'X-TC-Action': action, 'X-TC-Timestamp': String(ts), Authorization: `TC3-HMAC-SHA256 Credential=${id}/${scope}, SignedHeaders=${names}, Signature=${sig}` } };
}

// ---------- 两家 ----------
// 出错只留错误码：供应商回的整句话里可能带着密钥编号
class Bad extends Error { constructor(why, { code = '', stop = false } = {}) { super(why); this.code = String(code).replace(/[^\w.-]/g, '').slice(0, 60); this.stop = stop; } }
function reason(code, status) {
  if (/^RequestLimitExceeded|FlowLimit|Throttl|TooManyRequests/i.test(code) || status === 429) return new Bad('问得太勤，被拦了一下，过一会儿自动再试', { code });
  if (/SecretIdNotFound|InvalidAccessKey|InvalidSecretId|InvalidCredential|TokenFailure/i.test(code)) return new Bad('这把密钥不存在，或者停用了，要换一把', { code, stop: true });
  if (/Signature/i.test(code)) return new Bad(/Expire/i.test(code) ? '服务器的时间不准，对方不认' : '密钥的编号和密码对不上，重新复制一遍再填', { code, stop: true });
  if (/AccessDenied|Unauthorized|NoPermission|Forbidden/i.test(code) || status === 401 || status === 403) return new Bad('这把密钥没有看账单的权限，到供应商的「访问控制」里加上只读账单的权限', { code, stop: true });
  return new Bad(status >= 500 ? '供应商那边出错了，过一会儿自动再试' : '供应商没有给账单', { code: code || `HTTP ${status}` });
}
const num = (v, need) => { const n = Number(v); if (v === '' || v === null || v === undefined || !Number.isFinite(n)) { if (need) throw new Bad('账单的样子和说明书不一样，没敢用'); return null; } return n; };
async function ask(url, headers, body) {
  let r; let j; try { r = await fetch(url, { method: 'POST', headers, body, redirect: 'error', signal: AbortSignal.timeout(TOO_LONG) }); j = await r.json(); } catch (e) { if (r && e.name === 'SyntaxError') throw reason('', r.status); throw new Bad(e.name === 'TimeoutError' ? '等太久没有回' : '连不上供应商，过一会儿自动再试'); }
  return { j: j && typeof j === 'object' ? j : {}, status: r.status };
}
const P = {
  ark: {
    name: '火山引擎（豆包）', host: 'open.volcengineapi.com', id: /^AKLT[\w+/=-]{10,120}$/, ai: /方舟|豆包|大模型|语音|seed|^ark|^speech/i,
    async pull(k, month, at, base) { // 一行是「产品 × 计费方式 × 账单类型」，退款是负的，同一样产品加在一起
      const list = []; for (let page = 0; ; page++) {
        if (page >= 20) throw new Bad('账单太长，没拉全，没敢用'); const body = JSON.stringify({ BillPeriod: month, Limit: 300, Offset: page * 300, NeedRecordNum: 0, IgnoreZero: 0 });
        const s = signVolc({ ...k, host: this.host, query: { Action: 'ListBillOverviewByProd', Version: '2022-01-01' }, body, at: at(), extra: { 'content-type': 'application/json', 'x-content-sha256': sha(body) } });
        const { j, status } = await ask(`${base || `https://${this.host}`}/?${s.q}`, s.headers, body); const err = j.ResponseMetadata?.Error; if (err || status !== 200) throw reason(String(err?.Code || ''), status);
        const l = j.Result?.List ?? []; if (!j.Result || !Array.isArray(l)) throw new Bad('账单的样子和说明书不一样，没敢用');
        for (const x of l) { if ((x.Currency || 'CNY') !== 'CNY') throw new Bad('账单不是人民币，没法比'); list.push({ id: x.Product || x.ProductZh, name: x.ProductZh || x.Product, cost: num(x.DiscountBillAmount, true), pay: num(x.PayableAmount, true) }); }
        if (l.length < 300) return list;
      }
    },
  },
  tencent: {
    name: '腾讯云', host: 'billing.tencentcloudapi.com', id: /^AKID[\w-]{10,120}$/, ai: /混元|大模型|hunyuan|tokenhub|知识引擎/i,
    async pull(k, month, at, base) {
      const body = JSON.stringify({ BeginTime: month, EndTime: month }); const s = signTencent({ ...k, host: this.host, action: 'DescribeBillSummaryByProduct', body, at: at() });
      const { j, status } = await ask(base || `https://${this.host}`, { ...s.headers, 'X-TC-Version': '2018-07-09' }, body); const r = j.Response || {}; if (r.Error || status !== 200) throw reason(String(r.Error?.Code || ''), status);
      if (r.Ready === 0) throw new Bad('腾讯云第一次准备账单，要等十来分钟，会自动再试'); if (r.Ready !== 1 || (r.SummaryOverview && !Array.isArray(r.SummaryOverview))) throw new Bad('账单的样子和说明书不一样，没敢用');
      return (r.SummaryOverview || []).map((x) => { const cost = num(x.RealTotalCost, true); return { id: x.BusinessCode || x.BusinessCodeName, name: x.BusinessCodeName || x.BusinessCode, cost, pay: cost - (num(x.VoucherPayAmount) || 0) - (num(x.IncentivePayAmount) || 0) }; });
    },
  },
};
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);

module.exports = function makeBill({ dir, clock = Date.now, bases = {}, estimate = async () => null }) {
  const at = (f) => path.join(dir, f); const read = (f, d) => { try { const o = JSON.parse(fs.readFileSync(at(f), 'utf8')); return o && typeof o === 'object' ? { ...d, ...o } : d; } catch (e) { if (e.code !== 'ENOENT') console.warn(`⚠️ ${f} 读不了，先按没有算`); return d; } };
  const write = (f, o) => { fs.writeFileSync(`${at(f)}.tmp`, JSON.stringify(o), { mode: 0o600 }); fs.renameSync(`${at(f)}.tmp`, at(f)); };
  const K = read('bill-keys.json', {}); const S = read('bill.json', { months: {}, st: {}, mark: {}, warn: [] }); const save = () => write('bill.json', S); const busy = {};
  const isAi = (p, x) => S.mark[`${p}|${x.id}`] ?? (P[p].ai.test(x.name) || P[p].ai.test(x.id));

  async function one(p) { // 拉一家：这个月 + 上个月（上个月的要到 2 号中午以后才出全）
    if (!K[p]) return '还没填密钥'; if (busy[p]) return busy[p]; const k = K[p];
    return (busy[p] = (async () => {
      const now = clock(); const m = dayOf(now).slice(0, 7); const st = (S.st[p] ||= {}); st.tried = now; let why = '';
      try {
        const got = {}; for (const month of [prev(m), m]) { const sum = new Map(); for (const x of await P[p].pull(k, month, clock, bases[p])) { const id = clean(x.id, 60) || '没写名字'; const o = sum.get(id) || { id, name: clean(x.name, 40) || id, cost: 0, pay: 0 }; o.cost += x.cost; o.pay += x.pay; sum.set(id, o); } got[month] = { at: now, list: [...sum.values()].map((x) => ({ ...x, cost: cent(x.cost), pay: cent(x.pay) })).filter((x) => x.cost || x.pay).sort((a, b) => b.cost - a.cost).slice(0, 100) }; }
        if (K[p] !== k) return '密钥刚换过，再拉一次'; // 拉到一半换了密钥：旧账号的数不要
        for (const [month, v] of Object.entries(got)) S.months[`${month}|${p}`] = v; Object.assign(st, { ok: now, why: '', code: '', fails: 0, stop: false });
      } catch (e) { if (K[p] !== k) return '密钥刚换过，再拉一次'; why = e instanceof Bad ? e.message : '拉账单时出错了'; Object.assign(st, { why, code: e.code || '', fails: (st.fails || 0) + 1, stop: !!e.stop }); console.warn(`⚠️ ${P[p].name}的账单没拉到：`, why, e instanceof Bad ? e.code : e.name); }
      for (const x of Object.keys(S.months).sort().slice(0, -48)) delete S.months[x]; save(); return why;
    })().finally(() => { delete busy[p]; }));
  }
  // 该不该现在拉：一天一次，过了中午（供应商 12 点以后才出全）；没成的一小时后再试，密钥不对的等明天
  function due(p) { if (!K[p]) return false; const st = S.st[p] || {}; const now = clock(); if (!st.tried) return true; if (st.why && !st.stop && st.fails < 6) return now - st.tried >= HOUR; return dayOf(st.tried) !== dayOf(now) && cn(now).getUTCHours() >= 13; }

  // ---------- 和估算比 ----------
  // est：游戏服务器 /ai 给的（days 每天每样的估算、bills 手填的）。拿不到就只列账单
  function compare(ai) {
    const est = {}; const start = {}; const lost = {}; const m0 = dayOf(clock()).slice(0, 7); for (const [day, rs] of Object.entries(ai?.days || {})) for (const r of Object.values(rs)) { const k = `${day.slice(0, 7)}|${r.p}`; est[k] = (est[k] || 0) + r.yuan; if (r.nf) lost[k] = (lost[k] || 0) + r.nf; if (!start[r.p] || day < start[r.p]) start[r.p] = day; }
    const keys = new Set([...Object.keys(S.months), ...Object.keys(ai?.bills || {}), ...Object.keys(est).filter((k) => (ai?.providers || []).some((p) => p.id === k.split('|')[1]))]);
    let from = m0; for (let i = 0; i < 5; i++) from = prev(from); // 只看最近 6 个月
    return [...keys].filter((k) => k.slice(0, 7) >= from).sort((a, b) => b.slice(0, 7).localeCompare(a.slice(0, 7)) || a.localeCompare(b)).map((key) => {
      const [month, p] = key.split('|'); const auto = S.months[key]; const hand = ai?.bills?.[key] ?? null; const list = (auto?.list || []).map((x) => ({ ...x, ai: isAi(p, x) }));
      const sum = (f, v) => cent(list.filter(f).reduce((a, x) => a + x[v], 0)); const bill = auto ? sum((x) => x.ai, 'cost') : hand; const e = ai ? cent(est[key] || 0) : null; let diff = ''; let note = '';
      if (bill !== null && e !== null) {
        const gap = bill - e; const big = Math.abs(gap) >= 5 && Math.abs(gap) >= Math.max(bill, e) * 0.3;
        if (big && (!start[p] || start[p].slice(0, 7) > month || (start[p].slice(0, 7) === month && !start[p].endsWith('-01')))) note = start[p] ? `估算从 ${start[p]} 才开始记，这个月对不上是正常的` : '这一家还没有估算可以比';
        else if (big && gap < 0 && (auto ? auto.at < full(month) : month === m0)) note = '账单还没出全，下个月 2 号以后再看'; else if (big && gap > 0) diff = 'more'; else if (big) diff = 'less';
        if (lost[key]) note += `${note ? '；' : ''}有 ${lost[key]} 次用量不知道多少钱，没算进估算`;
      }
      return { month, p, est: e, bill, from: auto ? 'auto' : hand !== null ? 'hand' : '', at: auto?.at || 0, hand, pay: auto ? sum((x) => x.ai, 'pay') : null, all: auto ? sum(() => true, 'cost') : null, list, diff, note };
    });
  }
  const say = (r) => `${P[r.p]?.name || r.p} ${r.month} 的 AI 账单是 ${r.bill} 元，估算是 ${r.est} 元，${r.diff === 'more' ? '多花了' : '少了'} ${cent(Math.abs(r.bill - r.est))} 元`;
  function look(ai) { if (!ai) return; const w = compare(ai).filter((r) => r.diff && r.from === 'auto' && r.month >= prev(dayOf(clock()).slice(0, 7))).map((r) => [`bill:${r.month}|${r.p}`, `${say(r)}。到「费用」里看是哪样`, 1, { p: r.p, name: P[r.p]?.name || r.p, month: r.month, bill: r.bill, est: r.est }]); if (JSON.stringify(w) !== JSON.stringify(S.warn)) { S.warn = w; save(); } }

  const OPS = {
    async key({ p, id, secret }) {
      if (!Object.hasOwn(P, p)) return '没有这一家'; id = String(id || '').trim(); secret = String(secret || '').trim();
      if (!P[p].id.test(id)) return `密钥编号的样子不对：${p === 'ark' ? '火山引擎的是 AKLT' : '腾讯云的是 AKID'} 开头`; if (!/^[\w+/=-]{16,200}$/.test(secret) || secret === id) return '密钥密码的样子不对，看看是不是少复制了一段';
      K[p] = { id, secret }; write('bill-keys.json', K); S.st[p] = {}; save(); return '';
    },
    keyoff({ p }) { if (!Object.hasOwn(P, p) || !K[p]) return '没有存过这一家的账单密钥'; delete K[p]; write('bill-keys.json', K); delete S.st[p]; save(); return ''; }, // 拉到过的数留着
    async pull({ p }) { if (!Object.hasOwn(P, p)) return '没有这一家'; if (!busy[p] && S.st[p]?.tried > clock() - 60_000) return '刚拉过，过一分钟再点'; const why = await one(p); look(await estimate()); return why; },
    mark({ p, id, ai }) { if (!Object.hasOwn(P, p) || !Object.entries(S.months).some(([k, v]) => k.endsWith(`|${p}`) && v.list.some((x) => x.id === id))) return '没有这样产品'; S.mark[`${p}|${id}`] = !!ai; save(); return ''; },
  };
  let timer = null;
  const api = {
    // 页面拿的：密钥只有编号的后 4 位
    view(ai) { look(ai); return { on: Object.entries(P).map(([p, x]) => ({ p, name: x.name, tail: K[p] ? K[p].id.slice(-4) : '', ...(({ tried = 0, ok = 0, why = '', code = '' }) => ({ tried, ok, why, code }))(S.st[p] || {}) })), rows: compare(ai) }; },
    async set(b) { const f = b && Object.hasOwn(OPS, b.op) && OPS[b.op]; return f ? f(b) : '不认识的操作'; },
    async tick() { let did = false; for (const p of Object.keys(P)) if (due(p)) { did = true; await one(p); } if (did) look(await estimate()); return did; },
    warn: () => S.warn, // 值班拿去发邮件
    start(ms = HOUR / 4) { const go = () => api.tick().catch((e) => console.error('拉账单出错：', e.name)).finally(() => { timer = setTimeout(go, ms); timer.unref(); }); timer = setTimeout(go, 5000); timer.unref(); },
  };
  return api;
};
Object.assign(module.exports, { signVolc, signTencent });
