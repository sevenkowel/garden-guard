# scripts/ 工具说明

都在仓库根目录运行。部署脚本不会把 `scripts/` 传到服务器，小程序包里也没有。

这一页是目录（12-27 重排）：每个脚本一句话，多数取自文件开头的注释；怎么用、什么时候用，在 `CLAUDE.md` 里搜文件名。

- 加了新脚本，在下面对应的一组加一行。
- `mini-test/`：小程序自动化测试和假人试玩（`bg-*.mjs`），说明见 `mini-test/README.md`；自测用的开发工具（esbuild、eslint……）也装在那里：`npm ci --prefix scripts/mini-test`。
- 这些脚本的路径在 `CLAUDE.md`、文档里到处写着：**不要改名、不要挪位置**。

## 自测

提交前跑 `./scripts/check.sh`（约 6 秒，里面是下面这些 `test-*` 加上代码写法检查）；改了界面跑 `check-ui.mjs`；假人试玩是 `test-play.mjs`，它跑的是 `mini-test/` 里的 `bg-*.mjs`。

| 脚本 | 做什么 |
|---|---|
| `check-ui.mjs` | 界面检查：字号、对比、点击范围、木框、超出屏幕、报错；后面写页面名只查那几页 |
| `check.sh` | 一键自测；加 `--ui` 连界面一起查 |
| `tale-fx.mjs` | 木剑传说招式特效自测（12-26）：node scripts/tale-fx.mjs [宽x高] [输出目录]，每个招、每样东西、怪的每种动作按时间拍 6 格拼成一排，还查打中之前有没有先出数字。 |
| `tale-map.mjs` | 看木剑传说的地图铺成什么样：node scripts/tale-map.mjs [地图] |
| `tale-shot.mjs` | 木剑传说真画面自测（12-26）：node scripts/tale-shot.mjs [宽x高] [输出目录]。 |
| `test-adv2.mjs` | 冒险困难 / 噩梦的关卡（12-24）：每一关动作搭配对不对、次数合不合适、图和台词语音齐不齐。node scripts/test-adv2.mjs |
| `test-bank.mjs` | 阳光银行自测（12-26）：node scripts/test-bank.mjs。老利息一个不差、按天长、种 / 收 / 挖、两台设备同时收、零花钱额度攒几周、会不会发太多 |
| `test-bigstore.mjs` | bigstore.js 自测（node scripts/test-bigstore.mjs）：假的 wx 存储（一个键超过 1MB 字节就报错，和手机一样），看大字符串能不能存进、读回来一样、中途失败不坏 |
| `test-bridge.mjs` | 造桥自测（约 3 秒，在 check.sh 里）：每一关程序自己的桥过得去、给的材料够搭、一根没搭好也塌得了（只铺路过不去），关和关不一样 |
| `test-courses.mjs` | 核对课表、题目、离线素材，再用和课堂相同的回调走完每一份五步教案。 |
| `test-evo.mjs` | 小芽大进化的规则自测（约 2 秒，在 check.sh 里）：翻牌、锁定、回血、绝招、怪和 Boss 都来过、数字没算坏。node scripts/test-evo.mjs |
| `test-learn.mjs` | 课堂出题自测：node scripts/test-learn.mjs [每个出题器跑几遍]。 |
| `test-medal.mjs` | 每个成就都有自己的勋章图（public/sprites/medal/<key>.webp），也没有多出来的图；名字不重复 |
| `test-mini-paths.mjs` | 小程序里每个引用的文件都要存在（12-22：路径写错时网页版正常，小程序一打开那个功能就报错） |
| `test-motion-page.mjs` | 动作识别试验页自测（2026-12-23）：假的微信接口（摄像头、人体识别），把页面从打开到出结果跑一遍。 |
| `test-names.mjs` | 查没定义的名字、导入导出对不上（12-22 拆 arena.js / app.js 时写的：搬代码最容易漏，网页要跑到那一行才报错） |
| `test-offline.mjs` | 离线清单自测（12-22）：public/js 里每个脚本都要在 sw.js 的 CORE 里（漏一个，发新版后没联网就打不开那一页），清单里的文件都要存在 |
| `test-paper.mjs` | 试卷错题自测：node scripts/test-paper.mjs（不连真的识别服务，不花钱）。服务器接口（假的识别服务顶上）+ 专练出题 + 补分规则 |
| `test-play.mjs` | 试玩自测一起跑（12-26）：假人把每个游戏、每个页面真的走一遍，就是 scripts/mini-test/ 里的 bg*.mjs |
| `test-pose.mjs` | 动作计数自测（2026-12-23）：用模拟的人做动作，看数得对不对。node scripts/test-pose.mjs |
| `test-raid-base.mjs` | 花园行动局外规则自测（12-22）：node scripts/test-raid-base.mjs。 |
| `test-raid.mjs` | 花园行动出题自测：node scripts/test-raid.mjs [每种场景出几题]。五个年级 × 数学 / 语文 × 换弹 / 开锁，查题目在画布上能不能画、能不能答对 |
| `test-safe.mjs` | 不该进仓库的东西（12-26，在 check.sh 里）：密钥、孩子的数据、太大的文件。只看 git 管着的和准备提交的 |
| `test-safe-links.mjs` | 密钥检查的自测（12-31，约 1 秒，在 check.sh 里）：临时仓库里放文件夹链接、文件链接、断掉的链接，要能走完；放了假密钥照样拦下 |
| `test-sync.mjs` | 增量同步自测（2026-12-12 夜）：起一个临时服务器（临时数据目录、随机端口），模拟老客户端、新客户端、从备份恢复 |
| `test-tale.mjs` | 木剑传说自测（12-26）：node scripts/test-tale.mjs。剧情对不对得上、东西走不走得到、让电脑假扮孩子从头打到尾，三种打法各走一遍 |
| `test-tower.mjs` | 用心闯塔自测（12-26）：node scripts/test-tower.mjs [每座爬几次]（约 3 秒，在 check.sh 里）。 |
| `test-wiki.mjs` | 把 Wiki 每一页都打开一遍，查：打不开、坏链接、少图、手机上超出屏幕（约 20 秒）：node scripts/test-wiki.mjs [index.html 在哪个文件夹] |
| `test-workshop.mjs` | 花园工坊自测（12-25）：node scripts/test-workshop.mjs。材料、本领账、先做哪件、门票、特制枪、节奏、特制枪和普通枪的伤害 |
| `test-wxss.sh` | 小程序样式能不能编译（12-25）：有一条它不认的写法（比如 a > b ~ b），整个小程序就白屏。 |

## 发布同步

改了 `public/` 以后同步到小程序、打包、出二维码、合并、收拾分支。真正的发布命令在 `deploy/release.sh`。

| 脚本 | 做什么 |
|---|---|
| `build-mini-css.mjs` | `sync-core.sh` 调用：网页样式转成小程序的 `web.wxss` |
| `gen-tree-wxml.mjs` | 生成小程序的递归模板（一般不用再跑） |
| `install-hooks.sh` | 装一道推送前的拦截（12-26）：main 只能走 PR 合并，不能直接推。换新电脑、重新下载代码后跑一次 |
| `merge.sh` | 合并一个 PR（12-27）：GitHub 上的自动检查全绿才合并，有红的、还在跑的就不合。用户说「合并」以后才跑 |
| `mini-cjs.mjs` | 把 esbuild 转出来的 CommonJS 改成微信认的样子（12-26）： |
| `mini-frames.py` | 小卡用的卡框（12-25）：卡只有六七十像素宽时，原来的名牌里面只有 11 像素高，字会顶出框。 |
| `mini-qr.sh` | 打包并出开发版二维码 `dev-qr.png` |
| `pack-mini.mjs` | 小程序打包：复制一份压缩好，预览、上传用；`--check` 只看各包多大 |
| `ship-sprites.py` | 只传图给手机开发版试（不部署）：python3 scripts/ship-sprites.py（约 30 秒；加 --dry 只看要传什么） |
| `sync-core.sh` | 把 `public/js` + `public/styles.css` 同步进 `miniprogram/web/`；`--check` 只检查两边是否一致 |
| `sync-web.mjs` | `sync-core.sh` 调用：复制 js，做小程序必须的几处替换 |
| `tidy.sh` | 收拾分支和文件夹（12-27）：列出已经合并进 main 的本地分支，和它们占着的 worktree 文件夹 |

## 模拟调难度、出关卡

假人自动玩几百局看通关率，或者让程序出关卡、先验一遍有解。改了数值、关卡要跑对应的那个。

| 脚本 | 做什么 |
|---|---|
| `gen-box.mjs` | 推箱子出关卡（12-25）：随机屋子 → 从「箱子都在圈上」倒着拉，挑推得最多的摆法，再正着解一遍确认能过 → 写进 public/js/play/box-lv.js |
| `gen-bridge-plan.mjs` | 造桥「看搭法」的备选桥（12-26）：每一关找三座样子不一样的桥，打印出来，再由人配上讲解写进 public/js/play/bridge-plan.js |
| `gen-bridge.mjs` | 造桥出关（12-26）：每一关先由程序自己搭一座过得去、又省材料的桥，再按它用掉的多少定给孩子几根。 |
| `gen-dun-jump.mjs` | 雾海传说试玩「跳级」穿什么（12-30）：编的孩子从 1 级真的打到 60 → 每个职业每一级挑胜率、用时最居中的那个 → public/js/dun/jump.js。三步，写在文件开头，一共约 15 分钟 |
| `gen-duo.mjs` | 辣椒和冰豆的房间（12-26）：随机摆 → 电脑真的解一遍（一个人换着操作也走得通、每样机关都用得上）→ 挑好的写进 public/js/play/duo-map.js |
| `gen-tower.mjs` | 摆塔（12-26）：node scripts/gen-tower.mjs [第几座…]（约 1 分钟，15 座一起摆）→ public/js/play/tower-lv.js |
| `sim-chess.mjs` | 棋局难度模拟：node scripts/sim-chess.mjs [怪硬多少，不写用游戏里的] [几毫秒点一次大招]。 |
| `sim-dgrun.mjs` | 动作地下城的难度模拟：node scripts/sim-dgrun.mjs [每格几趟] [反应毫秒] [走神的比例] |
| `sim-evo.mjs` | 小芽大进化：假人试难度（12-26）。node scripts/sim-evo.mjs [每样几局，平常 12]，每样一个进程一起跑，约 40 秒 |
| `sim-raid.mjs` | 花园行动自动跑局（12-25）：node scripts/sim-raid.mjs [每种跑几局=60] [--js 代码目录]，几份同时跑，约 40 秒 |

## 配音和音乐

语音和音乐。**用豆包配音的要花钱**，先加 `--dry` 看要生成多少；小游戏的曲子和音效是脚本自己算出来的，不花钱。

| 脚本 | 做什么 |
|---|---|
| `check-boss-voice.py` | 每个 Boss 的声音像不像：量音高、亮不亮、说话快慢，找出听着差不多的两个。python3 scripts/check-boss-voice.py |
| `doubao-tts.mjs` | 豆包语音合成 3.0（云端）的公用小模块（2026-12-13）：台词 gen-voice-lines.mjs、英语 gen-voice.mjs、中文读题 gen-voice-zh.mjs 都用它 |
| `gen-bgm.mjs` | 生成各地图的背景音乐（2026-12-13）：火山方舟 Seed-Audio 1.5（doubao-seed-audio-1-5），按文字描述生成原创纯音乐 |
| `gen-voice-cam.mjs` | 生成运动时的语音提醒（2026-12-23）：public/js/learn/camsay.js 里的词 → public/sprites/voice/cam/<名字>.mp3，要传服务器 |
| `gen-voice-lines.mjs` | 生成植物、Boss、新怪物（12-14）台词的语音（2026-12-13 第二版：豆包语音合成 3.0，云端） |
| `gen-voice-zh.mjs` | 生成课堂中文读题的读音（2026-12-08）：public/sprites/voice/zh/<段>.m4a，再写 public/js/learn/zh-voice-list.js |
| `gen-voice.mjs` | 生成课堂英语的读音：public/js/learn/english.js 里所有单词、句子 → public/sprites/voice/en/<名字>.m4a |
| `play-listen.py` | 小游戏音乐、音效的试听页：python3 scripts/play-listen.py → public/_mock/小游戏试听.html（本机打开，不进仓库） |
| `play-tunes.py` | 小游戏的背景音乐和打击音效（12-26，用户要：每个游戏有自己的，像经典老游戏机；每一关还要有区别）。全部自己作曲、现算的，不用原版游戏的旋律和录音 |
| `slice-sfx.py` | 切水果的声音（12-26，用户要一刀两个、三个、碰炸弹都不一样）：全部现算的原创声音，不用别人的录音。 |

## Wiki

小园丁 Wiki（说明书）的生成、检查、对比页。发布步骤见 `docs/发布流程.md`。

| 脚本 | 做什么 |
|---|---|
| `compare-redo.html` | （没写说明） |
| `compare-redo.py` | 12-25 夜里 416 张新图的新旧对比页：python3 scripts/compare-redo.py [名字…]（不写就切全部，约 1 分钟；只改页面加 page） |
| `compare-redo2.html` | （没写说明） |
| `redo-keep.json` | （没写说明） |
| `wiki-cards.mjs` | 素材库里的「卡片和边框」：node scripts/wiki-cards.mjs（约 20 秒），拍完再跑 node scripts/wiki.mjs |
| `wiki-clips.mjs` | 素材库（scripts/wiki.mjs）里的动效：node scripts/wiki-clips.mjs [atk/ult] [植物…]（不写就全录：190 株普攻 + 觉醒大招，约 3 分钟） |
| `wiki-docs.mjs` | Wiki 的文章和玩法数据（2026-12-26，scripts/wiki.mjs 用）：docs/wiki/*.md → 网页； |
| `wiki-page.html` | （没写说明） |
| `wiki-review.mjs` | 素材库的评审结论（scripts/wiki.mjs 读）。 |
| `wiki-shrink.py` | 发布 Wiki 前把截图压小（服务器带宽小，每秒约 360KB）：python3 scripts/wiki-shrink.py <整理好的文件夹> |
| `wiki-site.mjs` | 把 public/_mock/wiki 整理成能放到外网的一份（deploy/wiki.sh 用）：node scripts/wiki-site.mjs <wiki 文件夹> <放到哪> |
| `wiki.mjs` | 小园丁 Wiki（2026-12-25 素材库，12-26 加了使用说明、功能、小游戏、素材玩法、规范）：node scripts/wiki.mjs（约 5 秒）→ public/_mock/wiki/index.htm… |

## 出图切图、生成数据

把 `art-inbox/`（AI 原图，不进仓库）里的图切好、抠底、压成游戏用的图，或者用现成素材拼图；还有几个生成数据文件的。要用到的 Python 包见仓库根目录的 `requirements.txt`（`pip3 install -r requirements.txt`）。

| 脚本 | 做什么 |
|---|---|
| `art_bg_remove.py` | 近白底的角色图 → 透明 PNG |
| `art_contact_sheet.py` | 扫 `art-inbox` 生成 `review.html` 审图页 |
| `art_crop_watermark.py` | 裁掉出图工具右下角的水印，比例不变 |
| `art_layout_guide.py` | 生成 3:4 底图的布局底稿（坑位由代码画，不让 AI 画） |
| `art_mock_battle.py` | 按坑位 json 合成一张模拟对战画面，验证锚点和缩放 |
| `art_optimize.py` | `art-inbox` 成品归一化到固定画布，压成 webp，写 `manifest.json` |
| `art_picker.py` | 选人页（花园门口）的图：`art-inbox/picker/` → `public/sprites/picker/`（背景缩图、光圈黑底转透明、前景叶子抠白底） |
| `art_plants_batch.py` | 植物卡批次流水线：抠底 → 归一化 512×512 → 审图页 |
| `art_recolor.py` | 同一家族颜色分不开时，把主体色推向指定色相 / 明度 |
| `art_scene_check.py` | 粗查场景图：路径弯曲幅度、土坑数量和位置 |
| `art_slot_check.py` | 对照坑位 json 逐个检查坑还在不在 |
| `art_white_edge.py` | 检测抠图后留下的「贴纸白边」 |
| `battle-sides.py` | 每日对战地图两边的风景（2026-12-25，平板、电脑宽屏铺满用） |
| `bridge-art.py` | 造桥的图（12-26，任务单 55）：python3 -W ignore scripts/bridge-art.py  → public/sprites/play/bridge_*.webp，再跑 ship-play.p… |
| `clean-icon.py` | 图标（白底 / 棋盘格）→ 512×512 透明 PNG；`--keep-extras` 保留爱心、闪光这类小装饰 |
| `clean-plant.py` | 植物卡：棋盘格假透明 / 白底 → 透明，压成 384 的 webp |
| `clean-skin.py` | 皮肤和攻击特效 → `public/sprites/skins/` 的 webp |
| `cls-art.py` | 小节课（public/js/cls/）的图：python3 scripts/cls-art.py [名字…]（约 3 秒） |
| `dig-art.py` | 青青世界（试玩版）的贴图和小图：用现成素材缩成像素风。跑法：python3 scripts/dig-art.py |
| `dig-map.py` | 青青世界「地图」那一页的图：三条底（天上、地面、地下）用方块贴图拼，12 枚地标徽章和大厅海报从任务单 46 切。 |
| `dig-view-icons.py` | 青青世界镜头三个按钮的图（拉近、拉远、锁）：用现成素材拼，不新画。python3 scripts/dig-view-icons.py |
| `doubao-banner.py` | 对战大字横幅的美术字：清单和接入（2026-12-19） |
| `doubao-fx.py` | 对战子弹 / 打中效果小图：清单和接入（2026-12-19） |
| `doubao-ship.py` | 把 art-inbox/2026-12-13-monsters 里验收过的图做成游戏用的 webp（2026-12-13） |
| `font-subset.py` | 把游戏字体拆成小程序用的界面包 + 扩展包（`public/sprites/fonts/`）；界面里加了生僻字时重跑，需要 `fonttools`、`brotli` |
| `game-digits.py` | 给游戏字体（站酷快乐体，OFL 许可允许修改）换一套圆头数字：0～9 和 L v . / + - × % : ,（还有「Boss」用到的 B o s） |
| `gen_chinese.py` | 用法：python3 scripts/gen_chinese.py public/js/learn/chinese-data.js（要先 pip3 install pypinyin） |
| `hero-parts.py` | 主角拆零件（方案 docs/design/2026-12-26-主角动作重做方案.md）：python3 -W ignore scripts/hero-parts.py [看] [boy_set_nut…]（全部约 30… |
| `home-sides.py` | 首页花园两边的风景（2026-12-25，平板竖屏、窄一点的电脑窗口用） |
| `howto-scenes.py` | 「怎么玩」四步图解的小场景（2026-12-23）：全部用项目里现成的图拼，一步一张，480×320。 |
| `icon_key.py` | 图标（品红幕布出图）→ 透明 PNG，不会误伤图标里的白色高光 |
| `icon_review.py` | 图标质检（尺寸、透明、幕布残留、占位）+ 验收拼图 |
| `map3_layout.py` | 对战地图第 3 版（2026-12-19）：先设计路线和坑位，再出草图给豆包照着画 |
| `map3_routes.py` | 对战地图第 3 版：周二到周日 6 张图的路线草图，每张两种走法给用户挑（2026-12-19） |
| `me-hall.py` | 档案大厅的海报：用现成素材拼成 public/sprites/me/hall_<名字>.webp。 |
| `night-home.py` | 首页花园的夜景：拿白天那两张画调成月光下的样子，窗户、火把、温室亮灯。 |
| `page-bg.py` | 页面底图「林荫」（2026-12-25 用户选的 B 版）：把草地原图换成深青绿，小花压暗，四边再深一点 |
| `play2-real.txt` | （没写说明） |
| `play2-stand.py` | 小游戏第二辑（12-26）的顶替图：正式图没到之前，用现成素材拼出同样排法的图，先让游戏跑起来 |
| `pup-parts.py` | 小角色拆零件（坚果矿工、小鸡、滚滚雪球、辣椒和冰豆、木剑传说走地图的主角）：python3 -W ignore scripts/pup-parts.py [nut chick snow_a snow_b fire ice … |
| `quiet-cards.py` | 列表里用的「安静版」卡框：框不动，把窗口里又亮又艳的底色调成浅底（12-25 用户说一屏全是亮黄太刺眼）。 |
| `raid-op-guns.py` | 花园行动的干员立绘：python3 scripts/raid-op-guns.py（约 10 秒） |
| `raid-spot-art.py` | 花园行动随机探索用的两张图（12-25）：python3 scripts/raid-spot-art.py |
| `raid-walk.py` | 花园行动走路图、图标（12-22）：art-inbox/2026-12-22-walk/ 里的白底图 → 去底、按连通区域找出每个小人、同一个缩放、脚底对齐、合上 5 把枪 → webp |
| `say-button.py` | 木头圆钮的喇叭（icons/ui_say.webp）：和 ui_close、ui_back 一套。 |
| `ship-1225.py` | 12-25 codex 重画的图（任务单 9～20）接进游戏：python3 scripts/ship-1225.py [名字…]（不写就切全部，约 1 分半） |
| `ship-adv2.py` | 冒险困难 / 噩梦的图（2026-12-24，codex 画，任务单 8）：art-inbox/2026-12-24-adv2/ → public/sprites/ |
| `ship-awaken.py` | 把觉醒新图切好、抠底、转 webp（2026-12-22）。 |
| `ship-bank.py` | 阳光银行（12-26，codex 画，任务单 44）：art-inbox/2026-12-26-bank/ → public/sprites/bank/*.webp |
| `ship-dgfx.py` | 地下城技能特效、掉落的光、旋转的人（2026-12-23，codex 画）：art-inbox/2026-12-23-dungeon/ → public/sprites/dungeon/{fx,hero}/ |
| `ship-evo.py` | 小芽大进化的图（12-26，任务单 55）：python3 -W ignore scripts/ship-evo.py。 |
| `ship-fill.py` | 任务单 54（2026-12-26 晚）：旧特效 8、旧装备 10、青青世界地图底 3。 |
| `ship-gameplants.py` | 小游戏限定植物的图接进游戏（任务单 40、51，原图在 art-inbox/2026-12-26-gameplants/）；点名时别的植物也能切 |
| `ship-gear.py` | 坦克、坦克 Boss、三种炸弹（12-26，任务单 41）：art-inbox/2026-12-26-gear/<名字>.png → public/sprites/play/<名字>.webp，切完再跑 ship-pla… |
| `ship-hill.py` | 登山越野车、辣椒和冰豆（12-26，任务单 49）：art-inbox/2026-12-26-hill/<名字>.png → public/sprites/play/，切完把名字写进 play2-real.txt，再跑 s… |
| `ship-lab.py` | 实验室坩埚房（12-26，codex 画，任务单 31）：art-inbox/2026-12-26-lab/ → public/sprites/lab/room_*.webp |
| `ship-lobby.py` | 游戏大厅海报：art-inbox/2026-12-24-lobby/lobby_<名字>.png → public/sprites/lobby/<名字>.webp。 |
| `ship-lvroad.py` | 等级之路改版的图（2026-12-19，提示词 docs/design/2026-12-19-等级之路出图提示词.md）：接入 public/sprites/ui/ |
| `ship-medal.py` | 成就勋章（2026-12-23，codex 画）：art-inbox/2026-12-23-medal/medal_XX.png（一张 4 枚）→ public/sprites/medal/<成就 key>.webp |
| `ship-moves.py` | 12-20 第 3 版招式 / 大招 / 觉醒 / 宝箱的图：art-inbox/2026-12-20-moves/*.png → public/sprites/battle/*.webp |
| `ship-paper-card.py` | 手绘纸卡 → public/sprites/ui/paper_card.webp（列表行、小格子的九宫格边，见 styles.css「木框只留给外框」）。 |
| `ship-plane.py` | 花园飞行队的图（12-26）：python3 scripts/ship-plane.py [sky/me/elite/shot/ball …]（不写全做，约 20 秒），做完再跑一次 scripts/ship-play.p… |
| `ship-play.py` | 小游戏屋的图（12-25，codex 画，任务单 26～28）：art-inbox/2026-12-25-play/play_<名字>.png → public/sprites/play/<名字>.webp，再把到了哪些… |
| `ship-play3.py` | 坚果挖洞、接水管、往上跳、盖高楼（12-26，任务单 50）：art-inbox/2026-12-26-play3/<名字>.png → public/sprites/play/，切完把名字写进 play2-real.t… |
| `ship-rank.py` | 榜单页的图（12-26）：python3 scripts/ship-rank.py |
| `ship-redo.py` | 怪物重画和技能动效（2026-12-25，codex 画，任务单 9 起）：art-inbox/2026-12-25-redo/ → 先切到 public/_mock/sample9/ 看样子 |
| `ship-road.py` | 摩托、赛车和路边风景（12-26，任务单 45 起）：art-inbox/2026-12-26-road/<名字>.png → public/sprites/play/，切完把名字写进 play2-real.txt（顶替… |
| `ship-room.py` | 收藏屋和安静卡框（12-25，codex 画，任务单 24）：art-inbox/2026-12-25-room/ → public/sprites/ |
| `ship-skin3.py` | 新皮肤（12-26 重做，任务单 32、34～36）：art-inbox/2026-12-26-skin/ → public/sprites/ |
| `ship-sport.py` | 运动界面的图（2026-12-24，codex 画，任务单 6）：art-inbox/2026-12-24-sport/ → public/sprites/adventure/ |
| `ship-topbar.py` | 顶栏木板 ui/topwood.webp + 刻进木板的凹槽 ui/slot_{l,m,r}.webp（长的）、slot_o.webp（圆的）：都从 art-inbox/2026-12-13/seg_groove.png… |
| `ship-woodbars.py` | 分段木槽、底栏木搁板：从原图切左 / 中 / 右三段（art.js 的 slice3）。 |
| `ship_map3.py` | 第 3 版对战地图接进游戏（2026-12-19）：先 trace_battle_maps3.py 描好 traced_<图>.json |
| `shop-hall.py` | 商店大厅的五张海报 + 阳光银行里「换零花钱」的横图（money_top）：用现成素材拼成 public/sprites/shop/hall_<名字>.webp。 |
| `skin-frames-open.py` | 窗口镂空的卡框（2026-12-27）→ public/sprites/cards/fo_<n/r/sr/ssr/ur>[_s].webp：植物专属皮肤的卡面用，场景图垫在后面从窗口露出来（kit.js 的 cardFr… |
| `skin-frames.py` | 穿上新皮肤后的卡面（2026-12-26）：把卡框窗口里的浅底换成这个主题的风景 → public/sprites/cards/th_<主题>_<n/r/sr/ssr>[_s].webp； |
| `ship-skin0101.py` | 皮肤整批重画（2027-01-01）：art-inbox/2027-01-01-skin/out/ → public/sprites/，全用新名字 re_* / th2_* / theme2_* |
| `compare-skin0101.py` | 上面那批的新旧对比页 → public/_mock/皮肤重画/ |
| `skin-posters.py` | 植物专属皮肤（cls/wardrobe.js 那 18 个主题）的海报：用现成的场景和角色拼成 public/sprites/skins/theme_<主题第一件的代号>.webp。 |
| `skin3-keep.json` | （没写说明） |
| `study-hall.py` | 课堂大厅的海报 + 三科页面顶上的横图：用现成素材拼成 public/sprites/study/hall_<名字>.webp。 |
| `tale-art-fix.py` | 木剑传说切图修补（12-26）：python3 scripts/tale-art-fix.py。 |
| `tale-icons.py` | 木剑传说战斗图标（任务单 47）：python3 scripts/tale-icons.py。 |
| `tale-poster.py` | 木剑传说的大厅海报（12-26）：用现成素材拼成一条长的 sprites/lobby/tale.webp。主角都在右半边，左边留给标题。 |
| `task-hall.py` | 任务大厅的七张海报：用现成素材拼成 public/sprites/tasks/hall_<名字>.webp。 |
| `tint-awaken.py` | 觉醒台、觉醒登场的爆光按元素换色：aw_pedestal.webp / aw_burst.webp（紫）→ 同名加 _{fire,ice,earth,light}，只动紫色的地方，石头、草不动。 |
| `tower-art.py` | 用心闯塔的图（12-26）：python3 scripts/tower-art.py（约 3 秒）。 |
| `trace_battle_maps3.py` | 对战地图第 3 版（2026-12-19）：豆包照草图画好底图后，在图上描出真实的路中线，再重新挑坑 |

## 归档

`archive/`：仓库里已经没有任何地方提到的旧脚本（12-27 挪进来的），留着只是备查。它们里面的路径是按原来放在 `scripts/` 下写的，真要再用，先挪回 `scripts/`。

| 脚本 | 做什么 |
|---|---|
| `archive/art_battle_guide2.py` | 每日对战第 2 版地图（2026-12-11）：路更长、来回折返；植物、怪物整体缩小到 0.75（maps.js 的 scale）。 |
| `archive/cutout.py` | 把洋红底的角色图抠成透明 PNG。 |
| `archive/doubao-art.py` | 用豆包 CLI 按出图提示词文档批量出图（2026-12-13） |
| `archive/doubao-redo.py` | 按「重画提示词」文档用豆包 CLI 出图（2026-12-15） |
| `archive/loot-glow.py` | 地下城装备掉落的光（12-23）：picker/glow.webp（地上一圈光 + 往上的柔光）按稀有度换色，上边慢慢淡掉 → dungeon/loot_0～4.webp。 |
| `archive/sample-redo.html` | （没写说明） |
| `archive/sample-redo.py` | 样稿对比页：python3 scripts/sample-redo.py → public/_mock/wiki/样稿对比.html（图都塞在一个文件里，双击就能开） |
| `archive/ship-plant-art.py` | 换外形 / 新植物立绘接入：豆包出的图 → clean-plant.py 抠图压成 384 webp → 量头的位置写进 art.js 的 PLANT_HEAD。 |
| `archive/trace_battle_maps2.py` | 每日对战第 2 版地图（2026-12-11）：按美术图描路的中线 |

`mini-test/archive/`：81 个文件名带日期的一次性脚本（`ui1213c.js`、`nut1216b.js` 这类，当时为了看某一个画面写的），没有任何地方提到。里面的 `lib.js` 只是转到上一层那份，所以挪进去以后还能跑。
