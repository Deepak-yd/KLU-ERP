import React from 'react';
import { Calendar, Layers } from 'lucide-react';
import { ACADEMIC_YEARS, SEMESTER_TERMS } from '../../utils/academicTerm.js';

const AcademicTermFilter = ({
  academicYear,
  semesterTerm,
  yearOptions = ACADEMIC_YEARS,
  semesterOptions = SEMESTER_TERMS,
  includeAll = true,
  onChangeAcademicYear,
  onChangeSemesterTerm,
  extraControls = null,
  onSearch,
  onReset,
}) => {
  const resolvedYears = includeAll && !yearOptions.includes('All Years')
    ? ['All Years', ...yearOptions]
    : yearOptions;
  const resolvedTerms = includeAll && !semesterOptions.includes('All Semesters')
    ? ['All Semesters', ...semesterOptions]
    : semesterOptions;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex flex-wrap items-end gap-4">
      <label className="block min-w-[180px] flex-1 sm:flex-none sm:w-48">
        <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
          <Calendar size={12} className="text-red-500" aria-hidden="true" /> Academic Year
        </span>
        <select
          aria-label="Select Academic Year"
          value={academicYear}
          onChange={(e) => onChangeAcademicYear?.(e.target.value)}
          className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
        >
          {resolvedYears.map((y) => (
            <option key={y} value={y} className="bg-[#101015]">
              {y}
            </option>
          ))}
        </select>
      </label>

      <label className="block min-w-[180px] flex-1 sm:flex-none sm:w-48">
        <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
          <Layers size={12} className="text-red-500" aria-hidden="true" /> Semester
        </span>
        <select
          aria-label="Select Semester"
          value={semesterTerm}
          onChange={(e) => onChangeSemesterTerm?.(e.target.value)}
          className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
        >
          {resolvedTerms.map((term) => (
            <option key={term} value={term} className="bg-[#101015]">
              {term}
            </option>
          ))}
        </select>
      </label>

      {extraControls}
      {(onSearch || onReset) && <div className="flex flex-wrap gap-2">
        {onSearch && <button type="button" onClick={onSearch} className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-700">Search</button>}
        {onReset && <button type="button" onClick={onReset} className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10">Reset</button>}
      </div>}
    </div>
  );
};

export default AcademicTermFilter;
