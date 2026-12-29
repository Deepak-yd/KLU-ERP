export const ACADEMIC_YEARS = ['2026-2027', '2027-2028', '2025-2026', '2024-2025'];
export const SEMESTER_TERMS = ['Odd Sem', 'Even Sem', 'Summer Term'];

export const parseAcademicYear = (rawSemester) => {
  if (!rawSemester) return '';
  const upper = String(rawSemester).trim().toUpperCase();
  if (/^\d{4}-\d{4}/.test(upper)) return upper.slice(0, 9);
  if (/^\d{4}-\d{2}/.test(upper)) {
    const startYear = upper.slice(0, 4);
    const century = startYear.slice(0, 2);
    const endTwo = upper.slice(5, 7);
    return `${startYear}-${century}${endTwo}`;
  }
  return '';
};

export const parseSemesterTerm = (rawSemester) => {
  if (!rawSemester) return '';
  const upper = String(rawSemester).trim().toUpperCase();
  if (upper.includes('ODD')) return 'Odd Sem';
  if (upper.includes('EVEN')) return 'Even Sem';
  if (upper.includes('SUMMER')) return 'Summer Term';
  return String(rawSemester).trim();
};

export const matchesYearAndSemester = (rawSemester, academicYear, semesterTerm) => {
  const allYears = !academicYear || academicYear === 'All Years';
  const allTerms = !semesterTerm || semesterTerm === 'All Semesters';

  if (!allTerms && /^\d{4}-\d{2,4}\s+/.test(semesterTerm.trim())) {
    return (rawSemester || '').trim().toUpperCase() === semesterTerm.trim().toUpperCase();
  }
  if (allYears && allTerms) return true;
  if (!rawSemester) return false;

  if (!allYears && parseAcademicYear(rawSemester).toLowerCase() !== academicYear.trim().toLowerCase()) {
    return false;
  }
  if (!allTerms && parseSemesterTerm(rawSemester).toLowerCase() !== semesterTerm.trim().toLowerCase()) {
    return false;
  }
  return true;
};

export const buildTermLabel = (academicYear, semesterTerm) => {
  const y = academicYear || 'All Years';
  const s = semesterTerm || 'All Semesters';
  if (y === 'All Years' && s === 'All Semesters') return 'All Academic Years & Semesters';
  if (y === 'All Years') return `All Years · ${s}`;
  if (s === 'All Semesters') return `${y} · All Semesters`;
  return `${y} · ${s}`;
};
