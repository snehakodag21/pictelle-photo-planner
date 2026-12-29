import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CAPTION_FONTS } from '../constants/presets';
import type {
  AlbumLayoutStyleId,
  AlbumPageConfig,
  AlbumPageTexts,
  AlbumPaperTexture,
  AlbumPrintFormat,
  AlbumSizeMode,
  CaptionFontId,
  StudioSettings,
} from '../types/studio';
import {
  ALBUM_PAPER_PALETTES,
  ALBUM_STYLE_ORDER,
  ALBUM_STYLE_PRESETS,
  createDefaultAlbumPage,
  DEFAULT_ALBUM_CONFIG,
  getAlbumStyleMeta,
  resolveEffectiveAlbumPages,
} from '../utils/photoAlbum';

interface AlbumCustomizerPanelProps {
  settings: StudioSettings;
  totalSlots: number;
  onChangeSettings: (updater: (prev: StudioSettings) => StudioSettings) => void;
  onBuildFullAlbum: () => void;
}

const FIELD_LABELS: Record<keyof AlbumPageTexts, { label: string; multiline?: boolean; placeholder?: string }> = {
  headerLeft: { label: 'Top Left Header', placeholder: 'MEDITERRANEAN SUMMER' },
  headerRight: { label: 'Top Right Header', placeholder: 'HIGH-RESOLUTION MEMORIES' },
  footerLeft: { label: 'Bottom Left Footer', placeholder: 'BY PICTELLE STUDIO' },
  footerRight: { label: 'Bottom Right Footer', placeholder: '2026' },
  eyebrow: { label: 'Top Eyebrow / Motif', placeholder: 'HAPPY' },
  title: { label: 'Main Script Title', multiline: true, placeholder: 'Title text...' },
  subtitle: { label: 'Subtitle', placeholder: 'Subtitle...' },
  searchText: { label: 'Search Bar Pill Text', placeholder: 'Sunset Girls Hike in Cape Town' },
  note1: { label: 'Note #1', multiline: true, placeholder: 'Handwritten note...' },
  note2: { label: 'Note #2', multiline: true, placeholder: 'Handwritten note...' },
  note3: { label: 'Note #3', multiline: true, placeholder: 'Handwritten note...' },
  note4: { label: 'Note #4', multiline: true, placeholder: 'Handwritten note...' },
  journalBody: { label: 'Journal / Poem Block', multiline: true, placeholder: 'Write a short memory...' },
  polaroidLabel: { label: 'Polaroid Caption', placeholder: 'ALTAFULLA' },
  dayLabel: { label: 'Day of Week', placeholder: 'Friday' },
  dateLabel: { label: 'Date Label', placeholder: '8 May 2026' },
  creditText: { label: 'Bottom Credit', placeholder: 'Edited by : pictelle ♡' },
  bannerText: { label: 'Torn-Paper Curved Banner', placeholder: 'MAKING MEMORIES THAT LAST A LIFETIME' },
  badge1: { label: 'Badge #1', placeholder: '1/1' },
  badge2: { label: 'Badge #2', placeholder: '1/2' },
  badge3: { label: 'Badge #3', placeholder: '1/3' },
  chin1Top: { label: 'Polaroid 1 Eyebrow', placeholder: 'ENJOY' },
  chin1Bottom: { label: 'Polaroid 1 Script', placeholder: 'today' },
  chin3Text: { label: 'Polaroid 3 Script', placeholder: 'coffee' },
};

export const AlbumCustomizerPanel: React.FC<AlbumCustomizerPanelProps> = ({
  settings,
  totalSlots,
  onChangeSettings,
  onBuildFullAlbum,
}) => {
  const cfg = settings.albumConfig ?? DEFAULT_ALBUM_CONFIG;
  const effectivePages = resolveEffectiveAlbumPages(settings, totalSlots);
  const safeActiveIdx = Math.max(
    0,
    Math.min(effectivePages.length - 1, cfg.activePageIndex ?? 0)
  );
  const activePage = effectivePages[safeActiveIdx] ?? effectivePages[0];
  const activeMeta = getAlbumStyleMeta(activePage.styleId);

  const mutateAlbumPages = (
    mutator: (pages: AlbumPageConfig[], curIdx: number) => {
      pages: AlbumPageConfig[];
      activePageIndex?: number;
    }
  ) => {
    onChangeSettings((prev) => {
      const prevCfg = prev.albumConfig ?? DEFAULT_ALBUM_CONFIG;
      const basePages = resolveEffectiveAlbumPages(prev, totalSlots).map((p) => ({
        ...p,
        texts: { ...p.texts },
      }));
      const res = mutator(basePages, safeActiveIdx);
      return {
        ...prev,
        albumConfig: {
          ...prevCfg,
          pages: res.pages,
          activePageIndex: res.activePageIndex ?? safeActiveIdx,
        },
      };
    });
  };

  const updateActivePage = (patch: Partial<AlbumPageConfig>) => {
    mutateAlbumPages((pages, idx) => {
      pages[idx] = { ...pages[idx], ...patch };
      return { pages, activePageIndex: idx };
    });
  };

  const updateActiveTexts = (field: keyof AlbumPageTexts, value: string) => {
    mutateAlbumPages((pages, idx) => {
      pages[idx] = {
        ...pages[idx],
        texts: { ...pages[idx].texts, [field]: value },
      };
      return { pages, activePageIndex: idx };
    });
  };

  const switchActivePageStyle = (styleId: AlbumLayoutStyleId) => {
    const fresh = createDefaultAlbumPage(styleId, activePage.id.replace('album-page-', ''));
    updateActivePage({
      styleId: fresh.styleId,
      paperBgHex: fresh.paperBgHex,
      inkHex: fresh.inkHex,
      accentHex: fresh.accentHex,
      paperTexture: fresh.paperTexture,
      fontId: fresh.fontId,
      texts: fresh.texts,
    });
  };

  const addPage = () => {
    mutateAlbumPages((pages, idx) => {
      const nextStyle = ALBUM_STYLE_ORDER[pages.length % ALBUM_STYLE_ORDER.length];
      const newPage = createDefaultAlbumPage(nextStyle);
      const next = [...pages];
      next.splice(idx + 1, 0, newPage);
      return { pages: next, activePageIndex: idx + 1 };
    });
  };

  const duplicatePage = () => {
    mutateAlbumPages((pages, idx) => {
      const src = pages[idx];
      const clone: AlbumPageConfig = {
        ...src,
        id: `album-page-${crypto.randomUUID()}`,
        texts: { ...src.texts },
      };
      const next = [...pages];
      next.splice(idx + 1, 0, clone);
      return { pages: next, activePageIndex: idx + 1 };
    });
  };

  const movePage = (dir: -1 | 1) => {
    mutateAlbumPages((pages, idx) => {
      const target = idx + dir;
      if (target < 0 || target >= pages.length) return { pages, activePageIndex: idx };
      const next = [...pages];
      const tmp = next[idx];
      next[idx] = next[target];
      next[target] = tmp;
      return { pages: next, activePageIndex: target };
    });
  };

  const deletePage = () => {
    mutateAlbumPages((pages, idx) => {
      if (pages.length <= 1) return { pages, activePageIndex: 0 };
      const next = pages.filter((_, i) => i !== idx);
      return { pages: next, activePageIndex: Math.min(idx, next.length - 1) };
    });
  };

  return (
    <div className="mt-3 rounded-lg border border-amber-400/30 bg-zinc-900/75 p-2.5 space-y-3">
      {/* Header + Quick 10-Style Builder */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Photo Album Studio</span>
        </span>
        <button
          type="button"
          onClick={onBuildFullAlbum}
          className="inline-flex items-center gap-1 rounded bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200 cursor-pointer"
        >
          <Sparkles className="h-3 w-3" />
          <span>Build 10-Style Album</span>
        </button>
      </div>

      {/* Sheet Size Mode */}
      <div>
        <span className="text-[10px] text-zinc-400 block mb-1">Album Page Framing</span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'editorial-4x5', label: '4:5 Editorial' },
              { id: 'full-sheet', label: 'Full Sheet' },
              { id: 'compact-2up', label: 'Compact 2-Up' },
            ] as { id: AlbumSizeMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                onChangeSettings((prev) => ({
                  ...prev,
                  albumConfig: {
                    ...(prev.albumConfig ?? DEFAULT_ALBUM_CONFIG),
                    sizeMode: m.id,
                  },
                }))
              }
              className={`py-1 px-1 rounded text-[10px] font-medium border cursor-pointer ${
                cfg.sizeMode === m.id
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Print Quality Mode */}
      <div>
        <div className="flex items-center justify-between text-[10px] mb-1">
          <span className="text-zinc-400 flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
            Print Export Quality
          </span>
          <span className="font-mono text-emerald-300">300 DPI</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              { id: 'lossless-png', label: 'Lossless PNG (Max)' },
              { id: 'crisp-jpeg', label: 'Crisp JPEG (97%)' },
            ] as { id: AlbumPrintFormat; label: string }[]
          ).map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() =>
                onChangeSettings((prev) => ({
                  ...prev,
                  albumConfig: {
                    ...(prev.albumConfig ?? DEFAULT_ALBUM_CONFIG),
                    printFormat: q.id,
                  },
                }))
              }
              className={`py-1 px-1.5 rounded text-[10px] font-medium border cursor-pointer ${
                cfg.printFormat === q.id
                  ? 'border-emerald-400/80 bg-emerald-500/15 text-emerald-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* Auto-add pages toggle */}
      <label className="flex items-center justify-between gap-2 text-[10px] text-zinc-300 cursor-pointer">
        <span>Auto-add pages when uploading extra photos</span>
        <input
          type="checkbox"
          checked={cfg.autoAddPages}
          onChange={(e) =>
            onChangeSettings((prev) => ({
              ...prev,
              albumConfig: {
                ...(prev.albumConfig ?? DEFAULT_ALBUM_CONFIG),
                autoAddPages: e.target.checked,
              },
            }))
          }
          className="accent-amber-400 h-3.5 w-3.5 cursor-pointer"
        />
      </label>

      {/* Album Pages Strip */}
      <div className="border-t border-zinc-800 pt-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Album Pages ({effectivePages.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={addPage}
              title="Add new album page"
              className="inline-flex items-center gap-0.5 rounded bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={duplicatePage}
              title="Duplicate current page"
              className="p-1 rounded border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white cursor-pointer"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={safeActiveIdx === 0}
              onClick={() => movePage(-1)}
              title="Move page earlier"
              className="p-1 rounded border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <ArrowUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={safeActiveIdx >= effectivePages.length - 1}
              onClick={() => movePage(1)}
              title="Move page later"
              className="p-1 rounded border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <ArrowDown className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={effectivePages.length <= 1}
              onClick={deletePage}
              title="Delete current page"
              className="p-1 rounded border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto pb-1">
          {effectivePages.map((p, idx) => {
            const meta = getAlbumStyleMeta(p.styleId);
            const active = idx === safeActiveIdx;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onChangeSettings((prev) => ({
                    ...prev,
                    albumConfig: {
                      ...(prev.albumConfig ?? DEFAULT_ALBUM_CONFIG),
                      activePageIndex: idx,
                    },
                  }));
                  const sheetNum =
                    cfg.sizeMode === 'compact-2up' ? Math.floor(idx / 2) + 1 : idx + 1;
                  document
                    .getElementById(`sheet-page-${sheetNum}`)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className={`shrink-0 rounded-md border px-2 py-1 text-[10px] font-medium cursor-pointer transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                P{idx + 1} · {meta.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Layout Style Picker (10 Styles) for Active Page */}
      <div className="border-t border-zinc-800 pt-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-semibold uppercase tracking-wider text-zinc-400">
            Page {safeActiveIdx + 1} Layout Style
          </span>
          <span className="font-mono text-amber-300">{activeMeta.badge}</span>
        </div>
        <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto pr-0.5">
          {ALBUM_STYLE_ORDER.map((id) => {
            const meta = ALBUM_STYLE_PRESETS[id];
            const selected = activePage.styleId === id;
            return (
              <button
                key={id}
                type="button"
                title={meta.description}
                onClick={() => switchActivePageStyle(id)}
                className={`text-left rounded-md border px-2 py-1.5 transition-all cursor-pointer ${
                  selected
                    ? 'border-amber-400 bg-amber-400/15 text-amber-100'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <div className="text-[10px] font-semibold truncate">{meta.name}</div>
                <div className="text-[9px] opacity-70">{meta.badge}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Paper Palette, Colors, Texture & Font */}
      <div className="border-t border-zinc-800 pt-2.5 space-y-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block">
          Page Colors & Texture
        </span>

        <div className="flex items-center gap-1.5 flex-wrap">
          {ALBUM_PAPER_PALETTES.map((pal) => {
            const active =
              activePage.paperBgHex.toLowerCase() === pal.bgHex.toLowerCase();
            return (
              <button
                key={pal.id}
                type="button"
                title={pal.name}
                onClick={() =>
                  updateActivePage({
                    paperBgHex: pal.bgHex,
                    inkHex: pal.inkHex,
                    accentHex: pal.accentHex,
                  })
                }
                style={{ backgroundColor: pal.bgHex }}
                className={`h-6 w-6 rounded-md border flex items-center justify-center cursor-pointer ${
                  active ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-zinc-700'
                }`}
              >
                {active && (
                  <Check
                    className="h-3 w-3"
                    style={{ color: pal.id === 'charcoal' ? '#FFF' : '#18181B' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: 'Paper', key: 'paperBgHex' as const, val: activePage.paperBgHex },
            { label: 'Ink', key: 'inkHex' as const, val: activePage.inkHex },
            { label: 'Accent', key: 'accentHex' as const, val: activePage.accentHex },
          ].map((c) => (
            <label
              key={c.key}
              className="flex items-center justify-between rounded bg-zinc-950 border border-zinc-800 px-2 py-1 text-[10px] text-zinc-300 cursor-pointer"
            >
              <span>{c.label}</span>
              <input
                type="color"
                value={c.val}
                onChange={(e) => updateActivePage({ [c.key]: e.target.value })}
                className="h-4 w-5 rounded border border-zinc-700 bg-transparent cursor-pointer"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'clean', label: 'Clean' },
              { id: 'speckled', label: 'Speckled' },
              { id: 'warm-grain', label: 'Grain' },
            ] as { id: AlbumPaperTexture; label: string }[]
          ).map((tx) => (
            <button
              key={tx.id}
              type="button"
              onClick={() => updateActivePage({ paperTexture: tx.id })}
              className={`py-1 rounded text-[10px] font-medium border cursor-pointer ${
                activePage.paperTexture === tx.id
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400'
              }`}
            >
              {tx.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 items-center">
          <select
            value={activePage.fontId}
            onChange={(e) =>
              updateActivePage({ fontId: e.target.value as CaptionFontId })
            }
            className="w-full rounded bg-zinc-950 border border-zinc-800 px-2 py-1 text-[10px] text-zinc-100 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {CAPTION_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <label className="flex items-center justify-end gap-1.5 text-[10px] text-zinc-300 cursor-pointer">
            <span>Doodles & Pins</span>
            <input
              type="checkbox"
              checked={activePage.showDecorations}
              onChange={(e) =>
                updateActivePage({ showDecorations: e.target.checked })
              }
              className="accent-amber-400 h-3.5 w-3.5 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Editable Texts for Active Page */}
      <div className="border-t border-zinc-800 pt-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Page {safeActiveIdx + 1} Custom Text
          </span>
          <button
            type="button"
            onClick={() =>
              updateActivePage({ texts: { ...activeMeta.defaultTexts } })
            }
            className="inline-flex items-center gap-1 text-[10px] text-amber-300 hover:text-amber-200 cursor-pointer"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
          {activeMeta.editableFields.map((field) => {
            const spec = FIELD_LABELS[field];
            const val = activePage.texts[field] ?? '';
            return (
              <div key={field}>
                <label className="text-[10px] text-zinc-400 block mb-0.5">
                  {spec.label}
                </label>
                {spec.multiline ? (
                  <textarea
                    rows={2}
                    value={val}
                    onChange={(e) => updateActiveTexts(field, e.target.value)}
                    placeholder={spec.placeholder}
                    className="w-full rounded bg-zinc-950 border border-zinc-800 px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-amber-400 resize-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => updateActiveTexts(field, e.target.value)}
                    placeholder={spec.placeholder}
                    className="w-full rounded bg-zinc-950 border border-zinc-800 px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
