import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, CheckCircle2, CreditCard, DoorOpen, Home, Zap } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import GatePassRequestForm from '../../components/hostel/GatePassRequestForm.jsx';
import GatePassList from '../../components/hostel/GatePassList.jsx';

const HOSTEL_TABS = [
  'Request Hostel Enrollment',
  'Room Registration',
  'Power Meter Details',
  'Apply Out Pass',
  'My Hostel Room Info',
];

const HostelRequestPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { can, role } = useRbac();
  const canCreate = can({ module: 'HOSTEL', action: 'CREATE' });
  const canHandle = can({ module: 'HOSTEL', action: 'APPROVE' }) || role === 'ADMIN' || role === 'WARDEN';

  const rawTab = searchParams.get('tab') || searchParams.get('hostel') || 'Apply Out Pass';
  const activeTab = HOSTEL_TABS.find((t) => t.toLowerCase() === rawTab.toLowerCase()) || 'Apply Out Pass';

  const [passes, setPasses] = useState([]);
  const [roomInfo, setRoomInfo] = useState(null);
  const [enrollEntries, setEnrollEntries] = useState([]);
  const [roomEntries, setRoomEntries] = useState([]);
  const [enrollForm, setEnrollForm] = useState({
    preference: '2-Sharing AC Block',
    academicTerm: '2026-2027 · Odd Sem',
    notes: '',
  });
  const [roomForm, setRoomForm] = useState({
    block: 'Block A',
    roomPreference: '',
    bedType: 'Upper / Window Desk',
    notes: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [passesData, roomData, enrollData, regData] = await Promise.all([
        apiFetch('/api/services/hostel/gate-passes').catch(() => []),
        apiFetch('/api/services/hostel/my-room-info').catch(() => null),
        apiFetch('/api/klerp/entries/HOSTEL_ENROLLMENT').catch(() => []),
        apiFetch('/api/klerp/entries/HOSTEL_ROOM_REG').catch(() => []),
      ]);
      setPasses(Array.isArray(passesData) ? passesData : []);
      setRoomInfo(roomData);
      setEnrollEntries(Array.isArray(enrollData) ? enrollData : []);
      setRoomEntries(Array.isArray(regData) ? regData : []);
    } catch (err) {
      setError(err.message || 'Unable to load hostel information.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitHostelEntry = async (moduleKey, payload, successText, resetFn) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(`/api/klerp/entries/${moduleKey}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage(successText);
      resetFn();
      await load();
    } catch (err) {
      setError(err.message || 'Unable to submit hostel request.');
    }
  };

  const handleEntryDecision = async (id, status) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(`/api/klerp/entries/${id}/handle`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          handlerNotes: status === 'APPROVED' ? 'Allotted by Warden Office (W12)' : 'Declined by Warden Office',
        }),
      });
      setMessage(`Hostel request #${id} marked ${status}.`);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to update hostel request.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hostel Management · W12"
        title="Hostel Services &"
        accent={`${activeTab}.`}
        subtitle="Hostel enrollment, room registration, live RFID power meter, out-pass workflows & room allotment details."
        viewOnly={!canCreate}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/portal/klerp/nodue"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] px-3.5 py-2 text-xs font-bold text-slate-200"
            >
              No-Due Status
            </Link>
            <Link
              to="/portal/finance/fees?tab=quickpay&head=HOSTEL"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
            >
              <CreditCard size={14} aria-hidden="true" /> Pay Hostel Fee (Razorpay)
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {HOSTEL_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setSearchParams({ tab })}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              activeTab === tab
                ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
                : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      {activeTab === 'Apply Out Pass' && (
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
      )}

      {activeTab === 'Request Hostel Enrollment' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {canCreate && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitHostelEntry(
                  'HOSTEL_ENROLLMENT',
                  {
                    title: enrollForm.preference,
                    metaValue: enrollForm.academicTerm,
                    details: enrollForm.notes || 'New hostel enrollment application',
                  },
                  'Hostel enrollment request submitted to Hostel / Warden Office.',
                  () => setEnrollForm((p) => ({ ...p, notes: '' }))
                );
              }}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 h-fit"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Building2 className="w-4 h-4 text-red-500" />
                <span>Request Hostel Enrollment</span>
              </div>
              <select
                value={enrollForm.preference}
                onChange={(e) => setEnrollForm({ ...enrollForm, preference: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="AC Single">AC Single Room</option>
                <option value="2-Sharing AC Block">2-Sharing AC Block</option>
                <option value="2-Sharing Non-AC">2-Sharing Non-AC Block</option>
                <option value="3-Sharing AC Block">3-Sharing AC Block</option>
                <option value="4-Sharing Standard">4-Sharing Standard</option>
              </select>
              <input
                type="text"
                required
                placeholder="Academic Year / Term"
                value={enrollForm.academicTerm}
                onChange={(e) => setEnrollForm({ ...enrollForm, academicTerm: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={3}
                placeholder="Guardian contact / dietary or medical preference notes"
                value={enrollForm.notes}
                onChange={(e) => setEnrollForm({ ...enrollForm, notes: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
                Submit Enrollment Request
              </button>
            </form>
          )}
          <div className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 ${!canCreate ? 'lg:col-span-2' : ''}`}>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Home className="w-4 h-4 text-red-500" />
              <span>Enrollment Applications ({enrollEntries.length})</span>
            </div>
            {enrollEntries.length === 0 ? (
              <p className="text-xs text-slate-500">No hostel enrollment requests submitted yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {enrollEntries.map((item) => (
                  <div key={item.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-white">{item.title} · {item.ownerUsername}</span>
                      <span className={`font-semibold ${item.status === 'APPROVED' ? 'text-emerald-400' : item.status === 'REJECTED' ? 'text-red-400' : 'text-amber-400'}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="text-slate-400">{item.metaValue} — {item.details}</p>
                    {item.handlerNotes && <p className="text-emerald-300">Note: {item.handlerNotes}</p>}
                    {canHandle && item.status === 'SUBMITTED' && (
                      <div className="flex gap-2 pt-1">
                        <button type="button" onClick={() => handleEntryDecision(item.id, 'APPROVED')} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">
                          Approve
                        </button>
                        <button type="button" onClick={() => handleEntryDecision(item.id, 'REJECTED')} className="rounded bg-red-600 hover:bg-red-700 px-2.5 py-1 text-white font-semibold">
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'Room Registration' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {canCreate && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitHostelEntry(
                  'HOSTEL_ROOM_REG',
                  {
                    title: `${roomForm.block} · Room ${roomForm.roomPreference}`,
                    metaValue: roomForm.bedType,
                    details: roomForm.notes || 'Bed & room selection request',
                  },
                  'Room registration preference submitted for Warden confirmation.',
                  () => setRoomForm((p) => ({ ...p, roomPreference: '', notes: '' }))
                );
              }}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 h-fit"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <DoorOpen className="w-4 h-4 text-red-500" />
                <span>Room &amp; Bed Registration</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={roomForm.block}
                  onChange={(e) => setRoomForm({ ...roomForm, block: e.target.value })}
                  className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
                >
                  <option value="Block A">Himalaya Block A</option>
                  <option value="Block B">Nilgiri Block B</option>
                  <option value="Block C">Vindhya Block C</option>
                  <option value="Kaveri Girls Block">Kaveri Block</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Preferred Room No (e.g. 304)"
                  value={roomForm.roomPreference}
                  onChange={(e) => setRoomForm({ ...roomForm, roomPreference: e.target.value })}
                  className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Bed / Desk Preference"
                value={roomForm.bedType}
                onChange={(e) => setRoomForm({ ...roomForm, bedType: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={2}
                placeholder="Preferred roommate University ID(s) or remarks"
                value={roomForm.notes}
                onChange={(e) => setRoomForm({ ...roomForm, notes: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
                Register Room Preference
              </button>
            </form>
          )}
          <div className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 ${!canCreate ? 'lg:col-span-2' : ''}`}>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <DoorOpen className="w-4 h-4 text-red-500" />
              <span>Room Registrations ({roomEntries.length})</span>
            </div>
            {roomEntries.length === 0 ? (
              <p className="text-xs text-slate-500">No room registration requests found.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {roomEntries.map((item) => (
                  <div key={item.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-white">{item.title} · {item.ownerUsername}</span>
                      <span className={`font-semibold ${item.status === 'APPROVED' ? 'text-emerald-400' : item.status === 'REJECTED' ? 'text-red-400' : 'text-amber-400'}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="text-slate-400">{item.metaValue} — {item.details}</p>
                    {canHandle && item.status === 'SUBMITTED' && (
                      <div className="flex gap-2 pt-1">
                        <button type="button" onClick={() => handleEntryDecision(item.id, 'APPROVED')} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">
                          Allot Room
                        </button>
                        <button type="button" onClick={() => handleEntryDecision(item.id, 'REJECTED')} className="rounded bg-red-600 hover:bg-red-700 px-2.5 py-1 text-white font-semibold">
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'Power Meter Details' && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">RFID Smart Power Meter Telemetry</h2>
                <p className="text-xs text-slate-400">Live room electricity meter sync connected to Hostel &amp; Accounts billing.</p>
              </div>
            </div>
            <Link
              to="/portal/finance/fees?tab=quickpay&head=HOSTEL"
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-bold text-white"
            >
              <CreditCard size={14} /> Recharge Power Meter / Hostel Dues
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">RFID Meter ID</div>
              <div className="mt-1 text-base font-black font-mono text-white">{roomInfo?.rfidMeterId || 'Unassigned'}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Cumulative Usage</div>
              <div className="mt-1 text-base font-black text-amber-400">{roomInfo?.currentUnitsKwh ?? 0} kWh</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Allocated Block / Room</div>
              <div className="mt-1 text-base font-bold text-white">{roomInfo?.hostelBlock || 'Day Scholar'} · {roomInfo?.roomNumber || '—'}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Last Sync Timestamp</div>
              <div className="mt-1 text-xs font-mono text-emerald-400">{roomInfo?.lastMeterSyncAt || 'Active'}</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'My Hostel Room Info' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Resident / University ID</div>
              <div className="mt-1 text-sm font-bold text-white">{roomInfo?.name || 'Student'} ({roomInfo?.username || '—'})</div>
              <div className="text-xs text-emerald-400 mt-1">{roomInfo?.allocationStatus || 'PENDING'}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Hostel Block &amp; Room</div>
              <div className="mt-1 text-sm font-bold text-white">{roomInfo?.hostelBlock || 'Not Assigned'}</div>
              <div className="text-xs text-slate-400 mt-1">Room: {roomInfo?.roomNumber || '—'}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">RFID Power Meter</div>
              <div className="mt-1 text-sm font-bold font-mono text-white">{roomInfo?.rfidMeterId || '—'}</div>
              <div className="text-xs text-amber-400 mt-1">{roomInfo?.currentUnitsKwh ?? 0} kWh</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Gate Pass History</div>
              <div className="mt-1 text-sm font-bold text-white">{roomInfo?.totalPassesRequested ?? passes.length} Total</div>
              <div className="text-xs text-slate-400 mt-1">
                Approved: {roomInfo?.approvedPassesCount ?? 0} · Pending: {roomInfo?.pendingOutPassesCount ?? 0}
              </div>
            </div>
          </div>
          <GatePassList passes={roomInfo?.recentGatePasses || passes} fullWidth />
        </div>
      )}
    </div>
  );
};

export default HostelRequestPage;
