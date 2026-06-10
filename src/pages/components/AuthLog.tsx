import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ArrowRight } from 'lucide-react';

export function AuthLog() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@sentra.security', password: 'password' })
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('token', data.token);
        navigate('/dashboard');
      }
    } catch(e) {
      console.error(e);
      // Fallback for demo purposes
      navigate('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex flex-col items-center">
           <div className="w-12 h-12 flex items-center justify-center mb-4">
             <Shield className="h-10 w-10 text-blue-600" />
           </div>
           <h2 className="text-center text-xl font-semibold text-slate-200 tracking-tight">
             Sentra Engine Authentication
           </h2>
           <p className="mt-2 text-center text-xs font-mono text-slate-500">
             Authorize session or proceed with anonymous telemetry evaluation.
           </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-[400px]">
        <div className="bg-[#111827] py-8 px-4 sm:px-10 border border-slate-800 rounded-lg shadow-sm">
          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                Operator Email
              </label>
              <input
                type="email"
                required
                defaultValue="admin@system.local"
                className="block w-full bg-[#0B1220] border border-slate-800 rounded py-2 px-3 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                Passphrase
              </label>
              <input
                type="password"
                required
                defaultValue="••••••••"
                className="block w-full bg-[#0B1220] border border-slate-800 rounded py-2 px-3 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2 px-4 rounded text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors disabled:opacity-50"
              >
                {isLoading ? (
                   <span className="flex items-center gap-2">Authenticating...</span>
                ) : (
                  'AUTHORIZE SESSION'
                )}
              </button>
            </div>
            
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-[#111827] px-2 text-[10px] uppercase font-bold tracking-widest text-slate-600">
                  Optional Access
                </span>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full flex justify-center items-center gap-2 py-2 px-4 rounded border border-slate-700 bg-transparent text-xs font-mono text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-colors"
              >
                PROCEED UN-AUTHENTICATED
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
