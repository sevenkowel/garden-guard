// 后台的页面（2026-12-29）。地址里 # 后面是哪一页；数据都从 /api/ 拿，没登录只看得到登录页
import aiPages from './ai.js';
import famBox from './fam.js';
const $ = document.getElementById('app'); const tip = document.getElementById('tip');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const PAGES = [['home', '总览'], ['family', '家庭'], ['stats', '使用统计'], ['works', '创作'], ['watch', '监控'], ['providers', '供应商'], ['models', '大模型'], ['usage', '用量'], ['cost', '费用'], ['wiki', 'Wiki'], ['log', '操作记录'], ['account', '账号']];
// 菜单的小图标：线条，跟着字的颜色走
const ICON = Object.fromEntries(Object.entries({
  home: 'M4 20V10M10 20V4M16 20v-7M21 20H3', family: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6', wiki: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  works: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', stats: 'M4 19l5-6 4 3 7-9M15 7h5v5', watch: 'M3 12h4l3-8 4 16 3-8h4',
  providers: 'M7 3v6M17 3v6M5 9h14v3a7 7 0 0 1-14 0zM12 19v3', models: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4', usage: 'M4 5h16M4 10h10M4 15h13M4 20h7', cost: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 7l4 5 4-5M12 12v6M8.500 13h7M8.500 16h7',
  log: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', account: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0', fold: 'M4 4h16v16H4zM10 4v16M17 9l-3 3 3 3',
}).map(([k, d]) => [k, `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`]));
// 菜单收起来没有：记在这台电脑上
const folded = () => { try { return localStorage.getItem('fold') === '1'; } catch { return false; } };
function fold(on) {
  const s = $.querySelector('.shell'); if (!s) return; s.classList.toggle('fold', on);
  const b = s.querySelector('.foldbtn'); b.setAttribute('aria-expanded', String(!on)); b.setAttribute('aria-label', on ? '展开菜单' : '收起菜单');
  for (const a of s.querySelectorAll('[data-name]')) if (on) a.dataset.side = a.dataset.name; else delete a.dataset.side; // 收起时指上去显示名字
  b.dataset.name = on ? '展开菜单' : '收起菜单'; if (on) b.dataset.side = b.dataset.name;
}
const NET = '连不上后台，请检查网络后再试';

async function api(url, data) {
  let r; try { r = await fetch(`/api/${url}`, data ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin': '1' }, body: JSON.stringify(data) } : {}); } catch { return { status: 0 }; }
  const o = await r.json().catch(() => ({})); return { ...o, status: r.status };
}
const pad = (n) => String(n).padStart(2, '0');
const time = (ts) => { if (!ts) return '还没有'; const d = new Date(ts); return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ago = (ts) => { if (!ts) return '还没用过'; const m = Math.floor((Date.now() - ts) / 60000); return m < 2 ? '刚刚' : m < 60 ? `${m} 分钟前` : m < 1440 ? `${Math.floor(m / 60)} 小时前` : `${Math.floor(m / 1440)} 天前`; };
const mins = (sec) => { const m = Math.round(sec / 60); return m < 60 ? `${m} 分钟` : `${Math.floor(m / 60)} 小时${m % 60 ? ` ${m % 60} 分` : ''}`; };
const md = (day) => `${Number(day.slice(5, 7))}/${Number(day.slice(8))}`;
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '没做题');

// ---------- 把每天的数加起来 ----------
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
function total(kids, n, skip = 0) {
  const t = { play: {}, sec: 0, lessons: 0, right: 0, all: 0, subj: {}, tasks: 0, battles: 0 };
  for (const k of kids) for (const d of k.days.slice(k.days.length - n - skip, k.days.length - skip)) {
    for (const [m, s] of Object.entries(d.play)) t.play[m] = (t.play[m] || 0) + s;
    t.sec += sum(d.play); t.lessons += d.lessons; t.tasks += d.tasks; t.battles += d.battles;
    for (const [s, x] of Object.entries(d.subj)) { const y = (t.subj[s] ||= { right: 0, total: 0 }); y.right += x.right; y.total += x.total; t.right += x.right; t.all += x.total; }
  }
  return t;
}
const usedOn = (k, i) => { const d = k.days.at(i); return sum(d.play) > 0 || d.lessons + d.tasks + d.battles > 0; };

// ---------- 图 ----------
const tile = (name, v, sub) => `<div class="card num"><small>${esc(name)}</small><b>${esc(v)}</b><small>${esc(sub)}</small></div>`;
// 每天玩几分钟：一根柱子一天，点上去（或者用键盘走到）看数字；下面能展开成表格
function dayChart(days, name) {
  const v = days.map((d) => Math.round(sum(d.play) / 60)); const top = Math.max(30, Math.ceil(Math.max(...v) / 30) * 30); const W = innerWidth < 760 ? 330 : 480; // 画布按屏幕宽窄取，字才不会缩得太小
   const H = 150; const L = 34; const w = (W - L) / v.length; const bw = Math.min(28, w - 2); const y = (n) => H - (n / top) * (H - 12);
  const every = v.length > 10 ? (W < 400 ? 7 : 5) : 1;
  const bars = v.map((n, i) => { const x = L + i * w + (w - bw) / 2; const h = n ? Math.max(2, H - y(n)) : 0; const r = Math.min(4, h, bw / 2); const label = `${md(days[i].day)}：${n} 分钟`;
    return `<g tabindex="0" role="img" aria-label="${label}" data-tip="${label}"><rect x="${L + i * w}" y="0" width="${w}" height="${H}" fill="transparent"/>${h ? `<rect class="b" x="${x}" y="${H - h}" width="${bw}" height="${h}" rx="${r}"/>` : ''}</g>${(v.length - 1 - i) % every === 0 ? `<text x="${L + i * w + w / 2}" y="${H + 17}" text-anchor="middle">${md(days[i].day)}</text>` : ''}`; }).join('');
  const grid = [0, top / 2, top].map((n) => `<line x1="${L}" x2="${W}" y1="${y(n)}" y2="${y(n)}"/><text x="${L - 6}" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H + 22}" aria-label="${esc(name)}">${grid}${bars}</svg></div><details><summary>看表格</summary><div class="scroll"><table><tr><th>日期</th><th>玩了</th><th>课堂</th><th>任务</th></tr>${days.map((d, i) => `<tr><td>${md(d.day)}</td><td>${v[i]} 分钟</td><td>${d.lessons} 组</td><td>${d.tasks} 件</td></tr>`).reverse().join('')}</table></div></details>`;
}
const rows = (list, none) => { if (!list.length) return `<p class="dim">${none}</p>`; const top = Math.max(...list.map((x) => x[1]), 1); return list.map(([n, v, t]) => `<div class="row"><span>${esc(n)}</span><span class="t"><i data-w="${((v / top) * 100).toFixed(1)}"></i></span><span class="v">${esc(t)}</span></div>`).join(''); };
const playRows = (t, plays) => rows(Object.entries(t.play).sort((a, b) => b[1] - a[1]).map(([k, s]) => [plays[k] || k, s, mins(s)]), '这几天没玩过大厅里的游戏');
const subjTable = (t) => { const l = Object.entries(t.subj).sort((a, b) => b[1].total - a[1].total); return l.length ? `<div class="scroll"><table><tr><th>科目</th><th>做了</th><th>答对</th></tr>${l.map(([s, x]) => `<tr><td>${esc(s)}</td><td>${x.total} 题</td><td>${pct(x.right, x.total)}</td></tr>`).join('')}</table></div>` : '<p class="dim">这几天没做题</p>'; };

// ---------- 每一页 ----------
let span = 7;
const segBtn = () => `<div class="seg" role="group" aria-label="看几天">${[[7, '最近 7 天'], [30, '最近 30 天']].map(([n, t]) => `<button data-span="${n}" aria-pressed="${span === n}">${t}</button>`).join('')}</div>`;
const noData = (d) => `<div class="card"><h2>${d.status === 0 ? NET : '还拿不到游戏的数据'}</h2>${d.status === 0 ? '' : `<p class="dim">${d.why === 'off' ? '后台还没和游戏服务器接上。' : '游戏服务器没有回应：可能正在重启，也可能还是没有这个功能的旧版本，发布新版以后就有了。'}</p>`}<button data-act="again">再试一次</button></div>`;

function healthCard(h) {
  const L = []; const day = 864e5; const p = (x) => `${Math.round(x * 100)}%`;
  const add = (n, v, st, why = '') => L.push(`<tr><td class="one">${n}</td><td>${esc(v)}${why ? `<br><small>${why}</small>` : ''}</td><td class="one">${st === 1 ? '✓ 正常' : `<span class="warn">! 留意</span>`}</td></tr>`);
  const up = Date.now() - h.startedAt; add('游戏', `${h.version || '版本不明'}，已运行 ${up < 3600e3 ? `${Math.floor(up / 6e4)} 分钟` : up < day ? `${Math.floor(up / 3600e3)} 小时` : `${Math.floor(up / day)} 天`}`, 1);
  add('同步', h.sync.at ? `最近一次 ${ago(h.sync.at)}；开机以来 ${h.sync.ok} 次，失败 ${h.sync.fail} 次` : '开机以来还没有设备同步', h.sync.fail ? 0 : 1);
  // 当天有变化才会写备份，所以要和最近一次同步比，不能只看过了多久
  const late = !h.backupAt || (h.lastEvent ? h.lastEvent > h.backupAt + day : Date.now() - h.backupAt > 3 * day); add('备份', h.backupAt ? `最近一份 ${ago(h.backupAt)}，一共 ${h.backups} 份` : '还没有备份', late ? 0 : 1, late ? '有新记录，但超过一天没写新备份了，要查一下' : '');
  if (h.disk) add('硬盘', `用了 ${p(h.disk.used)}，还剩 ${(h.disk.free / 2 ** 30).toFixed(1)} GB`, h.disk.used < 0.85 ? 1 : 0);
  add('内存', `整台服务器用了 ${p(h.mem.used)}，游戏占 ${Math.round(h.mem.rss / 2 ** 20)} MB`, h.mem.used < 0.92 ? 1 : 0);
  return `<div class="card"><h2>服务器</h2><div class="scroll"><table>${L.join('')}</table></div></div>`;
}
async function home() {
  const d = await api('overview'); if (!d.ok) return noData(d);
  const kids = d.families.flatMap((f) => f.kids); const t = total(kids, 1); const y = total(kids, 1, 1); const w = total(kids, span);
  const all = kids[0] ? kids[0].days.slice(-span).map((x, i) => { const o = { day: x.day, play: {}, lessons: 0, tasks: 0 }; for (const k of kids) { const q = k.days.slice(-span)[i]; for (const [m, s] of Object.entries(q.play)) o.play[m] = (o.play[m] || 0) + s; o.lessons += q.lessons; o.tasks += q.tasks; } return o; }) : [];
  return `<div class="head"><h1>总览</h1>${segBtn()}</div>
  <div class="grid g4">${tile('今天用过的孩子', `${kids.filter((k) => usedOn(k, -1)).length} 个`, `一共 ${kids.length} 个`)}${tile('今天玩了', mins(t.sec), `昨天 ${mins(y.sec)}`)}${tile('今天做的题', `${t.all} 题`, t.all ? `答对 ${pct(t.right, t.all)}` : `昨天 ${y.all} 题`)}${tile('今天完成的任务', `${t.tasks} 件`, `昨天 ${y.tasks} 件`)}</div>
  <div class="grid g2"><div class="card"><h2>每天一共玩几分钟</h2>${all.length ? dayChart(all, '每天玩几分钟') : '<p class="dim">还没有孩子的档案</p>'}</div><div class="card"><h2>哪个游戏玩得最多</h2>${playRows(w, d.plays)}</div></div>
  <div class="grid g2">${healthCard(d.health)}<div class="card"><h2>学习</h2>${subjTable(w)}</div></div>`;
}
let looked = 0; let fam = ''; // fam：正在看哪一家，「家庭」和「使用统计」共用
async function family() {
  const d = await api('overview'); if (!d.ok) return noData(d);
  if (Date.now() - looked > 10 * 60e3) { looked = Date.now(); api('look', { name: d.families.map((f) => f.name).join('、') }); }
  const now = d.families.find((f) => f.id === fam) || d.families[0];
  return `<div class="head"><h1>家庭</h1></div>${d.families.map(FAM.card).join('')}${FAM.add()}
  <div class="head famn"><h2>孩子的情况</h2>${segBtn()}</div>${d.families.length > 1 ? `<div class="seg who" role="group" aria-label="看哪一家">${d.families.map((f) => `<button data-fam="${esc(f.id)}" aria-pressed="${f === now}">${esc(f.name)}</button>`).join('')}</div>` : ''}${[now].map((f) => `${f.kids.length ? '' : '<p class="dim">还没有孩子的档案</p>'}${f.kids.map((k) => { const t = total([k], span); return `<div class="card kid"><div class="head"><h2>${esc(k.name)}${k.grade ? ` <small>${esc(k.grade)}</small>` : ''}</h2><small>最近一次用：${ago(k.lastAt)}</small></div>
    <div class="grid g4">${[['玩了', mins(t.sec), `平均每天 ${mins(t.sec / span)}`], ['课堂', `${t.lessons} 组`, t.all ? `${t.all} 题，答对 ${pct(t.right, t.all)}` : '没做题'], ['完成任务', `${t.tasks} 件`, `平均每天 ${(t.tasks / span).toFixed(1)} 件`], ['每日对战', `${t.battles} 局`, '']].map(([a, b, c]) => `<div class="num"><small>${a}</small><b>${b}</b><small>${c}</small></div>`).join('')}</div>
    <div class="grid g2"><div><h2>每天玩几分钟</h2>${dayChart(k.days.slice(-span), `${k.name}每天玩几分钟`)}</div><div><h2>玩什么</h2>${playRows(t, d.plays)}<h2 class="next">学什么</h2>${subjTable(t)}</div></div></div>`; }).join('')}`).join('')}
  <p class="dim">悄悄话、坦白、心愿这些孩子写的字，后台拿不到，也不显示。</p>`;
}
// ---------- 使用统计 ----------
const PAGE = { home: '花园首页', tasks: '任务大厅', 'tasks/today': '任务：今天要做', 'tasks/study': '任务：学习', 'tasks/sport': '任务：运动', 'tasks/home': '任务：生活家务', 'tasks/heart': '任务：暖心时刻', 'tasks/hobby': '任务：兴趣本领', 'tasks/star': '任务：自律荣誉', study: '课堂大厅', 'study/math': '课堂：数学', 'study/eng': '课堂：英语', 'study/chn': '课堂：语文', sport: '游戏大厅', 'sport/adv': '冒险地图', 'sport/dg': '地下城门口', 'sport/chess': '棋局大厅', plants: '收藏屋', 'plants/cards': '我的伙伴', 'plants/lab': '实验室', 'plants/zombie': '怪物图鉴', shop: '商店大厅', 'shop/reward': '商店：换奖励', 'shop/coupon': '商店：券包', 'shop/wish': '商店：心愿', 'shop/skin': '商店：皮肤', badges: '成就', me: '档案', 'me/week': '档案：这一周', 'me/grow': '档案：成长册', 'me/talk': '档案：悄悄话', 'me/ledger': '档案：阳光账本' };
const pageName = (k) => { const x = k.replace(/\/$/, ''); return PAGE[x] || x; };
let who = '';
async function stats() {
  const d = await api(`stats${fam ? `?fam=${fam}` : ''}`); if (!d.ok) return noData(d); if (who && !d.kids[who]) who = '';
  const game = {}; const page = {}; const unit = {};
  for (const x of d.days.slice(-span)) for (const [kid, v] of Object.entries(x.kids)) { if (who && kid !== who) continue;
    for (const [k, s] of Object.entries(v.sec || {})) (game[k] ||= [0, 0, 0])[1] += s; for (const [k, r] of Object.entries(v.g || {})) { const g = (game[k] ||= [0, 0, 0]); g[0] += r[0]; g[2] += r[2]; }
    for (const [k, r] of Object.entries(v.p || {})) { const p = (page[k] ||= [0, 0]); p[0] += r[0]; p[1] += r[1]; } for (const [k, r] of Object.entries(v.unit || {})) { const u = (unit[k] ||= [0, 0]); u[0] += r[0]; u[1] += r[1]; } }
  const gn = (k) => { const [m] = k.split(':'); return m !== k && d.names[m] && d.names[k] ? `${d.names[k]} <small>${esc(d.names[m])}</small>` : esc(d.names[k] || k); };
  const table = (head, list, none) => (list.length ? `<div class="scroll"><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${list.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="one"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</table></div>` : `<p class="dim">${none}</p>`);
  const more = (a, n) => (a.length > n ? a.slice(0, n) : a); const gl = Object.entries(game).sort((a, b) => b[1][1] - a[1][1] || b[1][0] - a[1][0]);
  const pl = Object.entries(page).filter(([k]) => k).sort((a, b) => b[1][0] - a[1][0]); const ul = Object.entries(unit).filter(([, v]) => v[1] >= 5).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  return `<div class="head"><h1>使用统计</h1>${segBtn()}</div>
  <div class="card tips"><h2>最近 7 天值得看一眼的</h2><ul>${d.tips.map((t) => `<li>${esc(t.text)}${t.hint ? `<br><small>${esc(t.hint)}</small>` : ''}</li>`).join('')}</ul></div>
  ${d.fams?.length > 1 ? `<div class="seg who" role="group" aria-label="看哪一家">${d.fams.map((f) => `<button data-fam="${esc(f.id)}" aria-pressed="${d.fam === f.id}">${esc(f.name)}</button>`).join('')}</div>` : ''}
  <div class="seg who" role="group" aria-label="看谁">${[['', '全部孩子'], ...Object.entries(d.kids)].map(([k, n]) => `<button data-who="${esc(k)}" aria-pressed="${who === k}">${esc(n)}</button>`).join('')}</div>
  <div class="card"><h2>每个游戏</h2>${table(['游戏', '玩了', '打开', '很快就走'], more(gl, 40).map(([k, v]) => [gn(k), mins(v[1]), v[0] ? `${v[0]} 次` : '—', v[0] ? (v[2] ? `${v[2]} 次` : '没有') : '—']), '这几天没玩过游戏')}</div>
  <div class="grid g2"><div class="card"><h2>每一页</h2>${table(['页面', '打开', '一共待了'], more(pl, 40).map(([k, v]) => [esc(pageName(k)), `${v[0]} 次`, mins(v[1])]), '还没有记录')}</div>
  <div class="card"><h2>错得多的单元</h2>${table(['单元', '做了', '答对'], more(ul, 15).map(([k, v]) => [esc(d.units[k] || k), `${v[1]} 题`, pct(v[0], v[1])]), '这几天做的题还不够多（一个单元满 5 题才列）')}</div></div>
  <p class="dim">${d.since ? `打开次数从 ${md(d.since)} 开始记，以前的没有。` : '打开次数要等游戏发布了新版才开始记。'}「很快就走」是不到 30 秒就关掉。玩了多久是从孩子的记录里算的，以前的也有。</p>`;
}

// ---------- 监控 ----------
async function watch() {
  const d = await api('watch'); if (!d.ok) return noData(d); const days = Object.entries(d.up).sort((a, b) => a[0].localeCompare(b[0])).slice(-14); const real = d.errors.filter((e) => !e.net); const net = d.errors.filter((e) => e.net); const m = d.mail;
  const where = (at) => { const [k, sub] = at.split(':'); return d.names[k] ? d.names[k] + (sub ? `（${sub}）` : '') : pageName(at) || '不知道哪一页'; };
  const err = (l) => l.map((e) => `<div class="err1"><div><b>${esc(e.m)}</b><br><small>${e.n} 次，最近 ${ago(e.last)}；${esc(e.from)}，${esc(where(e.at || ''))}</small>${e.s ? `<details><summary>在哪一行</summary><p class="key">${esc(e.s)}</p></details>` : ''}</div><button data-done="${esc(e.id)}">处理好了</button></div>`).join('');
  return `<div class="head"><h1>监控</h1><small>每分钟自己查一次</small></div>
  <div class="card state ${d.open.length ? 'no' : ''}"><h2>${d.open.length ? `! 有 ${d.open.length} 件事要留意` : '✓ 现在没有要提醒的事'}</h2>${d.open.map((o) => `<p>${esc(o.text)} <small>${ago(o.since)}开始</small></p>`).join('')}</div>
  ${d.sw.length ? `<div class="card"><h2>游戏总开关</h2>${d.sw.map((x) => `<p>${x.on ? '✓' : '<span class="warn">!</span>'} <b>${esc(x.name)}</b>：${x.on ? '开着' : `收起来了，${ago(x.at)}`} <button ${x.on ? 'class="danger"' : ''} data-sw="${esc(x.k)}" data-name="${esc(x.name)}" data-on="${x.on ? '' : '1'}">${x.on ? '收起来' : '打开'}</button></p>`).join('')}<p class="dim">出了大问题先收起来：海报变回「即将上新」，正在打的那一局能打完，存档一点不动。开着小园丁的设备约 1 分钟内收到，没网的等连上再收到。</p></div>` : ''}
  <div class="grid g2">${d.health ? healthCard(d.health) : noData(d)}
  <div class="card"><h2>开着的时间</h2>${days.length ? `<div class="scroll"><table><tr><th>日期</th><th>游戏开着</th></tr>${days.reverse().map(([day, [a, b]]) => `<tr><td>${md(day)}</td><td>${a === b ? '✓ 一直开着' : `<span class="warn">! 有 ${b - a} 分钟没回应</span>`}</td></tr>`).join('')}</table></div>` : '<p class="dim">还没开始记</p>'}
  ${Object.entries(d.certs).map(([s, n]) => `<p><small>${esc(s)} 的证书：${n === null ? '没查到' : `还有 ${n} 天到期，会自己续`}</small></p>`).join('')}</div></div>
  <div class="card"><h2>程序报的错</h2>${real.length ? err(real) : '<p class="dim">没有</p>'}${net.length ? `<details><summary>没网、网慢造成的（${net.length} 种，一般不用管）</summary>${err(net)}</details>` : ''}</div>
  <div class="grid g2"><div class="card"><h2>发邮件提醒</h2>${m ? `<p>✓ 发到 <b>${esc(m.to)}</b>${m.user !== m.to ? `，用 ${esc(m.user)} 发` : ''}。授权码尾号 ${esc(m.tail)}</p>` : '<p class="warn">! 还没设，现在有事不会发邮件</p>'}
    <details ${m ? '' : 'open'}><summary>${m ? '改一下' : '设置'}</summary><form id="mail"><label><span>邮箱（自己发给自己）</span><input type="text" name="to" inputmode="email" autocomplete="off" value="${esc(m?.to || '')}" required></label>
    <label><span>授权码${m ? '（不改就空着）' : ''}</span><input type="password" name="pass" autocomplete="off" ${m ? '' : 'required'}></label><p class="dim">QQ 邮箱：网页版「设置 → 账号」里打开 SMTP 服务，会给一串 16 个字母的授权码。不是 QQ 密码。</p>
    <label><span>验证码 App 上的 6 位数字</span><input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label><button class="go">保存，并发一封试试</button><p class="err" role="alert"></p></form></details></div>
  <div class="card"><h2>最近的提醒</h2>${d.log.length ? `<div class="scroll"><table>${d.log.slice(0, 20).map((x) => `<tr><td class="one">${time(x.ts)}</td><td>${esc(x.text)}</td></tr>`).join('')}</table></div>` : '<p class="dim">还没有</p>'}</div></div>`;
}
async function log() {
  const d = await api('audit'); if (!d.ok) return noData({ status: d.status });
  return `<div class="head"><h1>操作记录</h1><small>最近 200 条</small></div><div class="card scroll"><table><tr><th>时间</th><th>做了什么</th><th>说明</th><th>从哪里</th></tr>${d.list.map((x) => `<tr><td>${time(x.ts)}</td><td>${esc(x.act)}</td><td>${esc(x.note)}</td><td><small>${esc(x.ip)}</small></td></tr>`).join('')}</table></div>`;
}
const device = (ua) => { const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? '安卓手机或平板' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows 电脑' : '别的设备'; const b = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : ''; return b ? `${os}，${b}` : os; };
async function account() {
  const d = await api('account'); if (!d.ok) return noData({ status: d.status });
  return `<div class="head"><h1>账号</h1></div><div class="card grid"><h2>登录着的设备</h2><div class="scroll"><table><tr><th>设备</th><th>最近用过</th><th>登录时间</th></tr>${d.devices.map((x) => `<tr><td>${device(x.ua)}${x.me ? '（这一台）' : ''}</td><td>${ago(x.seen)}</td><td>${time(x.at)}</td></tr>`).join('')}</table></div><div><button data-act="logout">退出这台</button> <button class="danger" data-act="logoutAll">全部设备都退出</button></div></div>
  <div class="grid g2"><div class="card"><h2>备用码</h2><p>还剩 <b>${d.codes}</b> 个。手机不在身边时，登录那一格填一个备用码，用过就作废。</p><p class="dim">快用完了、手机丢了、忘了密码：在你的电脑上运行 <span class="key">./deploy/admin.sh bind</span>，重新绑定一次。</p></div>
  <div class="card"><h2>放进程序坞</h2><p>用 Safari 打开这个后台，点菜单「文件 → 添加到程序坞」，它就有自己的图标和窗口。</p><p class="dim">Chrome 在地址栏右边点「安装」图标。</p></div></div>`;
}
// ---------- 我的创作：只有数，没有作品名字和内容（那是孩子写的字） ----------
const WKIND = { card: '卡牌', lesson: '一节课', skin: '皮肤', level: '一关游戏' };
const WK = { own: '没分享', wait: '等家长看', ok: '家里能玩', no: '家长说先不' };
async function works() {
  const d = await api('works'); if (!d.ok) return noData(d); const all = d.fams.flatMap((f) => f.list); const n = (f) => all.filter(f).length;
  return `<div class="head"><h1>创作</h1></div><div class="grid g4">${tile('一共做了', `${all.length} 件`, `卡牌 ${n((x) => x.k === 'card')}，课 ${n((x) => x.k === 'lesson')}，皮肤 ${n((x) => x.k === 'skin')}，关卡 ${n((x) => x.k === 'level')}`)}${tile('分享给家里人', `${n((x) => x.pub && !x.off)} 件`, `等家长看 ${n((x) => x.st === 'wait')}`)}${tile('点赞', `${all.reduce((a, x) => a + x.likes, 0)} 个`, '')}${tile('家里人玩过', `${all.reduce((a, x) => a + x.plays, 0)} 次`, '')}</div>
  ${d.fams.filter((f) => f.list.length).map((f) => `<div class="card"><h2>${esc(f.name)}</h2><div class="scroll"><table><tr><th>谁做的</th><th>什么</th><th>哪天</th><th>状态</th><th>赞</th><th>玩过</th><th></th></tr>${f.list.map((x) => `<tr><td>${esc(f.kids[x.kid] || x.kid)}</td><td>${WKIND[x.k] || '作品'}</td><td class="one">${time(x.first)}</td><td class="one">${x.off ? '<span class="warn">收起来了</span>' : WK[x.st]}</td><td>${x.likes}</td><td>${x.plays}</td><td><button data-work="${esc(x.id)}" data-wfam="${esc(f.id)}" data-op="${x.off ? 'on' : 'off'}">${x.off ? '放回去' : '收起来'}</button></td></tr>`).join('')}</table></div></div>`).join('') || '<div class="card"><p class="dim">还没有孩子做过作品</p></div>'}
  <p class="dim">作品的名字和内容是孩子写的，后台不显示。要看内容，去那一家的家长中心。收起来以后，只有做的孩子自己看得到。</p>`;
}
const wiki = () => '<div class="wikibar"><span>小园丁 Wiki</span><a href="/wiki/" target="_blank" rel="noopener">在新窗口打开</a></div><iframe src="/wiki/" title="小园丁 Wiki"></iframe>';
const AI = aiPages({ esc, api, noData, md, tile, ago, segBtn, NET, show: () => show() });
const FAM = famBox({ esc, api, ago, NET, show: () => show() });
const VIEW = { home, family, stats, works, watch, ...AI, usage: () => AI.usage(span), log, account, wiki };

let turn = 0;
async function show() {
  const page = VIEW[location.hash.slice(1)] ? location.hash.slice(1) : 'home'; const my = ++turn;
  if (!$.querySelector('.shell')) {
    $.innerHTML = `<div class="shell"><nav class="side" aria-label="菜单"><div class="brand"><img src="/icon-192.png" alt=""><span>小园丁后台</span></div>${PAGES.map(([k, n]) => `${k === 'providers' ? '<small class="grp"><span>AI 和费用</span></small>' : k === 'wiki' ? '<small class="grp"></small>' : ''}<a href="#${k}" data-p="${k}" data-name="${n}" aria-label="${n}">${ICON[k]}<span>${n}</span></a>`).join('')}<button class="foldbtn" data-act="fold" data-name="收起菜单">${ICON.fold}<span>收起菜单</span></button></nav><main></main></div>`;
    fold(folded());
  }
  for (const a of $.querySelectorAll('.side a')) { const on = a.dataset.p === page; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  const m = $.querySelector('main'); if (m.dataset.p !== page) { FAM.leave(); if (innerWidth <= 760) $.querySelector('.side .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); m.innerHTML = '<p class="wait">正在打开…</p>'; m.dataset.p = page; }
  const html = await VIEW[page](); if (my !== turn) return; // 等数据的时候又点了别的页
  m.classList.toggle('full', page === 'wiki'); m.innerHTML = html; for (const i of m.querySelectorAll('[data-w]')) i.style.width = `${i.dataset.w}%`;
}

// ---------- 登录、绑定 ----------
const logo = '<img class="logo" src="/icon-192.png" alt="">';
function login(ready) {
  $.innerHTML = ready ? `<div class="door"><form id="login">${logo}<h1>小园丁后台</h1><p class="dim">只有管理员能进。这里不用家庭密钥。</p><input type="text" name="username" value="admin" autocomplete="username" hidden>
    <label><span>管理员密码</span><input type="password" name="password" autocomplete="current-password" required autofocus></label><label><span>手机验证码 App 上的 6 位数字</span><input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="20" required></label><label class="tick"><input type="checkbox" name="long"><span>这台设备记住 30 天</span></label><button class="go">登录</button><p class="err" role="alert"></p><small>手机不在身边：6 位数字那一格填一个备用码。</small></form></div>`
    : `<div class="door"><div class="box">${logo}<h1>还没有绑定管理员</h1><p>在你的电脑上运行这条命令，再打开它给的链接：</p><p class="key">./deploy/admin.sh bind</p></div></div>`;
}
async function bind(token) {
  history.replaceState(null, '', '/'); // 链接里的一次性号码不留在地址栏
  const r = await api('bind/start', { token });
  if (!r.ok) { $.innerHTML = `<div class="door"><div class="box">${logo}<h1>${r.status === 0 ? NET : r.status === 429 ? '试得太多了' : '这个链接不能用了'}</h1><p>${r.status === 429 ? '等 15 分钟再打开。' : '链接只能用一次，10 分钟内有效。重新运行一次 <span class="key">./deploy/admin.sh bind</span> 就有新的。'}</p></div></div>`; return; }
  $.innerHTML = `<div class="door"><form id="bind">${logo}<h1>绑定管理员</h1><p class="step">1. 用验证码 App 扫一扫</p><p class="dim">Microsoft Authenticator 或 Google Authenticator 都行，点里面的加号扫码。</p><div class="qr">${r.qr}</div><details><summary>扫不了？手动输入这一串</summary><p class="key">${esc(r.secret)}</p></details>
    <p class="step">2. 填 App 上的 6 位数字</p><label><input type="text" name="code" aria-label="6 位数字" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><p class="step">3. 设一个管理员密码</p><input type="text" name="username" value="admin" autocomplete="username" hidden><label><span>至少 12 位，别和家庭密钥一样</span><input type="password" name="password" autocomplete="new-password" minlength="12" required></label><label><span>再输一遍</span><input type="password" name="again" autocomplete="new-password" minlength="12" required></label><button class="go">绑定</button><p class="err" role="alert"></p></form></div>`;
  $.dataset.token = token;
}
const ON = {
  async mail(f, err) {
    err('正在发一封试试…'); const r = await api('mail', { to: f.to.value, pass: f.pass.value, code: f.code.value });
    if (r.ok) { await show(); return; } err(r.status === 0 ? NET : r.error || '没存成，再试一次'); f.code.value = '';
  },
  async login(f, err) {
    const r = await api('login', { password: f.password.value, code: f.code.value, long: f.long.checked });
    if (r.ok) return show();
    err(r.status === 0 ? NET : r.status === 429 ? '错太多次了，15 分钟后再试' : r.status === 401 ? '密码或数字不对。数字 30 秒换一次，同一组只能用一次' : '没登录成，再试一次'); f.code.value = ''; f.code.focus();
  },
  async bind(f, err) {
    if (f.password.value !== f.again.value) return err('两遍密码不一样');
    const r = await api('bind/finish', { token: $.dataset.token, password: f.password.value, code: f.code.value });
    if (!r.ok) return err(r.status === 0 ? NET : r.error || (r.status === 429 ? '试得太多了，15 分钟后再试' : '链接过期了，重新运行一次 ./deploy/admin.sh bind'));
    delete $.dataset.token;
    $.innerHTML = `<div class="door"><div class="box">${logo}<h1>绑定好了</h1><p>下面是 8 个备用码，<b>只显示这一次</b>。手机丢了就靠它们登录，每个能用一次。抄下来，或者存进密码管理器。</p><ul class="codes">${r.codes.map((c) => `<li>${c}</li>`).join('')}</ul><p><button data-act="copy" data-codes="${r.codes.join('\n')}">复制全部</button></p><button class="go" data-act="enter">存好了，进后台</button></div></div>`;
  },
};
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target; const b = f.querySelector('.go'); const p = f.querySelector('.err'); if (b.disabled) return; b.disabled = true; p.textContent = '';
  try { await ON[f.id](f.elements, (t) => { p.textContent = t; }); } finally { b.disabled = false; }
});
const ACT = {
  again: show, enter: show,
  fold() { const on = !$.querySelector('.shell').classList.contains('fold'); try { localStorage.setItem('fold', on ? '1' : '0'); } catch { /* 记不住就算了 */ } tip.hidden = true; fold(on); },
  async logout() { await api('logout', {}); start(); },
  async logoutAll() { if (!confirm('所有设备都要重新登录，包括这一台。确定吗？')) return; await api('logout-all', {}); start(); },
  async copy(b) { try { await navigator.clipboard.writeText(b.dataset.codes); b.textContent = '复制好了'; } catch { b.textContent = '复制不了，请手动抄下来'; } },
};
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act) ACT[b.dataset.act](b); else if (b.dataset.sw) { const on = !!b.dataset.on; if (!on && !confirm(`所有家庭都会收起「${b.dataset.name}」，存档留着。确定吗？`)) return; b.disabled = true; api('switch', { k: b.dataset.sw, on }).then((r) => { if (r.ok) show(); else { b.disabled = false; b.textContent = '没成，再点一次'; } }); } else if (b.dataset.work) { b.disabled = true; api('works', { fam: b.dataset.wfam, id: b.dataset.work, op: b.dataset.op }).then((r) => { if (r.ok) show(); else { b.disabled = false; b.textContent = '没成，再点一次'; } }); } else if (b.dataset.fam) { fam = b.dataset.fam; who = ''; show(); } else if (b.dataset.who !== undefined) { who = b.dataset.who; show(); } else if (b.dataset.done) { b.disabled = true; api('error-done', { id: b.dataset.done }).then(show); } else if (b.dataset.span) { span = Number(b.dataset.span); show(); } });
const over = (e) => { const g = e.target.closest?.('[data-tip],[data-side]'); tip.hidden = !g; if (!g) return; tip.textContent = g.dataset.tip || g.dataset.side; const r = g.getBoundingClientRect(); if (g.dataset.side && innerWidth > 760) { tip.style.left = `${r.right + 10}px`; tip.style.top = `${r.top + r.height / 2 - tip.offsetHeight / 2}px`; return; } if (g.dataset.side) { tip.hidden = true; return; } const w = tip.offsetWidth; tip.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`; tip.style.top = `${Math.max(6, r.top - 34)}px`; };
document.addEventListener('pointerover', over); document.addEventListener('focusin', over); document.addEventListener('scroll', () => { tip.hidden = true; }, true);

async function start() {
  const b = location.hash.match(/^#bind=([\w-]+)$/); if (b) return bind(b[1]);
  const me = await api('me'); if (me.status === 0) { $.innerHTML = `<p class="wait">${NET}<br><br><button data-act="reload">再试一次</button></p>`; return; }
  if (me.in) show(); else login(me.ready);
}
ACT.reload = start;
// 登录过期了：任何一页拿到 401 就回登录页
const raw = window.fetch; window.fetch = async (...a) => { const r = await raw(...a); if (r.status === 401 && !/\/api\/login$/.test(String(a[0]))) setTimeout(() => login(true)); return r; };
addEventListener('hashchange', () => { if (/^#bind=/.test(location.hash)) start(); else if ($.querySelector('.shell')) show(); });
start();
