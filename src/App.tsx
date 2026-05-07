/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { auth, db, serverTimestamp, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Calendar, Cake, LayoutDashboard, Sparkles, Settings, Bell, Search, LogOut, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Pages/Sections
import Dashboard from './components/Dashboard';
import CalendarView from './components/CalendarView';
import BirthdaysView from './components/BirthdaysView';
import AIPlanner from './components/AIPlanner';
import SettingsView from './components/SettingsView';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Ensure user exists in Firestore
        const userDoc = doc(db, 'users', user.uid);
        const snap = await getDoc(userDoc);
        if (!snap.exists()) {
          try {
            await setDoc(userDoc, {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName,
              photoURL: user.photoURL,
              createdAt: serverTimestamp(),
              settings: {
                theme: 'light',
                notificationsEnabled: true,
                workStartTime: '09:00',
                workEndTime: '17:00'
              }
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
          }
        }
      }
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = () => auth.signOut();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-4 border-slate-200 border-t-indigo-600 rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-8"
        >
          <div className="space-y-4">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl transform -rotate-3">
              <Calendar className="text-white w-8 h-8" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 font-sans">SmartLife Calendar</h1>
            <p className="text-slate-500 font-sans leading-relaxed">
              Plan your life with AI. Manage birthdays, track meetings, and optimize your time with a single tap.
            </p>
          </div>
          <button 
            onClick={handleLogin}
            className="w-full py-4 bg-indigo-600 text-white rounded-xl font-medium tracking-tight hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 shadow-lg hover:shadow-xl active:scale-[0.98]"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5 bg-white rounded-full p-0.5" />
            Continue with Google
          </button>
          <p className="text-xs text-slate-400 font-mono uppercase tracking-widest">Secured by Firebase & Google</p>
        </motion.div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'calendar': return <CalendarView />;
      case 'birthdays': return <BirthdaysView />;
      case 'ai': return <AIPlanner />;
      case 'settings': return <SettingsView />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="h-screen w-screen flex bg-slate-50 overflow-hidden font-sans text-slate-800">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: sidebarOpen ? 240 : 80 }}
        className="h-full bg-white border-r border-slate-200 flex flex-col relative z-20 shadow-sm"
      >
        <div className="p-6 flex items-center gap-3 overflow-hidden whitespace-nowrap">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex-shrink-0 flex items-center justify-center shadow-lg shadow-indigo-200">
            <Calendar className="text-white w-5 h-5" />
          </div>
          {sidebarOpen && <span className="font-bold text-lg tracking-tight">SmartLife</span>}
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-4">
          <NavItem active={activeTab === 'dashboard'} icon={LayoutDashboard} label="Dashboard" onClick={() => setActiveTab('dashboard')} open={sidebarOpen} />
          <NavItem active={activeTab === 'calendar'} icon={Calendar} label="Calendar" onClick={() => setActiveTab('calendar')} open={sidebarOpen} />
          <NavItem active={activeTab === 'birthdays'} icon={Cake} label="Birthdays" onClick={() => setActiveTab('birthdays')} open={sidebarOpen} />
          <NavItem active={activeTab === 'ai'} icon={Sparkles} label="AI Planner" onClick={() => setActiveTab('ai')} open={sidebarOpen} />
          <NavItem active={activeTab === 'settings'} icon={Settings} label="Settings" onClick={() => setActiveTab('settings')} open={sidebarOpen} />
        </nav>

        <div className="p-4 mt-auto">
          <button 
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-3 p-3 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all",
              !sidebarOpen && "justify-center"
            )}
          >
            <LogOut size={18} />
            {sidebarOpen && <span className="text-sm font-medium">Sign Out</span>}
          </button>
        </div>

        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm hover:bg-slate-50 z-30"
        >
          {sidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </motion.aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Header */}
        <header className="h-14 px-6 flex items-center justify-between border-b border-slate-200 bg-white/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-xs group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={16} />
              <input 
                type="text" 
                placeholder="Search..." 
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 pl-9 pr-3 text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-400 transition-all outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="relative text-slate-500 hover:text-slate-900 transition-colors bg-slate-50 p-2 rounded-lg border border-slate-200">
              <Bell size={18} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold leading-none">{user.displayName}</p>
                <p className="text-[10px] text-slate-500 mt-1">{user.email}</p>
              </div>
              <img 
                src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
                alt="Profile" 
                className="w-8 h-8 rounded-lg object-cover ring-2 ring-slate-100 shadow-sm"
              />
            </div>
          </div>
        </header>

        {/* Scrollable View Area */}
        <div className="flex-1 overflow-y-auto p-6 relative bg-[#F8FAFC]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.15 }}
              className="max-w-7xl mx-auto"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function NavItem({ active, icon: Icon, label, onClick, open }: { active: boolean, icon: any, label: string, onClick: () => void, open: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-2.5 rounded-lg transition-all duration-200 group relative",
        active 
          ? "bg-indigo-50 text-indigo-700 font-semibold" 
          : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
      )}
    >
      <Icon size={18} className={cn(active ? "text-indigo-600" : "group-hover:scale-105 transition-transform")} />
      {open && <span className="text-sm tracking-tight">{label}</span>}
      {!open && active && <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-indigo-600 rounded-l-full" />}
    </button>
  );
}
