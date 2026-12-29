// 兄弟合作对战的房间（2026-12-29 从 server.js 拆出来）：每个家庭各有一套，别家看不到也进不来
// 房间放在内存里，两边每秒问一次。一个房间两个孩子（发起的 host、被邀请的 guest）：共用家的心和 Boss 血量；送卡放在 log 里给对方取
// 房间 30 分钟没人动就删；服务器重启房间就没了，客户端 30 秒问不到会自己变成单人局
const crypto = require('crypto');

module.exports = function makeRooms() {
  const rooms = new Map();
  const ROOM_IDLE = 30 * 60_000;
  const INVITE_TTL = 45_000; // 发起的人 45 秒没动静（关掉了 / 断网 / 锁屏太久），邀请就不再显示
  const clampNum = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
  const str = (v, n = 40) => String(v ?? '').slice(0, n);

  function coopPlayer(body, now) {
    return { name: str(body.name, 16), avatar: str(body.avatar), extra: clampNum(body.extra, 0, 3, 0), hard: clampNum(body.hard, 1, 3, 1), seen: now, me: {}, ack: 0, left: false, done: null };
  }
  // 只收认识的字段：这一边打到第几波、守住几波、开局选完没有、在不在选卡、还剩几只、几只快到家了……
  function coopMe(m) {
    const n = (v, max) => clampNum(v, 0, max, 0);
    return { wave: n(m.wave, 10), cleared: n(m.cleared, 10), started: !!m.started, picking: !!m.picking, left: n(m.left, 99), danger: n(m.danger, 99), level: n(m.level, 99) };
  }
  function coopView(r, kid, since = 0) {
    return {
      id: r.id, status: r.status, why: r.why || '', host: r.host, guest: r.guest, hearts: r.hearts, maxHearts: r.maxHearts, hard: r.hard, map: r.map || '', now: Date.now(),
      players: Object.fromEntries(Object.entries(r.players).map(([k, p]) => [k, { name: p.name, avatar: p.avatar, seen: p.seen, me: p.me, left: p.left, done: p.done }])),
      boss: r.boss, ack: r.players[kid]?.ack || 0, seq: r.seq,
      log: r.log.filter((e) => e.seq > since && e.from !== kid),
    };
  }
  function coopOp(r, kid, op) {
    const p = r.players[kid];
    const w = String(clampNum(op.w, 1, 10, 1));
    if (op.t === 'hurt' && r.status === 'play') {
      r.hearts = Math.max(0, r.hearts - clampNum(op.n, 0, 10, 0));
      if (r.hearts <= 0) { r.status = 'end'; r.why = 'lost'; }
    } else if (op.t === 'heal' && r.status === 'play') {
      r.hearts = Math.min(r.maxHearts, r.hearts + clampNum(op.n, 0, 10, 0));
    } else if (op.t === 'boss') {
      // 这一边对第 w 波 Boss 一共打了多少（累计值，重发也不会算两遍）
      const b = (r.boss[w] ||= { dmg: {}, gone: '' });
      b.dmg[kid] = Math.max(b.dmg[kid] || 0, clampNum(op.dmg, 0, 1e7, 0));
    } else if (op.t === 'bossGone') {
      const b = (r.boss[w] ||= { dmg: {}, gone: '' });
      if (!b.gone) b.gone = kid;
    } else if (op.t === 'gift') {
      r.log.push({ seq: ++r.seq, from: kid, t: 'gift', o: { kind: str(op.o?.kind, 10), key: str(op.o?.key, 40) } });
      if (r.log.length > 100) r.log = r.log.slice(-100);
    } else if (op.t === 'quit') {
      p.left = true;
    } else if (op.t === 'done') {
      p.done = { won: !!op.won, cleared: clampNum(op.cleared, 0, 10, 0) };
      if (Object.values(r.players).every((q) => q.done || q.left)) { r.status = 'end'; r.why ||= 'done'; }
    }
  }
  // 返回 [状态码, 内容]
  function coopAction(body) {
    const now = Date.now();
    for (const [id, r] of rooms) if (now - r.updated > ROOM_IDLE) rooms.delete(id);
    const kid = str(body.kid);
    if (!kid) return [400, { ok: false, error: '缺少孩子' }];
    const a = body.action;
    if (a === 'create') {
      const mate = str(body.mate);
      if (!mate || mate === kid) return [400, { ok: false, error: '要邀请另一个孩子' }];
      // 这两个孩子之前没打完的房间都作废
      for (const r of rooms.values()) if (r.status !== 'end' && [r.host, r.guest].some((k) => k === kid || k === mate)) { r.status = 'end'; r.why = 'replaced'; r.updated = now; }
      if (rooms.size > 40) rooms.delete(rooms.keys().next().value);
      const r = { id: crypto.randomBytes(6).toString('hex'), host: kid, guest: mate, status: 'wait', why: '', created: now, updated: now,
        heartsBase: clampNum(body.heartsBase, 1, 20, 6), hearts: 0, maxHearts: 0, hard: 1, map: str(body.map, 16), players: { [kid]: coopPlayer(body, now) }, boss: {}, log: [], seq: 0 };
      rooms.set(r.id, r);
      return [200, { ok: true, room: coopView(r, kid) }];
    }
    if (a === 'invites') {
      const r = [...rooms.values()].find((x) => x.status === 'wait' && x.guest === kid && now - x.players[x.host].seen < INVITE_TTL);
      return [200, { ok: true, room: r ? coopView(r, kid) : null }];
    }
    const r = rooms.get(str(body.room));
    if (!r || ![r.host, r.guest].includes(kid)) return [404, { ok: false, error: '房间不在了' }];
    r.updated = now;
    if (a === 'join') {
      if (r.status !== 'wait' || kid !== r.guest) return [409, { ok: false, error: '邀请已经失效了' }];
      r.players[kid] = coopPlayer(body, now);
      const ps = Object.values(r.players);
      r.maxHearts = r.heartsBase + Math.max(...ps.map((p) => p.extra));
      r.hearts = r.maxHearts;
      r.hard = Math.round((ps.reduce((x, p) => x + p.hard, 0) / ps.length) * 100) / 100;
      r.status = 'play';
      return [200, { ok: true, room: coopView(r, kid) }];
    }
    if (a === 'decline' || a === 'cancel') {
      if (r.status !== 'end') { r.status = 'end'; r.why = a; }
      return [200, { ok: true, room: coopView(r, kid) }];
    }
    if (a === 'poll') {
      const p = r.players[kid];
      if (!p) return [409, { ok: false, error: '还没加入' }];
      p.seen = now;
      if (body.me && typeof body.me === 'object') p.me = coopMe(body.me);
      // 每条操作带递增的 id：重发的（上次其实已经收到了）跳过，心不会扣两次
      for (const op of Array.isArray(body.ops) ? body.ops.slice(0, 60) : []) {
        const oid = Number(op?.id) || 0;
        if (oid <= p.ack) continue;
        p.ack = oid;
        coopOp(r, kid, op);
      }
      return [200, { ok: true, room: coopView(r, kid, Number(body.since) || 0) }];
    }
    return [400, { ok: false, error: '不认识的操作' }];
  }
  return coopAction;
};
