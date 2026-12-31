import React, { useMemo, useState } from 'react';
import { ChevronDown, RotateCcw, Search, X } from 'lucide-react';
import { ACADEMIC_YEARS, SEMESTER_TERMS } from '../../utils/academicTerm.js';

const YEAR_OPTIONS = ['All Years', ...ACADEMIC_YEARS];
const SEMESTERS = ['All Semesters', ...SEMESTER_TERMS];

const StudentSearchBar = ({
  students = [],
  selectedStudentId,
  onSelectStudent,
  onSearch,
  onReset,
  submitLabel = 'Search',
  showYearSemester = false,
  academicYear,
  onChangeAcademicYear,
  semester,
  onChangeSemester,
  placeholder = 'Type University ID / Name to Search...',
  extraAction = null,
}) => {
  const [inputText, setInputText] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s.id) === String(selectedStudentId)) || null,
    [students, selectedStudentId]
  );

  const displayValue = dropdownOpen
    ? inputText
    : (selectedStudent ? `${selectedStudent.institutionalId} — ${selectedStudent.name}` : inputText);

  const matches = useMemo(() => {
    const q = inputText.trim().toLowerCase();
    return students
      .filter((s) => !q || [s.institutionalId, s.username, s.name, s.department]
        .some((v) => v && v.toLowerCase().includes(q)))
      .slice(0, 12);
  }, [students, inputText]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setDropdownOpen(false);
    if (!selectedStudentId && matches.length > 0 && inputText.trim()) {
      onSelectStudent(matches[0].id);
      onSearch?.(matches[0].id);
      return;
    }
    onSearch?.(selectedStudentId);
  };

  const handleReset = () => {
    setInputText('');
    setDropdownOpen(false);
    onReset?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex flex-col lg:flex-row lg:items-end gap-4"
    >
      <div className="relative flex-1 min-w-[240px]">
        <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
          University ID
        </label>
        <div className="relative">
          <input
            type="text"
            value={displayValue}
            onFocus={() => {
              setDropdownOpen(true);
              setInputText('');
            }}
            onChange={(e) => {
              setInputText(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder={placeholder}
            aria-label="Search student by University ID or Name"
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 pr-16 text-sm font-semibold text-white outline-none focus:border-red-500 transition-colors"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {(selectedStudent || inputText) && (
              <button
                type="button"
                aria-label="Clear selected student"
                onClick={handleReset}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={14} />
              </button>
            )}
            <button
              type="button"
              aria-label="Toggle student suggestions"
              onClick={() => setDropdownOpen((o) => !o)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <ChevronDown size={15} />
            </button>
          </div>
        </div>

        {dropdownOpen && (
          <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-60 overflow-y-auto rounded-2xl border border-white/15 bg-[#101116]/95 backdrop-blur-xl p-1.5 shadow-2xl">
            {matches.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400">No matching students found.</p>
            ) : (
              matches.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelectStudent(s.id);
                    setInputText(`${s.institutionalId} — ${s.name}`);
                    setDropdownOpen(false);
                    onSearch?.(s.id);
                  }}
                  className={`w-full rounded-xl px-3 py-2 text-left text-xs transition-colors flex items-center justify-between gap-2 ${
                    String(s.id) === String(selectedStudentId)
                      ? 'bg-red-600 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span className="font-mono font-bold">{s.institutionalId}</span>
                  <span className="font-semibold break-words flex-1">{s.name}</span>
                  <span className="text-[10px] opacity-75">{s.department || '—'}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {showYearSemester && (
        <>
          <label className="block w-full lg:w-48">
            <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
              Academic Year
            </span>
            <select
              value={academicYear}
              onChange={(e) => onChangeAcademicYear?.(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-3 text-sm font-semibold text-white outline-none focus:border-red-500"
            >
              {YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="block w-full lg:w-44">
            <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
              Semester
            </span>
            <select
              value={semester}
              onChange={(e) => onChangeSemester?.(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-3 text-sm font-semibold text-white outline-none focus:border-red-500"
            >
              {SEMESTERS.map((sem) => <option key={sem} value={sem}>{sem}</option>)}
            </select>
          </label>
        </>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-colors"
        >
          <Search size={14} aria-hidden="true" />
          <span>{submitLabel}</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-200 transition-colors"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset</span>
        </button>
        {extraAction}
      </div>
    </form>
  );
};

export default StudentSearchBar;
