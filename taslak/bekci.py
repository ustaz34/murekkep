# Ajanlardan biri daha bitince çıkar: python3 bekci.py <bilinen biten sayısı>
import glob,os,sys,time
base='/root/.claude/projects/-home-user/608f0ca9-dbb6-505f-926f-fc337e3dc9e5/subagents/workflows/'
ad={'a03575e402':'yaprak-kod','a0b6092d58':'hurufat','a13f45eec4':'araştırma','a198ca1020':'hat','a5256d8834':'gravür','a6e2ba32ca':'foto','a98844c2f7':'saz','ac44286974':'şair','acd55fd101':'istanbul','a1c73c6483':'mangala','a20e75f331':'makineler','a819de84a4':'sınama','a84878fa59':'kâtip','ab18f23a19':'okuyucu','ac2c34ca1f':'kılavuz','ac1d5dc8ed':'sıkıştırma'}
def durum():
    b=set(); h=set()
    for f in glob.glob(base+'*/agent-*.jsonl'):
        k=os.path.basename(f)[6:16]; h.add(k)
        for l in open(f):
            if '"name":"StructuredOutput"' in l and '"tool_use"' in l: b.add(k); break
    return b,h
ilk,_=durum()
if len(sys.argv)>1: ilk=set(sys.argv[1].split(','))
while True:
    b,h=durum()
    if b-ilk:
        print('bitti:',[ad.get(k,k) for k in b-ilk],'toplam',len(b),'/',len(h)); print(','.join(sorted(b))); break
    time.sleep(20)
