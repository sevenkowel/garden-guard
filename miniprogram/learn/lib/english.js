// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window } from '../../dom/globals.js';
// 英语：一、二年级按人教版「新起点」（一年级起点），三到五年级按人教 PEP（三年级起点）的单元主题和常用词句
// 单元名和词表按教材主题整理，具体以孩子手里的课本为准（不对的告诉我改这里）
// 每个单元：w 单词「英文:中文」用 | 隔开，s 句子「英文=中文」用 | 隔开；题目由下面的出题器自动生成，读音在 /sprites/voice/en/
import { pick, choice, others, sayBtn, order, match, pickPairs, voiceUrl } from './util.js';
import { NEAR } from './eng-near.js';
import { PHONICS, PHONICS_TEXTS } from './phonics.js';

const U = (id, book, n, name, zh, w, s) => ({ id, book, n, name, zh, words: w.split('|').map((x) => x.split(':')), sents: s ? s.split('|').map((x) => x.split('=')) : [] });

const RAW = [
  // ---------- 一年级（新起点）----------
  U('e1a1', '上', 1, 'Unit 1 School', '学校', 'school:学校|teacher:老师|student:学生|book:书|pen:钢笔|pencil:铅笔|bag:书包|ruler:尺子', 'Good morning.=早上好。|Hello, I\'m Tom.=你好，我是汤姆。'),
  U('e1a2', '上', 2, 'Unit 2 Face', '脸', 'face:脸|eye:眼睛|ear:耳朵|nose:鼻子|mouth:嘴巴|head:头|hair:头发|hand:手', 'Touch your nose.=摸摸你的鼻子。|This is my face.=这是我的脸。'),
  U('e1a3', '上', 3, 'Unit 3 Animals', '动物', 'cat:猫|dog:狗|bird:鸟|fish:鱼|duck:鸭子|pig:猪|rabbit:兔子|panda:熊猫', 'I like dogs.=我喜欢狗。|What\'s this? It\'s a cat.=这是什么？是一只猫。'),
  U('e1a4', '上', 4, 'Unit 4 Numbers', '数字', 'one:一|two:二|three:三|four:四|five:五|six:六|seven:七|eight:八|nine:九|ten:十', 'How many? Five.=多少个？五个。|I\'m six.=我六岁。'),
  U('e1a5', '上', 5, 'Unit 5 Colours', '颜色', 'red:红色|yellow:黄色|blue:蓝色|green:绿色|black:黑色|white:白色|orange:橙色|pink:粉色', 'What colour is it? It\'s red.=它是什么颜色？是红色。|I like blue.=我喜欢蓝色。'),
  U('e1a6', '上', 6, 'Unit 6 Fruit', '水果', 'apple:苹果|banana:香蕉|orange:橙子|pear:梨|grape:葡萄|peach:桃子|watermelon:西瓜|strawberry:草莓', 'I like apples.=我喜欢苹果。|Do you like bananas?=你喜欢香蕉吗？'),
  U('e1b1', '下', 1, 'Unit 1 Classroom', '教室', 'classroom:教室|desk:书桌|chair:椅子|door:门|window:窗户|blackboard:黑板|light:灯|computer:电脑', 'Open the door.=打开门。|Where is my pen? It\'s on the desk.=我的钢笔在哪？在书桌上。'),
  U('e1b2', '下', 2, 'Unit 2 Room', '房间', 'room:房间|bed:床|table:桌子|lamp:台灯|clock:钟|box:盒子|ball:球|doll:娃娃', 'This is my room.=这是我的房间。|The ball is under the bed.=球在床底下。'),
  U('e1b3', '下', 3, 'Unit 3 Toys', '玩具', 'toy:玩具|car:小汽车|bus:公共汽车|boat:小船|plane:飞机|kite:风筝|robot:机器人|train:火车', 'I have a kite.=我有一个风筝。|Look at my car.=看我的小汽车。'),
  U('e1b4', '下', 4, 'Unit 4 Food', '食物', 'rice:米饭|bread:面包|egg:鸡蛋|noodles:面条|cake:蛋糕|chicken:鸡肉|fish:鱼肉|meat:肉', 'I\'m hungry.=我饿了。|I like noodles.=我喜欢面条。'),
  U('e1b5', '下', 5, 'Unit 5 Drinks', '饮料', 'milk:牛奶|water:水|juice:果汁|tea:茶|cola:可乐|coffee:咖啡|soup:汤|ice:冰', 'I\'m thirsty.=我渴了。|Can I have some milk?=我可以喝点牛奶吗？'),
  U('e1b6', '下', 6, 'Unit 6 Clothes', '衣服', 'shirt:衬衫|dress:连衣裙|skirt:短裙|coat:外套|hat:帽子|shoes:鞋子|socks:袜子|T-shirt:T恤衫', 'Put on your coat.=穿上你的外套。|I like this dress.=我喜欢这条连衣裙。'),
  // ---------- 二年级（新起点）----------
  U('e2a1', '上', 1, 'Unit 1 Family', '家人', 'family:家|father:爸爸|mother:妈妈|brother:哥哥（弟弟）|sister:姐姐（妹妹）|grandpa:爷爷（外公）|grandma:奶奶（外婆）|baby:婴儿', 'This is my father.=这是我的爸爸。|I love my family.=我爱我的家。'),
  U('e2a2', '上', 2, 'Unit 2 Boys and Girls', '男孩和女孩', 'boy:男孩|girl:女孩|man:男人|woman:女人|tall:高的|short:矮的|big:大的|small:小的', 'He is tall.=他很高。|She is a girl.=她是个女孩。'),
  U('e2a3', '上', 3, 'Unit 3 My Friends', '我的朋友', 'friend:朋友|happy:高兴的|kind:友好的|clever:聪明的|funny:有趣的|strong:强壮的|thin:瘦的|young:年轻的', 'He is my friend.=他是我的朋友。|She is kind.=她很友好。'),
  U('e2a4', '上', 4, 'Unit 4 In the Community', '在社区', 'park:公园|shop:商店|hospital:医院|school:学校|zoo:动物园|library:图书馆|cinema:电影院|supermarket:超市', 'Let\'s go to the park.=我们去公园吧。|Where is the zoo?=动物园在哪里？'),
  U('e2a5', '上', 5, 'Unit 5 Weather', '天气', 'sunny:晴朗的|rainy:下雨的|cloudy:多云的|windy:有风的|snowy:下雪的|hot:热的|cold:冷的|warm:暖和的', 'It\'s sunny today.=今天天气晴朗。|What\'s the weather like?=天气怎么样？'),
  U('e2a6', '上', 6, 'Unit 6 Seasons', '季节', 'spring:春天|summer:夏天|autumn:秋天|winter:冬天|season:季节|flower:花|snow:雪|leaf:树叶', 'I like spring.=我喜欢春天。|It\'s cold in winter.=冬天很冷。'),
  U('e2b1', '下', 1, 'Unit 1 Playtime', '游戏时间', 'run:跑|jump:跳|swim:游泳|sing:唱歌|dance:跳舞|draw:画画|read:读|play:玩', 'I can swim.=我会游泳。|Can you dance? Yes, I can.=你会跳舞吗？是的，我会。'),
  U('e2b2', '下', 2, 'Unit 2 Daily Routine', '一天的生活', 'get up:起床|wash:洗|brush:刷|eat:吃|go to school:去上学|go home:回家|sleep:睡觉|o\'clock:……点钟', 'I get up at seven.=我七点起床。|It\'s time for school.=该上学了。'),
  U('e2b3', '下', 3, 'Unit 3 Body', '身体', 'body:身体|arm:胳膊|leg:腿|foot:脚|neck:脖子|finger:手指|shoulder:肩膀|knee:膝盖', 'Raise your arms.=举起你的胳膊。|My leg hurts.=我的腿疼。'),
  U('e2b4', '下', 4, 'Unit 4 Shopping', '购物', 'buy:买|money:钱|yuan:元|cheap:便宜的|expensive:贵的|price:价格|want:想要|sell:卖', 'How much is it?=它多少钱？|I want a cake.=我想要一个蛋糕。'),
  U('e2b5', '下', 5, 'Unit 5 Birthday', '生日', 'birthday:生日|party:聚会|gift:礼物|card:贺卡|candle:蜡烛|cake:蛋糕|balloon:气球|old:……岁的', 'Happy birthday!=生日快乐！|How old are you? I\'m eight.=你几岁了？我八岁。'),
  U('e2b6', '下', 6, 'Unit 6 Farm Animals', '农场动物', 'farm:农场|cow:奶牛|horse:马|sheep:绵羊|hen:母鸡|goat:山羊|chick:小鸡|farmer:农民', 'Look at the cows.=看那些奶牛。|How many sheep? Ten.=有多少只羊？十只。'),
  // ---------- 三年级（PEP）----------
  U('e3a1', '上', 1, 'Unit 1 Making friends', '交朋友', 'hello:你好|hi:嗨|goodbye:再见|bye:再见|friend:朋友|name:名字|nice:好的|meet:遇见', 'Hello! I\'m Sarah.=你好！我是萨拉。|Nice to meet you.=见到你很高兴。'),
  U('e3a2', '上', 2, 'Unit 2 Different families', '不同的家庭', 'father:父亲|mother:母亲|brother:兄弟|sister:姐妹|grandfather:祖父|grandmother:祖母|family:家庭|parents:父母', 'This is my mother.=这是我的妈妈。|Who\'s that man? He\'s my father.=那个男人是谁？他是我爸爸。'),
  U('e3a3', '上', 3, 'Unit 3 Amazing animals', '神奇的动物', 'cat:猫|dog:狗|duck:鸭子|bird:鸟|panda:熊猫|rabbit:兔子|monkey:猴子|elephant:大象', 'Look! It\'s a panda.=看！是一只熊猫。|I like monkeys.=我喜欢猴子。'),
  U('e3a4', '上', 4, 'Unit 4 Plants around us', '我们身边的植物', 'plant:植物|tree:树|flower:花|grass:草|leaf:叶子|seed:种子|apple:苹果|carrot:胡萝卜', 'Plants are our friends.=植物是我们的朋友。|What\'s this? It\'s a flower.=这是什么？是一朵花。'),
  U('e3a5', '上', 5, 'Unit 5 The colourful world', '多彩的世界', 'red:红色|blue:蓝色|yellow:黄色|green:绿色|black:黑色|white:白色|orange:橙色|brown:棕色', 'What colour is it?=它是什么颜色？|The sky is blue.=天空是蓝色的。'),
  U('e3a6', '上', 6, 'Unit 6 Useful numbers', '有用的数字', 'one:一|two:二|three:三|four:四|five:五|six:六|seven:七|eight:八|nine:九|ten:十', 'How many apples?=有多少个苹果？|I have ten pencils.=我有十支铅笔。'),
  U('e3b1', '下', 1, 'Unit 1 School things', '学习用品', 'pen:钢笔|pencil:铅笔|ruler:尺子|eraser:橡皮|book:书|crayon:蜡笔|pencil box:铅笔盒|schoolbag:书包', 'I have a ruler.=我有一把尺子。|Show me your pencil.=给我看看你的铅笔。'),
  U('e3b2', '下', 2, 'Unit 2 My body', '我的身体', 'head:头|face:脸|eye:眼睛|ear:耳朵|nose:鼻子|mouth:嘴|arm:胳膊|hand:手|leg:腿|foot:脚', 'Touch your head.=摸摸你的头。|I have two eyes.=我有两只眼睛。'),
  U('e3b3', '下', 3, 'Unit 3 Food and drinks', '食物和饮料', 'bread:面包|rice:米饭|egg:鸡蛋|milk:牛奶|juice:果汁|water:水|cake:蛋糕|fish:鱼', 'I\'d like some bread.=我想要些面包。|Have some milk.=喝点牛奶吧。'),
  U('e3b4', '下', 4, 'Unit 4 Toys', '玩具', 'ball:球|car:小汽车|doll:娃娃|kite:风筝|boat:小船|plane:飞机|robot:机器人|bus:公共汽车', 'Where is my car?=我的小汽车在哪？|It\'s under the chair.=它在椅子下面。'),
  U('e3b5', '下', 5, 'Unit 5 Clothes', '衣服', 'cap:帽子|hat:帽子|coat:外套|dress:连衣裙|shirt:衬衫|skirt:短裙|shoes:鞋|socks:袜子', 'This is my new dress.=这是我的新裙子。|Put on your cap.=戴上你的帽子。'),
  U('e3b6', '下', 6, 'Unit 6 How many?', '多少个', 'eleven:十一|twelve:十二|thirteen:十三|fourteen:十四|fifteen:十五|sixteen:十六|seventeen:十七|twenty:二十', 'How many kites do you see?=你看到几个风筝？|I see twelve.=我看到十二个。'),
  // ---------- 四年级（PEP）----------
  U('e4a1', '上', 1, 'Unit 1 My classroom', '我的教室', 'classroom:教室|window:窗户|blackboard:黑板|light:电灯|picture:图画|door:门|desk:课桌|computer:计算机', 'We have a new classroom.=我们有一间新教室。|Let\'s clean the window.=我们来擦窗户吧。'),
  U('e4a2', '上', 2, 'Unit 2 My schoolbag', '我的书包', 'schoolbag:书包|maths book:数学书|English book:英语书|Chinese book:语文书|storybook:故事书|notebook:笔记本|candy:糖果|key:钥匙', 'What\'s in your schoolbag?=你的书包里有什么？|An English book and a notebook.=一本英语书和一个笔记本。'),
  U('e4a3', '上', 3, 'Unit 3 My friends', '我的朋友', 'strong:强壮的|friendly:友好的|quiet:安静的|tall:高的|short:矮的|thin:瘦的|long hair:长头发|glasses:眼镜', 'I have a good friend.=我有一个好朋友。|He\'s tall and strong.=他又高又壮。'),
  U('e4a4', '上', 4, 'Unit 4 My home', '我的家', 'bedroom:卧室|living room:客厅|study:书房|kitchen:厨房|bathroom:浴室|bed:床|sofa:沙发|fridge:冰箱', 'Is she in the study?=她在书房吗？|No, she isn\'t. She\'s in the kitchen.=不，她不在。她在厨房。'),
  U('e4a5', '上', 5, 'Unit 5 Dinner\'s ready', '晚饭准备好了', 'beef:牛肉|chicken:鸡肉|noodles:面条|soup:汤|vegetable:蔬菜|chopsticks:筷子|bowl:碗|fork:叉子|knife:刀|spoon:勺子', 'What would you like for dinner?=晚饭你想吃什么？|I\'d like some soup.=我想喝点汤。'),
  U('e4a6', '上', 6, 'Unit 6 Meet my family', '见见我的家人', 'parents:父母|cousin:堂（表）兄弟姐妹|uncle:叔叔（舅舅）|aunt:阿姨（姑姑）|doctor:医生|cook:厨师|driver:司机|farmer:农民|nurse:护士', 'How many people are there in your family?=你家有几口人？|My uncle is a doctor.=我叔叔是医生。'),
  U('e4b1', '下', 1, 'Unit 1 My school', '我的学校', 'first floor:一楼|second floor:二楼|teachers\' office:教师办公室|library:图书馆|playground:操场|computer room:计算机房|art room:美术教室|music room:音乐教室', 'Where\'s the library?=图书馆在哪里？|It\'s on the second floor.=它在二楼。'),
  U('e4b2', '下', 2, 'Unit 2 What time is it?', '几点了', 'breakfast:早饭|lunch:午饭|dinner:晚饭|English class:英语课|music class:音乐课|PE class:体育课|get up:起床|go to bed:上床睡觉', 'What time is it? It\'s nine o\'clock.=几点了？九点了。|It\'s time for lunch.=该吃午饭了。'),
  U('e4b3', '下', 3, 'Unit 3 Weather', '天气', 'cold:冷的|cool:凉爽的|warm:温暖的|hot:热的|sunny:晴朗的|windy:多风的|cloudy:多云的|snowy:下雪的|rainy:下雨的', 'What\'s the weather like in Beijing?=北京天气怎么样？|It\'s rainy today.=今天下雨。'),
  U('e4b4', '下', 4, 'Unit 4 At the farm', '在农场', 'tomato:西红柿|potato:土豆|green beans:豆角|carrot:胡萝卜|horse:马|cow:奶牛|sheep:绵羊|hen:母鸡', 'Are these carrots?=这些是胡萝卜吗？|What are those? They\'re horses.=那些是什么？是马。'),
  U('e4b5', '下', 5, 'Unit 5 My clothes', '我的衣服', 'clothes:衣服|pants:裤子|hat:帽子|dress:连衣裙|skirt:短裙|coat:外套|sweater:毛衣|shorts:短裤|jacket:夹克衫|shirt:衬衫', 'Are these yours?=这些是你的吗？|Whose coat is this? It\'s mine.=这是谁的外套？是我的。'),
  U('e4b6', '下', 6, 'Unit 6 Shopping', '购物', 'glove:手套|scarf:围巾|umbrella:雨伞|sunglasses:太阳镜|pretty:漂亮的|expensive:昂贵的|cheap:便宜的|nice:好的', 'Can I help you?=需要帮忙吗？|How much is this skirt?=这条裙子多少钱？'),
  // ---------- 五年级（PEP）----------
  U('e5a1', '上', 1, 'Unit 1 What\'s he like?', '他什么样', 'old:年老的|young:年轻的|funny:滑稽可笑的|kind:和蔼的|strict:严格的|polite:有礼貌的|hard-working:工作努力的|helpful:有用的|clever:聪明的|shy:害羞的', 'What\'s he like? He\'s kind.=他什么样？他很和蔼。|Is she strict? Yes, she is.=她严格吗？是的。'),
  U('e5a2', '上', 2, 'Unit 2 My week', '我的一周', 'Monday:星期一|Tuesday:星期二|Wednesday:星期三|Thursday:星期四|Friday:星期五|Saturday:星期六|Sunday:星期日|weekend:周末|often:经常', 'What do you have on Mondays?=你星期一上什么课？|I often read books on the weekend.=我周末经常看书。'),
  U('e5a3', '上', 3, 'Unit 3 What would you like?', '你想要什么', 'sandwich:三明治|salad:沙拉|hamburger:汉堡包|ice cream:冰淇淋|tea:茶|fresh:新鲜的|healthy:健康的|delicious:美味的|hot:辣的|sweet:甜的', 'What would you like to eat?=你想吃什么？|I\'d like a sandwich, please.=请给我一个三明治。'),
  U('e5a4', '上', 4, 'Unit 4 What can you do?', '你会做什么', 'sing:唱歌|dance:跳舞|draw:画|cook:烹饪|swim:游泳|play basketball:打篮球|play ping-pong:打乒乓球|speak English:说英语|do kung fu:练功夫', 'What can you do?=你会做什么？|I can swim. I can\'t cook.=我会游泳。我不会做饭。'),
  U('e5a5', '上', 5, 'Unit 5 There is a big bed', '有一张大床', 'clock:时钟|plant:植物|bottle:瓶子|water bottle:水瓶|bike:自行车|photo:照片|front:前面|between:在……中间|above:在……上面|behind:在……后面', 'There is a big bed.=有一张大床。|There are two plants beside the window.=窗户旁边有两盆植物。'),
  U('e5a6', '上', 6, 'Unit 6 In a nature park', '在自然公园', 'forest:森林|river:河流|lake:湖泊|mountain:高山|hill:小山|bridge:桥|building:建筑物|village:村庄|house:房子', 'Is there a river in the park?=公园里有河吗？|Are there any tall buildings?=有高楼吗？'),
  U('e5b1', '下', 1, 'Unit 1 My day', '我的一天', 'eat breakfast:吃早饭|exercise:锻炼|play sports:进行体育运动|clean my room:打扫我的房间|go for a walk:散步|go shopping:去购物|usually:通常|always:总是|sometimes:有时', 'When do you get up?=你什么时候起床？|I usually go for a walk after dinner.=我通常晚饭后去散步。'),
  U('e5b2', '下', 2, 'Unit 2 My favourite season', '我最喜欢的季节', 'spring:春天|summer:夏天|autumn:秋天|winter:冬天|season:季节|picnic:野餐|pick apples:摘苹果|make a snowman:堆雪人|go swimming:去游泳', 'Which season do you like best?=你最喜欢哪个季节？|Winter. I can make a snowman.=冬天，我可以堆雪人。'),
  U('e5b3', '下', 3, 'Unit 3 My school calendar', '我的校历', 'January:一月|February:二月|March:三月|April:四月|May:五月|June:六月|July:七月|August:八月|September:九月|October:十月|November:十一月|December:十二月', 'When is the sports meet?=运动会是什么时候？|It\'s in April.=在四月。'),
  U('e5b4', '下', 4, 'Unit 4 When is the art show?', '美术展是什么时候', 'first:第一|second:第二|third:第三|fourth:第四|fifth:第五|eighth:第八|ninth:第九|twelfth:第十二|twentieth:第二十', 'When is the art show? It\'s on May 1st.=美术展是什么时候？五月一日。|When is your birthday?=你的生日是什么时候？'),
  U('e5b5', '下', 5, 'Unit 5 Whose dog is it?', '这是谁的狗', 'mine:我的|yours:你的|his:他的|hers:她的|theirs:他们的|ours:我们的|climbing:正在攀登|eating:正在吃|playing:正在玩|sleeping:正在睡觉', 'Whose dog is it? It\'s mine.=这是谁的狗？是我的。|Is he drinking water?=他在喝水吗？'),
  U('e5b6', '下', 6, 'Unit 6 Work quietly!', '安静地工作', 'doing morning exercises:做早操|having class:上课|eating lunch:吃午饭|reading a book:看书|listening to music:听音乐|keep:保持|talk quietly:小声说话|turn:顺序', 'What are they doing?=他们在做什么？|Keep your desk clean.=保持你的书桌整洁。'),
];

// ---------- 出题器：每个单元按词表、句子自动出 ----------
// 听音选词 / 看中文选英文 / 看英文选中文 / 拼写（选正确的写法）/ 听句子选意思 / 看中文选句子
const misspell = (w) => {
  if (w.length < 3 || /\s/.test(w)) return [];
  const a = w.split('');
  const i = 1 + Math.floor(Math.random() * (a.length - 2));
  const swap = a.slice(); [swap[i], swap[i + 1]] = [swap[i + 1], swap[i]];
  const drop = a.slice(); drop.splice(i, 1);
  const vowel = a.map((c) => ({ a: 'e', e: 'i', i: 'e', o: 'u', u: 'o' }[c] || c)).join('');
  return [...new Set([swap.join(''), drop.join(''), vowel])].filter((x) => x !== w);
};
// 意思一样的词（hello / hi、cap / hat 等）不互相当干扰项，也不放进同一道连线题
const SYN = [['hello', 'hi'], ['goodbye', 'bye'], ['cap', 'hat']];
const alike = (a, b) => a === b || SYN.some((g) => g.includes(a) && g.includes(b));
// 连词成句会有两种都通的顺序：两句都是陈述 / 感叹（Look! It's a panda. → It's a panda. Look!），或者结尾「A and B.」（tall and strong）
const twoWays = (e) => { const parts = e.match(/[^.!?]+[.!?]/g) || []; return (parts.length >= 2 && !/\?/.test(e)) || /\b\w+ and \w+[.!?]$/.test(e) && !/\b(a|an|the) \w+ and/i.test(e); };
// 选错的那一句和正确的比，哪一块对不上（同样的词换了顺序时返回空）
const bare = (s) => s.toLowerCase().replace(/[^a-z' ]/g, '').split(' ');
const offPart = (parts, wrong) => { const w = bare(wrong); return parts.find(([p]) => bare(p).some((x) => !w.includes(x))); };
// 句子题（12-26 重出）：错选项和正确的只差一个地方（eng-near.js），答错说清是哪一块，答完拆开讲
const sentQ = (e, z, toEn) => {
  const { parts, near } = NEAR[e]; const more = pick(near); const hints = {};
  for (const [x, y] of near) { const o = offPart(parts, x); hints[toEn ? x : y] = o ? (toEn ? `「${o[1]}」这一块对不上，再找找` : `听听「${o[0]}」这一块，再选一次`) : '词差不多，看看是在问，还是在说'; }
  return { ...(toEn ? choice(`「${z}」用英语怎么说？`, e, near.map((x) => x[0]), `${z}：${e}`) : choice(`${sayBtn(e)} 这句话是什么意思？`, z, near.map((x) => x[1]), `${e}：${z}`)),
    parts, hints, mean: Object.fromEntries(near.map(([x, y]) => (toEn ? [x, y] : [y, x]))), more: `换个词还能说：${more[0]} ${more[1]}`, say: voiceUrl(e) };
};
// 同一组里优先相互辨认，尤其避免把职业和天气放在一起。
const families = [
  'doctor|nurse|cook|driver|farmer', 'parents|cousin|uncle|aunt',
  'bedroom|living room|study|kitchen|bathroom', 'beef|chicken|noodles|soup|vegetable',
  'chopsticks|bowl|fork|knife|spoon', 'cold|cool|warm|hot', 'sunny|windy|cloudy|snowy|rainy',
  'tomato|potato|green beans|carrot', 'horse|cow|sheep|hen', 'pretty|expensive|cheap|nice',
  'maths book|English book|Chinese book|storybook|notebook', 'glove|scarf|umbrella|sunglasses',
].map(s => s.split('|'));
const wordClues = {
  doctor: '想想谁给病人看病、开处方。', nurse: '想想谁照护病人，按医嘱打针。', cook: '谁在厨房掌勺？',
  driver: '谁坐在方向盘后面开车？', farmer: '谁在田地里种庄稼？',
};
function gensOf(u, pool) {
  const ws = u.words;
  // 干扰项：不能是同一个词（orange 橙色 / 橙子）、同一个意思（帽子 cap / hat）
  const mix = (e, list, k) => {
    const group = u.id[1] === '4' && families.find(g => g.includes(e));
    const own = new Set(ws.map(w => w[0]));
    const options = [];
    for (const candidates of [group ? list.filter(w => group.includes(w[0])) : [], list.filter(w => own.has(w[0])), list]) {
      const xs = [...new Set(candidates.map(w => w[k]))].filter(x => !options.includes(x));
      options.push(...others(xs, null, 3 - options.length));
      if (options.length === 3) break;
    }
    return options;
  };
  const wrongEn = (e, z) => mix(e, ws.concat(pool).filter(([x, y]) => !alike(x, e) && y !== z), 0);
  const wrongZh = (e, z) => mix(e, ws.concat(pool).filter(([x, y]) => !alike(x, e) && y !== z && !pool.some(([p, q]) => alike(p, e) && q === y)), 1);
  // 选错时告诉孩子「你选的那个是什么意思」；答完读一遍
  const zhOf = new Map(pool.concat(ws)); const told = (q, e, f) => ({
    ...q, say: voiceUrl(e), focus: [e, zhOf.get(e)],
    hint: wordClues[e] || (q.a === e ? '轻声读一遍，对照开头的音和末尾的字母。' : '想想这个词在课文里描述的人、物或动作。'),
    mean: Object.fromEntries(q.opts.filter((o) => o !== q.a && f(o)).map((o) => [o, f(o)])) });
  const enOf = (z) => (ws.concat(pool).find((x) => x[1] === z) || [])[0];
  const g = [
    () => { const [e, z] = pick(ws); return told(choice(`${sayBtn(e)} 听到的是哪个单词？`, e, wrongEn(e, z), `读音是 ${e}，意思是「${z}」`), e, (o) => zhOf.get(o)); },
    () => { const [e, z] = pick(ws); return told(choice(`「${z}」用英语怎么说？`, e, wrongEn(e, z), `${z}：${e}`), e, (o) => zhOf.get(o)); },
    () => { const [e, z] = pick(ws); return told(choice(`${e} ${sayBtn(e, '')} 是什么意思？`, z, wrongZh(e, z), `${e}：${z}`), e, enOf); },
    () => { const cand = ws.filter(([e]) => misspell(e).length >= 2); if (!cand.length) return null; const [e, z] = pick(cand); return { ...choice(`「${z}」哪个拼写是对的？`, e, misspell(e), `正确拼写：${e}`), hint: '在心里慢慢读一遍，一个音一个音地对', say: voiceUrl(e) }; },
  ];
  if (u.sents.length) {
    g.push(() => { const [e, z] = pick(u.sents); return sentQ(e, z, false); });
    g.push(() => { const [e, z] = pick(u.sents); return sentQ(e, z, true); });
  }
  // 2026-12-03 新题型：拼单词（把字母排好）、连词成句、单词和意思连线
  const short = ws.filter(([e]) => /^[a-z]{3,7}$/i.test(e));
  if (short.length) g.push(() => { const [e, z] = pick(short); return order(`${sayBtn(e)} 拼出「${z}」`, e.split(''), `${e}：${z}`); });
  const ordS = u.sents.filter(([e]) => { const n = e.split(' ').length; return n >= 3 && n <= 7 && !twoWays(e); });
  if (ordS.length) g.push(() => { const [e, z] = pick(ordS); return { ...order(`连词成句：${z}`, e.split(' '), e, { sep: ' ' }), parts: NEAR[e].parts, say: voiceUrl(e) }; });
  g.push(() => { const ps = pickPairs(ws.filter(([e], i) => !ws.slice(0, i).some(([x]) => x !== e && alike(x, e)))); return ps.length >= 3 ? match('把单词和意思连起来', ps, '读一读，记一记') : null; });
  return g.map((f) => () => f() || g[1]());
}

const UNITS = RAW.map((u) => {
  const grade = u.id[1];
  const pool = RAW.filter((x) => x.id[1] === grade).flatMap((x) => x.words);
  return {
    ...u, icon: ['friends', 'heart', 'star', 'plants', 'palette', 'puzzle'][(u.n - 1) % 6],
    points: [`这个单元学 ${u.words.length} 个单词、${u.sents.length} 个句子，点单词能听读音。`],
    gens: gensOf(u, pool), bank: [],
  };
});
// 所有要读的英文（生成读音文件用：scripts/gen-voice.mjs）
export const ENGLISH = [...UNITS, ...PHONICS];
export const VOICE_TEXTS = [...new Set([...RAW.flatMap((u) => [...u.words.map(([e]) => e), ...u.sents.map(([e]) => e)]), ...PHONICS_TEXTS])];
