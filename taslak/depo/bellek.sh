#!/bin/bash
# bash bellek.sh <dizin> <en çok MB> <en çok sn> <sınama…>: sınamayı koşturur, süreç ağacının en çok ne kadar bellek tuttuğunu yazar
cd "$1"; enc=$2; sn=$3; shift 3
for t in "$@"; do
  setsid node --test --test-reporter=tap "testler/$t" > /tmp/claude-0/s/919849602988/scratchpad/depo/bellek-$t.log 2>&1 & p=$!
  b=$(date +%s); en=0; neden=bitti
  while kill -0 $p 2>/dev/null; do
    r=$(ps -e -o pgid=,rss= | awk -v g=$p '$1==g {s+=$2} END {print int(s/1024)}')
    [ "${r:-0}" -gt $en ] && en=$r
    if [ "$en" -gt "$enc" ]; then kill -9 -$p; neden="bellek aşıldı"; break; fi
    if [ $(( $(date +%s) - b )) -gt $sn ]; then kill -9 -$p; neden="süre doldu"; break; fi
    sleep 0.2
  done
  echo "$t: en çok $en MB, $(( $(date +%s) - b )) sn, $neden, $(grep -c '^ok\|^    ok' /tmp/claude-0/s/919849602988/scratchpad/depo/bellek-$t.log) geçti, $(grep -c '^not ok\|^    not ok' /tmp/claude-0/s/919849602988/scratchpad/depo/bellek-$t.log) kaldı"
done
