#!/bin/bash
# bütün kılavuz sayfaları: g/s1.png … g/s12.png
s="bekle 200; dokun 180 400; bekle 190; dokun 150 $((104+8*34+17)); bekle 200; çek g/s1.png 1"
for i in 2 3 4 5 6 7 8 9 10 11 12; do s="$s; tuş sağ; bekle 190; çek g/s$i.png 1"; done
node kos.mjs $1 $2 "$s"
