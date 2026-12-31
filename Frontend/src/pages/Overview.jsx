import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowUpRight, LayoutGrid } from 'lucide-react';
import { useRbac } from '../context/RbacContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';

const roleNames={ADMIN:'University Administration',FACULTY:'Faculty Workspace',STUDENT:'Student Portal',WARDEN:'Hostel Administration',ADMISSION:'Admission Office'};
export default function Overview(){
  const {activeMenu=[],role}=useOutletContext()||{};
  const {rbac}=useRbac();
  const groups=activeMenu.filter(g=>g.group!=='Core Portal');
  return <div className="space-y-6 pb-10">
    <PageHeader eyebrow={rbac?.packageName||'Your workspace'} title={roleNames[role]||'ERP'} accent="Home" subtitle="Your assigned responsibilities, tools and work queues."/>
    <div className="grid gap-4 md:grid-cols-2">
      {activeMenu.find(g=>g.group==='Core Portal')?.items.filter(i=>i.label!=='Home').map(i=><Link key={i.path} to={i.path} className="rounded-xl border border-white/10 p-4 flex items-center gap-3 hover:border-red-500/50"><i.icon size={19}/><span className="font-bold">{i.label}</span><ArrowUpRight className="ml-auto" size={15}/></Link>)}
    </div>
    {groups.map(group=><Card key={group.group} className="p-5 border-white/10 bg-white/[0.03]">
      <h2 className="font-bold text-sm uppercase tracking-wide flex gap-2 items-center mb-4"><LayoutGrid size={16} className="text-red-400"/>{group.group}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {group.items.map(item=><div key={item.label} className="rounded-xl border border-white/10 bg-black/20 p-3">
          <Link to={item.path} className="flex items-center gap-2 text-sm font-bold hover:text-red-400"><item.icon size={17}/>{item.label}<ArrowUpRight size={13} className="ml-auto"/></Link>
          {item.subItems?.length>0&&<div className="pl-6 pt-2 space-y-1">{item.subItems.map(s=><Link key={s.path} to={s.path} className="block text-xs text-slate-400 hover:text-white">{s.label}</Link>)}</div>}
        </div>)}
      </div>
    </Card>)}
    {!groups.length&&<p className="text-sm text-slate-400">No operational modules are assigned to this account.</p>}
  </div>
}
