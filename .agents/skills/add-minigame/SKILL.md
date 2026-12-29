---
name: add-minigame
description: 开发用：给小游戏屋加一个新的小游戏（会改代码）。用户说「加一个小游戏 / 小游戏屋再来一个 / 做一个接东西的游戏」时用。给孩子做一关、画一关用 garden-make；加大厅里的大游戏不归这里。
---

# 加一个小游戏

先看公用步骤：`docs/功能/加内容的公用步骤.md`。下面只写小游戏自己的。`<key>` 是代号，英文小写，不能和别的重复。

## 先定好

一句话玩法、怎么赢、怎么输（或不会输）、比什么（分高 / 用时短 / 步数少）、几关、每 10 关换什么花样。**难度靠花样，不靠越来越快。**

## 步骤

1. **游戏本身**：`cp .agents/skills/add-minigame/template.js public/js/play/<key>.js`，这份能直接玩，在上面改。画布工具都在 `play/kit.js` 的 `K` 上，要棋盘看 `board.js`，横着跑看 `side.js`。
2. **名单**：`play/rules.js` 的 `GAMES` 加一行。`need` 几组题解锁、`per` 一局几关、`zones` 每 10 关的名字；别的字段看那几行上面的注释。
3. **入口**：`play/house.js` 的 `LOAD`（怎么下）和 `STAND`（海报没到时的底色和图）。
4. **断网清单**：`public/sw.js` 的 `CORE` 加 `'js/play/<key>.js'`。
5. **海报**：必须有。原图 `art-inbox/2026-12-25-play/play_<key>.png`（主角靠下，左上角留给标题），`scripts/ship-play.py` 的 `POSTER` 加名字，跑 `python3 scripts/ship-play.py <key>`，它会自己登记进 `play/art.js`。别的图叫 `<key>_xxx`；借别的游戏的图写进 `IMGS`。
6. **曲子和声音**：`scripts/play-tunes.py` 的 `G` 加四句旋律、`SE` 加至少两种音效，照旁边的写。`python3 scripts/play-tunes.py --check` 看谱子，再 `python3 scripts/play-tunes.py <key>`。旋律自己编。
7. **自测**：`scripts/mini-test/bg-play.mjs` 加一段 `if (want('<key>')) …`，假人真的玩到赢、再玩到输，挑头、中、尾三关；`scripts/test-play.mjs` 的 `GROUPS` 里挑一片 `bg-play …` 加上 `<key>`。
8. **看情况还要登记**：
   - 比用时、比步数的：`now()` 交 `{ time: 1 }` 或 `{ less, of }`，`bg-race.mjs` 的 `REC`、`WANT` 各加一项。
   - 用摇杆的：`bg-stick.mjs` 第一段的名单。
   - 没有限定植物：`bg-gameplants.mjs` 的 `NONE`；有就再用 `add-plant`。
   - 有大 Boss：`rules.js` 写 `boss`，`house.js` 的 `BOSS` 写名字。
9. **Wiki**：新写 `docs/wiki/games/<key>.md`（小标题照 `high.md`）；`docs/wiki/playhouse.md` 改总数和三张表：几组解锁、一局几关、限定植物。

## 检查

同步以后跑（一次最多两个）：

```
node scripts/mini-test/bg-play.mjs <key>
node scripts/mini-test/bg-tune.mjs
node scripts/mini-test/bg-race.mjs
node scripts/mini-test/bg-gameplants.mjs
SIZE=360x640 node scripts/mini-test/bg-play.mjs <key>
```

看 `out/bg-play-<key>*.jpg`：开局、中间、赢、输。网页里真的玩一次：`PORT=8788 node server.js`，打开 `http://localhost:8788/?nosync`。

## 常见的坑

- **漏了 `LOAD`，`bg-race.mjs` 会一直卡着不结束**，也不报错。
- `STAND` 只管小游戏屋里那张卡；进游戏的加载页要真的海报，没有就报「缺 play/<key>.webp」。
- `K.sfx.名字()` 写错，一放就停住。名字只能是 `SE` 里自己做的，或者 `sound.js` 有的。做了不用也会报。
- 高度每台手机不一样：位置都从 `K.y0`、`K.y1` 现算，宽固定 400。
- `now()` 的分要和 `K.end` 报的一样，不然追赶条和占领对不上。
- 随机用 `rng(关号)`，抢占领时大家碰到的才一样。
- 方向 `K.d4()`：0 上、1 右、2 下、3 左。假人直接塞方向查不出写反，要靠 `bg-stick.mjs`。
- 圆按键画图标，不写汉字；局里不弹题；不替孩子过关。
- 已经上线的关不能改样子，只往后加。
- 老文件一行很长，别在行中间写 `//`，后面会全被注释掉。
