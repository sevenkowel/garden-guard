import { skinFile } from '../art.js';
export const sampleArt = (s, attack = false) => skinFile(`${s.key}_${s.plant}`, attack ? 'breath' : 'idle');
export const sampleLine = (s, kind, i = 0) => ({ text: s[kind][i], url: `/sprites/voice/samples/s_${s.key}_${kind}${i}.mp3` });
