Y=${1:-yeni/ornekler/saat.kalem}; rm -f g/s_?.png
node prog.mjs $Y "bekle 200; çek g/s_1.png 2" --gun 20810 --gunms $((10*3600000+10*60000+25000)) | tail -1
node prog.mjs $Y "bekle 200; çek g/s_2.png 2" --gun 20815 --gunms $((17*3600000+31*60000+5000)) | tail -1
node prog.mjs $Y "bekle 200; çek g/s_3.png 2" --gun 20820 --gunms $((22*3600000+47*60000+40000)) | tail -1
node prog.mjs $Y "bekle 200; çek g/s_4.png 2" --gun 20824 --gunms $((6*3600000+25*60000+30000)) | tail -1
python3 levha.py g/s.png 4 1 g/s_1.png g/s_2.png g/s_3.png g/s_4.png
