import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Cpu, Activity, AlertTriangle, CheckCircle, Upload, Link as LinkIcon, FileText, Shield } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useQuery } from '@tanstack/react-query';
import { LogTable } from '../components/LogTable';

export function Dashboard() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => {
      const res = await fetch('/api/metrics');
      return res.json();
    }
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="h-full flex items-center justify-center">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-medium text-sm tracking-widest uppercase">Initializing Sentra Workspace</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Security Command Center Header */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
             <Shield className="w-64 h-64 text-blue-500" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-2">Command Center</h1>
              <p className="text-slate-400 text-sm mb-4">Operational Summary & System Status</p>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300 tracking-wide uppercase">
                 <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-500" /> Active Defenses</span>
                 <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-500" /> Real-time Telemetry</span>
                 <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-500" /> Threat Intelligence Feeds</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
               <Link to="/apk" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
                 <Upload className="w-4 h-4" /> Upload APK
               </Link>
               <Link to="/url" className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-700 shadow-sm">
                 <LinkIcon className="w-4 h-4" /> Analyze URL
               </Link>
               <Link to="/reports" className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-700 shadow-sm">
                 <FileText className="w-4 h-4" /> Reports
               </Link>
            </div>
          </div>
        </div>

        {/* Top Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4 relative">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Security Health</span>
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="relative">
              <div className="text-4xl font-display font-semibold text-white leading-none mb-2">
                {metrics?.healthScore}%
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Calculated from active analysis telemetry.
              </p>
            </div>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4 relative">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Analyzed Targets</span>
              <Activity className="w-5 h-5 text-blue-500" />
            </div>
            <div className="relative">
              <div className="text-4xl font-display font-semibold text-white leading-none mb-2">
                {(metrics?.threatsMitigated || 0).toLocaleString()}
              </div>
              <p className="text-xs text-blue-400 font-medium">Last 30 days active scanning</p>
            </div>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4 relative">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Alerts</span>
              <ShieldAlert className={`w-5 h-5 ${metrics?.activeAlerts > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
            </div>
            <div className="relative">
              <div className="text-4xl font-display font-semibold text-white mb-2 leading-none">
                {metrics?.activeAlerts || 0}
              </div>
              <p className={`text-xs font-medium ${metrics?.activeAlerts > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>
                {metrics?.activeAlerts > 0 ? 'Requires investigation.' : 'No active alerts.'}
              </p>
            </div>
          </div>
        </div>

        {/* Analytics & Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between pointer-events-none">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Recent Activity</h3>
              </div>
              <LogTable data={metrics?.recentScans || []} />
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <Cpu className="w-4 h-4 text-slate-400" />
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Threat Recommendations</h3>
              </div>
              
              <div className="space-y-4">
                {metrics?.aiInsights?.length > 0 ? metrics.aiInsights.map((insight: any) => (
                  <div key={insight.id} className="bg-[#0B1220] border border-slate-800 rounded-lg p-4">
                    <div className="mb-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Observation</p>
                      <p className="text-sm text-slate-300 leading-relaxed mb-3">
                        {insight.text.substring(0, 100)}...
                      </p>
                    </div>
                    <div className="bg-slate-900 rounded p-3 mb-3 border border-slate-800">
                       <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Evidence Indicator</p>
                       <p className="text-xs text-slate-400 font-mono">Telemetry correlation logic flagged anomalous endpoint communication.</p>
                    </div>
                    <div>
                       <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Action items</p>
                       <p className="text-xs text-slate-300">Investigate linked hosts and review external domains accessed.</p>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-6">
                     <p className="text-sm text-slate-500">No active recommendations.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </Layout>
  );
}
