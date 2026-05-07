import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, addDoc, deleteDoc, Timestamp, orderBy } from 'firebase/firestore';
import { db, auth, serverTimestamp, handleFirestoreError, OperationType } from '../lib/firebase';
import { Birthday } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Cake, Plus, Trash2, Calendar, Search, Bell, X, Phone, Mail } from 'lucide-react';
import { format, differenceInDays, addYears, setYear } from 'date-fns';

export default function BirthdaysView() {
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // New Birthday Form
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState('');

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, `users/${user.uid}/birthdays`),
      orderBy('name', 'asc')
    );

    const unsub = onSnapshot(q, (snap) => {
      setBirthdays(snap.docs.map(d => ({ id: d.id, ...d.data() } as Birthday)));
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const handleAddBirthday = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user || !newName || !newDate) return;

    try {
      await addDoc(collection(db, `users/${user.uid}/birthdays`), {
        name: newName,
        date: Timestamp.fromDate(new Date(newDate)),
        reminders: { daily: true, weekly: false, monthly: false, yearly: true },
        createdAt: serverTimestamp()
      });
      setNewName('');
      setNewDate('');
      setIsAddModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/birthdays`);
    }
  };

  const handleDelete = async (id: string) => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/birthdays`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/birthdays/${id}`);
    }
  };

  const filteredBirthdays = birthdays.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getUpcomingDays = (date: Date) => {
    const today = new Date();
    const bdayThisYear = setYear(date, today.getFullYear());
    const nextBday = bdayThisYear < today ? addYears(bdayThisYear, 1) : bdayThisYear;
    return differenceInDays(nextBday, today);
  };

  return (
    <div className="space-y-6 min-h-screen">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Birthdays & Contacts</h2>
          <p className="text-xs text-slate-500 font-medium tracking-tight">Syncing {birthdays.length} celebrations across devices.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-200"
          >
            <Plus size={14} /> Add Person
          </button>
        </div>
      </header>

      <div className="flex items-center gap-3 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
        <Search className="ml-2 text-slate-400" size={16} />
        <input 
          type="text" 
          placeholder="Filter by name..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 bg-transparent border-none outline-none py-1.5 text-xs font-semibold"
        />
        {searchQuery && <button onClick={() => setSearchQuery('')} className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400"><X size={14} /></button>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-20">
        <AnimatePresence>
          {filteredBirthdays.map((b, i) => (
            <motion.div 
              layout
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: i * 0.03 }}
              key={b.id} 
              className="bg-white rounded-2xl border border-slate-200 p-4 relative group overflow-hidden hover:border-pink-200 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 bg-pink-50 rounded-lg flex items-center justify-center text-pink-500 font-bold text-lg relative group-hover:scale-105 transition-transform">
                  {b.name.charAt(0)}
                </div>
                <button 
                  onClick={() => handleDelete(b.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-0.5 truncate">{b.name}</h4>
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1 uppercase tracking-tight">
                    <Calendar size={10} /> {format(b.date.toDate(), 'MMM dd, yyyy')}
                  </p>
                  <span className="text-[9px] font-black text-pink-600 bg-pink-50 px-1.5 py-0.5 rounded tracking-tighter uppercase">
                    In {getUpcomingDays(b.date.toDate())} Days
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                <div className="flex gap-2">
                  <button className="p-1.5 text-slate-300 hover:text-indigo-600 transition-colors"><Mail size={16} /></button>
                  <button className="p-1.5 text-slate-300 hover:text-indigo-600 transition-colors"><Phone size={16} /></button>
                </div>
                <button className="text-[10px] font-bold text-slate-400 hover:text-indigo-600 uppercase tracking-widest leading-none">Profile</button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 text-left">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px]" 
            />
            <motion.div 
              initial={{ opacity: 0, y: 30, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.98 }}
              className="bg-white w-full max-w-sm rounded-[1.5rem] shadow-2xl relative z-10 overflow-hidden border border-slate-200"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-lg font-bold tracking-tight text-slate-900">Add Celebration</h3>
                <button onClick={() => setIsAddModalOpen(false)} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors"><X size={18}/></button>
              </div>
              <form onSubmit={handleAddBirthday} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Full Identity</label>
                  <input 
                    required
                    type="text" 
                    placeholder="Friend's full name" 
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:ring-1 focus:ring-indigo-500 outline-none text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Birth Date</label>
                  <input 
                    required
                    type="date" 
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:ring-1 focus:ring-indigo-500 outline-none text-xs"
                  />
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <Bell size={12} className="text-indigo-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Reminders pre-configured</span>
                </div>
                <button 
                  type="submit"
                  className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold text-sm shadow-xl shadow-indigo-100 active:scale-[0.98] transition-all hover:bg-indigo-500"
                >
                  Create Record
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
