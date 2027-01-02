// 界面自动检查（12-23）：发布前跑一遍，约 1 分钟。node scripts/check-ui.mjs
//   node scripts/check-ui.mjs home shop     只查这几页（名字见下面 PAGES）
//   node scripts/check-ui.mjs --selftest     自检：故意放进 7 种坏东西，看是不是都抓得到（改了这个脚本要跑）
//   node scripts/check-ui.mjs --slow        故意放慢网速，看每个入口的加载页（约 40 秒，只跑这一项）
//   node scripts/check-ui.mjs --load        每张图都慢一拍，真的点进每个入口、每个小游戏：加载页一消失，第一屏还缺图就报（约 1 分钟，只跑这一项）
//   node scripts/check-ui.mjs --shots       顺便把每页截图存到 scripts/mini-test/out/ui/
// 自己起一个空数据的本机服务（不碰 data/），用无界面浏览器点开每一页，量这几样：
//   字太小   小于 12 像素（小卡片上的植物名字 11）
//   字太淡   和底色的对比小于 4.5（没解锁的灰底、停用的按钮 3）；底是图片的量不了，不算
//   难点中   手指能点到的范围小于 44×44（360 宽的窄屏放宽到 40）
//   木框套   木框里面又有木框
//   超出屏幕 右边超出屏幕
//   要滚动   建档那几屏（.ob-page）一屏放不下；收藏大厅里的东西（.rm-o）被屋子切掉；小节课（.cl-b）一屏放不下（里面写了 data-long 的本来就是列表、长表单，不算：我的创作首页、出课、出题）
//   点击跑偏 按钮用 ::after 扩大的点击范围铺到了别处
//   卡片挤   同一列里上下两张纸卡隔不到 6 像素，看着像粘在一起
//   没对齐   弹框的叉和标题那一行不在一条线上
//   字没居中 卡片名字牌里的字、按钮里的字，墨迹的正中和牌子的正中差了 1 像素以上（check-center.mjs；--center 只量这一项，列出每一种差多少）
//   方按钮   直角的纯色块按钮，或者 .btn 的手绘图被盖掉了
//   按钮不齐 大按钮不是 36/14、46/17、56/20 三种之一；并排的按钮不一样高；分段条高度不对（规矩见 docs/wiki/rule-ui.md）
//   输入框不齐 能打字的框、答题的答案框和数字键和规矩不一样
//   字号太杂 一页里用了 12 档以上字号
//   报错     页面脚本报错、图片打不开
//   老图     已经重画过的角色，还有地方在拿老样子的图（public/js/redraw.js）
//   node scripts/check-ui.mjs --stats       全站盘点：每种按钮、输入框、小零件长什么样、在哪几页
// 画在画布里的（对战战场、花园行动）量不到，还是要看截图。
import { spawn } from 'node:child_process';
import { tidy } from './tidy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LESSONS, CURIO } from '../public/js/lessons.js';
import { GUIDES } from '../public/js/learn/guides.js';
import { freePort, openChrome, up } from './open-chrome.mjs'; import { center, off, said } from './check-center.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots') ? path.join(ROOT, 'scripts/mini-test/out/ui') : '';
const SELF = args.includes('--selftest');
const only = SELF ? ['home'] : args.filter((a) => !a.startsWith('--'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 看过、决定留着的：[哪一项, 选择器里包含, 为什么]。加的时候一定写原因
const ALLOW = [
  ['字太淡', '.brw-tip > b', '开锅那一下提示正在淡出，截图正好拍在半路；平时是 6 以上'],
  ['字太小', '.tl-svg', '量角器的两圈刻度，18 个数挤在半圈里，再大就叠在一起；小节课里另有放大镜'],
  ['字太小', '.zcard > .rtag', '怪物卡角上的 SSR / UR，字母放 12 会顶出圆边；颜色也能分清'],
];

// ---------- 要查的页面：名字 → 怎么走到那里（在页面里执行） ----------
// tabTo 底栏、go 二级页、tapT 点文字开头是…的按钮、q 点选择器、S 等毫秒
const CARD_MAX = `const Z=await import('/js/store.js');const W=await import('/js/art.js');const k='ice_dragon';for(let l=(Z.derive().plantLevels[k]||1)+1;l<=20;l++)Z.addEvent({type:'upgrade',key:k,level:l,sun:0,label:'自测'});for(let i=(Z.derive().stars[k]||0)+1;i<=5;i++)Z.addEvent({type:'star',key:k,star:i,sun:0,shards:0,label:'自测'});Z.derive().awakened.has(k)||Z.addEvent({type:'awaken',key:k,sun:0,seeds:0,label:'自测'});const sk=Z.skinList().find(x=>(W.SKIN_OWNER||{})[x.key]===k);if(sk&&!Z.derive().skinsOwned.has(sk.key))Z.buySkin(sk.key);if(sk)Z.equipSkin(k,sk.key);`;
// 小游戏排行榜（12-26）：造两个兄弟和一批成绩，只造一次
const RANK = `const Z=await import('/js/store.js');if(!Z.kids().some(k=>k.nickname==='小满')){const me=Z.currentKid();const a=Z.addKid({nickname:'小满',avatar:'nut',grade:'三年级'});const b=Z.addKid({nickname:'豆豆小队长',avatar:'sunflower',grade:'一年级'});let t=Date.now()-9e6;const e=(kid,g,lv,score,s)=>Z.addEvent({type:'rdup',key:'mg:end:'+g,kid,lv,score,t:s,win:true,sun:0,label:'自测',ts:t+=1000});for(let i=1;i<=12;i++)e(me,'slice',i,1000+i*90,60);for(let i=1;i<=9;i++)e(a,'slice',i,i%3?2400:500,60);for(let i=1;i<=7;i++)e(b,'tank',i,1000,80);for(let i=1;i<=4;i++)e(a,'tank',i,1000,60);for(let i=1;i<=6;i++)e(b,'match',i,900,60);e(me,'five',1,100,70);e(a,'five',1,100,50);e(b,'xq',2,100,300);for(const k of ['slice','tank','match'])Z.addEvent({type:'rdup',key:'mg:pick:'+k,kid:a,sun:0,label:'自测',ts:t+=1000}),[1,2,3].forEach(()=>Z.addEvent({type:'rdup',key:'mg:pass',kid:a,correct:5,total:5,sun:0,label:'自测',ts:t+=1000}))}const H=await import('/js/play/house.js');`;
// 家庭榜：再给每个孩子一点这周的作业、对战、升级（刚过零点或周一时，昨天的会落到上周，不影响看排版）
const FAM = `${RANK}{const D=864e5,n=Date.now(),id=(w)=>Z.kids().find(k=>k.nickname===w).id,me=Z.currentKid(),a=id('小满'),b=id('豆豆小队长');if(!Z.derive(a).battles.length){const ev=(o)=>Z.addEvent({sun:0,label:'自测',day:Z.dayOf(o.ts),...o});for(let i=0;i<4;i++)ev({type:'task',key:'hw_all',kid:a,ts:n-i*D});for(let i=0;i<2;i++)ev({type:'task',key:'hw_all',kid:me,ts:n-i*D});for(let i=7;i<10;i++)ev({type:'task',key:'hw_all',kid:me,ts:n-i*D});for(const [k,c] of [[me,2],[a,1]])for(let i=0;i<c;i++)ev({type:'lesson',kid:k,unit:'4a1',correct:5,total:5,sun:4,wrong:[],ts:n-i*D});for(const [k,w] of [[me,24],[a,18],[b,31]])ev({type:'battle',kid:k,wave:w,won:true,ts:n});for(let i=0;i<14;i++)ev({type:'task',key:'water',kid:[me,a,b][i%3],ts:n});ev({type:'upgrade',key:'pea',level:2,kid:me,ts:n});ev({type:'lesson',raid:true,kid:me,unit:'raid',correct:3,total:3,wrong:[],keep:['egg'],ts:n})}}const F=await import('/js/cls/pages.js');`;
// 旧皮肤（12-26 下架）：造几件买过的，看「一件换一件」
// 穿上新皮肤（12-26）：买几件、穿上，看卡面、名字、舞台有没有跟着换
const WEARSK = `{const Z=await import('/js/store.js');const {SKIN_OWNER}=await import('/js/art.js');for(const k of ['trex','nezha','sscout','pcaptain','mthunder','icequeen']){const o=SKIN_OWNER[k];if(!Z.derive().skinsOwned.has(k))Z.addEvent({type:'skin',key:k,sun:0,label:'自测'});if(Z.derive().unlockedPlants.has(o)){if(!Z.derive().activated.has(o))Z.activateCard(o);Z.equipSkin(o,k);}}}`;
const OLDSK = `{const Z=await import('/js/store.js');if(!Z.oldSkins().length)for(const k of ['delta_ace','delta_medic','delta_scout','shades','ninja'])Z.addEvent({type:'skin',key:k,sun:0,label:'自测'})}`;
// 档案（12-26）：给自己造一周的任务（不含今天，怪物也是 5 天前的，免得挡住后面的页面）、两只怪物（一只有回复）、夸夸卡、成长、花销，展示柜摆两枚
// 阳光银行：小猪里 120、一盆熟了、一盆长到一半、攒了 7 元
const BANKD = `{const Z=await import('/js/store.js');const D=864e5,n=Date.now();const at=(i,o)=>Z.addEvent({sun:0,label:'t',ts:n-i*D,day:Z.dayOf(n-i*D),...o});if(!Z.derive().piggy.total){at(9,{type:'bonus',key:'x',sun:3000});at(4,{type:'piggy',amount:120});at(8,{type:'bank',op:'plant',slot:0,n:100,t:7,r:15});at(5,{type:'bank',op:'plant',slot:1,n:120,t:14,r:40});Z.redeemMoney(4,true);Z.setMoneyGoal({label:'足球',yuan:30})}}document.querySelectorAll('.modal-bg').forEach((x)=>x.remove());`;
const MEDATA = `{const Z=await import('/js/store.js');const D=864e5,n=Date.now();if(!Z.derive().zombies.length){const {ZOMBIES}=await import('/js/data.js');const t=Z.activeTasks().slice(0,7);for(let i=1;i<6;i++)for(let j=0;j<=i%3+1;j++)Z.addEvent({type:'task',key:j?t[(i+j)%7].key:'hw_all',label:j?t[(i+j)%7].label:'作业全部写完',sun:20,ts:n-i*D,day:Z.dayOf(n-i*D)});const zb=(z,o)=>Z.addEvent({type:'zombie',key:z.key,label:z.label,zombie:z.zombie,sun:0,ts:n-5*D,day:Z.dayOf(n-5*D),...o});const c=zb(ZOMBIES[0],{note:'我今天没忍住，下次会先想一想',confessed:true});Z.replyConfess(c.id,'谢谢你告诉我们，我们一起想办法');zb(ZOMBIES[1],{sun:5,note:'吃饭的时候一直玩'});Z.addGrowth('第一次自己骑车上坡');Z.addEvent({type:'spend',kind:'game',label:'换 20 分钟游戏时间',sun:40});Z.setProfile({showcase:Z.derive().badges.slice(0,2)});await S(400)}for(let i=0;i<5;i++){await S(150);document.querySelectorAll('.modal-bg').forEach((x)=>x.remove())}}`;
const PAGES = {
  home: `tabTo('home')`,
  homenight: `const H=Date.prototype.getHours;Date.prototype.getHours=()=>22;tabTo('home');await S(300);Date.prototype.getHours=H;if(!document.querySelector('.hm-scene.tod-night'))throw new Error('没变成夜里')`,
  // 最长的名字、五位数阳光：顶栏几样东西不许叠、不许出屏幕，手机横着时状态条在木头栏里、不压地图
  homelong: `const Z=await import('/js/store.js');Z.setProfile({nickname:'名字刚好有十二个字的孩子'});tabTo('home');await S(500);{const L=[...document.querySelectorAll('#topbar>.who,#topbar>.hm-top,#topbar>.sunbox,#topbar>.icon-btn')].map(e=>[e.className,e.getBoundingClientRect()]);for(let i=1;i<L.length;i++)if(L[i][1].left<L[i-1][1].right-1)throw new Error('顶栏叠在一起：'+L[i-1][0]+' 和 '+L[i][0]);if(L.at(-1)[1].right>innerWidth)throw new Error('顶栏出了屏幕');const low=innerHeight<=500&&innerWidth>innerHeight;if(!!document.querySelector('.hm-top')!==low||!!document.querySelector('.hm-status')===low)throw new Error('状态条放错地方');const q=document.querySelector('.hm-scene');q.scrollLeft=80;q.scrollTop=40;if(q.scrollLeft||q.scrollTop)throw new Error('首页的画能被滑走')}`,
  garden: `tabTo('home');await S(200);q('[data-bm=garden]')`,
  bossinfo: `tabTo('home');await S(200);q('[data-bm=bossinfo]')`,
  team: `tabTo('home');await S(200);q('[data-bm=podium]')`,
  workshop: `tabTo('home');await S(200);q('[data-bm=workshop]');await S(700)`,
  tasks: `tabTo('tasks')`,
  taskday: `tabTo('tasks');await S(300);q('[data-tasksec=today]')`,
  taskcat: `tabTo('tasks');await S(300);q('[data-tasksec=home]')`,
  study: `tabTo('study');await S(900)`,
  studylow: `tabTo('study');await S(900);scrollTo(0,99999);await S(300)`, // 大厅最底下：少了哪张海报（拍题默认关着），看有没有留空位
  studygarden: `tabTo('study');await S(900);q('[data-garden]')`,
  studycurio: `tabTo('study');await S(900);q('[data-garden]');await S(500);document.querySelector('.ms-les[data-lesson=spoon]').scrollIntoView({block:'start'});await S(400)`, // 好奇屋列表：小方图里主角有没有被裁掉
  studybars: `const L=await import('/js/study.js');const M=await import('/js/learn/math4.js');
    L.runQuiz([{type:'num',q:M.barsHtml([['二班',30],['一班',31],['三班',48]],'本')+'三班比二班多几本？',a:18}],{title:'条形统计图'});
    await S(450);const bars=[...document.querySelectorAll('.nq .mq-bar > i')].map(i=>i.getBoundingClientRect().width);
    if(!bars[0]||Math.abs(bars[2]/bars[0]-1.6)>.01||Math.abs(bars[1]/bars[0]-31/30)>.01)throw Error('条形比例不对 '+bars)`,
  studybarwide: `const L=await import('/js/study.js');const M=await import('/js/learn/math4.js');
    L.runQuiz([{type:'num',q:M.barsHtml([['一月',1200],['二月',3000]],'本')+'二月多了多少本？',a:1800}],{title:'条形统计图'});
    await S(450);const rows=[...document.querySelectorAll('.nq .mq-bar')];
    if(rows.length!==2 || rows.some(r=>r.querySelector('b').scrollWidth>r.querySelector('b').clientWidth+1)
      || Math.abs(rows[1].querySelector('i').getBoundingClientRect().width/rows[0].querySelector('i').getBoundingClientRect().width-2.5)>.01) throw Error('四位数条形图')`,
  studydoctor: `const L=await import('/js/study.js');const B=await L.loadLearn();const gen=B.unitById('e4a6').gens[2];
    let t;for(let i=0;i<300;i++){t=gen();if(t.focus[0]==='doctor')break}
    if(t.focus[0]!=='doctor') throw Error('未生成医生题');
    L.runQuiz([t],{title:'职业'});await S(400);q('[data-opt]:not([data-opt="医生"])')`,
  studymath: `go('study','math');await S(900)`,
  studychn: `go('study','chn');await S(900)`,
  studyles: `const L=await import('/js/study.js');await L.loadLearn();go('study','math');await S(900);q('[data-unit="4a4"]')`,
  studyguide: `const L=await import('/js/study.js');await L.loadLearn();go('study','math');await S(900);q('[data-unit="4a4"]');await S(700);q('[data-guide]');await S(500);for(let i=0;i<8&&!document.querySelector('[data-gopt]');i++){q('[data-gnext]');await S(300)}await S(400)`,
  studyrules: `go('study','math');await S(900);q('[data-rules]')`,
  quiz: `tabTo('study');await S(900);(await import('/js/study.js')).runQuiz([{type:'choice',q:'哪个是声母?',opts:['o','ao','ang','f'],a:'f'},{type:'tf',q:'3 比 5 大',opts:['对','错'],a:'错'}],{title:'拼音'});await S(400)`,
  quizok: `(await import('/js/study.js')).runQuiz([{type:'choice',q:'哪个是声母？',opts:['o','ao','ang','f'],a:'f'},{type:'tf',q:'3 比 5 大',opts:['对','错'],a:'错'}],{title:'拼音'});await S(400);q('[data-opt=ao]');await S(200);q('[data-opt=o]')`,
  quiztry: `const L=await import('/js/study.js');await L.loadLearn();L.runQuiz([{type:'choice',q:'<small class="lq-zh">用英语怎么说？</small>我们来擦窗户吧。',unit:'e4a1',opts:["Let's open the window.","Let's clean the window.","Let's clean the door.","Let's clean the desk."],a:"Let's clean the window.",mean:{"Let's open the window.":'我们来打开窗户吧'},hint:'窗户你已经找对了，再找找「擦」是哪个词。'},{type:'tf',q:'1',opts:['对','错'],a:'对'}],{title:'Unit 1'});await S(500);q('[data-opt="Let\\'s open the window."]')`,
  quizyes: `const L=await import('/js/study.js');await L.loadLearn();L.runQuiz([{type:'choice',q:'<small class="lq-zh">用英语怎么说？</small>我们来擦窗户吧。',unit:'e4a1',opts:["Let's open the window.","Let's clean the window.","Let's clean the door.","Let's clean the desk."],a:"Let's clean the window.",parts:[["Let's",'我们来…吧'],['clean','擦、打扫',1],['the window','窗户']],more:"想说「擦黑板」，只换最后一个词：Let's clean the blackboard."},{type:'tf',q:'1',opts:['对','错'],a:'对'}],{title:'Unit 1'});await S(500);q('[data-opt="Let\\'s clean the window."]')`,
  quiznum: `(await import('/js/study.js')).runQuiz([{type:'num',q:'李叔叔家有一块长方形菜地，长 145 米，宽 23 米。这块菜地的面积是多少平方米？',a:3335,why:'长 × 宽：145 × 23 = 3335'},{type:'tf',q:'1',opts:['对','错'],a:'对'}],{title:'三位数乘两位数'});await S(400);q('[data-k="3"]');q('[data-k="7"]')`,
  quiznumno: `(await import('/js/study.js')).runQuiz([{type:'num',q:'李叔叔家有一块长方形菜地，长 145 米，宽 23 米。这块菜地的面积是多少平方米？',a:3335,why:'长 × 宽：145 × 23 = 3335'},{type:'tf',q:'1',opts:['对','错'],a:'对'}],{title:'三位数乘两位数'});await S(400);q('[data-k="7"]');q('[data-submit]');await S(200);q('[data-again]');await S(200);q('[data-k="8"]');q('[data-submit]')`,
  quizorder: `const U=await import('/js/learn/util.js');const L=await import('/js/study.js');await L.loadLearn();L.runQuiz([U.order('把词排成一句话：我们来擦窗户吧。',["Let's",'clean','the','window'],'',{sep:' '}),U.match('把量词和事物连起来',[['一头','牛'],['一匹','马'],['一条','鱼'],['一棵','树']],'')],{title:'排一排'});await S(400);q('[data-qxtok="1"]')`,
  quizmatch: `const U=await import('/js/learn/util.js');const L=await import('/js/study.js');await L.loadLearn();L.runQuiz([U.match('把量词和事物连起来',[['一头','牛'],['一匹','马'],['一条','鱼'],['一棵','树']],'')],{title:'连一连'});await S(400);q('[data-qxl="1"]')`,
  quizangle: `const U=await import('/js/learn/tools.js');const L=await import('/js/study.js');await L.loadLearn();L.runQuiz([U.TOOL_GENS['4a3'][0]()],{title:'角的度量'})`,
  quizlong: `(await import('/js/study.js')).runQuiz([{type:'choice',q:'「强壮」是什么意思？',opts:['身体结实，很有力气','跑得很快的样子','个子长得特别高，比班里别的同学都要高出一大截','很会唱歌'],a:'身体结实，很有力气'}],{title:'词语：第三单元'});await S(400);q('[data-opt=很会唱歌]');await S(200);q('[data-opt=跑得很快的样子]')`,
  quizsay: `const U=await import('/js/learn/util.js');(await import('/js/study.js')).runQuiz([{type:'choice',q:U.sayBtn('apple')+' 听到的是哪个单词？',opts:['apple','banana','orange','pear'],a:'apple'}],{title:'Unit 1：水果'});await S(400)`,
  quizsay2: `const U=await import('/js/learn/util.js');(await import('/js/study.js')).runQuiz([{type:'choice',q:'apple '+U.sayBtn('apple','')+' 是什么意思？',opts:['苹果','香蕉','橘子','梨'],a:'苹果'}],{title:'Unit 1：水果'});await S(400)`,
  unit: `go('study','math');await S(900);q('.ms-list [data-unit]');await S(500);document.querySelector('.ms-ksay')?.scrollIntoView({block:'center'})`,
  quiznumshort: `(await import('/js/study.js')).runQuiz([{type:'num',q:'25 × 4 = ？',a:100}],{title:'乘法'});await S(400)`, // 12-27：原来也叫 quiznum，和上面那条长题目重名，上面那条一直没被查到（eslint 的「重复的键」报出来的）
  loadfull: `tabTo('sport');(await import('/js/loading.js')).startLoad('battle',{pic:'/sprites/plants/frost_nut.webp'});await S(500)`,
  loaddg: `(await import('/js/loading.js')).startLoad('dg',{title:'蘑菇地窖'});await S(500)`,
  loadmini: `tabTo('shop');(await import('/js/loading.js')).startLoad('page',{mini:true,title:'翻开卡片'});await S(500)`,
  loadblock: `tabTo('study');await S(400);document.querySelector('#view').innerHTML=(await import('/js/loading.js')).loadBlock('study');await S(300)`,
  lobby: `tabTo('sport')`,
  adv: `tabTo('sport');await S(300);q('[data-sportsec=adv]')`,
  world: `tabTo('sport');await S(300);q('[data-sportsec=adv]');await S(300);q('[data-openworld=day]')`,
  advhard: `tabTo('sport');await S(300);q('[data-sportsec=adv]');await S(300);q('.adv-modes [data-advmode=hard]')`,
  worldnm: `tabTo('sport');await S(300);q('[data-sportsec=adv]');await S(300);q('.adv-modes [data-advmode=nm]');await S(300);q('[data-openworld=night]')`,
  pick: `(await import('/js/adventure.js')).openPlantPicker();await S(500)`,
  lv: `(await import('/js/adventure.js')).openLevel((await import('/js/data.js')).LEVELS.find((l) => l.moves.length > 2).id);await S(400)`,
  exstart: `(await import('/js/learn/exercise.js')).startExercise('squat');await S(500)`,
  exwin: `(await import('/js/learn/exercise.js')).startExercise('mini');await S(400);q('[data-a=manual]');await S(4600);for(let i=0;i<40&&!document.querySelector('.modal-bg');i++){document.querySelector('#ex-tap')?.click();await S(document.querySelector('.rest')?1000:260)}await S(300);[...document.querySelectorAll('.modal-bg button')].find((b)=>/先记下/.test(b.textContent)).click();await S(900)`,
  sportlog: `tabTo('tasks');await S(300);q('[data-tasksec=sport]');await S(300);document.querySelector('.sp-move').scrollIntoView({block:'start'})`,
  dg: `tabTo('sport');await S(300);q('[data-sportsec=dg]')`,
  tower: `tabTo('sport');await S(300);q('[data-sportsec=dg]');await S(300);q('[data-dgpick=tower]')`,
  dgbag: `tabTo('sport');await S(300);q('[data-sportsec=dg]');await S(300);q('[data-dgequip]');await S(900)`,
  chess: `tabTo('sport');await S(300);q('[data-sportsec=chess]');await S(900)`,
  battle: `(await import('/js/battle.js')).openBattle();await S(900)`,
  water: `const Z=await import('/js/store.js');for(const k of ['fountain','tower','dock'])Z.addEvent({type:'rdup',key:'work:'+k,use:{},label:'自测',sun:0});(await import('/js/battle.js')).openBattle();await S(900);[...document.querySelectorAll('.modal-bg button')].find((x)=>x.textContent.includes('开始对战')).click();await S(3500);for(let i=0;i<30;i++){const b=window.__battle;if(b.state.placing)b.slot(0);else if(b.state.pendingPicks)b.pick(0);else if(!b.state.paused)break;await S(150)}await S(900)`,
  works: `const Z=await import('/js/store.js');for(const k of ['fountain','tower','dock'])Z.addEvent({type:'rdup',key:'work:'+k,use:{},label:'自测',sun:0});tabTo('home');await S(400)`,
  playgo: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=snow]');await S(400)`,
  play: `(await import('/js/play/house.js')).openHouse();await S(500)`,
  playpick: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=xq]');await S(300);document.querySelector('.ph-one [data-a=pick]')?.click();await S(300);document.querySelector('.ph-one [data-a=two]')?.click();await S(200)`,
  playrank: `${RANK}H.openRank();await S(400)`, rankopen: `${RANK}H.openRank();await S(400);q('[data-rktab=open]');await S(500)`, ranklv: `${RANK}H.openRank();await S(400);q('[data-rktab=lv]');await S(500)`,
  arena: `${FAM}{const W=Z.arenaWeek(Z.derive().day);Z.kids().slice(0,4).forEach((k,i)=>i!==1&&Z.addEvent({type:'lesson',arena:true,side:true,week:W,kid:k.id,unit:'arena',correct:9-i*2,total:10,wrong:[],sun:0,label:'自测',ts:Date.now()+i}))}tabTo('study');await S(500);q('[data-arena]');await S(500)`,
  ranklist: `${RANK}H.openRank();await S(300);q('[data-rklist=small]');await S(400)`, rankbig: `${RANK}H.openRank();await S(300);q('[data-rklist=big]');await S(400)`,
  longzero: `${RANK}const NM=['假孩子小满','Christopher','名字刚好有十二个字的孩子','假孩子豆豆'];const OLD=Z.kids().map(k=>[k.id,k.nickname]);OLD.forEach(([id],i)=>Z.setProfile({nickname:NM[i%4]},{kid:id}));const F=await import('/js/cls/pages.js');F.openFamilyBoard();await S(700);OLD.forEach(([id,n])=>Z.setProfile({nickname:n},{kid:id}))`, longwave: `${FAM}const NM=['假孩子小满','Christopher','名字刚好有十二个字的孩子','假孩子豆豆'];const OLD=Z.kids().map(k=>[k.id,k.nickname]);OLD.forEach(([id],i)=>Z.setProfile({nickname:NM[i%4]},{kid:id}));F.openFamilyBoard();await S(300);q('[data-fbtab=wave]');await S(600);OLD.forEach(([id,n])=>Z.setProfile({nickname:n},{kid:id}))`, longteam: `${FAM}const NM=['假孩子小满','Christopher','名字刚好有十二个字的孩子','假孩子豆豆'];const OLD=Z.kids().map(k=>[k.id,k.nickname]);OLD.forEach(([id],i)=>Z.setProfile({nickname:NM[i%4]},{kid:id}));F.openFamilyBoard('team');await S(700);OLD.forEach(([id,n])=>Z.setProfile({nickname:n},{kid:id}))`,
  team3: `${FAM}{const x=Z.kids().find(k=>k.nickname==='小测')||Z.kids()[1];Z.setProfile({deleted:true},{kid:x.id});F.openFamilyBoard('team');await S(700);Z.setProfile({deleted:false},{kid:x.id})}`, teamold: `${FAM}{const ks=Z.kids(),t=Date.now()-7*864e5;for(let i=0;i<45;i++)Z.addEvent({type:'task',key:'water',kid:ks[i%ks.length].id,sun:0,label:'自测',ts:t+i,day:new Date(t+288e5).toISOString().slice(0,10)})}F.openFamilyBoard('team');await S(700)`,
  teamopen: `${FAM}{const g=Z.derive().team.now,ks=Z.kids(),n=Date.now();for(let i=g.total;i<g.tiers[0].need;i++)Z.addEvent({type:'task',key:'water',kid:ks[i%ks.length].id,sun:0,label:'自测',ts:n+i})}F.openFamilyBoard('team');await S(700)`,
  famzero: `${RANK}const F=await import('/js/cls/pages.js');F.openFamilyBoard();await S(700)`, famcrown: `${FAM}F.openFamilyBoard();await S(700)`, famhw: `${FAM}F.openFamilyBoard();await S(300);q('[data-fbtab=hw]');await S(600)`, famstreak: `${FAM}F.openFamilyBoard();await S(300);q('[data-fbtab=streak]');await S(600)`, famstudy: `${FAM}F.openFamilyBoard();await S(300);q('[data-fbtab=study]');await S(600)`, famwave: `${FAM}F.openFamilyBoard();await S(300);q('[data-fbtab=wave]');await S(600)`, famteam: `${FAM}F.openFamilyBoard('team');await S(700)`,
  playtower: `${RANK}H.openFor('tower');await S(500)`, playtop: `${RANK}H.openHouse();await S(500)`, playown: `${RANK}H.openHouse();await S(500);q('[data-mg=slice]');await S(300);document.querySelector('.ph-one [data-a=less]')?.click();await S(200);document.querySelector('.ph-one [data-n="2"]')?.click();await S(200)`,
  gmoto: `(await import('/js/play/hangar.js')).openGear('moto');await S(500)`,  gmotog: `(await import('/js/play/hangar.js')).openGear('moto');await S(500);q('[data-tab=g]');await S(300)`,  gmotom: `(await import('/js/play/hangar.js')).openGear('moto');await S(500);q('[data-tab=m]');await S(300)`,  gracem: `(await import('/js/play/hangar.js')).openGear('race');await S(500);q('[data-tab=m]');await S(300)`,  grace: `(await import('/js/play/hangar.js')).openGear('race');await S(500)`,  ghill: `(await import('/js/play/hangar.js')).openGear('hill');await S(500)`,  ghillm: `(await import('/js/play/hangar.js')).openGear('hill');await S(500);q('[data-tab=m]');await S(300)`,  oneduo: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=duo]');await S(400)`,  onerace: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=race]');await S(400)`,  onejump: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=jump]');await S(400)`, onedig: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=dig]');await S(400)`, onepipe: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=pipe]');await S(400)`,  onehigh: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=high]');await S(400)`,
  hangar: `(await import('/js/play/hangar.js')).openGear('plane');await S(500)`, garage: `(await import('/js/play/hangar.js')).openGear('tank');await S(500)`, garageg: `(await import('/js/play/hangar.js')).openGear('tank');await S(400);q('[data-tab=g]');await S(300)`, armory: `(await import('/js/play/hangar.js')).openGear('run');await S(500)`, armoryw: `(await import('/js/play/hangar.js')).openGear('run');await S(400);q('[data-tab=w]');await S(300)`, playfair: `${RANK}(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=tank]');await S(400);q('[data-a=fair]');await S(300)`, hangarg: `(await import('/js/play/hangar.js')).openGear('plane');await S(400);q('[data-tab=g]');await S(200);q('[data-id=g10]');await S(300)`, planeone: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=plane]');await S(400)`,
  // 局里点「做一组题」：答题页要真的在最上面、点得到（12-26 手机上被游戏盖住，只有声音），做完游戏要移回来
  evoquiz: `const top=(s)=>{const e=[...document.querySelectorAll(s)].pop();if(!e)throw new Error('没有 '+s);const r=e.getBoundingClientRect();const x=document.elementFromPoint(r.left+r.width/2,Math.min(innerHeight-2,r.top+Math.min(r.height/2,20)));if(!x||!(e===x||e.contains(x)))throw new Error('被盖住了 '+s+'，最上面是 '+(x&&x.className))};const L=await import('/js/study.js');await L.loadLearn();const G=await import('/js/evo/gate.js');await G.openGate(()=>{});await S(900);const X=window.__evo;top('.pl-arena canvas');X.ask();X.ask();await S(1200);if(document.querySelectorAll('.modal.nq').length!==1)throw new Error('答题页开了 '+document.querySelectorAll('.modal.nq').length+' 个');top('.modal.nq .cp-back');top('.modal.nq .nq-q');q('.modal.nq [data-quit]');await S(500);top('.pl-arena canvas');X.ask();await S(1200)`,
  talequiz: `const top=(s)=>{const e=[...document.querySelectorAll(s)].pop();if(!e)throw new Error('没有 '+s);const r=e.getBoundingClientRect();const x=document.elementFromPoint(r.left+r.width/2,Math.min(innerHeight-2,r.top+Math.min(r.height/2,20)));if(!x||!(e===x||e.contains(x)))throw new Error('被盖住了 '+s+'，最上面是 '+(x&&x.className))};const L=await import('/js/study.js');await L.loadLearn();const G=await import('/js/tale/gate.js');await G.openGate(()=>{});await S(900);const X=window.__tale;top('.pl-arena canvas');X.ask();X.ask();await S(1200);if(document.querySelectorAll('.modal.nq').length!==1)throw new Error('答题页开了 '+document.querySelectorAll('.modal.nq').length+' 个');top('.modal.nq .cp-back');top('.modal.nq .nq-q');q('.modal.nq [data-quit]');await S(500);top('.pl-arena canvas');X.ask();await S(1200)`,
  bridgequiz: `const top=(s)=>{const e=[...document.querySelectorAll(s)].pop();if(!e)throw new Error('没有 '+s);const r=e.getBoundingClientRect();const x=document.elementFromPoint(r.left+r.width/2,Math.min(innerHeight-2,r.top+Math.min(r.height/2,20)));if(!x||!(e===x||e.contains(x)))throw new Error('被盖住了 '+s+'，最上面是 '+(x&&x.className))};const L=await import('/js/study.js');await L.loadLearn();const X=await (await import('/js/play/house.js')).start('bridge',7,{},()=>{});await S(600);top('.pl-arena canvas');const D=X.g.dbg;D.openLook();D.look=0;D.study();D.study();await S(1200);if(document.querySelectorAll('.modal.nq').length!==1)throw new Error('答题页开了 '+document.querySelectorAll('.modal.nq').length+' 个');top('.modal.nq .cp-back');top('.modal.nq .nq-q');q('.modal.nq [data-quit]');await S(500);top('.pl-arena canvas');if(X.K.wait)throw new Error('关了答题页，游戏没接着走');D.study();await S(900)`,
  onebridge: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=bridge]');await S(400)`, bridgebook: `{const Z=await import('/js/store.js');const P=(await import('/js/play/bridge-plan.js')).PLANS;for(const l of [2,5,12,17])Z.addEvent({type:'rdup',key:'mg:end:bridge',lv:l,win:true,score:950,b:P[l][2][3],star:3,label:'自测',sun:0});Z.addEvent({type:'rdup',key:'mg:plan:bridge',lv:5,n:0,label:'自测',sun:0})}(await import('/js/play/bridge-book.js')).openBook();await S(500)`, bridgeone: `{const Z=await import('/js/store.js');const P=(await import('/js/play/bridge-plan.js')).PLANS;for(const l of [2,5,12,17])Z.addEvent({type:'rdup',key:'mg:end:bridge',lv:l,win:true,score:950,b:P[l][2][3],star:3,label:'自测',sun:0});Z.addEvent({type:'rdup',key:'mg:plan:bridge',lv:5,n:0,label:'自测',sun:0})}(await import('/js/play/bridge-book.js')).openBook();await S(400);q('[data-bb="5"]');await S(400)`,
  playlv: `(await import('/js/play/house.js')).openHouse();await S(400);q('[data-mg=tank]');await S(300);document.querySelector('.ph-one [data-a=more]')?.click();await S(300)`,
  playboss: `${RANK}H.openHouse();await S(500);q('[data-mg=tank]');await S(300);while(!document.querySelector('.ph-one [data-n="5"]'))document.querySelector('.ph-one [data-a=less]').click();q('.ph-one [data-n="5"]');await S(300)`,
  exppick: `const Z=await import('/js/store.js');Z.expGate()||Z.addEvent({type:'lesson',unit:'2a1',name:'自测',subj:'math',key:'math_lesson',cat:'study',correct:5,total:5,ru:{},sun:0});(await import('/js/learn/expedition.js')).openExpeditions();await S(500);document.querySelector('[data-spot=forest]').click();await S(300);if(!document.querySelector('.exp-cand .in-deck'))document.querySelector('[data-ek]').click();await S(300)`,
  expnone: `const Z=await import('/js/store.js');Z.expGate()||Z.addEvent({type:'lesson',unit:'2a1',name:'自测',subj:'math',key:'math_lesson',cat:'study',correct:5,total:5,ru:{},sun:0});Z.derive().expeditions.length||Z.addEvent({type:'expedition',spot:'river',keys:['pea'],end:Date.now()+72e5,label:'自测',sun:0});(await import('/js/learn/expedition.js')).openExpeditions();await S(500);document.querySelector('[data-spot=forest]').click();await S(500)`,
  exped: `const Z=await import('/js/store.js');for(const k of ['fountain','tower','dock'])Z.addEvent({type:'rdup',key:'work:'+k,use:{},label:'自测',sun:0});for(const [spot,h] of [['mine',2],['river',-1]])Z.derive().expeditions.some(e=>e.spot===spot)||Z.addEvent({type:'expedition',spot,keys:spot==='mine'?['nut','cherry','ice_pea']:['pea','sunflower'],end:Date.now()+h*36e5,label:'自测',sun:0});(await import('/js/learn/expedition.js')).openExpeditions();await S(600)`,
  how: `(await import('/js/app.js')).openHow('battle');await S(300);q('.hw-more')`,
  ...Object.fromEntries(['battle', 'coop', 'adv', 'dg', 'chess'].map((k) => [`how_${k}`, `(await import('/js/app.js')).openHow('${k}');await S(300)`])), // 五种玩法的四步图，一屏看全
  room: `go('plants')`,
  plants: `go('plants');await S(300);tapT('我的伙伴')`,
  lab: `go('plants');await S(300);tapT('实验室');await S(500)`,
  bankfull: `${BANKD}{const Z=await import('/js/store.js');if(!Z.derive().piggy.slots[2])Z.bankPlant(2,200,14)}go('shop','bank')`,
  labhot: `go('plants');await S(300);tapT('实验室');await S(500);const put=async(k)=>{const c=document.querySelector('[data-tpk="'+k+'"]');if(!c.classList.contains('sel'))c.click();await S(260)};await put('fire_pea');await put('ice_pea');await S(300)`, labcold: `go('plants');await S(300);tapT('实验室');await S(500);const put=async(k)=>{const c=document.querySelector('[data-tpk="'+k+'"]');if(!c.classList.contains('sel'))c.click();await S(260)};await put('pea');await put('nut');await S(300)`,
  labbrew1: `go('plants');await S(300);tapT('实验室');await S(500);const L=await import('/js/learn/lab-brew.js');L.brew({ks:['fire_pea','ice_pea'],rar:'史诗'});await S(1350)`,
  labbrew2: `go('plants');await S(300);tapT('实验室');await S(500);const L=await import('/js/learn/lab-brew.js');L.brew({ks:['fire_pea','ice_pea'],rar:'史诗'});await S(2350)`,
  // 第三把火一旺就不让它往下走（截图比画面慢半拍，不停住会拍到闪白）
  labbrew3: `go('plants');await S(300);tapT('实验室');await S(500);const L=await import('/js/learn/lab-brew.js');L.brew({ks:['fire_pea','ice_pea'],rar:'史诗'});const T=window.setTimeout;window.setTimeout=(f,ms)=>document.querySelector('.bw3')?0:T(f,ms);for(let i=0;i<120&&!document.querySelector('.bw3');i++)await new Promise(r=>T(r,40));await new Promise(r=>T(r,300));window.setTimeout=T`,
  labbrew4: `go('plants');await S(300);tapT('实验室');await S(500);const L=await import('/js/learn/lab-brew.js');L.brew({ks:['fire_pea','ice_pea'],rar:null});const T=window.setTimeout;window.setTimeout=(f,ms)=>document.querySelector('.bw3')?0:T(f,ms);for(let i=0;i<120&&!document.querySelector('.bw3');i++)await new Promise(r=>T(r,40));await new Promise(r=>T(r,300));window.setTimeout=T`,
// 坩埚房（12-26）：放两株 → 开锅中 → 没成功 → 成功；新孩子放不了第二株的退回只放一株
  labput: `go('plants');await S(300);tapT('实验室');await S(500);const put=async(k)=>{const c=document.querySelector('[data-tpk="'+k+'"]');if(!c.classList.contains('sel'))c.click();await S(260)};await put('cherry');await put('fire_pea')`,
  labbrew: `go('plants');await S(300);tapT('实验室');await S(500);const put=async(k)=>{const c=document.querySelector('[data-tpk="'+k+'"]');if(!c.classList.contains('sel'))c.click();await S(260)};await put('cherry');await put('fire_pea');q('[data-labgo]');await S(1500)`,
  labfail: `go('plants');await S(300);tapT('实验室');await S(500);const put=async(k)=>{const c=document.querySelector('[data-tpk="'+k+'"]');if(!c.classList.contains('sel'))c.click();await S(260)};await put('cherry');await put('fire_pea');q('[data-labgo]');for(let i=0;i<40&&!document.querySelector('.lr-modal');i++)await S(200)`,
  labwin: `go('plants');await S(300);tapT('实验室');await S(500);const put=async(k)=>{const c=document.querySelector('[data-tpk="'+k+'"]');if(!c.classList.contains('sel'))c.click();await S(260)};const L=await import('/js/learn/lab.js');L.playReveal({ks:['fire_pea','ice_pea'],key:'steam_pea',cost:{pea:10},book:['配方书','31 / 80'],skip:true});await S(2200)`,
  labfound: `go('plants');await S(300);tapT('实验室');await S(500);const put=async(k)=>{const c=document.querySelector('[data-tpk="'+k+'"]');if(!c.classList.contains('sel'))c.click();await S(260)};const L=await import('/js/learn/lab-brew.js');const A=await import('/js/art.js');const r=(k)=>'<span class="lr-ring"><img class="lr-rimg" src="/sprites/lab/lab_ing_ring.webp"><span class="lr-rp">'+A.plantSvg(k,46)+'</span></span>';L.showResult({kind:'found',stage:'l',art:'<img class="lr-book" src="/sprites/room/door_book.webp">',title:'发现新配方！',left:['融合要花','<span>'+A.seedSvg('pea',24)+'10</span>'],right:['会得到','一株新植物'],mid:'<div class="lr-eq">'+r('fire_pea')+'<img class="lr-plus" src="/sprites/lab/lab_ing_plus_v2.webp">'+r('ice_pea')+'</div>',say:'本周神秘配方！灵感 +5、碎片 +10',sub:'配方记在配方书里了，随时能来',btns:[['等等再说'],['马上融合',null,true]]});await S(500)`,
  labbook: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=book]')`,
  labhidden: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=hidden]')`,
  labduo: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=duo]')`,
  labshiny: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=shiny]')`,
  hidm: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=hidden]');await S(300);document.querySelector('.lab-hc').click();await S(400)`,
  duom: `go('plants');await S(300);tapT('实验室');await S(500);q('[data-labsec=duo]');await S(300);document.querySelector('.lab-hc').click();await S(400)`,
  shinymid: `go('plants');await S(300);tapT('实验室');await S(500);const St=await import('/js/store.js');for(let i=0;i<2;i++)St.addEvent({type:'lab_shiny',r:'hug_pea',cost:{},shiny:false,wild:1,sun:0,label:'t'});q('[data-labsec=shiny]');await S(300);q('[data-shiny=hug_pea]')`,
  shinym: `go('plants');await S(300);tapT('实验室');await S(500);const St=await import('/js/store.js');St.derive().lab.shiny.has('hug_pea')||St.addEvent({type:'lab_shiny',r:'hug_pea',cost:{},shiny:true,sun:0,label:'t'});q('[data-labsec=shiny]');await S(300);document.querySelector('.lab-hc').click();await S(400)`,
  dex: `go('plants');await S(300);tapT('怪物图鉴')`,
  shop: `tabTo('shop')`,
  shopreward: `go('shop','reward')`, bank: `${BANKD}go('shop','bank');await S(900)`, banknew: `go('shop','bank');await S(700)`, bankpig: `${BANKD}go('shop','bank');await S(700);q('[data-pig]');await S(300)`, bankplant: `${BANKD}go('shop','bank');await S(700);q('[data-pot="2"]');await S(300)`, bankpot: `${BANKD}go('shop','bank');await S(700);q('[data-pot="1"]');await S(300)`, bankhar: `${BANKD}go('shop','bank');await S(700);q('[data-pot="0"]');await S(1600)`, bankbook: `${BANKD}go('shop','bank');await S(700);q('[data-book]');await S(300)`,
  money: `${BANKD}go('shop','money');await S(900)`, moneymax: `${BANKD}{const Z=await import('/js/store.js');Z.setScopedSettings('',{moneyWeekCap:20});Z.setScopedSettings(Z.currentKid(),{moneyWeekCap:20})}go('shop','money');await S(900);const b=document.querySelectorAll('.bk-chip');b[b.length-1].click();await S(200)`, moneygoal: `${BANKD}go('shop','money');await S(900);q('[data-goal]');await S(300)`, moneyuse: `${BANKD}go('shop','money');await S(900);q('[data-use]');await S(300)`, coupon: `go('shop','coupon')`,
  skinshop: `go('shop','skin')`, skintheme: `go('shop','skin');await S(300);q('[data-skintheme=sea]')`, skintheme2: `go('shop','skin');await S(600);q('[data-skintheme=sunwing]')`, skintheme3: `go('shop','skin');await S(600);q('[data-skintheme=jadesword]')`, skintheme4: `go('shop','skin');await S(600);q('[data-skintheme=starship]')`, skinown: `C.openCard('pea',{tab:'skin',tryOn:'starship'})`,
  skinold: `${OLDSK}go('shop','skin')`, skinswaps: `${OLDSK}go('shop','skin');await S(300);q('[data-skintheme=west]')`,
  skinswap: `${OLDSK}(await import('/js/app.js')).onBuySkin('dasheng')`,
  wish: `go('shop','wish')`,
  me: `go('me')`, mesex: `{const Z=await import('/js/store.js');Z.setProfile({gender:'',nickname:'花园小队长'})}go('me')`, mefull: `${MEDATA}go('me');for(let i=0;i<6;i++){await S(200);document.querySelectorAll('.modal-bg').forEach((x)=>x.remove())}`,
  mweek: `${MEDATA}go('me','week')`, grow: `${MEDATA}go('me','grow')`, mtalk: `${MEDATA}go('me','talk')`, rec: `${MEDATA}go('me','ledger')`,
  melook: `go('me');await S(300);q('.me-face')`, metitle: `go('me');await S(300);q('.me-title')`,
  rules: `go('me');await S(300);q('[data-act=rules]')`,
  badges: `go('badges')`,
  badge: `go('badges');await S(300);q('.medal-card.got')`,
  shelf: `go('badges');await S(300);q('.medal-card.got');await S(300);q('[data-a=show]');await S(200);document.querySelector('.modal-bg').click();await S(400);go('me');await S(300);`,
  settings: `document.querySelector('#settings-btn').click()`,
  cardinfo: `C.openCard('ice_dragon',{tab:'info'})`,
  // 没得到的植物「怎么得到」：秘境、双生、配方、每周 Boss、勋章、任务各一种（全解锁时也能这样打开）
  lkhid: `go('plants');await S(300);tapT('我的伙伴');await S(400);{const b=document.createElement('button');b.dataset.dexplant='pumpkin_knight';document.querySelector('#view').append(b);b.click();b.remove()}await S(400)`,
  lkduo: `go('plants');await S(300);tapT('我的伙伴');await S(400);{const b=document.createElement('button');b.dataset.dexplant='duo_mint';document.querySelector('#view').append(b);b.click();b.remove()}await S(400)`,
  lkboss: `go('plants');await S(300);tapT('我的伙伴');await S(400);{const b=document.createElement('button');b.dataset.dexplant='corn';document.querySelector('#view').append(b);b.click();b.remove()}await S(400)`,
  lkbadge: `go('plants');await S(300);tapT('我的伙伴');await S(400);{const b=document.createElement('button');b.dataset.dexplant='rocket';document.querySelector('#view').append(b);b.click();b.remove()}await S(400)`,
  lkcat: `go('plants');await S(300);tapT('我的伙伴');await S(400);{const b=document.createElement('button');b.dataset.dexplant='broom';document.querySelector('#view').append(b);b.click();b.remove()}await S(400)`,
  cardup: `C.openCard('popcorn_dragon',{tab:'up'})`,
  cardstar: `C.openCard('ice_dragon',{tab:'star'})`,
  cardawaken: `C.openCard('ice_dragon',{tab:'awaken'})`,
  cardskin: `C.openCard('candy_pea',{tab:'skin'})`,
  cardskin3: `C.openCard('fire_pea',{tab:'skin'});await S(400);document.querySelectorAll('.sk-tile')[1].click()`, cardskin3b: `C.openCard('nut',{tab:'skin'});await S(400);document.querySelectorAll('.sk-tile')[1].click()`, // 12-26 新皮肤：徽章、本事
  // 详情页的几种状态（12-26 重排）：没得到、从弹框里打开（走不开）、试穿中、满级满星觉醒又穿着皮肤（会写数据，放在后面）
  cardlock: `const Z=await import('/js/store.js');const {PLANTS}=await import('/js/data.js');C.openCard(Object.keys(PLANTS).find(k=>!Z.derive().unlockedPlants.has(k))||'pumpkin_knight')`,
  wearlist: `${WEARSK}go('plants');await S(300);tapT('我的伙伴');tapT('坚果');await S(2600);document.querySelectorAll('.modal-bg').forEach((x)=>x.remove());document.querySelector('[data-card=nut]')?.scrollIntoView({block:'center'})`, wearcard: `${WEARSK}C.openCard('nut')`, wearup: `${WEARSK}C.openCard('nut',{tab:'up'})`, wearskin: `${WEARSK}C.openCard('nut',{tab:'skin'})`,
  wearturn2: `{const Z=await import('/js/store.js');if(!Z.derive().skinsOwned.has('fireworkblade'))Z.addEvent({type:'skin',key:'fireworkblade',sun:0,label:'自测'});Z.equipSkin('duo_kumquat',null);}C.openCard('duo_kumquat',{tab:'skin'});await S(500);[...document.querySelectorAll('.sk-tile')].find(x=>x.dataset.try==='fireworkblade').click();await S(300);q('[data-wear=fireworkblade]');await S(1000)`,
  wearturn: `${WEARSK}{const Z=await import('/js/store.js');Z.equipSkin('nut',null);}C.openCard('nut',{tab:'skin'});await S(400);[...document.querySelectorAll('.sk-tile')].find(x=>x.dataset.try==='trex').click();await S(200);q('[data-wear=trex]');await S(500)`,
  cardtry: `C.openCard('candy_pea',{tab:'skin'});await S(400);document.querySelectorAll('.sk-tile')[1].click()`,
  cardshop: `C.openCard('pea',{tab:'skin'})`, // 没有皮肤的植物：带去皮肤大厅
  cardin: `C.openCard('pea');await S(400);C.openCard('ice_dragon',{tab:'awaken'})`,
  cardmax: `${CARD_MAX}C.openCard('ice_dragon')`,
  cardmaxup: `${CARD_MAX}C.openCard('ice_dragon',{tab:'up'})`,
  cardmaxstar: `${CARD_MAX}C.openCard('ice_dragon',{tab:'star'})`,
  cardmaxawaken: `${CARD_MAX}C.openCard('ice_dragon',{tab:'awaken'})`,
  cardmaxskin: `${CARD_MAX}C.openCard('ice_dragon',{tab:'skin'})`,
  // 选好了计划、有本周主攻；三件全做完（会写数据，放在最后）
  taskplan: `const st=await import('/js/store.js');const k=st.activeTasks().filter(t=>t.key!=='hw_all'&&(t.freq||'day')==='day').map(t=>t.key);st.setPlan(k.slice(0,3));st.setFocusTask(st.currentKid(),k[5]);tabTo('tasks');await S(300);q('[data-tasksec=today]')`,
  taskwon: `const st=await import('/js/store.js');const k=st.activeTasks().filter(t=>t.key!=='hw_all'&&(t.freq||'day')==='day').map(t=>t.key);st.setPlan(k.slice(0,3));k.slice(0,3).forEach(x=>st.completeTask(x,{approved:true}));tabTo('tasks');await S(300);q('[data-tasksec=today]');await S(900);for(let i=0;i<9;i++){const b=document.querySelector('[data-a=ok]');if(b)b.click();await S(450)}`,
};
// 第一次建档的四屏（没有档案才走得到，单独一组；按顺序从头走到指定的那一屏）
const OB_GO = `const until=async(s)=>{for(let i=0;i<60&&!document.querySelector(s);i++)await S(50);if(!document.querySelector(s))throw new Error('等不到 '+s)};
const pin=async(t)=>{for(const n of t){q('.ob-pin [data-n="'+n+'"]');await S(30)}await S(350)};
while(document.querySelector('#back')){q('#back');await S(60)}await until('#f-nick');
const name=async()=>{document.querySelector('#f-nick').value='豆豆小队长最厉害的那个';q('[data-av=nut]')};const who=async()=>{await name();q('#next');await until('.ob-grades')};
const pass=async()=>{await who();q('[data-g=girl]');q('[data-grade=三年级]');q('#next');await until('.ob-pin')};const pact=async()=>{await pass();await pin('1357');await pin('1357');await until('.ob-rules')};`;
const OB_PAGES = {
  ob1: `${OB_GO}await name()`, ob2: `${OB_GO}await who()`, ob3: `${OB_GO}await pass();await pin('13')`, ob3b: `${OB_GO}await pass();await pin('1357')`,
  ob4: `${OB_GO}await pact()`, ob4b: `${OB_GO}await pact();q('#next')`, ob4c: `${OB_GO}await pact();q('#next');q('#next');q('#kid-ok')`,
};
Object.assign(PAGES, OB_PAGES);
// 小节课（12-26）：每一步一页，les_<课>_<第几步>；后面加 w 是做错一次、d 是做到半路、s 是做对了出讲解（这三种点名才查）；les_<课>_end 是学完
//   数字是一共几步、每步都拍；写成 [3, 4] 是只拍这几步。没列在这里的课也能点名拍：--shots les_c2b5_3（一共 250 多节，平常只查有代表性的）
const LES = { '4a7': 5, e4a6: 5, c4a7: 5, fence: 5, field: 7, angle: 7, window: 7, river: 7, melon: 6,
  ten: 6, pay: 6, ruler: 7, times: 6, walk: 7, cake: 7, hundred: 7, cut: 7, // 一、二、三、五年级的动手课
  '1a5': [2, 3], e1a6: [1, 3], c1b5: [3, 5], '2b7': [3], e2b2: [3], c2a1: [3], '3b1': [3], '3b3': [3, 4], c3a9: [3], '5a5': [3], '5b7': [3], e5b4: [3], c5a9: [3, 5], snow: [3], ring: [3] }; const LES_MORE = {};
for (const l of [...LESSONS, ...CURIO]) {
  const k = l.id; const want = LES[k]; const n = typeof want === 'number' ? want : 5; const all = typeof want === 'number' ? null : want || [];
  const open = (i, more = '') => `const L=await import('/js/study.js');await L.loadLearn();const C=await import('/js/cls/shell.js');const Q=await C.openLesson('${k}',{step:${i}});await S(500);${more}`;
  const tap = "const T=(k)=>document.querySelector('.cl [data-l=\"'+k+'\"]')?.click();";
  const V = { w: `if(Q.h.bad){${tap}if(Q.h.pre)T(Q.h.pre());T(Q.h.bad())}else Q.h.wrong?.();`, d: `if(Q.h.keys){${tap}const a=Q.h.keys();for(const x of a.slice(0,Math.ceil(a.length/2)))T(x)}else Q.h.demo?.();`, s: `if(Q.h.keys){${tap}for(let r=0;r<9;r++){const more=Q.h.more?.();for(const x of Q.h.keys())T(x);await S(600);if(!more)break}}else Q.h.solve?.();` };
  for (let i = 0; i < n; i++) { (all && !all.includes(i + 1) ? LES_MORE : PAGES)[`les_${k}_${i + 1}`] = open(i); for (const [c, h] of Object.entries(V)) LES_MORE[`les_${k}_${i + 1}${c}`] = open(i, `${h}await S(900)`); }
  (all ? LES_MORE : PAGES)[`les_${k}_end`] = open(n - 1, 'Q.K.next();await S(400)');
}
// 难点讲解：guide_<单元> 一直讲到最后；平常查这三个，别的点名才查
for (const id of Object.keys(GUIDES)) (['1b6', '2a7', '3a4'].includes(id) ? PAGES : LES_MORE)[`guide_${id}`] = `const L=await import('/js/study.js');await L.loadLearn();go('study','math');await S(700);const C=await import('/js/cls/study-pages.js');const G=(await import('/js/learn/guides.js')).GUIDES['${id}'];C.openUnit('${id}');await S(500);q('[data-guide]');await S(400);for(let i=0;i<24&&!document.querySelector('[data-gdone]');i++){const o=[...document.querySelectorAll('[data-gopt]')].find((b)=>G[2].some((a)=>a[2][0]===b.textContent.trim()));if(o)o.click();else q('[data-gnext]');await S(120)}await S(300)`;
Object.assign(PAGES, LES_MORE);
// 家长中心（12-28 重做）：每一页都查。PCD 造几天的记录（只造一次）；PC(页, 参数, 分段) 打开并走到那一页
const PCD = `const Z=await import('/js/store.js');const D=await import('/js/data.js');if(!window.__pcd){window.__pcd=1;const me=Z.currentKid();const n=Date.now(),H=36e5;const at=(i,o)=>Z.addEvent({sun:0,label:'自测',ts:n-i*864e5-H,day:Z.dayOf(n-i*864e5-H),...o});
at(1,{type:'ask',raw:'小明有 12 颗糖，小红的糖是小明的 3 倍，两人一共有多少颗？',a:'48颗',point:'倍的认识',unit:'',n:3,stuck:['小红有多少颗糖？'],mine:null,won:true});at(0,{type:'ask',raw:'一个长方形菜地长 12 米、宽 8 米，围一圈篱笆要多少米？',a:'40米',point:'长方形的周长',unit:'',n:3,stuck:[],mine:null,won:null});const T=Z.activeTasks().slice(0,9);for(let i=1;i<6;i++)for(const t of T.slice(0,3+i%3))at(i,{type:'task',key:t.key,cat:t.cat,label:t.label,sun:5});
const un=(await import('/js/learn/index.js')).SUBJECTS.flatMap(x=>x.units.slice(0,3));un.forEach((u,i)=>at(i%5,{type:'lesson',unit:u.id,name:u.name,total:5,correct:5-i%4,label:'课堂',wrong:i%4?[{q:'7 × 8 = ?',a:'56',pick:'54'}]:[]}));
for(const [m,x] of [['battle',9],['raid',6],['dungeon',5],['mini',7],['adventure',4]]){at(0,{type:'play',mode:m,sec:x*60});at(2,{type:'play',mode:m,sec:x*90})}
for(const k of ['k1','k2']){Z.setCurrentKid(k,{remember:false});for(const t of ['hw_math',...T.slice(0,3).map(x=>x.key)])try{Z.completeTask(t,{approved:false})}catch{}try{Z.confess(D.ZOMBIES[2].key,'我今天把杯子打碎了')}catch{}try{Z.makeWish('想去动物园')}catch{}}
Z.setCurrentKid(me,{remember:false});at(1,{type:'zombie',key:D.ZOMBIES[0].key,label:D.ZOMBIES[0].label,zombie:D.ZOMBIES[0].zombie,sun:5,note:'自测'});at(1,{type:'spend',kind:'reward',label:'看一场电影',sun:200});at(0,{type:'spend',kind:'shop',shop:'dun',item:'snack_berry',key:'dn:pet',op:'feed',x:'fox',k:'berry',label:'雾海传说：蓝莓喂小狐狸',sun:5});Z.sendCard('今天你自己收拾了书桌',5);Z.addGrowth('第一次自己骑车去上学','🚲')}`;
const PC = (page, a = null, seg = '', more = '') => `${PCD};(await import('/js/learn/parent.js')).openParent();const pk=await import('/js/learn/pc-kit.js');${seg ? `pk.P.seg['${seg.split(':')[0]}']='${seg.split(':')[1]}';` : ''}${page === 'today' ? '' : `pk.H.go('${page}',${JSON.stringify(a)});`}await S(400);${more}`;
const PC_PAGES = {
  pctoday: PC('today'), pctodo: PC('todo', 'wait'), pcno: PC('todo', 'wait', '', `q('.pc-sheet [data-a="no"]')`), pcwish: PC('todo', 'wish'), pcsay: PC('todo', 'say'), pcday: PC('day', 'k1'),
  pcact: PC('act'), pccards: PC('cards'), pccardlog: PC('cardlog'), pczombie: PC('zombie'), pcredeem: PC('redeem'), pcwhisper: PC('whisper'), pcgrowth: PC('growth'),
  pcweek: PC('week'), pcstudy: PC('week', null, 'week:study'), pcplay: PC('week', null, 'week:play'), pcpaper: PC('week', null, 'week:paper', 'await S(500)'), pcledger: PC('week', null, 'week:sun'), pcwrongs: PC('wrongs'), pcasks: PC('asks'), pcunits: PC('units'), pcnear: PC('near'),
  pclib: PC('lib'), pctasks: PC('tasks'), pctaskcat: PC('tasks', 'life'), pccheck: PC('check'), pcfocus: PC('focus'), pcshop: PC('shop'), pcshopcat: PC('shop', 'toy'), pcskins: PC('skins'), pcskinset: PC('skins', Object.keys((await import('../public/js/data.js')).SKIN_THEMES)[0]),
  pcset: PC('set'), pcsettings: PC('rules'), pcapp: PC('r_app'), pcplays: PC('r_plays'), pcmini: PC('r_mini', null, '', 'await S(500)'), pcgsun: PC('r_sun'), pctime: PC('r_time'), pchw: PC('r_hw'), pcclass: PC('r_class'), pcmoney: PC('r_money'), pcsunshop: PC('r_shop'), pcsunundo: PC('week', null, 'week:sun', `await S(300);[...document.querySelectorAll('.pa-body [data-a="ev"]')].find((x)=>/喂小狐狸/.test(x.textContent)).click();await S(300)`), pcbank: PC('r_bank'), pczrule: PC('r_zombie'),
  pckids: PC('kids'), pckid: PC('kid', 'k2'), pcdata: PC('data'), pckey: PC('key'), pcguide: PC('guide'), pctrouble: PC('guide', 'trouble'), pcprivacy: PC('guide', 'privacy'), pctune: PC('guide', 'tune'),
  // 从里面打开的小框
  pinforgot: `(await import('/js/app.js')).askPin({title:'进入家长中心'});await S(200);for(let i=0;i<2;i++){for(const c of '9999')[...document.querySelectorAll('.modal-bg:last-child button')].find(x=>x.textContent.trim()===c).click();await S(500)}q('.pin-forgot')`,
  pcwho: PC('today', null, '', `q('.pc-kidbtn')`), pcftask: PC('tasks', null, '', `q('[data-a="task-new"]')`), pcfsun: PC('tasks', 'life', '', `q('.pc-sheet [data-a="task"]')`), pcfreward: PC('shop', null, '', `q('[data-a="reward-new"]')`), pcfwish: PC('todo', 'wish', '', `q('.pc-sheet [data-a="wish"]')`), pcfsay: PC('todo', 'say', '', `q('.pc-sheet [data-a="whisper"]')`), pcfzombie: PC('zombie', null, '', `q('.pc-sheet .pa-cell:not([disabled])')`), pcfgrow: PC('growth', null, '', `q('.pc-sheet [data-a="grow"]')`), pcfskin: PC('skins', null, '', `q('[data-a="skin-new"]')`), pcfkid: PC('kid', 'k2', '', `q('[data-a="kid-edit"]')`), pcstudyat: PC('r_class', null, '', `q('[data-a="study-at"]');await S(500)`),
};
Object.assign(PAGES, PC_PAGES);
// 孩子平常的一天（2.30～2.33）：按平常的局数算（&real），从什么都没做到先记下、玩完；一页接着一页，顺序别打乱
const MKED = "A.edit('card',Z.makes().get('m1'));await S(80);";
// 我的创作的假作品：自己两件（一张卡、一节等着看的课），兄弟两件（家长点过头、有赞）
const MKDATA = `const Z=await import('/js/store.js');if(!Z.makes().list.length){const me=Z.currentKid();let o=Z.kids().find(k=>k.id!==me)?.id;if(!o){o='k7';Z.setProfile({nickname:'小满',grade:'二年级',avatar:'sunflower'},{kid:o})}const e=(key,kid,op,x={})=>Z.addEvent({type:'mk',sun:0,label:'自测',key,kid,op,...x});const card=(name,plant,el,hp,atk,spd,move,a,b)=>({name,plant,el,hp,atk,spd,move,lines:[a,b]});
e('m1',me,'save',{k:'card',w:card('贪睡果','nut','earth',6,3,3,'taunt','别吵，我在睡觉','谁把我吵醒的')});
const L=e('m2',me,'save',{k:'lesson',w:{title:'怎么看半点',subj:'math',cards:[{t:'分针指着 6 的时候，就是几点半。时针走在两个数的中间。',pic:{k:'clock',n:[3,30],t:[]}}],qs:[{type:'choice',q:'现在是几点？',a:'3 点半',opts:['3 点半','6 点 3 分','4 点半'],hint:'先看短的针，它走过了几',why:'时针过了 3，还没到 4',pic:{k:'clock',n:[3,30],t:[]}},{type:'num',q:'12 + 18 = ？',a:30,hint:'先算个位',why:'2 加 8 是 10'}],end:'你会看钟了，明天早上你来叫我起床'}});e('m2',me,'ask');void L;
const c=e('o1',o,'save',{k:'card',w:card('火辣小豆','pea','fire',3,4,4,'split','热身好了没有','全都接好喽')});e('o1',me,'ok',{kid:o,v:c.id});e('o1',me,'like');e('o1',me,'play');
const l=e('o2',o,'save',{k:'lesson',w:{title:'长颈鹿的脖子',subj:'curio',cards:[{t:'长颈鹿的脖子很长，可是里面的骨头和我们一样，都是 7 块，只是每一块都特别长。'}],qs:[{type:'num',q:'长颈鹿的脖子里有几块骨头？',a:7,hint:'和我们一样多',why:'也是 7 块'},{type:'tf',q:'长颈鹿站着也能睡觉',a:'对',opts:['对','错'],hint:'它躺下再起来很慢',why:'站着睡，遇到危险跑得快'}],end:'下次去动物园，你讲给爸爸妈妈听'}});e('o2',me,'ok',{kid:o,v:l.id});
const sk=(name,plant,tint,glow,...parts)=>({name,plant,tint,glow,parts});const pt=(p,x,y,s,r=0,b)=>({p,x,y,s,r,...(b?{b:1}:{})});e('m3',me,'save',{k:'skin',w:sk('海盗豆船长','pea','t3','petal',pt('pirate',.52,.17,.46,-6),pt('sword',.8,.6,.36,12))});const K3=e('o3',o,'save',{k:'skin',w:sk('雪白国王','nut','pale','shine',pt('crown',.5,.16,.32),pt('cape',.5,.62,.7,0,1))});e('o3',me,'ok',{kid:o,v:K3.id});
const V=await import('/js/cls/mk-level.js');const lv=(id,kid,g,name,more={})=>{const v=e(id,kid,'save',{k:'level',w:{...V.blank(g,g==='box'?2:1,name),...more}});return v};const v1=lv('m4',me,'box','三个箱子回家');e('m4',me,'clear',{v:v1.id,s:9});lv('m5',me,'mush','小怪排排队',{king:1});const v2=lv('o4',o,'pac','弯弯绕绕',{king:3});e('o4',o,'clear',{v:v2.id});e('o4',me,'ok',{kid:o,v:v2.id});lv('m6',me,'tank','小镇保卫战',{king:4,kinds:['e1','e4']})}`;
const MKOP = "const op=(k,o,x={})=>Z.addEvent({type:'mk',sun:0,label:'自测',key:k,kid:Z.currentKid(),op:o,v:Z.makes().get(k).v,...x});";
const KZ = `const Z=await import('/js/store.js');`;
// 派遣要先在课堂过关一组（TAI-118）：没学、学完、派出去了、选人、回来了、开箱子；今天的阳光拿满了（TAI-143）。kidexplock 要排在会学一组的页前面
const KX = `document.querySelectorAll('.modal-bg,.page').forEach(x=>x.remove());${KZ}const X=await import('/js/learn/expedition.js');(await import('/js/data.js')).EXP_CAP.from='2026-01-01';const learn=()=>{Z.expGate()||Z.addEvent({type:'lesson',unit:'2a1',name:'自测',subj:'math',key:'math_lesson',cat:'study',correct:5,total:5,ru:{},sun:0});};const team=(spot,keys,h)=>Z.addEvent({type:'expedition',spot,keys,day:'2026-01-02',end:Date.now()+h*36e5,label:'自测',sun:0});const full=()=>{for(const e of Z.derive().expeditions)Z.undo(e.id);Z.addEvent({type:'exp_claim',ref:'full',spot:'mine',sun:60,over:0,seeds:{},shards:{},label:'自测'});};`;
const KID_PAGES = {
  kidlobby: `${KZ}Z.setProfile({createdAt:Date.now()-5*864e5});tabTo('sport')`,
  kidexplock: `${KX}X.openExpeditions();await S(700)`,
  kidwait: `${KZ}for(const k of Z.activeTasks().filter(t=>t.key!=='hw_all').slice(0,2))Z.completeTask(k.key,{approved:false});tabTo('sport')`,
  kidwaithome: `tabTo('home')`, kidwaittoday: `tabTo('home');await S(200);(await import('/js/app.js')).openToday()`,
  kidwaittask: `tabTo('tasks');await S(300);q('[data-tasksec=today]');await S(300);document.querySelector('.tk-pend').open=true`,
  kidwaitbattle: `tabTo('sport');await S(300);q('[data-act=battle]');await S(900)`,
  kidtalk: `(await import('/js/app.js')).openConfess();await S(300);q('.wh-talk')`,
  kidtalklist: `${KZ}Z.sayTalk('今天有点难过，想让你陪陪我');(await import('/js/app.js')).openConfess('list')`,
  kidresult: `${KZ}const L=await import('/js/study.js');const B=await L.loadLearn();const u=B.unitsOf('math',2,'a')[0];const CP=await import('/js/cls/study-pages.js');CP.initStudy(B);CP.openUnit(u.id);await S(500);q('[data-go-practice]');for(let i=0;i<90&&!document.querySelector('.ms-result');i++){const n=document.querySelector('.nq [data-next]');if(n){n.click();await S(40);continue}window.__ans?.();const a=document.querySelector('.nq [data-again]');if(a)a.click();const o=document.querySelector('.nq [data-opt]:not([disabled])');if(o)o.click();else{document.querySelector('.nq [data-k="1"]')?.click();document.querySelector('.nq [data-submit]')?.click()}await S(40)}`,
  kidgain: `${KZ}const T=await import('/js/today.js');const w=T.worth();const G=await import('/js/cls/gains.js');Z.addEvent({type:'lesson',unit:'2a1',name:'长度',subj:'math',cat:'study',correct:5,total:5,ru:{},sun:12});const A=await import('/js/app.js');A.modal('<div class="ms-result"><b>答对 5 / 5</b>'+G.gainHtml(w)+'</div>',{className:'ms-result-modal'})`,
  kidquit: `(await import('/js/study.js')).runQuiz([{type:'choice',q:'哪个是声母？',opts:['o','ao','ang','f'],a:'f'},{type:'tf',q:'3 比 5 大',opts:['对','错'],a:'错'}],{title:'拼音'});await S(400);q('[data-opt=f]');await S(100);q('[data-quit]')`,
  kidfail: `document.querySelectorAll('.ld').forEach(x=>x.remove());(await import('/js/loading.js')).withLoad('battle',()=>Promise.reject(new Error('自测：没下到'))).catch(()=>{});await S(300)`,
  kidfailmini: `document.querySelectorAll('.ld').forEach(x=>x.remove());(await import('/js/loading.js')).withLoad('page',()=>Promise.reject(new Error('自测：没下到')),{mini:true}).catch(()=>{});await S(300)`,
  kidfailboot: `document.querySelectorAll('.ld').forEach(x=>x.remove());(await import('/js/loading.js')).withLoad('boot',()=>Promise.reject(new Error('自测：没下到')),{delay:0,must:true}).catch(()=>{});await S(300)`,
  kidstudy: `document.querySelectorAll('.ld').forEach(x=>x.remove());tabTo('study');await S(900)`,
  kidlow: `const L=await import('/js/study.js');await L.loadLearn();L.runQuiz([{type:'choice',q:'小明有 5 个苹果，吃了 2 个，还剩几个？',opts:['3','4','5','7'],a:'3',why:'5 − 2 = 3'},{type:'tf',q:'3 比 5 大',opts:['对','错'],a:'错'}],{title:'加减法'});await S(400);q('[data-opt="7"]')`,
  kidlow2: `const L=await import('/js/study.js');await L.loadLearn();L.runQuiz([{type:'choice',q:'小明有 5 个苹果，吃了 2 个，还剩几个？',opts:['3','4','5','7'],a:'3',why:'5 − 2 = 3'},{type:'tf',q:'3 比 5 大',opts:['对','错'],a:'错'}],{title:'加减法'});await S(400);q('[data-opt="7"]');await S(200);q('[data-again]');await S(200);q('[data-opt="5"]')`,
  ...Object.fromEntries(Object.entries({ // 拍题讲解：几个画面用编好的题
    askhome: '', askok: "A.confirm();document.querySelector('.ak-pic img').src='/sprites/study/hall_ask.webp'", askedit: "A.confirm(true);document.querySelector('.ak-pic img').src='/sprites/study/hall_ask.webp'", askbar: 'A.step(0)', askpad: "A.step(1);await S(200);q('[data-n=\"3\"]');q('[data-k=send]')", askrect: 'A.step(2)', askclock: 'A.step(3)', askshow: "A.step(1);await S(150);for(const k of ['3','4']){q('[data-n=\"'+k+'\"]');q('[data-k=send]');await S(80)}", askend: 'A.tell2()', askagain: 'A.again()' }).map(([k, go]) => [k, `const f0=window.fetch;window.fetch=(u,...a)=>String(u).includes('/api/ask/state')?Promise.resolve(new Response(JSON.stringify({ok:true,ready:true,on:true,left:7,max:10}))):f0(u,...a);const {openAsk}=await import('/js/cls/ask.js');const L=await (await import('/js/study.js')).loadLearn();const A=openAsk({L});await S(500);const p=(k,n,t,hide)=>({k,n,t,hide});A.set({type:'num',a:48,unit:'颗',point:'倍的认识',lesson:'3a5',end:'先算出一份有多少，再把两份合起来',similar:[{type:'num',q:'红花 5 朵，黄花是红花的 2 倍，一共几朵？',a:15,why:'先算黄花'}],steps:[{type:'choice',q:'要求两人一共有多少颗，先要算出什么？',a:'小红有几颗',opts:['小红有几颗','小明有几颗','每人分到几颗'],hint:'哪个还不知道',show:'先算小红',pic:p('bar',[12,36],['小明','小红'],[1])},{type:'num',q:'小红有多少颗糖？',a:36,hint:'3 倍就是 3 个 12',show:'3 个 12 加起来，12 × 3 = 36，所以小红有 36 颗',pic:p('dots',[3,12],[])},{type:'num',q:'一条长和一条宽合起来是多少米？',a:20,hint:'加起来',show:'12 + 8 = 20',pic:p('rect',[12,8],['米'])},{type:'choice',q:'钟面是几时几分？',a:'3时30分',opts:['3时30分','4时30分','6时15分'],hint:'先看时针',show:'3 时多',pic:p('clock',[3,30],[])},{type:'num',q:'一共多少颗？',a:48,hint:'合起来',show:'12 + 36 = 48',pic:p('vert',[12,36],['+'])}]},{raw:'小明有 12 颗糖，小红的糖是小明的 3 倍，两人一共有多少颗？',fig:'',sure:true,many:false});${go}`])),
  ...Object.fromEntries(Object.entries({ // 我的创作：两个孩子各做几件（假名字）
    makehome: '', makego: "A.edit('card');await S(80);document.querySelector('.mk-name').value='贪睡果';K('back')", makestart: "K('new-card')", makecard1: "A.edit('card');await S(100);document.querySelector('.mk-name').value='贪睡果'", makecard2: `${MKED}K('next');await S(100)`, makecard3: `${MKED}K('next');await S(80);K('next');await S(100)`, makecard4: `${MKED}for(let i=0;i<3;i++){K('next');await S(80)}`, makemine: "A.show('m1')", makeother: "A.show('o1')", makelesson: "A.show('m2')",
    makeai: `${MKED}for(let i=0;i<3;i++){K('next');await S(80)}K('ai')`, makebad: `${MKED}for(let i=0;i<3;i++){K('next');await S(80)}K('ai');await S(60);K('next');await S(60);document.querySelector('.mk-paste').value='{"name":"超级无敌大魔王来了","plant":"恐龙","el":"火","hp":8,"atk":8,"spd":8,"move":"连着发射","lines":[]}';K('go')`,
    maketeam: "K('new-duel')", makefoe: "K('new-duel');await S(80);K('go')", makeduel: "K('new-duel');await S(80);K('go');await S(80);K('fight');const N=(await import('/js/cls/make.js')).now;for(let i=0;i<60&&!N.game;i++)await S(100);await S(300);const g=N.game.g;for(let t=0;t<3000;t+=33)g.step(33);await S(300)", makeduel2: "K('new-duel');await S(80);K('go');await S(80);K('fight');const N=(await import('/js/cls/make.js')).now;for(let i=0;i<60&&!N.game;i++)await S(100);await S(300);const g=N.game.g;for(let t=0;t<8000;t+=33)g.step(33);await S(300)",
    makeedit: "A.edit('lesson',Z.makes().get('m2'));await S(80)", makeq: "A.edit('lesson',Z.makes().get('m2'));await S(80);document.querySelectorAll('[data-k=q]')[1].click()", makepic: "A.edit('lesson',Z.makes().get('m2'));await S(80);K('card');await S(80);K('pic')", maketalk: "A.show('o2');await S(80);K('play')", maketip: "A.show('o2');await S(80);K('play');await S(80);K('go');await S(80);q('[data-n=\"9\"]');K('send')", makeend: "A.show('o2');await S(80);K('play');await S(80);K('go');for(let i=0;i<4;i++){await S(80);const n=document.querySelector('.mk [data-n=\"1\"]');if(n){n.click();K('send');await S(40);n.click();K('send')}else{for(const o of document.querySelectorAll('.mk [data-o]')){if(!document.querySelector('.mk [data-k=dr]'))o.click()}}await S(60);document.querySelector('.mk [data-k=dr]')?.click()}",
    mkskin1: "A.edit('skin');await S(80)", mkskin2: "A.edit('skin',Z.makes().get('m3'));await S(80);A.SP.step(1)", mkskin3: "A.edit('skin',Z.makes().get('m3'));await S(80);A.SP.step(2);await S(300);const d=A.SP.dbg;d.st.scene.hand('down',12+.52*366,12+.17*366);d.st.scene.hand('up',0,0);d.st.draw()", mkskin4: "A.edit('skin',Z.makes().get('m3'));await S(80);A.SP.step(3)", mkskin: "A.show('m3')", mkskino: "A.show('o3')", mkskinnew: "A.show('m3',true)", mkskinwait: `${MKOP}op('m3','ask');A.show('m3')`, mkskinok: `${MKOP}op('m3','ok');A.show('m3')`, mkskinno: `${MKOP}op('m3','no',{why:'名字改得好听一点'});A.show('m3')`, mkskinwear: `${MKOP}Z.addEvent({type:'mk',sun:0,label:'自测',key:'mkw',kid:Z.currentKid(),op:'save',k:'skin',w:Z.makes().get('m3').w});op('mkw','ok');A.show('mkw');await S(80);K('wear')`, mkcardnew: "A.show('m1',true)", mklvnew: "A.show('m4',true)", mklessonew: "A.show('m2',true)", mklesson0: "A.edit('lesson')", mkcardsk: "A.edit('card');await S(80);K('sk')",
    mklv: "K('new-level')", ...Object.fromEntries(['box', 'pac', 'mush', 'tank'].map((g) => [`mklv_${g}`, `K('new-level');await S(80);document.querySelector('.mk [data-v="${g}"]').click()`])),
    ...Object.fromEntries([['box', 'm4'], ['mush', 'm5'], ['tank', 'm6']].flatMap(([g, id]) => [[`mkdraw_${g}`, `A.edit('level',Z.makes().get('${id}'));await S(80)`], [`mkset_${g}`, `A.edit('level',Z.makes().get('${id}'));await S(80);A.VP.set()`], [`mkplay_${g}`, `A.show('${id}');await S(80);K('try');const N=(await import('/js/cls/make.js')).now;for(let i=0;i<60&&!N.game;i++)await S(100);await S(300);const g=N.game.g;for(let t=0;t<2600;t+=33)g.step(33);await S(300)`]])), mkdraw_pac: "A.edit('level',null,Z.makes().get('o4'));await S(80)", mkset_pac: "A.edit('level',null,Z.makes().get('o4'));await S(80);A.VP.set()", mkplay_pac: "A.show('o4');await S(80);K('try');const N=(await import('/js/cls/make.js')).now;for(let i=0;i<60&&!N.game;i++)await S(100);await S(300);const g=N.game.g;for(let t=0;t<2600;t+=33)g.step(33);await S(300)", mklevel: "A.show('m4')", mklevel2: "A.show('m5')", mklevelo: "A.show('o4')",
  }).map(([k, go]) => [k, `${MKDATA}(await import('/js/platform.js')).storageSet('mk_draft_'+Z.currentKid(),'');const {openMake}=await import('/js/cls/make.js');const A=openMake({kit:()=>import('/js/play/kit.js'),games:Object.fromEntries(['box','pac','mush','tank'].map(g=>[g,()=>import('/js/play/'+g+'.js')]))});const K=(k)=>{const b=document.querySelector('.mk [data-k="'+k+'"]');if(!b)throw new Error('没有 '+k);b.click()};await S(300);${go};await S(500)`])),
  pcmakes: `{${MKDATA}}${PC('makes')}`, pcmkkey: `{${MKDATA}}${PC('makes', null, '', `const PM=await import('/js/learn/pc-make.js');const KK=Z.kids();PM.KS.list=[{kid:KK[0].id,until:Date.now()+6*864e5,made:Date.now(),last:Date.now()-72e5,n:3,live:true}];(await import('/js/learn/pc-kit.js')).H.go('mkkey');await S(200)`)}`, pcmkkeyshow: `{${MKDATA}}${PC('makes', null, '', `const PM=await import('/js/learn/pc-make.js');const KK=Z.kids();PM.KS.list=[{kid:KK[0].id,until:Date.now()+6*864e5,made:Date.now(),last:Date.now()-72e5,n:3,live:true}];(await import('/js/learn/pc-kit.js')).H.go('mkkey');await S(200);PM.showKey('mk-abcd-efgh-jkmn-pqrs-tuvw',KK[0].id);await S(200)`)}`, ...Object.fromEntries(['m3', 'm4'].map((id) => [`pcmakesee_${id}`, `{${MKDATA};Z.addEvent({type:'mk',key:'${id}',op:'ask'})}${PC('todo', null, 'todo:make', `await S(200);q('[data-a="mk-see"][data-id=${id}]')`)}`])), pcmakesee: `{${MKDATA}}${PC('todo', null, 'todo:make', `await S(200);q('[data-a="mk-see"][data-id=m2]')`)}`,
  kidpaperhall: `${KZ}if(!Z.derive().papers.length)Z.addPaper({title:'第四单元卷子',full:100,score:85,items:[{no:'1',raw:'25 × 4',kid:'90',right:'100',lost:3,unit:'4a4',point:'两位数乘法',ask:{type:'num',q:'25 × 4 = ？',a:100,why:'25 × 4 = 100'},similar:[{type:'num',q:'25 × 8 = ？',a:200,why:'25 × 8 = 200'},{type:'num',q:'125 × 8 = ？',a:1000,why:'125 × 8 = 1000'}]},{no:'2',raw:'平角',kid:'90',right:'180',lost:2,unit:'4a3',point:'角',ask:{type:'choice',q:'平角是多少度？',opts:['90 度','180 度','360 度'],a:'180 度',why:'平角 = 180 度'},similar:[{type:'tf',q:'平角比直角大',opts:['对','错'],a:'对',why:'180 > 90'}]}]});(await import('/js/app.js')).go('study');await S(600);document.querySelector('.sh-paper')?.scrollIntoView({block:'center'});await S(300)`,
  kidpaper: `${KZ}if(!Z.derive().papers.length)Z.addPaper({title:'第四单元卷子',full:100,score:85,items:[{no:'1',raw:'25 × 4',kid:'90',right:'100',lost:3,unit:'4a4',point:'两位数乘法',ask:{type:'num',q:'25 × 4 = ？',a:100,why:'25 × 4 = 100'},similar:[{type:'num',q:'25 × 8 = ？',a:200,why:'25 × 8 = 200'},{type:'num',q:'125 × 8 = ？',a:1000,why:'125 × 8 = 1000'}]},{no:'2',raw:'平角',kid:'90',right:'180',lost:2,unit:'4a3',point:'角',ask:{type:'choice',q:'平角是多少度？',opts:['90 度','180 度','360 度'],a:'180 度',why:'平角 = 180 度'},similar:[{type:'tf',q:'平角比直角大',opts:['对','错'],a:'对',why:'180 > 90'}]}]});(await import('/js/app.js')).go('study');await S(500);q('.sh-paper');await S(500)`,
  kidlose: `tabTo('home');await S(300);const B=await import('/js/battle.js');const T=await import('/js/store.js');T.addEvent({type:'task',key:'water',label:'浇花',sun:5});B.runBattle({deck:B.deckPool(T.derive()).slice(0,5),st:T.battleStatus(T.derive())});for(let i=0;i<60&&!window.__battle;i++)await S(100);const b=window.__battle;for(let i=0;i<4000&&!b.state.finished;i++){const s=b.state;if(s.placing)b.slot(0);else if(s.pendingPicks&&document.querySelector('#bt-overlay .bt-opt'))b.pick(0);else if(s.paused){(document.querySelector('[data-a="introok"]')||document.querySelector('.modal-bg .m-x')||document.querySelector('#bt-overlay [data-a="foeok"]'))?.click();b.hold(false)}b.clearPlants();b.run(500);if(i%5===0)await S(0)}for(let i=0;i<60&&!document.querySelector('.br-tip');i++){document.querySelector('#bt-overlay [data-a="next"]')?.click();await S(100)}document.querySelectorAll('.modal-bg').forEach(x=>x.remove());await S(600)`,
  kiddigest: `${KZ}const A=await import('/js/app.js');const d0=Z.derive();const ts=Z.activeTasks().filter(t=>t.key!=='hw_all'&&!d0.periodCount(t));for(let i=0;i<3;i++){const p=Z.completeTask(ts[i].key,{approved:false});const id=(p.ev||p).id;if(i<2)Z.approve(id);else Z.reject(id)}Z.addGrowth('自己收拾了书包');A.go('home');await S(900)`,
  kidtour1: `(await import('/js/app.js')).openTour(true)`, kidtour3: `(await import('/js/app.js')).openTour(true);await S(200);q('[data-gd=next]');await S(150);q('[data-gd=next]')`,
  kidraid: `document.querySelectorAll('.ld').forEach(x=>x.remove());(await import('/js/study.js')).openRaidGame(()=>{});await S(3500)`,
  kidlobbydone: `${KZ}for(const p of Z.derive().pending)Z.approve(p.id);while(Z.battleStatus().left>0)Z.addEvent({type:'battle',waves:3,sun:0});tabTo('sport')`,
  kidexpready: `${KX}learn();X.openExpeditions();await S(700)`,
  kidexpout: `${KX}learn();Z.derive().expeditions.length||team('river',['pea','nut','sunflower'],3);X.openExpeditions();await S(900)`,
  kidexppick: `${KX}learn();for(const e of Z.derive().expeditions)Z.undo(e.id);X.openExpeditions();await S(500);q('[data-spot=mine]');await S(700)`,
  kidexpback: `${KX}learn();for(const e of Z.derive().expeditions)Z.undo(e.id);team('mine',['pea','nut','sunflower'],-1);X.openExpeditions();await S(700);document.querySelector('.xw.back').scrollIntoView({block:'center'});await S(200)`,
  kidexpclaim: `${KX}learn();Z.derive().expeditions.some(e=>Date.now()>=e.end)||team('mine',['pea','nut','sunflower'],-1);X.openExpeditions();await S(600);q('[data-claim]');await S(600);q('.exr-modal [data-a=open]');await S(900)`,
  kidexpfull: `${KX}learn();full();X.openExpeditions();await S(700)`,
  kidexpwait: `${KX}learn();full();team('mine',['pea','nut','sunflower'],-1);X.openExpeditions();await S(600);q('[data-claim]');await S(700)`,
};
Object.assign(PAGES, KID_PAGES);
// 课堂最上面那张大图换成哪一课：today_<课的代号>，点名才拍（封面左右怎么放在 study-pages.js 的 HERO）
for (const k of process.argv.slice(2).filter((x) => x.startsWith('today_'))) PAGES[k] = `tabTo('study');await S(900);const v=await import('/js/cls/study-pages.js');const l=(await import('/js/lessons.js')).lessonById('${k.slice(6)}');document.querySelector('.sh-today').outerHTML=v.heroHtml(l);await S(500)`;
const BASIC = ['les_4a7_4', 'les_c4a7_5', 'les_e4a6_2', 'les_field_6', 'les_4a7_end', 'studybars', 'studybarwide', 'studydoctor', 'home', 'tasks', 'study', 'studymath', 'studychn', 'studyrules', 'unit', 'lobby', 'adv', 'advhard', 'world', 'pick', 'dg', 'chess', 'battle', 'water', 'room', 'plants', 'lab', 'dex', 'shop', 'shopreward', 'bank', 'bankpig', 'bankplant', 'bankpot', 'bankhar', 'bankbook', 'money', 'moneygoal', 'moneyuse', 'me', 'mweek', 'grow', 'mtalk', 'rec', 'badges', 'cardinfo', 'cardup', 'exppick', 'expnone'];
// kidexpback 点名才拍：390 宽时检查脚本冻住动画、切三倍屏量字，浏览器拍照会卡死（27-1-2，主线旧代码也一样；真的三倍屏上页面正常）。「回来了」的样子平时由 exped 那页查
const KID_AUTO = Object.keys(KID_PAGES).filter((k) => k !== 'kidexpback' || only.includes(k));
// 三种看法：全解锁的四年级、窄屏、刚建档的一年级（没解锁的样子）
const VIEWS = [
  { key: '全解锁', w: 390, h: 844, grade: '四年级', full: true, pages: Object.keys(PAGES).filter((k) => !OB_PAGES[k] && (!LES_MORE[k] || only.includes(k)) && !KID_PAGES[k] && k !== 'expnone'), split: 5 },
  { key: '窄屏', w: 360, h: 640, grade: '四年级', full: true, pages: [...BASIC, ...Object.keys(PC_PAGES)], split: 2, tap: 40 },
  { key: '手机横着', w: 844, h: 390, grade: '四年级', full: true, pages: ['home', 'homelong'], split: 1 },
  { key: '横着窄屏', w: 667, h: 375, grade: '四年级', full: true, pages: ['homelong'], split: 1 },
  { key: '横着小屏', w: 568, h: 320, grade: '四年级', full: true, pages: ['homelong'], split: 1 },
  { key: '新孩子', w: 390, h: 844, grade: '一年级', full: false, pages: [...BASIC, 'pctoday', 'pccheck', 'pcweek', 'pcstudy'], split: 2 },
  { key: '平常', w: 390, h: 844, grade: '二年级', full: false, real: true, pages: KID_AUTO, split: 1 },
  { key: '平常窄屏', w: 360, h: 640, grade: '四年级', full: false, real: true, pages: KID_AUTO, split: 1, tap: 40 },
  // nav：小程序顶上那条导航栏占掉的高度
  { key: '建档', w: 390, h: 844, nav: 91, fresh: true, pages: Object.keys(OB_PAGES), split: 1 },
  { key: '建档矮屏', w: 360, h: 640, nav: 64, fresh: true, pages: Object.keys(OB_PAGES), split: 1 },
];
const ALLV = VIEWS[0]; const KIDV = VIEWS.find((v) => v.key === '平常');

// ---------- 在页面里量 ----------
function probe(minTap, MAXFS) {
  const top = [...document.querySelectorAll('.modal-bg')].pop() || document.querySelector('#app') || document.body;
  const out = [];
  const add = (kind, sel, val, text) => out.push({ kind, sel, val, text: (text || '').trim().replace(/\s+/g, ' ').slice(0, 12) });
  const cls = (e) => (typeof e.className === 'string' ? e.className : e.className?.baseVal || '').trim().split(/\s+/)[0];
  const name = (e) => { const me = cls(e) ? `.${cls(e)}` : e.id ? `#${e.id}` : e.tagName.toLowerCase(); const p = e.parentElement; return `${p && cls(p) ? `.${cls(p)} > ` : ''}${me}`; };
  const rgb = (s) => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  let texts = 0; let btns = 0;

  // 字：大小和深浅
  const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT); const seen = new Set();
  while (walk.nextNode()) {
    const t = walk.currentNode.textContent.trim(); const e = walk.currentNode.parentElement;
    if (!t || seen.has(e) || e.closest('.ld-out')) continue; // 加载页正在淡出，马上就没了，不量
    seen.add(e);
    const r = e.getBoundingClientRect(); const c = getComputedStyle(e);
    if (r.width < 2 || r.height < 2 || c.visibility === 'hidden') continue;
    texts++;
    const fs = parseFloat(c.fontSize);
    if (fs > 0 && fs < (e.closest('.ck-mini,.nl5,.nl6') ? 11 : 12)) add('字太小', name(e), fs, t);
    let op = 1; let bg = null; const layers = []; // 半透明的底一层层叠起来算
    for (let x = e; x && x !== document.body; x = x.parentElement) {
      const s = getComputedStyle(x); op *= Number(s.opacity);
      if (bg) continue;
      // 底是图片的量不了：自己的背景图、边框图、::before 的图，或者垫在下面的 <img>
      if (s.backgroundImage !== 'none' || s.borderImageSource !== 'none' || getComputedStyle(x, '::before').backgroundImage !== 'none') { bg = 'img'; continue; }
      const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
      if ([...x.children].some((i) => { if (i.tagName !== 'IMG' && !i.querySelector?.(':scope > img')) return false; if (i.contains(e)) return false; const q = i.getBoundingClientRect(); return getComputedStyle(i).position === 'absolute' && q.left <= cx && q.right >= cx && q.top <= cy && q.bottom >= cy; })) { bg = 'img'; continue; }
      const b = rgb(s.backgroundColor);
      if (b[3] === undefined || b[3] >= 1) bg = b.slice(0, 3); else if (b[3] > 0) layers.unshift(b);
    }
    if (bg && bg !== 'img') for (const l of layers) bg = bg.map((v, i) => l[i] * l[3] + v * (1 - l[3]));
    if (!bg || bg === 'img' || c.textShadow !== 'none' || (c.webkitTextStrokeWidth && c.webkitTextStrokeWidth !== '0px')) continue;
    const f = rgb(c.color); const a = (f[3] === undefined ? 1 : f[3]) * op;
    const l1 = lum([0, 1, 2].map((i) => f[i] * a + bg[i] * (1 - a))); const l2 = lum(bg);
    const cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    if (cr < (e.closest('.locked,.lock,.off,[disabled]') ? 3 : 4.45)) add('字太淡', name(e), `${cr.toFixed(2)}（字 ${c.color} 底 ${bg.map(Math.round)}）`, t);
  }

  // 木框：谁套着谁
  const WOOD = /panel9|shop_frame_wood/;
  const wood = (e) => WOOD.test(getComputedStyle(e).borderImageSource) || [...e.children].some((c) => c.classList.contains('fr9') || (c.tagName === 'IMG' && WOOD.test(c.getAttribute('src') || '')));
  for (const e of top.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || !wood(e)) continue;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (wood(p)) { add('木框套', `${name(p)} 里的 ${name(e)}`, '', e.textContent); break; }
  }

  // 弹框的叉和标题那一行要在一条线上（标题只有一行时才算）
  const mx = top.querySelector('.modal > .m-x'); const hd = mx?.nextElementSibling;
  if (hd) {
    const x = mx.getBoundingClientRect(); const h = hd.getBoundingClientRect(); const off = Math.round((x.top + x.bottom - h.top - h.bottom) / 2);
    // 居中的一整块（里面有图），右边单独给叉留了空，看着就偏左
    const hs = getComputedStyle(hd); const lean = parseFloat(hs.paddingRight) - parseFloat(hs.paddingLeft);
    if (h.height > 120 && hs.textAlign === 'center' && lean > 12) add('没对齐', `${name(hd)} 整块偏左`, `右边多空了 ${Math.round(lean)} 像素`, hd.textContent);
    if (h.height > 10 && h.height <= 56 && getComputedStyle(hd).display === 'flex' && h.right > x.left && Math.abs(off) > 3) add('没对齐', `${name(hd)} 和 .m-x`, `叉${off > 0 ? '低' : '高'}了 ${Math.abs(off)} 像素`, hd.textContent);
  }

  // 纸卡：同一列里上下两张挨得太近，看着像粘在一起
  const paper = (e) => /paper_(row|card)/.test(getComputedStyle(e).borderImageSource);
  for (const e of top.querySelectorAll('*')) {
    let n = e.nextElementSibling; if (!n || !paper(e)) continue;
    const r = e.getBoundingClientRect(); if (r.height < 8) continue;
    for (; n; n = n.nextElementSibling) {
      if (!paper(n)) continue;
      const q = n.getBoundingClientRect(); if (q.height < 8 || q.top < r.top + r.height / 2 || q.left >= r.right || q.right <= r.left) continue;
      if (q.top - r.bottom < 6) add('卡片挤', name(e), `只隔 ${Math.round(q.top - r.bottom)} 像素`, e.textContent);
      break;
    }
  }

  // 超出屏幕（能左右滑的那几排不算）
  const scrolls = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(o.overflowX) && p.getBoundingClientRect().right <= innerWidth + 2) return true; } return false; };
  for (const e of top.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (r.width > 4 && r.height > 4 && r.right > innerWidth + 2 && r.left < innerWidth && !e.closest('svg') && !scrolls(e)) add('超出屏幕', name(e), `${Math.round(r.right - innerWidth)} 像素`, e.textContent);
  }

  for (const e of top.querySelectorAll('.rm-o')) { const r = e.getBoundingClientRect(); const o = e.closest('.rm').getBoundingClientRect(); const d = Math.max(r.bottom - o.bottom, o.top - r.top, r.right - o.right, o.left - r.left); if (d > 1) add('要滚动', name(e), `被屋子切掉 ${Math.round(d)} 像素`, e.textContent); }
  for (const e of top.querySelectorAll('.ob-page')) if (e.scrollHeight > e.clientHeight + 1) add('要滚动', name(e), `多 ${e.scrollHeight - e.clientHeight} 像素`, e.textContent);
  for (const e of top.querySelectorAll('.cl-b')) if (!e.querySelector('[data-long]') && e.scrollHeight > e.clientHeight + 1) add('要滚动', name(e), `多 ${e.scrollHeight - e.clientHeight} 像素`, e.textContent);

  // 按钮：从中心往四边一格一格试，看手指能点到多大
  for (const b of top.querySelectorAll('button,[role=button],select,input')) {
    const r = b.getBoundingClientRect();
    if (r.width < 3 || r.height < 3) continue;
    btns++;
    const z = getComputedStyle(b, '::after');
    // 直角、纯色或渐变的大块按钮：别的按钮都是手绘图或圆角，混进来一眼就看出来
    const c = getComputedStyle(b); const flat = rgb(c.backgroundColor)[3] !== 0 || /gradient/.test(c.backgroundImage);
    if (r.width >= 64 && r.height >= 30 && flat && !/url/.test(c.backgroundImage) && c.borderImageSource === 'none' && parseFloat(c.borderTopLeftRadius) < 8 && !b.matches('input,select') && ![...b.children].some((i) => i.tagName === 'IMG' && i.getBoundingClientRect().width > r.width * .8)) add('方按钮', name(b), `圆角 ${parseFloat(c.borderTopLeftRadius)}`, b.textContent);
    // 该用手绘图的 .btn 被别的样式把图盖掉了
    if (b.classList.contains('btn') && !b.matches('.link,.red') && !/url/.test(c.backgroundImage) && c.borderImageSource === 'none' && !b.closest('.pc-open,.pc-sheet')) add('方按钮', name(b), `没用手绘按钮图（${b.className.slice(0, 40)}）`, b.textContent);
    if (z.content !== 'none' && z.position === 'absolute' && getComputedStyle(b).position === 'static') add('点击跑偏', name(b), '按钮不是 relative', b.textContent);
    if (b.disabled || (r.width >= minTap && r.height >= minTap)) continue;
    b.scrollIntoView({ block: 'center', inline: 'center' });
    const q = b.getBoundingClientRect(); const cx = q.left + q.width / 2; const cy = q.top + q.height / 2;
    const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === b || b.contains(e)); };
    if (!hit(cx, cy)) continue; // 被别的东西盖着，这时候本来就点不到
    const span = (dx, dy) => { let n = 0; while (n < 30 && hit(cx + dx * (n + 1), cy + dy * (n + 1))) n++; return n; };
    const w = span(-1, 0) + span(1, 0) + 1; const h = span(0, -1) + span(0, 1) + 1;
    if (w < minTap - 1 || h < minTap - 1) add('难点中', name(b), `${w}×${h}`, b.textContent || b.getAttribute('aria-label'));
  }
  // ---------- 设计评审（12-28）：同一页里同一种东西要长一个样 ----------
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.05; };
  // 输入框：同一页里能打字、能下拉的框，高度、圆角、边框粗细要一样（藏起来的、勾选框、数字加减里的不算）
  const boxes = [...top.querySelectorAll('input,select,textarea')].filter((e) => vis(e) && !/^(checkbox|radio|range|file|hidden|color)$/.test(e.type) && !e.closest('.switch,.pc-step,.stepper'));
  const look = (e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { h: Math.round(r.height), rad: Math.round(parseFloat(c.borderTopLeftRadius)), bw: Math.round(parseFloat(c.borderTopWidth)), fs: Math.round(parseFloat(c.fontSize)) }; };
  if (boxes.length > 1) {
    const one = boxes.filter((e) => e.tagName !== 'TEXTAREA').map((e) => [e, look(e)]);
    for (const k of ['h', 'rad', 'bw', 'fs']) {
      const vals = one.map(([, l]) => l[k]); const lo = Math.min(...vals); const hi = Math.max(...vals);
      if (hi - lo > (k === 'h' ? 4 : k === 'fs' ? 1 : 2)) { const odd = one.find(([, l]) => l[k] === hi); const base = one.find(([, l]) => l[k] === lo); add('输入框不齐', `${name(base[0])} 和 ${name(odd[0])}`, `${{ h: '高', rad: '圆角', bw: '边框', fs: '字号' }[k]} ${lo} / ${hi}`, ''); }
    }
  }
  // 并排的大按钮：同一排里的 .btn 要一样高
  const rows = new Map();
  for (const b of top.querySelectorAll('.btn')) { if (!vis(b) || b.matches('.link,.small,.mini')) continue; const r = b.getBoundingClientRect(); const k = b.parentElement; if (!rows.has(k)) rows.set(k, []); rows.get(k).push([b, r]); }
  for (const list of rows.values()) for (let i = 1; i < list.length; i++) { const [a, ra] = list[i - 1]; const [b, rb] = list[i]; if (Math.abs((ra.top + ra.bottom) / 2 - (rb.top + rb.bottom) / 2) < 6 && Math.abs(ra.height - rb.height) > 3 && getComputedStyle(a).fontSize === getComputedStyle(b).fontSize) add('按钮不齐', `${name(a)} 和 ${name(b)}`, `高 ${Math.round(ra.height)} / ${Math.round(rb.height)}`, b.textContent); }
  // 全站只有三种大按钮：小 36 高 14 号字、中 46 高 17 号字、大 56 高 20 号字（规矩见 docs/wiki/rule-ui.md）
  for (const b of top.querySelectorAll('.btn')) {
    if (!vis(b) || b.matches('.link,.red')) continue; const r = b.getBoundingClientRect(); const f = Math.round(parseFloat(getComputedStyle(b).fontSize)); const h = Math.round(r.height);
    if (![[36, 14], [46, 17], [56, 20]].some(([H, F]) => Math.abs(h - H) <= 2 && f === F)) add('按钮不齐', name(b), `高 ${h} 字 ${f}（只许 36/14、46/17、56/20）`, b.textContent);
  }
  // 全站只有一种输入框：孩子这边 48 高、圆角 12；家长中心 44 高、圆角 12
  for (const e of boxes) { if (e.tagName === 'TEXTAREA') continue; const l = look(e); const pc = !!e.closest('.pc-open,.pc-sheet'); const H = pc ? 44 : 48; if (Math.abs(l.h - H) > 2 || l.rad !== 12 || l.fs !== 16) add('输入框不齐', name(e), `高 ${l.h} 圆角 ${l.rad} 字 ${l.fs}（应该是 ${H} / 12 / 16）`, ''); }
  // 分段条：药丸那种 44 高，页面顶上的木头大分段条（.big-seg）54，家长中心 46
  for (const e of top.querySelectorAll('.seg')) { if (!vis(e)) continue; const h = Math.round(e.getBoundingClientRect().height); const H = e.matches('.big-seg') ? 54 : e.closest('.pc-open,.pc-sheet') ? 46 : 44; if (Math.abs(h - H) > 3) add('按钮不齐', name(e), `分段条高 ${h}（应该是 ${H}）`, e.textContent); }
  // 答题：答案框、数字键全站一个样
  for (const e of top.querySelectorAll('.ms-input,.tl-input,.nq-in')) { if (!vis(e)) continue; const c = getComputedStyle(e); const h = Math.round(e.getBoundingClientRect().height); if ((h !== 56 && h !== 50) || Math.round(parseFloat(c.fontSize)) !== 28 || Math.round(parseFloat(c.borderTopLeftRadius)) !== 14) add('输入框不齐', name(e), `答案框 高 ${h} 字 ${Math.round(parseFloat(c.fontSize))}（应该是 56 / 28，矮屏 50）`, e.textContent); }
  { const ks = [...top.querySelectorAll('.ms-keys button,.tl-key,.nq-keys button')].filter(vis); const bad = ks.find((e) => { const h = Math.round(e.getBoundingClientRect().height); return h !== 54 && h !== 48; }); if (bad) add('输入框不齐', name(bad), `数字键高 ${Math.round(bad.getBoundingClientRect().height)}（应该是 54，矮屏 48）`, bad.textContent); }
  // 字号：一页里用到几档（画在图上的艺术字也算，所以放得宽）
  const sizes = new Map();
  for (const e of seen) { if (!vis(e)) continue; const f = Math.round(parseFloat(getComputedStyle(e).fontSize) * 2) / 2; sizes.set(f, (sizes.get(f) || 0) + 1); }
  if (sizes.size > MAXFS) add('字号太杂', name(top.querySelector('.page,.modal,.pc-sheet') || top), `${sizes.size} 档：${[...sizes.keys()].sort((a, b) => a - b).join(' ')}`, '');
  // 给「全站盘点」用：每个输入框、每个大按钮长什么样
  const inv = [];
  for (const e of boxes) { const l = look(e); const c = getComputedStyle(e); inv.push(['框', name(e), `高${l.h} 圆角${l.rad} 边${l.bw} 字${l.fs} 边色${c.borderTopColor.replace(/\s/g, '')}`]); }
  for (const b of top.querySelectorAll('.btn,.pc-btn')) { if (!vis(b)) continue; const c = getComputedStyle(b); const r = b.getBoundingClientRect(); inv.push(['钮', `.${(typeof b.className === 'string' ? b.className : '').trim().split(/\s+/).filter((x) => /^(btn|sun|ghost|red|link|small|mini|big|wide|pc-btn)$/.test(x)).join('.')}`, `高${Math.round(r.height)} 字${Math.round(parseFloat(c.fontSize))} 粗${c.fontWeight}`]); }
  for (const b of top.querySelectorAll('.switch,.seg,.stepper,.pc-step,.chip,.pill,.tag')) { if (!vis(b)) continue; const c = getComputedStyle(b); const r = b.getBoundingClientRect(); inv.push(['件', `.${cls(b)}`, `高${Math.round(r.height)} 字${Math.round(parseFloat(c.fontSize))} 圆角${Math.round(parseFloat(c.borderTopLeftRadius))}`]); }
  return { out, texts, btns, sizes: sizes.size, boxes: boxes.length, inv };
}

// 自检用的坏东西：每种一个
const BROKEN = `const d=document.createElement('div');d.style.cssText='position:fixed;left:10px;top:100px;width:300px;height:300px;z-index:99;background:#fff';
d.innerHTML='<div class="gv g-SSR" style="position:absolute;left:180px;top:150px;width:105px;height:140px"><img class="gv-frame" src="/sprites/cards/cq_ssr.webp"><span class="gv-name" style="transform:translateX(3px)"><em>字歪一边</em></span></div><button class="btn big" style="position:absolute;left:0;top:320px;padding-bottom:0!important">字掉下去了</button><button class="t-btn btn" style="height:50px;font-size:15px">奇怪的按钮</button><input class="t-box" style="height:30px;border-radius:3px;font-size:13px"><button class="t-square" style="width:90px;height:44px;border:0;border-radius:0;background:#866">x</button><div class="modal" style="position:relative"><button class="m-x" style="top:60px;right:0">x</button><div class="t-head" style="display:flex;height:30px">x</div></div><div class="t-paper" style="height:20px;border:2px solid transparent;border-image:url(/sprites/ui/paper_row.webp) 56/6px stretch"></div><div class="t-paper" style="height:20px;border:2px solid transparent;border-image:url(/sprites/ui/paper_row.webp) 56/6px stretch"></div><p class="t-small" style="font-size:9px;color:#000">太小的字</p><p class="t-pale" style="font-size:14px;color:#ccc">太淡的字</p><button class="t-tap" style="width:20px;height:20px;padding:0;min-height:0"></button><div class="t-wood" style="width:90px;height:60px;border:9px solid;border-image:url(/sprites/ui/panel9.webp) 30"><div class="t-wood2" style="width:40px;height:30px;border:5px solid;border-image:url(/sprites/ui/panel9.webp) 30"></div></div><div class="t-wide" style="width:600px;height:9px"></div><style>.t-spill::after{content:"";position:absolute;inset:-5px}</style><div style="position:relative;width:80px;height:60px"><button class="t-spill" style="position:static;width:60px;height:50px">按</button></div><img src="/sprites/没有这张图.webp">';
document.body.querySelector('#view').append(d);setTimeout(()=>{throw new Error('自检报错')},0)`;

// ---------- 起服务、起浏览器 ----------
function findChrome() {
  const dir = `${os.homedir()}/Library/Caches/ms-playwright`;
  const list = [process.env.CHROME];
  if (fs.existsSync(dir)) for (const d of fs.readdirSync(dir).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) for (const s of ['chrome-mac', 'chrome-headless-shell-mac-arm64', 'chrome-mac-arm64']) list.push(`${dir}/${d}/${s}/headless_shell`, `${dir}/${d}/${s}/chrome-headless-shell`);
  list.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  return list.find((p) => p && fs.existsSync(p));
}
const chrome = findChrome();
if (!chrome) { console.log('✗ 没找到浏览器：装 Chrome，或者用 CHROME=路径 指定'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-ui-'));
const port = await freePort();
const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: port, HOST: '127.0.0.1', DATA_DIR: path.join(tmp, 'data'), FAMILY_KEY: '' } });
let br = null; const stop = () => { srv.kill(); br?.kill(); };
process.on('exit', stop); process.on('SIGINT', () => process.exit(1));
if (!(await up(`http://127.0.0.1:${port}/`))) { console.log('✗ 本机服务没起来'); process.exit(1); }
const opened = await openChrome(chrome, tmp, { args: ['--hide-scrollbars'] }); if (!opened) { console.log('✗ 浏览器没起来（试了 3 次）：检查没跑，不是页面的问题'); process.exit(1); }
br = opened.br; const { cport } = opened;

function conn(url) {
  return new Promise((ok, no) => {
    const ws = new WebSocket(url); let id = 0; const wait = new Map(); const on = [];
    ws.onerror = no;
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d.result || {}); wait.delete(d.id); } else on.forEach((f) => f(d)); };
    ws.onopen = () => ok({ on: (f) => on.push(f), cmd: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (wait.delete(i)) r({}); }, 20000); }) });
  });
}
const root = await conn((await (await fetch(`http://127.0.0.1:${cport}/json/version`)).json()).webSocketDebuggerUrl);

// 假存档：全解锁用「体验包」；新孩子什么都没有
const now = Date.now(); const day = new Date(now - new Date(now).getTimezoneOffset() * 6e4).toISOString().slice(0, 10); /* 和游戏一样按这台机器的时区算：GitHub 是伦敦时间，写死 +8 的话北京 0～8 点就对不上（12-27） */
const { NEWS } = await import('../public/js/changelog.js'); const { ownArt } = await import('../public/js/redraw.js');
function seed(v) {
  if (v.fresh) return 'if(!sessionStorage.s){sessionStorage.s=1;localStorage.clear()}';
  const values = { rate: 2, dailyCap: 60, preGateCap: 20, penaltyCap: 30, zombieCapCut: 10, zombieCutMax: 20, familyNight: 5 };
  const kid = (nickname, avatar) => ({ createdAt: now - 9e8, nickname, avatar, birthday: '', grade: v.grade, gender: 'boy', agreedRules: { values, at: now }, updatedAt: now, battleDeck: ['pea'] });
  const events = v.full ? [{ id: 'a', ts: now - 36e5, day, device: '自测', kid: 'k1', sun: 99999, type: 'testpack', label: '体验包' }, { id: 'pt', ts: now - 35e5, day, device: '自测', kid: 'k1', sun: 0, type: 'rdup', key: 'dn:pet', op: 'own', x: 'fox', label: '领到小狐狸' /* 设置里才有「宠物」那一行 */ }] : [];
  const state = { version: 1, profile: null, kids: { k1: kid('测试豆', 'pea'), k2: kid('小测', 'sunflower') }, settings: { _at: { pinHash: 1 }, pinHash: '3daef02a', updatedAt: 1 }, events };
  const guides = ['tour20', 'tasks', 'shop', 'plants', 'me', 'lab', 'battle', 'dg', 'chess', 'study', 'sport', 'how_battle', 'how_coop', 'how_adv', 'how_dg', 'how_chess'];
  return `if(!sessionStorage.s){sessionStorage.s=1;localStorage.clear();localStorage.setItem('garden-guard-test-state-v1',${JSON.stringify(JSON.stringify(state))});for(const n of ['garden-guard-test','garden-guard']){localStorage.setItem(n+'-guide-k1',${JSON.stringify(JSON.stringify(guides))});localStorage.setItem(n+'-kid','k1');localStorage.setItem(n+'-news',${JSON.stringify(NEWS[0].id)})}{const d=new Date();localStorage.setItem('gg-bt-intro-k1',d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate())}}`;
}
// GitHub 的机器慢（12-26）：等的时间都翻倍
const K = process.env.CI ? 2 : 1;
const HELP = `(async()=>{window.S=(n)=>new Promise(r=>setTimeout(r,n*${K}));window.C=await import('/js/learn/card.js');
window.closeAll=async()=>{for(let i=0;i<12;i++){const m=[...document.querySelectorAll('.modal-bg')].pop();if(!m)break;(m.querySelector('.cp-back,[data-a="close"],[data-r="no"],[data-a="ok"],[data-a="no"],[data-h="ok"],.m-x')||m.querySelector('button'))?.click();await S(330)}};
window.q=(s)=>{const e=document.querySelector(s);if(!e)throw new Error('找不到 '+s);e.click()};window.tabTo=(k)=>q('#tabbar [data-tab="'+k+'"]');
window.go=(k,sec)=>{const b=document.createElement('button');if(sec)b.dataset[{study:'studysec',me:'mesec'}[k]||'shopsec']=sec;else b.dataset.go=k;document.querySelector('#view').append(b);b.click();b.remove()};
window.tapT=(s)=>{const b=[...document.querySelectorAll('#view button')].find(x=>x.textContent.trim().startsWith(s));if(!b)throw new Error('找不到按钮「'+s+'」');b.click()};return 1})()`;

// --size=853x867,768x1024：换成这几种屏幕看（平板、电脑窗口），截图名字前面带尺寸
const size = args.find((a) => a.startsWith('--size='))?.slice(7);
if (size) VIEWS.splice(0, VIEWS.length, ...size.split(',').flatMap((s) => { const [w, h] = s.split('x').map(Number); const v = { key: s, w, h, split: size.includes(',') ? 1 : 3 }; return [{ ...ALLV, ...v }, ...(only.some((k) => KID_PAGES[k]) ? [{ ...KIDV, ...v }] : [])]; }));
const MAXFS = Number(process.env.MAXFS) || 12; /* 现在最多的一页 12 档，先卡住不许再多；目标是收到 9 */ const STATS = args.includes('--stats'); const stat = []; const inv = new Map();
const ONLYC = args.includes('--center'); const mids = []; const PAIR = process.env.PAIR; const KEEP = PAIR && PAIR !== '1' && path.resolve(PAIR); if (KEEP) fs.mkdirSync(KEEP, { recursive: true }); // PAIR=文件夹（只要数字、不存图写 1）：每页先拍现在的，再把 styles.css 末尾「名字放在名字牌的正中」那一段拿掉拍一张、量一遍，给前后对比用
const OLDC = `(()=>{for(const s of document.styleSheets){let c;try{c=s.cssRules}catch{continue}const i=[...c].findIndex((r)=>r.cssText.includes('--ny'));if(i<0)continue;window.__mid=[];while(c.length>i){window.__mid.push([s,c[i].cssText]);s.deleteRule(i)}const m=document.createElement('style');m.id='__old';m.textContent='.btn{line-height:1.1}';document.head.append(m);return 1}return 0})()`;
 const found = new Map(); const total = { pages: 0, texts: 0, btns: 0 };
const note = (view, page, x) => { const k = `${x.kind}|${x.sel}`; if (!found.has(k)) found.set(k, { ...x, n: 0, at: new Set() }); const f = found.get(k); f.n++; f.at.add(`${page}（${view}）`); };

async function run(v, pages) {
  const { browserContextId } = await root.cmd('Target.createBrowserContext');
  const { targetId } = await root.cmd('Target.createTarget', { url: 'about:blank', browserContextId });
  const t = await conn(`ws://127.0.0.1:${cport}/devtools/page/${targetId}`);
  let page = '打开'; let last = ''; const ctr = new Set();
  const js = async (e) => { const r = await t.cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); last = r.exceptionDetails?.exception?.description || ''; return r.result?.value; };
  t.on((d) => {
    if (d.method === 'Runtime.exceptionThrown') note(v.key, page, { kind: '报错', sel: (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split('\n').slice(0, 2).join(' '), val: '', text: '' });
    if (d.method === 'Network.requestWillBeSent') { const u = new URL(d.params.request.url).pathname; if (u.startsWith('/sprites/') && ownArt(u) !== u) note(v.key, page, { kind: '老图', sel: `还在用 ${u}`, val: '换成 redraw.js 的 ownArt(地址)', text: '' }); }
    if (d.method === 'Network.responseReceived' && d.params.response.status >= 400 && !/\/api\//.test(d.params.response.url)) note(v.key, page, { kind: '报错', sel: `打不开 ${decodeURI(new URL(d.params.response.url).pathname)}`, val: d.params.response.status, text: '' });
  });
  await Promise.all(['Page', 'Runtime', 'Network'].map((x) => t.cmd(`${x}.enable`)));
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: v.w, height: v.h, deviceScaleFactor: SHOTS ? 2 : 1, mobile: true });
  await t.cmd('Page.addScriptToEvaluateOnNewDocument', { source: seed(v) });
  // 打开网页、关掉开头的弹框；记下这时 body 里有哪几块
  const open = async () => {
    await t.cmd('Page.navigate', { url: `http://127.0.0.1:${port}/?nosync${v.real ? '&real' : ''}${process.env.TOD ? `&tod=${process.env.TOD}` : ''}` });
    for (let i = 0; i < 80 && !(await js(`!!document.querySelector('${v.fresh ? '#f-nick' : '.pk-card,#tabbar button'}')`)); i++) await sleep(100);
    await js(`document.querySelector('.pk-card')?.click()`); await sleep(900); await js(HELP); if (v.nav) await js(`document.documentElement.style.setProperty('--nav-h', '${v.nav}px')`); await js('closeAll()'); await sleep(500); await js('closeAll()');
    await js(`window.__base=new Set(document.body.children)`);
  };
  // 运动、对战这些是整屏盖上去的，closeAll 关不掉；不清掉，后面几页量到的都是它（12-25 才发现）
  const covered = `[...document.body.children].some((x)=>!window.__base.has(x)&&!x.matches('.confetti,.toast,.modal-bg,script,style')&&x.getBoundingClientRect().height>innerHeight*.7)`;
  await open();
  for (const k of pages) {
    page = k; await js('closeAll()'); if (await js(covered)) await open();
    const err = await js(`(async()=>{try{${PAGES[k]};${SELF ? BROKEN : ''};return ''}catch(e){return String(e.message||e)}})()`);
    if (err !== '') { note(v.key, k, { kind: '报错', sel: `走不到这一页：${err || last || '没有回应'}`, val: '', text: '' }); continue; }
    await sleep(SHOTS ? 850 * K : 150); // 12-27：以前每页固定等 850 毫秒（GitHub 上再翻倍），其实下一行已经在等动画放完，这里只留一小会儿让页面把动画开起来。拍截图（--shots）时照旧多等，图要下完才好看
    // 弹框还在放大、淡入时量，字色和大小都不准：等会结束的动画都放完
    await js(`Promise.race([Promise.all(document.getAnimations().filter((a)=>Number.isFinite(a.effect?.getComputedTiming().endTime)&&a.playState==='running').map((a)=>a.finished.catch(()=>0))).then(()=>1),new Promise((r)=>setTimeout(r,4000))])`);
    await js(`document.querySelectorAll('.confetti,.toast').forEach((x) => x.remove())`);
    if (SHOTS) { const s = await t.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); if (s.data) fs.writeFileSync(path.join(SHOTS, `${v.key}-${k}.jpg`), Buffer.from(s.data, 'base64')); }
    for (let y = 0; y < (ONLYC ? 3 : 1); y++) { // 平时只量第一屏；--center 往下再量两屏
      if (y && !(await js(`(()=>{const a=scrollY;scrollBy(0,innerHeight*.75);return scrollY-a>40})()`))) break; const was = new Set(ctr); const pic = (n) => (KEEP ? (b) => b && fs.writeFileSync(path.join(KEEP, `${v.key}-${k}-${y}-${n}.png`), Buffer.from(b, 'base64')) : null);
      const R = await center(t, js, ctr, pic('后')); for (const x of R) { mids.push({ v: v.key, page: k, y, ...x }); if (off(x)) note(v.key, k, { kind: '字没居中', sel: `${x.sel} ${x.fs || ''}`, val: said(x), text: x.t }); }
      if (PAIR && R.length && await js(OLDC)) { for (const x of await center(t, js, was, pic('前'))) mids.push({ v: v.key, page: k, y, old: 1, ...x }); await js(`document.getElementById('__old').remove();window.__mid.forEach((r)=>{r[0].insertRule(r[1],r[0].cssRules.length)})`); }
    } if (ONLYC) { if (++total.pages % 15 === 0) console.log(`  · 看了 ${total.pages} 页，${Math.round((Date.now() - t0) / 1000)} 秒`); continue; }
    const r = await js(`(${probe})(${v.tap || 44}, ${MAXFS})`); if (r && STATS) { stat.push([r.sizes, `${v.key}-${k}`]); for (const [t, n, l] of r.inv) { const key = `${t} ${n} ｜ ${l}`; if (!inv.has(key)) inv.set(key, new Set()); inv.get(key).add(k); } }
    if (!r) { note(v.key, k, { kind: '报错', sel: `没量成：${last || '超时'}`, val: '', text: '' }); continue; }
    total.pages++; total.texts += r.texts; total.btns += r.btns;
    for (const x of r.out) note(v.key, k, x);
  }
  await root.cmd('Target.disposeBrowserContext', { browserContextId });
}

// --slow[=毫秒]：故意让分包代码和图片都慢一拍（默认 700），看每个入口等的时候有没有加载页、会不会收不掉；截图 out/ui/slow-<入口>-1|2.jpg（等的时候 / 开了以后）
const SLOW = {
  boot: '', battle: `q('.modal-bg [data-a=go]')`,
  adv: `(await import('/js/adventure.js')).runLevel((await import('/js/data.js')).LEVELS[0],{manual:true,mode:'normal'})`, sport: `const b=document.createElement('button');b.dataset.ex='jack';document.querySelector('#view').append(b);b.click()`,
  dg: `window.__openRun({mode:'dungeon',theme:'ice'})`, raid: `(await import('/js/study.js')).openRaidGame(()=>{})`, workshop: `(await import('/js/study.js')).openWorkshop(()=>{})`,
  shop: `q('[data-tab=shop]')`, lobby: `q('[data-tab=sport]')`, study: `q('[data-tab=study]')`, room: `q('[data-bm=cards]')`, how: `(await import('/js/app.js')).openHow('adv')`,
};
async function slowRun(ms, names) {
  const dir = path.join(ROOT, 'scripts/mini-test/out/ui'); fs.mkdirSync(dir, { recursive: true }); const V = VIEWS[0]; let bad = 0;
  const one = async (k) => {
    const { browserContextId } = await root.cmd('Target.createBrowserContext'); const { targetId } = await root.cmd('Target.createTarget', { url: 'about:blank', browserContextId });
    const t = await conn(`ws://127.0.0.1:${cport}/devtools/page/${targetId}`); const errs = []; let lag = 0;
    const js = async (e) => (await t.cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
    t.on((d) => { if (d.method === 'Fetch.requestPaused') setTimeout(() => t.cmd('Fetch.continueRequest', { requestId: d.params.requestId }), lag); if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception?.description || '').slice(0, 160)); });
    for (const x of ['Page', 'Runtime', 'Network']) await t.cmd(`${x}.enable`);
    await t.cmd('Emulation.setDeviceMetricsOverride', { width: V.w, height: V.h, deviceScaleFactor: 1, mobile: true }); await t.cmd('Page.addScriptToEvaluateOnNewDocument', { source: seed(V) });
    const shot = async (n) => { const s = await t.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); if (s.data) fs.writeFileSync(path.join(dir, `slow-${k}-${n}.jpg`), Buffer.from(s.data, 'base64')); };
    await t.cmd('Fetch.enable', { patterns: [{ urlPattern: '*/js/learn/*' }, { urlPattern: '*/sprites/*' }] }); if (!SLOW[k]) lag = ms;
    await t.cmd('Page.navigate', { url: `http://127.0.0.1:${port}/?nosync` });
    if (SLOW[k]) { // 先正常开门、加载页自己的图下好（平时第一秒多就下了），再开始慢
      for (let i = 0; i < 80 && !(await js(`!!document.querySelector('.pk-card,#tabbar button')`)); i++) await sleep(100);
      await js(`document.querySelector('.pk-card')?.click()`); await sleep(2600); await js(`window.S=(n)=>new Promise(r=>setTimeout(r,n));window.q=(s)=>{const e=document.querySelector(s);if(!e)throw new Error('找不到 '+s);e.click()};document.querySelectorAll('.modal-bg').forEach(m=>(m.querySelector('.m-x,[data-a="ok"],[data-h="ok"]')||m.querySelector('button'))?.click())`); await sleep(500);
      if (k === 'battle') await js(`(async()=>{q('[data-tab=sport]');await S(1200);q('[data-act=battle]');await S(900)})()`); // 走到出战页，只慢「开始」这一下
      lag = ms; const e = await js(`(async()=>{window.__e='';(async()=>{${SLOW[k]}})().catch(e=>{window.__e=String(e)});await S(60);return window.__e})()`); if (e) errs.push(e);
    }
    const at = `(()=>{const l=[...document.querySelectorAll('.ld:not(.ld-out),.ld-in-page')].pop();return l?l.textContent.trim().replace(/\\s+/g,' '):''})()`;
    const t1 = Date.now(); let see = 0; let txt = ''; let off = 0; let snap = false;
    while (Date.now() - t1 < 15000) {
      const x = await js(at); const n = Date.now() - t1; if (x) { txt = x; if (!see) see = n || 1; off = 0; if (!snap && n - see > 350) { snap = true; await shot(1); } } else if (see) { off ||= n; if (n - off > 700) break; } else if (n > 5000) break; await sleep(50);
    }
    await shot(2); const err = await js('window.__e||""'); if (err) errs.push(err); const good = see && off && !errs.length; if (!good) bad++;
    console.log(`${good ? '✓' : '✗'} ${k}：${see ? `${see} 毫秒出现「${txt}」，${off ? `${off} 毫秒收掉` : '一直没收掉'}` : '没有加载页'}${errs.length ? `；报错 ${errs[0]}` : ''}`);
    await root.cmd('Target.disposeBrowserContext', { browserContextId });
  };
  const q = [...names]; await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await one(q.shift()); })); return bad;
}
const slow = args.find((a) => a.startsWith('--slow'));
if (slow) { const n = await slowRun(Number(slow.split('=')[1]) || 700, only.length ? only : Object.keys(SLOW)); console.log(n ? `✗ ${n} 个入口有问题` : '✓ 每个入口等的时候都有加载页'); process.exit(n ? 1 : 0); }

// --load[=毫秒] [入口…]：加载页过了以后第一屏的图齐不齐（scripts/check-load.mjs）；--late：图一直下不来时多久放行
const load = args.find((a) => /^--(load|late)(=|$)/.test(a));
if (load) { const { loadRun } = await import('./check-load.mjs'); const late = load.startsWith('--late'); const n = await loadRun({ root, conn, cport, port, V: VIEWS[0], seed, dir: path.join(ROOT, 'scripts/mini-test/out/ui'), ROOT, lag: Number(load.split('=')[1]) || 700, only, table: args.includes('--table'), late }); console.log(n ? `✗ ${n} 处有问题` : late ? '✓ 图下不来也都放行了' : '✓ 每个入口：加载页一消失，第一屏的图都在'); stop(); process.exit(n ? 1 : 0); }

const t0 = Date.now();
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const bad = only.filter((k) => !PAGES[k]);
if (bad.length) { console.log(`✗ 没有这一页：${bad.join('、')}。能查的：${Object.keys(PAGES).join(' ')}`); process.exit(1); }
// PART=2/3：只查三份里的第二份（12-29，GitHub 上一台机器全查要 14 分钟，拆成三台同时跑）。每种看法里轮着分，三份加起来正好是全部；LIST=1 只数每份几页
const [pi, pn] = (process.env.PART || '1/1').split('/').map(Number); if (!(pi >= 1 && pi <= pn)) { console.log('✗ PART 要写成 2/3 这样'); process.exit(1); }
const mine = VIEWS.map((v, vi) => v.pages.filter((k) => !only.length || only.includes(k)).filter((_, j) => (j + vi) % pn === pi - 1));
if (process.env.LIST) { mine.forEach((l, i) => l.forEach((k) => console.log(`${VIEWS[i].key}/${k}`))); process.exit(0); }
const jobs = [];
for (const [vi, v] of VIEWS.entries()) { const list = mine[vi]; for (let i = 0; i < v.split; i++) { const part = list.filter((_, j) => j % v.split === i); if (part.length) jobs.push(run(v, part)); } }
await Promise.all(jobs);

// ---------- 结果 ----------
if (SELF) {
  const want = [['报错', '自检报错'], ['报错', '没有这张图'], ['字太小', 't-small'], ['字太淡', 't-pale'], ['难点中', 't-tap'], ['木框套', 't-wood2'], ['超出屏幕', 't-wide'], ['点击跑偏', 't-spill'], ['卡片挤', 't-paper'], ['没对齐', 't-head'], ['字没居中', '字掉下去了'], ['字没居中', '字歪一边'], ['方按钮', 't-square'], ['按钮不齐', 't-btn'], ['输入框不齐', 't-box']];
  const miss = want.filter(([k, n]) => ![...found.values()].some((x) => x.kind === k && (x.sel.includes(n) || x.text === n)));
  for (const [k, n] of want) console.log(`${miss.some((m) => m[1] === n) ? '✗ 没抓到' : '✓ 抓到了'} ${k}（${n}）`);
  await tidy(tmp, srv, br); process.exit(miss.length ? 1 : 0);
}
const KINDS = ['报错', '老图', '字太小', '字太淡', '难点中', '木框套', '超出屏幕', '要滚动', '点击跑偏', '卡片挤', '没对齐', '字没居中', '方按钮', '输入框不齐', '按钮不齐', '字号太杂'];
if (STATS) { console.log('—— 全站盘点：输入框、按钮、小零件各有几种样子 ——'); for (const [k, at] of [...inv].sort((a, b) => a[0].localeCompare(b[0], 'zh'))) console.log(`  ${k} × ${at.size} 页（${[...at].slice(0, 3).join(' ')}）`); stat.sort((a, b) => b[0] - a[0]); console.log('字号档数最多的 25 页：' + stat.slice(0, 25).map(([n, k]) => `${k} ${n}`).join('、')); const h = {}; for (const [n] of stat) h[n] = (h[n] || 0) + 1; console.log('档数分布：' + Object.entries(h).map(([k, n]) => `${k}档×${n}`).join(' ')); }
if (ONLYC) { const g = new Map(); for (const x of mids) { const k = `${x.old ? '〔以前〕' : ''}${x.v} ${x.sel}`; if (!g.has(k)) g.set(k, []); g.get(k).push(x); } for (const [k, l] of [...g].sort()) { const y = l.map((x) => x.dy ?? 99); const z = l.map((x) => x.dx ?? 99); console.log(`  ${k}：${l.length} 处，上下 ${Math.min(...y)}～${Math.max(...y)}，左右 ${Math.min(...z)}～${Math.max(...z)}（${[...new Set(l.map((x) => x.page))].slice(0, 4).join(' ')}）`); } if (process.env.JSONOUT) fs.writeFileSync(process.env.JSONOUT, JSON.stringify(mids)); }
const why = (x) => ALLOW.find(([k, s]) => k === x.kind && x.sel.includes(s));
let fail = 0; let kept = 0;
for (const kind of KINDS) {
  const all = [...found.values()].filter((x) => x.kind === kind); const list = all.filter((x) => !why(x)); kept += all.length - list.length; fail += list.length;
  console.log(`${list.length ? '✗' : '✓'} ${kind}：${list.length ? `${list.length} 种` : '没有'}`);
  for (const x of list.sort((a, b) => b.n - a.n)) console.log(`    ${x.sel}${x.val !== '' ? ` = ${x.val}` : ''}${x.text ? ` 「${x.text}」` : ''} × ${x.n}，在 ${[...x.at].slice(0, 3).join('、')}${x.at.size > 3 ? ` 等 ${x.at.size} 处` : ''}`);
}
console.log(`${fail ? '✗ 有问题' : '✓ 界面检查通过'}：看了 ${total.pages} 页次、${total.texts} 处字、${total.btns} 个按钮，${kept ? `另有 ${kept} 种已确认留着，` : ''}用时 ${Math.round((Date.now() - t0) / 1000)} 秒`);
await tidy(tmp, srv, br); // 等浏览器真的退出再删；删不掉也只提醒，不改检查结果
process.exit(fail ? 1 : 0);
