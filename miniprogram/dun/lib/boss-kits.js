// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 有自己的打法、整张画的姿势的大王（12-30）。加一个大王：写 boss-<名字>.js（规则）、-pose.js（时间表）、-view.js（道具和烟）、-art.js（切图脚本写的），这里加一行，别的文件都不用动
//   没写进来的大王照旧用零件拼的老画法。要交哪些图、怎么切、怎么测：docs/功能/大王接入.md
import { makeMush } from './boss-mush.js'; import mushPose from './boss-mush-pose.js'; import { makeMushView } from './boss-mush-view.js';
export const KITS = { f_mush: { make: makeMush, pose: mushPose, view: makeMushView } };
export const kitOf = (f) => (f && !f.B?.sh && KITS[f.pic]) || null; // sh：影子试炼里的影子，不是大王
