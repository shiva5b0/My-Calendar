import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot, where, Timestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { CalendarEvent, Birthday } from '../types';
import { motion } from 'motion/react';
import { Plus, Cake, Calendar, Sparkles, TrendingUp, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function Dashboard() {
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarEvent[]>([]);
  const [upcomingBirthdays, setUpcomingBirthdays] = useState<Birthday[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    // Fetch upcoming events (next 5)
    const now = Timestamp.now();
    const eventQuery = query(
      collection(db, `users/${user.uid}/events`),
      where('start', '>=', now),
      orderBy('start', 'asc'),
      limit(5)
    );

    const unsubEvents = onSnapshot(eventQuery, (snap) => {
      setUpcomingEvents(snap.docs.map(d => ({ id: d.id, ...d.data() } as CalendarEvent)));
    });

    // Fetch upcoming birthdays
    const birthdayQuery = query(
      collection(db, `users/${user.uid}/birthdays`),
      limit(5)
    );

    const unsubBirthdays = onSnapshot(birthdayQuery, (snap) => {
      setUpcomingBirthdays(snap.docs.map(d => ({ id: d.id, ...d.data() } as Birthday)));
      setLoading(false);
    });

    return () => {
      unsubEvents();
      unsubBirthdays();
    };
  }, []);

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">Main Dashboard</h2>
        <p className="text-xs text-slate-500 font-medium">Monitoring your schedule for Oct 12 - Oct 18, 2023</p>
      </header>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon={Calendar} label="Events Today" value="3" trend="+1" trendUp={true} />
        <StatCard icon={Clock} label="Focus Hours" value="4.5h" trend="82%" trendUp={true} />
        <StatCard icon={TrendingUp} label="Productivity" value="88" trend="10%" trendUp={true} />
        <StatCard icon={Sparkles} label="AI Insights" value="5" trend="New" trendUp={true} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Feed: Events */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase font-bold tracking-widest text-slate-400">Upcoming Agenda</h3>
            <button className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-slate-400 hover:text-slate-900 transition-colors">
              Manage All <Plus size={12} />
            </button>
          </div>

          <div className="space-y-2">
            {upcomingEvents.length > 0 ? upcomingEvents.map((event, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={event.id} 
                className={cn(
                  "flex items-center gap-4 bg-white p-3 rounded-xl border border-slate-200 hover:border-indigo-200 transition-all cursor-pointer group border-l-4",
                  event.category === 'meeting' ? "border-l-indigo-500" : 
                  event.category === 'focus' ? "border-l-emerald-500" :
                  "border-l-slate-300"
                )}
              >
                <div className="w-10 text-center shrink-0">
                  <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">{format(event.start.toDate(), 'EEE')}</p>
                  <p className="text-lg font-bold leading-none">{format(event.start.toDate(), 'dd')}</p>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{event.title}</h4>
                  <p className="text-[10px] text-slate-500 font-medium">{format(event.start.toDate(), 'p')} — {event.location || 'Online'}</p>
                </div>
                <div className={cn(
                  "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-tighter",
                  event.category === 'meeting' ? "bg-indigo-50 text-indigo-600" : 
                  event.category === 'focus' ? "bg-emerald-50 text-emerald-600" :
                  "bg-slate-100 text-slate-600"
                )}>
                  {event.category}
                </div>
              </motion.div>
            )) : (
              <div className="flex flex-col items-center justify-center p-10 bg-slate-50/50 rounded-2xl border border-slate-200 border-dashed">
                <Calendar className="text-slate-300 mb-2" size={32} />
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">No Active Events</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Feed: Birthdays */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase font-bold tracking-widest text-slate-400">Celebrations</h3>
            <span className="text-[10px] font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded-full uppercase tracking-tighter">OCTOBER</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
            {upcomingBirthdays.length > 0 ? upcomingBirthdays.map((b) => (
              <div key={b.id} className="flex items-center gap-3 group">
                <div className="w-9 h-9 bg-pink-50 rounded-lg flex items-center justify-center text-pink-500 font-bold text-sm shrink-0">
                  {b.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{b.name}</p>
                  <p className="text-[10px] text-slate-400 font-medium">{format(b.date.toDate(), 'MMM dd')}</p>
                </div>
                <button className="text-[10px] font-bold text-indigo-600 hover:underline">Wish</button>
              </div>
            )) : (
              <p className="text-[10px] text-slate-400 font-bold uppercase text-center py-4">No Birthdays</p>
            )}
            <button className="w-full py-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-2 border border-slate-200">
              <Plus size={12} /> Add Contact
            </button>
          </div>

          {/* AI Tip Card */}
          <div className="bg-indigo-900 rounded-2xl p-5 text-white overflow-hidden relative group shadow-xl">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400">SmartLife AI</h4>
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              </div>
              <p className="text-xs font-medium leading-relaxed mb-4 opacity-90">
                Found 2 overlaps for tomorrow. Suggested rescheduling for "Sprint Sync" to 4PM to maintain 2h focus block.
              </p>
              <div className="flex gap-2">
                <button className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded text-[10px] font-bold shadow-lg transition-colors">Approve</button>
                <button className="flex-1 py-1.5 bg-indigo-800 hover:bg-indigo-700/50 rounded text-[10px] font-bold transition-colors">Dismiss</button>
              </div>
            </div>
            <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-indigo-400/20 rounded-full blur-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, trend, trendUp }: any) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
      <div className="flex items-center justify-between mb-2">
        <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-500 group-hover:text-indigo-600 group-hover:bg-indigo-50 transition-colors">
          <Icon size={16} />
        </div>
        <span className={cn(
          "text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-tighter",
          trendUp ? "text-emerald-600 bg-emerald-50" : "text-amber-600 bg-amber-50"
        )}>{trend}</span>
      </div>
      <p className="text-xl font-bold text-slate-900 leading-none">{value}</p>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">{label}</p>
    </div>
  );
}

// Helper for cn from standard pattern if not using lib/utils
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
