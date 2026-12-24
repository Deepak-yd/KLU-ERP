import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import GatePassRequestForm from '../../components/hostel/GatePassRequestForm.jsx';
import GatePassList from '../../components/hostel/GatePassList.jsx';

const HostelRequestPage = () => {
  const { can } = useRbac();
  const canCreate = can({ module: 'HOSTEL', action: 'CREATE' });
  const [passes, setPasses] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await apiFetch('/api/services/hostel/gate-passes').catch(() => []);
      setPasses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hostel Services"
        title="My Hostel &"
        accent="Out-Pass."
        subtitle="Request a hostel out-pass and track Warden approval status."
        viewOnly={!canCreate}
        actions={
          <Link
            to="/portal/finance/fees?head=HOSTEL%20FEE"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
          >
            <CreditCard size={14} aria-hidden="true" /> Pay Hostel Fee (Razorpay)
          </Link>
        }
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
              setError('');
              setMessage('Out-pass request submitted to Warden for approval.');
              await load();
            }}
            onError={setError}
          />
        )}
        <GatePassList passes={passes} fullWidth={!canCreate} />
      </div>
    </div>
  );
};

export default HostelRequestPage;
