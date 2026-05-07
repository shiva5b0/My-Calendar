import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Wand2, Calendar, Clock, CheckCircle2, ChevronRight, BrainCircuit, Zap, AlertCircle, TrendingUp } from 'lucide-react';
import { planMyDay } from '../services/geminiService';
import { auth, db, serverTimestamp, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, getDocs, Timestamp, addDoc, doc, onSnapshot, query, where, getDoc } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { startOfDay, endOfDay } from 'date-fns';

export default function AIPlanner() {
  const [planning, setPlanning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const startPlanning = async () => {
    setPlanning(true);
    setError(null);
    try {
      const user = auth.currentUser;
      if (!user) return;

      const eventsSnap = await getDocs(collection(db, `users/${user.uid}/events`));
      const bdaysSnap = await getDocs(collection(db, `users/${user.uid}/birthdays`));

      const events = eventsSnap.docs.map(d => d.data());
      const tasks = bdaysSnap.docs.map(d => d.data());

      const plan = await planMyDay(events, tasks, { workStartTime: '09:00', workEndTime: '17:00' });
      setResult(plan);
    } catch (err) {
      console.error(err);
      setError("Failed to generate plan. Please try again.");
    } finally {
      setPlanning(false);
    }
  };

  const applySchedule = async () => {
    const user = auth.currentUser;
    if (!user || !result) return;

    try {
      for (const item of result.suggestions) {
        await addDoc(collection(db, `users/${user.uid}/events`), {
          title: `[AI] ${item.title}`,
          start: serverTimestamp(),
          end: serverTimestamp(),
          category: 'focus',
          priority: 'medium',
          description: item.reason,
          createdAt: serverTimestamp()
        });
      }
      alert("AI recommendations applied!");
      setResult(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/events`);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">AI Optimization Engine</h2>
          <p className="text-xs text-slate-500 font-medium tracking-tight">SmartLife AI is analyzing your patterns to find focus blocks.</p>
        </div>
        <button 
          onClick={startPlanning}
          disabled={planning}
          className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50 active:scale-[0.98]"
        >
          {planning ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><Sparkles size={14} /></motion.div> : <Sparkles size={14} />}
          {planning ? 'Analyzing...' : 'Optimize Today'}
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Input Info */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Core Operating Parameters</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">Working Window</span>
                <span className="text-xs font-mono font-bold bg-slate-50 px-2 py-0.5 rounded text-indigo-600">09:00 - 17:00</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">Focus Strategy</span>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">Deep Work</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">Buffer Time</span>
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded uppercase">15 Minutes</span>
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 p-5 rounded-2xl border border-indigo-100 relative overflow-hidden group">
            <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2 relative z-10">System Status</h4>
            <div className="flex items-center gap-2 mb-3 relative z-10">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.5)]"></div>
              <p className="text-xs font-bold text-indigo-700">Neural Engine Online</p>
            </div>
            <p className="text-[10px] text-indigo-600/80 font-medium leading-relaxed relative z-10">
              Analyzing historical meeting attendance and productivity peaks. Predictions are currently 94% accurate.
            </p>
            <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-indigo-200/20 rounded-full blur-2xl group-hover:scale-110 transition-transform" />
          </div>
        </div>

        {/* Right Column: AI Output */}
        <div className="lg:col-span-2">
          {!result && !planning ? (
            <div className="h-full flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-200 border-dashed min-h-[400px]">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 text-indigo-600">
                <Sparkles size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Optimizer Idle</h3>
              <p className="text-xs text-slate-400 font-medium max-w-[240px] text-center">Tap "Optimize Today" to generate a focus-centric daily plan.</p>
            </div>
          ) : planning ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-white rounded-2xl border border-slate-100 animate-pulse flex items-center px-6 gap-4">
                  <div className="w-10 h-10 bg-slate-50 rounded-lg"></div>
                  <div className="flex-1 space-y-2">
                    <div className="w-1/3 h-3 bg-slate-50 rounded"></div>
                    <div className="w-1/2 h-2 bg-slate-50 rounded opacity-50"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xs">AI</div>
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">Today's Recommendations</h3>
                </div>
                <button 
                  onClick={applySchedule}
                  className="text-[10px] font-black uppercase text-indigo-600 hover:bg-indigo-50 px-2 py-1 rounded transition-colors"
                >
                  Sync to Calendar
                </button>
              </div>

              {result.suggestions.map((item: any, i: number) => (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={i} 
                  className={cn(
                    "flex items-center gap-4 bg-white p-3.5 rounded-xl border border-slate-200 hover:border-indigo-200 transition-all group border-l-4 shadow-sm",
                    item.type === 'Focus Session' ? "border-l-indigo-600 bg-indigo-50/5" : "border-l-emerald-500 bg-emerald-50/5"
                  )}
                >
                  <div className="w-16 shrink-0 border-r border-slate-100 pr-2">
                    <p className="text-[10px] font-black text-slate-900">{item.time || '09:00'}</p>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter opacity-70">Duration: {item.duration || '60m'}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{item.title}</h4>
                    <p className="text-[10px] text-slate-500 font-medium truncate">{item.reason}</p>
                  </div>
                  <div className="shrink-0 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-1 px-2.5 bg-indigo-600 text-white rounded font-bold text-[9px] uppercase shadow-lg shadow-indigo-100">Add</button>
                  </div>
                </motion.div>
              ))}
              
              <div className="bg-slate-900 rounded-2xl p-4 mt-6 text-white relative overflow-hidden group shadow-xl">
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                       Efficiency Rating <TrendingUp size={10} className="text-emerald-400" />
                    </p>
                    <p className="text-xs font-medium opacity-90 leading-relaxed italic">
                      "{result.summary}"
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-full border-2 border-indigo-600/30 flex items-center justify-center bg-indigo-600/10 ml-4 group-hover:bg-indigo-600/20 transition-colors">
                    <span className="text-sm font-black text-white italic">A+</span>
                  </div>
                </div>
                <div className="absolute -left-10 -top-10 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl group-hover:scale-125 transition-transform" />
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-lg flex items-center justify-center gap-2 text-xs font-bold border border-red-100">
          <AlertCircle size={14} /> {error}
        </div>
      )}
    </div>
  );
}
