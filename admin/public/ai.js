// 后台「AI 和费用」四页（2026-12-29）：供应商、大模型、用量、费用。数据是 ai-hub.js 的 view()；改东西都发 /api/ai/set。小工具从 app.js 传进来
export default function aiPages({ esc, api, noData, md, tile, ago, segBtn, show, NET }) {
const yuan = (n) => `${(Math.round(n * 100) / 100).toFixed(2)} 元`;
const big = (n) => (n >= 1e4 ? `${(n / 1e4).toFixed(1)} 万` : String(n));
const monthAgo = (today, k) => { const [y, m] = today.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 - k, 1)); return d.toISOString().slice(0, 7); };
const useName = (d, k) => (d.uses.find((u) => u.id === k)?.name || (k === 'try' ? '后台试模型' : k)).replace('（电脑上跑的）', ''); const modName = (d, k) => d.models.find((m) => m.id === k)?.name || (/seed-tts/.test(k) ? '豆包配音' : /seed-audio/.test(k) ? '豆包配乐' : k); const provName = (d, k) => d.providers.find((p) => p.id === k)?.name || k;
const T = (head, rows, none) => (rows.length ? `<div class="scroll"><table class="tight"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="one"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</table></div>` : `<p class="dim">${none}</p>`);
const F = (op, inner, btn = '保存', more = '') => `<form class="aif" data-op="${op}" ${more}>${inner}<button class="go">${btn}</button><p class="err" role="alert"></p></form>`;
const I = (name, label, o = '') => `<label><span>${label}</span><input type="text" name="${name}" autocomplete="off" ${o}></label>`;
const CODE = I('code', '验证码 App 上的 6 位数字', 'inputmode="numeric" maxlength="7" required');
const load = async (f) => { const d = await api('ai'); return d.ok ? f(d) : noData(d); };

const aiKeys = () => load((d) => `<div class="head"><h1>供应商</h1></div><p class="dim">密钥只能填、不能看，存在游戏服务器上。请自己在这里填，不要发到聊天里。</p>${d.providers.map((p) => {
  const st = p.off ? '<span class="warn">! 停用了</span>' : !p.tail ? '<span class="dim">还没填密钥</span>' : p.last && !p.last.ok ? `<span class="warn">! ${esc(p.last.why)}，${ago(p.last.at)}</span>` : p.last ? `✓ 能用，${ago(p.last.at)}用过` : '填好了，还没用过。到「大模型」点「试一下」';
  const b = p.balance; const money = b?.list ? `<p>余额：<b>${b.list.map((x) => `${esc(x.v)} ${x.cur === 'CNY' ? '元' : esc(x.cur)}`).join('、')}</b></p>` : b?.bad ? '<p class="dim">余额没查到</p>' : p.tail && !b ? '<p class="dim">余额要到它的控制台看</p>' : '';
  return `<div class="card"><div class="head"><h2>${esc(p.name)}</h2><a href="${esc(p.console)}" target="_blank" rel="noopener noreferrer">打开控制台</a></div><p>${st}</p>${p.tail ? `<p>密钥尾号 <span class="key">${esc(p.tail)}</span>${p.old ? ' <small>（以前放在服务器文件里的，照样能用）</small>' : ''}</p>` : ''}${money}
  <details><summary>${p.tail ? '换密钥' : '填密钥'}</summary>${F('key', `<label><span>新的密钥</span><input type="password" name="key" autocomplete="off" required></label>${CODE}`, '保存', `data-p="${p.id}"`)}</details>
  ${p.tail && !p.old ? `<details><summary>删掉密钥</summary>${F('keyoff', CODE, '删掉', `data-p="${p.id}"`)}</details>` : ''}
  ${p.tail || p.off ? `<button data-ai='${JSON.stringify({ op: 'on', p: p.id, on: p.off })}'>${p.off ? '重新启用' : '停用'}</button>` : ''}</div>`; }).join('')}`);

const aiModels = () => load((d) => {
  const opt = (u, now, none) => `${none ? '<option value="">不要备用</option>' : ''}${d.models.filter((m) => !u.img || m.img).map((m) => `<option value="${esc(m.id)}" ${m.id === now ? 'selected' : ''}>${esc(m.name)}${m.usable ? '' : '（没填密钥）'}</option>`).join('')}`;
  return `<div class="head"><h1>大模型</h1></div><div class="card"><h2>哪件事用哪个</h2>${d.uses.filter((u) => !u.local).map((u) => F('use', `<h3>${esc(u.name)}</h3><div class="grid g2"><label><span>主用</span><select name="model">${opt(u, u.model)}</select></label><label><span>备用（主用的坏了自动换过去）</span><select name="backup">${opt(u, u.backup, true)}</select></label></div>`, '保存', `data-id="${u.id}"`)).join('')}<p class="dim">没试过的模型选不上。「试一下」只看它能不能连上、会不会看图；认真卷子准不准，换之前要另外比一比。</p></div>
  <div class="card"><h2>模型和单价</h2>${d.models.map((m) => `<div class="err1"><div><b>${esc(m.name)}</b> <small>${esc(provName(d, m.p))}</small><br><small>${esc(m.id)}；${m.img ? '能看图' : '不能看图'}；${m.price[0]} / ${m.price[1]} 元${m.since ? `，${md(m.since)} 起` : ''}</small><br>${m.tried ? (m.tried.ok ? `<small>✓ 试过，${ago(m.tried.at)}</small>` : `<small class="warn">! 没试成，${ago(m.tried.at)}</small>`) : '<small>还没试过</small>'}
    <details><summary>改单价</summary>${F('price', `${I('v0', '输入（元 / 百万 token）', `inputmode="decimal" value="${m.price[0]}" required`)}${I('v1', '输出', `inputmode="decimal" value="${m.price[1]}" required`)}${I('v2', '缓存命中的输入', `inputmode="decimal" value="${m.price[2] ?? m.price[0]}" required`)}`, '从今天起按这个算', `data-id="${esc(m.id)}"`)}</details></div>
    <div class="btns">${m.mine ? `<button data-ai='${esc(JSON.stringify({ op: 'del', id: m.id }))}'>删掉</button>` : ''}<button data-ai='${esc(JSON.stringify({ op: 'try', id: m.id }))}' ${m.usable ? '' : 'disabled'}>试一下</button></div></div>`).join('')}
  <details><summary>加一个模型</summary>${F('add', `<label><span>哪一家</span><select name="p">${d.providers.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>${I('id', '模型编号（控制台里抄）', 'required')}${I('name', '名字', 'required')}<label class="tick"><input type="checkbox" name="img"><span>能看图</span></label>${I('v0', '输入（元 / 百万 token）', 'inputmode="decimal" required')}${I('v1', '输出', 'inputmode="decimal" required')}${I('v2', '缓存命中的输入', 'inputmode="decimal" required')}`, '加上')}</details>
  <p class="dim">单价是 12 月 29 日照各家官网抄的，会变；分忙时闲时的按忙时算。「试一下」会真的发一次很小的请求，不到一分钱。</p></div>`;
});

const sumBy = (d, days, f) => { const o = {}; for (const [day, rs] of Object.entries(d.days)) if (days.has(day)) for (const [k, r] of Object.entries(rs)) { const [u, m] = k.split('|'); const g = f(u, m, r, day); const t = (o[g] ||= { n: 0, fail: 0, in: 0, out: 0, img: 0, chars: 0, ms: 0, yuan: 0 }); for (const x of Object.keys(t)) t[x] += r[x] || 0; } return Object.entries(o).sort((a, b) => b[1].yuan - a[1].yuan || b[1].n - a[1].n); };
const aiUse = (span) => load((d) => {
  const end = Date.parse(d.today); const days = new Set(Array.from({ length: span }, (_, i) => new Date(end - i * 864e5).toISOString().slice(0, 10)));
  const row = (name) => ([k, t]) => [esc(name(k)), yuan(t.yuan), `${t.n} 次`, t.fail ? `<span class="warn">${t.fail} 次</span>` : '没有', t.in + t.out ? big(t.in + t.out) : t.chars ? `${big(t.chars)} 字` : '—', t.img || '—', t.ms && t.in ? `${(t.ms / t.n / 1000).toFixed(1)} 秒` : '—']; const H = (a) => [a, '估算', '几次', '没成', 'token', '图', '平均等'];
  return `<div class="head"><h1>用量</h1>${segBtn()}</div><div class="card"><h2>按用途</h2>${T(H('用途'), sumBy(d, days, (u) => u).map(row((k) => useName(d, k))), '这几天没用过 AI')}</div><div class="card"><h2>按模型</h2>${T(H('模型'), sumBy(d, days, (u, m) => m).map(row((k) => modName(d, k))), '这几天没用过 AI')}</div>
  <div class="card"><h2>按天</h2>${T(H('日期'), sumBy(d, days, (u, m, r, day) => day).sort((a, b) => b[0].localeCompare(a[0])).map(row(md)), '这几天没用过 AI')}</div><p class="dim">token 是模型计费的单位，一个汉字差不多一个。只记数字，不记题目和照片。配音、配乐是在你电脑上跑的，跑一次 <span class="key">./deploy/admin.sh use</span> 才报上来。</p>`;
});

const aiCost = () => load((d) => {
  const months = [0, 1, 2, 3, 4, 5].map((k) => monthAgo(d.today, k)); const est = {}; for (const [day, rs] of Object.entries(d.days)) for (const r of Object.values(rs)) { const k = `${day.slice(0, 7)}|${r.p}`; est[k] = (est[k] || 0) + r.yuan; }
  const fix = d.fixed.reduce((a, x) => a + (x.per === 'month' ? x.yuan : x.yuan / 12), 0); const top = d.budget.all; const used = d.spent.all; const items = [['all', '全部 AI'], ...d.uses.filter((u) => !u.local).map((u) => [`use:${u.id}`, u.name]), ...d.providers.map((p) => [`p:${p.id}`, p.name])];
  return `<div class="head"><h1>费用</h1></div><div class="grid g4">${tile('这个月 AI（估算）', yuan(used), top ? `预算 ${top} 元，用了 ${Math.floor((used / top) * 100)}%` : '还没设预算')}${tile('上个月 AI（估算）', yuan(d.providers.reduce((a, p) => a + (est[`${months[1]}|${p.id}`] || 0), 0)), months[1])}${tile('固定开支', yuan(fix), '平均每个月')}</div>
  <div class="card"><h2>每月预算</h2><p class="dim">到 80% 发邮件提醒，到 100% 停掉 AI 功能，不影响孩子玩。空着就是不限。</p>${items.map(([k, n]) => `<form class="aif line" data-op="budget" data-k="${k}"><label><span>${esc(n)}${d.budget[k] ? ` <small>用了 ${yuan(d.spent[k] || 0)}</small>` : ''}</span><input type="text" inputmode="decimal" name="v" value="${d.budget[k] ?? ''}" placeholder="不限" autocomplete="off"></label><button class="go">保存</button><p class="err" role="alert"></p></form>`).join('')}</div>
  <div class="card"><h2>估算和账单</h2><p class="dim">估算是按用量乘单价算的，马上就有。账单以供应商的为准，到控制台看了填在这里，好对一对。</p>${T(['月份', '哪一家', '估算', '账单'], months.flatMap((m) => d.providers.filter((p) => est[`${m}|${p.id}`] || d.bills[`${m}|${p.id}`] != null).map((p) => [`<span class="one">${m}</span>`, esc(p.name), yuan(est[`${m}|${p.id}`] || 0), d.bills[`${m}|${p.id}`] != null ? yuan(d.bills[`${m}|${p.id}`]) : '还没填'])), '还没有花费')}
  <details><summary>填一笔账单</summary>${F('bill', `<label><span>月份</span><select name="month">${months.map((m) => `<option>${m}</option>`).join('')}</select></label><label><span>哪一家</span><select name="p">${d.providers.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>${I('v', '账单金额（元），空着就是删掉', 'inputmode="decimal"')}`)}</details></div>
  <div class="card"><h2>固定开支</h2>${T(['名字', '多少钱', '到期', ''], d.fixed.map((x, i) => [esc(x.name), `${yuan(x.yuan)} / ${x.per === 'month' ? '月' : '年'}`, x.due || '—', `<button data-ai='${esc(JSON.stringify({ op: 'fixed', list: d.fixed.filter((_, j) => j !== i) }))}'>删掉</button>`]), '服务器、域名这些，填上到期日，快到期会发邮件')}
  <details><summary>加一项</summary>${F('fixed', `${I('name', '名字', 'required')}${I('yuan', '多少钱（元）', 'inputmode="decimal" required')}<label><span>多久一次</span><select name="per"><option value="year">每年</option><option value="month">每月</option></select></label><label><span>到期日（可以不填）</span><input type="date" name="due"></label>`, '加上', `data-list='${esc(JSON.stringify(d.fixed))}'`)}</details></div>`;
});

// 表单 → 要发的内容
function aiBody(f) {
  const v = (n) => f.elements[n]?.value.trim(); const o = { op: f.dataset.op }; for (const k of ['p', 'id', 'k']) if (f.dataset[k]) o[k] = f.dataset[k];
  for (const k of ['key', 'code', 'model', 'backup', 'id', 'name', 'p', 'month', 'v']) if (f.elements[k] && o[k] === undefined) o[k] = v(k);
  if (f.elements.v0) o.v = ['v0', 'v1', 'v2'].map((k) => (v(k) === '' ? null : v(k))); if (f.elements.img) o.img = f.elements.img.checked; if (o.op === 'fixed') return { op: 'fixed', list: [...JSON.parse(f.dataset.list), { name: v('name'), yuan: v('yuan'), per: v('per'), due: v('due') }] }; return o;
}
async function aiSend(o, say) { const r = await api('ai/set', o); if (r.ok) { await show(); return; } await say(r.status === 0 ? NET : r.error || '没存成，再试一次'); }
document.addEventListener('submit', async (e) => { const f = e.target; if (!f.matches('.aif')) return; e.preventDefault(); e.stopImmediatePropagation(); const b = f.querySelector('.go'); const p = f.querySelector('.err'); if (b.disabled) return; b.disabled = true; p.textContent = ''; try { await aiSend(aiBody(f), (t) => { p.textContent = t; if (f.elements.code) f.elements.code.value = ''; }); } finally { b.disabled = false; } });
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-ai]'); if (!b) return; const o = JSON.parse(b.dataset.ai); if (o.op === 'on' && !o.on && !confirm('停用以后，用它的 AI 功能会换成备用的；没有备用就停掉。确定吗？')) return; const t = b.textContent; b.disabled = true; if (o.op === 'try') b.textContent = '正在试…'; await aiSend(o, async (x) => { await show(); alert(x); }); b.disabled = false; b.textContent = t; });
return { providers: aiKeys, models: aiModels, usage: aiUse, cost: aiCost };
}
