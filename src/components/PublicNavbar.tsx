import React, { useState } from 'react';
import { Menu, X, Globe, LogOut, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useApp } from '../context/AppContext';
import type { LanguageCode } from '../types/fashion';

export type PublicRoute =
  | 'home'
  | 'explore'
  | 'studio'
  | 'marketplace'
  | 'pricing'
  | 'community'
  | 'help'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'auth';

interface PublicNavbarProps {
  currentRoute: PublicRoute;
  onNavigate: (route: PublicRoute, studioTab?: string) => void;
}

export function PublicNavbar({ currentRoute, onNavigate }: PublicNavbarProps) {
  const { user, userProfile, userPrivate, isAdmin, language, setGuestLanguage, signOut, t } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { route: PublicRoute; label: string }[] = [
    { route: 'home', label: t.navHome },
    { route: 'explore', label: t.navExplore },
    { route: 'studio', label: t.navStudio },
    { route: 'marketplace', label: t.navMarketplace },
    { route: 'pricing', label: t.navPricing },
    { route: 'community', label: t.navCommunity },
  ];

  const handleNav = (route: PublicRoute, tab?: string) => {
    setMobileOpen(false);
    onNavigate(route, tab);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060D24]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] rounded-lg"
        >
          <BrandMark />
        </button>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route, item.route === 'studio' ? 'overview' : undefined)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#00D4FF] bg-[#0B1B4B] border border-[#00D4FF]/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {!user && (
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 border border-white/10 rounded-lg px-2.5 py-1.5 bg-[#0B1B4B]/60">
              <Globe className="w-3.5 h-3.5 text-[#00D4FF]" />
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setGuestLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-white focus:outline-none cursor-pointer"
              >
                <option value="en" className="bg-[#0B1B4B]">EN</option>
                <option value="fr" className="bg-[#0B1B4B]">FR</option>
                <option value="it" className="bg-[#0B1B4B]">IT</option>
                <option value="es" className="bg-[#0B1B4B]">ES</option>
              </select>
            </label>
          )}

          {user ? (
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono tabular-nums px-2.5 py-1.5 rounded-lg bg-[#0B1B4B] border border-[#8A2BE2]/40 text-[#F4B400] whitespace-nowrap">
                {userPrivate?.creditsBalance ?? 25} cr
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('studio', 'admin')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#FF2D95]/40 bg-[#FF2D95]/10 text-[#FF2D95] hover:bg-[#FF2D95]/20 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNav('studio', 'overview')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm whitespace-nowrap shrink-0 hover:brightness-105 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                {userProfile?.displayName?.split(' ')[0] || 'Workspace'}
              </button>
              <button
                type="button"
                onClick={() => signOut()}
                aria-label="Sign out"
                className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white hover:border-white/30 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="px-4 py-2 rounded-lg border border-white/15 text-sm font-semibold text-white hover:border-[#00D4FF]/50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.navSignIn}
              </button>
              <button
                type="button"
                onClick={() => handleNav('studio', 'collections')}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] text-sm font-bold whitespace-nowrap shrink-0 hover:brightness-105 cursor-pointer"
              >
                {t.navStart}
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden p-2 rounded-lg border border-white/15 text-white cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#060D24] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route, item.route === 'studio' ? 'overview' : undefined)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                currentRoute === item.route
                  ? 'bg-[#0B1B4B] text-[#00D4FF] border border-[#00D4FF]/30'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('studio', 'overview')}
                  className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm cursor-pointer"
                >
                  Open Studio Workspace ({userPrivate?.creditsBalance ?? 25} cr)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void signOut();
                  }}
                  className="w-full py-2 rounded-lg border border-white/15 text-slate-300 text-sm cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('auth')}
                  className="w-full py-2.5 rounded-lg border border-white/20 text-white font-semibold text-sm cursor-pointer"
                >
                  {t.navSignIn}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('studio', 'collections')}
                  className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm cursor-pointer"
                >
                  {t.navStart}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
