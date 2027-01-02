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
  const kids = { k1: { nickname: '小豆', grade: '四年级', avatar: 'pea' }, k2: { nickname: '小苗', grade: '二年级', avatar: 'sunflower' } };
  const modes = ['dig', 'battle', 'mini', 'raid', 'adventure', 'chess', 'evo'];
  for (let back = 29; back >= 0; back--) for (const [n, kid] of Object.keys(kids).entries()) {
    const d = new Date(today); d.setDate(d.getDate() - back); d.setHours(0, 5 + n, 0, 0); if ((back * 7 + n * 3) % 6 === 5) continue; // 有几天没玩
    const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; const add = (e) => { events.push({ id: `e${++id}`, ts: d.getTime() + id, day, kid, sun: 0, ...e }); return `e${id}`; };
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
// 编的监控历史（2027-01-02，TAI-131）：记了 34 天，白天忙、半夜闲；出过两次事（回得慢、没有回应），一次硬盘快满；每晚备份拉回电脑，有一天没拉。只给看画面的用
export function fakeHist(now = Date.now()) {
  const M5 = 300e3; const DAY = 864e5; const H = 36e5; const end = Math.floor(now / M5) * M5 - M5; const STEP = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, Infinity]; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const r3 = (x) => Math.round(x * 1000) / 1000;
  const slow = [now - 15 * H, now - 14.8 * H]; const down = [now - 9 * DAY - 5 * H, now - 9 * DAY - 4.8 * H]; const busyAt = (t) => { const h = ((t / H + 8) % 24 + 24) % 24; return h < 6.5 ? 0.04 : h < 15 ? 0.25 : h < 21.5 ? 1 - Math.abs(h - 18.5) * 0.18 : 0.15; };
  const row = (t, wide) => {
    if (t > down[0] - M5 && t < down[1]) return [t, null, null, null, null, null, null, null, null, null, null, null, 0, null, null, null];
    const w = busyAt(t) * (0.7 + rnd() * 0.6); const bad = t > slow[0] - M5 && t < slow[1]; const k = wide ? 48 : 1; const n = Math.round(w * 46 * k); const cpu = r3(0.03 + w * 0.2 + (bad ? 0.45 : 0) + rnd() * 0.02); const ms = bad ? 1400 : 30 + w * 14 + rnd() * 5; const b = STEP.map(() => 0); let max = n ? 0 : null;
    for (let i = 0; i < n; i++) { const x = ms * (0.5 + rnd() * 0.9); max = Math.max(max, Math.round(x)); b[STEP.findIndex((s) => x <= s)]++; } const q = (p) => { let c = 0; for (let i = 0; i < 12; i++) { c += b[i]; if (n && c >= n * p) return Math.min(STEP[i], max); } return null; };
    return [t, cpu, r3(Math.min(0.97, cpu * 1.6)), r3(0.52 + w * 0.08 + rnd() * 0.01), r3(0.58 + 0.004 * (34 - (now - t) / DAY)), n, q(0.5), q(0.95), max, bad ? 3 : 0, Math.round(n * 0.3), bad ? 2 : 0, 5 * k, n ? b : null, 0, null]; };
  const cut = end - 30 * DAY; const rows = []; for (let t = cut; t <= end; t += M5) rows.push(row(t)); const old = []; for (let t = Math.floor((now - 34 * DAY) / (4 * H)) * 4 * H; t < cut; t += 4 * H) old.push(row(t, true));
  const was = (cpu, p95) => ({ cpu, mem: 0.61, disk: 0.68, n: 41, p95, max: 4200 }); const back = []; for (let d = 33; d >= 0; d--) { const ts = Math.floor((now - d * DAY + 8 * H) / DAY) * DAY + 12.5 * H; if (d !== 6 && ts < now) back.push({ ts, kb: 15200 + (33 - d) * 60, ok: true }); }
  const ev = [{ k: 'disk', text: '硬盘用了 86%', from: now - 21 * DAY, to: now - 20.6 * DAY, was: { ...was(0.2, 40), disk: 0.86 } }, { k: 'down', text: '游戏服务器没有回应', from: down[0], to: down[1], was: was(0.31, 50) }, { k: 'slow', text: '回得慢', from: slow[0], to: slow[1], was: was(0.94, 2000) }];
  return { 'hist.json': { v: 1, from: now - 34 * DAY, rows, day: Math.floor((now + 8 * H) / DAY), asked: end }, 'hist-old.json': { v: 1, upto: cut, rows: old }, 'hist-log.json': { v: 1, ev, back } };
}
// 编的登录记录：IP 只用写文档专用的那几段。五台设备，一台没见过
export function fakeLogins(now = Date.now(), fam2 = '') {
  const DAY = 864e5; const DV = [['home', 'aaaaaaaaaaaa7k2q', '安卓 14', ['k1'], '客厅平板', 1, 17.5], ['home', 'aaaaaaaaaaaa9dm4', '安卓 15', ['k1', 'k3'], '', 1, 20], ['home', 'aaaaaaaaaaaa3xpa', '苹果 18.2', ['k2'], '', 1, 18.2], ['home', 'aaaaaaaaaaaaq5t8', '电脑', ['k1'], '', 0, 21], ...(fam2 ? [[fam2, 'aaaaaaaaaaaab81f', '安卓 13', ['k1'], '', 1, 19]] : [])];
  const rows = []; const list = {}; const day0 = Math.floor((now + 288e5) / DAY) * DAY - 288e5;
  for (const [fam, dv, os, kids, name, ok, h] of DV) for (let d = 330; d >= 0; d--) { if (!ok && d !== 1) continue; if ((d * 7 + h * 2) % 5 < 1) continue; const from = day0 - d * DAY + h * 36e5 + ((d * 13) % 40) * 6e4; const to = from + (4 + ((d * 17) % 90)) * 6e4; if (to > now) continue; rows.push({ fam, dv, os, v: dv.includes('7k2q') || !ok ? 'v165' : '3.3.0', ip: [ok ? (fam === 'home' ? '203.0.113.24' : '198.51.100.7') : '192.0.2.61'], kids, from, to }); const x = (list[`${fam}|${dv}`] ||= { fam, dv, name, ok, first: from }); Object.assign(x, { os, v: rows.at(-1).v, last: to }); }
  const out = {}; for (const r of rows.sort((a, b) => a.from - b.from)) (out[`logins/${new Date(r.from + 288e5).toISOString().slice(0, 7)}.json`] ||= { v: 1, rows: [] }).rows.push(r); return { ...out, 'logins/check.json': { at: now - 36e5, old: rows[0].from, n: rows.length }, 'devices.json': { v: 1, boot: '', no: 0, list }, 'login.json': { on: true, at: now - 330 * DAY } };
}
// roots：{ game, admin } 换成别的代码文件夹（拿旧版来配新版）。rich：看画面用，多编一个孩子、监控历史、备份、出过的事，机器忙不忙、回得快不快也是编的（不然拍到的是这台电脑：本机一次只要 1 毫秒，走势末尾会突然掉下去）
export async function startLab(roots = {}, { rich = false, logins = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gga-')); const data = path.join(dir, 'game'); const adm = path.join(dir, 'admin'); const wiki = path.join(dir, 'wiki'); const sock = path.join(dir, 's.sock');
  fs.mkdirSync(data); fs.mkdirSync(path.join(wiki, 'audio'), { recursive: true }); fs.writeFileSync(path.join(data, 'state.json'), JSON.stringify(fakeState())); fs.writeFileSync(path.join(data, 'use.json'), JSON.stringify(fakeUse())); fs.writeFileSync(path.join(data, 'ai-log.json'), JSON.stringify(fakeAi())); fs.writeFileSync(path.join(data, 'ai-keys.json'), JSON.stringify({ ark: AI_KEY })); const smtp = await fakeSmtp('goodpassgoodpass'); const bill = await fakeBill();
  fs.writeFileSync(path.join(wiki, 'index.html'), '<!doctype html><meta charset="utf-8"><h1>测试 Wiki</h1>'); fs.writeFileSync(path.join(wiki, 'audio/a.mp3'), '0123456789'); fs.writeFileSync(path.join(wiki, '.hide'), 'x');
  let famKey = ''; // 再编两家：一家按月、快到期；一家停用了
  { const F = need('../families.js')({ dataDir: data, homeKey: 'lab-key' }); famKey = F.set({ op: 'add', name: '小林家', months: 1 }).key; F.set({ op: 'add', name: '外婆家', months: 0 }); const l = F.list(); l[1].until = Date.now() + 5 * 864e5; l[1].ai = 5; F.set({ op: 'off', id: l[2].id });
    const s = fakeState(); s.kids = { k1: { nickname: '小林', grade: '三年级' } }; s.events = s.events.filter((e) => e.kid === 'k1').map((e) => ({ ...e, id: `x${e.id}` })); fs.mkdirSync(F.dirOf(l[1].id), { recursive: true }); fs.writeFileSync(path.join(F.dirOf(l[1].id), 'state.json'), JSON.stringify(s)); }
  const pre = path.join(dir, 'pre.cjs'); fs.writeFileSync(pre, rich ? "const os=require('os');const n=os.cpus().length;const w=()=>Math.sin(Date.now()/9000);os.loadavg=()=>[n*(.21+.06*w()),0,0];const all=os.totalmem();os.freemem=()=>all*(.41-.02*w());const fs=require('fs');fs.statfsSync=()=>({bsize:4096,blocks:1e7,bavail:2836000});if(process.env.DATA_DIR){const P=require('http').ServerResponse.prototype;const end=P.end;P.end=function(...a){if(this.__late||!String(this.req?.url).startsWith('/api/'))return end.apply(this,a);this.__late=1;setTimeout(()=>end.apply(this,a),22+Math.random()*34);return this;};}" : '');
  if (rich) {
    const now = Date.now(); fs.mkdirSync(adm); for (const [f, o] of Object.entries(fakeHist(now))) fs.writeFileSync(path.join(adm, f), JSON.stringify(o));
    const s = fakeState(); s.kids.k3 = { nickname: '小禾', grade: '六年级', avatar: 'no_such_plant' }; s.events.push(...s.events.filter((e) => e.kid === 'k1' && e.type !== 'mk' && e.day !== new Date(Date.now() + 288e5).toISOString().slice(0, 10)).filter((e, i) => i % 3).map((e) => ({ ...e, id: `z${e.id}`, kid: 'k3' }))); fs.writeFileSync(path.join(data, 'state.json'), JSON.stringify(s));
    const bk = path.join(data, 'backups'); fs.mkdirSync(bk, { recursive: true }); for (let d = 13; d >= 0; d--) { const t = new Date(now - d * 864e5); const f = path.join(bk, `${new Date(t.getTime() + 288e5).toISOString().slice(0, 10)}.json`); fs.writeFileSync(f, JSON.stringify(s)); fs.utimesSync(f, t, t); }
    const up = {}; for (let d = 33; d >= 0; d--) up[new Date(now - d * 864e5 + 288e5).toISOString().slice(0, 10)] = [d === 9 ? 1428 : 1440, 1440];
    fs.writeFileSync(path.join(adm, 'watch.json'), JSON.stringify({ up, certs: { 'example.com': 62 }, log: [{ ts: now - 9 * 864e5, text: '游戏服务器没有回应', k: 'down', v: {} }, { ts: now - 9 * 864e5 + 72e4, text: '好了：游戏服务器没有回应', k: 'down', v: {}, good: true }], hand: [{ ts: now - 20 * 36e5, id: 'x', err: 'Cannot read properties of null (reading …)', note: '已经改好，等下次发布' }], told: now - 864e5 * 3 }));
  }
  if (logins) { fs.mkdirSync(path.join(adm, 'logins'), { recursive: true }); for (const [f, o] of Object.entries(fakeLogins(Date.now(), fs.readdirSync(path.join(data, 'families'))[0]))) fs.writeFileSync(path.join(adm, f), JSON.stringify(o)); }
  if (rich) { const due = (d) => new Date(Date.now() + d * 864e5 + 288e5).toISOString().slice(0, 10); fs.writeFileSync(path.join(data, 'ai.json'), JSON.stringify({ off: {}, uses: {}, prices: {}, more: [], budget: {}, bills: {}, tried: {}, fixed: [{ name: '云主机', yuan: 600, per: 'year', due: due(59) }, { name: '网址续费', yuan: 78, per: 'year', due: due(212) }] })); const ids = fs.readdirSync(path.join(data, 'families')); for (const id of ids) { const b = path.join(data, 'families', id, 'backups'); fs.mkdirSync(b, { recursive: true }); fs.writeFileSync(path.join(b, `${due(0)}.json`), '{}'); } }
  const [gp, ap] = [await freePort(), await freePort()]; const procs = {}; const url = `http://127.0.0.1:${ap}`;
  const run = (file, env, cwd = ROOT) => { const c = spawn(process.execPath, ['-r', pre, file], { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); c.out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (x) => { c.out += x; }); return c; };
  const gameEnv = { PORT: String(gp), HOST: '127.0.0.1', DATA_DIR: data, FAMILY_KEY: 'lab-key', ARK_KEY: '', AI_TEST_BASE: 'http://127.0.0.1:9', ADMIN_SOCK: sock }; const adminEnv = { PORT: String(ap), HOST: '127.0.0.1', ADMIN_DATA: adm, GAME_SOCK: sock, WIKI_DIR: wiki, ADMIN_URL: url, SMTP_TEST_PORT: String(smtp.port), WATCH_MS: rich ? '4000' : '300', BILL_TEST_BASE: bill.url, GAME_URL: `http://127.0.0.1:${gp}` };
  const startGame = async () => { procs.game = run('server.js', gameEnv, roots.game); await up(`http://127.0.0.1:${gp}/api/ping`); };
  const startAdmin = async () => { procs.admin = run('admin/server.js', adminEnv, roots.admin); await up(`${url}/api/me`); };
  await startGame(); await startAdmin();
  return { dir, famKey, adm, url, bill, game: `http://127.0.0.1:${gp}`, sock, data, smtp, procs, startGame, startAdmin, stopAdmin: () => procs.admin.kill('SIGKILL'),
    bind: () => spawnSync(process.execPath, ['admin/server.js', '--bind'], { cwd: ROOT, env: { ...process.env, ...adminEnv } }).stdout.toString().trim(),
    async stop() { smtp.stop(); bill.stop(); await Promise.all(Object.values(procs).map((c) => quit(c, { sig: 'SIGKILL' }))); await drop(dir); } };
}
