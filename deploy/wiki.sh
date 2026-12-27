#!/usr/bin/env bash
# 把 Wiki 发到外网：./deploy/wiki.sh （先跑 node scripts/wiki.mjs；第一次约 5 分钟，以后只传变了的）
#   服务器地址读 deploy/.host（里面一行：ubuntu@服务器IP，见 deploy/host.sh）；也可以照旧写在后面：./deploy/wiki.sh ubuntu@服务器IP
#   加 --setup：第一次用，顺便在 Caddy 里加上 /wiki/ 这个网址，改了那段设置也加它
# 单独放在服务器的 /opt/garden-wiki，和游戏分开：发布游戏不会动它，发布它也不会重启游戏。打开：https://mylearing.site/wiki/
set -euo pipefail
source "$(dirname "$0")/host.sh"
if [[ -z "${1:-}" || "${1:-}" == --* ]]; then TARGET="$(gg_host)"; else TARGET="$1"; shift; fi
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; W="$ROOT/public/_mock/wiki"; D=/opt/garden-wiki
SITE="$(mktemp -d)"; trap 'rm -r "$SITE"' EXIT
node "$ROOT/scripts/wiki-site.mjs" "$W" "$SITE"   # 挑出要发的页面和截图，顺便查有没有不能公开的字
python3 "$ROOT/scripts/wiki-shrink.py" "$SITE"
ssh "$TARGET" "sudo mkdir -p $D && sudo chown \$(id -un) $D"
# 第一次先在服务器上把游戏那份图和声音复制过来，这样只要传不一样的（苹果自带的 rsync 没有 --chmod，权限最后一起改）
ssh "$TARGET" "for d in sprites audio fonts; do [ -d $D/\$d ] || cp -rp /opt/garden-guard/public/\$d $D/\$d; done; rm -rf $D/sprites/_next"
R=(rsync -rtz --delete --exclude .DS_Store)
"${R[@]}" --exclude _next "$ROOT/public/sprites/" "$TARGET:$D/sprites/"
"${R[@]}" "$ROOT/public/audio/" "$TARGET:$D/audio/"
"${R[@]}" "$ROOT/public/fonts/" "$TARGET:$D/fonts/"
"${R[@]}" --exclude /sprites --exclude /audio --exclude /fonts "$SITE/" "$TARGET:$D/"
ssh "$TARGET" "chmod -R u=rwX,go=rX $D"
if [[ "${1:-}" == --setup ]]; then
  ssh "$TARGET" 'set -e; F=/etc/caddy/paths/mylearing.site/wiki.caddy; [ -e $F ] && sudo cp $F /tmp/wiki.caddy.old
sudo tee $F >/dev/null <<"C"
# 小园丁 Wiki：静态网页，不用登录，不让搜索引擎收录（deploy/wiki.sh）
redir /wiki /wiki/ 308
handle_path /wiki/* {
	root * /opt/garden-wiki
	header X-Robots-Tag "noindex, nofollow"
	@page not path *.webp *.jpg *.png *.gif *.mp3 *.woff2 *.svg
	header @page Cache-Control "no-cache"
	@media path *.webp *.jpg *.png *.gif *.mp3 *.woff2 *.svg
	header @media Cache-Control "public, max-age=86400"
	encode zstd gzip
	file_server
}
C
if sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/tmp/wiki-caddy.log 2>&1; then sudo systemctl reload caddy; else tail -5 /tmp/wiki-caddy.log; sudo mv $F /tmp/wiki.caddy.bad; exit 1; fi'
fi
echo "✅ https://mylearing.site/wiki/"
