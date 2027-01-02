#!/usr/bin/env bash
# 发布（12-26 起只走这一条路）：在 Mac 上运行，只发 main 上检查过的代码
#   ./deploy/release.sh 2.27.0          只检查能不能发，什么都不动
#   ./deploy/release.sh 2.27.0 --go     真的发布：服务器 → 小程序上传 → 打版本号
#   ./deploy/release.sh --back          退回：服务器换回上一版（几秒钟，孩子的数据不动；小程序在后台把体验版选回上一个）
set -euo pipefail
cd "$(dirname "$0")/.."; ROOT="$PWD"
source deploy/host.sh; H="$(gg_host)"; SITE="https://mylearing.site"; CLI=/Applications/wechatwebdevtools.app/Contents/MacOS/cli
say() { echo "✓ $1"; }; no() { echo "✗ $1"; exit 1; }
code() { curl -s -m 15 -o /dev/null -w '%{http_code}' "$SITE$1"; }
# 发完（退完）都看一遍：没登录打不开首页和接口（401）才对，图打得开，服务在跑。Wiki 搬进后台以后，老网址是转过去（30x）
look() {
  local bad=0 u w g; for _ in 1 2 3 4 5 6 7 8; do [[ "$(code /sw.js)" == 200 ]] && break; sleep 1; done
  for u in "/ 401" "/api/sync 401" "/sw.js 200" "/sprites/plants/pea.webp 200" "/wiki/ 200|30[0-9]"; do w="${u#* }"; u="${u% *}"; g="$(code "$u")"; [[ "$g" =~ ^($w)$ ]] || { echo "✗ $u 应该是 $w，现在是 $g"; bad=1; }; done
  [[ "$(ssh "$H" systemctl is-active garden-guard)" == active ]] || { echo "✗ 服务没在跑"; bad=1; }
  [[ $bad == 0 ]] && say "线上正常，离线缓存是 $(curl -s "$SITE/sw.js" | grep -o 'garden-guard-v[0-9]*' | head -1)"; return $bad
}
if [[ "${1:-}" == --back ]]; then
  ssh "$H" 'set -e; [ -d /opt/garden-guard-prev/public ] || { echo "✗ 服务器上没有上一版"; exit 1; }
    sudo rm -rf /opt/garden-guard-bad; sudo mv /opt/garden-guard /opt/garden-guard-bad; sudo mv /opt/garden-guard-prev /opt/garden-guard; sudo mv /opt/garden-guard-bad /opt/garden-guard-prev; sudo systemctl restart garden-guard'
  look; echo "已经换回上一版（再运行一次会换回来）。小程序：到微信后台把体验版选回上一个版本。"; exit
fi
V="${1:-}"; [[ "$V" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { sed -n 2,5p "$0"; exit 1; }

same() { [[ -z "$(git status --porcelain)" ]] || no "文件夹里有没提交的改动：$(git status --porcelain | wc -l | tr -d ' ') 处"; [[ "$(git rev-parse HEAD)" == "$SHA" ]] || no "代码刚刚被换了"; }
SHA="$(git rev-parse HEAD)"
[[ "$(git branch --show-current)" == main ]] || no "现在不在 main（在 $(git branch --show-current)）：先合并 PR，再 git switch main && git pull"
same; git fetch -q origin main --tags; [[ "$SHA" == "$(git rev-parse origin/main)" ]] || no "和 GitHub 上的 main 不一样：先 git pull"
say "代码就是 main 上的 ${SHA:0:8}，没有漏提交的"
git rev-parse -q --verify "refs/tags/v$V" >/dev/null && no "v$V 已经发过了，换一个版本号"
R="$(gh run list --workflow check.yml --branch main --commit "$SHA" --limit 1 --json status,conclusion -q '.[0] | .status + " " + (.conclusion // "")')"
[[ "$R" == "completed success" ]] || no "GitHub 上的自动检查还没通过（${R:-还没开始}）"; say "GitHub 自动检查全过"
# 私人仓库：GitHub 只跑快检查，界面和试玩在电脑上跑（12-28）
if [[ "$(gh repo view --json isPrivate -q .isPrivate)" != false ]]; then ./scripts/check-all.sh --ok "$SHA" || no "main 这一版还没在电脑上全跑过：先跑 ./scripts/check-all.sh"; say "电脑全套检查全过"; fi
# 派遣阳光封顶从哪天起算（TAI-143）：第一次发的时候不能早于今天，不然会收走孩子已经拿到的阳光；发过以后不许再改
capday() { grep -o "EXP_CAP = .*from: '[0-9-]*'" | grep -o '20[0-9][0-9]-[0-9-]*' || true; }
CAP="$(capday < public/js/data.js)"; WAS="$(git show "$(git describe --tags --abbrev=0 --match 'v*'):public/js/data.js" | capday)"; DAY="$(date +%F)"
if [[ -n "$WAS" ]]; then [[ "$CAP" == "$WAS" ]] || no "派遣封顶的开始日期发过以后不能改：线上是 ${WAS}，这里是 ${CAP:-空的}（public/js/data.js 的 EXP_CAP）"
else [[ "$CAP" > "$DAY" || "$CAP" == "$DAY" ]] || no "派遣封顶的开始日期是 ${CAP:-空的}，要改成今天 ${DAY}（public/js/data.js 的 EXP_CAP），走 PR 进 main 再发"; fi; say "派遣封顶从 $CAP 起算"
grep -q "id: '$V'" public/js/changelog.js && say "更新说明有 $V" || echo "! 更新说明里没有 $V（只修小毛病可以不写）"
N="$(grep -o "garden-guard-v[0-9]*" public/sw.js | head -1 | tr -dc 0-9)"; O="$(curl -s "$SITE/sw.js" | grep -o "garden-guard-v[0-9]*" | head -1 | tr -dc 0-9)"
(( N > O )) || no "离线缓存版本号没加：线上 v$O，这里 v$N（public/sw.js 的 CACHE）"; say "离线缓存 v$O → v$N"
grep -q "': '" miniprogram/next-list.js && no "还留着开发版的换图名单：先运行 python3 scripts/ship-sprites.py --clear，提交进 main"
# 预览、上传都用压缩好的那一份（12-26：scripts/pack-mini.mjs，直接传仓库里的会多 200～450KB）
[[ -d scripts/mini-test/node_modules/esbuild ]] || npm ci --prefix scripts/mini-test >/dev/null || no "压缩工具没装上：npm ci --prefix scripts/mini-test"
P="$(mktemp -t gg-pack)"; MINI="$P.mini"; node scripts/pack-mini.mjs "$MINI" || no "小程序打包没过"
# 网页版也是传压缩好的那一份（12-27：scripts/pack-web.mjs，真的发布时 deploy/upload.sh 会现做一份到 dist/public）；这里先看压不压得了、有没有超预算
node scripts/pack-web.mjs --check || no "网页版压缩没过"
"$CLI" preview --project "$MINI" --qr-format base64 --qr-output "$P.qr" --info-output "$P" >"$P.log" 2>&1 </dev/null || { tail -5 "$P.log"; no "小程序编译没过"; }
node -e 'const s=JSON.parse(require("fs").readFileSync(process.argv[1])).size.packages.filter((x)=>x.name!=="TOTAL");const b=s.filter((x)=>x.size>2097152);console.log("✓ 小程序包："+s.map((x)=>x.name.replace(/\//g,"")+" "+Math.round(x.size/1024)+"KB").join("，"));if(b.length){console.log("✗ 超过 2MB："+b.map((x)=>x.name));process.exit(1)}' "$P"
same
if [[ "${2:-}" != --go ]]; then echo "都准备好了。真的发布：./deploy/release.sh $V --go"; exit; fi

echo "==> 1/3 服务器（先留一份上一版）"
# 硬链接的一份，几乎不占地方；rsync 换文件是写新的再改名，不会动到上一版
ssh "$H" 'sudo rm -rf /opt/garden-guard-prev && sudo cp -al /opt/garden-guard /opt/garden-guard-prev'
RELEASE=1 ./deploy/upload.sh "$H"; look || no "线上不对：运行 ./deploy/release.sh --back 退回上一版"
same
echo "==> 2/3 小程序上传 $V"
T="$(git log -1 --format=%s | cut -c1-60)"; "$CLI" upload --project "$MINI" --version "$V" --desc "$T" --info-output "$P" >"$P.log" 2>&1 </dev/null || { tail -5 "$P.log"; no "小程序没传上去（服务器已经是新版）"; }
say "小程序 $V 已上传"
echo "==> 3/3 打版本号"; git tag -a "v$V" -m "$T" "$SHA"; git push -q origin "v$V"; say "v$V"
echo "✅ 发布完成。还差一步要你自己点：微信小程序后台 → 版本管理 → 把 $V 选为体验版。"
