import React, {useState,useRef,useEffect} from 'react';
import { Users } from 'lucide-react';

const HostelResidentsTable = ({ residents, passes=[], entries=[], tickets=[], canEdit, onRoomUpdate, busy }) => {
 const [search,setSearch]=useState('');
 const [selected,setSelected]=useState(null);
 const [room,setRoom]=useState('');
 const [reason,setReason]=useState('');
 const [detailId,setDetailId]=useState(null);
 const detailRef=useRef(null);
 const triggerRef=useRef(null);
 const detail=residents.find(r=>r.id===detailId);
 useEffect(()=>{
  const dialog=detailRef.current;
  if(detail&&dialog&&!dialog.open)dialog.showModal();
  else if(!detail&&dialog?.open)dialog.close();
 },[detail]);
 const closeDetail=()=>{setDetailId(null);detailRef.current?.close();triggerRef.current?.focus();};

 const filtered=residents.filter(r=>[r.username,r.name,r.hostelBlock,r.roomNumber].some(v=>String(v||'').toLowerCase().includes(search.trim().toLowerCase())));
 return (
  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
    <div className="flex items-center gap-2 text-sm font-bold text-white">
      <Users className="w-4 h-4 text-red-500" />
      <span>Student Hostel Residents ({residents.length})</span>
    </div>
    <input aria-label="Search hostel residents" placeholder="Search ID, name, block or room" value={search} onChange={e=>setSearch(e.target.value)} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm" />
    {selected && <form onSubmit={async e=>{e.preventDefault(); if(await onRoomUpdate(selected,room,reason)) setSelected(null);}} className="rounded-xl border border-white/10 p-3 space-y-3">
      <p className="font-semibold text-sm">{selected.name} · {selected.username} · {selected.hostelBlock}</p>
      <p className="text-xs text-slate-400">Existing room: {selected.roomNumber || 'Unassigned'}. Verify availability in the hostel inventory before assigning; the ERP does not maintain bed capacity.</p>
      <label className="block text-xs">New room<input required maxLength={40} value={room} onChange={e=>setRoom(e.target.value)} className="block w-full rounded border border-white/10 bg-black/40 p-2" /></label>
      <label className="block text-xs">Reason<input required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} className="block w-full rounded border border-white/10 bg-black/40 p-2" /></label>
      <div className="flex gap-2"><button disabled={busy} className="rounded bg-red-600 px-3 py-2 text-xs text-white">Save room</button><button type="button" onClick={()=>setSelected(null)} className="rounded border border-white/10 px-3 py-2 text-xs">Cancel</button></div>
    </form>}
    {filtered.length === 0 ? (
      <p className="text-xs text-slate-500">No matching hostel residents or assigned applicants.</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
              <th className="py-2 pr-4">ID</th>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Department</th>
              <th className="py-2 pr-4">Hostel Block</th>
              <th className="py-2 pr-4">Room</th>
              <th className="py-2 pr-4">Phone</th>
              <th className="py-2 pr-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 pr-4 font-mono text-red-400">{r.username}</td>
                <td className="py-2.5 pr-4 text-white font-semibold">{r.name}</td>
                <td className="py-2.5 pr-4 text-slate-400">{r.department || '—'}</td>
                <td className="py-2.5 pr-4 text-slate-300">{r.hostelBlock || 'Unassigned'}</td>
                <td className="py-2.5 pr-4 text-slate-300">{r.roomNumber || '—'}</td>
                <td className="py-2.5 pr-4 text-slate-400">{r.phone || '—'}</td>
                <td className="py-2.5 pr-4"><div className="flex flex-wrap gap-2"><button type="button" onClick={e=>{triggerRef.current=e.currentTarget;setDetailId(r.id);}} className="rounded border border-white/10 px-3 py-2">View Details</button>{canEdit&&<button type="button" disabled={busy} onClick={()=>{setSelected(r);setRoom(r.roomNumber||'');setReason('');}} className="rounded bg-white/10 px-3 py-2">{r.roomNumber?'Transfer room':'Allot room'}</button>}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
    <dialog ref={detailRef} aria-labelledby="hostel-detail-title" onCancel={e=>{e.preventDefault();closeDetail();}} className="w-[min(94vw,42rem)] max-h-[90vh] rounded-2xl border border-slate-500/50 bg-slate-900 p-5 text-white shadow-xl backdrop:bg-black/70">
      {detail&&<div className="space-y-4"><header className="flex items-center justify-between gap-3"><h2 id="hostel-detail-title" className="text-lg font-bold">Hostel resident details</h2><button type="button" onClick={closeDetail} aria-label="Close" autoFocus className="rounded-lg border border-white/20 p-2">Close</button></header>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">{[['University ID',detail.username],['Name',detail.name],['Department',detail.department],['Hostel block',detail.hostelBlock],['Room number',detail.roomNumber||'Unassigned'],['Phone',detail.phone],['Email',detail.email]].map(([label,value])=><div key={label} className="rounded-lg border border-white/10 p-2"><dt className="text-xs text-slate-400">{label}</dt><dd className="font-semibold break-words">{value||'—'}</dd></div>)}</dl>
      <section className="space-y-2"><h3 className="font-bold">Gate passes</h3>{passes.filter(p=>p.studentUsername===detail.username).map(p=><div key={p.id} className="rounded border border-white/10 p-2 text-sm">{p.status} · {p.reason}<br/><span className="text-slate-400">{p.outTime?.replace('T',' ')} to {p.expectedReturn?.replace('T',' ')}</span></div>)}{!passes.some(p=>p.studentUsername===detail.username)&&<p className="text-sm text-slate-400">No visible gate passes.</p>}</section>
      <section className="space-y-2"><h3 className="font-bold">Room and enrollment applications</h3>{entries.filter(e=>e.ownerUsername===detail.username).map(e=><div key={e.id} className="rounded border border-white/10 p-2 text-sm">{e.title} · {e.status}{e.handlerNotes&&<p>{e.handlerNotes}</p>}</div>)}{!entries.some(e=>e.ownerUsername===detail.username)&&<p className="text-sm text-slate-400">No visible applications.</p>}</section>
      <section className="space-y-2"><h3 className="font-bold">Maintenance complaints</h3>{tickets.filter(t=>t.raisedBy===detail.username).map(t=><div key={t.id} className="rounded border border-white/10 p-2 text-sm">{t.location} · {t.status}<p>{t.issue}</p></div>)}{!tickets.some(t=>t.raisedBy===detail.username)&&<p className="text-sm text-slate-400">No visible complaints.</p>}</section>
      </div>}
    </dialog>
  </div>
);
};

export default HostelResidentsTable;
