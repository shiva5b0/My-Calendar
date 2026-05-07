import React from 'react';
import { User, Bell, Globe, Shield, CreditCard, ChevronRight } from 'lucide-react';
import { auth } from '../lib/firebase';

export default function SettingsView() {
  const user = auth.currentUser;

  return (
    <div className="max-w-3xl space-y-8 pb-20">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        <p className="text-stone-500">Manage your account, integrations, and preferences.</p>
      </header>

      <section className="space-y-4">
        <h3 className="text-xs font-black text-stone-400 uppercase tracking-widest px-2">Account Profile</h3>
        <div className="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm">
          <div className="flex items-center gap-6">
            <img src={user?.photoURL || ''} alt="Profile" className="w-20 h-20 rounded-[2rem] ring-4 ring-stone-50" />
            <div className="flex-1">
              <h4 className="text-xl font-bold">{user?.displayName}</h4>
              <p className="text-stone-500">{user?.email}</p>
              <button className="mt-3 text-xs font-bold text-stone-900 underline underline-offset-4">Change Profile Picture</button>
            </div>
            <button className="px-6 py-2 bg-stone-900 text-white rounded-xl text-sm font-bold shadow-lg shadow-stone-900/10">Save Changes</button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SettingsCard icon={Bell} title="Notifications" description="Email and push alerts" status="Enabled" />
        <SettingsCard icon={Globe} title="Cloud Sync" description="Google Drive & Calendar" status="Connected" />
        <SettingsCard icon={Shield} title="Security" description="Two-factor auth & login keys" status="Primary" />
        <SettingsCard icon={CreditCard} title="Subscription" description="Manage your Pro features" status="Spark Free" />
      </section>

      <div className="bg-stone-50 rounded-3xl p-8 border border-stone-200 border-dashed text-center">
        <p className="text-sm font-bold text-stone-400 uppercase tracking-widest mb-2">Danger Zone</p>
        <button className="text-red-600 font-bold hover:underline">Delete account and erase all data from SmartLife servers</button>
      </div>
    </div>
  );
}

function SettingsCard({ icon: Icon, title, description, status }: any) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-stone-200 flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer group">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-stone-50 rounded-2xl flex items-center justify-center text-stone-900 group-hover:scale-110 transition-transform">
          <Icon size={20} />
        </div>
        <div>
          <h5 className="font-bold text-stone-900">{title}</h5>
          <p className="text-xs text-stone-500">{description}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{status}</span>
        <ChevronRight size={16} className="text-stone-300" />
      </div>
    </div>
  );
}
