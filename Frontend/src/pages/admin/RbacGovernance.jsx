import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useEffect, useState } from 'react';
import { Plus, FileSearch, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import PageHeader from '../../components/ui/PageHeader.jsx';
import PackageCard from '../../components/admin/PackageCard.jsx';
import PackageFormModal from '../../components/admin/PackageFormModal.jsx';
import { buildPermissionMatrix } from '../../components/admin/PermissionMatrixTable.jsx';

const RbacGovernance = () => {
  const [rbacProfile, setRbacProfile] = useState(null);
  const [packages, setPackages] = useState([]);
  const [modules, setModules] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    targetRole: 'STUDENT',
    permissions: [],
  });

  const loadData = async () => {
    setError('');
    try {
      const profile = await apiFetch('/api/rbac/me');
      setRbacProfile(profile);
      const [pkgRows, modRows] = await Promise.all([
        apiFetch('/api/admin/packages'),
        apiFetch('/api/admin/modules'),
      ]);
      setPackages(Array.isArray(pkgRows) ? pkgRows : []);
      setModules(Array.isArray(modRows) ? modRows : []);

      if (profile?.canViewAuditLogs) {
        const logs = await apiFetch('/api/rbac/audit-logs').catch(() => []);
        setAuditLogs(Array.isArray(logs) ? logs : []);
      }
    } catch (err) {
      setError(err.message || 'Unable to load access packages.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingPkg(null);
    setForm({
      name: '',
      code: '',
      description: '',
      targetRole: 'STUDENT',
      permissions: buildPermissionMatrix(modules, []),
    });
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditingPkg(pkg);
    setForm({
      name: pkg.name,
      code: pkg.code,
      description: pkg.description || '',
      targetRole: pkg.targetRole,
      permissions: buildPermissionMatrix(modules, pkg.permissions || []),
    });
    setModalOpen(true);
  };

  const toggleFlag = (moduleKey, key) => {
    setForm((curr) => ({
      ...curr,
      permissions: curr.permissions.map((row) =>
        row.module === moduleKey ? { ...row, [key]: !row[key] } : row
      ),
    }));
  };

  const changeScope = (moduleKey, scope) => {
    setForm((curr) => ({
      ...curr,
      permissions: curr.permissions.map((row) =>
        row.module === moduleKey ? { ...row, dataScope: scope } : row
      ),
    }));
  };

  const applyPreset = (preset) => {
    setForm((curr) => ({
      ...curr,
      permissions: curr.permissions.map((row) => {
        const isAcademic = row.category === 'Academic';
        if (preset === 'STUDENT_VIEW') {
          return {
            ...row,
            dataScope: 'SELF',
            canView: isAcademic || ['HOSTEL', 'FEES', 'LIBRARY', 'TRANSPORT', 'INFRASTRUCTURE', 'STUDENT_SERVICES'].includes(row.module),
            canCreate: ['HOSTEL', 'INFRASTRUCTURE', 'STUDENT_SERVICES'].includes(row.module),
            canEdit: false, canUpload: false, canDelete: false, canApprove: false, canExport: false,
          };
        }
        if (preset === 'FACULTY_EDIT') {
          return {
            ...row,
            dataScope: 'DEPT',
            canView: isAcademic || ['LIBRARY', 'INFRASTRUCTURE', 'STUDENT_SERVICES'].includes(row.module),
            canCreate: ['CURRICULUM', 'ATTENDANCE', 'EXAMINATION', 'LMS', 'INFRASTRUCTURE', 'STUDENT_SERVICES'].includes(row.module),
            canEdit: ['CURRICULUM', 'TIMETABLE', 'ATTENDANCE', 'EXAMINATION', 'LMS', 'STUDENT_SERVICES'].includes(row.module),
            canUpload: ['CURRICULUM', 'ATTENDANCE', 'EXAMINATION', 'LMS'].includes(row.module),
            canDelete: row.module === 'LMS',
            canApprove: false, canExport: false,
          };
        }
        if (preset === 'WARDEN_HOSTEL') {
          return {
            ...row,
            dataScope: 'ALL',
            canView: ['HOSTEL', 'INFRASTRUCTURE', 'STUDENT_RECORDS', 'STUDENT_SERVICES', 'ATTENDANCE', 'ANALYTICS'].includes(row.module),
            canCreate: ['HOSTEL', 'INFRASTRUCTURE', 'STUDENT_SERVICES'].includes(row.module),
            canEdit: ['HOSTEL', 'INFRASTRUCTURE', 'STUDENT_SERVICES'].includes(row.module),
            canUpload: ['HOSTEL', 'INFRASTRUCTURE'].includes(row.module),
            canDelete: row.module === 'HOSTEL',
            canApprove: ['HOSTEL', 'INFRASTRUCTURE', 'STUDENT_SERVICES'].includes(row.module),
            canExport: row.module === 'HOSTEL',
          };
        }
        if (preset === 'ADMISSION_DESK') {
          return {
            ...row,
            dataScope: 'ALL',
            canView: ['ADMISSION', 'STUDENT_RECORDS', 'FEES', 'ANALYTICS'].includes(row.module),
            canCreate: ['ADMISSION', 'FEES'].includes(row.module),
            canEdit: row.module === 'ADMISSION',
            canUpload: row.module === 'ADMISSION',
            canDelete: false,
            canApprove: row.module === 'ADMISSION',
            canExport: ['ADMISSION', 'FEES'].includes(row.module),
          };
        }
        return {
          ...row,
          dataScope: 'ALL',
          canView: true, canCreate: true, canEdit: true, canUpload: true, canDelete: true, canApprove: true, canExport: true,
        };
      }),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const body = {
        name: form.name,
        code: form.code || undefined,
        description: form.description,
        targetRole: form.targetRole,
        permissions: form.permissions.map((row) => ({
          module: row.module,
          dataScope: row.dataScope,
          canView: row.canView,
          canCreate: row.canCreate,
          canEdit: row.canEdit,
          canUpload: row.canUpload,
          canDelete: row.canDelete,
          canApprove: row.canApprove,
          canExport: row.canExport,
        })),
      };
      await apiFetch(editingPkg ? `/api/admin/packages/${editingPkg.id}` : '/api/admin/packages', {
        method: editingPkg ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      setModalOpen(false);
      setNotice(editingPkg ? `Updated package "${form.name}".` : `Created package "${form.name}".`);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg) => {
    if (!window.confirm(`Delete custom package "${pkg.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await apiFetch(`/api/admin/packages/${pkg.id}`, { method: 'DELETE' });
      setNotice(`Deleted package "${pkg.name}".`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Packages &"
        accent="Permissions."
        subtitle="Configure exactly what each package (Student, Faculty, Warden, Admin, or custom) can see, create, edit, upload, delete, and approve."
        actions={(
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-3 text-xs font-black uppercase tracking-widest text-white"
          >
            <Plus size={16} /> Create Package
          </button>
        )}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <section className="grid gap-5 lg:grid-cols-2">
        {packages.map((pkg) => (
          <PackageCard
            key={pkg.id}
            pkg={pkg}
            modules={modules}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
        ))}
      </section>

      {rbacProfile?.canViewAuditLogs && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold">
            <FileSearch size={18} className="text-red-500" />
            <span>Audit Log</span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No audit entries yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-slate-300">
                  <div>
                    <span className="font-bold text-white">{log.event}</span>
                    {log.reason && <span className="ml-2 text-slate-400">— {log.reason}</span>}
                  </div>
                  <span className="text-[10px] text-slate-500">{log.actorUsername} · {log.actorRole}</span>
                  <RecordDetails title={log.event || 'Audit entry'} compact fields={[{label:'Event',value:log.event},{label:'Reason',value:log.reason},{label:'Actor ID',value:log.actorUsername},{label:'Actor role',value:log.actorRole}]}/>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      <PackageFormModal
        open={modalOpen}
        editingPkg={editingPkg}
        form={form}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        onUpdateField={(field, val) => setForm((curr) => ({ ...curr, [field]: val }))}
        onApplyPreset={applyPreset}
        onToggleFlag={toggleFlag}
        onChangeScope={changeScope}
      />
    </div>
  );
};

export default RbacGovernance;
