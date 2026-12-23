/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { PortalShell } from './components/PortalShell';
import { Footer } from './components/Footer';
import type { AppView } from './types';

function GuidePathApp() {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('home');
  const [preferredRole, setPreferredRole] = useState<'provider' | 'institution' | undefined>(
    undefined
  );

  const navigateHome = (sectionId?: string) => {
    setActiveView('home');
    if (sectionId && sectionId !== 'top') {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openPortal = (role?: 'provider' | 'institution') => {
    setPreferredRole(role);
    setActiveView('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090E17] text-[#F1F5F9]">
      <Navbar
        activeView={activeView}
        user={user}
        onNavigateHome={navigateHome}
        onOpenPortal={() => openPortal()}
        onSignIn={() => openPortal()}
      />

      <div className="flex-1">
        {activeView === 'home' ? (
          <HomePage
            onOpenPortal={openPortal}
            onRequestSignIn={() => openPortal('institution')}
          />
        ) : (
          <PortalShell defaultRole={preferredRole} onReturnHome={() => navigateHome('top')} />
        )}
      </div>

      <Footer
        activeView={activeView}
        onNavigateHome={navigateHome}
        onOpenPortal={openPortal}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <GuidePathApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
