import { useState, useRef, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid, Legend } from 'recharts';
import { BarChart2, TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';

export function ThreatAnalytics() {
  const containerRef = useRef<HTMLDivElement>(null);
  const barContainerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [barDimensions, setBarDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      setDimensions({ width: entries[0].contentRect.width, height: entries[0].contentRect.height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!barContainerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      setBarDimensions({ width: entries[0].contentRect.width, height: entries[0].contentRect.height });
    });
    observer.observe(barContainerRef.current);
    return () => observer.disconnect();
  }, []);

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics-data'],
    queryFn: async () => {
      const res = await fetch('/api/analytics');
      return res.json();
    }
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="h-full flex items-center justify-center">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-medium text-sm tracking-widest uppercase">Loading Analytics</p>
          </div>
        </div>
      </Layout>
    );
  }

  const hasTrendData = analytics?.trends && analytics.trends.length > 0;
  const isTrendReady = dimensions.width > 0 && dimensions.height > 0;
  
  const hasVolumeData = analytics?.volume && analytics.volume.length > 0;
  const isVolumeReady = barDimensions.width > 0 && barDimensions.height > 0;

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6 mb-6">
          <div>
            <h2 className="text-3xl font-display font-bold text-white tracking-tight mb-2">Threat Analytics</h2>
            <p className="text-slate-400 font-medium">Deep dive into historical trends, scan volumes, and detection rates.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
           <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                 <BarChart2 className="w-4 h-4 text-slate-500" />
                 <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Scans</span>
              </div>
              <p className="text-3xl font-mono text-slate-100">{analytics?.totalScans || 0}</p>
           </div>
           <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                 <AlertTriangle className="w-4 h-4 text-red-500" />
                 <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Denials</span>
              </div>
              <p className="text-3xl font-mono text-slate-100">{analytics?.threatsHit || 0}</p>
           </div>
           <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                 <TrendingUp className="w-4 h-4 text-orange-500" />
                 <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Detection Rate</span>
              </div>
              <p className="text-3xl font-mono text-slate-100">{analytics?.detectionRate || 0}%</p>
           </div>
           <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                 <ShieldCheck className="w-4 h-4 text-emerald-500" />
                 <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Clean Scans</span>
              </div>
              <p className="text-3xl font-mono text-slate-100">{analytics?.safeScans || 0}</p>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
           <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-4">
                <div className="flex flex-col">
                   <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Time Series</h3>
                   <h4 className="text-sm font-semibold text-slate-200">Threat Trends (7 Days)</h4>
                </div>
              </div>
              <div className="h-72 w-full" ref={containerRef}>
                {!isTrendReady ? (
                  <div className="h-full w-full flex items-center justify-center">
                    <div className="animate-spin w-4 h-4 border border-slate-500 border-t-transparent rounded-full"></div>
                  </div>
                ) : !hasTrendData ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-slate-500 bg-[#0B1220] rounded-xl border border-slate-800">
                    <TrendingUp className="w-5 h-5 mb-3 opacity-50" />
                    <p className="text-xs font-mono">Not enough historical data.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.trends}>
                      <defs>
                        <linearGradient id="colorRisks" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="#475569" fontSize={11} fontFamily="monospace" tickLine={false} axisLine={false} />
                      <YAxis stroke="#475569" fontSize={11} fontFamily="monospace" tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#1e293b', borderRadius: '4px', color: '#f8fafc', fontSize: '12px', fontFamily: 'monospace' }}
                        itemStyle={{ color: '#f8fafc' }}
                      />
                      <Area type="monotone" name="Threats" dataKey="threats" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorRisks)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
           </div>

           <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-4">
                 <div className="flex flex-col">
                   <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Volume Analysis</h3>
                   <h4 className="text-sm font-semibold text-slate-200">Scan Volume Over Time</h4>
                </div>
              </div>
              <div className="h-72 w-full" ref={barContainerRef}>
                {!isVolumeReady ? (
                  <div className="h-full w-full flex items-center justify-center">
                    <div className="animate-spin w-4 h-4 border border-slate-500 border-t-transparent rounded-full"></div>
                  </div>
                ) : !hasVolumeData ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-slate-500 bg-[#0B1220] rounded-xl border border-slate-800">
                    <BarChart2 className="w-5 h-5 mb-3 opacity-50" />
                    <p className="text-xs font-mono">Not enough historical data.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.volume} barSize={20}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="name" stroke="#475569" fontSize={11} fontFamily="monospace" tickLine={false} axisLine={false} />
                      <YAxis stroke="#475569" fontSize={11} fontFamily="monospace" tickLine={false} axisLine={false} />
                      <Tooltip 
                        cursor={{fill: '#f8fafc', opacity: 0.05}}
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#1e293b', borderRadius: '4px', color: '#f8fafc', fontSize: '12px', fontFamily: 'monospace' }}
                      />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                      <Bar dataKey="apk" name="APK Scans" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="url" name="URL Scans" fill="#f59e0b" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
           </div>
        </div>

      </div>
    </Layout>
  );
}
