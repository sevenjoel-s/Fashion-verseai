import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Layers,
  Shirt,
  Scissors,
  Grid,
  UserCheck,
  BookOpen,
  ClipboardList,
  Users,
  CreditCard,
  Shield,
  Bell,
  Menu,
  X,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { listOwnedDocs } from '../services/firestoreService';
import type { AiJobDoc, FashionCollection, FashionDesign, NotificationDoc, SewingPattern } from '../types/fashion';
import { AuthPage } from './PublicInfoPages';
import { CollectionStudio } from './studio/CollectionStudio';
import { ClothingSketchStudio } from './studio/ClothingSketchStudio';
import { PatternTechStudio } from './studio/PatternTechStudio';
import { TextileColorStudio } from './studio/TextileColorStudio';
import { VirtualTryOnStudio } from './studio/VirtualTryOnStudio';
import { LookbookBrandStudio } from './studio/LookbookBrandStudio';
import { BusinessToolkitStudio } from './studio/BusinessToolkitStudio';
import { TeamsBillingAdminStudio } from './studio/TeamsBillingAdminStudio';

export type StudioTab =
  | 'overview'
  | 'collections'
  | 'designer'
  | 'patterns'
  | 'textiles'
  | 'models'
  | 'lookbooks'
  | 'business'
  | 'teams'
  | 'billing'
  | 'admin';

export function StudioWorkspace({
  activeTab,
  onSelectTab,
}: {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
}) {
  const { user, authReady, userProfile, userPrivate, isAdmin, providerStatus, t } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [stats, setStats] = useState({ collections: 0, designs: 0, patterns: 0 });
  const [recentJobs, setRecentJobs] = useState<AiJobDoc[]>([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      listOwnedDocs<FashionCollection>('collections', user.uid, 30),
      listOwnedDocs<FashionDesign>('designs', user.uid, 30),
      listOwnedDocs<SewingPattern>('patterns', user.uid, 30),
      listOwnedDocs<AiJobDoc>('aiJobs', user.uid, 8),
      listOwnedDocs<NotificationDoc>('notifications', user.uid, 12),
    ])
      .then(([cols, dsns, pats, jbs, ntfs]) => {
        setStats({ collections: cols.length, designs: dsns.length, patterns: pats.length });
        setRecentJobs(jbs);
        setNotifications(ntfs);
      })
      .catch(() => {});
  }, [user?.uid, activeTab]);

  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-slate-400">
        Loading Fashion Verse AI studio...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onSuccess={() => onSelectTab(activeTab)} />;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markNotifRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // ignore if already read
    }
  };

  const navGroups: { label: string; items: { id: StudioTab; name: string; icon: React.ComponentType<{ className?: string }> }[] }[] = [
    {
      label: 'Workspace',
      items: [{ id: 'overview', name: 'Studio Dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Design & Engineering',
      items: [
        { id: 'collections', name: 'Collection Generator', icon: Layers },
        { id: 'designer', name: 'Clothing & Sketches', icon: Shirt },
        { id: 'patterns', name: 'Sewing Patterns & Tech', icon: Scissors },
        { id: 'textiles', name: 'Textiles, Fabrics & Color', icon: Grid },
      ],
    },
    {
      label: 'Presentation & Business',
      items: [
        { id: 'models', name: 'Virtual Models & Try-On', icon: UserCheck },
        { id: 'lookbooks', name: 'Lookbooks & Branding', icon: BookOpen },
        { id: 'business', name: 'Business & Stylist', icon: ClipboardList },
      ],
    },
    {
      label: 'Account & Governance',
      items: [
        { id: 'teams', name: 'Teams & RBAC', icon: Users },
        { id: 'billing', name: 'Billing & Settings', icon: CreditCard },
        ...(isAdmin ? [{ id: 'admin' as StudioTab, name: 'Admin Console', icon: Shield }] : []),
      ],
    },
  ];

  const renderSidebar = () => (
    <div className="flex flex-col h-full justify-between p-4 space-y-6">
      <div className="space-y-5">
        {navGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-3 text-[11px] font-mono uppercase tracking-wider text-slate-500">
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#8A2BE2]/25 text-white border border-[#8A2BE2]/50'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#00D4FF]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.name}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-white/10 bg-[#060D24] p-3.5 space-y-1.5 text-xs">
        <div className="flex justify-between text-slate-400">
          <span>{t.creditsLabel}</span>
          <span className="font-mono font-bold text-[#F4B400]">{userPrivate?.creditsBalance ?? 25}</span>
        </div>
        <div className="text-[11px] text-slate-400 capitalize">
          Plan: <span className="text-white font-semibold">{userProfile?.planTier?.replace('_', ' ') || 'free'}</span>
        </div>
        <div className="text-[11px] font-mono text-[#00D4FF] truncate">
          AI: {providerStatus?.gemini.configured ? providerStatus.gemini.model : 'Server Key Check'}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex bg-[#060D24]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 bg-[#081233]">
        {renderSidebar()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-[#081233] border-r border-white/15 h-full overflow-y-auto">
            <div className="p-4 flex justify-between items-center border-b border-white/10">
              <span className="font-display font-bold text-sm text-white">{t.dashboardTitle}</span>
              <button type="button" onClick={() => setSidebarOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebar()}
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-14 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between bg-[#07102B]/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open studio navigation"
              className="lg:hidden p-1.5 rounded-lg border border-white/15 text-slate-300 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
              {t.dashboardTitle} <span className="text-[#00D4FF]">/ {activeTab}</span>
            </span>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              type="button"
              onClick={() => onSelectTab('billing')}
              className="px-3 py-1 rounded-lg border border-[#F4B400]/40 bg-[#F4B400]/10 text-xs font-mono text-[#F4B400] cursor-pointer"
            >
              {userPrivate?.creditsBalance ?? 25} Credits
            </button>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              className="relative p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF2D95] text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-white/15 bg-[#0B1B4B] p-4 shadow-2xl z-30 space-y-2.5">
                <div className="flex justify-between items-center text-xs font-semibold text-white">
                  <span>Notifications</span>
                  <button type="button" onClick={() => setNotifOpen(false)} className="text-slate-400 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400">No recent notifications.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => void markNotifRead(n.id)}
                        className={`rounded-xl p-2.5 text-xs border cursor-pointer ${
                          n.read ? 'bg-[#060D24]/60 border-white/5 text-slate-400' : 'bg-[#060D24] border-[#00D4FF]/40 text-white'
                        }`}
                      >
                        <div className="font-semibold">{n.title}</div>
                        <div className="text-[11px] opacity-80">{n.body}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#0B1B4B] to-[#1A1048] p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#00D4FF] uppercase">Welcome Back</p>
                  <h1 className="text-2xl font-display font-bold mt-1">
                    {userProfile?.studioName || userProfile?.displayName || 'Fashion Creator'}
                  </h1>
                  <p className="text-xs text-slate-300 mt-1">
                    Your Firestore collections, garments, calibrated patterns, and private files are ready.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('collections')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> New AI Collection
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Saved Collections', val: stats.collections, tab: 'collections' as StudioTab },
                  { label: 'Garment Designs', val: stats.designs, tab: 'designer' as StudioTab },
                  { label: 'Sewing Patterns', val: stats.patterns, tab: 'patterns' as StudioTab },
                  { label: 'AI Credits Balance', val: userPrivate?.creditsBalance ?? 25, tab: 'billing' as StudioTab },
                ].map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => onSelectTab(c.tab)}
                    className="text-left rounded-2xl border border-white/10 bg-[#0B1B4B]/55 hover:border-[#00D4FF]/50 p-5 cursor-pointer transition-colors"
                  >
                    <div className="text-xs text-slate-400">{c.label}</div>
                    <div className="text-3xl font-display font-bold font-mono text-white mt-2">{c.val}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/50 p-5 space-y-3">
                  <h2 className="font-display font-bold text-base text-white">Launch a Studio Workflow</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      { tab: 'collections' as StudioTab, title: 'Collection Generator', desc: '15-field prompt to full line' },
                      { tab: 'designer' as StudioTab, title: 'Clothing & Sketches', desc: 'Front/back/side & flat CAD' },
                      { tab: 'patterns' as StudioTab, title: 'Sewing Patterns', desc: 'Calibrated blocks & Tech PDF' },
                      { tab: 'textiles' as StudioTab, title: 'Textiles & Color AI', desc: 'Seamless repeats & photo HEX' },
                      { tab: 'models' as StudioTab, title: 'Virtual Try-On (18+)', desc: 'Consent-verified staging' },
                      { tab: 'lookbooks' as StudioTab, title: 'Lookbooks & Brands', desc: 'PDF catalog & logo emblem' },
                    ].map((card) => (
                      <button
                        key={card.tab}
                        type="button"
                        onClick={() => onSelectTab(card.tab)}
                        className="text-left rounded-xl border border-white/10 bg-[#060D24] hover:border-[#F4B400]/50 p-3.5 flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-xs text-white">{card.title}</div>
                          <div className="text-[11px] text-slate-400">{card.desc}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#F4B400]" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/50 p-5 space-y-3">
                  <h2 className="font-display font-bold text-base text-white">Recent AI Generations</h2>
                  {recentJobs.length === 0 ? (
                    <p className="text-xs text-slate-400">No AI jobs recorded yet. Start by generating a collection or garment.</p>
                  ) : (
                    <div className="space-y-2">
                      {recentJobs.map((j) => (
                        <div key={j.id} className="rounded-xl border border-white/10 bg-[#060D24] px-3.5 py-2.5 flex items-center justify-between text-xs">
                          <div className="truncate max-w-[260px]">
                            <span className="font-semibold text-white uppercase font-mono">{j.tool}</span>
                            <span className="text-slate-400 ml-2">{j.prompt?.slice(0, 48)}</span>
                          </div>
                          <span className="font-mono text-[#00D4FF] shrink-0">{j.creditCost} cr</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'collections' && <CollectionStudio />}
          {activeTab === 'designer' && <ClothingSketchStudio />}
          {activeTab === 'patterns' && <PatternTechStudio />}
          {activeTab === 'textiles' && <TextileColorStudio />}
          {activeTab === 'models' && <VirtualTryOnStudio />}
          {activeTab === 'lookbooks' && <LookbookBrandStudio />}
          {activeTab === 'business' && <BusinessToolkitStudio />}
          {(activeTab === 'teams' || activeTab === 'billing' || activeTab === 'admin') && (
            <TeamsBillingAdminStudio initialSubTab={activeTab} />
          )}
        </div>
      </div>
    </div>
  );
}
