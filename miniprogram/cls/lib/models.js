// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 单位格、计数条都按真实数量排列。只在孩子确认时才判断，允许来回试。
const row = (n, text = '', alt = false) =>
  `<div class="cw-cells ${alt ? 'alt' : ''}">${`<span>${text}</span>`.repeat(n)}</div>`;
const models = {
  '4a6': {
    goal: '90 粒种子，每袋装 21 粒。试试最多能装满几袋？',
    actions: ['拆一袋', '装一袋'], max: 4, target: 4,
    view: n => row(n, 21) + `装满 ${n} 袋，还剩 ${90 - n * 21} 粒`,
    help: '剩下的种子够不够再装 21 粒？', why: '4 袋装了 84 粒。剩 6 粒，不够再装一袋。',
  },
  '4a7': {
    goal: '给 20 朵花画条形图，每格表示 5 朵。应该画到哪一格？',
    actions: ['减一格', '加一格'], max: 6, target: 4,
    view: n => row(n, 5) + `${n} 格 × 每格 5 朵 = ${5*n} 朵`,
    help: '对照目标 20 朵，多了就减一格，少了就加一格。', why: '4 个 5 是 20。每格代表的数量要先看清。',
  },
  '4b7': {
    goal: '让花盆从第 2 格移到第 6 格，看看需要几步。',
    actions: ['向左一步', '向右一步'], max: 5, target: 4,
    view: n => `<div class="cw-cells">${Array.from({ length: 7 }, (_, i) => `<span>${i === n+1 ? '盆' : i+1}</span>`).join('')}</div>走了 ${n} 步，现在在第 ${2+n} 格`,
    help: '起点不算一步，对准第 6 格。', why: '从 2 到 6，一共移动了 6 − 2 = 4 格。',
  },
  '4b8': {
    goal: '把下篮的苹果移到上篮，试着让两篮一样多。',
    actions: ['还回一个', '移一个'], max: 4, target: 2,
    view: n => row(6+n) + `上篮 ${6+n} 个` + row(10-n,'',true) + `下篮 ${10-n} 个`,
    help: '比较两行的长度，长的那行还可以分给短的。', why: '移动两个，上下各有 8 个。合起来仍然有 16 个。',
  },
  '4b9': {
    goal: '一共 5 只，怎样换成 16 条腿？每格里写着一只动物的腿数。',
    actions: ['换回鸡', '换成兔'], max: 5, target: 3,
    view: n => row(5-n,2) + `鸡 ${5-n} 只` + row(n,4,true) + `兔 ${n} 只，共 ${10+2*n} 条腿`,
    help: '每换成一只兔子，多出两条腿。', why: '多出的 6 条腿，是 3 只兔子各多出的 2 条腿。',
  },
  fence: {
    goal: '围栏总长保持 12 格。换个围法，让里面正好有 8 个方格。',
    actions: ['变窄', '变宽'], max: 2, target: 1,
    view: n => row(5-n).repeat(n+1) + `长 ${5-n} 格，宽 ${1+n} 格，面积 ${(5-n)*(n+1)} 格`,
    help: '一排有几格？有几排？试着换一种宽度。', why: '5 × 1 和 4 × 2 都用 12 段围栏，里面却相差 3 格。',
  },
  mirror: {
    goal: '纸对折两次，打一个穿透的小孔。把纸全部展开，看孔怎么变。',
    actions: ['折回去', '展开一次'], max: 2, target: 2,
    view: n => row(n ? 2 : 1, '○').repeat(n === 2 ? 2 : 1) + `还有 ${4 >> n} 层，能看到 ${2 ** n} 个孔`,
    help: '还有纸叠在一起，再展开一次。', why: '每展开一次，孔就翻倍。1 个变 2 个，2 个再变 4 个。',
  },
  teams: {
    goal: '7 颗豆子，每两颗一组。最少再加几颗，才能正好配完？',
    actions: ['拿走一颗', '加一颗'], max: 2, target: 1,
    view: n => row(Math.floor((7+n)/2),'●●') + `${7+n} 颗，配成 ${Math.floor((7+n)/2)} 对，剩 ${(7+n)%2} 颗`,
    help: '给落单的那一颗找个伴就够了。', why: '添一颗能配成四对。添两颗，它们自己成对，还会剩一颗。',
  },
};
export function tryModel(K) {
  const m = models[K.L.id];
  if (!m) return false;
  let n = 0;
  K.head('一起做 · 动手试一试', m.goal);
  function draw() {
    K.ex(`<div class="cw-board ${K.L.id === 'fence' ? 'cw-fence' : ''}" aria-live="polite">${m.view(n)}</div><div class="cl-two">${m.actions.map((t,i) =>
      `<button class="cw-replay" data-l="move${i}" ${n === (i ? m.max : 0) ? 'disabled' : ''}>${t}</button>`).join('')}</div>`);
  }
  K.onClick(key => {
    if (key === 'ok') {
      if (n === m.target) K.say('你摆出来了', m.why, { b: '换一道，自己来' });
      else K.note(m.help);
    } else if (key === 'move0' || key === 'move1') {
      n = Math.min(m.max, Math.max(0, n + (key === 'move1' ? 1 : -1)));
      K.tip(''); K.sfx.tap(); draw();
    }
  });
  draw(); K.btn('摆好了'); return true;
}
