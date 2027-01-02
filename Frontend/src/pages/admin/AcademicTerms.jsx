import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';

const stages = ['DRAFT','CONFIGURED','COURSE_OFFERING_OPEN','FACULTY_AUTHORIZATION_OPEN','REGISTRATION_OPEN','REGISTRATION_CLOSED','CLASSES_ACTIVE','EXAMINATION_ACTIVE','RESULT_PROCESSING','RESULTS_PUBLISHED','COMPLETED','ARCHIVED'];
const currentAcademicYear = new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);
const academicYears = Array.from({ length: 11 }, (_, i) => currentAcademicYear - 5 + i)
  .map(year => `${year}-${String((year + 1) % 100).padStart(2,'0')}`);
const termsOfYear = [{value:'ODD',label:'Odd semester'},{value:'EVEN',label:'Even semester'},{value:'SUMMER',label:'Summer term'}];
const modes = ['Regular Course Registration','Betterment Course Registration','Fail/ReCourse Registration','Detain Course Registration','Certificate Course Registration'];
const fieldClass = 'w-full rounded-lg border border-white/15 bg-slate-900/70 px-3 py-2 text-white';
const btn = 'rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-40';
const post = (url, body) => apiFetch(url,{method:'POST',body:JSON.stringify(body)});
function Field({label,children}) {return <label className="block space-y-1"><span className="block text-sm text-slate-300">{label}</span>{children}</label>}
export default function AcademicTerms(){
  const [terms,setTerms]=useState([]),[users,setUsers]=useState([]),[offerings,setOfferings]=useState([]),[tags,setTags]=useState([]);
  const [selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const [term,setTerm]=useState({academicYear:'',termType:'',startsAt:'',endsAt:'',registrationStartsAt:'',registrationEndsAt:'',maxCredits:24});
  const termCode = term.academicYear && term.termType ? term.academicYear + ' ' + term.termType : '';
  const [course,setCourse]=useState({courseCode:'',courseName:'',department:'Computer Science',credits:3,registrationMode:modes[0],ltp:'3-0-0'});
  const [section,setSection]=useState({courseCode:'',sectionCode:'',facultyUsername:'',slotCode:'',dayPattern:'MON,WED,FRI',timeFrame:'09:00 - 10:00',room:'',capacity:60});
  const [advisor,setAdvisor]=useState({username:'',scopeRef:'',endDate:''});
  const current=terms.find(t=>t.code===selected);
  const refresh=async(preferred)=>{const [a,b,c]=await Promise.all([apiFetch('/api/academic/terms'),apiFetch('/api/admin/users'),apiFetch('/api/rbac/duty-tags')]);setTerms(a);setUsers(b);setTags(c);
    setSelected(old=>a.some(x=>x.code===preferred)?preferred:a.some(x=>x.code===old)?old:a[0]?.code||'');};
  const loadOfferings=async(code)=>{if(!code){setOfferings([]);return;}const rows=await Promise.all(modes.map(mode=>apiFetch('/api/academic/registrations/offerings?'+new URLSearchParams({semester:code,mode}))));setOfferings(rows.flat());};
  useEffect(()=>{refresh().catch(e=>setError(e.message));},[]);
  useEffect(()=>{loadOfferings(selected).catch(e=>setError(e.message));},[selected]);
  async function perform(action,notice,preferred){setBusy(true);setError('');setMessage('');try{await action();await refresh(preferred);await loadOfferings(preferred || selected);setMessage(notice);}catch(e){setError(e.message)}finally{setBusy(false)}}
  const input=(model,set,key,type='text',required=true)=> <input className={fieldClass} required={required} type={type} value={model[key]} onChange={e=>set({...model,[key]:type==='number'?Number(e.target.value):e.target.value})}/>;
  const faculty=users.filter(u=>u.role==='FACULTY'&&u.active&&!u.suspended);
  const students=users.filter(u=>u.role==='STUDENT'&&u.active&&!u.suspended);
  const next=current?stages[stages.indexOf(current.state)+1]:null;
  return <div className="space-y-6 pb-12">
    <PageHeader eyebrow="Academic governance" title="Academic" accent="Lifecycle" subtitle="Configure real academic terms, registration dates, offerings, sections, and assigned faculty advisors."/>
    {message&&<p role="status" className="rounded-xl bg-emerald-900/50 p-4 text-emerald-200">{message}</p>}
    {error&&<p role="alert" className="rounded-xl bg-red-900/50 p-4 text-red-100">{error}</p>}
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5 space-y-4"><h2 className="text-lg font-bold">Create academic term</h2>
        <form className="space-y-3" onSubmit={e=>{e.preventDefault();if(!termCode)return;const {academicYear,termType,...dates}=term;perform(()=>post('/api/academic/terms',{...dates,code:termCode}),'Academic term created.',termCode);}}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Academic year"><select aria-label="Academic year" className={fieldClass} required value={term.academicYear} onChange={e=>setTerm({...term,academicYear:e.target.value})}><option value="">Select academic year</option>{academicYears.map(year=><option key={year} value={year}>{year}</option>)}</select></Field>
          <Field label="Semester"><select aria-label="Semester" className={fieldClass} required value={term.termType} onChange={e=>setTerm({...term,termType:e.target.value})}><option value="">Select semester</option>{termsOfYear.map(({value,label})=><option key={value} value={value}>{label}</option>)}</select></Field>
        </div>
        {termCode && <p className="text-sm text-slate-300">Term code: <strong>{termCode}</strong>{terms.some(t=>t.code===termCode)&&' (already configured)'}</p>}
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Term start">{input(term,setTerm,'startsAt','datetime-local')}</Field><Field label="Term end">{input(term,setTerm,'endsAt','datetime-local')}</Field>
        <Field label="Registration opens">{input(term,setTerm,'registrationStartsAt','datetime-local')}</Field><Field label="Registration closes">{input(term,setTerm,'registrationEndsAt','datetime-local')}</Field></div>
        <Field label="Maximum credits">{input(term,setTerm,'maxCredits','number')}</Field><button disabled={busy || !termCode || terms.some(t=>t.code===termCode)} className={btn}>Create term</button>
        </form>
      </Card>
      <Card className="p-5 space-y-4"><h2 className="text-lg font-bold">Term status</h2>
        <Field label="Select configured term"><select aria-label="Select configured term" className={fieldClass} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select term</option>{terms.map(t=><option key={t.code}>{t.code}</option>)}</select></Field>
        {current?<><p className="text-lg text-emerald-300 font-semibold">{current.state.replaceAll('_',' ')}</p><ol className="grid grid-cols-2 gap-2">{stages.map((stage,i)=><li key={stage} className={'rounded-lg p-2 text-xs border '+(i<=stages.indexOf(current.state)?'bg-emerald-700/20 border-emerald-500/50':'border-white/10 text-slate-400')}>{stage.replaceAll('_',' ')}</li>)}</ol>
        {next?<button disabled={busy} className={btn} onClick={()=>perform(()=>post('/api/academic/terms/'+encodeURIComponent(selected)+'/advance',{state:next}),'Term stage updated.')}>Advance: {next.replaceAll('_',' ')}</button>:<p className="text-sm text-slate-400">The academic term is archived.</p>}</>:<p className="text-sm text-slate-400">Create a term first. No fictional terms are generated automatically.</p>}
      </Card>
    </div>
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5 space-y-4"><h2 className="text-lg font-bold">Publish course offering</h2><p className="text-sm text-slate-400">Open course offering configuration before publishing.</p>
      <form className="space-y-3" onSubmit={e=>{e.preventDefault();perform(()=>post('/api/academic/registrations/offerings',{...course,semester:selected}),'Course offering published.')}}>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Course code">{input(course,setCourse,'courseCode')}</Field><Field label="Course name">{input(course,setCourse,'courseName')}</Field><Field label="Department">{input(course,setCourse,'department')}</Field><Field label="Credits">{input(course,setCourse,'credits','number')}</Field><Field label="L-T-P">{input(course,setCourse,'ltp')}</Field><Field label="Registration mode"><select className={fieldClass} value={course.registrationMode} onChange={e=>setCourse({...course,registrationMode:e.target.value})}>{modes.map(m=><option key={m}>{m}</option>)}</select></Field></div>
        <button disabled={busy||current?.state!=='COURSE_OFFERING_OPEN'} className={btn}>Publish offering</button>
      </form></Card>
      <Card className="p-5 space-y-4"><h2 className="text-lg font-bold">Allocate section & faculty</h2>
      <form className="space-y-3" onSubmit={e=>{e.preventDefault();perform(()=>post('/api/academic/registrations/sections/assign',{...section,semester:selected,courseName:offerings.find(o=>o.courseCode===section.courseCode)?.courseName}),'Section allocated.')}}>
      <Field label="Offered course"><select className={fieldClass} required value={section.courseCode} onChange={e=>setSection({...section,courseCode:e.target.value})}><option value="">Choose course</option>{offerings.map(o=><option key={o.courseCode} value={o.courseCode}>{o.courseCode} · {o.courseName}</option>)}</select></Field>
      <Field label="Faculty"><select className={fieldClass} required value={section.facultyUsername} onChange={e=>setSection({...section,facultyUsername:e.target.value})}><option value="">Choose active faculty</option>{faculty.map(u=><option key={u.id} value={u.username}>{u.name} · {u.department}</option>)}</select></Field>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Section code">{input(section,setSection,'sectionCode')}</Field><Field label="Slot label">{input(section,setSection,'slotCode')}</Field><Field label="Days (MON,WED,FRI)">{input(section,setSection,'dayPattern')}</Field><Field label="Time (HH:mm - HH:mm)">{input(section,setSection,'timeFrame')}</Field><Field label="Room">{input(section,setSection,'room')}</Field><Field label="Capacity">{input(section,setSection,'capacity','number')}</Field></div>
      <button disabled={busy||current?.state!=='COURSE_OFFERING_OPEN'} className={btn}>Allocate</button></form>
      </Card>
    </div>
    <Card className="p-5 space-y-3"><h2 className="text-lg font-bold">Published offerings & sections</h2>
    {offerings.length?<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="text-slate-400"><th className="p-2">Code</th><th>Name</th><th>Credits</th><th>Department</th><th>Allocated sections</th></tr></thead><tbody>{offerings.map(o=><tr key={o.courseCode} className="border-t border-white/10"><td className="p-2">{o.courseCode}</td><td>{o.courseName}</td><td>{o.credits}</td><td>{o.department}</td><td>{o.sections.map(s=>s.sectionCode+' · '+s.facultyName+' ('+s.enrolledCount+'/'+s.capacity+')').join(', ')||'Not allocated'}</td></tr>)}</tbody></table></div>:<p className="text-slate-400">No published offerings for this term.</p>}
    </Card>
    <Card className="p-5 space-y-4"><h2 className="text-lg font-bold">Assign student advisor</h2><p className="text-sm text-slate-400">The faculty advisor may verify and approve only assigned students in the same department.</p>
      <form className="grid gap-3 md:grid-cols-4 items-end" onSubmit={e=>{e.preventDefault();perform(()=>post('/api/rbac/duty-tags',{username:advisor.username,tagType:'MENTOR',scopeRef:advisor.scopeRef,endDate:advisor.endDate||null}),'Advisor assigned.')}}>
      <Field label="Faculty advisor"><select required className={fieldClass} value={advisor.username} onChange={e=>setAdvisor({...advisor,username:e.target.value,scopeRef:''})}><option value="">Choose faculty</option>{faculty.map(u=><option key={u.id} value={u.username}>{u.name} · {u.department}</option>)}</select></Field>
      <Field label="Student"><select required className={fieldClass} value={advisor.scopeRef} onChange={e=>setAdvisor({...advisor,scopeRef:e.target.value})}><option value="">Choose student</option>{students.filter(u=>u.department===faculty.find(f=>f.username===advisor.username)?.department).map(u=><option key={u.id} value={u.username}>{u.name} · {u.username}</option>)}</select></Field>
      <Field label="Expiry date (optional)">{input(advisor,setAdvisor,'endDate','date',false)}</Field><button className={btn} disabled={busy}>Assign advisor</button></form>
      <div className="space-y-2">{tags.filter(t=>t.tagType==='MENTOR'&&t.active).map(t=><div key={t.id} className="flex items-center justify-between rounded-lg border border-white/10 p-3 text-sm"><span>{t.username} · {t.scopeRef} {t.endDate?' until '+t.endDate:''}</span><button disabled={busy} className="text-red-300" onClick={()=>perform(()=>apiFetch('/api/rbac/duty-tags/'+t.id,{method:'DELETE'}),'Advisor access revoked.')}>Revoke</button></div>)}</div>
    </Card>
  </div>;
}
