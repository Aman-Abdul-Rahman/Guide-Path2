import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PortalGate } from './PortalGate';
import { AdminWorkspace } from './AdminWorkspace';
import { ProviderWorkspace } from './ProviderWorkspace';
import { InstitutionWorkspace } from './InstitutionWorkspace';
import type { UserRole } from '../types';

interface PortalShellProps {
  defaultRole?: 'provider' | 'institution';
  onReturnHome: () => void;
}

export function PortalShell({ defaultRole, onReturnHome }: PortalShellProps) {
  const { user, account, isAdmin, authReady, accountLoading, logOut } = useAuth();
  const [adminViewMode, setAdminViewMode] = useState<UserRole>(defaultRole ?? 'admin');

  useEffect(() => {
    setAdminViewMode(defaultRole ?? 'admin');
  }, [defaultRole]);

  if (!authReady || accountLoading) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16">
        <div className="h-8 w-48 bg-[#161F30] rounded-md animate-pulse mb-4" />
        <div className="h-64 bg-[#0F1623] border border-[#232E42] rounded-lg animate-pulse" />
      </div>
    );
  }

  // Unauthenticated or non-admin without completed role onboarding
  if (!user || (!isAdmin && !account)) {
    return <PortalGate defaultRole={defaultRole} />;
  }

  const activeRole: UserRole = isAdmin ? adminViewMode : account?.role || 'institution';

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#090E17]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 sm:py-12">
        {/* Workspace utility bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-5 border-b border-[#232E42]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
            <span className="font-medium text-[#F8FAFC]">{user.displayName || user.email}</span>
            <span aria-hidden="true">·</span>
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize text-[#CBD5E1]">
              {isAdmin ? 'Administrator' : activeRole === 'provider' ? 'Class Provider' : 'Institution'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <div className="flex items-center gap-1 p-1 bg-[#161F30] border border-[#232E42] rounded-md">
                {(
                  [
                    ['admin', 'Admin'],
                    ['institution', 'Institution View'],
                    ['provider', 'Provider View'],
                  ] as const
                ).map(([roleKey, label]) => (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => setAdminViewMode(roleKey)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      adminViewMode === roleKey
                        ? 'bg-[#F8FAFC] text-[#090E17]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={async () => {
                await logOut();
                onReturnHome();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#0F1623] border border-[#2C3A52] rounded-md hover:text-white hover:border-[#64748B] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {activeRole === 'admin' && <AdminWorkspace />}
        {activeRole === 'provider' && <ProviderWorkspace />}
        {activeRole === 'institution' && <InstitutionWorkspace />}
      </div>
    </main>
  );
}
