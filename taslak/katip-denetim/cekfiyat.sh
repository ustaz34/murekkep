# çekirdekteki düzeltmenin yazılışlarını gerçek sıkıştırıcıyla tartar
cd /tmp/claude-0/s/919849602988/scratchpad/katip-denetim/agac2
cp kaynak/cekirdek.kalem ../cekirdek.agac2.yedek
tart() {
  cp ../cekirdek.agac2.yedek kaynak/cekirdek.kalem
  python3 - "$1" <<'P'
import sys, re
y='kaynak/cekirdek.kalem'; s=open(y,encoding='utf-8').read()
s2=re.sub(r'    eğer Boş > YER_SONU: Boş = a; .*\n', lambda m: '    eğer Boş > YER_SONU: Boş = a; ' + sys.argv[1] + '\n', s)
assert re.search(r'eğer Boş > YER_SONU', s); open(y,'w',encoding='utf-8').write(s2)
P
  echo "$(node araclar/bedel.mjs | grep -E 'kaynak' | sed 's/kâğıda.*//' | tr -s ' ') | $1"
}
tart "aygıt(0)"
tart "yer(boy)"
tart "yer(boy)                  # yığını taşırıp durur"
tart "yer(boy)                  # yığın taşar, kesildi() toparlar"
tart "yer(boy)                  # yığın da taşsın ki kesilsin"
tart "yer(boy)                  # yığını taşırır, makine keser"
cp ../cekirdek.agac2.yedek kaynak/cekirdek.kalem
