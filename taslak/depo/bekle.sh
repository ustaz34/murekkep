#!/bin/bash
# bash bekle.sh <koşu numarası>: GitHub'daki sınamanın bitmesini bekler, sayıları ve kalanları yazar
cd /home/user/murekkep
until [ "$(gh run view $1 --json status --jq .status 2>/dev/null)" = completed ]; do sleep 20; done
gh run view $1 --json conclusion,startedAt,updatedAt,headSha --jq '"\(.conclusion) \(.headSha[0:7]) \(.startedAt) → \(.updatedAt)"'
gh run view $1 --log 2>/dev/null | sed -E 's/^[^\t]*\t[^\t]*\t[0-9TZ:.\-]* ?//' > /tmp/claude-0/s/919849602988/scratchpad/depo/$1.log
grep -E "^not ok|# SKIP|^# (tests|pass|fail|skipped|duration)|##\[error\]" /tmp/claude-0/s/919849602988/scratchpad/depo/$1.log | cut -c1-240
awk '/^not ok/{n=0;p=1} p&&n<16{print "  | " substr($0,1,260);n++} n>=16{p=0}' /tmp/claude-0/s/919849602988/scratchpad/depo/$1.log | head -80
