import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import {
  getPublicSiteContent,
  listApprovedProviders,
  resolveSiteContentImages,
  submitContactInquiry,
} from '../lib/api';
import { DEFAULT_SITE_CONTENT, INDUSTRIES, isValidEmail } from '../lib/constants';
import type { ClassProvider, InquiryType, SiteContent } from '../types';
import { SafeImage } from './SafeImage';
import { ScrollProgressBar, ScrollReveal } from './ScrollReveal';
import { SessionRequestModal } from './SessionRequestModal';

interface HomePageProps {
  onOpenPortal: (preferredRole?: 'provider' | 'institution') => void;
  onRequestSignIn: () => void;
}

export function HomePage({ onOpenPortal, onRequestSignIn }: HomePageProps) {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [providers, setProviders] = useState<ClassProvider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [providersError, setProvidersError] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('All');
  const [selectedProvider, setSelectedProvider] = useState<ClassProvider | null>(null);
  const [requestConfirmed, setRequestConfirmed] = useState(false);

  // Contact form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [inquiryType, setInquiryType] = useState<InquiryType>('school');
  const [message, setMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingProviders(true);
      setProvidersError('');
      try {
        const [list, siteDoc] = await Promise.all([
          listApprovedProviders(),
          getPublicSiteContent().catch(() => DEFAULT_SITE_CONTENT),
        ]);
        const resolved = await resolveSiteContentImages(siteDoc);
        if (active) {
          setProviders(list);
          setContent({
            ...siteDoc,
            heroImageUrl: resolved.hero ?? siteDoc.heroImageUrl,
            missionImageUrl: resolved.mission ?? siteDoc.missionImageUrl,
            track1ImageUrl: resolved.track1 ?? siteDoc.track1ImageUrl,
            track2ImageUrl: resolved.track2 ?? siteDoc.track2ImageUrl,
            track3ImageUrl: resolved.track3 ?? siteDoc.track3ImageUrl,
            schoolsImageUrl: resolved.schools ?? siteDoc.schoolsImageUrl,
          });
        }
      } catch {
        if (active) {
          setProvidersError('Unable to load the speaker directory right now.');
        }
      } finally {
        if (active) setLoadingProviders(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const editorialTracks = [
    {
      number: '01',
      discipline: content.track1Discipline,
      title: content.track1Title,
      summary: content.track1Summary,
      audience: content.track1Audience,
      image: content.track1ImageUrl,
      alt: content.track1Title,
    },
    {
      number: '02',
      discipline: content.track2Discipline,
      title: content.track2Title,
      summary: content.track2Summary,
      audience: content.track2Audience,
      image: content.track2ImageUrl,
      alt: content.track2Title,
    },
    {
      number: '03',
      discipline: content.track3Discipline,
      title: content.track3Title,
      summary: content.track3Summary,
      audience: content.track3Audience,
      image: content.track3ImageUrl,
      alt: content.track3Title,
    },
  ];

  const filteredProviders =
    selectedIndustry === 'All'
      ? providers
      : providers.filter((p) => p.industry === selectedIndustry);

  const availableIndustries = [
    'All',
    ...INDUSTRIES.filter((ind) => providers.some((p) => p.industry === ind)),
  ];

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactError('');
    setContactSuccess(false);

    if (fullName.trim().length < 2) {
      setContactError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setContactError('Please write a brief message (at least 10 characters).');
      return;
    }

    setContactSubmitting(true);
    try {
      await submitContactInquiry({
        fullName,
        email,
        organization,
        inquiryType,
        message,
      });
      setContactSuccess(true);
      setFullName('');
      setEmail('');
      setOrganization('');
      setMessage('');
    } catch {
      setContactError('Unable to submit your message right now. Please try again.');
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <main id="top">
      <ScrollProgressBar />
      {/* ------------------------------------------------------------- */}
      {/* Hero Section: Asymmetric Split                                */}
      {/* ------------------------------------------------------------- */}
      <section className="bg-[#0B121E] border-b border-[#232E42]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#94A3B8] mb-4 gp-reveal">
                {content.heroKicker}
              </p>
              <h1 className="font-display text-[clamp(2.35rem,4.1vw,3.65rem)] font-medium leading-[1.08] tracking-[-0.015em] text-[#F8FAFC] gp-reveal-delay-1">
                {content.heroHeadline}
              </h1>
              <p className="mt-6 text-[16px] leading-[1.68] text-[#CBD5E1] max-w-[46ch] gp-reveal-delay-2">
                {content.heroDescription}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-5 gp-reveal-delay-3">
                <a
                  href="#speakers"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  {content.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onOpenPortal('institution')}
                  className="gp-link-underline text-sm font-medium text-[#E2E8F0] hover:text-white py-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {content.heroSecondaryCta}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 flex gp-reveal-media">
              <div className="w-full rounded-lg overflow-hidden bg-[#0F1623] border border-[#232E42] aspect-[16/10] lg:aspect-auto lg:h-[460px] flex items-center justify-center">
                <SafeImage
                  src={content.heroImageUrl}
                  alt="Industry leader delivering an inspiring career session inside a sunlit high-school auditorium"
                  className="w-full h-full object-contain object-center"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column institutional overview strip */}
        <div className="border-t border-[#232E42] bg-[#090E17]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <ScrollReveal delay={0}>
              <p className="font-mono text-xs text-[#60A5FA] tabular-nums mb-1.5">01</p>
              <h2 className="font-sans text-sm font-semibold text-[#F8FAFC]">Career Exposure</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed mt-1">
                First-hand perspective across technology, medicine, design, finance, and business.
              </p>
            </ScrollReveal>
            <ScrollReveal delay={80}>
              <p className="font-mono text-xs text-[#60A5FA] tabular-nums mb-1.5">02</p>
              <h2 className="font-sans text-sm font-semibold text-[#F8FAFC]">Vetted Speakers</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed mt-1">
                Every class provider profile is reviewed by the Guide Path team before listing.
              </p>
            </ScrollReveal>
            <ScrollReveal delay={160}>
              <p className="font-mono text-xs text-[#60A5FA] tabular-nums mb-1.5">03</p>
              <h2 className="font-sans text-sm font-semibold text-[#F8FAFC]">Flexible Formats</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed mt-1">
                Auditorium keynotes, classroom workshops, Q&amp;A panels, and live virtual sessions.
              </p>
            </ScrollReveal>
            <ScrollReveal delay={240}>
              <p className="font-mono text-xs text-[#60A5FA] tabular-nums mb-1.5">04</p>
              <h2 className="font-sans text-sm font-semibold text-[#F8FAFC]">Guided Coordination</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed mt-1">
                Structured requests from topic selection to confirmed classroom schedule.
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Mission & Purpose Section                                     */}
      {/* ------------------------------------------------------------- */}
      <section id="mission" className="py-20 lg:py-28 overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <ScrollReveal variant="zoom" className="lg:col-span-6">
              <div className="rounded-lg overflow-hidden bg-[#0F1623] border border-[#232E42] aspect-[4/3] flex items-center justify-center">
                <SafeImage
                  src={content.missionImageUrl}
                  alt="Entrepreneur speaking with a small circle of high-school students around a library seminar table"
                  className="w-full h-full object-contain object-center"
                />
              </div>
            </ScrollReveal>

            <div className="lg:col-span-6">
              <ScrollReveal delay={40}>
                <p className="text-xs font-medium text-[#94A3B8] mb-3">{content.missionKicker}</p>
              </ScrollReveal>
              <ScrollReveal variant="text-clip" delay={90}>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-[#F8FAFC] leading-[1.15]">
                  {content.missionHeadline}
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={160}>
                <p className="mt-5 text-[15.5px] leading-[1.7] text-[#CBD5E1]">
                  {content.missionDescription}
                </p>
              </ScrollReveal>

              <div className="mt-8 pt-8 border-t border-[#232E42] grid grid-cols-1 sm:grid-cols-3 gap-6">
                <ScrollReveal delay={200}>
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">Institutions</h3>
                  <p className="text-sm text-[#94A3B8] mt-1 leading-relaxed">
                    Arrange credible career sessions aligned with student grade levels.
                  </p>
                </ScrollReveal>
                <ScrollReveal delay={280}>
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">Class Providers</h3>
                  <p className="text-sm text-[#94A3B8] mt-1 leading-relaxed">
                    Share lessons learned, industry realities, and practical advice.
                  </p>
                </ScrollReveal>
                <ScrollReveal delay={360}>
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">Students</h3>
                  <p className="text-sm text-[#94A3B8] mt-1 leading-relaxed">
                    Ask candid questions and explore possibilities before graduation.
                  </p>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Session Tracks & Live Speaker Directory                       */}
      {/* ------------------------------------------------------------- */}
      <section id="speakers" className="bg-[#0F1623] border-y border-[#232E42] py-20 lg:py-28">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-14">
            <ScrollReveal>
              <p className="text-xs font-medium text-[#94A3B8] mb-3">{content.programsKicker}</p>
            </ScrollReveal>
            <ScrollReveal variant="text-clip" delay={80}>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-[#F8FAFC] leading-[1.15]">
                {content.programsHeadline}
              </h2>
            </ScrollReveal>
            <ScrollReveal delay={150}>
              <p className="mt-4 text-[15.5px] leading-[1.65] text-[#CBD5E1]">
                {content.programsDescription}
              </p>
            </ScrollReveal>
          </div>

          {/* 3 Editorial Tracks showcasing our portrait photography */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            {editorialTracks.map((track, idx) => (
              <ScrollReveal
                key={track.number}
                variant="fade-up"
                delay={idx * 110}
                className="flex flex-col h-full"
              >
                <article className="flex flex-col flex-1">
                  <div className="aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#090E17] border border-[#232E42] mb-5 flex items-center justify-center">
                    <SafeImage
                      src={track.image}
                      alt={track.alt}
                      className="w-full h-full object-contain object-center"
                    />
                  </div>
                  <p className="text-xs text-[#94A3B8] mb-2">
                    <span className="font-mono tabular-nums text-[#60A5FA]">{track.number}.</span>{' '}
                    {track.discipline}
                  </p>
                  <h3 className="font-display text-xl font-medium text-[#F8FAFC] leading-snug">
                    {track.title}
                  </h3>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed mt-2.5 flex-1">
                    {track.summary}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-4 pt-4 border-t border-[#1E293B]">
                    {track.audience}
                  </p>
                </article>
              </ScrollReveal>
            ))}
          </div>

          {/* Live Approved Class Providers Directory from Firestore */}
          <div className="mt-20 pt-16 border-t border-[#232E42]">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-medium text-[#94A3B8] mb-2">Directory</p>
                <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#F8FAFC]">
                  Available Class Providers
                </h3>
              </div>

              {providers.length > 0 && availableIndustries.length > 2 && (
                <div
                  role="tablist"
                  aria-label="Filter speakers by industry"
                  className="flex flex-wrap items-center gap-1 p-1 bg-[#161F30] border border-[#232E42] rounded-md"
                >
                  {availableIndustries.map((ind) => (
                    <button
                      key={ind}
                      role="tab"
                      aria-selected={selectedIndustry === ind}
                      type="button"
                      onClick={() => setSelectedIndustry(ind)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedIndustry === ind
                          ? 'bg-[#F8FAFC] text-[#090E17]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {ind}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {requestConfirmed && (
              <div className="mb-8 p-4 bg-emerald-950/60 border border-emerald-800 rounded-md flex items-center gap-3 text-sm text-emerald-200">
                <Check className="w-4 h-4 shrink-0" />
                <span>
                  Your session request has been submitted. The Guide Path team will review it and
                  follow up inside your Institution Portal.
                </span>
              </div>
            )}

            {loadingProviders ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-64 rounded-lg border border-[#232E42] bg-[#161F30] animate-pulse"
                  />
                ))}
              </div>
            ) : providersError ? (
              <p className="text-sm text-[#94A3B8] py-8">{providersError}</p>
            ) : filteredProviders.length === 0 ? (
              <div className="border border-[#232E42] rounded-lg bg-[#090E17] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="max-w-lg">
                  <h4 className="text-base font-semibold text-[#F8FAFC]">
                    Our speaker roster is accepting new applications
                  </h4>
                  <p className="text-sm text-[#94A3B8] leading-relaxed mt-1.5">
                    Professionals and entrepreneurs can create a speaker profile for review. Once
                    approved by our team, profiles appear here for high schools to request
                    sessions directly.
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPortal('provider')}
                    className="px-4 py-2.5 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Apply as a Speaker
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredProviders.map((provider, idx) => (
                  <ScrollReveal
                    key={provider.id}
                    variant="fade-up"
                    delay={(idx % 3) * 90}
                    className="h-full"
                  >
                    <article className="border border-[#232E42] rounded-lg bg-[#090E17] overflow-hidden flex flex-col h-full">
                      <div className="aspect-[4/3] w-full bg-[#161F30] overflow-hidden">
                        <SafeImage
                          src={provider.photoUrl}
                          alt={provider.fullName}
                          fallbackLabel={provider.fullName}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="p-6 flex flex-col flex-1">
                        <p className="text-xs text-[#94A3B8] mb-2">
                          {provider.industry}
                          <span aria-hidden="true"> · </span>
                          {provider.location}
                        </p>
                        <h4 className="font-display text-xl font-medium text-[#F8FAFC]">
                          {provider.fullName}
                        </h4>
                        <p className="text-sm font-medium text-[#CBD5E1] mt-1">{provider.headline}</p>
                        <p className="text-sm text-[#94A3B8] leading-relaxed mt-3 line-clamp-3 flex-1">
                          {provider.bio}
                        </p>
                        <p className="text-xs text-[#94A3B8] mt-4 pt-4 border-t border-[#1E293B] tabular-nums">
                          {provider.experienceYears} years experience
                          <span aria-hidden="true"> · </span>
                          {provider.gradeLevels.slice(0, 2).join(', ')}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setRequestConfirmed(false);
                            setSelectedProvider(provider);
                          }}
                          className="mt-4 w-full py-2.5 text-sm font-medium text-[#F8FAFC] bg-[#161F30] border border-[#2C3A52] rounded-md hover:bg-[#F8FAFC] hover:text-[#090E17] hover:border-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          Request Session
                        </button>
                      </div>
                    </article>
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* For Educational Institutions                                  */}
      {/* ------------------------------------------------------------- */}
      <section id="schools" className="py-20 lg:py-28 overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5">
              <ScrollReveal>
                <p className="text-xs font-medium text-[#94A3B8] mb-3">{content.schoolsKicker}</p>
              </ScrollReveal>
              <ScrollReveal variant="text-clip" delay={70}>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-[#F8FAFC] leading-[1.15]">
                  {content.schoolsHeadline}
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={140}>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-[#CBD5E1]">
                  {content.schoolsDescription}
                </p>
              </ScrollReveal>

              <ol className="mt-8 space-y-5 border-t border-[#232E42] pt-7">
                <li>
                  <ScrollReveal delay={180} className="flex gap-4">
                    <span className="font-mono text-xs text-[#60A5FA] pt-1 tabular-nums">01</span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">Register your campus</h3>
                      <p className="text-sm text-[#94A3B8] mt-0.5 leading-relaxed">
                        Add your institution details, student size, and coordinator contact once.
                      </p>
                    </div>
                  </ScrollReveal>
                </li>
                <li>
                  <ScrollReveal delay={250} className="flex gap-4">
                    <span className="font-mono text-xs text-[#60A5FA] pt-1 tabular-nums">02</span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">Submit session requests</h3>
                      <p className="text-sm text-[#94A3B8] mt-0.5 leading-relaxed">
                        Choose a speaker, propose a date, and specify target grade levels.
                      </p>
                    </div>
                  </ScrollReveal>
                </li>
                <li>
                  <ScrollReveal delay={320} className="flex gap-4">
                    <span className="font-mono text-xs text-[#60A5FA] pt-1 tabular-nums">03</span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">Confirm and host</h3>
                      <p className="text-sm text-[#94A3B8] mt-0.5 leading-relaxed">
                        Track approval updates from Guide Path administrators and speaker
                        confirmation in one place.
                      </p>
                    </div>
                  </ScrollReveal>
                </li>
              </ol>

              <ScrollReveal delay={380}>
                <button
                  type="button"
                  onClick={() => onOpenPortal('institution')}
                  className="mt-8 inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Open Institution Portal
                  <ArrowRight className="w-4 h-4" />
                </button>
              </ScrollReveal>
            </div>

            <ScrollReveal variant="zoom" delay={120} className="lg:col-span-7">
              <div className="rounded-lg overflow-hidden bg-[#0F1623] border border-[#232E42] aspect-[16/10] flex items-center justify-center">
                <SafeImage
                  src={content.schoolsImageUrl}
                  alt="High-school students raising hands during an interactive career guidance workshop"
                  className="w-full h-full object-contain object-center"
                />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* For Class Providers                                           */}
      {/* ------------------------------------------------------------- */}
      <section id="providers" className="bg-[#111C30] border-y border-[#23324D] py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <ScrollReveal>
                <p className="text-xs font-medium text-[#93C5FD] mb-3">{content.providersKicker}</p>
              </ScrollReveal>
              <ScrollReveal variant="text-clip" delay={70}>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-white leading-[1.15]">
                  {content.providersHeadline}
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={140}>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-[#CBD5E1]">
                  {content.providersDescription}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenPortal('provider')}
                  className="mt-8 inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Apply as a Class Provider
                  <ArrowRight className="w-4 h-4" />
                </button>
              </ScrollReveal>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8 pt-2">
              <ScrollReveal delay={120}>
                <div className="border-t border-white/15 pt-5">
                  <p className="font-mono text-xs text-[#93C5FD] tabular-nums mb-2">01</p>
                  <h3 className="text-sm font-semibold text-white">Build your profile</h3>
                  <p className="text-sm text-[#CBD5E1] mt-2 leading-relaxed">
                    Outline your industry experience, key topics, grade levels, and whether you host
                    in-person or online.
                  </p>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={210}>
                <div className="border-t border-white/15 pt-5">
                  <p className="font-mono text-xs text-[#93C5FD] tabular-nums mb-2">02</p>
                  <h3 className="text-sm font-semibold text-white">Team verification</h3>
                  <p className="text-sm text-[#CBD5E1] mt-2 leading-relaxed">
                    Guide Path administrators review every submission to maintain trust with partner
                    schools.
                  </p>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={300}>
                <div className="border-t border-white/15 pt-5">
                  <p className="font-mono text-xs text-[#93C5FD] tabular-nums mb-2">03</p>
                  <h3 className="text-sm font-semibold text-white">Accept invitations</h3>
                  <p className="text-sm text-[#CBD5E1] mt-2 leading-relaxed">
                    Receive pre-screened session requests and confirm or decline directly from your
                    workspace.
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Contact & Partnership Inquiry                                 */}
      {/* ------------------------------------------------------------- */}
      <section id="contact" className="py-20 lg:py-28 overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            <div className="lg:col-span-5">
              <ScrollReveal>
                <p className="text-xs font-medium text-[#94A3B8] mb-3">{content.contactKicker}</p>
              </ScrollReveal>
              <ScrollReveal variant="text-clip" delay={70}>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-[#F8FAFC] leading-[1.15]">
                  {content.contactHeadline}
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={140}>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-[#CBD5E1]">
                  {content.contactDescription}
                </p>

                <div className="mt-10 pt-8 border-t border-[#232E42] space-y-4 text-sm">
                  <div>
                    <p className="text-xs text-[#94A3B8] mb-0.5">Audience</p>
                    <p className="text-[#F8FAFC] font-medium">
                      High schools, colleges, and educational trusts
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#94A3B8] mb-0.5">Session delivery</p>
                    <p className="text-[#F8FAFC] font-medium">
                      In-person campus visits, live virtual talks, and hybrid panels
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            <ScrollReveal variant="fade-up" delay={140} className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="bg-[#0F1623] border border-[#232E42] rounded-lg p-6 sm:p-8 space-y-5"
              >
                {contactSuccess && (
                  <div className="p-4 bg-emerald-950/60 border border-emerald-800 rounded-md flex items-center gap-3 text-sm text-emerald-200">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      Thank you for reaching out. Your inquiry has been recorded for the Guide Path
                      team.
                    </span>
                  </div>
                )}

                {contactError && (
                  <div className="p-3 bg-red-950/60 border border-red-900 rounded-md text-sm text-red-200">
                    {contactError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Rohan Mehta"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="principal@school.edu.in"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-org"
                      className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                    >
                      School or Organization
                    </label>
                    <input
                      id="contact-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="St. Xavier's High School"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-type"
                      className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                    >
                      I am inquiring as
                    </label>
                    <select
                      id="contact-type"
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value as InquiryType)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                    >
                      <option value="school">Educational Institution</option>
                      <option value="speaker">Class Provider / Speaker</option>
                      <option value="partnership">Community or Corporate Partner</option>
                      <option value="general">General Question</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    minLength={10}
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your upcoming career day, preferred industries, or speaking interests."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="px-6 py-2.5 text-sm font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {contactSubmitting ? 'Sending...' : 'Send Inquiry'}
                  </button>
                </div>
              </form>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {selectedProvider && (
        <SessionRequestModal
          provider={selectedProvider}
          onClose={() => setSelectedProvider(null)}
          onSuccess={() => {
            setSelectedProvider(null);
            setRequestConfirmed(true);
          }}
          onRequestSignIn={() => {
            setSelectedProvider(null);
            onRequestSignIn();
          }}
        />
      )}
    </main>
  );
}
