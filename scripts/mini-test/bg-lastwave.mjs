// 每日对战真的打到底（2027-01-01）：七张地图、每种打法，10 波一波不少，第 5、第 10 波的大王走出来、被打倒，才算赢
//   node scripts/mini-test/bg-lastwave.mjs one [地图…]    白天、夜里各一局        node scripts/mini-test/bg-lastwave.mjs rule    八种今日规则各一局
//   node scripts/mini-test/bg-lastwave.mjs co [地图…]     兄弟一起（对方慢一步，守完第 10 波要等他）、对方半路走了、对方在最后一波走了
//   不写参数：林间小道白天一局（约 5 秒）。以前的自测只打到第 6 波：第 10 波一开始去下「第 11 波」的怪图，报错，大王没出来就算赢了，没人发现
import { boot, sleep, testState } from './bg-lib.mjs';
const [kind = '', ...only] = process.argv.slice(2); let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() }); m.$$('.modal-bg').forEach((x) => x.remove());
const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const { BATTLE } = m.load('web/data.js'); const { MAP_ORDER, BATTLE_MAPS } = m.load('web/maps.js'); const { runBattle } = m.load('learn/lib/arena.js');
win.__auto = { speed: 1, prefer: ['pea'] }; // 自动选卡、自动种；植物加很多力气、心一直补满，只看波数走没走完、大王打没打倒
const N = BATTLE.waves; const DECK = ['pea', 'star', 'nut', 'corn', 'sunflower']; const err = () => m.errors.find((q) => /^(报错|没接住)|对战这一帧出错/.test(q)); // 假环境会把报错收走：一有就停，不往下打
// 假的兄弟：不连服务器，房间就是手边这个对象（怪的血量倍数、几颗心都照真房间写）。对方总比我慢一步守住，大王他也打，和我打得一样多
const mate = (hard) => {
  const room = { id: 'x', host: 'me', guest: 'bro', status: 'play', hard, hearts: 6, maxHearts: 6, now: 0, boss: {}, log: [], players: { bro: { name: '弟弟', seen: 0, me: { started: true, cleared: 0 } } } };
  const link = { kid: 'me', mate: 'bro', state: room, lastOk: Date.now(), mateLag: 0, get mateInfo() { return room.players.bro; }, pending: () => 0, start() {}, stop() {}, flush: async () => {}, op(o) { if (o.t === 'boss') (room.boss[o.w] ||= { dmg: {} }).dmg = { me: o.dmg, bro: room.players.bro.left ? 0 : o.dmg }; if (o.t === 'bossGone') (room.boss[o.w] ||= { dmg: {} }).gone = 'me'; }, tick() { link.lastOk = Date.now(); link.onState?.(room, []); } };
  return { link, room, co: { link, room, mate: 'bro', mateName: '弟弟', mateAvatar: 'pea' } };
};
// leave = 我打到第几波时对方走了（最后一波要等大王出来了才走）
async function play(name, { map = 'meadow', night = false, rule = 'none', leave = 0, two = false }) {
  win.__autoResult = null; win.__battle = null; win.__battleTest = null; win.__rule = two ? '' : rule; const st = { ...S.battleStatus(S.derive()), night, bonusPicks: 3, map }; const M = two ? mate(st.hard) : null;
  runBattle({ deck: DECK, st, ...(M ? { coop: M.co } : {}), onEnd() {} });
  for (let i = 0; i < 500 && !win.__battleTest?.ultNow && !err(); i++) await sleep(10);
  const b = win.__battle; const T = win.__battleTest; if (!T) { ok(false, `${name}：没打开 ${err()?.slice(0, 500) || ''}`); return; }
  m.mute(m.$('canvas.game'), true); const foes = {}; const boss = {}; let pow = 0; let late = 0; let gate = ''; let gone = false; let nan = 0; const full = T.heal();
  for (let i = 0; i < 20000 && !b.state.finished && !err(); i++) {
    const n = T.plants().length; if (n > pow) { pow = n; T.pow(3); } const s = b.state; const z = s.foes.find((f) => f.boss); const q = boss[s.wave];
    if (s.foes.some((f) => !(f.max > 0) || Number.isNaN(f.hp))) nan++; foes[s.wave] = Math.max(foes[s.wave] || 0, s.foes.length); if (z) boss[s.wave] ||= { end: '' }; else if (q && !q.end) q.end = s.hearts < full || M?.room.boss[s.wave]?.gone ? '跑进家了' : '打倒';
    if (M) { const his = M.room.players.bro; if (leave && s.wave >= leave && (leave < N || z)) { his.left = true; gone = true; } else if (s.cleared > his.me.cleared && ++late > 25) { if (s.cleared === N) gate = s.coop.wait; his.me.cleared = s.cleared; late = 0; } M.link.tick(); }
    T.heal(); b.run(165); await sleep(0);
  }
  const s = b.state; const why = []; const miss = Array.from({ length: N }, (_, i) => i + 1).filter((n) => !foes[n]); for (const q of Object.values(boss)) q.end ||= s.hearts < full ? '跑进家了' : '打倒';
  if (err()) why.push(`报错：${err().slice(0, 400)}`); if (b.frames()[1]) why.push(`${b.frames()[1]} 帧出错`); if (!s.finished || !win.__autoResult?.won) why.push(`停在第 ${s.wave} 波，没赢`); if (miss.length) why.push(`第 ${miss.join('、')} 波一只怪都没出来`);
  for (const n of [5, N]) if (!boss[n]) why.push(`第 ${n} 波的大王没出来`); else if (boss[n].end !== '打倒') why.push(`第 ${n} 波的大王${boss[n].end}`);
  if (nan) why.push('怪的血量不是数'); if (M && s.map !== map) why.push('地图不对'); if (M && !leave && !/最后一波/.test(gate)) why.push('守完第 10 波没有等对方'); if (leave && !(gone && s.coop.solo)) why.push('对方走了，没有变成自己守');
  ok(!why.length, `${name}：${why.length ? why.join('；') : `${N} 波都打完，第 5、第 ${N} 波的大王都打倒了，赢`}`); m.$$('.modal-bg').forEach((x) => x.remove()); await sleep(30);
}
const maps = only.length ? only : MAP_ORDER; const nm = (k) => BATTLE_MAPS[k].name; if (MAP_ORDER.length !== Object.keys(BATTLE_MAPS).length) ok(false, '有地图没排进一周，这里没打到');
if (!kind) await play('林间小道', {});
if (kind === 'one') for (const k of maps) { await play(nm(k), { map: k }); await play(`${nm(k)}，夜里`, { map: k, night: true }); }
if (kind === 'co') for (const k of maps) { await play(`${nm(k)}，兄弟一起`, { map: k, two: true }); await play(`${nm(k)}，对方第 3 波走了`, { map: k, two: true, leave: 3 }); await play(`${nm(k)}，对方最后一波走了`, { map: k, two: true, leave: N }); }
if (kind === 'rule') for (const [i, r] of ['fest', 'tank', 'wind', 'elite', 'sky', 'bounce', 'sun', 'far'].entries()) await play(`今日规则 ${r}（${nm(MAP_ORDER[i % 7])}）`, { rule: r, map: MAP_ORDER[i % 7] });
m.report(ok); process.exit(bad ? 1 : 0);
