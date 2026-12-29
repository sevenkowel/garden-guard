---
name: add-plant
description: 开发用：给游戏加一株新植物卡片（会改代码）：秘境、双生、普通融合、小游戏限定。用户说「加一株植物 / 加张植物卡 / 给某个小游戏配限定植物」时用。孩子自创的卡牌用 garden-make；给植物换衣服用 add-skin。
---

# 加一株植物

先看公用步骤：`docs/功能/加内容的公用步骤.md`。`<key>` 是代号，英文小写加下划线。

## 先挑是哪一种

| 种类 | 名单在 `public/js/data.js` | 怎么得到 |
|---|---|---|
| **秘境**（没说就用这种） | `HIDDEN_PLANTS` 的 `hp(…)` | 坩埚里两株或三株试出来，不算进图鉴百分比 |
| 双生 | `dp(…)`，两个元素 | 两株史诗以上融合。另外要写 `learn/lab.js` 的副招说明、`arena-moves.js` 的 `DUO_ALT` |
| 小游戏限定 | `GAME_PLANTS` 一行，代号自动是 `gp_<游戏>` | 过关或玩满几局。另外要写 `art.js` 的 `GP_IMG`、`arena-game.js` 的打法、`mv-text.js` 的说明、`card.js` 的 `PLAY_NAME`，并从 `bg-gameplants.mjs` 的 `NONE` 里去掉这个游戏 |
| 普通融合 | `PLANTS` 和 `FUSIONS` 各一行 | 算进图鉴百分比，会让孩子已有的百分比往下掉，**先问用户**。另外要写 `art.js` 的 `PLANT_ART`、`PLANT_IMG`，`traits.js` 的 `EL_OVERRIDE`、`SPECIALS` |

品质先选**史诗**。传说和限定能觉醒，要多三张图、一个大招，见最后一节。

## 步骤（秘境）

1. **名单**，加在 `HIDDEN_PLANTS` 里：

   ```js
   hp('代号', '名字', '史诗', ['原料1', '原料2'], ['线索1', '线索2'], 'star', 'fire', '#d8344a', '一句介绍。', { name: '绝招名', desc: '和 mod 说的一样', mod: { bounce: 1, dmg: 1.2 } }),
   ```

   - 身体：`pea nut flower mushroom star spring rocket corn dragon cherry`，决定基本打法。
   - 元素：`fire ice poison thunder light earth none`。
   - `mod` 能写什么、多大合适，照旁边同身体的抄，别自己编字段；`desc` 要和 `mod` 对得上。
2. **打法**：豌豆、坚果、星星、火龙、弹簧、火箭、玉米、樱桃在 `battle.js` 的 `PS_OF` 选一种；蘑菇写 `MUSH_OF`，花写 `AURA_PICK` 和 `FA_OF`。先用现成的，新打法写在 `learn/arena-moves.js`。
3. **图**：一张白底横图，左边平时、右边出招，都朝左，脚下什么都没有。放 `art-inbox/2026-12-26-gameplants/<key>.png`，跑 `python3 -W ignore scripts/ship-gameplants.py <key> --sheet /tmp/看.jpg`，出 `plants/<key>.webp` 和 `<key>_b.webp`。眼白被挖掉写进脚本的 `KEEP`，空隙没挖掉写 `DIG`。
4. **台词**：`learn/lines.js` 的 `PLANT_LINES`：`in` 3 句、`ult` 2 句，每句不超过 16 个字。
5. **嗓子**：`scripts/gen-voice-lines.mjs` 的 `ROLE_OF` 挑一类，`--only <key> --dry` 看价钱；没录之前跑 `node scripts/voice-old.mjs`。
6. **头的位置**：`art.js` 的 `PLANT_HEAD` 加 `代号:头中心x,头宽,头顶y`（384 的图里量），戴帽子用；不写就按平均的放。
7. **Wiki**：`docs/wiki/partners.md`、`lab.md` 里的株数。

## 检查

```
node .agents/skills/add-plant/check.mjs <key>
node scripts/mini-test/bg-card.mjs
node scripts/mini-test/bg-pose.mjs <key> pea nut star corn sakura
node scripts/mini-test/bg-fuse.mjs
node scripts/mini-test/bg-room.mjs
```

第一个查的是别的自测漏得过去的几样，一定要跑。看 `out/bg-pose-*.jpg`：平时和出手脚对没对齐、大小跳不跳。限定植物再跑 `bg-gameplants.mjs <key>`。

## 传说、限定：还要能觉醒

三张图：`awaken/<key>_a.webp`、`_b.webp`、`awaken/ult_<key>.webp`（`scripts/ship-awaken.py`，限定的用 `ship-gameplants.py`）→ `art.js` 的 `AWAKEN2`（限定是 `GP_AWK`）→ `ult-info.js` 的 `ULTS` 写名字和说明 → `arena-ultk2.js`（限定是 `arena-ultg.js`）写大招 → `arena-ult.js` 的 `AW2_FACE` 写脸的位置 → 台词加 `win` 2 句。跑 `node scripts/mini-test/bg-ults.mjs <key>`，没写大招会报「没有专属效果」。

## 常见的坑

- **只写名单那一行，除了缺图别的都不报错**：没台词就不说话，没打法就和普通的一样打。所以要跑 `check.mjs`。
- 两株原料和别的配方一样，先写的那株赢，新的永远开不出来，自测也不报。
- 缩小到 100 像素还认得出是谁，才算画对。
- 平时和出招两张要同一个比例，脚都在 85% 高，不然一出手就跳一下。
- 出过的植物别删、别改代号，孩子的记录跟着代号走。
