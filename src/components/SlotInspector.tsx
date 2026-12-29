import React, { useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Copy,
  Grid,
  ImagePlus,
  MousePointerClick,
  RotateCcw,
  RotateCw,
  Shapes,
  Sliders,
  Sparkles,
  SunMedium,
  Trash2,
  Type,
  ZoomIn,
} from 'lucide-react';
import {
  DEFAULT_ADJUSTMENTS,
  PHOTO_FILTERS,
  PHOTO_MASKS,
} from '../constants/presets';
import type {
  PhotoAdjustments,
  PhotoAsset,
  PhotoFilterId,
  PhotoMaskId,
  PrintSlot,
  TemplateStyleId,
} from '../types/studio';
import { isCalendarTemplate, isPhotoFreeTemplate } from '../utils/calendarMath';
import {
  getDailyHabitsSheetByAssetId,
  isDailyHabitsTemplate,
} from '../utils/dailyHabits';
import {
  getAlbumSampleByAssetId,
  isAlbumSamplesTemplate,
} from '../utils/albumSamples';
import { getFilterCss } from '../utils/imageProcessing';
import { estimateEffectivePrintDpi } from '../utils/layoutEngine';

interface SlotInspectorProps {
  className?: string;
  slot: PrintSlot | null;
  slotIndex: number;
  totalSlots: number;
  perPage: number;
  templateId: TemplateStyleId;
  photoWidthMm: number;
  photoHeightMm: number;
  doubleSidedBackPages: boolean;
  asset: PhotoAsset | undefined;
  supportsCaption: boolean;
  isSwapActive: boolean;
  selectedMonthLabel?: string;
  onUpdateSlot: (slotId: string, patch: Partial<PrintSlot>) => void;
  onReplacePhoto: (slotId: string, file: File) => void;
  onRotate90: (slotId: string, delta: 90 | -90) => void;
  onDuplicateSlot: (slotId: string) => void;
  onFillSheetWithSlot: (slotId: string) => void;
  onApplyStyleToAll: (slotId: string) => void;
  onStartSwap: (slotId: string) => void;
  onMoveSlot: (slotId: string, dir: -1 | 1) => void;
  onDeleteSlot: (slotId: string) => void;
}

export const SlotInspector: React.FC<SlotInspectorProps> = ({
  className = '',
  slot,
  slotIndex,
  totalSlots,
  perPage,
  templateId,
  photoWidthMm,
  photoHeightMm,
  doubleSidedBackPages,
  asset,
  supportsCaption,
  isSwapActive,
  selectedMonthLabel,
  onUpdateSlot,
  onReplacePhoto,
  onRotate90,
  onDuplicateSlot,
  onFillSheetWithSlot,
  onApplyStyleToAll,
  onStartSwap,
  onMoveSlot,
  onDeleteSlot,
}) => {
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const isPhotoFree = isPhotoFreeTemplate(templateId);
  const isDailyHabits = isDailyHabitsTemplate(templateId);
  const isAlbumSamples = isAlbumSamplesTemplate(templateId);

  if (isDailyHabits || isAlbumSamples) {
    if (!slot || !asset) {
      return (
        <aside
          className={`w-full lg:w-76 xl:w-80 shrink-0 border-l border-zinc-800/90 bg-zinc-950 p-5 flex flex-col items-center justify-center text-center ${className}`}
        >
          <div className="h-11 w-11 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          </div>
          <h3 className="text-xs font-semibold text-zinc-200">
            {isAlbumSamples ? 'Album Samples Pack (As-Is)' : 'Daily Habits Print Pack'}
          </h3>
          <p className="text-[11px] text-zinc-500 mt-1.5 leading-relaxed max-w-[220px]">
            {isAlbumSamples
              ? 'All 10 sample album pages are bundled as-is with zero cropping. Click any sheet to inspect its printed size.'
              : 'All 4 Daily Habits sheets are bundled and locked to exact 2:3 ratio so nothing gets cropped when printing. Click any sheet to inspect its exact printed size.'}
          </p>
        </aside>
      );
    }

    const sheetMeta = isAlbumSamples
      ? getAlbumSampleByAssetId(slot.assetId)
      : getDailyHabitsSheetByAssetId(slot.assetId);
    const pageNumber = perPage > 0 ? Math.floor(slotIndex / perPage) + 1 : 1;
    const effectiveDpi = estimateEffectivePrintDpi({
      naturalWidth: asset.naturalWidth,
      naturalHeight: asset.naturalHeight,
      rotation: 0,
      zoom: 1,
      photoWidthMm,
      photoHeightMm,
    });

    return (
      <aside
        className={`w-full lg:w-76 xl:w-80 shrink-0 border-l border-zinc-800/90 bg-zinc-950 flex flex-col h-full overflow-y-auto ${className}`}
      >
        <div className="px-4 py-3 border-b border-zinc-800/80 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100 truncate">
              {sheetMeta?.name ?? `Sheet #${slotIndex + 1}`}
            </div>
            <div className="text-[10px] text-zinc-500 truncate">
              Page {pageNumber} · {isAlbumSamples ? 'As-Is Sample Sheet (Zero Crop)' : 'Daily Habits (2:3 No-Crop)'}
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-2 flex items-center justify-center">
            <img
              src={asset.objectUrl}
              alt={sheetMeta?.name ?? asset.name}
              className="w-full max-h-64 object-contain rounded-lg bg-white"
            />
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 space-y-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Printed Size</span>
              <span className="font-mono text-zinc-100">
                {photoWidthMm.toFixed(1)} × {photoHeightMm.toFixed(1)} mm
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Source Resolution</span>
              <span className="font-mono text-zinc-200">
                {asset.naturalWidth} × {asset.naturalHeight} px
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Effective Print DPI</span>
              <span
                className={`font-mono font-semibold ${
                  effectiveDpi >= 150 ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                ~{effectiveDpi} DPI
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Crop / Stretch</span>
              <span className="text-emerald-400 font-medium">
                {isAlbumSamples ? '0% (As-Is Ratio)' : '0% (Locked 2:3)'}
              </span>
            </div>
          </div>

          {effectiveDpi < 150 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[10px] text-amber-200/90 leading-relaxed flex gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>
                The original uploaded image is {asset.naturalWidth}×{asset.naturalHeight} px.
                At full A4 size it prints around {effectiveDpi} DPI — crispest on 4-Up (92×138 mm)
                or Half-Sheet (A5) layouts.
              </span>
            </div>
          )}

          <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-2.5 text-[10px] text-zinc-400 leading-relaxed">
            <strong className="text-zinc-200">Best Print Settings:</strong> Export PDF and print
            at <strong className="text-zinc-200">100% / Actual Size</strong> (turn off &ldquo;Fit to
            Page&rdquo;). The PDF embeds the original JPEG bytes losslessly with safe white margins.
          </div>

          {doubleSidedBackPages && (
            <div className="space-y-1.5 border-t border-zinc-800/80 pt-3">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
                Back-Side Note / Message
              </label>
              <textarea
                rows={2}
                maxLength={140}
                value={slot.backNote ?? ''}
                onChange={(e) => onUpdateSlot(slot.id, { backNote: e.target.value })}
                placeholder="Note printed on mirrored back sheet..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-400 resize-none"
              />
            </div>
          )}
        </div>
      </aside>
    );
  }

  if (isPhotoFree) {
    if (!slot) {
      return (
        <aside
          className={`w-full lg:w-76 xl:w-80 shrink-0 border-l border-zinc-800/90 bg-zinc-950 p-5 flex flex-col items-center justify-center text-center ${className}`}
        >
          <div className="h-11 w-11 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-3">
            <Calendar className="h-5 w-5 text-amber-400" />
          </div>
          <h3 className="text-xs font-semibold text-zinc-200">Calendar Month Card</h3>
          <p className="text-[11px] text-zinc-500 mt-1.5 leading-relaxed max-w-[215px]">
            This template is ready to print as-is. Click any month card to add an optional
            note on the moments line.
          </p>
        </aside>
      );
    }

    const pageNumber = perPage > 0 ? Math.floor(slotIndex / perPage) + 1 : 1;
    return (
      <aside
        className={`w-full lg:w-76 xl:w-80 shrink-0 border-l border-zinc-800/90 bg-zinc-950 flex flex-col h-full overflow-y-auto ${className}`}
      >
        <div className="px-4 py-3 border-b border-zinc-800/80 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100 truncate">
              {selectedMonthLabel ?? `Month #${slotIndex + 1}`} · Page {pageNumber}
            </div>
            <div className="text-[10px] text-zinc-500 truncate">
              Floral Moments Template (As-Is)
            </div>
          </div>
        </div>

        <div className="p-4 space-y-5">
          <div className="space-y-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Type className="h-3.5 w-3.5 text-amber-400" />
              Little Moments Note
            </label>
            <input
              type="text"
              maxLength={48}
              value={slot.caption}
              onChange={(e) => onUpdateSlot(slot.id, { caption: e.target.value })}
              placeholder="Optional note on the writing line..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-400"
            />
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              Leave blank to keep a clean printable writing line under &ldquo;little moments to
              remember&rdquo;.
            </p>
          </div>

          {doubleSidedBackPages && (
            <div className="space-y-1.5 border-t border-zinc-800/80 pt-4">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
                Back-Side Note / Message
              </label>
              <textarea
                rows={2}
                maxLength={140}
                value={slot.backNote ?? ''}
                onChange={(e) => onUpdateSlot(slot.id, { backNote: e.target.value })}
                placeholder="Note printed on mirrored back sheet..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-400 resize-none"
              />
            </div>
          )}
        </div>
      </aside>
    );
  }

  if (!slot || !asset) {
    return (
      <aside
        className={`w-full lg:w-76 xl:w-80 shrink-0 border-l border-zinc-800/90 bg-zinc-950 p-5 flex flex-col items-center justify-center text-center ${className}`}
      >
        <div className="h-11 w-11 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-3">
          <MousePointerClick className="h-5 w-5 text-amber-400" />
        </div>
        <h3 className="text-xs font-semibold text-zinc-200">Photo Slot Editor</h3>
        <p className="text-[11px] text-zinc-500 mt-1.5 leading-relaxed max-w-[210px]">
          Click any photo on the print sheet to zoom, drag to reposition, rotate, mask,
          adjust colors, or add captions.
        </p>
      </aside>
    );
  }

  const pageNumber = perPage > 0 ? Math.floor(slotIndex / perPage) + 1 : 1;
  const adj: PhotoAdjustments = slot.adjustments ?? DEFAULT_ADJUSTMENTS;
  const effectiveDpi = estimateEffectivePrintDpi({
    naturalWidth: asset.naturalWidth,
    naturalHeight: asset.naturalHeight,
    rotation: slot.rotation,
    zoom: slot.zoom,
    photoWidthMm,
    photoHeightMm,
  });

  const updateAdj = (patch: Partial<PhotoAdjustments>) => {
    onUpdateSlot(slot.id, { adjustments: { ...adj, ...patch } });
  };

  const insertDateStamp = () => {
    const formatted = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    onUpdateSlot(slot.id, { caption: formatted });
  };

  return (
    <aside
      className={`w-full lg:w-76 xl:w-80 shrink-0 border-l border-zinc-800/90 bg-zinc-950 flex flex-col h-full overflow-y-auto ${className}`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Sliders className="h-4 w-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100 truncate">
              Slot #{slotIndex + 1} · Page {pageNumber}
            </div>
            <div className="text-[10px] text-zinc-500 truncate">{asset.name}</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={slotIndex === 0}
            onClick={() => onMoveSlot(slot.id, -1)}
            title="Move photo earlier"
            className="p-1 rounded border border-zinc-800 text-zinc-300 hover:bg-zinc-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={slotIndex >= totalSlots - 1}
            onClick={() => onMoveSlot(slot.id, 1)}
            title="Move photo later"
            className="p-1 rounded border border-zinc-800 text-zinc-300 hover:bg-zinc-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-5">
        {/* Replace Photo */}
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onReplacePhoto(slot.id, file);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          onClick={() => replaceInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 hover:border-amber-400/70 hover:bg-zinc-800 py-2 text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
        >
          <ImagePlus className="h-4 w-4 text-amber-400" />
          <span>Replace Photo</span>
        </button>

        {/* Print Quality DPI Indicator */}
        <div
          className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between text-[11px] ${
            effectiveDpi >= 250
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : effectiveDpi >= 180
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          <span className="flex items-center gap-1.5 font-medium">
            {effectiveDpi >= 250 ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            {effectiveDpi >= 250
              ? 'Crisp Print Quality'
              : effectiveDpi >= 180
                ? 'Fair Quality'
                : 'Low Resolution'}
          </span>
          <span className="font-mono font-semibold">{effectiveDpi} DPI</span>
        </div>

        {/* Crop, Zoom & Reposition */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <ZoomIn className="h-3.5 w-3.5 text-amber-400" />
              Zoom & Position
            </label>
            <button
              type="button"
              onClick={() => onUpdateSlot(slot.id, { zoom: 1, panX: 0, panY: 0 })}
              className="text-[10px] text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              Reset crop
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-zinc-400">Zoom</span>
              <span className="font-mono text-zinc-200">{slot.zoom.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={1}
              max={4}
              step={0.05}
              value={slot.zoom}
              onChange={(e) =>
                onUpdateSlot(slot.id, { zoom: Number(e.target.value) })
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[10px] text-zinc-400 mb-0.5">
                <span>Pan X</span>
                <span className="font-mono">{Math.round(slot.panX * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={slot.panX}
                onChange={(e) =>
                  onUpdateSlot(slot.id, { panX: Number(e.target.value) })
                }
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-zinc-400 mb-0.5">
                <span>Pan Y</span>
                <span className="font-mono">{Math.round(slot.panY * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={slot.panY}
                onChange={(e) =>
                  onUpdateSlot(slot.id, { panY: Number(e.target.value) })
                }
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Rotate */}
        <div className="space-y-2 border-t border-zinc-800/80 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Orientation
            </span>
            <span className="text-[11px] font-mono text-zinc-300">
              {slot.rotation}°
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onRotate90(slot.id, -90)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 py-1.5 text-xs text-zinc-200 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>-90°</span>
            </button>
            <button
              type="button"
              onClick={() => onRotate90(slot.id, 90)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 py-1.5 text-xs text-zinc-200 cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>+90°</span>
            </button>
          </div>
        </div>

        {/* Photo Mask Shape */}
        <div className="space-y-2 border-t border-zinc-800/80 pt-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Shapes className="h-3.5 w-3.5 text-amber-400" />
            Photo Shape Mask
          </span>
          <div className="grid grid-cols-5 gap-1">
            {PHOTO_MASKS.map((m) => {
              const active = (slot.mask ?? 'rectangle') === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onUpdateSlot(slot.id, { mask: m.id as PhotoMaskId })
                  }
                  className={`py-1.5 rounded text-[10px] font-medium border cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-2 border-t border-zinc-800/80 pt-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
            Photo Filter
          </span>
          <div className="grid grid-cols-2 gap-2">
            {PHOTO_FILTERS.map((f) => {
              const active = slot.filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    onUpdateSlot(slot.id, { filter: f.id as PhotoFilterId })
                  }
                  className={`rounded-lg border p-1.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-400/10'
                      : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                  }`}
                >
                  <div className="h-10 w-full rounded overflow-hidden bg-zinc-800 mb-1">
                    <img
                      src={asset.objectUrl}
                      alt={f.name}
                      className="h-full w-full object-cover"
                      style={{ filter: getFilterCss(f.id, adj) }}
                    />
                  </div>
                  <div
                    className={`text-[11px] font-medium truncate ${
                      active ? 'text-amber-300' : 'text-zinc-300'
                    }`}
                  >
                    {f.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fine-Grained Color Adjustments */}
        <div className="space-y-2 border-t border-zinc-800/80 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <SunMedium className="h-3.5 w-3.5 text-amber-400" />
              Color Tone
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSlot(slot.id, { adjustments: { ...DEFAULT_ADJUSTMENTS } })
              }
              className="text-[10px] text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              Reset
            </button>
          </div>
          <div className="space-y-1.5">
            {[
              { key: 'brightness' as const, label: 'Exposure', min: 0.6, max: 1.4, step: 0.02 },
              { key: 'contrast' as const, label: 'Contrast', min: 0.6, max: 1.4, step: 0.02 },
              { key: 'saturation' as const, label: 'Saturation', min: 0, max: 1.6, step: 0.02 },
              { key: 'warmth' as const, label: 'Warmth', min: -30, max: 30, step: 1 },
            ].map((item) => (
              <div key={item.key}>
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>{item.label}</span>
                  <span className="font-mono">
                    {item.key === 'warmth'
                      ? adj.warmth
                      : `${Math.round(adj[item.key] * 100)}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={item.min}
                  max={item.max}
                  step={item.step}
                  value={adj[item.key]}
                  onChange={(e) =>
                    updateAdj({ [item.key]: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Retro Film Date Stamp */}
        <div className="space-y-1.5 border-t border-zinc-800/80 pt-4">
          <label className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-400 cursor-pointer">
            <span>Retro Film Date Stamp</span>
            <input
              type="checkbox"
              checked={Boolean(slot.showDateStamp)}
              onChange={(e) =>
                onUpdateSlot(slot.id, {
                  showDateStamp: e.target.checked,
                  dateStampText: slot.dateStampText || "'26 11 30",
                })
              }
              className="accent-amber-400 h-3.5 w-3.5 cursor-pointer"
            />
          </label>
          {slot.showDateStamp && (
            <input
              type="text"
              maxLength={14}
              value={slot.dateStampText ?? "'26 11 30"}
              onChange={(e) =>
                onUpdateSlot(slot.id, { dateStampText: e.target.value })
              }
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-mono text-amber-400 focus:outline-none focus:border-amber-400"
            />
          )}
        </div>

        {/* Polaroid Caption */}
        <div className="space-y-2 border-t border-zinc-800/80 pt-4">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Type className="h-3.5 w-3.5 text-amber-400" />
              Caption / Date
            </label>
            <button
              type="button"
              disabled={!supportsCaption}
              onClick={insertDateStamp}
              className="inline-flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Calendar className="h-3 w-3" />
              <span>Date stamp</span>
            </button>
          </div>
          <input
            type="text"
            maxLength={48}
            disabled={!supportsCaption}
            value={slot.caption}
            onChange={(e) => onUpdateSlot(slot.id, { caption: e.target.value })}
            placeholder={
              supportsCaption
                ? 'Write a Polaroid caption...'
                : 'Switch to a Polaroid template'
            }
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-400 disabled:opacity-50"
          />
        </div>

        {/* Duplex Back-Side Note */}
        {(doubleSidedBackPages || templateId === 'postcard') && (
          <div className="space-y-1.5 border-t border-zinc-800/80 pt-4">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
              Back-Side Note / Message
            </label>
            <textarea
              rows={2}
              maxLength={140}
              value={slot.backNote ?? ''}
              onChange={(e) =>
                onUpdateSlot(slot.id, { backNote: e.target.value })
              }
              placeholder="Note printed on mirrored back sheet..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-400 resize-none"
            />
          </div>
        )}

        {/* Per-slot Calendar Role Override */}
        {isCalendarTemplate(templateId) && (
          <div className="space-y-2 border-t border-zinc-800/80 pt-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
              Calendar Card Style
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'auto', label: 'Default' },
                  { id: 'cover', label: 'Cover' },
                  { id: 'month', label: 'Month' },
                ] as const
              ).map((role) => {
                const active = (slot.calendarRoleOverride ?? 'auto') === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() =>
                      onUpdateSlot(slot.id, { calendarRoleOverride: role.id })
                    }
                    className={`py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Slot Actions & Batch Style */}
        <div className="space-y-2 border-t border-zinc-800/80 pt-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
            Slot Actions
          </span>

          <button
            type="button"
            disabled={totalSlots < 2}
            onClick={() => onApplyStyleToAll(slot.id)}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 hover:bg-amber-400/20 disabled:opacity-40 py-1.5 text-xs font-medium text-amber-200 cursor-pointer disabled:cursor-not-allowed"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Apply Filter & Mask to All</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onDuplicateSlot(slot.id)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 py-2 text-xs font-medium text-zinc-200 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-amber-400" />
              <span>Duplicate</span>
            </button>

            <button
              type="button"
              onClick={() => onFillSheetWithSlot(slot.id)}
              disabled={perPage <= 1}
              title="Fill a full sheet with copies of this photo"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 py-2 text-xs font-medium text-zinc-200 cursor-pointer disabled:cursor-not-allowed"
            >
              <Grid className="h-3.5 w-3.5 text-amber-400" />
              <span>Fill Sheet ({perPage}×)</span>
            </button>

            <button
              type="button"
              onClick={() => onStartSwap(slot.id)}
              disabled={totalSlots < 2}
              className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isSwapActive
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-cyan-400" />
              <span>Swap Photo</span>
            </button>

            <button
              type="button"
              onClick={() => onDeleteSlot(slot.id)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 py-2 text-xs font-medium text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
