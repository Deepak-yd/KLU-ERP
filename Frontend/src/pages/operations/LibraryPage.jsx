import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Book, Search, Plus, Lock, CreditCard } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';

const LIBRARY_TABS = ['Titles List', 'My Book Borrowings', 'My Dues History'];

const LibraryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || searchParams.get('library') || 'Titles List';
  const activeView = LIBRARY_TABS.find((t) => t.toLowerCase() === rawTab.toLowerCase()) || 'Titles List';
  const { can,role } = useRbac();
  const isLibrarian = can({ module: 'LIBRARY', action: 'CREATE' });

  const [books, setBooks] = useState([]);
  const [circulation, setCirculation] = useState(null);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ isbn: '', title: '', author: '', availableCopies: 3 });

  const load = async () => {
    const [data, circ] = await Promise.all([
      apiFetch('/api/services/library/books').catch(() => []),
      apiFetch('/api/services/library/my-circulation').catch(() => null),
    ]);
    setBooks(Array.isArray(data) ? data : []);
    setCirculation(circ);
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const addBook = async (e) => {
    e.preventDefault();
    await apiFetch('/api/services/library/books', {
      method: 'POST',
      body: JSON.stringify({ ...form, availableCopies: Number(form.availableCopies) }),
    });
    setForm({ isbn: '', title: '', author: '', availableCopies: 3 });
    await load();
  };

  const sourceList =
    activeView === 'My Book Borrowings'
      ? (circulation?.borrowedBooks || [])
      : activeView === 'My Dues History'
        ? (circulation?.borrowedBooks?.length ? circulation.borrowedBooks : books).filter((b) => Number(b.fineAmount || 0) > 0)
        : books;

  const filtered = sourceList.filter((b) =>
    `${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Central Library OPAC</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
          <p className="text-sm text-slate-400">Catalog search, book borrowings, live fines &amp; No-Due status.</p>
        </div>
        <div className="flex items-center gap-3">
          {!isLibrarian && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
              <Lock size={13} /> View Only
            </span>
          )}
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
            <Search className="w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search ISBN, title or author..." value={query} onChange={(e) => setQuery(e.target.value)} className="bg-transparent text-white outline-none w-52" />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {LIBRARY_TABS.filter(tab=>role!=='ADMIN'||tab==='Titles List').map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSearchParams({ tab })}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeView === tab
                  ? 'bg-red-600 text-white'
                  : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-300">
            Borrowed: <strong className="text-white">{circulation?.borrowedCount ?? 0}</strong>
          </span>
          <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-300">
            Fine Due: <strong className={Number(circulation?.totalFineDue || 0) > 0 ? 'text-amber-400' : 'text-emerald-400'}>INR {Number(circulation?.totalFineDue || 0)}</strong>
          </span>
          <Link
            to="/portal/klerp/nodue?tab=Apply+for+No+Dues"
            className={`rounded-lg border px-3 py-1.5 font-bold ${
              circulation?.libraryNoDueCleared
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
          >
            Library No-Due: {circulation?.libraryNoDueCleared ? 'CLEARED' : (circulation?.noDueStatus || 'PENDING')}
          </Link>
          {Number(circulation?.totalFineDue || 0) > 0 && (
            <Link
              to={`/portal/finance/fees?tab=quickpay&head=DUES&amount=${encodeURIComponent(circulation.totalFineDue)}`}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 font-bold text-white"
            >
              <CreditCard className="w-3.5 h-3.5" /> Pay Dues via Razorpay
            </Link>
          )}
        </div>
      </div>

      {isLibrarian && activeView === 'Titles List' && (
        <form onSubmit={addBook} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input type="text" required placeholder="ISBN" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <input type="text" required placeholder="Book Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="sm:col-span-2 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <input type="text" required placeholder="Author" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-2 text-xs font-semibold text-white">
            <Plus className="w-3.5 h-3.5" /> Add Title
          </button>
        </form>
      )}

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 overflow-x-auto">
        <div className="flex items-center gap-2 text-sm font-bold text-white mb-4">
          <Book className="w-4 h-4 text-red-500" />
          <span>{activeView} ({filtered.length})</span>
        </div>
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="py-2 pr-4">ISBN</th>
              <th className="py-2 pr-4">Title</th>
              <th className="py-2 pr-4">Author</th>
              <th className="py-2 pr-4">{activeView === 'Titles List' ? 'Available Copies' : 'Issued To'}</th>
              <th className="py-2">Fine Due</th><th className="py-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="py-6 text-center text-slate-500">No records matching {activeView}.</td></tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="border-b border-white/5">
                  <td className="py-3 pr-4 font-mono text-slate-400">{b.isbn}</td>
                  <td className="py-3 pr-4 font-bold text-white">{b.title}</td>
                  <td className="py-3 pr-4">{b.author}</td>
                  <td className="py-3 pr-4 text-emerald-400 font-bold">
                    {activeView === 'Titles List' ? b.availableCopies : (b.issuedToUsername || '—')}
                  </td>
                  <td className="py-3">
                    {Number(b.fineAmount || 0) > 0 ? (
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-amber-400">INR {b.fineAmount}</span>
                        <Link
                          to={`/portal/finance/fees?tab=quickpay&head=DUES&amount=${encodeURIComponent(b.fineAmount)}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          <CreditCard className="w-3 h-3" /> Pay Fine (Razorpay)
                        </Link>
                      </div>
                    ) : (
                      <span>0</span>
                    )}
                  </td>
                  <td className="py-3"><RecordDetails title={b.title} fields={[{label:'ISBN',value:b.isbn},{label:'Title',value:b.title},{label:'Author',value:b.author},{label:activeView==='Titles List'?'Available copies':'Issued to',value:activeView==='Titles List'?b.availableCopies:b.issuedToUsername},{label:'Fine due',value:`INR ${Number(b.fineAmount || 0).toFixed(2)}`}]}/></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LibraryPage;
