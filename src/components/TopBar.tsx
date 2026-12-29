import React from 'react';
import {
  Download,
  FileImage,
  Layers,
  Loader2,
  Printer,
} from 'lucide-react';
import { PAPER_PRESETS } from '../constants/presets';
import type { SheetLayoutSummary, StudioSettings } from '../types/studio';
import { isPhotoFreeTemplate } from '../utils/calendarMath';
import { isDailyHabitsTemplate } from '../utils/dailyHabits';
import { isAlbumSamplesTemplate } from '../utils/albumSamples';
import { DEFAULT_ALBUM_CONFIG, isPhotoAlbumTemplate } from '../utils/photoAlbum';
import type { PdfExportProgress } from '../utils/pdfExporter';

interface TopBarProps {
  settings: StudioSettings;
  onUpdateTitle: (title: string) => void;
  layout: SheetLayoutSummary;
  totalSlots: number;
  totalPages: number;
  isExporting: boolean;
  exportProgress: PdfExportProgress | null;
  onExportPdf: () => void;
  onExportJpgs: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  settings,
  onUpdateTitle,
  layout,
  totalSlots,
  totalPages,
  isExporting,
  exportProgress,
  onExportPdf,
  onExportJpgs,
}) => {
  const paper = PAPER_PRESETS[settings.paperSize];
  const exportDisabled = isExporting || totalSlots === 0 || !layout.fitsOnPage;

  return (
    <header className="h-14 sm:h-15 shrink-0 border-b border-zinc-800/90 bg-zinc-950/95 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 z-30">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
          <Printer className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-zinc-950" strokeWidth={2.3} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-amber-400/90 truncate">
              Pictelle Studio
            </span>
            <span className="text-zinc-700 hidden sm:inline">·</span>
            <span className="text-[11px] text-zinc-400 hidden sm:inline">
              300 DPI Print Studio
            </span>
          </div>
          <input
            type="text"
            value={settings.projectTitle}
            onChange={(e) => onUpdateTitle(e.target.value)}
            aria-label="Project title"
            placeholder="Untitled Print Sheet"
            className="bg-transparent text-xs sm:text-sm font-semibold text-zinc-100 focus:outline-none focus:bg-zinc-900/80 rounded px-1.5 -ml-1.5 py-0.5 w-28 sm:w-52 md:w-64 truncate border border-transparent focus:border-zinc-700 transition-colors"
          />
        </div>
      </div>

      {/* Compact mobile summary pill */}
      <div className="flex md:hidden items-center gap-1 rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1 text-[10px] text-zinc-300 shrink-0">
        <span className="font-semibold text-zinc-100">{paper.name}</span>
        <span className="text-zinc-600">·</span>
        <span>{totalPages}p</span>
      </div>

      {/* Full desktop summary pills */}
      <div className="hidden md:flex items-center gap-2 text-xs">
        <div className="flex items-center gap-1.5 rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-zinc-300">
          <span className="font-medium text-zinc-100">{paper.name}</span>
          <span className="text-zinc-500">·</span>
          <span className="capitalize text-zinc-400">{settings.orientation}</span>
          <span className="text-zinc-600 text-[11px]">
            ({layout.pageWidthMm.toFixed(0)}×{layout.pageHeightMm.toFixed(0)} mm)
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-zinc-300">
          <Layers className="h-3.5 w-3.5 text-amber-400" />
          {layout.fitsOnPage ? (
            <>
              <span className="font-semibold text-zinc-100">
                {totalPages} {totalPages === 1 ? 'page' : 'pages'}
              </span>
              <span className="text-zinc-500">·</span>
              <span className="text-zinc-400">
                {totalSlots}{' '}
                {isPhotoFreeTemplate(settings.templateId)
                  ? totalSlots === 1
                    ? 'card'
                    : 'cards'
                  : isDailyHabitsTemplate(settings.templateId) ||
                      isAlbumSamplesTemplate(settings.templateId)
                    ? totalSlots === 1
                      ? 'sheet'
                      : 'sheets'
                    : totalSlots === 1
                      ? 'photo'
                      : 'photos'}{' '}
                ({layout.perPage}/sheet)
              </span>
            </>
          ) : (
            <span className="text-rose-400 font-medium">Does not fit</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {(() => {
          const isLosslessAlbumPng =
            isPhotoAlbumTemplate(settings.templateId) &&
            (settings.albumConfig?.printFormat ?? DEFAULT_ALBUM_CONFIG.printFormat) ===
              'lossless-png';
          return (
            <button
              type="button"
              onClick={onExportJpgs}
              disabled={exportDisabled}
              title={
                isLosslessAlbumPng
                  ? 'Export 300 DPI Lossless PNG sheets'
                  : 'Export 300 DPI JPG sheets for photo kiosks'
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-zinc-200 font-medium text-xs px-2.5 sm:px-3 py-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <FileImage className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline md:hidden">
                {isLosslessAlbumPng ? 'PNG' : 'JPG'}
              </span>
              <span className="hidden md:inline">
                {isLosslessAlbumPng ? '300 DPI PNG' : '300 DPI JPG'}
              </span>
            </button>
          );
        })()}

        <button
          type="button"
          onClick={onExportPdf}
          disabled={exportDisabled}
          className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-xs sm:text-sm px-3 sm:px-4 py-2 shadow-lg shadow-amber-500/15 transition-all cursor-pointer disabled:cursor-not-allowed active:scale-[0.99]"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>
                {exportProgress
                  ? `${exportProgress.completedSlots}/${exportProgress.totalSlots}`
                  : '...'}
              </span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline lg:hidden">Download PDF</span>
              <span className="hidden lg:inline">Download Print-Ready PDF</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
