import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Shield, LayoutDashboard, Link as LinkIcon, Cpu, FileText, Settings, LogOut, Bell, Command, Search, ShieldAlert, Activity, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const overviewNav = [
    { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Threat Center', href: '/threat-center', icon: ShieldAlert },
    { name: 'APK Shield', href: '/apk', icon: Shield },
    { name: 'URL Shield', href: '/url', icon: LinkIcon },
    { name: 'AI Analyst', href: '/ai', icon: Cpu },
    { name: 'Threat Analytics', href: '/analytics', icon: Activity },
    { name: 'Reports', href: '/reports', icon: FileText },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  const SidebarContent = () => (
    <>
      <div className="h-14 flex items-center px-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center">
             <Shield className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold text-lg tracking-tight text-white">
            Sentra
          </span>
        </div>
      </div>
      
      <div className="px-3 mt-4 mb-2 shrink-0">
         <div className="relative group/search">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 group-focus-within/search:text-slate-400 transition-colors" />
            <input 
               type="text" 
               placeholder="Search registry..." 
               className="w-full bg-[#0B1220] border border-slate-800 rounded py-1.5 pl-8 pr-8 text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors" 
            />
         </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <div className="px-2 pb-2 mt-2 text-[10px] font-bold text-slate-500 tracking-widest uppercase">MODULES</div>
        {overviewNav.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              onClick={() => setIsMobileOpen(false)}
              className={`flex items-center px-2 py-1.5 text-[11px] font-mono rounded transition-colors ${
                isActive 
                  ? 'bg-slate-800 text-slate-200' 
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <item.icon className={`h-3.5 w-3.5 mr-3 flex-shrink-0 ${isActive ? 'text-blue-500' : 'text-slate-500'}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 flex flex-col gap-1 items-start shrink-0">
         <span className="text-slate-200 font-semibold text-xs flex items-center gap-2 tracking-widest uppercase">Sentra Engine <span className="bg-slate-800 text-slate-300 text-[9px] px-1.5 py-0.5 rounded font-mono">v1.0</span></span>
      </div>
    </>
  );

  return (
    <div className="flex h-[100dvh] bg-background text-foreground overflow-hidden">
      
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-64 bg-card border-r border-border flex-col relative z-20">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="md:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: "spring", bounce: 0, duration: 0.3 }}
              className="md:hidden fixed inset-y-0 left-0 w-72 bg-card border-r border-border flex flex-col z-50 shadow-2xl"
            >
              <SidebarContent />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 bg-background relative z-10">
        <header className="h-14 flex items-center justify-between px-4 sm:px-8 border-b border-border bg-card/50 backdrop-blur shrink-0">
          <div className="flex items-center gap-3">
             <button 
                onClick={() => setIsMobileOpen(true)}
                className="md:hidden p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
             >
                <Menu className="w-5 h-5" />
             </button>
             <div className="flex items-center gap-2 text-sm text-slate-400 font-mono text-[11px] uppercase tracking-widest">
                <span>Sentra</span>
                <span className="text-slate-600">/</span>
                <span className="text-white">
                  {overviewNav.find(n => n.href === location.pathname)?.name || 'Dashboard'}
                </span>
             </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex h-6 px-2 rounded border border-slate-700 bg-slate-800 items-center justify-center text-[10px] font-bold text-slate-200 tracking-widest uppercase">
              SYS: OK
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background">
          <div className="px-4 py-6 sm:px-8 sm:py-8 min-h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
