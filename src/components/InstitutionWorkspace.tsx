import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  cancelSessionByInstitution,
  listApprovedProviders,
  listMyInstitutions,
  listSessionsForInstitution,
  saveInstitutionProfile,
} from '../lib/api';
import {
  FORMAT_LABELS,
  INSTITUTION_TYPES,
  isValidEmail,
  STATUS_LABELS,
  STATUS_TEXT_CLASS,
} from '../lib/constants';
import type { ClassProvider, Institution, InstitutionType, SessionRequest } from '../types';
import { SessionRequestModal } from './SessionRequestModal';
import { SafeImage } from './SafeImage';

export function InstitutionWorkspace() {
  const { user, account } = useAuth();
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [sessions, setSessions] = useState<SessionRequest[]>([]);
  const [providers, setProviders] = useState<ClassProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'requests' | 'browse' | 'profile'>('requests');
  const [selectedProvider, setSelectedProvider] = useState<ClassProvider | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Form state
  const [schoolName, setSchoolName] = useState('');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('High School');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('India');
  const [studentCount, setStudentCount] = useState(650);
  const [website, setWebsite] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [insts, mySessions, approved] = await Promise.all([
        listMyInstitutions(user.uid),
        listSessionsForInstitution(user.uid),
        listApprovedProviders(),
      ]);
      const existing = insts[0] || null;
      setInstitution(existing);
      setSessions(mySessions);
      setProviders(approved);
      if (existing) {
        setSchoolName(existing.schoolName);
        setInstitutionType(existing.institutionType);
        setCity(existing.city);
        setCountry(existing.country);
        setStudentCount(existing.studentCount);
        setWebsite(existing.website);
        setContactName(existing.contactName);
        setContactEmail(existing.contactEmail);
        setContactPhone(existing.contactPhone);
      } else {
        setSchoolName(account?.organizationName || '');
        setContactName(account?.displayName || user.displayName || '');
        setContactEmail(user.email || '');
        setActiveTab('profile');
      }
    } catch {
      setError('Unable to load your institution workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setNotice('');
    setError('');

    if (!isValidEmail(contactEmail.trim())) {
      setError('Please enter a valid coordinator email address.');
      return;
    }

    setSaving(true);
    try {
      await saveInstitutionProfile({
        id: institution?.id,
        ownerId: user.uid,
        schoolName,
        institutionType,
        city,
        country,
        studentCount,
        website,
        contactName,
        contactEmail,
        contactPhone,
      });
      setNotice(
        institution
          ? 'Institution details updated.'
          : 'Institution registered and submitted for Guide Path verification.'
      );
      await loadData();
    } catch {
      setError('Unable to save institution details. Please check your entries.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (sessionId: string) => {
    setError('');
    setNotice('');
    try {
      await cancelSessionByInstitution(sessionId);
      setNotice('Session request withdrawn.');
      await loadData();
    } catch {
      setError('Could not withdraw this session request.');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 py-6">
        <div className="h-10 w-64 bg-[#161F30] rounded-md animate-pulse" />
        <div className="h-64 bg-[#0F1623] border border-[#232E42] rounded-lg animate-pulse" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#232E42]">
        <div>
          <p className="text-xs font-medium text-[#94A3B8] mb-1">Institution workspace</p>
          <h1 className="font-display text-3xl font-medium text-[#F8FAFC]">
            {institution ? institution.schoolName : account?.organizationName || 'School Portal'}
          </h1>
          {institution && (
            <p className="text-sm text-[#94A3B8] mt-1">
              {institution.city}, {institution.country}
              <span aria-hidden="true"> · </span>
              <span className={`font-medium ${STATUS_TEXT_CLASS[institution.approvalStatus]}`}>
                {STATUS_LABELS[institution.approvalStatus]}
              </span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#161F30] border border-[#232E42] rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === 'requests'
                ? 'bg-[#F8FAFC] text-[#090E17]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            Session Requests ({sessions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'browse'
                ? 'bg-[#F8FAFC] text-[#090E17]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            Browse Speakers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#F8FAFC] text-[#090E17]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            School Profile
          </button>
        </div>
      </div>

      {notice && (
        <div className="mt-6 p-3.5 bg-emerald-950/60 border border-emerald-800 rounded-md flex items-center gap-2.5 text-sm text-emerald-200">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="mt-6 p-3.5 bg-red-950/60 border border-red-900 rounded-md text-sm text-red-200">
          {error}
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="mt-8 bg-[#0F1623] border border-[#232E42] rounded-lg overflow-hidden">
          {sessions.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-[#F8FAFC]">No session requests yet</p>
              <p className="text-sm text-[#94A3B8] mt-1 mb-5">
                Browse verified Class Providers to schedule your first career guidance session.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('browse')}
                className="px-4 py-2 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 cursor-pointer"
              >
                Browse Speakers
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#161F30] border-b border-[#232E42] text-xs font-medium text-[#94A3B8]">
                  <tr>
                    <th className="py-3 px-4">Speaker &amp; Topic</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Format</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Notes</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B]">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-[#141D2E]">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#F8FAFC]">{s.providerName}</p>
                        <p className="text-xs text-[#94A3B8] mt-0.5">{s.topic}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#CBD5E1] whitespace-nowrap">
                        {s.preferredDate}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#94A3B8] whitespace-nowrap">
                        {FORMAT_LABELS[s.format]}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                        <span className={STATUS_TEXT_CLASS[s.status]}>
                          {STATUS_LABELS[s.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#94A3B8] max-w-[220px] truncate">
                        {s.adminNote || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {s.status === 'pending_admin' ? (
                          <button
                            type="button"
                            onClick={() => handleCancel(s.id)}
                            className="text-xs font-medium text-red-300 hover:underline cursor-pointer"
                          >
                            Withdraw
                          </button>
                        ) : (
                          <span className="text-xs text-[#64748B]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'browse' && (
        <div className="mt-8">
          {providers.length === 0 ? (
            <div className="bg-[#0F1623] border border-[#232E42] rounded-lg p-10 text-center">
              <p className="text-sm font-medium text-[#F8FAFC]">No approved speakers listed yet</p>
              <p className="text-sm text-[#94A3B8] mt-1">
                Please check back shortly or contact the Guide Path team to match a speaker for
                your upcoming event.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {providers.map((provider) => (
                <article
                  key={provider.id}
                  className="bg-[#0F1623] border border-[#232E42] rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-[#161F30]">
                    <SafeImage
                      src={provider.photoUrl}
                      alt={provider.fullName}
                      fallbackLabel={provider.fullName}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <p className="text-xs text-[#94A3B8] mb-1">
                      {provider.industry} · {provider.location}
                    </p>
                    <h3 className="font-display text-lg font-medium text-[#F8FAFC]">
                      {provider.fullName}
                    </h3>
                    <p className="text-xs font-medium text-[#CBD5E1] mt-0.5">{provider.headline}</p>
                    <p className="text-xs text-[#94A3B8] leading-relaxed mt-2.5 line-clamp-3 flex-1">
                      {provider.bio}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedProvider(provider)}
                      className="mt-4 w-full py-2 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      Request Session
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-8 bg-[#0F1623] border border-[#232E42] rounded-lg p-6 sm:p-8 space-y-5 max-w-3xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">School Name</label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="St. Xavier's High School, Mumbai"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Institution Type
              </label>
              <select
                value={institutionType}
                onChange={(e) => setInstitutionType(e.target.value as InstitutionType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] focus:outline-none focus:border-[#60A5FA]"
              >
                {INSTITUTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Country</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Student Count
              </label>
              <input
                type="number"
                min={1}
                max={50000}
                required
                value={studentCount}
                onChange={(e) => setStudentCount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#60A5FA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Website (optional)
            </label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://www.yourschool.edu.in"
              className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Coordinator Name
              </label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Priya Nair"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Coordinator Email
              </label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="coordinator@school.edu.in"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Phone (optional)
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : institution ? 'Update School Profile' : 'Register School'}
            </button>
          </div>
        </form>
      )}

      {selectedProvider && (
        <SessionRequestModal
          provider={selectedProvider}
          defaultSchoolName={institution?.schoolName || schoolName}
          onClose={() => setSelectedProvider(null)}
          onSuccess={() => {
            setSelectedProvider(null);
            setNotice('Session request submitted for Guide Path review.');
            setActiveTab('requests');
            void loadData();
          }}
          onRequestSignIn={() => setSelectedProvider(null)}
        />
      )}
    </div>
  );
}
