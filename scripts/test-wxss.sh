#!/usr/bin/env bash
# 小程序样式能不能编译（12-25）：有一条它不认的写法（比如 a > b ~ b），整个小程序就白屏。没装微信开发者工具就跳过
W=/Applications/wechatwebdevtools.app/Contents/Resources/app.asar.unpacked/node_modules/wcc-exec/wcsc
[[ -x "$W" ]] || { echo "没装微信开发者工具，跳过"; exit 0; }
cd "$(dirname "$0")/../miniprogram" || exit 1
E="$("$W" -db -pc 1 web/web.wxss 2>&1 >/dev/null | grep '^ERR')"
[[ -z "$E" ]] && echo "✓ 小程序样式能编译" || { echo "✗ $E"; exit 1; }
