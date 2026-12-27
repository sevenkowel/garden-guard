// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 重画成自己角色的图从这里换上（2.34 原创版，任务单 docs/design/2026-12-28-出图任务单-原创角色（给codex）.md）
//   小游戏的图（play/）只有一张，没有 _b
//   新图不盖旧图（线上的旧版还在用旧名字），存成 <原名>_own.webp、<原名>_own_b.webp；
//   切图脚本 python3 scripts/ship-own.py 切好一对就把名字写进下面这一行，全站跟着换；没写进来的照旧用老图
export const OWN_ART = new Set([]);
// 图的地址（/sprites/plants/pea.webp、plants/pea_b、对战里只写名字的 zombie_cone 都认）→ 有新图就换成新图的地址
export function ownArt(u) {
  if (!OWN_ART.size || typeof u !== 'string') return u;
  const m = /^(.*?)(?:(plants|zombies|battle|play)\/)?([a-z0-9_]+?)(_b)?(\.webp)?$/.exec(u); if (!m) return u;
  return OWN_ART.has(`${m[2] || 'battle'}/${m[3]}`) ? `${m[1]}${m[2] ? `${m[2]}/` : ''}${m[3]}_own${m[4] || ''}${m[5] || ''}` : u;
}
