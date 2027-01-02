// 后台的值班（2026-12-29）：每分钟问一次游戏服务器好不好，不对劲就记下来、发邮件；好了再发一封。同一件事一天最多催一次
// 整台服务器都停了的时候这里也停了，那种由服务器外面的 .github/workflows/alive.yml 看着
const fs = require('fs');
const path = require('path');
const tls = require('tls');
const { weekly, isNet } = require('./insight.js');

const DAY = 864e5; const MIN = 60_000;
const cn = (now) => new Date(now + 8 * 3600e3); // 北京时间，用 getUTC… 读
const dayOf = (now) => cn(now).toISOString().slice(0, 10);

// 证书还有几天到期；连不上返回 null
const certDays = (host) => new Promise((ok) => {
  const s = tls.connect({ host, port: 443, servername: host, timeout: 10_000, rejectUnauthorized: false }, () => { const t = Date.parse(s.getPeerCertificate()?.valid_to); s.destroy(); ok(t ? Math.floor((t - Date.now()) / DAY) : null); });
  s.on('timeout', () => { s.destroy(); ok(null); }); s.on('error', () => ok(null));
});

// 每分钟的第 5 秒问一次：踩着整分钟走，一天下来不会漏掉哪一分钟
const wait = (ms, now = Date.now()) => { const d = ms - ((now - ms / 12) % ms); return d < ms / 10 ? d + ms : d; };

module.exports = function makeWatch({ dir, game, mail, url, sites = [], clock = Date.now, cert = certDays, ping = async () => false, more = () => [], hist = null, logins = null }) {
  const FILE = path.join(dir, 'watch.json'); let S = null; try { S = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { /* 第一次 */ }
  S = { open: {}, log: [], up: {}, done: {}, told: 0, week: '', certs: {}, ...S }; let down = 0; let downAt = 0; let fails = []; let hot = 0; let certAt = 0; let first = true;
  const save = () => { fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(S), { mode: 0o600 }); fs.renameSync(`${FILE}.tmp`, FILE); };
  const note = (text) => { S.log.push({ ts: clock(), text }); S.log = S.log.slice(-200); };
  const post = (subject, text) => mail.send(`小园丁：${subject}`, `${text}\n\n后台：${url}/#watch`);

  // 现在有哪些不对劲：[名字, 一句话]
  function look(h) {
    const L = []; const now = clock();
    if (!h) { if (down >= 3) L.push(['down', '游戏服务器没有回应']); return L; }
    fails = fails.filter((x) => now - x.at < 60 * MIN); const base = fails[0]; if (base && base.boot === h.startedAt && h.sync.fail - base.n >= 3) L.push(['sync', `这一小时同步失败了 ${h.sync.fail - base.n} 次`]); fails.push({ at: now, n: h.sync.fail, boot: h.startedAt }); if (base && base.boot !== h.startedAt) fails = fails.slice(-1);
    if (h.lastEvent && h.lastEvent > (h.backupAt || 0) + DAY && now - h.startedAt > 60 * MIN) L.push(['backup', '有新记录，但超过一天没写备份了']);
    if (h.disk && h.disk.used >= 0.85) L.push(['disk', `硬盘用了 ${Math.round(h.disk.used * 100)}%`]);
    hot = h.mem.used >= 0.92 ? hot + 1 : 0; if (hot >= 10) L.push(['mem', `内存连着 10 分钟超过 92%`]);
    return L;
  }
  // AI 的钱、快到期的东西：[名字, 一句话, 第几级]，到了更高一级再发一封
  function lookAi(ai) {
    const L = []; if (!ai) return L;
    for (const b of ai.budgets) { const x = b.used / b.top; if (x >= 1) L.push([`ai:${b.k}`, `这个月${b.name}花了 ${b.used} 元，预算 ${b.top} 元用完了，AI 功能先停着（孩子玩不受影响）`, 2]); else if (x >= 0.8) L.push([`ai:${b.k}`, `这个月${b.name}花了 ${b.used} 元，到预算 ${b.top} 元的 ${Math.floor(x * 100)}% 了`, 1]); }
    for (const f of ai.due) if (f.days <= 14) L.push([`due:${f.name}`, f.days < 0 ? `${f.name}过期 ${-f.days} 天了；续好了到「费用」里改到期日` : `${f.name}还有 ${f.days} 天到期`, f.days <= 3 ? 2 : 1]);
    return L;
  }
  async function tick() {
    const now = clock(); try { await logins?.tick(game); } catch (e) { console.error('登录记录没收成：', e.message); }
    const r = await game('/health'); const alive = !!r || await ping(); down = alive ? 0 : down + 1; if (down === 1) downAt = now; const day = dayOf(now); const u = (S.up[day] ||= [0, 0]); u[1]++; if (alive) u[0]++; // 问不到数字、网页还开着：是还没有这个功能的旧版本，不算停了
    for (const d of Object.keys(S.up).sort().slice(0, -366)) delete S.up[d];
    if (now - certAt > DAY / 4) { certAt = now; for (const s of sites) S.certs[s] = await cert(s); }
    const L = look(r?.health); for (const [s, d] of Object.entries(S.certs)) if (d !== null && d < 14) L.push([`cert:${s}`, `${s} 的证书还有 ${d} 天到期`]);
    L.push(...lookAi(r?.ai), ...more()); if (r?.famsBad) L.push(['fams', '家庭名单（families.json）读坏了，别的家庭暂时连不上']);
    for (const f of r?.fams || []) L.push([`due:fam:${f.id}`, f.days <= 0 ? `「${f.name}」的家庭密钥到期了，孩子还能玩，但不能同步；到「家庭」页续` : `「${f.name}」的家庭密钥还有 ${f.days} 天到期，到「家庭」页续`, f.days <= 0 ? 2 : 1]); const is = new Map(L.map(([k, text, lv = 1]) => [k, { text, lv }])); const fresh = [];
    for (const [k, { text, lv }] of is) { const o = S.open[k]; if (!o) { S.open[k] = { since: now, ...(k === 'down' ? { from: downAt } : {}), text, mailed: now, lv }; fresh.push(text); note(text); } else { o.text = text; if (lv > (o.lv || 1)) { o.mailed = now; fresh.push(text); note(text); } o.lv = lv; if (now - o.mailed > (/^(ai|due|bill|login):/.test(k) ? 7 * DAY : DAY)) { o.mailed = now; fresh.push(`${text}（还没好）`); } } }
    const good = []; for (const [k, o] of Object.entries(S.open)) if (!is.has(k) && /^(bill|login):/.test(k)) delete S.open[k]; else if (!is.has(k) && (r || k.startsWith('cert:') || (k === 'down' && alive))) { delete S.open[k]; good.push(o.text); note(`好了：${o.text}`); } // 问不到的时候不能当成别的事都好了
    if (r) { // 新的程序错误：六小时最多一封，攒在一起
      if (S.told === 0) S.told = now; const bad = r.errors.filter((e) => e.first > S.told && !isNet(e)); if (bad.length && now - (S.errMail || 0) > DAY / 4) { S.told = now; S.errMail = now; fresh.push(`有 ${bad.length} 个新的程序错误：\n${bad.slice(0, 5).map((e) => `  · ${e.m}（${e.at || '不知道哪一页'}，${e.from}）`).join('\n')}`); note(`${bad.length} 个新的程序错误`); }
    }
    try { hist?.push(r?.health || null, S.open); } catch (e) { console.error('监控历史没记上：', e.message); } // 记历史（hist.js），记不上不耽误提醒
    save(); // 先存再发：发到一半后台重启，不会又发一遍
    if (fresh.length) await post(fresh[0].split('\n')[0].replace(/：$/, ''), fresh.join('\n')); if (good.length) await post(`好了：${good[0]}`, good.map((t) => `好了：${t}`).join('\n'));
    // 每周一早上 8 点以后：上一周的小结
    const c = cn(now); if (c.getUTCDay() === 1 && c.getUTCHours() >= 8 && S.week !== day && mail.ready()) { const d = await game('/stats'); if (d) { S.week = day; save(); await post('这一周的使用小结', weekly(d).map((x) => `· ${x.text}${x.hint ? `\n  ${x.hint}` : ''}`).join('\n')); } }
    first = false;
  }
  return {
    tick, start(ms = MIN) { const go = () => tick().catch((e) => console.error('值班出错：', e)).finally(() => setTimeout(go, wait(ms)).unref()); go(); },
    state: () => ({ checking: first, open: Object.values(S.open), log: S.log.slice(-50).reverse(), up: S.up, certs: S.certs, done: S.done }),
    forget(cut) { S.log = S.log.filter((x) => x.ts > cut); save(); }, // 日志里有输错密码的那个地址，跟着登录记录一年删
    done(id) { S.done[id] = clock(); const all = Object.entries(S.done).sort((a, b) => b[1] - a[1]).slice(0, 300); S.done = Object.fromEntries(all); save(); },
    async lock(ip) { note(`后台连着输错密码，${ip} 锁了 15 分钟`); save(); await post('有人连着输错后台密码', `来自 ${ip}，已经锁住 15 分钟。\n是你自己输错的就不用管。不是的话，进后台看看操作记录。`); },
  };
};
