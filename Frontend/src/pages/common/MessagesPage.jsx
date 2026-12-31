import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Camera, Check, ChevronDown, Download, FileText, Image as ImageIcon, MessageCircle, Mic, Paperclip, RefreshCw, Search, Send, Users, Video, X, Square } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';
import API_BASE_URL from '../../config.js';
import { useRbac } from '../../context/RbacContext.jsx';

const LIMIT = 3500000;
const ACCEPT = '.png,.jpg,.jpeg,.gif,.webp,.mp4,.m4v,.mov,.webm,.m4a,.mp3,.ogg,.oga,.wav,.pdf,.docx,.xlsx,.pptx,.zip,.txt,.csv';
const api = '/api/messages';
const formatTime = (s) => s ? new Date(s).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '';
const formatSize = (n) => n >= 1000000 ? (n/1000000).toFixed(1)+' MB' : Math.max(1,Math.round(n/1000))+' KB';
const initials = (s='') => s.trim().split(/\s+/).slice(0,2).map(v=>v[0]?.toUpperCase()).join('') || '?';
const mediaKind = (t='') => t.startsWith('image/')?'image':t.startsWith('video/')?'video':t.startsWith('audio/')?'audio':'file';
const merge = (a,b) => [...new Map([...a,...b].map(x=>[x.id,x])).values()].sort((i,j)=>i.id-j.id);
const safeError = (e) => e?.message?.includes('JSON')?'The server is starting or unavailable. Try again shortly.':e?.message || 'Something went wrong.';
const button = 'inline-flex items-center justify-center rounded-xl p-2.5 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500 disabled:opacity-40 transition';

function Avatar({thread,person,size='h-11 w-11'}) {
  const course=thread?.kind==='COURSE';const name=person?.name||thread?.title||'';
  return <div className={`${size} shrink-0 rounded-2xl flex items-center justify-center text-sm font-bold ${course?'bg-red-500/15 text-red-400':'bg-indigo-500/15 text-indigo-300'}`}>{course?<BookOpen size={19}/>:initials(name)}</div>;
}

function AttachmentTile({file}) {
  const [url,setUrl]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const ref=useRef('');const controller=useRef(null);
  useEffect(()=>()=>{controller.current?.abort();if(ref.current)URL.revokeObjectURL(ref.current)},[]);
  const load=async(download=false)=>{
    if(busy)return;setBusy(true);setError('');
    try{
      let href=ref.current;
      if(!href){
        const ac=new AbortController();controller.current=ac;
        const response=await fetch(API_BASE_URL+api+'/attachments/'+file.id,{headers:{Authorization:'Bearer '+localStorage.getItem('token')},signal:ac.signal});
        if(!response.ok)throw Error('Attachment unavailable');
        href=URL.createObjectURL(await response.blob());ref.current=href;
      }
      if(download){const a=document.createElement('a');a.href=href;a.download=file.name;a.click();}
      else setUrl(href);
    }catch(e){if(e.name!=='AbortError')setError(safeError(e))}
    finally{setBusy(false)}
  };
  const kind=mediaKind(file.contentType);
  const Icon=kind==='image'?ImageIcon:kind==='video'?Video:kind==='audio'?Mic:FileText;
  return <div className="mt-2 max-w-full rounded-xl bg-black/15 border border-white/10 p-2.5">
    <div className="flex items-center gap-2 min-w-0"><Icon size={21} className="shrink-0"/><div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold">{file.name}</div><div className="text-[11px] opacity-70">{formatSize(file.size)}</div></div>
      {kind!=='file'&&!url&&<button onClick={()=>load()} disabled={busy} type="button" className="rounded-lg px-2 py-1 text-xs bg-white/10">{busy?'Loading':'View'}</button>}
      <button aria-label={'Download '+file.name} type="button" className={button} disabled={busy} onClick={()=>load(true)}><Download size={16}/></button>
    </div>
    {url&&kind==='image'&&<img src={url} alt={file.name} className="mt-2 max-h-72 max-w-full object-contain rounded-lg"/>}
    {url&&kind==='audio'&&<audio src={url} controls preload="metadata" className="mt-2 w-full max-w-64"/>}
    {url&&kind==='video'&&<video src={url} controls preload="metadata" playsInline className="mt-2 max-h-72 max-w-full rounded-lg"/>}
    {error&&<p className="text-xs mt-1 text-red-300">{error}</p>}
  </div>;
}
function typeFor(video){
  const list=video?['video/webm;codecs=vp8','video/mp4','video/webm']:['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'];
  return list.find(t=>window.MediaRecorder?.isTypeSupported(t));
}
function recordingFile(chunks,mime,video){
  const t=mime.split(';')[0]||(video?'video/webm':'audio/webm');
  const ext=t.includes('mp4')?(video?'mp4':'m4a'):t.includes('ogg')?'ogg':'webm';
  return new File(chunks,`${video?'video':'voice'}-${Date.now()}.${ext}`,{type:t});
}

function CaptureDialog({kind,onClose,onFile}) {
  const camera=kind==='camera';
  const stream=useRef(null), recorder=useRef(null), timer=useRef(null), preview=useRef(null), mounted=useRef(true);
  const [ready,setReady]=useState(false),[recording,setRecording]=useState(false),[seconds,setSeconds]=useState(0),[error,setError]=useState('');
  const stopTracks=()=>{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null};
  useEffect(()=>{
    mounted.current=true;let cancelled=false;
    (async()=>{try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera or microphone permission is unavailable in this browser.');
      const captured=await navigator.mediaDevices.getUserMedia(camera?{video:{width:{ideal:960},height:{ideal:540},facingMode:'environment'},audio:false}:{audio:true});
      if(cancelled||!mounted.current){captured.getTracks().forEach(t=>t.stop());return;}
      stream.current=captured;if(preview.current)preview.current.srcObject=captured;setReady(true);
    }catch(e){if(!cancelled&&mounted.current)setError('Permission denied or device unavailable. You can choose an existing file instead.')}})();
    return()=>{cancelled=true;mounted.current=false;clearInterval(timer.current);if(recorder.current?.state==='recording'){recorder.current.onstop=null;recorder.current.stop()}stopTracks()};
  },[camera]);
  const photo=()=>{
    const video=preview.current;if(!video?.videoWidth){setError('Wait for camera preview.');return;}
    const canvas=document.createElement('canvas');const scale=Math.min(1,1200/video.videoWidth);canvas.width=video.videoWidth*scale;canvas.height=video.videoHeight*scale;
    canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
    canvas.toBlob(blob=>{if(blob){onFile(new File([blob],`camera-${Date.now()}.jpg`,{type:'image/jpeg'}));onClose()}},'image/jpeg',.82);
  };
  const start=async()=>{
    if(!window.MediaRecorder||!stream.current){setError('Recording is unsupported in this browser.');return;}
    try{
      const mimeType=typeFor(camera);
      const r=new MediaRecorder(stream.current,{...(mimeType?{mimeType}:{}),...(camera?{videoBitsPerSecond:750000}:{audioBitsPerSecond:64000})});
      const chunks=[];recorder.current=r;r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      r.onstop=()=>{clearInterval(timer.current);if(!mounted.current)return;setRecording(false);const file=recordingFile(chunks,r.mimeType,camera);if(file.size>LIMIT){setError('Recording is larger than 3.5 MB. Try a shorter clip.');return;}if(file.size){onFile(file);onClose();}};
      r.start(200);setRecording(true);setSeconds(0);let n=0;timer.current=setInterval(()=>{n++;setSeconds(n);if(n>=(camera?15:45)&&r.state==='recording')r.stop()},1000);
    }catch(e){setError('Unable to start recording. Try choosing an existing file.')}
  };
  return <div role="dialog" aria-modal="true" aria-label={camera?'Camera':'Record voice message'} className="fixed inset-0 z-[100] bg-black/70 grid place-items-center p-4">
    <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 text-white shadow-2xl p-5 space-y-4">
      <div className="flex justify-between items-center"><h3 className="text-lg font-bold">{camera?'Camera':'Voice message'}</h3><button type="button" aria-label="Close capture" onClick={onClose} className={button}><X/></button></div>
      {camera?<video ref={preview} autoPlay playsInline muted className="w-full aspect-video rounded-2xl bg-black object-cover"/>:<div className="grid place-items-center h-36 rounded-2xl bg-slate-800"><Mic size={42} className={recording?'text-red-400 animate-pulse':'text-slate-400'}/><p className="text-sm">{recording?`Recording 0:${String(seconds).padStart(2,'0')}`:'Ready to record'}</p></div>}
      {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
      {recording&&camera&&<p className="text-sm text-red-300">Recording video · {seconds}s / 15s · silent camera clip</p>}
      <div className="flex flex-wrap gap-2">
        {camera&&!recording&&<button type="button" disabled={!ready} onClick={photo} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-bold text-sm disabled:opacity-40"><Camera size={18}/> Take photo</button>}
        <button type="button" disabled={!ready} onClick={()=>recording?recorder.current?.stop():start()} className="inline-flex items-center gap-2 rounded-xl bg-slate-700 px-4 py-3 font-semibold text-sm disabled:opacity-40">{recording?<><Square size={16}/> Stop recording</>:camera?<><Video size={18}/> Record video</>:<><Mic size={18}/> Record audio</>}</button>
        <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-white/15 px-3 py-3 text-sm">
          <Paperclip size={16}/> Choose file<input type="file" className="sr-only" accept={camera?'image/*,video/*':'audio/*'} onChange={e=>{if(e.target.files?.[0]){onFile(e.target.files[0]);onClose()}}}/>
        </label>
      </div>
      <p className="text-xs text-slate-400">Capture is attached as a draft. Nothing is sent until you press Send.</p>
    </div>
  </div>;
}

export default function MessagesPage() {
  const {suspended}=useRbac();
  const [searchParams,setSearchParams]=useSearchParams();const desiredChat=searchParams.get('chat');
  let ownUsername='';try{ownUsername=JSON.parse(localStorage.getItem('user')||'{}').username||''}catch{}
  const [threads,setThreads]=useState([]),[active,setActive]=useState(null),[messages,setMessages]=useState([]),[more,setMore]=useState(false),[loading,setLoading]=useState(true),[chatLoading,setChatLoading]=useState(false);
  const [query,setQuery]=useState(''),[results,setResults]=useState(null),[searchBusy,setSearchBusy]=useState(false),[filter,setFilter]=useState('ALL');
  const [draft,setDraft]=useState(''),[file,setFile]=useState(null),[sending,setSending]=useState(false),[error,setError]=useState(''),[capture,setCapture]=useState(null);
  const [memberPanel,setMemberPanel]=useState(false),[members,setMembers]=useState([]),[memberBusy,setMemberBusy]=useState(false);
  const activeRef=useRef(null),lastRef=useRef(0),readThroughRef=useRef(0),liveReadRef=useRef(null),msgEnd=useRef(null),fileInput=useRef(null),listBusy=useRef(false);
  const scroll=()=>requestAnimationFrame(()=>msgEnd.current?.scrollIntoView({block:'end',behavior:'instant'}));
  const reload=useCallback(async()=>{
    if(listBusy.current)return;listBusy.current=true;
    try{const data=await apiFetch(api+'/conversations');setThreads(data||[]);
      setActive(prev=>{if(!prev)return prev;const newer=(data||[]).find(t=>t.id===prev.id);return newer|| (prev.kind==='COURSE'?null:prev)});
    }catch(e){setError(safeError(e))}finally{setLoading(false);listBusy.current=false}
  },[]);
  useEffect(()=>{reload();const timer=setInterval(()=>{if(!document.hidden)reload()},18000);return()=>clearInterval(timer)},[reload]);
  const activate=useCallback((thread)=>{if(activeRef.current!==thread.id){setDraft('');setFile(null);setMemberPanel(false);setActive(thread);setError('')}},[]);
  const choose=useCallback((thread)=>{activate(thread);setSearchParams({chat:thread.id},{replace:true})},[activate,setSearchParams]);
  useEffect(()=>{if(!desiredChat){setActive(null);setMessages([]);}},[desiredChat]);
  useEffect(()=>{
    if(!desiredChat)return;
    if(active?.id===desiredChat)return;
    const item=threads.find(t=>t.id===desiredChat);
    if(item){activate(item);setFilter('ALL');return;}
    if(!loading){setActive(null);setMessages([]);setError('This conversation is no longer available.');setSearchParams({}, {replace:true});}
  },[desiredChat,threads,loading,active?.id,activate,setSearchParams]);
  useEffect(()=>{
    const onNotices=e=>{const counts=e.detail?.unreadByConversation||{};setThreads(prev=>prev.map(t=>({...t,unreadCount:Number(counts[t.id]||0)})));const key=activeRef.current;if(key&&counts[key])liveReadRef.current?.();const unknown=Object.keys(counts).some(k=>!threads.some(t=>t.id===k));if(unknown||Object.values(counts).some(n=>n>0))reload();};
    window.addEventListener('erp-chat-notices',onNotices);
    return()=>window.removeEventListener('erp-chat-notices',onNotices);
  },[threads,reload]);
  useEffect(()=>{
    const key=active?.id;if(!key){activeRef.current=null;liveReadRef.current=null;return;}
    activeRef.current=key;lastRef.current=0;readThroughRef.current=0;setMessages([]);setMore(false);setChatLoading(true);let cancelled=false;let busy=false;
    const controller=new AbortController();
    async function read(initial=false){
      if(busy||cancelled||(!initial&&document.hidden))return;
      busy=true;try{
        const data=await apiFetch(api+'/'+key+'/history'+(initial?'':'?after='+lastRef.current),{signal:controller.signal});
        if(cancelled||activeRef.current!==key)return;
        const rows=data?.messages||[];if(rows.length)lastRef.current=Math.max(lastRef.current,rows[rows.length-1].id);
        if(initial){setMessages(rows);setMore(Boolean(data.hasMore));scroll()}
        else if(rows.length){setMessages(prev=>merge(prev,rows));scroll()}
        // Mark only through the last message actually loaded in the visible chat.
        const through=lastRef.current;
        if(!document.hidden&&through>readThroughRef.current){
          try{const mark=await apiFetch(api+'/'+key+'/read',{method:'POST',body:JSON.stringify({throughMessageId:through}),signal:controller.signal});
            if(!cancelled&&activeRef.current===key){readThroughRef.current=through;setThreads(prev=>prev.map(t=>t.id===key?{...t,unreadCount:Number(mark?.unreadCount||0)}:t));window.dispatchEvent(new Event('erp-chat-notices-refresh'));}
          }catch{/* Read state retries on next history fetch. */}
        }
      }catch(e){if(!cancelled&&e.name!=='AbortError'){setError(safeError(e));if(/conversation is not available|Request failed \(403\)/i.test(e.message||'')){setMessages([]);setActive(null);setSearchParams({}, {replace:true});}}}
      finally{busy=false;if(!cancelled)setChatLoading(false)}
    }
    liveReadRef.current=()=>read(false);
    const onVisible=()=>{if(!document.hidden)read(false)};
    document.addEventListener('visibilitychange',onVisible);
    read(true);const t=setInterval(()=>read(false),4500);
    return()=>{cancelled=true;liveReadRef.current=null;controller.abort();clearInterval(t);document.removeEventListener('visibilitychange',onVisible)};
  },[active?.id]);
  const search=async(e)=>{e.preventDefault();if(!query.trim())return;setSearchBusy(true);setError('');
    try{setResults(await apiFetch(api+'/search?id='+encodeURIComponent(query.trim()))||[])}catch(e){setError(safeError(e))}finally{setSearchBusy(false)}
  };
  const older=async()=>{if(!messages.length||!active)return;const key=active.id;try{const data=await apiFetch(api+'/'+key+'/history?before='+messages[0].id);if(activeRef.current!==key)return;setMessages(prev=>merge(data.messages||[],prev));setMore(data.hasMore)}catch(e){setError(safeError(e))}};
  const selectFile=(f)=>{if(!f)return;if(f.size>LIMIT){setError('Attachment exceeds 3.5 MB. Choose a smaller file or short recording.');return;}setFile(f);setError('')};
  const send=async(e)=>{e.preventDefault();if(!active||sending||suspended||!active.writable||(!draft.trim()&&!file))return;const key=active.id;setSending(true);setError('');
    try{const body=new FormData();body.append('text',draft.trim());if(file)body.append('file',file);
      const row=await apiFetch(api+'/'+key+'/send',{method:'POST',body});
      if(activeRef.current===key){setMessages(prev=>merge(prev,[row]));setDraft('');setFile(null);scroll()}
      // Don't skip unseen incoming messages by moving the poll cursor after a send.
      await reload();
    }catch(e){setError(safeError(e))}finally{setSending(false)}
  };
  const openMembers=async()=>{if(!active)return;const k=active.id;setMemberPanel(true);setMemberBusy(true);
    try{const data=await apiFetch(api+'/'+k+'/members');if(activeRef.current===k)setMembers(data||[])}catch(e){setError(safeError(e))}finally{setMemberBusy(false)}};
  const directPerson=async(p)=>{try{const data=await apiFetch(api+'/search?id='+encodeURIComponent(p.username));if(data?.[0]){choose(data[0]);setMemberPanel(false)}}catch(e){setError(safeError(e))}};
  const visible=threads.filter(t=>filter==='ALL'||t.kind===filter);const writable=Boolean(active?.writable&&!suspended);
  return <div className="mx-auto max-w-[1500px] space-y-3 pb-4">
    <header className="flex items-center justify-between gap-2"><div><p className="text-[10px] font-black tracking-[.19em] uppercase text-red-500">Campus communication</p><h1 className="text-2xl md:text-3xl font-black">Messages</h1></div><button onClick={reload} className={button} aria-label="Refresh conversations"><RefreshCw size={19}/></button></header>
    {error&&<div role="alert" className="flex justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"><span>{error}</span><button type="button" aria-label="Dismiss error" onClick={()=>setError('')}><X size={16}/></button></div>}
    <div className="grid md:grid-cols-[minmax(230px,330px)_minmax(0,1fr)] overflow-hidden rounded-3xl border border-slate-500/20 min-h-[66vh] bg-white/[.035] shadow-sm">
      <aside className={`min-w-0 border-r border-slate-500/20 flex-col ${active?'hidden md:flex':'flex'}`}>
        <div className="p-4 space-y-3 border-b border-slate-500/20">
          <form onSubmit={search} className="flex items-center gap-1 rounded-xl border border-slate-500/25 bg-slate-500/5 pl-3 pr-1">
            <Search size={16} className="shrink-0 opacity-60"/><input aria-label="Search student or faculty ID" value={query} onChange={e=>{setQuery(e.target.value);setResults(null)}} placeholder="Search ID number" className="min-w-0 flex-1 bg-transparent outline-none py-3 text-sm" maxLength={160}/><button disabled={searchBusy||!query.trim()} title="Search" type="submit" className="rounded-lg bg-red-600 text-white px-3 py-2 text-xs font-bold disabled:opacity-50">{searchBusy?'…':'Find'}</button>
          </form>
          {results!==null&&<div className="rounded-xl border border-slate-500/20 p-2">{results.length?results.map(t=><button type="button" key={t.id} onClick={()=>{choose(t);setResults(null)}} className="flex items-center gap-2 w-full text-left rounded-lg p-2 hover:bg-slate-500/10"><Avatar thread={t} size="w-9 h-9"/><span className="min-w-0 flex-1"><span className="block font-semibold text-sm truncate">{t.title}</span><span className="text-xs opacity-60">{t.subtitle}</span></span><MessageCircle size={20} className="text-red-500"/></button>):<p className="p-2 text-sm opacity-60">No matching active user found.</p>}</div>}
          <div className="flex gap-1.5 text-xs font-semibold">{[['ALL','All'],['COURSE','Course groups'],['DIRECT','Direct']].map(([id,label])=><button key={id} onClick={()=>setFilter(id)} type="button" className={`rounded-full px-3 py-2 ${filter===id?'bg-red-600 text-white':'bg-slate-500/10 hover:bg-slate-500/20'}`}>{label}</button>)}</div>
        </div>
        <div className="max-h-[65vh] md:max-h-[75vh] overflow-y-auto space-y-0.5 p-2">
          {loading?<p className="p-4 text-sm opacity-60">Loading conversations…</p>:visible.length?visible.map(t=><button key={t.id} type="button" onClick={()=>choose(t)} className={`flex items-center gap-3 w-full min-w-0 text-left p-3 rounded-2xl transition ${active?.id===t.id?'bg-red-500/10 border border-red-500/30':'border border-transparent hover:bg-slate-500/10'}`}>
            <Avatar thread={t}/><span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="font-bold text-sm truncate flex-1">{t.title}</span>{t.unreadCount>0&&<span aria-label={t.unreadCount+' unread messages'} className="bg-red-600 text-white rounded-full px-1.5 py-0.5 text-[10px] font-bold shrink-0">{t.unreadCount>99?'99+':t.unreadCount}</span>}{t.lastAt&&<span className="text-[10px] opacity-50 shrink-0">{formatTime(t.lastAt)}</span>}</span><span className="block text-[11px] opacity-60 truncate">{t.subtitle}{t.kind==='COURSE'?` · ${t.memberCount} members`:''}</span><span className="text-xs opacity-70 block truncate mt-1">{t.lastMessage|| (t.kind==='COURSE'?'Course group':'Start a conversation')}</span></span>
          </button>):<div className="p-6 text-center text-sm opacity-60">No {filter==='COURSE'?'registered course groups':filter==='DIRECT'?'direct messages':'conversations'} yet.</div>}
        </div>
      </aside>
      {!active?<div className="hidden md:grid place-items-center text-center p-10"><div><MessageCircle size={52} className="mx-auto text-red-500/70 mb-5"/><h2 className="text-xl font-bold">Your campus conversations</h2><p className="mt-2 text-sm opacity-60 max-w-xs">Select a registered course group or search a student or faculty ID to start chatting.</p></div></div>:
      <section className="min-w-0 flex flex-col relative min-h-[66vh]">
        <div className="flex items-center gap-3 p-3 md:p-4 border-b border-slate-500/20">
          <button type="button" onClick={()=>{setActive(null);setMemberPanel(false);setSearchParams({}, {replace:true})}} className={button+' md:hidden'} aria-label="Back to conversations"><ArrowLeft size={19}/></button>
          <Avatar thread={active}/><div className="flex-1 min-w-0"><h2 className="text-sm md:text-base font-bold truncate">{active.title}</h2><p className="text-[11px] opacity-60 truncate">{active.subtitle}{active.kind==='COURSE'?` · ${active.memberCount} members`:''}</p></div>
          {active.kind==='COURSE'&&<button type="button" onClick={memberPanel?()=>setMemberPanel(false):openMembers} className={button} aria-label="View group members"><Users size={20}/></button>}
        </div>
        {memberPanel&&<div className="absolute top-[70px] right-2 left-2 sm:left-auto sm:w-80 z-10 rounded-2xl border border-slate-500/35 bg-slate-900 text-white shadow-2xl p-3">
          <div className="flex items-center justify-between p-2"><h3 className="font-bold text-sm">Course members · {members.length}</h3><button type="button" aria-label="Close members" onClick={()=>setMemberPanel(false)} className={button}><X size={17}/></button></div>
          <div className="max-h-80 overflow-y-auto">{memberBusy?<p className="p-3 text-sm opacity-70">Loading…</p>:members.map(p=><div key={p.id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-white/5"><Avatar person={p} size="w-8 h-8"/><div className="flex-1 min-w-0"><div className="text-sm font-semibold truncate">{p.name}</div><div className="text-xs opacity-60 truncate">{p.username} · {p.role}</div></div>{p.username!==ownUsername&&<button type="button" onClick={()=>directPerson(p)} aria-label={'Message '+p.name} className={button}><MessageCircle size={17}/></button>}</div>)}</div>
        </div>}
        <div className="flex-1 min-h-[300px] h-[52vh] md:h-[55vh] overflow-y-auto px-3 md:px-5 pt-4 space-y-3 bg-slate-500/[.035]">
          {more&&<div className="text-center"><button type="button" onClick={older} className="text-xs rounded-full bg-slate-500/10 px-3 py-1.5">Load older messages <ChevronDown size={12} className="inline rotate-180"/></button></div>}
          {chatLoading?<p className="text-center py-10 opacity-60 text-sm">Loading messages…</p>:!messages.length?<div className="text-center py-12"><MessageCircle size={33} className="mx-auto opacity-40"/><p className="mt-2 text-sm opacity-60">No messages yet. Say hello!</p></div>:messages.map(m=><div key={m.id} className={`flex items-end gap-2 ${m.mine?'justify-end':'justify-start'}`}>
            {!m.mine&&active.kind==='COURSE'&&<Avatar person={m.sender} size="w-8 h-8"/>}
            <div className={`max-w-[86%] md:max-w-[75%] min-w-0 rounded-2xl px-3 py-2.5 ${m.mine?'bg-red-600 text-white rounded-br-md':'bg-slate-500/15 rounded-bl-md'}`}>
              {!m.mine&&active.kind==='COURSE'&&<p className="text-[11px] font-bold text-red-400 mb-1">{m.sender.name} · {m.sender.role==='FACULTY'?'Faculty':'Student'}</p>}
              {m.text&&<p className="text-sm leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{m.text}</p>}
              {m.attachment&&<AttachmentTile file={m.attachment}/>}
              <p className="text-[10px] text-right opacity-65 mt-1 flex items-center gap-1 justify-end">{formatTime(m.createdAt)}{m.mine&&<Check size={12}/>}</p>
            </div>
          </div>)}
          <div ref={msgEnd}/>
        </div>
        {writable?<form onSubmit={send} className="border-t border-slate-500/20 p-2.5 md:p-3 space-y-2">
          {file&&<div className="flex items-center gap-2 rounded-xl p-2 bg-red-500/10 text-xs"><Paperclip size={16}/><span className="flex-1 truncate">{file.name} ({formatSize(file.size)})</span><button aria-label="Remove attachment" type="button" onClick={()=>setFile(null)}><X size={16}/></button></div>}
          <div className="flex items-end gap-1 min-w-0">
            <input ref={fileInput} type="file" accept={ACCEPT} className="hidden" onChange={e=>{selectFile(e.target.files?.[0]);e.target.value=''}}/>
            <button aria-label="Attach file, image, audio or video" type="button" className={button} disabled={sending} onClick={()=>fileInput.current?.click()}><Paperclip size={20}/></button>
            <button aria-label="Open camera" type="button" className={button} disabled={sending} onClick={()=>setCapture('camera')}><Camera size={20}/></button>
            <button aria-label="Record audio" type="button" className={button} disabled={sending} onClick={()=>setCapture('voice')}><Mic size={20}/></button>
            <textarea aria-label="Write a message" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} rows={1} placeholder="Type a message..." onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send(e)}}} className="flex-1 min-w-0 text-sm rounded-xl border border-slate-500/25 bg-slate-500/5 px-3 py-3 outline-none resize-none focus:border-red-500/70"/>
            <button type="submit" aria-label="Send message" disabled={sending||!draft.trim()&&!file} className="h-11 w-11 shrink-0 rounded-xl bg-red-600 hover:bg-red-700 text-white grid place-items-center disabled:opacity-40"><Send size={19}/></button>
          </div>
          <p className="text-[10px] opacity-50 pl-2">Files up to 3.5 MB · Messages update while chat is open.</p>
        </form>:<div className="border-t border-slate-500/20 p-4 text-center text-sm opacity-60">This conversation is read-only.</div>}
      </section>}
    </div>
    {capture&&<CaptureDialog kind={capture} onClose={()=>setCapture(null)} onFile={selectFile}/>}
  </div>;
}
