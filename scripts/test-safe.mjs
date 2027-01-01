// 不该进仓库的东西（12-26，在 check.sh 里）：密钥、孩子的数据、太大的文件。只看 git 管着的和准备提交的
// 12-27 为了以后公开仓库补的：方舟 / 豆包密钥的样子、Bearer 后面跟着的长串、服务器的公网 IP、本机的 /Users/名字/ 路径
// 27-1-1：后面写一个提交号，就直接查那个提交里的内容，不看工作区（推送前的钩子用：推的可能不是工作区里这一份）
//   再写 --new 远端名，就连「这次才会公开的中间提交」一起查：先提交了密钥、后来又删掉，推上去照样谁都看得到。中间提交里的本机路径不拦（改不掉历史，也不是密钥）
// node scripts/test-safe.mjs [提交号 [--new 远端名]]（报出来的只有「哪个文件第几行、像什么」，不把密钥本身打出来）
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AT = process.argv[2] || ''; const ROOT = AT ? execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim() : fileURLToPath(new URL('../', import.meta.url)); const bad = [];
// 每个文件：多大、是不是链接、写了什么。从提交里拿的时候一次全拿出来，不往硬盘上写
const info = new Map(); const texts = new Map();
if (AT) for (const l of execFileSync('git', ['ls-tree', '-rlz', `${AT}^{commit}`], { cwd: ROOT, maxBuffer: 1e8 }).toString().split('\0').filter(Boolean)) { const m = /^(\d+) (\w+) (\w+) +(\S+)\t(.*)$/s.exec(l); info.set(m[5], { link: m[1] === '120000', id: m[3], n: +m[4] || 0, blob: m[2] === 'blob' }); }
// 中间提交：远端还没有的那些提交里出现过、最后这一份里已经没有的内容，加上提交说明。钥匙写成「路径 + 换行 + 提交号」，和最后这一份的同名文件分开
const pathOf = (f) => f.split('\n')[0]; const nameOf = (f) => { const [p, c] = f.split('\n'); return c ? `${p}（中间的提交 ${c} 里）` : p; }; let mid = 0;
if (AT && process.argv[3] === '--new') {
  const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: ROOT, maxBuffer: 2e9 }).toString(); const far = process.argv[4] || 'origin';
  const NOT = ['--not', ...(git('for-each-ref', '--count=1', `refs/remotes/${far}/`).trim() ? [`--remotes=${far}`] : ['origin/main'])]; const range = [`${AT}^{commit}`, ...NOT];
  const fresh = new Set(git('rev-list', '--objects', '--no-object-names', ...range).split('\n')); const tip = new Set([...info.values()].map((v) => v.id)); const got = new Map(); let c = '';
  for (const l of git('log', '-m', '--raw', '--no-abbrev', '--no-renames', '--diff-filter=d', '--format=commit %H', ...range).split('\n')) {
    if (l.startsWith('commit ')) { c = l.slice(7, 15); continue; } const m = /^:+\d+ (\d+) \w+ (\w+) \w+\t"?(.*?)"?$/.exec(l); if (!m || m[1] === '160000' || !fresh.has(m[2]) || tip.has(m[2]) && info.get(m[3])?.id === m[2]) continue; got.set(`${m[3]}\n${c}`, { link: m[1] === '120000', id: m[2], n: 0, blob: true });
  }
  if (got.size) { const size = new Map(execFileSync('git', ['cat-file', '--batch-check=%(objectname) %(objectsize)'], { cwd: ROOT, input: [...got.values()].map((v) => v.id).join('\n') + '\n', maxBuffer: 1e9 }).toString().trim().split('\n').map((l) => l.split(' '))); for (const [k, v] of got) info.set(k, { ...v, n: +size.get(v.id) }); }
  for (const x of git('log', '--format=%h%n%B%x00', ...range).split('\0')) { const [h, ...b] = x.trim().split('\n'); if (!h) continue; mid++; const k = `提交说明\n${h}`; info.set(k, { link: false, id: '', n: b.join('\n').length, blob: true }); texts.set(k, b.join('\n')); }
}
const files = AT ? [...info.keys()] : execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard', '-z'], { cwd: ROOT, maxBuffer: 1e8 }).toString().split('\0').filter(Boolean);
const fetchText = (l) => { const ids = [...new Set(l.map((f) => info.get(f).id))]; const b = execFileSync('git', ['cat-file', '--batch'], { cwd: ROOT, input: `${ids.join('\n')}\n`, maxBuffer: 2e9 }); const by = new Map(); let p = 0; for (const id of ids) { const e = b.indexOf(10, p); const [, type, n] = b.toString('latin1', p, e).split(' '); if (type !== 'blob') throw new Error(`读不出 ${id}`); by.set(id, b.toString('utf8', e + 1, e + 1 + +n)); p = e + 2 + +n; } for (const f of l) texts.set(f, by.get(info.get(f).id)); };
const sizeOf = (f) => (AT ? info.get(f).n : fs.statSync(path.join(ROOT, f)).size); const read = (f) => (AT ? texts.get(f) : fs.readFileSync(path.join(ROOT, f), 'utf8'));

// 一、名字就不对的文件：密钥文件、孩子的数据、导出的记录、本机设置、服务器地址
const NAME = /(^|\/)(\.?tts-key|\.?ark-key|ai-keys\.json|\.env|state\.json|dev-qr\.png|开发二维码\.png|id_(rsa|ed25519|ecdsa|dsa)|private\..*\.key|project\.private\.config\.json|[^/]*\.(pem|p12|pfx|csv))$|^(data|cloud-backups|旧数据备份|art-inbox)\/|^deploy\/\.host$/;

// 二、内容里像密钥、像服务器地址、像本机路径的
// 生成的那份网页代码（miniprogram/web、lib）和别人的库（vendor）也查密钥，但不查 IP 和路径：里面的数字串、版本号太多
const KEY = [
  ['私钥', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['GitHub 令牌', /\bgh[pousr]_[A-Za-z0-9]{30,}/], ['GitHub 令牌', /\bgithub_pat_\w{30,}/],
  ['云平台密钥（AKIA / AKLT）', /\bAKIA[A-Z0-9]{16}\b/], ['云平台密钥（AKIA / AKLT）', /\bAKLT[A-Za-z0-9]{20,}/],
  ['sk- 开头的密钥', /\bsk-[A-Za-z0-9_-]{24,}/],
  // 方舟的 API Key：paper-ai.js、gen-bgm.mjs 认的都是 ark-…（自测里用的 ark-test-0 这种短的不算）
  ['方舟密钥（ark-…）', /\bark-[A-Za-z0-9-]{20,}/],
  // 豆包配音的 API Key 放在 X-Api-Key 头里（doubao-tts.mjs）：后面直接写着一长串的才算，写 key() / 变量的不算
  ['豆包密钥（X-Api-Key 后面写死的）', /x-api-key['"]?\s*[:=]\s*['"`][A-Za-z0-9._-]{16,}['"`]/i],
  ['写死的密钥（api_key / secret / token = 一长串）', /\b(?:api[_-]?key|app[_-]?secret|secret[_-]?key|access[_-]?token)['"]?\s*[:=]\s*['"`][A-Za-z0-9._-]{24,}['"`]/i],
  // Bearer 后面是真的一长串（写 ${KEY} 这种变量的不算）
  ['Bearer 后面的令牌', /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/],
  ['家庭密钥', /FAMILY_KEY=[A-Za-z0-9]{8,}/],
];
// 公网 IP：四段都在 0～255；前后不能再连着数字和点（版本号 1.2.3.4.5、小数）；内网、本机、文档里举例用的网段不算
const IP = /(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.]|\w)/g;
const publicIp = (a, b, c, d) => {
  if ([a, b, c, d].some((n) => n > 255) || a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if ((a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127)) return false;
  if ((a === 192 && b === 0 && c === 2) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113)) return false; // 文档举例专用
  if (new Set([a, b, c, d]).size === 1 || `${a}.${b}.${c}.${d}` === '8.8.4.4') return false; // 1.1.1.1、8.8.8.8、114.114.114.114 这类公共 DNS
  return true;
};
// 版本号长得也像 IP：前面紧挨着 v、「版本」、version、浏览器名字加斜杠（Chrome/…）的不算
const versionLike = (s, i) => /(?:\bv|版本\s*|version[\s/:=]*|(?:chrome|safari|firefox|applewebkit|edg|mozilla|node|micromessenger)\/)$/i.test(s.slice(Math.max(0, i - 16), i));
// 本机路径：/Users/名字/（苹果电脑的个人文件夹，名字多半就是真名的拼音）。Shared、举例用的名字不算
const HOME = /\/Users\/(?!Shared\/|you\/|me\/|name\/|username\/|xxx\/)[A-Za-z0-9._-]+\//;

const TEXT = /\.(m?js|cjs|json|md|sh|py|html|css|ya?ml|txt|plist|service|wxml|wxss|wxs|template|csv|xml|command|bat|toml|svg|webmanifest|conf|ini|cfg)$/i;
const isText = (f) => TEXT.test(f) || !path.basename(f).includes('.') || /(^|\/)\.[A-Za-z][\w.-]*$/.test(f); // 没有扩展名的、点开头的（.gitignore 这类）也查
const GENERATED = /^(miniprogram\/web\/|miniprogram\/[^/]+\/lib\/|public\/vendor\/|scripts\/mini-test\/node_modules\/)/;
const NOT_IP = /^scripts\/play-tunes\.py$/; // 里面是简谱（一串带点的数字），不是地址
const lineOf = (s, i) => s.slice(0, i).split('\n').length;

if (AT) fetchText(files.filter((f) => info.get(f).blob && !texts.has(f) && info.get(f).n < 5e6 && (isText(pathOf(f)) || info.get(f).link)));
for (const f of files) {
  const p = path.join(ROOT, f); if (AT ? !info.get(f).blob || info.get(f).link : !fs.existsSync(p) || fs.lstatSync(p).isSymbolicLink()) continue; const n = sizeOf(f); // 软链接：指着的那份自己会被查到
  if (NAME.test(pathOf(f))) bad.push(`${nameOf(f)} 不能进仓库`);
  if (n > 20e6) bad.push(`${nameOf(f)} 太大（${Math.round(n / 1e6)}MB）`);
  if (n >= 5e6 || !isText(pathOf(f))) continue;
  const s = read(f);
  for (const [what, r] of KEY) { const m = r.exec(s); if (m) bad.push(`${nameOf(f)}:${lineOf(s, m.index)} 里像是有密钥（${what}）`); }
  if (GENERATED.test(pathOf(f))) continue;
  for (const m of NOT_IP.test(pathOf(f)) ? [] : s.matchAll(IP)) {
    if (publicIp(...m.slice(1, 5).map(Number)) && !versionLike(s, m.index)) { bad.push(`${nameOf(f)}:${lineOf(s, m.index)} 里有公网 IP（文档里举例请写「服务器IP」，脚本读 deploy/.host）`); break; }
  }
  const h = f.includes('\n') ? null : HOME.exec(s); if (h) bad.push(`${nameOf(f)}:${lineOf(s, h.index)} 里有本机路径 /Users/…/（换成相对路径或环境变量）`);
}
// 断掉的链接（指着的东西没了）：没有内容可比，跳过，但要说一声
const broken = AT ? [] : files.filter((f) => { const st = fs.lstatSync(path.join(ROOT, f), { throwIfNoEntry: false }); return st?.isSymbolicLink() && !fs.existsSync(path.join(ROOT, f)); });
for (const f of broken) console.log(`· ${f} 是断掉的链接，跳过没查`);
// 本机存着的密钥，一个字都不能出现在别的文件里（GitHub 上没有这两个文件，跳过）
const MAIN = AT ? path.resolve(ROOT, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim(), '..') : ROOT; // 密钥只放在主目录，别的工作区里没有
for (const k of ['.tts-key', '.ark-key'].flatMap((x) => (MAIN === ROOT ? [x] : [x, path.join(MAIN, x)]))) {
  const p = path.resolve(ROOT, k); if (!fs.existsSync(p)) continue; const v = fs.readFileSync(p, 'utf8').trim(); if (v.length < 12) continue;
  // 文件里可能是整段示例代码：整段比一遍，再把里面每一串 20 个字以上的单独比一遍
  const parts = [...new Set([v, ...(v.match(/[A-Za-z0-9_-]{20,}/g) || [])])];
  // 指向文件夹的链接（.claude/skills/ 里那几个）读不了，跳过：文件夹里的文件自己会被查到。指向文件的链接照样比
  if (AT) { for (const [f, s] of texts) if (parts.some((x) => s.includes(x))) bad.push(`${nameOf(f)} 里写了 ${path.basename(k)}`); continue; }
  for (const f of files) { const q = path.join(ROOT, f); if (!isText(f) || !fs.existsSync(q)) continue; const st = fs.statSync(q); if (st.isDirectory() || st.size >= 5e6) continue; const s = fs.readFileSync(q, 'utf8'); if (parts.some((x) => s.includes(x))) bad.push(`${f} 里写了 ${k}`); }
}
if (bad.length) { console.log(bad.map((x) => `✗ ${x}`).join('\n')); if (bad.some((x) => x.includes('（中间的提交 '))) console.log('中间的提交推上去也谁都看得到，后来删掉没有用：把那个提交本身改掉再推（还没推过的分支，可以把这几个提交合成一个）'); process.exit(1); }
console.log(`✓ 没有密钥、孩子的数据、服务器地址、本机路径：查了 ${files.length - broken.length - mid} 个文件${mid ? `，连这次要公开的 ${mid} 个提交` : ''}${broken.length ? `，另有 ${broken.length} 个断掉的链接没查` : ''}`);
