import { Activity } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface LogEntry {
  id: string;
  target: string;
  type: string;
  result: string;
  score: number;
  createdAt: string;
}

export function LogTable({ data }: { data: LogEntry[] }) {
  return (
    <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0F1623]">
              <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Timestamp</th>
              <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Target</th>
              <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Verdict</th>
              <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Risk Score</th>
              <th className="px-6 py-3 text-right text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {data?.map((scan) => (
              <tr key={scan.id} className="hover:bg-slate-800/30 transition-colors group">
                <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-mono">
                  {new Date(scan.createdAt).toLocaleString('en-US', { hour12: false, month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs font-mono text-slate-400 uppercase">
                  {scan.type}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-200">
                  {scan.target.length > 40 ? scan.target.substring(0, 40) + '...' : scan.target}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${
                      scan.result === 'clean' || scan.result === 'safe' ? 'bg-emerald-500/10 text-emerald-400' :
                      scan.result === 'suspicious' ? 'bg-amber-500/10 text-amber-400' :
                      'bg-red-500/10 text-red-400'
                  }`}>
                    {scan.result.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                   <div className="flex items-center gap-2">
                      <span className="font-mono text-xs w-6">{scan.score}</span>
                      <div className="w-12 h-1.5 bg-slate-800 rounded overflow-hidden">
                         <div className={`h-full ${scan.score > 75 ? 'bg-red-500' : scan.score > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${scan.score}%` }}></div>
                      </div>
                   </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <Link 
                    to={scan.type === 'apk' ? `/apk` : `/url`} 
                    className="text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors tracking-wide uppercase"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
            {(!data || data.length === 0) && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500">
                     <Activity className="w-6 h-6 mb-2 opacity-50" />
                     <p className="text-sm">No activity recorded.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
