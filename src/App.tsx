import React, { useState } from 'react';
import { Search, Youtube, ShieldCheck, ShieldAlert, ShieldQuestion, Loader2, ExternalLink, RefreshCw, Activity, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Claim {
  claim: string;
  status?: 'Verdade' | 'Falso' | 'Indeterminado';
  explanation?: string;
  source?: string;
  loading?: boolean;
}

export default function App() {
  const [url, setUrl] = useState('https://www.youtube.com/watch?v=G1hkUDcIQqE');
  const [loading, setLoading] = useState(false);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [error, setError] = useState<string | null>(null);

  const analyzeVideo = async () => {
    setLoading(true);
    setError(null);
    setClaims([]);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const initialClaims = data.claims.map((c: any) => ({ ...c, loading: true }));
      setClaims(initialClaims);

      for (let i = 0; i < initialClaims.length; i++) {
        verifyClaim(initialClaims[i].claim, i);
      }
    } catch (err: any) {
      setError(err.message || 'Ocorreu um erro ao analisar o vídeo.');
    } finally {
      setLoading(false);
    }
  };

  const verifyClaim = async (claimText: string, index: number) => {
    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claim: claimText }),
      });
      const data = await response.json();
      
      setClaims(prev => prev.map((c, i) => 
        i === index ? { ...c, ...data, loading: false } : c
      ));
    } catch (err) {
      setClaims(prev => prev.map((c, i) => 
        i === index ? { ...c, status: 'Indeterminado', explanation: 'Erro na verificação', loading: false } : c
      ));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-8">
      <div className="max-w-[1200px] mx-auto flex flex-col h-full bg-white border border-slate-200 shadow-2xl rounded-sm p-6 md:p-10">
        {/* Header - Geometric Balance */}
        <header className="flex flex-col md:flex-row justify-between items-end border-b-2 border-slate-900 pb-6 mb-8">
          <div className="space-y-1">
            <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase leading-none">
              FactLens <span className="text-blue-600">AI</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest flex items-center gap-2">
              <Terminal size={12} /> VIDEO ANALYSIS ENGINE v4.2 // SESSION: {loading ? 'ACTIVE' : 'READY'}
            </p>
          </div>
          <div className="text-right mt-4 md:mt-0">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Source Interface</span>
            <div className="flex items-center gap-2 text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 border border-blue-100 rounded-sm">
              <Youtube size={14} />
              <span className="truncate max-w-[200px]">{url || 'no-source'}</span>
            </div>
          </div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Sidebar Area - Col 4 */}
          <section className="md:col-span-4 flex flex-col space-y-6">
            {/* Input Module */}
            <div className="bg-slate-50 p-6 border border-slate-200">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                <Search size={12} /> Input Controller
              </h3>
              <div className="space-y-4">
                <div className="relative">
                  <input 
                    type="text" 
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="URL do YouTube..."
                    className="w-full p-3 bg-white border border-slate-300 text-xs font-mono focus:border-slate-900 outline-none transition-colors"
                  />
                </div>
                <button 
                  onClick={analyzeVideo}
                  disabled={loading || !url}
                  className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-black uppercase tracking-widest py-4 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" size={14} /> : <RefreshCw size={14} />}
                  Execute Analysis
                </button>
              </div>
              {error && (
                <p className="text-red-600 text-[10px] font-bold mt-4 uppercase flex items-center gap-1">
                  <ShieldAlert size={12} /> {error}
                </p>
              )}
            </div>

            {/* Meta Stats info block */}
            <div className="bg-white p-6 border border-slate-200">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">System Parameters</h3>
              <dl className="space-y-4">
                {[
                  { label: 'Integrity Mode', val: 'STRICT' },
                  { label: 'Analysis Model', val: 'GEMINI-1.5-FLASH' },
                  { label: 'Search Provider', val: 'SERPER-GOOGLE' },
                ].map((item, i) => (
                  <div key={i} className="border-b border-slate-100 pb-2 flex justify-between items-end">
                    <dt className="text-[9px] uppercase font-bold text-slate-400 tracking-tighter">{item.label}</dt>
                    <dd className="text-xs font-mono font-bold text-slate-800">{item.val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* Results Sheet - Col 8 */}
          <section className="md:col-span-8 flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter flex items-center gap-3">
                Verified Fact Sheet
              </h2>
              <span className="px-3 py-1 bg-slate-900 text-white text-[10px] font-black rounded-sm uppercase tracking-widest">
                {claims.length} STATEMENTS
              </span>
            </div>

            <div className="bg-white border-x border-t border-slate-900 overflow-hidden flex flex-col min-h-[400px]">
              {/* Header Row */}
              <div className="grid grid-cols-12 gap-4 p-4 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest">
                <div className="col-span-5">Statement</div>
                <div className="col-span-2 text-center">Status</div>
                <div className="col-span-5">Analysis & Source</div>
              </div>

              {/* Data Rows */}
              <div className="flex-1 flex flex-col divide-y divide-slate-200">
                <AnimatePresence mode="popLayout initial={false}">
                  {claims.length > 0 ? (
                    claims.map((claim, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`grid grid-cols-12 gap-4 p-5 items-start transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}
                      >
                        <div className="col-span-5">
                          <p className="text-xs font-bold font-mono text-slate-900 leading-tight">
                            {idx + 1}. "{claim.claim}"
                          </p>
                        </div>
                        
                        <div className="col-span-2 flex justify-center">
                          {claim.loading ? (
                            <div className="w-12 h-5 bg-slate-200 animate-pulse rounded-sm" />
                          ) : (
                            <span className={`px-2 py-1 text-[9px] font-black rounded-sm uppercase tracking-tighter ${
                              claim.status === 'Verdade' ? 'bg-emerald-100 text-emerald-800' :
                              claim.status === 'Falso' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {claim.status}
                            </span>
                          )}
                        </div>

                        <div className="col-span-5 space-y-3">
                          {claim.loading ? (
                            <div className="space-y-2">
                              <div className="h-3 bg-slate-100 w-full rounded-sm animate-pulse" />
                              <div className="h-3 bg-slate-100 w-2/3 rounded-sm animate-pulse" />
                            </div>
                          ) : (
                            <>
                              <p className="text-[11px] text-slate-600 font-medium leading-relaxed italic">
                                {claim.explanation}
                              </p>
                              {claim.source && claim.source !== '#' && (
                                <a 
                                  href={claim.source} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="flex items-center gap-1 text-[9px] text-blue-600 hover:opacity-75 font-mono uppercase font-bold"
                                >
                                  <ExternalLink size={10} /> Link: {new URL(claim.source).hostname}
                                </a>
                              )}
                            </>
                          )}
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-300">
                      <Activity size={48} strokeWidth={1} className="mb-4 animate-pulse" />
                      <p className="text-[10px] font-black uppercase tracking-widest">Waiting for sequence input...</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
              <div className="bg-slate-900 h-1.5 w-full mt-auto" />
            </div>
          </section>
        </main>

        <footer className="mt-12 pt-6 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center">
          <div className="flex space-x-6">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${loading ? 'bg-amber-500 animate-ping' : 'bg-green-500'}`}></div>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Search Cluster: Latency 42ms</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">LLM Verified</span>
            </div>
          </div>
          <div className="text-[9px] text-slate-400 font-mono italic mt-4 md:mt-0 uppercase tracking-tight">
            Generated by FactLens Autonomous Agent • Kernel v0.8.2-stable
          </div>
        </footer>
      </div>
    </div>
  );
}
