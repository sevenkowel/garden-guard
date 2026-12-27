#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "没有找到 Node.js，请先到 https://nodejs.org 下载安装 LTS 版本。"
  read -n 1 -s -r -p "按任意键退出"
  exit 1
fi
node server.js
