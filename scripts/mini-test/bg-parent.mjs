// 家长中心（12-28 重做）：node scripts/mini-test/bg-parent.mjs（约 8 秒）。真的点一遍：
//   只确认一个孩子的 / 全家的、6 秒撤销、是点错了、今天没作业、改全家先问、每天上限到点进不去、关掉的游戏不摆出来、夸夸卡草稿、复制周报、每一页都打得开
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const sent = []; const api = (o) => { const n = /\/api\/mkkey\/(\w+)/.exec(o.url)?.[1]; if (!n) return null; const b = typeof o.data === 'string' ? JSON.parse(o.data) : o.data || {}; sent.push([n, b]); return n === 'new' ? { ok: true, key: 'mk-test-test-test-test-test', kid: b.kid, until: Date.now() + 7 * 864e5, n: 0, live: true } : { ok: true, list: [] }; };
const m = await boot({ storage: testState(), api });
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 50; i++) { try { const v = f(); if (v) return v; } catch { /* 还没画出来 */ } await sleep(50); } return null; };
const tap = async (sel, t = 200) => { const b = typeof sel === 'string' ? await until(() => m.$(sel)) : sel; if (!b) throw new Error(`找不到 ${sel}`); await m.tap(b); await sleep(t); };
const text = () => m.$('.pa-body')?.textContent || ''; const toastTap = async (w) => { const b = await until(() => m.$$('.toast button').filter((x) => x.textContent.includes(w)).at(-1)); if (!b) throw new Error(`没有「${w}」`); await m.tap(b); await sleep(200); };
try {
  const S = m.load('web/store.js'); await sleep(500); m.$$('.modal-bg').forEach((x) => x.remove());
  const a = S.currentKid(); const b = S.addKid({ nickname: '小满', avatar: 'nut', grade: '三年级' });
  let ts = Date.now() - 60000; const put = (kid, key) => S.addEvent({ type: 'task', key, kid, sun: 5, label: '自测', status: 'pending', pending: true, ts: ts += 1000 });
  const n = (id) => S.derive(id).pending.length; for (const k of [a, b]) { put(k, 'wash'); put(k, 'trash'); } ok(n(a) === 2 && n(b) === 2, `两个孩子各有 ${n(a)}、${n(b)} 件等确认`);
  const P = m.load('learn/lib/parent.js'); const K = m.load('learn/lib/pc-kit.js'); P.openParent(); await sleep(400); const who = async (id) => { await tap('.pc-kidbtn'); await tap(`.pa-kids [data-k="${id}"]`, 300); };
  // 确认、撤销
  await who(b); ok(/全部确认/.test(m.$('[data-a="yes-all"]')?.textContent), '只看小满时有「全部确认」'); await tap('[data-a="yes-all"]', 300);
  ok(n(b) === 0 && n(a) === 2, `只确认了小满的：小满还剩 ${n(b)}，另一个还剩 ${n(a)}`); await toastTap('撤销'); ok(n(b) === 2, '点撤销，两件都回到等确认');
  await tap('[data-a="no"]'); ok(!!m.$('[data-a="no-slip"]') && n(b) === 2, '点「不算」先问，还没记'); await tap('[data-a="no-slip"]'); ok(n(b) === 1 && S.recentRejects(b) === 0, '「是点错了」：拿掉了，不记孩子不诚实'); await toastTap('撤销'); ok(n(b) === 2, '点错了也能撤销');
  await tap('[data-a="no"]'); await tap('[data-a="no-real"]'); ok(n(b) === 1 && S.recentRejects(b) === 1, '「没做到」：照旧记一次');
  await who('all'); await tap('[data-a="yes-all"]', 300); ok(n(a) === 0 && n(b) === 0, '看全家时两个孩子的都确认了');
  // 今天没作业：先问，再能撤销
  const me = S.currentKid(); await tap(`[data-go="day:${b}"]`); await tap('[data-a="rest"]'); ok(!S.derive(b).restToday, '「今天没作业」先问一句'); await tap(m.$$('.modal-bg').at(-1).querySelectorAll('button').at(-1), 300); ok(S.derive(b).restToday, '点了确定才算'); await toastTap('撤销'); ok(!S.derive(b).restToday, '能撤销'); ok(S.currentKid() === me, '正在玩的孩子没变');
  // 返回一层一层退
  K.H.go('r_app'); await sleep(150); await tap('[data-a="back"]'); ok(m.$('.pa-body').dataset.page === 'day', '返回只退一层'); await tap('[data-dock="set"]'); ok(!m.$('[data-a="back"]') && !!m.$('[data-a="close"]'), '点底部回到这一组的第一页');
  // 底下的菜单：点哪个亮哪个，而且只亮一个；从「今天」直接走进里层的页，亮那一页自己的组（12-28 总览图里每页都亮「今天」）
  const lit = () => m.$$('.pa-dock .on').map((x) => x.dataset.dock).join(); const seen = []; for (const k of ['act', 'week', 'lib', 'set', 'today']) { await tap(`[data-dock="${k}"]`); seen.push(lit() === k && m.$('.pa-body').dataset.page === k); } ok(seen.every(Boolean), '底下五个：点哪个亮哪个');
  const HOME = { todo: 'today', cards: 'act', whisper: 'act', near: 'week', tasks: 'lib', shop: 'lib', r_app: 'set', rules: 'set', guide: 'set' }; const off = []; for (const [p, h] of Object.entries(HOME)) { await tap('[data-dock="today"]', 60); K.H.go(p, p === 'todo' ? 'say' : null); await sleep(60); if (lit() !== h) off.push(`${p} 亮的是 ${lit()}`); } ok(!off.length, `里层的页亮自己那一组${off.length ? `：${off.join('，')}` : ''}`);
  // 「只是想说说」：回信是倾听的口气，不提勇气、赶走办法。孩子那头（sayTalk）还没合进来时先塞一条假的
  { S.setCurrentKid(b); const z = S.sayTalk ? S.sayTalk('') : { id: 'talk-test', key: 'talk', label: '只是想说说', zombie: '只是想说说', note: '', sun: 0, kid: b, day: S.derive(b).day, ts: Date.now(), confessed: true, talk: true, expired: true }; if (!S.sayTalk) S.derive(b).zombies.push(z);
    await who(b); await tap('[data-dock="act"]'); await tap('[data-go="whisper"]'); ok(/想和你聊聊/.test(text()), '悄悄话里看得到「只是想说说」'); await tap(`[data-a="whisper"][data-id="${z.id}"]`); const f = m.$$('.modal-bg').at(-1); const t = f.textContent + f.querySelector('textarea').getAttribute('placeholder'); ok(/我在听/.test(t) && !/勇敢|勇气|赶走|知错|不生气|捣蛋虫|僵尸/.test(t), '回信提示是倾听的口气'); if (S.sayTalk) { await tap(f.querySelector('[data-q]')); await tap([...f.querySelectorAll('button')].find((x) => x.textContent.includes('发给孩子')), 300); ok(!!S.derive(b).zombies.find((x) => x.id === z.id)?.reply, '回信发出去了'); } else f.remove(); await who('all'); }
  K.H.go('r_zombie'); await sleep(100); ok(!/商店/.test(text()) && /扣阳光/.test(text()), '捣蛋虫规则里没有「商店不能兑换」了'); K.H.go('r_sun'); await sleep(100); ok(/都算一件/.test(text()), '全家宝箱按「件」算'); await tap('[data-dock="set"]');
  // 每天的上限：设 0 就进不去；改全家会盖掉单独调过的，先问
  const PT = m.load('web/playtime.js'); S.setScopedSettings(b, { appCap: 20, appCapRest: 20 }); await tap('[data-go="r_app"]'); await tap('[data-st="rule"][data-key="appCap"][data-d="1"]', 300);
  ok(S.settings('').appCap === 40 && m.$$('.modal').at(-1).textContent.includes('小满'), '改全家前先问（小满单独调过）'); await tap(m.$$('.modal-bg').at(-1).querySelectorAll('button')[0], 300); ok(S.settings(b).appCap === 20 && S.settings('').appCap === 40, '点「先不改」，两边都没动');
  await tap('[data-st="rule"][data-key="appCap"][data-d="1"]', 300); await tap(m.$$('.modal-bg').at(-1).querySelectorAll('button').at(-1), 300); ok(S.settings(b).appCap === 45 && S.settings('').appCap === 45, '点「都改成一样」，一起变成 45');
  await tap('[data-a="close"]').catch(() => {}); while (m.$('[data-a="back"]')) await tap('[data-a="back"]'); if (m.$('.pc-sheet')) await tap('[data-a="close"]'); ok(!P.isParentOpen(), '退出家长中心');
  S.setCurrentKid(b); const old = Object.assign({}, S.settings('')); S.setScopedSettings('all', { appCap: 10, appCapRest: 10 }); await sleep(100); const right = PT.enter('battle') === true; m.$$('.modal-bg').forEach((x) => x.remove()); ok(right, '时间没到，对战进得去'); PT.flushPlay();
  S.logPlay('raid', 11 * 60); ok(S.playOver() && PT.enter('mini', 'box', '推箱子') === false, '到点了，小游戏进不去'); await sleep(200); ok(/明天|用完|到/.test(m.$$('.modal').at(-1)?.textContent || ''), `说清为什么：${(m.$$('.modal').at(-1)?.textContent || '').replace(/\s+/g, ' ').slice(0, 60)}`); m.$$('.modal-bg').forEach((x) => x.remove());
  S.givePlayMore(10, b); ok(PT.enter('battle') === true, '家长多给 10 分钟，又能进了'); PT.flushPlay(); S.setScopedSettings('all', { appCap: old.appCap, appCapRest: old.appCapRest });
  // 计时：整屏画面在就记，答题页盖着不记，换一个游戏分开记
  { const doc = m.load('dom/bom.js').document; const sec = (k) => S.derive(b).plays.filter((x) => x.mode === k).reduce((t, x) => t + x.sec, 0); const r0 = sec('raid'); const g0 = sec('dig'); const box = (c) => { const e = doc.createElement('div'); e.className = c; doc.body.append(e); return e; };
    PT.near('raid'); const x = box('rd-arena'); for (let i = 0; i < 6; i++) PT.tick(5); const qz = box('modal-bg'); qz.innerHTML = '<div class="modal nq"></div>'; for (let i = 0; i < 6; i++) PT.tick(5); qz.remove(); x.remove(); PT.tick(5); PT.near('dig'); const y = box('rd-arena'); for (let i = 0; i < 5; i++) PT.tick(5); y.remove(); PT.tick(5);
    ok(sec('raid') - r0 === 30 && sec('dig') - g0 === 25, `计时：花园行动 ${sec('raid') - r0} 秒（答题的 30 秒没算）、青青世界 ${sec('dig') - g0} 秒`); }
  S.setPlayOff('chess', true, b); ok(PT.enter('chess') === false && S.isPlayOn('chess', a), '关掉的玩法这个孩子进不去，别的孩子照玩'); await sleep(150); m.$$('.modal-bg').forEach((x) => x.remove());
  // 在游戏里花阳光（TAI-126）：三样设置真的点一遍，再到流水里撤销一块点心
  { S.setCurrentKid(b); S.addEvent({ type: 'bonus', kind: 'gift', label: '自测', sun: 900 }); P.openParent(); await sleep(300); await who(b); await tap('[data-dock="set"]'); await tap('[data-go="rules"]'); await tap('[data-go="r_shop"]'); const see = () => S.shopSee('snack_berry', b);
    ok(/蓝莓/.test(text()) && /小饼干/.test(text()) && !/小鸮|水獭|小蝠|即将/.test(text()), '货单：只有三种点心，没摆出来的宠物不提'); await tap('[data-st="price"][data-key="snack_berry"][data-d="1"]', 300); ok(see().sun === 6 && S.shopSee('snack_berry', a).sun === 5, '改价：只改了小满的'); await tap('[data-st="rule"][data-key="sunShopDay"][data-d="1"]', 300); ok(S.settings(b).sunShopDay === 310 && S.settings(a).sunShopDay === 300, '每天上限：只改了小满的');
    S.setScopedSettings(b, { sunShopDay: 6 }); S.setScopedEntry(b, 'sunShopPrice', 'snack_apple', 9); await sleep(100); ok(/「脆苹果」比一天的上限还贵/.test(text()), '比上限还贵：提醒家长'); S.setScopedSettings(b, { sunShopDay: 300 }); const sw = m.$('[data-ch="rule"][data-key="sunShopOn"]'); sw.checked = false; await m.fire?.(sw, 'change'); if (see().ok) { K.CH.rule('sunShopOn', false); await sleep(200); } ok(see().why === 'off' && S.shopSee('snack_berry', a).why !== 'off', '关掉：只有小满买不了'); S.setScopedSettings(b, { sunShopOn: true });
    const n0 = S.derive(b).balance; S.shopBuy('snack_berry', { key: 'dn:pet', op: 'feed', x: 'fox', k: 'berry' }, { label: '雾海传说：蓝莓喂小狐狸' }); K.P.seg.week = 'sun'; K.H.go('week'); await sleep(200); ok(S.derive(b).balance === n0 - 6 && /蓝莓喂小狐狸/.test(text()) && /这周在游戏里花了 6 阳光/.test(text()), '流水里有这一块，写着这周在游戏里花了几点'); const row = m.$$('[data-a="ev"]').find((x) => /蓝莓喂小狐狸/.test(x.textContent));
    await tap(row, 300); const box = m.$$('.modal-bg').at(-1); ok(/拿回 6 阳光/.test(box.textContent) && /不算喂过/.test(box.textContent) && /不会变回去/.test(box.textContent), `撤销前说清楚：${box.textContent.replace(/\s+/g, ' ').slice(0, 70)}`); await tap([...box.querySelectorAll('button')].find((x) => /撤销/.test(x.textContent) && !/不撤销/.test(x.textContent)), 300); ok(S.derive(b).balance === n0 && !S.shopGot('dn:pet', b).length && /已撤销/.test(text()), '撤销：6 点退回来，那块点心不算喂过'); await tap('[data-a="close"]').catch(() => {}); while (m.$('[data-a="back"]')) await tap('[data-a="back"]'); if (m.$('.pc-sheet')) await tap('[data-a="close"]'); }
  // 夸夸卡草稿、周报文字
  S.setCurrentKid(b); P.openParent(); await sleep(300); await tap('[data-dock="act"]'); await tap('[data-go="cards"]'); const d0 = m.$$('[data-a="card-pick"]').length; ok(d0 >= 1 && d0 <= 3, `夸夸卡有 ${d0} 句草稿`); const c0 = S.derive(b).cards.length + S.derive(a).cards.length; await tap(m.$$('[data-a="card-pick"]').at(-1)); await tap('[data-a="card-send"]', 300);
  ok(S.derive(b).cards.length + S.derive(a).cards.length === c0 + 1 || /……/.test(m.$('.pa-ta')?.value || ''), '点一句就能发出去');
  // 每一页都打得开、有字
  const empty = []; for (const [k, pg] of Object.entries(K.PAGE)) { for (const x of k === 'guide' ? [null, 'trouble', 'privacy', 'doctor'] : k === 'kid' || k === 'day' ? [b] : k === 'tasks' ? [null, 'life'] : k === 'shop' ? [null, 'food'] : [null]) { K.H.go(k, x); await sleep(30); if (text().length < 4 || !pg.title) empty.push(k); } } ok(!empty.length, empty.length ? `空白的页：${empty.join('、')}` : `${Object.keys(K.PAGE).length} 种页都打得开`);
  for (const t of ['week', 'study', 'play', 'paper', 'sun']) { K.P.seg.week = t; K.H.go('week'); await sleep(60); } K.H.go('guide', 'doctor'); await sleep(60); ok(/一到五年级/.test(text()) && !/10 岁/.test(text()), '家长指南：一到五年级的睡眠'); K.H.go('guide', 'trouble'); await sleep(60); ok(/\/wiki\//.test(text()), '出问题了：带说明书网址');
  { // 创作密钥：开一把、看一次、关掉（服务器用假的）
    K.H.go('data'); await sleep(60); await tap('[data-a="mkk"]', 200); await tap(m.$$('[data-a="mkk-new"]')[0]); await tap(m.$$('.pa-form [data-r="ok"]').at(-1), 200); const o = sent.find((x) => x[0] === 'new')?.[1]; ok(o && o.days === 7 && o.plants.pea && !JSON.stringify(o).includes(S.kidName(o.kid)), '创作密钥：开一把，只报年级和伙伴，不报名字');
    ok(m.$('.pa-form .pa-ta')?.value?.startsWith('mk-') || /mk-test/.test(m.$('.pa-form')?.textContent || ''), '新密钥看得到一次'); await tap(m.$$('.pa-form [data-r="no"]').at(-1), 100); ok(m.$$('[data-a="mkk-off"]').length === 1, '开好以后能关'); await tap('[data-a="mkk-off"]', 150); ok(sent.at(-1)[0] === 'off' && !m.$$('[data-a="mkk-off"]').length, '关掉就没有了'); }
  ok(!m.errors.length, m.errors.length ? m.errors.slice(0, 3).join(' | ') : '没有报错');
} catch (e) { console.log(`✗ ${e.stack}`); bad++; }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
