// 每周结论（2026-12-29）：拿最近 7 天和再前面 7 天比，挑出值得看一眼的，一条一句话 + 可以怎么做（中文给邮件；c、v 是代号和数，页面照它写中文或英文）。规则写死，不用 AI、不花钱
// d 是游戏服务器给的 /stats（admin-data.js 的 stats）。每条都要够多次才说，免得开了两次就下结论
const min = (s) => Math.round(s / 60);
const fold = (days, kid) => {
  const t = { sec: {}, g: {}, unit: {}, lessons: 0, all: 0, used: 0 };
  for (const d of days) { let any = false; for (const [k, x] of Object.entries(d.kids)) { if (kid && k !== kid) continue; any = true; t.lessons += x.lessons || 0;
    for (const [m, s] of Object.entries(x.sec || {})) { t.sec[m] = (t.sec[m] || 0) + s; t.all += s; }
    for (const [m, v] of Object.entries(x.g || {})) { const r = (t.g[m] ||= [0, 0, 0]); v.forEach((n, i) => { r[i] += n; }); }
    for (const [u, v] of Object.entries(x.unit || {})) { const r = (t.unit[u] ||= [0, 0]); r[0] += v[0]; r[1] += v[1]; } } if (any) t.used++; }
  return t;
};
const change = (a, b) => `${a >= b ? '多' : '少'}了 ${Math.round((Math.abs(a - b) / b) * 100)}%`;

function weekly(d) {
  const now = fold(d.days.slice(-7)); const was = fold(d.days.slice(-14, -7)); const month = fold(d.days.slice(-30)); const out = []; const say = (c, v, text, hint = '') => out.push({ c, v, text, hint }); const name = (k) => d.names[k] || k;
  if (!now.used) return [{ c: 'none', v: {}, text: '这 7 天没有人用', hint: '' }];
  if (was.all >= 1800 && Math.abs(now.all - was.all) >= Math.max(1800, was.all * 0.25)) say(now.all > was.all ? 'more' : 'less', { m: min(now.all), p: Math.round((Math.abs(now.all - was.all) / was.all) * 100) }, `这 7 天玩了 ${min(now.all)} 分钟，比前 7 天${change(now.all, was.all)}`, now.all > was.all ? '觉得多了，可以在家长中心改每天的上限' : '');
  if (was.lessons >= 5 && now.lessons <= was.lessons * 0.6) say('lesson', { n: now.lessons, was: was.lessons }, `课堂做了 ${now.lessons} 组，前 7 天是 ${was.lessons} 组`, '看看是没时间，还是哪里卡住了');
  const top = Object.entries(now.sec).sort((a, b) => b[1] - a[1])[0]; if (top && now.all >= 3600 && top[1] / now.all >= 0.4) say('top', { g: top[0], p: Math.round((top[1] / now.all) * 100) }, `${name(top[0])}占了 ${Math.round((top[1] / now.all) * 100)}% 的游戏时间`, '');
  const quick = Object.entries(now.g).filter(([, v]) => v[0] >= 5 && v[2] / v[0] >= 0.5).sort((a, b) => b[1][2] - a[1][2]).slice(0, 2);
  for (const [k, v] of quick) say('quick', { g: k, n: v[0], q: v[2] }, `${name(k)}打开了 ${v[0]} 次，${v[2]} 次不到 30 秒就走了`, '去玩一下，看看是难、是慢，还是不知道怎么玩');
  const weak = Object.entries(now.unit).filter(([, v]) => v[1] >= 10 && v[0] / v[1] < 0.6).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 2);
  for (const [u, v] of weak) say('weak', { u: d.units[u] || u, n: v[1], p: Math.round((v[0] / v[1]) * 100) }, `「${d.units[u] || u}」做了 ${v[1]} 题，只对了 ${Math.round((v[0] / v[1]) * 100)}%`, '陪着做一组，或者看看题目讲清楚没有');
  if (month.all >= 7200) { const cold = Object.keys(d.names).filter((k) => !k.includes(':') && k !== 'other' && !Object.keys(month.sec).some((m) => m.split(':')[0] === k)); if (cold.length) say('cold', { gs: cold }, `30 天没人玩过：${cold.map(name).join('、')}`, '可以想想是没发现，还是不喜欢'); }
  const since = Date.now() - 7 * 864e5; const err = d.errors.filter((e) => e.last > since && !isNet(e)); if (err.length) say('errs', { n: err.length }, `这 7 天报了 ${err.length} 种错`, '到「监控」里看是哪里');
  return out.length ? out : [{ c: 'fine', v: {}, text: '这 7 天没有特别要留意的', hint: '' }];
}
// 没网、网慢造成的，不是程序写错
const isNet = (e) => /failed to fetch|load failed|networkerror|importing a module|dynamically imported|request:fail|downloadfile:fail|timeout|timed out|网络|abort/i.test(e.m);
module.exports = { weekly, isNet };
