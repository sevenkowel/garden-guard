// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { skinFile } from '../../web/art.js';
export const sampleArt = (s, attack = false) => skinFile(`${s.key}_${s.plant}`, attack ? 'breath' : 'idle');
export const sampleLine = (s, kind, i = 0) => ({ text: s[kind][i], url: `/sprites/voice/samples/s_${s.key}_${kind}${i}.mp3` });
