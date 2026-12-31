#!/usr/bin/env python3
"""Exercise real course groups and direct chat on a fresh isolated local ERP only."""
import os, json, urllib.request, urllib.error, urllib.parse, datetime, base64, io, wave, struct, uuid
base=os.environ.get('ERP_SMOKE_URL','http://127.0.0.1:5000')
assert urllib.parse.urlparse(base).hostname in ('127.0.0.1','localhost')
pw=os.environ['KLU_ERP_ADMIN_PASSWORD']
def api(path,body=None,token=None,expected=(200,201),method=None,raw=False,headers=None):
    h={'Content-Type':'application/json',**(headers or {})}
    if token:h['Authorization']='Bearer '+token
    data=body if isinstance(body,bytes) else json.dumps(body).encode() if body is not None else None
    req=urllib.request.Request(base+path,data=data,headers=h,method=method)
    try:
        with urllib.request.urlopen(req,timeout=35) as r: status,b=r.status,r.read()
    except urllib.error.HTTPError as r:status,b=r.code,r.read()
    assert status in expected,(path,status,expected,b[:500])
    if raw:return b
    return json.loads(b) if b else None
def login(u):return api('/api/auth/login',dict(username=u,password=pw))['token']
admin=login('admin')
def user(role,name):
    val=api('/api/admin/users',dict(name=name,role=role,password=pw,department='Computer Science',admissionYear=2026,email=name.lower().replace(' ','-')+'@example.invalid',feeDue=0),admin)
    return val,login(val['username'])
s1,t1=user('STUDENT','Chat Student One');s2,t2=user('STUDENT','Chat Student Two');s3,t3=user('STUDENT','Chat Outsider');f1,tf1=user('FACULTY','Chat Teacher One');f2,tf2=user('FACULTY','Chat Teacher Two');f3,tf3=user('FACULTY','Chat Unassigned');warden,tw=user('WARDEN','Chat Warden')
prefix='/api/messages'
assert api(prefix+'/conversations',token=t1)==[]; api(prefix+'/conversations',token=admin,expected=(403,));api(prefix+'/conversations',token=tw,expected=(403,));api(prefix+'/conversations',expected=(401,))
now=datetime.datetime.now()
iso=lambda x:x.replace(microsecond=0).isoformat()
term='2026-27 EVEN';code='CHAT101';encoded=urllib.parse.quote(term,safe='')
def post(path,d,t=admin):return api(path,d,t)
def advance(stage):post('/api/academic/terms/'+encoded+'/advance',dict(state=stage))
post('/api/academic/terms',dict(code=term,startsAt=iso(now-datetime.timedelta(days=1)),endsAt=iso(now+datetime.timedelta(days=60)),registrationStartsAt=iso(now-datetime.timedelta(days=1)),registrationEndsAt=iso(now+datetime.timedelta(days=7)),maxCredits=12))
advance('CONFIGURED');advance('COURSE_OFFERING_OPEN')
reg='/api/academic/registrations'
post(reg+'/offerings',dict(semester=term,registrationMode='Regular Course Registration',courseCode=code,courseName='Campus Messaging QA',department='Computer Science',credits=3))
for i,f in enumerate([f1,f2],1):
    post(reg+'/sections/assign',dict(semester=term,courseCode=code,courseName='Campus Messaging QA',sectionCode='S0'+str(i),facultyUsername=f['username'],slotCode='A'+str(i),dayPattern='MON,WED,FRI',timeFrame='09:00 - 10:00' if i==1 else '10:00 - 11:00',room='LAB'+str(i),capacity=20))
# Faculty automatically sees assigned course even before students enroll.
def groups(token):return [x for x in api(prefix+'/conversations',token=token) if x['kind']=='COURSE']
g=next(x for x in groups(tf1) if x['courseCode']==code)
assert g['id']==next(x for x in groups(tf2) if x['courseCode']==code)['id']
assert not groups(tf3) and not groups(t1)
advance('FACULTY_AUTHORIZATION_OPEN')
for s in [s1,s2]:
    fee=post('/api/finance/fees/demand',dict(studentId=s['institutionalId'],feeHead='SEMESTER TUITION FEE',amount=10,semester=term))
    post('/api/finance/fees/'+str(fee['id'])+'/pay',dict(amount=10,receiptReference='SYNTHETIC-'+s['username']))
    post(reg+'/access/grant',dict(studentIdentifier=s['institutionalId'],semester=term,remarks='Synthetic fees cleared'))
advance('REGISTRATION_OPEN')
for i,(s,t) in enumerate([(s1,t1),(s2,t2)],1):
    post(reg,dict(semester=term,registrationMode='Regular Course Registration',courseCode=code,sectionCode='S0'+str(i)),t)
    pending=post(reg+'/save',dict(semester=term),t)
    assert any(x['status']=='SUBMITTED' for x in pending['registrations'])
    assert not groups(t), 'pending registration should not join'
    post(reg+'/access/review',dict(studentIdentifier=s['institutionalId'],semester=term,approve=True,reason='QA approved'))
key=g['id']
assert groups(t1)[0]['id']==key==groups(t2)[0]['id']
assert groups(t1)[0]['memberCount']==4
members=api(prefix+'/'+key+'/members',token=t1)
assert {x['username'] for x in members}=={x['username'] for x in [s1,s2,f1,f2]},members
for t in [t3,tf3]:
    api(prefix+'/'+key+'/history',token=t,expected=(403,));api(prefix+'/'+key+'/members',token=t,expected=(403,))
print('PASS: real course registration -> same group across sections, all assigned faculty, nonmembers denied',flush=True)
def send(key,token,text='',file=None,expected=(200,201)):
    boundary='----chatqa'+uuid.uuid4().hex
    buf=bytearray()
    def part(name,value,filename=None,mime=None):
        buf.extend(('--'+boundary+'\r\nContent-Disposition: form-data; name="'+name+'"'+('; filename="'+filename+'"' if filename else '')+'\r\n'+('Content-Type: '+mime+'\r\n' if mime else '')+'\r\n').encode());buf.extend(value);buf.extend(b'\r\n')
    part('text',text.encode())
    if file:part('file',file[1],file[0],file[2])
    buf.extend(('--'+boundary+'--\r\n').encode())
    return api(prefix+'/'+key+'/send',bytes(buf),token,expected=expected,headers={'Content-Type':'multipart/form-data; boundary='+boundary})
m=send(key,t1,'Hello from student one')
assert m['mine'] and m['text']=='Hello from student one'
for token in [t2,tf1,tf2]:
    h=api(prefix+'/'+key+'/history',token=token)['messages'];assert h[-1]['id']==m['id'] and not h[-1]['mine']
send(key,tf2,'Hello, both sections')
assert len(api(prefix+'/'+key+'/history?after='+str(m['id']),token=t1)['messages'])==1
search=api(prefix+'/search?id='+urllib.parse.quote(f1['institutionalId']),token=t1)
assert search[0]['peer']['username']==f1['username']
dm=search[0]['id'];d=send(dm,t1,'Private question')
assert api(prefix+'/'+dm+'/history',token=tf1)['messages'][-1]['id']==d['id']
assert any(x['id']==dm for x in api(prefix+'/conversations',token=tf1))
api(prefix+'/'+dm+'/history',token=t2,expected=(403,))
assert not api(prefix+'/search?id=missing-qa-id',token=t1)
print('PASS: two-way group text, cursor updates, exact institutional-ID search, private direct message',flush=True)
png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jQ1sAAAAASUVORK5CYII=')
wavbuf=io.BytesIO()
with wave.open(wavbuf,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(b'\x00\x00'*800)
files=[('test.png',png,'image/png'),('voice.wav',wavbuf.getvalue(),'audio/wav'),('notes.txt',b'course notes','text/plain')]
if os.environ.get('ERP_QA_VIDEO'):
    files.append(('clip.mp4',open(os.environ['ERP_QA_VIDEO'],'rb').read(),'video/mp4'))
for f in files:
    row=send(key,tf1,'',f)
    assert row['attachment']['name']==f[0] and row['attachment']['size']==len(f[1])
    path=prefix+'/attachments/'+str(row['attachment']['id'])
    assert api(path,token=t2,raw=True)==f[1]
    api(path,token=t3,expected=(403,))
send(key,tf1,'',('bad.jpg',b'<script>bad</script>','image/jpeg'),(400,))
send(key,tf1,'',('huge.txt',b'a'*3500001,'text/plain'),(413,))
send(key,t3,'Not a member',expected=(403,))
print('PASS: image/voice/video/document delivery and exact bytes; invalid, oversized and unauthorized uploads blocked',flush=True)
# Revoking a registered course removes chat access at once.
old=next(x for x in api(reg+'/my',token=t1) if x['courseCode']==code)
post(reg+'/access/deregister',dict(studentIdentifier=s1['institutionalId'],semester=term,registrationId=old['id'],remarks='Synthetic drop'))
assert not groups(t1)
api(prefix+'/'+key+'/history',token=t1,expected=(403,))
assert next(x for x in groups(tf1) if x['id']==key)['memberCount']==3
print('PASS: deregistration immediately revokes group history and membership',flush=True)
