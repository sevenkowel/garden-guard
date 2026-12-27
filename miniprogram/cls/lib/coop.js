// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, location } from '../../dom/globals.js';
// 兄弟合作对战（各拿一部手机，一起守同一个家）
// 服务器上一个「房间」（server.js 的 /api/coop），两边每秒问一次，交换几个数字：
// 家的心、Boss 被打了多少、送的卡、对方打到第几波。各自的半场各自算，不逐帧同步画面
//
// 这个文件管：邀请对方 + 等对方加入的弹框、被邀请时的横幅、对战里每秒同步（CoopLink）
// 对战里的规则（共用的心、Boss、等对方、送卡）在 battle.js 的 runBattle 里

import * as S from '../../web/store.js';
import { plantSvg } from '../../web/art.js';
import { modal, toast, esc } from '../../web/app.js';
import { sfx } from '../../web/sound.js';

// ---------- 对战里的同步：每秒一次，把自己这边的操作发出去，拿回房间的最新状态 ----------
export class CoopLink {
  constructor(room) {
    this.room = room.id;
    this.kid = S.currentKid();
    this.mate = room.host === this.kid ? room.guest : room.host;
    this.state = room;
    this.ops = []; // 还没确认收到的操作（扣心、加心、Boss 伤害、送卡、退出、结束）
    this.opId = 0;
    this.since = 0; // 送卡这类消息已经拿到第几条
    this.busy = false;
    this.lastOk = Date.now();
    this.timer = 0;
    this.onState = null;
    this.onFail = null;
    this.getMe = () => ({});
  }
  start() { this.timer = setInterval(() => this.tick(), 1000); this.tick(); }
  stop() { clearInterval(this.timer); this.timer = 0; }
  // Boss 伤害是累计值：同一波只留最新的一条
  op(o) {
    if (o.t === 'boss') this.ops = this.ops.filter((x) => !(x.t === 'boss' && x.w === o.w));
    this.ops.push({ ...o, id: ++this.opId });
  }
  // 还没确认的扣心 / 加心（显示的心 = 服务器的心 - 还在路上的）
  pending(t) { return this.ops.filter((x) => x.t === t).reduce((a, x) => a + (x.n || 0), 0); }
  async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      const res = await S.coopRequest('poll', { room: this.room, since: this.since, me: this.getMe(), ops: this.ops.slice(0, 60) });
      const r = res.room;
      this.ops = this.ops.filter((x) => x.id > r.ack);
      for (const e of r.log) this.since = Math.max(this.since, e.seq);
      this.state = r;
      this.lastOk = Date.now();
      this.onState?.(r, r.log);
    } catch (err) {
      this.onFail?.(err);
    } finally {
      this.busy = false;
    }
  }
  // 结束 / 退出时：把最后几条操作发出去（最多等 4 秒）
  async flush() {
    const end = Date.now() + 4000;
    while (this.ops.length && Date.now() < end) {
      if (this.busy) await new Promise((r) => setTimeout(r, 150));
      else await this.tick();
    }
  }
  get mateInfo() { return this.state.players?.[this.mate] || null; }
  // 对方多久没消息了（服务器上记的 + 自己多久没问到）
  get mateLag() {
    const p = this.mateInfo;
    return p ? Math.max(0, this.state.now - p.seen) + (Date.now() - this.lastOk) : Date.now() - this.lastOk;
  }
}

// ---------- 发起邀请：建房间，等对方加入 ----------
// opts：{ mate, deck, st, extra（卡组带来的额外心）, heartsBase, start(room, link) }
export async function inviteMate({ mate, st, extra, heartsBase, start }) {
  const p = S.profile();
  const mp = S.profile(mate) || {};
  let room;
  try {
    room = (await S.coopRequest('create', { mate, name: p.nickname, avatar: p.avatar || 'pea', extra, hard: st.hard / (st.assist || 1), heartsBase, map: st.map })).room;
  } catch (err) {
    toast(`⚠️ 连不上服务器，没法一起打：${esc(err.message)}`);
    return;
  }
  let done = false;
  let timer = 0;
  const t0 = Date.now();
  const finish = () => { done = true; clearInterval(timer); };
  const m = modal(`
    <div class="coop-wait">
      <div class="cw-pair">${plantSvg(p.avatar || 'pea', 76)}<span class="cw-dots"><i></i><i></i><i></i></span>${plantSvg(mp.avatar || 'pea', 76)}</div>
      <h3>等${esc(mp.nickname || '兄弟')}加入…</h3>
      <div class="muted">请${esc(mp.nickname || '兄弟')}在自己的手机或平板上打开花园，会看到你的邀请</div>
      <button class="btn ghost block" data-a="cancel">不等了</button>
    </div>`, {
    dismissible: false,
    className: 'coop-wait-modal',
    onClose: () => { if (!done) { finish(); S.coopRequest('cancel', { room: room.id }).catch(() => {}); } },
  });
  m.el.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'cancel' || a === 'ok') m.close();
  });
  timer = setInterval(async () => {
    if (done) return;
    // 等了 3 分钟还没来：自动取消
    if (Date.now() - t0 > 3 * 60_000) { m.close(); toast(`${esc(mp.nickname || '兄弟')}一直没来，下次再一起打吧`); return; }
    let r;
    try {
      r = (await S.coopRequest('poll', { room: room.id, me: {} })).room;
    } catch (err) {
      if (err.status !== 404) return; // 网络抖一下：下一秒再问
      r = { status: 'end', why: 'gone' }; // 房间没了（服务器重启了）
    }
    if (done) return;
    if (r.status === 'play') {
      finish();
      m.close();
      sfx.win();
      start(r, new CoopLink(r));
    } else if (r.status === 'end') {
      finish();
      m.el.innerHTML = `<div class="coop-wait"><div class="cw-pair">${plantSvg(mp.avatar || 'pea', 76)}</div>
        <h3>${r.why === 'decline' ? `${esc(mp.nickname || '兄弟')}这次不来` : '邀请结束了'}</h3>
        <div class="muted">下次再一起打吧，今天的合作局还留着</div>
        <button class="btn block" data-a="ok">好的</button></div>`;
    }
  }, 1000);
}

// 被邀请的一方：选好卡组后加入
export async function joinRoom(room, { extra, st, start }) {
  const p = S.profile();
  try {
    const r = (await S.coopRequest('join', { room: room.id, name: p.nickname, avatar: p.avatar || 'pea', extra, hard: st.hard / (st.assist || 1) })).room;
    sfx.win();
    start(r, new CoopLink(r));
  } catch (err) {
    toast(`⚠️ ${esc(err.status === 409 || err.status === 404 ? '邀请已经失效了' : err.message)}`);
  } finally {
    joining = false;
  }
}

// ---------- 被邀请：每 5 秒问一次服务器，有邀请就在页面顶上出一条横幅 ----------
let watchTimer = 0;
let joining = false;
let banner = null;
let bannerRoom = '';
const dismissed = new Set();
let openJoin = () => {};

// openJoinFn(room)：点「一起打」后打开选卡组（battle.js 的 openBattle({ join: room })）
export function startCoopWatch(openJoinFn) {
  openJoin = openJoinFn;
  if (watchTimer) return;
  watchTimer = setInterval(checkInvites, 12000); // 12-13：5 秒 → 12 秒（全程都在问服务器，费电费流量）
  setTimeout(checkInvites, 1500);
}

async function checkInvites() {
  // 密钥被服务器拒了（还没输 / 输错 / 换过密钥）就先别问：问了也是被拒，还会算进服务器的防猜密钥次数
  const busy = !S.profile() || S.kids().length < 2 || joining || document.hidden || document.body.dataset.exercising || S.getSyncStatus().needKey;
  if (busy) { if (document.body.dataset.exercising) hideBanner(); return; }
  let r = null;
  try { r = (await S.coopRequest('invites')).room; } catch { return; } // 连不上服务器：不显示
  if (r && r.guest === S.currentKid() && !dismissed.has(r.id) && !document.body.dataset.exercising) showBanner(r);
  else hideBanner();
}

function hideBanner() {
  banner?.remove();
  banner = null;
  bannerRoom = '';
}

function showBanner(r) {
  if (banner && bannerRoom === r.id) return;
  hideBanner();
  const host = r.players[r.host] || {};
  bannerRoom = r.id;
  banner = document.createElement('div');
  banner.className = 'coop-banner';
  banner.innerHTML = `${plantSvg(host.avatar || 'pea', 46)}
    <div class="cb-txt"><b>${esc(host.name || '兄弟')}邀请你一起守园！</b><span>一起打每日对战，共用家的心</span></div>
    <div class="cb-btns"><button class="btn small ghost" data-a="no">下次</button><button class="btn small" data-a="yes">一起打</button></div>`;
  banner.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    dismissed.add(r.id);
    hideBanner();
    if (a === 'no') { S.coopRequest('decline', { room: r.id }).catch(() => {}); return; }
    const cs = S.coopStatus(S.derive(), r.host);
    if (!cs.left) {
      toast(`⚠️ ${esc(cs.why)}`);
      S.coopRequest('decline', { room: r.id }).catch(() => {});
      return;
    }
    joining = true;
    sfx.tap();
    openJoin(r, () => { joining = false; });
  });
  document.body.append(banner);
  sfx.coin?.();
}

// 测试模式（?nosync）给自动测试用：手动查一次邀请
if (/[?&]nosync/.test(location.search)) window.__coop = { checkInvites };
