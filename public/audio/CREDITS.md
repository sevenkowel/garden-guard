# 音效来源（全部为 CC0 公共领域，可自由使用）

| 文件 | 来源 | 授权 |
|---|---|---|
| groan*.m4a、boss*.m4a | "zombies sound pack"（Summoning Wars）— https://opengameart.org/content/zombies-sound-pack | CC0 |
| call1-3.mp3 | "zomby sfx pack" by saturn91 — https://opengameart.org/content/zomby-sfx-pack | CC0 |
| chomp*、zhurt*、zdie、bossroar* | "80 CC0 creature SFX" — https://opengameart.org/content/80-cc0-creature-sfx | CC0 |
| shoot*、tap、wrong、confirm、drop | Kenney "Interface Sounds" — https://opengameart.org/content/interface-sounds | CC0 |
| hit*、coin | Kenney "50 RPG Sound Effects" — https://opengameart.org/content/50-rpg-sound-effects | CC0 |
| sun、plant、win、levelup、fusion、lose | "63 Digital Sound Effects" by Kenney — https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc | CC0 |
| bgm.mp3 | "Happy Adventure (loop)" — https://opengameart.org/content/happy-adventure-loop | CC0 |

怪物吼叫已从 WAV 转成 AAC（m4a）以减小体积。

## sa/（2026-12-13）

`sa/` 里的 16 个音效（豆子发射、打中、阳光、种植物、金币、怪物啃咬 / 叫 / 倒下、Boss 吼、火 / 冰 / 电 / 治疗 / 爆炸、胜利、失败）
是用火山方舟 Seed-Audio 1.5（doubao-seed-audio-1-5）按文字描述生成的原创音效，不是别处的素材。
上面同名的旧素材（shoot*、pop*、sun、coin、plant、chomp*、groan*、call*、zdie、bossroar*、win、lose 的 mp3，共 27 个）和 12-12 换成 mp3 以前的 16 个 .ogg 已经没有代码在用，12-27 从仓库里删掉了（要找回来看 git 历史）；groan*.m4a、boss*.m4a 还留着。

## play/（2026-12-26）

小游戏的背景音乐（`play/bgm/`）和音效全部由 `scripts/play-tunes.py`、`scripts/slice-sfx.py` 自己作曲、合成，没有用任何现成的录音或别的游戏的旋律。
