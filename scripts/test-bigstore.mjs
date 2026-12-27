// bigstore.js 自测（node scripts/test-bigstore.mjs）：假的 wx 存储（一个键超过 1MB 字节就报错，和手机一样），看大字符串能不能存进、读回来一样、中途失败不坏
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const mem = new Map(); let failAt = -1; let writes = 0;
const bytes = (s) => Buffer.byteLength(typeof s === 'string' ? s : JSON.stringify(s), 'utf8');
globalThis.wx = {
  getStorageSync: (k) => (mem.has(k) ? mem.get(k) : ''),
  setStorageSync: (k, v) => { writes++; if (writes === failAt) throw new Error('断电'); if (bytes(v) > 1024 * 1024) throw new Error('exceed 1MB'); mem.set(k, v); },
  removeStorageSync: (k) => { mem.delete(k); },
  getStorageInfoSync: () => ({ keys: [...mem.keys()] }),
};
const src = fs.readFileSync('' + fileURLToPath(new URL('../miniprogram/bigstore.js', import.meta.url)) + '', 'utf8');
const file = (await import('node:os')).tmpdir() + '/gg-bigstore-copy.mjs';
fs.writeFileSync(file, src);
const { bigGet, bigSet } = await import(file);
const ok = (name, cond) => { console.log(cond ? '✓' : '✗ 不对', name); if (!cond) process.exitCode = 1; };
const make = (n) => { let s = ''; for (let i = 0; s.length < n; i++) s += `{"id":"e${i}","label":"今天作业全部写完🌟","sun":${i % 30}},`; return s; };

ok('小的照常存', bigSet('k', 'hello') && bigGet('k') === 'hello' && mem.size === 1);
const big = make(2.3 * 1024 * 1024);
ok(`2.3M 字（${Math.round(bytes(big) / 1024)}KB）存得进`, bigSet('k', big));
ok('读回来一模一样', bigGet('k') === big);
ok('每一段都不超过 1MB', [...mem.values()].every((v) => bytes(v) <= 1024 * 1024));
ok('没有把表情切成两半', [...mem.entries()].filter(([k]) => k.includes('#')).every(([, v]) => { const a = v.charCodeAt(v.length - 1); const b = v.charCodeAt(0); return !(a >= 0xd800 && a <= 0xdbff) && !(b >= 0xdc00 && b <= 0xdfff); }));
const n1 = mem.size;
const big2 = big + make(50000);
ok('再存一次（更长）', bigSet('k', big2) && bigGet('k') === big2);
ok('旧的那几段删掉了', mem.size <= n1 + 1);
// 写到一半断掉：读到的还是上一份
writes = 0; failAt = 3;
ok('中途失败返回 false', bigSet('k', 'Y' + big2) === false); // 开头插一个字：每段都要重写，写到第 3 次断电
failAt = -1;
ok('失败后读到的还是上一份完整的', bigGet('k') === big2);
// 重新打开（内存里的记录没了）：能读，没写完的段会被清掉
const { bigGet: g2, bigSet: s2 } = await import(file + '?again');
ok('重新打开后读得到', g2('k') === big2);
ok('重新打开后再存', s2('k', big) && g2('k') === big);
ok('没写完留下的段清掉了', [...mem.keys()].filter((k) => k.startsWith('k#')).length === Math.ceil(big.length / (300 * 1024)));
ok('变小以后回到一个键', s2('k', 'tiny') && g2('k') === 'tiny' && mem.size === 1);
ok('别的键不受影响', (mem.set('k2', 'x'), s2('k', big), g2('k2') === 'x'));

// 2026-12-12 夜：只重写变了的段
{
  const { bigGet: g3, bigSet: s3 } = await import(file + '?part');
  const a = make(1.2 * 1024 * 1024);
  s3('p', a); g3('p');
  writes = 0; const b = a + make(2000); s3('p', b);
  ok(`末尾加一点只写 ${writes} 次（最后一段 + 头）`, writes === 2 && g3('p') === b);
  writes = 0; const d1 = 'X' + b.slice(1); s3('p', d1);
  ok(`开头改一个字（长度不变）：只写第一段（${writes} 次）`, writes === 2 && g3('p') === d1);
  writes = 0; const c = 'X' + b; s3('p', c);
  ok(`开头插一个字：每段都重写（${writes} 次）`, writes === Math.ceil(c.length / (300 * 1024)) + 1 && g3('p') === c);
  // 中途失败：读到的还是上一份
  writes = 0; failAt = 1;
  ok('只写一段时失败返回 false', s3('p', c + make(100)) === false);
  failAt = -1;
  ok('失败后读到的还是上一份', g3('p') === c);
  const { bigGet: g4 } = await import(file + '?part2');
  ok('重新打开读得到', g4('p') === c);
  ok('没留下多余的段', [...mem.keys()].filter((k) => k.startsWith('p#')).length === Math.ceil(c.length / (300 * 1024)));
  // 老格式的头（代:段数）读得懂、能接着写
  mem.set('o', '\u0001gg-chunks:7:2'); mem.set('o#7#0', 'ab'); mem.set('o#7#1', 'cd');
  const { bigGet: g5, bigSet: s5 } = await import(file + '?old');
  ok('老格式读得懂', g5('o') === 'abcd');
  const big3 = make(700 * 1024);
  ok('老格式接着写', s5('o', big3) && g5('o') === big3 && !mem.has('o#7#0'));
}
