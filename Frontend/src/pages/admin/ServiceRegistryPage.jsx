import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Card from '../../components/ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const ServiceRegistryPage = () => {
  const [registry, setRegistry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadRegistry = async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const data = await apiFetch('/api/admin/eureka');
      setRegistry(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load Eureka service registry status.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRegistry(false);
  }, []);

  const cloud = registry?.eurekaServerUrl?.startsWith('https://');

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Spring Cloud Infrastructure"
        title="Eureka Services &"
        accent="API Gateway."
        subtitle="Live Eureka discovery, gateway health, and ERP routing."
        actions={
          <button
            type="button"
            onClick={() => loadRegistry(true)}
            disabled={refreshing}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Checking...' : 'Refresh Registry'}</span>
          </button>
        }
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>}

      {loading && !registry ? (
        <div className="h-44 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
      ) : registry ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-white/10 bg-white/[0.04] p-5 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Eureka Registry Server</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xl font-black text-white">{registry.eurekaStatus}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                  registry.eurekaStatus === 'UP' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                }`}>
                  {registry.eurekaClientEnabled ? 'Client Active' : 'Standalone'}
                </span>
              </div>
              <a
                href={cloud ? registry.eurekaServerUrl + '/actuator/health' : registry.eurekaServerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono text-red-400 hover:underline"
              >
                {registry.eurekaServerUrl} <ExternalLink size={12} />
              </a>
            </Card>

            <Card className="border-white/10 bg-white/[0.04] p-5 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Spring Cloud Gateway</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xl font-black text-white">{registry.gatewayStatus}</p>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-300">
                  Circuit Breakers
                </span>
              </div>
              <p className="text-xs font-mono text-slate-300">{registry.gatewayUrl}</p>
            </Card>

            <Card className="border-white/10 bg-white/[0.04] p-5 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Registered Instances</p>
              <p className="text-xl font-black text-white tabular-nums">{registry.registeredInstances?.length || 0}</p>
              <p className="text-xs text-slate-400">Active service: {registry.currentService} (:{registry.currentPort})</p>
            </Card>
          </div>

          <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <Server size={16} className="text-red-500" /> Registered Eureka Instances
            </h2>
            {!registry.registeredInstances?.length && <p className="text-xs text-slate-400">No instances currently discovered. Refresh after the cloud services wake.</p>}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(registry.registeredInstances || []).map((inst) => (
                <div key={inst.instanceId} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black uppercase text-white">{inst.serviceId}</span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                      {inst.status}
                    </span>
                  </div>
                  <p className="font-mono text-slate-300">{inst.uri}</p>
                  <p className="text-[11px] text-slate-500 truncate">{inst.instanceId}</p>
                  <RecordDetails title={inst.serviceId} fields={[{label:'Service ID',value:inst.serviceId},{label:'Instance ID',value:inst.instanceId},{label:'Status',value:inst.status},{label:'URI',value:inst.uri}]}/>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <ShieldCheck size={16} className="text-emerald-400" /> ERP Microservice Route Topology
            </h2>
            {cloud && <p className="text-xs text-slate-400">Hosted gateway routes ERP API requests to the consolidated backend. The five domain profiles below describe the logical routes, not separate deployed instances.</p>}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-4">Service ID</th>
                    <th className="py-2 pr-4">Local Profile Port</th>
                    <th className="py-2 pr-4">Gateway Routes</th>
                    <th className="py-2 pr-4">Domain Responsibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(registry.logicalServices || []).map((svc) => (
                    <tr key={svc.serviceId}>
                      <td className="py-3 pr-4 font-mono font-bold text-red-400">{svc.serviceId}</td>
                      <td className="py-3 pr-4 font-mono text-white">:{svc.profilePort}</td>
                      <td className="py-3 pr-4 font-mono text-slate-300">{svc.routePaths}</td>
                      <td className="py-3 pr-4 text-slate-300">{svc.responsibility}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
};

export default ServiceRegistryPage;
