import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { ClassProvider, SessionFormat } from '../types';
import { createSessionRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface SessionRequestModalProps {
  provider: ClassProvider;
  defaultSchoolName?: string;
  onClose: () => void;
  onSuccess: () => void;
  onRequestSignIn: () => void;
}

export function SessionRequestModal({
  provider,
  defaultSchoolName = '',
  onClose,
  onSuccess,
  onRequestSignIn,
}: SessionRequestModalProps) {
  const { user, account } = useAuth();
  const [institutionName, setInstitutionName] = useState(
    defaultSchoolName || account?.organizationName || ''
  );
  const [topic, setTopic] = useState('');
  const [targetGrades, setTargetGrades] = useState(provider.gradeLevels.join(', ').slice(0, 60));
  const [expectedStudents, setExpectedStudents] = useState(120);
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 21);
    return d.toISOString().slice(0, 10);
  });
  const [format, setFormat] = useState<SessionFormat>('in_person');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');

    if (institutionName.trim().length < 2) {
      setError('Please enter your school or institution name.');
      return;
    }
    if (topic.trim().length < 4) {
      setError('Please provide a brief session topic (at least 4 characters).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      setError('Please choose a valid preferred date.');
      return;
    }

    setSubmitting(true);
    try {
      await createSessionRequest({
        institutionOwnerId: user.uid,
        institutionName,
        provider,
        topic,
        targetGrades: targetGrades || 'Grades 10–12',
        expectedStudents,
        preferredDate,
        format,
        notes,
      });
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error && err.message.toLowerCase().includes('permission')
          ? 'Please verify your email address and try submitting again.'
          : 'Could not submit the session request. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div className="bg-[#0F1623] border border-[#232E42] rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#232E42]">
          <div>
            <p className="text-xs font-medium text-[#94A3B8] mb-1">Session request</p>
            <h3
              id="session-modal-title"
              className="font-display text-2xl font-medium text-[#F8FAFC] leading-tight"
            >
              {provider.fullName}
            </h3>
            <p className="text-sm text-[#CBD5E1] mt-1">{provider.headline}</p>
          </div>
          <button
            type="button"
            aria-label="Close request modal"
            onClick={onClose}
            className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#161F30] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!user ? (
          <div className="py-8">
            <p className="text-sm text-[#CBD5E1] leading-relaxed mb-6">
              Sign in with your Google account to submit a session request to{' '}
              <span className="font-medium text-[#F8FAFC]">{provider.fullName}</span>. Our team
              reviews every request and coordinates scheduling directly with your school.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onRequestSignIn}
                className="px-5 py-2 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Sign In to Continue
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-5 space-y-4">
            {error && (
              <div className="p-3 bg-red-950/60 border border-red-900 rounded-md text-sm text-red-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                School or Institution Name
              </label>
              <input
                type="text"
                required
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                placeholder="National Public School, Bengaluru"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Proposed Session Topic
              </label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Career pathways in product engineering and entrepreneurship"
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Target Grades
                </label>
                <input
                  type="text"
                  required
                  value={targetGrades}
                  onChange={(e) => setTargetGrades(e.target.value)}
                  placeholder="Classes 11–12"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Expected Students
                </label>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  required
                  value={expectedStudents}
                  onChange={(e) => setExpectedStudents(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Preferred Date
                </label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] tabular-nums focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Delivery Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as SessionFormat)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                >
                  <option value="in_person">In-Person Campus Session</option>
                  <option value="virtual">Live Virtual Session</option>
                  <option value="hybrid">Hybrid Format</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Additional Context (optional)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share auditorium availability, student interests, or specific questions students would like addressed."
                className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Session Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
