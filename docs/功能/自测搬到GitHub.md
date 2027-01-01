# 自测搬到 GitHub 上跑（TAI-107，2027-01-01）

本机内存紧，重活一次只能跑一个。仓库是公开的，GitHub 的机器不花钱、最多 20 台同时跑，所以还没合并的代码也可以先推过去跑自测。
**这只是自测，过了也不能代替合并前的检查；合并、发布照样要主人说。**

## 怎么用

1. 代码先提交好，写一个单子文件（一行一条命令，长的写前面，不用提交；别写会往外发东西的命令）。
2. 新加的图自己看一遍，没有别的游戏的画面，然后在自己的工作区里跑：`scripts/selftest-push.sh 名字 单子文件 看过图`
3. 打开它打印的网址，「汇总」那一页有每条过没过、用时、最后几十行；截图和全部输出在页面底下的附件里，留 5 天。

自己的分支不会动，推上去的只有一个提交（以最新 main 为底，内容和现在的 HEAD 一模一样，加上单子和流程文件），中间的提交历史不公开。只想看会推什么、不真推：前面加 `DRY=1`。
单子里还能写：行尾 ` # 最多30分`（一条默认最多 15 分钟）；单独一行 `@装 包名`（多装一个 apt 包，ffmpeg、浏览器字体用到时会自动装）。

## 规矩

- 一次最多 12 台：11 台跑单子，1 台跑快检查。12 个位子是所有 selftest 分支共用的，几个组同时推也不会超过，多出来的排队，不会被顶掉。
- 快检查（`./scripts/check.sh`）每次都跑，单子里不用写，也关不掉。
- 算过：退出码 0，而且没有一行以 ✗ 开头。超时、机器半路没了、没轮到，都算没过；最后一行写「跳过」的算「没查」，也是红的。没过不会自动再跑一次。
- 推上去就公开了，收不回来。推之前会查密钥、服务器地址、邮箱、孩子的名字和不能推的文件夹；图只能靠眼睛看。截图附件也是公开的，所以只许用自测里编的存档。
- 随机数种子和本机一样是固定的（`bg-lib.mjs` 的 SEED），同一个提交两边应该跑出同样的结果；不一样就要查。

## 哪些能搬（照 2027-01-01 的 main 分的）

| 哪一类 | 有哪些 | 为什么 |
|---|---|---|
| **能直接搬** | 全部 `bg*.mjs`（带上参数一段一行；`bg-evo` 的 `MS=1` 除外） | 合并检查里天天在 GitHub 上跑 |
| | `check.sh` 里的每一条 `test-*.mjs`，`check-ui`、`check-login`、`test-sw` | 同上 |
| | 假人量难度：`sim-*.mjs`、`boss-stat.mjs` | 只算数，不看机器快慢；时间长，单子里写好「最多几分」 |
| | 只用画布的录像、拼图：`boss-look`、`foe-look`、`fx-look`、`gd-look`、`gd-film`、`od-look`、`od-scene`、`pup-look`、`raid-look`、`tale-look`、`dun-gait` | 不开浏览器；录像的单子里加一行 `@装 ffmpeg` |
| **改一点才能搬** | 写死了 Mac 上 Chrome 位置的：`dun-frames`、`dun-pages`、`dun-play`、`dun-result`、`dun-forge`、`dun-aura`、`dun-awaken`、`dun-pet`、`dun-mob`、`dig-view`、`dig-cam`、`evo-film`、`pal-game`、`gun-new-rec`、`gun3/rec*`、`fist3/shot`、`flashkick/shot`、`tale-fx`、`tale-shot`、`boss-rec` | 改成先看环境变量 `CHROME`（`check-ui` 已经这样写）。还要先开服务的，单子里写成一行：`PORT=8788 node server.js & sleep 2; node …`。字体和 Mac 不一样，只能看动作和布局，不能和 Mac 上的图逐像素比 |
| | `test-login-up`（要以前的版本） | 流程里只拿了最新一个提交，要改成把以前的版本也拿下来 |
| | 和旧代码比的：`OLD=…`、`JS=…`、`RIM=提交号` | 同上；旧代码得是公开过的提交 |
| | 各组写在 `art-inbox/` 里的脚本（`自测全.sh` 这种） | 文件夹不进仓库。把里面的命令一行行抄进单子就行；自己写的检查脚本要先放进 `scripts/` 提交 |
| **必须留本机** | 量快慢的：`fx-fps`、`evo-fps`、`boss-fps`、`dun-mob` 的 `FPS=1`、各种 `MS=1` | GitHub 的机器慢好几倍、快慢不定、没有显卡，量出来没有意义 |
| | 微信开发者工具的 `.js`（`scripts/mini-test/` 里除 `lib.js` 外的四十多个）、`test-wxss.sh`、`mini-qr.sh` | 只有 Mac 上的开发者工具能跑（在 GitHub 上 `test-wxss` 会写「跳过」，等于没查） |
| | 要用没进仓库的页面：`dig-marks`、`dig-monkey`、`rig-look`、`rig-big`、`rig-all`、`rig-still`、`pal-look`、`foe-shot`、`skin-rec`、`dun-look`、小游戏试听页、Wiki 的整站检查 | 页面在 `public/_mock/`，不进仓库 |
| | 手机试玩屋、切图和出图（`ship-*.py`）、新旧图对比 | 要手机，或者要 `art-inbox/` 的原图 |

不许为了搬过去放宽标准、删检查、把没过改成跳过；两边结果不一样，先查是机器不同、随机，还是代码真有问题。

## 推送前的钩子（写好了，**还没装**，等主人点头）

现在不管推到哪个分支，钩子都先在本机跑整套 `check.sh`（`selftest-push.sh` 会自动走排队脚本）。`scripts/install-hooks.sh` 里写好了新的一版：

- **只对 `selftest/**` 生效**：这一次推的全是 `selftest/` 分支，才不在本机跑 `check.sh`；只要夹着一个别的分支，就照旧全跑。推 main 照旧拦下。
- **GitHub 上照样全跑**：钩子先看要推的这个提交里有没有完整的自测流程（`selftest.yml` 里有「快检查」那一步，它跑的就是 `./scripts/check.sh`，和单子无关），没有就照旧在本机跑。快检查没过、没跑完，汇总那一页就是红的。
- **密钥检查留在本机**：`test-safe.mjs`（约 2 秒）没过就不让推，因为推上去就公开了。
- 点头以后：在 main 主目录跑一次 `./scripts/install-hooks.sh`，所有工作区一起生效；推的时候写 `RUN= scripts/selftest-push.sh …` 就不排队了。
