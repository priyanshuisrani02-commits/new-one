import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ShieldCheck, RefreshCw, UserCheck, UserX } from 'lucide-react';

export const AccessManagement = () => {
  const [owner, setOwner] = useState(false);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setNotice('');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setOwner(false);
      setRows([]);
      setLoading(false);
      return;
    }
    const { data: me, error: meError } = await supabase
      .from('user_access').select('role,status').eq('user_id', user.id).maybeSingle();
    if (meError || me?.role !== 'owner' || me?.status !== 'approved') {
      setOwner(false);
      setRows([]);
      setLoading(false);
      return;
    }
    setOwner(true);
    const { data, error } = await supabase
      .from('user_access')
      .select('user_id,email,role,status,requested_at,reviewed_at,review_note')
      .order('requested_at', { ascending: false });
    if (error) setNotice(error.message);
    else setRows(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = async (row, role, status) => {
    setBusyId(row.user_id);
    setNotice('');
    const { error } = await supabase.rpc('owner_set_user_access', {
      target_user_id: row.user_id,
      next_role: role,
      next_status: status,
      note: null
    });
    if (error) setNotice(error.message);
    else {
      setNotice(`Updated access for ${row.email}.`);
      await load();
    }
    setBusyId(null);
  };

  if (loading) return <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-rose-200/60">Loading access management…</div>;
  if (!owner) return null;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
      <div className="glass-panel rounded-3xl border border-amber-500/30 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div><div className="flex items-center gap-2 text-amber-300"><ShieldCheck className="w-5 h-5" /><span className="text-xs uppercase tracking-[.2em] font-semibold">Owner controls</span></div><h2 className="font-serif text-2xl text-white mt-2">Access requests</h2><p className="text-xs text-rose-200/55 mt-1">Only the permanent owner can approve, revoke or promote accounts.</p></div>
          <button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-rose-800/50 px-3 py-2 text-xs text-rose-100"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
        </div>
        {notice && <p className="mb-4 rounded-xl bg-rose-950/40 border border-rose-900/40 p-3 text-xs text-rose-200">{notice}</p>}
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.user_id} className="rounded-2xl border border-rose-900/30 bg-velvet-950/50 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0"><p className="text-sm text-white break-all">{row.email}</p><p className="text-[11px] text-rose-200/55 mt-1">Role: {row.role} · Status: {row.status} · Requested: {row.requested_at ? new Date(row.requested_at).toLocaleString() : '—'}</p>{row.review_note && <p className="text-[11px] text-rose-200/50 mt-1">Note: {row.review_note}</p>}</div>
              {row.role === 'owner' ? <span className="text-xs text-amber-300 font-semibold">Permanent owner</span> : (
                <div className="flex flex-wrap gap-2">
                  <button disabled={busyId === row.user_id} onClick={() => update(row, 'member', 'approved')} className="rounded-xl bg-emerald-700/80 px-3 py-2 text-xs text-white disabled:opacity-50"><UserCheck className="inline w-3.5 h-3.5 mr-1" />Approve member</button>
                  <button disabled={busyId === row.user_id} onClick={() => update(row, 'admin', 'approved')} className="rounded-xl bg-rose-700/80 px-3 py-2 text-xs text-white disabled:opacity-50"><ShieldCheck className="inline w-3.5 h-3.5 mr-1" />Approve admin</button>
                  <button disabled={busyId === row.user_id} onClick={() => update(row, 'member', 'rejected')} className="rounded-xl border border-rose-800/60 px-3 py-2 text-xs text-rose-200 disabled:opacity-50"><UserX className="inline w-3.5 h-3.5 mr-1" />Reject</button>
                  <button disabled={busyId === row.user_id} onClick={() => update(row, row.role === 'admin' ? 'admin' : 'member', 'revoked')} className="rounded-xl border border-amber-800/60 px-3 py-2 text-xs text-amber-200 disabled:opacity-50">Revoke</button>
                </div>
              )}
            </div>
          ))}
          {!rows.length && <p className="text-xs text-rose-200/50 py-4">No account requests yet.</p>}
        </div>
      </div>
    </section>
  );
};
