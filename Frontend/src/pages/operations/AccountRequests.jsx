import React, { useCallback, useEffect, useState } from 'react';
import { useRbac } from '../../context/RbacContext.jsx';
import { apiFetch } from '../../utils/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Card from '../../components/ui/Card.jsx';

const labels={FACULTY:'Faculty',WARDEN:'Warden',ADMISSION:'Admission Desk',SUBMITTED:'Pending review',VERIFIED:'Awaiting approval',AWAITING_ACTIVATION:'Approved · Activation pending',ACTIVATED:'Active',REJECTED:'Rejected'};
const btn='min-h-10 rounded-xl px-4 py-2 font-semibold text-sm disabled:opacity-40';
const field='block w-full min-w-0 rounded-xl border border-white/15 bg-black/25 p-3 text-white';
export default function AccountRequests(){
 const {rbac,role,can}=useRbac();
 const [rows,setRows]=useState([]),[draft,setDraft]=useState({}),[busy,setBusy]=useState(null),[error,setError]=useState(''),[invite,setInvite]=useState(null),[filter,setFilter]=useState('pending'),[loading,setLoading]=useState(true);
 const canReview=!rbac?.suspended&&can({module:role==='ADMIN'?'USER_CONFIG':'ADMISSION',action:'EDIT'});
 const canApprove=role==='ADMIN'&&!rbac?.suspended&&can({module:'USER_CONFIG',action:'CREATE'})&&can({module:'USER_CONFIG',action:'APPROVE'});
 const username=rbac?.username||JSON.parse(localStorage.getItem('user')||'{}').username;
 const load=useCallback(async()=>{try{const data=await apiFetch('/api/account-requests');setRows(Array.isArray(data)?data:[])}catch(e){setError(e.message)}finally{setLoading(false)}},[]);
 useEffect(()=>{load()},[load]);
 const change=(ref,key,value)=>setDraft(old=>({...old,[ref]:{...old[ref],[key]:value}}));
 const action=async(row,kind,body)=>{
  setBusy(row.reference);setError('');
  try{const saved=await apiFetch('/api/account-requests/'+encodeURIComponent(row.reference)+'/'+kind,{method:'POST',...(body?{body:JSON.stringify(body)}:{})});
   if(saved?.activationCode)setInvite(saved);
   await load();
  }catch(e){setError(e.message)}finally{setBusy(null)}
 };
 const visible=filter==='all'?rows:rows.filter(r=>filter==='pending'?['SUBMITTED','VERIFIED'].includes(r.status):r.status===filter);
 return <div className="space-y-5 pb-10">
  <PageHeader title="Account" accent="Requests" actions={<button className={btn+' border border-white/15'} onClick={load}>Refresh</button>}/>
  {error&&<p role="alert" className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-sm text-red-300">{error}</p>}
  {invite&&<Card className="p-4 space-y-3 border-emerald-500/30">
   <h2 className="font-bold text-emerald-300">Activation issued</h2>
   <p className="text-sm">Share these details securely with the verified applicant. The code is one-time and expires in 48 hours.</p>
   <p>Username: <strong className="break-all">{invite.username}</strong></p>
   <p>Reference: <strong className="break-all">{invite.reference}</strong></p>
   <p>Activation code: <strong className="break-all">{invite.activationCode}</strong></p>
   <button className={btn+' border border-white/20'} onClick={()=>setInvite(null)}>Dismiss</button>
  </Card>}
  <div className="flex flex-wrap gap-2">{[['pending','Pending'],['AWAITING_ACTIVATION','Activation pending'],['ACTIVATED','Active'],['REJECTED','Rejected'],['all','All']].map(([value,label])=><button key={value} onClick={()=>setFilter(value)} className={btn+(filter===value?' bg-red-600 text-white':' border border-white/15 text-slate-300')}>{label}</button>)}</div>
  {loading&&<p role="status">Loading requests…</p>}
  {!loading&&!visible.length&&<Card className="p-5 text-sm text-slate-400">No account requests.</Card>}
  {visible.map(row=>{
   const d=draft[row.reference]||{};const pending=busy===row.reference;
   return <Card key={row.reference} className="p-5 space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold break-words">{row.applicantName}</h2><p className="text-sm text-slate-300 break-words">{labels[row.role]}{row.department?' · '+row.department:''}</p><p className="text-xs text-slate-400 break-all">{row.reference}</p></div><span className="rounded-lg bg-white/10 px-3 py-2 text-xs font-bold">{labels[row.status]||row.status}</span></div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
      <div><p className="text-xs text-slate-400">Email</p><p className="break-words">{row.email}</p></div><div><p className="text-xs text-slate-400">Phone</p><p>{row.phone}</p></div>
      <div className="sm:col-span-2"><p className="text-xs text-slate-400">Appointment / eligibility reference</p><p className="whitespace-pre-wrap break-words">{row.appointmentReference}</p></div>
    </div>
    {row.status==='SUBMITTED'&&canReview&&<div className="space-y-3 border-t border-white/10 pt-3">
      {[['identityReviewed','Verified identity and contact details'],['appointmentReviewed','Verified appointment or supporting documents'],['eligibilityReviewed','Verified authorization and eligibility for the requested role']].map(([name,label])=><label key={name} className="flex gap-2 items-start text-sm"><input type="checkbox" className="accent-red-600 h-5 w-5 shrink-0" checked={!!d[name]} onChange={e=>change(row.reference,name,e.target.checked)}/>{label}</label>)}
      <label className="block text-sm">Evidence note (minimum 8 characters)<textarea rows={2} className={field+' mt-1'} maxLength={500} value={d.note||''} onChange={e=>change(row.reference,'note',e.target.value)}/></label>
      <button className={btn+' bg-red-600 text-white'} disabled={pending||!d.identityReviewed||!d.appointmentReviewed||!d.eligibilityReviewed||(d.note||'').trim().length<8} onClick={()=>action(row,'verify',{identityReviewed:true,appointmentReviewed:true,eligibilityReviewed:true,note:d.note.trim()})}>{pending?'Saving…':'Save verification'}</button>
    </div>}
    {row.reviewedBy&&<p className="text-sm text-slate-300">Verified by {row.reviewedBy}: {row.reviewNote}</p>}
    {row.status==='VERIFIED'&&<div>{canApprove&&username!==row.reviewedBy?<button className={btn+' bg-emerald-600 text-white'} disabled={pending} onClick={()=>action(row,'approve')}>Approve account</button>:<p className="text-sm text-slate-400">A different authorized Admin must approve.</p>}</div>}
    {canApprove&&['SUBMITTED','VERIFIED'].includes(row.status)&&<div className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 text-sm">Rejection reason<input className={field+' mt-1'} maxLength={500} value={d.reason||''} onChange={e=>change(row.reference,'reason',e.target.value)}/></label><button className={btn+' border border-red-500/40 text-red-300'} disabled={pending||!(d.reason||'').trim()} onClick={()=>action(row,'reject',{reason:d.reason.trim()})}>Reject</button></div>}
    {row.username&&<p className="text-sm">Username: <strong className="break-all">{row.username}</strong></p>}
    {canApprove&&row.status==='AWAITING_ACTIVATION'&&<button className={btn+' border border-white/15'} disabled={pending} onClick={()=>action(row,'reissue')}>Issue new activation code</button>}
    {row.rejectionReason&&<p className="text-sm text-red-300">Reason: {row.rejectionReason}</p>}
   </Card>
  })}
 </div>;
}
