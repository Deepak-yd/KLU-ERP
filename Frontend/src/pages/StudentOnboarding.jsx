import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Home } from 'lucide-react';
import API_BASE_URL from '../config';
import logo from '../picture/logo.png';
import OnboardingVerifyStep from '../components/onboarding/OnboardingVerifyStep.jsx';
import OnboardingLockedBanner from '../components/onboarding/OnboardingLockedBanner.jsx';
import OnboardingDetailsForm from '../components/onboarding/OnboardingDetailsForm.jsx';
import OnboardingSuccessCard from '../components/onboarding/OnboardingSuccessCard.jsx';

const emptyExtended = {
  gender: '', dateOfBirth: '', bloodGroup: '', nationality: 'Indian', motherTongue: '', category: '',
  currentAddress: '', permanentAddress: '', city: '', state: '', postalCode: '', country: 'India',
  alternatePhone: '', personalEmail: '', emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelation: '',
  nationalIdNumber: '', panNumber: '', passportNumber: '', abcId: '',
  fatherName: '', fatherPhone: '', fatherOccupation: '', motherName: '', motherPhone: '', guardianName: '', guardianPhone: '',
  tenthSchool: '', tenthBoard: '', tenthYear: '', tenthScore: '',
  twelfthCollege: '', twelfthBoard: '', twelfthYear: '', twelfthScore: '',
  highestDegree: '', specialization: '', previousInstitution: '',
};

const StudentOnboarding = () => {
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState('verify'); // verify | details | complete
  const [universityId, setUniversityId] = useState(() => searchParams.get('universityId') || '');
  const [verificationCode, setVerificationCode] = useState(() => searchParams.get('code') || '');
  const [verifiedData, setVerifiedData] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    newPassword: '',
    confirmPassword: '',
    extendedProfile: { ...emptyExtended },
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const uid = searchParams.get('universityId');
    const code = searchParams.get('code');
    if (uid) setUniversityId(uid);
    if (code) setVerificationCode(code);
  }, [searchParams]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/onboarding/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          universityId: universityId.trim(),
          verificationCode: verificationCode.trim(),
        }),
      });
      const text = await response.text();
      const data = text ? JSON.parse(text) : {};
      if (!response.ok) {
        throw new Error(data.message || 'Verification failed.');
      }
      setVerifiedData(data);
      setForm({
        name: data.name || '',
        email: data.email || data.extendedProfile?.personalEmail || '',
        phone: data.phone || '',
        newPassword: '',
        confirmPassword: '',
        extendedProfile: {
          ...emptyExtended,
          ...(data.extendedProfile || {}),
          personalEmail: data.extendedProfile?.personalEmail || data.email || '',
        },
      });
      setStep('details');
    } catch (err) {
      setError(err.message || 'Unable to verify University Register ID.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitDetails = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.newPassword || form.newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/onboarding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          universityId: verifiedData.universityId,
          verificationCode: verificationCode.trim(),
          name: form.name,
          email: form.email,
          phone: form.phone,
          newPassword: form.newPassword,
          extendedProfile: form.extendedProfile,
        }),
      });
      const text = await response.text();
      const data = text ? JSON.parse(text) : {};
      if (!response.ok) {
        throw new Error(data.message || 'Unable to complete student onboarding.');
      }
      setResult(data);
      setStep('complete');
    } catch (err) {
      setError(err.message || 'Unable to submit onboarding details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="spatial-scene min-h-screen bg-[#060609] text-white px-4 py-8 sm:py-12 relative overflow-hidden">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/login" className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 hover:bg-white/10 transition-colors">
            <img src={logo} alt="KL University" className="h-8 w-8 object-contain" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-red-400">KL University ERP</p>
              <p className="text-xs font-bold text-white">Student Self-Onboarding</p>
            </div>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white">
            <Home size={14} aria-hidden="true" />
            <span>Home</span>
          </Link>
        </div>

        <section className="glass rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8 shadow-2xl space-y-6">
          {step === 'verify' && (
            <OnboardingVerifyStep
              universityId={universityId}
              verificationCode={verificationCode}
              onChangeUniversityId={setUniversityId}
              onChangeVerificationCode={setVerificationCode}
              onSubmit={handleVerify}
              loading={loading}
              error={error}
            />
          )}

          {step === 'details' && (
            <>
              <OnboardingLockedBanner verified={verifiedData} />
              <OnboardingDetailsForm
                form={form}
                onChangeAccount={(field, val) => setForm((prev) => ({ ...prev, [field]: val }))}
                onChangeExtended={(field, val) =>
                  setForm((prev) => ({
                    ...prev,
                    extendedProfile: { ...prev.extendedProfile, [field]: val },
                  }))
                }
                onSubmit={handleSubmitDetails}
                onBack={() => {
                  setStep('verify');
                  setError('');
                }}
                submitting={loading}
                error={error}
              />
            </>
          )}

          {step === 'complete' && <OnboardingSuccessCard result={result} />}
        </section>
      </div>
    </main>
  );
};

export default StudentOnboarding;
