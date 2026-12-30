// 密钥检查的自测（12-31，在 check.sh 里）：node scripts/test-safe-links.mjs
// 发 3.1.0 时，test-safe.mjs 把指向文件夹的链接当成文件读，报错停住。只有存着密钥的电脑才走到那一步，所以这里用临时仓库加编的密钥来试
// 真的密钥文件一个都不碰：只把 test-safe.mjs 抄进临时文件夹，在那里跑
import { execFileSync, spawnSync } from 'node:child_process'; import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { drop } from './tidy.mjs';

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-safe-')); const R = path.join(T, 'repo');
// 推送拦截里跑的时候，git 会带着 GIT_DIR 这些变量，不去掉就会查到真的仓库
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const FAKE = `fake${crypto.randomBytes(16).toString('hex')}`; // 每次现编，不像任何一家的密钥：只有「和本机密钥一样」这一条拦得住
const bad = []; const ok = (what, yes, out) => { if (!yes) bad.push(`${what}\n${out.replaceAll(FAKE, '（假密钥）')}`); };
const put = (f, s) => { const p = path.join(R, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const run = () => { const r = spawnSync(process.execPath, ['scripts/test-safe.mjs'], { cwd: R, env, encoding: 'utf8' }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
const blocked = (r, f) => r.code === 1 && r.out.includes(`✗ ${f} 里写了 .tts-key`) && !r.out.includes(FAKE);

try {
  put('scripts/test-safe.mjs', fs.readFileSync(fileURLToPath(new URL('./test-safe.mjs', import.meta.url))));
  put('.gitignore', '.tts-key\n'); put('.tts-key', `${FAKE}\n`);
  put('real/a.md', '普通文件\n'); fs.writeFileSync(path.join(T, 'outside.md'), '仓库外面的文件\n');
  fs.symlinkSync('real', path.join(R, 'dirlink')); fs.symlinkSync('../outside.md', path.join(R, 'filelink.md')); fs.symlinkSync('nothing', path.join(R, 'broken'));
  execFileSync('git', ['init', '-q'], { cwd: R, env }); execFileSync('git', ['add', '-A'], { cwd: R, env });

  let r = run(); ok('有三种链接、没有密钥：应该走完并通过', r.code === 0, r.out);
  ok('断掉的链接：应该说一声', r.out.includes('broken 是断掉的链接'), r.out);
  put('real/leak.md', `前面 ${FAKE} 后面\n`);
  r = run(); ok('普通文件里有密钥：应该拦下，也不把密钥打出来', blocked(r, 'real/leak.md'), r.out);
  fs.rmSync(path.join(R, 'real/leak.md')); fs.writeFileSync(path.join(T, 'outside.md'), `${FAKE}\n`);
  r = run(); ok('文件链接指着的文件里有密钥：应该拦下，也不把密钥打出来', blocked(r, 'filelink.md'), r.out);
} finally { await drop(T); }
if (bad.length) { console.log(bad.map((x) => `✗ ${x}`).join('\n')); process.exit(1); }
console.log('✓ 文件夹链接、断掉的链接不会让检查停住；普通文件、文件链接里有密钥都拦得下');
