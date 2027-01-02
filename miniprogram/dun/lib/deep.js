// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：地上上下能走多宽，只有这一个数（27-1-2，TAI-116）。规则里 y 是 0（最里，贴着草丛、栏杆）～ YM（最外）。别处不许再手写 98、100、92 这种最外边的数
//   夹住上下位置：写 YM - 几；大概在正中、在三分之一这种：写 老数 * HY；随机落点：写 起点 + R() * (YM - 两头留多少)
//   主角打得到的上下范围跟着 HY 放宽（写 abs(f.y - h.y) / HY < 几）；怪打人的、地上的圈、挡路的（24 那种）不放，画多大就是多大
export const YM = 98; export const HY = YM / 98;
// 并排过来的浪、铁栅栏（大王用）：一排几条、第几条在哪儿。地越宽条数越多，两条之间还是那么密，只有空出来的那条能躲
export const WN = 4 + Math.round((YM - 98) / 25); export const waveY = (i) => 14 + i * ((YM - 23) / (WN - 1)); export const TEETH = Array.from({ length: WN }, (_, i) => 16 + i * ((YM - 29) / (WN - 1)));
