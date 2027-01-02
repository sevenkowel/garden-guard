# 小程序自动化测试

用微信开发者工具 + miniprogram-automator，在开发者工具里自动点、截图。

准备（一次）：

```bash
cd scripts/mini-test && npm install
```

- 开发者工具「设置 → 安全设置 → 服务端口」要开着。
- 本机测试服务器要开着（项目根目录 `PORT=8788 node server.js`），不然图片出不来。
- 跑之前先关掉开发者工具：`pkill -9 -f "wechatwebdevtools.app/Contents"`（脚本会自己打开一个带自动化端口的）。

跑：

```bash
node scripts/mini-test/battle.js      # 对战：开局 → 快进到第 5 波 Boss → 截图 + 画布自检记录
node scripts/mini-test/adventure.js   # 冒险：开第 3 关 → 手动计数 → 截图
node scripts/mini-test/stats.js       # 对战：左边「数据」按钮、长按植物详情
node scripts/mini-test/stats-chess.js # 棋局：长按卡、打的时候「数据」、回合结算（测试账号今天要有学习钥匙）
```

截图在 `scripts/mini-test/out/<流程名>/`（不进仓库）。

写新流程：照着 `battle.js` 抄，`lib.js` 里有

- `open(名字)`：打开开发者工具，返回 `{ mp, page, run, get, call, shot, tapSel, closeModals, wait }`
  - `run(代码)`：在迷你 DOM 里跑网页代码（`document`、`window`、`$`、`btn('按钮文字')` 可以直接用）
  - `get(表达式)`：同上，带回结果
  - `shot(名字, 等多久)`：截图
- `startBattle(t)`：测试模式开一局对战（不检查每日次数），`window.__battle` 可以快进
- `advance(t, 条件)`：快进对战到条件成立（选卡、选坑、怪物提示、知识护盾自动处理）

注意：测试局如果打完了会照常结算，记在本机测试服务器的测试账号上（不影响家里的真实数据）。

## 后台自测（2026-12-22，不开微信开发者工具）

不带参数的脚本会自己分几段跑：本机同时最多 2 段，别的自测在跑、或者内存不够时会先等，屏幕上写着在等什么（`scripts/pool.mjs`）。

- `node scripts/mini-test/bg.mjs`：首页 → 课堂 → 花园行动，两根手指一起按（约 13 秒）
- `node scripts/mini-test/bg-battle.mjs`：快进打一局对战
- `node scripts/mini-test/bg-ults.mjs [植物…]`：觉醒大招各放一遍，看伤害和报错，截图 `out/ults/`（全部约 45 秒）
- `node scripts/mini-test/bg-cam.mjs [adv|ex|side|manual|fold]`：假摄像头 + 假人体识别，真的玩一关冒险、一次日常运动（五段可以同时跑，最长约 45 秒）
- `node scripts/mini-test/bg-skins.mjs`：旧系列皮肤 14 件穿到主人身上打几下，截图 `out/skins/`（约 5 秒）
- `node scripts/mini-test/bg-skinart.mjs [day1|day2|own1…own4|adv]`：2027-01-01 重画的皮肤图、四格子弹真的画出来没有，截图 `out/skinart/`（每段约 1 分钟内）
- `node scripts/mini-test/bg-skingone.mjs`：存档里买过、还穿着已经下架的 68 件，打开各页、打一局都正常（约 15 秒）
- `node scripts/mini-test/bg-dunboss.mjs [看 375x667|死|会|网|字 sword]`：雾海传说里有自己打法的大王（现在是蘑菇爷爷）：要踩的东西挡没挡住、头顶碰不碰血条、各种死法、图没到时打不打得了、提示字对不对（十段一起约 45 秒）。看真画面用 `boss-rec.mjs`（录整场），量内存用 `boss-mem.mjs`，量难度用 `boss-stat.mjs`
- `node scripts/mini-test/bg-dunboss2.mjs [f2|f3] [看 375x667|死 sword|会 sword|网]`：罐子精、树心守卫的同一套检查：石头、花苞挡没挡住、长在走不走得到的地方，每一步被打倒收不收得了尾，三个职业各种等级破不破得了，图没到时打不打得了（一段 10～60 秒，不写就全跑）
- `node scripts/mini-test/bg-dunsky.mjs [s1|s2|s3] [看 375x667|死 sword|会 sword 1|字 sword|网]`：云上古城三个大王的同一套检查：亮羽毛、绿脚印、乌云挡没挡住，绕到钟匠身后看不看得见自己，每一样招、玩法每一步被打倒收不收得了尾（一段 10～60 秒，不写就全跑）
- `node scripts/mini-test/bg-dunboss3.mjs [i1|i2|i3] [看 375x667|死 sword|会 sword 1|字 gun|网]`：雪山大毛怪、熔心巨人、冰火双角兽的同一套检查：冰墙后面、火口、要站的那一边挡没挡住，每一步被打倒收不收得了尾，提示字对不对（一段 10～60 秒，不写就全跑）
- `node scripts/mini-test/bg-dunpier.mjs [w1|w2|w3] [看 375x667|死 sword|会 sword 1|字 sword|网]`：铁钳船长、灯笼鱼婆婆、潮汐之王的同一套检查：三个圆点、灯笼、珍珠挡没挡住，每一步被打倒收不收得了尾，三个职业各种等级破不破得了，提示字对不对，图没到时打不打得了（一段 10～60 秒，不写就全跑）

`bg-lib.mjs` 在 Node 里造一个假的 `wx`，直接跑 `miniprogram/` 的代码，图片从 `public/` 读，`/api` 当作没网。
能查代码报错、引用、点击、多指触摸、缺图，画布会真的画出来（截图 `out/bg-*.jpg`）。画布上手机没有的功能（`roundRect`、圆锥渐变…）已经去掉，用了就报错，名单在 `phone-canvas.mjs`；要量位置用 `ctx._real`。
**查不了**真实排版（wxss）、微信自己的限制、声音、手机性能：发布前还是要开一次开发者工具或真机。

## 少写硬盘（2026-12-31，TAI-88）

自测和录像一天能往硬盘写上百 GB，频繁写会缩短硬盘寿命。新写、改动脚本照这几条来；检查项目、画质不许为了省写入而减。

- **量**：`python3 scripts/disk-use.py 命令 参数…`，最后一行写着这条命令和它开的所有子进程一共写了多少、内存最高多少（只有 Mac 能量）。
- **自己开浏览器**：参数里写 `...lean()`（`scripts/open-chrome.mjs`），不让新资料夹在后台下几十 MB 的模型。别再单独写 `--no-first-run`、`--disable-features`（只有最后一个算数，要多关的写 `lean({ off: ['名字'] })`）。
  查加载、查离线、量帧率、量内存的写 `lean({ keepCache: true })`，不动硬盘缓存，不然结果会变。
- **临时文件夹**：`const dir = newDir('gg-xx-'); const br = own(spawn(…), dir);`（`scripts/tidy.mjs`）。跑完、报错、Ctrl-C、被叫停都会关进程、删文件夹；只有被强行关掉（`kill -9`）才会留下。别用固定的资料夹。
- **录像**：用 `film()`（`scripts/film.mjs`），一格一格直接送给 ffmpeg，不存图。要看单格：`KEEP=1` 全存，`shots: [12, 40]` 只存那几格。排格图用同一个文件的 `sheet()`。自测 `node scripts/test-film.mjs [图的文件夹]`，新旧两种办法逐帧比。
- **假小程序「下到手机上」的图**（`bg-lib.mjs`）是软链接，不复制。往那里写东西一律走假的 `wx` 文件接口，它会先拿掉链接；**别直接 `fs.writeFileSync`，会写进仓库的原图**。
- **自动检查** `node scripts/test-disk.mjs`（不到 1 秒，在 `check.sh` 里）：自己开浏览器没用共用参数、临时文件夹没登记收尾、录像一格一格存盘，都会报，并写着怎么改。单格的图本身就是要的，在文件里写一行 `// 逐帧存盘：为什么`。
- **生成的文件**：内容没变就不写，用 `put()`（`scripts/put-same.mjs`，`sync-core.sh` 在用）。
