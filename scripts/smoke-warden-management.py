#!/usr/bin/env python3
"""Run only against a fresh isolated local ERP. No production data."""
import os,json,time,datetime,zoneinfo,urllib.request,urllib.error,urllib.parse
base=os.environ.get('ERP_SMOKE_URL','http://127.0.0.1:5002')
assert urllib.parse.urlparse(base).hostname in ('127.0.0.1','localhost')
password=os.environ['KLU_ERP_ADMIN_PASSWORD']
def api(path,body=None,token=None,expected=(200,201),method=None):
 h={'Content-Type':'application/json'}
 if token: h['Authorization']='Bearer '+token
 req=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=h,method=method)
 try:
  with urllib.request.urlopen(req,timeout=25) as r: status,result=r.status,r.read()
 except urllib.error.HTTPError as r: status,result=r.code,r.read()
 assert status in expected,(path,status,result[:300])
 return json.loads(result) if result else None
def login(username): return api('/api/auth/login',dict(username=username,password=password))['token']
for attempt in range(12):
 try:
  admin=login('admin');break
 except (AssertionError,urllib.error.URLError):
  if attempt==11: raise
  time.sleep(5)
def new(name,role,**extra):
 u=api('/api/admin/users',dict(name=name,username=name,role=role,password=password,department='Computer Science',email=name+'@example.invalid',admissionYear=2026,**extra),admin)
 return u,login(u['username'])
a,wa=new('ward-a','WARDEN',hostelBlock='Block A')
b,wb=new('ward-b','WARDEN',hostelBlock='Block B')
_,wu=new('ward-unassigned','WARDEN')
s,sa=new('resident-a','STUDENT',hostelBlock='Block A',roomNumber='101')
other,sb=new('resident-b','STUDENT',hostelBlock='Block B',roomNumber='201')
applicant,st=new('applicant','STUDENT')
_,fac=new('teacher','FACULTY')
h='/api/services/hostel'
assert [r['username'] for r in api(h+'/residents',token=wa)]==[s['username']]
assert not api(h+'/residents',token=wu)
assert api(h+'/residents',token=sa)[0]['username']==s['username']
room=h+'/residents/'+str(s['id'])+'/room'
body=dict(roomNumber='102',previousRoom='101',reason='Test transfer')
api(room,body,wb,(403,),method='PUT');api(room,body,sa,(403,),method='PUT')
assert api(room,body,wa,method='PUT')['roomNumber']=='102'
api(room,body,wa,(409,),method='PUT')
assert api(h+'/my-room-info',token=sa)['roomNumber']=='102'
e='/api/klerp/entries'
enroll=api(e+'/HOSTEL_ENROLLMENT',dict(title='2-Sharing',metaValue='2026 · Block: Block A',details='Synthetic application'),st)
assert any(row['id']==enroll['id'] for row in api(e+'/HOSTEL_ENROLLMENT',token=wa))
assert not api(e+'/HOSTEL_ENROLLMENT',token=wb)
api(e+'/HOSTEL_ENROLLMENT',token=fac,expected=(403,))
decision=dict(status='APPROVED',handlerNotes='Synthetic bed availability checked')
api(e+'/'+str(enroll['id'])+'/handle',decision,wb,(403,))
assert api(e+'/'+str(enroll['id'])+'/handle',decision,wa)['status']=='APPROVED'
reg=api(e+'/HOSTEL_ROOM_REG',dict(title='Block A · Room 103',metaValue='Bed A',details='Synthetic preference'),st)
assert api(e+'/'+str(reg['id'])+'/handle',decision,wa)['status']=='APPROVED'
assert api(h+'/my-room-info',token=st)['roomNumber']=='103'
api(e+'/'+str(reg['id'])+'/handle',decision,wa,(409,))
now=datetime.datetime.now(zoneinfo.ZoneInfo('Asia/Kolkata')).replace(tzinfo=None)
p=dict(hostelBlock='Block A',roomNo='102',reason='Synthetic outing',outTime=(now+datetime.timedelta(hours=1)).isoformat(),expectedReturn=(now+datetime.timedelta(hours=3)).isoformat())
api(h+'/gate-passes',{**p,'hostelBlock':'Block B'},sa,(400,))
saved=api(h+'/gate-passes',p,sa)
assert not api(h+'/gate-passes',token=wb)
api(h+'/gate-passes/'+str(saved['id'])+'/approve',{},wb,(403,))
assert api(h+'/gate-passes/'+str(saved['id'])+'/approve',{},wa)['status']=='WARDEN_APPROVED'
m='/api/services/maintenance/tickets'
ticket=api(m,dict(location='Block A',issue='Synthetic broken light',priority='MEDIUM'),sa)
assert not api(m,token=wb)
api(m+'/'+str(ticket['id'])+'/resolve',{},wb,(403,))
assert api(m+'/'+str(ticket['id'])+'/resolve',{},wa)['status']=='RESOLVED'
assert api(m,token=sa)[0]['status']=='RESOLVED'
print('PASS: assigned block resident scope, unassigned Warden denied, room transfer and stale-write guard, student enrollment and real allocation, cross-block denial, out-pass validated and approved, scoped complaint resolved.')
