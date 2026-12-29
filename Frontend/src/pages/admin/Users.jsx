import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity, Building2, CheckCircle2, Edit2, FileText, GraduationCap,
  KeyRound, Lock, Package, Plus, Search, ShieldCheck, Trash2, Unlock, User, UserPlus
} from 'lucide-react';
import API_BASE_URL from '../../config';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import SummaryStatCard from '../../components/ui/SummaryStatCard.jsx';
import UserFormModal, { ADMIN_ROLES, DEPARTMENTS } from '../../components/admin/UserFormModal.jsx';
import UserDeleteModal from '../../components/admin/UserDeleteModal.jsx';
import ProfileExtendedEditModal from '../../components/profile/ProfileExtendedEditModal.jsx';
import AdmissionCredentialsCard from '../../components/admissions/AdmissionCredentialsCard.jsx';
import { buildPermissionMatrix } from '../../components/admin/PermissionMatrixTable.jsx';

const ROLE_BADGE_CLASS = {
  ADMIN: 'bg-red-500/15 text-red-400',
  STUDENT: 'bg-sky-500/15 text-sky-400',
  FACULTY: 'bg-emerald-500/15 text-emerald-400',
  WARDEN: 'bg-amber-500/15 text-amber-400',
  ADMISSION: 'bg-purple-500/15 text-purple-400',
};

const emptyForm = (defaultPackageId = '') => ({
  username: '',
  password: '',
  name: '',
  email: '',
  role: 'STUDENT',
  active: true,
  phone: '',
  hostelBlock: '',
  roomNumber: '',
  department: DEPARTMENTS[0],
  admissionYear: new Date().getFullYear(),
  courseId: '',
  cgpa: '',
  feeDue: '',
  attendancePercentage: '',
  completionPercentage: '',
  activeCoursesCount: '',
  feedbackScore: '',
  authoredModules: '',
  researchCitations: '',
  industrySyncPct: '',
  packageId: defaultPackageId,
  customizePermissions: false,
  permissionOverrides: [],
});

const request = async (path, options = {}) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status}).`);
  return payload;
};

const numericOrNull = (value) => (value === '' || value == null ? null : Number(value));

const AdminUsers = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [overview, setOverview] = useState(null);
  const [packages, setPackages] = useState([]);
  const [modules, setModules] = useState([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [form, setForm] = useState(() => emptyForm());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [extendedTarget, setExtendedTarget] = useState(null);
  const [onboardingStatuses, setOnboardingStatuses] = useState({});
  const [issuedOnboarding, setIssuedOnboarding] = useState(null);

  const currentUser = useMemo(() => JSON.parse(localStorage.getItem('user') || '{}'), []);

  useEffect(() => {
    let active = true;
    Promise.all([request('/api/admin/packages'), request('/api/admin/modules')])
      .then(([pkgRows, modRows]) => {
        if (!active) return;
        setPackages(Array.isArray(pkgRows) ? pkgRows : []);
        setModules(Array.isArray(modRows) ? modRows : []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [refreshKey]);

  useEffect(() => {
    let active = true;
    const load = () => {
      const params = new URLSearchParams();
      if (query.trim()) params.set('query', query.trim());
      if (roleFilter !== 'ALL') params.set('role', roleFilter);
      Promise.all([
        request(`/api/admin/users?${params.toString()}`),
        request('/api/admin/overview'),
        request('/api/admin/users/onboarding-status').catch(() => ({})),
      ])
        .then(([userRows, overviewData, onboardingMap]) => {
          if (!active) return;
          setUsers(Array.isArray(userRows) ? userRows : []);
          setOverview(overviewData);
          setOnboardingStatuses(onboardingMap || {});
        })
        .catch((loadError) => {
          if (active) setError(loadError.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    setLoading(true);
    load();
    const intervalId = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [query, roleFilter, refreshKey]);

  const defaultPackageForRole = (role) =>
    packages.find((p) => p.targetRole === role && p.systemDefault) ||
    packages.find((p) => p.targetRole === role) ||
    packages[0] ||
    null;

  const selectedPackage = useMemo(
    () => packages.find((p) => String(p.id) === String(form.packageId)) || null,
    [packages, form.packageId]
  );

  const openCreate = (presetRole = 'STUDENT') => {
    const targetRole = ADMIN_ROLES.includes(presetRole) ? presetRole : 'STUDENT';
    const defPkg = defaultPackageForRole(targetRole);
    setEditingUserId(null);
    setForm({
      ...emptyForm(defPkg ? String(defPkg.id) : ''),
      role: targetRole,
      department: targetRole === 'ADMISSION' ? 'ADMISSIONS' : (targetRole === 'WARDEN' ? 'HOSTEL' : DEPARTMENTS[0]),
      permissionOverrides: buildPermissionMatrix(modules, defPkg?.permissions || []),
    });
    setError('');
    setNotice('');
    setIsModalOpen(true);
  };

  useEffect(() => {
    const createRole = searchParams.get('createRole');
    if (createRole && ADMIN_ROLES.includes(createRole) && packages.length > 0 && modules.length > 0) {
      openCreate(createRole);
      const next = new URLSearchParams(searchParams);
      next.delete('createRole');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, packages.length, modules.length]);

  const openEdit = async (user) => {
    setError('');
    setNotice('');
    try {
      const details = await request(`/api/admin/users/${user.id}`);
      const pkg = packages.find((p) => p.id === details.packageId) || defaultPackageForRole(details.role);
      setEditingUserId(details.id);
      setForm({
        ...emptyForm(pkg ? String(pkg.id) : ''),
        ...details,
        password: '',
        active: details.active !== false,
        packageId: details.packageId ? String(details.packageId) : (pkg ? String(pkg.id) : ''),
        customizePermissions: Boolean(details.hasCustomOverrides),
        permissionOverrides: buildPermissionMatrix(
          modules,
          details.effectivePermissions?.length ? details.effectivePermissions : (pkg?.permissions || [])
        ),
        courseId: details.courseId ?? '',
        cgpa: details.cgpa ?? '',
        feeDue: details.feeDue ?? '',
        attendancePercentage: details.attendancePercentage ?? '',
        completionPercentage: details.completionPercentage ?? '',
        activeCoursesCount: details.activeCoursesCount ?? '',
        feedbackScore: details.feedbackScore ?? '',
        authoredModules: details.authoredModules ?? '',
        researchCitations: details.researchCitations ?? '',
        industrySyncPct: details.industrySyncPct ?? '',
      });
      setIsModalOpen(true);
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    const defPkg = defaultPackageForRole(newRole);
    setForm((current) => ({
      ...current,
      role: newRole,
      packageId: defPkg ? String(defPkg.id) : current.packageId,
      department: (newRole === 'STUDENT' || newRole === 'FACULTY')
        ? (DEPARTMENTS.includes(current.department) ? current.department : DEPARTMENTS[0])
        : (newRole === 'WARDEN' ? 'HOSTEL' : (newRole === 'ADMISSION' ? 'ADMISSIONS' : 'ADMIN')),
      permissionOverrides: buildPermissionMatrix(modules, defPkg?.permissions || []),
    }));
  };

  const handlePackageChange = (e) => {
    const pkgId = e.target.value;
    const pkg = packages.find((p) => String(p.id) === String(pkgId));
    setForm((current) => ({
      ...current,
      packageId: pkgId,
      permissionOverrides: buildPermissionMatrix(modules, pkg?.permissions || []),
    }));
  };

  const toggleOverrideFlag = (moduleKey, flagKey) => {
    setForm((current) => ({
      ...current,
      permissionOverrides: current.permissionOverrides.map((row) =>
        row.module === moduleKey ? { ...row, [flagKey]: !row[flagKey] } : row
      ),
    }));
  };

  const changeOverrideScope = (moduleKey, scope) => {
    setForm((current) => ({
      ...current,
      permissionOverrides: current.permissionOverrides.map((row) =>
        row.module === moduleKey ? { ...row, dataScope: scope } : row
      ),
    }));
  };

  const updateForm = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const body = {
      username: form.username.trim() || undefined,
      password: form.password || undefined,
      name: form.name,
      email: form.email,
      role: form.role,
      active: Boolean(form.active),
      phone: form.phone || undefined,
      hostelBlock: form.hostelBlock || undefined,
      roomNumber: form.roomNumber || undefined,
      department: form.department,
      packageId: form.packageId ? Number(form.packageId) : null,
      customizePermissions: Boolean(form.customizePermissions),
      permissionOverrides: form.customizePermissions
        ? form.permissionOverrides.map((row) => ({
            module: row.module,
            dataScope: row.dataScope,
            canView: row.canView,
            canCreate: row.canCreate,
            canEdit: row.canEdit,
            canUpload: row.canUpload,
            canDelete: row.canDelete,
            canApprove: row.canApprove,
            canExport: row.canExport,
          }))
        : [],
      admissionYear: numericOrNull(form.admissionYear),
      courseId: numericOrNull(form.courseId),
      cgpa: numericOrNull(form.cgpa),
      feeDue: numericOrNull(form.feeDue),
      attendancePercentage: numericOrNull(form.attendancePercentage),
      completionPercentage: numericOrNull(form.completionPercentage),
      activeCoursesCount: numericOrNull(form.activeCoursesCount),
      feedbackScore: numericOrNull(form.feedbackScore),
      authoredModules: numericOrNull(form.authoredModules),
      researchCitations: numericOrNull(form.researchCitations),
      industrySyncPct: form.industrySyncPct || undefined,
    };

    try {
      const saved = await request(
        editingUserId ? `/api/admin/users/${editingUserId}` : '/api/admin/users',
        { method: editingUserId ? 'PUT' : 'POST', body: JSON.stringify(body) }
      );
      setIsModalOpen(false);
      setNotice(
        editingUserId
          ? `Updated ${saved.username} (${saved.role} · ${saved.packageName || 'Default'}).`
          : `Created ${saved.username} (${saved.role} · ${saved.packageName || 'Default'}).`
      );
      setRefreshKey((value) => value + 1);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const openExtendedDetails = async (u) => {
    setError('');
    try {
      const details = await request(`/api/admin/discipline/users/${u.id}/extended-profile`);
      setExtendedTarget({ id: u.id, label: `${u.name || u.username} (${u.username})`, details });
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleSuspension = async (u) => {
    setError('');
    setNotice('');
    try {
      if (u.suspended) {
        await request(`/api/admin/discipline/users/${u.id}/lift-suspension`, { method: 'POST' });
        setNotice(`Suspension lifted for "${u.username}". Full package permissions restored.`);
      } else {
        const reason = window.prompt(`Enter suspension reason for ${u.name || u.username} (locks ERP to View-Only details):`, 'Disciplinary review');
        if (reason == null) return;
        await request(`/api/admin/discipline/users/${u.id}/suspend`, {
          method: 'POST',
          body: JSON.stringify({ reason }),
        });
        setNotice(`Suspended "${u.username}" — ERP functions locked to View-Only.`);
      }
      setRefreshKey((v) => v + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  const issueStudentOnboardingCode = async (u) => {
    setError('');
    setNotice('');
    try {
      const issued = await request(`/api/admin/users/${u.id}/onboarding-code`, { method: 'POST' });
      setIssuedOnboarding(issued);
      setNotice(`Issued single-use onboarding verification code for ${issued.universityId}.`);
      setRefreshKey((v) => v + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setNotice('');
    try {
      await request(`/api/admin/users/${deleteTarget.id}`, { method: 'DELETE' });
      setNotice(`Deleted user "${deleteTarget.username}".`);
      setDeleteTarget(null);
      setRefreshKey((v) => v + 1);
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="User"
        accent="Management."
        subtitle="Full CRUD control for Admin, Student, Faculty, Warden, and Admission accounts, including access packages and student onboarding codes."
        actions={(
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openCreate('ADMISSION')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-purple-500/15 px-5 py-4 text-xs font-black uppercase tracking-widest text-purple-200 transition hover:bg-purple-500/25"
            >
              <UserPlus size={16} /> Create Admission Role
            </button>
            <button
              type="button"
              onClick={() => openCreate('STUDENT')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-4 text-xs font-black uppercase tracking-widest text-white transition hover:bg-red-700"
            >
              <Plus size={16} /> Create User
            </button>
          </div>
        )}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <AdmissionCredentialsCard
        issued={issuedOnboarding}
        onDismiss={() => setIssuedOnboarding(null)}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <SummaryStatCard icon={User} label="Total Users" value={overview?.totalUsers} />
        <SummaryStatCard icon={ShieldCheck} label="Admins" value={overview?.totalAdmins} />
        <SummaryStatCard icon={GraduationCap} label="Students" value={overview?.totalStudents} />
        <SummaryStatCard icon={Activity} label="Faculty" value={overview?.totalFaculty} />
        <SummaryStatCard icon={Building2} label="Wardens" value={overview?.totalWardens} />
        <SummaryStatCard icon={UserPlus} label="Admissions" value={overview?.totalAdmissions} />
      </section>

      <Card className="border-white/5 bg-white dark:bg-[#0a0a0b]">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-white/5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', ...ADMIN_ROLES].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-xl px-4 py-2 text-[10px] font-black uppercase tracking-widest transition ${
                  roleFilter === r
                    ? 'bg-red-600 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <label className="relative block w-full lg:max-w-sm">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-semibold text-slate-900 outline-none focus:border-red-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
              placeholder="Search ID, name, email, package..."
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 text-left dark:bg-white/[0.02]">
                {['Username / ID', 'Name & Email', 'Role', 'Access Package', 'Dept / Hostel', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="px-5 py-4 text-[9px] font-black uppercase tracking-widest text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {!loading && users.map((u) => (
                <tr key={u.id} className="transition hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                  <td className="px-5 py-4 font-mono text-xs font-bold text-red-500">{u.username}</td>
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{u.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{u.email || 'No email'}</p>
                  </td>
                  <td className="px-5 py-4">
                    <Badge className={ROLE_BADGE_CLASS[u.role] || 'bg-slate-500/10 text-slate-400'}>{u.role}</Badge>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                      <Package size={13} className="text-red-500" />
                      <span>{u.packageName || 'Default'}</span>
                      {u.hasCustomOverrides && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-400">
                          Custom
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-400">
                    {u.department || '—'}
                    {u.hostelBlock && <p className="text-[10px] text-slate-500">{u.hostelBlock}{u.roomNumber ? ` · ${u.roomNumber}` : ''}</p>}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${
                        u.active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-500/15 text-slate-400'
                      }`}>
                        {u.active ? 'Active' : 'Inactive'}
                      </span>
                      {u.suspended && (
                        <span className="rounded-full bg-red-500/20 border border-red-500/30 px-2.5 py-1 text-[10px] font-black uppercase text-red-300">
                          Suspended
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => openEdit(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-300 hover:border-red-500 hover:text-white"
                      >
                        <Edit2 size={12} /> Edit
                      </button>
                      <button
                        onClick={() => openExtendedDetails(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300 hover:border-sky-400 hover:text-white"
                      >
                        <FileText size={12} /> Details
                      </button>
                      {u.role === 'STUDENT' && (
                        <button
                          onClick={() => issueStudentOnboardingCode(u)}
                          title={onboardingStatuses[u.id]?.onboardingCompleted ? 'Regenerate single-use onboarding code to reopen student edits' : 'Issue single-use student onboarding verification code'}
                          className="inline-flex items-center gap-1 rounded-lg border border-purple-500/30 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-purple-300 hover:bg-purple-500/10"
                        >
                          <KeyRound size={12} />
                          {onboardingStatuses[u.id]?.onboardingCompleted ? 'Reissue Code' : 'Onboarding Code'}
                        </button>
                      )}
                      <button
                        onClick={() => toggleSuspension(u)}
                        disabled={u.username === currentUser.username}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[10px] font-black uppercase tracking-wider disabled:opacity-30 disabled:cursor-not-allowed ${
                          u.suspended
                            ? 'border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10'
                            : 'border-amber-500/30 text-amber-300 hover:bg-amber-500/10'
                        }`}
                      >
                        {u.suspended ? <Unlock size={12} /> : <Lock size={12} />}
                        {u.suspended ? 'Unsuspend' : 'Suspend'}
                      </button>
                      <button
                        onClick={() => setDeleteTarget(u)}
                        disabled={u.username === currentUser.username}
                        title={u.username === currentUser.username ? 'Cannot delete current admin' : 'Delete user'}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/20 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-red-400 hover:bg-red-500/10 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {loading && <tr><td colSpan="7" className="px-5 py-12 text-center text-sm text-slate-500">Loading users…</td></tr>}
              {!loading && users.length === 0 && <tr><td colSpan="7" className="px-5 py-12 text-center text-sm text-slate-500">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <UserFormModal
        open={isModalOpen}
        editingUserId={editingUserId}
        form={form}
        packages={packages}
        selectedPackage={selectedPackage}
        saving={saving}
        error={error}
        onClose={() => setIsModalOpen(false)}
        onSubmit={submitForm}
        onUpdateForm={updateForm}
        onRoleChange={handleRoleChange}
        onPackageChange={handlePackageChange}
        onToggleOverrideFlag={toggleOverrideFlag}
        onChangeOverrideScope={changeOverrideScope}
      />

      <UserDeleteModal
        target={deleteTarget}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ProfileExtendedEditModal
        open={Boolean(extendedTarget)}
        userId={extendedTarget?.id}
        userLabel={extendedTarget?.label || ''}
        initialDetails={extendedTarget?.details}
        onClose={() => setExtendedTarget(null)}
        onSaved={() => {
          setNotice(`Updated extended profile details for ${extendedTarget?.label || 'user'}.`);
          setRefreshKey((v) => v + 1);
        }}
      />
    </div>
  );
};

export default AdminUsers;
