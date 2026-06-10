import { useState } from 'react';
import { ShieldAlert, ShieldCheck, Shield, Link as LinkIcon, Globe, Lock, AlertTriangle, ArrowRight, Search, FileWarning, AlertOctagon, CheckCircle, ArrowLeft, Network } from 'lucide-react';
import { Layout } from '../components/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu } from "lucide-react";

export function UrlShield() {
  const [url, setUrl] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [hasResult, setHasResult] = useState(false);
  const [data, setData] = useState<any>(null);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    setIsScanning(true);
    try {
      const res = await fetch('/api/scan/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const result = await res.json();
      setData(result);
      setHasResult(true);
    } catch(e) {
      console.error(e);
    } finally {
      setIsScanning(false);
    }
  };

  const getRiskColor = (score: number) => {
    if (score <= 20) return 'text-success bg-success/10 border-success/20';
    if (score <= 50) return 'text-warning bg-warning/10 border-warning/20';
    return 'text-danger bg-danger/10 border-danger/20';
  };

  const getRiskBg = (score: number) => {
    if (score <= 20) return 'bg-success';
    if (score <= 50) return 'bg-warning';
    return 'bg-danger';
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
        
        <div className="flex items-center justify-between border-b border-border pb-6 mb-8">
          <div>
            <h2 className="text-3xl font-display font-bold text-white tracking-tight">URL Shield Engine</h2>
            <p className="text-slate-400 mt-2 font-medium">Real-time domain reputation and threat intelligence.</p>
          </div>
          {hasResult && (
            <button 
              onClick={() => { setHasResult(false); setData(null); setUrl(''); }}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Analyze Another URL
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {!hasResult ? (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="bg-background rounded-2xl border border-border p-1 lg:p-2 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>

              <div className="bg-card rounded-xl border border-border p-8 lg:p-16 relative z-10">
                
                <div className="flex flex-col items-center justify-center mb-12">
                   <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 flex items-center justify-center mb-6 shadow-xl shadow-black/50">
                     <LinkIcon className="w-8 h-8 text-slate-300" />
                   </div>
                   <h3 className="text-xl font-display font-semibold text-slate-100 mb-2">Inspect Domain Destination</h3>
                   <p className="text-slate-500 text-sm mb-6 text-center max-w-md">Enter a URL to execute a comprehensive OSINT, WHOIS, SSL, and AI-driven reputation analysis.</p>
                </div>

                <form onSubmit={handleScan} className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Globe className="h-5 w-5 text-slate-500" />
                    </div>
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://example.com/login..."
                      className="block w-full pl-12 pr-4 bg-background border border-slate-700 rounded-xl py-3.5 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all shadow-inner"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isScanning || !url}
                    className="w-full sm:w-auto min-w-[160px] flex justify-center items-center py-3.5 px-6 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/20"
                  >
                    {isScanning ? (
                       <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          <span>Analyzing</span>
                       </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span>Execute Scan</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                </form>

              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* LEFT PANEL: Technical Information */}
              <div className="lg:col-span-5 space-y-6">
                 {/* Verdict Banner */}
                 <div className={`p-5 flex items-center justify-between rounded-xl border shadow-sm ${getRiskColor(data.score)}`}>
                   <div className="flex items-center gap-3">
                     {data.score <= 20 ? <ShieldCheck className="w-6 h-6" /> : data.score <= 75 ? <FileWarning className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" /> }
                     <div>
                       <p className="text-[10px] font-bold tracking-widest uppercase opacity-80 mb-0.5">Classification</p>
                       <h3 className="text-xl font-display font-bold uppercase">{data.status === 'clean' ? 'Safe' : data.status.replace('_', ' ')}</h3>
                     </div>
                   </div>
                   <div className="text-right">
                      <p className="text-[10px] font-bold tracking-widest uppercase opacity-80 mb-1">Reputation</p>
                      <p className="font-mono text-xl font-black">{data.score}/100</p>
                   </div>
                 </div>

                 {/* Technical Specs */}
                 <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
                   <h4 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2">
                     <Network className="w-4 h-4 text-slate-500" /> Endpoint Telemetry
                   </h4>
                   <div className="space-y-0 text-sm">
                      {[
                        { label: 'Hostname', value: new URL(data.url).hostname || 'Unknown', mono: true, truncate: true },
                        { label: 'Domain Age', value: data.domainAge ? `${data.domainAge} Days` : 'N/A', highlight: data.domainAge && data.domainAge < 30 },
                        { label: 'Registrar', value: data.registrar !== 'Unknown' ? data.registrar : 'N/A', truncate: true },
                        { label: 'Hosting', value: data.hosting !== 'Unknown' ? data.hosting : 'N/A', truncate: true },
                        { label: 'IP Geolocation', value: data.ipLocation !== 'Unknown' ? data.ipLocation : 'N/A' },
                        { label: 'SSL Context', value: data.sslValid ? 'Valid Protocol' : 'Invalid / Missing', highlight: !data.sslValid },
                        { label: 'SSL Issuer', value: data.sslIssuer !== 'Unknown' ? data.sslIssuer : 'N/A', truncate: true }
                      ].map((item, i) => (
                        <div key={i} className="flex flex-col py-2 border-b border-slate-800/50 last:border-0 last:pb-0 group">
                          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-1">{item.label}</span>
                          <span className={`text-sm font-mono ${item.highlight ? 'text-red-400 bg-red-400/10 px-1 inline-block' : 'text-slate-300'} ${item.truncate ? 'truncate max-w-full' : ''}`}>
                             {item.value}
                          </span>
                        </div>
                      ))}
                   </div>
                 </div>

                 {/* Cryptographic & Indicator Findings */}
                 <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 shadow-sm">
                   <h4 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2">
                     <Cpu className="w-4 h-4 text-slate-500" /> Indicators & Heuristics
                   </h4>
                   {data.phishingIndicators?.length > 0 ? (
                     <div className="space-y-2">
                       {data.phishingIndicators.map((f: string, i: number) => (
                          <div key={i} className={`px-3 py-2 border rounded-md text-xs font-mono ${f.includes('Clean') ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' : 'bg-orange-500/5 border-orange-500/20 text-orange-400'}`}>
                             {f}
                          </div>
                       ))}
                     </div>
                   ) : (
                     <div className="text-slate-500 text-xs font-mono py-2">No pressing indicators flagged locally.</div>
                   )}
                 </div>
              </div>

              {/* RIGHT PANEL: Threat Story */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-8 shadow-sm h-full flex flex-col">
                  <h4 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-8 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-500" /> Threat Intelligence Briefing
                  </h4>
                  
                  <div className="flex-grow space-y-8">
                     <div>
                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Threat Context & Narrative</h5>
                        <p className="text-sm font-medium text-slate-300 leading-relaxed font-mono">
                           {data.details || 'Destination analyzed. No indicators of malicious hosting, deceptive routing, or active phishing frameworks detected in the primary DOM.'}
                        </p>
                     </div>

                     <div className="grid grid-cols-2 gap-4 mt-4">
                        <div className="bg-[#0B1220] p-4 rounded-lg border border-slate-800">
                           <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-2">OSINT Consensus</p>
                           <p className={`text-xs font-mono truncate ${data.vtDetections > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                             {data.vtTotal > 0 ? `${data.vtDetections} / ${data.vtTotal} vendors flagged` : 'No authoritative data available'}
                           </p>
                        </div>
                        <div className="bg-[#0B1220] p-4 rounded-lg border border-slate-800">
                           <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-2">Google Safe Browsing</p>
                           <p className={`text-xs font-mono truncate ${data.gsbThreat ? 'text-red-400' : 'text-emerald-400'}`}>
                             {data.gsbThreat ? 'Flagged Malicious' : 'Verified Clean'}
                           </p>
                        </div>
                     </div>
                  </div>
                </div>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
