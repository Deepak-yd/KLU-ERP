import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import GatePassRequestForm from '../../components/hostel/GatePassRequestForm.jsx';
import GatePassList from '../../components/hostel/GatePassList.jsx';
import HostelRequestQueue from '../../components/hostel/HostelRequestQueue.jsx';
import HostelResidentsTable from '../../components/hostel/HostelResidentsTable.jsx';

const HostelPage = () => {
  const { can, role } = useRbac();
  const canCreate = role === 'STUDENT' && can({ module: 'HOSTEL', action: 'CREATE' });
  const canApprove = can({ module: 'HOSTEL', action: 'APPROVE' });
  const canEdit = can({module:'HOSTEL',action:'EDIT'});
  const canDelete = can({ module: 'HOSTEL', action: 'DELETE' });

  const [passes, setPasses] = useState([]);
  const [residents, setResidents] = useState([]);
  const [entries,setEntries]=useState([]);
  const [tickets,setTickets]=useState([]);
  const [busy,setBusy]=useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [passData, resData, enrollment, rooms, ticketData] = await Promise.all([
        apiFetch('/api/services/hostel/gate-passes'),
        apiFetch('/api/services/hostel/residents'),
        apiFetch('/api/klerp/entries/HOSTEL_ENROLLMENT'),
        apiFetch('/api/klerp/entries/HOSTEL_ROOM_REG'),
        can({module:'INFRASTRUCTURE',action:'VIEW'}) ? apiFetch('/api/services/maintenance/tickets') : Promise.resolve([]),

      ]);
      setEntries([...enrollment,...rooms]);setTickets(ticketData);
      setPasses(Array.isArray(passData) ? passData : []);
      setResidents(Array.isArray(resData) ? resData : []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const approvePass = async (id) => {
    setError('');
    try {
      await apiFetch(`/api/services/hostel/gate-passes/${id}/approve`, { method: 'POST' });
      setMessage('Gate pass approved and QR generated.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const rejectPass = async (id) => {
    setError('');
    try {
      await apiFetch(`/api/services/hostel/gate-passes/${id}/reject`, { method: 'POST' });
      setMessage('Gate pass rejected.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const deletePass = async (id) => {
    if (!window.confirm('Delete this gate pass?')) return;
    try {
      await apiFetch(`/api/services/hostel/gate-passes/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const perform=async (path,method,body,success)=>{
    if (busy) return false;
    setBusy(true);setError('');setMessage('');
    try {await apiFetch(path,{method,...(body?{body:JSON.stringify(body)}:{})});setMessage(success);await load();return true;}
    catch(e){setError(e.message);return false;}finally{setBusy(false);}
  };
  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Warden & Hostel Control"
        title="Hostel Student"
        accent="Management."
        subtitle="Manage assigned hostel residents, room applications, out-passes and maintenance complaints."
        viewOnly={!canApprove && !canCreate && !canDelete}
      />

      {role==='WARDEN'&&<p className="text-xs text-slate-400">Only your administrator-assigned hostel block is shown. Ask the administrator to assign a block if this list is empty.</p>}
      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <HostelResidentsTable residents={residents} passes={passes} entries={entries} tickets={tickets} canEdit={canEdit} busy={busy} onRoomUpdate={(r,roomNumber,reason)=>perform(`/api/services/hostel/residents/${r.id}/room`,'PUT',{roomNumber,previousRoom:r.roomNumber,reason},'Room assignment updated.')} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canCreate && (
          <GatePassRequestForm
            onSubmitted={async () => {
              setMessage('Gate pass submitted.');
              await load();
            }}
            onError={setError}
          />
        )}
        <GatePassList
          passes={passes}
          canApprove={canApprove}
          canDelete={canDelete}
          onApprove={approvePass}
          onReject={rejectPass}
          onDelete={deletePass}
          fullWidth={!canCreate}
        />
      </div>

      <HostelRequestQueue entries={entries} canApprove={canApprove} busy={busy} onDecision={(id,status,handlerNotes)=>perform(`/api/klerp/entries/${id}/handle`,'POST',{status,handlerNotes},'Application decision saved.')} />
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
        <h2 className="font-bold">Maintenance complaints ({tickets.length})</h2>
        {!tickets.length&&<p className="text-sm text-slate-400">No complaints in your assigned scope.</p>}
        {tickets.map(t=><article key={t.id} className="rounded-xl border border-white/10 p-3 text-sm space-y-2"><strong>{t.raisedBy} · {t.location} · {t.status}</strong><p>{t.issue}</p>{can({module:'INFRASTRUCTURE',action:'EDIT'})&&['OPEN','ASSIGNED'].includes(t.status)&&<button disabled={busy} onClick={()=>perform(`/api/services/maintenance/tickets/${t.id}/resolve`,'POST',null,'Complaint resolved.')} className="rounded bg-emerald-600 px-3 py-2 text-xs text-white">Mark resolved</button>}</article>)}
      </section>
    </div>
  );
};

export default HostelPage;
