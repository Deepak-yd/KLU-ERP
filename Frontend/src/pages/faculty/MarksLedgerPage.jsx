import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import { SmartDataGrid } from '../../components/erp/SmartDataGrid';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';

const MarksLedgerPage = () => {
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [marksList, setMarksList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMarks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ academicYear, semester: semesterTerm });
      const rows = await apiFetch(`/api/academic/marks?${params.toString()}`);
      setMarksList(Array.isArray(rows) ? rows : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load marks ledger.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadMarks();
  }, [loadMarks]);

  const columns = [
    { key: 'studentId', label: 'Roll No', sortable: true },
    { key: 'studentName', label: 'Student', sortable: true },
    { key: 'courseCode', label: 'Code', sortable: true },
    { key: 'subjectName', label: 'Course / Subject', sortable: true },
    { key: 'semester', label: 'Year / Sem', sortable: true },
    { key: 'marks', label: 'Marks', sortable: true },
    { key: 'grade', label: 'Grade', sortable: true },
    {
      key: 'approvalStatus',
      label: 'Status',
      sortable: true,
      render: (r) => (
        <span className={`font-bold ${
          r.approvalStatus === 'PUBLISHED' ? 'text-emerald-400'
            : r.approvalStatus === 'VERIFIED' ? 'text-sky-400'
              : 'text-amber-400'
        }`}>
          {r.approvalStatus}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Examination"
        title="Marks"
        accent="Ledger."
        subtitle="View recorded student marks and publication status by Academic Year & Semester (read-only)."
        viewOnly
      />
      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
      />
      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      <SmartDataGrid
        title="Marks Records"
        columns={columns}
        rows={marksList}
        getDetails={r=>({title:`${r.studentName || r.studentId} · ${r.subjectName || r.courseCode}`,fields:[{label:'Student ID',value:r.studentId},{label:'Student name',value:r.studentName},{label:'Course code',value:r.courseCode},{label:'Course / subject',value:r.subjectName},{label:'Semester',value:r.semester},{label:'Marks',value:r.marks},{label:'Grade',value:r.grade},{label:'Publication status',value:r.approvalStatus}]})}
        loading={loading}
        filterOptions={['DRAFT', 'VERIFIED', 'PUBLISHED']}
        filterField="approvalStatus"
        exportFilename="marks-ledger.csv"
      />
    </div>
  );
};

export default MarksLedgerPage;
