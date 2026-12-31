import React, {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocation,useNavigate} from 'react-router-dom';
import {MessageSquare, ArrowRight, X, RefreshCw} from 'lucide-react';
import {apiFetch} from '../../utils/api.js';

const empty={unreadCount:0,unreadByConversation:{},notifications:[],revision:null,hasMore:false};
const endpoint='/api/messages/notifications';
const chatUrl=key=>'/portal/messages?chat='+encodeURIComponent(key);
const number=(value)=>Number.isFinite(Number(value))?Number(value):0;
const examActive=()=>Boolean(document.getElementById('root')?.inert||document.querySelector('[role="dialog"][aria-label$="protected exam"]'));
const time=stamp=>stamp?new Date(stamp).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
const countLabel=n=>n>99?'99+':String(n);

/** A separate live campus-message feed; ordinary ERP activity notifications stay unchanged. */
export default function ChatNotifications(){
  const [inbox,setInbox]=useState(empty),[open,setOpen]=useState(false),[toasts,setToasts]=useState([]),[older,setOlder]=useState([]),[olderMore,setOlderMore]=useState(false),[olderBusy,setOlderBusy]=useState(false),[paused,setPaused]=useState(false);
  const trigger=useRef(null),panel=useRef(null),refreshRef=useRef(null),locationRef=useRef(null),toastTimers=useRef(new Map()),currentInbox=useRef(empty),olderGeneration=useRef(0);
  const navigate=useNavigate(),location=useLocation();locationRef.current=location;
  const dismiss=id=>{clearTimeout(toastTimers.current.get(id));toastTimers.current.delete(id);setToasts(list=>list.filter(item=>item.id!==id));};
  const closeToasts=()=>{for(const timer of toastTimers.current.values())clearTimeout(timer);toastTimers.current.clear();setToasts([]);};
  const leaveFor=path=>{if(examActive())return;setOpen(false);closeToasts();navigate(path);};
  useEffect(()=>{
    let disposed=false,epoch=0,tickTimer=null,request=null,revision=null,fallbackUntil=0,initial=true,highWater=0,wasBlocked=false;
    const blocked=()=>document.hidden||examActive();
    const stop=()=>{epoch++;clearTimeout(tickTimer);request?.abort();request=null;};
    const addToasts=items=>{
      if(blocked())return;
      const current=locationRef.current,activeChat=current?.pathname==='/portal/messages'?new URLSearchParams(current.search).get('chat'):null;
      const fresh=items.filter(item=>item.conversationKey!==activeChat);
      if(!fresh.length)return;
      // Every message has a persistent notice and exact unread count. Keep the
      // transient toast stack small; older messages remain in the inbox.
      const visible=fresh.slice(0,3);
      setToasts(previous=>[...visible,...previous.filter(p=>!visible.some(n=>n.id===p.id))].slice(0,3));
      for(const n of visible){clearTimeout(toastTimers.current.get(n.id));toastTimers.current.set(n.id,setTimeout(()=>dismiss(n.id),6500))}
    };
    const schedule=(delay=0,force=false)=>{
      stop();if(disposed||blocked())return;tickTimer=setTimeout(()=>run(force),delay);
    };
    async function run(force){
      if(disposed||blocked())return;
      const id=++epoch,ac=new AbortController();request=ac;
      const longPoll=!force&&revision!==null&&Date.now()>=fallbackUntil;
      const started=Date.now();let nextDelay=longPoll?200:2500;
      const timeout=setTimeout(()=>ac.abort(),14000);
      try{
        const url=longPoll?endpoint+'/wait?known='+encodeURIComponent(revision):endpoint;
        const data=await apiFetch(url,{signal:ac.signal,cache:'no-store'});
        if(disposed||id!==epoch||blocked())return;
        const list=Array.isArray(data?.notifications)?data.notifications:[];
        const result={...empty,...data,unreadCount:number(data?.unreadCount),notifications:list};
        const maxId=list.reduce((max,n)=>Math.max(max,number(n.id)),0);
        if(!initial)addToasts(list.filter(n=>number(n.id)>highWater));
        // A removed course or a read on another tab invalidates old previews.
        const visibleIds=new Set(list.map(n=>n.id));setToasts(previous=>previous.filter(n=>visibleIds.has(n.id)));
        highWater=Math.max(highWater,maxId);initial=false;revision=result.revision??null;
        // Ignore cached older previews after permission or read changes.
        if(currentInbox.current.revision!==result.revision){olderGeneration.current++;setOlder([]);setOlderMore(false);setOlderBusy(false);}
        currentInbox.current=result;setInbox(result);
        window.dispatchEvent(new CustomEvent('erp-chat-notices',{detail:result}));
        if(!longPoll&&Date.now()>=fallbackUntil&&revision!==null)nextDelay=200;
        // A saturated server may decline the long wait; avoid a busy-loop.
        if(longPoll&&Date.now()-started<750)nextDelay=2500;
      }catch(e){
        if(disposed||id!==epoch||blocked())return;
        fallbackUntil=Date.now()+30000;nextDelay=2500;
      }finally{
        clearTimeout(timeout);if(!disposed&&id===epoch&&!blocked())schedule(nextDelay,false);
      }
    }
    const reflect=()=>{
      const obscured=examActive(),isBlocked=document.hidden||obscured;
      setPaused(obscured);
      if(isBlocked){stop();setOpen(false);closeToasts();}
      else if(wasBlocked){schedule(0,true);}
      wasBlocked=isBlocked;
    };
    const refresh=()=>schedule(0,true);refreshRef.current=refresh;
    const observer=new MutationObserver(reflect);
    const root=document.getElementById('root');if(root)observer.observe(root,{attributes:true,attributeFilter:['inert']});
    document.addEventListener('visibilitychange',reflect);window.addEventListener('focus',reflect);
    window.addEventListener('erp-chat-notices-refresh',refresh);
    reflect();if(!blocked())schedule(0,true);
    return()=>{disposed=true;stop();observer.disconnect();document.removeEventListener('visibilitychange',reflect);window.removeEventListener('focus',reflect);window.removeEventListener('erp-chat-notices-refresh',refresh);refreshRef.current=null;for(const timer of toastTimers.current.values())clearTimeout(timer);toastTimers.current.clear();};
  },[]);
  useEffect(()=>{
    if(!open)return;
    const outside=e=>{if(!trigger.current?.contains(e.target)&&!panel.current?.contains(e.target))setOpen(false);};
    const escape=e=>{if(e.key==='Escape')setOpen(false);};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[open]);
  useEffect(()=>{setOpen(false);},[location.pathname,location.search]);
  const loadOlder=async()=>{
    const rows=[...inbox.notifications,...older];const before=rows[rows.length-1]?.id;
    if(!before||olderBusy)return;const generation=olderGeneration.current;setOlderBusy(true);
    try{const page=await apiFetch(endpoint+'?before='+encodeURIComponent(before),{cache:'no-store'});
      if(generation!==olderGeneration.current||examActive())return;
      const add=Array.isArray(page?.notifications)?page.notifications:[];setOlder(prev=>[...prev,...add.filter(n=>!prev.some(p=>p.id===n.id))]);setOlderMore(Boolean(page?.hasMore));
    }catch{}finally{if(generation===olderGeneration.current)setOlderBusy(false)}
  };
  const unread=inbox.unreadCount,rows=[...inbox.notifications,...older];
  const host=document.getElementById('root');
  const popover=open&&!paused&&host?createPortal(
    <div ref={panel} role="dialog" aria-label="Message notifications" className="fixed right-3 md:right-8 top-[5.5rem] md:top-24 z-[95] w-[calc(100vw-1.5rem)] max-w-sm rounded-2xl border border-white/15 bg-slate-950 text-white shadow-2xl p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10"><div><h2 className="font-bold text-sm">Messages</h2><p className="text-xs text-slate-400">{unread} unread message{unread===1?'':'s'}</p></div><div className="flex gap-1"><button type="button" aria-label="Refresh message notifications" onClick={()=>refreshRef.current?.()} className="p-2 rounded-lg hover:bg-white/10"><RefreshCw size={15}/></button><button type="button" aria-label="Close message notifications" onClick={()=>setOpen(false)} className="p-2 rounded-lg hover:bg-white/10"><X size={16}/></button></div></div>
      <div className="space-y-1 max-h-[60vh] overflow-y-auto">{rows.length?rows.map(n=><button key={n.id} type="button" onClick={()=>leaveFor(chatUrl(n.conversationKey))} className="block w-full text-left rounded-xl border border-white/10 hover:bg-white/10 p-3"><span className="flex gap-2 items-center"><MessageSquare className="text-red-400 shrink-0" size={16}/><strong className="text-xs flex-1 truncate">{n.title}</strong><span className="text-[10px] text-slate-400">{time(n.createdAt)}</span></span><p className="text-xs text-slate-300 mt-1 line-clamp-2 break-words">{n.kind==='COURSE'&&<strong>{n.senderName}: </strong>}{n.preview}</p></button>):<p className="text-center text-xs text-slate-400 py-5">You're all caught up.</p>}
      {(older.length?olderMore:inbox.hasMore)&&<button type="button" disabled={olderBusy} onClick={loadOlder} className="text-xs text-red-300 w-full py-2">{olderBusy?'Loading…':'Load older unread messages'}</button>}</div>
      <button type="button" onClick={()=>leaveFor('/portal/messages')} className="w-full rounded-xl bg-red-600 text-white text-xs font-bold py-2.5 flex items-center justify-center gap-2">Open all messages <ArrowRight size={14}/></button>
    </div>,host):null;
  const toastStack=!paused&&toasts.length&&host?createPortal(<div className="fixed bottom-4 right-3 md:right-6 z-[96] max-w-sm w-[calc(100vw-1.5rem)] space-y-2" role="status" aria-live="polite" aria-atomic="false">{toasts.map(n=><div key={n.id} className="rounded-2xl border border-red-500/35 bg-slate-950 text-white shadow-2xl flex items-start gap-3 p-3"><div className="p-2 rounded-xl bg-red-500/15 text-red-400 shrink-0"><MessageSquare size={18}/></div><button type="button" onClick={()=>leaveFor(chatUrl(n.conversationKey))} className="min-w-0 flex-1 text-left"><span className="block font-bold text-xs">New message · {n.title}</span><span className="block text-xs text-slate-300 line-clamp-2 mt-1 break-words">{n.kind==='COURSE'&&n.senderName+': '}{n.preview}</span><span className="block mt-1 text-[11px] font-semibold text-red-400">Open chat →</span></button><button aria-label="Dismiss message notification" type="button" onClick={()=>dismiss(n.id)} className="p-1.5 text-slate-400 hover:text-white"><X size={15}/></button></div>)}</div>,host):null;
  return <>
    <div ref={trigger} className="relative inline-flex shrink-0">
      <button type="button" aria-label="Open Messages" title="Messages" aria-current={location.pathname==='/portal/messages'?'page':undefined} onClick={()=>leaveFor('/portal/messages')} className="erp-header-icon erp-header-message"><MessageSquare size={19}/></button>
      {unread>0&&<button type="button" data-testid="chat-unread-badge" aria-label={'Show '+unread+' unread message notifications'} title="View unread message notifications" aria-expanded={open} onClick={()=>{if(!examActive())setOpen(v=>!v)}} className="absolute z-10 -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full border border-slate-950 bg-red-600 text-white text-[10px] font-black flex items-center justify-center tabular-nums">{countLabel(unread)}</button>}
    </div>
    {popover}{toastStack}
  </>;
}
