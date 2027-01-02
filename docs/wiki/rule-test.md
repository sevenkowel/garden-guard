---
sec: 规范
title: 自测
sub: 改完跑哪个命令
---

提交和发布之前必跑：

```
./scripts/check.sh --ui
```

它会一起查出题、规则、存储、小程序同步，再打开每个页面量字号、对比、按钮大小、木框。

## 改了什么，另外跑什么

| 改了 | 跑 |
|---|---|
| 每日对战 | `bg-battle.mjs`、`bg-lastwave.mjs`（七张地图，白天、夜里、兄弟一起、八种今日规则，都真的打完 10 波）、`bg-enter.mjs` |
| 觉醒大招 | `bg-ults.mjs` |
| 皮肤 | `bg-skin3.mjs`、`bg-skinlook.mjs`、`bg-skinhall.mjs` |
| 限定植物 | `bg-gameplants.mjs` |
| 冒险、摄像头 | `bg-adv.mjs`、`bg-adv2.mjs`、`bg-cam.mjs` |
| 花园行动 | `bg-gun.mjs`、`bg-spots.mjs`、`bg-land.mjs`，再跑 `sim-raid.mjs` 看撤离率 |
| 地下城、爬塔 | `sim-dgrun.mjs` 看难度，`bg-dgman.mjs`、`bg-dgmob.mjs` 看主角和怪的动作 |
| 棋局 | `sim-chess.mjs` 看难度，`bg-chessfx.mjs` 看技能大小 |
| 木剑传说 | `test-tale.mjs`、`bg-tale.mjs`、`test-sun.mjs`（阳光到账） |
| 万象进化 | `test-evo.mjs`、`bg-evo.mjs`、`bg-evogate.mjs`；调难度 `sim-evo.mjs` |
| 青青世界 | `bg-dig.mjs` 查门口和存档，`dig-view.mjs` 查远近、锁和地图，`dig-cam.mjs` 查镜头撞墙，3D 画面要自己看 |
| 花园工坊、派遣 | `test-workshop.mjs`、`bg-exped.mjs`、`test-sun.mjs`（先学一组、游戏阳光、一天封顶 60、旧存档余额不变） |
| 小游戏 | `bg-play.mjs`、`bg-play2.mjs`、`bg-playboss.mjs`、`bg-stick.mjs`、`bg-rank.mjs` |
| 造桥 | `test-bridge.mjs`、`bg-bridge.mjs` |
| 用心闯塔 | `test-tower.mjs`、`bg-tower.mjs` |
| 实验室 | `bg-fuse.mjs` |
| 商店、阳光银行 | `test-bank.mjs`、`bg-shop.mjs` |
| 课堂 | `test-learn.mjs`、`bg-study.mjs`、`bg-lesson.mjs` |
| 主角动作 | `bg-man.mjs` |

`bg` 开头的在 `scripts/mini-test/`，别的在 `scripts/`。

## 自动检查查不到的

画布里的字、真机上的速度、声音好不好听、手指顺不顺手。这几样要看截图，再上手机试。
