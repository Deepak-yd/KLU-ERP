import RecordDetails from '../ui/RecordDetails.jsx';
import React, { useMemo, useState } from 'react';
import { Search, Download, ArrowUpDown } from 'lucide-react';

export const SmartDataGrid = ({
  title,
  columns = [],
  rows = [],
  loading = false,
  searchPlaceholder = 'Search records...',
  filterOptions = [],
  filterField = 'status',
  exportFilename = 'export.csv',
  canExport = true,
  emptyMessage = 'No records found.',
  getDetails = null,
}) => {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filtered = useMemo(() => {
    let list = Array.isArray(rows) ? rows : [];
    if (activeFilter !== 'ALL' && filterField) {
      list = list.filter((r) => String(r[filterField] || '').toUpperCase() === activeFilter);
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
    }
    if (sortKey) {
      list = [...list].sort((a, b) => {
        const av = a[sortKey] ?? '';
        const bv = b[sortKey] ?? '';
        return sortAsc
          ? String(av).localeCompare(String(bv), undefined, { numeric: true })
          : String(bv).localeCompare(String(av), undefined, { numeric: true });
      });
    }
    return list;
  }, [rows, activeFilter, filterField, query, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const exportCsv = () => {
    const exportCols = columns.filter((c) => c.key && c.key !== '_actions');
    const header = exportCols.map((c) => `"${c.label}"`).join(',');
    const body = filtered
      .map((row) => exportCols.map((c) => `"${String(row[c.key] ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportFilename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="liquid-glass-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-bold text-white">{title} ({filtered.length})</div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder={searchPlaceholder}
              className="bg-transparent text-white outline-none w-44"
            />
          </div>
          {canExport && filtered.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {filterOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...filterOptions].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => { setActiveFilter(opt); setPage(1); }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                activeFilter === opt
                  ? 'liquid-crimson-pill text-white'
                  : 'border border-white/10 bg-black/30 text-slate-400 hover:text-white'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="py-2.5 pr-4 whitespace-nowrap">
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (sortKey === col.key) setSortAsc(!sortAsc);
                        else { setSortKey(col.key); setSortAsc(true); }
                      }}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      {col.label} <ArrowUpDown className="w-3 h-3" />
                    </button>
                  ) : col.label}
                </th>
              ))}
              {getDetails && <th className="py-2.5 pr-4 whitespace-nowrap">Details</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length+(getDetails?1:0)} className="py-6">
                  <div className="flex gap-3"><span className="liquid-shimmer" /><span className="liquid-shimmer" /></div>
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length+(getDetails?1:0)} className="py-6 text-center text-slate-500">{emptyMessage}</td>
              </tr>
            ) : (
              paged.map((row, idx) => (
                <tr key={row.id ?? idx} className="border-b border-white/5 hover:bg-white/[0.02]">
                  {columns.map((col) => (
                    <td key={col.key} className="py-3 pr-4 tabular-nums">
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                  {getDetails && <td className="py-3 pr-4"><RecordDetails {...getDetails(row)} /></td>}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-white/10 px-2.5 py-1 disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-white/10 px-2.5 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
