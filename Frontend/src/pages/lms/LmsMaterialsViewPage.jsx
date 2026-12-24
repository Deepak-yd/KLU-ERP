import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import MaterialList from '../../components/lms/MaterialList.jsx';

const LmsMaterialsViewPage = () => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/lms/materials')
      .then((rows) => setMaterials(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err.message || 'Unable to load materials.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Learning Resources"
        title="LMS"
        accent="Materials."
        subtitle="View and download course materials, notes, and notices."
        viewOnly
      />
      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4">
        <MaterialList materials={materials} loading={loading} onError={setError} />
      </section>
    </div>
  );
};

export default LmsMaterialsViewPage;
