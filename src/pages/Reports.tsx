import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Download, Filter, Search, Loader2, Trash2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useState } from 'react';

export function Reports() {
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: reports, isLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: async () => {
      const res = await fetch('/api/reports');
      return res.json();
    }
  });

  const generateReport = useMutation({
    mutationFn: async () => {
      setIsGenerating(true);
      const res = await fetch('/api/reports/generate', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to generate report');
      return res.json();
    },
    onSuccess: () => {
      setIsGenerating(false);
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
    onError: () => setIsGenerating(false)
  });

  const deleteReport = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/reports/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    }
  });

  const handleDownload = (id: string) => {
    window.location.href = `/api/reports/${id}/download`;
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-200 tracking-tight mb-1">Intelligence Reports</h2>
            <p className="text-xs text-slate-500 font-mono">Archived threat intelligence reports & system telemetry.</p>
          </div>
          <button 
             onClick={() => generateReport.mutate()}
             disabled={isGenerating}
             className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <FileText className="w-3.5 h-3.5 mr-2" />}
            {isGenerating ? 'Compiling Archive...' : 'Issue New Report'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-sm">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
             <input
               type="text"
               placeholder="Search by ID or attributes..."
               className="w-full pl-9 pr-4 py-1.5 bg-[#0B1220] border border-slate-800 rounded text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
             />
          </div>
          <button className="flex items-center px-3 py-1.5 border border-slate-800 bg-[#0B1220] text-[11px] font-semibold uppercase tracking-widest text-slate-400 rounded hover:border-slate-700 hover:text-slate-200 transition-colors">
             <Filter className="w-3.5 h-3.5 mr-2" />
             Filters
          </button>
        </div>

        <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mb-3 text-slate-400" />
              <p className="text-[10px] font-mono tracking-widest uppercase">Querying datastore...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-[#0F1623] border-b border-slate-800">
                    <th className="px-6 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Report ID</th>
                    <th className="px-6 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Title</th>
                    <th className="px-6 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Timestamp</th>
                    <th className="px-6 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {reports?.map((report: any) => (
                    <tr key={report.id} className="hover:bg-slate-800/30 transition-colors group">
                      <td className="px-6 py-4 whitespace-nowrap text-xs font-mono text-slate-500">{report.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-200">{report.title}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-mono">
                         {new Date(report.date).toLocaleString('en-US', { hour12: false, month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase bg-slate-800 text-slate-300">
                          {report.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                           <button 
                             onClick={() => handleDownload(report.id)}
                             className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded transition-colors"
                             title="Export Data"
                           >
                             <Download className="w-3.5 h-3.5" />
                           </button>
                           <button 
                             onClick={() => deleteReport.mutate(report.id)}
                             className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                             title="Purge Record"
                           >
                             <Trash2 className="w-3.5 h-3.5" />
                           </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {reports?.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center">
                         <div className="flex flex-col items-center justify-center text-slate-500">
                           <FileText className="w-6 h-6 mb-2 opacity-50" />
                           <span className="text-xs font-mono">No reports found in target index.</span>
                         </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
