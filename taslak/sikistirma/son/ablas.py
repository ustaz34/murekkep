from son import *
g=json.load(open('../k/agac1.json')); m='KJUOS TB abcJB bK1J OS 1JV KIB K26JL KJPBO aKJLEPB K a2LIWOS'.split(); k=['a']*12
yukle('son.bin'); t=olc(ayar(m,k,g)); print('son.bin',round(t))
for f in sorted(set(''.join(m))):
    C=[b.replace(f,'') for b in m]; C=[b for i,b in enumerate(C) if b and b not in C[:i]]
    if len(C)<12: 
        a=ayar(C,['a'],g)
    else: a=ayar(C,k,g)
    print(f,round(olc(a)-t),'uzman',len(C),flush=True)
for a,b in (('6','5'),('6','4'),('O','1'),('2','1'),('J','1'),('L','I'),('L','J'),('I','L'),('U','S'),('B','1'),('T','E'),('E','T'),('V','U'),('2','3')):
    C=[''.join(dict.fromkeys(x.replace(a,b))) for x in m]; C=[b_ for i,b_ in enumerate(C) if b_ and b_ not in C[:i]]; print(a,'->',b,round(olc(ayar(C,k if len(C)==12 else ['a'],g))-t),'uzman',len(C),flush=True)
