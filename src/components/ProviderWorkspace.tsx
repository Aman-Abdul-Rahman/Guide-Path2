import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  listMyProviderProfiles,
  listSessionsForProvider,
  saveProviderProfile,
  updateSessionByProvider,
} from '../lib/api';
import {
  FORMAT_LABELS,
  GRADE_LEVEL_OPTIONS,
  INDUSTRIES,
  SESSION_FORMAT_OPTIONS,
  STATUS_LABELS,
  STATUS_TEXT_CLASS,
} from '../lib/constants';
import type { ClassProvider, IndustryCategory, SessionRequest } from '../types';

export function ProviderWorkspace() {
  const { user, account } = useAuth();
  const [profile, setProfile] = useState<ClassProvider | null>(null);
  const [sessions, setSessions] = useState<SessionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'profile' | 'invitations'>('profile');

  // Form fields
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [industry, setIndustry] = useState<IndustryCategory>('Entrepreneurship & Business');
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState(10);
  const [location, setLocation] = useState('');
  const [sessionFormats, setSessionFormats] = useState<string[]>(['Keynote Assembly']);
  const [gradeLevels, setGradeLevels] = useState<string[]>(['Grade 11', 'Grade 12']);
  const [photoUrl, setPhotoUrl] = useState('');

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [profiles, mySessions] = await Promise.all([
        listMyProviderProfiles(user.uid),
        listSessionsForProvider(user.uid),
      ]);
      const existing = profiles[0] || null;
      setProfile(existing);
      setSessions(mySessions);
      if (existing) {
        setFullName(existing.fullName);
        setHeadline(existing.headline);
        setIndustry(existing.industry);
        setBio(existing.bio);
        setExperienceYears(existing.experienceYears);
        setLocation(existing.location);
        setSessionFormats(existing.sessionFormats);
        setGradeLevels(existing.gradeLevels);
        setPhotoUrl(existing.photoUrl);
      } else {
        setFullName(account?.displayName || user.displayName || '');
      }
    } catch {
      setError('Unable to load your provider workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    if (list.includes(item)) {
      if (list.length > 1) setter(list.filter((i) => i !== item));
    } else if (list.length < 6) {
      setter([...list, item]);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setNotice('');
    setError('');

    if (bio.trim().length < 20) {
      setError('Please write a biography of at least 20 characters so schools know your background.');
      return;
    }

    setSaving(true);
    try {
      await saveProviderProfile({
        id: profile?.id,
        ownerId: user.uid,
        fullName,
        headline,
        industry,
        bio,
        experienceYears,
        location,
        sessionFormats,
        gradeLevels,
        photoUrl,
      });
      setNotice(
        profile
          ? 'Your speaker profile has been updated.'
          : 'Your speaker profile has been submitted for Guide Path team review.'
      );
      await loadData();
    } catch {
      setError('Could not save your speaker profile. Please review your fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRespond = async (sessionId: string, status: 'scheduled' | 'declined') => {
    setError('');
    setNotice('');
    try {
      await updateSessionByProvider(sessionId, status);
      setNotice(
        status === 'scheduled'
          ? 'Session confirmed. The institution can now see it on their schedule.'
          : 'Session request declined.'
      );
      await loadData();
    } catch {
      setError('Unable to update this session request right now.');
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
          <p className="text-xs font-medium text-[#94A3B8] mb-1">Class Provider workspace</p>
          <h1 className="font-display text-3xl font-medium text-[#F8FAFC]">
            {profile ? profile.fullName : 'Create your speaker profile'}
          </h1>
          {profile && (
            <p className="text-sm text-[#94A3B8] mt-1">
              Directory status:{' '}
              <span className={`font-medium ${STATUS_TEXT_CLASS[profile.approvalStatus]}`}>
                {STATUS_LABELS[profile.approvalStatus]}
              </span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#161F30] border border-[#232E42] rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#F8FAFC] text-[#090E17]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            Speaker Profile
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('invitations')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === 'invitations'
                ? 'bg-[#F8FAFC] text-[#090E17]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            Session Invitations ({sessions.length})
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

      {activeTab === 'profile' ? (
        <form
          onSubmit={handleSave}
          className="mt-8 bg-[#0F1623] border border-[#232E42] rounded-lg p-6 sm:p-8 space-y-6 max-w-3xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Industry</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value as IndustryCategory)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] focus:outline-none focus:border-[#60A5FA]"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Professional Headline
            </label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={160}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Co-Founder & Managing Partner, Sahyadri Ventures"
              className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Location &amp; Availability
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru & Virtual"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Years of Experience
              </label>
              <input
                type="number"
                min={0}
                max={70}
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#60A5FA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Biography &amp; Speaking Focus
            </label>
            <textarea
              rows={4}
              required
              minLength={20}
              maxLength={1200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your career path and what students will learn during your session."
              className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[#CBD5E1] mb-2">Session Formats (select up to 6)</p>
            <div className="flex flex-wrap gap-2">
              {SESSION_FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleItem(sessionFormats, opt, setSessionFormats)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    sessionFormats.includes(opt)
                      ? 'bg-[#F8FAFC] text-[#090E17] border-[#F8FAFC]'
                      : 'bg-[#090E17] text-[#CBD5E1] border-[#2C3A52] hover:border-[#64748B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#CBD5E1] mb-2">Preferred Grade Levels</p>
            <div className="flex flex-wrap gap-2">
              {GRADE_LEVEL_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleItem(gradeLevels, opt, setGradeLevels)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    gradeLevels.includes(opt)
                      ? 'bg-[#F8FAFC] text-[#090E17] border-[#F8FAFC]'
                      : 'bg-[#090E17] text-[#CBD5E1] border-[#2C3A52] hover:border-[#64748B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Portrait URL (optional)
            </label>
            <input
              type="text"
              maxLength={500}
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="Leave blank for default editorial placeholder"
              className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA]"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : profile ? 'Update Profile' : 'Submit Profile for Review'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-8 bg-[#0F1623] border border-[#232E42] rounded-lg overflow-hidden">
          {sessions.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-[#F8FAFC]">No session invitations yet</p>
              <p className="text-sm text-[#94A3B8] mt-1">
                Once Guide Path approves your profile and schools request your session, invitations
                will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#161F30] border-b border-[#232E42] text-xs font-medium text-[#94A3B8]">
                  <tr>
                    <th className="py-3 px-4">Institution &amp; Topic</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Audience</th>
                    <th className="py-3 px-4">Format</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B]">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-[#141D2E]">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#F8FAFC]">{s.institutionName}</p>
                        <p className="text-xs text-[#94A3B8] mt-0.5">{s.topic}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#CBD5E1] whitespace-nowrap">
                        {s.preferredDate}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {s.targetGrades} · {s.expectedStudents} students
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#94A3B8] whitespace-nowrap">
                        {FORMAT_LABELS[s.format]}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                        <span className={STATUS_TEXT_CLASS[s.status]}>
                          {STATUS_LABELS[s.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {s.status === 'approved' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRespond(s.id, 'scheduled')}
                              className="px-3 py-1.5 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-sm hover:bg-slate-200 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRespond(s.id, 'declined')}
                              className="px-3 py-1.5 text-xs font-medium text-[#CBD5E1] border border-[#2C3A52] rounded-sm hover:text-red-300 cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>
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
    </div>
  );
}
