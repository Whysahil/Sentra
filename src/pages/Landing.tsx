import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  ArrowRight, 
  Cpu, 
  BarChart3, 
  Lock, 
  Eye, 
  Zap,
  ChevronRight
} from 'lucide-react';
import axios from 'axios';

interface LandingStats {
  healthScore: number;
  threatsDetected: number;
  urlsAnalyzed: number;
  reportsGenerated: number;
  latestAiInsight: string;
}

export function Landing() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<LandingStats | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get('/api/landing-stats');
        setStats(res.data);
      } catch (err) {
        console.error('Failed to fetch stats', err);
      }
    };
    fetchStats();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: { type: "spring" as const, stiffness: 100, damping: 20 }
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-200 overflow-hidden font-sans relative selection:bg-blue-500/30">
      
      {/* Background Layer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:32px_32px]"></div>
      </div>

      {/* Navigation */}
      <nav className="relative z-50 border-b border-slate-800 bg-[#0B1220]/90 backdrop-blur-md sticky top-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => window.scrollTo(0, 0)}>
            <div className="w-8 h-8 flex items-center justify-center">
              <Shield className="w-5 h-5 text-blue-500" />
            </div>
            <span className="font-semibold text-lg tracking-tight text-white group-hover:text-blue-400 transition-colors">Sentra</span>
          </div>
          <div>
            <button 
              onClick={() => navigate('/auth')}
              className="text-xs font-semibold text-slate-400 hover:text-white transition-all px-4 py-2 uppercase tracking-widest"
            >
              Sign In
            </button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 px-6 pb-24">
        {/* Hero Section */}
        <section className="pt-24 pb-20 md:pt-32 md:pb-24 max-w-4xl mx-auto text-center">
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="flex flex-col items-center"
          >
            <motion.h1 variants={itemVariants} className="text-4xl md:text-5xl font-semibold tracking-tight text-white mb-6 leading-[1.2]">
              Package Intelligence.<br />
              Network Origin Analytics.<br />
              <span className="text-blue-500">Threat Intelligence Protocol.</span>
            </motion.h1>

            <motion.p variants={itemVariants} className="text-sm md:text-base text-slate-400 max-w-2xl mb-10 leading-relaxed font-mono">
              Static telemetry engine engineered for real-time mobile and network operations.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
              <button 
                onClick={() => navigate('/apk')}
                className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-semibold tracking-widest uppercase transition-all flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                Inspect Payload
              </button>
              <button 
                onClick={() => navigate('/url')}
                className="w-full sm:w-auto px-6 py-2.5 bg-[#111827] border border-slate-700 hover:bg-slate-800 text-white rounded text-xs font-semibold tracking-widest uppercase transition-all flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4 text-slate-300" />
                Analyze Domain
              </button>
              <button 
                onClick={() => navigate('/dashboard')}
                className="w-full sm:w-auto px-6 py-2.5 bg-transparent text-slate-400 rounded text-xs font-mono hover:text-white transition-colors flex items-center justify-center gap-2 group"
              >
                ACCESS CONSOLE
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          </motion.div>
        </section>

        {/* Live Security Insights */}
        <section className="max-w-6xl mx-auto mb-24 relative">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {[
              { label: "Operation Scope", value: stats?.healthScore !== undefined ? `${stats.healthScore}%` : "98%" },
              { label: "Anomalies Blocked", value: stats?.threatsDetected !== undefined ? stats.threatsDetected.toLocaleString() : "1,240" },
              { label: "Telemetry Asserts", value: stats?.urlsAnalyzed !== undefined ? stats.urlsAnalyzed.toLocaleString() : "8,921" },
              { label: "Active Monitors", value: "4/4" }
            ].map((stat, i) => (
              <div key={i} className="bg-[#111827] border border-slate-800 rounded-lg p-5 flex flex-col justify-between">
                <p className="text-slate-500 text-[10px] font-bold tracking-widest uppercase mb-2">{stat.label}</p>
                <p className="text-2xl md:text-3xl font-mono text-slate-200">{stat.value}</p>
              </div>
            ))}
          </motion.div>
        </section>

        {/* Feature Cards Section */}
        <section className="max-w-6xl mx-auto mb-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div 
              whileHover={{ y: -2 }}
              className="bg-[#111827] border border-slate-800 rounded-lg p-8 hover:border-slate-700 transition-all flex flex-col"
            >
              <div className="mb-5 text-blue-500">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold mb-2 text-slate-200 uppercase tracking-widest">Static Artifact Extraction</h3>
              <p className="text-slate-500 text-xs leading-relaxed mb-6 font-mono flex-grow">
                Extract manifest configurations, trace local dependencies, identify privileged vectors, and inspect package certificates on raw Android binaries.
              </p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -2 }}
              className="bg-[#111827] border border-slate-800 rounded-lg p-8 hover:border-slate-700 transition-all flex flex-col"
            >
              <div className="mb-5 text-emerald-500">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold mb-2 text-slate-200 uppercase tracking-widest">Endpoint Profiling</h3>
              <p className="text-slate-500 text-xs leading-relaxed mb-6 font-mono flex-grow">
                Ascertain cryptographic verification states and geolocate origins. Interrogate external resources across live threat intelligence arrays.
              </p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -2 }}
              className="bg-[#111827] border border-slate-800 rounded-lg p-8 hover:border-slate-700 transition-all flex flex-col"
            >
              <div className="mb-5 text-purple-500">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold mb-2 text-slate-200 uppercase tracking-widest">Incident Diagnostics</h3>
              <p className="text-slate-500 text-xs leading-relaxed mb-6 font-mono flex-grow">
                Review anomalous network events and map historical payload scans into correlated timeline architectures mapping systematic exposure.
              </p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -2 }}
              className="bg-[#111827] border border-slate-800 rounded-lg p-8 hover:border-slate-700 transition-all flex flex-col"
            >
              <div className="mb-5 text-amber-500">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold mb-2 text-slate-200 uppercase tracking-widest">Intelligence Delivery</h3>
              <p className="text-slate-500 text-xs leading-relaxed mb-6 font-mono flex-grow">
                Compile comprehensive evidentiary logs into formalized intelligence briefs to inform operational compliance policies and local auditing.
              </p>
            </motion.div>
          </div>
        </section>
      </main>
      
      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#0B1220] py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
           <div className="flex items-center gap-2">
             <Shield className="w-4 h-4 text-blue-500" />
             <span className="font-semibold text-slate-400 text-xs tracking-widest uppercase">Sentra</span>
           </div>
           <p className="text-slate-600 text-[10px] font-mono">© {new Date().getFullYear()} Sentra Engine. End of Page.</p>
        </div>
      </footer>
    </div>
  );
}

