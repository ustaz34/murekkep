# kur.sh: depo/ altındaki işlerimi gerçek depoya koyar (yalnız benim dosyalarım)
set -e
D=/tmp/claude-0/s/919849602988/scratchpad/sikistirma/depo; R=/home/user/murekkep
cp $D/js/sikistir.js $R/js/sikistir.js
for f in filiz model tohum sikistirma; do cp $D/kaynak/$f.kalem $R/kaynak/$f.kalem; done
cp $D/araclar/yap.mjs $R/araclar/yap.mjs
cp $D/testler/sikistirma.test.mjs $R/testler/sikistirma.test.mjs
if [ -f $D/araclar/ayar/OKU.md ]; then mkdir -p $R/araclar/ayar; cp $D/araclar/ayar/* $R/araclar/ayar/; fi
