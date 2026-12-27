// 小程序自动化测试的公共部分：打开开发者工具、在迷你 DOM 里跑代码、截图、快进对战
// 用法见 README.md。截图存在 scripts/mini-test/out/<流程名>/（不进仓库）
const path = require('path');
const fs = require('fs');
const automator = require('miniprogram-automator');

const CLI = '/Applications/wechatwebdevtools.app/Contents/MacOS/cli';
const PROJECT = process.env.MINI_PROJECT || path.resolve(__dirname, '../..'); // MINI_PROJECT=pack-mini.mjs 的输出目录：测压缩好的那份
const PORT = Number(process.env.WXPORT) || 9420; // 几个窗口同时测时各用各的端口：WXPORT=9441
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// REUSE=1：接上已经开着的自动化窗口（上次跑完没关，再 launch 会报 Connection closed）；代码改过的话先在开发者工具里重新编译
async function open(name) {
  const OUT = path.join(__dirname, 'out', name);
  fs.mkdirSync(OUT, { recursive: true });
  const mp = process.env.REUSE ? await automator.connect({ wsEndpoint: `ws://127.0.0.1:${PORT}` }) : await automator.launch({ cliPath: CLI, projectPath: PROJECT, timeout: 120000, port: PORT });
  mp.on('exception', (e) => console.log('[异常]', e.message, (e.stack || '').slice(0, 400)));
  mp.on('console', (m) => { if (m.type === 'error' || m.type === 'warn') console.log(`[${m.type}]`, JSON.stringify(m.args).slice(0, 300)); });
  await wait(7000);
  const page = await mp.currentPage();
  const call = async (fn, ...args) => { try { return await mp.evaluate(fn, ...args); } catch (e) { console.log('[evaluate 失败]', e.message); return null; } };
  // 在迷你 DOM 里跑一段网页代码：document / window / $ / btn(文字) 可以直接用
  const run = (code) => call(new Function(`try { const { document, window } = require('dom/globals.js'); const $ = (q) => document.querySelector(q); const btn = (t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().includes(t)); ${code}; return 'ok'; } catch (e) { return 'ERR ' + e.message; }`));
  // 同上，但把表达式的结果（转成 JSON）带回来
  const get = (expr) => call(new Function(`const { document, window } = require('dom/globals.js'); const $ = (q) => document.querySelector(q); return JSON.stringify(${expr});`)).then((s) => (s ? JSON.parse(s) : null));
  const shot = async (n, ms = 1500) => { await wait(ms); const f = path.join(OUT, `${n}.png`); await mp.screenshot({ path: f }); console.log('截图', path.relative(PROJECT, f)); };
  const tapSel = async (sel, txt = null) => {
    for (const e of (await page.$$(sel)).reverse()) {
      if (txt) { let t = ''; try { t = ((await e.text()) || '').trim(); } catch (err) { continue; } if (!t.includes(txt)) continue; }
      await e.tap(); return true;
    }
    return false;
  };
  // 关掉所有弹框（上周回顾、更新说明……）
  const closeModals = () => run(`document.querySelectorAll('.modal-bg').forEach((x) => x.parentNode && x.parentNode.removeChild(x))`);
  // 开场的「知道啦」「跳过」
  for (let i = 0; i < 3; i++) { if (await tapSel('.btn', '知道啦')) await wait(600); if (await tapSel('.btn', '跳过')) await wait(600); }
  await closeModals();
  return { mp, page, OUT, wait, call, run, get, shot, tapSel, closeModals };
}

// 测试模式开一局对战：不检查每日次数（打完会照常结算，所以别打完），window.__battle 可以快进
// 对战里的测试接口只在测试模式里有，所以先把迷你 DOM 的 location.search 设成 ?nosync
async function startBattle(t) {
  return t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js');
    B.runBattle({ deck: B.deckPool(S.derive()).slice(0, 5), st: S.battleStatus(S.derive()) })`);
}

// 快进对战到条件成立（条件是网页代码里的表达式，可以用 st = __battle.state）
// 选卡选第一张、选坑选第一个、「今天的地图」和怪物提示点「知道了」、知识护盾点 ✕
async function advance(t, until, rounds = 10) {
  const code = `const { window, document } = require('dom/globals.js'); const b = window.__battle;
    for (let i = 0; i < 400; i++) { if (!window.__battle) return 'finished'; const st = b.state; if (st.finished) return 'finished';
      if (${until}) return 'ok';
      if (st.placing) { b.slot(0); continue; }
      if (st.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) { b.pick(0); continue; }
      if (st.paused) { const x = document.querySelector('[data-a="introok"]') || document.querySelector('.modal-bg .m-x') || document.querySelector('#bt-overlay [data-a="foeok"]'); if (x) { x.click(); continue; } }
      b.run(500); }
    return 'more';`;
  for (let k = 0; k < rounds; k++) { const r = await t.call(new Function(code)); if (r !== 'more') return r; await t.wait(300); }
  return 'more';
}

module.exports = { open, startBattle, advance, wait };
