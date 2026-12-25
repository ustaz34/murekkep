#!/bin/bash
# bash yedek.sh: bitmemiş işleri "yedek" dalına koyar; çalışma ağacına ve main'e dokunmaz.
set -e
S=/tmp/claude-0/s/919849602988/scratchpad R=/home/user/murekkep A=$S/yedek-agac
rm -rf $A; mkdir -p $A/taslak
cd $S
for d in sazende hezarfen yaprak-kod sikistirma diyet/cekirdek/kaynak diyet/cizgi/kaynak diyet/derleyici/kaynak diyet/derleyici/js diyet/cizgi/js diyet/cizgi/veri/gravur hazir readme makale yeni rontgen depo katip-denetim kilavuz-denetim; do
  [ -d "$d" ] || continue
  find "$d" -type f \( -name '*.kalem' -o -name '*.mjs' -o -name '*.js' -o -name '*.py' -o -name '*.md' -o -name '*.c' -o -name '*.h' -o -name '*.sh' -o -name '*.html' -o -name '*.css' \) -size -300k \
    -not -path '*/node_modules/*' -not -path '*/.git/*' -not -path '*/venv/*' -not -path '*/yapim/*' -not -path '*/temiz/*' -not -path '*/izsite/*' -not -path '*/lab2/*' -not -path '*/tarayicilar/*' -print0 | xargs -0 -r cp --parents -p -t $A/taslak
done
cp $S/*.mjs $S/*.py $S/*.sh $S/*.js $A/taslak/ 2>/dev/null || true
if grep -rIl -i -E -f $S/.ozel $A; then echo "özel bilgi var, gönderilmedi"; exit 1; fi
cd $R; export GIT_INDEX_FILE=$S/yedek.index; rm -f $GIT_INDEX_FILE
git read-tree HEAD; git add -A
(cd $A && git --git-dir=$R/.git --work-tree=$A add -A -f taslak)
agac=$(git write-tree); unset GIT_INDEX_FILE
c=$(git commit-tree $agac -p HEAD -m "Bitmemiş işlerin yedeği ($(date -u +%H:%M)); iş bitince bu dal kalkar [skip ci]

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01ER7c1ZrQk5L12Lz31wSQKT")
du -sh $A/taslak; git diff --shortstat HEAD $c
git push -q -f origin $c:refs/heads/yedek && echo "yedeklendi: ${c:0:7}"
