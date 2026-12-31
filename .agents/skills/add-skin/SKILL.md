---
name: add-skin
description: 开发用：给游戏里的植物加一件新皮肤，或开一个新的皮肤主题（会改代码）。用户说「加一件皮肤 / 给豌豆做件新衣服 / 出一套海底主题的皮肤」时用。孩子自己拼的皮肤用 garden-make。
---

# 加一件皮肤

先看公用步骤：`docs/功能/加内容的公用步骤.md`。

新皮肤一律加进「植物专属衣橱」`public/js/cls/wardrobe.js`（在分包里，不占主包）。老的六个主题在 `data.js` 的 `SKIN_V3`，名单已经定死，不往里加。

## 规矩

- **不加伤害、不加暴击**，只多一个看得见的本事，从现成六种里借：`sea` 船炮、`dino` 吼、`magic` 星星雨、`mech` 护盾、`swat` 空投、`west` 分身。一个主题共用一种。
- 植物保留本身，衣服穿在它身上；一眼认得出还是那株。
- 一株植物在衣橱里只有一件。选还没有的，先列出来：

```
node -e "
const fs=require('fs');const w=fs.readFileSync('public/js/cls/wardrobe.js','utf8');
const has=new Set([...w.matchAll(/\"plant\":\"(\w+)\"/g)].map(m=>m[1]));
import('./public/js/data.js').then(d=>console.log(Object.keys(d.PLANTS).filter(k=>!has.has(k)).map(k=>k+' '+d.PLANTS[k].name).join('、')))"
```

## 步骤

1. **名单**：挑一个主题，在它的 `items` 里加一行。**一件一行、标准 JSON**，工具靠这个读：

   ```js
       {"key":"honeyrover","plant":"honey_hive","name":"蜜罐月球车","price":360,"desc":"穿了什么，一句","action":"出手什么样，一句","in":["三句","出场","说的话"],"sk":["放本事","两句"],"win":["赢了","两句"]},
   ```

   - `key` 只用小写字母，不能和别的皮肤重复。
   - `price`：360 普通；800 华丽，要多写一句 `entrance`（出场动画）；0 是出战满 30 局送的，每个主题只有一件。
   - 台词每句不超过 16 个字，像这件衣服的人说的，不和别的重复。
2. **图四样**，除了风景都要透明底：

   | 文件（`public/sprites/` 下） | 是什么 | 大小 |
   |---|---|---|
   | `skins/<key>_<植物>_idle.webp` | 平时 | 448 方 |
   | `skins/<key>_<植物>_breath.webp` | 出手 | 448 方，和平时同一个比例、脚在同一条线 |
   | `cards/stage_sample_<key>.webp` | 卡片和详情页后面的风景（不用透明） | 512 方 |
   | `battle/fx_<key>_shot_f0`、`_f1`，再加一张和 `_f1` 一样、不带后缀的 | 子弹两格，头朝右：离手（小一点、抬头约 30 度）、飞（带尾巴） | 宽 256，两格同一张画布大小 |
   | `battle/fx_<key>_hit_f0`、`_f1`，再加一张和 `_f0` 一样、不带后缀的 | 打中两格：炸开、散掉。散掉那格的碎块要又大又实，不然手机上看不见 | 320 方 |

   子弹和打中画在一张大图里（一行四格：离手、飞、炸开、散掉），切法照 `scripts/ship-skin0101.py` 的 `fx`；平时、出手用同一个脚本的角色切法。
3. **配音**：`node .agents/skills/add-skin/voice.mjs <key> <音色> "语气"` 先看七句多少钱，用户点头再加 `--go`。没录之前跑 `node scripts/voice-old.mjs`。
4. **Wiki**：件数写在 `kb-skin.md`、`shop.md`、`partners.md`、`parent.md`，四篇都要改。

## 开一个新主题

照旁边抄一组：`group` 名字、`sh` 影子颜色、`title` 集齐的称号、`skill` 本事叫什么、`theme` 借哪一种。第一件的 `key` 就是主题号，定了别改。另外：

- 海报：`scripts/skin-posters.py` 的 `SETS` 加一段，跑 `python3 scripts/skin-posters.py <主题号>`。
- `scripts/mini-test/bg-skinhall.mjs` 里主题数、海报数是写死的，要跟着改。

## 检查

```
node .agents/skills/add-skin/try.mjs <key>
node scripts/mini-test/bg-skinhall.mjs
node scripts/mini-test/bg-skinlook.mjs
node scripts/mini-test/bg-skinart.mjs own <key>
node scripts/check-ui.mjs --shots --size=390x844,360x640 skinshop skintheme skintheme2 skinown
```

`try.mjs` 把它穿上打一小会儿，截图是 `scripts/mini-test/out/skin-<key>-1.jpg`、`-2.jpg`：看站着大不大、出手跳不跳、子弹是不是自己的。

## 常见的坑

- 图少一张，`bg-skinhall.mjs`、`bg-skinart.mjs own` 会报缺哪张；**图有了但画得不对，只能靠看截图**。
- 子弹在画面里只有三四十像素，花纹再细也看不见，要靠颜色和外形。
- 平时和出手身子大小不一样，打起来会一胀一缩。
- 改了 `key` 等于换了一件，买过的孩子会丢。
