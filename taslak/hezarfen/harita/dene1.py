import numpy as np, re, pay
eski=open('../eski/istanbul.kalem',encoding='utf-8').read()
i=eski.index('Alfabe = '); j=eski.index('iş rakam(')
veri=eski[i:j]
print('bütün veri', pay.pay(veri))
h=re.search(r'Harita = \[.*?\]\n',veri,re.S)[0]
print('harita', pay.pay(h), len(h))
# tek uzun metin olsa?
s=''.join(re.findall(r'"((?:[^"\\]|\\.)*)"',h)); print('tek metin', pay.pay('Harita = "'+s+'"\n'), len(s))
for ad in ['Şekiller = \\[.*?"\\]\n','Yapı_verisi = .*?\n','Cami_verisi = .*?\n','Kule_verisi = \\[.*?"\\]\n','Sur_verisi = .*?\n','Semt_verisi = .*?\n']:
    m=re.search(ad,veri,re.S)[0]; print(ad[:12],pay.pay(m),len(m))
