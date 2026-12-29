import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAcademicYear,
  parseSemesterTerm,
  matchesYearAndSemester,
  buildTermLabel,
} from '../src/utils/academicTerm.js';

test('academicTerm helpers parse and match year and semester consistently', () => {
  assert.equal(parseAcademicYear('2026-27 ODD'), '2026-2027');
  assert.equal(parseAcademicYear('2027-28 EVEN'), '2027-2028');
  assert.equal(parseSemesterTerm('2026-27 ODD'), 'Odd Sem');
  assert.equal(parseSemesterTerm('2026-27 EVEN'), 'Even Sem');

  assert.equal(matchesYearAndSemester('2026-27 ODD', '2026-2027', 'Odd Sem'), true);
  assert.equal(matchesYearAndSemester('2026-27 ODD', '2026-2027', 'Even Sem'), false);
  assert.equal(matchesYearAndSemester('2026-27 EVEN', 'All Years', 'Even Sem'), true);
  assert.equal(matchesYearAndSemester('2026-27 EVEN', '2026-2027', 'All Semesters'), true);
  assert.equal(buildTermLabel('2026-2027', 'Odd Sem'), '2026-2027 · Odd Sem');
});
