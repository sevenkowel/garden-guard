// 小程序的加载页（12-27）：node scripts/mini-test/bg-load.mjs（约 25 秒）。故意把下图放慢，看加载页收掉那一刻第一屏的图是不是都已经在手机上了
//   网页版每个入口都量的是 node scripts/check-ui.mjs --load；这里只看小程序自己的那一半：图先下到手机、不下两遍、画布不盖住加载页、下不来也放人进去
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
let lag = 250; let dead = null; const times = new Map(); // lag：每张图慢多少毫秒；dead：这些图永远下不来
const m = await boot({ storage: testState(), wxMore: (wx) => { const real = wx.downloadFile; return { downloadFile(o) { const u = o.url.split('?')[0]; times.set(u, (times.get(u) || 0) + 1); if (dead?.test(u)) return { abort() {} }; setTimeout(() => real(o), lag); return { abort() {} }; } }; } });
try {
  const L = m.load('web/loading.js'); const P = m.load('platform.js'); const H = m.load('play/lib/house.js'); const until = async (f, ms = 20000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await sleep(12); return Date.now() - t; };
  // 页面上（不算加载页自己的、平时藏着的「回顶」）图现在用的是哪儿的：手机上的、网上的、还空着的
  const pics = () => { const net = []; const walk = (n, skip) => { if (!n) return; const s = skip || /(^| )ld( |$)/.test(n.c || ''); if (n.n === 'im' && !s && (!n.src || (/^https?:/.test(n.src) && n.src.includes('/sprites/'))) && !/ui_top\./.test(n.src || '')) net.push(n.src || '空'); (Array.isArray(n.k) ? n.k : []).forEach((k) => walk(k, s)); }; walk(m.page.prev, false); return net; };
  const up = () => m.$('.ld:not(.ld-out)'); const last = () => [...m.$$('.modal-bg')].pop();
  await sleep(300); await until(() => !L.covered()); for (let i = 0; i < 8 && last(); i++) { await m.tap(last().querySelector('[data-a="ok"], .m-x, button')); await sleep(420); }
  const go = async (name, open, { first = 60 } = {}) => {
    let seen = false; const p = Promise.resolve(open()); const t = Date.now();
    await until(() => { if (up()) seen = true; return seen && !L.covered(); }, 14000); const ms = Date.now() - t; const busy = P.grabbing(); await sleep(60); const net = pics().slice(0, first); const x = await p;
    return { name, x, seen, ms, busy, net };
  };
  const good = (r) => ok(r.seen && !r.busy && !r.net.length, `${r.name}：加载页 ${r.ms} 毫秒后收掉，图都在手机上了${r.busy ? `；还有 ${r.busy} 张在下` : ''}${r.net.length ? `；还缺 ${r.net.length} 张：${r.net.slice(0, 5).map((u) => u.split('/sprites/').pop()).join(' ')}` : ''}${r.seen ? '' : '；没出现加载页'}`);
  good(await go('商店大厅', () => m.tap('#tabbar [data-tab="shop"]')));
  good(await go('游戏大厅', () => m.tap('#tabbar [data-tab="sport"]')));
  good(await go('小游戏屋', () => { H.openFor('tank'); L.coverTill('play'); }));
  { // 画布游戏：加载页盖着时，手机上那层画布是空的（有的手机画布盖在所有东西上面）
    const p = go('花盆守卫队', () => H.start('tank', 1, {}, () => {})); let dirty = false; let looked = 0; const t = Date.now();
    while (Date.now() - t < 14000) { await sleep(30); const cv = m.$('canvas.da-cv'); if (cv && !L.covered()) break; if (cv && P.cover.up) { const c = [...m.page.canvases.values()].find((e) => e.el === cv); if (c && c.last >= 0) dirty = true; if (c) looked++; } }
    const r = await p; good(r); ok(!dirty && looked > 3, `花盆守卫队：加载页盖着的时候，画布没有盖上来（看了 ${looked} 次）`); r.x?.st?.stop?.(); r.x?.quit?.();
  }
  const twice = [...times].filter(([, n]) => n > 1); ok(times.size > 40 && !twice.length, `一共下了 ${times.size} 张图，没有一张下两遍${twice.length ? `：${twice.slice(0, 4).map(([u, n]) => `${u.split('/sprites/').pop()} ${n} 遍`).join('、')}` : ''}`);
  { // 没下到、再试一次、先不去：外面还盖着一张时也不乱；打开时才断的一样能重试；收完不留尾巴
    const no = (x) => Promise.reject(new Error(`自测：没下到${x || ''}`)); const btn = (k) => m.$(`.ld:not(.ld-out) [data-ld="${k}"]`); let n = 0; let opened = 0;
    const out = L.startLoad('battle'); let quit = false; const inner = L.withLoad('battle', no, { quiet: true }).catch((e) => { quit = !!e.quit; }); await until(() => btn(0), 3000); await m.tap(btn(0)); await inner; ok(quit && L.covered(), '里面那张点「先不去了」，外面那张还在'); out.done(); await until(() => !L.covered(), 9000); await until(() => !m.$('.ld'), 2000);
    const got = L.withLoad('evo', async () => ++n, { open: (x) => { if (x < 2) return no('（打开时）'); opened++; return '开了'; } }); await until(() => btn(1), 3000); await m.tap(btn(1)); ok((await got) === '开了' && opened === 1, '打开时才断的，也能再试一次'); await until(() => !L.covered(), 9000); await until(() => !m.$('.ld'), 2000);
    ok(!m.$('.ld') && !P.cover.on && !P.cover.up, '重试完，加载页收干净了'); m.errors.splice(0, m.errors.length, ...m.errors.filter((e) => !/自测：没下到/.test(e)));
  }
  // 网断在半路：最多等 8 秒就放人进去；页面上的图退回网络地址，让微信自己接着下
  dead = /\/sprites\/(play|raid|hero)\//; const r = await go('推箱子（网断了）', () => H.start('box', 1, {}, () => {})); ok(r.seen && r.ms > 6000 && r.ms < 11000, `图一直下不来：${r.ms} 毫秒后放进游戏`);
  ok(!P.cover.on && !P.cover.up && !P.cover.left(), '收掉以后不留尾巴'); ok(!pics().includes('空'), '没有空着的图，都退回网络地址了');
} catch (e) { ok(false, `跑到一半停了：${e.stack}`); }
m.report(ok); process.exit(bad ? 1 : 0);
