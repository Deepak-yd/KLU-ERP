import React from 'react';
import { CheckCircle2, QrCode, Trash2, XCircle } from 'lucide-react';

const GatePassList = ({
  passes,
  canApprove = false,
  canDelete = false,
  onApprove,
  onReject,
  onDelete,
  fullWidth = false,
}) => (
  <div className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 ${fullWidth ? 'lg:col-span-2' : ''}`}>
    <div className="flex items-center gap-2 text-sm font-bold text-white">
      <QrCode className="w-4 h-4 text-red-500" />
      <span>Gate Passes ({passes.length})</span>
    </div>
    {passes.length === 0 ? (
      <p className="text-xs text-slate-500">No gate passes found.</p>
    ) : (
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {passes.map((p) => (
          <div key={p.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-2">
            <div className="flex justify-between gap-2">
              <span className="font-bold text-white">{p.studentUsername} · {p.hostelBlock} ({p.roomNo})</span>
              <span className={`font-semibold ${
                p.status === 'WARDEN_APPROVED' ? 'text-emerald-400'
                  : p.status === 'REJECTED' ? 'text-red-400'
                    : 'text-amber-400'
              }`}>{p.status}</span>
            </div>
            <p className="text-slate-400">{p.reason}</p>
            {p.qrCode && <div className="text-emerald-400 font-mono font-bold">QR Pass: {p.qrCode}</div>}
            {(canApprove || canDelete) && (
              <div className="flex flex-wrap items-center gap-2">
                {canApprove && p.status === 'REQUESTED' && (
                  <>
                    <button type="button" onClick={() => onApprove(p.id)} className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">
                      <CheckCircle2 size={12} /> Approve
                    </button>
                    <button type="button" onClick={() => onReject(p.id)} className="inline-flex items-center gap-1 rounded bg-red-600 hover:bg-red-700 px-2.5 py-1 text-white font-semibold">
                      <XCircle size={12} /> Reject
                    </button>
                  </>
                )}
                {canDelete && p.status === 'REQUESTED' && (
                  <button type="button" onClick={() => onDelete(p.id)} className="inline-flex items-center gap-1 rounded border border-red-500/20 px-2 py-1 text-red-400 hover:bg-red-500/10">
                    <Trash2 size={12} /> Delete
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);

export default GatePassList;
