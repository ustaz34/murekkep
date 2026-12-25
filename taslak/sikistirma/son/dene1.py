from son import *
g=json.load(open('../k/agac1.json')); m='KJUOS TBO abcJB bK1J OS 1JV KIB K26JL KJPBO aKJLEPB K a2LIWOS'.split(); k=['a']*12
def ser(i,v): L.ser(i,v)
yukle('gercek.bin'); A=ayar(m,k,g); ser(0,0); ser(1,1023); ser(2,0); t=olc(A); print('temel',round(t,1))
for v in (1,2,3,4): ser(0,v); print('SM seçici',v,round(olc(A)-t,1),flush=True)
ser(0,0)
for v in (127,255,511): ser(1,v); print('sayaç sınırı',v,round(olc(A)-t,1),flush=True)
ser(1,1023)
for v in (-100,-50,50,100,200,400): ser(2,v); print('eğri biçimi',v,round(olc(A)-t,1),flush=True)
ser(2,0)
