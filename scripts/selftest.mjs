// 自测搬到 GitHub 上跑（27-1-1，TAI-107）：看单子、跑一台机器的那几条、汇总成一页。由 .github/workflows/selftest.yml 叫，用法见 docs/功能/自测搬到GitHub.md
//   node scripts/selftest.mjs plan      看单子，分给几台机器
//   node scripts/selftest.mjs quick     跑快检查（每次都跑，单子里不用写）
//   node scripts/selftest.mjs run 3     跑第 3 台的那几条，一条一条来，没过也接着跑下一条
//   node scripts/selftest.mjs sum       收齐各台的结果；没交结果的算没过；有一条没过就退出码 1
//   node scripts/selftest.mjs look 提交号   推之前看：和 main 的差别里有没有不能公开的（selftest-push.sh 会叫）
// 怎么算过（和 test-play.mjs 一样严）：退出码 0，输出里没有以 ✗ 开头的行，也没超时。最后一行写「跳过」的是没查，不算过。没过不会自动再跑一次
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)); const TMP = process.env.RUNNER_TEMP || path.join(ROOT, 'scripts/mini-test/out'); const OUT = path.join(TMP, 'selftest'); const IN = path.join(TMP, 'selftest-in'); const SHOTS = path.join(ROOT, 'scripts/mini-test/out');
const LIST = '.github/selftest-list.txt'; const SEATS = 11; /* 快检查另占第 12 个位子 */ const MIN = 15; /* 一条默认最多几分钟 */ const TOTAL = 60; /* 一台机器一共最多几分钟，比 yml 里的 timeout-minutes 少 10 */
const QUICK = { i: 0, cmd: './scripts/check.sh', min: 12 }; const say = (k, v) => { if (process.env[k]) fs.appendFileSync(process.env[k], `${v}\n`); };
const die = (s) => { console.log(`✗ ${s}`); process.exit(1); };

/** 单子：一行一条命令，# 开头是说明；行尾「 # 最多30分」改这一条的限时；「@装 包名」多装 apt 包 */
export function readList(txt) {
  const jobs = []; const apt = new Set();
  for (const raw of txt.split('\n')) {
    const s = raw.trim(); if (!s || s.startsWith('#')) continue;
    if (s.startsWith('@')) { const [k, ...v] = s.split(/\s+/); if (k !== '@装' || !v.length || v.some((x) => !/^[a-z0-9][a-z0-9.+-]*$/.test(x))) die(`单子里这一行看不懂：${s}`); v.forEach((x) => apt.add(x)); continue; }
    const m = /^(.*?)\s+#\s*最多\s*(\d+)\s*分\s*$/.exec(s); const cmd = m ? m[1] : s; const min = m ? +m[2] : MIN; if (min < 1 || min > TOTAL) die(`限时要在 1～${TOTAL} 分钟之间：${s}`);
    if (/check-(ui|login)\.mjs|test-sw\.mjs/.test(cmd)) apt.add('fonts-noto-cjk'); if (/bg-tune|test-film|test-play\.mjs (.* )?play\b/.test(cmd)) apt.add('ffmpeg'); // check.yml 里也是这几样才装
    jobs.push({ i: jobs.length + 1, cmd, min });
  }
  return { jobs, apt: [...apt] };
}
const list = () => { const f = path.join(ROOT, LIST); if (!fs.existsSync(f)) die(`没有单子 ${LIST}`); const l = readList(fs.readFileSync(f, 'utf8')); if (!l.jobs.length) die('单子是空的，一条都没有'); return l; };
/** 第 n 台拿哪几条：轮着发。一条一条排下来，长的写在前面就比较匀 */
const mine = (jobs, n) => { const k = Math.min(SEATS, jobs.length); return jobs.filter((j) => (j.i - 1) % k === n - 1); };
const strip = (s) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r(?!\n)/g, '\n'); // eslint-disable-line no-control-regex
export function judge({ code, sig, late, min, out }) {
  const lines = strip(out).split('\n').filter((l) => l.trim());
  if (late) return ['没过', `超过 ${min} 分钟还没跑完，停掉了`];
  if (sig) return ['没过', `被关掉了（${sig}），多半是内存不够`];
  if (code !== 0) return ['没过', `退出码 ${code}`];
  if (lines.some((l) => l.startsWith('✗'))) return ['没过', '退出码是 0，但输出里有 ✗'];
  if (/^[-–]?\s*跳过/.test(lines.at(-1) || '')) return ['没查', '它自己跳过了，在 GitHub 上等于没查'];
  return ['过', ''];
}
/** 跑一条：自己一个进程组，超时、跑完都把它带出来的浏览器、小服务一起关掉 */
function one({ i, cmd, min }, n) {
  const dir = path.join(OUT, String(i)); fs.mkdirSync(dir, { recursive: true }); const t0 = Date.now();
  const save = (r) => fs.writeFileSync(path.join(dir, 'r.json'), JSON.stringify({ i, cmd, n, ...r }));
  save({ state: '没过', why: '开始跑了，没等到结束：机器被停或者断了', sec: 0 }); // 先占上：机器半路没了，汇总时看得出跑到哪
  return new Promise((ok) => {
    console.log(`::group::${i} ${cmd}`); let out = ''; let late = false; let ended = false; const p = spawn('bash', ['-c', cmd], { cwd: ROOT, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const kill = (s) => { try { process.kill(-p.pid, s); } catch { /* 都退出了 */ } };
    for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', (d) => { out += d; process.stdout.write(d); }); }
    const k = setTimeout(() => { late = true; kill('SIGTERM'); setTimeout(() => { kill('SIGKILL'); end(1, null); }, 3000); }, min * 60e3);
    const end = (code, sig) => { if (ended) return; ended = true; clearTimeout(k); setTimeout(() => {
      kill('SIGKILL'); const [state, why] = judge({ code, sig, late, min, out }); const sec = Math.round((Date.now() - t0) / 100) / 10;
      fs.writeFileSync(path.join(dir, '全部输出.txt'), strip(out)); const shots = copyShots(t0, path.join(dir, '截图')); save({ state, why, sec, shots });
      console.log(`\n::endgroup::\n${state === '过' ? '✓' : '✗'} ${i} ${cmd}：${state}${why ? `（${why}）` : ''}，${sec} 秒`); ok(state);
    }, 300); }; // 等 0.3 秒：主进程退出了，最后几行可能还在路上
    p.on('exit', end); p.on('error', (e) => { out += `\n✗ 没开起来：${e.message}`; end(1, null); });
  });
}
/** 这一条跑的时候新出的图和表，另存一份（下一条可能会盖掉同名的） */
function copyShots(t0, to) {
  if (!fs.existsSync(SHOTS)) return 0; let n = 0; let size = 0;
  for (const e of fs.readdirSync(SHOTS, { recursive: true, withFileTypes: true })) {
    const f = path.join(e.parentPath, e.name); if (!e.isFile() || f.startsWith(OUT)) continue; const s = fs.statSync(f); if (s.mtimeMs < t0 - 1000) continue;
    if ((size += s.size) > 300e6) { console.log('! 这一条出的图超过 300 MB，后面的没存'); break; }
    const d = path.join(to, path.relative(SHOTS, f)); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(f, d); n++;
  }
  return n;
}
async function run(jobs, n) {
  fs.mkdirSync(SHOTS, { recursive: true }); for (const d of ['ults', 'skin3', 'gp', 'play2', 'man', 'ui']) fs.mkdirSync(path.join(SHOTS, d), { recursive: true }); // 和 test-play.mjs 一样先建好
  const end = Date.now() + TOTAL * 60e3; let bad = 0;
  for (const j of jobs) { const left = (end - Date.now()) / 60e3; if (left < 0.5) { bad++; const d = path.join(OUT, String(j.i)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'r.json'), JSON.stringify({ ...j, n, state: '没过', why: `没轮到：这台机器的 ${TOTAL} 分钟用完了`, sec: 0 })); console.log(`✗ ${j.i} ${j.cmd}：没轮到`); continue; } if (await one({ ...j, min: Math.min(j.min, Math.round(left * 10) / 10) }, n) !== '过') bad++; }
  console.log(bad ? `✗ 这一台 ${jobs.length} 条里有 ${bad} 条没过` : `✓ 这一台 ${jobs.length} 条都过了`); process.exit(bad ? 1 : 0);
}
function sum() {
  const { jobs } = list(); const got = new Map();
  if (fs.existsSync(IN)) for (const d of fs.readdirSync(IN)) for (const i of fs.readdirSync(path.join(IN, d))) { const f = path.join(IN, d, i, 'r.json'); if (!fs.existsSync(f)) continue; const t = path.join(IN, d, i, '全部输出.txt'); got.set(+i, { ...JSON.parse(fs.readFileSync(f, 'utf8')), from: d, out: fs.existsSync(t) ? fs.readFileSync(t, 'utf8') : '' }); }
  const all = [QUICK, ...jobs].map((j) => { const r = got.get(j.i); return r && r.cmd === j.cmd ? r : { ...j, state: '没过', why: '没有结果：那台机器没开起来、超时，或者被停了', sec: 0, out: '' }; });
  const cell = (s) => s.replace(/\|/g, '\\|'); const count = (s) => all.filter((r) => r.state === s).length; const red = all.length - count('过'); const mark = { 过: '✅ 过', 没过: '❌ 没过', 没查: '⚠️ 没查' };
  const head = [`## ${red ? `❌ ${all.length} 条里 ${count('没过')} 条没过${count('没查') ? `、${count('没查')} 条没查` : ''}` : `✅ ${all.length} 条都过了`}`, '', `提交 \`${(process.env.GITHUB_SHA || '').slice(0, 8)}\`。第 0 条快检查每次都跑。截图和全部输出在这一页底下的附件里（留 5 天）。`, '', '| 第几条 | 命令 | 结果 | 用时（秒） | 为什么 | 附件 |', '|---:|---|---|---:|---|---|', ...all.map((r) => `| ${r.i} | \`${cell(r.cmd)}\` | ${mark[r.state]} | ${r.sec} | ${cell(r.why || '')} | ${r.from ? `${r.from}${r.shots ? `，${r.shots} 张图` : ''}` : ''} |`), ''];
  // 每条最后几十行。没过的排前面、展开，先把 ✗ 的几行列出来；一页最多 1 MB，超了只留没过的
  const block = (r) => { const l = (r.out || '').split('\n').filter((x) => x.trim()).map((x) => x.slice(0, 400)); const x = r.state === '过' ? [] : l.filter((s) => /^\s*✗/.test(s)).slice(0, 40); return [`<details${r.state === '过' ? '' : ' open'}><summary>${mark[r.state]} ${r.i} <code>${r.cmd.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code></summary>`, '', '`````text', ...(x.length ? [...x, '—— 最后几十行 ——'] : []), ...(l.length ? l.slice(-40) : ['（没有输出）']), '`````', '', '</details>', ''].join('\n'); };
  const sorted = [...all.filter((r) => r.state !== '过'), ...all.filter((r) => r.state === '过')]; let page = head.join('\n'); for (const r of sorted) { const b = block(r); if (Buffer.byteLength(page + b) > 950e3) { page += '\n（后面的太长放不下，看附件）\n'; break; } page += b; }
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, '汇总.md'), page); fs.writeFileSync(path.join(OUT, '汇总.json'), JSON.stringify(all.map(({ out, ...r }) => r), null, 1)); say('GITHUB_STEP_SUMMARY', page);
  for (const r of all) console.log(`${r.state === '过' ? '✓' : '✗'} ${r.i} ${r.cmd}：${r.state}${r.why ? `（${r.why}）` : ''}，${r.sec} 秒`); console.log(red ? `✗ ${red} 条没过或没查` : '✓ 都过了'); process.exit(red ? 1 : 0);
}
/** 推之前看一遍和 main 的差别：仓库是公开的，推上去就收不回来 */
function look(sha, seen) {
  const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: process.cwd(), encoding: 'utf8', maxBuffer: 1e9 }); const bad = [];
  const files = git('diff', '--name-only', '--no-renames', '--diff-filter=d', '-z', 'origin/main', sha).split('\0').filter(Boolean);
  for (const f of files) if (/(^|\/)\.env|\.env$|^deploy\/|^art-inbox\/|(^|\/)_mock\/|^data\/|^cloud-backups\/|^旧数据备份\/|\.(pem|p12|pfx|key)$/.test(f)) bad.push(`${f}：这种文件不能推`);
  const text = git('diff', '--no-renames', 'origin/main', sha).split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).join('\n'); const main = path.resolve(git('rev-parse', '--git-common-dir').trim(), '..');
  for (const [n, re] of [['邮箱', /[\w.+-]+@(?!users\.noreply\.github\.com|example\.)[\w-]+\.(com|cn|net|org|site)\b/], ['手机号', /(?<![\d.])1[3-9]\d{9}(?![\d.])/], ['登录名', /\b(ubuntu|root)@(?!服务器)/], ['密码', /(password|passwd|密码)['"]?\s*[:=]\s*['"][^'"$]{6,}['"]/i]]) { const m = re.exec(text); if (m) bad.push(`像是有${n}：…${text.slice(Math.max(0, m.index - 40), m.index + 10)}…`); }
  try { const h = fs.readFileSync(path.join(main, 'deploy/.host'), 'utf8').split('\n').map((l) => l.trim().split('@').pop()).filter((l) => l && !l.startsWith('#')); if (h.some((x) => text.includes(x))) bad.push('有服务器地址'); } catch { /* 这台电脑上没有 */ }
  const names = new Set(); const dig = (o) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if ((k === 'name' || k === 'nickname') && typeof v === 'string' && v.length > 1 && v.length < 12) names.add(v); else dig(v); } };
  try { const s = JSON.parse(fs.readFileSync(path.join(main, 'data/state.json'), 'utf8')); dig({ a: s.profile, b: s.kids }); } catch { console.log('! 这台电脑上没有孩子的存档，名字没查'); }
  for (const x of names) if (text.includes(x)) bad.push(`有孩子的名字（${x.length} 个字的那个）`);
  const pics = files.filter((f) => /\.(webp|png|jpe?g|gif|mp4|webm)$/i.test(f)); console.log(`和 main 差 ${files.length} 个文件，其中图和录像 ${pics.length} 个，孩子的名字查了 ${names.size} 个`);
  if (pics.length && !seen) { console.log(pics.slice(0, 30).map((f) => `  ${f}`).join('\n') + (pics.length > 30 ? `\n  …一共 ${pics.length} 个` : '')); bad.push('图要先用眼睛看一遍：不能有别的游戏的画面。看过了加「看过图」再来'); }
  if (bad.length) die(`先别推：\n${bad.map((b) => `  ${b}`).join('\n')}`); console.log('✓ 没看到不能公开的东西');
}

const [what, arg, more] = process.argv.slice(2);
if (what === 'plan') {
  const { jobs, apt } = list(); const k = Math.min(SEATS, jobs.length); const from = (+process.env.GITHUB_RUN_NUMBER || 0) * 5; // 位子错开：两个组同时推、都只有几条时，不会都去挤 1 号
  const tai = Array.from({ length: k }, (_, j) => ({ n: j + 1, seat: ((from + j) % SEATS) + 1 })); for (const t of tai) console.log(`第 ${t.n} 台：\n${mine(jobs, t.n).map((j) => `  ${j.i} ${j.cmd}（最多 ${j.min} 分）`).join('\n')}`); say('GITHUB_OUTPUT', `tai=${JSON.stringify(tai)}\napt=${apt.join(' ')}`);
} else if (what === 'quick') await run([QUICK], 'quick');
else if (what === 'run') { const l = mine(list().jobs, +arg); if (!l.length) die(`第 ${arg} 台没有活`); await run(l, +arg); } else if (what === 'sum') sum(); else if (what === 'look') look(arg || 'HEAD', more === '看过图'); else if (process.argv[1] === fileURLToPath(import.meta.url)) die('要写 plan、quick、run 几、sum 或 look 提交号');
