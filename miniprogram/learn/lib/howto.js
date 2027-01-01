// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 「怎么玩」四步图解（2026-12-23）：对战、一起守、冒险、地下城、棋局共用。先看图再读字：一步一张图、一个词、一句短话。
// 图是 scripts/howto-scenes.py 用现成素材拼的（/sprites/howto/<玩法><第几步>_v2.webp），一张只讲一个动作，主角在 360 宽的手机上至少 60 点。
// 更细的规则收在「更多规则」里，点开才看。第一次玩自动弹一次（各玩法自己判断，看过记 S.markGuide(`how_${kind}`)）。
import * as S from '../../web/store.js';
import { modal } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { BATTLE } from '../../web/data.js';
import { DUAL } from '../../web/maps.js';
import { DUN_HOW, dunPic } from '../../web/dun-how.js';

const V4 = new Set(['battle1', 'battle2', 'battle3', 'battle4', 'coop1', 'coop2', 'coop3', 'coop4', 'adv3', 'chess1', 'chess2', 'chess3', 'chess4']); const picOf = (n) => `${n}${V4.has(n) ? '_v4' : '_v2'}`; // 2027-01-01 全部用新主角、新怪重拼过；_v4 是带弹弓小豆的。换图要存新名字，和 howto-scenes.py 里的名单一样
const HOWS = {
  battle: { title: '对战怎么玩', steps: [['选卡', '带上最喜欢的卡'], ['种下', '种在小路旁边'], ['三选一', '升级时挑一张卡'], ['守住', `守住 ${BATTLE.waves} 波就赢`]],
    more: ['坚果会派小坚果上路，拦住怪物跟它打', '稀有以上的卡有元素效果（火点燃、冰减速、电连锁……），史诗以上还有专属绝招', '特定的卡放在一起能凑成羁绊，开局自动生效', `每天换一张地图；周六、周日有两条路一起来怪物，奖励 ×${DUAL.reward}`, '打倒怪物攒经验，升级时 3 张卡选 1 张', '19 点以后是夜袭局，奖励更多', '今天做的任务种类越多，开局能多选几次'] },
  coop: { title: '怎么一起守', steps: [['各守一路', '一人守好一条路'], ['共用的心', '谁漏了都会掉'], ['送卡', '升级时能送给对方'], ['一起赢', '两边都守住才算赢']],
    more: ['两边都守住这一波，才一起开下一波', `每局能送 ${BATTLE.coopGifts} 次卡`, `一起守住 ${BATTLE.waves} 波，每人多拿 ${BATTLE.coopWinSun} 阳光`] },
  adv: { title: '冒险怎么玩', steps: [['选关', '从第 1 关开始'], ['做动作', '照着图动起来'], ['发射', '做一下，打一下'], ['拿星星', '守住房子拿星星']],
    more: ['三颗星：守住房子、最多掉 1 颗心、完成这一关的小挑战', '有的怪物只怕一种动作，看它头上的图', '出战植物升级以后，伤害更高', 'Boss 会换弱点，跟着图换动作'] },
  dg: { title: '地下城怎么玩', pic: 'dgr', steps: [['走位', '拖着走，自己会打'], ['躲红圈', '亮了就赶快走开'], ['选祝福', '打完一间三选一'], ['挑门', '走进去拿奖励']],
    more: ['进一次用 1 把学习钥匙；做学习任务、课堂练习能拿钥匙', '一共 3 层，最后是 Boss；倒下一次还能再站起来', '石碑那扇门才有题，答对升祝福，不想答就不进', '站着打得快，走着打得慢', '同一套装备穿 2 件就有加成', '不要的装备能分解成强化石，用来强化别的装备'] },
  chess: { title: '棋局怎么玩', steps: [['买卡', '点商店里的卡'], ['摆阵', '坦克前排，射手后排'], ['合成', '3 张一样的升一星'], ['开战', '头像发光，点它放大招']],
    more: ['开打后能浇水回血、点一只怪落雷，一场各一次', '有空位，买来的卡自己上场；拖动可以换位置', '每种卡数量有限，输了花园会掉血', '每局有 3 个主打羁绊，凑得多能升第 2 档', '第 2、4、6 回合挑一个强化', '双数回合打兄弟留下的阵容'] },
};

// 雾海传说：第一次是画在游戏里的（dun/first.js），这里只给设置里重看；看完不记 how_dun，不然还没玩过的孩子先在设置里看了一眼，进去就不让选人了
HOWS.dun = DUN_HOW;

// extra：放在图下面的内容（对战的今日战场、加成、这周地图）；onClick：extra 里按钮的点击
export function openHow(kind, { extra = '', who = '', onClick = null, onClose = null } = {}) {
  const h = HOWS[kind];
  const m = modal(`<h3>${h.title}</h3>
    <div class="hw-grid">${h.steps.map(([t, sub], i) => `<div class="hw-step"><img class="hw-pic" src="${who ? dunPic(who, i + 1) : `/sprites/howto/${picOf(`${h.pic || kind}${i + 1}`)}.webp`}" width="480" height="320" alt="" draggable="false"><b><i class="hw-n">${i + 1}</i>${t}</b><small>${sub.replace('|', '')}</small></div>`).join('')}</div>
    ${extra}
    <button class="hw-more" data-h="more">更多规则 ›</button>
    <ol class="hw-ol" hidden>${h.more.map((t) => `<li>${t}</li>`).join('')}</ol>
    <div class="modal-foot"><button class="btn big block" data-h="ok">知道了</button></div>`, { close: true, wide: true, className: 'hw-modal', onClose: () => { if (kind !== 'dun') S.markGuide(`how_${kind}`); onClose?.(); } });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.h === 'ok') { sfx.tap(); m.close(); return; }
    if (b.dataset.h === 'more') { sfx.tap(); m.el.querySelector('.hw-ol').hidden = false; b.hidden = true; return; }
    onClick?.(b);
  });
  return m;
}
