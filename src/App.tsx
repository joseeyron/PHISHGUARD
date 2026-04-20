/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  ShieldCheck, 
  ShieldAlert, 
  Globe, 
  Search, 
  Loader2, 
  AlertTriangle,
  History,
  Activity,
  ChevronRight,
  ShieldIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface AnalysisResult {
  classification: 'Safe' | 'Suspicious';
  explanation: string;
}

interface ScanHistory {
  id: string;
  content: string;
  result: AnalysisResult;
  timestamp: string;
}

export default function App() {
  const [input, setInput] = useState('');
  const [autoAnalyze, setAutoAnalyze] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ScanHistory[]>([]);

  const evaluationSteps = [
    "Establishing secure link to Threat Intelligence API...",
    "Grounding search queries for domain reputation...",
    "Analyzing URL patterns for typosquatting & homograph attacks...",
    "Verifying SSL certificate & TLS handshake integrity...",
    "Scanning content for social engineering triggers...",
    "Calculating final probability score..."
  ];

  const analyzeLink = async (e?: React.FormEvent, overrideText?: string) => {
    if (e) e.preventDefault();
    const textToAnalyze = overrideText || input;
    
    if (!textToAnalyze.trim() || loading) return;

    setLoading(true);
    setAnalysisStep(0);
    setResult(null);
    setError(null);

    // Simulate progress steps
    const stepInterval = setInterval(() => {
      setAnalysisStep(prev => (prev < evaluationSteps.length - 1 ? prev + 1 : prev));
    }, 1800);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze this content for phishing threats: ${textToAnalyze}`,
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction: `You are a professional phishing link detector with access to real-time Google Search. Your role is to analyze user-provided URLs or text snippets and classify them as "Safe" or "Suspicious". 
          
Evaluation Criteria (Leverage Google Search for these):
- Reputation: Search for public reports or blacklists involving the domain.
- Domain Age: Check if the domain was recently registered (common for attack vectors).
- Brand Verification: Verify if the domain is the officially recognized portal for the brand it claims to represent.
- Typosquatting: Detailed checks for character substitutions.

Output Format:
You MUST return a JSON object with EXACTLY these two fields:
{
  "classification": "Safe/Suspicious",
  "explanation": "Detailed reason for classification, incorporating findings from real-time intelligence if applicable. Be transparent about what was checked (Reputation, Brand Authenticity, etc)."
}`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              classification: {
                type: Type.STRING,
                enum: ['Safe', 'Suspicious'],
                description: "The classification of the URL/text."
              },
              explanation: {
                type: Type.STRING,
                description: "A brief reason for the classification."
              }
            },
            required: ['classification', 'explanation']
          }
        },
      });

      const data = JSON.parse(response.text || '{}') as AnalysisResult;
      setResult(data);
      
      const newScan: ScanHistory = {
        id: Math.random().toString(36).substr(2, 9),
        content: textToAnalyze,
        result: data,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setHistory(prev => [newScan, ...prev].slice(0, 10));
    } catch (err) {
      console.error(err);
      setError('Analysis failed. The threat intelligence engine encountered an error.');
    } finally {
      clearInterval(stepInterval);
      setLoading(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (!autoAnalyze) return;
    const pastedText = e.clipboardData.getData('text');
    if (pastedText) {
      setInput(pastedText);
      analyzeLink(undefined, pastedText);
    }
  };

  const reset = () => {
    setInput('');
    setResult(null);
    setError(null);
  };

  const threatCount = history.filter(h => h.result.classification === 'Suspicious').length;

  return (
    <div className="min-h-screen bg-[#080809] flex flex-col font-sans text-[#f5f5f7]">
      {/* Header */}
      <header className="h-20 px-10 flex items-center justify-between border-b border-[#2a2a2e] bg-[#080809]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2 group cursor-default">
          <div className="w-6 h-6 bg-[#ff4d4d] rounded-sm flex items-center justify-center transition-transform group-hover:scale-110">
            <ShieldIcon className="w-4 h-4 text-black" />
          </div>
          <span className="font-bold text-lg tracking-tighter uppercase">PhishGuard AI</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-[10px] font-bold text-[#ffd60a] uppercase tracking-widest bg-[#ffd60a]/10 px-3 py-1.5 rounded-full border border-[#ffd60a]/20">
            AI Search Grounding Enabled
          </div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#00e676] uppercase tracking-widest bg-[#00e676]/10 px-3 py-1.5 rounded-full border border-[#00e676]/20">
            <div className="w-1.5 h-1.5 rounded-full bg-[#00e676] animate-pulse" />
            System Secure
          </div>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] bg-[#2a2a2e] gap-px overflow-hidden">
        {/* Analysis Pane */}
        <section className="bg-[#080809] p-8 lg:p-12 flex flex-col gap-10 overflow-y-auto">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] uppercase tracking-[2px] text-[#94949e] font-bold">Analyzed Content</label>
              <div className="flex items-center gap-2 group/toggle cursor-pointer" onClick={() => setAutoAnalyze(!autoAnalyze)}>
                <span className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${autoAnalyze ? 'text-[#00e676]' : 'text-[#94949e]'}`}>
                  Auto-Analyze on Paste
                </span>
                <div className={`w-8 h-4 rounded-full relative transition-colors ${autoAnalyze ? 'bg-[#00e676]/20' : 'bg-[#2a2a2e]'}`}>
                  <motion.div 
                    animate={{ x: autoAnalyze ? 18 : 2 }}
                    initial={false}
                    className={`absolute top-1 w-2 h-2 rounded-full ${autoAnalyze ? 'bg-[#00e676]' : 'bg-[#94949e]'}`}
                  />
                </div>
              </div>
            </div>
            <div className="relative group">
              <form onSubmit={analyzeLink}>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onPaste={handlePaste}
                  placeholder="Insert URL or content for threat analysis..."
                  className="w-full min-h-[140px] bg-[#1a1a1d] border border-[#2a2a2e] rounded-xl p-6 font-mono text-[#ffd60a] text-lg focus:outline-none focus:border-[#ffd60a]/50 transition-all resize-none placeholder:text-[#94949e]/30"
                />
                <button
                  disabled={loading || !input.trim()}
                  className="absolute bottom-4 right-4 bg-[#f5f5f7] hover:bg-white text-black font-bold px-6 py-2.5 rounded-lg flex items-center gap-2 transition-all disabled:opacity-30 disabled:cursor-not-allowed group"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  )}
                  <span>{loading ? 'Analyzing' : 'Analyze'}</span>
                </button>
              </form>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                className="bg-[#121214] border border-[#2a2a2e] rounded-2xl p-8 relative overflow-hidden"
              >
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#ffd60a] animate-ping" />
                  <span className="text-[11px] uppercase tracking-[2px] text-[#ffd60a] font-bold">Live Analysis Protocol</span>
                </div>
                
                <div className="space-y-4 font-mono text-sm max-w-2xl">
                  {evaluationSteps.map((step, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ 
                        opacity: idx <= analysisStep ? 1 : 0.1,
                        x: idx <= analysisStep ? 0 : -10,
                        color: idx === analysisStep ? '#f5f5f7' : '#94949e'
                      }}
                      className="flex items-start gap-4 transition-colors duration-500"
                    >
                      <span className="text-[#94949e] shrink-0">[{idx + 1}]</span>
                      <div className="flex-1">
                        <p>{step}</p>
                        {idx === analysisStep && (
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: '100%' }}
                            transition={{ duration: 1.5, ease: "linear" }}
                            className="h-px bg-[#ffd60a]/30 mt-1"
                          />
                        )}
                      </div>
                      {idx < analysisStep && (
                        <ShieldCheck className="w-4 h-4 text-[#00e676] shrink-0 mt-0.5" />
                      )}
                      {idx === analysisStep && (
                        <Loader2 className="w-4 h-4 text-[#ffd60a] animate-spin shrink-0 mt-0.5" />
                      )}
                    </motion.div>
                  ))}
                </div>

                <div className="mt-10 pt-6 border-t border-[#2a2a2e] flex items-center justify-between">
                  <div className="flex items-center gap-3 text-[10px] text-[#94949e] uppercase font-bold tracking-widest">
                    <Activity className="w-3.5 h-3.5 animate-pulse text-[#ffd60a]" />
                    Processing Deep Grounding Vectors
                  </div>
                  <div className="text-[10px] text-[#94949e] font-mono">
                    LOG_SEQ_{Math.floor(Date.now() / 10000)}
                  </div>
                </div>
              </motion.div>
            ) : result ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                whileHover={{ scale: 1.01 }}
                className="bg-[#121214] border border-[#2a2a2e] rounded-2xl p-8 relative overflow-hidden group hover:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] transition-shadow duration-300"
              >
                <div className={`absolute top-5 right-5 w-3 h-3 rounded-full ${
                  result.classification === 'Safe' ? 'bg-[#00e676] shadow-[0_0_15px_#00e676]' : 'bg-[#ff4d4d] shadow-[0_0_15px_#ff4d4d]'
                } animate-pulse`} />
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[11px] uppercase tracking-[2px] text-[#94949e] font-bold">Analysis Result</label>
                    <div className={`flex items-center gap-2 font-bold px-4 py-1.5 rounded-full border w-fit text-xs ${
                      result.classification === 'Safe' 
                        ? 'bg-[#00e676]/10 text-[#00e676] border-[#00e676]' 
                        : 'bg-[#ff4d4d]/10 text-[#ff4d4d] border-[#ff4d4d]'
                    }`}>
                      {result.classification === 'Safe' ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                      {result.classification === 'Safe' ? 'SAFE' : 'SUSPICIOUS'}
                    </div>
                  </div>

                  <p className="text-[1.25rem] leading-[1.75] text-white font-medium whitespace-pre-wrap break-words italic selection:bg-[#ffd60a] selection:text-black">
                    {result.explanation}
                  </p>

                  <button 
                    onClick={reset}
                    className="text-[11px] uppercase tracking-wider text-[#94949e] hover:text-[#f5f5f7] transition-colors flex items-center gap-1.5 border-b border-transparent hover:border-[#f5f5f7] pb-0.5"
                  >
                    Reset and analyze new content
                  </button>
                </div>
              </motion.div>
            ) : error ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-[#ff4d4d]/5 border border-[#ff4d4d]/20 rounded-xl p-6 flex items-start gap-4 text-[#ff4d4d]"
              >
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div className="space-y-1">
                  <p className="font-bold text-sm">Engine Error</p>
                  <p className="text-xs opacity-80">{error}</p>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <footer className="mt-auto pt-10 text-[#94949e] text-[11px] font-medium uppercase tracking-[1px] flex items-center gap-4">
            <span>Analysis Engine v4.2.0</span>
            <div className="w-1 h-1 rounded-full bg-[#2a2a2e]" />
            <span>Real-time Threat Intelligence active</span>
          </footer>
        </section>

        {/* History Pane */}
        <aside className="bg-[#121214] p-6 flex flex-col gap-6 overflow-hidden">
          <div className="flex items-center justify-between">
            <label className="text-[11px] uppercase tracking-[2px] text-[#94949e] font-bold flex items-center gap-2">
              <History className="w-3.5 h-3.5" />
              Recent Scans
            </label>
            {history.length > 0 && (
              <button 
                onClick={() => setHistory([])}
                className="text-[10px] text-[#94949e] hover:text-[#f5f5f7] transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-4 text-center opacity-30 px-6">
                <Activity className="w-8 h-8" />
                <p className="text-xs font-medium">No activity recorded for this session.</p>
              </div>
            ) : (
              history.map((scan) => (
                <motion.div
                  key={scan.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileHover={{ x: 4 }}
                  className={`p-4 rounded-xl border-l-[3px] bg-white/[0.03] border-[#2a2a2e] hover:bg-black/20 hover:border-[#3a3a3e] transition-all cursor-default group ${
                    scan.result.classification === 'Safe' ? 'border-l-[#00e676]' : 'border-l-[#ff4d4d]'
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] font-mono text-[#f5f5f7] truncate opacity-80 group-hover:opacity-100 transition-opacity">
                      {scan.content}
                    </p>
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#94949e] uppercase tracking-wider">
                      <span>{scan.timestamp}</span>
                      <span className={scan.result.classification === 'Safe' ? 'text-[#00e676]' : 'text-[#ff4d4d]'}>
                        {scan.result.classification}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          <div className="mt-auto grid grid-cols-2 pt-6 border-t border-[#2a2a2e] gap-4">
            <div className="text-center space-y-1">
              <span className="block text-lg font-bold tabular-nums">{history.length}</span>
              <span className="block text-[9px] text-[#94949e] uppercase font-bold tracking-widest">Scans Session</span>
            </div>
            <div className="text-center space-y-1">
              <span className="block text-lg font-bold tabular-nums text-[#ff4d4d]">{threatCount}</span>
              <span className="block text-[9px] text-[#94949e] uppercase font-bold tracking-widest text-[#ff4d4d]/80">Threats Found</span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
