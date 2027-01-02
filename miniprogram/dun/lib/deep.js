// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：地上上下能走多宽，只有这一个数（27-1-2，TAI-116）。规则里 y 是 0（最里，贴着草丛、栏杆）～ YM（最外）。别处不许再手写 98、100、92 这种最外边的数
//   夹住上下位置：写 YM - 几；大概在正中、在三分之一这种：写 老数 * HY；随机落点：写 起点 + R() * (YM - 两头留多少)
//   主角打得到的上下范围跟着 HY 放宽（写 abs(f.y - h.y) / HY < 几）；怪打人的、地上的圈、挡路的（24 那种）不放，画多大就是多大
export const YM = 149; export const HY = (YM - 6) / 92; /* 两头各有几个像素站不到，照真的能站的那一段算 */
// 普攻出手时先往怪那排挪一步：挪多快、多远以内的怪才挪过去、跟自己这一下的够得着比（SB）；地宽了挪得快一点，真的够得着的上下范围就不用放满（YB），打中时看着是贴着的
//   只有普攻会挪。改了跑 sim-dun-aim.mjs：十二种武器打中几成不许比以前低，打中时上下也别差太远
const W9 = (HY - 1) / 0.554; export const SLIDE = 170 + 290 * W9; export const SLR = 46 + 4 * W9; export const SB = 1.25 * W9; export const YB = 1 - 0.22 * W9;
// 并排过来的浪、铁栅栏（大王用）：一排几条、第几条在哪儿。地越宽条数越多，两条之间还是那么密，只有空出来的那条能躲
export const WN = 4 + Math.round((YM - 98) / 25); export const waveY = (i) => 14 + i * ((YM - 23) / (WN - 1)); export const TEETH = Array.from({ length: WN }, (_, i) => 16 + i * ((YM - 29) / (WN - 1)));
// 画面（27-1-2 主人选的「丙」）：人、怪、大王、宠物、掉的东西这一层整个画小一点（MAN），背景照原来的大小；规则里的远近、伤害范围都没动
//   EDGE 最外那条边在屏幕多高（两层在这条线上对齐，和以前一样）；UP 路面往上长多少；footY 人那层 y 处的脚，换到没缩放的屏幕上是多高（弹框、大王出场这种不跟着缩的东西用）
export const MAN = 0.92; export const EDGE = 266 + 98 * 1.04; export const UP = (YM * MAN - 98) * 1.04; export const footY = (y) => EDGE - MAN * 1.04 * (YM - y);
