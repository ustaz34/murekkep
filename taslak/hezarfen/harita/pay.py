# Bir metin parçasının (sistemin yanında) kâğıttaki payı
import sys; sys.path.insert(0,'/tmp/claude-0/s/919849602988/scratchpad/butce'); sys.dont_write_bytecode=True
import boy as B
def toplam(metin, ad='istanbul'):
    l=list(B.parça); b=b'#: '+ad.encode()+b'\n'+metin.encode('cp1254')
    l.insert([i for i,(a,_) in enumerate(l) if a=='içindekiler'][0],(ad,b))
    return B.boy(b''.join(p for _,p in l))
def pay(metin, taban=''): return toplam(taban+metin)-toplam(taban)
if __name__=='__main__':
    for y in sys.argv[1:]: print(y, pay(open(y,encoding='utf-8').read()))
