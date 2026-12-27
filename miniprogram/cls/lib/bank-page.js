// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, localStorage, requestAnimationFrame } from '../../dom/globals.js';
// 阳光银行的页面（12-26，方案 docs/design/2026-12-26-阳光银行方案.md；规则在 ../bank.js）：
//   主页（小猪 + 三个花盆 + 换零花钱的入口）、种阳光 / 小猪存取的弹框、整屏收获、换零花钱、小账本。整屏一个场景，不滚动
import * as S from '../../web/store.js';
import { POT_MIN } from '../../web/bank.js';
import { sunSvg, uiIcon } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { floatText, centerOf, confetti } from '../../web/fx.js';
import { esc, modal, toast, openPage, confirmBox, go } from '../../web/app.js';

const P = '/sprites/';
// 任务单 44 的图到了就把名字写进来（scripts/ship-bank.py 会告诉你）；没到的用现成的顶着
const ART = new Set(['bg', 'bg_wide', 'pot', 'pot_gold', 'f3', 'f7', 'f14', 'pig', 'pig_face']);
// fill：'contain' / 'cover' 给宽高都定死的图；高度跟着宽度走的传 ''（写了 data-fill，小程序里高度会变成 0）
const im = (src, cls, fill = '') => `<img class="${cls}"${fill ? ` data-fill="${fill}"` : ''} src="${P}${src}.webp" alt="" draggable="false">`;
const pick = (n, old) => (ART.has(n) ? `bank/${n}` : old);
const bgs = () => `${im(pick('bg', 'ui/ob_bg'), 'pz-bg pz-tall', 'cover')}${im(pick('bg_wide', 'rank/bg_wide'), 'pz-bg pz-wide', 'cover')}`;
const NAME = { 3: '小雏菊', 7: '郁金香', 14: '金太阳树' };
const OLD = { 3: 'plants/love_flower', 7: 'plants/sunflower', 14: 'plants/twin_sun' };
const kind = (t) => (t >= 14 ? 14 : t >= 7 ? 7 : 3); const size = { 3: 0.8, 7: 0.92, 14: 1.06 };
const potImg = (t) => (kind(t) === 14 ? pick('pot_gold', 'garden/cal_pot_gold') : pick('pot', 'garden/cal_pot'));
// 长到哪一步（0～1）的花：画好的四个阶段各一张；没画好的用一张图从小变大
function flower(t, f, cls = '') {
  const k = kind(t); const st = f >= 1 ? 3 : f >= 0.55 ? 2 : f >= 0.2 ? 1 : 0; const has = ART.has(`f${k}`);
  return `<span class="bk-f ${has ? '' : 'old'} ${cls}" style="--k:${(size[k] * (has ? 0.94 + 0.06 * f : 0.4 + 0.6 * f)).toFixed(3)}">${im(has ? `bank/f${k}_${st}` : OLD[k], 'bk-fi')}</span>`;
}
const pig = (b, eat) => (ART.has('pig') ? `bank/pig${!ART.has('pig_face') ? '' : eat ? '_eat' : b.total >= 500 ? '_full' : ''}` : `icons/piggy_${b.balance <= 0 && !b.locked ? 'empty' : b.total >= 500 ? 'full' : 'half'}`);
const sun = (n) => sunSvg(n);

export const bankImgs = () => [...new Set([`${P}${pick(...(window.innerWidth > window.innerHeight ? ['bg_wide', 'rank/bg_wide'] : ['bg', 'ui/ob_bg']))}.webp`, `${P}${pig(S.derive().piggy)}.webp`, `${P}${pig(S.derive().piggy, true)}.webp`, `${P}ui/ob_stage.webp`, `${P}${potImg(3)}.webp`])];

// 上次看的时候每盆长了多少（只记在这台设备上）：今天第一次进来，花当着孩子的面长高
const SEEN = () => `garden-guard-bank-${S.currentKid() || 'x'}`;
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN()) || '{}'); } catch { return {}; } };
const saveSeen = (b) => { try { localStorage.setItem(SEEN(), JSON.stringify(Object.fromEntries(b.slots.filter(Boolean).map((p) => [p.id, p.age])))); } catch { /* 存不下就算了，只是少一次动画 */ } };

// 阳光从一处飞到另一处；到了调 done
function fly(from, to, n = 8, done) {
  const a = centerOf(from); const b = to ? centerOf(to) : a; const pics = [];
  for (let i = 0; i < n; i++) { const e = document.createElement('span'); e.className = 'bk-fly'; e.innerHTML = sunSvg(30); e.style.left = `${a.x - 15}px`; e.style.top = `${a.y - 15}px`; document.body.append(e); pics.push(e); }
  requestAnimationFrame(() => requestAnimationFrame(() => pics.forEach((e, i) => { e.style.transitionDelay = `${i * 45}ms`; e.style.transform = `translate(${Math.round(b.x - a.x + (((i * 37) % 24) - 12))}px, ${Math.round(b.y - a.y + (((i * 53) % 20) - 10))}px) scale(.75)`; e.style.opacity = '.35'; })));
  setTimeout(() => { pics.forEach((e) => e.remove()); done?.(); }, 640 + n * 45);
}

// ---------- 一个数加加减减：− 数 ＋ 和几个常用的 ----------
const stepHtml = (v, unit, chips) => `<div class="bk-amt"><button class="bk-rd" data-st="-" aria-label="少一点">−</button><b>${unit === '元' ? '' : sun(34)}<span class="bk-v">${v}</span>${unit === '元' ? '<small>元</small>' : ''}</b><button class="bk-rd" data-st="+" aria-label="多一点">＋</button></div>${chips.length ? `<div class="bk-chips">${chips.map(([n, t]) => `<button class="bk-chip ${n === v ? 'on' : ''}" data-n="${n}">${t}</button>`).join('')}</div>` : ''}`;
const stepTo = (b, v, step, min, max) => { const d = b.dataset; if (d.n) return Math.max(min, Math.min(max, Number(d.n))); if (!d.st) return null; const to = d.st === '+' ? Math.floor(v / step) * step + step : Math.ceil(v / step) * step - step; return Math.max(min, Math.min(max, to)); };
const chipsOf = (min, max) => [...[50, 100, 200].filter((n) => n >= min && n < max).map((n) => [n, n]), [max, '全部']];

// ---------- 小猪：存进去 / 拿出来 ----------
function openPig(after) {
  const on = S.settings().bankOn !== false; const have = () => S.derive(); let way = on && have().balance > 0 ? 'in' : 'out'; let v = 0;
  const max = () => (way === 'in' ? have().balance : have().piggy.balance); const reset = () => { v = Math.min(max(), way === 'in' ? 50 : max()); }; reset();
  const s = S.settings(); const day = (n) => Math.min(s.bankDayCap, Math.floor((n * s.bankDay) / 100));
  const draw = () => { const b = have().piggy; const will = way === 'in' ? b.balance + v : b.balance - v;
    return `<div class="bm-head"><h3>小猪存钱罐</h3></div><div class="bk-two"><button class="bk-seg ${way === 'in' ? 'on' : ''}" data-way="in" ${on ? '' : 'disabled'}>存进去</button><button class="bk-seg ${way === 'out' ? 'on' : ''}" data-way="out">拿出来</button></div>
    ${max() > 0 ? stepHtml(v, '', chipsOf(1, max())) : `<p class="bk-none">${way === 'in' ? '口袋里没有阳光了，去做任务挣一点' : '小猪肚子是空的'}</p>`}
    <div class="bk-get"><span>小猪里有</span><b>${sun(26)}${will}</b><span>每天长 ${day(will)}</span></div>
    <p class="bk-note">${day(will) >= s.bankDayCap ? `小猪一天最多长 ${s.bankDayCap}，想长得快就种进花盆` : `存 ${Math.ceil((day(will) + 1) * 100 / Math.max(1, s.bankDay))}，每天能长 ${day(will) + 1}。随时可以拿出来`}</p>
    <div class="modal-foot"><button class="btn sun big block" data-ok="1" ${v > 0 ? '' : 'disabled'}>${way === 'in' ? '存进去' : '拿出来'}</button></div>`; };
  const m = modal(draw(), { close: true, className: 'bk-modal' });
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const to = stepTo(b, v, 10, 1, max());
    if (to != null) { sfx.tap(); v = to; m.el.innerHTML = draw(); return; } if (b.dataset.way) { sfx.tap(); way = b.dataset.way; reset(); m.el.innerHTML = draw(); return; }
    if (b.dataset.ok) { try { if (way === 'in') S.piggyDeposit(v); else S.piggyWithdraw(v); } catch (err) { toast(esc(err.message)); return; } m.close(); after(way, v); } });
}

// ---------- 种阳光：种多久、种多少 ----------
function openPlant(slot, after) {
  const terms = S.bankTerms(); const s = S.settings(); const d = S.derive(); const max = Math.min(d.balance, s.bankMax - d.piggy.locked);
  if (s.bankOn === false || !terms.length) { toast('爸爸妈妈把花盆收起来了'); return; }
  if (d.balance < POT_MIN) { toast(`种一盆至少要 ${POT_MIN} 阳光`); return; } if (max < POT_MIN) { toast(`三个花盆一共最多种 ${s.bankMax}，等一盆收了再种`); return; }
  let t = (terms.find((x) => x.t === 7) || terms[0]).t; let v = Math.min(max, 100);
  const draw = () => { const r = terms.find((x) => x.t === t).r; const g = Math.floor((v * r) / 100); const a = g / t;
    return `<div class="bm-head"><h3>种多久？</h3></div><div class="bk-terms n${terms.length}">${terms.map((x) => `<button class="bk-term ${x.t === t ? 'on' : ''}" data-t="${x.t}"><span class="bk-mini">${flower(x.t, 1)}${im(potImg(x.t), 'bk-p')}</span><b>${x.t} 天</b><em>100 多 ${x.r}</em></button>`).join('')}</div>
    ${stepHtml(v, '', chipsOf(POT_MIN, max))}
    <div class="bk-get"><span>${t} 天以后</span><b>${sun(26)}${v + g}</b><span>多了 ${g}</span></div>
    <p class="bk-note"><b>${a >= 1 ? `每天长出 ${a.toFixed(1).replace('.0', '')} 个` : g ? `${Math.ceil(t / g)} 天长出 1 个` : '太少了，长不出来'}</b>急用能提前挖，拿回种下的，长出来的就没有了</p>
    <div class="modal-foot"><button class="btn sun big block" data-ok="1">种下去</button></div>`; };
  const m = modal(draw(), { close: true, className: 'bk-modal' });
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const to = stepTo(b, v, 10, POT_MIN, max);
    if (to != null) { sfx.tap(); v = to; m.el.innerHTML = draw(); return; } if (b.dataset.t) { sfx.tap(); t = Number(b.dataset.t); m.el.innerHTML = draw(); return; }
    if (b.dataset.ok) { try { S.bankPlant(slot, v, t); } catch (err) { toast(esc(err.message)); return; } m.close(); after(v); } });
}

// ---------- 还在长的花：看一眼，急用可以挖 ----------
function openPot(p, after) {
  const m = modal(`<div class="bm-head"><h3>${NAME[kind(p.t)]}</h3></div><div class="bk-look">${flower(p.t, p.age / p.t)}${im(potImg(p.t), 'bk-p')}</div>
    <div class="bk-rows"><p><span>种下去的</span><b>${sun(20)}${p.n}</b></p><p><span>已经长出</span><b class="up">+${p.now}</b></p><p><span>再等 ${p.left} 天，一共多</span><b class="up">+${p.gain}</b></p></div>
    <div class="modal-foot"><button class="btn ghost" data-dig="1">提前挖</button><button class="btn" data-a="ok">让它长</button></div>`, { close: true, className: 'bk-modal' });
  m.el.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'ok') { sfx.tap(); m.close(); return; } if (!b.dataset.dig) return; m.close();
    if (!(await confirmBox({ title: `再等 ${p.left} 天就能拿 ${p.n + p.gain}`, body: `现在挖只拿回 ${p.n}，长出来的 ${p.now} 就没有了。`, ok: '现在挖', cancel: '再等等', danger: true }))) return;
    try { S.bankDig(p.id); } catch (err) { toast(esc(err.message)); } after(); });
}

// ---------- 主页 ----------
function homeHtml(st) {
  const d = S.derive(); const b = d.piggy; const m = S.moneyStatus(d); const on = S.settings().bankOn !== false; const grown = b.interest + b.ready + b.slots.reduce((a, p) => a + (p ? p.now : 0), 0);
  const pot = (p, i) => {
    if (!p) return `<button class="bk-pot none" data-pot="${i}">${im(potImg(3), 'bk-p')}${on ? im('bank/dig', 'bk-dig') : ''}<span class="bk-t"><b>${on ? '种阳光' : '空花盆'}</b><small>${on ? '空花盆' : '先不种'}</small></span></button>`;
    const f = (st.prev?.[p.id] ?? p.age) / p.t;
    return `<button class="bk-pot ${p.ripe ? 'ripe' : ''}" data-pot="${i}">${p.ripe ? '<span class="bk-glow"></span>' : ''}${flower(p.t, f)}${im(potImg(p.t), 'bk-p')}${p.ripe ? '' : `<span class="bk-bar"><i style="width:${Math.round(f * 100)}%"></i></span>`}<span class="bk-t"><b>${p.ripe ? '点我收' : `还有 ${p.left} 天`}</b><small>${p.ripe ? `${p.n} <em>+${p.gain}</em>` : `已长出 <em>+${p.now}</em>`}</small></span></button>`;
  };
  return `<div class="bk">${bgs()}<div class="bk-in">
    <div class="bk-sum"><span><small>我存着的</small><b>${sun(22)}${b.total}</b></span><span><small>一共长出来</small><b class="up">+${grown}</b></span><button class="bk-lk" data-book="1">小账本 ›</button></div>
    <div class="bk-mid"><div class="bk-pigbox">${im('ui/ob_stage', 'bk-stage')}<button class="bk-pig ${st.eat ? 'eat' : ''} ${ART.has('pig') ? '' : 'old'}" data-pig="1" aria-label="小猪存钱罐">${im(pig(b, st.eat), 'bk-pigi', 'contain')}</button>${b.ready ? `<button class="bk-drop" data-pickup="1">${sun(24)}<b>+${b.ready}</b></button>` : ''}
      <button class="bk-pl" data-pig="1">小猪 <b>${b.balance}</b><i></i>${b.balance ? '随时能拿' : '点我存钱'}</button></div></div>
    <div class="bk-pots">${b.slots.map(pot).join('')}</div>
    ${m.on || m.purse ? `<button class="bk-go" data-money="1">${im('shop/hall_money_top', 'bk-gobg', 'cover')}<span class="bk-gosh"></span><span class="bk-got"><b>换零花钱</b><small>阳光换成真的钱</small></span><span class="bk-gotag">${m.purse ? `我的零花钱 ${m.purse} 元` : `这周能换 ${m.left} 元`}</span></button>` : ''}
  </div></div>`;
}
const topSun = () => `<i class="sp-star bk-top">${sunSvg(18)}${S.derive().balance}</i>`;

export function openBank(first, onChange) {
  const st = { eat: false, prev: null }; const old = readSeen(); const b0 = S.derive().piggy;
  const grew = b0.slots.filter((p) => p && old[p.id] != null && old[p.id] < p.age); if (grew.length) st.prev = old;
  const pg = openPage('阳光银行', () => homeHtml(st), (b, redraw) => {
    const root = pg.m.el; const top = () => root.querySelector('.bk-top'); const again = () => { redraw(); saveSeen(S.derive().piggy); onChange?.(); };
    if (b.dataset.book) { sfx.tap(); openBook(); return true; }
    if (b.dataset.money) { sfx.tap(); openMoney(again, () => pg.m.close()); return true; }
    if (b.dataset.pig) { sfx.tap(); openPig((way, n) => {
      const pigEl = root.querySelector('.bk-pig');
      if (way === 'in') { st.eat = true; sfx.coin(); const c = centerOf(pigEl); pigEl.querySelector('.bk-pigi').setAttribute('src', `${P}${pig(S.derive().piggy, true)}.webp`); /* 阳光还在飞就先张嘴 */ fly(top(), pigEl, 9, () => { again(); sfx.sun(); floatText(c.x, c.y - 60, `+${n}`, 'sun-text'); setTimeout(() => { st.eat = false; if (pg.m.el.isConnected) redraw(); }, 760); }); } else { sfx.coin(); fly(pigEl, top(), 9, again); }
    }); return true; }
    if (b.dataset.pickup) { let n = 0; try { n = S.bankPick(); } catch (err) { toast(esc(err.message)); return true; } sfx.sun(); fly(b, top(), Math.min(10, n + 2), again); b.classList.add('gone'); return true; }
    if (b.dataset.pot != null) {
      const i = Number(b.dataset.pot); const p = S.derive().piggy.slots[i]; sfx.tap();
      if (!p) openPlant(i, (n) => { const pot = root.querySelectorAll('.bk-pot')[i]; sfx.plant(); const c = centerOf(pot); fly(top(), pot, 10, () => { again(); floatText(c.x, c.y - 30, `种下 ${n}`, 'sun-text'); root.querySelectorAll('.bk-pot')[i]?.querySelector('.bk-f')?.classList.add('pop'); }); });
      else if (p.ripe) harvest(p, top, again); else openPot(p, again);
      return true;
    }
    return false;
  }, { full: true, right: topSun });
  // 今天第一次进来：花当着孩子的面长高
  if (grew.length) setTimeout(() => { if (!pg.m.el.isConnected) return; const at = [...pg.m.el.querySelectorAll('.bk-pot')].map(centerOf); st.prev = null; pg.redraw(); sfx.levelup(); const els = pg.m.el.querySelectorAll('.bk-pot'); b0.slots.forEach((p, i) => { if (!p || !grew.includes(p)) return; els[i]?.querySelector('.bk-f')?.classList.add('pop'); const c = at[i]; const more = p.now - Math.floor((p.gain * old[p.id]) / p.t); if (more > 0) floatText(c.x, c.y - 40, `+${more}`, 'sun-text'); }); }, 650);
  saveSeen(b0); if (first === 'money') openMoney(() => pg.redraw(), () => pg.m.close());
  return pg;
}

// ---------- 整屏收获 ----------
function harvest(p, top, again) {
  sfx.win(); const m = modal(`<div class="bk-har">${im('lab/room_rays', 'bk-ray', 'contain')}<h2>长好啦！</h2><div class="bk-big">${flower(p.t, 1)}${im(potImg(p.t), 'bk-p')}</div>
    <div class="bk-rows"><p><span>种下去的</span><b>${sun(22)}${p.n}</b></p><p><span>等了 ${p.t} 天，长出来的</span><b class="up bk-lg">+<span class="bk-cnt">0</span></b></p></div>
    <div class="bk-hb"><button class="btn ghost big" data-h="out">收进口袋</button><button class="btn sun big" data-h="more">连本带利再种</button></div></div>`, { className: 'cp-page bk-harm', dismissible: false });
  m.el.parentElement.classList.add('cp-bg'); confetti(60);
  let n = 0; const cnt = m.el.querySelector('.bk-cnt'); const iv = setInterval(() => { n = Math.min(p.gain, n + Math.max(1, Math.ceil(p.gain / 24))); if (cnt) cnt.textContent = n; if (n >= p.gain || !m.el.isConnected) clearInterval(iv); }, 40);
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b?.dataset.h) return; clearInterval(iv); const slot = S.derive().piggy.slots.findIndex((x) => x?.id === p.id);
    let got; try { got = S.bankTake(p.id); } catch (err) { m.close(); toast(esc(err.message)); again(); return; } const all = got.n + got.gain; m.close();
    if (b.dataset.h === 'more') { const d = S.derive(); const v = Math.min(all, S.settings().bankMax - d.piggy.locked); try { S.bankPlant(slot, v, p.t, true); sfx.plant(); toast(all > v ? `又种下 ${v}，多的 ${all - v} 放进口袋` : `连本带利，又种下 ${v}`); } catch (err) { toast(`${all} 阳光放进口袋了，${esc(err.message)}`); } again(); return; }
    sfx.sun(); const c = centerOf(top()); fly(document.querySelectorAll('.bk-pot')[slot] || top(), top(), 12, () => floatText(c.x, c.y + 34, `+${all}`, 'sun-text')); again(); });
}

// 一堆东西：下面宽、上面窄，一层压一层；w 是一个多宽（占这一堆宽度的百分之几）
function pile(n, one) {
  let base = 1; while ((base * (base + 1)) / 2 < n) base++; if (n === 3 || n === 2) base = n; const w = n <= 1 ? 52 : n <= 3 ? 36 : Math.min(34, 100 / (base * 0.8 + 0.2)); const out = [];
  for (let row = 0, left = n; left > 0; row++) { const c = Math.min(left, base - row); const x0 = 50 - (w + (c - 1) * w * 0.8) / 2; for (let i = 0; i < c; i++) out.push(`<i style="left:${(x0 + i * w * 0.8).toFixed(1)}%;bottom:${(row * w * 0.62).toFixed(1)}%;width:${w.toFixed(1)}%;height:${w.toFixed(1)}%">${one}</i>`); left -= c; }
  return out.join('');
}
// ---------- 换零花钱：换多少、换完攒着还是现在要，都是孩子自己定 ----------
function openMoney(onChange, closeBank) {
  let y = 0; let way = 'keep'; const most = (m, d) => Math.min(m.left, Math.floor(d.balance / m.rate)); { const d = S.derive(); y = Math.min(5, most(S.moneyStatus(d), d)); }
  const draw = () => {
    const d = S.derive(); const m = S.moneyStatus(d); const max = most(m, d); y = Math.max(max > 0 ? 1 : 0, Math.min(max, y)); const cost = y * m.rate; const wait = d.couponsWaiting.filter((c) => c.money).reduce((a, c) => a + c.money, 0);
    const why = !m.on ? '爸爸妈妈还没开' : d.shopLocked ? '先赶走草坪上的捣蛋虫' : !m.left ? '这周换满了，下周一再来' : !max ? `还差 ${m.rate - d.balance} 阳光` : ''; const g = m.goal;
    return `<div class="bk mo">${bgs()}<div class="bk-in">
      <div class="bk-purse">${im('shop/cash_10', 'bk-cash', 'contain')}<div class="bk-pm"><small>我的零花钱</small><b>${m.purse}<span>元</span></b>${g ? `<span class="bk-bar"><i style="width:${Math.min(100, Math.round((m.purse / g.yuan) * 100))}%"></i></span>` : ''}<button class="bk-lk" data-goal="1">${g ? (m.purse >= g.yuan ? `够买${esc(g.label)}啦` : `想买${esc(g.label)}，还差 ${g.yuan - m.purse} 元`) : '定一个想买的'} ›</button></div>${m.purse ? '<button class="btn small sun" data-use="1">用掉</button>' : ''}</div>
      <div class="bk-tray"><div class="bk-tl"><div class="bk-heap">${pile(Math.min(21, y * 3), sunSvg(40))}</div>${im('ui/ob_stage', 'bk-plate')}<b>${cost} 阳光</b></div><span class="bk-arr">➜</span><div class="bk-tl"><div class="bk-heap">${pile(Math.min(21, y), im('icons/ui_coin_cny', 'bk-coin', 'contain'))}</div>${im('ui/ob_stage', 'bk-plate')}<b>${y} 元</b></div></div>
      <div class="bk-card"><p class="bk-q">换多少，自己定</p>${stepHtml(y, '元', max > 1 ? [...[1, 2, 5, 10].filter((n) => n < max).map((n) => [n, `${n} 元`]), [max, `${max} 元`]] : [])}
        <div class="bk-ways"><button class="bk-way ${way === 'keep' ? 'on' : ''}" data-way="keep">${im('icons/chest_gold_closed', 'bk-wi', 'contain')}<span><b>先攒着</b><small>爸妈替你收着</small></span></button><button class="bk-way ${way === 'now' ? 'on' : ''}" data-way="now">${im('icons/ui_coin_cny', 'bk-wi', 'contain')}<span><b>现在要</b><small>找爸妈拿钱</small></span></button></div>
        <button class="btn sun big block" data-chg="1" ${why ? 'disabled' : ''}>${why || `用 ${cost} 阳光换 ${y} 元`}</button>
        <p class="bk-note">${wait ? `<button class="bk-lk" data-tick="1">有 ${wait} 元等爸妈给你 ›</button>` : m.on ? `这周还能换 ${m.left} 元，没换的留到下周` : ''}</p></div>
    </div></div>`;
  };
  const pg = openPage('换零花钱', draw, (b, redraw) => {
    const root = pg.m.el; const d = S.derive(); const m = S.moneyStatus(d); const to = stepTo(b, y, 1, 1, Math.max(1, most(m, d))); const done = () => { redraw(); onChange?.(); };
    if (to != null) { sfx.tap(); y = to; redraw(); return true; } if (b.dataset.way) { sfx.tap(); way = b.dataset.way; redraw(); return true; }
    if (b.dataset.goal) { sfx.tap(); openGoal(m.goal, done); return true; } if (b.dataset.use) { sfx.tap(); openUse(done); return true; }
    if (b.dataset.tick) { pg.m.close(); setTimeout(() => closeBank?.(), 90); setTimeout(() => go('shop:coupon'), 200); return true; } // 一层一层退，浏览器的历史记录才对得上
    if (b.dataset.chg) { const n = y; try { S.redeemMoney(n, way === 'keep'); } catch (err) { toast(esc(err.message)); return true; } sfx.coin(); const [l, r] = root.querySelectorAll('.bk-heap'); const c = centerOf(root.querySelector(way === 'keep' ? '.bk-cash' : '.bk-arr')); fly(l, r, 10, () => { sfx.sun(); done(); floatText(c.x, c.y, `+${n} 元`, 'sun-text'); toast(way === 'keep' ? `攒下 ${n} 元` : `去找爸爸妈妈拿 ${n} 元`, 'badge'); }); return true; }
    return false;
  }, { full: true, right: topSun });
}
function openGoal(g, after) {
  let v = g?.yuan || 20;
  const m = modal(`<div class="bm-head"><h3>想买什么？</h3></div><div class="field"><input class="bk-name" maxlength="8" placeholder="比如：足球" value="${esc(g?.label || '')}" aria-label="想买的东西"></div><p class="bk-q">大约多少钱</p><div class="bk-stp">${stepHtml(v, '元', [[10, '10 元'], [20, '20 元'], [50, '50 元'], [100, '100 元']])}</div>
    <div class="modal-foot">${g ? '<button class="btn ghost" data-x="1">先不要了</button>' : ''}<button class="btn sun" data-ok="1">就是它</button></div>`, { close: true, className: 'bk-modal' });
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const to = stepTo(b, v, v >= 50 ? 10 : v > 20 ? 5 : 1, 1, 999); if (to != null) { sfx.tap(); v = to; m.el.querySelector('.bk-stp').innerHTML = stepHtml(v, '元', [[10, '10 元'], [20, '20 元'], [50, '50 元'], [100, '100 元']]); return; }
    if (b.dataset.x) { S.setMoneyGoal(null); m.close(); after(); return; } if (b.dataset.ok) { try { S.setMoneyGoal({ label: m.el.querySelector('.bk-name').value, yuan: v }); } catch (err) { toast(esc(err.message)); return; } sfx.confirm(); m.close(); after(); } });
}
function openUse(after) {
  const st = S.moneyStatus(); const g = st.goal && st.purse >= st.goal.yuan ? st.goal : null; let v = g ? g.yuan : st.purse;
  const m = modal(`<div class="bm-head"><h3>用掉零花钱</h3></div><div class="field"><input class="bk-name" maxlength="12" placeholder="买什么？" value="${esc(g?.label || '')}" aria-label="买什么"></div><div class="bk-stp">${stepHtml(v, '元', [])}</div><p class="bk-note">会变成一张券，找爸爸妈妈拿钱</p>
    <div class="modal-foot"><button class="btn sun big block" data-ok="1">用掉</button></div>`, { close: true, className: 'bk-modal' });
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const to = stepTo(b, v, 1, 1, st.purse); if (to != null) { sfx.tap(); v = to; m.el.querySelector('.bk-stp').innerHTML = stepHtml(v, '元', []); return; }
    if (b.dataset.ok) { const what = m.el.querySelector('.bk-name').value.trim(); const hit = !!g && what === g.label; try { S.usePurse(v, what, hit); } catch (err) { toast(esc(err.message)); return; } sfx.coin(); m.close(); if (hit) { confetti(70); sfx.win(); } toast(hit ? `攒够了！去和爸爸妈妈买${esc(what)}` : `去找爸爸妈妈拿 ${v} 元`, 'badge'); after(); } });
}

// ---------- 小账本：一行一笔 ----------
function openBook() {
  openPage('小账本', () => {
    const d = S.derive(); const mon = d.day.slice(0, 7); const l = d.ledger.filter((e) => ['piggy', 'bank'].includes(e.type) || (e.type === 'spend' && e.kind === 'money')); const buys = d.events.filter((e) => e.type === 'purse');
    const rows = [...l.map((e) => ({ ts: e.ts, day: e.day, label: e.type === 'spend' ? `换 ${e.yuan} 元，${e.keep ? '攒着' : '拿走'}` : e.label, v: `${e.delta >= 0 ? '+' : ''}${e.delta}`, up: e.grew, sun: true })), ...buys.map((e) => ({ ts: e.ts, day: e.day, label: `用掉：${e.label}`, v: `${e.yuan} 元` }))].sort((a, b) => b.ts - a.ts).slice(0, 60);
    const grew = l.filter((e) => e.day.startsWith(mon)).reduce((a, e) => a + (e.grew || 0), 0);
    return `<div class="bk-book"><div class="bk-sum"><span><small>这个月长出来</small><b class="up">+${grew}</b></span><span><small>攒着的零花钱</small><b>${d.purse} 元</b></span></div>
      ${rows.length ? `<div class="bk-list">${rows.map((r) => `<p><small>${Number(r.day.slice(5, 7))}月${Number(r.day.slice(8))}日</small><span>${esc(r.label)}</span><b class="${r.up ? 'up' : ''}">${r.sun ? sun(16) : ''}${r.v}</b></p>`).join('')}</div>` : `<p class="bk-none">${uiIcon('notebook', 30)}还没有记录，先存一点试试</p>`}</div>`;
  });
}

