/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicNavbar, type PublicRoute } from './components/PublicNavbar';
import { Footer } from './components/Footer';
import { ToastBar } from './components/ToastBar';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { CommunityPage } from './pages/CommunityPage';
import {
  AboutPage,
  AuthPage,
  ContactPage,
  ExplorePage,
  HelpCenterPage,
  PricingPage,
  PrivacyPage,
  TermsPage,
} from './pages/PublicInfoPages';
import { StudioWorkspace, type StudioTab } from './pages/StudioWorkspace';

const VALID_TABS: StudioTab[] = [
  'overview',
  'collections',
  'designer',
  'patterns',
  'textiles',
  'models',
  'lookbooks',
  'business',
  'teams',
  'billing',
  'admin',
];

function AppContent() {
  const [route, setRoute] = useState<PublicRoute>('home');
  const [studioTab, setStudioTab] = useState<StudioTab>('overview');

  const handleNavigate = (nextRoute: PublicRoute, nextStudioTab?: string) => {
    setRoute(nextRoute);
    if (nextStudioTab && VALID_TABS.includes(nextStudioTab as StudioTab)) {
      setStudioTab(nextStudioTab as StudioTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060D24] text-white font-sans">
      <PublicNavbar currentRoute={route} onNavigate={handleNavigate} />
      <main className="flex-1">
        {route === 'home' && <HomePage onNavigate={handleNavigate} />}
        {route === 'explore' && <ExplorePage onNavigate={handleNavigate} />}
        {route === 'studio' && <StudioWorkspace activeTab={studioTab} onSelectTab={setStudioTab} />}
        {route === 'marketplace' && <MarketplacePage onNavigate={handleNavigate} />}
        {route === 'pricing' && <PricingPage onNavigate={handleNavigate} />}
        {route === 'community' && <CommunityPage onNavigate={handleNavigate} />}
        {route === 'help' && <HelpCenterPage onNavigate={handleNavigate} />}
        {route === 'about' && <AboutPage />}
        {route === 'contact' && <ContactPage />}
        {route === 'privacy' && <PrivacyPage />}
        {route === 'terms' && <TermsPage />}
        {route === 'auth' && <AuthPage onSuccess={() => handleNavigate('studio', 'overview')} />}
      </main>
      {route !== 'studio' && <Footer onNavigate={handleNavigate} />}
      <ToastBar />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
