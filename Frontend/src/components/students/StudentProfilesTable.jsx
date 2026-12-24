import React, { useMemo, useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import Card from '../ui/Card.jsx';

const INITIAL_FILTERS = {
  id: '',
  institutionalId: '',
  department: '',
  name: '',
  hostelBlock: '',
  admissionYear: '',
  status: '',
};

const StudentProfilesTable = ({ students = [], loading, onViewStudent }) => {
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const filtered = useMemo(() => (
    students.filter((s) => {
      const statusText = s.suspended ? 'Suspended' : (s.active ? 'Active' : 'Inactive');
      return (!filters.id || String(s.id).includes(filters.id.trim()))
        && (!filters.institutionalId || (s.institutionalId || '').toLowerCase().includes(filters.institutionalId.trim().toLowerCase()))
        && (!filters.department || (s.department || '').toLowerCase().includes(filters.department.trim().toLowerCase()))
        && (!filters.name || (s.name || '').toLowerCase().includes(filters.name.trim().toLowerCase()))
        && (!filters.hostelBlock || (s.hostelBlock || 'Day Scholar').toLowerCase().includes(filters.hostelBlock.trim().toLowerCase()))
        && (!filters.admissionYear || String(s.admissionYear || '').includes(filters.admissionYear.trim()))
        && (!filters.status || statusText.toLowerCase().includes(filters.status.trim().toLowerCase()));
    })
  ), [students, filters]);

  const setCol = (key) => (e) => setFilters((prev) => ({ ...prev, [key]: e.target.value }));
  const filterClass =
    'w-full rounded-lg border border-white/15 bg-black/20 px-2.5 py-1.5 text-[11px] font-medium text-white outline-none focus:border-red-500';

  return (
    <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="text-sm font-black uppercase tracking-widest text-white">Student Profiles</h2>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            Showing {filtered.length === 0 ? 0 : 1}–{filtered.length} of {students.length} student record(s)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFilters(INITIAL_FILTERS)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300"
        >
          <RotateCcw size={13} aria-hidden="true" /> Clear Filters
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.04] text-[10px] font-black uppercase tracking-widest text-slate-300">
              <th className="px-3.5 py-3 w-12">#</th>
              <th className="px-3.5 py-3 w-20">Profile ID</th>
              <th className="px-3.5 py-3">University ID</th>
              <th className="px-3.5 py-3">Department</th>
              <th className="px-3.5 py-3">Student Name</th>
              <th className="px-3.5 py-3">Hostel Block</th>
              <th className="px-3.5 py-3 w-28">Batch Year</th>
              <th className="px-3.5 py-3 w-28">Status</th>
              <th className="px-3.5 py-3 w-20 text-center">View</th>
            </tr>
            <tr className="border-b border-white/10 bg-white/[0.02]">
              <th className="px-2 py-2" />
              <th className="px-2 py-2">
                <input value={filters.id} onChange={setCol('id')} placeholder="ID..." className={filterClass} aria-label="Filter by Profile ID" />
              </th>
              <th className="px-2 py-2">
                <input value={filters.institutionalId} onChange={setCol('institutionalId')} placeholder="University ID..." className={filterClass} aria-label="Filter by University ID" />
              </th>
              <th className="px-2 py-2">
                <input value={filters.department} onChange={setCol('department')} placeholder="Department..." className={filterClass} aria-label="Filter by Department" />
              </th>
              <th className="px-2 py-2">
                <input value={filters.name} onChange={setCol('name')} placeholder="Name..." className={filterClass} aria-label="Filter by Student Name" />
              </th>
              <th className="px-2 py-2">
                <input value={filters.hostelBlock} onChange={setCol('hostelBlock')} placeholder="Hostel..." className={filterClass} aria-label="Filter by Hostel Block" />
              </th>
              <th className="px-2 py-2">
                <input value={filters.admissionYear} onChange={setCol('admissionYear')} placeholder="Year..." className={filterClass} aria-label="Filter by Batch Year" />
              </th>
              <th className="px-2 py-2">
                <input value={filters.status} onChange={setCol('status')} placeholder="Status..." className={filterClass} aria-label="Filter by Status" />
              </th>
              <th className="px-2 py-2" />
            </tr>
          </thead>

          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-5 py-10 text-center text-slate-400">Loading student directory...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-5 py-10 text-center text-slate-400">No students match the column filters.</td>
              </tr>
            ) : (
              filtered.map((s, idx) => (
                <tr key={s.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="px-3.5 py-3 text-slate-400 tabular-nums">{idx + 1}</td>
                  <td className="px-3.5 py-3 font-mono text-slate-300 tabular-nums">{s.id}</td>
                  <td className="px-3.5 py-3 font-mono font-bold text-red-400">{s.institutionalId}</td>
                  <td className="px-3.5 py-3 text-slate-300">{s.department || '—'}</td>
                  <td className="px-3.5 py-3">
                    <p className="font-bold text-white">{s.name}</p>
                    <p className="text-[11px] text-slate-400">{s.email || '—'}</p>
                  </td>
                  <td className="px-3.5 py-3 text-slate-300">
                    {s.hostelBlock ? `${s.hostelBlock}${s.roomNumber ? ` · ${s.roomNumber}` : ''}` : 'Day Scholar'}
                  </td>
                  <td className="px-3.5 py-3 text-slate-300 tabular-nums">{s.admissionYear || '—'}</td>
                  <td className="px-3.5 py-3">
                    {s.suspended ? (
                      <span className="rounded-full border border-red-500/30 bg-red-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-red-300">
                        Suspended
                      </span>
                    ) : (
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                        s.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/15 text-slate-400'
                      }`}>
                        {s.active ? 'Active' : 'Inactive'}
                      </span>
                    )}
                  </td>
                  <td className="px-3.5 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => onViewStudent(s.id)}
                      title={`View ${s.name}'s profile`}
                      aria-label={`View profile for ${s.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors"
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default StudentProfilesTable;
