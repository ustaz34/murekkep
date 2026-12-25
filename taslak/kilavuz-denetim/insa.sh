#!/bin/bash
# özel kopyayı kurar: depo + benim yeni/ dizinimdeki dosyalar + liderin birleştirmesi
set -e
K=/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim
bash $K/../ozel.sh $K/agac
cp /home/user/murekkep/kaynak/sayfa.kalem $K/agac/kaynak/sayfa.kalem
cp $K/yeni/okuma.kalem $K/yeni/kilavuz.txt $K/yeni/onsoz.txt $K/agac/kaynak/
cp $K/yeni/ornekler/*.kalem $K/agac/kaynak/ornekler/
cp $K/yeni/kilavuz.test.mjs $K/agac/testler/
python3 $K/../yama.py $K/agac
