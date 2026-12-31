import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Book, Building2, Wrench, ShoppingCart, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { Can, useRbac } from '../../context/RbacContext';

const HOSTEL_TABS = [
  'Request Hostel Enrollment',
  'Room Registration',
  'Power Meter Details',
  'Apply Out Pass',
  'My Hostel Room Info',
];

const LIBRARY_TABS = ['My Book Borrowings', 'My Dues History', 'Titles List'];

const CampusServicesHub = () => {
  const [searchParams] = useSearchParams();
  const { rbac } = useRbac();
  const [books, setBooks] = useState([]);
  const [passes, setPasses] = useState([]);
  const [indents, setIndents] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [hostelTab, setHostelTab] = useState(HOSTEL_TABS[3]);
  const [libraryTab, setLibraryTab] = useState(LIBRARY_TABS[0]);
  const [indentForm, setIndentForm] = useState({ itemName: '', quantity: '1', estimatedCost: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const hostel = searchParams.get('hostel');
    const library = searchParams.get('library');
    if (hostel && HOSTEL_TABS.includes(hostel)) setHostelTab(hostel);
    if (library && LIBRARY_TABS.includes(library)) setLibraryTab(library);
  }, [searchParams]);

  const load = async () => {
    Promise.all([
      apiFetch('/api/services/library/books').catch(() => []),
      apiFetch('/api/services/hostel/gate-passes').catch(() => []),
      apiFetch('/api/services/procurement/indents').catch(() => []),
      apiFetch('/api/services/maintenance/tickets').catch(() => []),
    ]).then(([b, p, i, t]) => {
      setBooks(Array.isArray(b) ? b : []);
      setPasses(Array.isArray(p) ? p : []);
      setIndents(Array.isArray(i) ? i : []);
      setTickets(Array.isArray(t) ? t : []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (path, msg) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(path, { method: 'POST' });
      setMessage(msg);
      await load();
    } catch (err) {
      setError(err.message || 'Operation blocked.');
    }
  };

  const handleCreateIndent = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/services/procurement/indents', {
        method: 'POST',
        body: JSON.stringify({
          itemName: indentForm.itemName,
          quantity: Number(indentForm.quantity),
          estimatedCost: Number(indentForm.estimatedCost),
        }),
      });
      setMessage('Procurement indent raised (W10).');
      setIndentForm({ itemName: '', quantity: '1', estimatedCost: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Indent creation blocked.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">
          Campus <span className="text-red-500">Services.</span>
        </h1>
        <p className="text-sm text-slate-400">
          Hostel Management, Library OPAC, Store &amp; Procurement (W10), and Estate Infrastructure Tickets (W13).
        </p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Building2 className="w-4 h-4 text-red-500" />
            <span>Hostel Management · {hostelTab} ({passes.length})</span>
          </div>
          {passes.map((p) => (
            <div key={p.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
              <span className="text-white">{p.studentUsername} · {p.hostelBlock}-{p.roomNo}</span>
              <span className="text-amber-400">{p.status}</span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Book className="w-4 h-4 text-red-500" />
            <span>Library · {libraryTab} ({books.length})</span>
          </div>
          {books.map((b) => (
            <div key={b.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
              <span className="text-white">{b.title}</span>
              <span className="text-slate-400">Copies: {b.availableCopies}</span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <ShoppingCart className="w-4 h-4 text-red-500" />
            <span>Procurement Indents W10 ({indents.length})</span>
          </div>
          <Can module="PROCUREMENT_ASSETS" action="CREATE">
            <form onSubmit={handleCreateIndent} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" required placeholder="Item" value={indentForm.itemName} onChange={(e) => setIndentForm({ ...indentForm, itemName: e.target.value })} className="sm:col-span-2 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
              <input type="number" required min="1" step="1" aria-label="Quantity" placeholder="Quantity" value={indentForm.quantity} onChange={e => setIndentForm({ ...indentForm, quantity: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
              <input type="number" required min="1" step="0.01" placeholder="Cost" value={indentForm.estimatedCost} onChange={(e) => setIndentForm({ ...indentForm, estimatedCost: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
              <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-2 py-1.5 text-xs font-semibold text-white">Indent</button>
            </form>
          </Can>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {indents.map((ind) => {
              const sameCreator = ind.requestedBy && rbac?.username && ind.requestedBy.toLowerCase() === rbac.username.toLowerCase();
              return (
                <div key={ind.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-white">{ind.itemName} × {ind.quantity} · <span className="text-emerald-400">{ind.status}</span></span>
                  <div className="flex gap-1.5">
                    {ind.status === 'INDENTED' && rbac?.role === 'ADMIN' && (
                      <Can module="PROCUREMENT_ASSETS" action="APPROVE" sodBlockedReason={sameCreator ? 'SoD: Requester cannot issue PO.' : ''}>
                        <button type="button" onClick={() => act(`/api/services/procurement/indents/${ind.id}/issue-po`, `Issued PO for indent #${ind.id}`)} className="rounded bg-blue-600 hover:bg-blue-700 px-2 py-0.5 text-white font-semibold">Issue PO</button>
                      </Can>
                    )}
                    {ind.status === 'PO_ISSUED' && rbac?.role === 'ADMIN' && (
                      <button type="button" onClick={() => act(`/api/services/procurement/indents/${ind.id}/grn`, `Accepted GRN for indent #${ind.id}`)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 text-white font-semibold">Accept GRN</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Wrench className="w-4 h-4 text-red-500" />
            <span>Infrastructure &amp; Maintenance ({tickets.length})</span>
          </div>
          {tickets.map((t) => (
            <div key={t.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
              <span className="text-white">{t.location} · {t.issue}</span>
              <span className="text-amber-400">{t.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CampusServicesHub;
