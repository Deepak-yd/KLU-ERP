import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import { SmartDataGrid } from '../../components/erp/SmartDataGrid';
import PageHeader from '../../components/ui/PageHeader.jsx';

const MarksLedgerPage = () => {
  const [marksList, setMarksList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/academic/marks')
      .then((rows) => setMarksList(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err.message || 'Unable to load marks ledger.'))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: 'studentId', label: 'Roll No', sortable: true },
    { key: 'studentName', label: 'Student', sortable: true },
    { key: 'subjectName', label: 'Course / Subject', sortable: true },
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
        subtitle="View recorded student marks and publication status (read-only)."
        viewOnly
      />
      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      <SmartDataGrid
        title="Marks Records"
        columns={columns}
        rows={marksList}
        loading={loading}
        filterOptions={['DRAFT', 'VERIFIED', 'PUBLISHED']}
        filterField="approvalStatus"
        exportFilename="marks-ledger.csv"
      />
    </div>
  );
};

export default MarksLedgerPage;
