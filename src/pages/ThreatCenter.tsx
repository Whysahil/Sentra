import { useState, useRef, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, ShieldAlert, BarChart2, CheckCircle, FileWarning, Search, Filter } from 'lucide-react';
import { LogTable } from '../components/LogTable';

export function ThreatCenter() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const { data: metrics, isLoading } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => {
      const res = await fetch('/api/metrics');
      return res.json();
    }
  });

  const hasChartData = metrics?.timeline && metrics.timeline.length > 0;
  const isChartReady = dimensions.width > 0 && dimensions.height > 0;

  const filteredScans = metrics?.allScans?.filter((scan: any) => 
    scan.target.toLowerCase().includes(searchTerm.toLowerCase()) || 
    scan.result.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  if (isLoading) {
    return (
      <Layout>
        <div className="h-full flex items-center justify-center">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-medium text-sm tracking-widest uppercase">Loading Threat Center</p>
          </div>
        </div>
      </Layout>
    );
  }

  const highRisk = filteredScans.filter((s: any) => s.score > 50).slice(0, 5);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6 mb-6">
          <div>
            <h2 className="text-3xl font-display font-bold text-white tracking-tight mb-2">Threat Center</h2>
            <p className="text-slate-400 font-medium">Investigate IOCs, anomalies, and active threats.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-slate-400" />
                  <h3 className="text-sm font-semibold text-slate-100 uppercase tracking-widest">Threat Timeline Analytics</h3>
                </div>
              </div>
              <div className="h-64 sm:h-72 lg:h-80 w-full min-h-[250px]" ref={containerRef}>
                {!isChartReady ? (
                  <div className="h-full w-full flex items-center justify-center">
                    <div className="animate-spin w-6 h-6 border-2 border-slate-500 border-t-transparent rounded-full"></div>
                  </div>
                ) : !hasChartData ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-slate-500">
                    <BarChart2 className="w-8 h-8 mb-2 opacity-50" />
                    <p className="text-sm font-medium">No timeline data available. Ensure metrics are collecting.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metrics.timeline}>
                      <defs>
                        <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="time" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', borderRadius: '8px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Area type="monotone" dataKey="events" stroke="var(--color-primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorEvents)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Threat Feed History</h3>
                <div className="flex items-center gap-2">
                   <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                      <input 
                         type="text" 
                         placeholder="Search targets..." 
                         value={searchTerm}
                         onChange={(e) => setSearchTerm(e.target.value)}
                         className="pl-8 pr-3 py-1.5 bg-[#0B1220] border border-slate-800 rounded text-[11px] text-slate-200 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                      />
                   </div>
                </div>
              </div>
              <LogTable data={filteredScans.slice(0, 50)} />
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-100 uppercase tracking-widest mb-6 flex items-center gap-2">
                   <Activity className="w-4 h-4" /> Threat Distribution
                </h3>
                <div className="space-y-4">
                   <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">Phishing URLs</span>
                      <span className="text-slate-200 font-mono">{(metrics?.distribution?.phishing || 0)}</span>
                   </div>
                   <div className="w-full bg-slate-800 rounded-full h-1">
                      <div className="bg-danger h-1 rounded-full" style={{width: '35%'}}></div>
                   </div>
                   
                   <div className="flex items-center justify-between text-sm mt-4">
                      <span className="text-slate-400">Malicious APKs</span>
                      <span className="text-slate-200 font-mono">{(metrics?.distribution?.apk || 0)}</span>
                   </div>
                   <div className="w-full bg-slate-800 rounded-full h-1">
                      <div className="bg-warning h-1 rounded-full" style={{width: '45%'}}></div>
                   </div>

                   <div className="flex items-center justify-between text-sm mt-4">
                      <span className="text-slate-400">Suspicious Domains</span>
                      <span className="text-slate-200 font-mono">{(metrics?.distribution?.domains || 0)}</span>
                   </div>
                   <div className="w-full bg-slate-800 rounded-full h-1">
                      <div className="bg-primary h-1 rounded-full" style={{width: '20%'}}></div>
                   </div>
                </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-100 uppercase tracking-widest mb-6 flex items-center gap-2">
                   <ShieldAlert className="w-4 h-4 text-danger" /> High Risk Detections
                </h3>
                <div className="space-y-4">
                   {highRisk.length > 0 ? highRisk.map((scan: any) => (
                      <div key={scan.id} className="p-3 bg-background border border-border rounded-lg flex items-start gap-3">
                         <FileWarning className="w-4 h-4 text-danger mt-0.5 flex-shrink-0" />
                         <div className="overflow-hidden">
                            <p className="text-xs font-bold text-slate-200 truncate">{scan.target}</p>
                            <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                               <span className="text-danger">{scan.result}</span>
                               <span>Score: {scan.score}</span>
                            </div>
                         </div>
                      </div>
                   )) : (
                      <div className="text-center py-6 text-slate-500 bg-background rounded-lg border border-border">
                         <CheckCircle className="w-6 h-6 mx-auto mb-2 text-success opacity-50" />
                         <p className="text-sm font-medium">No high risk items detected</p>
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
