#!/usr/bin/env python3
"""Campus action regression against a fresh isolated local-preview database.
Run only with a localhost server. Creates fictional users and records; never use a production database.
"""
import os, secrets, urllib.request, urllib.error, urllib.parse, json, datetime, zoneinfo
base=os.environ.get('ERP_SMOKE_URL','http://127.0.0.1:5000')
if urllib.parse.urlparse(base).hostname not in ('127.0.0.1','localhost'):
    raise SystemExit('Only fresh local-preview instances are supported')
pw=os.environ['KLU_ERP_ADMIN_PASSWORD']
def api(path,body=None,token=None,expected=(200,201),method=None):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 req=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=h,method=method)
 try:
  with urllib.request.urlopen(req,timeout=12) as r:status,b=r.status,r.read()
 except urllib.error.HTTPError as r:status,b=r.code,r.read()
 data=json.loads(b) if b else None
 if status not in expected:raise AssertionError(f'{path}: HTTP {status} expected {expected} {str(data)[:300]}')
 return data
def login(u):return api('/api/auth/login',dict(username=u,password=pw))['token']
def post(path,body=None,token=None,expected=(200,201)):return api(path,body,token,expected,'POST')
def new(role,name,**fields):
 u=post('/api/admin/users',dict(name=name,username=name,role=role,password=pw,department='Computer Science',admissionYear=2026,email=name+'@example.invalid',**fields),admin)
 return login(u['username'])
admin=login('admin')
st1=new('STUDENT','student-one',hostelBlock='Demo Block',roomNumber='A101');st2=new('STUDENT','student-two',hostelBlock='Other Block',roomNumber='B101');ward=new('WARDEN','warden-one',hostelBlock='Demo Block');fac=new('FACULTY','faculty-one');adm=new('ADMISSION','admission-one')
h='/api/services/hostel/gate-passes'; now=datetime.datetime.now(zoneinfo.ZoneInfo('Asia/Kolkata')).replace(tzinfo=None)
payload=dict(hostelBlock='Demo Block',roomNo='A101',reason='Fictional visit',outTime=(now+datetime.timedelta(hours=1)).isoformat(),expectedReturn=(now+datetime.timedelta(hours=3)).isoformat())
post(h,{**payload,'expectedReturn':payload['outTime']},st1,(400,));post(h,payload,ward,(403,));p=post(h,payload,st1);purl=h+'/'+str(p['id']);post(purl+'/approve',token=st1,expected=(403,));assert not api(h,token=st2)
assert post(purl+'/approve',token=ward)['status']=='WARDEN_APPROVED';post(purl+'/approve',token=ward,expected=(409,));post(purl+'/reject',token=ward,expected=(409,));api(purl,token=ward,expected=(409,),method='DELETE');assert api(h,token=st1)[0]['qrCode']
p2=post(h,payload,st1);p2url=h+'/'+str(p2['id']);assert post(p2url+'/reject',token=ward)['status']=='REJECTED';post(p2url+'/approve',token=ward,expected=(409,));print('PASS: valid gate pass request -> Warden approval / rejection, QR sync, duplicate transition blocked, reviewed record retained.',flush=True)
m='/api/services/maintenance/tickets';data=dict(location='Demo Block',issue='Fictional light',priority='HIGH');post(m,{**data,'issue':''},st1,(400,));t=post(m,data,st1);turl=m+'/'+str(t['id']);assert not api(m,token=st2);api(m,token=adm,expected=(403,));post(turl+'/resolve',token=st1,expected=(403,));assert post(turl+'/resolve',token=ward)['status']=='RESOLVED';post(turl+'/resolve',token=ward,expected=(409,));assert api(m,token=st1)[0]['status']=='RESOLVED';print('PASS: maintenance ticket -> Warden resolution -> student update; other student denied; duplicate action blocked.',flush=True)
q='/api/services/procurement/indents';data=dict(itemName='Demo keyboard',quantity=2,estimatedCost=1000);post(q,{**data,'quantity':0},fac,(400,));p=post(q,data,fac);qurl=q+'/'+str(p['id']);api(q,token=st1,expected=(403,));assert not api(q,token=ward);post(qurl+'/grn',token=admin,expected=(409,));post(qurl+'/issue-po',token=fac,expected=(403,));assert post(qurl+'/issue-po',token=admin)['status']=='PO_ISSUED';post(qurl+'/issue-po',token=admin,expected=(409,));assert post(qurl+'/grn',token=admin)['status']=='GRN_ACCEPTED';post(qurl+'/grn',token=admin,expected=(409,));assert api(q,token=fac)[0]['status']=='GRN_ACCEPTED';p=post(q,data,admin);post(q+'/'+str(p['id'])+'/issue-po',token=admin,expected=(403,));print('PASS: valid indent -> independent Admin PO -> GRN -> requester status; premature, duplicate and self-approval blocked.',flush=True)
