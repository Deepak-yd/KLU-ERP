import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StudentInfoNav, { STUDENT_INFO_SECTIONS } from '../../components/students/StudentInfoNav.jsx';
import StudentSearchBar from '../../components/students/StudentSearchBar.jsx';
import StudentProfilesTable from '../../components/students/StudentProfilesTable.jsx';
import StudentProfileView from '../../components/students/StudentProfileView.jsx';
import StudentMarksView from '../../components/students/StudentMarksView.jsx';
import StudentAttendanceView, { downloadAttendanceCsv } from '../../components/students/StudentAttendanceView.jsx';
import StudentFeeView from '../../components/students/StudentFeeView.jsx';
import StudentHostelView from '../../components/students/StudentHostelView.jsx';
import StudentDisciplineView from '../../components/students/StudentDisciplineView.jsx';
import StudentTimetableView from '../../components/students/StudentTimetableView.jsx';
import StudentAwardsView from '../../components/students/StudentAwardsView.jsx';
import { apiFetch } from '../../utils/api.js';
import { studentInfoModules } from '../../utils/routeAccess.js';
import { useRbac } from '../../context/RbacContext.jsx';

const VALID_SECTIONS = new Set(STUDENT_INFO_SECTIONS.map((s) => s.id));
const YEAR_SEM_SECTIONS = new Set([
  'end-exam', 'internals', 'cgpa', 'attendance', 'attendance-download', 'fees', 'fee-verification', 'timetable',
]);
const GET_LABEL_SECTIONS = new Set(['cgpa', 'internals', 'hostel', 'profile', 'fees', 'fee-verification', 'discipline', 'awards']);

const StudentDirectory = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = useRbac();
  const sections = STUDENT_INFO_SECTIONS.filter(s=>can({module:studentInfoModules[s.id],action:'VIEW'}));
  const canEdit = can({ module: 'STUDENT_RECORDS', action: 'EDIT' });

  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [dossier, setDossier] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDossier, setLoadingDossier] = useState(false);
  const [error, setError] = useState('');
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semester, setSemester] = useState('All Semesters');

  const sectionParam = (searchParams.get('section') || '').toLowerCase();
  const activeSection = sections.some(s=>s.id===sectionParam) ? sectionParam : 'list';

  const selectSection = (nextSection) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', nextSection);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let active = true;
    apiFetch('/api/students')
      .then((data) => {
        if (!active) return;
        const rows = Array.isArray(data) ? data : [];
        setStudents(rows);
        if (rows.length > 0 && !selectedStudentId) {
          setSelectedStudentId(rows[0].id);
        }
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load student records.');
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => { active = false; };
  }, []);

  const loadDossier = useCallback(async (studentId) => {
    if (!studentId) return;
    setLoadingDossier(true);
    setError('');
    try {
      const data = await apiFetch(`/api/students/${studentId}/dossier`);
      setDossier(data);
    } catch (err) {
      setError(err.message || 'Unable to load student dossier.');
    } finally {
      setLoadingDossier(false);
    }
  }, []);

  useEffect(() => {
    if (selectedStudentId && activeSection !== 'list') {
      loadDossier(selectedStudentId);
    }
  }, [selectedStudentId, activeSection, loadDossier]);

  const handleViewStudentFromTable = async (studentId) => {
    setSelectedStudentId(studentId);
    selectSection('profile');
    await loadDossier(studentId);
  };

  const handleResetSearch = () => {
    setAcademicYear('All Years');
    setSemester('All Semesters');
    if (activeSection !== 'list') {
      setSelectedStudentId('');
      setDossier(null);
    }
  };

  const currentMeta = STUDENT_INFO_SECTIONS.find((s) => s.id === activeSection) || STUDENT_INFO_SECTIONS[0];

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Student Information"
        title={currentMeta.label}
        accent="Portal."
        subtitle="Search by University ID / Name or filter column records across profiles, marks, attendance, fees, hostel, discipline, and timetable."
        viewOnly={!canEdit}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3">
          <StudentInfoNav sections={sections} activeSection={activeSection} onSelectSection={selectSection} />
        </div>

        <div className="lg:col-span-9 space-y-5 min-w-0">
          {activeSection !== 'list' && (
            <StudentSearchBar
              students={students}
              selectedStudentId={selectedStudentId}
              onSelectStudent={(id) => {
                setSelectedStudentId(id);
                loadDossier(id);
              }}
              onSearch={(id) => loadDossier(id || selectedStudentId)}
              onReset={handleResetSearch}
              submitLabel={GET_LABEL_SECTIONS.has(activeSection) ? 'Get' : 'Search'}
              showYearSemester={YEAR_SEM_SECTIONS.has(activeSection)}
              academicYear={academicYear}
              onChangeAcademicYear={setAcademicYear}
              semester={semester}
              onChangeSemester={setSemester}
              extraAction={
                activeSection === 'attendance-download' && dossier ? (
                  <button
                    type="button"
                    onClick={() => downloadAttendanceCsv(dossier)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white"
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>
                ) : null
              }
            />
          )}

          {loadingDossier && activeSection !== 'list' ? (
            <div className="h-56 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
          ) : (
            <>
              {activeSection === 'list' && (
                <StudentProfilesTable
                  students={students}
                  loading={loadingList}
                  onViewStudent={handleViewStudentFromTable}
                />
              )}
              {activeSection === 'profile' && <StudentProfileView dossier={dossier} />}
              {activeSection === 'end-exam' && (
                <StudentMarksView dossier={dossier} mode="end-exam" academicYear={academicYear} semester={semester} />
              )}
              {activeSection === 'internals' && (
                <StudentMarksView dossier={dossier} mode="internals" />
              )}
              {activeSection === 'cgpa' && (
                <StudentMarksView dossier={dossier} mode="cgpa" academicYear={academicYear} semester={semester} />
              )}
              {(activeSection === 'attendance' || activeSection === 'attendance-download') && (
                <StudentAttendanceView
                  dossier={dossier}
                  allowDownload={activeSection === 'attendance-download'}
                  academicYear={academicYear}
                  semester={semester}
                />
              )}
              {(activeSection === 'fees' || activeSection === 'fee-verification') && (
                <StudentFeeView dossier={dossier} verificationMode={activeSection === 'fee-verification'} />
              )}
              {activeSection === 'hostel' && <StudentHostelView dossier={dossier} />}
              {activeSection === 'discipline' && <StudentDisciplineView dossier={dossier} />}
              {activeSection === 'timetable' && (
                <StudentTimetableView dossier={dossier} academicYear={academicYear} semester={semester} />
              )}
              {activeSection === 'awards' && <StudentAwardsView dossier={dossier} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDirectory;
