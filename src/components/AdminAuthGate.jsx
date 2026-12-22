import React, { useEffect, useState } from 'react';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const AdminAuthGate = ({ children }) => {
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const checkAdminSession = async (user) => {
    if (!user) {
      setAuthorized(false);
      setSessionChecked(true);
      return;
    }
    if (!user.email_confirmed_at) {
      setAuthorized(false);
      setSessionChecked(true);
      return;
    }
    const { data, error } = await supabase
      .from('user_access')
      .select('role,status')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) console.error('Admin access lookup failed:', error);
    setAuthorized(Boolean(!error && data?.status === 'approved' && ['owner', 'admin'].includes(data.role)));
    setSessionChecked(true);
  };

  useEffect(() => {
    let mounted = true;
    const initialize = async () => {
      if (!isSupabaseConfigured) {
        setSessionChecked(true);
        return;
      }
      const { data, error } = await supabase.auth.getSession();
      if (error) setErrorMessage(error.message);
      if (mounted) await checkAdminSession(data?.session?.user);
    };
    initialize();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        if (mounted) checkAdminSession(session?.user);
      }, 0);
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    if (!isSupabaseConfigured) {
      setErrorMessage('Supabase authentication is not configured.');
      return;
    }
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
      if (!data.user?.email_confirmed_at) throw new Error('Verify your email before signing in.');
      const { data: access, error: accessError } = await supabase
        .from('user_access')
        .select('role,status')
        .eq('user_id', data.user.id)
        .maybeSingle();
      if (accessError) throw accessError;
      const allowed = access?.status === 'approved' && ['owner', 'admin'].includes(access.role);
      if (!allowed) {
        await supabase.auth.signOut({ scope: 'local' });
        throw new Error('This account is not an approved administrator.');
      }
      setAuthorized(true);
      setPassword('');
    } catch (error) {
      setAuthorized(false);
      setErrorMessage(error?.message || 'Unable to verify administrator access.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!sessionChecked) {
    return <div className="min-h-[70vh] flex items-center justify-center px-4 py-12"><div className="text-center text-rose-200/70 text-sm">Checking secure admin session…</div></div>;
  }
  if (authorized) return children;

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full glass-panel p-6 sm:p-10 rounded-3xl border border-rose-500/30 text-center shadow-2xl">
        <div className="w-16 h-16 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-400 mx-auto mb-6"><ShieldCheck className="w-8 h-8" /></div>
        <h2 className="font-serif text-3xl font-bold text-white mb-2">Secure Admin Portal</h2>
        <p className="text-xs text-rose-200/70 mb-6">Only verified accounts approved as owner or administrator can enter.</p>
        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <label className="block">
            <span className="block text-xs text-rose-300 mb-1.5">Admin email</span>
            <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400/60" /><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" className="w-full pl-10 pr-4 py-3 rounded-2xl bg-velvet-950/80 border border-rose-800/40 text-white text-sm focus:outline-none focus:border-rose-500" /></div>
          </label>
          <label className="block">
            <span className="block text-xs text-rose-300 mb-1.5">Password</span>
            <div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400/60" /><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your account password" className="w-full pl-10 pr-4 py-3 rounded-2xl bg-velvet-950/80 border border-rose-800/40 text-white text-sm focus:outline-none focus:border-rose-500" /></div>
          </label>
          {errorMessage && <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-900/50 rounded-xl px-3 py-2">{errorMessage}</p>}
          <button type="submit" disabled={isSubmitting} className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 text-white font-semibold text-sm disabled:opacity-60">{isSubmitting ? 'Verifying…' : 'Sign in securely'}</button>
        </form>
      </div>
    </div>
  );
};
