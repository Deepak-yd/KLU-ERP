// All metrics use the student's existing read-only ERP records.
// No prediction model, disciplinary score, or consequences are inferred.
import {parseAcademicYear,parseSemesterTerm} from './academicTerm.js';
const validNum=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x));
const code=r=>String(r.courseCode||'').trim().toUpperCase();
const term=r=>String(r.semester||'').trim();
export function canonicalTerm(raw) {
 const y=parseAcademicYear(raw),s=parseSemesterTerm(raw);
 return y&&s?y+' · '+s:String(raw||'').trim();
}
export function availableTerms(...lists) {
 return [...new Set(lists.flatMap(list=>(list||[]).map(r=>canonicalTerm(term(r))).filter(Boolean)))].sort((a,b)=>b.slice(0,9).localeCompare(a.slice(0,9))||(['Odd Sem','Even Sem','Summer Term'].indexOf(b.split(' · ')[1])-['Odd Sem','Even Sem','Summer Term'].indexOf(a.split(' · ')[1]))||b.localeCompare(a));
}
const inTerm=(r,t)=>canonicalTerm(term(r))===t;
const pct=(p,n)=>n?100*p/n:null;
export function attendanceScenario(present,total,target,future) {
 if(!Number.isInteger(present)||!Number.isInteger(total)||present<0||total<=0||present>total||
 !Number.isInteger(target)||target<1||target>100||!Number.isInteger(future)||future<0)return null;
 // Integer inequality avoids floating-point misclassification at the boundary.
 const need=Math.max(0,Math.ceil((target*(total+future)-100*present)/100));
 const consecutive=100*present>=target*total?0:target===100?null:Math.ceil((target*total-100*present)/(100-target));
 return {needed:need,possible:need<=future,maximum:pct(present+future,total+future),minimum:pct(present,total+future),consecutive};
}
export function cgpaScenario(points,credits,additionalCredits,expectedGradePoint){
 if(![points,credits,additionalCredits,expectedGradePoint].every(validNum))return null;
 const p=Number(points),c=Number(credits),a=Number(additionalCredits),g=Number(expectedGradePoint);
 if(c<=0||p<0||p>10*c+0.01||a<=0||a>60||g<0||g>10)return null;
 return (p+a*g)/(c+a);
}
export function buildTwin({registrations=[],attendance=[],marks=[],assignments=[],term:selected,now=Date.now()}) {
 const map=new Map();
 function get(r){const k=code(r);if(!k)return null;if(!map.has(k))map.set(k,{code:k,name:r.courseName||r.subject||k,registration:null,attendance:{present:0,total:0,excused:0},marks:[],assignments:[]});return map.get(k);}
 const regSeen=new Set();
 for(const r of registrations.filter(r=>inTerm(r,selected)&&String(r.status).toUpperCase()!=='REJECTED')){
  const c=get(r);if(!c||regSeen.has(c.code))continue;regSeen.add(c.code);c.registration=r;c.name=r.courseName||c.name;
 }
 const seenAttendance=new Set();
 for(const r of attendance.filter(r=>inTerm(r,selected))){
  const c=get(r);if(!c)continue;
  if(r.id!=null&&seenAttendance.has(r.id))continue;if(r.id!=null)seenAttendance.add(r.id);
  const status=String(r.status).toUpperCase();
  if(status==='EXCUSED'){c.attendance.excused++;continue;}
  if(!['PRESENT','LATE','ABSENT'].includes(status))continue;
  c.attendance.total++;if(status!=='ABSENT')c.attendance.present++;
 }
 for(const r of marks.filter(r=>inTerm(r,selected))){const c=get(r);if(c&&(validNum(r.marks)||r.grade))c.marks.push(r);}
 const seenAssignments=new Set();
 for(const a of assignments.filter(r=>inTerm(r,selected)&&String(r.status).toUpperCase()==='ACTIVE')){
  const c=get(a);if(!c||a.id==null||seenAssignments.has(a.id))continue;seenAssignments.add(a.id);
  const submitted=['SUBMITTED','GRADED'].includes(a.own?.status);
  const graded=a.own?.status==='GRADED'&&validNum(a.own.score)&&validNum(a.maxMarks)&&Number(a.maxMarks)>0;
  const deadline=Date.parse(a.deadline);
  c.assignments.push({id:a.id,title:a.title,deadline:a.deadline,submitted,graded,overdue:!submitted&&Number.isFinite(deadline)&&deadline<now,score:graded?Number(a.own.score):null,max:graded?Number(a.maxMarks):null});
 }
 const courses=[...map.values()].sort((a,b)=>a.code.localeCompare(b.code)).map(c=>({...c,attendanceRate:pct(c.attendance.present,c.attendance.total)}));
 const all=courses.flatMap(c=>c.assignments),graded=all.filter(x=>x.graded);
 const p=courses.reduce((n,c)=>n+c.attendance.present,0),t=courses.reduce((n,c)=>n+c.attendance.total,0);
 return {courses,attendanceRate:pct(p,t),present:p,total:t,registered:courses.filter(c=>c.registration).length,assignments:all.length,submitted:all.filter(a=>a.submitted).length,overdue:all.filter(a=>a.overdue).length,graded:graded.length,courseworkRate:pct(graded.reduce((n,a)=>n+a.score,0),graded.reduce((n,a)=>n+a.max,0)),publishedMarks:courses.reduce((n,c)=>n+c.marks.length,0)};
}
