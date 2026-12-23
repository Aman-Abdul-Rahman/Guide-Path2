import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types';

interface NavbarProps {
  activeView: AppView;
  user: User | null;
  onNavigateHome: (sectionId?: string) => void;
  onOpenPortal: () => void;
  onSignIn: () => void;
}

const NAV_LINKS = [
  { label: 'Mission', target: 'mission' },
  { label: 'Speakers', target: 'speakers' },
  { label: 'Schools', target: 'schools' },
  { label: 'Providers', target: 'providers' },
  { label: 'Contact', target: 'contact' },
];

export function Navbar({
  activeView,
  user,
  onNavigateHome,
  onOpenPortal,
  onSignIn,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (target: string) => {
    setMobileOpen(false);
    onNavigateHome(target);
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#090E17]/95 backdrop-blur-sm border-b border-[#232E42]">
      <div className="max-w-[1200px] mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLink('top')}
          className="font-display text-xl font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded-sm"
        >
          Guide Path
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#CBD5E1]"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.target}
              type="button"
              onClick={() => handleLink(link.target)}
              className="gp-link-underline hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded-sm"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => (activeView === 'portal' ? onNavigateHome('top') : onOpenPortal())}
              className="px-4 py-2 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            >
              {activeView === 'portal' ? 'Public Site' : 'Open Portal'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#F8FAFC] hover:bg-[#161F30] rounded-md transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation sheet */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#0F1623] border-b border-[#232E42] px-5 py-4 flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.target}
              type="button"
              onClick={() => handleLink(link.target)}
              className="text-left py-2.5 text-sm font-medium text-[#CBD5E1] hover:text-white border-b border-[#1E293B] last:border-b-0 cursor-pointer"
            >
              {link.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
