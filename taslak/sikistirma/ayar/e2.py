exec(open('e1.py').read().split("dene('sayım'")[0])
G0=("girdi[i] = ters[kayıt[durum[i]][i] >> 20]; }","girdi[i] = yeni >> i & 1 ? 0 : ters[kayıt[durum[i]][i] >> 20]; }")
SMY=("*q += SOLA((hedef - (*q >> 10)) / n, 10) + (n < 1023);","if (!(yeni >> i & 1)) *q += SOLA((hedef - (*q >> 10)) / n, 10) + (n < 1023);")
YAZ=("                g = g * 2 + bit;","                for (int i = 0; i < UZMAN; i++) if (yeni >> i & 1) kova[i][g] = geçiş[bit][0];\n                g = g * 2 + bit;")
T=YENI+[G0,SMY,YAZ]
dene('sayım',T+SAY)
# durumu 0 olan (bu dal hiç görülmemiş) girdi de 0 olsun mu?
D0=("girdi[i] = yeni >> i & 1 ? 0 : ters[kayıt[durum[i]][i] >> 20]; }","girdi[i] = !durum[i] ? 0 : ters[kayıt[durum[i]][i] >> 20]; }")
dene('durum 0 ise girdi 0',YENI+[G0,SMY,YAZ,(D0[0],D0[1])])
