export type SiteMediaSlot = 'hero' | 'mission' | 'track1' | 'track2' | 'track3' | 'schools';

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  fileName: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw upload limit
export const TARGET_MAX_DATA_URL_CHARS = 360_000; // ~270 KB binary, safely under 1 MB Firestore limit

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image.'));
    img.src = src;
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });
}

export function validateImageFile(file: File): void {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Image file is too large. Please upload an image under 15 MB.');
  }
}

function supportsWebpEncode(canvas: HTMLCanvasElement): boolean {
  try {
    return canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp;base64,');
  } catch {
    return false;
  }
}

export function encodeCanvasToCompressedImage(
  sourceCanvas: HTMLCanvasElement,
  fileName: string
): CompressedImageResult {
  const mimeType: 'image/webp' | 'image/jpeg' = supportsWebpEncode(sourceCanvas)
    ? 'image/webp'
    : 'image/jpeg';

  const qualitySteps = [0.86, 0.76, 0.66, 0.56, 0.46, 0.36];
  let bestDataUrl = '';
  let bestWidth = sourceCanvas.width;
  let bestHeight = sourceCanvas.height;

  const workCanvas = document.createElement('canvas');
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) {
    throw new Error('Unable to process images in this browser.');
  }

  let scale = 1;
  for (let pass = 0; pass < 3; pass++) {
    const w = Math.max(240, Math.round(sourceCanvas.width * scale));
    const h = Math.max(180, Math.round(sourceCanvas.height * scale));
    const activeCanvas = pass === 0 ? sourceCanvas : workCanvas;

    if (pass > 0) {
      workCanvas.width = w;
      workCanvas.height = h;
      workCtx.fillStyle = '#090E17';
      workCtx.fillRect(0, 0, w, h);
      workCtx.drawImage(sourceCanvas, 0, 0, w, h);
    }

    for (const quality of qualitySteps) {
      const candidate = activeCanvas.toDataURL(mimeType, quality);
      bestDataUrl = candidate;
      bestWidth = activeCanvas.width;
      bestHeight = activeCanvas.height;
      if (candidate.length <= TARGET_MAX_DATA_URL_CHARS) {
        return {
          dataUrl: candidate,
          mimeType,
          fileName: fileName.slice(0, 160),
          sizeBytes: estimateDataUrlBytes(candidate),
          width: activeCanvas.width,
          height: activeCanvas.height,
        };
      }
    }
    scale *= 0.78;
  }

  if (bestDataUrl.length > 395_000) {
    throw new Error(
      'This image could not be compressed small enough. Try lowering the output width or using a simpler photo.'
    );
  }

  return {
    dataUrl: bestDataUrl,
    mimeType,
    fileName: fileName.slice(0, 160),
    sizeBytes: estimateDataUrlBytes(bestDataUrl),
    width: bestWidth,
    height: bestHeight,
  };
}

export async function compressImageFile(
  file: File,
  options?: { maxWidth?: number; maxHeight?: number }
): Promise<CompressedImageResult> {
  validateImageFile(file);

  const img = await loadImageFromFile(file);
  const maxWidth = options?.maxWidth ?? 1280;
  const maxHeight = options?.maxHeight ?? 1280;

  const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
  const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process images in this browser.');
  }
  ctx.fillStyle = '#090E17';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return encodeCanvasToCompressedImage(canvas, file.name);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function makeSiteMediaRef(slot: SiteMediaSlot, version = Date.now()): string {
  return `site-media:${slot}?v=${version}`;
}

export function parseSiteMediaRef(url: string): { slot: SiteMediaSlot; version: string } | null {
  if (!url.startsWith('site-media:')) return null;
  const rest = url.slice('site-media:'.length);
  const [slotRaw, query = ''] = rest.split('?');
  const allowed: SiteMediaSlot[] = ['hero', 'mission', 'track1', 'track2', 'track3', 'schools'];
  if (!allowed.includes(slotRaw as SiteMediaSlot)) return null;
  const versionMatch = query.match(/v=([a-zA-Z0-9_-]+)/);
  return {
    slot: slotRaw as SiteMediaSlot,
    version: versionMatch ? versionMatch[1] : '0',
  };
}
