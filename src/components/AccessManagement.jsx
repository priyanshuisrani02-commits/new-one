import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ArrowLeft, RefreshCw, ShieldCheck, Users, UserCheck, UserX, Clock3, Search, Crown, BadgeCheck } from 'lucide-react';

const FILTERS = [
  { value: 'all', label: 'All users' },
  { value: 'admins', label: 'Administrators' },
  { value: 'members', label: 'Members' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'revoked', label: 'Revoked' },
  { value: 'pending', label: 'Pending' }
];

const sortRank = (user) => {
  if (user.status === 'approved' && user.role === 'admin') return 0;
  if (user.status === 'approved' && user.role === 'member') return 1;
  if (user.status === 'rejected') return 2;
  if (user.status === 'revoked') return 3;
  if (user.status === 'pending') return 4;
  return 5;
};

const StatusPill = ({ status }) => {
  const styles = {
    approved: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    pending: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    rejected: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    revoked: 'bg-slate-500/10 text-slate-300 border-slate-500/20'
  };
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${styles[status] || styles.pending}`}>{status}</span>;
};

export const AccessManagement = ({ onBack }) => {
  const [owner, setOwner] = useState(false);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadUsers = useCallback(async ({ quiet = false } = {}) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setErrorMessage('');
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) {
        setOwner(false);
        setRows([]);
        return;
      }

      const { data: me, error: meError } = await supabase
        .from('user_access')
        .select('role,status')
        .eq('user_id', user.id)
        .maybeSingle();
      if (meError) throw meError;
      if (me?.role !== 'owner' || me?.status !== 'approved') {
        setOwner(false);
        setRows([]);
        return;
      }

      setOwner(true);
      const { data, error } = await supabase
        .from('user_access')
        .select('user_id,email,role,status,requested_at,reviewed_at,review_note')
        .order('requested_at', { ascending: false });
      if (error) throw error;
      setRows(data || []);
    } catch (error) {
      setErrorMessage(error?.message || 'Could not refresh the user directory.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const pendingRows = useMemo(
    () => rows.filter((row) => row.status === 'pending').sort((a, b) => new Date(a.requested_at) - new Date(b.requested_at)),
    [rows]
  );

  const directoryRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows
      .filter((row) => {
        if (filter === 'admins') return row.role === 'admin' && row.status === 'approved';
        if (filter === 'members') return row.role === 'member' && row.status === 'approved';
        if (filter === 'rejected') return row.status === 'rejected';
        if (filter === 'revoked') return row.status === 'revoked';
        if (filter === 'pending') return row.status === 'pending';
        return true;
      })
      .filter((row) => !query || row.email.toLowerCase().includes(query))
      .sort((a, b) => sortRank(a) - sortRank(b) || a.email.localeCompare(b.email));
  }, [rows, filter, search]);

  const counts = useMemo(() => ({
    admins: rows.filter((row) => row.role === 'admin' && row.status === 'approved').length,
    members: rows.filter((row) => row.role === 'member' && row.status === 'approved').length,
    rejected: rows.filter((row) => row.status === 'rejected').length,
    pending: pendingRows.length
  }), [rows, pendingRows]);

  const updateAccess = async (row, role, status) => {
    setBusyId(row.user_id);
    setNotice('');
    setErrorMessage('');
    try {
      const { error } = await supabase.rpc('owner_set_user_access', {
        target_user_id: row.user_id,
        next_role: role,
        next_status: status,
        note: null
      });
      if (error) throw error;
      setNotice(`${row.email} updated successfully.`);
      await loadUsers({ quiet: true });
    } catch (error) {
      setErrorMessage(error?.message || 'The access update could not be saved.');
    } finally {
      setBusyId(null);
    }
  };

  const renderPendingActions = (row) => (
    <div className="flex flex-wrap gap-2">
      <button disabled={busyId === row.user_id} onClick={() => updateAccess(row, 'member', 'approved')} className="rounded-xl bg-emerald-700/80 px-3 py-2 text-[11px] font-semibold text-white hover:bg-emerald-600 disabled:opacity-50">
        <UserCheck className="mr-1 inline h-3.5 w-3.5" />Approve member
      </button>
      <button disabled={busyId === row.user_id} onClick={() => updateAccess(row, 'admin', 'approved')} className="rounded-xl bg-rose-700/80 px-3 py-2 text-[11px] font-semibold text-white hover:bg-rose-600 disabled:opacity-50">
        <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />Approve admin
      </button>
      <button disabled={busyId === row.user_id} onClick={() => updateAccess(row, 'member', 'rejected')} className="rounded-xl border border-rose-800/60 px-3 py-2 text-[11px] font-semibold text-rose-200 hover:bg-rose-950/50 disabled:opacity-50">
        <UserX className="mr-1 inline h-3.5 w-3.5" />Reject
      </button>
    </div>
  );

  const renderDirectoryActions = (row) => {
    if (row.role === 'owner') return <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300"><Crown className="h-3.5 w-3.5" /> Permanent owner</span>;
    const busy = busyId === row.user_id;
    if (row.status === 'approved') {
      return (
        <div className="flex flex-wrap gap-2">
          {row.role === 'admin' ? (
            <button disabled={busy} onClick={() => updateAccess(row, 'member', 'approved')} className="rounded-lg border border-rose-800/50 px-3 py-2 text-[10px] text-rose-200 disabled:opacity-50">Make member</button>
          ) : (
            <button disabled={busy} onClick={() => updateAccess(row, 'admin', 'approved')} className="rounded-lg border border-amber-700/50 px-3 py-2 text-[10px] text-amber-200 disabled:opacity-50">Promote to admin</button>
          )}
          <button disabled={busy} onClick={() => updateAccess(row, row.role, 'revoked')} className="rounded-lg border border-slate-700 px-3 py-2 text-[10px] text-slate-300 disabled:opacity-50">Revoke</button>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => updateAccess(row, row.role === 'admin' ? 'admin' : 'member', 'approved')} className="rounded-lg bg-emerald-700/70 px-3 py-2 text-[10px] text-white disabled:opacity-50">Restore access</button>
        {row.status === 'pending' && <button disabled={busy} onClick={() => updateAccess(row, 'member', 'rejected')} className="rounded-lg border border-rose-800/50 px-3 py-2 text-[10px] text-rose-200 disabled:opacity-50">Reject</button>}
      </div>
    );
  };

  if (loading) {
    return <div className="mx-auto flex min-h-[65vh] max-w-6xl items-center justify-center px-4 text-sm text-rose-200/65">Loading owner access controls…</div>;
  }

  if (!owner) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-4 text-center">
        <ShieldCheck className="mb-4 h-10 w-10 text-amber-300" />
        <h1 className="font-serif text-2xl text-white">Owner controls only</h1>
        <p className="mt-2 max-w-md text-sm text-rose-200/60">The user directory and approval controls are reserved for the permanent site owner.</p>
        <button onClick={onBack} className="mt-6 rounded-xl border border-rose-800/50 px-4 py-2 text-xs text-rose-100">Back to admin dashboard</button>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
      <div className="mb-7 flex flex-col gap-4 border-b border-rose-900/40 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button onClick={onBack} className="mb-3 inline-flex items-center gap-2 text-xs text-rose-300/70 transition hover:text-white"><ArrowLeft className="h-4 w-4" />Back to admin dashboard</button>
          <div className="flex items-center gap-2 text-amber-300"><ShieldCheck className="h-5 w-5" /><span className="text-[10px] font-semibold uppercase tracking-[.24em]">Permanent owner controls</span></div>
          <h1 className="mt-2 font-serif text-3xl text-white sm:text-4xl">User access</h1>
          <p className="mt-2 text-xs text-rose-200/55">Review requests and manage every approved account from one page.</p>
        </div>
        <button onClick={() => loadUsers({ quiet: true })} disabled={refreshing} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-rose-800/60 bg-velvet-950/70 px-4 py-3 text-xs font-semibold text-rose-100 transition hover:border-rose-500 disabled:cursor-wait disabled:opacity-60">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />{refreshing ? 'Refreshing…' : 'Refresh users'}
        </button>
      </div>

      {errorMessage && <div className="mb-4 rounded-xl border border-rose-800/50 bg-rose-950/50 p-3 text-xs text-rose-200">{errorMessage}</div>}
      {notice && <div className="mb-4 rounded-xl border border-emerald-800/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">{notice}</div>}

      <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Pending requests', value: counts.pending, icon: Clock3, tone: 'text-amber-300' },
          { label: 'Administrators', value: counts.admins, icon: ShieldCheck, tone: 'text-rose-300' },
          { label: 'Approved members', value: counts.members, icon: UserCheck, tone: 'text-emerald-300' },
          { label: 'Rejected', value: counts.rejected, icon: UserX, tone: 'text-slate-300' }
        ].map((card) => {
          const Icon = card.icon;
          return <div key={card.label} className="rounded-2xl border border-rose-900/35 bg-velvet-950/65 p-4"><div className={`mb-3 flex items-center gap-2 text-xs ${card.tone}`}><Icon className="h-4 w-4" />{card.label}</div><p className="font-serif text-3xl text-white">{card.value}</p></div>;
        })}
      </div>

      <section className="mb-8 overflow-hidden rounded-3xl border border-amber-500/25 bg-velvet-950/70">
        <div className="flex flex-col gap-2 border-b border-rose-900/35 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-serif text-2xl text-white">Pending requests</h2><p className="mt-1 text-[11px] text-rose-200/55">Approving or rejecting a request removes it from this queue immediately.</p></div>
          <span className="rounded-full border border-amber-700/40 bg-amber-500/10 px-3 py-1 text-[10px] font-semibold text-amber-200">{pendingRows.length} waiting</span>
        </div>
        {pendingRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-black/15 text-[10px] uppercase tracking-wider text-rose-300/55"><tr><th className="px-5 py-3 font-medium">Account</th><th className="px-5 py-3 font-medium">Requested</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Decision</th></tr></thead>
              <tbody className="divide-y divide-rose-900/25">{pendingRows.map((row) => <tr key={row.user_id} className="align-middle hover:bg-white/[.02]"><td className="px-5 py-4 text-sm text-white">{row.email}</td><td className="px-5 py-4 text-xs text-rose-200/55">{row.requested_at ? new Date(row.requested_at).toLocaleString() : '—'}</td><td className="px-5 py-4"><StatusPill status={row.status} /></td><td className="px-5 py-4">{renderPendingActions(row)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <div className="px-5 py-10 text-center"><BadgeCheck className="mx-auto mb-2 h-7 w-7 text-emerald-400/70" /><p className="text-sm text-rose-100/70">No pending requests.</p><p className="mt-1 text-[11px] text-rose-300/45">New requests will appear here after email verification.</p></div>}
      </section>

      <section className="overflow-hidden rounded-3xl border border-rose-900/40 bg-velvet-950/70">
        <div className="flex flex-col gap-4 border-b border-rose-900/35 p-5 lg:flex-row lg:items-end lg:justify-between">
          <div><div className="flex items-center gap-2 text-rose-300"><Users className="h-4 w-4" /><span className="text-[10px] font-semibold uppercase tracking-[.2em]">Account directory</span></div><h2 className="mt-2 font-serif text-2xl text-white">All users</h2><p className="mt-1 text-[11px] text-rose-200/55">Administrators first, approved members next, then rejected and revoked accounts.</p></div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-rose-300/50" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search email…" className="w-full rounded-xl border border-rose-900/50 bg-black/20 py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-rose-500 sm:w-56" /></label>
            <select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-xl border border-rose-900/50 bg-velvet-950 px-3 py-2.5 text-xs text-rose-100 outline-none focus:border-rose-500">
              {FILTERS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead className="bg-black/15 text-[10px] uppercase tracking-wider text-rose-300/55"><tr><th className="px-5 py-3 font-medium">User</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Requested</th><th className="px-5 py-3 font-medium">Manage</th></tr></thead>
            <tbody className="divide-y divide-rose-900/25">
              {directoryRows.map((row) => <tr key={row.user_id} className="align-middle hover:bg-white/[.02]"><td className="px-5 py-4 text-sm text-white">{row.email}</td><td className="px-5 py-4 text-xs capitalize text-rose-200/70">{row.role}</td><td className="px-5 py-4"><StatusPill status={row.status} /></td><td className="px-5 py-4 text-xs text-rose-200/50">{row.requested_at ? new Date(row.requested_at).toLocaleDateString() : '—'}</td><td className="px-5 py-4">{renderDirectoryActions(row)}</td></tr>)}
              {!directoryRows.length && <tr><td colSpan="5" className="px-5 py-10 text-center text-xs text-rose-200/50">No users match this filter.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-rose-900/30 px-5 py-3 text-[10px] text-rose-300/45">Showing {directoryRows.length} of {rows.length} accounts · Directory sorted by role and status.</div>
      </section>
    </main>
  );
};
