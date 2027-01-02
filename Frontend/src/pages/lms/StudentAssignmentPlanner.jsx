import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {AlertCircle, CalendarClock, CheckCircle2, ChevronDown, ClipboardList, RefreshCw} from 'lucide-react';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import {apiFetch} from '../../utils/api';
import {deadlineMillis, isCompleted, isPending, prioritizeAssignments} from '../../utils/assignmentPriority.js';

const field='w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black dark:text-white';
const button='rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40';
const tones={urgent:'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',high:'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',upcoming:'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',overdue:'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',submitted:'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',graded:'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',undated:'bg-slate-100 text-slate-700 dark:bg-neutral-900 dark:text-slate-200'};
const formatDate=value=>value&&Number.isFinite(new Date(value).getTime())?new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Not specified';
const validLink=value=>{try{return new URL(value).protocol==='https:'}catch{return false}};

function AssignmentCard({assignment:a,onSaved,now}) {
 const [draft,setDraft]=useState(null), [busy,setBusy]=useState(false), [error,setError]=useState(''), [notice,setNotice]=useState('');
 const {planning:p,own}=a;
 const canSubmit=a.canSubmit!==false&&p.hours>0&&own?.status!=='GRADED';
 const text=draft?.submissionText??own?.submissionText??'';
 const url=draft?.submissionUrl??own?.submissionUrl??'';
 const submit=async e=>{
  e.preventDefault();if(busy||!canSubmit)return;
  if(!text.trim()&&!url.trim()){setError('Enter your solution or a document link before submitting.');return;}
  if(url.trim()&&!validLink(url.trim())){setError('Use a valid HTTPS document link.');return;}
  setBusy(true);setError('');setNotice('');
  try{
   const updated=await apiFetch('/api/academic/assignments/'+a.id+'/submit',{method:'POST',body:JSON.stringify({submissionText:text,submissionUrl:url})});
   if(!updated?.own)throw new Error('Submission could not be confirmed. Refresh to check.');
   onSaved(updated);
   setDraft(null);setNotice('Submission saved. Awaiting faculty grading.');
  }catch(err){setError(err.message)}finally{setBusy(false)}
 };
 return <Card className="p-4 sm:p-5 min-w-0 space-y-4">
  <div className="flex flex-wrap justify-between gap-2">
   <div className="min-w-0"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400 break-words">{a.courseCode} · {a.semester} · {a.sectionCode}</p><h3 className="mt-1 text-lg font-bold break-words">{a.title}</h3></div>
   <span className={'self-start rounded-full px-3 py-1 text-xs font-semibold '+tones[p.key]}>{p.label}</span>
  </div>
  <div className="grid gap-2 text-sm sm:grid-cols-2"><p><strong>Due:</strong> {formatDate(a.deadlineAt||a.deadline)}</p>{a.maxMarks!=null&&<p><strong>Maximum marks:</strong> {a.maxMarks}</p>}</div>
  <p className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"><CalendarClock size={16} className="mt-0.5 shrink-0"/>{p.reason}</p>
  <details className="border-t border-slate-200 pt-3 dark:border-white/10">
   <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-sm font-bold">View instructions and submission <ChevronDown size={16}/></summary>
   <div className="mt-4 space-y-4">
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{a.description||'No instructions supplied.'}</p>
    {own&&<div className="rounded-xl border border-green-500/30 p-3 text-sm space-y-2">
      <p className="font-semibold">Submitted: {formatDate(own.submittedAt)}</p>
      {own.submissionText&&<p className="whitespace-pre-wrap break-words">{own.submissionText}</p>}
      {own.submissionUrl&&validLink(own.submissionUrl)&&<a href={own.submissionUrl} target="_blank" rel="noopener noreferrer" className="text-sky-700 underline break-all dark:text-sky-300">Open submitted document</a>}
      {own.status==='GRADED'&&<><p className="font-bold">Marks: {own.score}/{a.maxMarks}</p><p className="whitespace-pre-wrap break-words">{own.feedback}</p></>}
    </div>}
    {canSubmit?<form className="space-y-3" onSubmit={submit}>
      <label className="block text-sm">Your solution<textarea maxLength={20000} rows={4} className={field} value={text} onChange={e=>setDraft(d=>({...d,submissionText:e.target.value}))}/></label>
      <label className="block text-sm">HTTPS document link (optional)<input maxLength={1000} type="url" className={field} value={url} onChange={e=>setDraft(d=>({...d,submissionUrl:e.target.value}))}/></label>
      <p className="text-xs text-slate-500 dark:text-slate-400">{own?'You may update your work until the deadline or grading.':'Provide a written solution, a document link, or both.'}</p>
      <button className={button} disabled={busy}>{busy?'Saving…':own?'Resubmit assignment':'Submit assignment'}</button>
    </form>:<p className="text-sm text-slate-500 dark:text-slate-400">{own?.status==='GRADED'?'Graded submission locked.':p.hours<=0?'Submission window closed.':'Submission currently unavailable.'}</p>}
    {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {notice&&<p role="status" className="text-sm text-green-700 dark:text-green-300">{notice}</p>}
   </div>
  </details>
 </Card>
}

export default function StudentAssignmentPlanner(){
 const [rows,setRows]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const [filter,setFilter]=useState('all'),[term,setTerm]=useState('all'),[query,setQuery]=useState(''),[now,setNow]=useState(Date.now());
 const load=useCallback(async signal=>{
  setLoading(true);setError('');
  try{const data=await apiFetch('/api/academic/assignments',{signal});if(!Array.isArray(data))throw new Error('Invalid assignments response.');if(!signal?.aborted){setRows(data);setNow(Date.now());}}
  catch(err){if(err.name!=='AbortError')setError(err.message)}
  finally{if(!signal?.aborted)setLoading(false)}
 },[]);
 useEffect(()=>{const controller=new AbortController();load(controller.signal);const timer=window.setInterval(()=>setNow(Date.now()),30000);return()=>{controller.abort();window.clearInterval(timer);}},[load]);
 const terms=useMemo(()=>[...new Set((rows||[]).map(a=>a.semester).filter(Boolean))].sort().reverse(),[rows]);
 const ranked=useMemo(()=>prioritizeAssignments((rows||[]).filter(a=>term==='all'||a.semester===term),now),[rows,term,now]);
 const dueSoon=ranked.filter(a=>['urgent','high'].includes(a.planning.key)).length;
 const overdue=ranked.filter(a=>a.planning.key==='overdue').length;
 const completed=ranked.filter(isCompleted).length;
 const shown=ranked.filter(a=>(filter==='all'||filter==='pending'&&isPending(a)||filter==='overdue'&&a.planning.key==='overdue'||filter==='completed'&&isCompleted(a))&&[a.title,a.courseCode,a.sectionCode].some(v=>String(v||'').toLowerCase().includes(query.trim().toLowerCase())));
 const save=updated=>setRows(current=>current.map(a=>a.id===updated.id?updated:a));
 return <div className="space-y-5 pb-12">
  <PageHeader title="Course" accent="Assignments." actions={<button disabled={loading} onClick={()=>load()} className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-white/15 disabled:opacity-40"><RefreshCw size={15}/>Refresh</button>}/>
  <Card className="p-4 sm:p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><ClipboardList className="text-red-600" size={20}/> Smart Assignment Priority</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Upcoming work is ranked by deadline. Overdue work and submitted assignments are separated; marks are shown only when recorded.</p></Card>
  {error&&<p role="alert" className="rounded-xl border border-red-500/30 p-3 text-sm text-red-700 dark:text-red-300">{error}{rows?' Displaying the last successfully loaded assignments.':''}</p>}
  {rows===null?loading?<p role="status" className="text-sm">Loading assignments…</p>:null:<>
  <div className="grid gap-2 sm:grid-cols-3">{[['Due in 3 days',dueSoon,CalendarClock],['Overdue',overdue,AlertCircle],['Submitted or graded',completed,CheckCircle2]].map(([label,count,Icon])=><Card className="p-4" key={label}><p className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400"><Icon size={16}/>{label}</p><p className="mt-1 font-bold text-2xl">{count}</p></Card>)}</div>
  <div className="grid gap-3 sm:grid-cols-3">
   <label className="block text-sm">Assignment status<select className={field} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All assignments</option><option value="pending">Pending / upcoming</option><option value="overdue">Overdue</option><option value="completed">Submitted / graded</option></select></label>
   <label className="block text-sm">Academic term<select className={field} value={term} onChange={e=>setTerm(e.target.value)}><option value="all">All terms</option>{terms.map(t=><option key={t}>{t}</option>)}</select></label>
   <label className="block text-sm">Search assignments<input className={field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Title or course"/></label>
  </div>
  {!shown.length?<Card className="p-5 text-sm text-slate-500 dark:text-slate-400">No assignments match this selection.</Card>:<div className="space-y-3">{shown.map(a=><AssignmentCard key={a.id} assignment={a} onSaved={save} now={now}/>)}</div>}
  </>}
 </div>
}
