// 创作密钥和命令行上传（2026-12-29，方案第 5 步第二次）：家长在电脑上让 AI 帮着做作品，用这把密钥传进来
//   一把密钥只管一个孩子，只能做四件事：看格式说明、检查、上传、看自己传过的几件。看不到打卡、阳光、别的作品、名字
//   传上来的和孩子自己做的一样：先只有孩子看得到，游戏关卡要孩子自己过一次，家长同意了兄弟才能玩
//   只存密钥的指纹（make-key.json），新密钥只在生成那一次给出来
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DAY = 864e5; const DAYS = [7, 30, 0]; const UP_DAY = 40; const CHECK_DAY = 400; // 能选的天数（0 一直能用）；一天最多传几件、查几次
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const newKey = () => `mk-${Array.from({ length: 5 }, () => Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('')).join('-')}`;
const plain = (k) => String(k).toLowerCase().replace(/[\s-]+/g, '');
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const ONE = { card: '一张卡牌', lesson: '一节课', skin: '一件皮肤', level: '一关游戏' };
const ST = { own: '孩子自己看得到，还没请爸妈看', wait: '等爸妈看', ok: '家里人能玩了', no: '爸妈说再改一改' };

// lib：() => { R: mk-rule.js, L: make-log.mjs }
module.exports = function makeCli({ dir, store, digest, today, lib, clock = Date.now }) {
  const FILE = path.join(dir, 'make-key.json'); let D = null;
  const load = () => { if (!D) { try { D = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (!Array.isArray(D.list)) throw new Error('样子不对'); } catch (e) { if (e.code !== 'ENOENT') console.warn('⚠️ make-key.json 读不了，创作密钥要重新开：', e.message); D = { list: [] }; } } return D; };
  const save = () => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(D), { mode: 0o600 }); fs.renameSync(`${FILE}.tmp`, FILE); };
  const live = (x) => !x.until || x.until > clock(); const show = (x) => ({ kid: x.kid, until: x.until, made: x.made, last: x.last || 0, n: x.n || 0, live: live(x) });
  const kidOk = (kid) => typeof kid === 'string' && Object.hasOwn(store.get().kids || {}, kid);
  // 这个孩子能用的伙伴：手机报上来的，只收编号和短名字
  const cleanPlants = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([k, v]) => /^[a-z][a-z0-9_]{0,31}$/i.test(k) && typeof v === 'string').slice(0, 600).map(([k, v]) => [k, v.replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, 12)]));
  const info = (b) => ({ grade: Math.max(1, Math.min(6, Math.round(Number(b.grade)) || 4)), plants: cleanPlants(b.plants) });

  // ---------- 家长中心：开、换、关 ----------
  const HOME = {
    state: () => ({ list: load().list.filter((x) => kidOk(x.kid)).map(show) }),
    new(b) {
      if (!kidOk(b.kid)) return '先同步一次，再来开创作密钥'; const days = Number(b.days); if (!DAYS.includes(days)) return '选一下能用多久'; const i = info(b); if (!Object.keys(i.plants).length) return '还没有能用的伙伴';
      const key = newKey(); const x = { sha: digest(plain(key)), kid: b.kid, made: clock(), until: days ? clock() + days * DAY : 0, last: 0, n: 0, day: '', up: 0, chk: 0, ...i }; load().list = D.list.filter((k) => k.kid !== b.kid); D.list.push(x); save(); return { key, ...show(x) };
    },
    plants(b) { const x = load().list.find((k) => k.kid === b.kid); if (!x) return { list: [] }; const i = info(b); if (Object.keys(i.plants).length && JSON.stringify(i) !== JSON.stringify({ grade: x.grade, plants: x.plants })) { Object.assign(x, i); save(); } return show(x); },
    off(b) { load().list = D.list.filter((k) => k.kid !== b.kid); save(); return { list: D.list.map(show) }; },
  };

  // ---------- 命令行 ----------
  const count = (x, k, top) => { if (x.day !== today()) Object.assign(x, { day: today(), up: 0, chk: 0 }); if (x[k] >= top) return false; x[k]++; return true; };
  const no = (st, error, more = {}) => [st, { ok: false, error, ...more }];
  function look(x, b) { // 查一件作品，合格的返回收拾好的内容
    const { R, L } = lib(); b.k ||= R.kindOf(b.w); if (!L.MK_KINDS.includes(b.k)) return { bad: ['看不出是哪一种作品，先看一遍格式说明'] }; return R.check(b.k, b.w, { plants: x.plants });
  }
  const mine = (x) => lib().L.makes(store.get().events || []).mine(x.kid).filter((m) => m.via === 'cli');
  const CLI = {
    rules(x, q) { const { R, L } = lib(); if (!L.MK_KINDS.includes(q.k)) return no(400, 'k 要写 card、lesson、skin、level 里的一个'); const old = q.id ? mine(x).find((m) => m.id === q.id && m.k === q.k) : null; if (q.id && !old) return no(404, '没有这件，或者孩子后来自己改过了'); return [200, { ok: true, text: R.prompt(q.k, q.idea || '', { plants: x.plants, grade: x.grade, game: q.game, old: old?.w }) }]; },
    list: (x) => [200, { ok: true, until: x.until, grade: x.grade, list: mine(x).map((m) => ({ id: m.id, k: m.k, name: lib().R.nameOf(m), st: ST[m.st] })) }],
    check(x, b) { if (!count(x, 'chk', CHECK_DAY)) return no(429, '今天查得太多了，明天再来'); const r = look(x, b); return r.bad ? no(422, '还有几处不对', { bad: r.bad }) : [200, { ok: true, k: b.k, w: r.w }]; },
    async up(x, b) {
      const { L } = lib(); const r = look(x, b); if (r.bad) return no(422, '还有几处不对', { bad: r.bad }); const cur = store.get(); if (!cur.epoch) return no(409, '先在手机或平板上打开一次小园丁，再传');
      const all = L.makes(cur.events); let old = null;
      if (b.id) { old = all.get(b.id); if (!old || old.kid !== x.kid || old.k !== b.k) return no(404, '没有这件作品'); if (old.via !== 'cli') return no(409, '孩子后来自己改过这一件，不能盖掉。去掉编号，传成新的一件'); if (JSON.stringify(old.w) === JSON.stringify(r.w)) return [200, { ok: true, id: old.id, same: true }]; }
      else { if (all.mine(x.kid, b.k).length >= L.MK_MAX) return no(409, `这个孩子的${{ card: '卡牌', lesson: '课', skin: '皮肤', level: '关卡' }[b.k]}满 ${L.MK_MAX} 件了，让孩子先删掉几件`); if (all.mine(x.kid, b.k).some((m) => JSON.stringify(m.w) === JSON.stringify(r.w))) return no(409, '一模一样的已经有一件了'); }
      if (!count(x, 'up', UP_DAY)) return no(429, `一天最多传 ${UP_DAY} 件，明天再来`);
      const id = old?.id || `mk${clock().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
      const done = store.append({ device: 'cli', kid: x.kid, type: 'mk', key: id, op: 'save', k: b.k, w: r.w, via: 'cli', label: `在电脑上做了${ONE[b.k]}` }); x.last = clock(); x.n = (x.n || 0) + 1; save(); await done; return [200, { ok: true, k: b.k, id, again: !!old }];
    },
  };

  return {
    byKey(k) { const h = digest(plain(k)); let hit = null; for (const x of load().list) if (same(x.sha, h)) hit = x; return hit && kidOk(hit.kid) ? hit : null; },
    live, home(name, b) { const f = Object.hasOwn(HOME, name) && HOME[name]; if (!f) return [404, { ok: false }]; const r = f(b && typeof b === 'object' ? b : {}); return typeof r === 'string' ? no(400, r) : [200, { ok: true, ...r }]; },
    async cli(x, method, name, { q, json }) { const f = Object.hasOwn(CLI, name) && CLI[name]; if (!f || (name === 'check' || name === 'up') !== (method === 'POST')) return [404, { ok: false, error: '没有这个功能' }]; if (method !== 'POST') return f(x, q); const b = await json(); return f(x, b && typeof b === 'object' ? b : {}); },
  };
};
