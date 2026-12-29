#!/usr/bin/env bash
# 花园保卫战 · 云服务器一键安装（Ubuntu 22.04 / 24.04，用 root 运行）
# 用法：sudo bash setup.sh 你的域名        例如：sudo bash setup.sh garden.example.com
#       sudo bash setup.sh none            域名还没备案好：先装好程序，只在服务器本机访问（可以用 SSH 隧道测试）
# 可以重复运行：已有的家庭密钥和数据不会被覆盖。备案通过后带上域名再运行一次即可开启 HTTPS
set -euo pipefail

DOMAIN="${1:-}"
if [[ -z "$DOMAIN" ]]; then echo "用法：sudo bash setup.sh 你的域名（还没有域名就写 none）"; exit 1; fi
if [[ $EUID -ne 0 ]]; then echo "请用 root 运行（前面加 sudo）"; exit 1; fi
HERE="$(cd "$(dirname "$0")" && pwd)"
APP_SRC="$(cd "$HERE/.." && pwd)"
NODE_VERSION="v22.11.0"

echo "==> 1/7 安装基础工具"
apt-get update -y
apt-get install -y curl rsync xz-utils ca-certificates openssl debian-keyring debian-archive-keyring apt-transport-https gnupg

echo "==> 2/7 安装 Node.js ${NODE_VERSION}（国内镜像）"
if ! command -v node >/dev/null || [[ "$(node -v)" != v22* ]]; then
  ARCH="$(uname -m)"; [[ "$ARCH" == "aarch64" ]] && ARCH=arm64 || ARCH=x64
  TARBALL="node-${NODE_VERSION}-linux-${ARCH}.tar.xz"
  curl -fsSL "https://registry.npmmirror.com/-/binary/node/${NODE_VERSION}/${TARBALL}" -o "/tmp/${TARBALL}" \
    || curl -fsSL "https://nodejs.org/dist/${NODE_VERSION}/${TARBALL}" -o "/tmp/${TARBALL}"
  rm -rf /usr/local/lib/nodejs && mkdir -p /usr/local/lib/nodejs
  tar -xJf "/tmp/${TARBALL}" -C /usr/local/lib/nodejs --strip-components=1
  ln -sf /usr/local/lib/nodejs/bin/node /usr/local/bin/node
fi
node -v

echo "==> 3/7 安装 Caddy（自动 HTTPS）"
if ! command -v caddy >/dev/null; then
  if curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg \
     && curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' -o /etc/apt/sources.list.d/caddy-stable.list \
     && apt-get update -y && apt-get install -y caddy; then
    echo "Caddy 已通过官方源安装"
  else
    echo "官方源不可用，改为直接下载"
    ARCH="$(uname -m)"; [[ "$ARCH" == "aarch64" ]] && ARCH=arm64 || ARCH=amd64
    curl -fsSL "https://caddyserver.com/api/download?os=linux&arch=${ARCH}" -o /usr/bin/caddy && chmod +x /usr/bin/caddy
    groupadd --system caddy 2>/dev/null || true
    useradd --system --gid caddy --create-home --home-dir /var/lib/caddy --shell /usr/sbin/nologin caddy 2>/dev/null || true
    mkdir -p /etc/caddy
    cat > /etc/systemd/system/caddy.service <<'UNIT'
[Unit]
Description=Caddy
After=network.target
[Service]
User=caddy
Group=caddy
ExecStart=/usr/bin/caddy run --environ --config /etc/caddy/Caddyfile
ExecReload=/usr/bin/caddy reload --config /etc/caddy/Caddyfile --force
Restart=always
AmbientCapabilities=CAP_NET_BIND_SERVICE
[Install]
WantedBy=multi-user.target
UNIT
  fi
fi

echo "==> 4/7 复制程序到 /opt/garden-guard"
id gardenguard >/dev/null 2>&1 || useradd --system --home /var/lib/garden-guard --shell /usr/sbin/nologin gardenguard
mkdir -p /opt/garden-guard /var/lib/garden-guard/backups
rsync -a --delete --exclude data --exclude deploy --exclude '.DS_Store' --exclude '*.command' --exclude '*.bat' "$APP_SRC/" /opt/garden-guard/
chown -R root:root /opt/garden-guard
chown -R gardenguard:gardenguard /var/lib/garden-guard
chmod 750 /var/lib/garden-guard

echo "==> 5/7 家庭密钥"
if [[ ! -f /etc/garden-guard.env ]]; then
  KEY="$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-20)"
  cat > /etc/garden-guard.env <<ENV
FAMILY_KEY=${KEY}
REQUIRE_KEY=1
HOST=127.0.0.1
PORT=8787
DATA_DIR=/var/lib/garden-guard
ENV
  chmod 600 /etc/garden-guard.env
fi

echo "==> 6/7 启动服务"
install -m 644 "$HERE/garden-guard.service" /etc/systemd/system/garden-guard.service
if [[ "$DOMAIN" == "none" ]]; then
  # 还没有域名：Caddy 先不对外提供任何网站，程序只监听本机
  echo "# 域名备案通过后运行：sudo bash setup.sh 你的域名" > /etc/caddy/Caddyfile
else
  mkdir -p "/etc/caddy/paths/${DOMAIN}" /etc/caddy/sites
  sed "s/__DOMAIN__/${DOMAIN}/g" "$HERE/Caddyfile.template" > /etc/caddy/Caddyfile
  # 带 www 的地址自动跳到不带 www 的（DNS 里要有 www 的解析记录）
  if [[ "$DOMAIN" != www.* ]]; then
    printf '\nwww.%s {\n\tredir https://%s{uri} permanent\n}\n' "$DOMAIN" "$DOMAIN" >> /etc/caddy/Caddyfile
  fi
fi
systemctl daemon-reload
systemctl enable --now garden-guard
systemctl restart garden-guard
systemctl enable --now caddy
systemctl reload caddy || systemctl restart caddy

echo "==> 7/7 每天凌晨 3 点再打包一份完整备份（保留 30 天）"
cat > /etc/cron.daily/garden-guard-backup <<'CRON'
#!/bin/sh
umask 077
install -d -m 700 /var/backups/garden-guard
tar -czf "/var/backups/garden-guard/data-$(date +%F).tar.gz" --exclude garden-guard/ai-keys.json -C /var/lib garden-guard
find /var/backups/garden-guard -name 'data-*.tar.gz' -mtime +30 -delete
CRON
chmod 755 /etc/cron.daily/garden-guard-backup

sleep 2
echo ""
echo "✅ 安装完成"
echo ""
if [[ "$DOMAIN" == "none" ]]; then
  echo "   网址：      还没有（域名备案通过后运行 sudo bash setup.sh 你的域名）"
  echo "   本机测试：  在 Mac 上运行 ssh -N -L 8788:127.0.0.1:8787 ubuntu@服务器IP，然后打开 http://localhost:8788"
else
  echo "   网址：      https://${DOMAIN}"
fi
echo "   家庭密钥：  $(grep FAMILY_KEY /etc/garden-guard.env | cut -d= -f2)"
echo "               （每台设备第一次打开时输入；请记在安全的地方）"
echo ""
echo "   程序状态：  systemctl status garden-guard"
echo "   程序日志：  journalctl -u garden-guard -f"
echo "   HTTPS 日志：journalctl -u caddy -f"
echo ""
echo "   ⚠️ 记得在云平台的「防火墙 / 安全组」里放行 80 和 443 端口"
echo "   ⚠️ 国内服务器要 ICP 备案通过后，域名才能访问、HTTPS 证书才能申请成功"
