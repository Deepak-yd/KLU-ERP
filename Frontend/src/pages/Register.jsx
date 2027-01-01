import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowLeft } from 'lucide-react';
import API_BASE_URL from '../config';
import logo from '../picture/logo.png';

const roles = [['STUDENT','Student'],['FACULTY','Faculty'],['WARDEN','Warden'],['ADMISSION','Admission Desk']];
const field = 'block w-full min-w-0 rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-base text-white focus:outline-none focus:border-red-500';
const button = 'min-h-11 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50';
const initial = { applicantName:'', email:'', phone:'', department:'', admissionYear:new Date().getFullYear(), admissionType:'12TH', tenthMarks:'', twelfthMarks:'', entranceScore:'', appointmentReference:'' };

async function publicRequest(path, body) {
  const response=await fetch(API_BASE_URL+path, {method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(data?.message||'Unable to complete the request. The server may be starting; please try again.');
  if(!data)throw new Error('The ERP server returned an unexpected response. Please try again shortly.');
  return data;
}
const Field = ({label,children}) => <label className="block min-w-0 space-y-1.5 text-sm font-semibold text-slate-200">{label}{children}</label>;

export default function Register() {
  const [role,setRole]=useState('STUDENT'),[mode,setMode]=useState('apply'),[form,setForm]=useState(initial);
  const [options,setOptions]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[receipt,setReceipt]=useState(null);
  const [activation,setActivation]=useState({reference:'',code:'',password:'',confirm:''});
  useEffect(()=>{publicRequest('/api/auth/registration/options').then(setOptions).catch(e=>setError(e.message));},[]);
  const update=(key,value)=>setForm(old=>({...old,[key]:value}));
  const input=(key,props={})=><input className={field} value={form[key]} onChange={e=>update(key,e.target.value)} {...props}/>;
  async function submit(e) {
    e.preventDefault();setError('');setBusy(true);
    try {
      const common={applicantName:form.applicantName,email:form.email,phone:form.phone};
      const data=role==='STUDENT'?{...common,department:form.department,admissionYear:Number(form.admissionYear),admissionType:form.admissionType,tenthMarks:form.tenthMarks,twelfthMarks:form.twelfthMarks,entranceScore:form.entranceScore===''?null:Number(form.entranceScore)}:{...common,role,department:role==='FACULTY'?form.department:null,appointmentReference:form.appointmentReference};
      setReceipt(await publicRequest('/api/auth/registration/'+(role==='STUDENT'?'student':'staff'),data));
      setForm(initial);
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  async function activate(e){
    e.preventDefault();setError('');
    if(activation.password!==activation.confirm){setError('Passwords do not match.');return}
    setBusy(true);
    try {setReceipt(await publicRequest('/api/auth/registration/activate-staff',{reference:activation.reference.trim(),code:activation.code.trim(),password:activation.password}));setActivation({reference:'',code:'',password:'',confirm:''});}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const changeMode=(value)=>{setMode(value);setError('');setReceipt(null)};
  return <div className="spatial-scene login-polish min-h-[100dvh] bg-[#050507] text-white p-3 sm:p-8 flex items-center justify-center">
    <div className="w-full max-w-3xl mx-auto">
      <Link to="/login" className="inline-flex items-center gap-2 text-sm text-slate-300 mb-5"><ArrowLeft size={17}/> Back to sign in</Link>
      <section className="glass rounded-3xl p-5 sm:p-9 min-w-0 space-y-5">
        <div className="flex gap-3 items-center"><img src={logo} alt="KL University logo" className="w-12 h-12 object-contain shrink-0"/><h1 className="text-2xl font-black">{mode==='apply'?'Register':'Activate staff account'}</h1></div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>changeMode('apply')} className={mode==='apply'?button:'rounded-xl border px-4 py-3 text-sm'}>Apply</button><button type="button" onClick={()=>changeMode('activate')} className={mode==='activate'?button:'rounded-xl border px-4 py-3 text-sm'}>Activate staff account</button><Link className="rounded-xl border px-4 py-3 text-sm" to="/student-onboarding">Activate student account</Link></div>
        {error&&<p role="alert" className="rounded-xl border border-red-500/40 bg-red-600/10 p-3 text-sm text-red-300">{error}</p>}
        {receipt?<div role="status" className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <h2 className="flex gap-2 font-bold text-emerald-300"><CheckCircle2/> {receipt.status==='ACTIVATED'?'Account activated':'Application submitted'}</h2>
          {receipt.username?<><p>Username: <strong className="break-all">{receipt.username}</strong></p><Link to="/login" className={button+' inline-block'}>Sign in</Link></>:<><p>Application reference: <strong className="break-all">{receipt.reference}</strong></p><p className="text-sm text-slate-300">Keep this reference. The university office will review your application before account activation.</p><Link to="/login" className={button+' inline-block'}>Return to sign in</Link></>}
        </div>:mode==='activate'?<form onSubmit={activate} className="space-y-4">
          {[['reference','Application reference','text'],['code','Activation code','text'],['password','New password','password'],['confirm','Confirm password','password']].map(([key,label,type])=><Field key={key} label={label}><input className={field} required type={type} autoComplete={type==='password'?'new-password':'off'} value={activation[key]} onChange={e=>setActivation(old=>({...old,[key]:e.target.value}))} minLength={type==='password'?12:undefined} maxLength={type==='password'?72:80}/></Field>)}
          <button className={button+' w-full'} disabled={busy}>{busy?'Activating…':'Activate account'}</button>
        </form>:<form onSubmit={submit} className="space-y-4">
          <Field label="Role"><select value={role} className={field} onChange={e=>{setRole(e.target.value);setError('')}}>{roles.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">{input('applicantName',{required:true,maxLength:120,autoComplete:'name'})}</Field>
            <Field label="Email">{input('email',{type:'email',required:true,maxLength:180,autoComplete:'email'})}</Field>
            <Field label="Phone">{input('phone',{type:'tel',required:true,maxLength:40,autoComplete:'tel'})}</Field>
            {['STUDENT','FACULTY'].includes(role)&&<Field label="Department"><select className={field} required value={form.department} onChange={e=>update('department',e.target.value)}><option value="">Select department</option>{(options?.departments||[]).map(d=><option key={d}>{d}</option>)}</select></Field>}
          </div>
          {role==='STUDENT'?<div className="grid gap-4 sm:grid-cols-2">
            <Field label="Admission year">{input('admissionYear',{type:'number',min:2000,max:2099,required:true})}</Field>
            <Field label="Admission type"><select className={field} value={form.admissionType} onChange={e=>update('admissionType',e.target.value)}>{(options?.admissionTypes||['12TH','JEE','MANAGEMENT']).map(t=><option key={t}>{t}</option>)}</select></Field>
            <Field label="10th marks">{input('tenthMarks',{required:true,maxLength:40,placeholder:'e.g. 85%'})}</Field>
            <Field label="12th marks">{input('twelfthMarks',{required:true,maxLength:40,placeholder:'e.g. 90%'})}</Field>
            <Field label="Entrance score (optional)">{input('entranceScore',{type:'number',min:0,step:'any'})}</Field>
          </div>:<Field label="Appointment / eligibility reference"><textarea className={field} required maxLength={500} rows={3} value={form.appointmentReference} onChange={e=>update('appointmentReference',e.target.value)} placeholder="Staff appointment reference or reason for requesting this role"/></Field>}
          <p className="text-xs text-slate-300">Account access is granted only after review and approval. Do not include passwords or government ID numbers.</p>
          <button className={button+' w-full'} disabled={busy||!options}>{busy?'Submitting…':'Submit application'}</button>
        </form>}
      </section>
    </div>
  </div>;
}
