# esle.sh: bütün uygulamalarla özel bir kopya kurar (kopya/), benim dosyalarımı üstüne koyar
set -e
B=/tmp/claude-0/s/919849602988/scratchpad/sikistirma; S=/tmp/claude-0/s/919849602988/scratchpad
rm -rf $B/kopya; mkdir -p $B/kopya/yapim
R=/home/user/murekkep
mkdir -p $B/uyg; rm -f $B/uyg/*
cp $R/veri/istanbul/istanbul.kalem $R/veri/istanbul/hezarfen.kalem $B/uyg/
bash $S/ozel.sh $B/kopya "$@" 
cp $B/uyg/*.kalem $B/kopya/kaynak/
cp -r $R/belgeler $B/kopya/
cp $B/depo/js/sikistir.js $B/kopya/js/; cp $B/depo/kaynak/*.kalem $B/kopya/kaynak/
[ -f $B/depo/araclar/yap.mjs ] && cp $B/depo/araclar/yap.mjs $B/kopya/araclar/
[ -d $B/depo/araclar/ayar ] && cp -r $B/depo/araclar/ayar $B/kopya/araclar/
ls $B/depo/testler/*.mjs >/dev/null 2>&1 && cp $B/depo/testler/*.mjs $B/kopya/testler/
python3 $B/depo/yama/matbaa.py $B/kopya/kaynak/matbaa.kalem
cd $B/kopya && python3 - <<'PY'
s=open('kaynak/sira.txt').read()
if 'sikistirma.kalem' not in s: s=s.replace('matbaa.kalem ','model.kalem model\nfiliz.kalem filiz\nsikistirma.kalem sıkıştırma\nmatbaa.kalem ',1)
if 'tohum.kalem' not in s: s=s.replace('acilis.kalem ','tohum.kalem tohum\nacilis.kalem ',1)
open('kaynak/sira.txt','w').write(s)
PY
