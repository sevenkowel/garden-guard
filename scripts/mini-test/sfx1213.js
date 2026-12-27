// 12-13 新音效（audio/sa/）：小程序里预加载、每个音效放一遍，再直接下一个文件看大小
const { open } = require('./lib');
(async () => {
  const t = await open('sfx1213');
  await t.wait(2500);
  const r = await t.call(new Function(`return (async () => {
    const S = require('web/sound.js'); const { window } = require('dom/globals.js'); const errs = [];
    S.preload(); await new Promise((ok) => setTimeout(ok, 5000));
    for (const k of ['shoot', 'pop', 'sun', 'coin', 'plant', 'chomp', 'zombieDown', 'boom', 'freeze', 'fire', 'thunder', 'heal', 'roar', 'win', 'lose']) { try { S.sfx[k](); } catch (e) { errs.push(k + ' ' + e.message); } await new Promise((ok) => setTimeout(ok, 120)); }
    for (const el of ['fire', 'ice', 'electric', 'earth']) { try { S.sfx.skill(el); } catch (e) { errs.push('skill ' + el + ' ' + e.message); } }
    const sizes = {};
    for (const n of ['shoot', 'fire', 'bossroar']) { try { const res = await window.fetch(window.location.origin + '/audio/sa/' + n + '.mp3'); sizes[n] = res.ok === false ? 'HTTP 失败' : (await res.arrayBuffer()).byteLength; } catch (e) { sizes[n] = 'ERR ' + e.message; } }
    return JSON.stringify({ errs, sizes, origin: window.location.origin });
  })()`));
  console.log(r);
  await t.mp.close();
})().catch((e) => { console.log('出错', String(e).slice(0, 200)); process.exit(1); });
