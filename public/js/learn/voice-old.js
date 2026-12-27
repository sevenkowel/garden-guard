// 由 node scripts/voice-old.mjs 生成，别手改：台词改了字、录音还是旧词的，先不出声，只冒气泡。重录以后再跑一次就清掉
export const VOICE_OLD = new Set('shield_in1'.split(' '));
// 传声音文件的地址，问它是不是旧词
export const isOldVoice = (url) => VOICE_OLD.has(url.replace(/^.*\/voice\/(line\/)?/, '').replace(/\.mp3$/, ''));
