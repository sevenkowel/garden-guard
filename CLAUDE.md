# 花园保卫战 / 小园丁习惯打卡

家庭内部使用的习惯养成游戏。两个入口：

- **H5 网页版**：`public/`，平板和电脑用，部署到云服务器
- **微信小程序**：`miniprogram/`（在 `miniapp/2.0` 分支开发，目录 `../garden-guard-miniapp`），个人主体，只用体验版

两边用同一个服务器接口 `/api/sync`，同一份数据。

## 小程序怎么复用网页版：同一份代码

小程序里运行的就是网页版前端本身：
- `miniprogram/dom/`：迷你浏览器环境（DOM、事件、选择器、window / document / localStorage / fetch / 画布 / 声音）
- `miniprogram/pages/web/`：唯一的页面，把迷你 DOM 树渲染成小程序节点，把点击、输入转成网页事件
- `miniprogram/web/`：`./scripts/sync-core.sh` 从 `public/js` + `public/styles.css` 生成，**不要手改**
- `miniprogram/platform.js`：存储 / 网络的小程序实现（网页版是 `public/js/platform.js`）

## 改功能时的规则

1. **只改 `public/` 里的网页代码**，改完运行 `./scripts/sync-core.sh`，小程序就同步了（提交前也可以用 `--check` 检查）。
2. 网页代码里别用迷你 DOM 不支持的东西：内联 SVG 会变成图片（里面的 CSS 动画没了）；
   `getBoundingClientRect` / `offsetWidth` 在小程序里是渲染后量到的值，第一次可能是估计值，按尺寸循环的代码要防 0；
   动态 `import()`、`import.meta` 只能用同步脚本里已经处理过的写法。
   **手机微信的画布比电脑上少几样**（2027-01-02：打敲钟的大王时画面停住）：圆角框一律用 `round-rect.js` 的 `roundRect(c, x, y, 宽, 高, 圆角)`，别写 `c.roundRect`；圆锥渐变、`Path2D`、`getTransform`、`filter` 也没有。
   没有哪些写在 `scripts/mini-test/phone-canvas.mjs`，自测的画布已经照它去掉；`node scripts/test-phone-api.mjs`（约 2 秒，在 `check.sh` 里）查谁又用了，也查旧手机不认的写法（数组的 `at(-1)`、`Object.hasOwn`…）。
   画布在微信开发者工具（可能还有部分手机）里是原生层，盖在所有元素上面：画布上面别叠必须看见的按钮；
   结果面板 / 倒数 / 弹框打开时 `miniprogram/dom/render.js` 会先不画画布（`canvasCovered`）。
   给 SVG 内部上色的样式（`fill` / `stroke` 等）会被塞进转成图片的 SVG 里（`miniprogram/web/svg-css.js`）。
3. `store.js`、`art.js` 只通过 `platform.js` 碰浏览器存储 / 网络；平台能力差异也放 `platform.js`（如 `canCamera`）。
4. 改完两边都要测：H5 用 `?nosync` 测试模式；小程序用微信开发者工具（开发者工具里连本机测试服务器 8788）。
   命令行编译检查（开发者工具「设置 → 安全设置 → 服务端口」要开着）：
   `./scripts/mini-qr.sh`（先压缩打包再预览，二维码存成 `dev-qr.png`）
   样式里别用 `a > b ~ b` 这种选择器，小程序不认，整个会白屏（`scripts/test-wxss.sh`，在 `check.sh` 里）。
   报样式错误时，用本地编译器看行号：`cd miniprogram && /Applications/wechatwebdevtools.app/Contents/Resources/app.asar.unpacked/node_modules/wcc-exec/wcsc -db -pc 1 web/web.wxss > /dev/null`

## 课堂内容（learn/ 分包，2026-12-02）

- 小程序主包上限 2MB（2026-12-03 减肥后 1.81MB）：新的大块内容放 `public/js/learn/`，同步后进小程序分包 `miniprogram/learn/lib/`（`app.json` 的 `subpackages`，`learn/stub` 是占位页）。
- 主包里只能用 `import('./learn/xxx.js')` 这一种写法按需加载（`scripts/sync-web.mjs` 换成 `require.async`）；learn 里引主包模块写 `'../xxx.js'`。
- 数学 1～5 年级（四年级在主包 `math4.js`）、英语（1～2 年级新起点、3～5 年级 PEP）、语文（古诗、词语；`scripts/gen_chinese.py` 生成 `chinese-data.js`）。
- 英语读音：`node scripts/gen-voice.mjs` 生成到 `public/sprites/voice/en/`，和别的图一样要传服务器。
- 语音一律用豆包语音合成 3.0（云端，2026-12-13 起，不再用 macOS 自带声音）：公用模块 `scripts/doubao-tts.mjs`，API Key 存 `garden-guard/.tts-key`（不进仓库）；
  英语 Tina老师、中文读题儿童绘本、植物台词按角色分音色（`scripts/gen-voice-lines.mjs`）。**每个 Boss 单独定声音**（12-24，同一个文件的 `BOSS_CAST`：嗓子、音高、语速、音效、开口前的动作、性格），别再归成一类；`python3 scripts/check-boss-voice.py` 量哪两个听着像。脚本加 `--dry` 先看要生成多少、花多少钱（1.5 元 / 万字符，汉字算 2 个）。
- 课堂奖励（2026-12-03，`data.js` 的 `LESSON` / `SUBJ_SEED`）：有奖励的一组给阳光 + 灵感 + 这一科的种子（数学豌豆、英语星星、语文向日葵），单元第一次 3 星给万能碎片；
  「今日复习」每天一次（`store.js` 的 `recordReview`，题目从错题本、该复习的单元、学过的单元里出，间隔见 `LESSON.gaps`）。实验室试错的灵感上限降到每天 3 点。
- 第二步（2026-12-03）：语文生字（`chinese-data.js` 的 `CHARS`）和专项 `chinese2.js`（反义词、近义词、量词、多音字、形近字、成语）；英语字母和自然拼读 `phonics.js`；
  数学专项和口算题库 `mathx.js`、限时口算界面 `sprint.js`；新题型排序 / 连线在 `qx.js`（出题用 `util.js` 的 `order()` / `match()`，`study.js` 的 `runQuiz` 碰到就交给它画）。
  出题自测 `node scripts/test-learn.mjs`：把所有出题器跑几百遍查格式（选项里有答案、不重复、连线左右不重复），改了题库要跑一遍。
- 主包减肥和性能（2026-12-03）：
  · 家长中心 `learn/parent.js`、四年级数学 `learn/math4.js` 也挪进了分包（`app.js` 第一次点开家长中心时才 `import('./learn/parent.js')`）。
  · `scripts/build-mini-css.mjs` 转样式时：网页代码、小程序代码里都找不到的类，对应的选择器不放进 `web.wxss`（`--purged` 能列出来；`public/styles.css` 不动）；
    「> .bi { display: contents }」只给写在 `<button class="…">` 上的类出。所以**按钮的类名要直接写在模板里**（`class="${变量}"` 整个是变量的认不出来）。
  · 本机存储一个键最多 1MB：`miniprogram/bigstore.js` 把大字符串拆成几段存（`node scripts/test-bigstore.mjs` 自测）。
  · 图标 SVG 文件按内容起名，启动时列一次文件夹，以前写过的不再重写（`platform.js` 的 `svgFile`；改了写文件的处理方式要换文件名前缀）。
  · 开发者工具控制台里 `getApp().perf` 能看：启动加载耗时、最近每次重画的耗时、这次打开写了几个 SVG。
- **预览、上传都要先打包**（2026-12-26 主包减肥，主包 2046KB → 1585KB，上限 2048KB）：出开发二维码用 `./scripts/mini-qr.sh`，只看大小用 `node scripts/pack-mini.mjs --check`（在 `check.sh` 里，估得比微信多一点点）。
  · 打包 `scripts/pack-mini.mjs`：把 `miniprogram/` 复制到临时文件夹压缩，仓库里的不动、照样看得懂。直接拿仓库文件夹预览也能用，只是大 190KB 左右。
  · 微信自己的压缩越压越大：把新写法转成老写法，又给每条动画、弹性布局抄一份 iOS 8 的前缀。所以打包时关掉它的转换；`web.wxss` 第一行 `/* autoprefixer: off */` 不能删（`build-mini-css.mjs`），真要前缀的在那里的 `prefix()` 加。
  · 微信里两个文件互相引用时，拿到的是最早那个 `exports`，不能换成新对象（`scripts/mini-cjs.mjs`）；后台自测的加载器也照这样做。
  · 用压缩好的那份跑试玩：`node scripts/pack-mini.mjs /tmp/pack`，再 `MINI_DIR=/tmp/pack/miniprogram node scripts/test-play.mjs`。升级 esbuild 以后要跑一遍。
- 2026-12-26 主包、learn 分包一度快满了（当天压缩打包后各剩约 460KB、280KB）：合作对战 `coop.js`、旧更新说明 `news-old.js` 挪到了 `public/js/cls/`（还很空，约 90KB），再减肥也往那里挪；12-26 晚 learn 又超了（2061KB），`pages.js`、`bank-page.js` 也挪了过去；`miniprogram/` 下新建的文件夹要在 `app.json` 的 `subpackages` 登记，不然算进主包。
- 2026-12-07 再减肥（主包 2,064KB → 1,947KB，上限 2,097KB）：对战本身 `runBattle` 挪到 `learn/arena.js`、冒险关卡本身 `runLevel` 挪到 `learn/adv-run.js`，
  `battle.js` / `adventure.js` 里留同名的加载函数（点开始时才 `import`）。样式 `web.wxss` 拆不进分包（一个页面只能用一份），减肥只能从代码下手。
- 2026-12-12 夜再减肥 + 性能（主包 2,093KB → 2,040KB）：自走棋大厅挪到 `learn/chess.js`（`app.js` 第一次点「棋局」才 `import`）。
  · 小程序 `requestAnimationFrame`（`miniprogram/dom/bom.js` 的 `flushRaf`）排成一队，由画布自己的刷新带着跑（封顶 60 帧），切后台不跑。
  · 存储：`store.js` 的 `save()` 合并写（`persistSoon`，切后台 / 关页面前 `flushSave`）；`bigstore.js` 只重写变了的段（自测 `node scripts/test-bigstore.mjs`）。
  · 增量同步：服务器给记录编号 `sq`，`/api/sync` 带 `incr: 1` 时只回 `since` 之后的（自测 `node scripts/test-sync.mjs`）；不带的老客户端照旧整份。
  · 网页版 `sw.js`：脚本、样式同一版本内缓存优先，服务器发 `sw.js` 时自动把代码指纹拼进 CACHE（`server.js` 的 `codeVersion`）。
- 2026-12-22 全项目整理：
  · **提交、发布前跑 `./scripts/check.sh`**（约 5 秒：离线清单、名字和导入、出题、增量同步、本机存储、小程序一致、小程序引用；「名字和导入」要先在 `scripts/mini-test` 里 `npm install`，没装会跳过）。
    同时跑几项按机器有几个核来（12-30，`JOBS=几` 可以改），一项最多 60 秒。**一项在 GitHub 上超过 30 秒就拆成几段**（一段一行 `run`，慢的放最前面），别把 60 秒调大，也别减检查。
  · 新加 `public/js/` 或 `learn/` 文件，要加进 `public/sw.js` 的 CORE，不然断网打不开（`test-offline.mjs` 会报）。
  · 对战拆成 `learn/arena.js`（主循环）+ 9 个 `arena-*.js`（mush 蘑菇、flower 花、moves 招式、kids 小坚果、foedraw 画怪、ult 觉醒大招、cannon 炮、pick 选卡、end 结算）。
    每个文件导出 `initX(BF)`；`BF` 是共用变量：不变的在开头解构，会变的一律写 `BF.xxx`（解构出来就不更新了）。
  · 卡片详情 `learn/card.js`、注册流程 `learn/onboard.js`、选计划 / 运动 / 背包 / 全家榜 / 月历 `cls/pages.js` 从 `app.js` 挪进分包，`app.js` 里留同名加载函数（返回 Promise）。
  · 异地备份：launchd 每天 20:30 和登录时跑 `deploy/pull-backup.sh`，日志 `cloud-backups/pull.log`。
- 2026-12-22 花园行动（课堂三科都有入口的搜打撤小游戏，2.18.0 发布）：`learn/raid.js`（大厅、收藏、结算）、`raid-game.js`（一局）、`raid-ui.js`（横屏画布、手指、画界面的小工具）、`raid-map.js`（地图、箱子、怪、战利品数值）、`raid-q.js`（出题）。
  · 出题：英语用词库现出（`engAsker`），数学、语文用课堂单元的出题器（`bankAsker`，带图的题、连线、教具不出；`plainQ` 是筛选规则）；数学有数字键盘。自测 `node scripts/test-raid.mjs`（在 `check.sh` 里）。
  · 整屏玩：`web.wxss` 里 `.rd-arena` 盖住顶栏，`platform.js` 的 `capsule()` 给胶囊按钮和状态栏的位置，界面自己躲开。
  · 界面全画在一张画布里（小程序手机真的转成横屏，见下面「手机真的转成横屏」）；小程序的画布写 `data-touch`，页面把每根手指发成 `mtouch` 事件（`pages/web/web.js` 的 `mt`）。
  · **局里不弹题**（12-24 第四版，方案 `docs/design/2026-12-24-花园行动寓教于乐方案.md`）：出发前是装备台（`raid-game.js` 的 `DESK` / `drawDesk`），想拿哪件点哪件、答对拿走，最多 3 题，一题不答也能出发。局里的学习是地图上看得见的东西（`scenes`，一局最多一个英语、一个数学）：对讲机报一个词，去开挂着它的箱子；岔路口两扇石门，走得数对的那扇后面是宝箱。不停、不罚、不说「错了」，不理它照样玩；题由 `raid-q.js` 的 `scene()` 出，自测在 `test-raid.mjs` 和 `bg.mjs`。再加新的学习也要守这几条。入口在游戏大厅（`app.js` 的 `lobbyHtml`，打开用 `study.js` 的 `openRaidGame`）。记成 `lesson` 事件带 `raid: true`（`store.recordRaid`）：每天第一局答对 2 题给奖（`LESSON.raid`），不占每天有奖的 3 组；价值只是记录，不能花。
- 2026-12-22 花园行动第二版（2.19.0）：局外养成 `learn/raid-base.js`（特勤处、枪、配件、补给、契约、大红保底、自动难度、兄弟背包、行动榜；全部从事件推出来，不存额外状态），界面 `learn/raid-hub.js`。
  · 花物资记成 `rdup` 事件（`key` 是 `st:bench` / `gun:smg` / `mod:mag` / `team:<周一>`，`use` 花掉的、`pay` 得到的）；局里的结果都在 `lesson` 事件里（`recordRaid` 的 `more`：`con` 契约、`pay` 报酬、`help` 帮谁带回背包、`free` 练习局…）。
  · 每天前 3 局算数，之后是练习局（物资不入库、没契约）。不做抽奖、不收阳光、不做「不登录就亏」。
  · 两张图都在 `raid-map.js` 的 `MAPS`，箱子和怪每局随机挑位置（`layBoxes` / `layFoes`）。改难度：`raid-base.js` 的 `easeOf`（撤出就变难、倒下就变容易，目标约七成撤出）。
  · 图在 `public/sprites/raid/`（12-22 出齐 18 张：枪、配件、特勤处设施、密匣、空投箱、手雷、雪地；提示词见 `docs/design/2026-12-22-花园行动第二版出图提示词.md`）。
  · 干员手里的枪：`opImg(干员, 枪)` → `op_<干员>_<枪>.webp`，由 `python3 scripts/raid-op-guns.py` 用枪图合成；加新枪要重跑（12-25 起底图换成双手空着的新干员）。雪夜基地的房子、松树是 `sn_*.webp`（从 `art-inbox/battle_maps2/bg2_snow.png` 抠的，其余是盖好雪的现成图），手机上不再现场刷白。
  · 自测 `node scripts/test-raid-base.mjs`（在 `check.sh` 里，会打印升级节奏）。
- 2026-12-22 花园行动第三版（2.20.0，方案见 `docs/design/2026-12-22-花园行动完整方案（三角洲×课堂）.md`）：
  · 答题面板 `raid-ask.js`（判对错、拆开算、草稿纸）、竖式 `raid-calc.js`；答错一次给提示再试，错两次才算错；练熟的题型才会在应急换弹里考。
  · 行动币和装备 `raid-eco.js`：护甲、子弹、难度（普通 / 机密 / 绝密，要战备值）、部门任务（一科一个部门，学 → 练 → 守）、生产工时、门禁卡、理赔；全部从事件推出来。行动币只在行动里用，不和阳光互换。
  · 局外页面 `raid-pages.js`（军需处、部门、选图、配装、整理、理赔）；一页从 y 往下铺时，左边用 `st.X0(y)`，不会被微信胶囊压住。
  · 走路图 `raid-walk.js` 画、`raid-art.js` 登记，由 `python3 scripts/raid-walk.py --write` 从 `art-inbox/2026-12-22-walk/` 切出来：干员每把枪一张 `walk_<干员>_<枪>.webp`（6 格），怪 `walk_<怪>.webp`（4 格）；没图的退回老晃法。新图放进去重跑就行。
  · 课堂过关给门禁卡（一天最多 2 张）在 `study.js` 的 `raidCard`；部门页点任务直接去课堂单元（`goClass`）。
  · 横竖屏过渡（12-25 第五版，用户定，`raid-ui.js` 的 `S.swing`）：点到的那张卡片自己长大、转 90° 变成横屏（约 0.5 秒），离开时收缩、转回那张卡片（约 0.45 秒）。卡片里海报 → 大厅背景 → 按钮和字，两边的字不同时出现。卡片从 `openRaidGame(重画, 元素)` 传进来，没传就从屏幕中间长。大厅的底图、压暗要画得比屏幕大（`bg`）。从大厅关、去课堂都走 `raid.js` 的 `leave`，自测用的 `close` 是立刻关。整页滚动条已经不显示（`styles.css` 开头），别再放出来：它占 15px，进出全屏时一收一放，页面和画布都会闪一下。
  · **小程序里是手机真的转成横屏**（12-26 用户定：横屏后不该有状态栏，胶囊要在横屏右上角）：`platform.js` 的 `setLand` 改 `web.wxml` 里 `<page-meta>` 的 `page-orientation`，同一页里切。顺序是卡片直着长大铺满 → 手机转 → 按钮和字出来，离开反过来（`raid-ui.js` 的 `tr.flat` / `goLand`）；转不了的手机 1.5 秒后退回「画面转 90°」，网页竖着看也还是老办法。
    横着时 `land.hold` 是 true，后面的页面照旧按竖屏算（`bom.js`、`web.js` 都不更新），滚动位置回来再放好。界面：最上面一排靠右的东西让到 `st.TR`（胶囊左边），胶囊以下贴到 `st.R`，左边 `st.L` 让开刘海；最底下 20 像素有系统横线，别放字。
    自测 `node scripts/mini-test/bg-land.mjs`（约 10 秒，两种手机都走）；真实排版 `node scripts/mini-test/land.js`（先开 8788，约 40 秒）。假微信环境 `bg-lib.mjs` 也会跟着转，横屏后手指坐标就是画面坐标。
  · 局内压在地图上的字（`raid-game.js` 的 `drawHud`）：最小 12，**不能直接用绿字写在草地上**；提示用 `hint()`（深色底条 + 白字，只让绿条闪），成片的字先垫 `shade()`。自动检查量不到画布，改完看 `mini-test/out/bg-hud.jpg`、`bg-snow.jpg`。
- 2026-12-22～23 觉醒重做（54 株全部做完）：每株一个大招，不再按属性共用。
  · 名字和说明在 `learn/ult-info.js` 的 `ULTS`；效果在 `learn/arena-ultk.js`（第一批 6 株）和 `learn/arena-ultk2.js`（其余 48 株，开头有现成的小工具：沿路跑 `runner`、天上掉 `fall` / `drawFall`、推着走 `carry`、全场打 `all`）。凤凰果的火蛋（`BF.ultGuard`）、守护者的小坚果打不倒（`BF.kidGodUntil`）在 `arena.js` / `arena-kids.js` 里生效。
  · 新觉醒图：`art.js` 的 `AWAKEN2` 登记，`/sprites/awaken/<植物>_a.webp`（平时）、`_b.webp`（出招）、`ult_<植物>.webp`（大招图）；原图放 `art-inbox/2026-12-22-awaken/`，跑 `python3 scripts/ship-awaken.py <植物>` 切图抠底。右边圆头像的脸位置在 `arena-ult.js` 的 `AW2_FACE`。重画的原图放别的文件夹时登记在脚本的 `REDO`，要点名挖的小空隙写 `DIG`。
  · 系列皮肤 82 件（2026-12-23 全部重画）：植物保留本身，穿上衣服；每件一株主人（`art.js` 的 `SKIN_OWNER`），图 `/sprites/skins/<皮肤>_<植物>_idle|charge|breath.webp`（平时、蓄力、出手），原图放 `art-inbox/2026-12-23-skin/`，跑 `python3 scripts/ship-awaken.py <皮肤>_<植物>`（不写参数会全部重切，要 2 分钟）。有属性的植物弹道用自己的，没属性的用这个系列的；喷火的两株嘴的位置在 `arena.js` 的 `MOUTH2`。日常装扮 13 件没动。
  · 出招节奏：`arena.js` 的 `windUp`（快出手了先蓄力）、`awBusy`（出手那下到收回、一直在喷时用出招图）；**姿势要赶在子弹飞出去之前**。觉醒的光、台子、爆光按元素用 4 种颜色（`ult-info.js` 的 `AW_ART`，图由 `scripts/tint-awaken.py` 换色），别再用紫色那张。
  · 穿着的皮肤用 `S.wornSkin`，露出来的样子用 `S.skinOf`（觉醒后孩子能选「露觉醒的样子」，存 `profile.awLook`）。
  · 试放大招：`runBattle({ demo: 植物 })`，不算局、不记成绩；今天体验觉醒：`battle.js` 的 `awTrial`，每天一张。
- 2026-12-22 试卷错题（先只开数学，2.18.0 发布；服务器密钥在 /var/lib/garden-guard/ark-key）：家长中心「周报」传照片（`learn/paper.js`）→ 服务器 `paper-ai.js`（`/api/paper/img|read|job`，方舟看图模型）→ 家长核对 → `paper` 事件 → 花园行动「试卷」页签专练（`raid-q.js` 的 `paperAsker`）→ `lesson` 事件带 `paper` / `pr`。
  · 识别：手机上把每页切块（横的 2×2、竖的上下两块）再传；每块关掉深度思考、逐题抄，同时认 3 遍投票；再出同类题；再不看答案算两遍，对不上的扔。整张一次认会想 4 分钟还出不来，别改回去。真卷子试下来约 40 秒、5 毛钱。
  · 请求慢慢加（12-24，`paper-ai.js` 的 `START` / `POOL`）：先同时发 2 个，成一个多放一个；一上来就发 12 个会被方舟当成「突然猛增」拦下来（429，付费的也一样）。被拦了自动等着再试（翻倍等，最多 6 次）；额度到了、欠费、没开通分开说清楚（`why`），没成的不算当天次数。
  · 补分：`store.js` 的 `papersOf`，一道错题在两个不同的日子都答对就补回它扣的分；专练的对错不进错题本。
  · 照片只在内存里，不写硬盘；传之前家长点一下盖住姓名。密钥：环境变量 `ARK_KEY` 或数据目录的 `ark-key`（本机用 `.ark-key`），没有就关着；每天最多 20 次；换模型用 `PAPER_MODEL`。自测 `node scripts/test-paper.mjs`（假识别服务，不花钱）。
- 2026-12-23 木框规则（`styles.css` 末尾「木框只留给外框」那一段）：木框只用在弹框外框、一页里最主要的一两块、商店货架、战场提示牌，**一处只能有一层**。
  列表的行、一排小格用纸卡；已经在木框里的小块只垫浅底；数字、标签用小药丸；价格写在按钮上（`.ab-cost`），不单独做牌子。新类名加进那一段的三组选择器里就行。纸卡的边是手绘图 `ui/paper_row`（行、小格）和 `ui/paper_card`（带叶子，单独的大卡），`python3 scripts/ship-paper-card.py` 出的，中间透明，底色用 `--pc`。
- 2026-12-23 游戏字体的数字换成自己画的圆头数字（0～9、`Lv . / + - × % : ,` 和 Boss）：`python3 scripts/game-digits.py && python3 scripts/font-subset.py`。
  网页版字体「存过就不再下」（`sw.js` 的 `isHeavy`），所以改了字形**要换文件名**（现在是 `public/fonts/kuaile2.woff2`，`styles.css`、`sw.js`、`server.js` 三处一起改）；小程序的两个包在 `public/sprites/fonts/`，传上服务器后手机自动更新。
- 2026-12-23 看得清、点得准（`styles.css` 末尾同名那一段）：字最小 12px（小卡片植物名 11，五个字的用 `kit.js` 的 `cardName` 短名）；说明小字用 `#74553a`；没解锁用灰底 + 锁，不调半透明。
  手指点到的范围至少 44：把按钮类名加进那一段，用 `::after` 往外撑；**按钮自己必须是 relative / absolute**，否则 `::after` 会铺满整个弹框，点哪儿都算点它。弹框底栏的底色用 `--mbg`。
- 2026-12-23 首页分主次（`app.js` 的 `baseMapHtml` / `homeDot`）：作业没写完时菜地外面一圈暖光（`.hm-veil`）、牌子大一号，别的牌子稍暗但**照样能点，不锁不藏**；**别给整个画面盖半透明深色，会灰蒙蒙的**（12-25 用户否掉），夜晚用夜景图 `base/home_night*.webp`，白天的画换了就重跑 `python3 scripts/night-home.py`；写完全亮，今天还没打过对战时牌子轻晃（`.hm-swing`）。
  红点排队「等级奖励 → 新卡 → 全家宝箱」，一次只亮一个，首页再加红点要排进 `homeDot`，别另外画。一、二年级（`homeEasy`）牌子字大一档，状态条只留「还能玩几分钟」。
- 2026-12-23 「怎么玩」四步图解（`learn/howto.js`）：对战、一起守、冒险、地下城、棋局共用，一步一张图 + 一个词 + 最多 12 个字，细规则收在「更多规则」。
  打开用 `app.js` 的 `openHow(玩法)`，按钮写 `data-how="玩法"`；没玩过的孩子第一次进去自动弹一次（`howOnce`，看过记 `how_<玩法>`）。
  图在 `public/sprites/howto/<玩法><1-4>_v2.webp`（480×320，三张是 `_n`），由 `python3 scripts/howto-scenes.py [名字…]` 用现成的新图拼；一张只讲一个动作，主角至少 214 高（360 宽的手机上 60 点），手指、箭头、主角用脚本里的 `hand` / `arrow` / `hero`。换图要存新名字，`howto.js` 里的名单一起改。
  创作格子图 `make/t2_*` 同一天也换了（`scripts/make-tiles.py`）；还差哪些图写在 `docs/design/2027-01-02-步骤图和创作格子图.md`。
- 2026-12-23 界面自动检查 `scripts/check-ui.mjs`（约 20 秒，`./scripts/check.sh --ui` 会一起跑）：自己起空数据的本机服务，点开 29 个页面、三种看法（全解锁 / 360 窄屏 / 刚建档的一年级），量字号、对比、点击范围、木框套木框、超出屏幕、报错。
  加了新页面，在 `PAGES` 里加一行怎么走过去；确认要留着的例外写进 `ALLOW` 并写原因；`--shots` 存每页截图到 `mini-test/out/ui/`；改了这个脚本跑一遍 `--selftest`。画布里的（对战战场、花园行动）和底是图片的字量不到，还是要看截图。
- 2026-12-23 地下城、爬塔重做成动作玩法（旧的回合制 `dg-fight.js`、`dgturn.js` 已删）：规则 `learn/dgrun.js`（纯计算）、画面 `learn/dgrun-ui.js`（整趟一张竖画布，三选一、商人、石碑、暂停都画在里面，**不弹网页弹框**）、祝福 `learn/dgbless.js`。
  调难度：`dgrun.js` 的 `ATK` / `HPK`，跑 `node scripts/sim-dgrun.mjs [趟数] [反应毫秒] [走神比例]` 看通关率。规则发给画面的事件用 `ev` 当名字（`k` 留给内容）。出怪是「影子变大 → 从天上落下」，只有会钻地的怪才有土堆。
  大招、技能、掉落的光、旋转的人（12-24 接入，codex 画的 52 张）：`python3 scripts/ship-dgfx.py [名字…]` 从 `art-inbox/2026-12-23-dungeon/` 切成一行 4 格（起手、爆发、散开、收尾），画面里用 `show(图名, x, y, 宽, 毫秒, {…})` 放；要落地才掉血的（重击、彗星、破甲）规则先发 `fall` 再延时打。新武器要配 `hero/spin_<男女>_<武器>.webp`。自动开一趟（?nosync）：`window.__openRun({ mode: 'dungeon', theme: 'ice' })`。
- 2027-01-01 旧地下城、爬塔重画（`docs/design/2027-01-01-旧地下城和爬塔重画.md`）：主角、怪、大王、战场、横幅都是整张画好的格子，在 `sprites/od/`。`python3 -W ignore scripts/ship-olddun.py [名字…]` 切图 → `scripts/od-map.py` → 同步。主角画法 `learn/od-man.js`（家伙单独叠，拳头盖回来），怪在 `learn/mob-rig.js` 里 `od: true` 才用整套动作；对战、图鉴、棋局用从里面取的两张（`scripts/ship-odmob.py`，改了怪要重跑），万象进化有自己的一份。看真画面 `node scripts/mini-test/od-scene.mjs 输出名 castle boy sword 怪,怪`。
  · 主角打架要站直、跨半步转腰、表情跟着变，连人带家伙整张画（主人定，照男木剑）：`od/<人>_f_<武器>.webp`，一套 9 格，34 套都画好了；加新武器先看标准和画图单子 `docs/design/2027-01-01-旧地下城主角打架站姿.md`（没图的自动用老画面）。九格的头要一样大、步子不超标：`scripts/od-head.py` 量大小，`od-stance.py` 量站姿。切回老画面：`od-man.js` 的 `NEWF.on`。刀光、火花不许盖住主角的脸（`dgrun-ui.js` 的 `behind`、`near`）。
- 2026-12-24 运动和冒险界面（方案 `docs/design/2026-12-24-运动和冒险界面改版方案.md`，21 张图是任务单 6）：`python3 scripts/ship-sport.py [名字…]` 从 `art-inbox/2026-12-24-sport/` 切。围起来的白底（辫子、手指缝）要在脚本的 `HOLES` 里点名才挖，毛巾、袜子不会被挖掉。
  示范动作一张图横着 4 格（站好、一半、到位、收回），用 `art.js` 的 `poseHtml(动作, 性别)`；表情 `moodHtml(0 加油 / 1 喝水 / 2 胜利 / 3 请退后, 性别)`；大小由外面的 `--mh` 定。画布上用 `adventure.js` 的 `drawMove`。日常运动时操作台上的小人跟着孩子做（`camplay.js` 的 `follow`）。
  2027-01-01 示范动作换成新主角：`adventure/pose2_*`、`mood2_*`（`scripts/ship-pose2.py`）。**姿势按动作识别要的关节位置画**，动作表 `docs/design/2027-01-01-示范动作表.md`；这些图只给孩子看，游戏里识别的是摄像头画面，不会拿图去认；换了图就照格线量肩、手腕、胯、膝盖、脚踝，和旧图比，别比旧图差。识别模型认不了卡通人（新旧图都是 14 张认不出 13 张），`pose-read.mjs` 只能参考。蹲起举手、高抬腿、手碰膝的换格时间单独写在 `styles.css`（`mvdrise`、`mvdlr`）。
  日常运动竖屏从上往下走（`exercise.js` 的 `P()`，和冒险一样），横屏还是从左到右，道的位置对准图上的白线；家门口 `house_<世界>.webp` 用 `scene.js` 的 `drawHouse`。操作台的木板、相框、开始前的小人是 `camplay.js` 的 `camParts()`，计分牌在 `padTile`。
  做错动作不弹字，该做的小人闪两下加语音（`adv-run.js` 的 `poke`）。「怎么站」三格图：两种动作加起来不到 45 次时自动摆出来，以后点按钮看。
- 2026-12-24 游戏大厅（方案 `docs/design/2026-12-24-游戏大厅改版方案.md`）：「游戏」点进来是一屏海报（`app.js` 的 `lobbyHtml`），没有页签了；`sportSec` 空的是大厅，`adv` / `dg` / `chess` 各是一页，用 `go('sport', 'dg')` 直接进，返回都走 `leaveWorld`（世界地图 → 冒险 → 大厅）。加新游戏就加一张海报，别往别的游戏页里塞。
  海报图 `public/sprites/lobby/<battle|adv|raid|dg|chess>.webp`，由 `python3 scripts/ship-lobby.py` 从 `art-inbox/2026-12-24-lobby/` 切；左上角要留空放标题，左下角盖小标签。
  分段条、底栏的三段木条由 `python3 scripts/ship-woodbars.py` 从原图切，中段是整条压窄的，接缝才对得上，别再从中间挖一块。
- 2026-12-24 成就勋章：172 枚每枚一张整图 `/sprites/medal/<成就 key>.webp`，`python3 scripts/ship-medal.py [图号]` 从 `art-inbox/2026-12-23-medal/` 切；画法 `art.js` 的 `medalSvg(b, 拿到没, 大小)`。加新成就要配图，`scripts/test-medal.mjs`（在 `check.sh` 里）会查。
- 2026-12-23 棋局战斗换成画布 `learn/chess-view.js`（布阵、商店还是网页元素）：点头像放大招、浇水、落雷，规则在 `chesscore.js` 的 `handPlay` / `tapUlt` / `help`；难度是 `HAND`，跑 `node scripts/sim-chess.mjs`。地下城和棋局共用的画图小工具在 `learn/cv-kit.js`。
  特效按格子定大小（`cell()`）：打一个的不超过一格半，打一圈的三格；别用又细又长的图，会冲过好几排。自测 `node scripts/mini-test/bg-chessfx.mjs`（约 15 秒，量每个技能占几格）。
- 2026-12-24 每日对战：怪先快步走进来（`arena.js` 的 `entering`，这时打不到、不掉血），整个身子连血条都露出来才开打，记在 `z.inn`；新招式、新技能挑目标一律用 `seen(z)`。自测 `node scripts/mini-test/bg-enter.mjs`（七张图，约 30 秒）。觉醒植物脚下不再放法阵圆片，只有一点贴地的柔光。
- 2026-12-24 冒险第二次改版（方案 `docs/design/2026-12-24-冒险改版方案.md`）：难度在冒险页顶上选（`adventure.js` 的 `curMode`，五张地图一起换），关卡页里不能切；普通 50 关全过才开困难，困难 50 关全过才开噩梦（`store.js` 的 `advModeOpen` / `advUnlocked`）。
  自测 `node scripts/mini-test/bg-adv.mjs`。两页底下共用固定的一条 `advDock`（出战植物 + 开打）；出战植物和地图别再长成一个样。底条是浮在导航栏上面的纸卡，别再铺木条图（边框和泥土会压着字）。
  · 困难 / 噩梦各有自己的 5 张地图、30 种小怪、10 个 Boss、四个新动作（12-24 晚接入）：`data.js` 的 `ADV2` / `ADV_PLAN` 登记，`modeLevel(关, 难度)` 把普通关换成这个难度的关，图没到齐的（`ADV_READY` 里没有）自动用原来的。次数、血量、节奏在 `adventure.js` 的 `newScale`（按动作累不累算，护盾、帮手要多做的已经算在总数里）。
  · 图：`python3 scripts/ship-adv2.py [名字…]` 从 `art-inbox/2026-12-24-adv2/` 切；怪和 Boss 都是两张（`_a` 平时、`_b` 出招）；横屏用 `<难度>_<世界>_wide`。
  · 长得像的动作不能放一关（抬膝和碰膝、深蹲和蹲起、举手和蹲起）。一关只有一种动作时语音教练完整教，混着几种时只说换什么。噩梦 45 秒以上的关中途歇 20 秒。自测 `test-adv2.mjs`（在 `check.sh` 里）、`mini-test/bg-adv2.mjs`（真打几关 + 图鉴 40 只详情）。
  · 关卡弹框（`openLevel`，12-24 简化）：动作卡最大，卡底下画它打哪种怪（`moveOf`，出怪也用它）；星星条件、奖励是小字，一件事只说一次，别再往里加块。375×760 要一屏放得下。
  · 图鉴：`adv_hard` / `adv_nm` 两组，详情在 `learn/mobdex.js`，台词在 `learn/lines.js`（`adv_<怪>`、Boss 直接用名字）。
- 2026-12-26 实验室「坩埚房」（方案 `docs/design/2026-12-26-实验室重做方案.md`，代替 12-25 的融合动画）：主页是整屏一间屋子（`lab.js` 的 `labHtml`，`.rm.lbr`，不能滑），上面大锅、底座、四个入口，下面植物盘 `trayHtml`；点卡片放上去、再点拿回来，不再弹选植物的框。
  · 温度只分冷、暖、烫（`heatNow`），「正好是配方」和「差一株」都写很烫，**不提前剧透**。
  · 开锅 `lab-brew.js` 的 `brew()`（整屏，点锅加火，不点也会自己开，约 4 秒）；揭晓 `playReveal` → `showWin`，四种 `kind`：普通、秘境（蛋裂开）、双生（对撞）、闪光（星圈 + 盖章）。剪影只盖植物那一层，别给外层加 `brightness(0)`。
  · **不管成没成都弹框，写清「花掉了 / 拿到了」**（`showResult`：没成功、发现新配方、已经有了、种子不够、这次没闪光）；数字从事件的返回值里取，别另算。开出新配方先问再扣种子（多数配方融合比试一次贵）。
  · 点开双生、秘境、闪光的大卡（`luxCard`）和列表用同一张细框 `cards/cq_*`；用户嫌大框 `lab/card_duo` 那几张太复杂太亮，别再用，也别往卡框上叠碎片、闪动的特效。
  · 图是任务单 31（12 张，12-26 已接入）：`python3 -W ignore scripts/ship-lab.py` 从 `art-inbox/2026-12-26-lab/` 切成 `lab/room_*`；五张锅同一个框，哪种温度用哪张锅、多大的火写在 `lab.js` 的 `POT` / `FIRE`，开锅时盖着盖子烧。横竖屏切换时换背景在 `app.js` 的 `resize`，收藏屋和实验室各用各的。自测 `node scripts/mini-test/bg-fuse.mjs`（约 40 秒，每种结果真的走一遍）；小程序真实排版 `REUSE=1 node scripts/mini-test/lab3.js`（先开 8788）。
- 2026-12-25 花园工坊 + 局里掉枪（方案 `docs/design/2026-12-25-花园飞轮方案.md`）：作品 = 行动里带出来的材料 + 学会的本领，缺一样都建不成；不加新货币、不抽奖。
  · 规则 `learn/wk.js`（`WORKS` 六件作品、`works()` 从事件推进度，事件 `wk:start` / `pick:` / `work:`），页面 `learn/workshop.js`；要去学哪一样一律走 `study.js` 的 `goLearn`。单元表拆到 `learn/units.js`，规则文件只引它，别引 `learn/index.js`（会带出整套界面，Node 里测不了）。
  · 特制枪在 `raid-base.js` 的 `SGUNS`，长在普通枪上（`baseOf`），取枪一律用 `gunOf`；局里捡到的是样枪，带出来再学会本领才归自己。普通枪只这局用，自己的枪永远不丢。
  · 门票 `ticketOf`：做 1 个任务开第 1 局、作业写完开第 2 局、课堂过关一组开第 3 局。
  · 改了枪的伤害、掉落，跑 `node scripts/mini-test/bg-gun.mjs`（约 15 秒，量特制枪和普通枪差多少、一局掉几把，截图 `bg-gun-*.jpg`）；改了作品要的东西，跑 `node scripts/test-workshop.mjs`（在 `check.sh` 里，会打印几天做好一件）。
  · 图是任务单 14（12-25 接入）：建筑 `base/b_workshop|fountain|lookout|dock`、枪 `raid/gun_fire|ice|bolt`，干员拿特制枪的样子也有了。
- 2026-12-27 花园行动「守到天亮」（用户定：代替原来的「开始行动」；方案 `docs/design/2026-12-27-花园行动新玩法方案.md`）：白天 3 分钟搜东西、搭营地，天黑 1 分半守小树苗，一局两夜，营地存在 `lesson` 事件的 `camp`（每张图一份，练习局也存），守到第几夜由 `raid-base.js` 的 `base().nights` 推出来
  · `runRaid` 多了 `mode` 参数：玩法写在单独文件里（`raid-camp.js`），通过钩子换怪、换界面、加步骤；不传就是老玩法，`sim-raid.mjs` 和老自测在用。搭建是 `raid-build.js`（`BUILDS` 十样，花费、血、伤害都在那张表里），剧情玩法也用它
  · 搭建的操作（12-27 用户嫌「只能搭在人正前方」不方便）：打开后镜头拉远看全营地、人不动，手指点哪儿搭哪儿；`row` 的按住划一笔搭一排，点中的能升级、修、拆、拖走，能撤销。别再改回按朝向放。手指的部分是 `raid-build.js` 的 `down` / `move` / `lift`
  · 栅栏、沙袋（`wall`）单独算数量，不占塔的名额（12-27 用户定）：上限是 `maxOf` / `wallOf`
  · 改了塔、怪、材料跑 `node scripts/sim-camp.mjs [孩子数] [局数]`（约 35 秒，会搭的、手生的、低年级、不搭的一起跑；手生的孩子前 3 夜要稳、11～16 夜开始吃力）；界面自测 `node scripts/mini-test/bg-camp.mjs`（约 10 秒，真的搭、真的守，截图 `out/bg-camp-*.jpg`）
  · 图：`python3 scripts/ship-raid-camp.py [大图名…]` 从 `art-inbox/2026-12-27-raid/` 切（枪、十样建筑、材料、剧情人物头像）
- 2026-12-25 花园行动地图放大 + 每局随机探索（方案 `docs/design/2026-12-25-花园行动地图和随机探索方案.md`）：地图 2080×2600（`raid-map.js` 的 `W` / `H`），限时 8 分钟、低年级 10 分钟；每局随机一处「半路小门」一直开着，有怪守着。
  · 随机的东西都在 `learn/raid-spots.js`：八种空地每局抽五种（位置是地图的 `sites`）、六种奇遇抽两件、四种天气。对局文件里叫 `wild`（`SP` 是局里会掉的特制枪，别混）。规矩：不出题、不弹框、不停下来，给什么动手前就看得见，没碰上的不提。
  · 名字、图、一句话说明登记在 `raid-map.js` 的 `FINDS`（14 格）；碰到过记在 `lesson` 事件的 `found`，第一次发现给 `FIND_COIN` 行动币，练习局不算。收集册是大厅的「探索」（`raid-pages.js` 的 `finds`）。
  · 池塘、流星石两张图由 `python3 scripts/raid-spot-art.py` 用现成图改出来。
  · 改了地图、怪、空地规则跑两样：`node scripts/sim-raid.mjs [局数]`（假人自动打几百局，看撤离率、有没有走不到的地方，约 1 分钟；`--js 旧代码的 public/js` 可以和旧的比）、`node scripts/mini-test/bg-spots.mjs`（每种都玩一遍，约 10 秒，截图 `out/bg-spot-*.jpg`）。
- 2027-01-01 大游戏的总开关（TAI-111）：后台「监控」页能把雾海传说收起来，规则 `switches.js`（数据目录 `switches.json`，没有文件 = 开着），跟着同步的 `off` 送到设备，`store.js` 的 `gameOn(玩法)` 认；没网用最后一次收到的。再加一个能收的游戏：`NAMES` 加一行，入口用 `gameOn` 拦。
  · 「现在为什么不能开始」只有一处：`playtime.js` 的 `whyNot`（总开关、家长、今天的时间）。正在打的不打断，下一局出发前才拦；游戏里面能再开一局的，也要问它。
  · 雾海在 `PLAYS` 里单独一行（`dun`），时间单独记；没单独设过的跟着「地下城」的开关走（`settings`），改「地下城」以前先把雾海的现状定下来（`pinDun`）。
  · 自测 `test-switch.mjs`（约 2 秒，两台假设备连真服务器；`--old 旧代码文件夹` 加一台旧版）、`mini-test/bg-dungate.mjs`（真的打到一半再关）。「打到结尾」的自测：`bg-finish.mjs dg|tower|chess|raid|tale`。
- **题目不打断正在玩的游戏**（2026-12-23 用户定）：题只放在出发前，或者孩子自己走进去 / 点开的地方；开打前也不弹说明框。
- 小园丁 Wiki（2026-12-26 从素材库 wiki 扩成完整说明书）：使用说明、每个功能、31 个小游戏、素材玩法、规范、全部素材。外网看 `https://admin.mylearing.site/wiki/`（12-29 起搬进管理后台，**要登录**），本机看 `public/_mock/wiki/index.html`（双击就能开）。
  · 文章在 `docs/wiki/*.md`，一个小游戏一篇 `docs/wiki/games/<key>.md`，格式和规矩见 `docs/wiki/写法.md`。数字、名单、Boss、装备、限定植物、音乐尽量由 `scripts/wiki-docs.mjs` 从代码里现读，不手抄。**加了新功能、新小游戏、改了规则，要顺手改对应的一篇。**
  · 重新生成 `node scripts/wiki.mjs`（约 3 秒，最后一行「文章里要改的」会报没写的游戏、少的截图）→ 整站检查 `node scripts/test-wiki.mjs`（约 15 秒：坏链接、少图、手机上超出屏幕）→ 发布 `./deploy/wiki.sh ubuntu@服务器`（约 30 秒，只传变了的）。
  · 发布的是单独的 `/opt/garden-wiki`，和游戏互不影响。虽然要登录才能看，文章原稿还在公开仓库里：`scripts/wiki-site.mjs` 发布前会查服务器地址、密钥、邮箱、手机号、孩子名字，查到就不发；截图只用自测的假名字画面，开发者工具截的（`out/land/`、`out/bank/`）不能用。
  · 截图：`node scripts/check-ui.mjs --shots [页名]` 重拍，文章里写 `shot:页名`；家长中心的六张要点名才拍（`pctoday pccards pczombie pcweek pctasks pcsettings`）。
  · 动效 `node scripts/wiki-clips.mjs [atk|ult] [植物…]`（全部约 4 分钟，平常只录改过的），成品卡片 `node scripts/wiki-cards.mjs [哪几类]`（约 30 秒，加新卡在 `JOBS` 里加一段）。
  · **大厅的每个游戏单独一个菜单**（2026-12-28 用户定：不进游戏就能看完，哪里要改直接标）：每个都有「全部内容」一页（`#/gm/<游戏>`，新地下城是 `#/dn-all`），把真实画面、人物、怪、特效、场景、界面、声音接在一起，再分成几页。内容在 `scripts/wiki-games.mjs`，加新的大厅游戏在里面加一段；小游戏的动图自动放进它自己那页。
    「课堂」也是一个菜单（`#/gs/<年级>/<math|eng|chn>/<单元>`）：每个单元要学什么、难点讲解、每种题一道例题（答案、讲解、答错会听到什么）、小节课教案，由 `scripts/wiki-study.mjs` 从课堂代码现读，改了题目重新生成就行，不用手写。
    动图都是在真的游戏里录的：万象进化 `wiki-evo.mjs`、青青世界 `wiki-dig.mjs`（这两个先 `PORT=8790 node server.js`，命令前面加 `URL=http://localhost:8790`，各约 40 秒）、新地下城 `wiki-dun.mjs`、其余 `node scripts/wiki-play.mjs [play|boss|play2|tower|bridge|raid|adv|dg|chess|tale|bat]`（借自测的假人玩，全部约 6 分钟，平常只录改过的那组）。**改了哪个游戏的画面、动作，发布 Wiki 前重录那一组。**
    录像借的是 `mini-test/bg-lib.mjs` 的 `REC`（`mini-test/clip.mjs`）：自测里每次 `m.shot` 就顺手录 3 秒；录的时候多走了 3 秒，自测报 ✗ 不算数，要看结果得不带 `REC` 再跑。
  评审结论写在 `scripts/wiki-review.mjs`，页面在 `scripts/wiki-page.html`。用户在页面里标的问题会复制成一段文字发过来，按里面的文件路径找图。
  新旧对比页 `public/_mock/wiki/新旧对比.html`：`python3 scripts/compare-redo.py [名字…]`（全部约 20 秒，只改页面写 `page`）。哪些白是画的、哪些是空隙，记在 `scripts/redo-keep.json`，接进游戏切图时也要用，不然眼白会变透明。
  重画的那批单独一页 `重画对比.html`：`python3 scripts/compare-redo.py redo2`（要保留的白记成「<图名>@2」；自动认不出、要点名挖掉的空隙记成「<图名>@dig」）。
- 2026-12-25 codex 重画的约 390 张接进游戏：`python3 scripts/ship-1225.py [名字…]`（植物、怪、特效、卡框、图标；`WAIT` 里的是还没点头的重画，写了名字才切），重新设计的六株用哪个方向写在 `PICK`（原图 `art-inbox/2026-12-25-redo4/<植物>_A|B.png`，B 都没用上，可以留给新植物），干员和走路图用 `raid-op-guns.py`、`raid-walk.py --write`。
  · 每株植物、每只怪两张：同名是平时，`<名字>_b.webp` 是出招。取图用 `art.js` 的 `poseB` / `plantImageB`，画的时候按两张图宽度的比例放大（脚都在 85% 高）；没有出招图的写进 `NO_POSE_B`。自测 `node scripts/mini-test/bg-pose.mjs`。
  · 分格的特效登记在 `art.js` 的 `FXF`：同名是最亮的一格，`_f0…` 按先后。对战用 `fxAt(名字, 进度)`，地下城、棋局用 `cv-kit.js` 的 `fxf`，花园行动用 `frm`。子弹的头一律朝右，不是方的，按图的比例画，别再转半圈。
  · 卡框：窗口、名牌的位置是百分比，写在 `styles.css` 末尾「codex 重画的卡框」那一段的变量里（`--wt --wb --wx --pt --ph`…）；实验室的卡走 `lab.js` 的 `labCard` / `labBan`。觉醒的光是竖着的火苗形，只呼吸，不旋转。
  · 干员双手是空的，枪合成上去：枪的扳机位置在 `raid-walk.py` 的 `GUNS`（两个脚本共用），手的位置在各自的 `HAND`；加新枪两个都重跑。
- 2026-12-25 卡片只留一个角：左上一个盾牌，颜色是品质、数字是等级（`kit.js` 的 `lvShield`，卡册 `plantCard` 和小卡 `cardTile` 共用），星星只画拿到的，没解锁的不放角标、留一点卡框颜色。右上角别再加品质字母；写着品质的地方在详情页标题和抽到新卡时。传说的盾牌是 `cards/card_rq_ssr2.webp`。
- 2026-12-25 第一次建档改成四屏（`learn/onboard.js`，示意图 `docs/design/2026-12-25-建档流程新版示意.jpg`）：起名字选伙伴 → 男孩女孩、年级（必选）、生日 → 家长密码（键盘在页面上，输两遍）→ 约定翻 3 页，最后一页才有手印。
  一屏只做一件事，**不许滚动**，要在 360×640 的小程序里放得下（`check-ui.mjs` 的「要滚动」会报）。约定每条的配图和放在第几页写在 `app.js` 的 `ruleList`（`pic` / `pg`），加新的一条要一起写。
  自测 `node scripts/mini-test/bg-onboard.mjs`（约 10 秒，从头走到进花园）；看小程序真实排版用 `node scripts/mini-test/onboard.js`（要开开发者工具，不写数据）。
- 2026-12-25 圆按钮一套：返回 `ui_back`、关闭 `ui_close`、回顶 `ui_top`、读一读 `ui_say`（`python3 scripts/say-button.py` 出）都是木头圆钮 + 奶白图案，新的圆按钮照这个来，别用纯色圆圈配细线。大按钮一律用 `.btn`（绿）/ `.btn.sun`（黄）/ `.btn.ghost`（奶白）的手绘图，**别再给它另写 background、box-shadow**（会变成直角色块或露出方边；`check-ui.mjs` 的「方按钮」会报）。弹框的叉和标题行要在一条线上（`check-ui.mjs` 的「没对齐」会报）。
- 2026-12-25 收藏大厅：`go('plants')` 先进一间屋子（`app.js` 的 `roomHtml`，图登记在 `ROOM`），「我的伙伴」（原来叫卡册）、实验室、「怪物图鉴」各开一页；**给孩子看的字里，孩子拥有的植物那一页叫「我的伙伴」，怪一律写「怪物图鉴」，不再写卡册、僵尸图鉴**。直达写 `go('plants', 'cards' | 'lab' | 'zombie')`；实验室的配方、秘境、双生、闪光也各是一页（`lab.js` 的 `labSec` / `setLabSec`）。返回一律走 `plantsBack`，一层一层退。自测 `node scripts/mini-test/bg-room.mjs`（约 10 秒）。图是任务单 24（12-25 晚接入）：`python3 scripts/ship-room.py` 从 `art-inbox/2026-12-25-room/` 切到 `sprites/room/`（背景横竖两张、三样大物件、实验室四个入口 `door_*`）；三样东西的位置从地面往上量（`.rm-cards` 等），矮屏、横屏各有一段。
  · **列表里安静，点开才华丽**（用户定：满屏稀有卡太刺眼）：列表的卡框用 `cards/cq_*`（普通几档由 `python3 scripts/quiet-cards.py` 从 `card_*` 把窗口调浅，位置不变；秘境、双生、闪光的 `cq_sec_e|sec_l|duo|shiny` 是画好的，由 `ship-room.py` 切），不放光效、不放动画；点开的详情也用这张细框、只是大一号（12-26 用户嫌大框太复杂），热闹留给身后的星空和融合动画。
  · 屋子铺满整屏、不能滑（用户定）：`.rm` 是 fixed，上下塞进两条木板底下；小程序靠 `web.js` 的 `lock`（`<page-meta>` 关掉整页滚动），花园首页也走这条，以后再有整屏的页面把类名加进去。数字角标挂在自己的牌子上，别挂在物件上。
- 2026-12-25 顶栏：一整块干净的木板 `ui/topwood`（没有叶子、没有花边），阳光和设置放在刻进去的凹槽里（`ui/slot_*`），都由 `python3 scripts/ship-topbar.py` 出；首页顶栏、分页返回栏、弹出页的顶、小程序导航栏同一张图。别再往上放叶子，也别给阳光、设置另垫浅色底。旧图 `ui/bar_top_*` 先别删，线上的 2.25.0 还在用。看小程序真实排版：`node scripts/mini-test/topbar.js`（约 30 秒，开发者工具已经开着就加 `REUSE=1`）。
- 2026-12-25 页面底图换成深青绿的「林荫」（用户从三版里选的，原来的浅草绿太浅，和奶白卡片混成一片）：`ui/page_shade`（竖）/ `page_shade_wide`（横），由 `python3 scripts/page-bg.py` 出，垫底的纯色是 `#377062`（`styles.css` 的 body、小程序 page 和 `backgroundColor` 都一样）。**直接写在底图上的字用浅色 `#fff3cf`**，类名列在 `styles.css`「页面底图「林荫」」那一段，新加这种字要加进去（`check-ui.mjs` 的「字太淡」现在量得到）。旧的 `page_grass` 别删，花园行动的地面和线上 2.25.0 在用。
- 2026-12-25 首页各种宽度：场景宽高比 1.28 以上用横版画，手机用竖版画，中间的（竖着的平板、窄一点的窗口）用竖版画、两边接 `base/home_side`（夜里 `home_night_side`），由 `python3 scripts/home-sides.py` 拼（约 5 秒，夜景一起出；有整张画好的放 `art-inbox/2026-12-25-home/home_side.png` 再跑）。白天的画换了要重跑。别再在底下垫同一张画。各种屏幕一次看全：`node scripts/check-ui.mjs --shots --size=853x867,768x1024,1000x800 home`（截图名字前面带尺寸，别的页也能这样看）。
- 2026-12-26 平板布局（用户逐页看过）：横着、宽不到 1212 时首页「今天要做」是一条矮的，放在底部正中间（用户定），别挡温室和领奖台；更宽的还是左下角两行那块；活动按钮横屏贴右上角，别放顶上中间。收藏屋横屏三样东西要留空、也别压到两边货架。实验室的配方、秘境、双生、闪光在 641 以上和「我的伙伴」同一种排法（没有底板，卡片至少 150 宽）。看平板：`node scripts/check-ui.mjs --shots --size=853x700,912x800,1024x670,1180x820,768x1024 home room labduo labbook`。
- 2026-12-26 榜单重做（用户嫌家庭榜「所有东西都堆在了一起」）：`js/podium.js` 的 `podiumHtml` 是公用的整屏领奖台，家庭榜（`cls/pages.js` 的 `familyHtml`）、小游戏榜（`play/rank.js`）、知识擂台（`study.js` 的 `arenaHtml`）共用。**一屏只比一样，不放表格、不滚动**：上面挑比什么，中间台子（得 0 的不上台，站在草地上等；并列不戴王冠），底下一条「离前一名还差多少 + 直接去做的按钮」，最下面是别的入口，各开一页。
  · 全家宝箱（兄弟合力目标）单独一页（`openTeam`），不和排名放一起；「每个小游戏」「大游戏」各一页，一个游戏一张卡，只写玩过的孩子。加新的比法：在 `FB_ROWS` 加一行（最多再加一个，标签一排放 6 个就挤了）。
  · 整屏不滚动的弹出页用 `openPage(…, { full: true })`。台面高度写在 `podium.js` 的 `SPOT`，换台子图要重量。
  · 图：`python3 -W ignore scripts/ship-rank.py`；图是任务单 39 的 7 张（`art-inbox/2026-12-26-rank/`），全部已接入：家庭榜和小游戏榜用颁奖花园 `bg`，全家宝箱用藏宝山坡 `team`，知识擂台用露天课堂 `arena`，各有横竖两张。自测在 `bg-rank.mjs`，看画面 `node scripts/check-ui.mjs --shots --size=390x844,360x640,1180x820 famcrown famhw famwave famzero famteam playrank ranklist rankbig`。
- 2026-12-26 植物详情页重排（`learn/card.js` 的 `cdPage`，样式 `.pd-*`；示意图 `docs/design/2026-12-26-植物详情页新布局示意.png`）：五页共用一个骨架——上面舞台（换页时不重建，植物不动位置）、中间内容、底下固定按钮条（左边「现在 → 之后」，右边大按钮，花费写在按钮上）。**不用红丝带，每页的主按钮只能放在按钮条里**；加新的一页就交出 `{bg, art, tl, tr, top, body, note, gain, btn}` 这几块。
  · 用户嫌过「下面太空」「没按钮的底条占地方」：**没有按钮可按就整条不出现**（`btn` 给空），「满级了 / 满星了」写在标题右边；高屏手机的舞台按剩下的高度长高（`--sh`），台阶、列表自己撑满。改完要看满级、满星、已觉醒、没皮肤这几种（`cardmax*`），再看 430×932。
  · 皮肤页（用户：选中以后只剩一条缝能滚）：竖屏时皮肤卡一排左右滑，每张都要露全；底条只留一行（左边技能、右边按钮），暴击和伤害放在舞台脚边两侧（`.pd-perk`）。选中的那张自己浮起来、大一号，别再套黄框；价格只写在按钮上，卡片上不写。点植物、点台词气泡都会换一句并播放。
  · 差东西时按钮带孩子过去（`lackBtn` / `goGet`），不放灰按钮；从选卡、对战里打开的走不开（`st.free` 是 false），只写差多少。横着的平板左边舞台、右边内容，成长路五条全列出来（`.pd-mlist`）。
  · 舞台背景按元素各一张（任务单 30，`art-inbox/2026-12-26-stage/`）：图切到 `cards/stage_<元素>.webp` 后把元素写进 `STAGE_HAVE`；没到的用 `ui/ob_bg`。升星台阶的石柱也在这张单里，现在是临时色块（`.pd-step i`）。
  · 自测 `node scripts/mini-test/bg-card.mjs`（约 10 秒，151 株每页都打开、按钮真点）；各种状态的截图：`node scripts/check-ui.mjs --shots --size=390x844,360x640,1180x820 cardinfo cardup cardstar cardawaken cardskin cardtry cardin cardmaxup cardmaxstar cardmaxawaken`；小程序真实排版 `node scripts/mini-test/card.js`。
- 2026-12-26 皮肤整体重做（方案 `docs/design/2026-12-26-皮肤重做方案.md`，先做了 3 件：齐天大圣 / 霸王龙 / 星月魔女）：新皮肤带 `theme`，名单在 `data.js` 的 `SKIN_V3`，主题和本事的字在 `SKIN_THEMES`。**没有品质、不加暴击和伤害**，每个主题一个看得见的本事，跟着「穿着的皮肤」走（觉醒后露哪个样子都放）；人物和名字都要自己设计。
  · 本事：每日对战 `learn/arena-skin.js`（怪进射程 5 秒放第一次，以后每 36 秒，强弱算法写在文件开头），冒险在 `adv-run.js` 的 `useTheme`（一关最多 2 次，清怪快的孩子也保证看得到一次）。
  · 图：`python3 scripts/ship-skin3.py [名字…]` 从 `art-inbox/2026-12-26-skin/` 切：两张样子 `_idle` / `_breath`（没有蓄力那张）、子弹和打中 `fx_<皮肤>_shot|hit`、主题特效 `fx_theme_<主题>`、徽章 `badge_<主题>`；眼白、牙、火花被挖掉的在 `scripts/skin3-keep.json` 里点名（69 处）。12-26 上午 78 张到齐，36 件全部放出来（`SKIN_V3_READY` = 全部；以后加新的、图没到就先从里面去掉）。六张主题海报 `poster_<主题>.png` 用 `python3 scripts/ship-skin3.py posters` 出成 `skins/theme_<主题>.webp`。
  · 36 件都登记在 `data.js` 那张表里（一行一件，带主人）；坚果类派小兵，名单 `SKIN_V3_KIDS`，图 `kid_<皮肤>` / `_b`。六个主题的本事都写好了：机甲、特战、海盗除了攒时间还要等时机（怪走过半路 / 3 只怪 / 打倒 10 只）。
    顺路滚、钻地、雷球、回旋镖这些特殊打法也会换成皮肤的子弹（`arena-moves.js` 的 `v3Shot`），新写打法要记得接。
  · 皮肤大厅（`app.js` 的 `skinShopHtml` / `skinThemeHtml`）：六张主题海报，点进去一页六件，每件底下就是价格按钮；旧皮肤（没有 `theme` 的）全部下架，已经有的照样能穿，也能一件换一件（`store.js` 的 `swapSkin`，记成 `skin` 事件带 `from`，两台设备同时换只算先到的）。集齐一个主题给称号 `set_th_<主题>`；旧系列的勋章拿到过的还在，没拿到的不再列。自测 `bg-skinhall.mjs`（约 8 秒）。
  · 植物专属的 18 个主题、154 件（`cls/wardrobe.js`，在分包里，启动后才下到）：12-27 用户定**和六个老主题平铺在一起，点进去、点一件都是同一种页面**，不单独做入口、不另做弹框（原来的「植物专属衣橱」已删）。主题号 = 第一件的代号（`themeDef.key`），`app.js` 的 `skinThemes()` 把两批合起来。海报 `python3 scripts/skin-posters.py`（用场景和角色拼，画好的放 `art-inbox/2026-12-27-skin/`）；卡面是镂空的框 `cards/fo_*`（`python3 scripts/skin-frames-open.py`）后面垫这件的场景。截图 `check-ui.mjs --shots skinshop skintheme skintheme2 skinown`。
  · 台词（用户要的，每件一套）：`learn/skin-lines.js` 的 `SKIN_LINES`，出场 3 句、放本事 2 句、胜利 2 句，不超过 16 个字；取的时候还是 `plantLine(植物, 场合)`，露着新皮肤就自动说皮肤的。声音一件一件定在 `gen-voice-lines.mjs` 的 `SKIN_CAST`，改了词要重跑配音。对战里在真的放本事那一下才喊（`arena-skin.js`），不在第 6 下乱喊。
  · 穿上以后整张卡换样子（用户要的）：名字、卡面风景、详情页舞台一起换，入口是 `kit.js` 的 `lookOf(植物)`，画卡片一律走它；实验室植物盘传 `plain: true` 不变，不然对不上配方。卡面 `cards/th_<主题>_<品质>[_s]`、舞台 `cards/stage_th_<主题>` 由 `python3 scripts/skin-frames.py` 从主题海报没有人的那一角裁出来，卡框换了要重跑。穿上那一下翻出新卡（`card.js` 的 `turnCard`），自己收走，不用点。露觉醒的样子时卡和台词都是原来的。自测 `bg-skinlook.mjs`（约 6 秒），截图 `check-ui.mjs --shots wearlist wearcard wearskin wearturn`。
  · 自测 `node scripts/mini-test/bg-skin3.mjs`（约 50 秒，六个本事，截图 `out/skin3/`）；加 `all`（约 15 秒）每件穿一遍，查子弹 / 小兵真的画出来了；没到的图自动用现成的顶着。
- 2027-01-01 皮肤整批重画（TAI-94）：日常装扮 13 件 × 4 种身子、江湖和特战的备用图、160 套子弹、三个主题的卡面和舞台、五张海报。全部用新名字，旧图还在（线上版本在用，先别删）。
  · 切图 `python3 -W ignore scripts/ship-skin0101.py [大图名…]`（原图 `art-inbox/2027-01-01-skin/out/`）；新旧对比 `python3 scripts/compare-skin0101.py`。
  · 名字：日常装扮 `skins/re_<装扮>_<身子>_idle|breath`（现在出手也换姿势，`art.js` 的 `morphB`）、旧系列子弹 `battle/fx_re_<系列>_*`、植物专属子弹 `battle/fx_<代号>_*`、卡面 `th2_*`、舞台 `stage_th2_*`、海报 `theme2_*`。
  · **子弹四格**：离手、飞、炸开、散掉，登记走 `art.js` 的 `addGoFx`。离手那格只放 0.11 秒，不许和「飞」来回闪；往左飞要上下翻过来，不然东西是倒着的。36 件主题皮肤的子弹还是两格来回换。
  · 自测 `node scripts/mini-test/bg-skinart.mjs [day1|day2|own1…own4|adv]`（真的打，从最底层记每张图画出来没有，截图 `out/skinart/`）。
- 2026-12-25 图片卡片的立体边（用户：只有下边有阴影，不立体）：海报、地图条、顶图、横幅都是四边一圈——深棕细描边 + 奶油薄边（上亮下暗）+ 柔和投影，写在 `styles.css`「图片卡片的立体边」那一段；新的图片卡把类名加进那几组，**别再写 `0 4px 0` 这种只垫一条底边的影子**。
- 2026-12-25 商店大厅（`app.js` 的 `shopView` / `SHOP_SEC`）：点进来是五张海报（和游戏大厅同一个画法 `posterHtml`），换奖励、阳光银行、券包、心愿、皮肤各是一页，没有页签了；直接进写 `go('shop', 'reward')` 或按钮上 `data-shopsec="reward"`，返回走 `shopBack` 先回大厅。
  海报是 `python3 scripts/shop-hall.py [名字…]` 用现成素材拼的 `sprites/shop/hall_*.webp`；想换整张画好的，放 `art-inbox/2026-12-25-shop/shop_<名字>.png` 再跑。海报压深只压标题那一角，别盖满整张。自测 `node scripts/mini-test/bg-shop.mjs`（约 20 秒，银行和零花钱也在里面真的点一遍）。
- 2026-12-26 阳光银行（方案 `docs/design/2026-12-26-阳光银行方案.md`，存钱罐 + 零花钱合成一处，让孩子学理财）：页面 `cls/bank-page.js`（整屏、不滚动，`go('shop', 'bank' | 'money')`），规则 `js/bank.js`（纯计算，从 `piggy` / `bank` 事件按先后推，两台设备重复收、重复挖不会多给）。
  · 小猪 = 活期：每天长 `bankDay`%、最多 `bankDayCap`，要点一下收，7 天不来就不再攒。花盆 = 定期：3 / 7 / 14 天，中途挖只拿回本金；三盆一共最多种 `bankMax`。**只会多、不会亏**，提前挖的代价是没有利息。2026-12-21（`BANK_FROM`）以前的老存钱罐还按每周利息算。改了利率跑 `node scripts/test-bank.mjs`（在 `check.sh` 里，会打印一周多发多少阳光）。
  · 换零花钱：换多少、「先攒着」还是「现在要」都由孩子定；攒着的是 `purse`（爸妈替 TA 收着），`purse` 事件用掉才出券。每周上限没换完的留 4 周（`moneyLeft`）。每个孩子可以单独调（家长中心「规则」）。
  · 图是任务单 44，原图放 `art-inbox/2026-12-26-bank/`，`python3 -W ignore scripts/ship-bank.py` 切进 `sprites/bank/`（花四个阶段裁同一个框、茎底对齐；茎叶之间夹的白底在 `HOLES` 里点名挖）。背景、花盆、三种花、小猪（用户 12-26 选了 A 瓷器小猪）、小猪两个表情（`pig_eat` 存进去时张嘴、`pig_full` 一共存到 500）、商店海报（`shop-hall.py bank`）12-26 全部接完；`ART` 里删掉名字就退回旧图。空盆里插一把小铲子（`bank/dig`，`ship-bank.py dig` 用现成的铲子和花盆的土拼的；用户嫌原来的绿色加号不好看）。花站在盆里的泥土上、画在花盆前面（放后面的话刚种的小苗会被盆沿挡住）。勋章 4 枚 `bank_*`（`ship-medal.py 48`，条件在 `data.js`，自测在 `test-medal.mjs`）。
  · 这一页的教训：图片高度跟着宽度走的，别写 `data-fill`（小程序里会变成 0 高）；按钮里有图的要写 `> .bi { display: contents }`；重画以后马上量位置不准，先量好再重画。
  · 看画面 `node scripts/check-ui.mjs --shots --size=390x844,360x640,1180x820 bank banknew bankpig bankplant bankpot bankhar bankbook bankfull money moneymax moneygoal moneyuse`，小程序真实排版 `REUSE=1 node scripts/mini-test/bank.js`（先开 8788，会在开发者工具里真的存一次）。
  · 货架卡的木框是 `.sc-frame`（`sf-wood|silver|gold`，九宫格，木头约 12px），**别再把整张框图拉满卡片**，木头会跟着变粗。
- 2026-12-25 任务大厅（`app.js` 的 `tasksView` / `TASK_SEC`，和商店、课堂同一种海报）：最上面「今天要做」（计划、先写作业、主攻、惊喜、好习惯、常做的，天天用的都在这一页），下面六张，相近的两类任务合成一张（生活 + 家务、亲子 + 品格、兴趣 + 技能、自律 + 荣誉）；没有分类条了。直接进写 `go('tasks', 'study')`、按钮上 `data-tasksec="study"` 或 `data-go="tasks:study"`（`go` 认「页:子页」这种写法，别的页也能用），返回走 `tasksBack`。加新的任务分类要放进 `TASK_SEC` 的某一张里。「今天要做」里每一块都是同一种白卡片（`.ui-card.tk-cat`：图标 + 标题 + 小字，下面一行行纸卡），用户嫌木框、金底、白卡混着不统一，别再给哪一块单独套框；只有一行的加 `tk-one`（宽屏铺满）。
  海报是 `python3 scripts/task-hall.py [名字…]` 用现成素材拼的 `sprites/tasks/hall_*.webp`；整张画好的（任务单 29）放 `art-inbox/2026-12-25-task/task_<名字>.png` 再跑就换上。自测 `node scripts/mini-test/bg-task.mjs`（约 8 秒）。
- 2026-12-26 档案大厅（`app.js` 的 `meView` / `ME_SEC`，用户嫌原来「风格乱七八糟、功能堆在一起」）：名片 + 「我的成就」长海报（架子上是孩子自己挑的 3 枚）+ 这一周、成长册、悄悄话、阳光账本四张海报 + 背包、约定、更新三个小按钮；没有页签了。直接进写 `go('me', 'week|grow|talk|ledger')` 或按钮上 `data-mesec="week"`，返回走 `meBack`。
  **一样东西只放一处**：怪物图鉴在收藏屋、换衣服在商店的皮肤、收藏进度在各自那页，别再放回来；换名字、头像、称号、头像框都在「换样子」一个弹框（`openTitlePicker`，三个页签）。子页里只用白卡片。
  海报和名片底图是 `python3 scripts/me-hall.py [名字…]` 拼的 `sprites/me/hall_*.webp`；任务单 43 的 6 张 12-26 已接入（`art-inbox/2026-12-26-me/`），取图的哪一块写在脚本的 `BOX`（主角要在中线右边，不然手机上贴到小字）。自测 `node scripts/mini-test/bg-me.mjs`（约 8 秒），截图 `check-ui.mjs --shots --size=390x844,360x640,1180x820,768x1024 me mesex mefull mweek grow mtalk rec melook metitle`，小程序真实排版 `node scripts/mini-test/me.js`。
- 2026-12-25 课堂大厅（`study.js` 的 `hallHtml` / `subjPage`，和商店、游戏同一种海报）：数学、英语、语文、今日复习、口算、错题本各一张，家里有两个以上孩子多一张知识擂台，周末多一张错题巨尸；没有页签了。一科一页：顶上「正在学」，下面单元列表，右上角小礼物点开是奖励规则和课堂勋章。直接进写 `go('study', 'math')` 或按钮上 `data-studysec="math"`，返回走 `studyBack`。加新的学习入口就加一张海报，别再往三科页面里塞。
  海报是 `python3 scripts/study-hall.py [名字…]` 用现成素材拼的 `sprites/study/hall_*.webp`；整张画好的（任务单 25）放 `art-inbox/2026-12-25-study/study_<名字>.png` 再跑一遍就换上。自测 `node scripts/mini-test/bg-study.mjs`（约 8 秒）。
- 2026-12-26 课堂重做的样板（方案 `docs/design/2026-12-26-课堂重做方案.md`，先做 5 节，孩子试过再铺开）：
  · 答题页（`study.js` 的 `runQuiz`，样式 `.nq-*`）：整屏一页，白纸条选项，底下弹讲解。**选项别再用木纹、挂坠**（用户嫌挤字）。讲解要说清「你选的这个差在哪」：出题时给 `hints`（选错的 → 提示）、`parts`（一句话拆成几块）；填数题由 `learn/diag.js` 找出是哪一步错的。
    错选项：英语句子 `learn/eng-near.js`（只差一个词的近似句）、语文易混字 `learn/zh-near.js`。加新句子要在 `eng-near.js` 配 3 句，`test-learn.mjs` 会查。
  · 小节课 `public/js/cls/`（小程序是单独的分包 `cls`，同步到 `miniprogram/cls/lib/`，别手改）：名单 `lessons.js`（主包），壳子 `cls/shell.js`，一节一个文件，导出 `STEPS`（一步一个函数，用 `K` 里的画布、选一选、数字键盘、讲解）。加一节：名单加一行、写文件、`shell.js` 的 `LOAD`、`sw.js` 的 CORE、`check-ui.mjs` 的 `LES`。
    规矩：**先猜或先动手，再讲道理**；每节最后「当小老师」给伙伴纠错；做错不说「错了」，说差在哪；结尾「回家考考爸爸妈妈」。画布不叠按钮，都排在画布下面。
    记录是 `lesson` 事件带 `cls`：占每天有奖的一组，同一节当天再学减半，不给单元的星。好奇屋（课外科学，不分年级）用 `store.recordCurio`：每天第一个问题给 2 点灵感，不占那 3 组；写进去的事实要先查证。
    大厅最上面「今天这一节」现在只有四年级有（`LESSONS` 的 `grade`）。
  · 图：任务单 42 的 8 张 12-26 已接入（`art-inbox/2026-12-26-cls/`，`python3 -W ignore scripts/cls-art.py`）；拿抹布的手 `cls/cloth` 是从「擦桌子」图标剪的。换图要一起对位置：教室改 `cls/window.js` 的 `SPOT` 和 `GLASS`（四样东西、窗玻璃），江面改 `cls/river.js` 的 `HZ`（水天相接的线），实验桌改 `cls/melon.js` 的 `tankBack`。
  · 自测：`node scripts/mini-test/bg-lesson.mjs [课]`（约 20 秒，真的点、真的拖一遍再查奖励）；截图 `check-ui.mjs --shots --size=390x844 les_field_2 les_field_2w …`（后面加 w 做错、d 半路、s 讲解）；真实排版 `REUSE=1 node scripts/mini-test/lesson.js`（先开 8788）。
- 2026-12-25 每日对战宽屏铺满：地图是 9:16 竖图，平板、电脑上两边接画好的风景 `battle/bg3_<图>_side.webp`（左右各半张，只有屏幕比地图宽才加载；路、坑位、难度都不变），由 `python3 scripts/battle-sides.py [图…]` 用地图自己的地面、边上的树和第 2 版地图里的摆件拼；有整张画好的放 `art-inbox/battle_maps3/side_<图>.png` 再跑。两边别再糊掉、压暗。换了地图底图要重跑。自测 `node scripts/mini-test/bg-wide.mjs [宽x高]`（约 10 秒，截图 `out/bg-wide-*.jpg`）。
- 2026-12-25 公用加载页（`js/loading.js`，用户定：全局同一个样子，只换画和文案；12-29 重做）：一整张画 + 大字 + 一句话 + 细进度条 +「下载图片 几 / 几」。**不放单独的角色、不上下跳**（用户：一个脑袋上下浮动，看起来吓人）；竖屏画在上、字在下，横屏画在右、字在左；底色照画挑深的。**新的入口别再干等或另写「加载中」**：
  · 打开一页 / 一个游戏：`withLoad('名字', () => import('./learn/xx.js'), { imgs: () => [要等的图] })`，文案、画、底色登记在 `LOADS`，画也能传 `art: 'play/moto'`（小游戏、小节课用自己的海报）；很快就好（0.16 秒内）的不出现，不会闪。弹框类加 `mini: true`（一张小纸卡）。页面里的一块用 `loadBlock('名字')`。
  · **加载页一消失，第一屏的图必须都在**（12-27，用户：「loading 完成之后进去，图片还是在慢慢地下载」）。现在代码到了加载页不马上收，先让后面那一屏打开、停住不走，数它真的还缺哪几张（页面上的图、样式里的底图、画布里要画的），齐了才收，进度条也按这个走；**图一直在到就一直等**（12-29），连着 8 秒（`LIMIT`）一张都没到、或者一共等了 90 秒才放人进去，这时条停在原地，不假装走完；等过 15 秒给一个「不等了，先进去」；坏图不算。所以新页面、新游戏**不登记图也不会露馅**，`imgs` 只是让它早点开始下。只有这几样要自己记着：
    打开时还要再 `import` 别的，写在 `open: (结果) => 打开()` 里，别写在 `.then` 里（写在外面加载页会先收掉）；不走 `makeStage` 自己 `new Image()` 的，包一层 `watchImg`；画布游戏在里面换场（局外 → 开打、下一关）叫一声 `st.fresh('名字', { need: [马上要出来的] })`，后面才用的给 `st.later([…])`；画布底色用 `st.back` 画，超时了露出花园背景，不是白板；已经打开的弹框用 `coverTill`。
  · 没下到：`withLoad` 自己在加载页上写「没加载出来」，给「再试一次 / 先不去了」，`open` 里断了也一样；调用的地方只写 `.catch(() => null)`，别再弹提示。页面里已经有 `loadBlock` 或外面盖着一张的，加 `quiet: true`（只有没下到才出来，也不管后面缺不缺图）。
  · 小程序：加载页盖着时，图先下到手机上再显示（`miniprogram/platform.js` 的 `cover`、`grabSprite`，插在后台下载前面，同时 6 张），以前同一张图要从网上下两遍，页面那一遍加载页管不着。写在样式里的底图（`web.wxss`）小程序数不到。
  · 自测 `node scripts/check-ui.mjs --load [入口…]`（约 1 分钟，每张图慢 0.7 秒，真的点进每个入口、每个小游戏，第一屏缺图就报；`--table` 出表格，截图 `out/ui/load-*.jpg`）、`--late`（约 1 分半，图一直不来：几秒放行、放行后什么样）；小程序 `node scripts/mini-test/bg-load.mjs`（约 17 秒）。小游戏自动算进去；**大厅加了海报，要在 `scripts/check-load.mjs` 的 `ENTRIES` 写怎么点开**，没写会报。
  · 图多的几页（花园、收藏屋、各个大厅、冒险地图）第一次进来等图齐了一起露出来（`app.js` 的 `waitPage` → `pageLoad`）。
  · 启动画面有几份静态的：网页 `index.html` 的 `#boot`（样式也抄了一份）、小程序 `web.wxml` 的 `.ld-boot`、小程序青青世界自己的 `dig/game/game.wxml` 的 `.load`，改样子要一起改；画大多用现成海报，裁出来不对的 7 张由 `python3 scripts/ship-load.py` 出到 `sprites/load/`；样式都是 `styles.css` 末尾的 `.ld*`。花园行动自己的横竖屏过渡没动，加载页在它前面。
  · 自测 `node scripts/check-ui.mjs --slow [入口…]`（约 25 秒，故意放慢网速，截图 `out/ui/slow-*.jpg`）；小程序真实排版 `node scripts/mini-test/load.js`。
- 2026-12-25 没得到的植物「怎么得到」（`learn/card.js` 的 `LOCK` / `openLocked`，数据是 `app.js` 的 `plantProgress`）：一句话 + 画出来的线索 + 进度 + 一个直接过去的按钮（`lockGo`），不写「收藏 → 实验室 → …」这种路。
- 2026-12-25 小卡：宽不到 120 的用 `cards/*_s.webp`（名牌高一些，字不会溢出；`python3 scripts/mini-frames.py` 出，大框换了要重跑）。选卡的格子不满一排时居中（`styles.css` 的「选卡的格子」那一段，新格子加进选择器）。
- 2027-01-01 字要在牌子、按钮的正中（主人在手机上看出皮肤卡的名字偏下）：卡片名字的高低只写在 `styles.css` 末尾的 `--ny`（照卡框图量的，大框、小框 `*_s` 各一份；用小框时 `cardFace` 自己加 `ck-s`），**别再按页面单独写位置**。
  按钮图亮的那一面是 6%～86%，正中在 46%：网页的 `.btn` / `.art-btn` 已经垫好，画布里写 `y + h * 0.46 - 字号 * 0.02`；药丸牌子里的字直接写正中，别再加 1。
  自测量的是真的墨迹，上下差 1 像素以上就不过：网页 `check-ui.mjs`（「字没居中」，只量这项加 `--center`），小程序 `bg-center.mjs`（小程序自己的页面、样式、字体）；画布里的前面加 `CENTER=1` 跑任何一个 `bg-*.mjs`，列出来给人看。
- 2026-12-25 小游戏屋（方案 `docs/design/2026-12-25-小游戏屋方案.md`，21 个游戏全部做完）：`public/js/play/`，小程序是单独的分包 `play`（同步到 `miniprogram/play/lib/`，别手改）。入口在游戏大厅最下面一条的右半边。
  · 规矩（用户定）：学习解锁，解锁后做一组题玩一局；题只在进游戏前做。规则全在 `rules.js`（几组解锁、一天几局、给几点阳光；事件是 `rdup`，`key` 以 `mg:` 开头），换局的题是 `study.js` 的 `playQuiz`。
  · 加一个游戏：`rules.js` 的 `GAMES` 加一行，写 `play/<名字>.js`（导出 `make(K, 关, {easy, two})`，`K` 是 `kit.js` 的画布外壳：标题、暂停、结果、摇杆都有了；`IMGS` 是要先下的图；格子棋的盘面用 `board.js`，横着跑的用 `side.js`），`house.js` 的 `LOAD` / `STAND` 登记，`sw.js` 的 CORE 加文件。
  · 图：`python3 scripts/ship-play.py`（约 5 秒，只切新到的）从 `art-inbox/2026-12-25-play/` 切到 `sprites/play/`，顺手登记进 `play/art.js` 的 `HAVE`；没到的用现成图顶着。推箱子关卡是 `node scripts/gen-box.mjs` 出的，每关都验过有解。
  · 自测：`node scripts/mini-test/bg-play.mjs [游戏…]`（每个自动玩到赢和输，全部约 40 秒，`SIZE=360x640` 换小屏）、`bg-playquiz.mjs`（做题换局、一天上限）、`play.js`（开发者工具里从小游戏屋点进游戏，看真实层级，约 40 秒）、`bg-playsim.mjs gold|bubble|match|pac|road`（假人试难度，改了关卡参数要跑）。改完画面两种高度都要看：矮屏上棋盘、摇杆最容易挤。
  · 声音只用 `sound.js` 里有的名字，写错了会整局卡住；这几个文件一行很长，别在行中间写 `//`，后面会全被注释掉。
  · 棋类两个人面对面下：上下各一块牌子 + 一排按钮，上面那份倒过来（`board.js` 的 `twoSides`，四种棋共用），各管各的：轮到谁谁能落子，刚走完的那边才能悔，认输点两下。自测 `bg-play.mjs two`。
  · 关卡（12-26 从 360 关加到 920 关）：旧关的样子一格都不能动（进度跟着关号走），新关只往后加；每 10 关一段，换地形或规矩，名字在 `rules.js` 的 `zones`；难度用 `kit.js` 的 `soft` 慢慢爬，不靠越来越快。推箱子加关：在 `gen-box.mjs` 的 `PLAN` 后面添，只算新的。改完拍一遍 `node scripts/mini-test/bg-playlv.mjs [游戏…]`（约 20 秒，`SIZE=360x640` 看矮屏），横着跑的两个要用 `bg-play.mjs runlv` / `mushlv` 让假人走到底。试玩模式（开发版、体验包）能直接挑任何一关。
  · 摇杆（12-26，`kit.js`）：中心跟着手指走，换方向只看手指最近挪的二十来个像素；按格子走的游戏用 `K.d4()` / `K.d4b()`，别自己从 `K.joy` 算。吃豆豆过了路口小半格内再推也拐得过去。自测 `bg-play.mjs pac`（假手指真的推摇杆）。
  · 切水果（12-26 用户嫌太简单，重做计分）：过关看分数不看个数；整个 10、半个 15、四分之一 20，最多 8 小块；一刀好几个另外加分（`slice.js` 的 `bonus`，只数不同的水果，碎块不算），停住、掉头、绕圈都算下一刀。**一局固定一分钟以上，够分了也不提前结束**（用户嫌「还没玩就结束了」），越往后越快，最后 9 秒水果雨；5 颗心，漏掉扣 1、炸弹扣 2、一刀 4 个补 1，难度靠目标分，别靠炸弹堆（会早早出局，又变短）。改了目标分、节奏跑 `bg-playsim.mjs slice [关,关]`（四种玩法的假人，不画画面，`EASY=1` 量低年级）。声音是 `python3 scripts/slice-sfx.py` 现算的原创声音（`public/audio/play/sl_*.mp3`，`--look 图.png` 画波形），小游戏自己的声音用 `sound.js` 的 `preClip` / `clip`，进了游戏才下。
  · 排行榜（12-26，用户定的规则）：三张榜——解锁几个、过了几关、占领几关；一关里分最高的人占领它，同分比用时短（`mg:end` 记录的 `t`，秒），还一样先到先得，没过关和两个人下的不算。算法是 `rules.js` 的 `board()` / `lost()`，页面 `play/rank.js`；入口在小游戏屋顶上一条（关被抢走时变成「谁抢走了你几关」）和家庭榜底下。海报、挑关的格子上有占领者头像，过关面板说「占领了 / 抢下了 / 再多几分就抢到」。家里只有一个孩子时全都不出现。`endGame` 返回 `{ sun, own }`。新游戏只要 `K.end` 报 `score` 就自动进榜；分数人人一样的靠用时分高下。大游戏的进度只列着比，不算进总数。自测 `node scripts/mini-test/bg-rank.mjs`（约 5 秒），界面 `check-ui.mjs playrank rankopen ranklv playtop playown`。
  · 大 Boss 标记（12-26）：`rules.js` 的 `GAMES` 写 `boss: 每几关一个`，挑关的格子自动换成红边、红字、浅红底（`.ph-n.bs`），**不贴角标**（用户嫌和占领者头像挤）；选中哪关，格子下面写那一关的介绍（`house.js` 的 `info`：大 Boss 叫什么、谁占着）。加新的 Boss 游戏在 `house.js` 的 `BOSS` 写名字。只标大 Boss，每关末尾的小头目不标。
  · 花园突击队的 Boss（12-26 用户定：每关都有 Boss，每 5 关一个超级大 Boss，难度靠它跳一级）：`play/run-boss.js`，平常的关是小头目（血少、两样招），第 5、10…50 关是十个大 Boss（31 关起是 12-26 加的）（各有自己的招，打到一半发怒，掉一颗心和一个炸弹）。改了招、血量跑 `bg-playsim.mjs run [关,关]`（会躲的假人只打 Boss 那段，约 20 秒 3 关，`EASY=1` 量低年级；小头目该掉 0～1 颗心，大 Boss 7～14 颗）和 `bg-play.mjs runboss`（每样招都放一遍）；走到底是 `bg-play.mjs runlv`。
  · 局里的追赶条（12-26 用户要的，`kit.js` 的 `drawRace`）：这一关被别的孩子占着时，顶上木板加高一截，自己的头像往 TA 那边跑，写着还差多少；超过了变橙色、喊一声。自己占着、没人占、两个人下的没有。**新游戏要交 `now()`**：数字 = 现在几分，`{ time: 1 }` = 分数人人一样、比谁快，`{ less, of }` = 越少越好（推箱子）；分数要和 `K.end` 报的同一个算法。自测 `node scripts/mini-test/bg-race.mjs`（21 个都开一遍，约 20 秒，`SIZE=360x640` 看矮屏）。
  · 圆按键一律画图标，**不写汉字**（12-26 用户定）：`K.pads` 里写 `icon`（`pad_icon` 第几格：跳、打、扔、推、开炮、炸弹）加一张顶着用的 `img` / `cell`。专门画的图标和四色底座（任务单 38）已接入。
  · 音乐和音效（12-26 用户定：每个游戏有自己的，每一关还要有区别）：21 个游戏各三首曲子 + 一套打击音效，有大 Boss 的七个另有一首 Boss 曲。全部是 `python3 scripts/play-tunes.py [游戏…]`（全部约 8 秒，`--check` 只查谱子）自己作曲现算的，**别用原版游戏的旋律和录音**（有版权）。谱子、乐器、鼓点、音效配方都在脚本开头。
    第几关放哪首在 `play/tune.js` 的 `tuneOf`：三首轮着来，每 10 关换个调、越往后越快；进下一关、出结果时音乐会停，放这个游戏自己的过关声。游戏里照旧写 `K.sfx.名字()`，`SE` 里有同名的就用自己的，没有的用公用的。**换了声音要换文件名**（线上同名的不会重传）。
    新游戏：脚本的 `G` 写四句旋律、`SE` 写音效再跑。自测 `node scripts/mini-test/bg-tune.mjs`（约 15 秒），试听页 `python3 scripts/play-listen.py` → `public/_mock/小游戏试听.html`。
  · 好事（捡到东西、拿到装备、过关）用 `K.glad(x, y, 大小, 毫秒)`：一圈柔光加金色星星，**别用火爆炸**；画主角之前叫一声 `K.glads()`（要在画完背景以后），光就在主角背后，脸一直看得见（2027-01-01）。
  · 领奖台的类名是 `fp1`～`fp3`，别写回 `p3`（和按钮底图撞名，第三名会消失）。
  · 花园突击队的连跳（12-26）：跳一次 3 格，空中再按一次翻身，一共 5 格多，连点快慢一样高（`run.js` 的 `HIGH`）。自测 `bg-play.mjs run`。
  · 蘑菇跑跑的跳（12-26）：轻点矮跳、按住 4.2 格、空中再按一次连跳；最高的砖顶离地 4 格，新加的东西别放到连跳也够不着的地方。自测在 `bg-play.mjs mush`（量三种跳多高、砖顶的火花拿不拿得到）。
  · 勋章 16 枚 `mg_*`（`data.js`，统计在 `store.js` 的 `mgOpen` 那一段；打开游戏由 `rules.js` 的 `markOpen` 记）。图现在是用旧牌子拼的，正式的是任务单 33：放 `art-inbox/2026-12-26-medal/`，跑 `python3 scripts/ship-medal.py 44 45 46 47`。
  · 飞机大战（12-26 整个重做，用户定）：50 关 = 10 个地方 × 5 关，**关关有 Boss**（每 5 关一个大 Boss），一关 1 分 40 秒到 2 分半；关卡在 `plane-lv.js`，装备名单在 `plane-fit.js`，升级、图纸的规则在 `gear.js`，机库页 `hangar.js`（这两个和坦克、突击队共用），打的部分 `plane.js`。
    零件在打的时候捡，用来升级（输了也留着）；图纸靠学习（课堂过关一组、机库里做一组题各一张），用来造飞机、僚机、配件；主炮过了某一关就送。都不花阳光。飞机 3 级学会变形。
    Boss：血分 8 层 / 12 层，显示的数 ×100；打中亮圈、晕着的时候伤害翻倍；蓄力放大招时打亮圈能打断；大 Boss 掉一段血开护盾，破了会晕。**敌人的子弹一律粉红圆球加白边，自己的子弹不许用粉红、不许是圆球**（用户嫌分不清）。
    激光（主炮、僚机、机器人肩上）都是**一段一段往上飞**，不许一根线一直亮着（用户：看着没伤害）；打中要有火花、数字、声音。`DPS=1 node scripts/mini-test/bg-planesim.mjs` 量每种主炮、僚机每秒打多少。
    改了关卡、血、装备跑 `node scripts/mini-test/bg-planesim.mjs [关,关] [主炮] [僚机]`（两种假人，`NEW=1` 是什么都不升级，`WHY=1` 看被什么打中）、`bg-play.mjs plane`，画面看 `bg-planeview.mjs`（18 张，`SIZE=360x640` 看矮屏）。
    图：`python3 -W ignore scripts/ship-plane.py [sky|me|elite|shot|ball|bot|wing]`，再跑 `ship-play.py` 登记；地图是冒险的竖图接成上下连着的（`sky_*`）。另外 5 架飞机、6 个机器人、子弹、僚机是任务单 37（13 张，`art-inbox/2026-12-26-plane/`，12-26 全部接入）；机器人三格照原图位置切（换姿势头脚不跳），胳膊缝里的白底点名写在 `DIG`（`bot --holes` 会列出来）。
  · 装备和大 Boss 分三档做（12-26 用户点头）：飞机、坦克、突击队四层都有（装备、升级、伙伴、大 Boss）；雪球、炸弹人、蘑菇、吃豆豆只有大 Boss（炸弹人多三种炸弹）；其余 14 个不加。
    装备规则 `gear.js`（零件各用各的，**图纸三个游戏共用**，都从 `mg:<pl|tk|rn>-*` 事件推），名单 `tank-fit.js` / `run-fit.js` / `plane-fit.js`，页面 `hangar.js` 的 `openGear(游戏)`。
    **占领要公平（用户定）**：挑关页「用我的装备 / 抢占领」（家里两个孩子以上才有），抢占领时大家用 `std(关)` 那一套；用自己装备打的记录带 `gear: true`，算过关、不算占领，局里也没有追赶条。装备只让人打得更爽，前面的关不升级也要过得去。
    大 Boss 名单在 `bosses.js`（`do` 是会的招），打法在 `tank-boss.js`、`snow-boss.js`、`mush-boss.js`、`run-boss.js`，炸弹人和吃豆豆写在自己的文件里。坦克大 Boss 的炮弹打不碎花盆，来的时候掉一颗心；蘑菇的 Boss 被踩后跳到另一头。
    自测 `bg-playboss.mjs [tank|run|snow|bomb|mush|pac|gear]`（每个大 Boss 每样招都放一遍再打倒，几样一起跑约 40 秒）；难度假人 `bg-playsim.mjs tank|run [关,关]`、`mushboss`、`pacboss`（`EASY=1` 低年级，`WHY=1` 看怎么掉的命）。假人比孩子笨，坦克打赢一半左右就合适。
    图是任务单 41（4 张，`art-inbox/2026-12-26-gear/`）：`python3 scripts/ship-gear.py` 再 `ship-play.py`；没到的用换了颜色的现成图顶着。
  · 别替孩子过关（用户定）：不做「打不中就自动碎一块」这类帮忙，难度靠速度和关卡调。
  · 整屏游戏如果是从弹出页（`openPage`，层级 100）里开的，`pages/web/web.wxss` 里要给它单独写更高的层级（那里的 `.rd-arena` 只有 70，网页版是 110，网页上看不出来）。
- 2026-12-26 用心闯塔（小游戏屋，方案 `docs/design/2026-12-26-用心闯塔方案.md`，先做 15 座）：怪头上几颗心打它就掉几颗，剑和盾让全塔的怪都好打；三层一段、第 10 层大王，上一个平台碰一次奇遇，半路再有一件突然的事（**只有好事**）
  · 规则 `play/tower-core.js`（只算数，Node 里能跑）、画面 `play/tower.js`、塔 `play/tower-lv.js`。塔是 `node scripts/gen-tower.mjs [第几座…]` 摆的（约 45 秒，手里东西最少的时候也验过有路），别手改；改了规则、奇遇要重摆，再跑 `node scripts/test-tower.mjs`（2 秒，在 `check.sh` 里）
  · 平常每次奇遇不一样，抢占领时大家碰到的一样（种子就是关号）；三年级以上直接从第 7 座开始（`rules.js` 的 `from`）；每上一个平台存一次，关掉以后能「接着爬」，不再花一局（`rules.js` 的 `keep`，存在这台机器上，`house.js` 的 `keepOf`）。以后的游戏写这几个字段就有同样的功能
  · 图先用现成的：`python3 scripts/tower-art.py` 裁的，画好的放 `art-inbox/2026-12-26-tower/<名字>.png` 再跑就换上。许愿井、泉水现在共用喷泉那张图
  · 自测 `node scripts/mini-test/bg-tower.mjs`（约 25 秒，真的点着爬 15 座，每种奇遇点一遍；`SHOTS=1 SIZE=360x640` 看矮屏），截图 `out/tower-*.jpg`
- 2026-12-26 主角动作（方案 `docs/design/2026-12-26-主角动作重做方案.md`，闯塔、地下城、爬塔、木剑传说、雪球兄弟、冰火兄弟、推箱子、挖洞、过马路、往上跳都换了）：人是零件拼的，关节每一帧现算，不再是几张整图换来换去。
  · 零件：`python3 -W ignore scripts/hero-parts.py [看]`（约 30 秒）从地下城的旋转图剪出头（6 种表情）、身子、胳膊、腿、背面、武器 → `sprites/hero/`，位置写进 `play/man-parts.js`（别手改）。切割线都在脚本的 `C` / `B` 里。正式零件是任务单 52，到了只改切法，动作不用动。
  · 动作：`play/man.js` 的 `ACT`，一个动作一个「毫秒 → 关节角度」的函数；`makeMan().draw(K, { look, wear, x, y, h, face, act, t, key, now })`，`act` 或 `key` 换了自动过渡。跑、爬按**走了多少路**算步子（`p`），脚才不打滑；脚踩地由程序算。小程序画布没有 `ctx.filter`，远的那条胳膊腿是切图时就压暗的。
  · 小角色（坚果、小鸡、雪球兄弟、辣椒、冰豌豆、走地图的男孩女孩）用另一套简单的：`python3 -W ignore scripts/pup-parts.py [名字] [看]`（约 3 秒）从原图上剪 → `sprites/hero/pup_*.webp` + `play/pup-parts.js`（别手改），动作在 `play/pup.js`；`makePup().draw(K, { who, v: 's 侧 | f 正 | b 背', act, t, p, … })`。
  · 两套都是零件没下好就返回 false，由游戏自己画老图。`learn/`、`tale/` 分包不能直接引 `play/`：由主包（`dungeon.js`、`study.js`）一起 import 再传进去。
  · **2027-01-01 起先用整张画的姿势**（`play/gd.js`，图 `sprites/gd/`，方案 `docs/design/2027-01-01-主角和小游戏怪重画.md`）：主角、小角色、突击队员、小游戏里的怪都在这里画，上面两套零件只在新图没下到时顶一下。走跑按路程换格（`runOf`），拿武器跑用 `runh` 那张，武器跟着 `GRIP` 里记的拳头。
    图：`python3 -W ignore scripts/ship-gd.py [名字…]` 切、`gd-hand.py` 量拳头、`gd-map.py` 转成 `gd-map.js`（别手改）。看动作 `gd-look.mjs`、`gd-film.mjs`；别的小游戏 `FILM=名字 DRAW=1 node scripts/mini-test/bg-play.mjs 游戏` 录一段加逐格图。
  · 花园行动的干员没拆零件：`raid-walk.js` 的 `drawBent` 只把上半身绕腰转，弯多少在 `bend`（换弹、扔雷、打药、搜箱子、挨打、开枪）。再加动作写在这里。
  · 看动作：`node scripts/mini-test/pup-look.mjs nut,chick s run,push`、`raid-look.mjs [干员] [枪]`（各 1 秒）、`tale-look.mjs [boy|girl]`（10 秒）、`bg-dgman.mjs`（地下城，六种武器，约 40 秒）。
  · 闯塔里做什么动作写在 `tower.js` 的 `step`（`v.do`）；砍中后停一小下（`hold`），一刀的总时间没变。
  · 自测 `node scripts/mini-test/bg-man.mjs [boy|girl] [剑数盾数]`（约 20 秒：每个动作都出现过、没有乱跳，截图 `out/man/`）；单看一个动作：开着 8787 跑 `node public/_mock/主角动作/man-shot.mjs "act=run,fin&look=girl&wear=set_frost" 输出.jpg`。
- 2026-12-26 青青世界（`public/js/dig/`，真 3D，小程序单独的分包 `dig`：共用的规则同步到 `miniprogram/dig/lib/`，界面网页版是 `web.js`、小程序是 `miniprogram/dig/game/`，**改界面两边都要改**）：
  · 镜头（用户要的）：右边一竖条三个按钮 拉近 / 拉远 / 锁住，两指捏、电脑滚轮和 `+ - L` 也行。`view.js` 的 `zoomTo`（`NEAR`～`FAR`）、`lockView`，跟着存档走。左下角是摇杆，第二根手指落在那里不算捏。
  · 墙挡住镜头（12-28 用户定，照《我的世界》《迷你世界》）：**走路时方块永远实心，不许化掉、挖洞、变透明**（化掉的做法改过两次都被否了），镜头自己靠过来：`view.js` 的 `look` 里先抬高、再靠近，太近就不画小园丁；挡不挡得住由 `play.js` 的 `clearTo` 算，只认看得见的方块，空气墙不算。只有坐车、弹飞、小花圃里还是老办法。改了镜头跑 `node scripts/mini-test/dig-cam.mjs [--shots]`（约 15 秒，24 座地标各转一圈）。
  · 地图（用户嫌翻页、点「更多」才看得到海洋）：左边竖着五片——星际月球、天上、地上（大地 + 冰雪国）、海洋、地下，右边整页是那一片。分法在 `quest.js` 的 `WORLDS`，加新世界加一行，别再翻页。
  · 自测 `node scripts/mini-test/dig-view.mjs [--shots]`（约 12 秒，四种屏幕，假手指真的捏）、`dig-marks.mjs`（24 座地标真的走到，要先跑 `public/_mock/方块花园3D/build.py`）、`bg-dig.mjs`；小程序真实排版 `node scripts/mini-test/digmini.js`（先开 8788；画布会盖住截图，脚本截按钮和地图时把它挪开）。页面里的方法别起名叫 `view`，和小程序自带的撞名。
- 2026-12-26 小游戏第二辑（方案 `docs/design/2026-12-26-小游戏第二辑方案.md`，8 个全部做完）：花园摩托 `moto`、极速赛车 `race`、登山越野车 `hill`、冰火兄弟 `duo`、挖洞淘金 `dig`、接水管 `pipe`、一路往上跳 `jump`、盖高楼 `high`
  · 摩托、赛车共用 `play/track.js`（从车后往前看的路，十个地方 = 五处白天 + 四处夜里 + 车队老家）；关卡在 `*-lv.js`，车和装备名单 `*-fit.js`，车库还是 `hangar.js` 的 `openGear('moto|race|hill')`；摩托的大 Boss 在 `moto-boss.js`，赛车的车王在 `race-lv.js` 的 `KINGS`。手机竖着玩，平板横着时画面自动铺满（`rules.js` 写 `wide: true`）
  · 一路往上跳的冰台子 3.2 秒后长回来，不会走进死路；盖高楼的镜头跟着楼走，镜头没到位时不让放下一层
  · 自测 `node scripts/mini-test/bg-play2.mjs <游戏> 关,关`（假人真的玩；`N` 几局、`SHOT=1` 截图到 `out/play2/`、`SIZE=360x640`、`EASY=1`、`LAZY=1` 什么都不按、`WHY=1`）。改了赛车跑 30、43、45、50，车王关假人赢一半左右就合适；挖洞的假人胆小，偶尔不敢过去会报「卡住了」，`LEFT=1` 看剩哪几块金子
  · **摇杆、圆按键要用真手指测**：`node scripts/mini-test/bg-stick.mjs`（约 20 秒）。假人是直接塞方向的，挖洞淘金的方向编号错位（`K.d4()` 是 0 上 1 右 2 下 3 左）就漏过去了；新加用摇杆的游戏把名字写进它第一段。挖洞：掉进底下的坑，推哪边就从哪边爬出来；坑长回来时人在里面一定扣心或顶上来，不会被封住；坏蛋溜达到一个地方会歇一会儿（`NAP`），别去掉，不然必经的梯子一直有怪
  · 电脑键盘：游戏自己的按键写在 `make` 返回的 `keys`（`{ 按键 id: [键盘键] }`）
  · 图：没到的先由 `python3 -W ignore scripts/play2-stand.py [名字开头]` 用现成图顶着，已经换成正式图的记在 `scripts/play2-real.txt`（不会再被盖回去）。摩托、赛车、路边、远景：`python3 -W ignore scripts/ship-road.py [名字…]` 从 `art-inbox/2026-12-26-road/` 切，再跑 `ship-play.py` 登记；车按轮子对齐，分界线自动找最宽的空白（认错了再写进 `CUT`），轮子中心、换顺序写在 `MID` / `PICK`；白手套、雪、脸留住写 `KEEP`，胳膊缝、星星圈挖掉写 `DROP`（`ship-road.py holes` 列出挖了哪些）。每个地方的地面颜色、摆件大小在 `track.js`（白天 `DAY`、夜里 `NIGHT`），要和远景图最底下那条颜色一样，不然中间有一道缝
  · 样稿 6 张 + 任务单 48 的 37 张（摩托、赛车全套、按键图案 `pad_icon2`、配件 `road_part`）12-26 全部接入；圆按键 `icon` 写 10 以上就是 `pad_icon2`（出拳、漂移、喷火、油门、刹车、往左挖、往右挖、重来）。任务单 51（8 株限定植物、4 枚勋章）和任务单 50 的 22 张（挖洞、水管、往上跳、盖高楼）12-26 晚也接了，`dig_me`、`jump_me` 用零件小人，不再出；任务单 49（越野车、冰火兄弟）的图还没接
  · 任务单 50 的图：`python3 -W ignore scripts/ship-play3.py [名字…]`（约 6 秒）再 `ship-play.py`。四通左半边照右边镜像，竖管挪回正中，蓝、橙水管由灰的换色；往上跳的台子按脚踩的那条线对齐（`SURF`，格子 170 高里的 60）；木乃伊爬梯、爬绳两格是手工描的轮廓（`EDGE`）。海报主角在上半截的（`jump`、`high`）详情页加 `up` 类，从顶上开始露
  · 限定植物的一句话招式说明从 `data.js` 挪到了 `learn/mv-text.js`（给主包省地方），加新株两边都要写
- 2026-12-26 造桥（小游戏屋，方案 `docs/design/2026-12-26-造桥小游戏方案.md`，先做 20 关）：规则 `play/bridge-core.js`（只算数；**里面别用 hypot、sin**，各家手机末位不一样，同一座桥会有的手机塌有的不塌），画面 `bridge.js`，关 `bridge-lv.js` 是 `node scripts/gen-bridge.mjs [关…]` 出的（全部约 40 秒，程序先搭一座省料的桥，再按它定给几根），别手改
  · 改了木头的结实程度、重量、车重要重新出关，再跑 `node scripts/test-bridge.mjs`（在 `check.sh` 里：标准桥过得去、只铺路会塌）和 `node scripts/mini-test/bg-bridge.mjs [关,关]`（约 5 秒，假手指一根一根拖；`SHOT=1` 存图到 `out/bridge/`）
  · 钉在别的木条中间也算钉牢（12-27，孩子把木棍顶在两格长的路板正中间，一开车就掉）：`bridge-core.js` 的 `bolt`，路板、木棍是直的一整根，绳子分成几段；同一段不许叠着放（`over`），不然长板错开一叠就不用搭三角形了
  · 从整屏游戏里打开答题页（`playQuiz`），答题页的层级比游戏低，要先把游戏挪开（造桥 `K.away`，小芽、木剑的 `ask`）；自测 `check-ui.mjs bridgequiz evoquiz talequiz`
  · 看搭法（12-26 用户要的）：塌过一次才有按钮，孩子自己点，不自动弹；做一组题对 3 道看一种，**不换局数**；讲「为什么这么搭」（橙色在顶、蓝色在拉），再照着影子自己搭，不替孩子搭好。看过「最省的」要比它更省才能占领（`mg:end` 记录带 `seen`），过关和阳光照给。三种搭法和讲解在 `play/bridge-plan.js`（人写的，备选桥用 `node scripts/gen-bridge-plan.mjs [关,关]` 找，约 1 分钟），改了桥要重对讲解；重新出关以后也要重找
  · 「我的桥」图册、做题和记录在 `play/bridge-book.js`：过关记录带 `b`（桥）和 `star`，看过哪种是 `mg:plan:bridge`。3 枚勋章 `mg_brg5` / `mg_brg20` / `mg_brg3s` 的图是任务单 60（12-27 接入，`ship-medal.py 50`；原图右下角还有一枚木拱桥，用户选了大吊桥，那枚留着备用）
  · 图：`python3 -W ignore scripts/bridge-art.py` 从 `art-inbox/2026-12-26-play4/`（任务单 55）切，12-26 全部接入；后 30 关的钢梁、石墩已经留了格子
- 2026-12-27 万象进化第二版（原名「小芽大进化」；`public/js/evo/`，小程序单独的分包 `evo`，方案 `docs/design/2026-12-26-万象进化第二版方案.md`）：九条线 × 8 个样子、10 档难度、8 种光环、祝福、变异和终极、传送门进 6 个副本、比赛、无尽。画风 12-27 定了「街机厚涂」：九条线、地面、摆件、绝招、界面底板全部换成新图和零件动作
  · 规则 `core.js`（只算数，Node 里能跑）、数字 `data.js`、祝福 `bless.js`；局外 `meta.js`（果子、装备、成就、属性全从 `evo:*` 事件推，两台设备重复买不多扣；果子和阳光不互换）；画面 `view.js`，局外几页 `pages.js`，门口 `gate.js`（局数和花园行动等三个合用，打满 30 秒才算）
  · **主角不许抖**（2027-01-01，主人：「一直抖啊抖啊抖」）：打人动作几秒放完、歇几秒在 `pose.js` 的 `BEAT`，朝哪边在 `makeFacing`（走路朝走的方向，站着稳住，怪换边也不马上转；端炮的看着打的方向）。规则一秒打好几下，人不跟着每一下挥手；坚果、太阳、家人是身边的东西自己在打。改了跑 `node scripts/mini-test/bg-evocalm.mjs [线]`（一条线约 4 秒，数每秒换几次姿势、转几次身）
  · **打起来也要一直看得见主角**（2027-01-01）：雷云、闪电、炸开、天上掉的豆子和火球、倒下的怪，碰得到主角的画在 TA 后面（`view.js` 的 `onMe`），离得远的照旧在最上面；小帮手站到主角前面时变淡；只换先后，伤害、范围不动。加新的特效照这个来，改了跑 `node scripts/mini-test/bg-evosee.mjs [线]`（一条线约 5 秒）
  · **大王站到主角前面、盖住大半张脸时身子变淡**（2027-01-01）：`view.js` 的 `hideMe` / `fadeOf`，走着淡到 0.34、快出招时 0.42（再浓就看不清主角，试过 0.6），离开就恢复；只淡身子，血条、头上的图标、地上的红圈照旧。挡没挡住看每张姿势的真形状（`boss-mask.js`，自动生成，别手改）：换了大王、强力怪的图要重跑 `python3 scripts/evo-bossmask.py`，再跑 `node scripts/mini-test/bg-evofade.mjs`（约 10 秒）
  · **挨打时武器留在同一只手、同一侧**（2027-01-01）：站着挨打用 `h0` / `h1`，跑着挨打用 `h2`（记在 `pose.js` 的 `act.r`）；站和跑拿法不一样的，跑着那张另画成 `ph_<名字>.webp`（`ART=放原图的目录 python3 -W ignore scripts/ship-evopose.py hurt`，用哪版、缩多少在 `RUNHURT`）。两张拿法打架的写进 `ONE` / `TWO`。换了人物图要重看一遍，程序认不出换手。
  · **顶上那排**（2027-01-01 主人从四种里选的「甲」，之前的太复杂）：`hud.js` 画，圆头像裁哪一块在 `hud-face.js`（换了 `st_*` 图要重量）。只有返回、头像金环（离翻牌多远）、血条、时间牌、本领图标、大王一行，**别的一概不放**，胶囊下面也不放。
    血是主包的 `blood.js`，和雾海传说共用一份，别另写、别在这边改。大王的血分几管只是画法（`TUBES`：副本 20、路上 10），血量不动；倒下了先流完再收。两个大王时按出来那一刻谁血多定，不来回换，另一个头上有小条。
    尺寸按 390 宽写，窄屏放大回来、少露几个图标，不缩小。自测 `node scripts/mini-test/bg-evotop.mjs`（约 15 秒，四种屏幕查碰不碰胶囊、点和拖、走得匀不匀）。
  · **弹框只有一种画法**：`ui.js` 的 `dlg`（四边一样宽、高度自己算、按钮只有 48 和 54 两种高）。用户嫌过大小不一，别再单独画框
  · **难度靠假人定**：改了怪、血、攻击、出怪表跑 `node scripts/sim-evo.mjs lv|line|hand|dun [每样几局]`（各十几秒）。带着该有的属性，一般的手每档赢七成上下；九条线都要赢得了；锁不锁定都要赢得了。`gearAt` 是打到第几档该有什么属性
  · 同屏最多 150 只，全靠先缩成小图：4 格走路图走 `tiny`，只有两张图的怪由 `mob-rig.js` 摆出 6 格存着（`bake`，一帧最多做一种）；手机一直不到 25 帧时自动减到 80 只。图只下这一局用得到的。副本只给地面染色，不往画面上盖颜色
  · 局外几页（12-27 用户嫌「都是代码画的，不精致」重排）：一页 = 一幅画 + 一块羊皮纸板（`pages.js` 的 `scene`，板子要多高写进去，剩下都给画），主角站在石台上，**别再画一排排圆角方框**。图鉴是一条进化的路，成就是奖章架（点一枚看一枚），装备是四件围着主角。背景按线、按套装配现成的舞台画（`LINE_BG` / `SET_BG`）；**没拿到的一律照「没激活的卡牌」：褪色变浅、浅影子、中间一把小金锁（`tiny` 的 `fade`、`GHOST`），用户否掉过石头灰和黑影子**。板子（`board9` / `panel`）、石台、格子、锁、属性图标、奖章都是任务单 59 的图，`python3 -W ignore scripts/ship-evoui.py [名字开头…]` 切（按报告里量好的空白处切，写在 `CUT`，别改回等分）
  · 翻牌、锁定、变异、祝福时整局停住；局里不出题，题只在出发页
  · 主角动作（12-27，用户定「每个动作都跟真人一样流畅，不要机械感」）：`rig.js` 零件 + 关节每一帧现算，腿按走了多少路迈步（倒着走就倒着迈），上半身端枪跟着目标，身子、胳膊、披风、翅膀挂在弹簧上。一段一段的姿势（冲刺、挨打、进化、绝招、赢了）写在 `ACT`
    零件：`python3 -W ignore scripts/ship-evoline.py [线…]`（九条线约 90 秒；**几条线写在一次里，别同时跑两份**，会互相盖掉 `rig-parts.js`）从 `art-inbox/2026-12-27-evoA/` 切成 `evo/rig_<线><阶段>.webp`，关节写进 `rig-parts.js`（别手改）。十二个零件和关节由 `evoline_auto.py` 自动认：每条线的头多宽、袍子多长、背后挂什么写在 `L`，认错的关节写 `FIX`，两种变异（`4a` / `4b`）不另画，只换颜色：蘑菇、星星、太阳、冰霜整张转色相（`HUE`）；豆豆、坚果、火焰、刀剑、家人按材料、按零件分开配（`scripts/evo_dye.py` 的 `DYE`，单独跑约 5 秒），**别再整张转成一个颜色**（用户嫌纯色不好看）；认得对不对看 `out/rig/pts_<线><n>.jpg`。`rig.js` 的 `WAY` 写怎么拿武器，`SWING` 写怎么挥，最后把线名加进 `data.js` 的 `RIGS`
    **画风 12-27 晚又换了一次：用户选了「真人少年英雄」**（脸是人，植物只在头盔和衣服上；用户嫌原来植物头的不好看），以后加角色照 `art-inbox/2026-12-27-evoA/`、`evoA2/` 的任务单出图。换了图先跑 `python3 scripts/evo-heads.py`（约 20 秒，照标准像量头和裙甲多大，存 `evo-heads.json`）再切；变异换色（`dye`）脸、嘴、手保持肤色
    小跟班（家人线，用户嫌飘来飘去）：四个真人小孩 `rig_pal0…3`，`python3 -W ignore scripts/ship-evopals.py`（约 5 秒，在 `ship-evoline.py` 之后单独跑），整图 `pl_*` 是 `rig-still.mjs pal0…3`。走位在 `core.js` 的 `pals`（有惯性、互相让开），动作在 `rig.js` 末尾的 `makePals`（按走了多少路迈步，摆好的格子存着，最多 180 张）。看动作 `mini-test/pal-look.mjs [动作]`（`GUN=1` 看弹弓小屋），真局截图加量帧 `pal-game.mjs`
    地面 `g_*`、摆件 `pr_*`、绝招 `ult_*`、打中 `ht_*`、九条线的头像 `hd_*`：`python3 -W ignore scripts/ship-evoworld.py [名字开头…]`（任务单 63；只换头像写 `heads`）。摆件和怪一起按前后顺序画，主角走到后面时它变淡
    地面调淡（12-27，用户嫌太绿、太浓）：主战场是浅石板 `g_stone`，三个偏浓的副本用 `g_stable2` / `g_moon2` / `g_deep2`，都由 `python3 scripts/evo-ground.py` 从 `g_jade` 和不带 2 的原图调出来，换了原图要重跑。`g_grove` 和不带 2 的先别删，线上版本在用。以后改地面照样要淡、花纹要轻
    出发页海报、入口图标、翻牌卡框 `cd_*`、宝贝、传送门 `gate_<副本>`、两个按键：`python3 -W ignore scripts/ship-evoui2.py [名字开头…]`（任务单 64）。每局开头的小芽是 `ship-evoline.py seed` + `scripts/mini-test/rig-still.mjs seed1`（没配标准像，用零件摆一张）
    **2027-01-01 又整套重画一遍（和主战场、怪同一种画风，TAI-89）**：上面三行说的副本地面、摆件、传送门、卡框、祝福、宝贝、海报、入口、装备、属性、勋章、局外的背景和板子，游戏里现在用的是 `g2_*` `pr2_*` `gate2_*` `cd2_*` `ib_*` `ia_*` `hi2_*` `eq2_*` `md2_*` `sc_*` `ui_*2` 这些新名字，由 `python3 -W ignore scripts/ship-evoart2.py [名字…]` 从 `art-inbox/2027-01-01-evo2/` 切（每张画了两三版，用哪版写在那里的 `pick.json`）；旧名字的图线上老版本在用，先别删。
    地面只压明暗反差，**颜色要留着，不许发灰**；每个副本有一两件有颜色的代表物（紫水晶、蓝蘑菇、珊瑚、宝箱、香炉），别的摆件安静。门里的漩涡、门框、大王是三层，门洞的位置和轮廓在 `evo/gate-art.js`（自动生成，别手改），门牌最后画，不许被主角挡住。
    看动作：开着 8788，浏览器 `/_mock/万象进化动作/index.html`（能慢放）；`node scripts/mini-test/rig-look.mjs [动作,…]`（约 8 秒）把一个动作排成 10 格存到 `out/rig/`；`rig-big.mjs 线,线` 看站姿大图；真浏览器里量流不流畅 `evo-fps.mjs [线] [CPU 慢几倍]`（约 25 秒）
  · 大招（12-27 第三版，用户看过点头）：豆豆「巨豆天降」（天上砸 9 颗大豆子）、刀剑「烈焰旋风」（吸怪、最后炸开）、蘑菇「满天雷」（乌云下连劈 4 轮）、家人「全家总动员」（只留 4 个帮手，变两倍多大），规则在 `core.js` 的 `beans` / `whirl` / `thunder` / `pals` 里的 `huge`，画面在 `view.js`。前一版藤蔓那几个被否了：放招时主角停手、站着不动，伤害还低。再改大招：先给用户看动图和伤害再放进游戏，画面用画好的图，别用线条画
  · **火**（2027-01-02 重做，主人：「这个人放的火太假了」）：只管画的在 `evo/fire-fx.js`，烫到哪儿、多久在 `core.js`，两边的圈要对得上。先画所有烧裂的痕、再把所有火苗按远近一起画，所以火路连成一条；别改回一处一张图，会像一摞盘子。火和炸开都画在怪、主角脚下；火球朝哪飞尾巴就朝反方向，尾巴不长过飞出去的路（不糊脸）。会烫到主角的只有大王的，一定带红圈。
    大王冲过去那条，挨着的圈连成一整条（`band`），外面只有一圈红边，先从头长、灭时从尾巴收；我的火和大王的火、两只大王的火各连各的（`born` 里只接同一种、最近的）。烫到的范围一点没变。
    **水面上不画裂开的土**：深海、沉船湾的水道（`onWater`，沉船湾按地面图上的位置查表，换了那张地面图要重查）画映在水里的火光 `fr_wa` 和白汽 `fr_st`。大王的黏液 `gp_goo` 四种形状、蘑菇的雷云 `cl_mush3` 三种形状，按先后轮着用（`shapeN`），左右翻、大小略变。
    图 `SRC=原图文件夹 python3 -W ignore scripts/ship-evofire.py [flames scars burst ball smoke wet many bird]` 切成 `evo/fr_*`，蓝、金绿、大王的红都是换色出的（焦痕的褐色不换，换了像闪电）；旧的 `fx_burn*` 线上版本在用，先别删。改了先量一帧多久：`MS=1 [CPU=4] … evo-film.mjs`，改前改后各两遍。
  · 姿势（12-27）：头要露出脖子，枪端在胸前，**别举到脸上瞄准**；改完看 `URL=… node scripts/mini-test/rig-all.mjs 线,线 输出名`（一行一个人八格，一次最多 7 行）
  · 图：`python3 -W ignore scripts/ship-evo.py` 从 `art-inbox/2026-12-26-play4/evo_*.png` 切（任务单 55，12-26 全部接入；`evo_ground2`、`evo_ground3` 留给第二版的地图），没到的先拼一张顶着
  · 12-26 真机上只剩草地：手机的 `ctx.canvas` 是锁死的，`miniprogram/dom/bom.js` 的画布外壳要包在空对象外面，别直接包 ctx（电脑、开发者工具上看不出来；`bg-lib.mjs` 的假画布现在也锁上了）。画布游戏出错时，手机开发版会在屏幕底下显示红条写原因（`raid-ui.js` 的 `oops`），孩子的版本不显示
  · 自测 `test-evo.mjs`（3 秒，在 `check.sh` 里；加参数 `1` 打印打到第几局有什么）、`mini-test/bg-evo.mjs [种子]`（真的打一整局再进副本；`SHOT=1` 存图、`MS=1` 量一帧多久、`LV=5` 难度）、`bg-evoui.mjs [page|ask|line|dun]`（每一页、每种弹框、每条线、每个副本）、`bg-evogate.mjs`（局数、记录）
- 2026-12-27 新地下城，12-29 用户改名「**雾海传说**」（给人看的字一律写这个，代码、注释、文件名还叫新地下城；`public/js/dun/`，小程序单独的分包 `dun`；接口说明 `docs/design/2026-12-27-新地下城接口.md`）：横着打的动作游戏，三个职业（剑客、格斗家、枪手）× 5 个地方 15 处副本 × 3 档难度，有小镇、装备、技能树、任务、成就。**用户定：旧地下城永远保留，这是另外加的一个，别拿它替换、别删旧的**；玩法拿不准就参考《地下城与勇士》，人物、图、声音都要自己做。3.2.0 起开放给孩子（`app.js` 的 `DUN_OPEN`）；要临时收起来用后台「监控」页的总开关，海报会变回「即将上新」、存档不动；直达 `?nosync&dun=1`（到镇上），`dun=s2&diff=1&room=6&cls=gun` 直接打一处
  · 只算数的（Node 里能跑）：内容表 `data.js`、装备任务成就 `items.js`、局外成长 `meta.js`（全从 `dn:*` 事件推，两台设备重复按不多扣；事件写 `c` 是哪个职业，没写的是剑客）、一局 `core.js`、大王的招 `boss.js`、枪手和格斗家的招 `cls.js`。画面：`view.js`（按 `g.ev` 的事件放特效、声音、震屏）、骨架 `rig.js`、姿势 `acts.js` + `acts2.js`（枪手、格斗家）、镇上 `town.js`、各页 `pages.js`、公用的板子按钮 `ui.js`、门口 `gate.js`、声音 `snd.js`
  · **颜色（用户说过）：主角特效不要默认绿色；每招一个颜色、一个形状、一种动法，不许都是一团蓝白**（剑客的表在 `view.js` 的 `SC`，刀光是 `fx-dun.py` 算的：软的光、一丝丝拖痕、不要黑边；**改动作和特效前先去看《地下城与勇士》的动图，一格一格对着做，别凭空想**（用户说过），参考图不进仓库）；怪的刀光是橙红的，敌人的子弹粉红加白边
  · **走、跑、跳要像真人，不能像木偶（用户说过三次）**：膝盖弯多少照真人走路跑步的数据，步子在 `acts.js` 的 `gait` / `step`；肩、胯反着拧，胳膊、上身慢半拍，零件接缝有弯曲的皮（`rig.js`）。改了跑 `dun-gait.mjs`（1 秒，踩住的脚滑过 22% 就报）
  · **后跳 `back`**（用户说是核心）：普攻随时、技能收招时都能断掉去后跳；新加的招要留一段能按 `tryBack` 的时间
  · **两段闪**（12-27 用户要的）：半秒多里再按一次 `dodge` 能再闪一次（`tryDodge` 的 `g.dj`），两下用掉才冷却；按键外面那圈蓝线是还能接第二下
  · **蓄力**（12-27 用户要的）：拔刀斩、邪光斩、崩山裂地斩、冰刃波动斩，点一下马上放、小小一下；按住蓄，蓄满人定住，松手才放、又大又远，节奏先快后慢。`core.js` 的 `CHG`（起手、蓄满几毫秒），蓄着叫 `s8c`、放出去叫 `s8x`，按没按着看 `g.held`（画面每帧给，假人不给就是点一下）。加一招：`CHG` 加一行，`acts.js` 写 `c`、`x` 两套动作（`SHAKE`），`view.js` 的 `CHC` 写颜色
    **什么时候放都由孩子松手说了算**（2027-01-01 主人：「我不喜欢满势时自动释放」）：一直按着多久都不自己放，蓄满能等、能转身。满势时按住 0.3 秒就满（`way.js` 的 `RUSH`，蓄到七成松手也算），头顶是金条、写「满势」，剑尖亮一颗星；松手放出去才算用掉，点一下、按一半松手、闪开、后跳、跳，满势都还在，剑再闪一下。普攻里按早了、手指没松，一收招就接着蓄（`core.js` 的 `HOLDB`）。
    改了跑 `test-dun-full.mjs`（约 2 秒，在 `check.sh` 里），逐格看 `node scripts/mini-test/dun-full.mjs s8,s6,s4,s5 hold,tap,half,off`（`FULL=1` 整屏）。
  · **剑客普攻是三刀**（12-27 用户要的：左一下、右一下、最后重击）：`acts.js` 的 `a1` → `a2` → `a4`，**上一刀停在哪，下一刀就从哪起手**，剑不许在两刀中间转一圈，每刀砍完停一小下；`a3` 只有双刀时有，双刀的时间在 `core.js` 的 `RMV`
  · **颜色压下来、装备要朴素**（12-27 用户：饱和度太高，装备看着都很好、太复杂太炫）：切完图跑 `python3 scripts/tone-dun.py`（约 20 秒，压过的不会再压）；背景、按钮、板子、装备都收颜色，技能特效不收，画面里最亮的只能是招式。装备格子全用同一个铁框，只靠一点颜色分品质，不许再有宝石花边；装备图标一件最多两种材料加一个点缀
  · **战斗背景用调淡的那一份**（12-30 主人从三种里选的「甲：只把颜色调淡」，不加亮边、不压暗、不重画）：游戏里取的是 `dun/soft_<图>.webp`（`view.js` 的 `SOFT`），由 `python3 scripts/soft-dun.py`（约 5 秒）从原图调出来，每处收多少写在 `RULE`；五条路面上的光斑、水纹是画死的，调不掉，由 Codex 重画（`PAINT`）。金色直接降鲜艳会发绿变土黄，脚本里已经往暖金色收。换了背景原图要重跑；背景的鲜艳度要比人和怪低一截
    最前面的近景（藤、树枝、旗、草）：每张图里 0 1 2 5 长在地上，只摆屏幕底下；3 4 挂在上面，只从屏幕顶上垂下来（`view.js` 的 `FRONT` / `TOP`，以前记反了，藤蔓立在地上）。`front2`、`w_front2`、`i_front2` 由 `python3 scripts/soft-front.py` 拼，原图里切直的五样是重画的
    枪手放「天空光炮」时背景暗四成（`view.js` 的 `sky`，瞄准到光柱收掉），人和怪不变；剑客、格斗家本来就会暗
  · **两条胳膊都要看得见**（用户：「像残疾人一样」）：换站姿时看远处那条有没有被身子挡住、有没有和剑身交叉（像断了一样）。**剑和小臂要差 60 度以上**，连成一条线就像插在手腕上；空着的手握拳，不张开手掌
  · **镇上只走不跑、收着武器；副本里是战斗姿势**（用户定）。剑客照《地下城与勇士》鬼剑士的架子（`acts.js` 的 `GRIP`）：剑举在**身前**、剑尖朝前上方，脚下颠着、重心前后换、剑尖慢半拍跟着晃（用户嫌过「蹲着马步、剑朝下、一动不动」），跑的时候才拖在身后；站着拖在身后用户嫌像拿不动；四种武器拿法有点差别）；**镇上剑客的剑拿在手里**（12-29 用户给了录屏：上身笔直、近手垂着几乎不摆、剑尖斜指前下方、一秒两步半多，写在 `LOOP.calm`，别再背回背后），主角身上不描白边：`rig.step` 传 `calm: 1` 就用 `LOOP.calm`。换武器手里要跟着变：`lookWp`；剑客不用整张画的姿势了，全用零件。强化发光五档在 `rig.js` 的 `GLOW`，光只在武器外面一圈，别蒙在武器上
  · **特效分四档**（12-27，用户嫌普攻和初始技能太华丽）：`view.js` 的 `hit` 看是哪个技能——普攻只溅几点火星、前两个技能小小一下、后面的技能才有光、剑舞和大招才炸开。普攻的刀光只用细的那一格（`thin`），子弹、枪口火光都要小。加新招先想清楚是哪一档
  · **普攻要素**（用户说了两次，照《地下城与勇士》）：一开始打的是普通黄铜子弹，有技能加上去才有特效。普攻的图是 `fx_brass`、`fx_swish|swirl|poke`（`ship-dun.py plain`），格斗家只有一点风，别往普攻上加光
  · **术士 12-27 换成了格斗家**（用户嫌打击感弱）：能选的写在 `cls.js` 的 `CLS_KEYS`，术士的招和图还留着，等用户点头再删。打击感弱是因为站得远、停顿短（0.025 秒）、怪不怎么退、光太软，以后加远程的招要避开。格斗家贴身打，武器套在拳头上（`rig.js` 的 `fst`）
  · 12-29：背包页素净样子（用户嫌杂乱）是 `ui.flat`（深灰底加一根细线、品质只是底下一条线、字不描边），局外每一页都用（2027-01-01 起金边的 `ui_btn_*`、`ui_panel_*` 不再画，别往回指；世界地图用 `dun/map2`，`scripts/soft-dunmap.py` 出）；点一件装备占满右边、操作竖着排在最右（照用户给的图）。格子小于 48 时图标占八成多，太刀、长枪才认得出；右上角写着 +N 时红点放左上角。有的手机横屏也露出电池那条，**右上角别放东西**，微信没有关掉它的办法
  · **弹出页的按钮一条规则**（12-30 主人定）：竖着一列贴最右、从微信按钮下面开始，每个高 44、隔 6；要做的事排最上面、只有一个金色；「关闭」永远最后，点了就收起来写「关闭」、退回上一张写「返回」；不放浮着的叉，作用一样的按钮只留一个。中间问一句话的小框不算。加新的弹出页照这条来
  · **11 页铺子** `shops.js`（12-30 主人看过设计图定的：铁匠铺、珠宝店、工坊、附魔塔、杂货铺、藏宝馆、任务、每天、技能、世界地图、换人）：左边站着人，中间一列格子，点开一样右边出说明，按钮照上面那条规则。能不能做、要多少、结果怎样都问 `meta.js`，这里只管画。十二个位置的格子只有一份 `pages.js` 的 `at12`，背包和铺子共用。「都卖掉」不用金色，免得孩子点错。
    强化、锻造、打造、升阶按下那一刻就算好、存好（`perform`），再演炉子动画（`forge-show.js`，烧红和锤出形状在 `forge-heat.js`；12-30 主人看过样片点头）：平时是说明板里一小条，按下就长大铺满，揭晓后收回去。时间表在 `TL`，连着按从第二次用短的。
    **揭晓以前成和没成必须是同一段画面**，铺子也照老数字画（`shops.m0`）；点一下只是直接到结果；图用到才下、离开 3 秒就放掉，没下好就按了便不演、直接写结果。升阶只涨装备等级、品质不变，光用它自己品质的颜色。敲满了原地留一颗灰按钮，别让「关闭」跳上来。
    图 `python3 -W ignore scripts/ship-forge.py [scene|icon]`：炉子那套 `fg_*`，装备大图标 `fi_<表>_<格>`（一件一张，加了新图标要重跑 `icon`）；声音 `fg*.mp3` 在 `dun-sfx.py`。
    自测 `node scripts/mini-test/bg-dunforge.mjs [pix|same|quit]`（约 20 秒：揭晓前逐像素一样、有没有动画结果都一样、演到一半退出不多扣）；看画面 `dun-forge.mjs p9,p8x,c5,l5,quick`（`SIZE`、`CLS`、`VID=1` 出录像，`CPU=4` 量一帧多久）。
    **连点保护**（12-30，`ui.js` 开头）：换页、弹出以后 0.35 秒内，离上一下很近、手指底下已经换了按钮的那一下不算；自己冒出来的弹窗要叫 `ui.pop()`。连点两下一般隔 0.1～0.3 秒，看清再点至少 0.4 秒，所以别改大（会迟钝）。同一个按钮连着点、点别的地方都马上算。自测里点之前先 `ui.rest()`。
    小提示一律 `ui.toast`，写在左边的人身上（`ui.spot`），换页就收；换页差一两张图用 `st.fresh(…, { after: 500 })`，先停在原画面等，不闪加载页。镇上摇杆按在人身上也推得动（`town.js` 的 `grip`），切后台回来停在「歇一会儿」（`view.js` 的 `away`）。自测 `node scripts/mini-test/bg-duntap.mjs [cell|page]`（各约 10 秒，`SIZE=667x375` 换屏幕）；试玩面板跳级会给够金币、材料、技能点（`cheat` 第三个参数），正式版碰不到。
    自测 `node scripts/mini-test/bg-dunshop.mjs [look|tap1|tap2|buy]`（各约 20 秒：每一页每种情况量字有没有叠、出框、碰到微信按钮；每个能点的都点一遍；买卖强化扣得对不对；`SIZE=375x667` 换屏幕，`SHOT=1` 存图）；看画面 `dun-pages.mjs smith,smithplay,makerplay,liftplay,gem,maker,witch,shop,foe,quest,today,skill,map,cls`
  · **试玩面板**（27-1-2）：补满资源、武器直接到 +几、图鉴全解锁，图鉴里「拿来穿上」「穿上整套」，都走 `meta.js` 的 `dn:try` 一种记录，只有测试模式认。点亮不算「真的拿到过」（不动 `m.have` / `cardSeen` / `maxPlus`），所以不带出成就和属性，加新的试玩按钮也照这样。自测 `test-dun-try.mjs`（1 秒，在 `check.sh` 里）、`bg-duntap.mjs test`；孩子正式版的图鉴在 `bg-dunfirst.mjs` 查。
  · **换人页**（12-30）：点一个人他亮个相，人和武器从头到尾要留在自己那张卡里，不用普攻那段（长剑会伸到隔壁）：剑客是 `show`（把剑扛上肩），另两位是 `win`，各站偏多少写在 `shops.js` 的 `SHOW`。改了动作、大小、加了武器跑 `bg-duncard.mjs [sword|fist|gun]`（各约 30 秒，逐帧量像素）
  · **成就页** `ach-page.js`（12-30 主人看过设计图定的）：会长、公会屋子、头上的牌子留在左边四分之一，屋子往右暗下去接上素底；点一枚会长不动，右边分成 3 列勋章 + 说明，点称号先看说明再「戴上」。说明里的字用 `ui.read`：整行整行地露，不会切掉半行；小标题用 `ui.sec`，下面第一行放不下就一起藏，不单独落在底部；不是字的小图先问 `ui.fits`。自测 `node scripts/mini-test/bg-dunach.mjs`（约 20 秒，三个职业每枚勋章、每个称号都打开，也查别的弹出页的按钮；`SIZE=375x667` 换屏幕，`SHOT=1` 存图）
  · 零件缓存 `bake` 要比画出来大一半多，缩到正好再转着画会糊
  · **剑客的银光落刃 `s0`**（12-31，主人看过样片选的「飘但利落」，已定稿）：规则和时间表 `s0.js`（蓄 70、升到 370、停到 530、落地 700 毫秒），画面 `s0-view.js`，30 张整张画的姿势 `s0-art.js` + `s0_pose` 由 `python3 -W ignore scripts/ship-duns0.py [看 [武器]]` 切；剑单独套上去，换哪把就是哪把。带了这一招才下图，出招那一刻图没到就整招用 `acts.js` 的老小人（学会新招那一屏也用它，快慢要一样）。半空不挨打。自测 `node scripts/mini-test/bg-duns0.mjs`（约 10 秒），开发者工具里 `duns0.js`
  · 剑客四招 12-29 照用户的录屏重做：幻影剑舞已定稿，别动。崩山 12-31 又重做了（见下面那条）；岩浆都**别用放射的光针、细火柱、黑石坑**（用户：像彩花礼花，没有液体感）；拔刀圈要看得清颜色、由小推大，冰一根根慢慢往前长，都别太快
  · **镇子是海边小镇**（12-29 用户从 11 张里选的「A1 原样加重 + 远处城堡」；前一版藤叶、小灯、光斑满地，用户嫌眼花缭乱；压淡的那版也嫌太淡）：地面最素、铺子之间留空看得见海、不加串灯花草，房子颜色要扎实。图由 `python3 -W ignore scripts/dun-town.py` 从 `art-inbox/2026-12-29-townart/` 切成 `th_*`（约 6 秒），旧的 `t_*` 是线上版本在用，先别删。街长 3680，人前后错开站（`town.js` 的 `NPCS`，`y` 别超过 48，会被底下按钮挡住），城堡整条街只有一座
  · 三个职业通关都别把手举到天上：剑客甩剑扛肩，枪手转枪两圈接住，格斗家碰拳、打一拳、收回腰边。武器转圈时角度要一直往下减（-40、-130…-760），别折回 ±180，不然会倒着晃回来
  · 镇上的音乐 `python3 scripts/dun-tune.py`；镇上的人说话 `talk.js`（走过去一句、点开一句，不超过 16 个字），声音 `node scripts/gen-voice-dun.mjs --dry` 先看钱，用户点头再生成（50 句 12-29 已生成，要传服务器）
  · 还能借哪些招：`docs/design/2026-12-27-鬼剑士枪手技能对照.md`
  · 给用户检查的动图在 Wiki「雾海传说」：开着 8788 跑 `wiki-dun.mjs [sword|fist|gun|foe|boss]`（`ONLY=s1,s2` 只录几段）再 `wiki.mjs`；文字在 `wiki-dun-data.mjs`，改了特效要一起改
  · **剑客的怒气爆发 `nu`（40 级）**（12-29，用户看过样片点头）：规则和时间表 `nu.js`，姿势和画面 `nu-view.js`，图 `python3 -W ignore scripts/ship-nu.py` 切，带了这一招才下。起手到炸开不受伤，大王掀不起来只掉血；碎片要一直往上飘、慢慢散，别停在半空。格斗家以前也有一招叫「怒气爆发」（`s7`，现在是烈焰焚步），两招没关系
  · 双刀 `s7`（用户要照「血之狂暴」）：左手是红色气刃（`rig.js` 的 `redPic`，照手里那把变的），普攻换成 `acts.js` 的 `r1`～`r4`（`w2` 是远手那把朝哪），站和跑是 `LOOP.rage`（跑起来一把拖在身后、一把架在身前，别两把都甩在后面），红色的图是 `ship-dun.py red` 换色出的 `fx_rslash|rspin|raura`
  · **身上的增益只画在武器上**（2027-01-01，主人：「我不要外面有一群光圈火」）：`buff-view.js`。剑客双刀看刀（左手红刀长出来，刀上散开细血丝，最后 3 秒慢慢变弱、没了碎掉），枪手强化弹药看枪（枪身烧热、光往枪口走，弩是弓臂亮）。**身上别再罩火圈、描红边、冒光点**；看不清就把武器上的加粗，别往身上加。武器换了种类，粗细在 `SIZE`。钩子是 `rig.js` 的 `list.buff`，画武器那一下才叫。`fx_raura`、`fx_rage` 游戏里不再用，线上旧版还在用，先别删。
  · **血条、技能页、加载**（12-29 用户要的）：大王的血拆成很多条写 `×99`（`layN`，只是显示，血量没动）；血条长什么样看下面「血条是血管」。技能页按等级一段段排（`pages.js` 的 `STEP`），不分主动、被动。
    加载页有自己的样子（`loading.js` 的 `LOOK` / `TIPS`，图 `load.webp` 从海报裁的），**别放一个头上下浮**；整条街的图（`town.js` 的 `townImgs`）到齐才进镇子，`patient` = 图一直在到就一直等、8 秒没动静才放行，没齐时进度条不许假装走完。进了镇子再悄悄下后面的（`view.js` 的 `ahead`），进下一间缺图会盖上等
  · **血条是血管**（2027-01-01 主人选的）：两头圆的玻璃管、细银边，血在里面流，主角、气槽、烈焰焚步、大王都用 `public/js/blood.js`（`flow` 管血面走到哪、`draw` 管画；放主包，万象进化用同一份，颜色、几管都从外面传，别在里面写某个游戏的东西）。不许再用平行四边形，血上面不许盖东西：**护盾只是管子外圈一层淡淡的亮边**，没有就什么都不画。
    血量立刻扣，画面上的血匀着往下流，连着打不停顿，再多也在一秒左右追上；一管流完露出下一管的颜色，大王倒地前流完（`lastBlood`，流完上下黑边才进来）。大王五种颜色（`TONE` 的 `b0`～`b4`）亮度要差不多，不然大招一下掉十几管会闪。
    纹路画好存着循环贴，别每帧现画；旧手机、一直跑不动、「武器光效」选了简单的就不流动（`lite`）。自测 `node scripts/test-dun-blood.mjs`（不到 1 秒，在 `check.sh` 里）；看画面、量一帧多久 `node scripts/mini-test/dun-blood.mjs look,swap,ult,dead,ms,slow`。
  · **第一次进来**（2027-01-01，TAI-110）：选人 → 四步图（走、打、闪、出发，一屏一张大图）→ 镇上箭头指着船长，走到就收。都在 `first.js`；选人页是 `shops.js` 的 `P.cls` 带 `S.first`。
    看完只记一个 `how_dun`（`store.markGuide`），走到哪一步存在这台机器上（`gate.js` 的 `first`），都不进存档；有过别的 `dn:*` 记录的老存档不弹。网址 `?nosync&dun=1` 默认不弹，加 `first=1` 才弹；指定了职业的（自测里的 `{ cls }`）也不弹。
    手机上左图右字，平板的卡片方，图在上、字在下（`tall`）；选人页平板上按钮单独占一排，三张卡片在它下面左右居中（`P.cls` 的 `pad`，短边 600 以上），手机是定稿别动；站到船长一步多就算走到（`reach`）。
    字、读音、图在哪儿都在主包 `dun-how.js`，设置里的「雾海传说怎么玩」（`learn/howto.js` 的 `dun`）用同一份；改了话要给读音换名字，再跑 `gen-voice-dun.mjs how captain`。读音关了声音不播、翻页就停（`platform.js` 的 `stopVoice`，两边各有一份）。
    图 `python3 -W ignore scripts/ship-dunhow.py`：画好的场景 + 从游戏里抓的真按钮 + 手指；**换了按钮的样子要重抓重出**，手指尖只碰按钮的边，不盖图案，按钮不压人和怪。自测 `dun-first.mjs [new|say|quit|old|set|real]`（一段一段跑，`SIZE` 换屏幕）、假小程序里 `bg-dunhow.mjs [sword|fist|gun]`（正式版空存档从头走是 `bg-dunfirst.mjs`）。
  · **学会新招要提醒**（12-30 主人定的）：`skill-tip.js`，只在镇上和局外的页面弹，结算页不弹，等点了「回镇上」「再来一趟」才弹；**有空位就直接放进去，只说一声「已经放好了」；满了才问**（12-30 主人看过演示定的），换掉哪一招让孩子自己挑，不自动替换。空位不够先放满，剩下的再问；以前没换上的、点过「先不换」的，空出位置也不塞进去。放好了要说的、满了要问的、「新」字在 `meta.js` 的 `sk.got` / `sk.ask` / `sk.fresh`。
    **被动到级能学了也弹一声**（12-30 主人定的，三个职业都一样）：排在主动招后面，一次几个合成一个弹窗（`sk.more`），不自动花点；没有技能点就写「等有技能点再学」，不放「去技能页」。以前就能学的不补弹，只在旧存档那一次总提醒里带一句。
    新版记的事件带 `ns`（`gate.js` 的 `NS`）：1 是放好的招会说一声，2 是被动能学了也说；没带的是以前的记录，不补说、不一招招补问，**别去掉这个区别**，不然老存档一打开会弹一大串。规则自测在 `test-dun.mjs`，真的点一遍 `bg-dunskill.mjs`（约 15 秒），看画面 `dun-pages.mjs tipfree,tipmix,tipfull,tippick,tipdone,tiptwo,tippas,tippas2,tippas5,tippas0,tippasgo,tipold,skillnew`（`CLS=gun` 换职业）
  · **镇上圆按钮、学会新招、觉醒、副本里的键换成素面板**（12-30 主人看过设计图定的）：公用画法 `plain.js`（右边竖着的按钮 `ops`、身后的光 `fan` / `glow`、小牌 `tag`），圆按钮六个图标 `town_ic`。
    副本里的键、药水、摇杆、暂停键、「歇一会儿」长什么样都在 `hud.js`，**位置、大小、点哪儿、冷却、蓄力圈还在 `view.js`，改样子别动那边**。每个键画好存成一张小图，一帧只贴一次；图没到先画空圆。黑白两圈细边是为了雪地、黑夜里都看得清，别去掉。
    「现在回去，捡到的都带走」只有打完一间才是真的（和 `gate.js` 记不记一致），第一间没打完、试炼里各说各的话。
    学会新招左边的人摆这一招：`skill-tip.js` 的 `reach` 先照真的节奏把六轮动作走一遍，量好上下左右各伸多远，人站哪儿、画多大照它定：剑往后收不出屏幕，往前刺不压字。加了新招、新武器跑 `node scripts/mini-test/bg-dunpose.mjs`（约 15 秒，`ALL=1` 每把武器、四种屏幕，约 11 分钟，后台跑）。左上角的等级圆牌要最后画，不然第三根条（双刀、强化弹药、烈焰焚步）会盖住数字。
    自测 `node scripts/mini-test/bg-dunhud.mjs [hand|rest|town]`（约 15 秒）；改了按键跑 `OLD=旧代码/miniprogram … bg-dunhud.mjs hand`，同一串手指新旧两版每一帧要完全一样。
  · **伤害数字**（12-30 重做，`nums.js`）：一只怪头顶只有一个数，连着打往上加；画之前先排好，不压别的数、主角、连击数、按钮、血条和屏幕边。**数字和按钮一样画在不放大的那一层**，位置先换算成屏幕上的；`hud` 里新加一样看得见的东西要叫一声 `keepOut`。自测 `test-dun-nums.mjs`（在 `check.sh` 里）、`mini-test/bg-dunnums.mjs`（四种屏幕）。别再一下蹦一个。夸奖的字在连击数上面（`combo.say`）
  · **怪要一直看得见**（12-30）：高的岩浆、冰柱、大半的火和冰壳画在怪身后，身前只留矮的、薄的；大爆炸、光柱打中时不再叠一朵爆光。**打中时不许整个变白**：`one0` 里只把自己的颜色提亮、加薄薄一层白，大王比小怪更轻。影子试炼里影子放的招由 `view.js` 的 `vio` 染成紫的（`shadow.js` 的事件带 `vi`）
  · **冰火山脉、熔心巨人的岩浆要亮黄的芯、橙色的身、黑色的壳**，溅出来的是带火的石块；一片鲜红像血，别往红里调。只有剑客的崩山是鲜红的（12-31 主人选的），它有白热的芯和黑壳，别拿去给别的招用。
  · 12-30 精修的图：`python3 -W ignore scripts/polish-dun.py [名字…]` 从 `art-inbox/2026-12-30-polish/` 切（按一块一块归格，不按直线切，所以没有直边）
  · **藏宝馆按种类记打倒几只**（12-30 修：以前只记总数，20 种小怪永远不亮）：一趟的 `foes`（`core.js` 的 `result`）→ `meta.js` 的 `addFoes`，名单是 `data.js` 的 `FOE_IDS`。没带 `foes` 的老记录由 `old-foes.js` 照种子把打完的房间数回来，只补一定打倒过的；**那是抄下来的老排法，改 `layRooms` 时别跟着改**。
    加了新怪、新大王、新装备、新成就，跑 `node scripts/test-dun-foes.mjs`（约 6 秒，在 `check.sh` 里分三段）：真的打一遍 15 处，再从记录推，遇不到的、记不上的都会报
  · **打完几间只有一个数**（12-30 修）：`core.js` 的 `result().rooms`（走出去的 + 清完了还没走的），找到暗门的那间照样算，暗室自己不算，一处最多 5 间；别处别再自己加。以前找到暗门的记录少写一间，`old-foes.js` 是照那个老规矩数的，别改。自测 `test-dun-foes.mjs 间数`
  · **存档每按一下就整份重放**，所以推存档的代码（`meta.js`、`old-foes.js`）要省：`test-dun.mjs 升级1` 会打印毫秒数，和一段固定计算比，超过 1.5 倍就报（现在 0.7 倍上下，机器忙时到 1 倍）；报了去查慢在哪，别改大。强化、升技能、领奖这几种记录做完只看几枚成就（`meta.js` 的 `AFTER`），加新成就想一下归不归它管，漏了 `test-dun.mjs 规矩` 会报。老记录的怪一条只数一次、记住结果
  · **结算「胜利舞台」**（12-30 主人选的乙）：`result.js`（版面、点开一件）、`win.js` + `win-data.js`（六套动作，已经定稿，别动；`win-data.js` 自动生成）、`stage.js`（台子、旗、门外、六档评分的光）。五个地方各有打赢、没打赢两个样子，按副本名字的头一个字母选。人是 `python3 scripts/ship-dunwin.py` 切的，台子是 `python3 -W ignore scripts/ship-dunstage.py [地方:哪样]`。
    大王那一间就悄悄下图，打倒大王以后一格一格先画过一遍（`view.js` 的 `resStep` → `res.ahead` / `warm`），所以打开时不顿；图没到先用平时的小人和大王的画顶着，按钮一开始就能点；离开时 `res.leave()` 把大图放掉。慢手机自动换成省力的画法（`WN.lite`）。手里拿的是身上那把，枪背在背上的位置在 `BACK`，旋棍撑地、插地的剑按武器长短自己算。怪物卡要全部写出来；「+几」是位置的，这里不写
    看画面 `node scripts/mini-test/dun-result.mjs [place|grade|loot|open|sword|gun|fist]`（先开 8788；`ONE="cls=gun wp=w_great dun=w2 gr=SS loot=8 card=3"` 自己配，`MS=1` 量快慢）
  · **大王一个一个重做**（12-30，主人看过样片点头；先做了蘑菇爷爷）：动作是整张画的姿势，按时间表换，每个大王有一样只属于它的玩法。加一个大王 = 四个新文件 + `boss-kits.js` 名单一行，公用的 `boss-pose.js`、`boss-view.js` 不改；要哪些图、怎么接、怎么测写在 `docs/功能/大王接入.md`。
    图走到大王前面一间才下，离开就放掉（`BV.drop` + `rig.js` 的 `unbake`，以前缩好的图从来不放，连打几处会越积越多）；旧手机用小一号的（`platform.js` 的 `lowMem`，两边各写各的）。没重做的大王照旧用 `buildBig`。玩法里要孩子跑去哪儿的，**孩子正放着走不开的招（狙击、抱摔、大招）时要等他放完**，不然枪手开着镜子就来不及（`boss-mush.js` 的 `busy`）。自测 `bg-dunboss.mjs`，真的开发者工具里看 `dunboss.js`。旧图 `f_mush.webp`、`key_f_mush.webp` 游戏里不再下，手机上的旧版还在用，下一次发布以后再删
    罐子精（引它撞石头）、树心守卫（打掉花苞）12-30 照样片接入：规则 `boss-jar.js` / `boss-tree.js`，两个共用的道具画法 `boss-prop.js`。花苞是 `g.foes` 里带 `thing: 1` 的东西，挨打走它自己的 `take`；大王 `f.soft` 是多疼、`f.hard` 是少疼。**自己记在怪身上的数，名字先搜一遍 `gun*.js`、`core.js`**：记时间的 `pt` 和喷冰枪的重名，孩子一喷花苞就全收走了。
    要孩子跑过去的，时间按路有多远留（`boss-jar.js` 的 `walk`），不能写死；端着狙击枪的最多等 9 秒。自测 `bg-dunboss2.mjs [f2|f3]`；`f.nextK = 'roll' | 'plant'` 可以马上来一次玩法。
    铁钳船长、灯笼鱼婆婆、潮汐之王（12-31，鲸背码头）：`boss-crab.js` / `boss-fish.js` / `boss-sea.js`，三个共用的小画法 `boss-pier.js`。规矩自测 `test-dun-pier.mjs [w1|w2|w3]`，假小程序里 `bg-dunpier.mjs [w1|w2|w3]`。露破绽几秒是各自文件里的 `weak: [普通, 勇士, 王者]`；`WEAK=0.667 boss-stat.mjs` 能试别的长短。水柱、海浪只在潮汐之王这里染成青绿，公用的图别改。船长头顶三个圆点快碰到摇杆时自己往上让（`boss-crab-view.js` 的 `clear`），平时位置不变。
    大雾之城三个（锁门将军绕背打金把手、丧钟修女一二三木头人、大雾之王点灯）12-31 接入：公用的 `boss-mist.js`，各自 `boss-gate|bell|fog.js`。给孩子看的字写「金把手」，不写别的叫法。王者关门必须从正面也打得松，不然枪手打不完（`GR.loose`）。大雾之王推雾球：孩子已经在开枪、子弹还没出去时，雾球先顶在枪口前等这一下，不撞人（手炮举枪要四分之一秒多，`boss-fog.js` 的 `tch`）；镜头要把它、雾球、人都留在按键左边（`boss-fog-view.js` 的 `ballR`）。自测 `test-dun-city.mjs`、`bg-duncity.mjs`。
    两样平常招之间歇多久是 `rest`（普通 1 倍，勇士和王者 0.3 倍，12-30 定的，再短也不会更难）；预告的时间不许缩短。量难度 `DIFF=2 EASY=0.5 boss-stat.mjs 16 f2,f3`，`REST=0.6` 可以试别的倍数。镜头拉远时背景两头不许露黑边（`view.js` 的 `outX`），**整屏的雾、变暗、闪光一律照 `full()` 铺**（01-01：写死「左右各多 80」的，镜头拉到 0.6 倍又靠到一头时露出一条直边），自测 `bg-dunedge.mjs [量|看]`，大王的 `zoom(b, VW)` 自己说这会儿要多远。
    **普通、勇士：破绽里打得再猛也不收短**（2027-01-02），打过生气线先记着，破绽走完、爬起来马上生气；**王者照旧一过线就收短**，难度不动，别顺手改掉；自测 `test-dun-weak.mjs`（约 5 秒，在 `check.sh` 里，十五个大王都查）。
    断翅石像（碰亮羽毛）、停摆钟匠（跟在指针后面走）、雷云城主（把乌云推回去）12-31 接入：共用的规则 `boss-sky.js`，各自的在 `boss-wing|clock|king.js`。`f.nextK = 'fly' | 'dial' | 'cloud'` 马上来一次玩法，自测 `bg-dunsky.mjs [s1|s2|s3]`。石像在天上打不着，镜头这时不留它，先露近的那根亮羽毛、再尽量露远的（王者要碰两根，留着它另一根会压在按键底下）；自测「王者贴墙」专查这个，时钟和每局都固定了，别换成好过的局。大王身上的 `w` 是它有多宽，别拿来记时间。
    冰火山脉三个 12-31 接入：雪山大毛怪（躲到冰墙后面，`boss-yeti.js` 的 `YR`）、熔心巨人（踩住冒烟的火口，`boss-lava.js` 的 `LR`）、冰火双角兽（看亮哪只角，站对边，`boss-twin.js` 的 `WR`）；露破绽几秒、吹几口、几个火口都写在那张表里。自测 `bg-dunboss3.mjs [i1|i2|i3] [看|死|会|字|网]`，写法通用，新大王在它的 `SPEC` 加一段。
  · **大王连战 + 十格雾级**（2027-01-02，TAI-140，主人定的方案；**先关着，孩子看不到**，只有试玩面板「大王连战」能进，总闸是 `rush.js` 的 `RUSH_ON`）：挑三个大王接着打，中间歇一歇三选一。规则 `rush.js`（难度只改 `HP10` / `DMG10`，第 1 格 = 王者「王的大厅」），歇一歇和四段血 `rush-view.js`，出发页 `rush-page.js`。
    血分四段，打空一段就停住，等大王使完自己那套独门玩法才放开；破绽里照样能打。**普通、勇士、王者一个数都不许动**：`test-dun-rush.mjs 旧三档` 和抄好的表比，`OLD=旧代码的 public/js` 新旧逐秒比。
    记录是 `dn:rush`（不是 `dn:end`，所以旧版看不懂也不会算成打通了王的大厅），每个大王最高打到第几格在 `m.rush`；不算通关、不动最好成绩。
    图打一个下一个，歇着的时候下，上一个大王的先放掉。量难度 `sim-rush.mjs 第几格,… mix [局数] base|mid|top [手慢 1]`（三种人在 `rush-man.mjs`），看画面、录像 `mini-test/dun-rush.mjs look|film`，真的点一遍 `bg-dunrush.mjs [职业] [宽x高]`（约 20 秒，也数图有没有越积越多）。
    三个职业挨打少疼多少单独写在 `CLSK`，要求同一级三个职业赢的差不出两成半；「大约能打到第几级」的 `TAB` 照手慢假人十局赢九局的最高一格定（刚满级 5、练了一阵 6、练到头 7），改了难度两样都要重量。三选一三样要差不多值（`PICK=0|1|2` 各打几百局比，伤害只多一成等于白挑）。
    血停住时该做什么一个大王一句，写在 `DO`，加了大王要配一句（不超过 16 个字）。掉东西前两个大王照精英、最后一个照大王：每分钟拿的不许超过王者「王的大厅」的 1.1 倍，`sim-rush-pay.mjs` 量。看十五个的提示 `dun-rush.mjs seals`，连打三局量内存 `mem`，录手慢没打赢的 `SLOW=1 LOSE=1 … film`。
  · **宠物**（12-31，先只有小狐狸；以后是小鸮、卷轴小蝠、水獭，点心和长大是第二步）：规则 `pet.js`（只算数），动作 `pet-rig.js`，跟着走、闻暗门、躲开怪和按钮 `pet-brain.js`，领养那段 `pet-adopt.js`，宠物页 `pet-page.js`。
    记录是 `dn:pet` 事件，三个职业共用，**不写 `c`**；点心的写法已经留好（`op: 'feed'`，同一个 `ref` 只算一次）。一只最多加 2%，没宠物的孩子不许吃亏。
    称号牌给它让位：`pet-brain.js` 的 `box()` 报它（连跳起来、爱心）占哪一块，`wear.js` 碰到就把牌子收起来；放大招时它跑远并淡出。镇上的人脸朝哪边画的写在 `town.js` 的 `LOOK`（一人两张图），加了人要写，不然会背对主角。
    镇上它和人叠着时，**点到的是人**（`town.js` 里 `pet.tap` 要在画人以前登记），不然它挡在身前，铺子就点不开；自测 `bg-dunpet.mjs tap [宽x高]`（约 30 秒，十一个人各点二十来下）。
    它**只看画面、不碰规则**：不打怪、不动随机数，画在怪、主角、掉落后面，大王出场、放大招躲到主角身后。毛色保持灰棕，别调橙。
    **第二步「点心和长大」**（2027-01-02，TAI-124，方案 `docs/design/2027-01-02-宠物点心和长大.md`）：总开关 `pet.js` 的 `PET2.on`，3.3.0 起开着；要收起来改回 `false`，存档不丢。规则全在 `pet.js`（爪印 30 / 90 长两次，点心每段封顶，属性永远 +2%），页面 `pet-feed.js`，花阳光走 `shopBuy`（同一条记录就是喂掉，`shopGot('dn:pet')` 给 `petOf`，别喂给 `metaOf`）。
    三个年龄一条、三条、九条尾巴，身高是主角的 28%、37%、48%（`pet-brain.js` 的 `LOOKS` / `SIZE`），身材和尾巴怎么摆在 `pet-rig.js` 的 `FORM`；打怪时尾巴压低、不高过耳朵，狐狸不盖怪、红圈和掉的东西。老孩子也从小时候养起。图 `python3 -W ignore scripts/ship-dunpet2.py [three|nine|sheets]`（约 3 秒，位置写进 `pet-parts2.js`，别手改；`pet_fox.webp` 已经传上服务器，别盖）。改了数字，Wiki 的 `dun.md`「小狐狸」一节一起改。暗门提前说只看房间单子，不碰规则。自测 `test-dun-petgrow.mjs [--old 旧代码文件夹]`（约 3 秒，在 `check.sh` 里）、`node scripts/mini-test/dun-petgrow.mjs page|town|dun [宽x高]`（真点一遍加截图，各约 30 秒）。
    图 `python3 -W ignore scripts/ship-dunpet.py [fox|npc|basket|icon]`；自测 `test-dun-pet.mjs`（在 `check.sh` 里）、`mini-test/bg-dunpet.mjs [town|tap|sword|fist|gun]`；看画面 `mini-test/dun-pet.mjs adopt|town|page|dun|boss|result|lose`（先开 8826，`CLS`、`SIZE`、`VID=1` 出录像）；改了属性跑 `sim-pet.mjs` 比带和不带。
  · **地上上下多宽、人画多大只有一处：`deep.js`**（27-1-2 主人在试玩屋选的「丙」，TAI-116）：`YM` 是地面最外那条（149，以前 98），`MAN` 是人那层缩多少（0.92），背景照原来的大小。写新招、新大王：夹位置写 `YM - 几`，正中、比例写 `老数 * HY`，主角打得到的上下范围写 `abs(f.y - h.y) / HY < 几`；**怪打人的、地上的圈不乘**，画多大就是多大。一排排过来的浪、栅栏用 `waveY` / `TEETH`，不许写死四条。
    画面分两层：`bgOn` 里画的照背景大小，别的都在人那层；弹框、出场、镜头要拉多远这种不跟着缩的，脚在屏幕多高用 `footY`，别用 `sy`（27-1-2 三个冰火大王用错了，平板上头顶到血条）；血条在第一排还是第二排由 `zoom(b, VW, top)` 的 `top` 告诉大王，别拿屏幕宽窄猜。镇上没缩，副本里主角正好和镇上一样大（以前进副本会大一成）。
    十条路的路面往上长了一截，叫 `soft_<名>_road2`，左右直接能接，由 `python3 scripts/ship-dunroad.py [看] [名字…]` 从 `art-inbox/2027-01-02-路/` 出；老的 `_road` 线上旧版在用，也拿来对颜色，别删。
    改了 `deep.js` 或者打击范围跑三样：`sim-dun-aim.mjs 旧代码的 public/js`（1 秒，十二种武器打中几成，不许比以前低）、`sim-dun-lane.mjs`（10 秒，大王的招有没有漏一条永远安全的道）、`sim-dun-vs.mjs 旧代码 [职业] [难度] [几局]`（新旧强弱并排）。大王玩法要跑过去的，用 `LAG=0.8 SLOW=1 BOT=know boss-stat.mjs` 看反应慢的孩子来不来得及。**孩子要站过去才算数的范围也要放宽**（蘑菇爷爷的蓝蘑菇忘了放，王者几乎引不到、变难一大截），放多少照王者赢的次数定。王者比强弱要把假人调弱（`EASY=2.4`，格斗家 3.4），不然场场赢，看不出差别。手机试玩 `bash feel/depth-room.sh`（复制一份固定的再开，能直接挑十条路、十五个大王），查一遍跑 `feel/depth-room-check.mjs`。
  · 手感数字在 `core.js` 开头（顿帧 `HOLD`、招 `MV`、冷却 `CD`、怪 `FOE`）；震动三档在 `snd.js`
  · **强化到 +20、武器的光、附魔的花纹**（12-31，主人看过样片点头，样子别改）：数字在 `plus.js`（+1～+10 一个都不许动），规则在 `meta.js` 的 `OPS.plus`；平均约 60 天，改了 +11 以后的数跑 `node scripts/sim-dun-plus.mjs`（1 秒，真的敲两万遍）。记录带 `pv: 1` 是新版敲的；旧版的手机把 +11 以上当 +10 看，回到新版级和攒的把握都在，**别去掉 `pv`**。
    光只认手里那把的图，外形、边、朝向全从透明度现算，新武器放进来不用改：画法 `glow.js`（`GL`），每一档、每张卡、龙的位置在 `glow-map.js`，图 `python3 -W ignore scripts/ship-dunglow.py [名字…]`。画人之前叫 `GL.scene({ id, dt, … })`，一个画面一个 id；画武器走 `rig.js` 的 `drawList` 就自动有光；只画武器用 `ui.blade`。副本里有怪、怪抬手、脚边有红圈时自己变暗（`GL.fight`）。「武器光效」完整 / 简单在大设置里，存 `dun_glow`，没选过的旧手机用简单的。
    **脸要一直露出来**（01-01）：`wk-view.js` 的 `face` 最后把头那一块照原样再盖一次，+20 的光龙碰到头就从头后面过，架在肩上的巨剑、大锤也在头后面；扛着锤子跑时，从肩膀到手的锤柄要在身体前面（`shaft`），不然锤头和手像断开；枪还在脸前面，那一截跟着一起盖。龙本身别动。
    加一张卡的样子：`ship-dunglow.py` 和 `glow-map.js` 的 `CARD` 各一行。卡的本事发动时 `core.js` 叫 `lit(本事)`，花纹亮一下；新写卡的本事要接上。
    铁匠铺成了 +13 / 15 / 18 / 20 多演一段（`forge-grand.js`），只在揭晓以后画。自测 `test-dun-plus.mjs`（1 秒，在 `check.sh` 里）、`mini-test/bg-dunglow.mjs [sword|fist|gun|smith]`（约 2 分钟）；看画面 `PLUS=20 CARD=i_yeti dun-frames.mjs`、`dun-forge.mjs p13,p20`、`dun-pages.mjs witch_i_yeti,smith20`。
  · 满级 60（12-29，方案 TAI-58 第一步）：经验在 `meta.js` 的 `needOf`（53 级以后慢下来，快慢只改 `SLOW_AT`、`SLOW_BY` 两个数），打几趟升到几级用 `TO=60 Q=1 sim-dun-life.mjs 2` 量。三个职业几级学哪招各排各的，写在 `data.js` 的 `LEARN`（只写和 `SKILLS` 的 `at` 不一样的，这个职业没有的招写 `NEVER`）；「某技能 +1」从 `meta.js` 的 `AF_SK` 里抽，**加新招别动它**，旧装备的词条会全变。以前的记录按当时的等级算升阶、打造（`m.old`），别删
  · **套装光环、背后虚影、背包流光**（12-31 主人看过样片定稿）：规矩和每套长什么样在 `aura-rule.js`（`LOOK` 一套一行，只算数），画面在 `aura.js`。2 件格子转光、3 件脚下光环、5 件背后虚影；光环画在地上红圈下面，虚影画在人和称号牌后面，武器外面那圈归强化光。
    **浓淡别再改**（主人先嫌太抢眼、又嫌太淡，第三次才点头）：走着看得到（光环 0.46、虚影 0.62），停下来慢慢变实（0.72、1.4，1 以上是盖两遍，不发白），打怪、打大王一直看得到、淡一档（`WAR`），怪抬手、红圈到脚边再让一让（`LOW`），大招、瞄准镜全收；只有集齐那一下、打赢大王完整亮一次约 1 秒。偏红的四套（`LOOK` 里写了 `edge`）带细细一圈浅色边，别让孩子当成危险圈。
    五个虚影**各有各的动法**，都是零件每一帧现摆：叶子翅膀一片跟一片扇、云翼不扇而是往后流和翻滚、鲸一道波从头传到尾、双狼一前一后追着跑、弑王是身后站着一个国王；加新的也要有自己的动法。转身时两边一淡一浓换过去，不许整个消失。**五个都只跟着人走，不看称号**（01-01：以前弑王是坐在牌子上的王冠，一跳一跳、乱挪，主人退回）；翅膀、鲸、狼低一点，不压字、不挡脸。颜色和背景接近时只靠一圈细深边，不加外发光。只有光环的十套，一明一暗各有快慢（`br`）。
    **弑王的国王**（01-01 主人选定，样子别改；`aura-king.js`）：十一张画好的姿势，呼吸、转身（中间经过正面）、跟着出招挥剑，放大招先举剑约 1 秒再收。位置只看脚，脸和王冠一直在称号牌上面。背包、打赢页里小一点、高一点；打赢页左上角名字长，国王往右让开，标题一个字都不能碰到，这一页的牌子也小一档（`wear.js`）。图 `python3 -W ignore scripts/ship-dunking.py`。
    画法要省（老手机可能不用显卡画，花多少时间就看搬多少像素）：姿势先缩好存着，空白的地方不搬（`king-art.js` 的 `B`，图换了会自动重量，只重量写 `ship-dunking.py wide`），别再每帧缩大图；`test-dun-aura.mjs` 会数每帧搬几万像素。量毫秒时别每帧 `getImageData`，浏览器会悄悄改成不用显卡，数字大好几倍。
    **带着小狐狸时背后的虚影往上让**（`aura.js` 的 `pK`）：它坐在身后，正好占着腿那么高。国王不用让；翅膀、鲸抬高一点、小一点，两只狼排成一条从它头顶跑过去；光环和虚影都画在它后面。再加新虚影、新宠物，要三样一起看：`dun-aura.mjs stroll:i_a5:fist:名字:title=k_15,pet=1`。
    **两套都够时孩子自己选**（主人定）：记成 `dn:halo`（`m.halo`），没选过露更厉害的（`shown`）；只有一套够时按钮整条不出现。只下露着的那一套，12 秒没用放掉；旧手机、一直不到 28 帧时自动换简单版。
    图：光环 `python3 -W ignore scripts/ship-dunaura.py [套装…]`，虚影零件 `ship-dunaura-parts.py [套装…]`（切割线写在脚本里，位置写进 `aura-art.js`，别手改）。
    自测 `test-dun-aura.mjs`（在 `check.sh` 里）、`bg-dunaura.mjs [look|town|fight] [sword|fist|gun]`（查的就是上面这些浓淡；本机要带参数一段一段跑，`SIZE` 换屏幕，`SHOT=1` 存图）、`bg-dunking.mjs <pos|yield|res> [职业] [哪几套]`（站得稳不稳、让不让开、打赢页碰没碰标题，每条不到 1 分钟）；录像 `dun-aura.mjs`。
  · **装备图鉴**（12-29，方案 `docs/design/2026-12-29-雾海传说装备图鉴方案.md`）：有名字的 80 件在 `m.book`，不占背包、不能分解；强化、锻造、宝石、怪物卡**跟着位置走**（`m.slot`），件上的那几个数只是抄的一份，别去改。每个职业有一条 `dn:book` 记录，它前面的照老规矩重放、后面的照新的，所以**老规矩的代码（传承也算）不能删**。页面 `book.js`，局里只能看
    事件里的 `c` 是哪个职业，别的意思别再用 `c`（宝石颜色、任务号以前也写 `c`，记录就没人认了，现在写 `x`）。打完一间先在手机上存一份（`gate.js` 的 `keep`），半路走了、直接关掉，下次打开补记
    自测 `test-dun-book.mjs [sword|fist|gun]`（全部约 9 秒，24 份编的老存档，`check.sh` 里一个职业一段）、`node scripts/mini-test/bg-dunbook.mjs`（约 25 秒，按画面上看得见的字真的点一遍，`SIZE=375x667` 换屏幕）
  · **装备图标和手里的武器**（12-30 整套换新，主人看过点头）：衣服首饰图标 `dun/ig_*`（一张 6 列、一格 148，格子顺序在 `items.js` 的 `plainIc`），由 `python3 scripts/ship-dungear.py` 出；武器 12-31 又换了：图标 `iw_*`、铁匠铺大图 `fw_*`、手里的 `wd_*`，由 `ship-dunweapon.py` 出，只下手里那把。旧的 `ic_base`、`ic_f|s|w|i|z`、`wp_base`、`wp_katana`… 游戏里不再用（线上旧版本、`gun-new-art.py` 还在用，先别删），别再往回指。
    有装备格子的新页面要写进 `pages.js` 的 `GEARP`，图到齐了才露出来，换装备那一下图标和手里的才会一起变。格子里的记号各占一角（`ui.slot`）：左上「穿着 / 更好」、右上「+N / 新」、右下锁，图标自己让开，别往左下放（会盖住握把）
  · **十二种武器**（12-31，主人看过图和录像点头；方案 `docs/design/2026-12-31-雾海传说武器重做.md`）：每个职业四种，普攻各打各的。规则 `wk.js`（`KIND`，一种一行），画面 `wk-view.js`（时间对着 `wk.js` 的 `at`），图和手的位置 `wk-art.js` 由 `python3 scripts/ship-dunweapon.py` 出，别手改。
    `wk_<种类>` 里只切还在用的格子和光，名单是 `ship-dunweapon.py` 的 `USE`；要多用一格先加进名单再切。枪手四种没有这张图；上一版的大图不进仓库，放在 `art-inbox/2027-01-01-枪手上一版/`，只有 `ship-dungun.py` 拿来挑炮火。画新的武器一格都不许长短不一，转身的格子要真看得到后背。上一版连人带剑的图（`ws_*`、`wn_*`、`sl_*`）01-01 已经拆掉，别再往回指。
    拳套、臂铠也是连人一起画的：`wu_<款>`，`scripts/ship-dunworn2.py`；`ship-dunworn.py` 只出放技能时套在小臂上的那块。手爪是手和护圈一起画的（01-01，以前护圈里是空的）：`scripts/weapon/手爪.py` 切成一张四格（近手、远手，手单独两格盖在强化光上面，手不发光；远手那只要和自己的小臂一样亮，别跟别的武器一起压暗，不然像戴了皮手套），再跑 `ship-dunweapon.py claw`；手腕折得太狠的姿势在那里的 `TURN` 改爪子朝向。戴着这些闪身、挨打、放技能都要试：`bg-dunwk.mjs [sword|fist|gun]`。
    **剑客四种剑的普攻重做**（01-01，主人选了太刀甲「利落」，巨剑、钝器、光剑照同一套规矩做；乙不用，草稿只在本机）：规则照旧在 `wk.js`、画面 `kat-view.js`、图和位置 `kat-art.js`（别手改），图 `dun/kt_*`，全套脚本在 `scripts/kat/`，原图 `art-inbox/2027-01-01-kat/out/`。
    代号：`a` 太刀、`g` 巨剑、`m` 钝器、`l` 光剑；后面加 `r` 是跑、加 `x` 是跳、挨打、打飞、闪身、后跳（太刀的就叫 `r`、`x`）。`kat-art.js` 里有哪种，游戏里就用哪种。
    做法：小骨架排动作（`moves.py`、`moves3.py`）→ 照底稿画六格一张 → 同一张再画一份空手的（`空_*`）→ `ship.py 装 正式 <代号…>` 把人切出来、脚踩回骨架的位置；**剑不画死在图里，手里拿哪把就套哪把**，光、花纹、龙才跟得上。
    套剑看 `wearall.sh 名 g:0,1 …`：手指要在剑柄前面、银甲胳膊盖在剑前面、脸露着；认错了手用 `zoomhand.py` 读、`sethand.py` 填。换表情用 `face.py`（只贴脸）；哪一格借别的格子写在 `ship.py` 的 `SWAP` / `BORROW`。
    **巨剑用长柄的图 `kh_*`**（`hilt.py` 从 `wd_*_great` 把握把加长，握处写在 `柄.json`，技能、站着、换人页都用它）：每一下两只拳头一前一后都要在柄上、柄头露出来，护手别贴着拳头。剑要换个方向写 `take.py` 的 `AIM`，拳头攥在柄尾的写 `TAIL`，后面那只认错了写 `REAR`；胳膊或肩甲该盖在剑前面却没盖住的，把轮廓写进 `ARM` / `SHO`。
    **站在地上时剑尖、锤角不许戳到脚底线下面**（装图时自动抬平，`test-dun-weapon.mjs` 会查，两只手离柄多远也查）。光剑的光刃要从拳头里接出去，只有被身子挡住的那截在后面。
    同一格从几版里挑用 `mix.py`（人有大有小就在第三个参数里缩齐，图和空手图写一样的）；空手图的单子 `sayempty.py` 出，画里留下的旧护手用 `dye.py` 染掉。
    换了图要用 `count.py` 数一遍拳头（程序认不准，只能人看）：每格最多两只。
    主人用手机试：`feel/sword.sh` 复制一份固定的再开 8867（改代码不影响他玩），查一遍跑 `feel/sword-check.mjs`。
    **站直了打**：普通每一下头顶不低于站立 92%、两脚不超过身高 45%，只有最后一下可以到 80% / 55%；改完跑 `height.py` 量每一格，`worn.py`、`strip.py` 看连起来顺不顺，`measure.mjs` 量快慢和伤害，`look.mjs` 真游戏里一步一步看（都不带参数看开头的说明）。
    脸要跟着动作变：蓄力咬牙、打中张嘴喊、收招喘气，别整套一张平静的脸。
    枪手的左轮不用整张画（01-01 主人：姿势不自然、打枪太软、两腿分太开还半蹲着）：人还是零件小人，姿势和后坐在 `rev-pose.js`（枪 → 肘 → 肩 → 腰 → 头依次被顶），火、弹壳、烟、子弹、打中在 `rev-view.js`。**人基本站直：头不低于九成二；两脚等着打是身高的 28%，点射 34% 上下，快打那一轮和大子弹迈到四成多，打完收回来**，不许每枪换腿、不许半蹲，也不许腿一点不动；没有紫色的火。打飞到半空的怪，枪会抬起来打。改了跑 `node scripts/mini-test/rev-look.mjs stand,fire,big,walk,shoot`（1 秒，每格写着头多高、脚多宽，超了标红）。
    **每一枪都是「平、跳、压回」**：出火那一格枪是平的，火朝正前方，下一格枪才跳起来；火星朝怪的身后飞，伤害数字让开枪和火（`keep`）。
    手炮、步枪、弩 01-01 也换成零件小人，同一套做法：姿势 `big-pose.js`，火、炮弹、箭、弩弦 `big-view.js`，四把枪共用的弹壳、烟、火星 `gun-bits.js`，图 `python3 -W ignore scripts/ship-dungun.py`（约 2 秒）。三把要一眼分得开：手炮一炮一顿、人被推退半步，不许坐下；步枪抵肩、枪口往上飘再压回，推护木退壳；弩放完弦颤一颤，拉弦搭箭是动作的一部分，不许像停下来装弹。
    **枪手的技能也是人站直**（01-01 主人定）：一直站着打的那些，头不低于九成二、两脚不超过身高的 45%；重家伙的分量靠上身后仰、肩膀顶、脚下滑出灰，不靠蹲。翻滚反击起来开枪要站起来，浮空铲铲完马上站直；大招最后一下可以短暂低到八成、宽到 55%。
    人站直以后枪口变高，规则里的高度（`s.z`）一点不许跟着动，只改画面的 `lift` / `tilt`（`gun3-view.js` 的 `seat`）；喷火、喷冰、机枪的枪头往下压一点，矮个子的怪才不会从火底下漏过去。三连重射的火尾巴最多拖到枪口，不许盖住脸。改了跑 `node scripts/test-dun-gunair.mjs`（在 `check.sh` 里：打不打得到半空的怪要和以前一样），看样子 `node scripts/mini-test/skill-strip.mjs s6,fg 输出.jpg`。
    看样子 `node scripts/mini-test/gun-look.mjs rfl,can,xbo`（1 秒，`ACT=go,run`、`BIG=1`）；枪手每一招头多高、脚多宽列成表 `gun-skills.mjs`（2 秒）。打中停的那一下，枪和躺着的怪都要补回来（`wk.js` 的 `owe`、`core.js` 的 `lag`），不然手炮正好赶在怪刚爬起来时打空。
    **子弹要打在怪身上**（01-01）：枪口、火、子弹同一条线，落点就是打中光的位置（胸口）。都走 `gun-bits.js` 的 `mark` / `aim` / `line`：枪最多往下压 12 度，不够的让子弹最后一小段往下落；子弹飞到的那一刻就是规则掉血那一刻。没有怪时照样平着打。
    **罐子、桶、矿石、开着的宝箱，远处一枪就碎**（01-02，TAI-139）：碰到它和碰到怪一个规矩，打一只的停下、能穿的接着穿；只算正好挡在人和怪中间的（`wk.js` 的 `jars`），一只最多挡一枪。藏着暗门的那只看着也是罐子，一样打得碎。加新的枪手技能，炸开、扫过的地方要叫一声 `bust`。自测 `test-dun-jars.mjs`（约 2 秒，在 `check.sh` 里）。
    主人试枪的屋子 `node feel/guns-serve.mjs 端口 新代码 旧代码`（两个文件夹里各有 public、feel；只给看，不读写存档，正式游戏里没有入口），自测 `feel/guns-check.mjs`。
    **神话武器「破晓」十二把**（27-1-2，TAI-125，主人都看过，样子别再改）：编号 `m_katana|great|mace|ext`，三个职业共用，只在王者「王的大厅」掉（`items.js` 的 `MORE`：一把都没有 8%，有了以后 3%；骰子另外摇，原来掉的一件不变）。总开关 `MYTH_ON`；攻击照史诗（`as: 5`），外形代号是 `m`，取外形一律用 `lookReg`，别用 `reg`（那是地方）。
    图：`python3 -W ignore scripts/ship-dunmyth.py [看] [种类…]` 出手里的 `my_m_*`、图标 `im_*`、铁匠铺大图 `fm_*`、雷光 `lt_m`，位置在 `myth-art.js`；拳套、臂铠连人一起画的是 `ship-dunworn2.py` 的 `wu_m_*`、`wl_m_*`，站着输赢那两张 `ss_m_*` 是 `ship-dunstill.py`。自测 `test-dun-myth.mjs`（开着、关着都查）。
    位置表 `stand-art.js`、`kat-art.js` 用省地方的写法（一行数、和上一行差多少），文件末尾自己展开，脚本只读 `/*D*/` 中间那段；雾海的包到 1900KB 了，再加大表照这个写。
    主人定的：**技能多疼不看武器**（`core.js` 的 `SKW`）；换种类只靠打，工坊不加换的功能；新武器一律加在 `items.js` 表的最后面，插在中间老存档会错位。第四种叫 `ext`。职业特色接在 `g.wk.on`：每一下普攻打完叫一次，没打中 `n` 是 0。
    **站着露全身的页面一律走 `ui.hero`**（27-1-2，主人在选人页看到手套「还是贴在胳膊上的，没有穿进去」）：站姿、大小、称号牌照旧，**只把家伙穿好、握好**。试过换成战斗里整张的站姿，人变小、往前倾，主人说不如原来，别再换。
    拳套、臂铠一律用套着小臂的 `wl_*`（`ui.wp` 等两张图都到了才给，结算在 `win.js` 的 `sleeve`），**别拿 `wd_*` 那只空手套往手上贴**，它的筒口是敞着的。左轮垂着手握在手里，选人页的卡片小，平端着；别挂在腰上。
    结算两页的人手是空的，套不上去的不用它：臂铠没打赢、旋棍打赢用战斗里连手带家伙画好的 `ss_*`（`still.js` 的 `LOSE` / `WIN`，`python3 -W ignore scripts/ship-dunstill.py` 原样裁，战斗里的换了要重跑）；旋棍、手爪没打赢是零件小人半跪着撑起来（`still.js` 的 `crouch`）。
    自测 `node scripts/mini-test/bg-dunhands.mjs [sword|fist|gun]`：手套没穿进去、家伙离开了手会报。
    三个主角的零件是照新画的普攻重画的（`python3 -W ignore scripts/ship-dunhero.py [sword|gun|fist] [看]` → `hs_*`，代码里照旧写 `sword`，取文件走 `rig.js` 的 `fileOf`）；每种武器技能起手、收招站成什么样在 `acts.js` 的 `GRIP`、`acts2.js` 的 `STAND2`，**要和普攻站着那张对得上**，不然一放技能人会跳一下。
    整张画的招（霸皇踢这些）里拳套画小一点（`fist-pose.js` 的 `SMALL`），新姿势的手别画在脸前面，臂铠会把脸挡住。
    改了数字跑 `WK=great CLS=gun sim-dun.mjs`；规矩和旧存档 `test-dun-weapon.mjs`（在 `check.sh` 里，57 把旧武器一把把对）；换人页 `bg-duncard.mjs`（大武器缩多少在 `shops.js` 的 `FIT`）。
  · **三套打法**（12-31～01-01，主人在手机上试过点头）：规则 `way.js`，画面 `way-view.js`。剑客弹开和满势、格斗家接满招震开、枪手跳开打大子弹，都是自带的本领，不用学。
    **弹开大王那一下人要看得清**：大王砸地的金圈、灰、碎石由 `view.js` 的 `clearMe` 挪到人身后，弹开的爆光夹在大王和人中间（`way-view.js` 的 `mid`）。
  · **被动，一个职业八个**（27-1-2 主人定的表，TAI-113；以前的全部作废，点数退回）：名字、几级学、数字、说明都在 `pas.js` 这一张表，怎么起作用 `pas-rule.js`，画面 `pas-view.js`，武神和大炮 `pas-big.js`。
    **每一个都要一眼看得见、一句话说得清**：说明里不许出现要先懂别的才看得懂的词（满势、剑势、一口气、大子弹），写出来多少就是多少，不许另藏加成。
    自己放出来的伤害（影子、飞剑、导弹、武神、大炮、爆炸）带 `ps`，不许再引发别的被动；回血要有上限。武神、飞剑、大炮在人身后，不挡脸、不挡大王抬手；武神出来时弑王的国王先收掉。护盾平时只在血条右头加一小段蓝的，人身上不围光圈。
    万剑归宗是 **6 把**真的剑（太刀、巨剑、钝器、光剑的虚影，主人 01-02 定），别加回 8 把。**攒满了不自动放**（01-02，TAI-115）：不按就一直浮着、好处一直在，右边冒出「万剑」按钮，按了才飞出去、重新攒；没满时没有按钮，镇上没有。浮着的时候只有一半实（`pas-view.js` 的 `behind`），深色地面上也要先看到人和怪；攒满那一下亮不到 1 秒就淡回来，放出去才是实的。
    放出去的画面、大剑气在 `pas-swords.js`，和合成片、时间表是对着拍子的，别只改一处；大小、位置都乘 `HK`（人画多高 ÷ 132），人变大变小只改它。剑影永远站在怪的另一边、脸朝主角，贴墙时也只贴着怪的后沿，任何时候不站到主角身后。
    万剑要量三样：大王 20～30 秒攒满，打小怪也不能几秒就满（多一把以后歇 2.5 秒才会再多，`SWREST`，说明里写着）；四种剑「攒满就放」都比「一直留着」多打 2%～4%（按了一下不能吃亏，多疼按剑分，`BLADE.sh`）；按钮 13 种屏幕不碰别的（`bg-dunhud.mjs blade`）。
    剑气、万剑、爆裂拳、跳跳弹、追踪导弹都是「有机会」，不是第几下必出：机会按武器快慢分（`QUICK`），说明里写清百分之几，很久没出保底一次（`pas-rule.js` 的 `dice`）；别的被动是攒出来的大动作，不改成碰运气。影子、大炮要打中几下按武器快慢分（`NEED`）。
    退点不写记录：重放到花在老被动上的那几条不收点，只记花过几点（`meta.js` 的 `sk.back`）；记录带 `np`（没写 = 第一代，1 = 第二代，2 = 现在），**别去掉**。以后再换一批，老名字、几级学加进 `OLD_PAS`。
    打完一关的算账：`g.way.help` 记每个帮了多少，`aidList` 挑 4 条，`result.js` 画。图 `python3 -W ignore scripts/ship-dunpas2.py 名字…`（切成 `fxp_*`；**已经传上服务器的名字不能再换内容，要换就换名字**），图标在 `skill-icons.py`。
    改了规则跑 `test-dun-pas.mjs [说明|剑客|格斗家|枪手|规矩|乱打|退点]`（在 `check.sh` 里）；改了数字跑 `sim-pas.mjs [职业] [几局] [几级]`（前面加 `MASH=1` 是只会按普攻的孩子，两种都要看），看每个帮了几成：没有哪个学了等于没学，也没有哪个一个顶四个。看画面 `node feel/pas-film.mjs 代号 sheet|film|clip`（先开一个本机服务，写在文件开头）。
    技能页的小动画 `pd_*` 也是它的 `clip` 录的；光看一边看不出差别的（磨剑、快枪手）左边放没学、右边放学满，场面在 `feel/pas-show.js`，叫什么名字问 `pas.js` 的 `clipOf`（重录了换新名字）。手机试玩屋 `bash feel/pas-room.sh`（复制一份固定的再开，改代码不影响正在玩的），查一遍跑 `feel/pas-room-check.mjs`。
  · **技能图标：主动金色、被动绿色**（12-31 主人定）：每一格从哪来只写在 `skic.js` 的 `SK_ART`，图 `sk_sword|gun|fist|pas` 由 `python3 scripts/skill-icons.py [看]`（约 5 秒）出，换新图、整套重做也走它（步骤写在脚本开头）；重画的底稿是黑底白图，在 `scripts/skill-art/`。绿的要一直比金的暗一档，脚本会量。
    页面上画技能一律用 `ui.skill`（还不能用的传 `off: true`，别再调透明），被动底下永远写着「被动」；满级金星、能学的加号是 `ui.mark`。副本里能放是金的，冷却、气不够整个变灰（`hud.js` 的 `icon` / `wait`），按住蓄力外面一圈；普攻、跳、闪、后跳不是技能，还是蓝的，别也换成金的。图案缩到 50 像素要认得出，一个职业里不许有两个轮廓差不多的。技能页左边站的是当前职业的主角（`who: 'me'`），和别的铺子里的人一样高；剑按左边的空位自己往下垂、变短一点（`rig.js` 的 `room`），别碰到右边的板子。平板上换大一倍的零件图 `<职业>_x2`（`scripts/ship-dunbig.py`，重切了人物要跟着重跑），离开就放掉
  · **觉醒**（12-29，方案 TAI-58 第二步）：55 级接任务 → 王者「王的大厅」一次 → 3 个觉醒之证 → 打败自己的影子，才有大招、气槽、头像框和称号。规则 `awaken.js`（掉不掉只看这局的种子，至少一趟一个），影子 `shadow.js`（血、伤害在 `SH`，输一次弱多少在 `helpOf`），页面和动画 `aw-page.js`；开关只有 `stat.aw`（0 就不攒气、没大招）。以前花在大招上的点重放时不收，等于退回，练到过几级记在 `ult0`；跟大招有关的装备觉醒前折成技能伤害（`earlyFx`），新加这类词条要写进去。图 `python3 -W ignore scripts/ship-dunaw.py`
    试玩跳级 `cheat(级, 0 没觉醒 | 1 只差影子 | 2 觉醒了)`：穿的、会的和真打上来的孩子差不多（12-30，每个职业每几级一套，在 `jump.js`，自动生成别手改；带最近学会的七招、每趟两瓶药水，不弹新招提醒）。改了掉落、强化、升级快慢要重出：`gen-dun-jump.mjs`（三步，写在文件开头，一共约 15 分钟）。
    难度 `AW=0 sim-dun.mjs z3 2 20`、影子 `sim-dun.mjs trial`（`LOST=2` 输过两次、`SLOW=2` 刚学会）；真 Chrome 走一遍 `CLS=gun node scripts/mini-test/dun-awaken.mjs`（约 1 分钟）
  · **枪手的尼尔狙击 `sn`（35 级）、量子爆弹 `nk`（45 级）**（12-29，用户看过样片点头）：规则 `gun2.js`、姿势和画面 `gun2-view.js`，图由 `python3 -W ignore scripts/gun-new-art.py` 切，带了这两招才下。瞄准时打不到人；爆弹**先斜着扎进地里、停一下再炸**（用户说过「在空中就爆炸」不对），停多久是 `NK.wait`（0.6 秒），点一下砸最近的怪，按住能选地方。看画面 `node scripts/gun-new-rec.mjs s1|s10|nk|nk2 look`（先开 8788）。新招的键别叫 `s10`、`s11`：好几处只看前两个字
  · **枪手的激光炮 `s6`、格林机枪 `s8`、喷火枪 `fg`（25 级）、喷冰枪 `ig`（30 级）、大招「天空光炮」`sky`**（12-29，用户看过样片点头）：规则 `gun3.js`、姿势和画面 `gun3-view.js`，图由 `python3 scripts/gun3/art.py` 切，带了哪招才下哪招的图，大招的图觉醒后才下。用户定的：激光炮蓄满了等松手才发、站着不动；机枪、喷火、喷冰能慢慢走；光柱亮着时人能走能开枪；大王冻 1.2 秒、之后 7 秒冻不住（`THR`）；端着重家伙时打不断、只掉一半血（`STAND`），去掉会比以前难很多。觉醒试炼的影子还用旧动作 `s6o`、`s8o`。看画面 `node scripts/gun3/rec.mjs lz|sky|fg|ig|bossig|gat look`（先 `python3 -m http.server 8798 -d public`）
  · **枪手五处又改过一次**（12-31 主人定的）：图 `python3 -W ignore scripts/gun3/art5.py`，规矩自测 `test-dun-gun5.mjs`（在 `check.sh` 里）。
    喷火喷冰细长，火头走到哪儿规则就打到哪儿（`frontOf`，画面和规则用同一个，别分开写）；机枪一秒 9 颗、一颗一颗真的在飞（`shells`），画的就是规则里那颗的位置，别再加密成一条线；
    光柱落下后自己追（`CHASE`，要比最慢的怪还慢，追谁看 `prey`）；三连重射打出「破防」（`CRK`，怪身上是 `crk` / `crkT` / `crkUp`，`hitFoe` 里乘一下），小骷髅由 `gun3-view.js` 的 `skull` 画，站哪儿由 `skullAt` 找空位（不压别的骷髅、血条、名字、连击数；换地方是缩小再冒出来，别改成滑过去）。
    录像 `node scripts/gun3/rec5.mjs fg|ig|gat|sky|hv|bosshv [old]`（先在 8811 开 `public`，`old` 是 8812 的旧代码；带声音，`RANGE=1` 画出打得到的地方）。
  · **后半段的怪更结实**（12-30 主人定）：勇士 26 级起九处、王者 37 级起六处，血 1.25 倍、伤害 1.15 倍，名单只在 `data.js` 的 `LATE`；前半段和王者「王的大厅」不许动，`test-dun.mjs` 会查
  · **抓人的招先看怪死没死**（12-30）：抱摔抓着的怪被烧死时，再去摆它的姿势就会变成打不到、不消失的怪，房间打不完。新写抓人、定住的招，每一步先看 `f.dead`；`test-dun.mjs` 会让怪死在每一招的半路上。
  · **头顶称号、胸前勋章**（12-31 主人看过样子定的）：`wear.js`（跟着头走、让开别的东西、勋章夹进零件）、`title.js`（牌子和字）、`title-fx.js`（14 块会动的）、`breath.js`（时隐时现）、`head-pos.js`（整张画的姿势里头和胸口在哪儿）。
    **走动、打架时牌子别一直全亮**（主人：「一直百分百显示很抢玩家的视野」）：20% → 50% → 100%，6 秒一轮，全亮约 1 秒，动静只在亮起来那一下；背包、结算一直完整。勋章只在胸前、不写在牌子旁边，一直完整；整张画的姿势里胸口被挡着就整个收起来，不许一闪一闪。
    **镇上牌子也贴着自己的头，照样一轮一轮亮**（退回过两次：抬到屋顶上看不出是谁的；碰到人就收起来，结果几乎看不见）：牌子画在镇上的人后面，站在人旁边时往空的一边挪最多三分之一块；镇上的人的名字往上让到牌子上面（`town.js` 的 `nameAt`），「!」站到名字右边，说话气泡再往上。顶到头像栏了牌子往下坐一点。
    换了镇上的人站哪儿、头像栏大小，跑 `bg-duntitle.mjs`（会量名字、气泡、头像栏碰没碰，全亮几秒一次）。
    **武器上有光龙（+20）时牌子画在龙前面**（12-31 主人定）：`wear.js` 的 `over()` 在人画完以后才画牌子，脸、镇上的人还在牌子前面；没有龙的照旧在人后面。新的地方要画戴称号的人，画完记得叫 `over()`。
    加新称号：`title.js` 的 `T` 加一行，图放 `art-inbox/2026-12-31-title/out/`，`python3 -W ignore scripts/ship-title.py 名字`（加 `看` 只预览）。勋章一枚一张图，后补的 30 枚是 `ship-dunmedal.py`，第几格写在 `items.js` 的 `IC2`。别的光环、强化光各写各的，照 `wear.fight(v)` 的样子接，不用改这里。
    换了整张画的姿势，要重量头和胸口。自测 `test-dun-title.mjs`（在 `check.sh` 里）、`bg-duntitle.mjs [sword|fist|gun]`（各约 15 秒，`SIZE` 换屏幕，`SHOT=1` 存图）。
  · 改数字以后看难度：`sim-dun.mjs [f1,s2…] [难度] [几局]`（`CLS=gun|fist` 换职业，`SLOW=1` 手慢的孩子）、`sim-dun-life.mjs`（从 1 级真的打到通关）。普通难度手慢的也要过得去；远程两个挨打少疼一点（`cls.js` 的 `take`）才和剑客一样难
  · 加一个职业：`cls.js` 的 `CLS` 加一行（名字、技能的字、武器）和一套招 → `acts2.js` 的 `LOOP` / `ACTS` → `ship-duncls.py` 切图 → `view.js` 的 `HERO2` → `snd.js` 的 `C` → `bg-dun.mjs` 的 `CS`
  · **三种小个子怪换了颜色**（12-30 主人定，画没动）：齿轮小兵陶土红、骷髅小兵赭黄、尖帽小鬼亮一点，以前和地面一个颜色，看不清。游戏里取的是 `dun/hue_<怪>.webp`（`view.js` 的 `HUE`，精英、怪物卡一起跟着），由 `python3 -W ignore scripts/ship-dunmob.py`（约 8 秒）在大原图上换色再切；别直接改切好的图，描边会染红、起锯齿。重切了这三种怪要重跑。新画的怪别和自己那处的地面一个颜色
  · **小怪也是整张画的姿势**（2027-01，主人看过造型点头；二十只，脸不再是老零件拼的）：怎么动都在 `foe-pose.js`（`view.js` 只在 `rigOf` 里包一层），位置表 `foe-art.js` 和小头像 `mp_face` 自动生成，别手改；切图 `python3 -W ignore scripts/ship-dunfoe.py 怪…`。
    出招的时间从规则现算，**打中那一格武器要正好伸到规则那条线**（整个人往前扑，差 5 像素以内），走路踩住的脚钉在地上；改了规则或图跑 `node scripts/test-dun-mob.mjs reach`。图 `mp_<地方>_<怪>`，旧手机用带 `s` 的小图；新图没到先画老零件小人，所以老图、`hue_*` 先别删。
    身子主干宽很多的八只，被打中的宽度跟着放宽，写在 `core.js` 的 `WIDE`（`scripts/foe-trunk.py` 量，`sim-dun-wide.mjs` 比难度），它们打人的远近没变。
    身上那圈浅边是游戏里加的（`foe-pose.js` 的 `FAT.o` / `DIM`），手机上 1 个像素、三成亮，**别再加粗**（主人：像贴纸，主角和大王都没有）；红边、金边、冰蓝不归它管。量粗细、拍改前改后 `RIM=提交号 dun-mob.mjs z`。新图的上传清单 `docs/功能/雾海小怪上传清单.md`，换了图跑 `scripts/foe-upload-list.py`。
    24 件特效换成 `fxn_*`（`scripts/ship-dunfx13.py`）：格子和老图一样大，只换文件名；转圈、闪电、突刺画细了要加粗（`BOLD`），最后一格要慢慢淡掉。双刀的红刀光还用老图 `fx_rslash`（主人验收的是它）：双刀不放最厚的第 2 格，新图只剩一条细线。漫天弹雨、定身掌、旋风腿、护盾又重画过一遍（文件名多 `_v2`，冰冻弹单独一张冰蓝的 `fxn_iburst`），由 `scripts/ship-dunfxp.py` 切：第一遍太淡太细，打起来看不清，以后画特效芯要亮要实、边要深。看画面 `node scripts/mini-test/dun-mob.mjs f`（自己起服务，出录像；`FXSIDE=1` 特效新旧并排，`FPS=1` 量 8 只怪一帧多久）
  · 图（都写 `parts.js`，**切图脚本别同时跑**）：剑客 `ship-dun.py`、地图怪大王装备镇上 `ship-dunall.py`、枪手、格斗家 `ship-duncls.py [base|fig|wp|fx|icon|ult] [gun|fist]`、大王 `ship-dunboss.py [body|key] [名字]`（12-27 整套重画，用户嫌像积木木偶：身子、胳膊、腿各是**一整张图**，`rig.js` 的 `buildBig` 横着切条弯过去，**别再拆成带关节球的小件**；十五个的站姿在 `acts.js` 的 `BSTY`，举拳、砸地、跪下三个大动作是整张画的 `key_<大王>`）；原图在 `art-inbox/2026-12-27-dgstep*/`、`dgall`、`dgcls`、`dgboss`。`ic_*`、`btn`、`*_icon` 都是一行排开。图一共约 30MB，按地方下，只下这一处用得到的
  · **剑客的崩山裂地斩 `s4`**（12-31，主人看过样片选的「鲜红」，已定稿）：跃起、停一下、砸下来，地裂开，红岩浆从近到远一柱接一柱。规则和时间表 `s4.js`（点一下：攒劲 90、升到 370、停到 490、落地 600；蓄满：50、380、570、680 毫秒），画面 `s4-view.js`，姿势 `s4-art.js` + `s4_pose`，由 `python3 -W ignore scripts/ship-duns4.py` 从 `art-inbox/2026-12-31-s4/` 和老岩浆图（换成红的）切出 10 张。带了这一招才下图，图没到就用 `acts.js` 的老小人（快慢一样，学会新招那一屏也用它）；觉醒试炼的影子还用旧动作 `s4o`。一排格子总宽别过 4096。自测 `node scripts/mini-test/bg-duns4.mjs`（约 20 秒），开发者工具里 `duns4.js`。
    **地上的危险圈落在红岩浆里会自己描黑底白边**（`view.js` 的 `zoneEdge`）；大王玩法自己画的圈（`own: 1`）公用的认不出来，要在它的 `-view.js` 里写 `edge`。
    蓄力的架子也照录像：胳膊横过额头、剑斜垂到前脚外面，火气（暗红边、橙身、黄芯）从手往剑尖爬（`view.js` 的 `gore`，现算的），别再让剑垂在身子正中、别发白；岩浆从人前面开始喷，别盖住人
  · **剑客喊话**（12-29 用户要的，照 DNF）：词和规则 `shout.js`——三段斩一刀一句；能蓄力的四招，点一下喊短的，按住先憋气、松手才喊招名，闪开就不喊；重要的能盖过不重要的。改了词跑 `node scripts/gen-shout-dun.mjs`（豆包，全部约 1 毛；`TRY=音色` 先出试听），同名的手机不会重下，要把 `VER` 加一；`test-dun.mjs` 会查。格斗家只有三招有，枪手还没有
  · **格斗家三招**（12-29 接入）：地狱摇篮 `cradle`（20 级）、烈焰焚步 `s7`（50 级，原来那招 20 级学）、极武霸皇踢 `ult`。规则和时间表 `fist3.js`，画面 `fist3-view.js`；大王绝不能抱、不能拖。招的学习等级往后挪时在 `data.js` 的 `WAS` 写以前几级，老记录自己退点、到级接上。图 `ship-fist3.py`、图标 `ship-fist3-icon.py`；看画面 `PORT=8791 node server.js` 再 `node scripts/mini-test/fist3/shot.mjs g1,g2,g3`。格斗家喊话的键是 `f_` 开头
  · **格斗家出招时的人是整张画的姿势**（12-30 重画，用户嫌零件摆出来的僵）：霸皇踢、地狱摇篮、闪电连环踢用 `fist-pose.js`（按时间换姿势、让脚底碰到怪、抱着的怪夹在怀里），别的招还是零件小人。拳套单独套上去，孩子换哪副就是哪副，所以新姿势里手要画成光手，手的位置写在 `scripts/fistpose-data.py`；切图 `python3 -W ignore scripts/ship-fistpose.py`（加 `看 [名字]` 只预览）→ `pose_king|flash|crad` + `pose-art.js`（别手改）。旋风腿的火圈是 `ship-fistfx.py ring`。
    霸皇踢最后一脚三只怪错开飞、摇篮把怪抡过头顶，都只是画的位置（`soar`、`carry`），真的位置不动。蓝光带是 `ship-fistfx.py band` 收尖的，人一离开 0.13 秒就淡掉。
    **爆光和弧光一律画在人后面**（`under`），踢出去的腿要一直看得见；对大王画在大王前、人后。看画面 `fist3/shot.mjs g3,g1,gb,g2,ps,pm,pb,g3l`，`ZOOM=2` 放大，`WP=great,i,0` 换拳套
  · **格斗家的「武神步」= 跑得快一点 + 脚后的紫色拖尾**（给人看的字写「紫光」，别写「花瓣光」；要花技能点，学了才有；镇上不要。27-1-2 起是八个被动里的 `godstep`，16 级学，跑着打的第一下还特别疼）：加多少用 `pasN` 算（4、5.5、7、8.5、10%），只加跑步，和装备的合起来封顶 `core.js` 的 `RUN_CAP`（70%）。画面 `petal.js`，每一脚落地散一扇；没学照旧扬土，着火（烈焰焚步）、放闪电连环踢到蓝色光带散完、走路、在镇上都没有。大小、浓淡、数量上限在 `PT`；画在怪和地上红圈下面，别挪到上面。图由 `ship-fist3.py petal_run petal_bit` 切；量难度 `CLS=fist PAS=godstep sim-dun.mjs`；看画面 `fist3/shot.mjs p1,pf,pz`（默认学满，`WU=0` 看没学的，`SLOT4=flash` 加 `pk` 看接闪电连环踢）
  · **格斗家三招 12-31 主人又改了一次**：虎啸能蓄力（规则 `tiger.js`、画面 `tiger-view.js`，点一下的时间、伤害一点不能变，喊「猛虎下山」）；烈焰焚步 20 秒，拳法 2 倍、腿法 4 倍（满级 5 倍），烧着时冷却停着、熄了至少歇 8 秒（数字都在 `fist3.js` 的 `RAGE3`）；地狱摇篮抱着怪能走（`WALK1`），碰到大王改成抱成团滚过去撞五下再踢（`roll.js`，伤害和以前一样，滚着的人画在大王前面；整招短了约半秒，所以收招后多 0.5 秒不挨打，几级都一样，`ROLL.safe`）。
    自测 `node scripts/test-dun-fist.mjs [虎啸|焚步|摇篮|滚]`（不到 1 秒，在 `check.sh` 里）；看画面 `fist3/shot.mjs t1,t2,t3,t4,t6`（虎啸）、`gw,gwl,gwu`（抱着走）、`DUN=z3 … bl,br,bm,bw,bx`（对大王滚），`HUD=1 SIZE=667x375 … hud` 拍带按钮的整屏，`VIDEO=1` 录带声音的录像。
  · **闪电连环踢 `flash`**（12-29 接入，格斗家 40 级，主人看过样片定的快慢和光带）：规则和时间表 `flash.js`（每脚多疼按人的等级查 `POW4`，和地狱摇篮的 `POW` 一样：**升级时实际伤害不许往下掉**，自测会查），画面 `flash-view.js`，姿势在 `acts2.js` 末尾（`fk1`～`fk4` 四种踢法、`fkb` 往回闪、`fkz` 收招、`fkm` 没有怪）。踢的时候镜头对准一群怪的正中，不跟着人跑；大王不推、不麻。收招能接下一招之前人一定要落地，不然会停在半空。图和单独一张的图标 `flash_icon` 用 `ship-flashkick.py` 切；看画面 `node scripts/mini-test/flashkick/shot.mjs m3,m5,ma`（先 `PORT=8791 node server.js`；大王要写 `DUN=z3 … mb`）
  · 声音：`python3 scripts/dun-sfx.py [名字…]` 现算的原创声音（换了声音要换文件名）
  · 看画面（先 `PORT=8788 node server.js`，都在 `scripts/mini-test/`，前面加 `CLS=gun` 换职业）：`dun-frames.mjs a1,s2,ult,b:slam,f:bee` 一招一招排开、`dun-play.mjs` 真 Chrome 假手指打一趟、`dun-pages.mjs [页]` 局外每一页、`dun-look.mjs` 怪和大王
  · 自测：`test-dun.mjs [段]`（全部约 8 秒；`check.sh` 里拆成七段各跑各的，名单是 `PARTS`，新检查放进「规矩」。查内容表、成长、每个按钮）、`bg-dun.mjs [种子] [段]`（九段，假小程序里真的点）。技能的表在 `docs/wiki/dun.md`，改了名字、冷却要一起改
- 2026-12-26 旧特效、旧装备、青青世界地图底重画（任务单 54，21 张全部接入）：`python3 -W ignore scripts/ship-fill.py [名字…]`（特效 8、装备 10，几张一起切）；地图底三张在 `scripts/dig-map.py`。这 8 个特效都是四格（登记在 `FXF`），小游戏的 `K.fx` 现在也会按进度换格（`kit.js` 的 `frame`）
- 2026-12-31 每日对战的子弹、招式特效、地图重画（78 样特效、2 张地图、7 张两边的风景、3 张大字横幅；Boss 和怪是另一组画的）：
  · 每样特效四格：出现、最亮、炸开、散掉。新图都是新名字：`<名字>_v2`（最亮那格）、`_f0`、`_f2`、`_f3`，**没有 `_f1`**；老图别的游戏还在用，不盖、不删。名单 `redraw.js` 的 `FX4`，一直在场上的（云、光柱、龙卷风）再写进 `FX4_LOOP`，大字横幅写 `FX4_ONE`。
  · 对战里画特效：打中就没的用 `fxAt(名字, 进度)`，在飞的、要待一会儿的用 `fxLive(名字, 出来多久, 一共多久)`，都在 `battle.js`。新画的又亮又实，**别再用 lighter 叠亮、别另垫一圈光**；带尾巴的头朝着飞的方向，不打转。
  · 切图 `python3 -W ignore scripts/ship-fx1231.py [名字…|看]`（切好自动登记，例外写在原图文件夹的 `cut.json`）、`scripts/ship-map1231.py map_…|side_…|bn_…`；原图 `art-inbox/2026-12-31-fx/`。两边的风景左右画的是不同的东西，登记在 `maps.js` 的 `side`；路和坑位没动。
    两边的图每半张靠地图那边多出 60 像素、边是透明的，盖在地图边上（`arena.js` 的 `SIDE_OV` 和脚本的 `OV` 要一样），接缝弯弯地绕开树；别再硬接在边线上，会露细线、树被切成两半。蘑菇林的地图换成 `bg4_mushroom`，只补了右边上半个画坏的蘑菇。
  · 炸开那一格中间是空的（脚本自动量，记在 `FX4_CORE`），对战里补一点余光，不会像闪了一下。
    别的游戏（棋局、花园行动、旧地下城、小游戏）代码里照旧写老名字：`redraw.js` 的 `ownArt` 换成最亮那格、`fx4At` 按进度换格（2027-01-01）；在飞的子弹只用最亮那格，别四格来回转。
  · 四格一共两百多张小图、4.5 MB：加载页只等最亮的那一格，别的开打以后悄悄下，旧手机用到哪样才下哪样（`battle.js` 的 `pump`）。别再一口气全下。悄悄下的队伍别去问图的 `complete`（加载检查会当成「现在就要画、还没到」），看 `came`。
  · 看真实样子：`node scripts/mini-test/fx-look.mjs 名字 地图 植物,植物`（`OLD=1` 同一刻换回旧图拍一遍，`CANNON=皮肤` 开一炮，`BN=横幅` 放大字）；量慢手机的帧率 `node scripts/mini-test/fx-fps.mjs`（先开本机服务，新旧各量一遍）。
- 2026-12-26 小游戏限定植物（方案 `docs/design/2026-12-26-小游戏限定植物方案.md`，31 株一次做完）：表在 `data.js` 的 `GAME_PLANTS`（一行一株：游戏、名字、品质、身体、元素、颜色、关、局、一句话、绝招），键是 `gp_<游戏>`，第 2 株加 `2`，总局数那株 `gp_all`（1000 局，拿到就觉醒）
  · 规则在 `store.js` 的 derive：`d.mg = { go 各游戏局数, lv 过到第几关, all 总局数, got 真拿到的 }`；试玩账号全解锁，界面上看进度一律用 `d.mg.got`，别用 `unlockedPlants`。拿到第 1 株以后每多过 10 关送 5 个碎片。限定、隐藏、平安果都不算进收集百分比
  · 界面：小游戏屋顶上一张卡三行（排行榜、总局数那株、下一枚勋章，`.ph-sum`，三行同一种排法，加新的也放进去，别再各起一条；`<button class="…">` 直接写，别用变量拼标签，不然小程序里图和字会散开）、每个游戏小页一条（`play/house.js`）、选中送植物的那关多一句；没拿到的卡写条件和进度，按钮直接去那个游戏；玩完回到页面才弹，局里不弹。「我的伙伴」分类叫「限定」（`famfilter.js` 的 `gp`）
  · 打法 `learn/arena-game.js`（`initGame`，伤害系数 `MV_K`），觉醒大招 `learn/arena-ultg.js`；自测 `node scripts/mini-test/bg-gameplants.mjs [植物…]`（约 1 分钟，截图在 `out/gp/`）
  · 图：任务单 40 的 51 张（`art-inbox/2026-12-26-gameplants/`）12-26 全部接入，`python3 -W ignore scripts/ship-gameplants.py [名字…]`（全部约 30 秒）切；眼白、白头巾记在脚本的 `KEEP`，小空隙记在 `DIG`，透明的、自己很暗的大招图记在 `GLOW`、`DARK`。再加新株：切完把名字写进 `art.js` 的 `GP_IMG` / `GP_AWK`，脸的位置写进 `arena-ult.js` 的 `AW2_FACE`
- 2026-12-25 派遣页：派出去的植物在场景里干活（`learn/expedition.js` 的 `WORK`：每个地方三个站位、拿什么工具、敲在哪儿、东西飞进哪儿，都是场景图上的百分比）；加新地方要在这里配一份。植物图都朝左，往右干活的翻过来；一下 1.8 秒，几样动画时长要一致才对得上。
  每 30 秒只改倒计时，不整页重画（动画会断）。自测 `node scripts/mini-test/bg-exped.mjs`（约 8 秒）。
- 2027-01-02 派遣先学一组、木剑传说的阳光到账（TAI-118，方案 `docs/design/2027-01-02-派遣先学一组和木剑阳光.md`）：「课堂过关一组」只有一份规则 `store.js` 的 `lessonPass`（复习、口算冲刺、花园行动不算），门票和派遣都用它；派不派得出去只问 `expGate`，家长关了课堂、没填年级的不拦，领的时候不看。派遣带回的阳光领的时候走 `gameSunOf`。
  · **派遣的阳光一天封顶 60**（TAI-143）：数和开始的日子只在 `data.js` 的 `EXP_CAP`，算在 `store.js` 的 `compute`（`expPick` / `expSun`），按领回来那天、几队合起来算，到顶以后种子、碎片照给。页面问 `expSunLeft`，派之前就写清，别等派完才说。
    `from` 是第一次发布那天，**发布前改成当天，发过以后不许再改**（改了孩子以前的阳光会变，`release.sh` 会拦）。领的记录带 `over`（没给的几点），没有这一格的是旧版领的，别去掉。
  · **新玩法给阳光别记成 `rdup`**：它的 `sun` 从来不进余额。给阳光用 `bonus` 加一个 `kind`（旧版也认），一样东西只给一次的，照 `compute` 里的 `taleSun` 只认编号小的那条（别比时间，设备的钟快了会被服务器改回来）。以前记成 `rdup` 的不补，也不许让 `rdup` 开始算钱。
  · 自测 `node scripts/test-sun.mjs`（约 3 秒，在 `check.sh` 里；`--old 旧代码文件夹` 连旧版一起对余额）；看画面 `check-ui.mjs --shots --size=390x844,360x640,1180x820 kidexplock kidexpready kidexpout kidexppick kidexpback kidexpclaim kidexpfull kidexpwait`。
- 2027-01-02 在游戏里用阳光买（TAI-126，说明 `docs/功能/用阳光买.md`）：货单和规则只在 `sunshop.js`，别的游戏问 `store.js` 的 `shopSee`、点了调 `shopBuy`、推存档用 `shopGot`，**别自己记 `spend`、别自己减阳光**；家长的开关、每天上限、改价、撤销都不用再做。
  · 只卖外观和附属的（宠物、点心、时装、勋章、称号），**不卖武器、防具、首饰和养装备的材料**（主人定）；没摆出来的（`on: false`）哪儿都不提。
  · 只买一次的带 `round`：两台买重了只认编号小的，撤销哪一条整回都不算，再买是下一回。改了规则跑 `node scripts/test-sunshop.mjs [--old 旧代码文件夹]`（约 2 秒，在 `check.sh` 里）；假设备、假存档在 `scripts/sun-lab.mjs`，和 `test-sun.mjs` 共用。
- 2026-12-29 拍题讲解（同一份方案的第 3 步）：课堂大厅「拍一道不会的题」，只做数学。页面 `cls/ask.js`，服务器 `ask-ai.js`（`/api/ask/state|photo|teach|job`）+ `ask-recipe.js`（查 AI 写的配方）。
  · AI 只写「配方」（每一步问什么、答案、提示、用哪种图），**程序逐条查**：算式自己再算一遍、提示和图里不许露答案、线段图各段要是题里的数，再不看答案另算两遍；有一样不对就说「这道我拿不准」，不硬讲。放宽检查之前先想清楚，讲错比不讲坏得多。
  · 照片只在内存里，只发题目和年级，不发名字；讲过的同一道存 `ask-book.json`，再拍不花钱、不算次数。`askOn` **默认关着**（12-30 主人定，没设过也算关，页面和服务器都拦），家长在「规则 → 课堂」打开才有；每个孩子每天 `askMax`（默认 10），都能单独调。不给阳光（免得为了阳光乱拍）；卡住过的放一道同类题进错题本，记成 `ask` 事件。
  · 加一种图：`ask-recipe.js` 的检查 + `cls/ask.js` 的 `picHtml` + `ask-ai.js` 的提示词，三处一起。小程序里照片要先 `arrayBuffer()` 再发，直接发 Blob 发不出去。
  · 自测 `node scripts/test-ask.mjs`（1 秒，在 `check.sh` 里，不花钱）、`node scripts/mini-test/bg-ask.mjs`（约 5 秒，假照片假 AI 从头点到尾）；真的试样 `node scripts/ask-trial.mjs --go`（10 道约 3 毛钱，**先问用户**）；截图 `check-ui.mjs --shots askhome askok askedit askbar askpad askrect askclock askshow askend askagain pcasks`。
- 2026-12-29 我的创作（同一份方案的第 5 步第 1 次）：游戏大厅「我的创作」，做卡牌、出课、三对三对战。**作品是配方不是代码**，家长看过全文同意了才给家里人；不发阳光、不进排行榜，自创卡只在创作对战里用。
  · 状态全从 `mk` 事件推（`public/js/make-log.mjs`，服务器后台也用它）：别人只看得到同意过的那一版，改了要再看一次。规则 `cls/mk-rule.js`（只算数：点数 `POWER`、绝招 `MOVES`、课的长度 `LIM`、给 AI 的话 `prompt`、粘回来的查 `check`），页面 `cls/make.js`（首页、做卡、选队、请 AI）、`make-lesson.js`（出课、上课），对战 `mk-duel.js`（规则）+ `mk-view.js`（画面，外壳是小游戏的 `kit.js`，由 `app.js` 引了传进去），家长那边 `learn/pc-make.js`。答题的几种框和拍题共用 `cls/ans.js`。
  · 作品里的字都是孩子或 AI 写的：显示一律先转义；给 AI 的话里不带孩子名字；后台只给数，**不给作品名字和内容**。
  · 只有对战算游戏时间，所以页面的类名故意不带 `nq`（带了会被当成答题，不计时）。
  · 第 2 次（12-29）：**皮肤** `cls/make-skin.js`，配件、特效、颜色和怎么叠都在主包 `made.js`（纯数据），`art.js` 照着画：页面、画布同一份位置，换颜色在画布上是一像素一像素算的（`tintImg`，小程序画布没有 `filter`）。编号 `mk` 开头的皮肤就是自己做的，`S.wornSkin` / `equipSkin` 都认，没有本事、不加数字；卡牌的 `look` 是抄一份进去，皮肤改了卡不变。
  · **关卡** `cls/mk-level.js`（只算数：格子 `LG`、底图 `START`、画一格 `paint`、查 `level`、变成游戏的地图 `build`）+ `cls/make-level.js`（画图页）。四个小游戏的 `make(K, lv, opt)` 收 `opt.map()`，每局给一份新的；大王、怪的快慢借 `lvOf` 那一关的。**自己过一次关（`clear` 记录）才能请爸妈看**。加一样格子：`LG` + `build` + 图 `python3 scripts/make-tiles.py`；再接一个游戏还要让它的 `make` 收 `opt.map`。
  · 看一件作品那一页（12-29 重排，用户嫌「布局太粗糙」）：上面舞台、中间纸卡、底下按钮，借植物详情页的 `.pd-*`，四种作品共用 `make.js` 的 `show`；每种只交出 `{ bg, art, rows }`（`SP.info` 这几个）。页面中间的次要按钮一律用 `U.sub(图标, 字, 键)`，别再写一行灰字。列表里卡牌蓝框、皮肤木框，同一个 `faceCard`。
  · **写在 `<button>` 上的类别用 `display: block`，要 `display: flex` 加居中**：小程序里按钮其实是普通的块，写 block 字会贴在上边；浏览器自己会居中，电脑上看不出来。
  · 加一种作品：`mk-rule.js` 的 `check` / `prompt` + 页面 + 家长中心的全文，三处一起。加绝招：`MOVES` + `mk-duel.js` + 画面，再跑 `node scripts/sim-duel.mjs 1500`（看有没有哪样强得没道理）。
  · 自测 `test-make.mjs`、`sim-duel.mjs`（约 4 秒，都在 `check.sh` 里）、`node scripts/mini-test/bg-make.mjs`（约 10 秒，做卡、对战、出课、家长同意、换成兄弟全走一遍）、`bg-make2.mjs`（约 10 秒，做皮肤穿上、四个游戏各画一关真的闯过去、兄弟来玩）；截图 `check-ui.mjs --shots makehome makecard1 makeduel makeedit makeai pcmakes mkskin3 mkdraw_box mkset_tank mkplay_mush`；海报 `python3 scripts/make-hall.py`。
- 2026-12-29 创作密钥和命令行（`make-cli.js`，第 5 步第 2 次后一半）：家长在电脑上让 AI 陪孩子做作品，直接传进来。
  · 密钥 `mk-…` 在家长中心开（`learn/pc-make.js` 的 `mkkey` 页，接口 `/api/mkkey/`），一个孩子一把，只存指纹（各家文件夹的 `make-key.json`）。它只认 `/api/make/` 下的 `rules` / `list` / `check` / `up`，**别的接口一律进不去；回的东西里不许有孩子名字、打卡、孩子自己做的作品**，加接口要守这条。
  · 内容照样过 `cls/mk-rule.js`；记录是 `mk` 的 `save` 带 `via: 'cli'`，后面的规矩不变（孩子试玩、家长同意）。孩子在小园丁里改过的（最后一版没有 `via`）不能再盖。
  · 能用的伙伴、年级是手机报上来的（开密钥、打开那一页时更新），服务器自己算不出来。
  · 命令行 `make.mjs` 和说明 `SKILL.md` 在 `.agents/skills/garden-make/`（Codex 读这里），`.claude/skills/` 里是指过去的软链接（Claude Code 读那里；本机 git 可能忽略 `.claude`，加新 skill 的链接要 `git add -f`）；格式说明由服务器现给，**不要抄进 SKILL.md**。这个 skill 只产出作品，不改代码。
  · 服务器自己往存档里加记录一律用 `family-store.js` 的 `append`。自测 `node scripts/test-makecli.mjs`（约 4 秒，在 `check.sh` 里）；页面在 `bg-parent.mjs`，截图 `check-ui.mjs --shots pcmkkey pcmkkeyshow`。
- 2026-12-29 管理后台（方案和后面几步 `docs/design/2026-12-29-管理后台、拍题讲解和我的创作方案.md`）：`admin/` 是单独一个程序、单独一个网址 `https://admin.mylearing.site`，坏了不影响游戏。零依赖：`server.js` 接口和 Wiki、`auth.js` 登录、`qr.js` 二维码、`public/` 页面。
  · 数字从游戏服务器的本机通道要（`admin-data.js`，unix socket，环境变量 `ADMIN_SOCK`）。**孩子写的字（悄悄话、坦白、心愿、备注、错题原文）在这里就不往外给**，加新数字也只给次数、时长、对错。后台别直接读写 `state.json`。
  · 登录是管理员密码 + 验证码 App 的 6 位数字，和家庭密钥没关系；`./deploy/admin.sh bind` 打印 10 分钟有效的绑定链接。改状态的接口都是 POST，要带 `X-Admin: 1`。页面不许写 `style="…"` 和页面里的脚本（安全设置会拦），条的长短用 `data-w`。
  · 第一次装 `./deploy/admin.sh setup`，以后更新 `./deploy/admin.sh`，关 Wiki 老网址 `./deploy/admin.sh wiki`：都是动线上，要用户说了才跑。
  · 自测 `node scripts/test-admin.mjs`（1 秒，在 `check.sh` 里）；看画面 `node scripts/admin-shots.mjs [页|main|all] [pc,phone,wide…] [zh,en] [light,dark]`（编的数据，存到 `mini-test/out/admin/`，`LOGINS=1` 是开着登录记录的样子）。加了大厅游戏，`admin-data.js` 的 `PLAY_NAME` 也要加。
  · **新外壳**（2027-01-02，TAI-131，方案 `docs/design/2027-01-02-管理后台重做方案.md`）：`app.js` 管菜单、网址（`#/页/哪一个?筛选`，旧的 `#watch` 照样认）、深浅色、返回原处；`core.js` 公用的（数字、时间、表、筛选、小窗）；`home.js` 总览和要处理；`watch.js` 监控；`wall.js` 大屏画面、`live.js` 大屏数据；`logins.js` 登录记录；别的旧页在 `old.js`、`ai.js`、`fam.js`。
    **字一律写在 `words.js`，中英文一起写**，页面里不直接写中文；服务器回的中文句子配英文在 `SRV`。加一页：`PG`、`MENU`、`MI` 三处加一行，`p.<页>` 写名字，`admin-shots.mjs` 的名单加一个。没有真数据的写「还没开始记」，不画假线、不摆空壳。
    孩子的头像是孩子自己选的那株植物，小图由 `node scripts/admin-faces.mjs`（约 5 秒）出到 `admin/public/av/`；加了植物、换了图重跑，没图的写一个字。
    圆盘上出事的牌子由 `wall.js` 的 `seat` 找空处（圆盘外、不碰四角的字、线不穿中间，放不下就把圆盘收小一点），名字放不下由 `fitWho` 减；改了跑 `test-admin-ui.mjs dialzh dialen wallzh wallen`。
    大屏画面只看时间（`wallDraw(T)`）；多久问一次只在 `live.js` 的 `EVERY`，改了方案里的表一起改。切到后台要全停。
    自测 `test-admin-words.mjs`（1 秒，在 `check.sh` 里：中英文一样多、没人用的字、页面里的中文）、`test-admin-ui.mjs [段]`（真浏览器点，GitHub「加载检查」里跑；本机一段一段跑，段名写在文件开头）。
  · **监控历史**（2027-01-02，TAI-129）：游戏那边 `meter.js` 在内存里数（一分钟一格，不收网址、不收是谁），后台 `admin/hist.js` 跟着 `watch.js` 每分钟那一问合成 5 分钟一行，存后台自己的文件夹；接口 `/api/hist`。没问到的写 null，**不许补成 0**；95% 从 12 档重算，不许拿两个去平均。两边的 12 档要一样。
    备份拉没拉到由 `deploy/pull-backup.sh` 报。认来的地址一律取 `X-Forwarded-For` 最后一个（前面的对方能乱写）。自测 `node scripts/test-hist.mjs`（在 `check.sh` 里；加 `--old 旧代码文件夹` 把新旧两种发布顺序真的各走一遍）。
  · **登录记录**（2027-01-02，TAI-130）：哪台设备什么时候来过、IP。**默认关着，主人说「打开」才开**（后台文件夹的 `login.json`）。游戏那边 `seen.js` 只在内存里，**绝不写进游戏的数据文件夹**：那里每天拉回电脑备份，IP 进去就删不掉；后台 `admin/logins.js` 每分钟取走，满一年自动删，删完重新读一遍核对。
    设备编号要等服务器说要记（同步回 `see: 1`）才生成、才带（`store.js` 的 `whoAmI`）。再有地方要存 IP，接进 `logins.js` 的 `also` 一起按一年删。自测 `node scripts/test-login.mjs`（在 `check.sh` 里，`--old` 同上）。
  · **AI 请求都走 `ai-hub.js`**（12-29 第 2.5 步）：`hub.chat({ use, messages, name, schema })`，选哪家哪个模型、换备用、记用量、看预算都在里面，新功能别自己去 `fetch`；加用途在 `USES` 加一行。三家：豆包、DeepSeek、腾讯云（TokenHub）。接口网址写死在代码里，不许改成后台能填（进了后台的人能把密钥骗走）。
    密钥只在后台「供应商」页填，存服务器数据目录的 `ai-keys.json`，不外给、不备份到电脑、不写日志，页面只有后 4 位；设置在 `ai.json`，用量在 `ai-log.json`（只有数字）。老的 `ark-key` 照样认。预算到 80% 发邮件、100% 停 AI。
    单价会变，在「大模型」页改；代码里的默认价是 12-29 照官网抄的。电脑上跑的配音、配乐由 `scripts/ai-report.mjs` 记在 `.ai-use.jsonl`，`./deploy/admin.sh use` 报上去。页面在 `admin/public/ai.js`。自测 `node scripts/test-ai.mjs`（1 秒，假的三家，不花钱）
  · **自动账单在后台这边**（12-29，`admin/bill.js`，不经过游戏服务器）：火山引擎、腾讯云每天下午拉一次，这个月和上个月一起，和估算差 5 元以上又差三成以上才提醒。两把**只读账单**的密钥主人自己在「供应商」页填，存后台数据目录的 `bill-keys.json`，只写不外给；报错只留错误码，不留供应商的原话。拉不到就照旧手填，页面写明原因。
    接口网址写死；`BILL_TEST_BASE` 是自测用的，只认 127.0.0.1。官方文档链接和权限名写在方案文档第 2.5 步。自测 `node scripts/test-bill.mjs`（约 2 秒，假接口，在 `check.sh` 里）。
  · 出图用量：`scripts/art-use.mjs` 数 `art-inbox/` 里新到的图，按文件夹归用途，`./deploy/admin.sh use` 会先跑它（`--dry` 只看）。Codex 画的拿不到价钱，**只记张数，不许编金额**；用接口画的、知道价钱的用 `add 图… --for 用途 --by ark --yuan 多少` 报。
- 2026-12-29 使用统计和监控（后台第二步）：游戏里 `public/js/usage.js` 记「哪一页、哪个游戏开了几次、待了几秒、是不是不到 30 秒就走、报了什么错」，每 5 分钟传 `/api/use`，服务器 `use-store.js` 存进数据目录的 `use.json`（和存档分开，留 90 天）。**只记次数和秒数，不记孩子写的字**；测试模式不记。
  · 加了新的大厅、分页，不用另外接（跟着 `render` 和 `playtime.js` 走），只要在 `admin/public/app.js` 的 `PAGE` 里写中文名。报错接在 `console.error` 上：抓住了错又想让后台看到，就 `console.error(e)`。
  · `admin/watch.js` 每分钟查一次（停了、同步失败、没备份、硬盘、内存、证书、新的错），`admin/mail.js` 发邮件，`admin/insight.js` 出每周结论（写死的规则，不用 AI）。收件邮箱和授权码在后台「监控」页填，存在服务器上，**别写进仓库**。整台服务器停了由 `.github/workflows/alive.yml` 看着（每 3 小时一次，GitHub 发邮件）。
- 2026-12-29 多家庭（后台第四步）：一家一把密钥，在后台「家庭」页开、续、换、停。**我家（第一家）的存档原地不动**，还在数据目录根上，密钥还是环境变量 `FAMILY_KEY`，后台不能换、停、删；别家在 `families/<编号>/`，名单 `families.json` 只存密钥的指纹。这样退回旧版程序我家也照样能用，别为了整齐把它搬进文件夹。
  · 规则 `families.js`（能用多久：永久或 1 / 3 / 6 / 12 个月，可以续），每家一套存档和备份 `family-store.js`、一套合作对战房间 `coop-rooms.js`。服务器里凡是读写孩子的东西，先用 `whoIs(req)` 认出是哪一家再用 `homeOf(编号)`，**别再写全局的存档变量**。
  · 到期、停用回 403（`expired` / `off`）：孩子照样能玩，记录留在设备上，续上以后自动补传。设备换成别家的密钥回 409（`other`），问过再换，**两家的记录绝不合并**（`store.js` 的 `otherFam`）。停用满 30 天才能删，删之前压缩一份到 `gone/`。
  · AI 花的是用户的钱：每家每月上限单独设，新开的默认 0 元（不开）。
  · 自测 `node scripts/test-family.mjs`（3 秒，在 `check.sh` 里；加 `--old 旧代码文件夹` 多测一遍退回旧版）。后台页面在 `admin/public/fam.js`。
- 小程序后台自测（不开开发者工具）：`node scripts/mini-test/bg.mjs`、`bg-battle.mjs`，能查什么见那里的 README。
  大招和皮肤：`bg-ults.mjs [植物…]`（54 个大招各放一遍，看伤害、报错，截图在 `out/ults/`，约 45 秒）、`bg-skins.mjs`（82 件皮肤都穿上打几下，约 15 秒）。
- 自动化测试：`scripts/mini-test/`（`npm install` 一次，`node scripts/mini-test/battle.js`），说明见那里的 README。
- 对战画布自检（`pages/web/web.js` 的 `checkCanvas`）：画布和战场区域位置对不上就重放画布，记录在 `getApp().perf.cvFix`。
- 学习加强（2026-12-08，方案见 `docs/design/2026-12-07-学习加强方案和roadmap.md`）：
  · 错题本：课堂、复习、游戏里（`learnQuiz` 出的题带 `src: 'game'`，`runQuiz` 做完调 `store.recordGameQuiz`）做错的都进；要在**两个不同的日子**各对一次才划掉（`mfix` 事件带 `v: 2`，又错了记 `miss`）。
  · 复习间隔看对错（`derive` 里 `math.units[].step`）；当天同一单元第二次起奖励减半，正在学的单元 ×1.5（`recordLesson` 的 `hot`）。
  · `runQuiz`：答错先给提示再试一次（第一次对才算分），`again: true` 时答错的题末尾加练一道同类题；一、二年级自动读题。
  · 中文读题：`learn/zhvoice.js` 把题目拆成文字段 + 数字，`node scripts/gen-voice-zh.mjs` 用豆包生成到 `public/sprites/voice/zh/`（要传服务器），
    生成过的段记在 `learn/zh-voice-list.js`；没录全的网页版用浏览器朗读，小程序就不读。改了一、二年级的题目要重跑一次。
  · 教具题型在 `learn/tools.js`（量角器、钟面、计数器、竖式、方格、拼字、听音排句），全部是点按操作，不用拖。
  · 兄弟知识擂台的宝箱按自己答对几题给（`data.js` 的 `ARENA.boxes`：木 / 银 / 金），冠军只拿奖杯，不另给奖（年级高的孩子不会把奖全拿走）；答完当场开箱（和派遣开箱同一套样式 `exr-*`）。
  · 兄弟知识擂台、错题巨尸记成 `lesson` 事件带 `side: true`（不算单元、不占每天有奖次数）；家长中心「学习周报」在 `learn/parent.js` 的 `mathReportHtml`；对战底栏「口算炮」在 `learn/arena.js`（对战本身在分包里）。
- 2026-12-30 登录前后几页「花园开门了」（主人从三套里选的 A）：载入、填密钥、起名字和后面几步、选孩子、输密码、两份数据选一份，都在同一个花园门口。样子只有一份：`public/door.css` + `js/door.js`（`doorScene` 画门口、`doorTune` 看手机慢不慢），改样子只改这里。
  · **五处一起用**：网页 `index.html` 的 `#boot`、服务器的密钥页（`server.js` 的 `LOGIN_HTML`，启动时把 door.css 整个塞进去，那时还没登录，拿不到别的文件）、加载页的 `boot`、`onboard.js`、`app.js` 的选孩子和弹框；小程序的 `tree.wxml` 是 `gen-tree-wxml.mjs` 出的。`door.css` 里不能用 `styles.css` 的变量。
  · **早上、白天、傍晚、夜里各一套**（12-30，旧版选孩子的划分：5、8、17、19 点）：什么时间由 `js/tod.js` 的 `doorTod` 定，门口几页共用一个，开着时不换，离开 20 分钟以上再看；启动画面和密钥页那时拿不到它，用 `public/door.js`（密钥页由服务器抄进页面，首页不许写内嵌脚本），两份要一起改，`test-tod.mjs` 会比。看样子：地址加 `?tod=night`。
    只下现在这个时间的画。底色、键盘底下的绿写在 `door.css` 末尾（`--sky` / `--gd`），换画要重量。新画要和早上那张叠得上（门、花拱差不过 2 像素），月亮、太阳别放右上角，会撞名字；小园丁站的地方别画挂着的东西（傍晚横图的灯被帽子挡得只剩铁钩，第二版 `door_dusk2_wide` 去掉了）。图 `ship-login.py times`；傍晚、夜里的小园丁是重画的（调色会发灰），白天和早上同一张。豆豆、木桩、木牌用 `filter` 压一点。
  · 人和门是两张图，手要贴着门板：位置按场景的百分比定，别给人单独挪位置。没登录时能拿的文件只有 `OPEN_FILES` 和 `/sprites/`，要加必须逐个写名字。旧图（`picker/bg_*`、`ui/ob_bg`、`base/home_scene`）老版本还在用，别删。
  · 键盘弹出时根元素加 `.dr-kb`，让开的高度是 `--kb`；小程序的输入框写 `adjust-position=false`，不然微信会把整页顶上去。
  · 选孩子的排法是 `pk-n1`～`pk-n7`（7 = 7 个以上，能滑）；**类名要整个写出来**，拼出来的会被小程序减肥删掉，自己的浏览器里看不出来。
  · 图：`python3 scripts/ship-login.py`（原图在 `art-inbox/2026-12-30-login/`），图标、小程序头像也是它出；小程序头像要主人自己在微信后台传。
  · 自测 `node scripts/check-login.mjs [哪组…]`（约 1 分半，只看四个时间写 `times`，每种状态几种屏幕，量脸挡没挡、手贴没贴门、字出没出框）、`mini-test/bg-login.mjs`（约 10 秒）、`node scripts/test-login-up.mjs`（约 20 秒，从上一个发布的版本升级上来，只在电脑上跑）；小程序真实排版 `node scripts/mini-test/login.js`（约 50 秒，自己起服务，不碰原来的档案）。
- 2026-12-31 老 Boss 重画（21 个，主人同意不好的直接换掉；说明和对照表 `docs/design/2026-12-31-老Boss重画.md`）：都是「坏习惯变成的大家伙」（大床、浴缸、洗衣机…），**不再有绿皮、僵尸、吸血鬼、历史人物**；名字、本事、数值没动。
  · 新图叫 `boss_<名>_own.webp`，换图登记在 `redraw.js` 的 `OWN_ART`，代码里照旧写老名字；老图别删，线上旧版在用。
  · 会打的 13 个有 13 张姿势，「这一刻画哪张」只在 `boss-pose.js`（只挑图，不碰规则）；每周另外 8 个只有平时、出招两张。切图 `python3 -W ignore scripts/ship-boss.py [看] [名字…]`，带老 Boss 的海报、勋章用 `ship-boss-post.py`（存成 `_n`）。
  · 每日对战打倒大王，先看它倒下、落地（约 1 秒）才掉宝箱，别改回一起出来，会盖住；说话气泡不伸出屏幕两边（`lines.js` 的 `talkBox` 传 `W`）；冒险有大王时「连击」牌子在右上角、血条和气泡抬高一点，都不盖脸。
  · 走路四格要真的换腿：近的腿画全、远的腿颜色深、被挡住一部分。看真对战、真冒险里的样子：`node scripts/mini-test/boss-look.mjs bat meadow farm` 或 `adv day-10 pool-10`（出录像和逐帧图到 `out/boss/`）。
- 2027-01-01 花园怪、常用植物、觉醒一格格动（15 种怪、25 株植物、9 株觉醒，光环和光、电也重画了）：血量、伤害、快慢、碰撞都没动，只换画。
  · 「这一刻画哪张、怎么摆」只在 `learn/foe-pose.js`，每日对战、日常运动、冒险三处共用。怪 12 张：`<图>_own_w1…w6` 走路、`i` 站、`a` 出招、`hurt` 挨打、`fall` 往后倒、`down` 躺下、`face` 转身时的正面；植物 `plants/<名>_p0…p5`（侧着画的多一张 `_p6` 正面）。一种的图全到了才用，不然还是老的两张。
  · **走多远换一格**：步子多长、每格多高是量出来的（`foe-art.js`，自动生成，别手改），踩着地的脚钉住；别改回按时间换，脚会滑。图里已经画了步子，别再压扁、摇摆。子弹从出手那张的嘴飞出来，位置在切图脚本的 `MOUTH`，觉醒的在 `arena.js` 的 `AW_MOUTH`。
  · **转身是真的转过去**（主人：左右翻一下像纸片人），任何一格只画一张、不透明：44 种地下城来的小怪、6 种花园怪、6 个大王都单独画了转身图（30 度、60 度、正面；身子长的画四张），后半程把前面几张左右翻过来用。名单是 `learn/foe-pose.js` 的 `T3` / `T4`，图叫 `<怪>_t1…`。
    加一只：一行三只画在同一张图里，放 `art-inbox/2027-01-01-turn/<怪>.png`，`python3 -W ignore scripts/ship-turn.py <怪>`（它的 `K` 加一行），再写进名单。画图要求：正面要左右对称、两只脚分开都看得见；手里的东西一直在同一只手、一直在身前、大小不变，到正面正好在身子正中；高矮胖瘦和平时一样。
    开打不等这些图，进去以后在后台一组一组下（`battle.js` 的 `later`），一组全到了才用，没到齐照老办法（身子压低一点、压到最低那格换边，`turnDip`）；旧手机等这种怪出来才下。转的时候收掉走路的晃动，转完从站得最高的那一步接着走（`turnWalk`），不然会突然矮一截；起转那一下也一样，第一张先压到和刚才那步一样高，再站起来（`arena.js` 的 `rise`）；身子比走路窄很多的（现在只有地窖大王），两头再撑到一样宽（`foe-pose.js` 的 `spread`，量身子，不算两只手）。冻住就停在半路，化了接着转。
    身子歪一歪用 `feel.js` 的 `drawBent`，整张图一次斜着画；**别再横着切成条一条条错开**，放大看全是断口。花园行动的冰霜守卫、黑甲队长和对战同一个样子，走路图由 `scripts/ship-odmob.py` 从 `od/` 拼。
  · 觉醒重画的在 `art.js` 的 `AWAKEN4`：平时 `_own_a`、蓄力 `_c`、出手 `_b`、收回 `_r`；画布可以比平时那张大，按宽度比例放。
  · 光、电的图现在是透明底、描了边的：照平常画，**别再叠亮**（`arena.js` 的 `blend(名字)` 会自己分）。宝箱的光也一样：金黄色闪 0.15 秒就收（`chestFlash`），同一处只闪一份，之后只留宝箱和几颗星；别再加光柱、转圈的光，会盖住怪。新图没下到时 `sprite()` 自动用旧图顶着。
  · 切图 `python3 -W ignore scripts/ship-foe.py <名字…> [看]`（原图 `art-inbox/2027-01-01-foe/`，例外写在那里的 `cut.json`）；看真对战里的样子 `node scripts/mini-test/foe-look.mjs 名字 地图 怪,怪 植物,植物`（`AWAKE=1` 觉醒、`HIT=1` 怪站着挨打、`FULL=1` 另存整屏、`CHEST=1` 掉两个宝箱、`OLD=1` 换回老样子）。
- 2027-01-02 剩下的旧图接着换（说明 `docs/design/2027-01-02-旧图还剩哪些.md`）：植物、觉醒、在卖的皮肤都补成一格格动，又有 10 个大王有 12 张姿势。
  · 加一株、一件：原图放 `art-inbox/2027-01-01-rest/out/`（`株_` 六格、`醒_` 四格、`皮_` 六格），先 `python3 -W ignore scripts/plant-look.py 输出.jpg 名字…` 看，最右一格带 10% 格线，照它把出手那张的嘴、拳头、炮口在哪写进 `scripts/plant-mouth.json`（皮肤写 `皮_<皮肤>`），再 `python3 -W ignore scripts/ship-foe.py 株_名字…`。**没写嘴的位置不会登记**，游戏里还是老的两张。
  · **已经传上服务器的名字不能再盖**（手机按名字存）：又重画过的 8 株存成 `<名字>_v2_p0…`，陶土坚果平时、出手两张存成 `_own2`；名单是 `foe-pose.js` 的 `V2`、`redraw.js` 的 `OWN2`、`ship-foe.py` 的 `V2`，三处一起改。
  · 皮肤走同一套函数（`foe-pose.js` 的 `skinPose`，名字前面加 `@`）；没补的自动退回平时、出手两张。
  · 小游戏里和每日对战同名的大王用同一批图：`play/boss-act.js` 的 `drawBoss` / `downBoss`（走路按走了多远换格；冒险的大王是六格，没有蓄力那张，用压扁代替）。冒险的怪和大王旧名字由 `redraw.js` 的 `MON27` 换到 `hall1/`。看真的打起来：`node scripts/mini-test/king-look.mjs run:15 mush:20 bomb:10 snow:20`，出录像和逐格图到 `out/king/`。
  · 蓄力那格的头（连花瓣、帽子）不许比平时窄一成以上，压扁了就要变宽；像向日葵那样一眼看得出是合拢、缩身的可以留（主人定）。
  · 喷火：火从嘴前面开始，挨着自己身子的火苗画在植物后面（`arena.js` 的 `drawJets`），出手的火和光盖住脸不超过两格。
  · 接进去以后自动查：`node scripts/mini-test/face-look.mjs [名字,…|all]`（`AWAKE=1` 觉醒、`SKIN=1` 皮肤，各约 3 分钟）：真对战里都用上新图、任何一刻一株只画一格、脚不动、火不盖脸；盖脸的那几格存在 `out/face/`。
    没有免查的：一直喷火、吐冰的，检查会把怪撤走再放一只走进来，要看得到吸气和收身子（`arena.js` 的 `soonAt` / `stopAt`）。大王出手的光盖不盖自己的脸：`node scripts/mini-test/boss-face.mjs [地图…]`（一张约 20 秒；大王走路是切成几条画的）。
  · 改了一株的打法，量它打一群、打一只、打大王每分钟多少伤害：`node scripts/mini-test/dps-look.mjs 植物,植物`（一株两三秒，不带抽到的强化），和同品质的比，别只看一群。
  · 存 webp 别用 `method=6`：这种图一张要 20 多秒，`method=4` 只要 0.02 秒，大小差不多。
- 2027-01-01 豌豆一家重新设计（主人选的「弹弓小豆」，说明 `docs/design/2027-01-01-豌豆重新设计.md`）：弹弓小豆、三胞豆、冰霜豆（连觉醒）全换成自己的样子，编号不变、数字没动。
  · 切图 `python3 -W ignore scripts/ship-pea.py [pea|triple|ice|snow|shot]`，拼图的脚本在 `scripts/pea-art/`；图叫 `plants/<名>_own_p0…p7` 和五个表情，什么时候用哪张、子弹从哪儿飞出去写在 `learn/foe-pose.js`（`PEAS`、`plantPose`、`plantMood`）。
  · 子弹和打中：豆子 `fx_bean_*`、`fx_beanhit_*`，冰霜豆的带叶雪球 `fx_icebean_*`。汁水、碎雪都画在图里了，**别再往出手、打中那里溅碎点**，会盖住脸和爆开。豆子要从皮兜里出来，换了松手那格要重量位置。
  · 海报、勋章、步骤图、小游戏里的豌豆、首页木堡里的守卫也都换了（38 张，连冰火兄弟的红辣椒）：`python3 -W ignore scripts/ship-pea-big.py`，再 `ship-play.py`、`gd-map.py`。海报换没换、叫什么名字只在 `redraw.js` 的 `playPoster`；步骤图是 `howto/*_v4`。首页四张是 `hall1/home_*_v2`（`ship-hall.py home` 重做首页会变回老样子，做完要再贴一次守卫）。
    泡泡射手的球坐在皮兜上、从皮兜飞出去（`bubble.js` 的 `gun.at`），叶子号的子弹从弹弓口出来（`plane-fit.js` 的 `gun`），都只是画的位置，打中的判断没动。看样子 `node scripts/mini-test/pea-play.mjs [bubble|plane|duo]`。
- 2026-12-30 往游戏里加内容的 4 个 skill：`add-minigame`、`add-plant`、`add-skin`、`add-lesson`（真文件在 `.agents/skills/`，`.claude/skills/` 是链接），公用步骤 `docs/功能/加内容的公用步骤.md`。
  · 改了要登记的名单、切图脚本、自测，顺手改对应的 skill；同一条规矩只写一处。`add-plant/check.mjs` 查别的自测漏得过去的（没台词、没出招图、原料撞了），`add-skin/try.mjs` 把一件皮肤穿上打一小会儿。
- 2027-01-01 首页、课堂、商店、我的创作、冒险重画的一批图都在 `public/sprites/hall1/`（新名字，旧图别删，线上版本在用）：`python3 -W ignore scripts/ship-hall.py [home|ext|builds|anim|adv|bits|mobs|maps|sets|pics]` 从 `art-inbox/2027-01-01-hall/out/` 切（要装 cv2）。
  · 首页的烟、旗、火、水光、萤火虫是会动的小图（`app.js` 的 `hmFx`），底图里没有，别再画进去；白天的画换了要重跑 `scripts/night-home.py`。
  · 冒险的怪一行六格 `<怪>_6.webp`（平时、跨左、跨右、出招、挨打、倒下），名单是 `art.js` 的 `MOB6`，画法是 `learn/adv-run.js` 的 `sixAt`；一格比旧图宽 1.34 倍，手和武器才不会被切。没进名单的怪还走老办法。
    跑得快的、大王一步走多久在 `SIX_STEP`（一步走的路要和图上腿跨开的宽度差不多，不然像原地倒腿）。看走路、出招、挨打、倒下：`node scripts/mini-test/adv-rec.mjs 名字 390x844 night-10:hard:lantern night-10:hard:wolf_king:boss`，出录像和逐格拼图到 `out/adv/`。
  · 课堂「今天这一节」整张卡是一幅画：右边清楚的封面，左边是同一张翻过去放大、模糊、染深的底（用户嫌过左边一整块棕色、中间有硬缝）。每张封面从哪儿露出来、什么底色在 `cls/study-pages.js` 的 `HERO`；**加新封面要配一行**，看样子 `check-ui.mjs --shots --size=390x844,1180x820 today_field`。
  · 首页手机横着、很宽的窗口两边接 `home_day_ext` / `home_eve_ext`（`.hm-ext`），由 `ship-hall.py ext` 从竖版两边的风景裁；换了首页横版或两边的画要重跑。
  · 手机横着（高不到 500）时首页状态条在顶上木头栏里（`app.js` 的 `homeLow` / `topStatus`），别的屏幕还在画上；顶栏加东西要拿最长的名字和五位数阳光看：`check-ui.mjs --shots --size=568x320,640x360,667x375,844x390 homelong`。横着的手机不管多窄都用横版画；不到 700 宽的（`homeTiny`）画往左靠、牌子收紧，改牌子、红点时 568 宽最容易碰在一起。

## 分支和目录

- `main`（目录 `garden-guard/`）：线上版本，只收合并过来的 PR。
- `miniapp/2.0`（目录 `../garden-guard-miniapp/`）：2.0 大版本开发（对战羁绊、卡牌成长、数学小课堂、零花钱、地下城 + 爬塔、自走棋），
  计划见 `docs/design/2026-11-29-2.0全部任务计划.md`，出图见 `docs/design/2026-11-29-2.0出图提示词.md`。小程序版本号从 2.0.0 开始。
- `miniapp/1.1`：1.x 线上版本的小程序分支，停在 1.4.1，只修线上 bug（修完合进 `main`，再 `git merge` 进 `miniapp/2.0`）。
- 部署脚本 `deploy/upload.sh` 会上传**当前目录**的内容，不认分支，所以平时只用 `deploy/release.sh` 发布，它会确认是 main、没有漏提交的。

## 发布

- 别的 AI 工具读的是 `AGENTS.md`（一页短的）：流程、要先问用户的事、不能碰的文件变了，那边也要改。别把它写长，Codex 默认只读 32KB。
- **流程（2026-12-26 用户定，全文 `docs/发布流程.md`）**：分支 → PR → GitHub 自动检查 → 手机开发版试玩 → 用户说「合并」才合并 → 用户说「发布」才跑 `./deploy/release.sh 版本号 --go`（不写 `--go` 只检查）。**不直接提交、推送到 main**（推送有拦截，新电脑跑一次 `./scripts/install-hooks.sh`）。「合并」「发布」每次都要用户亲口说。
  · 发布命令只发 main 上检查过的代码，顺序是服务器 → 小程序上传 → 打版本号；发错了 `./deploy/release.sh --back` 换回上一版。体验版还是用户自己在微信后台选。`upload.sh` 不再单独用。
  · **每次 main 正式发布，都要更新 Wiki 并发到外网**（2026-12-27 用户定，跟着「发布」走，不用另外问）：文章在发布前改好进 PR，发布成功后在 main 主目录重新生成、检查、`./deploy/wiki.sh`，步骤见 `docs/发布流程.md`。
  · 仓库改成私人以后（公开时 GitHub 照旧全跑）：GitHub 只跑快检查，界面、加载、试玩在电脑上跑 `./scripts/check-all.sh`，没过合并不了、发布不了。
  · 推送前本机只查密钥（连中间每个提交）和动过的样式，整套快检查在 GitHub 上跑，推完要看结果（27-1-1，钩子 `scripts/install-hooks.sh`，自测 `scripts/test-hooks.sh`）。
    还没合并的代码要跑一大堆自测、量难度、截图，别占本机：单子写好跑 `scripts/selftest-push.sh 名字 单子文件`，在 GitHub 上分几台同时跑，见 `docs/功能/自测搬到GitHub.md`。新图推之前要用眼睛看过，推上去就公开了。
  · 自动检查是 `.github/workflows/check.yml`；加了新的 `bg-xxx.mjs`，要写进 `scripts/test-play.mjs` 的 `GROUPS` 或 `SKIP`，不然会报错。
    自测收尾（关浏览器、关服务、删临时文件夹）一律用 `scripts/tidy.mjs`：等它真的退出再删，删不掉只提醒，不改检查结果。
    自测、模拟、录像要同时开几个进程，一律用 `scripts/pool.mjs` 的 `parts` / `each`，别自己 `spawn`（12-31，电脑内存用光崩过一次）：本机同时最多 2 个（`JOBS=几` 改），内存空闲不到 40% 就等（`MINFREE=几` 改），整台电脑只让一组跑（占一个本机端口当锁，进程没了自动让出）；GitHub 上照旧多开、不用锁。套着跑不会自己等自己。自测 `node scripts/test-pool.mjs`。
    少写硬盘（TAI-88）：脚本自己开浏览器写 `...lean()`，临时文件夹用 `newDir` / `own`，录像用 `film()` 直接送给 ffmpeg、不存一格一格的图，生成的文件用 `put()`（没变不写）。没守 `test-disk.mjs` 会报（在 `check.sh` 里）；怎么写、怎么量见 `scripts/mini-test/README.md`「少写硬盘」。不许为了省写入减检查、降画质。
    假小程序环境 `bg-lib.mjs` 的图要真的画那一下才解开，只读文件头拿宽高（以前一个进程 1.5 GB，大半是没人画的图）。新图片格式要在它的 `sizeOf` 里加。
    GitHub 的机器慢好几倍：自测别「等 0.4 秒就看」，要等到东西出现（最多等几秒）；没过的会自动单独再跑一次，写着「第二次才过」的要去改。一个自测超过一分钟就拆开。
- 发布前先跑 `./scripts/check.sh --ui` 和 `scripts/mini-test/` 的 `bg*.mjs`，都没有 ✗ 再发。
- 更新说明：这次有孩子能感觉到的新功能，就在 `public/js/changelog.js` 的 `NEWS` 最上面加一条（id 用这次的小程序版本号，date 用发布日期，每条一句孩子看得懂的话）。
  孩子打开时会弹一次「小园丁更新啦」，档案页「更新说明」里能看到全部历史。只修 bug 的版本不用加
- 只传图给手机开发版试（不部署）：`python3 scripts/ship-sprites.py`（约 10 秒，`--dry` 只看；图已经传过、只是名单漏了用 `--list`，只核对、不传）。换了同名图没进名单，`check.sh` 的「开发版换图名单」会报。新名字的图直接传；和线上同名的传到 `/sprites/_next/`，名单在 `miniprogram/next-list.js`，只有手机开发版去那里拿，孩子的体验版不受影响。**别再直接 rsync 盖同名图**：线上代码是旧的，走路图、子弹、卡框会切歪。样式里写死的图走不了这条路，换图要换名字（如 `ui/zcard2_*`）。正式部署前先 `--clear` 清空名单（部署会把 `_next` 清掉）。
- 发布前把 `public/sw.js` 里的 `CACHE` 版本号加一（`release.sh` 会查）。
- 小程序：微信开发者工具打开仓库根目录 `garden-guard-miniapp/`（AppID wxdf6bd0d1898a1782，配置里已指向 `miniprogram/`）→ 上传 → 后台设为体验版（不需要审核）。
  开发者工具里小程序连本机测试服务器 `http://localhost:8788`（在本目录运行 `PORT=8788 node server.js`，数据在本目录 data/，和真实数据分开）；
  手机上连 `https://mylearing.site`（注意拼写少一个 n）。ICP 备案已通过，小程序后台已把它加进 request / downloadFile 合法域名。
  手机上的体验版和正式数据是同一份：本机有没同步过的旧数据时，第一次连上会先问「用家里的数据 / 两份合并」，不会直接合并（`store.js` 的 `firstSync`）。
  **手机上的开发版是测试模式**（2026-12-07，`miniprogram/platform.js` 的 `isTest`）：数据单独存一份在手机上、不同步，和体验版隔开；
  第一次打开从家里拷一份当起点（只读），设置里能「从家里拷数据」重拷、「体验包」全解锁；合作对战关掉（房间在正式服务器上）。
  开发环境（开发者工具、手机开发版）每日对战不限局数（`isDev`）。

## 差异清单（小程序里和网页版不一样的地方）

- 导航栏：小程序自己画（`app.json` 的 `navigationStyle: custom`），顶栏的头像 / 阳光 / 设置放进微信标题那一行，不显示等级；
  尺寸由 `miniprogram/dom/bom.js` 的 `calcNav` 算成 `--nav-h` 等变量，样式在 `miniprogram/pages/web/web.wxss` 末尾。
  新加贴着屏幕顶的固定 / 吸顶元素时，要在那里补一条让出 `--nav-h` 的规则
- 屏幕方向：小程序平时只有竖屏（`app.json` 的 `pageOrientation: portrait`），花园行动里会真的转成横屏（`setLand`）；网页版平板、电脑横竖都行
- 摄像头识别动作：网页版用 MediaPipe（`learn/cam.js`），小程序用微信自带的人体识别（`miniprogram/learn/motion/cam.js` + `engine.js`，同步时 `lib/cam.js` 指过去），接口一样；冒险和日常运动共用流程 `learn/camplay.js`（2026-12-23 在试验页真机试过，开合跳、深蹲、举手都准；游戏里还没在真机上玩过）。
  · 小程序的 `<camera>` 不在迷你 DOM 里，单独放在 `pages/web/web.wxml` 末尾，由 `platform.js` 的 `camHub` 管（一页只能有一个）；开发者工具、电脑版微信里 `canCamera` 是 false。
  · **手机小程序没有手动计数**（2026-12-24 用户要求去掉，`platform.js` 的 `canManual`）：打不开摄像头就说清楚、让去开权限；网页版还留着，开发者工具里也留着，方便试玩。
  · 竖屏时摄像头画面分三种大小（12-23 第二版，`camplay.js` 的 `camBox`）：开始前 `big` 铺满宽度、玩的时候 `small` 缩进底下操作台（`.cam-pad`，次数和动作图也在这里）、走出画面 `lost` 放大到战场中间。战场不给摄像头让地方，左右铺满；横屏（只有网页版）还是右下角小窗。
    画布可能盖在摄像头上面：游戏每帧画完要调 `play.veil(ctx, w, h)`，它在画布上给放大的画面挖洞。画面刚变大小的头 2 秒不判「画面断了」，断画面也不放大，免得来回跳。
  · 提醒用说的（`learn/camsay.js` 的 `camSay('back')`，一共 115 句，体育老师的声音）：改了词跑 `node scripts/gen-voice-cam.mjs`，把 `public/sprites/voice/cam/` 传服务器。新提示先想能不能说，别再给字单独留一条。
  · 自测 `node scripts/mini-test/bg-cam.mjs [adv|ex|side|manual|fold]`（假摄像头，真的玩一关）。
  · 动作识别试验页（2026-12-23）：`miniprogram/learn/motion/`，只在**开发版**的「设置」里有入口（`platform.js` 的 `openMotionLab`）。用微信自带的人体识别（前置 `<camera>` 取画面 → `VKSession.detectBody`），看数得准不准、快不快；和游戏共用 `engine.js`。
    计数规则 `public/js/learn/pose.js` 网页版和试验页共用；试验流程和结论在 `motion/bench.js`。自测 `test-pose.mjs`、`test-motion-page.mjs`（都在 `check.sh` 里）；真机录的动作数据用 `node scripts/test-pose.mjs --replay 文件` 重放调规则。
    12-24 加了冒险困难 / 噩梦要用的四个新动作 `knee` 高抬腿、`side` 侧弓步、`cross` 手碰膝、`rise` 蹲起举手：冒险困难 / 噩梦在用。12-24 晚真机（Redmi）试过：高抬腿、侧弓步、手碰膝 10 个数到 10 个。都用肩到髋的长度当尺子；左右腿偶尔会认反，所以直接换腿要看两帧。一关混着几种动作时（抬膝和碰膝、深蹲和蹲起举手长得像），`makeMultiCounter` 分不开，所以关卡里不把它们放一起。
    深蹲、蹲起举手 12-24 晚重写（`pose.js` 的 `squat`）：真机上一蹲下去就看不清腿（「看得见」只有 42%），一个都数不到。现在看胯和肩膀降了多少，不看膝盖角度（正面并着腿蹲看不出弯），蹲下去看不清也接着数；结果表下面会写哪个部位看不清。重写以后真机试过，深蹲、蹲起举手都很准。
  · 语音教练（12-24）：`learn/camcoach.js` 决定什么时候说哪句（准备 → 三二一 → 往下蹲 → 没到位的提醒 → 很好，起来 → 完成几次），词在 `camsay.js` 的 `COACH_LINES`。日常运动和试验页都用；冒险一关混着几种动作时只说换什么动作。孩子做得快就只报数，不插话。
    隐私指引里写了「画面只在手机上处理，不上传、不保存」：这个目录里不许出现联网、存文件、写剪切板的代码（自测会查）。开发者工具里认不了人，只能看样子。
- 系统通知：小程序里没有，按钮还在但不出声（「读给我听」的小喇叭 2026-11-22 已从两边删掉）
- 导出备份：网页版是下载文件，小程序里是复制到剪贴板
- 安卓返回键：网页版先关弹框；小程序里会直接退出页面
