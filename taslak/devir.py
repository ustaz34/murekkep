# Yarıda kalan görevlilerin dökümünden devir notu çıkarır: son özet, sonra yazdıkları, yaptıkları, son çıktılar.
import json,os,sys
K='/root/.claude/projects/-home-user/608f0ca9-dbb6-505f-926f-fc337e3dc9e5/subagents/workflows/'
C='/tmp/claude-0/s/919849602988/scratchpad/devir/'
E={'mangala':'wf_0c107908-c76/agent-a1c73c6483f7998d1','makineler':'wf_0c107908-c76/agent-a20e75f33169ae48c','okuyucu':'wf_0c107908-c76/agent-ab18f23a19d0a386e',
'goz-kilavuz':'wf_0c107908-c76/agent-a116dfae2d73a047a','meddah':'wf_3d1efa26-f6e/agent-a53b0a5e09fb5207b','sikistirma':'wf_4b80681b-c0e/agent-ac1d5dc8edef1852b',
'bilgi-sazende':'wf_8fcc2714-07a/agent-adc0c40995687b925','yaprak-kod':'wf_fcb5d501-a71/agent-a03575e402655ad47','foto':'wf_fcb5d501-a71/agent-a6e2ba32caf0a228d','istanbul':'wf_fcb5d501-a71/agent-acd55fd10130a34ed'}
def metin(c):
    if isinstance(c,str): return c
    r=[]
    for x in c or []:
        t=x.get('type')
        if t=='text': r.append(x['text'])
        elif t=='tool_result':
            y=x.get('content'); y=y if isinstance(y,str) else '\n'.join(z.get('text','') for z in (y or []) if isinstance(z,dict)); r.append('[çıktı] '+y)
        elif t=='tool_use':
            i=x['input']; r.append(f"[{x['name']}] {i.get('description') or ''} {i.get('file_path') or ''}\n"+str(i.get('command') or i.get('new_string') or i.get('content') or ''))
    return '\n'.join(r)
for ad,y in E.items():
    L=[json.loads(l) for l in open(K+y+'.jsonl',errors='replace')]
    son=-1
    for i,d in enumerate(L):
        m=d.get('message') or {}
        if d.get('isCompactSummary') or (m.get('role')=='user' and 'This session is being continued from a previous conversation' in metin(m.get('content'))[:3000]): son=i
    p=[f'# {ad}: yarıda kalan görevlinin devir notu\n\nTam döküm: {K}{y}.jsonl ({len(L)} satır)\n']
    if son>=0: p.append('## Son sıkıştırma özeti\n\n'+metin(L[son]['message']['content']))
    B=[]
    for d in L[son+1:]:
        m=d.get('message') or {}
        if m.get('role') not in('user','assistant'): continue
        t=metin(m.get('content')).strip()
        if not t: continue
        B.append((m['role'],t))
    p.append(f'## Özetten sonra yapılanlar ({len(B)} ileti)\n')
    for i,(r,t) in enumerate(B):
        yakın=len(B)-i<=24
        n=6000 if yakın else (700 if r=='assistant' else 260)
        p.append(('▶ ' if r=='assistant' else '  ')+(t if len(t)<=n else t[:n]+f' … ({len(t)} harf)'))
    s='\n\n'.join(p)
    open(C+ad+'.md','w').write(s)
    print(ad,'satır',len(L),'özet',son,'ileti',len(B),'not',len(s)//1000,'KB')
