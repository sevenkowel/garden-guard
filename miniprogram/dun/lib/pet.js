// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说的宠物（12-31，第一步只有小狐狸）：有哪几只、本事、加什么、存档怎么推。只算数，Node 里能测（scripts/test-dun-pet.mjs）
//   三个职业共用：记录是 dn:pet 事件，不写 c（那是职业），宠物写在 x，做什么写在 op。认不得的 op、认不得的宠物一律跳过不报错，也不删，换回旧版再换回来还在
//     own 领到（同一只只认第一条）、on 带上（一次一只）、off 收起来。第二步的点心写 { op: 'feed', x, ref: 哪件任务 }，同一件任务只算一次，位置在 q.feed，现在只留着不用
export const PETS = {
  fox: { n: '小狐狸', full: '雾尾小狐', at: 5, npc: 'granny', fx: { spd: 2 }, fxText: '跑步 +2%', skill: '闻暗门', say: '打完一间，哪个罐子后面藏着暗门，它一闻就知道', why: '它跑得快，你也跟着轻快一点', img: 'pet_fox' },
};
export const petOf = (events) => {
  const own = {}; let on = null; const feed = {}; const l = (events || []).filter((e) => e?.key === 'dn:pet' && Object.prototype.hasOwnProperty.call(PETS, e.x)).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  for (const e of l) { if (e.op === 'own' && !own[e.x]) { own[e.x] = { day: e.day || null }; on = e.x; } else if (e.op === 'on' && own[e.x]) on = e.x; else if (e.op === 'off' && on === e.x) on = null; else if (e.op === 'feed' && e.ref != null) (feed[e.x] ??= {})[e.ref] = 1; }
  return { own, on, n: Object.keys(own).length, feed, fx: on ? PETS[on].fx : {} };
};
// 做一件事 → 要记的那条（不行就是 null）
export const petEvent = (p, op, x) => { const P = PETS[x]; if (!P || !['own', 'on', 'off'].includes(op)) return null; if (op === 'own' ? p.own[x] : !p.own[x] || (op === 'on') === (p.on === x)) return null; return { key: 'dn:pet', op, x, label: `雾海传说：${{ own: '领到', on: '带上', off: '收起' }[op]}${P.n}` }; };
