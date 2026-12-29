import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FolderOpen,
  ImagePlus,
  LayoutGrid,
  Palette,
  RotateCw,
  Ruler,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  UploadCloud,
  Zap,
} from 'lucide-react';
import {
  CAPTION_FONTS,
  FRAME_COLOR_PRESETS,
  PAPER_PRESETS,
  QUICK_START_BUNDLES,
  TEMPLATE_PRESETS,
} from '../constants/presets';
import type {
  CutGuideStyle,
  PaperSizeId,
  SheetLayoutSummary,
  StudioSettings,
  TemplatePreset,
  TemplateStyleId,
  UnitType,
  WashiTapeStyle,
} from '../types/studio';
import { isCalendarTemplate, isPhotoFreeTemplate, MONTH_NAMES } from '../utils/calendarMath';
import {
  DAILY_HABITS_SHEETS,
  DEFAULT_DAILY_HABITS_CONFIG,
  isDailyHabitsTemplate,
} from '../utils/dailyHabits';
import { fromMm, toMm } from '../utils/layoutEngine';
import {
  ALBUM_SAMPLE_SHEETS,
  DEFAULT_ALBUM_SAMPLES_CONFIG,
  isAlbumSamplesTemplate,
} from '../utils/albumSamples';
import { isPhotoAlbumTemplate } from '../utils/photoAlbum';
import {
  GINGHAM_THEME_OPTIONS,
  isPinkBowThemeActive,
} from '../utils/pinkBowTheme';
import { AlbumCustomizerPanel } from './AlbumCustomizerPanel';
import { PinkBowThemeSwatch } from './PinkBowThemeArtwork';

interface LeftSidebarProps {
  className?: string;
  settings: StudioSettings;
  onChangeSettings: (updater: (prev: StudioSettings) => StudioSettings) => void;
  layout: SheetLayoutSummary;
  photoCount: number;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSamples: () => void;
  onClearAllPhotos: () => void;
  onDownloadCalibration: () => void;
  onBuildFullYearCalendar: () => void;
  onBuildFullAlbum: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

type CategoryTab = 'all' | TemplatePreset['category'];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  className = '',
  settings,
  onChangeSettings,
  layout,
  photoCount,
  onUploadFiles,
  onLoadSamples,
  onClearAllPhotos,
  onDownloadCalibration,
  onBuildFullYearCalendar,
  onBuildFullAlbum,
  onExportBackup,
  onImportBackup,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [openStep, setOpenStep] = useState<number | null>(null);
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('all');

  // Holiday highlight mini-form state
  const [hlMonth, setHlMonth] = useState<number>(settings.calendarConfig.startMonth);
  const [hlDay, setHlDay] = useState<number>(14);
  const [hlLabel, setHlLabel] = useState<string>('Special Day');
  const [hlColor, setHlColor] = useState<string>('#F4A29E');

  const isExpanded = (step: number) => openStep === null || openStep === step;

  const activeTemplate = TEMPLATE_PRESETS[settings.templateId];
  const supportsBorderSetting =
    settings.templateId === 'wallet' ||
    settings.templateId === 'album-2x2' ||
    settings.templateId === 'album-3x3' ||
    (settings.templateId === 'custom' && settings.customConfig.frameMode === 'thin-border');

  const filteredTemplates = (Object.keys(TEMPLATE_PRESETS) as TemplateStyleId[]).filter(
    (id) => categoryTab === 'all' || TEMPLATE_PRESETS[id].category === categoryTab
  );

  const handleUnitSwitch = (newUnit: UnitType) => {
    if (newUnit === settings.customConfig.unit) return;
    const mmW = toMm(settings.customConfig.width, settings.customConfig.unit);
    const mmH = toMm(settings.customConfig.height, settings.customConfig.unit);
    onChangeSettings((prev) => ({
      ...prev,
      customConfig: {
        ...prev.customConfig,
        unit: newUnit,
        width: Number(fromMm(mmW, newUnit).toFixed(2)),
        height: Number(fromMm(mmH, newUnit).toFixed(2)),
      },
    }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files?.length) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  const addCalendarHighlight = () => {
    const key = `${hlMonth}-${Math.max(1, Math.min(31, hlDay))}`;
    onChangeSettings((prev) => ({
      ...prev,
      calendarConfig: {
        ...prev.calendarConfig,
        highlights: {
          ...prev.calendarConfig.highlights,
          [key]: { label: hlLabel.trim() || 'Marked', colorHex: hlColor },
        },
      },
    }));
  };

  const removeCalendarHighlight = (key: string) => {
    onChangeSettings((prev) => {
      const next = { ...prev.calendarConfig.highlights };
      delete next[key];
      return {
        ...prev,
        calendarConfig: { ...prev.calendarConfig, highlights: next },
      };
    });
  };

  const highlightEntries = Object.entries(settings.calendarConfig.highlights);

  return (
    <aside
      className={`w-full lg:w-[348px] shrink-0 border-r border-zinc-800/90 bg-zinc-950 flex flex-col h-full overflow-y-auto select-none ${className}`}
    >
      {/* Quick Start Presets Strip */}
      <div className="shrink-0 px-4 py-2.5 border-b border-zinc-800/80 bg-zinc-900/35">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
          <Zap className="h-3 w-3 text-amber-400" />
          <span>Quick Start Presets</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {QUICK_START_BUNDLES.map((bundle) => (
            <button
              key={bundle.id}
              type="button"
              title={bundle.description}
              onClick={() =>
                onChangeSettings((prev) => ({ ...prev, ...bundle.patch }))
              }
              className="shrink-0 rounded-md border border-zinc-800 bg-zinc-900 hover:border-amber-400/70 hover:text-amber-200 px-2 py-1 text-[10px] font-medium text-zinc-300 transition-colors cursor-pointer"
            >
              {bundle.name}
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: Paper Size & Margins */}
      <SectionBlock
        step={1}
        title="Paper Size & Margins"
        icon={<Ruler className="h-4 w-4 text-amber-400" />}
        expanded={isExpanded(1)}
        onToggle={() => setOpenStep(openStep === 1 ? null : 1)}
      >
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(PAPER_PRESETS) as PaperSizeId[]).map((id) => {
            const p = PAPER_PRESETS[id];
            const active = settings.paperSize === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() =>
                  onChangeSettings((prev) => ({ ...prev, paperSize: id }))
                }
                className={`text-left rounded-lg border px-2.5 py-2 transition-all cursor-pointer ${
                  id === 'letter' ? 'col-span-2' : ''
                } ${
                  active
                    ? 'border-amber-400/80 bg-amber-400/10 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{p.name}</span>
                  {active && <Check className="h-3.5 w-3.5 text-amber-400" />}
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">{p.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Orientation Toggle */}
        <div className="mt-3">
          <label className="text-[11px] font-medium text-zinc-400 block mb-1.5">
            Orientation
          </label>
          <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
            {(['portrait', 'landscape'] as const).map((orient) => (
              <button
                key={orient}
                type="button"
                onClick={() =>
                  onChangeSettings((prev) => ({ ...prev, orientation: orient }))
                }
                className={`py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                  settings.orientation === orient
                    ? 'bg-zinc-800 text-amber-300 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {orient}
              </button>
            ))}
          </div>
        </div>

        {/* Margins, Spacing & Bleed */}
        <div className="mt-3 space-y-2.5">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-zinc-400">Page Margin</span>
              <span className="font-mono text-zinc-200">{settings.marginMm} mm</span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={settings.marginMm}
              onChange={(e) =>
                onChangeSettings((prev) => ({
                  ...prev,
                  marginMm: Number(e.target.value),
                }))
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-zinc-400">Spacing / Gap</span>
              <span className="font-mono text-zinc-200">{settings.gapMm} mm</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={settings.gapMm}
              onChange={(e) =>
                onChangeSettings((prev) => ({
                  ...prev,
                  gapMm: Number(e.target.value),
                }))
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-zinc-400">Print Bleed Extension</span>
              <span className="font-mono text-zinc-200">{settings.bleedMm} mm</span>
            </div>
            <input
              type="range"
              min={0}
              max={3}
              step={0.5}
              value={settings.bleedMm}
              onChange={(e) =>
                onChangeSettings((prev) => ({
                  ...prev,
                  bleedMm: Number(e.target.value),
                }))
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Live Auto-Layout Fit Summary */}
        <div
          className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
            layout.fitsOnPage
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          {layout.fitsOnPage ? (
            <div className="flex items-center justify-between">
              <span>
                Fits <strong>{layout.perPage}</strong> per sheet ({layout.cols}×{layout.rows})
              </span>
              <span className="text-[10px] font-mono text-emerald-300/80">
                {layout.cardGeometry.cardWidthMm.toFixed(0)}×
                {layout.cardGeometry.cardHeightMm.toFixed(0)}mm
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <span className="text-[11px] leading-relaxed">{layout.errorReason}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onDownloadCalibration}
          className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-amber-400" />
          <span>Download Printer Calibration Sheet</span>
        </button>
      </SectionBlock>

      {/* STEP 2: Template & Frame Style */}
      <SectionBlock
        step={2}
        title="Template & Frame Style"
        icon={<LayoutGrid className="h-4 w-4 text-amber-400" />}
        expanded={isExpanded(2)}
        onToggle={() => setOpenStep(openStep === 2 ? null : 2)}
      >
        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1 mb-2.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'polaroid', label: 'Polaroid' },
              { id: 'album', label: 'Album' },
              { id: 'booth', label: 'Booth' },
              { id: 'calendar', label: 'Calendar' },
              { id: 'planner', label: 'Habits' },
              { id: 'utility', label: 'ID & Custom' },
            ] as { id: CategoryTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryTab(tab.id)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-medium border cursor-pointer ${
                categoryTab === tab.id
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {filteredTemplates.map((id) => {
            const tpl = TEMPLATE_PRESETS[id];
            const active = settings.templateId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() =>
                  onChangeSettings((prev) => ({
                    ...prev,
                    templateId: id,
                    frameTheme:
                      id === 'pink-bow-polaroid'
                        ? 'pink-bow-gingham'
                        : prev.templateId === 'pink-bow-polaroid'
                          ? 'solid'
                          : prev.frameTheme,
                  }))
                }
                className={`w-full text-left rounded-lg border px-2.5 py-2 transition-all cursor-pointer ${
                  active
                    ? 'border-amber-400/80 bg-amber-400/10'
                    : 'border-zinc-800/90 bg-zinc-900/50 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      active ? 'text-amber-200' : 'text-zinc-200'
                    }`}
                  >
                    {tpl.name}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                    {tpl.badge}
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 mt-0.5 leading-snug">
                  {tpl.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Photo Booth Footer Input */}
        {(settings.templateId === 'photobooth-3' ||
          settings.templateId === 'photobooth-4') && (
          <div className="mt-3">
            <label className="text-[10px] text-zinc-400 block mb-1">
              Booth Strip Footer Text
            </label>
            <input
              type="text"
              maxLength={32}
              value={settings.boothFooterText}
              onChange={(e) =>
                onChangeSettings((prev) => ({
                  ...prev,
                  boothFooterText: e.target.value,
                }))
              }
              placeholder="PICTELLE BOOTH · 2026"
              className="w-full rounded-md bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
            />
          </div>
        )}

        {/* ID / Passport Face Guide Toggle */}
        {settings.templateId.startsWith('id-passport') && (
          <label className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-2.5 py-2 cursor-pointer">
            <div>
              <div className="text-[11px] font-medium text-zinc-200">
                Face alignment guide
              </div>
              <div className="text-[10px] text-zinc-500">
                Preview-only oval & eye line (not printed)
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showIdFaceGuide}
              onChange={(e) =>
                onChangeSettings((prev) => ({
                  ...prev,
                  showIdFaceGuide: e.target.checked,
                }))
              }
              className="accent-amber-400 h-4 w-4 cursor-pointer"
            />
          </label>
        )}

        {/* Custom Size Controls */}
        {settings.templateId === 'custom' && (
          <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-300">
                Custom Dimensions
              </span>
              <div className="flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5">
                {(['mm', 'in'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitSwitch(u)}
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded cursor-pointer ${
                      settings.customConfig.unit === u
                        ? 'bg-amber-400 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  Width ({settings.customConfig.unit})
                </label>
                <input
                  type="number"
                  min={settings.customConfig.unit === 'mm' ? 15 : 0.6}
                  max={settings.customConfig.unit === 'mm' ? 300 : 12}
                  step={settings.customConfig.unit === 'mm' ? 1 : 0.1}
                  value={settings.customConfig.width}
                  onChange={(e) =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      customConfig: {
                        ...prev.customConfig,
                        width: Math.max(1, Number(e.target.value) || 10),
                      },
                    }))
                  }
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  Height ({settings.customConfig.unit})
                </label>
                <input
                  type="number"
                  min={settings.customConfig.unit === 'mm' ? 15 : 0.6}
                  max={settings.customConfig.unit === 'mm' ? 300 : 12}
                  step={settings.customConfig.unit === 'mm' ? 1 : 0.1}
                  value={settings.customConfig.height}
                  onChange={(e) =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      customConfig: {
                        ...prev.customConfig,
                        height: Math.max(1, Number(e.target.value) || 10),
                      },
                    }))
                  }
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">
                Frame Style
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'borderless', label: 'Borderless' },
                    { id: 'thin-border', label: 'Thin Border' },
                    { id: 'polaroid-chin', label: 'Polaroid' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onChangeSettings((prev) => ({
                        ...prev,
                        customConfig: { ...prev.customConfig, frameMode: m.id },
                      }))
                    }
                    className={`py-1 px-1.5 rounded text-[10px] font-medium border cursor-pointer ${
                      settings.customConfig.frameMode === m.id
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Inner Border Thickness for Album / Wallet / Thin-Border */}
        {supportsBorderSetting && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-zinc-400">Photo Frame Border</span>
              <span className="font-mono text-zinc-200">
                {settings.albumBorderMm === 0
                  ? 'Borderless'
                  : `${settings.albumBorderMm} mm`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={8}
              step={0.5}
              value={settings.albumBorderMm}
              onChange={(e) =>
                onChangeSettings((prev) => ({
                  ...prev,
                  albumBorderMm: Number(e.target.value),
                }))
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        )}

        {/* Calendar Template Controls */}
        {isCalendarTemplate(settings.templateId) && (
          <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-amber-300">
                Calendar Options
              </span>
              {!isPhotoFreeTemplate(settings.templateId) && (
                <button
                  type="button"
                  onClick={onBuildFullYearCalendar}
                  className="inline-flex items-center gap-1 rounded bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200 cursor-pointer"
                >
                  <CalendarPlus className="h-3 w-3" />
                  <span>Build 13-Card Year</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  { id: 'desk-card', label: 'Compact Card' },
                  { id: 'full-sheet', label: 'Full Sheet (1/pg)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      calendarConfig: {
                        ...prev.calendarConfig,
                        sizeMode: m.id,
                      },
                    }))
                  }
                  className={`py-1 px-1.5 rounded text-[10px] font-medium border cursor-pointer ${
                    settings.calendarConfig.sizeMode === m.id
                      ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">Year</label>
                <input
                  type="number"
                  min={1970}
                  max={2100}
                  value={settings.calendarConfig.year}
                  onChange={(e) =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      calendarConfig: {
                        ...prev.calendarConfig,
                        year: Math.max(1970, Math.min(2100, Number(e.target.value) || 2027)),
                      },
                    }))
                  }
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-400 block mb-1">
                  Start Month
                </label>
                <select
                  value={settings.calendarConfig.startMonth}
                  onChange={(e) =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      calendarConfig: {
                        ...prev.calendarConfig,
                        startMonth: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Week Start & Auto-Advance */}
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  { id: 'sun', label: 'Start: SUN' },
                  { id: 'mon', label: 'Start: MON' },
                ] as const
              ).map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      calendarConfig: {
                        ...prev.calendarConfig,
                        weekStart: ws.id,
                      },
                    }))
                  }
                  className={`py-1 rounded text-[10px] font-medium border cursor-pointer ${
                    settings.calendarConfig.weekStart === ws.id
                      ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  {ws.label}
                </button>
              ))}
            </div>

            <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300 cursor-pointer">
              <span>Auto-increment months per photo</span>
              <input
                type="checkbox"
                checked={settings.calendarConfig.autoAdvanceMonths}
                onChange={(e) =>
                  onChangeSettings((prev) => ({
                    ...prev,
                    calendarConfig: {
                      ...prev.calendarConfig,
                      autoAdvanceMonths: e.target.checked,
                    },
                  }))
                }
                className="accent-amber-400 h-3.5 w-3.5 cursor-pointer"
              />
            </label>

            {/* Special Date Highlights */}
            <div className="border-t border-zinc-800 pt-2 space-y-1.5">
              <span className="text-[10px] font-medium text-zinc-400 block">
                Highlight Birthdays / Holidays
              </span>
              <div className="flex items-center gap-1">
                <select
                  value={hlMonth}
                  onChange={(e) => setHlMonth(Number(e.target.value))}
                  className="flex-1 rounded bg-zinc-950 border border-zinc-800 px-1.5 py-1 text-[10px] text-zinc-100"
                >
                  {MONTH_NAMES.map((m, i) => (
                    <option key={m} value={i}>
                      {m.slice(0, 3)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={hlDay}
                  onChange={(e) => setHlDay(Number(e.target.value) || 1)}
                  className="w-11 rounded bg-zinc-950 border border-zinc-800 px-1.5 py-1 text-[10px] text-zinc-100"
                />
                <input
                  type="color"
                  value={hlColor}
                  onChange={(e) => setHlColor(e.target.value)}
                  className="h-6 w-6 rounded border border-zinc-700 bg-transparent cursor-pointer"
                />
                <button
                  type="button"
                  onClick={addCalendarHighlight}
                  className="rounded bg-zinc-800 hover:bg-zinc-700 px-2 py-1 text-[10px] font-semibold text-amber-300 cursor-pointer"
                >
                  Mark
                </button>
              </div>
              <input
                type="text"
                maxLength={20}
                value={hlLabel}
                onChange={(e) => setHlLabel(e.target.value)}
                placeholder="Label (e.g. Mom's Birthday)"
                className="w-full rounded bg-zinc-950 border border-zinc-800 px-2 py-1 text-[10px] text-zinc-200"
              />
              {highlightEntries.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {highlightEntries.map(([key, val]) => {
                    const [mStr, dStr] = key.split('-');
                    const mName = MONTH_NAMES[Number(mStr)]?.slice(0, 3) ?? '';
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => removeCalendarHighlight(key)}
                        title="Click to remove"
                        className="inline-flex items-center gap-1 rounded-full bg-zinc-950 border border-zinc-800 px-2 py-0.5 text-[9px] text-zinc-300 hover:border-rose-400 cursor-pointer"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: val.colorHex }}
                        />
                        <span>
                          {mName} {dStr}
                        </span>
                        <span className="text-zinc-500">×</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cover Text & Accent Badge */}
            {!isPhotoFreeTemplate(settings.templateId) && (
              <div className="border-t border-zinc-800 pt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-zinc-400">
                    Cover Text & Badge
                  </span>
                  <label className="flex items-center gap-1.5 text-[10px] text-zinc-400 cursor-pointer">
                    <span>Badge</span>
                    <input
                      type="color"
                      value={settings.calendarConfig.accentColorHex}
                      onChange={(e) =>
                        onChangeSettings((prev) => ({
                          ...prev,
                          calendarConfig: {
                            ...prev.calendarConfig,
                            accentColorHex: e.target.value,
                          },
                        }))
                      }
                      className="h-4 w-5 rounded border border-zinc-700 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  maxLength={28}
                  value={settings.calendarConfig.coverEyebrow}
                  onChange={(e) =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      calendarConfig: {
                        ...prev.calendarConfig,
                        coverEyebrow: e.target.value,
                      },
                    }))
                  }
                  placeholder="NEW CALENDAR"
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-amber-400"
                />
                <textarea
                  rows={2}
                  maxLength={50}
                  value={settings.calendarConfig.coverTagline}
                  onChange={(e) =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      calendarConfig: {
                        ...prev.calendarConfig,
                        coverTagline: e.target.value,
                      },
                    }))
                  }
                  placeholder="Let's start a new story"
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-amber-400 resize-none"
                />
                <input
                  type="text"
                  maxLength={36}
                  value={settings.calendarConfig.coverFooter}
                  onChange={(e) =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      calendarConfig: {
                        ...prev.calendarConfig,
                        coverFooter: e.target.value,
                      },
                    }))
                  }
                  placeholder="reallygreatsite.com"
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>
        )}

        {/* Daily Habits Print Controls */}
        {isDailyHabitsTemplate(settings.templateId) && (() => {
          const habitCfg = settings.dailyHabitsConfig ?? DEFAULT_DAILY_HABITS_CONFIG;
          const toggleSheet = (sheetId: (typeof DAILY_HABITS_SHEETS)[number]['id']) => {
            onChangeSettings((prev) => {
              const cur = prev.dailyHabitsConfig ?? DEFAULT_DAILY_HABITS_CONFIG;
              const exists = cur.selectedIds.includes(sheetId);
              if (exists && cur.selectedIds.length <= 1) {
                return prev; // Always keep at least 1 sheet selected
              }
              const nextIds = exists
                ? cur.selectedIds.filter((id) => id !== sheetId)
                : [...cur.selectedIds, sheetId];
              return {
                ...prev,
                dailyHabitsConfig: { ...cur, selectedIds: nextIds },
              };
            });
          };

          return (
            <div className="mt-3 rounded-lg border border-emerald-500/25 bg-zinc-900/75 p-2.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-300">
                  Daily Habits Print Options
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                  2:3 Locked
                </span>
              </div>

              {/* Layout Mode */}
              <div>
                <span className="text-[10px] text-zinc-400 block mb-1">
                  Card Size / Cards per Page
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'mini-8', label: 'Mini 8-Up', sub: '63×95mm', guide: 'crop-marks' as const, orient: 'landscape' as const, gap: 5, copies: 2 },
                      { id: 'instax-mini', label: 'Instax Mini', sub: '54×81mm', guide: 'crop-marks' as const, orient: 'portrait' as const, gap: 6, copies: 2 },
                      { id: 'mini-9', label: 'Mini 9-Up', sub: '60×90mm', guide: 'crop-marks' as const, orient: 'portrait' as const, gap: 5, copies: 2 },
                      { id: 'mini-16', label: 'Tiny 16-Up', sub: '45×67mm', guide: 'crop-marks' as const, orient: 'portrait' as const, gap: 4, copies: 4 },
                      { id: 'grid-2x2', label: '4-Up (2×2)', sub: '92×138mm', guide: 'crop-marks' as const, orient: 'portrait' as const, gap: 6, copies: 1 },
                      { id: 'full-sheet', label: 'Full Page', sub: '1/pg', guide: 'none' as const, orient: 'portrait' as const, gap: 0, copies: 1 },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onChangeSettings((prev) => ({
                          ...prev,
                          orientation: m.orient,
                          gapMm: m.gap,
                          cutGuides: m.guide,
                          dailyHabitsConfig: {
                            ...(prev.dailyHabitsConfig ?? DEFAULT_DAILY_HABITS_CONFIG),
                            layoutMode: m.id,
                            copiesPerDesign: m.copies,
                          },
                        }))
                      }
                      className={`py-1.5 px-1 rounded text-[10px] font-medium border cursor-pointer transition-colors leading-tight ${
                        habitCfg.layoutMode === m.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div>{m.label}</div>
                      <div className="text-[8.5px] opacity-70 font-mono mt-0.5">{m.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Copies per design */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-zinc-400">Copies of each design</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() =>
                        onChangeSettings((prev) => ({
                          ...prev,
                          dailyHabitsConfig: {
                            ...(prev.dailyHabitsConfig ?? DEFAULT_DAILY_HABITS_CONFIG),
                            copiesPerDesign: n,
                          },
                        }))
                      }
                      className={`w-7 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                        habitCfg.copiesPerDesign === n
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-bold'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {n}×
                    </button>
                  ))}
                </div>
              </div>

              {/* Design selector thumbnails */}
              <div>
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="text-zinc-400">Included Designs</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings((prev) => ({
                        ...prev,
                        dailyHabitsConfig: {
                          ...(prev.dailyHabitsConfig ?? DEFAULT_DAILY_HABITS_CONFIG),
                          selectedIds: DAILY_HABITS_SHEETS.map((s) => s.id),
                        },
                      }))
                    }
                    className="text-amber-300/90 hover:text-amber-200 text-[10px] cursor-pointer"
                  >
                    Select all
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {DAILY_HABITS_SHEETS.map((sheet) => {
                    const checked = habitCfg.selectedIds.includes(sheet.id);
                    return (
                      <button
                        key={sheet.id}
                        type="button"
                        onClick={() => toggleSheet(sheet.id)}
                        title={`${checked ? 'Hide' : 'Include'} ${sheet.name}`}
                        className={`relative rounded-lg border overflow-hidden p-0.5 transition-all cursor-pointer ${
                          checked
                            ? 'border-amber-400 bg-amber-400/10 opacity-100'
                            : 'border-zinc-800 bg-zinc-950 opacity-45 hover:opacity-75'
                        }`}
                      >
                        <img
                          src={sheet.url}
                          alt={sheet.name}
                          className="w-full aspect-[2/3] object-cover rounded-[4px]"
                        />
                        {checked && (
                          <span className="absolute top-1 right-1 h-3.5 w-3.5 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center shadow">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-[10px] text-zinc-400 leading-snug pt-0.5 border-t border-zinc-800/80">
                Print at <strong className="text-zinc-200">100% / Actual Size</strong>. All 4 images are embedded losslessly with zero cropping.
              </div>
            </div>
          );
        })()}

        {/* Photo Album Customizer */}
        {isPhotoAlbumTemplate(settings.templateId) && (
          <AlbumCustomizerPanel
            settings={settings}
            totalSlots={photoCount}
            onChangeSettings={onChangeSettings}
            onBuildFullAlbum={onBuildFullAlbum}
          />
        )}

        {/* Album Samples (10 As-Is) Print Controls */}
        {isAlbumSamplesTemplate(settings.templateId) && (() => {
          const sampleCfg = settings.albumSamplesConfig ?? DEFAULT_ALBUM_SAMPLES_CONFIG;
          const toggleSample = (sheetId: (typeof ALBUM_SAMPLE_SHEETS)[number]['id']) => {
            onChangeSettings((prev) => {
              const cur = prev.albumSamplesConfig ?? DEFAULT_ALBUM_SAMPLES_CONFIG;
              const exists = cur.selectedIds.includes(sheetId);
              if (exists && cur.selectedIds.length <= 1) {
                return prev;
              }
              const nextIds = exists
                ? cur.selectedIds.filter((id) => id !== sheetId)
                : [...cur.selectedIds, sheetId];
              return {
                ...prev,
                albumSamplesConfig: { ...cur, selectedIds: nextIds },
              };
            });
          };

          return (
            <div className="mt-3 rounded-lg border border-emerald-500/25 bg-zinc-900/75 p-2.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-300">
                  Album Samples (As-Is)
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                  10 Sheets · Zero Crop
                </span>
              </div>

              <div>
                <span className="text-[10px] text-zinc-400 block mb-1">
                  Card Size / Sheets per Page
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'full-sheet', label: 'Full Page', sub: '1/pg', orient: 'portrait' as const, margin: 0, gap: 0, guide: 'none' as const },
                      { id: 'half-sheet', label: '2-Up Book', sub: '2/pg', orient: 'landscape' as const, margin: 6, gap: 5, guide: 'crop-marks' as const },
                      { id: 'grid-2x2', label: '4-Up (2×2)', sub: '4/pg', orient: 'portrait' as const, margin: 8, gap: 5, guide: 'crop-marks' as const },
                      { id: 'mini-8', label: 'Mini 8-Up', sub: '8/pg', orient: 'landscape' as const, margin: 8, gap: 5, guide: 'crop-marks' as const },
                      { id: 'mini-9', label: 'Mini 9-Up', sub: '9/pg', orient: 'portrait' as const, margin: 8, gap: 5, guide: 'crop-marks' as const },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onChangeSettings((prev) => ({
                          ...prev,
                          orientation: m.orient,
                          marginMm: m.margin,
                          gapMm: m.gap,
                          cutGuides: m.guide,
                          albumSamplesConfig: {
                            ...(prev.albumSamplesConfig ?? DEFAULT_ALBUM_SAMPLES_CONFIG),
                            layoutMode: m.id,
                          },
                        }))
                      }
                      className={`py-1.5 px-1 rounded text-[10px] font-medium border cursor-pointer transition-colors leading-tight ${
                        sampleCfg.layoutMode === m.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div>{m.label}</div>
                      <div className="text-[8.5px] opacity-70 font-mono mt-0.5">{m.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-zinc-400">Copies of each design</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() =>
                        onChangeSettings((prev) => ({
                          ...prev,
                          albumSamplesConfig: {
                            ...(prev.albumSamplesConfig ?? DEFAULT_ALBUM_SAMPLES_CONFIG),
                            copiesPerDesign: n,
                          },
                        }))
                      }
                      className={`w-7 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                        sampleCfg.copiesPerDesign === n
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-bold'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {n}×
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="text-zinc-400">Included Sample Pages</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings((prev) => ({
                        ...prev,
                        albumSamplesConfig: {
                          ...(prev.albumSamplesConfig ?? DEFAULT_ALBUM_SAMPLES_CONFIG),
                          selectedIds: ALBUM_SAMPLE_SHEETS.map((s) => s.id),
                        },
                      }))
                    }
                    className="text-amber-300/90 hover:text-amber-200 text-[10px] cursor-pointer"
                  >
                    Select all
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {ALBUM_SAMPLE_SHEETS.map((sheet) => {
                    const checked = sampleCfg.selectedIds.includes(sheet.id);
                    return (
                      <button
                        key={sheet.id}
                        type="button"
                        onClick={() => toggleSample(sheet.id)}
                        title={`${checked ? 'Hide' : 'Include'} ${sheet.name}`}
                        className={`relative rounded-lg border overflow-hidden p-0.5 transition-all cursor-pointer ${
                          checked
                            ? 'border-amber-400 bg-amber-400/10 opacity-100'
                            : 'border-zinc-800 bg-zinc-950 opacity-45 hover:opacity-75'
                        }`}
                      >
                        <img
                          src={sheet.url}
                          alt={sheet.name}
                          className="w-full aspect-[723/1024] object-cover rounded-[3px]"
                        />
                        {checked && (
                          <span className="absolute top-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center shadow">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-[10px] text-zinc-400 leading-snug pt-0.5 border-t border-zinc-800/80">
                All 10 sample JPGs are embedded losslessly as-is. Switch to{' '}
                <strong className="text-zinc-200">Photo Album (10 Styles)</strong> to put your own photos in these layouts.
              </div>
            </div>
          );
        })()}

        {/* Auto-rotate cards to maximize fit */}
        {activeTemplate.mode !== 'grid' &&
          activeTemplate.mode !== 'calendar' &&
          activeTemplate.mode !== 'planner' &&
          activeTemplate.mode !== 'photo-album' &&
          activeTemplate.mode !== 'album-samples' &&
          activeTemplate.groupSize === 1 && (
            <label className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-2.5 py-2 cursor-pointer">
              <div className="flex items-center gap-2">
                <RotateCw className="h-3.5 w-3.5 text-zinc-400" />
                <div>
                  <div className="text-[11px] font-medium text-zinc-200">
                    Auto-rotate to fit more
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    Turns cards 90° if more fit on sheet
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoRotateToFit}
                onChange={(e) =>
                  onChangeSettings((prev) => ({
                    ...prev,
                    autoRotateToFit: e.target.checked,
                  }))
                }
                className="accent-amber-400 h-4 w-4 cursor-pointer"
              />
            </label>
          )}
      </SectionBlock>

      {/* STEP 3: Frame Color, Tape, Duplex & Cut Marks */}
      <SectionBlock
        step={3}
        title="Frame Style & Cut Marks"
        icon={<Palette className="h-4 w-4 text-amber-400" />}
        expanded={isExpanded(3)}
        onToggle={() => setOpenStep(openStep === 3 ? null : 3)}
      >
        {/* Frame Theme Selector (Solid + All 6 Gingham Designs + Mix) */}
        {!isCalendarTemplate(settings.templateId) &&
          !isDailyHabitsTemplate(settings.templateId) &&
          !isAlbumSamplesTemplate(settings.templateId) &&
          !isPhotoAlbumTemplate(settings.templateId) && (
          <div className="mb-3">
            <span className="text-[11px] text-zinc-400 block mb-1.5">
              Frame Theme
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChangeSettings((prev) => ({
                    ...prev,
                    frameTheme: 'solid',
                    templateId:
                      prev.templateId === 'pink-bow-polaroid'
                        ? 'classic-polaroid'
                        : prev.templateId,
                  }))
                }
                className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
                  !isPinkBowThemeActive(settings)
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <span
                  className="w-7 h-5 rounded-sm border border-zinc-600 shrink-0"
                  style={{ backgroundColor: settings.frameColorHex }}
                />
                <span className="truncate">Solid Color</span>
              </button>
              {GINGHAM_THEME_OPTIONS.map((opt) => {
                const isSelected =
                  isPinkBowThemeActive(settings) &&
                  (settings.frameTheme === opt.id ||
                    ((!settings.frameTheme || settings.frameTheme === 'solid') &&
                      opt.id === 'pink-bow-gingham'));
                const isBlue = opt.family === 'blue';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.description}
                    onClick={() =>
                      onChangeSettings((prev) => ({
                        ...prev,
                        frameTheme: opt.id,
                      }))
                    }
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
                      isSelected
                        ? isBlue
                          ? 'border-sky-300 bg-sky-300/15 text-sky-100'
                          : 'border-rose-300 bg-rose-300/15 text-rose-100'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <PinkBowThemeSwatch variant={opt.id} />
                    <span className="truncate">{opt.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!isDailyHabitsTemplate(settings.templateId) &&
          !isAlbumSamplesTemplate(settings.templateId) &&
          !isPhotoAlbumTemplate(settings.templateId) && (
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-zinc-400">Frame Background</span>
            <span className="font-mono text-[10px] text-zinc-400 uppercase">
              {isPinkBowThemeActive(settings) && !isCalendarTemplate(settings.templateId)
                ? GINGHAM_THEME_OPTIONS.find((o) => o.id === settings.frameTheme)?.name ??
                  'Pink Bow'
                : settings.frameColorHex}
            </span>
          </div>
          {isPinkBowThemeActive(settings) && !isCalendarTemplate(settings.templateId) ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-2 text-[10px] text-zinc-300 leading-snug">
              Gingham frame theme is active across all pages on a <strong>white ink-saving sheet</strong>. Choose <strong>Solid Color</strong> above to use plain colors.
            </div>
          ) : (
          <div className="grid grid-cols-5 gap-1.5">
            {FRAME_COLOR_PRESETS.map((preset) => {
              const active =
                settings.frameColorHex.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.name}
                  onClick={() =>
                    onChangeSettings((prev) => ({
                      ...prev,
                      frameColorHex: preset.hex,
                    }))
                  }
                  className={`h-8 rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
                    active
                      ? 'border-amber-400 ring-2 ring-amber-400/40 scale-[1.03]'
                      : 'border-zinc-700 hover:border-zinc-500'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && (
                    <Check
                      className="h-3.5 w-3.5"
                      style={{ color: preset.isDark ? '#FFFFFF' : '#18181B' }}
                    />
                  )}
                </button>
              );
            })}
            <label
              title="Custom Frame Color"
              className="h-8 rounded-lg border border-dashed border-zinc-600 hover:border-amber-400 flex items-center justify-center cursor-pointer bg-zinc-900 text-[10px] text-zinc-300 overflow-hidden relative"
            >
              <span>+</span>
              <input
                type="color"
                value={settings.frameColorHex}
                onChange={(e) =>
                  onChangeSettings((prev) => ({
                    ...prev,
                    frameColorHex: e.target.value,
                  }))
                }
                className="opacity-0 absolute inset-0 cursor-pointer"
              />
            </label>
          </div>
          )}
        </div>
        )}

        {/* Washi Tape & Inner Keyline */}
        {!isCalendarTemplate(settings.templateId) &&
          !isDailyHabitsTemplate(settings.templateId) &&
          !isAlbumSamplesTemplate(settings.templateId) &&
          !isPhotoAlbumTemplate(settings.templateId) && (
          <div className="mt-3 space-y-2">
            <div>
              <span className="text-[11px] text-zinc-400 block mb-1">
                Decorative Washi Tape
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'none', label: 'None' },
                    { id: 'top-center', label: 'Top Strip' },
                    { id: 'corners', label: 'Corners' },
                  ] as { id: WashiTapeStyle; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      onChangeSettings((prev) => ({ ...prev, washiTape: t.id }))
                    }
                    className={`py-1 rounded-lg text-[10px] font-medium border cursor-pointer ${
                      settings.washiTape === t.id
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-zinc-800 bg-zinc-900/70 text-zinc-400'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-[11px] text-zinc-300 cursor-pointer">
              <span>Thin inner photo keyline</span>
              <input
                type="checkbox"
                checked={settings.innerKeyline}
                onChange={(e) =>
                  onChangeSettings((prev) => ({
                    ...prev,
                    innerKeyline: e.target.checked,
                  }))
                }
                className="accent-amber-400 h-3.5 w-3.5 cursor-pointer"
              />
            </label>
          </div>
        )}

        {/* Caption Font Selector */}
        {!isDailyHabitsTemplate(settings.templateId) &&
          !isAlbumSamplesTemplate(settings.templateId) &&
          !isPhotoAlbumTemplate(settings.templateId) && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-zinc-400">Caption Font</span>
            {!layout.cardGeometry.supportsCaption && (
              <span className="text-[10px] text-zinc-500">Polaroid modes</span>
            )}
          </div>
          <select
            value={settings.captionFont}
            onChange={(e) =>
              onChangeSettings((prev) => ({
                ...prev,
                captionFont: e.target.value as StudioSettings['captionFont'],
              }))
            }
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {CAPTION_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        )}

        {/* Cut Guides */}
        <div className="mt-3">
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1.5">
            <Scissors className="h-3.5 w-3.5" />
            <span>Cut Guides & Crop Marks</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'none', label: 'Off' },
                { id: 'crop-marks', label: 'Crop Marks' },
                { id: 'dashed-lines', label: 'Cut Lines' },
              ] as { id: CutGuideStyle; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChangeSettings((prev) => ({ ...prev, cutGuides: opt.id }))
                }
                className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  settings.cutGuides === opt.id
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Double-Sided Back Pages */}
        <label className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-2.5 py-2 cursor-pointer">
          <div>
            <div className="text-[11px] font-medium text-zinc-200">
              Double-sided back notes
            </div>
            <div className="text-[10px] text-zinc-500">
              Adds mirrored back pages for duplex printing
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.doubleSidedBackPages}
            onChange={(e) =>
              onChangeSettings((prev) => ({
                ...prev,
                doubleSidedBackPages: e.target.checked,
              }))
            }
            className="accent-amber-400 h-4 w-4 cursor-pointer"
          />
        </label>
      </SectionBlock>

      {/* STEP 4: Bulk Upload Photos & Backup */}
      <SectionBlock
        step={4}
        title={
          isPhotoFreeTemplate(settings.templateId) ||
          isDailyHabitsTemplate(settings.templateId) ||
          isAlbumSamplesTemplate(settings.templateId)
            ? 'Project Backup'
            : 'Photos & Backup'
        }
        icon={<ImagePlus className="h-4 w-4 text-amber-400" />}
        expanded={isExpanded(4)}
        onToggle={() => setOpenStep(openStep === 4 ? null : 4)}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <input
          ref={backupInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              onImportBackup(f);
              e.target.value = '';
            }
          }}
        />

        {isPhotoFreeTemplate(settings.templateId) ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-[11px] text-zinc-400 leading-relaxed">
            This template uses its built-in 12-month floral artwork as-is — no photos needed.
          </div>
        ) : isDailyHabitsTemplate(settings.templateId) ? (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-[11px] text-zinc-300 leading-relaxed">
            All 4 Daily Habits tracker images are built in and ready to print at exact 2:3 ratio.
            Switch to a Polaroid, Album, or Calendar template anytime to upload your own photos.
          </div>
        ) : isAlbumSamplesTemplate(settings.templateId) ? (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-[11px] text-zinc-300 leading-relaxed">
            All 10 Photo Album sample sheets are bundled as-is with zero cropping.
            Switch to <strong className="text-zinc-100">Photo Album (10 Styles)</strong> to customize them with your own photos.
          </div>
        ) : (
          <>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-4 text-center transition-all cursor-pointer ${
                isDraggingOver
                  ? 'border-amber-400 bg-amber-400/10'
                  : 'border-zinc-700/90 bg-zinc-900/40 hover:border-zinc-500 hover:bg-zinc-900/80'
              }`}
            >
              <UploadCloud className="h-6 w-6 text-amber-400 mx-auto mb-1.5" />
              <div className="text-xs font-medium text-zinc-200">
                Drop photos here or click to browse
              </div>
              <div className="text-[10px] text-zinc-500 mt-1">
                JPG, PNG, WEBP · Auto-saved locally in browser
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={onLoadSamples}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span>Add 4 Samples</span>
              </button>

              {photoCount > 0 && (
                <button
                  type="button"
                  onClick={onClearAllPhotos}
                  title="Clear all photos"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-medium text-rose-300 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </>
        )}

        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 py-1.5 text-[10px] font-medium text-zinc-300 cursor-pointer"
          >
            <Save className="h-3 w-3 text-amber-400" />
            <span>Save Project File</span>
          </button>
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 py-1.5 text-[10px] font-medium text-zinc-300 cursor-pointer"
          >
            <FolderOpen className="h-3 w-3 text-amber-400" />
            <span>Load Project File</span>
          </button>
        </div>
      </SectionBlock>
    </aside>
  );
};

interface SectionBlockProps {
  step: number;
  title: string;
  icon: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const SectionBlock: React.FC<SectionBlockProps> = ({
  step,
  title,
  icon,
  expanded,
  onToggle,
  children,
}) => {
  return (
    <div className="shrink-0 border-b border-zinc-800/80">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-zinc-900/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-5 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-zinc-300 flex items-center justify-center">
            {step}
          </span>
          {icon}
          <span className="text-xs font-semibold tracking-wide text-zinc-100">
            {title}
          </span>
        </div>
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-zinc-500" />
        ) : (
          <ChevronRight className="h-4 w-4 text-zinc-500" />
        )}
      </button>
      {expanded && <div className="px-4 pb-4 pt-1">{children}</div>}
    </div>
  );
};
