import React,{useState} from 'react';

export default function HostelRequestQueue({entries,canApprove,onDecision,busy}) {
 const [notes,setNotes]=useState({});
 return <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
 <h2 className="font-bold">Hostel enrollment & room applications ({entries.length})</h2>
 <p className="text-xs text-slate-400">Review applicants within your assigned block. Approving a room request updates the student's actual room. Verify room/bed availability before approval.</p>
 {!entries.length&&<p className="text-sm text-slate-400">No applications in your assigned scope.</p>}
 {entries.map(e=><article key={e.id} className="rounded-xl border border-white/10 p-3 space-y-2 text-sm">
 <strong>{e.ownerUsername} · {e.moduleKey==='HOSTEL_ROOM_REG'?'Room registration':'Enrollment'}</strong>
 <p>{e.title} · {e.status}</p><p className="text-slate-400">{e.metaValue} · {e.details}</p>
 {e.handlerNotes&&<p>Decision: {e.handlerNotes}</p>}
 {canApprove&&['SUBMITTED','IN_REVIEW'].includes(e.status)&&<form onSubmit={ev=>{ev.preventDefault();onDecision(e.id,ev.nativeEvent.submitter.value,notes[e.id]);}} className="space-y-2">
 <label className="block text-xs">Review notes<input required maxLength={1000} value={notes[e.id]||''} onChange={ev=>setNotes({...notes,[e.id]:ev.target.value})} className="block w-full rounded-lg border border-white/10 bg-black/30 p-2" /></label>
 <div className="flex gap-2"><button value="APPROVED" type="submit" disabled={busy} className="rounded bg-emerald-600 px-3 py-2 text-xs text-white">{e.moduleKey==='HOSTEL_ROOM_REG'?'Allot requested room':'Approve enrollment'}</button><button value="REJECTED" type="submit" disabled={busy} className="rounded bg-red-600 px-3 py-2 text-xs text-white">Reject</button></div>
 </form>}
 </article>)}
 </section>;
}
