#!/usr/bin/env bash
# 在你的 Mac 上运行：把代码传到云服务器
# 用法（腾讯云 Ubuntu 默认用户是 ubuntu，阿里云一般是 root，两种都可以）：
#   ./deploy/upload.sh ubuntu@服务器IP --install 你的域名   第一次：上传并一键安装（Node、Caddy、开机自启、备份）
#   ./deploy/upload.sh ubuntu@服务器IP                      以后改了代码：只更新代码并重启（数据不动）
#   ./deploy/upload.sh ubuntu@服务器IP --with-data          迁移数据：把这台电脑上的记录合并到服务器（不会覆盖服务器上已有的）
set -euo pipefail
TARGET="${1:-}"
MODE="${2:-}"
if [[ -z "$TARGET" ]]; then
  sed -n '2,6p' "$0"
  exit 1
fi
# 12-26 起平时发布走 deploy/release.sh（只发 main 上检查过的代码），它会来调用这里
if [[ -z "$MODE" && "${RELEASE:-}" != 1 ]]; then echo "✗ 别直接用这个，发布请运行：./deploy/release.sh 版本号"; exit 1; fi
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# 非 root 用户用 sudo 执行需要管理员权限的命令
SUDO="sudo"
[[ "$TARGET" == root@* ]] && SUDO=""

echo "==> 上传代码"
rsync -az --delete --exclude '/.git' --exclude '/.github' --exclude data --exclude cloud-backups --exclude '旧数据备份' --exclude art-inbox --exclude '.DS_Store' --exclude '.tts-key' --exclude '.ark-key' --exclude 'public/_mock' --exclude 'dev-qr.png' --exclude='/--purged' --exclude node_modules "$ROOT/" "$TARGET:garden-guard-src/"

if [[ "$MODE" == "--install" ]]; then
  DOMAIN="${3:-}"
  if [[ -z "$DOMAIN" ]]; then echo "请在最后加上域名，例如：--install garden.example.com"; exit 1; fi
  ssh -t "$TARGET" "$SUDO bash ~/garden-guard-src/deploy/setup.sh $DOMAIN"
  exit 0
fi

ssh "$TARGET" "$SUDO rsync -a --delete --exclude data --exclude deploy --exclude '.DS_Store' --exclude '*.command' --exclude '*.bat' --exclude miniprogram --exclude scripts --exclude '小程序资料' ~/garden-guard-src/ /opt/garden-guard/ && $SUDO systemctl restart garden-guard"

if [[ "$MODE" == "--with-data" ]]; then
  echo "==> 迁移数据（和服务器上已有的数据合并，不会覆盖）"
  scp "$ROOT/data/state.json" "$TARGET:/tmp/gg-incoming.json"
  ssh "$TARGET" "set -e
    sleep 2
    KEY=\$($SUDO grep FAMILY_KEY /etc/garden-guard.env | cut -d= -f2)
    curl -fsS -X POST -H 'Content-Type: application/json' -H \"X-Family-Key: \$KEY\" --data-binary @/tmp/gg-incoming.json http://127.0.0.1:8787/api/sync -o /dev/null
    rm -f /tmp/gg-incoming.json
    echo '数据已合并到服务器'"
fi
echo "✅ 完成"
