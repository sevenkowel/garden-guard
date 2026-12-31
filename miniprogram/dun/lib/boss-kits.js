// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 有自己的打法、整张画的姿势的大王（12-30）。加一个大王：写 boss-<名字>.js（规则）、-pose.js（时间表）、-view.js（道具和烟）、-art.js（切图脚本写的），这里加一行，别的文件都不用动
//   没写进来的大王照旧用零件拼的老画法。要交哪些图、怎么切、怎么测：docs/功能/大王接入.md
import { makeMush } from './boss-mush.js'; import mushPose from './boss-mush-pose.js'; import { makeMushView } from './boss-mush-view.js';
import { makeJar } from './boss-jar.js'; import jarPose from './boss-jar-pose.js'; import { makeJarView } from './boss-jar-view.js';
import { makeTree } from './boss-tree.js'; import treePose from './boss-tree-pose.js'; import { makeTreeView } from './boss-tree-view.js';
import { makeWing } from './boss-wing.js'; import wingPose from './boss-wing-pose.js'; import { makeWingView } from './boss-wing-view.js';
import { makeClock } from './boss-clock.js'; import clockPose from './boss-clock-pose.js'; import { makeClockView } from './boss-clock-view.js';
import { makeKing } from './boss-king.js'; import kingPose from './boss-king-pose.js'; import { makeKingView } from './boss-king-view.js';
import { makeYeti } from './boss-yeti.js'; import yetiPose from './boss-yeti-pose.js'; import { makeYetiView } from './boss-yeti-view.js';
import { makeLava } from './boss-lava.js'; import lavaPose from './boss-lava-pose.js'; import { makeLavaView } from './boss-lava-view.js';
import { makeTwin } from './boss-twin.js'; import twinPose from './boss-twin-pose.js'; import { makeTwinView } from './boss-twin-view.js';
import { makeCrab } from './boss-crab.js'; import crabPose from './boss-crab-pose.js'; import { makeCrabView } from './boss-crab-view.js';
import { makeFish } from './boss-fish.js'; import fishPose from './boss-fish-pose.js'; import { makeFishView } from './boss-fish-view.js';
import { makeSea } from './boss-sea.js'; import seaPose from './boss-sea-pose.js'; import { makeSeaView } from './boss-sea-view.js';
import { makeGate } from './boss-gate.js'; import gatePose from './boss-gate-pose.js'; import { makeGateView } from './boss-gate-view.js';
import { makeBell } from './boss-bell.js'; import bellPose from './boss-bell-pose.js'; import { makeBellView } from './boss-bell-view.js';
import { makeFog } from './boss-fog.js'; import fogPose from './boss-fog-pose.js'; import { makeFogView } from './boss-fog-view.js';
export const KITS = { f_mush: { make: makeMush, pose: mushPose, view: makeMushView }, f_jar: { make: makeJar, pose: jarPose, view: makeJarView }, boss: { make: makeTree, pose: treePose, view: makeTreeView },
  s_wing: { make: makeWing, pose: wingPose, view: makeWingView }, s_clock: { make: makeClock, pose: clockPose, view: makeClockView }, s_king: { make: makeKing, pose: kingPose, view: makeKingView },
  z_gate: { make: makeGate, pose: gatePose, view: makeGateView }, z_bell: { make: makeBell, pose: bellPose, view: makeBellView }, z_king: { make: makeFog, pose: fogPose, view: makeFogView },
  i_yeti: { make: makeYeti, pose: yetiPose, view: makeYetiView }, i_lava: { make: makeLava, pose: lavaPose, view: makeLavaView }, i_twin: { make: makeTwin, pose: twinPose, view: makeTwinView }, w_crab: { make: makeCrab, pose: crabPose, view: makeCrabView }, w_fish: { make: makeFish, pose: fishPose, view: makeFishView }, w_sea: { make: makeSea, pose: seaPose, view: makeSeaView } }; // 左边是图名；boss 是树心守卫
export const kitOf = (f) => (f && !f.B?.sh && KITS[f.pic]) || null; // sh：影子试炼里的影子，不是大王
