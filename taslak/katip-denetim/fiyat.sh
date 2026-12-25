# bir sürümün üç fiyatı: pay.py, boy.py, gerçek sıkıştırıcı
cd /tmp/claude-0/s/919849602988/scratchpad/katip-denetim
for f in "$@"; do
  cp $f.kalem fiyat/katip.kalem; cp $f.kalem agac2/kaynak/katip.kalem
  echo "$f: pay $(python3 pay.py $f.kalem | grep -o '[0-9]* bayt;') boy $(python3 ../butce/boy.py fiyat/katip.kalem | sed -n 1p | grep -o '[0-9]* bayt') gerçek $(cd agac2 && node araclar/bedel.mjs | grep -E 'kâtip|kaynak' | sed 's/kâğıda.*//' | tr -s ' ' | tr '\n' ' ')"
done
