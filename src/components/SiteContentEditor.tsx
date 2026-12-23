import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Check, Crop, Loader2, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  deleteSiteMedia,
  getPublicSiteContent,
  resolveSiteContentImages,
  savePublicSiteContent,
  uploadSiteMedia,
} from '../lib/api';
import { DEFAULT_SITE_CONTENT, PRESET_SITE_IMAGES } from '../lib/constants';
import {
  formatBytes,
  makeSiteMediaRef,
  parseSiteMediaRef,
  validateImageFile,
  type CompressedImageResult,
  type SiteMediaSlot,
} from '../lib/image-upload';
import type { SiteContent } from '../types';
import { ImageCropModal } from './ImageCropModal';
import { SafeImage } from './SafeImage';

type EditorSection = 'hero' | 'mission' | 'programs' | 'schools' | 'providers' | 'contact';

const SECTION_TABS: { key: EditorSection; label: string }[] = [
  { key: 'hero', label: 'Hero' },
  { key: 'mission', label: 'Mission' },
  { key: 'programs', label: 'Programs & Tracks' },
  { key: 'schools', label: 'For Schools' },
  { key: 'providers', label: 'For Providers' },
  { key: 'contact', label: 'Contact' },
];

const SLOT_IMAGE_KEY: Record<SiteMediaSlot, keyof SiteContent> = {
  hero: 'heroImageUrl',
  mission: 'missionImageUrl',
  track1: 'track1ImageUrl',
  track2: 'track2ImageUrl',
  track3: 'track3ImageUrl',
  schools: 'schoolsImageUrl',
};

const SLOT_CONFIG: Record<
  SiteMediaSlot,
  { label: string; ratio: number; ratioLabel: string; defaultWidth: number }
> = {
  hero: { label: 'Hero Image', ratio: 16 / 10, ratioLabel: '16:10', defaultWidth: 1280 },
  mission: { label: 'Mission Image', ratio: 4 / 3, ratioLabel: '4:3', defaultWidth: 1200 },
  schools: { label: 'For Schools Image', ratio: 16 / 10, ratioLabel: '16:10', defaultWidth: 1280 },
  track1: { label: 'Track 01 Portrait', ratio: 3 / 4, ratioLabel: '3:4', defaultWidth: 900 },
  track2: { label: 'Track 02 Portrait', ratio: 3 / 4, ratioLabel: '3:4', defaultWidth: 900 },
  track3: { label: 'Track 03 Portrait', ratio: 3 / 4, ratioLabel: '3:4', defaultWidth: 900 },
};

const inputClass =
  'w-full px-3.5 py-2.5 text-sm border border-[#2C3A52] rounded-md bg-[#090E17] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA]';

interface ImageUploadFieldProps {
  label: string;
  slot: SiteMediaSlot;
  value: string;
  previewSrc: string;
  pendingUpload?: CompressedImageResult;
  onUploadFile: (slot: SiteMediaSlot, file: File) => void;
  onOpenCropper: (slot: SiteMediaSlot) => void;
  onSelectPreset: (slot: SiteMediaSlot, presetUrl: string) => void;
  onResetImage: (slot: SiteMediaSlot) => void;
  processing?: boolean;
  aspectClass?: string;
}

function ImageUploadField({
  label,
  slot,
  value,
  previewSrc,
  pendingUpload,
  onUploadFile,
  onOpenCropper,
  onSelectPreset,
  onResetImage,
  processing = false,
  aspectClass = 'aspect-[16/10]',
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const isUploaded = Boolean(pendingUpload) || Boolean(parseSiteMediaRef(value));
  const defaultUrl = DEFAULT_SITE_CONTENT[SLOT_IMAGE_KEY[slot]];

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    onUploadFile(slot, file);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-2.5 pt-3 border-t border-[#1E293B]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-medium text-[#CBD5E1]">{label}</label>
        <div className="flex items-center gap-3">
          {previewSrc && (
            <button
              type="button"
              onClick={() => onOpenCropper(slot)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#60A5FA] hover:text-sky-300 cursor-pointer"
            >
              <Crop className="w-3 h-3" />
              Adjust &amp; Crop
            </button>
          )}
          {isUploaded && (
            <button
              type="button"
              onClick={() => onResetImage(slot)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94A3B8] hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Remove upload
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-4 rounded-md overflow-hidden border border-[#232E42] bg-[#090E17] flex items-center justify-center">
          <SafeImage src={previewSrc} alt={label} className={`w-full ${aspectClass} object-contain`} />
        </div>

        <div className="md:col-span-8 space-y-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => void handleDrop(e)}
            onClick={() => !processing && inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !processing) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`rounded-md border border-dashed px-4 py-5 text-center transition-colors cursor-pointer ${
              dragActive
                ? 'border-[#60A5FA] bg-[#132038]'
                : 'border-[#2C3A52] bg-[#090E17] hover:border-[#64748B] hover:bg-[#0D1422]'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/*"
              onChange={(e) => void handleFiles(e.target.files)}
              className="hidden"
            />
            {processing ? (
              <div className="flex flex-col items-center gap-1.5 text-xs text-[#CBD5E1]">
                <Loader2 className="w-5 h-5 animate-spin text-[#60A5FA]" />
                <span>Optimizing image for fast loading...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <Upload className="w-5 h-5 text-[#94A3B8]" />
                <p className="text-xs font-medium text-[#F8FAFC]">
                  Click to upload an image or drag and drop
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  JPG, PNG, or WebP · automatically resized and compressed
                </p>
              </div>
            )}
          </div>

          {pendingUpload ? (
            <p className="text-[11px] text-emerald-300 tabular-nums">
              Staged: {pendingUpload.fileName} · {pendingUpload.width}×{pendingUpload.height} ·{' '}
              {formatBytes(pendingUpload.sizeBytes)} (click Save &amp; Publish to go live)
            </p>
          ) : parseSiteMediaRef(value) ? (
            <p className="text-[11px] text-[#94A3B8]">
              Currently using your uploaded image. Upload another file or choose a preset below to
              replace it.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#94A3B8] mr-1">Built-in presets:</span>
            {PRESET_SITE_IMAGES.map((preset) => {
              const selected = !pendingUpload && value === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => onSelectPreset(slot, preset.url)}
                  className={`px-2 py-1 text-[11px] rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#F8FAFC] text-[#090E17] border-[#F8FAFC]'
                      : 'bg-[#090E17] text-[#CBD5E1] border-[#2C3A52] hover:border-[#64748B]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            {value === defaultUrl && !pendingUpload && (
              <span className="text-[11px] text-[#64748B] ml-1">Default</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteContentEditor() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [savedContent, setSavedContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [resolvedPreviews, setResolvedPreviews] = useState<Partial<Record<SiteMediaSlot, string>>>(
    {}
  );
  const [pendingUploads, setPendingUploads] = useState<
    Partial<Record<SiteMediaSlot, CompressedImageResult>>
  >({});
  const [cropSession, setCropSession] = useState<{
    slot: SiteMediaSlot;
    src: string;
    fileName: string;
    revokeOnClose: boolean;
  } | null>(null);
  const [section, setSection] = useState<EditorSection>('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const fetched = await getPublicSiteContent();
        const previews = await resolveSiteContentImages(fetched);
        if (active) {
          setContent(fetched);
          setSavedContent(fetched);
          setResolvedPreviews(previews);
        }
      } catch {
        if (active) setError('Could not load saved public content. Showing default values.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const closeCropSession = () => {
    setCropSession((prev) => {
      if (prev?.revokeOnClose) {
        URL.revokeObjectURL(prev.src);
      }
      return null;
    });
  };

  const update = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => {
    setContent((prev) => ({ ...prev, [key]: value }));
    setNotice('');
  };

  const handleUploadFile = (slot: SiteMediaSlot, file: File) => {
    setError('');
    setNotice('');
    try {
      validateImageFile(file);
      const objectUrl = URL.createObjectURL(file);
      setCropSession((prev) => {
        if (prev?.revokeOnClose) URL.revokeObjectURL(prev.src);
        return {
          slot,
          src: objectUrl,
          fileName: file.name,
          revokeOnClose: true,
        };
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to open this image. Please try another.'
      );
    }
  };

  const handleOpenCropper = (slot: SiteMediaSlot) => {
    const src = getPreviewSrc(slot);
    if (!src) return;
    setError('');
    setCropSession((prev) => {
      if (prev?.revokeOnClose) URL.revokeObjectURL(prev.src);
      return {
        slot,
        src,
        fileName: pendingUploads[slot]?.fileName || `${slot}-image.webp`,
        revokeOnClose: false,
      };
    });
  };

  const handleCropApply = (result: CompressedImageResult) => {
    if (!cropSession) return;
    const { slot } = cropSession;
    setPendingUploads((prev) => ({ ...prev, [slot]: result }));
    setResolvedPreviews((prev) => ({ ...prev, [slot]: result.dataUrl }));
    setNotice('Image updated. Click Save & Publish to apply changes to the public site.');
    closeCropSession();
  };

  const handleSelectPreset = (slot: SiteMediaSlot, presetUrl: string) => {
    const key = SLOT_IMAGE_KEY[slot];
    setPendingUploads((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
    setResolvedPreviews((prev) => ({ ...prev, [slot]: presetUrl }));
    update(key, presetUrl);
  };

  const handleResetImage = (slot: SiteMediaSlot) => {
    const key = SLOT_IMAGE_KEY[slot];
    handleSelectPreset(slot, DEFAULT_SITE_CONTENT[key]);
  };

  const getPreviewSrc = (slot: SiteMediaSlot): string => {
    const pending = pendingUploads[slot];
    if (pending) return pending.dataUrl;
    const key = SLOT_IMAGE_KEY[slot];
    return resolvedPreviews[slot] || content[key] || DEFAULT_SITE_CONTENT[key];
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');

    const requiredHeadlines: [keyof SiteContent, string][] = [
      ['heroHeadline', 'Hero headline'],
      ['missionHeadline', 'Mission headline'],
      ['programsHeadline', 'Programs headline'],
      ['schoolsHeadline', 'For Schools headline'],
      ['providersHeadline', 'For Providers headline'],
      ['contactHeadline', 'Contact headline'],
    ];

    for (const [key, label] of requiredHeadlines) {
      if (content[key].trim().length < 4) {
        setError(`${label} must be at least 4 characters long.`);
        return;
      }
    }

    if (content.heroPrimaryCta.trim().length < 2 || content.heroSecondaryCta.trim().length < 2) {
      setError('Hero button labels must be at least 2 characters long.');
      return;
    }

    setSaving(true);
    try {
      const nextContent: SiteContent = { ...content };
      const version = Date.now();
      const uploadEntries = Object.entries(pendingUploads) as [
        SiteMediaSlot,
        CompressedImageResult,
      ][];

      // Upload only modified image slots
      if (uploadEntries.length > 0) {
        await Promise.all(
          uploadEntries.map(async ([slot, img]) => {
            const mediaRef = makeSiteMediaRef(slot, version);
            await uploadSiteMedia(slot, img, mediaRef);
            nextContent[SLOT_IMAGE_KEY[slot]] = mediaRef;
          })
        );
      }

      const saved = await savePublicSiteContent(nextContent);

      // Clean up any previously uploaded media slots that were reverted to a preset
      const slotsToDelete = (Object.keys(SLOT_IMAGE_KEY) as SiteMediaSlot[]).filter((slot) => {
        const key = SLOT_IMAGE_KEY[slot];
        return Boolean(parseSiteMediaRef(savedContent[key])) && !parseSiteMediaRef(saved[key]);
      });
      if (slotsToDelete.length > 0) {
        await Promise.all(slotsToDelete.map((slot) => deleteSiteMedia(slot).catch(() => undefined)));
      }

      const freshPreviews = await resolveSiteContentImages(saved);
      setContent(saved);
      setSavedContent(saved);
      setResolvedPreviews(freshPreviews);
      setPendingUploads({});
      setNotice('Public site content published. Changes are now live on the home page.');
    } catch {
      setError('Failed to save site content. Confirm you are signed in as the administrator.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetSection = () => {
    setContent(DEFAULT_SITE_CONTENT);
    setPendingUploads({});
    setResolvedPreviews({
      hero: DEFAULT_SITE_CONTENT.heroImageUrl,
      mission: DEFAULT_SITE_CONTENT.missionImageUrl,
      track1: DEFAULT_SITE_CONTENT.track1ImageUrl,
      track2: DEFAULT_SITE_CONTENT.track2ImageUrl,
      track3: DEFAULT_SITE_CONTENT.track3ImageUrl,
      schools: DEFAULT_SITE_CONTENT.schoolsImageUrl,
    });
    setNotice('Default copy and images loaded into the editor. Click Save & Publish to apply.');
  };

  if (loading) {
    return <div className="h-72 bg-[#0F1623] border border-[#232E42] rounded-lg animate-pulse" />;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 border-b border-[#232E42]">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Public Site Content</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Edit headlines, descriptions, button labels, and upload images shown on the public home
            page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetSection}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#090E17] border border-[#2C3A52] rounded-md hover:text-white hover:border-[#64748B] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {saving ? 'Publishing...' : 'Save & Publish'}
          </button>
        </div>
      </div>

      <div className="px-5 sm:px-6 space-y-5">
        {notice && (
          <div className="p-3.5 bg-emerald-950/60 border border-emerald-800 rounded-md flex items-center gap-2.5 text-sm text-emerald-200">
            <Check className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="p-3.5 bg-red-950/60 border border-red-900 rounded-md text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Section switcher */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#161F30] border border-[#232E42] rounded-md w-fit">
          {SECTION_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSection(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === tab.key
                  ? 'bg-[#F8FAFC] text-[#090E17]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 sm:px-6 pb-6 space-y-5">
        {section === 'hero' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Small Intro Text (Kicker)
              </label>
              <input
                type="text"
                maxLength={140}
                value={content.heroKicker}
                onChange={(e) => update('heroKicker', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Main Headline
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={content.heroHeadline}
                onChange={(e) => update('heroHeadline', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Description</label>
              <textarea
                rows={3}
                maxLength={500}
                value={content.heroDescription}
                onChange={(e) => update('heroDescription', e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Primary Button Label
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={content.heroPrimaryCta}
                  onChange={(e) => update('heroPrimaryCta', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Secondary Button Label
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={content.heroSecondaryCta}
                  onChange={(e) => update('heroSecondaryCta', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <ImageUploadField
              label="Hero Image"
              slot="hero"
              value={content.heroImageUrl}
              previewSrc={getPreviewSrc('hero')}
              pendingUpload={pendingUploads.hero}
              onUploadFile={handleUploadFile}
              onOpenCropper={handleOpenCropper}
              onSelectPreset={handleSelectPreset}
              onResetImage={handleResetImage}
            />
          </>
        )}

        {section === 'mission' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Section Label</label>
              <input
                type="text"
                maxLength={100}
                value={content.missionKicker}
                onChange={(e) => update('missionKicker', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Headline</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={content.missionHeadline}
                onChange={(e) => update('missionHeadline', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Description</label>
              <textarea
                rows={4}
                maxLength={700}
                value={content.missionDescription}
                onChange={(e) => update('missionDescription', e.target.value)}
                className={inputClass}
              />
            </div>
            <ImageUploadField
              label="Mission Image"
              slot="mission"
              value={content.missionImageUrl}
              previewSrc={getPreviewSrc('mission')}
              pendingUpload={pendingUploads.mission}
              onUploadFile={handleUploadFile}
              onOpenCropper={handleOpenCropper}
              onSelectPreset={handleSelectPreset}
              onResetImage={handleResetImage}
              aspectClass="aspect-[4/3]"
            />
          </>
        )}

        {section === 'programs' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Section Label
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={content.programsKicker}
                  onChange={(e) => update('programsKicker', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Headline</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={160}
                  value={content.programsHeadline}
                  onChange={(e) => update('programsHeadline', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={content.programsDescription}
                  onChange={(e) => update('programsDescription', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {([1, 2, 3] as const).map((n) => (
              <div key={n} className="pt-6 border-t border-[#232E42] space-y-4">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">Editorial Track 0{n}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                      Discipline
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={content[`track${n}Discipline`]}
                      onChange={(e) => update(`track${n}Discipline`, e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                      Audience / Format Line
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={content[`track${n}Audience`]}
                      onChange={(e) => update(`track${n}Audience`, e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Track Title
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={content[`track${n}Title`]}
                    onChange={(e) => update(`track${n}Title`, e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Summary
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={content[`track${n}Summary`]}
                    onChange={(e) => update(`track${n}Summary`, e.target.value)}
                    className={inputClass}
                  />
                </div>
                <ImageUploadField
                  label={`Track 0${n} Portrait Image`}
                  slot={`track${n}` as SiteMediaSlot}
                  value={content[`track${n}ImageUrl`]}
                  previewSrc={getPreviewSrc(`track${n}` as SiteMediaSlot)}
                  pendingUpload={pendingUploads[`track${n}` as SiteMediaSlot]}
                  onUploadFile={handleUploadFile}
                  onOpenCropper={handleOpenCropper}
                  onSelectPreset={handleSelectPreset}
                  onResetImage={handleResetImage}
                  aspectClass="aspect-[3/4]"
                />
              </div>
            ))}
          </div>
        )}

        {section === 'schools' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Section Label</label>
              <input
                type="text"
                maxLength={100}
                value={content.schoolsKicker}
                onChange={(e) => update('schoolsKicker', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Headline</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={content.schoolsHeadline}
                onChange={(e) => update('schoolsHeadline', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Description</label>
              <textarea
                rows={3}
                maxLength={500}
                value={content.schoolsDescription}
                onChange={(e) => update('schoolsDescription', e.target.value)}
                className={inputClass}
              />
            </div>
            <ImageUploadField
              label="For Schools Image"
              slot="schools"
              value={content.schoolsImageUrl}
              previewSrc={getPreviewSrc('schools')}
              pendingUpload={pendingUploads.schools}
              onUploadFile={handleUploadFile}
              onOpenCropper={handleOpenCropper}
              onSelectPreset={handleSelectPreset}
              onResetImage={handleResetImage}
            />
          </>
        )}

        {section === 'providers' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Section Label</label>
              <input
                type="text"
                maxLength={100}
                value={content.providersKicker}
                onChange={(e) => update('providersKicker', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Headline</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={content.providersHeadline}
                onChange={(e) => update('providersHeadline', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Description</label>
              <textarea
                rows={3}
                maxLength={500}
                value={content.providersDescription}
                onChange={(e) => update('providersDescription', e.target.value)}
                className={inputClass}
              />
            </div>
          </>
        )}

        {section === 'contact' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Section Label</label>
              <input
                type="text"
                maxLength={100}
                value={content.contactKicker}
                onChange={(e) => update('contactKicker', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Headline</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={content.contactHeadline}
                onChange={(e) => update('contactHeadline', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Description</label>
              <textarea
                rows={3}
                maxLength={500}
                value={content.contactDescription}
                onChange={(e) => update('contactDescription', e.target.value)}
                className={inputClass}
              />
            </div>
          </>
        )}
      </div>

      {cropSession && (
        <ImageCropModal
          src={cropSession.src}
          fileName={cropSession.fileName}
          label={SLOT_CONFIG[cropSession.slot].label}
          defaultRatio={SLOT_CONFIG[cropSession.slot].ratio}
          defaultRatioLabel={SLOT_CONFIG[cropSession.slot].ratioLabel}
          defaultOutputWidth={SLOT_CONFIG[cropSession.slot].defaultWidth}
          onApply={handleCropApply}
          onCancel={closeCropSession}
        />
      )}
    </form>
  );
}
