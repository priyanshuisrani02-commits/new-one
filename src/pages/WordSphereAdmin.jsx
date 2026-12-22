import React, { useEffect, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Save, ShieldCheck, Trash2, X, RefreshCw } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const WordSphereAdmin = () => {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [words, setWords] = useState([]);
  const [newWord, setNewWord] = useState('');
  const [weight, setWeight] = useState(3);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const verifyAndLoad = async () => {
    setChecking(true);
    if (!isSupabaseConfigured) {
      setAuthorized(false);
      setMessage('Supabase is not configured.');
      setChecking(false);
      return;
    }
    const { data: userResult, error: userError } = await supabase.auth.getUser();
    if (userError || !userResult?.user) {
      setAuthorized(false);
      setMessage('Your admin session could not be verified. Please sign in again.');
      setChecking(false);
      return;
    }
    const { data: access, error: accessError } = await supabase
      .from('user_access')
      .select('role,status')
      .eq('user_id', userResult.user.id)
      .maybeSingle();
    const allowed = !accessError && access?.status === 'approved' && ['owner', 'admin'].includes(access.role);
    setAuthorized(allowed);
    if (!allowed) {
      setMessage(accessError?.message || 'This page is available to approved administrators only.');
      setChecking(false);
      return;
    }
    const { data, error } = await supabase.from('word_sphere_words').select('*').order('created_at', { ascending: true });
    if (error) setMessage(error.message);
    else setWords(data || []);
    setChecking(false);
  };

  useEffect(() => { verifyAndLoad(); }, []);

  const add = async (event) => {
    event.preventDefault();
    const word = newWord.trim();
    if (!word || !authorized) return;
    setLoading(true);
    const { data, error } = await supabase.from('word_sphere_words').insert({ word, weight: Number(weight), is_active: true }).select().single();
    if (error) setMessage(error.message);
    else { setWords((prev) => [...prev, data]); setNewWord(''); setMessage('Word added.'); }
    setLoading(false);
  };

  const save = async (id, value, nextWeight, active) => {
    if (!authorized) return;
    const { data, error } = await supabase.from('word_sphere_words').update({ word: value.trim(), weight: Number(nextWeight), is_active: active }).eq('id', id).select().single();
    if (error) setMessage(error.message);
    else { setWords((prev) => prev.map((item) => item.id === id ? data : item)); setEditing(null); setMessage('Word updated.'); }
  };

  const remove = async (id) => {
    if (!authorized || !window.confirm('Delete this word from the sphere?')) return;
    const { error } = await supabase.from('word_sphere_words').delete().eq('id', id);
    if (error) setMessage(error.message);
    else { setWords((prev) => prev.filter((item) => item.id !== id)); setMessage('Word deleted.'); }
  };

  if (checking) return <div className="max-w-5xl mx-auto px-5 py-16 text-center text-sm text-rose-200/70">Verifying administrator access…</div>;
  if (!authorized) return <div className="max-w-xl mx-auto px-5 py-16"><div className="glass-panel rounded-[2rem] p-8 border border-rose-300/10 text-center"><ShieldCheck className="w-8 h-8 text-rose-300 mx-auto mb-4" /><h1 className="font-serif text-3xl text-white">Word Sphere Admin</h1><p className="text-xs text-rose-200/60 mt-3">{message || 'Administrator access is required.'}</p><button onClick={verifyAndLoad} className="mt-6 inline-flex items-center gap-2 rounded-xl border border-rose-700/50 px-4 py-2 text-xs text-rose-100"><RefreshCw className="w-3.5 h-3.5" /> Try again</button></div></div>;

  return <div className="max-w-5xl mx-auto px-5 py-10">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
      <div><div className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-400" /><span className="text-[10px] uppercase tracking-[0.3em] text-emerald-300">Admin secured</span></div><h1 className="font-serif text-4xl text-white mt-2">Word Sphere</h1><p className="text-sm text-rose-200/50 mt-2">Manage the words floating across Home.</p></div>
      <div className="px-4 py-3 rounded-2xl bg-black/20 border border-rose-300/10 text-xs text-rose-200/60">{words.length} words • live sync</div>
    </div>
    <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-6">
      <form onSubmit={add} className="glass-panel rounded-[2rem] p-6 border border-rose-300/10 h-fit">
        <h2 className="font-serif text-2xl text-white flex items-center gap-2"><Plus className="w-5 h-5 text-rose-300" /> Add a word</h2>
        <input value={newWord} onChange={(e) => setNewWord(e.target.value)} maxLength={40} required placeholder="e.g. ALWAYS" className="mt-6 w-full px-4 py-3 rounded-xl bg-black/30 border border-rose-900/40 text-white" />
        <label className="block mt-4 text-xs text-rose-200/60">Visual weight: {weight}</label>
        <input type="range" min="1" max="5" value={weight} onChange={(e) => setWeight(e.target.value)} className="w-full accent-rose-500" />
        <button disabled={loading} className="mt-5 w-full py-3 rounded-xl bg-rose-600 text-white font-semibold disabled:opacity-50">{loading ? 'Adding…' : 'Add to sphere'}</button>
        {message && <p className="mt-4 text-xs text-rose-300">{message}</p>}
      </form>
      <div className="space-y-3">
        {words.map((item) => editing?.id === item.id
          ? <EditRow key={item.id} item={item} onCancel={() => setEditing(null)} onSave={save} />
          : <div key={item.id} className="glass-panel rounded-2xl p-4 border border-rose-300/10 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center"><span className="font-serif text-rose-200">{item.word.slice(0, 1)}</span></div>
              <div className="flex-1"><p className="font-serif text-lg text-white">{item.word}</p><p className="text-[10px] uppercase tracking-widest text-rose-300/40">Weight {item.weight}</p></div>
              <button title={item.is_active ? 'Hide' : 'Show'} onClick={() => save(item.id, item.word, item.weight, !item.is_active)} className="p-2 text-rose-300/70 hover:text-white">{item.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
              <button onClick={() => setEditing(item)} className="p-2 text-rose-300/70 hover:text-white"><Edit3 className="w-4 h-4" /></button>
              <button onClick={() => remove(item.id)} className="p-2 text-rose-300/70 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
            </div>)}
      </div>
    </div>
    {message && <p className="mt-5 text-xs text-rose-300">{message}</p>}
  </div>;
};

const EditRow = ({ item, onCancel, onSave }) => {
  const [word, setWord] = useState(item.word);
  const [weight, setWeight] = useState(item.weight);
  const [active, setActive] = useState(item.is_active);
  return <div className="glass-panel rounded-2xl p-4 border border-rose-400/20 space-y-3">
    <input value={word} onChange={(e) => setWord(e.target.value)} maxLength={40} className="w-full px-3 py-2 rounded-xl bg-black/30 border border-rose-900/40 text-white" />
    <div className="flex items-center gap-3"><input type="range" min="1" max="5" value={weight} onChange={(e) => setWeight(e.target.value)} className="flex-1 accent-rose-500" /><button onClick={() => setActive(!active)} className="text-xs text-rose-200/70">{active ? 'Visible' : 'Hidden'}</button></div>
    <div className="flex gap-2 justify-end"><button onClick={onCancel} className="px-3 py-2 rounded-lg text-xs text-rose-200/60"><X className="w-4 h-4" /></button><button onClick={() => onSave(item.id, word, weight, active)} className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs flex items-center gap-2"><Save className="w-3.5 h-3.5" />Save</button></div>
  </div>;
};
