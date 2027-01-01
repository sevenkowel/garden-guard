#!/usr/bin/env bash
# 推送拦截的自测（27-1-1，在 check.sh 里）：编一个仓库和一个假的远端，装上钩子真的推，看该拦的拦、该过的过。碰不到真的仓库和真的钩子
# 密钥、孩子的名字都是现编的；假的 check.sh 只留个记号，看本机有没有跑它
set -u; S="$(cd "$(dirname "$0")/.." && pwd)"; for v in $(env | grep -o '^GIT_[A-Z_]*'); do unset "$v"; done # 推送时 git 会带着 GIT_DIR，不去掉就会动到真的仓库
D="$(mktemp -d "${TMPDIR:-/tmp}/gg-hooks.XXXXXX")" || exit 1; trap 'rm -rf "$D"' EXIT; cd "$D" || exit 1; export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
git init -q --bare far.git; git init -q me; cd me || exit 1; git checkout -q -b main; git config user.email x@example.com; git config user.name x; git remote add origin ../far.git
mkdir -p scripts .github/workflows data miniprogram/web public; cp "$S"/scripts/{install-hooks.sh,selftest.mjs,test-safe.mjs,test-wxss.sh} scripts/; cp "$S"/.github/workflows/{selftest,check}.yml .github/workflows/
printf '#!/bin/bash\ntouch "$(git rev-parse --show-toplevel)/../跑了"; exit ${BAD:-0}\n' > scripts/check.sh; chmod +x scripts/check.sh; printf 'data/\n.tts-key\n' > .gitignore; echo 'view{color:red}' > miniprogram/web/web.wxss
R="$(node -e 'console.log(require("crypto").randomBytes(20).toString("hex"))')"; K="fake$R"; echo "$K" > .tts-key; echo '{"kids":{"k1":{"nickname":"小测试名"}}}' > data/state.json
git add -A; git commit -qm a; git push -q origin main 2>/dev/null; ./scripts/install-hooks.sh >/dev/null || { echo "✗ 钩子装不上"; exit 1; }
n=0; bad=0; no() { echo "✗ $1"; bad=$((bad + 1)); }
# t 说明 过|拦 跑|没跑 命令…
t() { local w="$1" want="$2/$3" g=过 r=没跑; shift 3; n=$((n + 1)); rm -f ../跑了; out="$("$@" 2>&1)" || g=拦; [[ -e ../跑了 ]] && r=跑; [[ "$g/$r" == "$want" ]] || { no "${w}：应该 ${want}，实际 $g/$r"; echo "$out" | sed 's/^✗/  ×/' | head -8; }; [[ "$out" != *"$R"* ]] || no "${w}：把密钥打出来了"; }
say() { [[ "$out" == *"$1"* ]] || { no "没说「$1」"; echo "$out" | sed 's/^✗/  ×/' | head -5; }; }
on() { git checkout -q -B "$1" "${2:-$G}"; }; put() { echo "$2" > "$1"; git add -A; git commit -qm "${3:-k}"; }; one() { git commit-tree 'HEAD^{tree}' -p origin/main -m l; } # one：拼成 main 上面的一个提交，和 selftest-push.sh 一样

put a.txt 1; G="$(git rev-parse HEAD)"
t '推 main' 拦 没跑 git push origin HEAD:main
t '推普通分支：本机不跑快检查' 过 没跑 git push origin HEAD:foo
t '推版本号' 过 没跑 bash -c 'git tag -a v1 -m v1 && git push origin v1'
t '普通分支和 main 一起' 拦 没跑 git push origin HEAD:foo2 HEAD:main
t '删远端分支' 过 没跑 git push origin :foo
on key; put leak.md "x $K"; t '最后一份里有本机存的密钥' 拦 没跑 git push origin HEAD:k1
git rm -q leak.md; git commit -qm gone; t '密钥先提交、后来删掉' 拦 没跑 git push origin HEAD:k2; say 中间的提交; say leak.md
on key; put t.md "ghp_$R"; git rm -q t.md; git commit -qm gone; t '中间提交里有假的 GitHub 令牌' 拦 没跑 git push origin HEAD:k3
on key; put .env 'A=1'; git rm -q .env; git commit -qm gone; t '中间提交里有 .env' 拦 没跑 git push origin HEAD:k4
on key; put b.txt 2 "说明里写了 $K"; t '提交说明里有密钥' 拦 没跑 git push origin HEAD:k5
on side; put s.md "$K"; git rm -q s.md; git commit -qm gone; on key; put c.txt 3; git merge -q --no-edit side; t '合并进来的那一支里有过密钥' 拦 没跑 git push origin HEAD:k6
on key; put p.md "/Users/""somebody/x"; put p.md ok; t '中间提交里有本机路径：不拦' 过 没跑 git push origin HEAD:k7
put p.md "/Users/""somebody/x"; t '最后一份里有本机路径' 拦 没跑 git push origin HEAD:k7
on old; git rm -q .github/workflows/check.yml; git commit -qm k; t '提交里没有 GitHub 的快检查：在本机跑' 过 跑 git push origin HEAD:o1; t '在本机跑、没过' 拦 跑 env BAD=1 git push origin HEAD:o2
if [[ "$(./scripts/test-wxss.sh)" != 跳过* ]]; then
  on css; put miniprogram/web/web.wxss 'view > text ~ text{color:red}'; t '小程序样式编译不了' 拦 没跑 git push origin HEAD:c1; say 样式
  put miniprogram/web/web.wxss 'view{color:blue}'; t '样式改好了' 过 没跑 git push origin HEAD:c1
else echo '· 这台机器没有微信的编译器，样式那两种没试'; fi

on self; t '推 selftest' 过 没跑 git push origin HEAD:selftest/a
t 'selftest 和 main 一起' 拦 没跑 git push origin HEAD:selftest/c HEAD:main
on self; put leak.md "x $K"; L="$(one)"; on self; t '工作区干净、要推的提交里有密钥' 拦 没跑 git push origin "$L:refs/heads/selftest/d"
put n.md 小测试名; L="$(one)"; t '提交里有孩子的名字' 拦 没跑 git push origin "$L:refs/heads/selftest/d"
on self; put p.png p; L="$(one)"; t '有新图没说看过' 拦 没跑 git push origin "$L:refs/heads/selftest/d"; t '有新图，看过了' 过 没跑 env GG_SEEN=看过图 git push origin "$L:refs/heads/selftest/d"
put d.txt 4; t '带着中间的提交' 拦 没跑 env GG_SEEN=看过图 git push origin HEAD:selftest/e
on self; git rm -q .github/workflows/selftest.yml; git commit -qm k; t 'selftest 里没有流程：在本机跑' 过 跑 git push origin "$(one):refs/heads/selftest/f"

# 防倒退：老脚本不许把新钩子换回去
H=.git/hooks/pre-push; on ver; t '同一版再装一次' 过 没跑 ./scripts/install-hooks.sh
sed 's/^VER=.*/VER=1/' scripts/install-hooks.sh > ../i1.sh; cp ../i1.sh scripts/i1.sh; A="$(cksum < $H)"; t '版本低的脚本' 拦 没跑 bash scripts/i1.sh; say 倒退; [[ "$(cksum < $H)" == "$A" ]] || no '版本低的脚本把钩子换掉了'
# 27-1-1 以前的脚本没有版本，是直接往钩子里写的
printf 'set -e\ncat > .git/hooks/pre-push <<X\nold\nX\n' > ../i0.sh; t '最老的脚本' 拦 没跑 bash ../i0.sh; [[ "$(cksum < $H)" == "$A" ]] || no '最老的脚本把钩子换掉了'
sed 's/^VER=.*/VER=99/' scripts/install-hooks.sh > scripts/i99.sh; t '版本高的脚本' 过 没跑 bash scripts/i99.sh; grep -q '^# 钩子版本 99$' $H || no '版本高的没换上去'
(( bad )) && { echo "✗ 推送拦截 $bad 处不对（试了 $n 种）"; exit 1; }; echo "✓ 推送拦截：试了 $n 种，该拦的拦、该过的过"
