// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 语文补充（2026-12-03）：生字（每册 4 个单元）+ 专项（反义词、近义词、量词、多音字、形近字、成语）
// 生字数据在 chinese-data.js 的 CHARS（scripts/gen_chinese.py 生成）；专项的词表在这个文件里，自己整理的，不对的告诉我改这里
import { CHARS } from './chinese-data.js';
import { pick, choice, others, shuffle, order, match, pickPairs } from './util.js';

const BOOK = { a: '上', b: '下' };
const CN = '一二三四';

// ---------- 生字：[字, 拼音, [词语]] ----------
function charGens(list, pool) {
  const allC = pool.map((x) => x[0]); const allPy = [...new Set(pool.map((x) => x[1]))]; const allW = pool.flatMap((x) => x[2]);
  const multi = list.filter((x) => x[2].some((w) => w.length === 2));
  return [
    // 看拼音选字（干扰项挑不同音的）
    () => { const [c, py] = pick(list); return choice(`读拼音，选字：<b class="lq-py">${py}</b>`, c, others(pool.filter((x) => x[1] !== py).map((x) => x[0]), c), `${c} 读 ${py}`); },
    // 看字选拼音
    () => { const [c, py, ws] = pick(list); return choice(`「${ws[0]}」的「${c}」读什么？`, py, others(allPy, py), `${c}：${py}`); },
    // 选字填空（词里挖掉这个字）
    () => { const [c, py, ws] = pick(list); const w = pick(ws); return choice(`选字填空：${w.replace(c, '（ ）')} <small class="lq-py">${py}</small>`, c, others(allC, c), `${w}`); },
    // 组词：哪个词里有这个字
    () => { const [c, , ws] = pick(list); const w = pick(ws); return choice(`「${c}」能组成哪个词？`, w, shuffle(allW.filter((x) => !x.includes(c))).slice(0, 3), `${c}：${ws.join('、')}`); },
    // 把字排成词（混进两个别的字）
    () => { const [c, py, ws] = pick(multi.length ? multi : list); const w = ws.find((x) => x.length === 2) || ws[0]; return order(`把字排成词（里面有读 <b class="lq-py">${py}</b> 的字）`, w.split(''), `${w}`, { extra: others(allC.filter((x) => !w.includes(x)), '', 2) }); },
    // 连线：字 — 拼音
    () => match('把字和拼音连起来', pickPairs(list.map(([c, py]) => [c, py])), '读一读，记一记'),
  ];
}
const charUnits = Object.entries(CHARS).flatMap(([k, all]) => {
  const g = k[0]; const b = k[1]; const per = Math.ceil(all.length / 4);
  return [0, 1, 2, 3].map((i) => {
    const list = all.slice(i * per, (i + 1) * per);
    return { id: `c${g}${b}${i + 3}`, book: BOOK[b], n: i + 3, name: `生字（${CN[i]}）`, icon: 'pencil', chars: list,
      points: [`这一组 ${list.length} 个字：会读、会组词。`], gens: charGens(list, all), bank: [] };
  }).filter((u) => u.chars.length >= 4);
});

// ---------- 专项 ----------
const P2 = (s) => s.split(' ').map((x) => x.split('/'));
// 反义词
const ANT1 = P2('大/小 多/少 上/下 左/右 前/后 高/低 长/短 黑/白 来/去 开/关 快/慢 远/近 冷/热 新/旧 好/坏 早/晚 哭/笑 进/出 东/西 南/北');
const ANT2 = P2('深/浅 胖/瘦 粗/细 轻/重 真/假 强/弱 买/卖 问/答 宽/窄 美/丑 甜/苦 干/湿 饥/饱 攻/守 胜/败 赏/罚 爱/恨 善/恶 贫/富 升/降');
const ANT3 = P2('高兴/难过 勇敢/胆小 安全/危险 简单/复杂 成功/失败 热闹/冷清 认真/马虎 喜欢/讨厌 开始/结束 进步/退步 熟悉/陌生 骄傲/谦虚 光明/黑暗 仔细/粗心 温暖/寒冷 勤劳/懒惰 诚实/虚伪 干净/肮脏 宽阔/狭窄 表扬/批评');
// 近义词
const SYN1 = P2('快乐/高兴 美丽/漂亮 著名/有名 立刻/马上 突然/忽然 仔细/认真 喜欢/喜爱 帮助/帮忙 安静/宁静 特别/特殊 好像/仿佛 办法/方法 温暖/暖和 明白/清楚 伙伴/同伴 常常/经常 希望/盼望 害怕/畏惧 保护/爱护 清晨/早晨');
const SYN2 = P2('宽阔/宽广 节约/节省 赞扬/称赞 奇怪/古怪 珍贵/宝贵 依靠/依赖 傍晚/黄昏 茂盛/茂密 敏捷/灵敏 惊讶/惊奇 鼓励/激励 疲倦/疲劳 慎重/谨慎 灿烂/绚烂 居然/竟然 增加/增添 珍惜/爱惜 寻找/寻觅 观看/观赏 勇敢/英勇');
// alt：不在表里、但也说得通的搭配（比如「认真」的反义词也可以是「粗心」），这些不能当干扰项，连线里也不能同时出现
function pairGens(pairs, word, alt = []) {
  const all = pairs.flat();
  const ok = new Set([...pairs, ...alt].flatMap(([x, y]) => [`${x}/${y}`, `${y}/${x}`]));
  const one = (flip) => { const p = pick(pairs); const [x, a] = flip ? [p[1], p[0]] : p; return choice(`「${x}」的${word}是？`, a, others(all.filter((w) => w !== x && w.length === a.length && !ok.has(`${x}/${w}`)), a), `${p[0]} — ${p[1]}`); };
  const pairsOk = () => { for (let t = 0; t < 20; t++) { const ps = pickPairs(pairs); if (!ps.some(([l], i) => ps.some(([, r], j) => i !== j && ok.has(`${l}/${r}`)))) return ps; } return pickPairs(pairs); };
  return [() => one(false), () => one(true), () => one(Math.random() < 0.5), () => match(`把${word}连起来`, pairsOk(), `${word}要成对记`)];
}
// 量词：[量词, 名词, 也说得通、不能当干扰项的量词]
const MEASURE = ['头,牛,只条', '头,大象,只', '匹,马,只头', '条,鱼,只', '条,河,', '条,裤子,件', '棵,树,', '棵,白菜,颗', '朵,花,支', '朵,白云,片', '本,书,', '支,铅笔,把', '把,伞,', '把,尺子,支条', '张,纸,片', '张,床,',
  '辆,汽车,台', '架,飞机,', '艘,轮船,条只', '座,山,', '座,桥,', '件,衣服,', '颗,星星,', '片,树叶,张', '面,镜子,块把', '面,红旗,', '口,井,', '扇,门,', '盏,灯,台', '首,诗,', '首,歌,支', '幅,画,张面', '封,信,张', '台,电视,',
  '滴,水,口片', '双,鞋,只', '双,筷子,支把', '只,小鸟,', '只,小猫,条头'].map((x) => x.split(','));
const MW = [...new Set(MEASURE.map((x) => x[0]))];
const measureGens = [
  () => { const [m, n, no] = pick(MEASURE); return choice(`一（ ）${n}`, m, shuffle(MW.filter((x) => x !== m && !no.includes(x))).slice(0, 3), `一${m}${n}`); },
  () => { const [m, n, no] = pick(MEASURE); const bad = MEASURE.filter((x) => x[0] !== m && !x[2].includes(m) && x[1] !== n); return choice(`「一${m}」后面可以接？`, n, shuffle(bad.map((x) => x[1])).slice(0, 3), `一${m}${n}`); },
  // 连线：挑四个量词各不一样、也不能互相换着用的
  () => {
    const out = [];
    for (const x of shuffle(MEASURE)) { if (out.length >= 4) break; if (out.some((y) => y[0] === x[0] || y[1] === x[1] || y[2].includes(x[0]) || x[2].includes(y[0]))) continue; out.push(x); }
    return match('把量词和事物连起来', out.map(([m, n]) => [`一${m}`, n]), out.map(([m, n]) => `一${m}${n}`).join('、'));
  },
];
// 多音字：[字, 读音1, 词1, 读音2, 词2]
const P5 = (s) => s.split('|').map((x) => x.split(' '));
const POLY1 = P5('长 cháng 长短 zhǎng 长大|乐 lè 快乐 yuè 音乐|行 xíng 行走 háng 银行|好 hǎo 好人 hào 爱好|少 shǎo 多少 shào 少年|重 zhòng 重量 chóng 重新|发 fā 发现 fà 头发|还 hái 还有 huán 归还|只 zhī 一只 zhǐ 只有|种 zhǒng 种子 zhòng 种树|空 kōng 天空 kòng 空闲|都 dōu 都是 dū 首都|觉 jué 感觉 jiào 睡觉|教 jiāo 教书 jiào 教室|数 shù 数学 shǔ 数不清|背 bèi 后背 bēi 背包|中 zhōng 中间 zhòng 打中|干 gān 干净 gàn 干活|分 fēn 分开 fèn 水分|便 biàn 方便 pián 便宜');
const POLY2 = P5('相 xiāng 互相 xiàng 照相|传 chuán 传说 zhuàn 自传|难 nán 困难 nàn 灾难|兴 xìng 高兴 xīng 兴奋|处 chù 到处 chǔ 相处|降 jiàng 降落 xiáng 投降|朝 cháo 朝代 zhāo 朝阳|假 jiǎ 真假 jià 放假|倒 dǎo 倒下 dào 倒水|更 gèng 更加 gēng 更换|当 dāng 当时 dàng 上当|为 wèi 因为 wéi 成为|应 yīng 应该 yìng 答应|转 zhuǎn 转身 zhuàn 转动|藏 cáng 躲藏 zàng 宝藏|调 tiáo 调皮 diào 调查|弹 tán 弹琴 dàn 子弹|散 sàn 散步 sǎn 散文|扇 shàn 扇子 shān 扇风|圈 quān 圆圈 juàn 猪圈');
const POLY3 = P5('卷 juǎn 卷起 juàn 试卷|曲 qū 弯曲 qǔ 歌曲|奇 qí 奇怪 jī 奇数|量 liàng 重量 liáng 测量|血 xuè 血液 xiě 流血|模 mó 模型 mú 模样|称 chēng 称呼 chèn 对称|冲 chōng 冲洗 chòng 冲着|盛 shèng 茂盛 chéng 盛饭|喝 hē 喝水 hè 喝彩|看 kàn 看见 kān 看守|几 jǐ 几个 jī 茶几|没 méi 没有 mò 淹没|了 le 好了 liǎo 了解|和 hé 和平 huo 暖和|结 jié 结束 jiē 结实|禁 jìn 禁止 jīn 不禁|间 jiān 中间 jiàn 间隔|似 sì 好似 shì 似的|着 zhe 看着 zháo 着急');
function polyGens(list) {
  return [
    () => { const [c, p1, w1, p2, w2] = pick(list); const first = Math.random() < 0.5; return choice(`「${first ? w1 : w2}」的「${c}」读什么？`, first ? p1 : p2, [first ? p2 : p1], `${w1} ${p1}，${w2} ${p2}`); },
    () => { const [c, p1, w1, p2, w2] = pick(list); const first = Math.random() < 0.5; return choice(`「${c}」读 <b class="lq-py">${first ? p1 : p2}</b> 的是哪个词？`, first ? w1 : w2, [first ? w2 : w1], `${w1} ${p1}，${w2} ${p2}`); },
    // 连线：挑两个字（四个读音都不一样的），词语 — 读音
    () => {
      for (let t = 0; t < 20; t++) {
        const two = shuffle(list).slice(0, 2); const ps = two.flatMap(([, p1, w1, p2, w2]) => [[w1, p1], [w2, p2]]);
        if (new Set(ps.map((x) => x[1])).size === 4) return match('把词语和读音连起来', ps, '多音字：意思不一样，读音就不一样');
      }
      const [c, p1, w1, p2, w2] = pick(list); return choice(`「${w1}」的「${c}」读什么？`, p1, [p2], `${w1} ${p1}，${w2} ${p2}`);
    },
  ];
}
// 形近字：一组长得像的字，各带一个词
const P3 = (s) => s.split('|').map((g) => g.split(' ').map((x) => x.split(':')));
const LOOK1 = P3('人:大人 入:进入 八:八个|己:自己 已:已经|日:生日 目:题目 白:白云|土:土地 士:战士|鸟:小鸟 乌:乌云|大:大家 太:太阳|今:今天 令:命令|牛:小牛 午:中午|刀:小刀 力:力气|木:木头 本:书本 禾:禾苗|王:大王 玉:玉米 主:主人|开:开门 井:水井|天:天空 夫:农夫|贝:贝壳 见:看见|石:石头 右:右手|问:问题 间:中间 闪:闪电');
const LOOK2 = P3('未:未来 末:周末|休:休息 体:身体|田:田野 由:自由 甲:指甲|话:说话 活:生活|请:请问 清:清水 情:心情 晴:晴天|跑:跑步 泡:泡沫 抱:拥抱 炮:大炮|拔:拔草 拨:拨打|竟:竟然 竞:竞赛|浇:浇花 烧:燃烧 绕:围绕|峰:山峰 锋:刀锋 蜂:蜜蜂|历:历史 厉:厉害|蓝:蓝天 篮:篮球|在:现在 再:再见|园:公园 圆:圆形 员:队员|像:画像 象:大象|幻:幻想 幼:幼儿|遍:遍地 篇:篇章 偏:偏心|辩:辩论 辨:辨认 辫:辫子|侯:诸侯 候:时候');
function lookGens(groups) {
  return [
    () => { const g = pick(groups); const [c, w] = pick(g); return choice(`选字填空：${w.replace(c, '（ ）')}`, c, g.map((x) => x[0]).filter((x) => x !== c), `${g.map((x) => `${x[0]}（${x[1]}）`).join('、')}`); },
    () => { const g = pick(groups); const [c, w] = pick(g); const bad = pick(g.filter((x) => x[0] !== c)); return choice(`哪个词写对了？`, w, [w.replace(c, bad[0])], `${g.map((x) => `${x[0]}（${x[1]}）`).join('、')}`); },
    () => { const g = pick(groups); const [c, w] = pick(g); return choice(`选字填空：${w.replace(c, '（ ）')}`, c, g.map((x) => x[0]).filter((x) => x !== c), `${g.map((x) => `${x[0]}（${x[1]}）`).join('、')}`); },
  ];
}
// 成语：成语=意思
const P6 = (s) => s.split('|').map((x) => x.split('='));
const IDIOMS = {
  '3a': P6('画蛇添足=多此一举，反而坏事|守株待兔=不努力，只想碰运气|亡羊补牢=出了问题赶紧补救|井底之蛙=见识很少的人|掩耳盗铃=自己骗自己|狐假虎威=借别人的威风吓唬人|自相矛盾=自己说的话前后对不上|拔苗助长=太心急，反而把事办坏|刻舟求剑=不懂得跟着情况变|对牛弹琴=对听不懂的人讲道理|一心一意=做事很专心|三心二意=做事不专心'),
  '3b': P6('叶公好龙=嘴上说喜欢，其实并不喜欢|滥竽充数=没本领的人混在里面|杯弓蛇影=疑神疑鬼，自己吓自己|画龙点睛=在关键的地方加一笔，更生动|胸有成竹=做事之前已经有把握|惊弓之鸟=受过惊吓，一点动静就害怕|南辕北辙=做的和想要的正好相反|愚公移山=不怕困难，坚持到底|邯郸学步=学别人没学好，自己的也忘了|买椟还珠=没有眼光，取舍不当|坐井观天=眼界小，见识少|鹬蚌相争=两边争斗，让别人得了好处'),
  '4a': P6('精卫填海=意志坚定，不怕艰难|铁杵成针=只要坚持，再难的事也能做成|凿壁偷光=家里穷，借邻居家的光读书|悬梁刺股=想办法逼自己不打瞌睡，刻苦读书|闻鸡起舞=一听到鸡叫就起床练剑，勤奋努力|程门立雪=尊敬老师，诚心求学|手不释卷=书不离手，很爱读书|入木三分=见解深刻|一鸣惊人=平时不出名，突然做出惊人的事|百发百中=每次都能命中，很有把握|纸上谈兵=只会空谈，解决不了问题|熟能生巧=练得多了就有窍门'),
  '4b': P6('望梅止渴=用空想安慰自己|完璧归赵=把东西完好地还给主人|负荆请罪=主动认错赔礼|卧薪尝胆=刻苦自励，发愤图强|破釜沉舟=下定决心干到底|三顾茅庐=诚心诚意一再邀请|四面楚歌=四面受敌，孤立无援|指鹿为马=故意颠倒黑白|毛遂自荐=自己推荐自己|一诺千金=说话算数|草木皆兵=非常害怕，看什么都像敌人|乐不思蜀=玩得高兴，忘了回去'),
  '5a': P6('全神贯注=注意力高度集中|举一反三=学会一件事，能推想出很多类似的事|废寝忘食=专心到忘了睡觉吃饭|持之以恒=长久坚持下去|半途而废=做到一半就放弃|循序渐进=按顺序一步一步地前进|精益求精=好了还要更好|一丝不苟=做事认真，一点不马虎|实事求是=按照实际情况办事|再接再厉=有了成绩还继续加把劲|不耻下问=乐于向不如自己的人请教|温故知新=复习旧的，得到新的体会'),
  '5b': P6('神机妙算=计谋高明，料事如神|大显身手=充分展示自己的本领|赤胆忠心=非常忠诚|奋不顾身=勇往直前，不顾自己的安危|众志成城=大家团结一心，力量强大|舍己为人=为了别人牺牲自己|自强不息=自己努力向上，不停歇|见义勇为=看到正义的事就勇敢去做|助人为乐=把帮助别人当作快乐|同甘共苦=一起享福，一起吃苦|雪中送炭=别人急需时给予帮助|锦上添花=好上加好'),
};
function idiomGens(list) {
  const chars = [...new Set(list.map((x) => x[0]).join('').split(''))];
  return [
    () => { const [w, m] = pick(list); const i = Math.floor(Math.random() * 4); return choice(`填字：${w.slice(0, i)}（ ）${w.slice(i + 1)}`, w[i], others(chars.filter((c) => !w.includes(c)), w[i]), `${w}：${m}`); },
    () => { const [w, m] = pick(list); return choice(`哪个成语的意思是「${m}」？`, w, others(list.map((x) => x[0]), w), `${w}：${m}`); },
    () => { const [w, m] = pick(list); return choice(`「${w}」是什么意思？`, m, others(list.map((x) => x[1]), m), `${w}：${m}`); },
    () => { const [w, m] = pick(list); return order(`把字排成成语：${m}`, w.split(''), `${w}：${m}`, { extra: others(chars.filter((c) => !w.includes(c)), '', 2) }); },
  ];
}

const X = (id, n, name, icon, chips, points, gens) => ({ id, book: BOOK[id[2]], n, name, icon, chips, points, gens, bank: [] });
const pairChips = (ps, sep = ' ↔ ') => ps.map((p) => p.join(sep));
const polyChips = (l) => l.map(([c, p1, w1, p2, w2]) => `${c}：${w1} ${p1} / ${w2} ${p2}`);
const lookChips = (gs) => gs.map((g) => g.map((x) => `${x[0]}（${x[1]}）`).join(' '));
const special = [
  X('c1b7', 7, '反义词（一）', 'puzzle', pairChips(ANT1), ['意思相反的一对词叫反义词。'], pairGens(ANT1, '反义词')),
  X('c1b8', 8, '形近字（一）', 'tag', lookChips(LOOK1), ['长得像的字，看清多一笔少一笔。'], lookGens(LOOK1)),
  X('c2a7', 7, '反义词（二）', 'puzzle', pairChips(ANT2), ['意思相反的一对词叫反义词。'], pairGens(ANT2, '反义词')),
  X('c2a8', 8, '量词', 'tasks', MEASURE.map(([m, n]) => `一${m}${n}`), ['不同的东西用不同的量词。'], measureGens),
  X('c2b7', 7, '近义词（一）', 'friends', pairChips(SYN1, ' ≈ '), ['意思差不多的一对词叫近义词。'], pairGens(SYN1, '近义词')),
  X('c2b8', 8, '多音字（一）', 'sound', polyChips(POLY1), ['一个字有几个读音，要看它在哪个词里。'], polyGens(POLY1)),
  X('c3a7', 7, '反义词（三）', 'puzzle', pairChips(ANT3), ['意思相反的一对词叫反义词。'], pairGens(ANT3, '反义词', P2('认真/粗心 仔细/马虎'))),
  X('c3a8', 8, '形近字（二）', 'tag', lookChips(LOOK2), ['长得像的字，看偏旁就能分清。'], lookGens(LOOK2)),
  X('c3b7', 7, '多音字（二）', 'sound', polyChips(POLY2), ['一个字有几个读音，要看它在哪个词里。'], polyGens(POLY2)),
  X('c4a7', 7, '近义词（二）', 'friends', pairChips(SYN2, ' ≈ '), ['意思差不多的一对词叫近义词。'], pairGens(SYN2, '近义词')),
  X('c4b7', 7, '多音字（三）', 'sound', polyChips(POLY3), ['一个字有几个读音，要看它在哪个词里。'], polyGens(POLY3)),
  ...Object.entries(IDIOMS).map(([k, list]) => X(`c${k}9`, 9, '成语', 'scroll', list.map(([w, m]) => `${w}：${m}`), ['成语大多是四个字，背后常有一个故事。'], idiomGens(list))),
];

export const CHINESE2 = [...charUnits, ...special];
