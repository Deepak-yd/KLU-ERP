import React, { useCallback, useEffect, useState } from 'react';
import { Link,useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, Copy, GraduationCap, KeyRound, Link2, RefreshCw, UserPlus, Wallet } from 'lucide-react';
import API_BASE_URL from '../../config';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext';
import PageHeader from '../../components/ui/PageHeader.jsx';
import SummaryStatCard from '../../components/ui/SummaryStatCard.jsx';
import AdmissionRegisterForm from '../../components/admissions/AdmissionRegisterForm.jsx';
import AdmissionWorkflowPipeline from '../../components/admissions/AdmissionWorkflowPipeline.jsx';
import AdmissionCredentialsCard from '../../components/admissions/AdmissionCredentialsCard.jsx';
import AdmissionReviewTable from '../../components/admissions/AdmissionReviewTable.jsx';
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
  const [params,setParams]=useSearchParams();
  const tab=params.get('tab')||'dashboard';
  const [metadata, setMetadata] = useState(null);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(() => initialForm());
  const [marksheetFile, setMarksheetFile] = useState(null);
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyAppId, setBusyAppId] = useState(null);
  const [checkoutState, setCheckoutState] = useState({ open: false, applicationId: null, orders: [] });
  const [issuedCredentials, setIssuedCredentials] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const role = rbac?.role;
  const canCreate = !suspended && can({ module: 'ADMISSION', action: 'CREATE' });
  const canEdit = !suspended && can({ module: 'ADMISSION', action: 'EDIT' });
  const canApprove = !suspended && can({module:'ADMISSION',action:'APPROVE'});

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

  const handleRegisterAndPay = async (e, mode = 'save') => {
    if (e?.preventDefault) e.preventDefault();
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

      if (marksheetFile || aadhaarFile) {
        const fd = new FormData();
        if (marksheetFile) fd.append('marksheet', marksheetFile);
        if (aadhaarFile) fd.append('aadhaar', aadhaarFile);
        await apiFetch(`/api/admissions/${resp.id}/documents`, {
          method: 'POST',
          body: fd,
        });
      }

      if (mode === 'pay') {
        const payResp = await apiFetch(`/api/admissions/${resp.id}/application-fee`, {
          method: 'POST',
        });
        setForm(initialForm(metadata?.departments?.[0]?.department));
        setMarksheetFile(null);
        setAadhaarFile(null);
        setCheckoutState({ open: true, applicationId: resp.id, orders: [payResp.order], fromNew: true });
        setNotice(`Application #${resp.id} saved with documents. Complete payment below.`);
        await loadData();
        return;
      }

      setNotice('Application #' + resp.id + ' submitted for verification.');
      setForm(initialForm(metadata?.departments?.[0]?.department));
      setMarksheetFile(null);
      setAadhaarFile(null);
      setParams({ tab: 'applications' });
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to initiate admission registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckoutCompleted = async () => {
    const paidFromNew = checkoutState.fromNew;
    setCheckoutState({ open: false, applicationId: null, orders: [] });
    setNotice(
      paidFromNew
        ? 'Registration payment captured! Next: complete Verification & Approval before issuing the Student ID.'
        : 'Registration payment captured. Confirm enrollment in the Enrollment workspace.'
    );
    setParams({ tab: paidFromNew ? 'verification' : 'enrollment' });
    await loadData();
  };

  const handleViewDocument = async (appId, docType) => {
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admissions/${appId}/documents/${docType}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Unable to load uploaded document.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(err.message || 'Unable to open document.');
    }
  };
  const handleResumePayment=async(app)=>{
    setError('');setBusyAppId(app.id);
    try{
      const resp=await apiFetch('/api/admissions/'+app.id+'/payment',{method:'POST'});
      setCheckoutState({open:true,applicationId:app.id,orders:[resp.order]});
      await loadData();
    }catch(err){setError(err.message||'Unable to prepare payment.')}
    finally{setBusyAppId(null)}
  };
  const handleFinalize=async(app)=>{
    setError('');setBusyAppId(app.id);
    try{
      const result=await apiFetch('/api/admissions/'+app.id+'/finalize',{method:'POST'});
      setIssuedCredentials(result);
      setNotice('University Register ID '+result.universityId+' issued.');
      await loadData();
    }catch(err){setError(err.message||'Unable to confirm enrollment.')}
    finally{setBusyAppId(null)}
  };
  const handleVerify=async(app,review)=>{
    setError('');setBusyAppId(app.id);
    try{const saved=await apiFetch('/api/admissions/'+app.id+'/verify',{method:'POST',body:JSON.stringify(review)});if(saved?.status!=='DOCS_VERIFIED') throw new Error('Verification was not confirmed by the server. Please refresh and try again.');setApplications(current=>current.map(row=>row.id===saved.id?{...row,...saved}:row));setNotice('Verification saved. A different authorized officer must approve the application.');await loadData();return saved;}
    catch(err){setError(err.message||'Verification failed.');throw err;}finally{setBusyAppId(null)}
  };
  const handleApprove=async(app,rank)=>{
    setError('');setBusyAppId(app.id);
    try{await apiFetch('/api/admissions/'+app.id+'/approve-merit?rank='+rank,{method:'POST'});setNotice('Application approved; registration fee can now be generated.');await loadData();}
    catch(err){setError(err.message||'Approval failed.')}finally{setBusyAppId(null)}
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
        title={{dashboard:'Admission',new:'New',applications:'All',verification:'Application',payments:'Admission',enrollment:'Enrollment &'}[tab]}
        accent={{dashboard:'Dashboard',new:'Application',applications:'Applications',verification:'Verification',payments:'Finance',enrollment:'Student IDs'}[tab]}
        showSubtitle={tab==='verification'||tab==='payments'||tab==='enrollment'}
        subtitle={{dashboard:'Follow application review, payment and enrollment status.',new:'Submit applicant information before review.',applications:'Track the current stage of each application.',verification:'Save the review; a different officer approves.',payments:'Payment opens after approval.',enrollment:'Issue IDs after payment.'}[tab]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {tab==='enrollment'&&<button
              type="button"
              onClick={copySharedLink}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-4 py-2 text-xs font-black uppercase tracking-wider text-sky-300 transition-colors"
            >
              {copiedLink ? <Check size={14} className="text-emerald-400" /> : <Link2 size={14} />}
              <span>{copiedLink ? 'Copied Shared Link' : 'Copy Student Onboarding Link'}</span>
            </button>}
            <button
              type="button"
              onClick={loadData}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-slate-200"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            {role === 'ADMIN' && tab==='dashboard' && (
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

      {tab==='enrollment'&&<div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-300">
          <Copy size={14} className="text-red-400" aria-hidden="true" />
          <span>Shared Student Update Link:</span>
          <code className="font-mono font-bold text-sky-300">{sharedUrl}</code>
        </div>
        <span className="text-[11px] text-slate-400">
          Students use their generated University Register ID + single-use Verification Code on this page.
        </span>
      </div>}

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

      {tab==='dashboard'&&<section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryStatCard icon={UserPlus} label="Applications" value={applications.length}/>
        <SummaryStatCard icon={CheckCircle2} label="Awaiting Review" value={applications.filter(a=>['APPLIED','DOCS_VERIFIED'].includes(a.status)).length}/>
        <SummaryStatCard icon={Wallet} label="Awaiting Payment" value={applications.filter(a=>['MERIT_APPROVED','PAYMENT_PENDING'].includes(a.status)&&a.paymentStatus!=='PAID').length}/>
        <SummaryStatCard icon={GraduationCap} label="University IDs Issued" value={enrolledCount} />
        <SummaryStatCard icon={Wallet} label="Registration Collected" value={`INR ${totalFeeCollected.toLocaleString('en-IN')}`} />
        <SummaryStatCard icon={CheckCircle2} label="Onboarded Students" value={onboardedCount} />
        <SummaryStatCard icon={KeyRound} label="Pending Onboarding" value={Math.max(0, enrolledCount - onboardedCount)} />
      </section>}
      {tab==='dashboard'&&<AdmissionWorkflowPipeline applications={applications} />}
      {tab==='dashboard'&&<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[['new','New Application'],['applications','All Applications'],['verification','Verification & Approval'],['payments','Admission Finance'],['enrollment','Enrollment & Student IDs']].map(([key,label])=><Link key={key} to={'/portal/admissions?tab='+key} className="border border-white/10 rounded-xl p-5 font-bold hover:border-red-500">{label}</Link>)}</div>}

      {tab==='enrollment'&&<AdmissionCredentialsCard
        issued={issuedCredentials}
        onDismiss={() => setIssuedCredentials(null)}
      />}

      {tab==='new'&&<AdmissionRegisterForm
        form={form}
        departments={metadata?.departments || []}
        registrationFeeInr={metadata?.registrationFeeInr || 15000}
        marksheetFile={marksheetFile}
        aadhaarFile={aadhaarFile}
        submitting={submitting}
        canCreate={canCreate}
        onChange={(field, val) => setForm((prev) => ({ ...prev, [field]: val }))}
        onFileChange={(kind, file) => {
          if (kind === 'marksheet') setMarksheetFile(file);
          if (kind === 'aadhaar') setAadhaarFile(file);
        }}
        onSubmit={handleRegisterAndPay}
        onSubmitAndPay={() => handleRegisterAndPay(null, 'pay')}
      />}

      {tab==='verification'&&<AdmissionReviewTable rows={applications.filter(a=>['APPLIED','DOCS_VERIFIED'].includes(a.status))} loading={loading} canEdit={canEdit} canApprove={canApprove} username={rbac?.username||JSON.parse(localStorage.getItem('user')||'{}').username} busy={busyAppId} onVerify={handleVerify} onApprove={handleApprove} onViewDocument={handleViewDocument}/>}
      {['applications','payments','enrollment'].includes(tab)&&<AdmissionApplicationsTable
        key={tab}
        view={tab}
        canCreate={canCreate}
        canApprove={canApprove}
        onFinalize={handleFinalize}
        applications={tab==='payments'?applications.filter(a=>['MERIT_APPROVED','PAYMENT_PENDING','ENROLLED'].includes(a.status)):tab==='enrollment'?applications.filter(a=>a.paymentStatus==='PAID'||a.enrolledStudentId):applications}
        loading={loading}
        canEdit={canEdit}
        busyAppId={busyAppId}
        onResumePayment={handleResumePayment}
        onRegenerateCode={handleRegenerateCode}
      />}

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
