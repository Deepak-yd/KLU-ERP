#!/usr/bin/env python3
"""Destructive only to a fresh LOCAL PREVIEW database; creates fictional users and records.
Run against a fresh localhost instance explicitly configured with local-preview.
Requires Python 3 standard library, no additional dependencies."""
import urllib.request, urllib.error, urllib.parse, json, os, datetime, secrets, sys
base=os.environ.get("ERP_SMOKE_URL","http://127.0.0.1:5000")
if urllib.parse.urlparse(base).hostname not in ("127.0.0.1","localhost"):
    raise SystemExit("Smoke test only supports localhost")
password=os.environ["KLU_ERP_ADMIN_PASSWORD"]
demo_password=os.environ.get("ERP_SMOKE_TEST_PASSWORD") or secrets.token_urlsafe(16)
def req(method,path,data=None,token=None,expected=(200,201)):
    headers={"Content-Type":"application/json"}
    if token: headers["Authorization"]="Bearer "+token
    r=urllib.request.Request(base+path,method=method,data=json.dumps(data).encode() if data is not None else None,headers=headers)
    try:
        with urllib.request.urlopen(r,timeout=30) as a: status=a.status; raw=a.read()
    except urllib.error.HTTPError as e: status=e.code; raw=e.read()
    try: body=json.loads(raw) if raw else None
    except ValueError: body=raw.decode(errors="replace")
    if status not in expected:
        print(method,path,status,str(body)[:1000],file=sys.stderr)
        raise AssertionError(f"expected {expected}, got {status}")
    return body
def login(username,pw):return req("POST","/api/auth/login",{"username":username,"password":pw})["token"]
def post(path,data,token,expected=(200,201)):return req("POST",path,data,token,expected)
def get(path,token,expected=(200,)):return req("GET",path,token=token,expected=expected)
admin=login("admin",password)
stamp=secrets.token_hex(3)
student=post("/api/admin/users",{"name":"Synthetic Student","role":"STUDENT","password":demo_password,"department":"Computer Science","admissionYear":2026,"email":"student-"+stamp+"@example.invalid","feeDue":0,"attendancePercentage":0},admin)
faculty=post("/api/admin/users",{"name":"Synthetic Advisor","role":"FACULTY","password":demo_password,"department":"Computer Science","email":"advisor-"+stamp+"@example.invalid"},admin)
other=post("/api/admin/users",{"name":"Unassigned Faculty","role":"FACULTY","password":demo_password,"department":"Computer Science","email":"other-"+stamp+"@example.invalid"},admin)
st=login(student["username"],demo_password);fac=login(faculty["username"],demo_password);unassigned=login(other["username"],demo_password)
sid=student["institutionalId"]; actor=faculty["username"]
# Regression: a directly provisioned student has no onboarding tokens, but the admissions list must load.
assert isinstance(get("/api/admissions",admin),list)
# Establish real master data and scoped non-admin responsibilities.
def master(kind,code,name,parent=None):
    return post("/api/academic/institution/nodes",{"type":kind,"code":code,"name":name,"parentId":parent},admin)
uni=master("UNIVERSITY","QAUNI","QA University")
campus=master("CAMPUS","QACAMP","QA Campus",uni["id"])
school=master("SCHOOL","QASCH","QA Engineering",campus["id"])
dept=master("DEPARTMENT","CSE","Computer Science",school["id"])
otherdept=master("DEPARTMENT","ECE","Electronics & Communication",school["id"])
def assign_role(username,role,scope):
    return post("/api/academic/institution/assignments",{"username":username,"responsibility":role,"scopeId":scope,"reason":"Synthetic QA responsibility"},admin)
hod=post("/api/admin/users",{"name":"Synthetic HOD","role":"FACULTY","password":demo_password,"department":"Computer Science","email":"hod-"+stamp+"@example.invalid"},admin)
hodtoken=login(hod["username"],demo_password);assign_role(hod["username"],"HOD",dept["id"])
assert "HOD" in get("/api/rbac/me",hodtoken)["scopedResponsibilities"]
post("/api/academic/institution/nodes",{"type":"PROGRAMME","code":"CS-P","name":"B.Tech CSE","parentId":dept["id"]},hodtoken)
post("/api/academic/institution/nodes",{"type":"PROGRAMME","code":"EC-P","name":"B.Tech ECE","parentId":otherdept["id"]},hodtoken,(403,))
get("/api/academic/institution",st,(403,))
finance=post("/api/admin/users",{"name":"Synthetic Finance Officer","role":"FACULTY","password":demo_password,"department":"Computer Science","email":"finance-"+stamp+"@example.invalid"},admin)
financeToken=login(finance["username"],demo_password);assign_role(finance["username"],"FINANCE_OFFICER",dept["id"])
exam=post("/api/admin/users",{"name":"Synthetic Exam Controller","role":"FACULTY","password":demo_password,"department":"Computer Science","email":"exam-"+stamp+"@example.invalid"},admin)
examToken=login(exam["username"],demo_password);assign_role(exam["username"],"EXAM_CONTROLLER",dept["id"])

now=datetime.datetime.now(); iso=lambda x:x.replace(microsecond=0).isoformat()
term="2026-27 EVEN"; code="DEMO101"; encoded=urllib.parse.quote(term,safe="")
path="/api/academic/terms/"+encoded+"/advance"
def advance(stage):post(path,{"state":stage},admin)
post("/api/academic/terms",{"code":term,"startsAt":iso(now-datetime.timedelta(days=1)),"endsAt":iso(now+datetime.timedelta(days=60)),"registrationStartsAt":iso(now-datetime.timedelta(days=1)),"registrationEndsAt":iso(now+datetime.timedelta(days=7)),"maxCredits":12},admin)
post(path,{"state":"REGISTRATION_OPEN"},admin,(409,));advance("CONFIGURED");advance("COURSE_OFFERING_OPEN")
post("/api/academic/registrations/offerings",{"semester":term,"registrationMode":"Regular Course Registration","courseCode":code,"courseName":"Systems Engineering","department":"Computer Science","credits":3},hodtoken)
post("/api/academic/registrations/offerings",{"semester":term,"registrationMode":"Regular Course Registration","courseCode":"DENIED101","courseName":"Out of scope","department":"Electronics & Communication","credits":3},hodtoken,(403,))
post(path,{"state":"FACULTY_AUTHORIZATION_OPEN"},admin,(409,))
post("/api/academic/registrations/sections/assign",{"semester":term,"courseCode":code,"courseName":"Systems Engineering","sectionCode":"S01","facultyUsername":actor,"slotCode":"A1","dayPattern":"MON,WED,FRI","timeFrame":"09:00 - 10:00","room":"LAB1","capacity":2},hodtoken)
post("/api/rbac/duty-tags",{"username":actor,"tagType":"MENTOR","scopeRef":student["username"]},admin)
advance("FACULTY_AUTHORIZATION_OPEN")
decision={"studentIdentifier":sid,"semester":term,"remarks":"Verified synthetic fee ledger"}
post("/api/academic/registrations/access/grant",decision,unassigned,(403,))
post("/api/academic/registrations/access/grant",decision,fac,(409,))
fee=post("/api/finance/fees/demand",{"studentId":sid,"feeHead":"SEMESTER TUITION FEE","amount":1000,"semester":term},financeToken)
post("/api/finance/fees/"+str(fee["id"])+"/pay",{"amount":1000,"receiptReference":"TEST-"+stamp},st,(403,))
post("/api/academic/registrations/access/grant",decision,fac,(409,))
post("/api/finance/fees/"+str(fee["id"])+"/pay",{"amount":1000,"receiptReference":"TEST-"+stamp},financeToken)
post("/api/academic/registrations/access/grant",decision,fac)
workspace="/api/academic/registrations/workspace?"+urllib.parse.urlencode({"semester":term,"mode":"Regular Course Registration"})
assert get(workspace,st)["canModify"] is False
advance("REGISTRATION_OPEN")
assert get(workspace,st)["canModify"] is True
post("/api/academic/registrations",{"semester":term,"registrationMode":"Regular Course Registration","courseCode":"UNPUBLISHED","credits":1},st,(400,))
post("/api/academic/registrations",{"semester":term,"registrationMode":"Regular Course Registration","courseCode":code,"sectionCode":"S01"},st)
pending=post("/api/academic/registrations/save",{"semester":term},st)
assert pending["registrations"][0]["status"]=="SUBMITTED"
review={"studentIdentifier":sid,"semester":term,"approve":False,"reason":""}
post("/api/academic/registrations/access/review",review,fac,(400,))
review["reason"]="Please review credit selection";post("/api/academic/registrations/access/review",review,fac)
assert get(workspace,st)["canModify"]
post("/api/academic/registrations/save",{"semester":term},st)
review.update(approve=True,reason="Approved")
post("/api/academic/registrations/access/review",review,unassigned,(403,))
approved=post("/api/academic/registrations/access/review",review,fac)
assert any(r["status"]=="CONFIRMED" for r in approved["registrations"])
tt=get("/api/academic/registrations/timetable?academicYear=2026-2027&semester=Even+Sem",st)
assert any(r["courseCode"]==code for r in tt["savedCourses"])
advance("REGISTRATION_CLOSED");advance("CLASSES_ACTIVE")
# Faculty creates/publishes coursework; another unassigned faculty cannot publish or grade.
assignmentReq={"semester":term,"courseCode":code,"sectionCode":"S01","title":"QA coursework","description":"Explain a distributed system.","deadline":iso(now+datetime.timedelta(days=4)),"maxMarks":20}
post("/api/academic/assignments",assignmentReq,unassigned,(403,))
a=post("/api/academic/assignments",assignmentReq,fac); aid=a["id"]
assert not get("/api/academic/assignments",st)
post(f"/api/academic/assignments/{aid}/publish",None,fac)
assert get("/api/academic/assignments",st)[0]["title"]=="QA coursework"
sub=post(f"/api/academic/assignments/{aid}/submit",{"submissionText":"Synthetic solution."},st)
subid=sub["own"]["id"]
post(f"/api/academic/assignments/{aid}/submissions/{subid}/grade",{"score":15,"feedback":"Good analysis"},unassigned,(403,))
post(f"/api/academic/assignments/{aid}/submissions/{subid}/grade",{"score":25,"feedback":"Invalid"},fac,(400,))
post(f"/api/academic/assignments/{aid}/submissions/{subid}/grade",{"score":15,"feedback":"Good analysis"},fac)
res=get("/api/academic/assignments/my-results",st)
assert res[0]["score"]==15 and res[0]["maxMarks"]==20
post(f"/api/academic/assignments/{aid}/submit",{"submissionText":"Late resubmission"},st,(409,))
quiz=post("/api/academic/quizzes",{"semester":term,"courseCode":code,"sectionCode":"S01","title":"QA quiz","closesAt":iso(now+datetime.timedelta(days=4)),"questions":[{"prompt":"Which protocol is secure?","options":["HTTPS","HTTP"],"correctIndex":0}]},fac)
qid=quiz["id"];post(f"/api/academic/quizzes/{qid}/publish",None,fac)
sq=get("/api/academic/quizzes",st)[0];assert sq["questions"][0]["correctIndex"] is None
assert post(f"/api/academic/quizzes/{qid}/submit",{"answers":[0]},st)["score"]==1
post(f"/api/academic/quizzes/{qid}/submit",{"answers":[0]},st,(409,))
assert get(f"/api/academic/quizzes/{qid}/attempts",fac)[0]["score"]==1
att={"studentInstitutionalId":sid,"date":now.date().isoformat(),"status":"PRESENT","semester":term,"courseCode":code,"sectionCode":"S01"}
post("/api/academic/attendance",att,unassigned,(403,))
post("/api/academic/attendance",att,fac)
advance("EXAMINATION_ACTIVE")
marks={"studentInstitutionalId":sid,"semester":term,"courseCode":code,"marks":85}
post("/api/academic/marks",marks,unassigned,(403,))
mark=post("/api/academic/marks",marks,fac)
mid=mark["id"]
assert not get("/api/students/me/marks",st)
advance("RESULT_PROCESSING")
post(f"/api/academic/marks/{mid}/publish",None,admin,(409,))
post(f"/api/academic/marks/{mid}/verify",None,unassigned,(403,))
post(f"/api/academic/marks/{mid}/verify",None,examToken)
post(f"/api/academic/marks/{mid}/publish",None,examToken)
advance("RESULTS_PUBLISHED")
assert get("/api/students/me/marks",st)[0]["marks"]==85
print("PASS: institution hierarchy and HOD scope; admission list; scoped finance and exam roles; term gates, registration, timetable and attendance; assignment publish/submit/grade/result sync; quiz publish/submit/score; exam mark verification and publication.")
# Admission desk is an independent role. Every transition must be backed by a real record.
admission=post("/api/admin/users",{"name":"Synthetic Admissions Officer","role":"ADMISSION","password":demo_password,"username":os.environ.get("ERP_SMOKE_ADMISSION_USERNAME") or "qa-admission-"+stamp,"email":"admission-"+stamp+"@example.invalid"},admin)
admtoken=login(admission["username"],demo_password)
assert get("/api/rbac/me",admtoken)["role"]=="ADMISSION"
get("/api/admin/users",admtoken,(403,))
get("/api/admissions",st,(403,))
get("/api/finance/student-fee-dues?studentId="+sid,admtoken,(403,))
assert all(row["feeHead"]=="ADMISSION REGISTRATION FEE" for row in get("/api/finance/fees",admtoken))
appdata={"applicantName":"Synthetic Applicant","phone":"0000000001","email":"applicant-"+stamp+"@example.invalid","department":"Computer Science","admissionYear":2026,"admissionType":"JEE","tenthMarks":"90%","twelfthMarks":"91%","entranceScore":90}
app=post("/api/admissions/register/initiate",appdata,admtoken);apid=app["id"]
basepath=f"/api/admissions/{apid}"
assert app["status"]=="APPLIED" and not app["enrolledStudentId"]
post("/api/admissions/register/initiate",appdata,admtoken,(409,))
post(basepath+"/payment",None,admtoken,(409,))
post(basepath+"/enrol",None,admtoken,(409,))
post(basepath+"/approve-merit?rank=1",None,admin,(409,))
review={"identityReviewed":True,"academicsReviewed":True,"eligibilityReviewed":True,"note":"Synthetic manual review reference 001"}
invalid={**review,"academicsReviewed":False}
post(basepath+"/verify",invalid,admtoken,(400,))
assert post(basepath+"/verify",review,admtoken)["status"]=="DOCS_VERIFIED"
post(basepath+"/approve-merit?rank=1",None,admtoken,(403,))
assert post(basepath+"/approve-merit?rank=1",None,admin)["status"]=="MERIT_APPROVED"
order=post(basepath+"/payment",None,admtoken)["order"]
assert order["devStubMode"] and order["amountPaise"]==1500000
assert post(basepath+"/payment",None,admtoken)["order"]["orderId"]==order["orderId"]
post(basepath+"/finalize",None,admtoken,(402,))
pid="pay_test_"+stamp
sig=post("/api/finance/razorpay/simulate-signature",{"orderId":order["orderId"],"paymentId":pid},admtoken)["razorpaySignature"]
post("/api/finance/razorpay/verify",{"razorpayOrderId":order["orderId"],"razorpayPaymentId":pid,"razorpaySignature":sig},admtoken)
assert next(a for a in get("/api/admissions",admtoken) if a["id"]==apid)["paymentStatus"]=="PAID"
result=post(basepath+"/finalize",None,admtoken)
uid=result["universityId"]; code=result["verificationCode"]
assert uid and code and not result["alreadyFinalized"]
assert post(basepath+"/finalize",None,admtoken)["universityId"]==uid
assert any(r.get("institutionalId")==uid for r in get("/api/students",admin))
assert any(r.get("studentId")==uid and r["status"]=="PAID" for r in get("/api/finance/fees",admin))
verify={"universityId":uid,"verificationCode":code}
assert post("/api/auth/onboarding/verify",verify,None)["universityId"]==uid
post("/api/auth/onboarding/submit",{**verify,"name":appdata["applicantName"],"email":appdata["email"],"phone":appdata["phone"],"newPassword":demo_password},None)
newstudent=login(uid,demo_password)
assert get("/api/rbac/me",newstudent)["role"]=="STUDENT"
post("/api/auth/onboarding/verify",verify,None,(400,403,410))
assert next(a for a in get("/api/admissions",admtoken) if a["id"]==apid)["onboardingCompleted"]
print("PASS: role-scoped application, document review, second-officer approval, fee capture, ID issuance, ledger transfer and one-time onboarding; unauthorized and premature actions rejected.")

if os.environ.get("ERP_QA_SEED")=="1":
    post("/api/admissions/register/initiate",{**appdata,"applicantName":"Synthetic Pending Applicant","email":"pending-"+stamp+"@example.invalid"},admtoken)
    post("/api/admin/users",{"name":"Synthetic Hostel Warden","role":"WARDEN","username":"qa-warden","password":demo_password,"email":"warden-"+stamp+"@example.invalid"},admin)

# Full demonstration data, explicitly opt-in and only against this local QA database.
if os.environ.get("ERP_FULL_DEMO")=="1":
    # Existing QA flow created two students and exactly five faculty. Add 18 fictional
    # student accounts; preserve the tested admission student and its linked ledger.
    cohort=[(student["username"],sid),(uid,uid)]
    for n in range(3,21):
        row=post("/api/admin/users",{"role":"STUDENT","name":f"Demo Student {n:02d}","password":demo_password,"department":"Computer Science","admissionYear":2026,"email":f"demo-student-{n:02d}@example.invalid","feeDue":0,"attendancePercentage":0},admin)
        cohort.append((row["username"],row["institutionalId"]))
    faculty_rows=[(faculty,fac),(other,unassigned),(hod,hodtoken),(finance,financeToken),(exam,examToken)]
    # Six supported delegated responsibilities, distributed among these five staff.
    programme=next(n for n in get("/api/academic/institution",admin)["nodes"] if n["code"]=="CS-P")
    assign_role(faculty["username"],"DEAN",school["id"])
    assign_role(other["username"],"PROGRAM_COORDINATOR",programme["id"])
    assign_role(hod["username"],"ACADEMIC_COORDINATOR",dept["id"])
    for f,t in faculty_rows:
        assert get("/api/rbac/me",t)["role"]=="FACULTY"
    assert "DEAN" in get("/api/rbac/me",fac)["scopedResponsibilities"]
    assert "PROGRAM_COORDINATOR" in get("/api/rbac/me",unassigned)["scopedResponsibilities"]
    assert "ACADEMIC_COORDINATOR" in get("/api/rbac/me",hodtoken)["scopedResponsibilities"]
    # Every faculty creates a complete course catalog record via the same API
    # exposed by the new faculty course-creation form.
    course_specs=[("Data Structures","Core","Arrays, lists, trees, graphs and complexity."),
                  ("Database Systems","Core","Relational modeling, SQL and transactions."),
                  ("Cloud Computing","Elective","Virtual machines, containers and deployment."),
                  ("Computer Networks","Core","Network layers, transport and routing."),
                  ("Software Engineering","Advanced","Requirements, testing and delivery.")]
    subjects=[]
    for i,((f,t),(title,level,desc)) in enumerate(zip(faculty_rows,course_specs)):
        created=post("/api/lms/courses",{"name":"Demo "+title,"category":"Computer Science","complexity":level,"description":desc},t)
        assert created["name"]=="Demo "+title and created["courseCode"]
        assert any(c["id"]==created["id"] for c in get("/api/lms/courses",t))
        subjects.append((created["courseCode"],created["name"],f["username"],t))
        wrong=faculty_rows[(i+1)%5][1]
        req("PUT",f"/api/lms/courses/{created['id']}",{"name":"Unauthorized change"},wrong,(403,))
    # Publish the same curriculum records into a separate demo term; allocate real
    # faculty and section records rather than inventing a timetable on the client.
    demo_term="2027-28 ODD"
    dpath="/api/academic/terms/"+urllib.parse.quote(demo_term,safe="")+"/advance"
    def dadvance(stage):return post(dpath,{"state":stage},admin)
    post("/api/academic/terms",{"code":demo_term,"startsAt":iso(now),"endsAt":iso(now+datetime.timedelta(days=90)),"registrationStartsAt":iso(now-datetime.timedelta(days=1)),"registrationEndsAt":iso(now+datetime.timedelta(days=12)),"maxCredits":18},admin)
    dadvance("CONFIGURED");dadvance("COURSE_OFFERING_OPEN")
    for i,(cc,cn,fu,ft) in enumerate(subjects):
        post("/api/academic/registrations/offerings",{"semester":demo_term,"registrationMode":"Regular Course Registration","courseCode":cc,"courseName":cn,"department":"Computer Science","credits":3},hodtoken)
        post("/api/academic/registrations/sections/assign",{"semester":demo_term,"courseCode":cc,"courseName":cn,"sectionCode":"S01","facultyUsername":fu,"slotCode":f"D{i+1}","dayPattern":"MON,WED,FRI","timeFrame":f"{9+i:02d}:00 - {10+i:02d}:00","room":f"DEMO-LAB-{i+1}","capacity":25},hodtoken)
    dadvance("FACULTY_AUTHORIZATION_OPEN")
    tokens=[]
    for index,(user_id,student_id) in enumerate(cohort):
        instructor,ft=faculty_rows[index%5]
        if user_id!=student["username"] or instructor["username"]!=actor:
            post("/api/rbac/duty-tags",{"username":instructor["username"],"tagType":"MENTOR","scopeRef":user_id},admin)
        fee=post("/api/finance/fees/demand",{"studentId":student_id,"feeHead":"SEMESTER TUITION FEE","amount":12000+index*250,"semester":demo_term},financeToken)
        # All receipts are synthetic offline ledger receipts, no merchant charge.
        post("/api/finance/fees/"+str(fee["id"])+"/pay",{"amount":12000+index*250,"receiptReference":f"DEMO-RECEIPT-{index+1:02d}"},financeToken)
        post("/api/academic/registrations/access/grant",{"studentIdentifier":student_id,"semester":demo_term,"remarks":"Demo fee cleared"},ft)
        tokens.append((user_id,student_id,login(user_id,demo_password),ft))
    dadvance("REGISTRATION_OPEN")
    total_regs=0
    for index,(user_id,student_id,t,ft) in enumerate(tokens):
        picked=[subjects[index%5],subjects[(index+1)%5]]
        for cc,cn,fu,fac_token in picked:
            post("/api/academic/registrations",{"semester":demo_term,"registrationMode":"Regular Course Registration","courseCode":cc,"sectionCode":"S01"},t)
        submitted=post("/api/academic/registrations/save",{"semester":demo_term},t)
        assert len([r for r in submitted["registrations"] if r["status"]=="SUBMITTED" and r["semester"]==demo_term])==2
        approved=post("/api/academic/registrations/access/review",{"studentIdentifier":student_id,"semester":demo_term,"approve":True,"reason":"Demo adviser approval"},ft)
        assert len([r for r in get("/api/academic/registrations/my",t) if r["status"]=="CONFIRMED" and r["semester"]==demo_term])==2
        table=get("/api/academic/registrations/timetable?academicYear=2027-2028&semester=Odd+Sem",t)
        assert set(cc for cc,_,_,_ in picked).issubset({r["courseCode"] for r in table["savedCourses"]})
        total_regs+=2
    dadvance("REGISTRATION_CLOSED");dadvance("CLASSES_ACTIVE")
    # Coursework/attendance examples across the five courses.
    for i,(cc,cn,fu,ft) in enumerate(subjects):
        assignment=post("/api/academic/assignments",{"semester":demo_term,"courseCode":cc,"sectionCode":"S01","title":cn+" · Assignment 1","description":"Submit your worked example and short explanation.","deadline":iso(now+datetime.timedelta(days=8)),"maxMarks":20},ft)
        aid=assignment["id"];post(f"/api/academic/assignments/{aid}/publish",None,ft)
        participant=tokens[i]
        submission=post(f"/api/academic/assignments/{aid}/submit",{"submissionText":"Fictional worked example for demonstration."},participant[2])
        post(f"/api/academic/assignments/{aid}/submissions/{submission['own']['id']}/grade",{"score":15+i,"feedback":"Reviewed demo submission."},ft)
        assert any(r["score"]==15+i and r["courseCode"]==cc for r in get("/api/academic/assignments/my-results",participant[2]))
        post("/api/academic/attendance",{"studentInstitutionalId":participant[1],"date":now.date().isoformat(),"status":"PRESENT","semester":demo_term,"courseCode":cc,"sectionCode":"S01"},ft)
    # Verify the Warden and student campus handoff in this same isolated dataset.
    ward=login("qa-warden",demo_password)
    assert get("/api/rbac/me",ward)["role"]=="WARDEN"
    p=post("/api/services/hostel/gate-passes",{"hostelBlock":"DEMO BLOCK A","roomNo":"A101","reason":"Fictional demo out-pass","outTime":iso(now+datetime.timedelta(hours=1)),"expectedReturn":iso(now+datetime.timedelta(hours=3))},tokens[0][2])
    p=post(f"/api/services/hostel/gate-passes/{p['id']}/approve",None,ward)
    assert p["status"]=="WARDEN_APPROVED" and p["qrCode"]
    assert any(g["id"]==p["id"] and g["status"]=="WARDEN_APPROVED" for g in get("/api/services/hostel/gate-passes",tokens[0][2]))
    ticket=post("/api/services/maintenance/tickets",{"location":"Hostel Block","issue":"Demo study room light","priority":"MEDIUM"},tokens[0][2])
    post(f"/api/services/maintenance/tickets/{ticket['id']}/resolve",None,ward)
    assert any(t["id"]==ticket["id"] and t["status"]=="RESOLVED" for t in get("/api/services/maintenance/tickets",tokens[0][2]))
    post("/api/services/library/books",{"isbn":"DEMO-BOOK-001","title":"Demo Systems Handbook","author":"Demo Faculty","availableCopies":4},admin)
    assert any(b["isbn"]=="DEMO-BOOK-001" for b in get("/api/services/library/books",tokens[0][2]))
    users=get("/api/admin/users",admin)
    counts={r:sum(u["role"]==r for u in users) for r in ["ADMIN","STUDENT","FACULTY","ADMISSION","WARDEN"]}
    assert counts=={"ADMIN":1,"STUDENT":20,"FACULTY":5,"ADMISSION":1,"WARDEN":1},counts
    print("PASS FULL DEMO: "+str(counts)+"; 5 faculty-created courses; 40 confirmed registrations; 20 verified synthetic tuition receipts; 5 graded coursework examples; 5 attendance records; Warden gate pass and maintenance resolution; library catalog. All five core login roles and six scoped responsibilities checked.",flush=True)
