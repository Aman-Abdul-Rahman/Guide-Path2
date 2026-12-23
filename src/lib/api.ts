import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import { DEFAULT_SITE_CONTENT, generateSafeId, SAMPLE_DIRECTORY_PROVIDERS } from './constants';
import {
  parseSiteMediaRef,
  type CompressedImageResult,
  type SiteMediaSlot,
} from './image-upload';
import type {
  ApprovalStatus,
  ClassProvider,
  ContactInquiry,
  IndustryCategory,
  InquiryStatus,
  InquiryType,
  Institution,
  InstitutionType,
  SessionFormat,
  SessionRequest,
  SessionStatus,
  SiteContent,
  SiteMedia,
  UserAccount,
  UserRole,
} from '../types';

// ------------------------------------------------------------------
// Public Directory Queries (Approved Providers — zero PII)
// ------------------------------------------------------------------
export async function listApprovedProviders(): Promise<ClassProvider[]> {
  const path = 'providers';
  try {
    const q = query(
      collection(db, path),
      where('approvalStatus', '==', 'approved'),
      limit(36)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ClassProvider, 'id'>) }))
      .sort((a, b) => Number(b.featured) - Number(a.featured) || a.fullName.localeCompare(b.fullName));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ------------------------------------------------------------------
// User Account Management
// ------------------------------------------------------------------
export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserAccount;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createUserAccount(input: {
  uid: string;
  email: string;
  displayName: string;
  organizationName: string;
  phone: string;
  role: Exclude<UserRole, 'admin'>;
}): Promise<UserAccount> {
  const path = `users/${input.uid}`;
  const payload = {
    uid: input.uid,
    email: input.email.trim().slice(0, 200),
    displayName: input.displayName.trim().slice(0, 120),
    organizationName: input.organizationName.trim().slice(0, 160),
    phone: input.phone.trim().slice(0, 40),
    role: input.role,
    status: 'active' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', input.uid), payload);
    return {
      uid: payload.uid,
      email: payload.email,
      displayName: payload.displayName,
      organizationName: payload.organizationName,
      phone: payload.phone,
      role: payload.role,
      status: payload.status,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function checkIsAdminDoc(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------
// Class Provider Operations
// ------------------------------------------------------------------
export async function listMyProviderProfiles(ownerId: string): Promise<ClassProvider[]> {
  const path = 'providers';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassProvider, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProviderProfile(
  input: {
    id?: string;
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
  },
  isAdminCreate = false
): Promise<string> {
  const providerId = input.id || generateSafeId('prov');
  const path = `providers/${providerId}`;
  const cleanPayload = {
    fullName: input.fullName.trim().slice(0, 120),
    headline: input.headline.trim().slice(0, 160),
    industry: input.industry,
    bio: input.bio.trim().slice(0, 1200),
    experienceYears: Math.min(70, Math.max(0, Number(input.experienceYears) || 0)),
    location: input.location.trim().slice(0, 100),
    sessionFormats: input.sessionFormats.slice(0, 6),
    gradeLevels: input.gradeLevels.slice(0, 6),
    photoUrl: input.photoUrl.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'providers', input.id), cleanPayload);
    } else {
      await setDoc(doc(db, 'providers', providerId), {
        ownerId: input.ownerId,
        ...cleanPayload,
        approvalStatus: isAdminCreate ? 'approved' : 'pending',
        featured: false,
        createdAt: serverTimestamp(),
      });
    }
    return providerId;
  } catch (err) {
    handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adminUpdateProviderStatus(
  providerId: string,
  approvalStatus: ApprovalStatus,
  featured: boolean
): Promise<void> {
  const path = `providers/${providerId}`;
  try {
    await updateDoc(doc(db, 'providers', providerId), {
      approvalStatus,
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProviderProfile(providerId: string): Promise<void> {
  const path = `providers/${providerId}`;
  try {
    await deleteDoc(doc(db, 'providers', providerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Educational Institution Operations
// ------------------------------------------------------------------
export async function listMyInstitutions(ownerId: string): Promise<Institution[]> {
  const path = 'institutions';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Institution, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveInstitutionProfile(input: {
  id?: string;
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
}): Promise<string> {
  const instId = input.id || generateSafeId('inst');
  const path = `institutions/${instId}`;
  const cleanPayload = {
    schoolName: input.schoolName.trim().slice(0, 160),
    institutionType: input.institutionType,
    city: input.city.trim().slice(0, 100),
    country: input.country.trim().slice(0, 100),
    studentCount: Math.min(50000, Math.max(1, Number(input.studentCount) || 100)),
    website: input.website.trim().slice(0, 300),
    contactName: input.contactName.trim().slice(0, 120),
    contactEmail: input.contactEmail.trim().slice(0, 200),
    contactPhone: input.contactPhone.trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'institutions', input.id), cleanPayload);
    } else {
      await setDoc(doc(db, 'institutions', instId), {
        ownerId: input.ownerId,
        ...cleanPayload,
        approvalStatus: 'pending',
        createdAt: serverTimestamp(),
      });
    }
    return instId;
  } catch (err) {
    handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adminUpdateInstitutionStatus(
  institutionId: string,
  approvalStatus: ApprovalStatus
): Promise<void> {
  const path = `institutions/${institutionId}`;
  try {
    await updateDoc(doc(db, 'institutions', institutionId), {
      approvalStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Session Request Operations
// ------------------------------------------------------------------
export async function createSessionRequest(input: {
  institutionOwnerId: string;
  institutionName: string;
  provider: ClassProvider;
  topic: string;
  targetGrades: string;
  expectedStudents: number;
  preferredDate: string;
  format: SessionFormat;
  notes: string;
}): Promise<string> {
  const sessionId = generateSafeId('sess');
  const path = `sessions/${sessionId}`;
  try {
    await setDoc(doc(db, 'sessions', sessionId), {
      institutionOwnerId: input.institutionOwnerId,
      institutionName: input.institutionName.trim().slice(0, 160),
      providerId: input.provider.id,
      providerOwnerId: input.provider.ownerId,
      providerName: input.provider.fullName.slice(0, 120),
      topic: input.topic.trim().slice(0, 160),
      targetGrades: input.targetGrades.trim().slice(0, 60),
      expectedStudents: Math.min(5000, Math.max(5, Number(input.expectedStudents) || 50)),
      preferredDate: input.preferredDate.trim().slice(0, 10),
      format: input.format,
      notes: input.notes.trim().slice(0, 1000),
      status: 'pending_admin',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return sessionId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listSessionsForInstitution(uid: string): Promise<SessionRequest[]> {
  const path = 'sessions';
  try {
    const q = query(collection(db, path), where('institutionOwnerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SessionRequest, 'id'>) }))
      .sort((a, b) => b.preferredDate.localeCompare(a.preferredDate));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listSessionsForProvider(uid: string): Promise<SessionRequest[]> {
  const path = 'sessions';
  try {
    const q = query(collection(db, path), where('providerOwnerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SessionRequest, 'id'>) }))
      .sort((a, b) => b.preferredDate.localeCompare(a.preferredDate));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateSessionByProvider(
  sessionId: string,
  status: 'scheduled' | 'declined'
): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelSessionByInstitution(sessionId: string): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminUpdateSession(
  sessionId: string,
  status: SessionStatus,
  adminNote: string
): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status,
      adminNote: adminNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Public Contact Inquiry
// ------------------------------------------------------------------
export async function submitContactInquiry(input: {
  fullName: string;
  email: string;
  organization: string;
  inquiryType: InquiryType;
  message: string;
}): Promise<string> {
  const inquiryId = generateSafeId('inq');
  const path = `inquiries/${inquiryId}`;
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      fullName: input.fullName.trim().slice(0, 120),
      email: input.email.trim().slice(0, 200),
      organization: input.organization.trim().slice(0, 160),
      inquiryType: input.inquiryType,
      message: input.message.trim().slice(0, 1500),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return inquiryId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminUpdateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Admin Overview Lists & Explicit One-Click Sample Seeding
// ------------------------------------------------------------------
export async function adminListAllData(): Promise<{
  providers: ClassProvider[];
  institutions: Institution[];
  sessions: SessionRequest[];
  inquiries: ContactInquiry[];
}> {
  try {
    const [provSnap, instSnap, sessSnap, inqSnap] = await Promise.all([
      getDocs(query(collection(db, 'providers'), limit(100))),
      getDocs(query(collection(db, 'institutions'), limit(100))),
      getDocs(query(collection(db, 'sessions'), limit(100))),
      getDocs(query(collection(db, 'inquiries'), limit(100))),
    ]);

    return {
      providers: provSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ClassProvider, 'id'>) }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName)),
      institutions: instSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Institution, 'id'>) }))
        .sort((a, b) => a.schoolName.localeCompare(b.schoolName)),
      sessions: sessSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SessionRequest, 'id'>) }))
        .sort((a, b) => b.preferredDate.localeCompare(a.preferredDate)),
      inquiries: inqSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ContactInquiry, 'id'>) })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin-overview');
  }
}

export async function adminPopulateSampleDirectory(adminUid: string): Promise<number> {
  const path = 'providers';
  try {
    const batch = writeBatch(db);
    for (const sample of SAMPLE_DIRECTORY_PROVIDERS) {
      const ref = doc(db, 'providers', sample.id);
      batch.set(ref, {
        ownerId: adminUid,
        fullName: sample.fullName,
        headline: sample.headline,
        industry: sample.industry,
        bio: sample.bio,
        experienceYears: sample.experienceYears,
        location: sample.location,
        sessionFormats: sample.sessionFormats,
        gradeLevels: sample.gradeLevels,
        photoUrl: sample.photoUrl,
        approvalStatus: 'approved',
        featured: sample.featured,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return SAMPLE_DIRECTORY_PROVIDERS.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Public Landing Page Content (Public Read, Admin Write)
// ------------------------------------------------------------------
const clamp = (val: string | undefined | null, max: number) =>
  (typeof val === 'string' ? val : '').trim().slice(0, max);

export async function getPublicSiteContent(): Promise<SiteContent> {
  const path = 'siteContent/public';
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'public'));
    if (!snap.exists()) return DEFAULT_SITE_CONTENT;
    const raw = snap.data() as Partial<SiteContent>;
    return {
      ...DEFAULT_SITE_CONTENT,
      ...(Object.fromEntries(
        Object.entries(raw).filter(([k, v]) => k !== 'updatedAt' && typeof v === 'string')
      ) as Partial<SiteContent>),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function savePublicSiteContent(content: SiteContent): Promise<SiteContent> {
  const path = 'siteContent/public';
  const clean: SiteContent = {
    heroKicker: clamp(content.heroKicker, 140),
    heroHeadline: clamp(content.heroHeadline, 160),
    heroDescription: clamp(content.heroDescription, 500),
    heroPrimaryCta: clamp(content.heroPrimaryCta, 60),
    heroSecondaryCta: clamp(content.heroSecondaryCta, 60),
    heroImageUrl: clamp(content.heroImageUrl, 500),
    missionKicker: clamp(content.missionKicker, 100),
    missionHeadline: clamp(content.missionHeadline, 160),
    missionDescription: clamp(content.missionDescription, 700),
    missionImageUrl: clamp(content.missionImageUrl, 500),
    programsKicker: clamp(content.programsKicker, 100),
    programsHeadline: clamp(content.programsHeadline, 160),
    programsDescription: clamp(content.programsDescription, 500),
    track1Discipline: clamp(content.track1Discipline, 100),
    track1Title: clamp(content.track1Title, 120),
    track1Summary: clamp(content.track1Summary, 400),
    track1Audience: clamp(content.track1Audience, 120),
    track1ImageUrl: clamp(content.track1ImageUrl, 500),
    track2Discipline: clamp(content.track2Discipline, 100),
    track2Title: clamp(content.track2Title, 120),
    track2Summary: clamp(content.track2Summary, 400),
    track2Audience: clamp(content.track2Audience, 120),
    track2ImageUrl: clamp(content.track2ImageUrl, 500),
    track3Discipline: clamp(content.track3Discipline, 100),
    track3Title: clamp(content.track3Title, 120),
    track3Summary: clamp(content.track3Summary, 400),
    track3Audience: clamp(content.track3Audience, 120),
    track3ImageUrl: clamp(content.track3ImageUrl, 500),
    schoolsKicker: clamp(content.schoolsKicker, 100),
    schoolsHeadline: clamp(content.schoolsHeadline, 160),
    schoolsDescription: clamp(content.schoolsDescription, 500),
    schoolsImageUrl: clamp(content.schoolsImageUrl, 500),
    providersKicker: clamp(content.providersKicker, 100),
    providersHeadline: clamp(content.providersHeadline, 160),
    providersDescription: clamp(content.providersDescription, 500),
    contactKicker: clamp(content.contactKicker, 100),
    contactHeadline: clamp(content.contactHeadline, 160),
    contactDescription: clamp(content.contactDescription, 500),
  };

  try {
    await setDoc(doc(db, 'siteContent', 'public'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Public Site Uploaded Media (Public Get, Admin Write/Delete)
// ------------------------------------------------------------------
const siteMediaCache = new Map<string, string>();

const SITE_IMAGE_KEYS: { key: keyof SiteContent; slot: SiteMediaSlot }[] = [
  { key: 'heroImageUrl', slot: 'hero' },
  { key: 'missionImageUrl', slot: 'mission' },
  { key: 'track1ImageUrl', slot: 'track1' },
  { key: 'track2ImageUrl', slot: 'track2' },
  { key: 'track3ImageUrl', slot: 'track3' },
  { key: 'schoolsImageUrl', slot: 'schools' },
];

export async function getSiteMediaDataUrl(ref: string): Promise<string | null> {
  const parsed = parseSiteMediaRef(ref);
  if (!parsed) return ref || null;
  const cached = siteMediaCache.get(ref);
  if (cached) return cached;

  const path = `siteMedia/${parsed.slot}`;
  try {
    const snap = await getDoc(doc(db, 'siteMedia', parsed.slot));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<SiteMedia>;
    if (typeof data.dataUrl === 'string' && data.dataUrl.length > 0) {
      siteMediaCache.set(ref, data.dataUrl);
      return data.dataUrl;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function resolveSiteContentImages(content: SiteContent): Promise<Partial<Record<SiteMediaSlot, string>>> {
  const entries = await Promise.all(
    SITE_IMAGE_KEYS.map(async ({ key, slot }) => {
      const value = content[key];
      if (!parseSiteMediaRef(value)) return [slot, value] as const;
      try {
        const dataUrl = await getSiteMediaDataUrl(value);
        return [slot, dataUrl ?? DEFAULT_SITE_CONTENT[key]] as const;
      } catch {
        return [slot, DEFAULT_SITE_CONTENT[key]] as const;
      }
    })
  );
  return Object.fromEntries(entries) as Partial<Record<SiteMediaSlot, string>>;
}

export async function uploadSiteMedia(
  slot: SiteMediaSlot,
  image: CompressedImageResult,
  cacheRef?: string
): Promise<void> {
  const path = `siteMedia/${slot}`;
  try {
    await setDoc(doc(db, 'siteMedia', slot), {
      dataUrl: image.dataUrl,
      mimeType: image.mimeType,
      fileName: image.fileName.trim().slice(0, 160),
      sizeBytes: Math.min(320000, Math.max(100, Math.round(image.sizeBytes))),
      width: Math.min(2400, Math.max(1, Math.round(image.width))),
      height: Math.min(2400, Math.max(1, Math.round(image.height))),
      updatedAt: serverTimestamp(),
    });
    if (cacheRef) {
      siteMediaCache.set(cacheRef, image.dataUrl);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteSiteMedia(slot: SiteMediaSlot): Promise<void> {
  const path = `siteMedia/${slot}`;
  try {
    await deleteDoc(doc(db, 'siteMedia', slot));
    for (const k of Array.from(siteMediaCache.keys())) {
      if (k.startsWith(`site-media:${slot}`)) {
        siteMediaCache.delete(k);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}


