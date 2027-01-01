#!/usr/bin/env bash
# 小程序样式能不能编译（12-25）：有一条它不认的写法（比如 a > b ~ b），整个小程序就白屏。没装微信开发者工具就查不了：最后一行写「跳过」，check.sh 会显示成「–」而不是 ✓（12-27）
# 后面写一个提交号，就查那个提交里的样式，不看工作区（推送前的钩子用，27-1-1）
W=/Applications/wechatwebdevtools.app/Contents/Resources/app.asar.unpacked/node_modules/wcc-exec/wcsc
[[ -x "$W" ]] || { echo "跳过：这台机器没有微信开发者工具，小程序样式能不能编译没查（发布前要在装了的电脑上跑一遍）"; exit 0; }
if [[ -n "${1:-}" ]]; then
  T="$(mktemp -d "$(cd "$(git rev-parse --git-dir)" && pwd)/wxss.XXXXXX")" || exit 1; trap 'rm -rf "$T"' EXIT; mkdir "$T/web"
  git show "$1:miniprogram/web/web.wxss" > "$T/web/web.wxss" && cd "$T" || { echo "✗ 拿不到 $1 里的小程序样式"; exit 1; }
else cd "$(dirname "$0")/../miniprogram" || exit 1; fi
E="$("$W" -db -pc 1 web/web.wxss 2>&1 >/dev/null | grep '^ERR')"
[[ -z "$E" ]] && echo "✓ 小程序样式能编译" || { echo "✗ $E"; exit 1; }
