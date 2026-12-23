import type { AppView } from '../types';

interface FooterProps {
  onNavigateHome: (sectionId?: string) => void;
  onOpenPortal: (preferredRole?: 'provider' | 'institution') => void;
  activeView: AppView;
}

export function Footer({ onNavigateHome, onOpenPortal, activeView }: FooterProps) {
  return (
    <footer className="bg-[#0B121E] border-t border-[#232E42]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#232E42]">
          <div className="md:col-span-5">
            <span className="font-display text-xl font-semibold text-[#F8FAFC]">Guide Path</span>
            <p className="text-sm text-[#94A3B8] leading-relaxed mt-3 max-w-sm">
              Connecting high schools and educational institutions with experienced professionals,
              entrepreneurs, and speakers for meaningful career guidance.
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold text-[#F8FAFC] mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('mission')}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Our Mission
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('speakers')}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Speaker Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('schools')}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  For Educational Institutions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('providers')}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  For Class Providers
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="text-xs font-semibold text-[#F8FAFC] mb-4">Portals</h4>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPortal('institution')}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Institution Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPortal('provider')}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Class Provider Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    activeView === 'portal' ? onNavigateHome('contact') : onNavigateHome('contact')
                  }
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Contact Guide Path
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <span>© 2026 Guide Path. All rights reserved.</span>
          <span>Career Guidance · Mentorship · Educational Partnerships</span>
        </div>
      </div>
    </footer>
  );
}
