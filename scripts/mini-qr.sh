#!/usr/bin/env bash
# 出开发版二维码（12-26）：先压缩打包，再让微信开发者工具预览。./scripts/mini-qr.sh [图片路径，默认 dev-qr.png]
# 开发者工具要开着「设置 → 安全设置 → 服务端口」。会显示主包、分包各多大
set -euo pipefail
cd "$(dirname "$0")/.."; QR="${1:-$PWD/dev-qr.png}"; [[ "$QR" == /* ]] || QR="$PWD/$QR"
P="$(mktemp -t gg-qr)"; node scripts/pack-mini.mjs "$P.mini"
/Applications/wechatwebdevtools.app/Contents/MacOS/cli preview --project "$P.mini" --qr-format image --qr-output "$QR" --info-output "$P" >"$P.log" 2>&1 </dev/null || { tail -5 "$P.log"; exit 1; }
node -e 'console.log("✓ 微信算的大小："+JSON.parse(require("fs").readFileSync(process.argv[1])).size.packages.map((x)=>x.name.replace(/\//g,"")+" "+Math.round(x.size/1024)+"KB").join("，"))' "$P"
echo "✓ 二维码：$QR"
