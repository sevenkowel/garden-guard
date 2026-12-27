// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 怪物词缀 / 技能的小徽章和「第一次见到」的提示（2026-12-06）：棋局用（每日对战画在画布上，自己有一份）
// 同一个词缀在不同玩法里效果略有不同，看过没有按玩法分开记（profile.seenFoe 里存「玩法:key」）
import * as S from '../../web/store.js';
import { foeBadge } from './foetext.js';

// 一只怪身上的徽章（金边词缀、紫边技能、红边 Boss 技能），正式徽章图出来前是「彩色圆 + 一个字」
export function foeBadges(keys, mode) {
  const list = (keys || []).map((k) => foeBadge(k, mode)).filter(Boolean);
  if (!list.length) return '';
  return `<span class="foe-bdgs">${list.map((b) => (b.img ? `<img class="foe-bdg pic" src="${b.img}" alt="" draggable="false">` : `<i class="foe-bdg ${b.kind}" style="background:${b.color}">${b.ch}</i>`)).join('')}</span>`;
}
// 这只怪的所有徽章 key（词缀、技能、Boss 技能）
export const foeKeys = (u) => [...(u.aff || []), ...(u.skill ? [u.skill] : []), ...(u.bossSk || [])];

// 12-23 起不再弹框：没见过的写在棋盘下面那一条，开打就算见过
const seenList = () => { try { return S.profile()?.seenFoe || []; } catch { return []; } };
export function freshFoes(keys, mode) { const seen = seenList(); return [...new Set(keys)].filter((k) => foeBadge(k, mode) && !seen.includes(`${mode}:${k}`)); }
export function sawFoes(keys, mode) { const f = freshFoes(keys, mode); if (f.length) try { S.setProfile({ seenFoe: [...new Set([...seenList(), ...f.map((k) => `${mode}:${k}`)])] }); } catch { /* 存不上就下次再提示 */ } }
