import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import GatePassRequestForm from '../../components/hostel/GatePassRequestForm.jsx';
import GatePassList from '../../components/hostel/GatePassList.jsx';
import HostelResidentsTable from '../../components/hostel/HostelResidentsTable.jsx';

const HostelPage = () => {
  const { can, role } = useRbac();
  const canCreate = role === 'STUDENT' && can({ module: 'HOSTEL', action: 'CREATE' });
  const canApprove = can({ module: 'HOSTEL', action: 'APPROVE' });
  const canDelete = can({ module: 'HOSTEL', action: 'DELETE' });

  const [passes, setPasses] = useState([]);
  const [residents, setResidents] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [passData, resData] = await Promise.all([
        apiFetch('/api/services/hostel/gate-passes').catch(() => []),
        apiFetch('/api/services/hostel/residents').catch(() => []),
      ]);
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

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Warden & Hostel Control"
        title="Hostel &"
        accent="Gate Passes."
        subtitle="Review student gate-pass requests, approve or reject out-passes, and view resident details."
        viewOnly={!canApprove && !canCreate && !canDelete}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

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

      <HostelResidentsTable residents={residents} />
    </div>
  );
};

export default HostelPage;
