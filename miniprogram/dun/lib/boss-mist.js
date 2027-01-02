// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 大雾之城三个大王（锁门将军、丧钟修女、大雾之王）共用的规则：走动、转身、出招的先后、生气、什么时候来一次自己的玩法。只算数
//   每个大王自己的招和玩法在 boss-gate.js、boss-bell.js、boss-fog.js。血和伤害的表都没动，三种难度只差玩法怎么变、歇多久
const { min, max, abs, sign, hypot } = Math;
// 盯着孩子看他动没动（丧钟修女回头、大雾之王睁眼）：正放着的招、被撞飞、落地都不算；新出一招、起跳、翻滚、推着摇杆走才算。slack 头几毫秒按的不算，push 摇杆推了几秒才算；枪手已经开着的狙击镜：镜里推准星、开枪都不算，收镜以后还有 SNG 秒缓一缓（镜子关掉时手指多半还按着）；盯着的时候才掏枪开镜，算动。开始盯的时候先把 f.a0 = h.act、f.mvT = 0
const NEW = /^(hurt|float|down|getup|roll|land|land2|brake|win|)$/; const HITS = /^((a|r)\d|up|thrust|bcut)$/; // 这些不是孩子自己动的
import { YM } from './deep.js';
export const SNG = 0.8; export const movedBy = (g, h, { slack, push }) => (f, dt) => { const a = h.act || ''; const p = f.a0 || ''; const calm = NEW.test(p) || HITS.test(p); f.a0 = a; if (f.t < slack) return false; if (f.snG > 0 && !(a === 'sn' && calm)) { f.mvT = 0; return false; } if (a !== p && !NEW.test(a) && calm) return true; const m = g.input || {}; const go = (hypot(m.mx || 0, m.my || 0) > 0.3) && NEW.test(a) && !/^(hurt|float|down|getup)$/.test(a) && !h.st; f.mvT = go ? f.mvT + dt : 0; return f.mvT > push; };
// D：key 玩法那一段的状态名；B 每一招的毫秒；cd / late 隔几秒来一回玩法、上回没做成隔久一点；rest 两招之间歇多久（几倍）；weak 露破绽几秒
//    intro / mad / getup / hurt 各多少毫秒、第几毫秒响一声；v 走多快；back 最多走到多靠里（高个子站太靠里，头会碰到血条）；fid 有几个小动作、各几秒
export function makeMist({ g, h, R, ev, cl, setF, pickOf, slow }, D) {
  const S = {}; const hard = () => g.diff > 1; const lim = () => { const [a, b] = g.lock || [0, g.D.w]; return [a + 60, b - 60]; }; const say = (k, f, o) => ev('kit', { k, x: f.x, y: f.y, face: f.face, ...o });
  // 正放着走不开的招（狙击、抱摔、大招、连环踢）：玩法里要孩子跑过去的那一步先等着，一回最多等 4 秒，端着狙击枪的等 9 秒
  const busy = () => !!h.act && !/^(a\d|r\d|w\d|k\d|hurt|dodge|back|jump|prej|brake|land|float|down|getup|roll|win)/.test(h.act); const wait = (f, dt) => busy() && (f.hang = (f.hang || 0) + dt) < (h.act === 'sn' ? 9 : 4);
  const calm = (f) => { f.soft = 0; f.hard = 0; f.z = 0; f.jp = ''; };
  const rage = (f) => { setF(f, 'trans', 'mad'); calm(f); f.want = ''; f.jcd = f.lost ? 14 : 5; f.lost = 0; f.madN = 0; f.broke = 0; f.tough = 0; f.flop = 0; f.go = null; g.zones.length = 0; D.clean?.(f); slow(0.3, 0.4); };
  const mad = (f, n) => { f.phase = n; if (f.st === D.key) { f.madN = n; return; } if (f.st === 'weak') { f.madN = n; if (g.diff > 1) f.weakT = min(f.weakT, max(0.12, 1.1 - f.t / 1000)); return; } rage(f); }; // 玩法做到一半：做完再生气；正露着破绽：先记着，普通、勇士的破绽照原来的时长走完、爬起来再生气（2027-01-02）；王者还是老规矩，一过线就收短，难度不动，别顺手改掉
  const phase = (f) => { if (f.dead) return; D.struck?.(f); const r = f.hp / f.max; if (f.phase === 1 && r < 0.6) mad(f, 2); else if (f.phase === 2 && r < 0.3) mad(f, 3); else if (f.phase === 1 && r < 0.84 && !f.ult) { f.ult = 1; f.want = D.key; } };
  const nx = (f, jp) => { f.jp = jp; f.t = 0; };
  // 玩法开始：D.spot 说要站到哪儿才施展得开（背后要留得下人），先走过去，最多走 3 秒
  const begin = (f) => { const p = D.spot?.(f); if (p && (abs(p[0] - f.x) > 8 || abs(p[1] - f.y) > 6) && !((f.goT = f.goT ?? 3) <= 0)) { f.go = p; return; } f.go = null; f.goT = null; f.want = ''; setF(f, D.key, ''); calm(f); f.hang = 0; f.fid = 0; f.trn = 0; f.lkT = 0; if (abs(h.x - f.x) > 20) f.face = h.x > f.x ? 1 : -1; D.start(f); };
  const open = (f, sec = 0) => { calm(f); D.clean?.(f); setF(f, 'weak', 'weak'); f.weakT = D.weak[g.diff] + sec; f.flop = 1; f.lost = 0; g.s.breaks++; slow(0.5); ev('bossBreak', { x: f.x, y: f.y }); };
  // 没做成：接着打；下一回隔久一点，不会玩的孩子别老碰上
  const end = (f) => { calm(f); D.clean?.(f); f.jcd = D.late; f.lost = 1; if (f.madN) { rage(f); return; } setF(f, 'move', ''); f.cd = 0.5; };
  const shove = (f) => { if (abs(h.x - f.x) < 230 && h.act !== 'ult' && h.act !== 'cradle') { h.vx = sign(h.x - f.x || -1) * 300; h.act = 'hurt'; h.t = 0; h.inv = 0.8; h.st = ''; h.z = 0; h.vz = 0; } };
  const step = (f, dt, ms, t0) => { if (f.dead) f.burn = null; /* 倒下就不烧了，火别盖住躺着的它和掉落 */ const fast = (f.phase === 3 ? 1.22 : f.phase === 2 ? 1.1 : 1) * (g.lvl < 3 ? 0.92 : 1); f.jcd = max(0, (f.jcd ?? 8) - dt); f.tough = max(0, (f.tough || 0) - dt); f.mv = 0; const [la, lb] = g.lock || [0, g.D.w]; const dx = h.x - f.x; f.snG = h.act === 'sn' ? SNG : max(0, (f.snG || 0) - dt); D.tick?.(f, dt);
    if (f.st === D.key) { f.t += ms; return D.own(f, dt, ms, t0); } if (f.jp) { const z = f.z; calm(f); f.z = z; if (f.st !== 'weak') D.clean?.(f); } f.t += ms * (f.st === 'atk' ? fast : 1); const past = (t) => t0 < t && f.t >= t; if (f.z > 0 && f.st !== 'atk') f.z = max(0, f.z - 620 * dt); /* 跳到半空被打断：落回地上 */
    if (f.st === 'intro') { for (const [t, k] of D.intro.beats) if (past(t)) say(k, f); if (f.t > D.intro.ms) { setF(f, 'move', ''); f.cd = 0.8; g.st = 'fight'; ev('bossGo'); } return; } if (f.st === 'dying') return;
    if (f.st === 'trans') { if (f.act === 'mad') { if (past(D.mad.at)) { say('mad', f); ev('phase', { n: f.phase, x: f.x, y: f.y }); shove(f); } if (f.t > D.mad.ms) { setF(f, 'move', ''); f.cd = 0.3; } } else { if (past(D.getup.at)) say('whole', f); if (f.t > D.getup.ms) { f.flop = 0; if (f.madN) { rage(f); return; } f.jcd = D.cd; setF(f, 'move', ''); f.cd = 0.5; } } return; }
    if (f.st === 'hurt') { if (f.t > D.hurt) setF(f, 'move', ''); return; } if (f.st === 'weak') { f.weakT -= dt; if (f.weakT <= 0) setF(f, 'trans', 'getup'); return; }
    if (f.st === 'atk') { const A = f.atk; const k = f.act; const seg = (a, b) => cl((f.t - a) / (b - a), 0, 1) - cl((t0 - a) / (b - a), 0, 1); if (past(A.w ?? A.warn)) { ev('warn', { x: f.x, y: f.y, z: 200, f, big: 1 }); D.tell(f, k, la, lb, fast); } D.during?.(f, k, { dt, t0, seg, past, la, lb, fast, dx, A });
      if (A.beats) A.beats.forEach((b, i) => { if (past(b)) D.beat(f, k, i, la, lb, fast); }); else if (past(A.hit)) D.beat(f, k, 0, la, lb, fast);
      if (f.t >= A.d) { f.z = 0; f.x0 = null; f.hitD = 0; setF(f, 'move', ''); f.wkT = 0; const q = D.rest[g.diff]; f.fid = f.phase < 3 && !f.want && R() < 0.3 * q ? 1 + Math.floor(R() * D.fid.length) : 0; f.fidT = f.fid ? D.fid[f.fid - 1] : 0; f.cd = ({ 1: 1.3, 2: 0.95, 3: 0.65 })[f.phase] * (g.lvl < 6 ? 1.25 : g.diff ? 0.85 : 1) * q + R() * 0.5 * q + (f.fid ? 0.8 : 0); } return; }
    // 走动：孩子绕到身后，它要先转身
    f.cd -= dt; if (h.hp <= 0) return; const go = f.go; const to = (go ? go[0] - f.x : dx) > 0 ? 1 : -1; if (f.trn > 0) { f.trn -= dt; if (f.trn <= 0) f.trn = 0; return; } if (abs(go ? go[0] - f.x : dx) > 24 && to !== f.face) { f.face = to; f.trn = 0.26; return; }
    if (go) { f.goT -= dt; const v = D.v * 1.25 * dt; const gx = cl(go[0] - f.x, -v, v); const gy = cl(go[1] - f.y, -v * 0.5, v * 0.5); f.x += gx; f.y += gy; f.mv = hypot(gx, gy); if (f.goT <= 0 || (abs(go[0] - f.x) < 1 && abs(go[1] - f.y) < 1)) begin(f); return; }
    if (f.want === D.key && f.cd < 0.6) { begin(f); return; }
    if (f.nextK || f.cd <= 0) { if (f.jcd <= 0 && !f.nextK && (f.phase > 1 || f.ult) && (D.can?.(f) ?? 1)) { begin(f); return; } const l = D.kit(f); const far = abs(dx); const fit = l.filter((k) => (far < 210 ? D.B[k].near || R() < 0.4 : D.B[k].far)); let k = pickOf(fit.length ? fit : l); if (k === f.lastK) k = pickOf(l); if (f.nextK) { k = f.nextK; f.nextK = ''; if (k === D.key) { begin(f); return; } } f.lastK = k; setF(f, 'atk', k); f.atk = D.B[k]; f.broke = 0; f.x0 = null; f.hitD = 0; return; }
    const ty = h.y - f.y; if (f.fid) { f.fidT -= dt; if (f.fidT <= 0) f.fid = 0; return; } f.wkT = max(0, (f.wkT || 0) - dt); if (f.wkT <= 0 && (abs(dx) > 170 || abs(ty) > 26)) f.wkT = 0.8; if (f.wkT > 0) { const v = D.v * min(1.15, fast) * dt; const gx = abs(dx) > 116 ? to * v : 0; const gy = abs(ty) > 4 ? sign(ty) * min(abs(ty), (gx ? 36 : 48) * dt) : 0; if (!gx && !gy) f.wkT = 0; f.x = cl(f.x + gx, la + 60, lb - 60); f.y = cl(f.y + gy, min(f.y, D.back || 34), YM - 12); f.mv = hypot(gx, gy); } };
  // 这一下是谁打的（大王挨打以后马上问）：[哪个技能, 往哪边打, 什么打法]；烧着掉的血不算「打了一下」
  const last = (f) => { for (let i = g.ev.length - 1; i >= 0; i--) { const e = g.ev[i]; if (e.ev === 'hit' && e.f === f) return e.kind === 'burn' ? null : e; } return null; };
  // 能打的东西（灯、碎雾）：挨打怎样由 take 管；被冻、被推都不动
  let uid = 0; const thing = (f, o) => { const q = { id: `mist${++uid}`, k: 'boss', thing: 1, w: 24, h: 120, hp: 1, max: 1, face: 1, flash: 0, inv: 0, shake: 0, t: 0, dead: 0, dv: 0, B: f.B, stT: 0, ...o }; still(q); g.foes.push(q); return q; };
  const still = (q) => { q.x = q.gx; q.y = q.gy; q.z = 0; q.vx = q.vz = 0; q.st = 'thing'; q.burn = null; q.hold = null; q.hp = 1; q.flash = 0; }; const drop = () => { g.foes = g.foes.filter((q) => !q.thing); };
  return Object.assign(S, { step, phase, hard, lim, say, busy, wait, nx, open, end, last, thing, still, drop });
}
