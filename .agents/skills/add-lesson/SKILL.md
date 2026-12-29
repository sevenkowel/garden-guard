---
name: add-lesson
description: 开发用：给课堂加知识（会改代码）：新题型、难点讲解、小节课、好奇屋问题、新单元。用户说「数学加几道题 / 这个单元讲细一点 / 加一节课 / 好奇屋加个问题」时用。孩子自己出一节课用 garden-make。
---

# 给课堂加知识

先看公用步骤：`docs/功能/加内容的公用步骤.md`。讲课的规矩、哪份文件放什么、怎么加一节课，在 `docs/功能/小节课.md`，这里不重抄。

## 先挑是哪一种

| 要加的 | 改哪里 |
|---|---|
| 数学题 | `public/js/learn/math1.js`、`math2.js`、`math3.js`、`math4.js`、`math5.js`，那个单元的 `gens` 加一个函数 |
| 英语 | 词句 `english.js`，拼读 `phonics.js`；每个新句子在 `eng-near.js` 配 3 句近似的；录音 `scripts/gen-voice.mjs` 要花钱 |
| 语文 | 改 `scripts/gen_chinese.py` 再生成 `chinese-data.js`，别手改；反义词、量词、成语在 `chinese2.js` |
| 难点讲解 | `learn/guides.js`（四年级写在 `math4.js` 单元里） |
| 小节课 | 见 `docs/功能/小节课.md`「加一节课」 |
| 好奇屋问题 | `public/js/lessons.js` 的 `CURIO` 一行 + `public/js/cls/curio.js` 一段 `T(…)` |
| 新单元 | 单元、难点讲解、一节小节课要一起加 |

## 出题的函数

```js
// 填数：题目、答案、讲解。讲解要用这道题里的数，一步一步写
() => { const a = ri(12, 48); const b = ri(12, 48); return num(`带 100 元，花了 ${a} 元和 ${b} 元，还剩多少元？`, 100 - a - b, `一共花了 ${a} + ${b} = ${a + b}，再算 100 − ${a + b} = ${100 - a - b}`); },
// 选择：题目、对的、错的（至少两个）、讲解
() => choice('下面哪个最接近 500？', '498', ['520', '450'], '差得最少的最接近'),
```

排序 `order()`、连线 `match()` 和凑错选项的工具在 `learn/util.js`；量角器、钟面这些动手的在 `learn/tools.js`。

- 错的选项要是孩子真的会犯的错，不能碰巧也对。
- 数随机，但每个范围都要算得通：不出负数、除得尽（除非就考这个）。
- 只考这个年级学过的。

## 难点讲解

```js
'3a2': ['标题', ['第一步。', '第二步。', '第三步。'], [[0, '第 1 步后面问的', ['对的', '错的', '错的']], [2, '第 3 步后面问的', ['对的', '错的', '错的']]]],
```

步从 0 数，对的写第一个（显示时会打乱）。一、二年级一句不超过 14 个字。要配图加第四项 `{ 步: [教具, 参数] }`，照旁边的写。

## 好奇屋

`lessons.js`：`['代号', '问题', '一句小字', '封面']`；`curio.js` 照旁边一段抄。

- **事实先查出处**，记进 `docs/功能/小节课.md` 末尾的表；查不到就不写。
- 伙伴的错法 `n` 要一听就知道不对在哪。
- 封面上看得到答案的，在 `lessons.js` 的 `ASK` 里换一张。
- 数量同步改 `docs/功能/小节课.md` 和 `docs/wiki/study.md`。

## 检查

```
node scripts/test-learn.mjs
node scripts/test-courses.mjs
node scripts/mini-test/bg-lesson.mjs curio
node scripts/mini-test/bg-study.mjs
node scripts/mini-test/bg-teaching.mjs
node scripts/check-ui.mjs --shots --size=390x844,360x640 les_<节>_1 les_<节>_3 guide_<单元>
node scripts/gen-voice-zh.mjs --dry
```

`bg-lesson.mjs` 换成改过的那组：`g1`、`g2`、`g3`、`g5`、`hand2`、`curio`。最后一条只看补录读音要多少钱。

**自测查不出答案算错、讲解讲错。** 新写的每个出题器，自己抽几道重算一遍：

```
node --input-type=module -e "
import { MATH3 as U } from './public/js/learn/math3.js';
const u = U.find((x) => x.id === '3a2'); for (const g of u.gens.slice(-2)) for (let i = 0; i < 5; i++) { const q = g(); console.log(q.q, '→', q.a, '｜', q.why); }"
```

## 常见的坑

- 只在 `lessons.js` 加了名字、没写教案，孩子点进去是空的；`test-courses.mjs` 会报。
- 小程序里没录过音的字不读，一、二年级尤其要补录。
- 题目一长，360 宽的手机会挤，要看截图。
- 单元和课的代号定了别改，孩子的星星跟着代号走。
