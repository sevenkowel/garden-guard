#!/usr/bin/env bash
# 小程序样式能不能编译（12-25）：有一条它不认的写法（比如 a > b ~ b），整个小程序就白屏。没装微信开发者工具就查不了：最后一行写「跳过」，check.sh 会显示成「–」而不是 ✓（12-27）
W=/Applications/wechatwebdevtools.app/Contents/Resources/app.asar.unpacked/node_modules/wcc-exec/wcsc
[[ -x "$W" ]] || { echo "跳过：这台机器没有微信开发者工具，小程序样式能不能编译没查（发布前要在装了的电脑上跑一遍）"; exit 0; }
cd "$(dirname "$0")/../miniprogram" || exit 1
E="$("$W" -db -pc 1 web/web.wxss 2>&1 >/dev/null | grep '^ERR')"
[[ -z "$E" ]] && echo "✓ 小程序样式能编译" || { echo "✗ $E"; exit 1; }
