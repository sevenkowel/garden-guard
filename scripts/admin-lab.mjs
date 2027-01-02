// 管理后台自测共用的（2026-12-29）：起一套临时的游戏服务器 + 后台，数据全是编的，用完删掉。test-admin.mjs（规则）和 admin-shots.mjs（画面）用
import { spawn, spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
import fs from 'node:fs'; import http from 'node:http'; import net from 'node:net'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { freePort, up } from './open-chrome.mjs'; import { quit, drop } from './tidy.mjs';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const need = createRequire(import.meta.url); const { totp } = need('../admin/auth.js');
export const AI_KEY = ['ark', 'lab00000000', 'NOTREAL7788'].join('-');
export const PW = 'garden-test-2026'; export const SECRET_WORDS = '这是孩子写的悄悄话';
export const code = (secret, plus = 0) => totp(secret, Math.floor(Date.now() / 30000) + plus);

export function fakeState(today = new Date()) {
  const p = (n) => String(n).padStart(2, '0'); const events = []; let id = 0;
  const kids = { k1: { nickname: '小豆', grade: '四年级' }, k2: { nickname: '小苗', grade: '二年级' } };
  const modes = ['dig', 'battle', 'mini', 'raid', 'adventure', 'chess', 'evo'];
  for (let back = 29; back >= 0; back--) for (const [n, kid] of Object.keys(kids).entries()) {
    const d = new Date(today); d.setDate(d.getDate() - back); d.setHours(0, 5 + n, 0, 0); if ((back * 7 + n * 3) % 6 === 5) continue; // 有几天没玩
    const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; const add = (e) => { events.push({ id: `e${++id}`, ts: d.getTime() + id, day, kid, ...e }); return `e${id}`; };
    modes.forEach((mode, i) => { if ((back + i + n) % 3 === 0) add({ type: 'play', mode, ...(mode === 'mini' ? { sub: 'plane', name: '花园飞行队' } : {}), sec: 300 + ((back * 131 + i * 97) % 900), label: '玩了' }); });
    for (const [i, subj] of ['数学', '英语', '语文'].entries()) if ((back + i) % 2 === 0) add({ type: 'lesson', unit: `u${i}`, label: `课堂·${subj}：第 ${i + 1} 单元`, correct: 3 + ((back + i) % 3), total: 5 });
    add({ type: 'task', key: 'read', label: '阅读' }); add({ type: 'battle', wave: 5 }); add({ type: 'whisper', note: SECRET_WORDS }); add({ type: 'zombie', note: SECRET_WORDS, sun: 0 });
  }
  const mk = (key, kid, op, more = {}) => { const e = { id: `e${++id}`, ts: today.getTime() - 5e5 + id, day: today.toISOString().slice(0, 10), type: 'mk', key, kid, op, sun: 0, ...more }; events.push(e); return e.id; }; const card = { name: SECRET_WORDS, plant: 'pea', el: 'fire', hp: 4, atk: 4, spd: 4, move: 'heavy', lines: [SECRET_WORDS, ''] };
  const v = mk('w1', 'k1', 'save', { k: 'card', w: card }); mk('w1', 'k1', 'ok', { v }); mk('w1', 'k2', 'like'); mk('w1', 'k2', 'play'); mk('w2', 'k2', 'save', { k: 'lesson', w: { title: SECRET_WORDS, subj: 'math', cards: [], qs: [], end: '' } }); mk('w2', 'k2', 'ask'); mk('w3', 'k1', 'save', { k: 'skin', w: { name: SECRET_WORDS, plant: 'pea', tint: 't3', glow: '', parts: [] } }); mk('w4', 'k1', 'save', { k: 'level', w: { name: SECRET_WORDS, game: 'box', rows: ['@$.'] } });
  return { version: 1, profile: null, kids, settings: { pin: '1234' }, events };
}
// 编的使用统计：青青世界老是一打开就走；一个真的错、一个没网的错
export function fakeUse(now = Date.now()) {
  const days = {}; const p = (n) => String(n).padStart(2, '0');
  for (let b = 9; b >= 0; b--) { const d = new Date(now - b * 864e5); days[`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`] = { k1: { p: { 'home/': [6, 300], 'tasks/today': [3, 200], 'study/math': [2, 90] }, g: { dig: [3, 200, 2], 'mini:plane': [2, 400, 0] } } }; }
  return { ids: [], days, err: { a: { m: "Cannot read properties of undefined (reading …)", s: 'at draw (view.js:10:5)', n: 3, first: now - 36e5, last: now - 6e4, at: 'dig', from: '小程序 3.0.0' }, b: { m: 'Failed to fetch', s: '', n: 9, first: now - 864e5, last: now - 36e5, at: 'home/', from: '网页 3.0.0' } } };
}
// 假的邮件服务器：收到的信放在 mails；授权码只认 good
export async function fakeSmtp(good) {
  const mails = []; const srv = net.createServer((s) => {
    let st = ''; let body = ''; let n = 0; s.setEncoding('utf8'); s.on('error', () => {}); s.write('220 hi\r\n');
    s.on('data', (x) => { body += x; if (st === 'data') { if (!body.endsWith('\r\n.\r\n')) return; mails.push(body); body = ''; st = ''; s.write('250 ok\r\n'); return; }
      let k; while ((k = body.indexOf('\r\n')) >= 0) { const l = body.slice(0, k); body = body.slice(k + 2); if (st === 'auth') { n++; if (n === 1) s.write('334 cGFzcw==\r\n'); else { st = ''; s.write(Buffer.from(l, 'base64').toString() === good ? '235 ok\r\n' : '535 no\r\n'); } } else if (l === 'AUTH LOGIN') { st = 'auth'; n = 0; s.write('334 dXNlcg==\r\n'); } else if (l === 'DATA') { st = 'data'; s.write('354 go\r\n'); } else s.write(l.startsWith('EHLO') ? '250-x\r\n250 AUTH LOGIN\r\n' : '250 ok\r\n'); } });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { mails, port: srv.address().port, stop: () => srv.close(), text: (m) => Buffer.from(m.split('\r\n\r\n')[1].replace(/\s|\.$/g, ''), 'base64').toString() };
}
export function fakeAi(now = Date.now()) {
  const days = {}; const p = (n) => String(n).padStart(2, '0');
  for (let b = 40; b >= 0; b -= 2) { const d = new Date(now - b * 864e5); const n = 6 + (b * 7) % 11; days[`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`] = { 'paper|doubao-seed-2-2-turbo-261215': { p: 'ark', n, fail: b % 3 ? 0 : 1, in: n * 5200, out: n * 700, img: n, chars: 0, ms: n * 4100, yuan: n * 0.026 }, ...(b % 8 ? {} : { 'voice|doubao-seed-tts-3.0': { p: 'ark', n: 40, fail: 0, in: 0, out: 0, img: 0, chars: 1900, ms: 0, yuan: 0.285 } }), ...(b % 10 ? {} : { 'img_play|art-tool': { p: 'hand', n: 12, fail: 0, in: 0, out: 0, img: 12, chars: 0, ms: 0, yuan: 0, nf: 12 }, 'img_home|doubao-seedream-5.5': { p: 'ark', n: 3, fail: 0, in: 0, out: 0, img: 3, chars: 0, ms: 0, yuan: 0.39 } }) }; }
  return { days, ids: [] };
}
// 假的账单接口：两家的样子照官方文档，签名自己再算一遍；fail[p] 写错误码就回错误。密钥是编的
export const BILL = { ark: { id: ['AKLT', 'labNOTREAL01', 'x7Qa'].join(''), secret: ['labSecret', 'VOLC', 'NOTREAL=='].join('') }, tencent: { id: ['AKID', 'labNOTREAL02', 'm3Kd'].join(''), secret: ['labSecret', 'QCLOUD', 'NOTREAL'].join('') } };
export async function fakeBill(now = () => Date.now()) {
  const f = { fail: {}, hits: [], extra: [], big: 0, slow: 0 }; const { signVolc, signTencent } = need('../admin/bill.js'); const cur = () => new Date(now() + 8 * 36e5).toISOString().slice(0, 7);
  const volc = (m) => { const k = m === cur() ? 1 : 0.8; const row = (Product, ProductZh, v, pay = v, type = '消费') => ({ BillPeriod: m, Product, ProductZh, BillingMode: '2', BillCategoryParent: type, DiscountBillAmount: v.toFixed(2), PayableAmount: pay.toFixed(2), Currency: 'CNY', OwnerUserName: '不该往外给的名字' }); return [row('ark_bd', '火山方舟', 3.6 * k), row('speech', '豆包语音', 1.4 * k, 0.4 * k), row('ark_bd', '火山方舟', -0.2, -0.2, '退款'), row('TOS', '对象存储', 0.35), ...f.extra]; };
  const srv = http.createServer((q, r) => { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', async () => {
    const send = (s, o) => { r.statusCode = s; r.end(typeof o === 'string' ? o : JSON.stringify(o)); }; const u = new URL(q.url, 'http://x'); const p = u.pathname.split('/')[1]; const j = JSON.parse(b || '{}'); const auth = q.headers.authorization || ''; f.hits.push({ p, j, url: q.url }); if (f.slow) await new Promise((z) => setTimeout(z, f.slow));
    if (p === 'ark') {
      const no = (code, s = 403) => send(s, { ResponseMetadata: { Action: 'ListBillOverviewByProd', Error: { Code: code, Message: `bad key ${BILL.ark.id} ${BILL.ark.secret}` } } }); if (f.fail.ark) { no(f.fail.ark); return; } const d = q.headers['x-date'];
      const want = signVolc({ ...BILL.ark, host: 'open.volcengineapi.com', query: Object.fromEntries(u.searchParams), body: b, at: Date.parse(d.replace(/^(....)(..)(..)T(..)(..)(..)Z$/, '$1-$2-$3T$4:$5:$6Z')), extra: { 'content-type': q.headers['content-type'], 'x-content-sha256': q.headers['x-content-sha256'] } }); if (auth !== want.headers.Authorization) { no('SignatureDoesNotMatch'); return; }
      const all = [...volc(j.BillPeriod), ...Array.from({ length: f.big }, () => ({ Product: 'ark_bd', ProductZh: '火山方舟', DiscountBillAmount: '0.01', PayableAmount: '0.01', Currency: 'CNY' }))]; send(200, { ResponseMetadata: { RequestId: 'x' }, Result: { List: all.slice(j.Offset, j.Offset + j.Limit), Total: -1 } }); return;
    }
    const no = (code) => send(200, { Response: { Error: { Code: code, Message: `bad ${BILL.tencent.id}` }, RequestId: 'x' } }); if (f.fail.tencent) { no(f.fail.tencent); return; }
    const want = signTencent({ ...BILL.tencent, host: 'billing.tencentcloudapi.com', action: q.headers['x-tc-action'], body: b, at: Number(q.headers['x-tc-timestamp']) * 1000 }); if (auth !== want.headers.Authorization || q.headers['x-tc-version'] !== '2018-07-09') { no('AuthFailure.SignatureFailure'); return; }
    if (f.ready === 0) { send(200, { Response: { Ready: 0, SummaryOverview: null, SummaryTotal: null } }); return; }
    const row = (BusinessCode, BusinessCodeName, v, voucher = 0) => ({ BusinessCode, BusinessCodeName, RealTotalCost: v.toFixed(2), CashPayAmount: (v - voucher).toFixed(2), VoucherPayAmount: voucher.toFixed(2), IncentivePayAmount: '0.00', TransferPayAmount: '0.00', TotalCost: '-', BillMonth: j.BeginTime }); send(200, { Response: { Ready: 1, SummaryTotal: null, SummaryOverview: [row('p_lighthouse', '轻量应用服务器', 25, 5), row('p_domain', '域名注册', 6)] } });
  }); });
  await new Promise((z) => srv.listen(0, '127.0.0.1', z)); return Object.assign(f, { url: `http://127.0.0.1:${srv.address().port}`, stop: () => { srv.closeAllConnections(); srv.close(); } });
}
// roots：{ game, admin } 换成别的代码文件夹（拿旧版来配新版）
export async function startLab(roots = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gga-')); const data = path.join(dir, 'game'); const adm = path.join(dir, 'admin'); const wiki = path.join(dir, 'wiki'); const sock = path.join(dir, 's.sock');
  fs.mkdirSync(data); fs.mkdirSync(path.join(wiki, 'audio'), { recursive: true }); fs.writeFileSync(path.join(data, 'state.json'), JSON.stringify(fakeState())); fs.writeFileSync(path.join(data, 'use.json'), JSON.stringify(fakeUse())); fs.writeFileSync(path.join(data, 'ai-log.json'), JSON.stringify(fakeAi())); fs.writeFileSync(path.join(data, 'ai-keys.json'), JSON.stringify({ ark: AI_KEY })); const smtp = await fakeSmtp('goodpassgoodpass'); const bill = await fakeBill();
  fs.writeFileSync(path.join(wiki, 'index.html'), '<!doctype html><meta charset="utf-8"><h1>测试 Wiki</h1>'); fs.writeFileSync(path.join(wiki, 'audio/a.mp3'), '0123456789'); fs.writeFileSync(path.join(wiki, '.hide'), 'x');
  let famKey = ''; // 再编两家：一家按月、快到期；一家停用了
  { const F = need('../families.js')({ dataDir: data, homeKey: 'lab-key' }); famKey = F.set({ op: 'add', name: '小林家', months: 1 }).key; F.set({ op: 'add', name: '外婆家', months: 0 }); const l = F.list(); l[1].until = Date.now() + 5 * 864e5; l[1].ai = 5; F.set({ op: 'off', id: l[2].id });
    const s = fakeState(); s.kids = { k1: { nickname: '小林', grade: '三年级' } }; s.events = s.events.filter((e) => e.kid === 'k1').map((e) => ({ ...e, id: `x${e.id}` })); fs.mkdirSync(F.dirOf(l[1].id), { recursive: true }); fs.writeFileSync(path.join(F.dirOf(l[1].id), 'state.json'), JSON.stringify(s)); }
  const [gp, ap] = [await freePort(), await freePort()]; const procs = {}; const url = `http://127.0.0.1:${ap}`;
  const run = (file, env, cwd = ROOT) => { const c = spawn(process.execPath, [file], { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); c.out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (x) => { c.out += x; }); return c; };
  const gameEnv = { PORT: String(gp), HOST: '127.0.0.1', DATA_DIR: data, FAMILY_KEY: 'lab-key', ARK_KEY: '', AI_TEST_BASE: 'http://127.0.0.1:9', ADMIN_SOCK: sock }; const adminEnv = { PORT: String(ap), HOST: '127.0.0.1', ADMIN_DATA: adm, GAME_SOCK: sock, WIKI_DIR: wiki, ADMIN_URL: url, SMTP_TEST_PORT: String(smtp.port), WATCH_MS: '300', BILL_TEST_BASE: bill.url, GAME_URL: `http://127.0.0.1:${gp}` };
  const startGame = async () => { procs.game = run('server.js', gameEnv, roots.game); await up(`http://127.0.0.1:${gp}/api/ping`); };
  const startAdmin = async () => { procs.admin = run('admin/server.js', adminEnv, roots.admin); await up(`${url}/api/me`); };
  await startGame(); await startAdmin();
  return { dir, famKey, adm, url, bill, game: `http://127.0.0.1:${gp}`, sock, data, smtp, procs, startGame, startAdmin, stopAdmin: () => procs.admin.kill('SIGKILL'),
    bind: () => spawnSync(process.execPath, ['admin/server.js', '--bind'], { cwd: ROOT, env: { ...process.env, ...adminEnv } }).stdout.toString().trim(),
    async stop() { smtp.stop(); bill.stop(); await Promise.all(Object.values(procs).map((c) => quit(c, { sig: 'SIGKILL' }))); await drop(dir); } };
}
