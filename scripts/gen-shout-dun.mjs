// 雾海传说的喊话（12-29，剑客全套；格斗家先三招，键是 f_ 开头，换一个嗓子）：public/js/dun/shout.js 的 LINES → public/audio/dun2/v_*.mp3（要传服务器），每句多长写进 shout-voice.js
// 用法：node scripts/gen-shout-dun.mjs [--dry]；改过的词或声音才重录。花钱的：先 --dry 看要多少
//   换声音试听：TRY=qingcang,yizhipiannan node scripts/gen-shout-dun.mjs → scripts/mini-test/out/shout/<音色>_<键>.mp3，不动游戏里的
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { root, voiceId, billChars, yuan, runAll } from './doubao-tts.mjs';
const src = fs.readFileSync(path.join(root, 'public/js/dun/shout.js'), 'utf8').replace(/^import .*$/mg, ''); const { LINES, VER } = await import(`data:text/javascript,${encodeURIComponent(src)}`);
const out = path.join(root, 'public/audio/dun2'); const idxF = path.join(root, 'scripts/shout-index.json'); const idx = fs.existsSync(idxF) ? JSON.parse(fs.readFileSync(idxF, 'utf8')) : {};
const VOICE = { yangguangqingnian: [1.0, -1], qingcang: [1.05, 0], yizhipiannan: [1.08, 0] }; const MAIN = 'yangguangqingnian'; const FIST = 'qingcang'; const who = (k) => (k[1] === '_' ? FIST : MAIN);
// 掐头去尾，压一压动态，听着有劲、每句一样响
const AF = 'silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,afade=t=in:d=0.03,areverse,highpass=f=110,acompressor=threshold=-20dB:ratio=4:attack=4:release=90:makeup=5,loudnorm=I=-15:TP=-1.5:LRA=7,aresample=24000,afade=t=in:d=0.008';
const mood = (k) => (k === 'chg' ? '憋着一口气使劲，声音从低往上顶' : k === 'atk' ? '挥剑使劲时短促地喊一声，不超过半秒' : k === 'hurt' ? '突然被打到，短短地闷哼一声' : ['ko', 'won', 'boss'].includes(k) ? '打斗中喘着气说，精神很足' : '正在挥剑出招，短促有力地喊出来，咬字清楚，尾音干脆收住');
const v = (who, k) => ({ vid: voiceId(`male_${who}`), speed: VOICE[who][0], pitch: VOICE[who][1], instr: k[1] === '_' ? '十八九岁的少年格斗家，嗓门厚实、有劲，动作游戏里的战斗配音。出招时从丹田里爆喝出来，短促、咬字清楚，尾音干脆收住。不要播音腔，不要拖长' : `十七八岁的少年剑客，热血、干净的嗓子，动作游戏里的战斗配音。${mood(k)}。不要播音腔，不要拖长`, af: AF });
const all = Object.entries(LINES).flatMap(([k, l]) => l.map((text, i) => ({ k, id: `${k}${i + 1}`, text }))); const tries = (process.env.TRY || '').split(',').filter((x) => VOICE[x]);
const tdir = path.join(root, 'scripts/mini-test/out/shout'); if (tries.length) fs.mkdirSync(tdir, { recursive: true });
const mk = (j, who, dst) => { const q = v(who, j.k); const text = `[shouting]${j.text}`; return { name: j.id, text, v: q, dst, sig: `${q.vid}|${q.speed}|${q.pitch}|${q.instr}|${q.af}|${text}` }; };
const jobs = tries.length ? tries.flatMap((w) => all.filter((j) => ['s8x1', 's31', 'atk1', 'guarded1', 'ultcut1', 'f_ult1'].includes(j.id)).map((j) => mk(j, w, path.join(tdir, `${w}_${j.id}.mp3`)))) : all.map((j) => mk(j, who(j.k), path.join(out, `v_${j.id}${VER}.mp3`))).filter((j) => idx[j.name] !== j.sig || !fs.existsSync(j.dst));
const bill = jobs.reduce((a, j) => a + billChars(j.text), 0); console.log(`喊话：要生成 ${jobs.length} 句，约 ${bill} 计费字符，约 ${yuan(bill)} 元`); if (process.argv.includes('--dry')) process.exit(0);
const lenOf = (f) => Math.round(1000 * execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const done = (j) => { if (!tries.length) idx[j.name] = j.sig; }; const r = await runAll(jobs, { kbps: 48, done }); let left = jobs;
// 豆包每次念的快慢不一样：说得太赶的（招名一个字不到 0.18 秒）放慢重录，最多两回
for (const k of [0.86, 0.75]) { left = left.filter((j) => fs.existsSync(j.dst) && !/^(atk|hurt|chg)/.test(j.name) && lenOf(j.dst) < 180 * [...j.text.replace(/\[.*?\]|[！，]/g, '')].length); if (!left.length) break; console.log(`太赶，重录：${left.map((j) => j.name).join(' ')}`); await runAll(left.map((j) => ({ ...j, v: { ...j.v, speed: j.v.speed * k } })), { kbps: 48, done }); }
if (!tries.length) { fs.writeFileSync(idxF, JSON.stringify(idx, null, 1)); const len = {}; for (const j of all) { const f = path.join(out, `v_${j.id}${VER}.mp3`); if (fs.existsSync(f)) len[j.id] = lenOf(f); }
  fs.writeFileSync(path.join(root, 'public/js/dun/shout-voice.js'), `// node scripts/gen-shout-dun.mjs 写的，别手改：每句多少毫秒\nexport const SHOUTS = ${JSON.stringify(len)};\n`); console.log(Object.entries(len).map(([k, m]) => `${k} ${m}`).join('  ')); }
console.log(`成功 ${r.ok} 句，失败 ${r.fail} 句`); process.exit(r.fail ? 1 : 0);
