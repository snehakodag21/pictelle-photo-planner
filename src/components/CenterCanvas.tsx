import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Eye,
  Maximize2,
  Sliders,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PAPER_PRESETS } from '../constants/presets';
import type {
  PageLayout,
  PhotoAsset,
  PrintSlot,
  SheetLayoutSummary,
  StudioSettings,
} from '../types/studio';
import {
  buildSubPhotoPlacements,
  getContrastingCaptionColor,
  getPageSlotIndices,
} from '../utils/layoutEngine';
import {
  getDefaultCalendarVariant,
  isCalendarTemplate,
  isPhotoFreeTemplate,
} from '../utils/calendarMath';
import { isDailyHabitsTemplate } from '../utils/dailyHabits';
import { isAlbumSamplesTemplate } from '../utils/albumSamples';
import {
  isPhotoAlbumTemplate,
  resolveEffectiveAlbumPages,
} from '../utils/photoAlbum';
import {
  isBlueGinghamVariant,
  isPinkBowThemeActive,
  resolveCardGinghamVariant,
} from '../utils/pinkBowTheme';
import { AlbumPageCard } from './AlbumPageCard';
import { CalendarCardOverlay } from './CalendarCardOverlay';
import {
  GinghamCardDecorationsSvg,
  PinkGinghamPolaroidFrameSvg,
} from './PinkBowThemeArtwork';
import { SlotPreviewCard } from './SlotPreviewCard';

interface CenterCanvasProps {
  className?: string;
  settings: StudioSettings;
  layout: SheetLayoutSummary;
  pages: PageLayout[];
  slots: PrintSlot[];
  assets: Record<string, PhotoAsset>;
  selectedSlotId: string | null;
  selectedSlotIndex: number;
  swapSourceSlotId: string | null;
  onSelectSlot: (slotId: string | null) => void;
  onCancelSwap: () => void;
  onUpdateSlotPan: (slotId: string, panX: number, panY: number) => void;
  onDropFiles: (files: FileList | File[]) => void;
  onTriggerFilePicker: () => void;
  onLoadSamples: () => void;
  onDeletePage: (page: PageLayout) => void;
  onOpenMobileEditor?: () => void;
  onSelectAlbumPage?: (albumPageIndex: number) => void;
}

export const CenterCanvas: React.FC<CenterCanvasProps> = ({
  className = '',
  settings,
  layout,
  pages,
  slots,
  assets,
  selectedSlotId,
  selectedSlotIndex,
  swapSourceSlotId,
  onSelectSlot,
  onCancelSwap,
  onUpdateSlotPan,
  onDropFiles,
  onTriggerFilePicker,
  onLoadSamples,
  onDeletePage,
  onOpenMobileEditor,
  onSelectAlbumPage,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [fitPxPerMm, setFitPxPerMm] = useState<number>(2.4);
  const [showMargins, setShowMargins] = useState<boolean>(true);
  const [isDraggingFiles, setIsDraggingFiles] = useState<boolean>(false);

  // Automatically compute ideal base px/mm so sheet fits comfortably in center viewport
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateFit = () => {
      const isNarrow = el.clientWidth < 640;
      const horizPad = isNarrow ? 28 : 96;
      const vertPad = isNarrow ? 110 : 130;
      const availW = Math.max(200, el.clientWidth - horizPad);
      const availH = Math.max(220, el.clientHeight - vertPad);
      const scaleW = availW / layout.pageWidthMm;
      const scaleH = availH / layout.pageHeightMm;
      setFitPxPerMm(Math.max(0.65, Math.min(4.2, Math.min(scaleW, scaleH))));
    };

    updateFit();
    const ro = new ResizeObserver(updateFit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout.pageWidthMm, layout.pageHeightMm]);

  const pxPerMm = fitPxPerMm * zoomScale;
  const pageWidthPx = layout.pageWidthMm * pxPerMm;
  const pageHeightPx = layout.pageHeightMm * pxPerMm;
  const captionColorHex = getContrastingCaptionColor(
    settings.frameColorHex,
    settings.captionColorMode
  );
  const paperPreset = PAPER_PRESETS[settings.paperSize];
  const isPhotoFree = isPhotoFreeTemplate(settings.templateId);
  const isDailyHabits = isDailyHabitsTemplate(settings.templateId);
  const isAlbumSamples = isAlbumSamplesTemplate(settings.templateId);
  const isBuiltInTemplate = isPhotoFree || isDailyHabits || isAlbumSamples;
  const isBooth =
    settings.templateId === 'photobooth-3' || settings.templateId === 'photobooth-4';
  const isIdTemplate = settings.templateId.startsWith('id-passport');
  const isPhotoAlbum = isPhotoAlbumTemplate(settings.templateId);
  const isPinkBow =
    isPinkBowThemeActive(settings) &&
    !isCalendarTemplate(settings.templateId) &&
    !isDailyHabits &&
    !isAlbumSamples &&
    !isPhotoAlbum &&
    !isBooth &&
    !isIdTemplate;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    if (!isBuiltInTemplate && e.dataTransfer.files?.length) {
      onDropFiles(e.dataTransfer.files);
    }
  };

  return (
    <main
      ref={viewportRef}
      onClick={() => onSelectSlot(null)}
      onDragOver={(e) => {
        if (!isBuiltInTemplate && e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDraggingFiles(true);
        }
      }}
      onDragLeave={() => setIsDraggingFiles(false)}
      onDrop={handleDrop}
      className={`flex-1 relative studio-grid-bg overflow-auto flex flex-col items-center min-w-0 ${className}`}
    >
      {/* Floating Top Canvas Toolbar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="sticky top-2.5 sm:top-3 z-30 mt-2.5 sm:mt-3 max-w-[calc(100%-1.5rem)] overflow-x-auto flex items-center gap-1.5 sm:gap-2 rounded-xl border border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md px-2.5 sm:px-3 py-1.5 shadow-xl"
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
            title="Zoom out"
            className="p-1.5 rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="text-xs font-mono text-zinc-200 w-12 text-center">
            {Math.round(zoomScale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
            title="Zoom in"
            className="p-1.5 rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomScale(1)}
            title="Fit sheet to screen"
            className="px-2 py-1 rounded-lg text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Fit</span>
          </button>
        </div>

        <div className="h-4 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={() => setShowMargins((v) => !v)}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            showMargins
              ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 border border-transparent'
          }`}
        >
          <Eye className="h-3 w-3" />
          <span>Margins</span>
        </button>

        {pages.length > 1 && (
          <>
            <div className="h-4 w-px bg-zinc-800" />
            <div className="flex items-center gap-1">
              {pages.map((p) => (
                <a
                  key={p.pageIndex}
                  href={`#sheet-page-${p.pageIndex + 1}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document
                      .getElementById(`sheet-page-${p.pageIndex + 1}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800"
                >
                  P{p.pageIndex + 1}
                </a>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Swap Mode Banner */}
      {swapSourceSlotId && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="sticky top-15 z-30 mt-2 flex items-center gap-3 rounded-xl border border-cyan-400/50 bg-cyan-950/90 backdrop-blur px-4 py-2 text-xs text-cyan-100 shadow-lg"
        >
          <ArrowLeftRight className="h-4 w-4 text-cyan-400" />
          <span>Click any other photo on any page to swap positions</span>
          <button
            type="button"
            onClick={onCancelSwap}
            className="ml-2 rounded-md bg-cyan-400/20 hover:bg-cyan-400/30 px-2 py-0.5 text-[11px] font-semibold text-cyan-200 flex items-center gap-1 cursor-pointer"
          >
            <X className="h-3 w-3" />
            Cancel
          </button>
        </div>
      )}

      {/* Drag-and-drop Overlay */}
      {isDraggingFiles && (
        <div className="pointer-events-none fixed inset-0 z-40 bg-amber-500/10 border-4 border-dashed border-amber-400 flex items-center justify-center">
          <div className="rounded-2xl bg-zinc-950/95 border border-amber-400/60 px-6 py-4 text-center shadow-2xl">
            <UploadCloud className="h-8 w-8 text-amber-400 mx-auto mb-2" />
            <div className="text-sm font-semibold text-zinc-100">
              Drop photos to add to print sheets
            </div>
          </div>
        </div>
      )}

      {/* Pages Stack */}
      <div className="py-5 sm:py-8 px-3 sm:px-6 flex flex-col items-center gap-6 sm:gap-10 w-full">
        {!layout.fitsOnPage ? (
          <div className="my-16 max-w-md rounded-2xl border border-rose-500/30 bg-zinc-900/90 p-6 text-center shadow-xl">
            <div className="text-sm font-semibold text-rose-300 mb-1">
              Template Exceeds Paper Area
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">{layout.errorReason}</p>
          </div>
        ) : (
          pages.map((page) => {
            const pageSlotCount = getPageSlotIndices(page, slots.length).length;
            const canDeletePage =
              !isBuiltInTemplate &&
              slots.length > 0 &&
              pageSlotCount > 0 &&
              page.side === 'front';

            return (
            <div
              key={page.pageIndex}
              id={`sheet-page-${page.pageIndex + 1}`}
              className="flex flex-col items-center"
            >
              {/* Sheet Meta Header */}
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 w-full text-[11px] text-zinc-400 px-1">
                <span className="font-medium text-zinc-300 flex items-center gap-2">
                  <span>
                    Page {page.pageIndex + 1} of {pages.length}
                  </span>
                  {settings.doubleSidedBackPages && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        page.side === 'back'
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {page.side === 'back' ? 'Back (Mirrored Duplex)' : 'Front'}
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-zinc-500">
                    {paperPreset.name} · {layout.pageWidthMm.toFixed(1)} ×{' '}
                    {layout.pageHeightMm.toFixed(1)} mm
                  </span>
                  {canDeletePage && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePage(page);
                      }}
                      title={
                        settings.doubleSidedBackPages
                          ? `Delete sheet ${page.frontPageNumber} (${pageSlotCount} ${
                              pageSlotCount === 1 ? 'photo' : 'photos'
                            }, front & back)`
                          : `Delete page ${page.frontPageNumber} (${pageSlotCount} ${
                              pageSlotCount === 1 ? 'photo' : 'photos'
                            })`
                      }
                      aria-label={`Delete page ${page.frontPageNumber}`}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-0.5 text-[10px] font-medium text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>
                        {settings.doubleSidedBackPages ? 'Delete Sheet' : 'Delete Page'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Paper Sheet Surface */}
              <div
                style={{
                  width: `${pageWidthPx}px`,
                  height: `${pageHeightPx}px`,
                }}
                className="relative bg-white shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)] ring-1 ring-white/10 overflow-hidden"
              >
                {/* Printable Margin Guide (Preview-only) */}
                {showMargins && settings.marginMm > 0 && (
                  <div
                    style={{
                      left: `${settings.marginMm * pxPerMm}px`,
                      top: `${settings.marginMm * pxPerMm}px`,
                      width: `${layout.usableWidthMm * pxPerMm}px`,
                      height: `${layout.usableHeightMm * pxPerMm}px`,
                    }}
                    className="pointer-events-none absolute border border-dashed border-sky-400/50 z-20"
                  />
                )}

                {/* Empty Sheet Template Blueprint Preview */}
                {slots.length === 0 && (
                  <>
                    {layout.cellPositions.map((cell, idx) => {
                      const isCal = isCalendarTemplate(settings.templateId);
                      const calBg =
                        settings.frameColorHex.toLowerCase() === '#ffffff' &&
                        settings.calendarConfig.useTemplateCreamBg
                          ? '#FAF6EC'
                          : settings.frameColorHex;

                      if (isCal) {
                        const variant = getDefaultCalendarVariant(settings.templateId);
                        const totalMonth =
                          settings.calendarConfig.startMonth +
                          (settings.calendarConfig.autoAdvanceMonths ? idx : 0);
                        const yr =
                          settings.calendarConfig.year + Math.floor(totalMonth / 12);
                        const mo = ((totalMonth % 12) + 12) % 12;

                        return (
                          <div
                            key={idx}
                            style={{
                              left: `${cell.xMm * pxPerMm}px`,
                              top: `${cell.yMm * pxPerMm}px`,
                              width: `${cell.cardWidthMm * pxPerMm}px`,
                              height: `${cell.cardHeightMm * pxPerMm}px`,
                            }}
                            className="absolute border border-dashed border-zinc-300 opacity-75"
                          >
                            <CalendarCardOverlay
                              variant={variant}
                              year={yr}
                              monthIndex={mo}
                              cardWidthPx={cell.cardWidthMm * pxPerMm}
                              cardHeightPx={cell.cardHeightMm * pxPerMm}
                              bgColorHex={calBg}
                              config={settings.calendarConfig}
                            />
                          </div>
                        );
                      }

                      const subCells = buildSubPhotoPlacements(
                        settings.templateId,
                        cell,
                        idx * layout.cardGeometry.groupSize
                      );

                      if (isPhotoAlbum) {
                        const albumPages = resolveEffectiveAlbumPages(settings, 0);
                        const albumPage = albumPages[idx] ?? albumPages[0];
                        return (
                          <div
                            key={idx}
                            style={{
                              left: `${cell.xMm * pxPerMm}px`,
                              top: `${cell.yMm * pxPerMm}px`,
                              width: `${cell.cardWidthMm * pxPerMm}px`,
                              height: `${cell.cardHeightMm * pxPerMm}px`,
                            }}
                            className="absolute border border-dashed border-zinc-300 opacity-85"
                          >
                            <AlbumPageCard
                              page={albumPage}
                              cardWidthPx={cell.cardWidthMm * pxPerMm}
                              cardHeightPx={cell.cardHeightMm * pxPerMm}
                              baseSlotIndex={0}
                              allSlots={[]}
                              pxPerMm={pxPerMm}
                              renderPhotoWindow={({ slotIndex, leftPx, topPx, widthPx, heightPx }) => (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onTriggerFilePicker();
                                  }}
                                  style={{
                                    left: `${leftPx}px`,
                                    top: `${topPx}px`,
                                    width: `${widthPx}px`,
                                    height: `${heightPx}px`,
                                  }}
                                  className="absolute bg-zinc-200/80 border border-dashed border-zinc-400/80 hover:border-amber-500 flex items-center justify-center text-[10px] font-medium text-zinc-500 cursor-pointer"
                                >
                                  + #{slotIndex + 1}
                                </button>
                              )}
                            />
                          </div>
                        );
                      }

                      if (isPinkBow) {
                        const cardW = cell.cardWidthMm * pxPerMm;
                        const cardH = cell.cardHeightMm * pxPerMm;
                        const photoLeft = (cell.photoXMm - cell.xMm) * pxPerMm;
                        const photoTop = (cell.photoYMm - cell.yMm) * pxPerMm;
                        const photoW = cell.photoWidthMm * pxPerMm;
                        const photoH = cell.photoHeightMm * pxPerMm;
                        const cap = cell.captionAreaMm;
                        const borderBottomPx = cap
                          ? (cell.rotatedOnSheet ? cap.widthMm : cap.heightMm) * pxPerMm
                          : cardH * 0.2;
                        const variant = resolveCardGinghamVariant(settings, idx);
                        const isBlue = isBlueGinghamVariant(variant);

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onTriggerFilePicker();
                            }}
                            title={`Click to add photo for slot #${idx + 1}`}
                            style={{
                              left: `${cell.xMm * pxPerMm}px`,
                              top: `${cell.yMm * pxPerMm}px`,
                              width: `${cardW}px`,
                              height: `${cardH}px`,
                            }}
                            className={`absolute text-left cursor-pointer group z-10 transition-shadow ${
                              isBlue
                                ? 'hover:ring-2 hover:ring-sky-400/70'
                                : 'hover:ring-2 hover:ring-rose-400/70'
                            }`}
                          >
                            <PinkGinghamPolaroidFrameSvg
                              cardWidthPx={cardW}
                              cardHeightPx={cardH}
                              photoLeftPx={photoLeft}
                              photoTopPx={photoTop}
                              photoWidthPx={photoW}
                              photoHeightPx={photoH}
                              variant={variant}
                            />
                            <div
                              style={{
                                left: `${photoLeft}px`,
                                top: `${photoTop}px`,
                                width: `${photoW}px`,
                                height: `${photoH}px`,
                              }}
                              className={`absolute flex items-center justify-center text-[10px] font-medium transition-colors ${
                                isBlue
                                  ? 'text-sky-300 group-hover:text-sky-500'
                                  : 'text-rose-300 group-hover:text-rose-500'
                              }`}
                            >
                              + #{idx + 1}
                            </div>
                            <GinghamCardDecorationsSvg
                              variant={variant}
                              cardWidthPx={cardW}
                              cardHeightPx={cardH}
                              borderBottomPx={borderBottomPx}
                              rotatedOnSheet={cell.rotatedOnSheet}
                            />
                          </button>
                        );
                      }

                      return (
                        <div
                          key={idx}
                          style={{
                            left: `${cell.xMm * pxPerMm}px`,
                            top: `${cell.yMm * pxPerMm}px`,
                            width: `${cell.cardWidthMm * pxPerMm}px`,
                            height: `${cell.cardHeightMm * pxPerMm}px`,
                            backgroundColor: settings.frameColorHex,
                          }}
                          className="absolute border border-dashed border-zinc-300"
                        >
                          {subCells.map((sc) => (
                            <div
                              key={sc.subIndex}
                              style={{
                                left: `${(sc.photoXMm - cell.xMm) * pxPerMm}px`,
                                top: `${(sc.photoYMm - cell.yMm) * pxPerMm}px`,
                                width: `${sc.photoWidthMm * pxPerMm}px`,
                                height: `${sc.photoHeightMm * pxPerMm}px`,
                              }}
                              className="absolute bg-zinc-100 border border-dashed border-zinc-300 flex items-center justify-center text-[10px] font-medium text-zinc-400"
                            >
                              Slot #{sc.slotIndex + 1}
                            </div>
                          ))}
                        </div>
                      );
                    })}

                    {/* Empty State Call-to-Action Overlay */}
                    {isPinkBow ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-x-0 bottom-3 flex justify-center px-3 z-30 pointer-events-none"
                      >
                        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-full bg-zinc-950/88 backdrop-blur-md border border-rose-300/35 px-3.5 py-1.5 shadow-2xl">
                          <span className="text-[11px] font-medium text-rose-100">
                            {layout.perPage} themed slots ready
                          </span>
                          <button
                            type="button"
                            onClick={onTriggerFilePicker}
                            className="rounded-full bg-rose-300 hover:bg-rose-200 text-zinc-950 font-semibold text-[11px] px-3 py-1 cursor-pointer"
                          >
                            Upload Photos
                          </button>
                          <button
                            type="button"
                            onClick={onLoadSamples}
                            className="rounded-full border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-medium text-[11px] px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3 text-rose-300" />
                            Samples
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-0 flex items-center justify-center p-4 z-30 pointer-events-none"
                      >
                        <div className="pointer-events-auto max-w-xs rounded-2xl bg-zinc-950/90 backdrop-blur-md border border-zinc-800 p-5 text-center shadow-2xl">
                          <UploadCloud className="h-7 w-7 text-amber-400 mx-auto mb-2" />
                          <h3 className="text-sm font-semibold text-zinc-100">
                            Ready to arrange your prints
                          </h3>
                          <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                            This {paperPreset.name} sheet fits{' '}
                            <strong className="text-zinc-200">{layout.perPage}</strong> prints
                            per page. Drop photos here or try sample prints.
                          </p>
                          <div className="mt-3.5 flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={onTriggerFilePicker}
                              className="rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs px-3 py-1.5 cursor-pointer"
                            >
                              Upload Photos
                            </button>
                            <button
                              type="button"
                              onClick={onLoadSamples}
                              className="rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-medium text-xs px-3 py-1.5 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="h-3 w-3 text-amber-400" />
                              Samples
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Placed Interactive Photo Slots */}
                {page.slots.map((placed) => (
                  <SlotPreviewCard
                    key={`${page.side}-${placed.cardIndex}`}
                    placed={placed}
                    side={page.side}
                    allSlots={slots}
                    settings={settings}
                    assets={assets}
                    pxPerMm={pxPerMm}
                    captionColorHex={captionColorHex}
                    selectedSlotId={selectedSlotId}
                    swapSourceSlotId={swapSourceSlotId}
                    onSelectSlot={(id) => onSelectSlot(id)}
                    onUpdatePan={(id, px, py) => onUpdateSlotPan(id, px, py)}
                    onSelectAlbumPage={onSelectAlbumPage}
                    onTriggerFilePicker={onTriggerFilePicker}
                  />
                ))}

                {/* Remaining Empty Pink Bow Theme Slots on Partially Filled Front Pages (Preview-only) */}
                {isPinkBow &&
                  page.side === 'front' &&
                  slots.length > 0 &&
                  page.slots.length < layout.cellPositions.length &&
                  layout.cellPositions.slice(page.slots.length).map((cell, offset) => {
                    const cardIdx =
                      (page.frontPageNumber - 1) * layout.perPage +
                      page.slots.length +
                      offset;
                    const slotNum = cardIdx + 1;
                    const cardW = cell.cardWidthMm * pxPerMm;
                    const cardH = cell.cardHeightMm * pxPerMm;
                    const photoLeft = (cell.photoXMm - cell.xMm) * pxPerMm;
                    const photoTop = (cell.photoYMm - cell.yMm) * pxPerMm;
                    const photoW = cell.photoWidthMm * pxPerMm;
                    const photoH = cell.photoHeightMm * pxPerMm;
                    const cap = cell.captionAreaMm;
                    const borderBottomPx = cap
                      ? (cell.rotatedOnSheet ? cap.widthMm : cap.heightMm) * pxPerMm
                      : cardH * 0.2;
                    const variant = resolveCardGinghamVariant(settings, cardIdx);
                    const isBlue = isBlueGinghamVariant(variant);

                    return (
                      <button
                        key={`empty-pink-${slotNum}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTriggerFilePicker();
                        }}
                        title={`Add photo for slot #${slotNum}`}
                        style={{
                          left: `${cell.xMm * pxPerMm}px`,
                          top: `${cell.yMm * pxPerMm}px`,
                          width: `${cardW}px`,
                          height: `${cardH}px`,
                        }}
                        className="absolute opacity-80 hover:opacity-100 cursor-pointer group z-10 transition-opacity"
                      >
                        <PinkGinghamPolaroidFrameSvg
                          cardWidthPx={cardW}
                          cardHeightPx={cardH}
                          photoLeftPx={photoLeft}
                          photoTopPx={photoTop}
                          photoWidthPx={photoW}
                          photoHeightPx={photoH}
                          variant={variant}
                        />
                        <div
                          style={{
                            left: `${photoLeft}px`,
                            top: `${photoTop}px`,
                            width: `${photoW}px`,
                            height: `${photoH}px`,
                          }}
                          className={`absolute flex items-center justify-center text-[10px] font-medium transition-colors ${
                            isBlue
                              ? 'text-sky-300 group-hover:text-sky-500'
                              : 'text-rose-300 group-hover:text-rose-500'
                          }`}
                        >
                          + Add Photo
                        </div>
                        <GinghamCardDecorationsSvg
                          variant={variant}
                          cardWidthPx={cardW}
                          cardHeightPx={cardH}
                          borderBottomPx={borderBottomPx}
                          rotatedOnSheet={cell.rotatedOnSheet}
                        />
                      </button>
                    );
                  })}

                {/* Cut-lines & Crop Marks Overlay (Matches PDF Vector Output) */}
                {settings.cutGuides !== 'none' && (
                  <svg
                    width={pageWidthPx}
                    height={pageHeightPx}
                    viewBox={`0 0 ${layout.pageWidthMm} ${layout.pageHeightMm}`}
                    className="pointer-events-none absolute inset-0 z-25"
                  >
                    {(slots.length > 0 ? page.slots : layout.cellPositions).map((s, idx) => {
                      if (settings.cutGuides === 'dashed-lines') {
                        return (
                          <rect
                            key={idx}
                            x={s.xMm}
                            y={s.yMm}
                            width={s.cardWidthMm}
                            height={s.cardHeightMm}
                            fill="none"
                            stroke="#a1a1aa"
                            strokeWidth={0.22}
                            strokeDasharray="1.2 1.2"
                          />
                        );
                      }

                      const tick = 3.2;
                      const off = 0.8;
                      const l = s.xMm;
                      const r = s.xMm + s.cardWidthMm;
                      const t = s.yMm;
                      const b = s.yMm + s.cardHeightMm;

                      return (
                        <g key={idx} stroke="#71717a" strokeWidth={0.22}>
                          {/* Top-left */}
                          <line x1={l - off - tick} y1={t} x2={l - off} y2={t} />
                          <line x1={l} y1={t - off - tick} x2={l} y2={t - off} />
                          {/* Top-right */}
                          <line x1={r + off} y1={t} x2={r + off + tick} y2={t} />
                          <line x1={r} y1={t - off - tick} x2={r} y2={t - off} />
                          {/* Bottom-left */}
                          <line x1={l - off - tick} y1={b} x2={l - off} y2={b} />
                          <line x1={l} y1={b + off} x2={l} y2={b + off + tick} />
                          {/* Bottom-right */}
                          <line x1={r + off} y1={b} x2={r + off + tick} y2={b} />
                          <line x1={r} y1={b + off} x2={r} y2={b + off + tick} />
                        </g>
                      );
                    })}
                  </svg>
                )}
              </div>
            </div>
            );
          })
        )}
      </div>

      {/* Mobile Floating Quick Edit Button */}
      {selectedSlotId && selectedSlotIndex >= 0 && onOpenMobileEditor && !swapSourceSlotId && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="lg:hidden sticky bottom-3 z-30 mb-3"
        >
          <button
            type="button"
            onClick={onOpenMobileEditor}
            className="inline-flex items-center gap-2 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs px-4 py-2 shadow-xl shadow-black/50 cursor-pointer"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Edit Slot #{selectedSlotIndex + 1}</span>
          </button>
        </div>
      )}
    </main>
  );
};
