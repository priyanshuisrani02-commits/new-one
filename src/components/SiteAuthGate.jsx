import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Mail, ShieldCheck, Clock, LogOut, UserPlus } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const OWNER_EMAIL = 'priyanshuisrani02@gmail.com';

export const SiteAuthGate = ({ children }) => {
  const [checked, setChecked] = useState(false);
  const [user, setUser] = useState(null);
  const [access, setAccess] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('signin');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const refreshAccess = useCallback(async (nextUser) => {
    if (!nextUser) {
      setUser(null);
      setAccess(null);
      setChecked(true);
      return;
    }
    setUser(nextUser);
    if (!nextUser.email_confirmed_at) {
      setAccess({ status: 'unverified', role: 'member' });
      setChecked(true);
      return;
    }
    const { data, error } = await supabase
      .from('user_access')
      .select('role,status,review_note')
      .eq('user_id', nextUser.id)
      .maybeSingle();
    if (error) {
      console.error('Access status lookup failed:', error);
      setAccess({ status: 'error', role: 'member' });
    } else {
      setAccess(data || { status: 'pending', role: 'member' });
    }
    setChecked(true);
  }, []);

  useEffect(() => {
    let mounted = true;
    const initialize = async () => {
      if (!isSupabaseConfigured) {
        setErrorMessage('Secure sign-in is not configured. Please contact the site owner.');
        setChecked(true);
        return;
      }
      const { data, error } = await supabase.auth.getSession();
      if (error) setErrorMessage(error.message);
      if (mounted) await refreshAccess(data?.session?.user || null);
    };
    initialize();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        if (mounted) refreshAccess(session?.user || null);
      }, 0);
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [refreshAccess]);

  const submit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setMessage('');
    if (!isSupabaseConfigured) {
      setErrorMessage('Supabase authentication is not configured.');
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || password.length < 8) {
      setErrorMessage('Enter a valid email and a password with at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: window.location.origin }
        });
        if (error) throw error;
        setPassword('');
        if (!data.session) {
          setMessage('Registration received. Verify your email using the link we sent, then sign in. Your access request will remain pending until the owner approves it.');
        } else {
          await refreshAccess(data.user);
          setMessage('Your account has been created. Site access is pending owner approval.');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password
        });
        if (error) throw error;
        if (!data.user?.email_confirmed_at) {
          setMessage('Please verify your email before signing in.');
          return;
        }
        await refreshAccess(data.user);
        setPassword('');
      }
    } catch (error) {
      setErrorMessage(error?.message || 'Unable to complete authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut({ scope: 'local' });
    setUser(null);
    setAccess(null);
    setChecked(true);
    setMessage('');
  };

  if (!checked) {
    return <div className="min-h-screen flex items-center justify-center bg-velvet-950 text-rose-100">Checking secure access…</div>;
  }

  if (user && access?.status === 'approved') {
    return (
      <div className="min-h-screen bg-velvet-950">
        <div className="flex justify-end items-center gap-3 px-4 py-3 text-[11px] text-rose-200/60">
          <span>{user.email} · {access.role}</span>
          <button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-full border border-rose-800/50 px-3 py-1.5 hover:bg-rose-950/60">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
        {children}
      </div>
    );
  }

  const statusCopy = {
    pending: ['Approval pending', 'Your email is verified. The site owner must approve your access before you can enter.'],
    rejected: ['Access request not approved', 'The owner has not approved this request. Contact the site owner if you believe this is a mistake.'],
    revoked: ['Access revoked', 'Your site access has been revoked by the owner.'],
    unverified: ['Verify your email', 'Check your inbox and verify your email address before signing in.'],
    error: ['Access check unavailable', 'We could not verify your access right now. Please try again later.']
  };
  const status = statusCopy[access?.status];
  return (
    <div className="min-h-screen flex items-center justify-center bg-velvet-950 px-4 py-10">
      <div className="w-full max-w-md glass-panel p-7 sm:p-10 rounded-[2rem] border border-rose-500/30 shadow-2xl">
        <div className="w-16 h-16 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-300 mx-auto mb-5">
          {user ? <Clock className="w-8 h-8" /> : <ShieldCheck className="w-8 h-8" />}
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl text-white text-center">4EVER URS</h1>
        <p className="text-sm text-rose-200/65 text-center mt-2">
          {status ? status[0] : mode === 'signup' ? 'Request an account' : 'Sign in to your account'}
        </p>
        {status && <p className="text-sm text-rose-200/70 text-center mt-3">{status[1]}</p>}
        {user && access?.status !== 'approved' ? (
          <div className="mt-6 space-y-3">
            {access?.review_note && <p className="text-xs text-rose-200/70 text-center">Owner note: {access.review_note}</p>}
            <button onClick={signOut} className="w-full rounded-2xl border border-rose-800/50 text-rose-100 py-3">Sign out</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block">
              <span className="block text-xs text-rose-300 mb-2">Email</span>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400/60" />
                <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" className="w-full pl-10 pr-4 py-3 rounded-2xl bg-velvet-950/80 border border-rose-800/40 text-white outline-none focus:border-rose-500" />
              </div>
            </label>
            <label className="block">
              <span className="block text-xs text-rose-300 mb-2">Password</span>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400/60" />
                <input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className="w-full pl-10 pr-4 py-3 rounded-2xl bg-velvet-950/80 border border-rose-800/40 text-white outline-none focus:border-rose-500" />
              </div>
            </label>
            {errorMessage && <p className="rounded-xl border border-rose-800/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">{errorMessage}</p>}
            {message && <p className="rounded-xl border border-emerald-800/40 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">{message}</p>}
            <button type="submit" disabled={submitting} className="w-full rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 text-white py-3.5 font-semibold disabled:opacity-50">
              {submitting ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Enter 4EVER URS'}
            </button>
            <button type="button" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setMessage(''); setErrorMessage(''); }} className="w-full text-xs text-rose-300/70 hover:text-rose-100">
              {mode === 'signup' ? 'Already registered? Sign in' : 'New here? Request an account'}
            </button>
          </form>
        )}
        <p className="mt-5 text-center text-[11px] text-rose-300/35">
          Registration is open. Every new account requires owner approval before site access.
        </p>
      </div>
    </div>
  );
};
