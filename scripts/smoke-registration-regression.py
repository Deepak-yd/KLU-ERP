#!/usr/bin/env python3
"""Synthetic registration regression. Requires a fresh isolated localhost ERP."""
import datetime
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
base = os.environ.get("ERP_SMOKE_URL", "http://127.0.0.1:5002")
assert urllib.parse.urlparse(base).hostname in ("127.0.0.1", "localhost")
password = os.environ["KLU_ERP_ADMIN_PASSWORD"]

def api(path, data=None, token=None, expected=(200, 201), method=None):
    headers = {"Content-Type": "application/json"}
    if token: headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(base + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=25) as response:
            status, raw = response.status, response.read()
    except urllib.error.HTTPError as error:
        status, raw = error.code, error.read()
    body = json.loads(raw) if raw else None
    assert status in expected, (path, status, expected, body)
    return body

# Spring's web server starts before CommandLineRunner finishes seeding an
# intentionally empty local database. Give that runner time to finish.
admin = None
for attempt in range(8):
    try:
        admin = api("/api/auth/login", {"username": "admin", "password": password})["token"]
        break
    except AssertionError as error:
        if error.args[0][1] != 401 or attempt == 7: raise
        time.sleep(6)
assert admin
def add_user(role, username):
    return api("/api/admin/users", {"username": username, "name": username,
                                    "role": role, "password": password,
                                    "department": "Computer Science", "email": username + "@example.invalid",
                                    "admissionYear": 2026}, admin)
faculty = add_user("FACULTY", "regqa-fac")
student = add_user("STUDENT", "regqa-student")
student_token = api("/api/auth/login", {"username":student["username"],"password":password})["token"]
faculty_token = api("/api/auth/login", {"username":faculty["username"],"password":password})["token"]
now = datetime.datetime.now().replace(microsecond=0)
def term(code, start, reg_start, reg_end):
    return api("/api/academic/terms", {"code":code,"startsAt":start.isoformat(),
        "endsAt":(start+datetime.timedelta(days=100)).isoformat(),
        "registrationStartsAt":reg_start.isoformat(),"registrationEndsAt":reg_end.isoformat(),"maxCredits":18}, admin)
sem = "2026-27 EVEN"
future = "2027-28 ODD"
term(sem,now-datetime.timedelta(days=1),now-datetime.timedelta(days=1),now+datetime.timedelta(days=5))
term(future,now+datetime.timedelta(days=60),now+datetime.timedelta(days=55),now+datetime.timedelta(days=65))
def advance(state):
    return api("/api/academic/terms/"+urllib.parse.quote(sem,safe="")+"/advance",{"state":state},admin)
advance("CONFIGURED");advance("COURSE_OFFERING_OPEN")
for code,slot in [("REGQA1","A1"),("REGQA2","B1"),("REGQA3","C1")]:
    api("/api/academic/registrations/offerings",{"semester":sem,"registrationMode":"Regular Course Registration",
        "courseCode":code,"courseName":"Synthetic "+code,"department":"Computer Science","credits":3},admin)
    api("/api/academic/registrations/sections/assign",{"semester":sem,"courseCode":code,"courseName":"Synthetic "+code,
        "sectionCode":"S01","facultyUsername":faculty["username"],"slotCode":slot,"dayPattern":"MON,WED,FRI",
        "room":"QA-LAB","capacity":1},admin)
advance("FACULTY_AUTHORIZATION_OPEN")
decision={"studentIdentifier":student["institutionalId"],"semester":sem,"remarks":"Synthetic clearance"}
api("/api/academic/registrations/access/grant",decision,admin,expected=(409,))
ledger=api("/api/finance/fees/demand",{"studentId":student["institutionalId"],"feeHead":"SEMESTER TUITION FEE","amount":100,"semester":sem},admin)
api("/api/academic/registrations/access/grant",decision,admin,expected=(409,))
api("/api/finance/fees/"+str(ledger["id"])+"/pay",{"amount":100,"receiptReference":"REGQA-1"},admin)
api("/api/academic/registrations/access/grant",decision,admin)
def workspace(term_code=None):
    params={} if term_code is None else {"semester":term_code}
    return api("/api/academic/registrations/workspace?"+urllib.parse.urlencode(params),token=student_token)
assert not workspace(sem)["canModify"]
advance("REGISTRATION_OPEN")
w=workspace()
assert w["semester"]==sem and w["canModify"] and future in w["availableSemesters"]
assert not workspace(future)["canModify"]
def choose(code):
    return api("/api/academic/registrations",{"semester":sem,"registrationMode":"Regular Course Registration",
                                              "courseCode":code,"sectionCode":"S01"},student_token)
rows={code:choose(code) for code in ("REGQA1","REGQA2")}
pending=api("/api/academic/registrations/save",{"semester":sem},student_token)
assert not pending["canModify"] and {x["status"] for x in pending["registrations"]}=={"SUBMITTED"}
review={"studentIdentifier":student["institutionalId"],"semester":sem,"approve":True,"reason":"Synthetic approval"}
# Only the student’s advisor/admin may approve. Unassigned lecturer remains denied.
api("/api/academic/registrations/access/review",review,faculty_token,expected=(403,))
api("/api/academic/registrations/access/review",review,admin)
w=workspace(sem)
assert len(w["registrations"])==2 and w["totalCredits"]==6 and not w["canModify"]
assert all(x["status"]=="CONFIRMED" for x in w["registrations"])
# Partial course correction must retain the other confirmed seat even when its section capacity is one.
api("/api/academic/registrations/access/deregister",{"studentIdentifier":student["institutionalId"],
    "semester":sem,"registrationId":rows["REGQA2"]["id"],"remarks":"Synthetic course correction"},admin)
api("/api/academic/registrations/access/grant",decision,admin)
api("/api/academic/registrations/"+str(rows["REGQA1"]["id"]),token=student_token,expected=(403,),method="DELETE")
choose("REGQA3")
pending=api("/api/academic/registrations/save",{"semester":sem},student_token)
assert {r["courseCode"]:r["status"] for r in pending["registrations"]}=={"REGQA1":"CONFIRMED","REGQA3":"SUBMITTED"}
api("/api/academic/registrations/access/review",{**review,"approve":False,"reason":"Synthetic return"},admin)
assert {r["courseCode"]:r["status"] for r in workspace(sem)["registrations"]}=={"REGQA1":"CONFIRMED","REGQA3":"DRAFT"}
api("/api/academic/registrations/save",{"semester":sem},student_token)
api("/api/academic/registrations/access/review",review,admin)
assert {r["courseCode"]:r["status"] for r in workspace(sem)["registrations"]}=={"REGQA1":"CONFIRMED","REGQA3":"CONFIRMED"}
print("PASS: fee gate, actual open term selection, draft/save, scope-checked approval, locked course readback, partial correction with full retained seat, return/resubmit, final confirmed status")

if os.environ.get("ERP_REGRESSION_MESSAGES", "1") == "1":
    from uuid import uuid4
    outside = add_user("STUDENT","regqa-outsider")
    outside_token = api("/api/auth/login",{"username":outside["username"],"password":password})["token"]
    student_groups=api("/api/messages/conversations",token=student_token)
    faculty_groups=api("/api/messages/conversations",token=faculty_token)
    group=next(g for g in student_groups if g["courseCode"]=="REGQA1")
    assert group["id"]==next(g for g in faculty_groups if g["courseCode"]=="REGQA1")["id"]
    group_path="/api/messages/"+group["id"]
    people=api(group_path+"/members",token=student_token)
    assert {p["username"] for p in people}=={student["username"],faculty["username"]}
    api(group_path+"/members",token=outside_token,expected=(403,))
    api(group_path+"/history",token=outside_token,expected=(403,))
    def send(path, token, text, filename=None, payload=None, expected=(200,)):
        marker="regqa-"+uuid4().hex
        data=(f'--{marker}\r\nContent-Disposition: form-data; name="text"\r\n\r\n{text}\r\n').encode()
        if filename is not None:
            data+=(f'--{marker}\r\nContent-Disposition: form-data; name="file"; filename="{filename}"\r\nContent-Type: text/plain\r\n\r\n').encode()+payload+b'\r\n'
        data+=(f'--{marker}--\r\n').encode()
        request=urllib.request.Request(base+path+"/send",data=data,headers={"Authorization":"Bearer "+token,"Content-Type":"multipart/form-data; boundary="+marker})
        try:
            with urllib.request.urlopen(request,timeout=25) as response:
                status,raw=response.status,response.read()
        except urllib.error.HTTPError as error:
            status,raw=error.code,error.read()
        assert status in expected,(path,status,raw[:1000])
        return json.loads(raw) if raw else None
    send(group_path,student_token,"Synthetic message")
    uploaded=send(group_path,faculty_token,"Synthetic attachment","regqa.txt",b"Synthetic QA attachment.")
    assert len(api(group_path+"/history",token=student_token)["messages"])==2
    attachpath="/api/messages/attachments/"+str(uploaded["id"])
    request=urllib.request.Request(base+attachpath,headers={"Authorization":"Bearer "+student_token})
    with urllib.request.urlopen(request,timeout=25) as response: assert response.read()==b"Synthetic QA attachment."
    api(attachpath,token=outside_token,expected=(403,))
    peer=api("/api/messages/search?"+urllib.parse.urlencode({"id":faculty["username"]}),token=student_token)
    assert peer and peer[0]["kind"]=="DIRECT"
    dm="/api/messages/"+peer[0]["id"]
    send(dm,student_token,"Synthetic direct message")
    assert api(dm+"/history",token=faculty_token)["messages"][0]["text"]=="Synthetic direct message"
    api(dm+"/history",token=outside_token,expected=(403,))
    print("PASS: same course group for registered student/mapped faculty; member scope, shared text/attachment, byte-for-byte retrieval, outsider denied, user-ID direct messages")
