import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  FlipHorizontal2,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import {
  encodeCanvasToCompressedImage,
  loadImageElement,
  type CompressedImageResult,
} from '../lib/image-upload';

interface AspectPreset {
  key: string;
  label: string;
  ratio: number;
}

interface ImageCropModalProps {
  src: string;
  fileName: string;
  label: string;
  defaultRatio: number;
  defaultRatioLabel: string;
  defaultOutputWidth: number;
  onApply: (result: CompressedImageResult) => void;
  onCancel: () => void;
}

export function ImageCropModal({
  src,
  fileName,
  label,
  defaultRatio,
  defaultRatioLabel,
  defaultOutputWidth,
  onApply,
  onCancel,
}: ImageCropModalProps) {
  const aspectPresets = useMemo<AspectPreset[]>(
    () => [
      { key: 'slot', label: `Match (${defaultRatioLabel})`, ratio: defaultRatio },
      { key: '16:9', label: '16:9', ratio: 16 / 9 },
      { key: '4:3', label: '4:3', ratio: 4 / 3 },
      { key: '1:1', label: '1:1', ratio: 1 },
      { key: '3:4', label: '3:4', ratio: 3 / 4 },
    ],
    [defaultRatio, defaultRatioLabel]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 520, height: 420 });
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [loadError, setLoadError] = useState('');
  const [applying, setApplying] = useState(false);

  // Transform & crop controls
  const [aspectKey, setAspectKey] = useState('slot');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipX, setFlipX] = useState(false);

  // Resize & color controls
  const [outputWidth, setOutputWidth] = useState(
    Math.max(400, Math.min(1600, defaultOutputWidth))
  );
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);

  // Drag tracking
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );
  const [dragging, setDragging] = useState(false);

  // Load image dimensions
  useEffect(() => {
    let active = true;
    setLoadError('');
    setNaturalSize(null);
    loadImageElement(src)
      .then((img) => {
        if (!active) return;
        setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Unable to load this image for editing. Try uploading it again.');
      });
    return () => {
      active = false;
    };
  }, [src]);

  // Keep crop stage sized cleanly across viewports
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !applying) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [applying, onCancel]);

  const activeRatio = useMemo(
    () => aspectPresets.find((p) => p.key === aspectKey)?.ratio ?? defaultRatio,
    [aspectKey, aspectPresets, defaultRatio]
  );

  // Compute preview crop frame dimensions inside stage padding
  const boxSize = useMemo(() => {
    const availW = Math.max(180, stageSize.width - 36);
    const availH = Math.max(180, stageSize.height - 36);
    let w = availW;
    let h = w / activeRatio;
    if (h > availH) {
      h = availH;
      w = h * activeRatio;
    }
    return { w: Math.round(w), h: Math.round(h) };
  }, [stageSize, activeRatio]);

  // Compute cover scale & clamped pan bounds for current rotation/zoom
  const geometry = useMemo(() => {
    if (!naturalSize) {
      return { scale: 1, maxX: 0, maxY: 0, rotW: 1, rotH: 1 };
    }
    const quarterTurn = rotation === 90 || rotation === 270;
    const rotW = quarterTurn ? naturalSize.h : naturalSize.w;
    const rotH = quarterTurn ? naturalSize.w : naturalSize.h;
    const coverScale = Math.max(boxSize.w / rotW, boxSize.h / rotH);
    const scale = coverScale * zoom;
    const drawW = rotW * scale;
    const drawH = rotH * scale;
    return {
      scale,
      maxX: Math.max(0, (drawW - boxSize.w) / 2),
      maxY: Math.max(0, (drawH - boxSize.h) / 2),
      rotW,
      rotH,
    };
  }, [naturalSize, rotation, boxSize, zoom]);

  const clampOffset = useCallback(
    (x: number, y: number) => ({
      x: Math.max(-geometry.maxX, Math.min(geometry.maxX, x)),
      y: Math.max(-geometry.maxY, Math.min(geometry.maxY, y)),
    }),
    [geometry.maxX, geometry.maxY]
  );

  const clampedOffset = clampOffset(offset.x, offset.y);

  // Sync clamped offset when zoom/rotation/aspect reduces max bounds
  useEffect(() => {
    if (offset.x !== clampedOffset.x || offset.y !== clampedOffset.y) {
      setOffset(clampedOffset);
    }
  }, [clampedOffset, offset]);

  const filterString = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
  const outputHeight = Math.max(180, Math.round(outputWidth / activeRatio));

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: clampedOffset.x,
      origY: clampedOffset.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((prev) => Math.max(1, Math.min(3, Number((prev + delta).toFixed(2)))));
  };

  const rotateBy = (dir: -90 | 90) => {
    setRotation((prev) => {
      const next = (prev + dir + 360) % 360;
      return next as 0 | 90 | 180 | 270;
    });
    setOffset({ x: 0, y: 0 });
  };

  const handleResetAll = () => {
    setAspectKey('slot');
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setRotation(0);
    setFlipX(false);
    setOutputWidth(Math.max(400, Math.min(1600, defaultOutputWidth)));
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
  };

  const handleApply = async () => {
    if (!naturalSize) return;
    setApplying(true);
    setLoadError('');
    try {
      const img = await loadImageElement(src);
      const canvas = document.createElement('canvas');
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Unable to render image in this browser.');
      }

      ctx.fillStyle = '#090E17';
      ctx.fillRect(0, 0, outputWidth, outputHeight);
      if (typeof ctx.filter === 'string') {
        ctx.filter = filterString;
      }

      const factor = outputWidth / boxSize.w;
      const drawW = img.naturalWidth * geometry.scale * factor;
      const drawH = img.naturalHeight * geometry.scale * factor;

      ctx.save();
      ctx.translate(
        outputWidth / 2 + clampedOffset.x * factor,
        outputHeight / 2 + clampedOffset.y * factor
      );
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipX ? -1 : 1, 1);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const compressed = encodeCanvasToCompressedImage(canvas, fileName || 'image.webp');
      onApply(compressed);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to apply image edits.');
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
    >
      <div className="bg-[#0F1623] border border-[#232E42] rounded-lg w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#232E42] shrink-0">
          <div className="min-w-0">
            <h3 id="crop-modal-title" className="text-sm font-semibold text-[#F8FAFC] truncate">
              Adjust, Crop &amp; Resize — {label}
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5 truncate">{fileName}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={applying}
            className="p-1.5 text-[#94A3B8] hover:text-white rounded-md hover:bg-[#161F30] cursor-pointer disabled:opacity-50"
            aria-label="Close image editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Canvas Stage */}
          <div className="lg:col-span-7 bg-[#090E17] border-b lg:border-b-0 lg:border-r border-[#232E42] flex flex-col">
            <div
              ref={stageRef}
              onWheel={handleWheel}
              className="relative flex-1 min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] flex items-center justify-center overflow-hidden select-none"
            >
              {loadError ? (
                <div className="p-6 text-center max-w-xs">
                  <p className="text-xs text-red-300">{loadError}</p>
                </div>
              ) : !naturalSize ? (
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#60A5FA]" />
                  Loading image...
                </div>
              ) : (
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ width: boxSize.w, height: boxSize.h }}
                  className={`relative overflow-hidden border border-[#F8FAFC]/80 shadow-[0_0_0_9999px_rgba(9,14,23,0.68)] touch-none ${
                    dragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  <img
                    src={src}
                    alt="Crop preview"
                    draggable={false}
                    style={{
                      width: naturalSize.w * geometry.scale,
                      height: naturalSize.h * geometry.scale,
                      transform: `translate(calc(-50% + ${clampedOffset.x}px), calc(-50% + ${clampedOffset.y}px)) rotate(${rotation}deg) scaleX(${flipX ? -1 : 1})`,
                      filter: filterString,
                    }}
                    className="absolute left-1/2 top-1/2 max-w-none pointer-events-none select-none"
                  />

                  {/* Subtle rule-of-thirds overlay */}
                  <div
                    className={`pointer-events-none absolute inset-0 transition-opacity ${
                      dragging ? 'opacity-80' : 'opacity-30'
                    }`}
                  >
                    <div className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
                  </div>
                </div>
              )}
            </div>
            <p className="px-4 py-2.5 text-[11px] text-[#94A3B8] text-center border-t border-[#1E293B]">
              Drag inside the frame to reposition · Scroll to zoom
            </p>
          </div>

          {/* Controls Sidebar */}
          <div className="lg:col-span-5 p-5 space-y-5 bg-[#0F1623]">
            {/* Aspect Ratio */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#CBD5E1]">Crop Ratio</span>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="text-[11px] text-[#60A5FA] hover:text-sky-300 cursor-pointer"
                >
                  Reset all
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {aspectPresets.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setAspectKey(preset.key);
                      setOffset({ x: 0, y: 0 });
                    }}
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                      aspectKey === preset.key
                        ? 'bg-[#F8FAFC] text-[#090E17] border-[#F8FAFC]'
                        : 'bg-[#090E17] text-[#CBD5E1] border-[#2C3A52] hover:border-[#64748B]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Zoom */}
            <div className="space-y-2 pt-3 border-t border-[#1E293B]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#CBD5E1]">Zoom</span>
                <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
                  className="p-1.5 rounded-sm border border-[#2C3A52] bg-[#090E17] text-[#CBD5E1] hover:text-white cursor-pointer"
                  aria-label="Zoom out"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="flex-1 accent-[#60A5FA] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                  className="p-1.5 rounded-sm border border-[#2C3A52] bg-[#090E17] text-[#CBD5E1] hover:text-white cursor-pointer"
                  aria-label="Zoom in"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Orientation */}
            <div className="space-y-2 pt-3 border-t border-[#1E293B]">
              <span className="block text-xs font-medium text-[#CBD5E1]">Orientation</span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => rotateBy(-90)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 text-[11px] font-medium text-[#CBD5E1] bg-[#090E17] border border-[#2C3A52] rounded-sm hover:border-[#64748B] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  -90°
                </button>
                <button
                  type="button"
                  onClick={() => rotateBy(90)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 text-[11px] font-medium text-[#CBD5E1] bg-[#090E17] border border-[#2C3A52] rounded-sm hover:border-[#64748B] hover:text-white cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  +90°
                </button>
                <button
                  type="button"
                  onClick={() => setFlipX((f) => !f)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-[11px] font-medium rounded-sm border cursor-pointer transition-colors ${
                    flipX
                      ? 'bg-[#F8FAFC] text-[#090E17] border-[#F8FAFC]'
                      : 'bg-[#090E17] text-[#CBD5E1] border-[#2C3A52] hover:border-[#64748B] hover:text-white'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  Flip
                </button>
              </div>
            </div>

            {/* Resize */}
            <div className="space-y-2 pt-3 border-t border-[#1E293B]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#CBD5E1]">Output Size (Resize)</span>
                <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                  {outputWidth} × {outputHeight} px
                </span>
              </div>
              <input
                type="range"
                min={320}
                max={1600}
                step={20}
                value={outputWidth}
                onChange={(e) => setOutputWidth(Number(e.target.value))}
                className="w-full accent-[#60A5FA] cursor-pointer"
              />
              <div className="flex items-center gap-1.5">
                {[
                  { label: 'Compact (800w)', width: 800 },
                  { label: 'Standard (1200w)', width: 1200 },
                  { label: 'Sharp (1600w)', width: 1600 },
                ].map((opt) => (
                  <button
                    key={opt.width}
                    type="button"
                    onClick={() => setOutputWidth(opt.width)}
                    className={`flex-1 py-1 text-[11px] rounded-sm border cursor-pointer transition-colors whitespace-nowrap ${
                      outputWidth === opt.width
                        ? 'bg-[#161F30] text-[#F8FAFC] border-[#60A5FA]'
                        : 'bg-[#090E17] text-[#94A3B8] border-[#2C3A52] hover:text-[#E2E8F0]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Adjustments */}
            <div className="space-y-3 pt-3 border-t border-[#1E293B]">
              <span className="block text-xs font-medium text-[#CBD5E1]">Adjustments</span>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#94A3B8]">Brightness</span>
                  <span className="font-mono text-[#CBD5E1] tabular-nums">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-[#60A5FA] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#94A3B8]">Contrast</span>
                  <span className="font-mono text-[#CBD5E1] tabular-nums">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-[#60A5FA] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#94A3B8]">Saturation</span>
                  <span className="font-mono text-[#CBD5E1] tabular-nums">{saturation}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={saturation}
                  onChange={(e) => setSaturation(Number(e.target.value))}
                  className="w-full accent-[#60A5FA] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-t border-[#232E42] bg-[#0B121E] shrink-0">
          <p className="text-xs text-[#94A3B8] tabular-nums">
            Final image: <span className="text-[#F8FAFC] font-medium">{outputWidth} × {outputHeight} px</span>
            <span className="mx-1.5">·</span>Auto-compressed for fast loading
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              disabled={applying}
              className="px-4 py-2 text-xs font-medium text-[#CBD5E1] bg-[#090E17] border border-[#2C3A52] rounded-md hover:text-white hover:border-[#64748B] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleApply()}
              disabled={applying || !naturalSize}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#090E17] bg-[#F8FAFC] rounded-md hover:bg-slate-200 cursor-pointer disabled:opacity-60"
            >
              {applying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {applying ? 'Applying...' : 'Apply Image'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
