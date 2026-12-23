export type UserRole = 'provider' | 'institution' | 'admin';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type SessionStatus = 'pending_admin' | 'approved' | 'scheduled' | 'completed' | 'declined';

export type SessionFormat = 'in_person' | 'virtual' | 'hybrid';

export type InquiryType = 'school' | 'speaker' | 'partnership' | 'general';

export type InquiryStatus = 'new' | 'reviewed' | 'resolved';

export type IndustryCategory =
  | 'Technology & Startups'
  | 'Entrepreneurship & Business'
  | 'Science & Healthcare'
  | 'Design & Architecture'
  | 'Finance & Economics'
  | 'Media & Communications'
  | 'Leadership & Motivation';

export type InstitutionType =
  | 'High School'
  | 'Junior College'
  | 'Vocational Institute'
  | 'University Prep'
  | 'Educational Trust';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  organizationName: string;
  phone: string;
  role: UserRole;
  status: 'pending' | 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassProvider {
  id: string;
  ownerId: string;
  fullName: string;
  headline: string;
  industry: IndustryCategory;
  bio: string;
  experienceYears: number;
  location: string;
  sessionFormats: string[];
  gradeLevels: string[];
  photoUrl: string;
  approvalStatus: ApprovalStatus;
  featured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Institution {
  id: string;
  ownerId: string;
  schoolName: string;
  institutionType: InstitutionType;
  city: string;
  country: string;
  studentCount: number;
  website: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  approvalStatus: ApprovalStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SessionRequest {
  id: string;
  institutionOwnerId: string;
  institutionName: string;
  providerId: string;
  providerOwnerId: string;
  providerName: string;
  topic: string;
  targetGrades: string;
  expectedStudents: number;
  preferredDate: string;
  format: SessionFormat;
  notes: string;
  status: SessionStatus;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactInquiry {
  id: string;
  fullName: string;
  email: string;
  organization: string;
  inquiryType: InquiryType;
  message: string;
  status: InquiryStatus;
  createdAt?: unknown;
}

export type AppView = 'home' | 'portal';

export interface SiteContent {
  heroKicker: string;
  heroHeadline: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  missionKicker: string;
  missionHeadline: string;
  missionDescription: string;
  missionImageUrl: string;
  programsKicker: string;
  programsHeadline: string;
  programsDescription: string;
  track1Discipline: string;
  track1Title: string;
  track1Summary: string;
  track1Audience: string;
  track1ImageUrl: string;
  track2Discipline: string;
  track2Title: string;
  track2Summary: string;
  track2Audience: string;
  track2ImageUrl: string;
  track3Discipline: string;
  track3Title: string;
  track3Summary: string;
  track3Audience: string;
  track3ImageUrl: string;
  schoolsKicker: string;
  schoolsHeadline: string;
  schoolsDescription: string;
  schoolsImageUrl: string;
  providersKicker: string;
  providersHeadline: string;
  providersDescription: string;
  contactKicker: string;
  contactHeadline: string;
  contactDescription: string;
}

export interface SiteMedia {
  dataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  fileName: string;
  sizeBytes: number;
  width: number;
  height: number;
  updatedAt?: unknown;
}

