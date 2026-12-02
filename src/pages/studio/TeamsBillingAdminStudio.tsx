import React, { useEffect, useState } from 'react';
import {
  Users,
  CreditCard,
  Shield,
  Check,
  Download,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { deleteDoc, doc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { SUBSCRIPTION_PLANS } from '../../data/fashionCatalog';
import { db } from '../../lib/firebase';
import {
  addTeamMember,
  adminFetchOverview,
  adminSavePlatformConfig,
  createTeamWithOwner,
  listOwnedDocs,
  saveOwnedDoc,
  updatePublicProfile,
  updateUserPreferences,
} from '../../services/firestoreService';
import type {
  AiJobDoc,
  ContentReportDoc,
  CreditTransactionDoc,
  CurrencyCode,
  LanguageCode,
  MeasurementUnit,
  PlatformConfigDoc,
  SupportTicketDoc,
  TeamDoc,
  TeamRole,
  UserPublicProfile,
} from '../../types/fashion';

export function TeamsBillingAdminStudio({ initialSubTab }: { initialSubTab?: 'teams' | 'billing' | 'admin' }) {
  const {
    user,
    userProfile,
    userPrivate,
    isAdmin,
    providerStatus,
    apiFetch,
    refreshAccount,
    signOut,
    notify,
  } = useApp();

  const [subTab, setSubTab] = useState<'teams' | 'billing' | 'admin'>(initialSubTab || 'billing');

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Teams
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [teamName, setTeamName] = useState('Atelier Capsule Squad');
  const [teamDesc, setTeamDesc] = useState('Seasonal lookbook and pattern review workspace.');
  const [memberUid, setMemberUid] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<TeamRole>('designer');
  const [activeTeamId, setActiveTeamId] = useState('');

  // Billing & Settings
  const [jobs, setJobs] = useState<AiJobDoc[]>([]);
  const [txs, setTxs] = useState<CreditTransactionDoc[]>([]);
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [studioName, setStudioName] = useState(userProfile?.studioName || '');
  const [bio, setBio] = useState(userProfile?.bio || '');
  const [unit, setUnit] = useState<MeasurementUnit>(userPrivate?.measurementUnit || 'cm');
  const [currency, setCurrency] = useState<CurrencyCode>(userPrivate?.currency || 'USD');
  const [language, setLanguage] = useState<LanguageCode>(userPrivate?.language || 'en');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');

  // Admin
  const [adminUsers, setAdminUsers] = useState<UserPublicProfile[]>([]);
  const [adminJobs, setAdminJobs] = useState<AiJobDoc[]>([]);
  const [adminTickets, setAdminTickets] = useState<SupportTicketDoc[]>([]);
  const [adminReports, setAdminReports] = useState<ContentReportDoc[]>([]);
  const [platformCfg, setPlatformCfg] = useState<Omit<PlatformConfigDoc, 'updatedBy' | 'updatedAt'>>({
    maintenanceMode: false,
    commissionRatePct: 12,
    flags: { virtualTryOnEnabled: true, marketplaceEnabled: true, trendAnalyzerEnabled: true },
  });
  const [ticketReplyMap, setTicketReplyMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setStudioName(userProfile.studioName || '');
      setBio(userProfile.bio || '');
    }
    if (userPrivate) {
      setUnit(userPrivate.measurementUnit || 'cm');
      setCurrency(userPrivate.currency || 'USD');
      setLanguage(userPrivate.language || 'en');
    }
  }, [userProfile, userPrivate]);

  const loadWorkspaceLogs = async () => {
    if (!user) return;
    const [tList, jList, txList] = await Promise.all([
      listOwnedDocs<TeamDoc>('teams', user.uid, 20),
      listOwnedDocs<AiJobDoc>('aiJobs', user.uid, 30),
      listOwnedDocs<CreditTransactionDoc>('creditTransactions', user.uid, 30),
    ]);
    setTeams(tList);
    if (tList.length > 0 && !activeTeamId) setActiveTeamId(tList[0].id);
    setJobs(jList);
    setTxs(txList);
  };

  useEffect(() => {
    if (!user) return;
    loadWorkspaceLogs().catch(() => {});
  }, [user?.uid]);

  useEffect(() => {
    if (!isAdmin || subTab !== 'admin') return;
    Promise.all([apiFetch('/api/admin/verify'), adminFetchOverview()])
      .then(([, overview]) => {
        setAdminUsers(overview.users);
        setAdminJobs(overview.jobs);
        setAdminTickets(overview.tickets);
        setAdminReports(overview.reports);
        if (overview.config) {
          setPlatformCfg({
            maintenanceMode: overview.config.maintenanceMode,
            commissionRatePct: overview.config.commissionRatePct,
            flags: overview.config.flags || {},
          });
        }
      })
      .catch((err) => notify('error', err instanceof Error ? err.message : 'Admin load error.'));
  }, [isAdmin, subTab]);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userProfile) return;
    try {
      const id = await createTeamWithOwner(user.uid, userProfile.displayName, teamName, teamDesc);
      notify('success', `Team "${teamName}" created.`);
      setActiveTeamId(id);
      await loadWorkspaceLogs();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to create team.');
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeTeamId) return;
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(memberUid.trim())) {
      notify('error', 'Member UID must use alphanumeric, underscore, or hyphen characters.');
      return;
    }
    try {
      await addTeamMember(user.uid, activeTeamId, memberUid.trim(), memberName.trim(), memberRole);
      notify('success', `Invited ${memberName} with role "${memberRole}".`);
      setMemberUid('');
      setMemberName('');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to invite team member.');
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingPrefs(true);
    try {
      await Promise.all([
        updatePublicProfile(user.uid, {
          displayName: displayName.trim().slice(0, 80),
          studioName: studioName.trim().slice(0, 100),
          bio: bio.trim().slice(0, 500),
        }),
        updateUserPreferences(user.uid, { measurementUnit: unit, currency, language }),
      ]);
      await refreshAccount();
      notify('success', 'Profile & studio preferences updated.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleExportAccountJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      publicProfile: userProfile,
      privateInfo: userPrivate,
      aiJobs: jobs,
      creditTransactions: txs,
      teams,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fashion-verse-account-${user?.uid || 'export'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccountData = async () => {
    if (!user || confirmDeleteText !== 'DELETE') return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'private', 'info'));
      await deleteDoc(doc(db, 'users', user.uid));
      notify('info', 'Account profile data deleted. Signing out.');
      await signOut();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not delete account records.');
    }
  };

  const handleStripeCheck = async (tier: string) => {
    try {
      const res = await apiFetch<{ configured: boolean; message: string }>('/api/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planTier: tier, billingCycle: 'monthly' }),
      });
      notify(res.configured ? 'success' : 'info', res.message);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Billing check failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-[#F4B400]" /> Teams, Billing, Account & Governance
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage RBAC studio teams, AI credit ledger, language/unit preferences, and platform administration.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/15 bg-[#060D24] p-1">
          {[
            { id: 'billing', label: 'Billing & Settings', icon: CreditCard },
            { id: 'teams', label: 'Teams & RBAC', icon: Users },
            ...(isAdmin ? [{ id: 'admin', label: 'Admin Console', icon: Shield }] : []),
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  subTab === t.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'billing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <form onSubmit={handleSavePrefs} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-3.5">
              <h2 className="font-display font-bold text-lg text-white">Account & Studio Preferences</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Display Name</label>
                  <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Studio Name</label>
                  <input value={studioName} onChange={(e) => setStudioName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Designer Bio</label>
                <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Units</label>
                  <select value={unit} onChange={(e) => setUnit(e.target.value as MeasurementUnit)} className="w-full px-2.5 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                    <option value="cm">Centimeters (cm)</option>
                    <option value="in">Inches (in)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Currency</label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="w-full px-2.5 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Language</label>
                  <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)} className="w-full px-2.5 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                    <option value="it">Italiano</option>
                    <option value="es">Español</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="submit" disabled={savingPrefs} className="px-4 py-2 rounded-lg bg-[#F4B400] text-[#060D24] font-bold text-xs cursor-pointer disabled:opacity-50">
                  {savingPrefs ? 'Saving...' : 'Save Preferences'}
                </button>
                <button type="button" onClick={handleExportAccountJson} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> Export Account JSON
                </button>
              </div>
            </form>

            <div className="xl:col-span-7 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-white">Subscription & AI Credits</h2>
                  <p className="text-xs text-slate-400">
                    Current Plan: <strong className="text-[#F4B400] uppercase">{userProfile?.planTier || 'free'}</strong> · Available Balance:{' '}
                    <strong className="font-mono text-[#00D4FF]">{userPrivate?.creditsBalance ?? 25} credits</strong>
                  </p>
                </div>
                {!providerStatus?.stripe.configured && (
                  <span className="text-[11px] font-mono text-amber-300 border border-amber-400/30 px-2.5 py-1 rounded-md">
                    Stripe secret not configured
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SUBSCRIPTION_PLANS.slice(1, 4).map((p) => (
                  <div key={p.tier} className="rounded-xl border border-white/10 bg-[#060D24] p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="font-display font-bold text-sm text-white">{p.name}</div>
                      <div className="font-mono text-lg font-bold text-[#F4B400]">${p.monthlyUsd}/mo</div>
                      <div className="text-[11px] text-[#00D4FF]">{p.monthlyCredits} credits/mo</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleStripeCheck(p.tier)}
                      className="w-full py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#F4B400] cursor-pointer"
                    >
                      Upgrade via Stripe
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="rounded-xl border border-white/10 bg-[#060D24] p-3.5 space-y-2 max-h-56 overflow-y-auto">
                  <div className="text-xs font-semibold text-white">Recent Credit Transactions</div>
                  {txs.map((tx) => (
                    <div key={tx.id} className="flex justify-between text-[11px] border-b border-white/5 pb-1">
                      <span className="text-slate-300 truncate max-w-[190px]">{tx.description}</span>
                      <span className={`font-mono ${tx.amount >= 0 ? 'text-emerald-300' : 'text-amber-300'}`}>
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} (bal {tx.balanceAfter})
                      </span>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-white/10 bg-[#060D24] p-3.5 space-y-2 max-h-56 overflow-y-auto">
                  <div className="text-xs font-semibold text-white">AI Generation Jobs</div>
                  {jobs.map((j) => (
                    <div key={j.id} className="flex justify-between text-[11px] border-b border-white/5 pb-1">
                      <span className="text-slate-300">{j.tool} · {j.model}</span>
                      <span className={`font-mono ${j.status === 'completed' ? 'text-[#00D4FF]' : 'text-rose-400'}`}>
                        {j.status} ({j.creditCost}cr)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs space-y-1">
              <div className="font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Danger Zone: Delete Account Records
              </div>
              <p className="text-slate-400">Type <code>DELETE</code> to erase your user profile and private account preferences permanently.</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={confirmDeleteText}
                onChange={(e) => setConfirmDeleteText(e.target.value)}
                placeholder="Type DELETE"
                className="px-3 py-2 rounded-lg bg-[#060D24] border border-rose-400/30 text-xs text-white w-32"
              />
              <button
                type="button"
                disabled={confirmDeleteText !== 'DELETE'}
                onClick={handleDeleteAccountData}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'teams' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleCreateTeam} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-white">Create Studio Team</h2>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Team Name</label>
              <input required value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Description</label>
              <textarea rows={2} value={teamDesc} onChange={(e) => setTeamDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F4B400] text-[#060D24] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Create Team
            </button>
          </form>

          <div className="xl:col-span-7 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-white">Your Teams & RBAC Member Invitations</h2>
            {teams.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {teams.map((tm) => (
                    <button
                      key={tm.id}
                      type="button"
                      onClick={() => setActiveTeamId(tm.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeTeamId === tm.id ? 'bg-[#8A2BE2] text-white' : 'bg-[#060D24] border border-white/15 text-slate-300'
                      }`}
                    >
                      {tm.name}
                    </button>
                  ))}
                </div>

                {activeTeamId && (
                  <form onSubmit={handleInviteMember} className="rounded-xl border border-white/10 bg-[#060D24] p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Member User ID</label>
                      <input required value={memberUid} onChange={(e) => setMemberUid(e.target.value)} placeholder="Firebase UID" className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1B4B]/60 border border-white/15 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Display Name</label>
                      <input required value={memberName} onChange={(e) => setMemberName(e.target.value)} placeholder="Elena Rossi" className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1B4B]/60 border border-white/15 text-xs text-white" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">RBAC Role</label>
                      <select value={memberRole} onChange={(e) => setMemberRole(e.target.value as TeamRole)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1B4B]/60 border border-white/15 text-xs text-white">
                        <option value="admin">Admin</option>
                        <option value="designer">Designer</option>
                        <option value="editor">Editor</option>
                        <option value="reviewer">Reviewer</option>
                        <option value="viewer">Viewer</option>
                      </select>
                    </div>
                    <button type="submit" className="py-1.5 px-3 rounded-lg bg-[#00D4FF] text-[#060D24] font-bold text-xs cursor-pointer">
                      Invite Member
                    </button>
                  </form>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-400">Create a team on the left to assign RBAC roles (Owner, Admin, Designer, Editor, Reviewer, Viewer).</p>
            )}
          </div>
        </div>
      )}

      {subTab === 'admin' && isAdmin && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Registered Users', val: adminUsers.length },
              { label: 'Recent AI Jobs', val: adminJobs.length },
              { label: 'Support Tickets', val: adminTickets.length },
              { label: 'Moderation Reports', val: adminReports.length },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-white/10 bg-[#0B1B4B]/60 p-4">
                <div className="text-xs text-slate-400">{m.label}</div>
                <div className="text-2xl font-display font-bold font-mono text-[#00D4FF] mt-1">{m.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-white">Support Tickets Queue</h2>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {adminTickets.map((t) => (
                  <div key={t.id} className="rounded-xl border border-white/10 bg-[#060D24] p-3.5 space-y-2 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-white">{t.subject}</span>
                      <span className="font-mono text-[#F4B400] uppercase">{t.status}</span>
                    </div>
                    <p className="text-slate-400">{t.messages[t.messages.length - 1]?.text}</p>
                    <div className="flex gap-2">
                      <input
                        value={ticketReplyMap[t.id] || ''}
                        onChange={(e) => setTicketReplyMap({ ...ticketReplyMap, [t.id]: e.target.value })}
                        placeholder="Admin reply..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0B1B4B]/60 border border-white/10 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const reply = ticketReplyMap[t.id]?.trim();
                          const nextMessages = reply
                            ? [...t.messages, { sender: 'admin' as const, text: reply, at: new Date().toISOString() }]
                            : t.messages;
                          await saveOwnedDoc('supportTickets', t.id, { status: 'resolved', messages: nextMessages }, false);
                          setAdminTickets((prev) =>
                            prev.map((x) => (x.id === t.id ? { ...x, status: 'resolved', messages: nextMessages } : x))
                          );
                          notify('success', 'Support ticket marked resolved.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 cursor-pointer"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              <h2 className="font-display font-bold text-base text-white">Platform Config & Feature Flags</h2>
              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#060D24] p-3 cursor-pointer">
                  <span>Maintenance Mode</span>
                  <input
                    type="checkbox"
                    checked={platformCfg.maintenanceMode}
                    onChange={(e) => setPlatformCfg({ ...platformCfg, maintenanceMode: e.target.checked })}
                    className="accent-[#F4B400]"
                  />
                </label>
                <div>
                  <label className="block text-slate-300 mb-1">Marketplace Commission Rate (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={platformCfg.commissionRatePct}
                    onChange={(e) => setPlatformCfg({ ...platformCfg, commissionRatePct: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 font-mono text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    await adminSavePlatformConfig(user.uid, platformCfg);
                    notify('success', 'Platform configuration published to Firestore.');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#F4B400] text-[#060D24] font-bold cursor-pointer"
                >
                  Save Platform Config
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
