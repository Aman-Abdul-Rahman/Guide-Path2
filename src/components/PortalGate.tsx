import { useState, type FormEvent } from 'react';
import { ArrowRight, Building2, Mic } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface PortalGateProps {
  defaultRole?: 'provider' | 'institution';
}

export function PortalGate({ defaultRole = 'institution' }: PortalGateProps) {
  const { user, signInWithGoogle, registerRole } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'provider' | 'institution'>(defaultRole);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [organizationName, setOrganizationName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      setError('Sign-in was interrupted. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteOnboarding = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (displayName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    setBusy(true);
    try {
      await registerRole({
        displayName,
        organizationName,
        phone,
        role: selectedRole,
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message.toLowerCase().includes('permission')
          ? 'Please confirm your Google account email is verified before continuing.'
          : 'Unable to save your account details. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[540px] mx-auto px-5 py-20 sm:py-28">
        <div className="bg-[#0F1623] border border-[#232E42] rounded-lg p-8 sm:p-10">
          <p className="text-xs font-medium text-[#94A3B8] mb-2">Guide Path Portal</p>
          <h1 className="font-display text-3xl font-medium text-[#F8FAFC] leading-tight">
            Sign in to continue
          </h1>
          <p className="text-sm text-[#CBD5E1] leading-relaxed mt-3 mb-8">
            Access your workspace as an Educational Institution, Class Provider, or Guide Path
            Administrator using your Google account.
          </p>

          {error && (
            <div className="mb-5 p-3 bg-red-950/60 border border-red-900 rounded-md text-sm text-red-200">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {busy ? 'Opening Google Sign-In...' : 'Continue with Google'}
          </button>

          <p className="text-xs text-[#94A3B8] mt-6 leading-relaxed">
            Administrators are routed directly to Platform Management after signing in with their
            authorized Google account. New schools and speakers choose their role on the next step.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[680px] mx-auto px-5 py-16 sm:py-24">
      <div className="bg-[#0F1623] border border-[#232E42] rounded-lg p-8 sm:p-10">
        <p className="text-xs font-medium text-[#94A3B8] mb-2">Account setup</p>
        <h1 className="font-display text-3xl font-medium text-[#F8FAFC] leading-tight">
          Choose how you participate
        </h1>
        <p className="text-sm text-[#CBD5E1] mt-2 leading-relaxed">
          Signed in as <span className="font-medium text-white">{user.email}</span>. Select your
          portal role to finish setting up your workspace.
        </p>

        <form onSubmit={handleCompleteOnboarding} className="mt-8 space-y-6">
          {error && (
            <div className="p-3 bg-red-950/60 border border-red-900 rounded-md text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSelectedRole('institution')}
              className={`text-left p-5 rounded-md border transition-colors cursor-pointer ${
                selectedRole === 'institution'
                  ? 'border-[#60A5FA] bg-[#161F30]'
                  : 'border-[#232E42] bg-[#090E17] hover:border-[#334155]'
              }`}
            >
              <Building2 className="w-5 h-5 text-[#60A5FA] mb-3" />
              <p className="text-sm font-semibold text-[#F8FAFC]">Educational Institution</p>
              <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                High schools and colleges arranging career guidance sessions.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('provider')}
              className={`text-left p-5 rounded-md border transition-colors cursor-pointer ${
                selectedRole === 'provider'
                  ? 'border-[#60A5FA] bg-[#161F30]'
                  : 'border-[#232E42] bg-[#090E17] hover:border-[#334155]'
              }`}
            >
              <Mic className="w-5 h-5 text-[#60A5FA] mb-3" />
              <p className="text-sm font-semibold text-[#F8FAFC]">Class Provider</p>
              <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                Professionals, entrepreneurs, and speakers leading sessions.
              </p>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ananya Sharma"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  {selectedRole === 'institution' ? 'School Name' : 'Company or Title'}
                </label>
                <input
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder={
                    selectedRole === 'institution'
                      ? 'Delhi Public School, R.K. Puram'
                      : 'Independent Founder'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {busy ? 'Creating Workspace...' : 'Enter Workspace'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
