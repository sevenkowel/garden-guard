// ⚠️ 自动生成：从 public/js/dig 复制过来，不要在这里改
// 青青世界：把各部分接起来。网页（web.js）和小程序页面（miniprogram/dig/game）都从这里开；小程序那份由 sync-core.sh 复制，别手改
import { gl, initGL, initText, texture, stat, clamp, freeGL, drop } from './gl.js'; import { buildLand, layout, layerOf, GATES, dset, rebuildChunk, clearMeshes, dropLayer } from './map.js'; import { tipNow } from './guide.js'; import { initMarks, meshes, MARKS, ALLM, wp } from './marks.js'; import { mapData, atlas, worldNow, tapMap, finish } from './quest.js';
import { S, hopper, jump, jumpUp, MATS, newGame, markNew, unpack, pack, step, goal, isOpen, inPlot, gems, pets, pads } from './play.js'; import { initView, frame, camTo, cam, zoomTo, lockView, NEAR, FAR } from './view.js'; import { initSound } from './sound.js';
export const PICKS = ['plank', 'stone', 'brick', 'leaf', 'ice', 'blossom', 'goldb'];
// 一步一步搭，中间报进度；全部搭好才能玩
let job = null; // 换到天上、地下时，那一层还没搭过就趁画面遮住的时候搭
export function* layer(L) { for (const p of buildLand(L)) yield p * 0.45; let n = 0; for (const i of meshes(L)) yield 0.45 + 0.35 * Math.min(1, ++n / 24); n = 0; const d = dset[L], all = d.size || 1; while (d.size) { rebuildChunk(d.values().next().value); if (++n % 24 === 0) yield 0.8 + 0.2 * n / all; } }
// 走的时候：画的东西全部还给手机，不然进几次就把内存撑爆
export function free() { job = null; freeGL(); clearMeshes(); for (const m of ALLM) if (m.gs) for (const g of m.gs) g.mesh = null; }
// 手机说内存不够，或者去了新地图：别的几层先还掉
export function slim() { if (!S.warp && !job) drop1(layerOf(S.k)); }
function drop1(now) { for (let L = 0; L < 6; L++) if (L !== now) { dropLayer(L); for (const m of ALLM) if (m.L === L && m.gs) for (const g of m.gs) { if (g.mesh) for (const b of g.mesh) drop(b.b); g.mesh = null; } } }
// know：课堂里学会了哪些单元（{ 单元号: true }）；easy：低年级，小台阶自己迈上去
export function* open({ gl, canvas, tiles, audio, save, learned, cls, rest, know, easy, vol = 3 }) { free(); initGL(gl); initText(canvas); yield 0.05; initView(texture(tiles)); yield 0.2; layout(); initMarks(); S.know = know || {}; S.easy = !!easy; newGame(); markNew(); if (save) { let ok = false; try { ok = unpack(save); } catch (e) { console.error(e); } if (!ok) { newGame(); markNew(); } } /* 存档坏了：从头开始，别卡在打不开；旧的那份 dig-gate.js 会留底 */ S.learned = S.learned || !!learned; S.rest = rest; S.late = 0; if (cls) for (const p of pads) if (p.cls) p.cls = cls; yield 0.3; for (const p of layer(layerOf(S.k))) yield 0.3 + p * 0.7; initSound(audio, vol); camTo(); yield 1; }
// rest：这一局还剩几秒（没给就不限时）。最后一分半太阳慢慢下山，天黑了自己回家；不显示倒计时
let bad = 0; const rescue = () => { job = null; Object.assign(S, { ride: null, jump: null, warp: null, drive: '', hold: null, goal: null, gt: 0, tar: null, rock: null, later: [], swing: null, x: S.sx, y: S.sy, k: S.sk, vy: 0, air: false, gy: S.sy, off: true, off2: true }); camTo(); };
export const lost = () => { try { return !gl || gl.isContextLost(); } catch (e) { return false; } }; // 画面被手机收走了：外壳存好、重新打开
export function tick(dt, w, h) { try { turnOnce(dt, w, h); bad = 0; } catch (e) { if (++bad % 20 === 0) try { rescue(); } catch (e2) { /* 下一帧再说 */ } throw e; } }
function turnOnce(dt, w, h) { if (S.ride || S.warp) S.jhold = false; /* 按着跳上车，跳跃键没了，收不到「抬起来」 */ if (S.pause) dt = 0; const q = S.warp; if (q && q.wait && q.t >= 1) { if (!job) job = layer(layerOf(q.to.k)); const t0 = Date.now(); let r; do r = job.next(); while (!r.done && Date.now() - t0 < 24); if (r.done) { job = null; q.wait = false; if (q.L > 2 || layerOf(q.to.k) > 2) drop1(layerOf(q.to.k)); camTo(); } }
  if (S.rest > 0) S.rest = Math.max(0, S.rest - dt); else if (S.rest === 0 && !S.ride && !S.jump && !S.warp) S.late += dt; step(dt); frame(w, h, dt); }
export function hud() {
  const g = S.goal || (S.goal = goal()), dark = S.rest === 0 && !S.ride && !S.jump && !S.warp, plot = inPlot(), learn = !!(S.pad && S.pad.cls && !S.pad.done && !S.learned), go = S.drive ? '' : dark ? 'home' : learn ? 'learn' : '';
  // 顶上那块牌子：goal 做什么、gs 怎么做、gi 图、gp 做到百分之几（-1 没有）
  const G = S.warp ? { t: '抓紧啦', s: '马上就到', i: 'map' } : S.ride && S.ride.t0 !== undefined && S.ride.id === 'ski' ? { t: `滑了 ${Math.floor(S.t - S.ride.t0)} 秒`, s: '看看一圈要几秒', i: 'm_ski' } : S.ride ? { t: '坐稳啦', s: '到了会自己下来', i: 'map' } : dark ? { t: '天黑啦，该回家了', s: '东西都存好了', i: 'back' } : S.drive === 'drill' ? { t: '往前开，什么都能撞碎', s: `煤还有 ${S.coal} 块`, i: 'b_coal' } : plot ? { t: '自己盖', s: '挑一种方块，点地上', i: 'b_plank' } : S.pad && S.pad.cls && learn ? { t: `「${S.pad.n}」先不急`, s: S.pad.cls + '，就能换', i: 'dig' } : g;
  return { mats: MATS.filter((m) => S[m] > 0 || (S.pad && S.pad.need[m]) || g.m === m).map((m) => ({ m, n: S[m] })), goal: G.t, gs: (S.rest > 0 && S.rest < 60 && !S.ride && !S.warp ? '天快黑了 · ' : '') + G.s, gi: G.i, gp: G.q ? Math.round(Math.min(1, G.q[0] / G.q[1]) * 100) : -1, gem: `${S.gem}/${gems.length}`, pet: `${S.pet}/${pets.filter((p) => !p.wild).length}`, gates: GATES.map((q, i, L) => ({ t: q.t, s: isOpen(q) ? 'ok' : i && !L[i - 1].done ? '' : 'now' })), act: S.drive ? '下来' : go === 'home' ? '回家' : go ? '去学' : '', go, bye: S.late > 45, look: !S.looked && S.t > 6 && !go && !S.drive && !S.ride && !S.jump && !plot, plot, jump: !plot && !S.ride && (!S.drive || hopper()) && !S.warp, map: !S.ride && !S.warp && !plot, lk: !!S.lk, zi: !S.lk && S.cz > NEAR + 0.01, zo: !S.lk && S.cz < FAR - 0.01, pick: S.pick, tip: go || (S.drive && !hopper()) ? null : tipNow() };
}
// 拉近、拉远的按钮：按一下变三成
export const zoomStep = (d) => zoomTo(S.cz * (d < 0 ? 1 / 1.3 : 1.3));
export { mapData, atlas, worldNow, tapMap, zoomTo, lockView, jump, jumpUp, finish, wp, MARKS, S, stat, cam, pack, pads, clamp };
