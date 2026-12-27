#!/usr/bin/env bash
# 服务器地址（登录名@IP）不写在仓库里。别的脚本这样用：source deploy/host.sh; H="$(gg_host)"
# 先看环境变量 GG_HOST，没有就读 deploy/.host —— 这个文件自己建，里面只写一行，例如：ubuntu@服务器IP（它不进仓库）
gg_host() {
  local f h
  f="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/.host"
  h="${GG_HOST:-}"
  if [[ -z "$h" && -f "$f" ]]; then h="$(grep -v '^[[:space:]]*#' "$f" | head -1 | tr -d '[:space:]')"; fi
  if [[ -z "$h" ]]; then
    echo "✗ 不知道服务器地址。在 deploy 文件夹里建一个叫 .host 的文件，里面只写一行：ubuntu@服务器IP" >&2
    echo "  一条命令就行（把「服务器IP」换成真的；这个文件不会进仓库）：echo 'ubuntu@服务器IP' > deploy/.host" >&2
    return 1
  fi
  if [[ ! "$h" =~ ^[A-Za-z0-9._-]+@[A-Za-z0-9.:_-]+$ ]]; then echo "✗ 服务器地址写得不对（应该像 ubuntu@服务器IP）：$h" >&2; return 1; fi
  echo "$h"
}
