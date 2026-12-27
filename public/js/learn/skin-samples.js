export const sampleArt = (s, attack = false) => `/sprites/skins/${s.key}_${s.plant}_${attack ? 'breath' : 'idle'}.webp`;
export const sampleLine = (s, kind, i = 0) => ({ text: s[kind][i], url: `/sprites/voice/samples/s_${s.key}_${kind}${i}.mp3` });
