#!/usr/bin/env python3
"""Local synthetic student reference flow; run with a new H2 preview DB."""
import os,urllib.request,urllib.error,urllib.parse,json
base=os.environ.get('ERP_SMOKE_URL','http://127.0.0.1:5000')
assert urllib.parse.urlparse(base).hostname in ('127.0.0.1','localhost')
pw=os.environ['KLU_ERP_ADMIN_PASSWORD']
def api(path,body=None,token=None,expected=(200,201)):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 req=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=h)
 try:
  with urllib.request.urlopen(req,timeout=20) as r:status,b=r.status,r.read()
 except urllib.error.HTTPError as r:status,b=r.code,r.read()
 data=json.loads(b) if b else None
 assert status in expected,(path,status,expected,data)
 return data
def login(u):return api('/api/auth/login',dict(username=u,password=pw))['token']
admin=login('admin')
def new(role,u,department='Computer Science'):
 api('/api/admin/users',dict(username=u,name=u,role=role,password=pw,department=department,admissionYear=2026,email=u+'@example.invalid'),admin)
 return login(u)
a=new('STUDENT','ref-student-a');b=new('STUDENT','ref-student-b');w=new('WARDEN','ref-warden');f=new('FACULTY','ref-faculty','Mechanical');f2=new('FACULTY','ref-faculty-own');ad=new('ADMISSION','ref-admission')
infra='/api/klerp/entries/INFRA_FEEDBACK';club='/api/klerp/entries/CLUBS'
assert api('/api/klerp/catalog/INFRA_SOFTWARE',token=a)['items']
form=dict(title='Demo lab',metaValue='Rating: 5/5',details='Synthetic test only')
api(infra,{**form,'details':''},a,(400,));api(infra,form,w,(403,));entry=api(infra,form,a);assert api(infra,token=a)[0]['status']=='SUBMITTED'
assert api(infra,token=b)==[];api(infra,token=f,expected=(403,));api(infra,token=ad,expected=(403,))
resolve=f"/api/klerp/entries/{entry['id']}/handle"; payload=dict(status='RESOLVED',handlerNotes='Synthetic resolution')
api(resolve,payload,a,(403,));api(resolve,payload,f,(403,));assert api(resolve,payload,w)['status']=='RESOLVED';api(resolve,payload,w,(409,));assert api(infra,token=a)[0]['handlerNotes']==payload['handlerNotes']
print('PASS: software catalog, validated feedback -> Warden resolution -> student history; cross-role and duplicate handling denied.',flush=True)
form=dict(title='NSS & Social Immersive Wing',metaValue='Register to Club · 25 SIL pts',details='Category: Social Service')
api(club,{**form,'metaValue':'Register to Club · 999 SIL pts'},a,(400,));e=api(club,form,a);api(club,form,a,(409,));assert api(club,token=b)==[];assert api(club,token=f)==[]
assert api(club,token=f2)[0]['id']==e['id'];api(club,token=w,expected=(403,))
review=f"/api/klerp/entries/{e['id']}/handle";decision=dict(status='APPROVED',handlerNotes='Synthetic review')
api(review,decision,f,(403,));api(review,decision,w,(403,));assert api(review,decision,f2)['status']=='APPROVED';api(review,decision,admin,(409,));assert api(club,token=a)[0]['status']=='APPROVED'
print('PASS: club registration -> scoped faculty approval -> student history, canonical points, duplicate and unrelated staff denied.',flush=True)
rank='/api/klerp/entries/CAREER_CHOICE'; r=api(rank,dict(title='Priority 1: Higher education',metaValue='1. Higher education | 2. Placement | 3. Social Service | 4. Research & Development | 5. Entrepreneurship | 6. Others',details='Synthetic priority'),a)
assert api(rank,token=a)[0]['metaValue']==r['metaValue'];assert api(rank,token=b)==[]
print('PASS: career order saved, read back, and student-isolated.',flush=True)
