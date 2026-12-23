import { useEffect, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  adminListAllData,
  adminPopulateSampleDirectory,
  adminUpdateInquiryStatus,
  adminUpdateInstitutionStatus,
  adminUpdateProviderStatus,
  adminUpdateSession,
  deleteProviderProfile,
} from '../lib/api';
import { FORMAT_LABELS, STATUS_LABELS, STATUS_TEXT_CLASS } from '../lib/constants';
import type {
  ClassProvider,
  ContactInquiry,
  InquiryStatus,
  Institution,
  SessionRequest,
  SessionStatus,
} from '../types';
import { SiteContentEditor } from './SiteContentEditor';

export function AdminWorkspace() {
  const { user } = useAuth();
  const [providers, setProviders] = useState<ClassProvider[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [sessions, setSessions] = useState<SessionRequest[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'sessions' | 'providers' | 'institutions' | 'inquiries' | 'content'
  >('sessions');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminListAllData();
      setProviders(data.providers);
      setInstitutions(data.institutions);
      setSessions(data.sessions);
      setInquiries(data.inquiries);
    } catch {
      setError('Unable to load management records. Confirm your account has administrator access.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleProviderDecision = async (
    p: ClassProvider,
    approvalStatus: ClassProvider['approvalStatus'],
    featured = p.featured
  ) => {
    setBusyId(p.id);
    setNotice('');
    setError('');
    try {
      await adminUpdateProviderStatus(p.id, approvalStatus, featured);
      setNotice(`Updated ${p.fullName}.`);
      await loadAll();
    } catch {
      setError('Failed to update speaker status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProvider = async (p: ClassProvider) => {
    setBusyId(p.id);
    setNotice('');
    setError('');
    try {
      await deleteProviderProfile(p.id);
      setNotice(`Removed ${p.fullName} from the directory.`);
      await loadAll();
    } catch {
      setError('Failed to remove speaker profile.');
    } finally {
      setBusyId(null);
    }
  };

  const handleInstitutionDecision = async (
    inst: Institution,
    approvalStatus: Institution['approvalStatus']
  ) => {
    setBusyId(inst.id);
    setNotice('');
    setError('');
    try {
      await adminUpdateInstitutionStatus(inst.id, approvalStatus);
      setNotice(`Updated ${inst.schoolName}.`);
      await loadAll();
    } catch {
      setError('Failed to update institution status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSessionDecision = async (s: SessionRequest, status: SessionStatus) => {
    setBusyId(s.id);
    setNotice('');
    setError('');
    try {
      const note = noteDrafts[s.id] ?? s.adminNote;
      await adminUpdateSession(s.id, status, note);
      setNotice(`Session "${s.topic}" marked ${STATUS_LABELS[status]}.`);
      await loadAll();
    } catch {
      setError('Failed to update session status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleInquiryDecision = async (inq: ContactInquiry, status: InquiryStatus) => {
    setBusyId(inq.id);
    setNotice('');
    setError('');
    try {
      await adminUpdateInquiryStatus(inq.id, status);
      setNotice(`Inquiry from ${inq.fullName} updated.`);
      await loadAll();
    } catch {
      setError('Failed to update inquiry status.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePopulateDirectory = async () => {
    if (!user) return;
    setSeeding(true);
    setNotice('');
    setError('');
    try {
      const count = await adminPopulateSampleDirectory(user.uid);
      setNotice(`Added ${count} featured Class Providers to the live public directory.`);
      await loadAll();
    } catch {
      setError('Unable to populate sample directory entries.');
    } finally {
      setSeeding(false);
    }
  };

  const pendingSessionsCount = sessions.filter((s) => s.status === 'pending_admin').length;
  const approvedProvidersCount = providers.filter((p) => p.approvalStatus === 'approved').length;
  const pendingProvidersCount = providers.filter((p) => p.approvalStatus === 'pending').length;
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#232E42]">
        <div>
          <p className="text-xs font-medium text-[#94A3B8] mb-1">Guide Path administration</p>
          <h1 className="font-display text-3xl font-medium text-[#F8FAFC]">Platform Management</h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {providers.length === 0 && !loading && (
            <button
              type="button"
              disabled={seeding}
              onClick={handlePopulateDirectory}
              className="px-4 py-2 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {seeding ? 'Populating...' : 'Populate Sample Directory'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#CBD5E1] bg-[#0F1623] border border-[#2C3A52] rounded-md hover:border-[#64748B] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Real-time numeric summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-6 border-b border-[#232E42]">
        <div>
          <p className="text-xs text-[#94A3B8]">Sessions awaiting review</p>
          <p className="font-mono text-2xl font-medium text-[#F8FAFC] tabular-nums mt-1">
            {pendingSessionsCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">Approved class providers</p>
          <p className="font-mono text-2xl font-medium text-[#F8FAFC] tabular-nums mt-1">
            {approvedProvidersCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">Pending speaker applications</p>
          <p className="font-mono text-2xl font-medium text-[#F8FAFC] tabular-nums mt-1">
            {pendingProvidersCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">New contact inquiries</p>
          <p className="font-mono text-2xl font-medium text-[#F8FAFC] tabular-nums mt-1">
            {newInquiriesCount}
          </p>
        </div>
      </div>

      {/* Segmented tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-1 p-1 bg-[#161F30] border border-[#232E42] rounded-md w-fit">
        {(
          [
            ['sessions', `Sessions (${sessions.length})`],
            ['providers', `Providers (${providers.length})`],
            ['institutions', `Institutions (${institutions.length})`],
            ['inquiries', `Inquiries (${inquiries.length})`],
            ['content', 'Site Content'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === key
                ? 'bg-[#F8FAFC] text-[#090E17]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mt-5 p-3.5 bg-emerald-950/60 border border-emerald-800 rounded-md flex items-center gap-2.5 text-sm text-emerald-200">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="mt-5 p-3.5 bg-red-950/60 border border-red-900 rounded-md text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 h-64 bg-[#0F1623] border border-[#232E42] rounded-lg animate-pulse" />
      ) : (
        <div className="mt-6 bg-[#0F1623] border border-[#232E42] rounded-lg overflow-hidden">
          {activeTab === 'sessions' &&
            (sessions.length === 0 ? (
              <p className="p-10 text-sm text-[#94A3B8] text-center">No session requests yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#161F30] border-b border-[#232E42] text-xs font-medium text-[#94A3B8]">
                    <tr>
                      <th className="py-3 px-4">Institution &amp; Speaker</th>
                      <th className="py-3 px-4">Date &amp; Format</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Coordinator Note</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E293B]">
                    {sessions.map((s) => (
                      <tr key={s.id} className="align-top hover:bg-[#141D2E]">
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#F8FAFC]">{s.institutionName}</p>
                          <p className="text-xs text-[#CBD5E1]">
                            {s.providerName} · {s.topic}
                          </p>
                          <p className="text-xs text-[#94A3B8] tabular-nums mt-0.5">
                            {s.targetGrades} · {s.expectedStudents} students
                          </p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-mono text-xs tabular-nums text-[#F8FAFC]">
                            {s.preferredDate}
                          </p>
                          <p className="text-xs text-[#94A3B8]">{FORMAT_LABELS[s.format]}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                          <span className={STATUS_TEXT_CLASS[s.status]}>
                            {STATUS_LABELS[s.status]}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <input
                            type="text"
                            value={noteDrafts[s.id] ?? s.adminNote}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))
                            }
                            placeholder="Optional note..."
                            className="w-48 px-2.5 py-1.5 text-xs border border-[#2C3A52] rounded-sm bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B]"
                          />
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {s.status === 'pending_admin' && (
                              <button
                                type="button"
                                disabled={busyId === s.id}
                                onClick={() => handleSessionDecision(s, 'approved')}
                                className="px-2.5 py-1 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-sm hover:bg-slate-200 cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {s.status === 'scheduled' && (
                              <button
                                type="button"
                                disabled={busyId === s.id}
                                onClick={() => handleSessionDecision(s, 'completed')}
                                className="px-2.5 py-1 text-xs font-medium text-white bg-emerald-700 rounded-sm hover:bg-emerald-600 cursor-pointer"
                              >
                                Complete
                              </button>
                            )}
                            {s.status !== 'declined' && s.status !== 'completed' && (
                              <button
                                type="button"
                                disabled={busyId === s.id}
                                onClick={() => handleSessionDecision(s, 'declined')}
                                className="px-2.5 py-1 text-xs font-medium text-[#CBD5E1] border border-[#2C3A52] rounded-sm hover:text-red-300 cursor-pointer"
                              >
                                Decline
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {activeTab === 'providers' &&
            (providers.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-[#94A3B8] mb-4">No class providers registered yet.</p>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handlePopulateDirectory}
                  className="px-4 py-2 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 cursor-pointer"
                >
                  {seeding ? 'Populating...' : 'Populate Sample Directory'}
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#161F30] border-b border-[#232E42] text-xs font-medium text-[#94A3B8]">
                    <tr>
                      <th className="py-3 px-4">Speaker</th>
                      <th className="py-3 px-4">Industry</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E293B]">
                    {providers.map((p) => (
                      <tr key={p.id} className="hover:bg-[#141D2E]">
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#F8FAFC]">{p.fullName}</p>
                          <p className="text-xs text-[#94A3B8]">{p.headline}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#CBD5E1] whitespace-nowrap">
                          {p.industry}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#94A3B8] whitespace-nowrap">
                          {p.location}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                          <span className={STATUS_TEXT_CLASS[p.approvalStatus]}>
                            {STATUS_LABELS[p.approvalStatus]}
                          </span>
                          {p.featured && (
                            <span className="text-[#94A3B8] font-normal"> · Featured</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {p.approvalStatus !== 'approved' && (
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => handleProviderDecision(p, 'approved', p.featured)}
                                className="px-2.5 py-1 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-sm hover:bg-slate-200 cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {p.approvalStatus === 'approved' && (
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => handleProviderDecision(p, 'approved', !p.featured)}
                                className="px-2.5 py-1 text-xs font-medium text-[#CBD5E1] border border-[#2C3A52] rounded-sm hover:border-[#64748B] cursor-pointer"
                              >
                                {p.featured ? 'Unfeature' : 'Feature'}
                              </button>
                            )}
                            {p.approvalStatus !== 'rejected' && (
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => handleProviderDecision(p, 'rejected', false)}
                                className="text-xs font-medium text-[#94A3B8] hover:text-red-300 cursor-pointer"
                              >
                                Decline
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => handleDeleteProvider(p)}
                              className="text-xs font-medium text-red-300 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {activeTab === 'institutions' &&
            (institutions.length === 0 ? (
              <p className="p-10 text-sm text-[#94A3B8] text-center">
                No educational institutions registered yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#161F30] border-b border-[#232E42] text-xs font-medium text-[#94A3B8]">
                    <tr>
                      <th className="py-3 px-4">Institution</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Coordinator</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E293B]">
                    {institutions.map((inst) => (
                      <tr key={inst.id} className="hover:bg-[#141D2E]">
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#F8FAFC]">{inst.schoolName}</p>
                          <p className="text-xs text-[#94A3B8] tabular-nums">
                            {inst.institutionType} · {inst.studentCount} students
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#CBD5E1]">
                          {inst.city}, {inst.country}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#94A3B8]">
                          <p className="text-[#F8FAFC]">{inst.contactName}</p>
                          <p>{inst.contactEmail}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                          <span className={STATUS_TEXT_CLASS[inst.approvalStatus]}>
                            {STATUS_LABELS[inst.approvalStatus]}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {inst.approvalStatus !== 'approved' && (
                              <button
                                type="button"
                                disabled={busyId === inst.id}
                                onClick={() => handleInstitutionDecision(inst, 'approved')}
                                className="px-2.5 py-1 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-sm hover:bg-slate-200 cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {inst.approvalStatus !== 'rejected' && (
                              <button
                                type="button"
                                disabled={busyId === inst.id}
                                onClick={() => handleInstitutionDecision(inst, 'rejected')}
                                className="text-xs font-medium text-red-300 hover:underline cursor-pointer"
                              >
                                Decline
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {activeTab === 'inquiries' &&
            (inquiries.length === 0 ? (
              <p className="p-10 text-sm text-[#94A3B8] text-center">No inquiries received yet.</p>
            ) : (
              <div className="divide-y divide-[#1E293B]">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="max-w-2xl">
                      <p className="text-xs text-[#94A3B8] mb-1">
                        {inq.inquiryType.charAt(0).toUpperCase() + inq.inquiryType.slice(1)} inquiry
                        <span aria-hidden="true"> · </span>
                        <span className={`font-medium ${STATUS_TEXT_CLASS[inq.status]}`}>
                          {STATUS_LABELS[inq.status]}
                        </span>
                      </p>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">
                        {inq.fullName}
                        {inq.organization ? ` · ${inq.organization}` : ''}
                      </h3>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{inq.email}</p>
                      <p className="text-sm text-[#CBD5E1] leading-relaxed mt-2.5">{inq.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {inq.status === 'new' && (
                        <button
                          type="button"
                          disabled={busyId === inq.id}
                          onClick={() => handleInquiryDecision(inq, 'reviewed')}
                          className="px-3 py-1.5 text-xs font-medium text-[#CBD5E1] border border-[#2C3A52] rounded-sm hover:border-[#64748B] cursor-pointer"
                        >
                          Mark In Review
                        </button>
                      )}
                      {inq.status !== 'resolved' && (
                        <button
                          type="button"
                          disabled={busyId === inq.id}
                          onClick={() => handleInquiryDecision(inq, 'resolved')}
                          className="px-3 py-1.5 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-sm hover:bg-slate-200 cursor-pointer"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {activeTab === 'content' && <SiteContentEditor />}
        </div>
      )}
    </div>
  );
}
