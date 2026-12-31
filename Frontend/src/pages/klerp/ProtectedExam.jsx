import React, {useCallback,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Camera,Mic,ShieldCheck,Maximize2,AlertTriangle,Clock,CheckCircle2,LogOut} from 'lucide-react';
import {apiFetch} from '../../utils/api';
const action='rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-40';
const secondary='rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40';
const activeTrack=(stream,kind)=>Boolean(stream?.getTracks().find(t=>t.kind===kind&&t.readyState==='live'&&t.enabled&&!t.muted));
const clockText=(seconds)=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
const blockedKey=e=>((e.ctrlKey||e.metaKey)&&['c','v','x','r','l','t','w','n','p','s','o','u','j','h'].includes(e.key.toLowerCase()))||['F5','F11','F12','PrintScreen'].includes(e.key)||(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key))||((e.ctrlKey||e.metaKey)&&e.shiftKey&&['i','j'].includes(e.key.toLowerCase()));
export default function ProtectedExam({quiz,onClose,onSubmitted}){
 const base='/api/academic/quizzes/'+quiz.id;
 const [phase,setPhase]=useState('preflight'),[consent,setConsent]=useState(false),[stream,setStream]=useState(null),[devices,setDevices]=useState({camera:false,microphone:false}),[deviceBusy,setDeviceBusy]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[exam,setExam]=useState(null),[answers,setAnswers]=useState([]),[flagged,setFlagged]=useState(0),[fullscreen,setFullscreen]=useState(Boolean(document.fullscreenElement)),[focused,setFocused]=useState(!document.hidden&&document.hasFocus()),[remaining,setRemaining]=useState(null),[lastSaved,setLastSaved]=useState(null),[connectionError,setConnectionError]=useState(false),[result,setResult]=useState(null);
 const video=useRef(null),streamRef=useRef(null),alive=useRef(true),active=useRef(false),complete=useRef(false),answerRef=useRef([]),offset=useRef(0),deadline=useRef(0),lastEvents=useRef({}),savePromise=useRef(null),submitting=useRef(false),finishRef=useRef(null),sendRef=useRef(null),phaseRef=useRef(phase);
 phaseRef.current=phase;
 const post=(path,body,options={})=>apiFetch(base+path,{method:'POST',body:JSON.stringify(body),...options});
 const stopDevices=useCallback(()=>{streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;if(alive.current){setStream(null);setDevices({camera:false,microphone:false});}},[]);
 const exitFullscreen=useCallback(()=>{if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});},[]);
 const setFlags=(data)=>{if(alive.current&&Number.isFinite(data?.flaggedEvents))setFlagged(old=>Math.max(old,data.flaggedEvents));};
 const logEvent=useCallback((type,keepalive=false)=>{
  if(!active.current||complete.current)return Promise.resolve();
  const now=Date.now();if(now-(lastEvents.current[type]||0)<1500)return Promise.resolve();
  lastEvents.current[type]=now;
  return post('/events',{type},{keepalive}).then(setFlags).catch(()=>{if(alive.current)setConnectionError(true);});
 },[base]);
 useEffect(()=>{alive.current=true;const app=document.getElementById('root'),previous=document.activeElement,overflow=document.body.style.overflow;if(app)app.inert=true;document.body.style.overflow='hidden';return()=>{alive.current=false;active.current=false;stopDevices();exitFullscreen();if(app)app.inert=false;document.body.style.overflow=overflow;previous?.focus?.();};},[stopDevices,exitFullscreen]);
 useEffect(()=>{if(video.current&&stream)video.current.srcObject=stream;},[stream,phase]);
 const requestDevices=async()=>{
  if(!consent&&phaseRef.current==='preflight'){setError('Please read and accept the exam conditions first.');return;}
  setDeviceBusy(true);setError('');
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw new Error('Camera and microphone require a supported browser and HTTPS.');
   const newStream=await navigator.mediaDevices.getUserMedia({video:true,audio:true});
   if(!alive.current){newStream.getTracks().forEach(t=>t.stop());return;}
   // Keep old tracks until replacement permission succeeds.
   streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=newStream;setStream(newStream);
   setDevices({camera:activeTrack(newStream,'video'),microphone:activeTrack(newStream,'audio')});
  }catch(e){if(alive.current)setError(e.name==='NotAllowedError'?'Camera or microphone permission was denied. Allow both in browser site settings and retry.':e.message||'Camera or microphone could not start. Check that both devices are available.');}
  finally{if(alive.current)setDeviceBusy(false);}
 };
 const requestFull=async()=>{
  if(document.fullscreenElement)return true;
  if(!document.documentElement.requestFullscreen)throw new Error('This browser does not support fullscreen exams. Use a supported desktop browser.');
  await document.documentElement.requestFullscreen();
  return Boolean(document.fullscreenElement);
 };
 const start=async()=>{
  if(!consent||!activeTrack(streamRef.current,'video')||!activeTrack(streamRef.current,'audio')){setError('Complete the consent and camera/microphone checks.');return;}
  if(busy)return;setBusy(true);setError('');
  try{
   if(!await requestFull())throw new Error('Fullscreen is required to enter the exam.');
   const data=await post('/start',{consent:true,fullscreenReady:true,cameraReady:activeTrack(streamRef.current,'video'),microphoneReady:activeTrack(streamRef.current,'audio')});
   if(!alive.current)return;
   if(data.attempt){finishRef.current(data.attempt);return;}
   offset.current=Date.parse(data.serverNow)-Date.now();deadline.current=Date.parse(data.deadline);
   setExam(data);setAnswers(data.answers);answerRef.current=data.answers;setFlagged(data.flaggedEvents||0);setRemaining(Math.max(0,Math.ceil((deadline.current-Date.now()-offset.current)/1000)));
   complete.current=false;active.current=true;setFullscreen(Boolean(document.fullscreenElement));setFocused(!document.hidden&&document.hasFocus());setPhase('exam');if(!document.fullscreenElement)logEvent('FULLSCREEN_EXIT');if(!activeTrack(streamRef.current,'video')||!activeTrack(streamRef.current,'audio'))logEvent('MEDIA_INTERRUPTED');
  }catch(e){setError(e.message||'Unable to start exam.');exitFullscreen();}
  finally{if(alive.current)setBusy(false);}
 };
 const finish=useCallback((attempt)=>{
  if(complete.current)return;complete.current=true;active.current=false;setResult(attempt);setPhase('result');setError('');setConnectionError(false);stopDevices();exitFullscreen();onSubmitted?.(attempt);
 },[exitFullscreen,stopDevices,onSubmitted]);
 finishRef.current=finish;
 const saveDraft=useCallback((keepalive=false)=>{
  if(!active.current||complete.current||submitting.current)return Promise.resolve();
  if(savePromise.current)return savePromise.current;
  const snapshot=[...answerRef.current];
  const promise=apiFetch(base+'/draft',{method:'PUT',body:JSON.stringify({answers:snapshot}),keepalive}).then(data=>{
   if(!alive.current)return;
   setConnectionError(false);setLastSaved(new Date());
   if(data?.serverNow){offset.current=Date.parse(data.serverNow)-Date.now();}
   setFlags(data);if(data.attempt)finishRef.current(data.attempt);
  }).catch(()=>{if(alive.current)setConnectionError(true);}).finally(()=>{if(savePromise.current===promise)savePromise.current=null;});
  savePromise.current=promise;return promise;
 },[base]);
 const submit=useCallback(async(reason='normal')=>{
  if(!active.current||complete.current||submitting.current)return;
  if(reason==='normal'&&answerRef.current.some(x=>x<0)&&!window.confirm('Some questions are unanswered. Submit anyway?'))return;
  submitting.current=true;setBusy(true);setError('');
  try{
   if(reason==='early')await logEvent('EARLY_EXIT');
   if(savePromise.current)await savePromise.current;
   if(complete.current)return;
   const attempt=await post('/submit',{answers:[...answerRef.current]});
   if(alive.current)finishRef.current(attempt);
  }catch(e){if(alive.current){setError(e.message||'Submission not confirmed. Retry when connected.');setConnectionError(true);}}
  finally{submitting.current=false;if(alive.current)setBusy(false);}
 },[base,logEvent]);
 sendRef.current=submit;
 useEffect(()=>{
  if(!stream)return;
  const probe=()=>{
   const state={camera:activeTrack(streamRef.current,'video'),microphone:activeTrack(streamRef.current,'audio')};
   setDevices(prev=>{if(prev.camera===state.camera&&prev.microphone===state.microphone)return prev;if(active.current&&(prev.camera&&!state.camera||prev.microphone&&!state.microphone))logEvent('MEDIA_INTERRUPTED');return state;});
  };
  probe();const tick=setInterval(probe,500);
  stream.getTracks().forEach(t=>{t.addEventListener('ended',probe);t.addEventListener('mute',probe);t.addEventListener('unmute',probe);});
  return()=>{clearInterval(tick);stream.getTracks().forEach(t=>{t.removeEventListener('ended',probe);t.removeEventListener('mute',probe);t.removeEventListener('unmute',probe);});};
 },[stream,logEvent]);
 useEffect(()=>{
  const onFull=()=>{const value=Boolean(document.fullscreenElement);setFullscreen(value);if(active.current&&!value){logEvent('FULLSCREEN_EXIT');saveDraft(true);}};
  document.addEventListener('fullscreenchange',onFull);return()=>document.removeEventListener('fullscreenchange',onFull);
 },[logEvent,saveDraft]);
 useEffect(()=>{
  if(phase!=='exam')return;
  const visibility=()=>{setFocused(!document.hidden&&document.hasFocus());if(document.hidden){logEvent('TAB_HIDDEN',true);saveDraft(true);}};
  const blur=()=>{setFocused(false);logEvent('WINDOW_BLUR');saveDraft(true);};const focus=()=>setFocused(!document.hidden&&document.hasFocus());
  const key=e=>{if(blockedKey(e)){e.preventDefault();e.stopPropagation();logEvent('SHORTCUT_BLOCKED');}};
  const menu=e=>{e.preventDefault();logEvent('CONTEXT_MENU');};
  const clipboard=e=>{e.preventDefault();logEvent('SHORTCUT_BLOCKED');};
  const leave=e=>{if(active.current&&!complete.current){logEvent('PAGE_EXIT',true);saveDraft(true);e.preventDefault();e.returnValue='';}};
  const hide=()=>{if(active.current&&!complete.current){logEvent('PAGE_EXIT',true);saveDraft(true);}};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);window.addEventListener('focus',focus);
  window.addEventListener('keydown',key,true);document.addEventListener('contextmenu',menu,true);
  ['copy','paste','cut'].forEach(t=>document.addEventListener(t,clipboard,true));window.addEventListener('beforeunload',leave);window.addEventListener('pagehide',hide);
  const timer=setInterval(()=>{
   const value=Math.max(0,Math.ceil((deadline.current-Date.now()-offset.current)/1000));setRemaining(value);if(value===0)sendRef.current('timeout');
  },1000);
  const heartbeat=setInterval(()=>saveDraft(),8000);
  return()=>{clearInterval(timer);clearInterval(heartbeat);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);window.removeEventListener('focus',focus);window.removeEventListener('keydown',key,true);document.removeEventListener('contextmenu',menu,true);['copy','paste','cut'].forEach(t=>document.removeEventListener(t,clipboard,true));window.removeEventListener('beforeunload',leave);window.removeEventListener('pagehide',hide);};
 },[phase,logEvent,saveDraft]);
 useEffect(()=>{if(phase!=='exam')return;const id=setTimeout(()=>saveDraft(),350);return()=>clearTimeout(id);},[answers,phase,saveDraft]);
 const choose=(i,j)=>{const next=[...answerRef.current];next[i]=j;answerRef.current=next;setAnswers(next);};
 const connected=devices.camera&&devices.microphone;
 const locked=phase==='exam'&&(!fullscreen||!focused||!connected||remaining===0);
 const resumeFullscreen=async()=>{setError('');try{await requestFull();setFullscreen(Boolean(document.fullscreenElement));setFocused(!document.hidden&&document.hasFocus());}catch(e){setError(e.message||'Unable to return to fullscreen.');}};
 const emergency=()=>{if(window.confirm('End this exam now and submit the current answers? This action is recorded.'))submit('early');};
 const offlineExit=()=>{if(window.confirm('Submission is not confirmed. Leave for safety? Only answers already saved to the server will count when the deadline expires.')){logEvent('EARLY_EXIT',true);active.current=false;stopDevices();exitFullscreen();onClose();}};
 const preview=<div className="rounded-xl border border-white/15 bg-slate-950 p-3 space-y-3"><video ref={video} autoPlay muted playsInline className="w-full aspect-video object-cover rounded-lg bg-black/70" aria-label="Local camera preview"/><div className="flex flex-wrap gap-2 text-xs"><span className={'inline-flex items-center gap-1 '+(devices.camera?'text-emerald-400':'text-amber-300')}><Camera size={14}/>Camera {devices.camera?'on':'off'}</span><span className={'inline-flex items-center gap-1 '+(devices.microphone?'text-emerald-400':'text-amber-300')}><Mic size={14}/>Mic {devices.microphone?'on':'off'}</span></div></div>;
 return createPortal(<div role="dialog" aria-modal="true" aria-label={quiz.title+' protected exam'} className="fixed inset-0 z-[10000] bg-slate-950 text-white overflow-y-auto">
  {phase==='preflight'?<div className="max-w-4xl mx-auto px-5 py-8 md:py-12 space-y-5">
   <div className="flex items-center gap-3"><div className="bg-red-600/20 text-red-400 rounded-xl p-3"><ShieldCheck size={26}/></div><div><p className="text-red-400 uppercase font-black tracking-widest text-xs">Exam browser · Device check</p><h2 className="text-2xl md:text-3xl font-black">{quiz.title}</h2><p className="text-sm text-slate-400">{quiz.courseCode} · {quiz.sectionCode} · {quiz.durationMinutes} minutes</p></div></div>
   <div className="rounded-2xl border border-white/10 bg-white/[.03] p-5 space-y-3"><h3 className="font-bold">Before you enter</h3><ul className="list-disc pl-5 text-sm text-slate-300 space-y-2"><li>Allow your camera and microphone; both remain active on this device until submission or emergency exit.</li><li>Remain in fullscreen. Tab changes, loss of focus, fullscreen exits, interrupted devices and blocked shortcuts are reported to the assigned faculty as review events, not automatic misconduct findings.</li><li>Answers are saved to the server; time continues if you disconnect. At the deadline the last saved answers count.</li><li>No camera or microphone recording, upload or remote video feed is implemented. A web browser cannot disable operating-system shortcuts or prevent emergency exit.</li></ul><label className="flex items-start gap-3 text-sm p-3 rounded-xl bg-slate-900"><input type="checkbox" autoFocus checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1"/>I have read the conditions and consent to enabling my camera and microphone and reporting exam-control events.</label></div>
   <div className="grid md:grid-cols-2 gap-4">{preview}<div className="rounded-2xl border border-white/10 p-4 flex flex-col justify-center gap-3"><button className={secondary} disabled={!consent||deviceBusy||busy} onClick={requestDevices}>{deviceBusy?'Waiting for browser permission…':connected?'Check devices again':'Allow camera and microphone'}</button><button className={action} disabled={!consent||!connected||busy} onClick={start}>{busy?'Entering examination…':quiz.progress?'Resume exam in fullscreen':'Enter exam in fullscreen'}</button><button className="text-slate-400 text-sm" disabled={busy} onClick={onClose}>Cancel before entering</button></div></div>
   {error&&<p role="alert" className="p-3 rounded-xl bg-red-500/15 text-red-200">{error}</p>}
  </div>:phase==='exam'?<div className="max-w-6xl mx-auto px-3 md:px-6 space-y-4 pb-8">
    <header className="sticky top-0 z-20 bg-slate-950/95 border-b border-white/10 py-4 flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-bold text-red-400 tracking-wide uppercase flex gap-2 items-center"><ShieldCheck size={16}/>Exam browser</div><h2 className="font-bold text-lg">{quiz.title}</h2></div><div className="flex gap-3 items-center"><div className={'rounded-xl px-4 py-2 bg-white/5 border border-white/10 flex items-center gap-2 font-mono font-bold '+(remaining<60?'text-red-400':'text-emerald-300')}><Clock size={16}/>{clockText(remaining??0)}</div><div className="text-xs text-slate-400">Answered {answers.filter(x=>x>=0).length}/{exam.questions.length}<br/>Flags: {flagged}</div></div></header>
    <div className="grid md:grid-cols-[1fr_260px] gap-4"><main className="space-y-4">
      {locked&&<div role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2"><div className="font-bold text-amber-300 flex gap-2 items-center"><AlertTriangle size={18}/>{remaining===0?'Time expired; submitting saved answers':'Exam controls interrupted'}</div><p className="text-sm text-slate-300">{remaining!==0?'Return to fullscreen, restore both devices and focus the exam to continue. Your time continues.':'Wait for confirmation, or retry submission if your connection failed.'}</p>{remaining!==0&&<div className="flex flex-wrap gap-2">{!fullscreen&&<button className={secondary} onClick={resumeFullscreen}><Maximize2 className="inline mr-2" size={15}/>Return to fullscreen</button>}{!connected&&<button className={secondary} disabled={deviceBusy} onClick={requestDevices}>Restore camera and microphone</button>}{fullscreen&&!focused&&<button className={secondary} onClick={()=>{window.focus();setFocused(!document.hidden&&document.hasFocus());}}>Focus exam</button>}</div>}</div>}
      {error&&<p role="alert" className="p-3 rounded-xl bg-red-500/15 text-red-200">{error}</p>}
      {exam.questions.map((q,i)=><fieldset key={i} disabled={locked||busy} className="rounded-2xl border border-white/10 bg-white/[.03] p-4 disabled:opacity-50"><legend className="font-bold p-2">{i+1}. {q.prompt}</legend>{q.options.map((option,j)=><label key={j} className={'flex gap-3 p-3 rounded-xl border my-2 cursor-pointer '+(answers[i]===j?'border-red-500/70 bg-red-500/10':'border-white/10')}><input type="radio" name={'secure-question-'+i} checked={answers[i]===j} onChange={()=>choose(i,j)}/><span>{option}</span></label>)}</fieldset>)}
      <div className="flex flex-wrap gap-3"><button className={action} disabled={busy} onClick={()=>submit(remaining===0?'timeout':'normal')}>{busy?'Submitting…':remaining===0?'Retry submission':'Submit exam'}</button><button className={secondary} disabled={busy} onClick={emergency}><LogOut className="inline mr-2" size={15}/>Emergency end and submit</button>{connectionError&&<button className={secondary} disabled={busy} onClick={offlineExit}>Exit safely without confirmation</button>}</div>
    </main><aside className="space-y-3 md:sticky md:top-24 self-start">{preview}<div className="text-xs p-3 rounded-xl border border-white/15 space-y-2 text-slate-300"><div className={fullscreen?'text-emerald-300':'text-amber-300'}>Fullscreen: {fullscreen?'active':'interrupted'}</div><div className={focused?'text-emerald-300':'text-amber-300'}>Exam focus: {focused?'active':'interrupted'}</div><div>{connectionError?'Connection interrupted; waiting to sync':lastSaved?'Answers saved '+lastSaved.toLocaleTimeString():'Saving answers…'}</div><p className="text-slate-500">Device preview is local; no recording is sent to the server.</p></div></aside></div>
   </div>:<div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4"><CheckCircle2 className="text-emerald-400 mx-auto" size={52}/><h2 className="text-3xl font-black">Exam submitted</h2><p className="text-slate-300">Your server-confirmed score is {result?.score}/{result?.maxScore}. Camera and microphone have been stopped.</p><button className={action} onClick={onClose}>Return to assessments</button></div>}
 </div>,document.body);
}
