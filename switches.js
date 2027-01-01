// 总开关（2027-01-01，TAI-111）：哪个大游戏先收起来。后台「监控」页改，跟着每次同步送到所有设备（public/js/store.js 的 gameOn）
// 没有文件 = 全开着。这里只管摆不摆出来，孩子的存档一个字不动。加一个能收的游戏：NAMES 加一行，页面上用 gameOn 拦一下
const fs = require('fs');
const path = require('path');
const NAMES = { dun: '雾海传说' };

module.exports = function makeSwitches({ dataDir, clock = Date.now }) {
  const FILE = path.join(dataDir, 'switches.json'); let D = {};
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (o && typeof o === 'object') D = o; } catch (e) { if (e.code !== 'ENOENT') console.error('⚠️ switches.json 读不了，先当全开着：', e.message); }
  const isOff = (k) => D[k]?.off === true;
  return {
    off: () => Object.keys(NAMES).filter(isOff),
    view: () => Object.entries(NAMES).map(([k, name]) => ({ k, name, on: !isOff(k), at: Number(D[k]?.at) || 0 })),
    // 存到硬盘上了才算数；成了回名字，不认识的回空
    set({ k, on } = {}) {
      if (!Object.hasOwn(NAMES, k) || typeof on !== 'boolean') return ''; const next = { ...D, [k]: { off: !on, at: clock() } };
      fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(next), { mode: 0o600 }); fs.renameSync(`${FILE}.tmp`, FILE); D = next; return NAMES[k];
    },
  };
};
