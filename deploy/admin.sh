#!/usr/bin/env bash
# 管理后台（https://admin.mylearing.site）：在 Mac 上运行，服务器地址读 deploy/.host（见 deploy/host.sh）
#   ./deploy/admin.sh setup    第一次：装好后台、网址、和游戏接上（会重启一次游戏服务，几秒钟；可以重复跑）
#   ./deploy/admin.sh          以后改了后台：只更新后台，游戏不动
#   ./deploy/admin.sh bind     打印绑定管理员的链接（第一次、手机丢了、忘了密码），10 分钟内打开
#   ./deploy/admin.sh wiki     Wiki 的老网址关掉，打开就转到后台（先确认后台里看得到 Wiki 再跑）
#   ./deploy/admin.sh use      把这台电脑上配音、配乐、出图的用量报到后台（重复跑不会多算）
# 更新后台、装后台只发 main 上的代码；「bind」什么都不改
set -euo pipefail
cd "$(dirname "$0")/.."; source deploy/host.sh; H="$(gg_host)"
DOMAIN=mylearing.site; ADMIN="admin.$DOMAIN"; MODE="${1:-update}"
no() { echo "✗ $1"; exit 1; }
on_main() {
  git fetch -q origin main; [[ -z "$(git status --porcelain)" ]] || no "文件夹里有没提交的改动"
  [[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || no "不是 GitHub 上最新的 main：先合并，再 git switch main && git pull"
  [[ "$(gh run list --workflow check.yml --branch main --commit "$(git rev-parse HEAD)" --limit 1 --json conclusion -q '.[0].conclusion')" == success ]] || no "GitHub 上的自动检查还没通过"
  node scripts/test-admin.mjs >/dev/null || no "后台自测没过：node scripts/test-admin.mjs"
}
push() { rsync -rtz --delete --exclude .DS_Store admin/ "$H:garden-admin-src/"; ssh "$H" 'sudo mkdir -p /opt/garden-admin && sudo rsync -rt --delete ~/garden-admin-src/ /opt/garden-admin/ && sudo chown -R root:root /opt/garden-admin && sudo chmod -R u=rwX,go=rX /opt/garden-admin'; }
look() {
  local g; for _ in 1 2 3 4 5 6 7 8 9 10; do g="$(curl -s -m 15 "https://$ADMIN/api/me" || true)"; [[ "$g" == *'"ok":true'* ]] && { echo "✓ 后台打得开：https://$ADMIN"; return; }; sleep 3; done
  echo "! 从外面还打不开 https://$ADMIN：先看 admin 的域名解析加了没有，证书第一次要等一两分钟"; return 1
}
case "$MODE" in
  bind) ssh "$H" "sudo systemctl is-active -q garden-admin || { echo '✗ 后台没在跑：先 ./deploy/admin.sh setup' >&2; exit 1; }
    sudo -u gardenadmin env ADMIN_DATA=/var/lib/garden-admin ADMIN_URL=https://$ADMIN /usr/local/bin/node /opt/garden-admin/server.js --bind"; echo "10 分钟内用浏览器打开上面的链接，只能用一次。别发给别人。" ;;
  update) on_main; push; ssh "$H" 'sudo systemctl restart garden-admin'; look ;;
  setup) on_main
    ssh "$H" 'systemctl is-active -q garden-admin || ! ss -ltnH | grep -q ":8795 "' || no "服务器上 8795 端口被别的程序占着：换一个（admin/server.js、garden-admin.service、本文件三处一起改）"
    push; scp -q deploy/garden-admin.service "$H:/tmp/garden-admin.service"
    ssh "$H" "ADMIN=$ADMIN bash -s" <<'R'
set -euo pipefail
id gardenadmin >/dev/null 2>&1 || sudo useradd --system --user-group --home /var/lib/garden-admin --shell /usr/sbin/nologin gardenadmin
sudo usermod -aG gardenguard gardenadmin   # 只为了连那个通道；存档只有游戏自己的用户能读
sudo install -m 644 /tmp/garden-admin.service /etc/systemd/system/garden-admin.service; rm -f /tmp/garden-admin.service
# 游戏那边：开一个本机通道（老版本的游戏不认这个设置，照样跑）
sudo mkdir -p /etc/systemd/system/garden-guard.service.d
printf '[Service]\nRuntimeDirectory=garden-guard\nRuntimeDirectoryMode=0750\nEnvironment=ADMIN_SOCK=/run/garden-guard/admin.sock\n' | sudo tee /etc/systemd/system/garden-guard.service.d/admin.conf >/dev/null
sudo systemctl daemon-reload; sudo systemctl restart garden-guard; sudo systemctl enable -q garden-admin; sudo systemctl restart garden-admin
sleep 2; systemctl is-active garden-guard garden-admin >/dev/null || { echo '✗ 服务没起来'; systemctl --no-pager status garden-guard garden-admin | tail -20; exit 1; }
# 网址：检查不过就退回原来的，别的网站不受影响
C=/etc/caddy/Caddyfile; F=/etc/caddy/sites/admin.caddy; B="$(mktemp -d)"; sudo mkdir -p /etc/caddy/sites; sudo cp $C "$B/Caddyfile"; [ -e $F ] && sudo cp $F "$B/admin.caddy"
printf '%s {\n\tencode zstd gzip\n\theader {\n\t\tStrict-Transport-Security "max-age=31536000"\n\t\t-Server\n\t}\n\treverse_proxy 127.0.0.1:8795\n}\n' "$ADMIN" | sudo tee $F >/dev/null
grep -q '^import /etc/caddy/sites/' $C || printf '\nimport /etc/caddy/sites/*.caddy\n' | sudo tee -a $C >/dev/null
if sudo caddy validate --config $C --adapter caddyfile >"$B/log" 2>&1; then sudo systemctl reload caddy; echo '✓ 装好了'
else tail -5 "$B/log"; sudo cp "$B/Caddyfile" $C; if [ -e "$B/admin.caddy" ]; then sudo cp "$B/admin.caddy" $F; else sudo rm -f $F; fi; echo '✗ 网址设置没过，已经退回原来的'; exit 1; fi
R
    look && echo "下一步：./deploy/admin.sh bind" ;;
  wiki) look || no "后台还打不开，老网址先不关"
    ssh "$H" "ADMIN=$ADMIN DOMAIN=$DOMAIN bash -s" <<'R'
set -euo pipefail
F=/etc/caddy/paths/$DOMAIN/wiki.caddy; B="$(mktemp)"; [ -e $F ] && sudo cp $F "$B"
printf '# Wiki 搬进管理后台了（deploy/admin.sh wiki）\n@oldwiki path /wiki /wiki/*\nredir @oldwiki https://%s/wiki/ 302\n' "$ADMIN" | sudo tee $F >/dev/null
if sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/tmp/wiki-caddy.log 2>&1; then sudo systemctl reload caddy; else tail -5 /tmp/wiki-caddy.log; sudo cp "$B" $F; echo '✗ 没改成，老网址照旧'; exit 1; fi
R
    [[ "$(curl -s -m 15 -o /dev/null -w '%{http_code}' "https://$DOMAIN/wiki/data.js")" == 302 ]] && echo "✓ 老网址关掉了，打开会转到后台" || no "老网址还打得开，要查一下" ;;
  use) f=.ai-use.jsonl; node scripts/art-use.mjs; [[ -s $f ]] || { echo "这台电脑上还没有配音、配乐、出图的记录"; exit 0; }
    r="$(node -e 'const t=require("fs").readFileSync(process.argv[1],"utf8").split("\n").filter(Boolean).slice(-2000).flatMap((x)=>{try{return [JSON.parse(x)]}catch{return []}});process.stdout.write(JSON.stringify(t))' $f | ssh "$H" 'sudo curl -s -m 20 --unix-socket /run/garden-guard/admin.sock -H "Content-Type: application/json" --data-binary @- http://game/ai/take')"
    [[ "$r" == *'"ok":true'* ]] && echo "✓ 报上去了，新的 $(sed -E 's/.*"n":([0-9]+).*/\1/' <<<"$r") 条" || no "没报上去：游戏服务器还是老版本，或者后台没装" ;;
  *) sed -n 2,8p "$0"; exit 1 ;;
esac
