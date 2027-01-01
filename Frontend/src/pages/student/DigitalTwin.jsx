import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {Activity,BookOpen,CalendarCheck,ClipboardList,GraduationCap,RefreshCw,Target,Lock} from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import {useRbac} from '../../context/RbacContext.jsx';
import {apiFetch} from '../../utils/api.js';
import {availableTerms,buildTwin,attendanceScenario,cgpaScenario} from '../../utils/studentTwin.js';

const field='w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-red-500';
const label='block text-sm font-semibold text-slate-300';
const sources=[
 ['registrations','CURRICULUM','/api/academic/registrations/my','Course registration'],
 ['attendance','ATTENDANCE','/api/students/me/attendance','Attendance'],
 ['marks','EXAMINATION','/api/students/me/marks','Published marks'],
 ['cgpa','EXAMINATION','/api/academic/cgpa-summary','CGPA transcript'],
 ['assignments','LMS','/api/academic/assignments','Assignments'],
 ['career','STUDENT_SERVICES','/api/klerp/entries/CAREER_CHOICE','Career preference']
];
const formatPct=n=>n==null?'—':n.toFixed(1)+'%';
const safeNumber=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x));
const box='rounded-xl border border-white/10 bg-white/[0.03] p-4';
const prompt=(text,path,action)=>({text,path,action});
function Metric({icon:Icon,name,value,detail}){return <Card className="p-4 min-w-0"><div className="flex items-center gap-2 text-sm text-slate-300"><Icon size={17} className="text-red-400 shrink-0"/>{name}</div><p className="my-2 text-3xl font-black tabular-nums break-words">{value}</p><p className="text-xs leading-relaxed text-slate-400">{detail}</p></Card>}

export default function DigitalTwin(){
 const {rbac,role}=useRbac();
 const permissionKey=sources.map(([,m])=>rbac?.permissions?.[m]?.actions?.includes('VIEW')?'1':'0').join('');
 const [data,setData]=useState({}),[errors,setErrors]=useState([]),[busy,setBusy]=useState(true),[last,setLast]=useState(null),[refresh,setRefresh]=useState(0);
 const [selected,setSelected]=useState(''),[scenarioCourse,setScenarioCourse]=useState(''),[target,setTarget]=useState('75'),[future,setFuture]=useState('10');
 const [extraCredits,setExtraCredits]=useState('12'),[gradePoint,setGradePoint]=useState('8');
 const [goal,setGoal]=useState(''),[skills,setSkills]=useState(''),[focus,setFocus]=useState('');
 const reload=useCallback(()=>setRefresh(v=>v+1),[]);
 useEffect(()=>{
  let active=true;
  if(role!=='STUDENT'){setData({});setBusy(false);return;}
  setBusy(true);setErrors([]);setData({});setLast(null);
  const allowed=sources.filter((_,i)=>permissionKey[i]==='1');
  Promise.allSettled(allowed.map(async([key,,url])=>{
   const response=await apiFetch(url);
   if(key==='cgpa'?(response===null||typeof response!=='object'||Array.isArray(response)):!Array.isArray(response))throw new Error('Unexpected response');
   return [key,response];
  })).then(results=>{
   if(!active)return;const next={},failed=[];
   results.forEach((r,i)=>{if(r.status==='fulfilled')next[r.value[0]]=r.value[1];else failed.push(allowed[i][3]);});
   setData(next);setErrors(failed);setLast(new Date());setBusy(false);
  });
  return()=>{active=false};
 },[role,permissionKey,refresh]);

 const terms=useMemo(()=>availableTerms(data.registrations,data.attendance,data.marks,data.assignments),[data]);
 const term=terms.includes(selected)?selected:terms[0]||'';
 const twin=useMemo(()=>buildTwin({...data,term}),[data,term]);
 const choices=twin.courses.filter(c=>c.attendance.total>0);
 const course=choices.find(c=>c.code===scenarioCourse)||choices[0];
 const t=Number(target),f=Number(future);
 const scenario=course&&target!==''&&future!==''&&t>=1&&t<=100&&f>=0&&f<=300?attendanceScenario(course.attendance.present,course.attendance.total,t,f):null;
 const cgpa=data.cgpa,hasCgpa=safeNumber(cgpa?.cgpa)&&Number(cgpa?.resultDeclaredCredits)>0;
 const projectedCgpa=hasCgpa?cgpaScenario(cgpa.cumulative,cgpa.resultDeclaredCredits,extraCredits,gradePoint):null;
 const savedCareer=Array.isArray(data.career)?data.career.find(r=>typeof r.title==='string'&&r.title.startsWith('Priority 1:'))?.title.replace('Priority 1:','').trim():null;
 const recommendations=[];
 if(data.attendance&&Number.isInteger(t)&&t>=1&&t<=100)for(const c of choices.filter(c=>c.attendanceRate<t).sort((a,b)=>a.attendanceRate-b.attendanceRate)){
  const s=attendanceScenario(c.attendance.present,c.attendance.total,t,0);
  recommendations.push(prompt(c.code+' — '+formatPct(c.attendanceRate)+' attendance. '+(s.consecutive===null?'A 100% target cannot be restored by adding attended sessions.':'Attend the next '+s.consecutive+' consecutive recorded sessions to reach your '+t+'% planning target.'),'/portal/student/attendance','View attendance'));
 }
 if(data.assignments)for(const c of twin.courses)for(const a of c.assignments.filter(a=>a.overdue))recommendations.push(prompt(c.code+' — '+a.title+' has an elapsed submission deadline. Check the coursework page or contact your instructor.','/portal/lms/student/assignments','View assignment'));
 if(data.registrations)for(const c of twin.courses.filter(c=>c.registration&&!['CONFIRMED','SAVED'].includes(String(c.registration.status).toUpperCase())))recommendations.push(prompt(c.code+' registration: '+c.registration.status+'. Check the registration workflow.','/portal/klerp/academic_registration','View registration'));
 const hasAnyData=Boolean(Object.keys(data).length);
 if(role!=='STUDENT')return null;
 return <div className="space-y-5 pb-12">
 <header className="flex flex-wrap gap-3 items-start justify-between"><div className="min-w-0"><p className="text-xs tracking-widest uppercase text-red-400 font-bold">Personal academic intelligence</p><h1 className="mt-1 text-3xl font-black tracking-tight">Student <span className="text-red-500">Digital Twin</span></h1><p className="mt-1 text-sm text-slate-400">Your own ERP records, academic progress and what-if planning in one place.</p></div><button type="button" onClick={reload} disabled={busy} className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-white font-semibold text-sm disabled:opacity-50"><RefreshCw size={16}/> Refresh records</button></header>
 <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300"><Lock size={15} className="shrink-0 mt-0.5"/><span>Private to your student account. Calculations are planning estimates, not official eligibility decisions or AI predictions. No data is written to your academic record.</span></div>
 {errors.length>0&&<p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">Unavailable: {errors.join(', ')}. Other available figures are shown independently; unavailable data is not counted as zero.</p>}
 {busy?<Card className="p-6"><p role="status">Loading your academic records…</p></Card>:<>
 <div className="flex flex-wrap items-end gap-3"><label className={label+' min-w-0 w-full sm:w-64'}>Academic term<select className={'mt-1 '+field} value={term} onChange={e=>{setSelected(e.target.value);setScenarioCourse('')}} disabled={!terms.length}>{terms.length?terms.map(x=><option key={x}>{x}</option>):<option value="">No recorded terms</option>}</select></label><p className="text-xs text-slate-400 pb-2">{last&&'Records checked '+last.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</p></div>
 {!hasAnyData&&<Card className="p-5 text-slate-300">No authorized data sources are currently available. Refresh when they are accessible.</Card>}
 <section className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" aria-label="Academic summary">
 <Metric icon={CalendarCheck} name="Attendance" value={formatPct(twin.attendanceRate)} detail={data.attendance?twin.present+' attended / '+twin.total+' counted sessions':'Unavailable'}/>
 <Metric icon={BookOpen} name="Registered courses" value={data.registrations&&term?twin.registered:'—'} detail="Non-rejected registration records for this term"/>
 <Metric icon={ClipboardList} name="Coursework" value={data.assignments&&term?twin.submitted+'/'+twin.assignments:'—'} detail={data.assignments&&term?twin.overdue+' deadline(s) passed without submission; '+formatPct(twin.courseworkRate)+' graded coursework':'Unavailable'}/>
 <Metric icon={GraduationCap} name="Overall CGPA" value={hasCgpa?Number(cgpa.cgpa).toFixed(2):'—'} detail={hasCgpa?cgpa.obtainedCredits+' obtained credits · official ERP transcript':'No declared credit record available'}/>
 </section>
 <Card className="p-4 sm:p-6 space-y-4"><div><h2 className="font-bold text-lg flex gap-2 items-center"><Activity size={20} className="text-red-400"/> Attendance what-if simulator</h2><p className="text-sm text-slate-400 mt-1">Choose a course, target and hypothetical future sessions. Present and late are counted as attended; excused sessions are excluded from this planning calculation.</p></div>
 {choices.length?<><div className="grid gap-3 md:grid-cols-3"><label className={label}>Course<select value={course?.code||''} onChange={e=>setScenarioCourse(e.target.value)} className={'mt-1 '+field}>{choices.map(c=><option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select></label><label className={label}>Planning target (%)<input type="number" min="1" max="100" step="1" value={target} onChange={e=>setTarget(e.target.value)} className={'mt-1 '+field}/></label><label className={label}>Future sessions (0–300)<input type="number" min="0" max="300" step="1" value={future} onChange={e=>setFuture(e.target.value)} className={'mt-1 '+field}/></label></div>
 {scenario?<div aria-live="polite" className="grid gap-3 sm:grid-cols-3"><div className={box}><p className="text-sm text-slate-400">Currently</p><p className="text-2xl font-bold">{formatPct(course.attendanceRate)}</p><p className="text-xs">{course.attendance.present}/{course.attendance.total} counted sessions</p></div><div className={box}><p className="text-sm text-slate-400">Sessions needed</p><p className="text-xl font-bold">{scenario.possible?scenario.needed+' of '+f:'Not achievable in '+f}</p><p className="text-xs">For your selected target</p></div><div className={box}><p className="text-sm text-slate-400">Projected range</p><p className="text-xl font-bold">{formatPct(scenario.minimum)} – {formatPct(scenario.maximum)}</p><p className="text-xs">If none to all are attended</p></div></div>:<p role="status" className="text-sm text-slate-400">Enter whole numbers within the displayed ranges.</p>}</>:<p className="text-sm text-slate-400">No counted attendance yet. The simulator unlocks when your courses have attendance records.</p>}
 </Card>
 <Card className="p-4 sm:p-6 space-y-3"><h2 className="font-bold text-lg flex gap-2 items-center"><GraduationCap size={20} className="text-red-400"/> CGPA what-if simulator</h2><p className="text-sm text-slate-400">Estimate a cumulative GPA if you earn additional declared credits at a chosen average grade point (0–10). It assumes existing grades stay unchanged and does not model retakes.</p>
 {hasCgpa?<><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Additional credits (1–60)<input className={'mt-1 '+field} type="number" min="1" max="60" step="1" value={extraCredits} onChange={e=>setExtraCredits(e.target.value)}/></label><label className={label}>Expected average grade point (0–10)<input className={'mt-1 '+field} type="number" min="0" max="10" step="0.1" value={gradePoint} onChange={e=>setGradePoint(e.target.value)}/></label></div><div aria-live="polite" className={box}><p className="text-sm text-slate-400">Hypothetical cumulative GPA</p><p className="text-2xl font-bold">{projectedCgpa===null?'Enter a valid scenario':projectedCgpa.toFixed(2)}</p><p className="text-xs">Official current CGPA: {Number(cgpa.cgpa).toFixed(2)} · {cgpa.resultDeclaredCredits} declared credits</p></div></>:<p className="text-sm text-slate-400">No declared credits yet. The CGPA simulator needs your official ERP transcript.</p>}</Card>
 <Card className="p-4 sm:p-6 space-y-3"><h2 className="font-bold text-lg">Suggested next actions</h2><p className="text-xs text-slate-400">Rule-based suggestions from the selected term; never an automated penalty.</p>{recommendations.length?<ul className="space-y-2">{recommendations.map((r,i)=><li key={i} className={box+' flex flex-wrap justify-between gap-2 items-center'}><p className="text-sm flex-1 min-w-0">{r.text}</p><Link to={r.path} className="text-sm font-semibold text-red-400 underline underline-offset-4">{r.action}</Link></li>)}</ul>:<p className="text-sm text-slate-400">No actionable flag from the available records for this term. This does not certify eligibility.</p>}</Card>
 <section className="space-y-3"><h2 className="font-bold text-lg">Course-level twin</h2>{twin.courses.length?<div className="grid gap-3 lg:grid-cols-2">{twin.courses.map(c=><Card className="p-4 space-y-3 min-w-0" key={c.code}><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-mono text-red-400">{c.code}</p><h3 className="font-bold break-words">{c.name}</h3></div><span className="text-xs text-slate-400">{c.registration?.status||'Recorded'}</span></div><div className="grid grid-cols-2 gap-2 text-sm"><div className={box}><p className="text-xs text-slate-400">Attendance</p><p className="font-bold">{formatPct(c.attendanceRate)}</p><p className="text-xs">{data.attendance?c.attendance.present+'/'+c.attendance.total+' counted':'Unavailable'}</p></div><div className={box}><p className="text-xs text-slate-400">Coursework</p><p className="font-bold">{data.assignments?c.assignments.filter(a=>a.submitted).length+'/'+c.assignments.length:'—'}</p><p className="text-xs">Submitted / assigned</p></div></div><details className="text-sm"><summary className="cursor-pointer font-semibold text-slate-300">View records and published marks</summary><div className="space-y-2 mt-3"><p>Credits: {c.registration?.credits??'—'} · Excused sessions: {c.attendance.excused}</p>{c.marks.length?c.marks.map((m,i)=><p key={m.id??i}>{m.subject||c.name}: {m.marks??'—'} {m.grade?'· Grade '+m.grade:''}</p>):<p className="text-slate-400">No published marks available.</p>}{c.assignments.map(a=><p key={a.id}>{a.title}: {a.graded?a.score+'/'+a.max:a.submitted?'Submitted':a.overdue?'Deadline passed':'Pending'}</p>)}</div></details></Card>)}</div>:<Card className="p-5 text-sm text-slate-400">No course records in this term.</Card>}</section>
 <Card className="p-4 sm:p-6 space-y-4"><h2 className="text-lg font-bold flex items-center gap-2"><Target size={20} className="text-red-400"/> Personal learning plan</h2><p className="text-sm text-slate-400">Career preference in ERP: {savedCareer||'Not available or not set'}. Use your own goals and skills to create a personal plan for this session; no information is saved or shared.</p><div className="grid gap-3 lg:grid-cols-3"><label className={label}>Career / semester goal<input value={goal} onChange={e=>setGoal(e.target.value)} maxLength={100} placeholder="e.g. Software engineering internship" className={'mt-1 '+field}/></label><label className={label}>Skills I already have<input value={skills} onChange={e=>setSkills(e.target.value)} maxLength={180} placeholder="e.g. Java, SQL" className={'mt-1 '+field}/></label><label className={label}>Next skill to practise<input value={focus} onChange={e=>setFocus(e.target.value)} maxLength={100} placeholder="e.g. REST APIs" className={'mt-1 '+field}/></label></div>{(goal||skills||focus)&&<div className={box+' text-sm break-words'}><p className="font-bold">My plan</p>{goal&&<p className="mt-2">Goal: {goal}</p>}{skills&&<p>Build on: {skills}</p>}{focus&&<p>Next step: schedule practice for {focus} and build one small demonstrable project.</p>}</div>}{permissionKey[5]==='1'&&<Link className="text-sm text-red-400 underline" to="/portal/klerp/career_choice">Update your official career preference</Link>}</Card>
 </>}
 </div>
}
