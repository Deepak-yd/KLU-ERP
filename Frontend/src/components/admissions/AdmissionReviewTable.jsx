import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, FileText, ShieldCheck } from 'lucide-react';
import Card from '../ui/Card.jsx';

export default function AdmissionReviewTable({
  rows,
  loading,
  canEdit,
  canApprove,
  username,
  busy,
  onVerify,
  onApprove,
  onViewDocument,
}) {
  const [draft, setDraft] = useState({});
  const change = (id, key, value) =>
    setDraft((old) => ({ ...old, [id]: { ...old[id], [key]: value } }));

  return (
    <div className="space-y-4">
      {loading && <p role="status">Loading applications…</p>}
      {!loading && !rows.length && (
        <Card className="p-8 text-slate-400">No applications await review or approval.</Card>
      )}
      {rows.map((a) => {
        const d = draft[a.id] || {};
        const fresh = a.status === 'APPLIED';
        const allChecked =
          d.identityReviewed && d.academicsReviewed && d.eligibilityReviewed && d.note?.trim().length >= 8;
        return (
          <Card key={a.id} className="p-5 space-y-4 border-white/10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs text-red-400 font-bold">
                  APP-{a.id} · {a.department}
                </p>
                <h3 className="text-lg font-bold">{a.applicantName}</h3>
                <p className="text-xs text-slate-400">
                  {a.admissionType} · 10th: {a.tenthMarks} · 12th: {a.twelfthMarks} · Entrance:{' '}
                  {a.entranceScore ?? 'Not supplied'}
                </p>
                <p className="text-xs text-slate-400">
                  {a.email} · {a.phone}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                    a.paymentStatus === 'PAID'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {a.paymentStatus === 'PAID' ? 'Fee Paid' : 'Fee Unpaid'}
                </span>
                <span className="rounded-full px-3 py-1 text-[10px] font-bold bg-sky-500/10 text-sky-300">
                  {fresh ? 'Pending verification' : 'Verified · Awaiting approval'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1">
                Uploaded Docs:
              </span>
              {a.hasMarksheet ? (
                <button
                  type="button"
                  onClick={() => onViewDocument?.(a.id, 'marksheet')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-sky-300 hover:bg-sky-500/20 font-semibold"
                >
                  <FileText size={13} />
                  <span>Marksheet ({a.marksheetFileName || 'View'})</span>
                  <ExternalLink size={11} />
                </button>
              ) : (
                <span className="text-slate-500">Marksheet: Not uploaded</span>
              )}
              {a.hasAadhaar ? (
                <button
                  type="button"
                  onClick={() => onViewDocument?.(a.id, 'aadhaar')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-sky-300 hover:bg-sky-500/20 font-semibold"
                >
                  <FileText size={13} />
                  <span>Aadhaar ({a.aadhaarFileName || 'View'})</span>
                  <ExternalLink size={11} />
                </button>
              ) : (
                <span className="text-slate-500 ml-2">Aadhaar: Not uploaded</span>
              )}
            </div>

            {fresh ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['identityReviewed', 'Identity records reviewed (Aadhaar / ID)'],
                  ['academicsReviewed', 'Academic certificates reviewed (10th / 12th Marksheet)'],
                  ['eligibilityReviewed', 'Eligibility reviewed against applicable criteria'],
                ].map(([k, label]) => (
                  <label key={k} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!d[k]}
                      disabled={!canEdit}
                      onChange={(e) => change(a.id, k, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
                <label className="sm:col-span-2 text-sm">
                  Evidence / review note (minimum 8 characters; record the reference, not sensitive document contents)
                  <textarea
                    value={d.note || ''}
                    disabled={!canEdit}
                    onChange={(e) => change(a.id, 'note', e.target.value)}
                    className="block mt-2 rounded-xl bg-black/30 p-3 border border-white/10 w-full"
                    rows={2}
                  />
                </label>
                <button
                  type="button"
                  disabled={!canEdit || !allChecked || busy === a.id}
                  onClick={() => onVerify(a, d)}
                  className="rounded-xl px-4 py-2 bg-red-600 disabled:opacity-40 text-sm font-bold flex items-center gap-2 w-fit"
                >
                  <ShieldCheck size={16} /> Record verification
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Verified by <span className="font-bold text-white">{a.verifiedBy}</span>. A different authorized officer (Admin or another Admission officer) must approve.
                </p>
                {canApprove && username !== a.verifiedBy && (
                  <div className="flex flex-wrap gap-3 items-end">
                    <label className="text-sm">
                      Merit rank
                      <input
                        type="number"
                        min="1"
                        value={d.rank || ''}
                        onChange={(e) => change(a.id, 'rank', e.target.value)}
                        className="block mt-1 bg-black/30 border border-white/10 rounded-lg p-2"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy === a.id || !Number.isInteger(Number(d.rank)) || Number(d.rank) < 1}
                      onClick={() => onApprove(a, Number(d.rank))}
                      className="rounded-xl px-4 py-2 bg-emerald-600 disabled:opacity-40 text-sm font-bold flex items-center gap-2"
                    >
                      <CheckCircle2 size={16} /> Approve application
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
