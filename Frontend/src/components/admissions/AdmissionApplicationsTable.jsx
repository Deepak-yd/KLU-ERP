import RecordDetails from '../ui/RecordDetails.jsx';
import React,{useMemo,useState} from 'react';
import {CreditCard,KeyRound,Search,CheckCircle2} from 'lucide-react';
import Card from '../ui/Card.jsx';

const label=s=>(s||'NOT_INVOICED').replaceAll('_',' ');
const header={applications:'All Applications',payments:'Admission Payments',enrollment:'Student Enrollment'};
export default function AdmissionApplicationsTable({applications=[],loading,view='applications',canCreate,canEdit,canApprove,busyAppId,onResumePayment,onRegenerateCode,onFinalize}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState('ALL');
 const filtered=useMemo(()=>applications.filter(a=>(status==='ALL'||a.status===status)&&[a.id,a.applicantName,a.enrolledStudentId,a.email,a.department,a.receiptNo].some(v=>String(v??'').toLowerCase().includes(query.trim().toLowerCase()))),[applications,query,status]);
 const states=[...new Set(applications.map(a=>a.status))];
 return <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
 <div className="flex flex-wrap items-center gap-3 justify-between border-b border-white/10 p-5"><h2 className="font-bold text-sm">{header[view]} ({filtered.length})</h2>
 <div className="flex flex-wrap gap-2"><select aria-label="Application status" value={status} onChange={e=>setStatus(e.target.value)} className="bg-black/30 border border-white/10 rounded-xl p-2 text-xs"><option value="ALL">All stages</option>{states.map(s=><option key={s}>{s}</option>)}</select><label className="flex items-center gap-2 border border-white/10 rounded-xl p-2"><Search size={14}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search applications" className="bg-transparent text-xs outline-none"/></label></div></div>
 <div className="overflow-x-auto">
 <table className="w-full min-w-[660px] text-left text-xs"><thead className="text-slate-400 uppercase tracking-wider border-b border-white/10"><tr>
 <th className="p-3">Applicant</th><th className="p-3">Department</th><th className="p-3">Stage</th>
 {view==='applications'&&<th className="p-3">Academic information</th>}
 {view==='payments'&&<><th className="p-3">Registration fee</th><th className="p-3">Receipt</th></>}
 {view==='enrollment'&&<><th className="p-3">University ID</th><th className="p-3">Onboarding</th></>}
 {view!=='applications'&&<th className="p-3">Action</th>}
 </tr></thead><tbody>
 {loading?<tr><td className="p-8 text-center text-slate-400" colSpan="7">Loading records…</td></tr>:!filtered.length?<tr><td colSpan="7" className="p-8 text-center text-slate-400">No matching records.</td></tr>:filtered.map(a=><tr key={a.id} className="border-b border-white/5">
 <td className="p-3"><div className="font-bold text-white">{a.applicantName}</div><div className="text-slate-400 break-words">APP-{a.id} · {a.email}</div>
 <RecordDetails title={a.applicantName} className="mt-2" fields={[
 {label:'Application',value:`APP-${a.id}`},{label:'Applicant',value:a.applicantName},{label:'Email',value:a.email},{label:'Department',value:a.department},{label:'Admission year',value:a.admissionYear},{label:'Stage',value:label(a.status)},
 ...(view==='applications'?[{label:'Admission type',value:a.admissionType},{label:'10th marks',value:a.tenthMarks},{label:'12th marks',value:a.twelfthMarks},{label:'Marksheet provided',value:a.hasMarksheet?'Yes':'No'},{label:'Aadhaar provided',value:a.hasAadhaar?'Yes':'No'},{label:'Fee status',value:a.paymentStatus==='PAID'?'Paid':'Unpaid'}]:view==='payments'?[{label:'Registration fee',value:`INR ${Number(a.registrationFeeAmount||15000).toLocaleString('en-IN')}`},{label:'Payment status',value:label(a.paymentStatus)},{label:'Receipt',value:a.receiptNo}]:[{label:'University ID',value:a.enrolledStudentId || 'Not issued'},{label:'Onboarding',value:a.onboardingCompleted?'Completed':a.enrolledStudentId?(a.hasActiveVerificationCode?'Awaiting student':'Code expired'):['APPLIED','DOCS_VERIFIED'].includes(a.status)?'Paid · Awaiting verification & approval':'Pending confirmation'}])
 ]}/></td>
 <td className="p-3">{a.department} · {a.admissionYear}</td><td className="p-3"><span className="rounded-lg text-[10px] font-bold bg-sky-500/10 text-sky-300 px-2 py-1">{label(a.status)}</span></td>
 {view==='applications'&&<td className="p-3">{a.admissionType}<br/>10th: {a.tenthMarks||'—'} · 12th: {a.twelfthMarks||'—'}<br/><span className="text-[10px] text-slate-400">Docs: {a.hasMarksheet?'Marksheet ✓':'Marksheet —'} · {a.hasAadhaar?'Aadhaar ✓':'Aadhaar —'} · Fee: {a.paymentStatus==='PAID'?'PAID':'UNPAID'}</span></td>}
 {view==='payments'&&<><td className="p-3">₹{Number(a.registrationFeeAmount||15000).toLocaleString('en-IN')}<br/><span className={a.paymentStatus==='PAID'?'text-emerald-400':'text-amber-300'}>{label(a.paymentStatus)}</span></td><td className="p-3 font-mono">{a.receiptNo||'—'}</td><td className="p-3">{canCreate&&a.paymentStatus!=='PAID'&&<button type="button" disabled={busyAppId===a.id} onClick={()=>onResumePayment(a)} className="px-3 py-2 rounded-lg bg-red-600 disabled:opacity-50 font-bold flex items-center gap-1"><CreditCard size={13}/>{a.razorpayOrderId?'Resume payment':'Generate fee & pay'}</button>}</td></>}
 {view==='enrollment'&&<><td className="p-3 font-mono text-red-400">{a.enrolledStudentId||'Not issued'}</td><td className="p-3">{a.onboardingCompleted?'Completed':a.enrolledStudentId?(a.hasActiveVerificationCode?'Awaiting student':'Code expired'):['APPLIED','DOCS_VERIFIED'].includes(a.status)?'Paid · Awaiting verification & approval':'Pending confirmation'}</td><td className="p-3">
 {!a.enrolledStudentId&&a.paymentStatus==='PAID'&&['MERIT_APPROVED','PAYMENT_PENDING'].includes(a.status)&&canApprove&&<button type="button" disabled={busyAppId===a.id} onClick={()=>onFinalize(a)} className="px-3 py-2 rounded-lg bg-emerald-600 disabled:opacity-50 font-bold flex items-center gap-1"><CheckCircle2 size={13}/>Confirm enrollment & issue ID</button>}
 {a.enrolledStudentId&&!a.onboardingCompleted&&canEdit&&<button type="button" disabled={busyAppId===a.id} onClick={()=>onRegenerateCode(a)} className="px-3 py-2 rounded-lg border border-white/15 font-bold flex items-center gap-1"><KeyRound size={13}/>New verification code</button>}</td></>}
 </tr>)}
 </tbody></table></div></Card>
}
