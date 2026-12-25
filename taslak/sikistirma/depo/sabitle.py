# sabitle.py yazi.log kod.log : arama sonuçlarını JS ve Kalem dosyalarına yazar
import re,sys
def son(f):
    b=open(f,'rb').read(); return re.findall(rb'harf\)  ([^\t]*)\t(.{48})\t(-?\d+)\t(-?\d+)\n',b,re.S)[-1]
A=son(sys.argv[1]); K=son(sys.argv[2])
u,h,hz,ag=[x.decode('cp1254') for x in A]; ku=K[0].decode('cp1254')
h='        '+h; ag=int(ag)>>16
n=len(u.split()); assert n==len(ku.split())
def yaz(f,ciftler):
    s=open(f).read()
    for d,y in ciftler:
        assert len(re.findall(d,s))==1,(f,d); s=re.sub(d,lambda m:m.group(1)+y+m.group(2),s)
    open(f,'w').write(s)
js=lambda x:x.replace('\\','\\\\').replace('\n','\\n').replace("'","\\'")
kl=lambda x:x.replace('\\','\\\\').replace('\n','\\n').replace('"','\\"').replace('{','\\{')
yaz('js/sikistir.js',[(r"(YAZIDA = ').*(';)",js(u)),(r"(KODDA = ').*(';)",js(ku)),(r"(TÜRLER = ').*(';)",js(h)),(r"(HIZ = )\d+(,)",hz),(r"(AĞIRLIK = )\d+(;)",str(ag)),(r"(UZMAN = )\d+(,)",str(n))])
yaz('kaynak/model.kalem',[(r'(sabit YAZIDA = ").*(")',kl(u)),(r'(sabit KODDA = ").*(")',kl(ku)),(r'(sabit TÜRLER = ").*(")',kl(h)),(r"(HIZ = )\d+(,)",hz),(r"(AĞIRLIK = )\d+(\n)",str(ag)),(r"(UZMAN = )\d+(,)",str(n))])
print(n,'uzman',u,'|',ku,'|',repr(h),hz,ag)
