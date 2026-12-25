#!/bin/bash
# ara.sh "sorgu": Crossref'te ada göre arar (yalnızca makale adı/yazarı gönderilir)
curl -sS -m 25 -G "https://api.crossref.org/works" --data-urlencode "rows=5" --data-urlencode "select=DOI,title,author,container-title,volume,issue,page,issued" --data-urlencode "query.bibliographic=$1" | python3 -I -c "
import json,sys
t=sys.stdin.read()
try: v=json.loads(t)['message']['items']
except Exception as e: print('yanıt yok:', t[:120]); sys.exit()
for i in v:
    print(i['DOI'],'|',(i.get('title') or [''])[0][:170],'|',', '.join((a.get('given','')+' '+a.get('family','')) for a in i.get('author',[]))[:90],'|',(i.get('container-title') or [''])[0][:60],i.get('volume'),i.get('issue'),i.get('page'),i['issued']['date-parts'][0][0])
"; echo ---
