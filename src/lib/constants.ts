import type { IndustryCategory, InstitutionType, SiteContent } from '../types';

export const ADMIN_EMAIL = 'guidepathservice@gmail.com';

export const IMAGES = {
  hero: '/src/assets/images/hero_guide_path_1797932953473.jpg',
  mentorship: '/src/assets/images/about_mentorship_1797932952578.jpg',
  classroom: '/src/assets/images/school_classroom_session_1797932953756.jpg',
  speaker1: '/src/assets/images/speaker_portrait_1_1797932954500.jpg',
  speaker2: '/src/assets/images/speaker_portrait_2_1797932953576.jpg',
  speaker3: '/src/assets/images/speaker_portrait_3_1797932954566.jpg',
} as const;

export const INDUSTRIES: IndustryCategory[] = [
  'Technology & Startups',
  'Entrepreneurship & Business',
  'Science & Healthcare',
  'Design & Architecture',
  'Finance & Economics',
  'Media & Communications',
  'Leadership & Motivation',
];

export const INSTITUTION_TYPES: InstitutionType[] = [
  'High School',
  'Junior College',
  'Vocational Institute',
  'University Prep',
  'Educational Trust',
];

export const SESSION_FORMAT_OPTIONS = [
  'Keynote Assembly',
  'Classroom Workshop',
  'Career Q&A Panel',
  'Mentorship Roundtable',
  'Virtual Talk',
  'Project Review',
];

export const GRADE_LEVEL_OPTIONS = [
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Junior College',
  'Undergraduate',
];

export const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending Review',
  approved: 'Approved',
  rejected: 'Declined',
  pending_admin: 'Awaiting Guide Path Review',
  scheduled: 'Confirmed & Scheduled',
  completed: 'Completed',
  declined: 'Declined',
  new: 'New Inquiry',
  reviewed: 'In Review',
  resolved: 'Resolved',
};

export const STATUS_TEXT_CLASS: Record<string, string> = {
  pending: 'text-amber-300',
  approved: 'text-emerald-300',
  rejected: 'text-red-300',
  pending_admin: 'text-amber-300',
  scheduled: 'text-emerald-300',
  completed: 'text-slate-300',
  declined: 'text-red-300',
  new: 'text-amber-300',
  reviewed: 'text-sky-300',
  resolved: 'text-emerald-300',
};

export const FORMAT_LABELS: Record<string, string> = {
  in_person: 'In-Person Campus Session',
  virtual: 'Live Virtual Session',
  hybrid: 'Hybrid Format',
};

export const EDITORIAL_TRACKS = [
  {
    number: '01',
    discipline: 'Technology & Entrepreneurship',
    title: 'Building Ventures From First Principles',
    summary:
      'Founders, product executives, and engineering leaders walk students through how modern teams turn early observations into sustainable companies.',
    audience: 'Grades 10–12 · 60 min keynote or Q&A',
    image: IMAGES.speaker1,
    alt: 'Female technology startup founder standing in a sunlit modern office',
  },
  {
    number: '02',
    discipline: 'Design & Industrial Strategy',
    title: 'Creative Careers in the Real Economy',
    summary:
      'Architects, industrial designers, and creative directors show how visual thinking, prototyping, and client collaboration shape everyday environments.',
    audience: 'Grades 9–12 · Interactive studio workshop',
    image: IMAGES.speaker2,
    alt: 'Male industrial designer and entrepreneur inside an architectural studio',
  },
  {
    number: '03',
    discipline: 'Science & Healthcare',
    title: 'Pathways Beyond the Textbook',
    summary:
      'Researchers, clinicians, and biotech leaders demystify university admissions, laboratory work, and long-term careers advancing human health.',
    audience: 'Grades 11–12 · Seminar & career panel',
    image: IMAGES.speaker3,
    alt: 'Female biomedical scientist and speaker in a minimalist university atrium',
  },
];

export const SAMPLE_DIRECTORY_PROVIDERS = [
  {
    id: 'sample-maya-kulkarni',
    fullName: 'Maya Kulkarni',
    headline: 'Founder & CEO, Northstar Logistics Software',
    industry: 'Technology & Startups' as IndustryCategory,
    bio: 'Built an enterprise supply-chain platform serving 140+ regional distributors after starting her career as a software engineer. Speaks with high-school students about problem discovery, computer science pathways, and practical resilience.',
    experienceYears: 14,
    location: 'Bengaluru & Hybrid',
    sessionFormats: ['Keynote Assembly', 'Career Q&A Panel', 'Virtual Talk'],
    gradeLevels: ['Grade 10', 'Grade 11', 'Grade 12'],
    photoUrl: IMAGES.speaker1,
    featured: true,
  },
  {
    id: 'sample-daniel-harper',
    fullName: 'Daniel Harper',
    headline: 'Principal Industrial Designer & Co-Founder, Formline Studio',
    industry: 'Design & Architecture' as IndustryCategory,
    bio: 'Leads a multidisciplinary product design practice creating medical instruments and sustainable transit interiors. Guides students through design portfolios, creative engineering degrees, and launching independent studios.',
    experienceYears: 17,
    location: 'Mumbai & Virtual',
    sessionFormats: ['Classroom Workshop', 'Mentorship Roundtable', 'Virtual Talk'],
    gradeLevels: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
    photoUrl: IMAGES.speaker2,
    featured: true,
  },
  {
    id: 'sample-dr-amira-nassar',
    fullName: 'Dr. Amira Nassar',
    headline: 'Director of Clinical Research & Keynote Speaker',
    industry: 'Science & Healthcare' as IndustryCategory,
    bio: 'Biomedical scientist directing translational diagnostic trials across four university hospitals. Shares candid guidance on preparing for medicine, research ethics, and building confidence in demanding academic tracks.',
    experienceYears: 19,
    location: 'New Delhi & Hybrid',
    sessionFormats: ['Keynote Assembly', 'Classroom Workshop', 'Career Q&A Panel'],
    gradeLevels: ['Grade 11', 'Grade 12', 'Junior College'],
    photoUrl: IMAGES.speaker3,
    featured: true,
  },
];

export function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 16);
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${cleanPrefix}-${Date.now().toString(36)}-${randomPart}`;
}

export function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 200 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

export const PRESET_SITE_IMAGES = [
  { label: 'Auditorium Session', url: IMAGES.hero },
  { label: 'Library Mentorship', url: IMAGES.mentorship },
  { label: 'Classroom Workshop', url: IMAGES.classroom },
  { label: 'Speaker Portrait 1', url: IMAGES.speaker1 },
  { label: 'Speaker Portrait 2', url: IMAGES.speaker2 },
  { label: 'Speaker Portrait 3', url: IMAGES.speaker3 },
] as const;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroKicker: 'Career guidance · High schools & industry leaders',
  heroHeadline: 'Real-world voices for the next generation.',
  heroDescription:
    'Guide Path connects high schools and educational institutions with experienced professionals, entrepreneurs, and motivational speakers for honest conversations about future careers.',
  heroPrimaryCta: 'Explore Speakers',
  heroSecondaryCta: 'Register Your School',
  heroImageUrl: IMAGES.hero,
  missionKicker: 'Our mission',
  missionHeadline: 'Bridging classroom learning and real-world ambition.',
  missionDescription:
    'Students often choose degrees and career directions with limited visibility into what modern professions actually look like. Guide Path creates a structured, trusted bridge so schools can invite accomplished practitioners directly into the academic calendar.',
  missionImageUrl: IMAGES.mentorship,
  programsKicker: 'Speaker programs',
  programsHeadline: 'Perspectives across industries that shape the future.',
  programsDescription:
    'Sessions focus on clarity, honesty, and practical career preparation rather than rehearsed motivation.',
  track1Discipline: 'Technology & Entrepreneurship',
  track1Title: 'Building Ventures From First Principles',
  track1Summary:
    'Founders, product executives, and engineering leaders walk students through how modern teams turn early observations into sustainable companies.',
  track1Audience: 'Classes 10–12 · 60 min keynote or Q&A',
  track1ImageUrl: IMAGES.speaker1,
  track2Discipline: 'Design & Industrial Strategy',
  track2Title: 'Creative Careers in the Real Economy',
  track2Summary:
    'Architects, industrial designers, and creative directors show how visual thinking, prototyping, and client collaboration shape everyday environments.',
  track2Audience: 'Classes 9–12 · Interactive studio workshop',
  track2ImageUrl: IMAGES.speaker2,
  track3Discipline: 'Science & Healthcare',
  track3Title: 'Pathways Beyond the Textbook',
  track3Summary:
    'Researchers, clinicians, and biotech leaders demystify university admissions, laboratory work, and long-term careers advancing human health.',
  track3Audience: 'Classes 11–12 · Seminar & career panel',
  track3ImageUrl: IMAGES.speaker3,
  schoolsKicker: 'For educational institutions',
  schoolsHeadline: 'Bring credible industry voices into your calendar.',
  schoolsDescription:
    'Whether planning an annual career day, a senior-grade assembly, or a focused entrepreneurship seminar, schools manage every request through one clear portal.',
  schoolsImageUrl: IMAGES.classroom,
  providersKicker: 'For class providers',
  providersHeadline: 'Share the lessons you wish you had heard in school.',
  providersDescription:
    'Executives, founders, creators, scientists, and educators can apply to lead high-impact sessions matched to their schedule and preferred format.',
  contactKicker: 'Contact',
  contactHeadline: 'Start a conversation with Guide Path.',
  contactDescription:
    'Questions about organizing a school-wide career series, joining as a speaker, or establishing an institutional partnership? Write to our management team and we will respond promptly.',
};

