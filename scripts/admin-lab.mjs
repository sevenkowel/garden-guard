// 管理后台自测共用的（2026-12-29）：起一套临时的游戏服务器 + 后台，数据全是编的，用完删掉。test-admin.mjs（规则）和 admin-shots.mjs（画面）用
import { spawn, spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { freePort, up } from './open-chrome.mjs';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const need = createRequire(import.meta.url); const { totp } = need('../admin/auth.js');
export const PW = 'garden-test-2026'; export const SECRET_WORDS = '这是孩子写的悄悄话';
export const code = (secret, plus = 0) => totp(secret, Math.floor(Date.now() / 30000) + plus);

export function fakeState(today = new Date()) {
  const p = (n) => String(n).padStart(2, '0'); const events = []; let id = 0;
  const kids = { k1: { nickname: '小豆', grade: '四年级' }, k2: { nickname: '小苗', grade: '二年级' } };
  const modes = ['dig', 'battle', 'mini', 'raid', 'adventure', 'chess', 'evo'];
  for (let back = 29; back >= 0; back--) for (const [n, kid] of Object.keys(kids).entries()) {
    const d = new Date(today); d.setDate(d.getDate() - back); d.setHours(0, 5 + n, 0, 0); if ((back * 7 + n * 3) % 6 === 5) continue; // 有几天没玩
    const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; const add = (e) => { events.push({ id: `e${++id}`, ts: d.getTime() + id, day, kid, ...e }); return `e${id}`; };
    modes.forEach((mode, i) => { if ((back + i + n) % 3 === 0) add({ type: 'play', mode, sec: 300 + ((back * 131 + i * 97) % 900), label: '玩了' }); });
    for (const [i, subj] of ['数学', '英语', '语文'].entries()) if ((back + i) % 2 === 0) add({ type: 'lesson', label: `课堂·${subj}：单元`, correct: 3 + ((back + i) % 3), total: 5 });
    add({ type: 'task', key: 'read', label: '阅读' }); add({ type: 'battle', wave: 5 }); add({ type: 'whisper', note: SECRET_WORDS }); add({ type: 'zombie', note: SECRET_WORDS, sun: 0 });
  }
  return { version: 1, profile: null, kids, settings: { pin: '1234' }, events };
}
export async function startLab() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gga-')); const data = path.join(dir, 'game'); const adm = path.join(dir, 'admin'); const wiki = path.join(dir, 'wiki'); const sock = path.join(dir, 's.sock');
  fs.mkdirSync(data); fs.mkdirSync(path.join(wiki, 'audio'), { recursive: true }); fs.writeFileSync(path.join(data, 'state.json'), JSON.stringify(fakeState()));
  fs.writeFileSync(path.join(wiki, 'index.html'), '<!doctype html><meta charset="utf-8"><h1>测试 Wiki</h1>'); fs.writeFileSync(path.join(wiki, 'audio/a.mp3'), '0123456789'); fs.writeFileSync(path.join(wiki, '.hide'), 'x');
  const [gp, ap] = [await freePort(), await freePort()]; const procs = {}; const url = `http://127.0.0.1:${ap}`;
  const run = (file, env) => { const c = spawn(process.execPath, [file], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); c.out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (x) => { c.out += x; }); return c; };
  const gameEnv = { PORT: String(gp), HOST: '127.0.0.1', DATA_DIR: data, FAMILY_KEY: 'lab-key', ARK_KEY: '', ADMIN_SOCK: sock }; const adminEnv = { PORT: String(ap), HOST: '127.0.0.1', ADMIN_DATA: adm, GAME_SOCK: sock, WIKI_DIR: wiki, ADMIN_URL: url };
  const startGame = async () => { procs.game = run('server.js', gameEnv); await up(`http://127.0.0.1:${gp}/api/ping`); };
  await startGame(); procs.admin = run('admin/server.js', adminEnv); await up(`${url}/api/me`);
  return { dir, adm, url, game: `http://127.0.0.1:${gp}`, sock, procs, startGame,
    bind: () => spawnSync(process.execPath, ['admin/server.js', '--bind'], { cwd: ROOT, env: { ...process.env, ...adminEnv } }).stdout.toString().trim(),
    stop() { for (const c of Object.values(procs)) c.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); } };
}
