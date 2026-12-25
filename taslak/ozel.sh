#!/bin/bash
# Bütün sistemin özel bir kopyası (a private copy of the WHOLE system, every finished app wired in):
#   bash ozel.sh <hedef dizin> [Bölüm=iş:dosya1,dosya2 …]
# e.g. bash ozel.sh /tmp/…/sazende/agac Sazende=sazende:saz,sazende
# copies the current repository to <hedef dizin>, adds kaynak/<dosya>.kalem to the compile list and opens
# iş <iş> from the contents page entry <Bölüm>. Rerun it after changing files in the repository.
# Then for instance:  cd <hedef dizin> && node araclar/dene.mjs "bekle 200; dokun 180 120; bekle 60; çek a.png 2"
set -e
S=/tmp/claude-0/s/919849602988/scratchpad; H=$1; shift
mkdir -p $H/veri; cd /home/user/murekkep
rm -rf $H/kaynak $H/js $H/araclar $H/okuyucu $H/makine $H/testler
cp -r kaynak js araclar okuyucu makine package.json testler $H/
for d in hat gravur hurufat; do rm -rf $H/veri/$d; cp -r veri/$d $H/veri/; done
mkdir -p $H/veri/sair; cp veri/sair/sair.bin $H/veri/sair/
cp $S/yeni/* $H/kaynak/
python3 $S/yama.py $H
for e in "$@"; do
  b=${e%%=*}; r=${e#*=}; i=${r%%:*}; d=${r#*:}
  for f in ${d//,/ }; do sed -i "s|^icindekiler.kalem|$f.kalem $f\n&|" $H/kaynak/sira.txt; done
  sed -i "s|^\(    \"$b\", .*\)boş_sayfa|\1$i|" $H/kaynak/icindekiler.kalem
done
