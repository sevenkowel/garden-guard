// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document, location, Blob, URL } from '../../dom/globals.js';
// 家长中心 · 设置：孩子、家长密码、数据和备份、家长指南（一个问题一页）；规则在 pc-rules.js
import { GRAD_DAYS, GRAD_WINDOW, HABIT_SUN, GIFT_DAILY } from '../../web/data.js';
import * as S from '../../web/store.js';
import { apiBase, copyText } from '../../web/platform.js';
import { modal, toast, askPin, confirmBox, esc, profileForm, bindAvatarPick, readProfileForm, firstConnect, setParentPin } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { P, PAGE, ACT, CH, H, scopeKid, many, kidAv, nameOf, ta, ic, head, card, note, none, main, link, toggle, ago } from './pc-kit.js';

const PINLESS = () => many() && S.kids().some((k) => !k.pinHash);
export const setBadge = () => (PINLESS() ? '!' : 0);
PAGE.set = { title: '设置', draw() {
  const s = S.settings(scopeKid()); const y = S.getSyncStatus();
  return `<div class="pa-cols"><div>${card(`${link({ pic: ic('timer', 24), t: 'App 里玩多久', v: s.appCapOn ? `${s.appCap} / ${s.appCapRest} 分` : '不限', go: 'r_app' })}${link({ pic: ic('gamepad', 24), t: '玩哪些游戏', go: 'r_plays' })}${link({ pic: ic('gear', 24), t: '全部规则', s: '作业、课堂、零花钱、银行、捣蛋虫', go: 'rules' })}`)}</div>
    <div>${card(`${link({ pic: ic('friends', 24), t: '孩子', s: PINLESS() ? '有孩子还没设密码' : '档案、密码、单独的设置', go: 'kids' })}${link({ pic: ic('lock', 24), t: '家长密码', v: '修改', a: 'pin' })}${link({ pic: ic('cloud', 24), t: '数据和备份', v: y.disabled ? '测试模式' : y.online ? '已同步' : '没连上', go: 'data' })}${link({ pic: ic('book', 24), t: '家长指南', s: '怎么夸、怎么定价、出问题怎么办', go: 'guide' })}`)}</div></div>`;
} };
ACT.pin = () => setParentPin();

// ---------- 孩子 ----------
PAGE.kids = { title: '孩子', draw() {
  return `${card(S.kids().map((k) => { const d = S.derive(k.id); const o = S.kidOverrides(k.id).length; return link({ pic: `<span class="pa-av">${kidAv(k.id, 40)}</span>`, t: esc(k.nickname), s: [k.grade ? esc(k.grade) : '没填年级', `${d.balance} 阳光`, k.pinHash ? '' : '没设密码', o ? `${o} 项单独的设置` : ''].filter(Boolean).join('，'), go: `kid:${k.id}` }); }).join(''))}<button class="btn ghost pa-wide" data-a="kid-add">添加孩子</button>`;
} };
PAGE.kid = { title: (id) => nameOf(id), draw(id) {
  const k = S.kids().find((x) => x.id === id); if (!k) return none('没有这个孩子'); const at = `data-kid="${id}"`; const bound = S.boundKid() === id; const o = S.kidOverrides(id).length;
  return `${card(`${link({ pic: ic('pencil', 24), t: '改档案', s: '昵称、头像、年级、生日', a: 'kid-edit', attrs: at })}${link({ pic: ic('lock', 24), t: k.pinHash ? '改密码' : '设密码', s: '进花园时输入', a: 'kid-pin', attrs: at })}
    <div class="pa-row">${ic('home', 24)}${main('这台设备专用', `打开就直接进${ta(id)}的花园，不用选人`)}${toggle('bind', id, bound, '这台设备专用')}</div>
    ${many() ? `<div class="pa-row">${ic('medal', 24)}${main('参加家庭榜', '关掉后小游戏榜、擂台也不排')}${toggle('rank', id, !S.settings(id).rankOff, '参加家庭榜')}</div>` : ''}`)}
    ${many() ? card(`${link({ pic: ic('gear', 24), t: `${nameOf(id)}的规则`, s: '玩多久、玩哪些、几点阳光', v: o ? `${o} 项单独的` : '跟全家', a: 'kid-rules', attrs: at })}${o ? `<button class="pa-row pa-tap" data-a="kid-same" ${at}>${main('单独的都不要了', '改回和全家一样')}<i class="pa-go">›</i></button>` : ''}`) : ''}`;
} };
CH.bind = (id, on) => { S.setBoundKid(on ? id : ''); if (on) P.prev = id; toast(on ? `这台设备以后直接进${nameOf(id)}的花园` : '这台设备改回共用，打开先选人'); };
ACT['kid-rules'] = (b) => { P.scope = b.dataset.kid; H.go('rules'); };
ACT['kid-same'] = async (b) => { const id = b.dataset.kid; if (await confirmBox({ title: `${S.kidName(id)}的设置都改回和全家一样？`, body: '单独调过的时间、任务、阳光都会改回来', ok: '改回来', cancel: '算了' })) { S.clearOverrides(id); toast('改回来了'); } };
ACT['kid-edit'] = (b) => { const k = S.kids().find((x) => x.id === b.dataset.kid); profile(`${esc(k.nickname)}的档案`, k, (v) => { S.setProfile(v, { kid: k.id }); toast('保存了'); }); };
ACT['kid-pin'] = (b) => kidPin(S.kids().find((x) => x.id === b.dataset.kid));
ACT['kid-add'] = () => profile('添加孩子', {}, async (v) => {
  const id = S.addKid(v); sfx.win(); toast(`${esc(v.nickname)}加入花园啦，送了新手礼包`); await kidPin({ id, nickname: v.nickname });
  for (const k of S.kids().filter((x) => !x.pinHash && x.id !== id)) if (await confirmBox({ title: `${k.nickname}还没有密码`, body: '每人一个密码，不会进错花园', ok: '现在设', cancel: '以后再说' })) await kidPin(k);
});
async function kidPin(k) {
  const a = await askPin({ title: `给${k.nickname}设 4 位密码`, sub: `请孩子自己输入，只有${ta(k.id)}知道`, mode: 'set' }); if (!a) return; const b = await askPin({ title: '再输一次', mode: 'set' }); if (!b) return;
  if (a !== b) { toast('两次输入不一样，再来一次'); return; } S.setKidPin(k.id, a); toast(`${esc(k.nickname)}的密码设好了`);
}
function profile(title, p, ok) {
  const m = modal(`<div class="pa-ft">${title}</div>${profileForm(p, p.id ? S.derive(p.id).unlockedPlants : undefined, { withGender: true })}<div class="pa-two"><button class="btn ghost" data-r="no">取消</button><button class="btn" data-r="ok">保存</button></div>`, { dismissible: false, className: 'pa-form' }); bindAvatarPick(m.el);
  m.el.addEventListener('click', (e) => { const r = e.target.closest('button[data-r]')?.dataset.r; if (r === 'no') m.close(); if (r === 'ok') { const v = readProfileForm(m.el); if (!v.nickname) { toast('写一个昵称吧'); return; } m.close(); ok(v); } });
}

// ---------- 数据和备份 ----------
const stateOf = (y) => (y.disabled ? ['测试模式，不同步', ''] : y.online ? ['已同步', 'ok'] : y.shut ? ['家庭密钥停用或到期', 'bad'] : y.needKey ? ['家庭密钥不对', 'bad'] : y.firstSync ? ['等你选用哪份数据', 'bad'] : ['没连上', 'bad']);
PAGE.data = { title: '数据和备份', draw() {
  const y = S.getSyncStatus(); const [t, c] = stateOf(y); const old = !y.disabled && (y.lastSync ? (Date.now() - y.lastSync) / 864e5 : 99) > 7; const skew = Math.round(Math.abs(y.skew || 0) / 60000);
  return `${card(`<div class="pa-row">${ic('cloud', 24)}${main(`<span class="pa-st ${c}">${t}</span>`, `上次同步：${ago(y.lastSync)}`)}<button class="btn small" data-a="sync">立即同步</button></div>${old ? note('超过 7 天没同步了，先导出一份备份') : ''}${skew > 10 ? note(`这台设备的时间差了 ${skew} 分钟，去系统设置里打开「自动设置时间」`) : ''}`)}
    ${card(`${head('备份')}<div class="pa-two"><button class="btn ghost" data-a="csv">导出表格</button><button class="btn" data-a="json">导出备份</button></div><label class="pa-row pa-tap pa-file">${main('从备份恢复', '和现在的合在一起，不会盖掉新记录')}<i class="pa-go">›</i><input type="file" data-ch="import" accept=".json,application/json" hidden></label>`)}
    ${card(`${link({ pic: ic('lock', 24), t: '家庭密钥', s: S.getFamilyKey() ? '已经填好了' : '连云服务器才需要', go: 'key' })}${link({ pic: ic('lock', 24), t: '创作密钥', s: '在电脑上给孩子做作品', a: 'mkk' })}`)}`;
} };
PAGE.key = { title: '家庭密钥', draw() {
  const y = S.getSyncStatus(); return `${y.shut ? note(esc(y.shut)) : y.needKey ? note(esc(y.error || '需要家庭密钥')) : y.until ? note(`这把密钥能用到 ${S.dayOf(y.until)}，到期前找管理员续一下`) : ''}${card(`<input class="pa-inp" id="family-key" type="password" autocomplete="off" placeholder="${S.getFamilyKey() ? '填新的，换掉原来的' : '第一次打开时填的那一串'}" aria-label="家庭密钥"><button class="btn pa-wide" data-a="key">保存并连一下</button>`)}${note(`设备编号 ${esc(S.deviceId)}，一共 ${S.getRaw().events.length} 条记录`)}`;
} };
const after = (y) => { if (y.firstSync) firstConnect({ force: true }); else toast(y.disabled ? '测试模式，不同步' : y.online ? '同步好了' : y.shut ? y.shut : y.needKey ? '家庭密钥不对，去「数据和备份 → 家庭密钥」重新填' : '没连上，看看网络'); H.draw(); };
ACT.sync = async () => { await S.syncNow({ force: true }); after(S.getSyncStatus()); };
ACT.key = async () => { const v = P.m.el.querySelector('#family-key').value.trim(); if (!v) { toast('先填密钥'); return; } S.setFamilyKey(v); await S.syncNow({ force: true }); after(S.getSyncStatus()); };
function save(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
ACT.json = () => save(`花园备份-${S.dayOf()}.json`, S.exportJson(), 'application/json');
ACT.csv = () => save(`花园记录-${S.dayOf()}.csv`, S.exportCsv(), 'text/csv');
CH.import = async (_, __, el) => { P.picking = false; const f = el.files?.[0]; if (!f) return; try { S.importJson(await f.text()); toast('合进来了'); } catch (err) { toast(`没恢复成功：${esc(err.message)}`); } };

// ---------- 家长指南：一个问题一页 ----------
const li = (...l) => `<ul class="pa-ul">${l.map((x) => `<li>${x}</li>`).join('')}</ul>`; const say = (t) => `<p class="pa-line">${t}</p>`; const sec = (t, ...l) => card(`${head(t)}${l.join('')}`);
const wiki = () => `${apiBase || location.origin}/wiki/`;
const GUIDE = [
  ['start', 'spark', '第一周怎么开始', () => sec('五件事', li('<b>和孩子一起读「家庭约定」</b>，让孩子知道规则是商量出来的。', '<b>只留 15～20 个任务</b>，一半是已经能做到的，第一天就尝到「赢」。', '<b>先不记捣蛋虫</b>，第一周只奖励、不扣分。', '<b>每天固定一个时间看花园</b>，比如晚饭后 5 分钟，确认任务、发一张夸夸卡。', '<b>周末开 10 分钟家庭会议</b>，太难的任务、想要的奖励，一起改。'))],
  ['praise', 'heart', '怎么夸最管用', () => `${sec('这样说', li('「你今天放下书包就去写作业了，我看到了。」', '「这道题你试了三种方法，真有耐心。」', '「刚才你很生气，但是你深呼吸了，做得好。」'))}${sec('少这样说', li('「你真聪明」：只夸天赋，遇到难题容易放弃。', '「早这样不就好了」：夸里带着批评。', '「你看人家谁谁谁」：比较只会让孩子泄气。'))}${note('夸具体的事和用心，一句真心话胜过十颗阳光')}`],
  ['zombie', 'zombie', '捣蛋虫怎么用不伤孩子', () => sec('六条', li('<b>先冷静，再记。</b>等大家都平静了，当面说清楚为什么。', '<b>就事论事。</b>记的是「今天顶嘴了」，不是「你是坏孩子」。', '<b>一定给出路。</b>每只捣蛋虫都有赶走的办法，做到了马上赶走。', '<b>保护诚实。</b>孩子自己说出来的不扣分，先谢谢孩子肯说。点错了的选「是点错了」。', `<b>后果只有两样。</b>扣阳光，当天游戏时间变少（一天最多少 ${S.settings('').zombieCutMax} 分钟）。`, '<b>看比例。</b>鼓励和捣蛋虫最好在 4 比 1 以上。'))],
  ['price', 'coins', '奖励和心愿怎么定价', () => sec('参考', li('认真的一天约赚 <b>100～150</b> 阳光。', '小奖励（零食、贴纸）<b>50～100</b>，中奖励（书、电影）<b>200～400</b>，大奖励（游乐场、露营）<b>700 以上</b>。', '心愿想让孩子攒一周，就定 <b>300～500</b>。不合适的，写一句原因告诉孩子。', '答应了的及时兑现，比奖励本身更重要。'))],
  ['tune', 'timer', '玩多久、阳光怎么调', () => `${sec('App 里玩', li('对战、小游戏这些加起来，每天到点就进不去，学习和任务照常。', '玩得停不下来：先把上学日的时间调少，再关掉一两个最上瘾的游戏。', '今天表现特别好，可以在「今天」里多给 10 分钟。'))}${sec('阳光换的游戏时间', li('每天都轻松换满：把 1 分钟从 2 阳光调到 3。', '怎么都换不到：多开几个孩子擅长的任务。', '光玩游戏就攒够阳光：把游戏里发的阳光调到 50%。', '攒着不花：很好，这是在练延迟满足。'))}`],
  ['leave', 'cap', '奖励慢慢退场、任务毕业', () => `${sec('一步一步来', li('<b>第 1～4 周</b>：全额奖励，先把习惯建立起来。', '<b>第 5～8 周</b>：单科作业降到 5，「全部写完」升到 35。', '<b>第 9 周起</b>：稳定的任务等毕业。', '<b>每个月</b>：开一次家庭会议，换一批任务和奖励。'))}${sec('毕业是什么', say(`最近 ${GRAD_WINDOW} 天里做满 ${GRAD_DAYS} 天的任务可以毕业：以后孩子自己打卡，不用输家长密码，每次 ${HABIT_SUN} 阳光。`))}`],
  ['two', 'friends', '家里有几个孩子', () => sec('怎么玩', li('家庭榜是轻松的小比赛，更要看每个孩子比上周有没有进步。', '不想比的孩子，在「规则 → 游戏阳光和家庭榜」里关掉，哪个榜都不排。', '每周 Boss 一起打，打倒了每个人都拿奖励。', `可以互相送种子，每天最多 ${GIFT_DAILY} 颗，看到了记得夸一句。`, '年龄小的，点右上角换成那个孩子，单独调任务、阳光和时间。'))],
  ['doctor', 'shield', '什么时候该找专业的人', () => `${sec('找儿科医生或学校心理老师聊聊', li('持续 <b>2 周以上</b>闷闷不乐，对以前喜欢的事也没兴趣。', '睡眠、胃口明显变了，常说「没意思」「我不行」。', '作业经常超过 2 小时，或者总躲同一门课。', '情绪失控越来越多，或者有伤害自己的言行。'))}${sec('先看睡够没有', say('一到五年级的孩子每天需要 <b>9～12 小时</b>睡眠，睡前 1 小时尽量不看屏幕。很多「懒」其实是没睡够。'))}`],
  ['faq', 'mail', '常见问题', () => [['孩子写来「只是想说说」？', '不是坦白做错事，不记捣蛋虫、不扣阳光。先听，谢谢孩子愿意告诉你，再问要不要抱抱、要不要一起想办法。'], ['孩子为了阳光乱点「完成了」？', '平常的任务要你输密码，或者先记下来等你确认。已经毕业的好习惯不用确认，孩子自己打卡，阳光也少。'], ['我经常忘了确认。', '每天晚饭后点一次「全部确认」就够了。点错了有 6 秒可以撤销。'], ['玩了两周没新鲜感了？', '在「玩哪些游戏」里换着开，一次开一两个；再把孩子提的心愿上架。'], ['爸爸妈妈标准不一样？', '先商量好再一起告诉孩子。规则一致比规则完美更重要。']].map(([q, a]) => sec(q, say(a))).join('')],
  ['trouble', 'sync', '出问题了', () => [['同步不上', '先看网络，再到「数据和备份」点「立即同步」。没连上时照样能用，记录先存在这台设备上，连上以后自动补传。'], ['说家庭密钥不对', '到「数据和备份 → 家庭密钥」重新填。它是第一次打开时填的那一串，家里别的设备上填的也是它。'], ['微信小程序还是旧版本', '在微信里把小程序删掉，再重新打开一次。记录在服务器上，不会丢；删之前先点一次「立即同步」。'], ['记到了别的日子', '这台设备的时间不准。去系统设置打开「自动设置时间」。'], ['忘了家长密码', '密码连着输错两次，下面会出现「忘了密码？」，填家庭密钥就能重新设。'], ['数据会不会丢', '记录存在这台设备和家里的服务器上，服务器每天留一份备份。想自己留一份，就在「数据和备份」里导出。']].map(([q, a]) => sec(q, say(a))).join('') + card(`<div class="pa-row">${main('完整说明书', esc(wiki()))}<button class="btn small ghost" data-a="wiki">复制网址</button></div>`)],
  ['privacy', 'lock', '隐私：什么会传出去', () => [['摄像头', '运动时的画面只在这台设备上认动作，不上传、不保存。'], ['卷子照片', '你点「开始识别」才会发给火山方舟（豆包）认题。传之前可以盖住姓名，认完就丢，我们不存照片，只留下错题的文字。'], ['拍题照片', '孩子拍一道不会的题，照片会发给火山方舟（豆包）看一眼，看完就丢；拍完会先让 TA 盖住姓名。一起发出去的只有题目和年级，没有名字。默认关着，想用，在「设置 → 规则 → 课堂」里打开。'], ['孩子的记录', '昵称、年级、做过的任务和题，存在这台设备和你们家自己的服务器上。没有广告，也不卖数据。'], ['使用情况', '为了改进功能、修好故障，会记下哪些页面和游戏打开过、用了多久、程序报了什么错。不记孩子写的内容，也不记位置。'], ['在哪里用过', '为了让家长知道账号在哪里用过，我们会记录每次打开的时间、设备型号和网络地址（IP），只有管理员能看到，保存一年，到期自动删除。'], ['昵称', '用小名就好，不用写真名。']].map(([q, a]) => sec(q, say(a))).join('')],
];
PAGE.guide = { title: (a) => GUIDE.find((g) => g[0] === a)?.[2] || '家长指南', draw(a) {
  const g = GUIDE.find((x) => x[0] === a); if (g) return g[3](); const part = (l) => card(l.map(([k, p, t]) => link({ pic: ic(p, 22), t, go: `guide:${k}` })).join(''));
  return `<div class="pa-cols"><div>${part(GUIDE.slice(0, 6))}</div><div>${part(GUIDE.slice(6))}</div></div>`;
} };
ACT.wiki = async () => { toast(await copyText(wiki()) ? '网址复制好了，去浏览器里打开' : wiki()); };
