# scripts/ 工具说明

都在仓库根目录运行。部署脚本不会把 `scripts/` 传到服务器，小程序包里也没有。

## 小程序同步（改代码时用）

| 脚本 | 做什么 |
|---|---|
| `sync-core.sh` | 把 `public/js` + `public/styles.css` 同步进 `miniprogram/web/`；`--check` 只检查两边是否一致 |
| `pack-mini.mjs` | 小程序打包：复制一份压缩好，预览、上传用；`--check` 只看各包多大 |
| `mini-qr.sh` | 打包并出开发版二维码 `dev-qr.png` |
| `install-hooks.sh` | 装提交前钩子，每次提交前自动跑一次同步 |
| `sync-web.mjs` | `sync-core.sh` 调用：复制 js，做小程序必须的几处替换 |
| `build-mini-css.mjs` | `sync-core.sh` 调用：网页样式转成小程序的 `web.wxss` |
| `gen-tree-wxml.mjs` | 生成小程序的递归模板（一般不用再跑） |

## 发布前检查

| 脚本 | 做什么 |
|---|---|
| `check.sh` | 一键自测；加 `--ui` 连界面一起查 |
| `check-ui.mjs` | 界面检查：字号、对比、点击范围、木框、超出屏幕、报错；后面写页面名只查那几页 |

## 美术出图接入（出新图时用）

需要 Python 3 + `numpy`、`Pillow`（`clean-skin.py` 还要 `scipy`）。AI 原图放 `art-inbox/`（不进仓库）。

**抠图 / 清背景**

| 脚本 | 用在哪 |
|---|---|
| `clean-plant.py` | 植物卡：棋盘格假透明 / 白底 → 透明，压成 384 的 webp |
| `clean-skin.py` | 皮肤和攻击特效 → `public/sprites/skins/` 的 webp |
| `clean-icon.py` | 图标（白底 / 棋盘格）→ 512×512 透明 PNG；`--keep-extras` 保留爱心、闪光这类小装饰 |
| `icon_key.py` | 图标（品红幕布出图）→ 透明 PNG，不会误伤图标里的白色高光 |
| `art_bg_remove.py` | 近白底的角色图 → 透明 PNG |
| `art_crop_watermark.py` | 裁掉出图工具右下角的水印，比例不变 |
| `art_recolor.py` | 同一家族颜色分不开时，把主体色推向指定色相 / 明度 |
| `font-subset.py` | 把游戏字体拆成小程序用的界面包 + 扩展包（`public/sprites/fonts/`）；界面里加了生僻字时重跑，需要 `fonttools`、`brotli` |

**批量处理 / 归一化**

| 脚本 | 用在哪 |
|---|---|
| `art_plants_batch.py` | 植物卡批次流水线：抠底 → 归一化 512×512 → 审图页 |
| `art_optimize.py` | `art-inbox` 成品归一化到固定画布，压成 webp，写 `manifest.json` |
| `art_picker.py` | 选人页（花园门口）的图：`art-inbox/picker/` → `public/sprites/picker/`（背景缩图、光圈黑底转透明、前景叶子抠白底） |

**验收 / 检查**

| 脚本 | 用在哪 |
|---|---|
| `icon_review.py` | 图标质检（尺寸、透明、幕布残留、占位）+ 验收拼图 |
| `art_contact_sheet.py` | 扫 `art-inbox` 生成 `review.html` 审图页 |
| `art_white_edge.py` | 检测抠图后留下的「贴纸白边」 |

**对战场景底图**

| 脚本 | 用在哪 |
|---|---|
| `art_layout_guide.py` | 生成 3:4 底图的布局底稿（坑位由代码画，不让 AI 画） |
| `art_scene_check.py` | 粗查场景图：路径弯曲幅度、土坑数量和位置 |
| `art_slot_check.py` | 对照坑位 json 逐个检查坑还在不在 |
| `art_mock_battle.py` | 按坑位 json 合成一张模拟对战画面，验证锚点和缩放 |
