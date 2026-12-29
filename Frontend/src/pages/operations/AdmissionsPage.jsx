import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, Copy, GraduationCap, KeyRound, Link2, RefreshCw, UserPlus, Wallet } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext';
import PageHeader from '../../components/ui/PageHeader.jsx';
import SummaryStatCard from '../../components/ui/SummaryStatCard.jsx';
import AdmissionRegisterForm from '../../components/admissions/AdmissionRegisterForm.jsx';
import AdmissionCredentialsCard from '../../components/admissions/AdmissionCredentialsCard.jsx';
import AdmissionApplicationsTable from '../../components/admissions/AdmissionApplicationsTable.jsx';
import RazorpayCheckoutModal from '../../components/finance/RazorpayCheckoutModal.jsx';

const initialForm = (defaultDept = 'Computer Science') => ({
  applicantName: '',
  phone: '',
  email: '',
  department: defaultDept,
  admissionYear: new Date().getFullYear() < 2026 ? 2026 : new Date().getFullYear(),
  admissionType: 'JEE',
  tenthMarks: '',
  twelfthMarks: '',
  entranceScore: '',
});

const AdmissionsPage = () => {
  const { rbac, can, suspended } = useRbac();
  const [metadata, setMetadata] = useState(null);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(() => initialForm());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyAppId, setBusyAppId] = useState(null);
  const [checkoutState, setCheckoutState] = useState({ open: false, applicationId: null, orders: [] });
  const [issuedCredentials, setIssuedCredentials] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const role = rbac?.role;
  const canCreate = !suspended && (can({ module: 'ADMISSION', action: 'CREATE' }) || role === 'ADMIN' || role === 'ADMISSION');
  const canEdit = !suspended && (can({ module: 'ADMISSION', action: 'EDIT' }) || role === 'ADMIN' || role === 'ADMISSION');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [meta, apps] = await Promise.all([
        apiFetch('/api/admissions/metadata'),
        apiFetch('/api/admissions'),
      ]);
      setMetadata(meta);
      setApplications(Array.isArray(apps) ? apps : []);
      if (meta?.departments?.length && !meta.departments.some((d) => d.department === form.department)) {
        setForm((prev) => ({ ...prev, department: meta.departments[0].department }));
      }
    } catch (err) {
      setError(err.message || 'Unable to load admissions data.');
    } finally {
      setLoading(false);
    }
  }, [form.department]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sharedUrl = `${window.location.origin}${metadata?.sharedOnboardingPath || '/student-onboarding'}`;

  const copySharedLink = async () => {
    if (!navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(sharedUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleRegisterAndPay = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const resp = await apiFetch('/api/admissions/register/initiate', {
        method: 'POST',
        body: JSON.stringify({
          applicantName: form.applicantName,
          phone: form.phone,
          email: form.email,
          department: form.department,
          admissionYear: Number(form.admissionYear),
          admissionType: form.admissionType,
          tenthMarks: form.tenthMarks,
          twelfthMarks: form.twelfthMarks,
          entranceScore: form.entranceScore === '' ? null : Number(form.entranceScore),
        }),
      });
      setCheckoutState({
        open: true,
        applicationId: resp.application.id,
        orders: [resp.order],
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to initiate admission registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckoutCompleted = async () => {
    const appId = checkoutState.applicationId;
    if (!appId) return;
    try {
      const finalized = await apiFetch(`/api/admissions/${appId}/finalize`, { method: 'POST' });
      setIssuedCredentials(finalized);
      setNotice(
        `Assigned University Register ID ${finalized.universityId} after ₹15,000 Razorpay capture.`
      );
      setForm(initialForm(metadata?.departments?.[0]?.department || 'Computer Science'));
      await loadData();
    } catch (err) {
      setError(err.message || 'Payment captured, but finalizing University Register ID failed.');
    }
  };

  const handleResumePayment = async (app) => {
    setError('');
    setNotice('');
    setBusyAppId(app.id);
    try {
      // First attempt idempotent finalize in case Razorpay already captured earlier
      const finalized = await apiFetch(`/api/admissions/${app.id}/finalize`, { method: 'POST' });
      setIssuedCredentials(finalized);
      setNotice(`University Register ID ${finalized.universityId} issued.`);
      await loadData();
    } catch {
      // Order is not captured yet — open Razorpay modal using stored orderId via ledger lookup or re-open
      setCheckoutState({
        open: true,
        applicationId: app.id,
        orders: [
          {
            orderId: app.razorpayOrderId,
            amountPaise: Math.round((app.registrationFeeAmount || 15000) * 100),
            currency: 'INR',
            receiptNo: app.receiptNo || `RCP-APP-${app.id}`,
            feeHead: 'ADMISSION REGISTRATION FEE',
            prefillName: app.applicantName,
            prefillEmail: app.email,
            devStubMode: true,
          },
        ],
      });
    } finally {
      setBusyAppId(null);
    }
  };

  const handleRegenerateCode = async (app) => {
    setError('');
    setNotice('');
    setBusyAppId(app.id);
    try {
      const issued = await apiFetch(`/api/admissions/${app.id}/regenerate-code`, { method: 'POST' });
      setIssuedCredentials({
        ...issued,
        amountPaidInr: app.registrationFeeAmount || 15000,
        receiptNo: app.receiptNo,
        razorpayPaymentId: app.razorpayPaymentId,
      });
      setNotice(`Generated a new single-use verification code for ${app.enrolledStudentId}.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to generate verification code.');
    } finally {
      setBusyAppId(null);
    }
  };

  const downloadReceipt = (tx) => {
    const content = [
      'KL UNIVERSITY ERP - ADMISSION REGISTRATION RECEIPT',
      '===================================================',
      `Receipt No      : ${tx.receiptNo}`,
      `Student / ID    : ${tx.studentUsername}`,
      `Fee Head        : ${tx.feeHead}`,
      `Razorpay Order  : ${tx.razorpayOrderId}`,
      `Razorpay Pay ID : ${tx.razorpayPaymentId}`,
      `Amount Paid     : INR ${(tx.amountPaise / 100).toFixed(2)}`,
      `Status          : ${tx.status}`,
      `Timestamp       : ${tx.updatedAt}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tx.receiptNo}-Admission-Receipt.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const enrolledCount = applications.filter((a) => a.enrolledStudentId).length;
  const onboardedCount = applications.filter((a) => a.onboardingCompleted).length;
  const totalFeeCollected = applications.filter((a) => a.paymentStatus === 'PAID').length * 15000;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Admissions Office"
        title="Student Admission &"
        accent="ID Desk."
        subtitle="Register prospective students with JEE / 12th / Entrance Test / Management entry, process ₹15,000 Razorpay fee, generate first-come University Register IDs, and share the student onboarding link."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copySharedLink}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-4 py-2 text-xs font-black uppercase tracking-wider text-sky-300 transition-colors"
            >
              {copiedLink ? <Check size={14} className="text-emerald-400" /> : <Link2 size={14} />}
              <span>{copiedLink ? 'Copied Shared Link' : 'Copy Student Onboarding Link'}</span>
            </button>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-slate-200"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            {role === 'ADMIN' && (
              <Link
                to="/portal/admin/users?createRole=ADMISSION"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-purple-500/35 bg-purple-500/15 hover:bg-purple-500/25 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-purple-200"
              >
                <UserPlus size={14} /> Create Admission Desk User
              </Link>
            )}
          </div>
        }
      />

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-300">
          <Copy size={14} className="text-red-400" aria-hidden="true" />
          <span>Shared Student Update Link:</span>
          <code className="font-mono font-bold text-sky-300">{sharedUrl}</code>
        </div>
        <span className="text-[11px] text-slate-400">
          Students use their generated University Register ID + single-use Verification Code on this page.
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryStatCard icon={GraduationCap} label="University IDs Issued" value={enrolledCount} />
        <SummaryStatCard icon={Wallet} label="Registration Collected" value={`INR ${totalFeeCollected.toLocaleString('en-IN')}`} />
        <SummaryStatCard icon={CheckCircle2} label="Onboarded Students" value={onboardedCount} />
        <SummaryStatCard icon={KeyRound} label="Pending Onboarding" value={Math.max(0, enrolledCount - onboardedCount)} />
      </section>

      <AdmissionCredentialsCard
        issued={issuedCredentials}
        onDismiss={() => setIssuedCredentials(null)}
      />

      <AdmissionRegisterForm
        form={form}
        departments={metadata?.departments || []}
        registrationFeeInr={metadata?.registrationFeeInr || 15000}
        submitting={submitting}
        canCreate={canCreate}
        onChange={(field, val) => setForm((prev) => ({ ...prev, [field]: val }))}
        onSubmit={handleRegisterAndPay}
      />

      <AdmissionApplicationsTable
        applications={applications}
        loading={loading}
        canEdit={canEdit}
        busyAppId={busyAppId}
        onResumePayment={handleResumePayment}
        onRegenerateCode={handleRegenerateCode}
      />

      <RazorpayCheckoutModal
        open={checkoutState.open}
        orders={checkoutState.orders}
        initialMethod="UPI"
        onClose={() => setCheckoutState({ open: false, applicationId: null, orders: [] })}
        onCompleted={handleCheckoutCompleted}
        onDownloadReceipt={downloadReceipt}
      />
    </div>
  );
};

export default AdmissionsPage;
