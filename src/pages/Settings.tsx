import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Settings as SettingsIcon, Link2, Shield, Bell, Info, Loader2, Save, CheckCircle2, XCircle } from 'lucide-react';
import { Layout } from '../components/Layout';

export function Settings() {
  const [activeTab, setActiveTab] = useState('general');

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      return res.json();
    }
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex h-[400px] items-center justify-center bg-[#09090b] rounded-xl border border-slate-800">
          <Loader2 className="w-6 h-6 text-slate-500 animate-spin" />
        </div>
      </Layout>
    );
  }

  const navItems = [
    { id: 'general', icon: SettingsIcon, label: 'General' },
    { id: 'integrations', icon: Link2, label: 'Integrations' },
    { id: 'engine', icon: Shield, label: 'Security Engine' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'about', icon: Info, label: 'About Sentra' },
  ];

  return (
    <Layout>
      <div className="max-w-5xl space-y-8">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-xl font-semibold text-slate-200 mb-1">System Configuration</h2>
          <p className="text-xs text-slate-500 font-mono">Manage application settings and core engine configurations.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center px-3 py-2 text-[11px] font-mono rounded transition-colors ${
                  activeTab === item.id
                    ? 'bg-slate-800 text-slate-200'
                    : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
                }`}
              >
                <item.icon className="w-3.5 h-3.5 mr-3" />
                {item.label}
              </button>
            ))}
          </div>

          <div className="md:col-span-3 space-y-6">
            
            {activeTab === 'general' && (
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-6 shadow-sm">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-6">General Preferences</h3>
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Display Name</label>
                    <input
                      type="text"
                      defaultValue={settings?.profile?.name}
                      className="w-full max-w-sm px-3 py-1.5 bg-[#0B1220] border border-slate-800 rounded text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Theme</label>
                    <select className="w-full max-w-sm px-3 py-1.5 bg-[#0B1220] border border-slate-800 rounded text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500 transition-colors">
                       <option value="dark">Dark Mode (Default)</option>
                       <option value="light">Light Mode</option>
                       <option value="system">System Preference</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Default Dashboard</label>
                    <select className="w-full max-w-sm px-3 py-1.5 bg-[#0B1220] border border-slate-800 rounded text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500 transition-colors">
                       <option value="/dashboard">Overview</option>
                       <option value="/threat-center">Threat Center</option>
                       <option value="/analytics">Threat Analytics</option>
                    </select>
                  </div>
                </div>
                <div className="mt-8">
                  <button className="flex items-center px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-mono transition-colors">
                    <Save className="w-3 h-3 mr-2" />
                    SAVE CHANGES
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'integrations' && (
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-6 shadow-sm">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-6">Service Integrations</h3>
                <div className="space-y-4">
                   {[
                     { name: 'VirusTotal API', status: settings?.integrations?.virustotal, desc: 'URL Reputation & Threat Feeds' },
                     { name: 'Google Gemini', status: settings?.integrations?.gemini, desc: 'AI Explanations & Heuristics' },
                     { name: 'PostgreSQL Database', status: settings?.integrations?.postgres, desc: 'Historical Analytics Storage' }
                   ].map((service, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-[#0B1220] border border-slate-800 rounded-md">
                         <div>
                            <h4 className="text-sm font-semibold text-slate-200">{service.name}</h4>
                            <p className="text-[11px] font-mono text-slate-500 mt-0.5">{service.desc}</p>
                         </div>
                         <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-widest ${service.status ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                            {service.status ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {service.status ? 'Connected' : 'Disconnected'}
                         </div>
                      </div>
                   ))}
                </div>
              </div>
            )}

            {activeTab === 'engine' && (
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-6 shadow-sm">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-6">Active Sub-Systems</h3>
                <p className="text-xs font-mono text-slate-500 mb-6 pb-6 border-b border-slate-800">The following analytical engines are active and providing telemetry for the current deployment environment. Disabling subsystems is not permitted in this configuration.</p>
                <div className="space-y-3">
                   {[
                     'APK Analysis Pipeline',
                     'URL Intelligence Feeds',
                     'Threat Intelligence Archive',
                     'Generative AI Explanations',
                     'PDF Report Generation'
                   ].map((engine, i) => (
                      <div key={i} className="flex items-center justify-between">
                         <span className="text-sm font-medium text-slate-300">{engine}</span>
                         <span className="text-[10px] text-emerald-500 font-bold tracking-widest uppercase">Operational</span>
                      </div>
                   ))}
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-6 shadow-sm">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-6">Notification Actions</h3>
                <div className="space-y-4">
                  {[
                    { label: 'Threat Alerts', desc: 'Notify on highly suspicious payloads' },
                    { label: 'Scan Complete', desc: 'Notify when lengthy analyses finish' },
                    { label: 'Report Generation', desc: 'Notify when PDFs are compiled' }
                  ].map((notif, i) => (
                    <label key={i} className="flex items-start gap-3 cursor-pointer group">
                       <div className="relative flex items-start pt-0.5">
                         <input type="checkbox" className="sr-only" defaultChecked />
                         <div className="w-4 h-4 bg-blue-600 rounded border border-blue-500 flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                         </div>
                       </div>
                       <div>
                          <p className="text-sm font-medium text-slate-300">{notif.label}</p>
                          <p className="text-[11px] font-mono text-slate-500">{notif.desc}</p>
                       </div>
                    </label>
                  ))}
                </div>
                <div className="mt-8">
                  <button className="flex items-center px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-mono transition-colors">
                    <Save className="w-3 h-3 mr-2" />
                    SAVE PREFERENCES
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-6 shadow-sm">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-6">About Sentra</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                   <div className="py-2 border-b border-slate-800">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">App Version</p>
                      <p className="font-mono text-slate-200">{settings?.system?.version || 'Unknown'}</p>
                   </div>
                   <div className="py-2 border-b border-slate-800">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Frontend Stack</p>
                      <p className="font-mono text-slate-200">{settings?.system?.frontend || 'Unknown'}</p>
                   </div>
                   <div className="py-2 border-b border-slate-800">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Backend Stack</p>
                      <p className="font-mono text-slate-200">{settings?.system?.backend || 'Unknown'}</p>
                   </div>
                   <div className="py-2 border-b border-slate-800">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Database Provider</p>
                      <p className="font-mono text-slate-200">{settings?.system?.database || 'Unknown'}</p>
                   </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </Layout>
  );
}
