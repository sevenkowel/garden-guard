// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 每节五步：先猜、拆开看、跟着做、独立用、教同桌。课后的新题由普通答题页接手。
import { tryModel } from './models.js';
import { playBoard } from './boards.js';
import { courseOf, shuffled } from './courses.js';
import { askArt } from '../../web/lessons.js';

const scene = (K, art = K.L.art) => `<img class="cw-scene" src="${K.img(art)}" data-fill="cover" alt="">`;
export const speaker = (K, text, friend = false) => `<div class="cw-chat"><img src="${K.img(friend ? 'plants/' + K.me : 'study/owl_teacher_explain')}" alt=""><span>${K.esc(text)}</span></div>`;
const replay = '<button class="cw-replay" data-l="listen">再听一遍</button>';

// 12-28 起的教案（带 do 的，g1.js～g5.js、curio.js）：第三步是动手板（boards.js），伙伴的错法、回家考的问题都是这一节专门写的
//   一、二年级的话要短，题目、选项、线索都会自动读（shell.js 的 low）
function plan2(info, c) {
  const [ask0, answer, other] = c.opener; const en = !!c.audio; const [t0] = c.practice;
  const L = { ...info, got: [[info.sub, c.rule]], ask: c.ask };
  const picOr = (K, text) => (c.pic ? `<div class="cw-board pic">${c.pic}</div>` : scene(K)) + (text ? speaker(K, text) : '');
  const STEPS = [
    K => {
      K.quiet = en; K.head('先想想 · 猜错也没关系', ask0);
      const draw = () => K.ex((c.pic ? picOr(K) : scene(K, askArt(L))) + (en ? `<div class="cl-two">${replay}<button class="cw-replay" data-l="read">看文字</button></div>${K.G.readMode ? speaker(K, c.audio) : ''}` : ''));
      draw();
      if (en) {
        if (!K.G.readMode) K.delay(() => K.voice(c.audio), 300);
        K.onClick(k => { if (k === 'listen') K.voice(c.audio); if (k === 'read') { K.G.readMode = true; K.save(); draw(); } });
      }
      const options = shuffled([answer, other]);
      K.pick(options.map(x => [x, true]), n => { K.G.guess = options[n]; K.next(); });
      if (en) K.later?.(3400, [ask0, ...options].join('。'));
    },
    K => {
      K.head(en ? '一句话，拆成两块' : '跟老师找线索', en ? c.audio : c.look || '点开两张卡片，找找线索');
      const seen = new Set(); let spoke = false;
      const draw = () => {
        K.ex((c.pic && !en ? `<div class="cw-board pic">${c.pic}</div>` : '') + `<div class="cw-model">${c.clues.map(([title, body], n) => `<button class="cw-flip ${seen.has(n) ? 'open' : ''}" data-l="clue${n}"><b>${title}</b><span>${seen.has(n) ? body : '点开看看 ›'}</span></button>`).join('')}</div>` +
          (seen.size === c.clues.length ? speaker(K, (K.G.guess === answer ? '你猜对了。' : '和你猜的不一样吧？') + c.rule) : '') + (en ? replay : ''));
        if (seen.size === c.clues.length) K.btn('我来试一试');
      };
      K.onClick(k => {
        if (k === 'listen') K.voice(c.audio);
        if (k === 'ok' && seen.size === c.clues.length) K.next();
        const m = /^clue(\d)$/.exec(k); if (!m) return;
        const n = Number(m[1]); seen.add(n); K.sfx.tap(); draw();
        K.readItem?.(c.clues[n].join('。') + (!spoke && seen.size === c.clues.length ? '。' + c.rule : '')); if (seen.size === c.clues.length) spoke = true;
      });
      draw();
    },
    K => playBoard(K, c.do),
    K => {
      K.head('独立挑战', t0.q);
      K.ex((t0.pic ? `<div class="cw-board pic">${t0.pic}</div>` : '') + (en ? speaker(K, '先大声说一句，再点选。这里不录音。', true) : t0.pic ? '' : speaker(K, '这次自己来，慢慢想。', true)));
      const done = () => { if (t0.voice) K.voice(t0.voice); K.say(K.misses ? '你自己改对了' : '这次你独立做到了', t0.why, { b: '去当小老师' }); };
      if (t0.type === 'num') { K.pad(v => { if (v === t0.a) done(); else K.note(K.misses ? t0.why + ' 再算一遍试试。' : c.rule); }); return; }
      const pick = () => K.pick(shuffled(t0.opts.map(x => [x, x === t0.a, t0.mean?.[x] || c.rule])), done);
      if (en) K.speak(pick); else pick();
    },
    K => {
      K.head('当小老师', '伙伴哪里没弄明白？', `伙伴说，${c.mistake}你怎么教他？`);
      K.ex(speaker(K, c.mistake, true));
      K.pick(shuffled([[c.correction, true], [c.distractor, false, c.rule]]), () => K.say('伙伴听懂了', c.correction + '。', { b: '回顾今天这节课' }));
    },
  ];
  return { L, STEPS };
}

export function lessonPlan(info) {
  const c = courseOf(info.id);
  if (c.do) return plan2(info, c);
  const { opener, clues, rule, audio, mistake, correction, distractor } = c;
  const [question, answer, other] = opener;
  const en = !!audio;
  const L = { ...info, got: [[info.sub, rule]], ask: `有人说“${mistake}”你会怎么解释？` };
  const STEPS = [
    K => {
      K.head('先想想 · 猜错也没关系', question);
      const draw = () => K.ex(scene(K) + (en ? `<div class="cl-two">${replay}<button class="cw-replay" data-l="read">看文字</button></div>${K.G.readMode ? speaker(K, audio) : ''}` : speaker(K, '选一个你觉得最合适的答案，我们一起找理由。')));
      draw();
      if (en) {
        if (!K.G.readMode) K.delay(() => K.voice(audio), 300);
        K.onClick(k => { if (k === 'listen') K.voice(audio); if (k === 'read') { K.G.readMode = true; K.save(); draw(); } });
      }
      const options = shuffled([answer, other]);
      K.pick(options.map(x => [x, true]), n => {
        K.G.guess = options[n];
        K.next();
      });
    },
    K => {
      K.head(en ? '一句话，拆成两块' : '跟老师找线索', en ? audio : question);
      const seen = new Set();
      const draw = () => {
        K.ex(`<div class="cw-model">${clues.map(([title, body], n) => `<button class="cw-flip ${seen.has(n) ? 'open' : ''}" data-l="clue${n}"><b>${K.esc(title)}</b><span>${seen.has(n) ? K.esc(body) : '点开看看 ›'}</span></button>`).join('')}</div>` +
          (seen.size === clues.length ? speaker(K, (K.G.guess === answer ? '你猜对了。' : '再看一眼这两条线索。') + rule) : '') + (en ? replay : ''));
        if (seen.size === clues.length) K.btn('我来试一试');
      };
      K.onClick(k => {
        if (k === 'listen') K.voice(audio);
        if (k === 'ok' && seen.size === clues.length) K.next();
        if (/^clue[01]$/.test(k)) { seen.add(Number(k.slice(-1))); K.sfx.tap(); draw(); }
      });
      draw();
    },
    K => {
      if (tryModel(K)) return;
      if (info.id === 'c4a7') {
        const pairs = [['排队时背几个单词，我很（ ）时间。', '珍惜', '时间用过去就回不来了。'],
          ['借来的书不折角，这叫（ ）书本。', '爱惜', '不折角，是在保护书本。']];
        const fill = i => {
          const [line, word, tip] = pairs[i];
          K.head('一起做 · 换个词读一读', line);
          K.ex(speaker(K, '珍惜和爱惜都说得通吗？试着读一读，选更自然的那个。', true));
          K.pick(shuffled([answer, other].map(w => [w, w === word, tip])), () =>
            K.say(word + (i ? '书本' : '时间'), tip, i ? { b: '换一道，自己来' } : { b: '再换一句', go: () => fill(1) }));
        };
        fill(0); return;
      }
      K.head('一起做 · 找到理由', en ? '先试着说一遍，再按顺序拼出刚才听到的句子' : question);
      if (en) {
        const parts = shuffled(clues.map(([x]) => x)); const got = [];
        const draw = () => {
          K.ex(speaker(K, answer, true) + `<div class="cl-slot">${got.map(x => K.esc(x)).join(' ') || '<i>先说前半句</i>'}</div>${replay}`);
          K.foot(`<div class="nq-ops">${parts.map((x, i) => `<button class="nq-op" data-l="part${i}" ${got.includes(x) ? 'disabled' : ''}>${K.esc(x)}</button>`).join('')}</div>`);
        };
        K.onClick(k => {
          if (k === 'listen') { K.voice(audio); return; }
          const x = parts[Number(k.slice(-1))];
          if (x !== clues[got.length][0]) { K.note(clues[got.length][1]); return; }
          got.push(x); K.tip(''); draw();
          if (got.length === clues.length) { K.voice(audio); K.say('连起来读一遍', audio, { b: '换个词试试' }); }
        });
        draw(); return;
      }
      K.ex(speaker(K, clues[0][1] + " " + clues[1][1]));
      K.pick(shuffled([[answer, true], [other, false, rule]]), () => K.say('找到理由了', rule, { b: '换一道，自己来' }));
    },
    K => {
      const task = c.practice[0];
      K.head('独立挑战', task.q);
      if (en) K.ex(speaker(K, '先大声说一句，再点选缺少的词。这里不录音。', true));
      else K.ex(scene(K));
      const done = () => {
        if (task.voice) K.voice(task.voice);
        K.say(K.misses ? '你自己改对了' : '这次你独立做到了', task.why, { b: '去当小老师' });
      };
      if (task.type === 'num') K.pad(v => {
        if (v === task.a) { done(); return; }
        K.note(K.misses ? task.why + ' 试着重新算一遍。' : rule);
      });
      else {
        const pick = () => K.pick(shuffled(task.opts.map(x => [x, x === task.a, task.mean?.[x] ? `${x} 的意思是“${task.mean[x]}”。再读一次题目。` : rule])), done);
        if (en) K.speak(pick); else pick();
      }
    },
    K => {
      K.head('当小老师', '伙伴哪里没弄明白？先讲给它听，再选一句。');
      K.ex(speaker(K, mistake, true));
      K.pick(shuffled([[correction, true], [distractor, false, rule]]), () => K.say('伙伴听懂了', correction + '。', { b: '回顾今天这节课' }));
    },
  ];
  return { L, STEPS };
}
