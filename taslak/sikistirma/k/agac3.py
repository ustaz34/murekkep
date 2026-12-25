from kesin3 import *
ms=open('lab/c12.txt').readline().strip(); B=oku(ms)
def d(g,**k):
    yukle('gercek.bin',0,g); p=par(B,g,**k); r=olc(p); return round(r),round(p.serbest[6]/212471,2)
U='aeıioöuü'; 
A={'G3':G3,
'ayraçlı':[' ','\n=,.()[]','"#-+*:>;',U,'rnlykdtm','sbğgpzşç','01234568'],
'ayraç2':[' ','\n=,.()[]','"#-+*:;_',U,'rnlykdtm','sbğgpzşç','01234568'],
'rakam07':[' ','\n=,.()[]','"#-+*:>;',U,'rnlykdtm','sbğgpzşç','01234567'],
'ayraç{}':[' ','\n=,.()[]','"#-+*:{}',U,'rnlykdtm','sbğgpzşç','01234568'],
'v c':[' ','\n=,.()[]','"#-+*:>;',U,'rnlykdtm','sbğgpvcç','01234568'],
'sessiz2':[' ','\n=,.()[]','"#-+*:>;',U,'nrldktym','sşzbpgğç','01234568'],
'x':[' ','\n=,.()[]','"#-+*:>;','aeıiuüoö','nrlkdtym','sşzbpgğç','01234568'],
'gp':[' ','\n=,.()[]','"#-+*:>;','aeıiuüoö','nrlmdtky','sşzbgğpç','01234568']}
for a,g in A.items(): print(a,d(g),flush=True)
