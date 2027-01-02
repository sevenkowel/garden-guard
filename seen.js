// 哪台设备什么时候来过（2027-01-02，TAI-130）：只在内存里，后台每分钟来取一次（admin-data.js 的 /seen/take → admin/logins.js），取走、确认收到就扔
// 默认关着，后台说开才开；关着时一样都不留。后台十分钟没来问（停了、换回旧版了）也自己关掉、全扔。绝不写硬盘：这边的数据文件夹会进备份，IP 进了备份就删不掉
const crypto = require('crypto');

const GAP = 30 * 60_000; const MAX = 500; const LEASE = 10 * 60_000;
const word = (v, re) => (typeof v === 'string' && re.test(v) ? v : '');
// 老版本不报系统：从浏览器自报的那一串里只认出是哪一类，原文不留
const sysOf = (ua) => (/android/i.test(ua) ? '安卓' : /iphone|ipad|ios/i.test(ua) ? '苹果' : /windows|macintosh|linux|cros/i.test(ua) ? '电脑' : '');

module.exports = function makeSeen(clock = Date.now) {
  const boot = crypto.randomBytes(6).toString('hex'); let on = false; let asked = 0; let no = 0; let list = [];
  const live = () => { if (on && Math.abs(clock() - asked) > LEASE) { on = false; list = []; } return on; };
  return {
    on: live,
    /** 来了一次：b 是它传来的那一包（只看 see / dv / os / v），kids 是这次传过记录的孩子编号 */
    hit({ fam, ip, ua = '', b, kids = [] }) {
      if (!live() || b?.see === 0) return; // see: 0 是新版本、还不知道要记：这次先不算，它马上会带着编号再来
      const now = clock(); const dv = word(b?.dv, /^[a-z0-9]{16,32}$/); const os = word(b?.os, /^[\w\u4e00-\u9fa5. ]{1,20}$/) || sysOf(String(ua)); const v = word(b?.v, /^[\w.]{1,12}$/); ip = String(ip || '').slice(0, 45);
      const k = dv ? `${fam}|${dv}` : `${fam}|${os}|${ip}`; let r = list.findLast((x) => x.k === k);
      if (!r || now - r.to > GAP || now < r.to - GAP) { r = { k, fam, dv, os, v, ip: [], kids: [], from: now, to: now }; list.push(r); if (list.length > MAX) list.shift(); }
      r.no = ++no; r.to = Math.max(r.to, now); if (os) r.os = os; if (v) r.v = v; if (ip && !r.ip.includes(ip) && r.ip.length < 8) r.ip.push(ip);
      for (const kid of kids) if (word(kid, /^\w{1,24}$/) && !r.kids.includes(kid) && r.kids.length < 12) r.kids.push(kid);
    },
    /** 后台来取：want 开没开；boot、no 是它已经存好的最后一号，那一号以前的可以扔了。取到一半断掉，下次再给一遍 */
    take(q) {
      on = q?.on === true; asked = clock(); if (!on) { list = []; return { on, boot, no, list: [] }; }
      if (q.boot === boot && Number.isInteger(q.no)) list = list.filter((x) => x.no > q.no); return { on, boot, no, list: list.map(({ k, ...x }) => { void k; return x; }) };
    },
    /** 删掉某一家还没取走的 */
    forget(fam) { list = list.filter((x) => x.fam !== fam); },
  };
};
