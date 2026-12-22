import React, { useState, useEffect } from 'react';
import { Heart, Sparkles, Image as ImageIcon, Dices, Lock, Menu, X, ShieldCheck, BookHeart, Timer, MailOpen } from 'lucide-react';
import { useCouple, playMelodiousChime } from '../context/CoupleContext';

const isManualTime = (value) => /^\\d{2}:\\d{2}$/.test(value || '');
const manualClock = (key, value, now) => {
  if (!isManualTime(value)) return null;
  const storageKey = '4ever-urs-manual-time-' + key;
  let anchor = null;
  try { const saved = JSON.parse(window.localStorage.getItem(storageKey) || 'null'); if (saved && saved.value === value && Number.isFinite(saved.anchorMs)) anchor = saved; } catch {}
  if (!anchor) { anchor = { value, anchorMs: now.getTime() }; try { window.localStorage.setItem(storageKey, JSON.stringify(anchor)); } catch {} }
  const [hours, minutes] = value.split(':').map(Number);
  const currentMs = ((hours * 60 + minutes) * 60000 + Math.max(0, now.getTime() - anchor.anchorMs)) % 86400000;
  const seconds = Math.floor(currentMs / 1000);
  const display = new Date(now); display.setHours(Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60, 0);
  return display.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
};
const formatTimezoneTime = (timeZone, now) => { try { return new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', minute: '2-digit', hour12: true }).format(now); } catch { return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } };
const getConfiguredTime = (key, value, now) => isManualTime(value) ? manualClock(key, value, now) : formatTimezoneTime(value, now);

export const Navbar = ({ activeTab, setActiveTab }) => {
  const { coupleSettings, isAdmin } = useCouple();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hisTime, setHisTime] = useState('');
  const [herTime, setHerTime] = useState('');
  useEffect(() => {
    const updateClocks = () => { const now = new Date(); setHisTime(getConfiguredTime('his', coupleSettings.his_timezone || 'America/New_York', now)); setHerTime(getConfiguredTime('her', coupleSettings.her_timezone || 'Asia/Tokyo', now)); };
    updateClocks(); const interval = window.setInterval(updateClocks, 1000); return () => window.clearInterval(interval);
  }, [coupleSettings.his_timezone, coupleSettings.her_timezone]);

  const navItems = [
    { id: 'home', label: 'Sanctuary', icon: Heart },
    { id: 'memories', label: 'Hall of Memories', icon: ImageIcon },
    { id: 'journal', label: 'Journal', icon: BookHeart },
    { id: 'openwhen', label: 'Open When…', icon: MailOpen },
    { id: 'timecapsule', label: 'Time Capsule', icon: Timer },
    { id: 'activities', label: 'Date Generator', icon: Dices },
    { id: 'admin', label: 'Admin Panel', icon: Lock }
  ];
  const handleTabChange = (tabId) => { playMelodiousChime(); setActiveTab(tabId); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return <header className="sticky top-0 z-40 w-full border-b border-rose-900/30 bg-velvet-950/90 backdrop-blur-xl">
    <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8">
      <div className="relative flex items-center justify-between min-h-16 sm:min-h-[76px] gap-3">
        <button onClick={() => handleTabChange('home')} className="flex items-center gap-3 shrink-0 text-left group">
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-rose-600 to-rose-400 p-px shadow-lg"><span className="w-full h-full bg-velvet-950 rounded-full flex items-center justify-center"><Heart className="w-4 h-4 text-rose-300"/></span></span>
          <span className="min-w-0"><span className="block font-serif text-xl sm:text-[22px] tracking-[.04em] text-rose-100 whitespace-nowrap">4EVER URS</span><span className="hidden sm:block text-[8px] tracking-[.25em] uppercase text-rose-200/45">A world made of moments</span></span>
        </button>
        <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center justify-center rounded-sm bg-rose-950/55 border border-rose-800/30 px-5 py-2.5 max-w-[44vw] min-w-[340px]">
          <div className="flex items-center gap-4 lg:gap-6 text-[10px] whitespace-nowrap tracking-wide">
            <div className="flex items-center gap-2 min-w-0"><span className="w-1.5 h-1.5 rounded-full bg-blue-300 shrink-0"/><span className="text-rose-200/60 truncate max-w-[7rem]">{coupleSettings.his_name || 'Him'}</span><span className="font-mono text-rose-100 tabular-nums">{hisTime}</span></div>
            <span className="text-rose-700/70">✦</span>
            <div className="flex items-center gap-2 min-w-0"><span className="w-1.5 h-1.5 rounded-full bg-pink-300 shrink-0"/><span className="text-rose-200/60 truncate max-w-[7rem]">{coupleSettings.her_name || 'Her'}</span><span className="font-mono text-rose-100 tabular-nums">{herTime}</span></div>
          </div>
        </div>
        <button onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} className="shrink-0 p-2.5 rounded-sm bg-rose-950/60 text-rose-300 border border-rose-800/40 hover:text-white hover:bg-rose-900/60 transition-all">{menuOpen ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}</button>
      </div>
    </div>
    {menuOpen && <div className="border-t border-rose-900/30 bg-velvet-950/98 backdrop-blur-xl shadow-2xl"><div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="md:hidden grid grid-cols-2 gap-2 mb-4">
        <div className="rounded-sm bg-rose-950/60 border border-rose-800/30 p-3 min-w-0"><div className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-rose-300/60"><span className="w-1.5 h-1.5 rounded-full bg-blue-400"/>{coupleSettings.his_name || 'Him'}</div><p className="font-mono text-sm text-rose-100 mt-1 truncate">{hisTime}</p></div>
        <div className="rounded-sm bg-rose-950/60 border border-rose-800/30 p-3 min-w-0"><div className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-rose-300/60"><span className="w-1.5 h-1.5 rounded-full bg-pink-400"/>{coupleSettings.her_name || 'Her'}</div><p className="font-mono text-sm text-rose-100 mt-1 truncate">{herTime}</p></div>
      </div>
      <nav className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">{navItems.map(item => { const Icon = item.icon; const isActive = activeTab === item.id; return <button key={item.id} onClick={() => handleTabChange(item.id)} className={'flex items-center gap-3 px-4 py-3.5 text-sm text-left min-w-0 border ' + (isActive ? 'bg-rose-900/30 text-white border-rose-500/40' : 'text-rose-200/75 bg-rose-950/20 border-rose-900/25 hover:bg-rose-900/35 hover:text-white')}><Icon className={'w-4 h-4 shrink-0 ' + (isActive ? 'text-rose-300' : 'text-rose-400/60')}/><span className="truncate">{item.label}</span>{item.id === 'admin' && isAdmin && <ShieldCheck className="w-4 h-4 text-emerald-400 ml-auto shrink-0"/>}</button>; })}</nav>
    </div></div>}
  </header>;
};
