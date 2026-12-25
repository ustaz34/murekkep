from son import *
import re
g=json.load(open('../k/agac1.json')); m='KJUOS TBO abcJB bK1J OS 1JV KIB K26JL KJPBO aKJLEPB K a2LIWOS'.split(); k=['a']*12
b=yukle('tam.bin'); f=np.zeros(len(b),np.float32); A=ayar(m,k,g); r=L.kosu(ct.byref(A),0,f.ctypes.data_as(ct.c_void_p)); B=b.tobytes(); c=np.concatenate([[0],np.cumsum(f.astype(np.float64))])/8
p=[x.start() for x in re.finditer(rb'(?m)^#: ',B)]+[len(B)]
top=0
for a,z in zip(p,p[1:]):
    ad=B[a+3:B.index(b'\n',a)].decode('cp1254'); print('%-18s %7d %8.0f  %.3f bit/harf'%(ad,z-a,c[z]-c[a],8*(c[z]-c[a])/(z-a)))
print(r)
