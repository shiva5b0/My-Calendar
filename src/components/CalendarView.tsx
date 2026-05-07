import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, Timestamp, orderBy, where, deleteDoc, doc } from 'firebase/firestore';
import { db, auth, serverTimestamp, handleFirestoreError, OperationType } from '../lib/firebase';
import { CalendarEvent } from '../types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isToday, startOfWeek, endOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, MapPin, Clock, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New Event Form
  const [newTitle, setNewTitle] = useState('');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('10:00');
  const [newCategory, setNewCategory] = useState<CalendarEvent['category']>('meeting');

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, `users/${user.uid}/events`),
      orderBy('start', 'asc')
    );

    const unsub = onSnapshot(q, (snap) => {
      setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() } as CalendarEvent)));
    });

    return () => unsub();
  }, []);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const calendarDays = eachDayOfInterval({
    start: startOfWeek(monthStart),
    end: endOfWeek(monthEnd)
  });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user || !newTitle) return;

    const start = new Date(selectedDate);
    const [sH, sM] = newStartTime.split(':').map(Number);
    start.setHours(sH, sM, 0, 0);

    const end = new Date(selectedDate);
    const [eH, eM] = newEndTime.split(':').map(Number);
    end.setHours(eH, eM, 0, 0);

    try {
      await addDoc(collection(db, `users/${user.uid}/events`), {
        title: newTitle,
        start: Timestamp.fromDate(start),
        end: Timestamp.fromDate(end),
        category: newCategory,
        priority: 'medium',
        isAllDay: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setNewTitle('');
      setIsAddModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/events`);
    }
  };

  const getDayEvents = (day: Date) => {
    return events.filter(e => isSameDay(e.start.toDate(), day));
  };

  return (
    <div className="h-full flex flex-col gap-6 pb-10">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{format(currentDate, 'MMMM yyyy')}</h2>
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Active Schedule</p>
        </div>
        <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-slate-200">
          <button onClick={prevMonth} className="p-1.5 hover:bg-slate-50 rounded transition-colors"><ChevronLeft size={16} /></button>
          <button onClick={() => setCurrentDate(new Date())} className="px-2 py-1 text-[10px] font-bold uppercase tracking-widest hover:bg-slate-50 rounded">Now</button>
          <button onClick={nextMonth} className="p-1.5 hover:bg-slate-50 rounded transition-colors"><ChevronRight size={16} /></button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 overflow-hidden">
        {/* Main Grid */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 flex-1">
            {calendarDays.map((day, i) => {
              const dayEvents = getDayEvents(day);
              const isSelected = isSameDay(day, selectedDate);
              const isTodayDay = isToday(day);
              const isCurrentMonth = isSameMonth(day, monthStart);

              return (
                <div 
                  key={day.toISOString()}
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    "min-h-[100px] p-1.5 border-r border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer relative group",
                    !isCurrentMonth && "bg-slate-50/30 opacity-40 grayscale-[0.5]",
                    isSelected && "bg-indigo-50/30 ring-1 ring-inset ring-indigo-500/20"
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={cn(
                      "w-6 h-6 flex items-center justify-center text-xs font-bold rounded transition-all",
                      isTodayDay ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" : "text-slate-400 group-hover:text-slate-900",
                      isSelected && !isTodayDay && "text-indigo-600 bg-indigo-50"
                    )}>
                      {format(day, 'd')}
                    </span>
                    {dayEvents.length > 0 && <div className="w-1 h-1 rounded-full bg-slate-200" />}
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map(event => (
                      <div 
                        key={event.id}
                        className={cn(
                          "px-1.5 py-0.5 rounded text-[9px] font-bold truncate leading-tight border-l-2 shadow-sm",
                          event.category === 'meeting' ? "bg-white text-indigo-700 border-l-indigo-500" :
                          event.category === 'focus' ? "bg-white text-emerald-700 border-l-emerald-500" :
                          "bg-white text-slate-700 border-l-slate-400"
                        )}
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <p className="text-[8px] font-bold text-slate-400 pl-1 uppercase tracking-tighter">+{dayEvents.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="space-y-4">
          <div className="bg-slate-900 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden group">
            <div className="relative z-10">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">{format(selectedDate, 'EEEE')}</p>
              <h3 className="text-2xl font-black">{format(selectedDate, 'MMM d, yyyy')}</h3>
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="mt-6 w-full py-2.5 bg-indigo-600 text-white rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-indigo-500 active:scale-[0.98] transition-all text-xs"
              >
                <Plus size={14} /> Create New Event
              </button>
            </div>
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/5 rounded-full blur-2xl transition-transform group-hover:scale-110" />
          </div>

          <div className="space-y-2">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Task Agenda</h4>
            <div className="space-y-2">
              {getDayEvents(selectedDate).length > 0 ? getDayEvents(selectedDate).map(event => (
                <div key={event.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden group border-l-4 border-l-transparent hover:border-l-indigo-500 transition-all">
                  <div className={cn(
                    "absolute left-0 top-0 bottom-0 w-1",
                    event.category === 'meeting' ? "bg-indigo-500" : 
                    event.category === 'focus' ? "bg-emerald-500" : "bg-slate-400"
                  )} />
                  <p className="text-[9px] font-bold text-slate-400 flex items-center gap-1 mb-1">
                    <Clock size={10} /> {format(event.start.toDate(), 'p')}
                  </p>
                  <h5 className="text-xs font-bold text-slate-900 truncate">{event.title}</h5>
                  {event.location && <p className="text-[9px] text-slate-500 flex items-center gap-1 mt-1 truncate"><MapPin size={10} /> {event.location}</p>}
                </div>
              )) : (
                <div className="text-center py-8 px-4 border border-slate-200 border-dashed rounded-2xl bg-slate-50/50">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No Events Found</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Event Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-[2px]" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-2xl shadow-2xl relative z-10 overflow-hidden border border-slate-200"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-lg font-bold tracking-tight">Create Entry</h3>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{format(selectedDate, 'PPP')}</p>
                </div>
                <button onClick={() => setIsAddModalOpen(false)} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors"><X size={16}/></button>
              </div>
              <form onSubmit={handleAddEvent} className="p-6 space-y-5 text-left">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Description</label>
                  <input 
                    autoFocus
                    required
                    type="text" 
                    placeholder="Brief summary of event..." 
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:ring-1 focus:ring-indigo-500 outline-none text-sm font-medium"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Start Time</label>
                    <input 
                      type="time" 
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">End Time</label>
                    <input 
                      type="time" 
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Type</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['meeting', 'task', 'focus', 'personal'] as const).map(cat => (
                      <button 
                        key={cat}
                        type="button"
                        onClick={() => setNewCategory(cat)}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all tracking-tight",
                          newCategory === cat ? "bg-indigo-600 text-white shadow-md shadow-indigo-100" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold text-sm shadow-xl shadow-indigo-500/10 hover:bg-indigo-500 active:scale-[0.98] transition-all mt-2"
                >
                  Confirm Event
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
