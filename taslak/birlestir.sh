# Depoyu özel kopyaya alır, üstüne henüz birleştirilmemiş dosyaları koyar.
S=/tmp/claude-0/s/919849602988/scratchpad
mkdir -p $S/agac/veri
cd /home/user/murekkep
rm -rf $S/agac/kaynak $S/agac/js $S/agac/araclar $S/agac/okuyucu $S/agac/makine
cp -r kaynak js araclar okuyucu makine package.json testler $S/agac/
for d in hat gravur hurufat; do rm -rf $S/agac/veri/$d; cp -r veri/$d $S/agac/veri/; done
cp $S/yeni/* $S/agac/kaynak/
python3 $S/yama.py
