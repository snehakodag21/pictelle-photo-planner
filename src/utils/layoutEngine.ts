import { PAPER_PRESETS, TEMPLATE_PRESETS } from '../constants/presets';
import type {
  PageLayout,
  PlacedSlotLayout,
  PrintSlot,
  ResolvedCardGeometry,
  SheetLayoutSummary,
  StudioSettings,
  SubPhotoPlacement,
} from '../types/studio';
import { getCalendarSubRects, getDefaultCalendarVariant } from './calendarMath';
import {
  resolveDailyHabitsCardSize,
  resolveDailyHabitsGrid,
} from './dailyHabits';
import {
  resolveAlbumSamplesCardSize,
  resolveAlbumSamplesGrid,
} from './albumSamples';
import {
  DEFAULT_ALBUM_CONFIG,
  getAlbumStyleSlotCount,
  isPhotoAlbumTemplate,
  resolveAlbumSubPhotoPlacements,
  resolveEffectiveAlbumPages,
} from './photoAlbum';
import {
  PINK_BOW_BOTTOM_FRAC,
  PINK_BOW_FRAME_RATIO,
  PINK_BOW_SIDE_FRAC,
  PINK_BOW_TOP_FRAC,
} from './pinkBowTheme';

const MM_PER_INCH = 25.4;
const EPS = 1e-6;

export function toMm(value: number, unit: 'mm' | 'in'): number {
  return unit === 'in' ? value * MM_PER_INCH : value;
}

export function fromMm(mm: number, unit: 'mm' | 'in'): number {
  return unit === 'in' ? mm / MM_PER_INCH : mm;
}

export function getPaperDimensionsMm(settings: StudioSettings): {
  pageWidthMm: number;
  pageHeightMm: number;
} {
  const preset = PAPER_PRESETS[settings.paperSize];
  if (settings.orientation === 'landscape') {
    return { pageWidthMm: preset.heightMm, pageHeightMm: preset.widthMm };
  }
  return { pageWidthMm: preset.widthMm, pageHeightMm: preset.heightMm };
}

function resolveBaseCardDimensions(
  settings: StudioSettings,
  usableWidthMm: number,
  usableHeightMm: number
): Omit<ResolvedCardGeometry, 'rotatedOnSheet'> {
  const template = TEMPLATE_PRESETS[settings.templateId];

  if (template.mode === 'fixed') {
    const cardWidthMm = template.widthMm ?? 88;
    const cardHeightMm = template.heightMm ?? 107;
    const hasCustomBorderControl =
      settings.templateId === 'wallet' ||
      settings.templateId === 'id-passport-35x45' ||
      settings.templateId === 'id-passport-2x2';
    const bTop = hasCustomBorderControl
      ? settings.templateId.startsWith('id-passport')
        ? 0
        : settings.albumBorderMm
      : template.borderTopMm;
    const bSide = hasCustomBorderControl
      ? settings.templateId.startsWith('id-passport')
        ? 0
        : settings.albumBorderMm
      : template.borderSideMm;
    const bBottom = hasCustomBorderControl
      ? settings.templateId.startsWith('id-passport')
        ? 0
        : settings.albumBorderMm
      : template.borderBottomMm;

    return {
      cardWidthMm,
      cardHeightMm,
      borderTopMm: bTop,
      borderSideMm: bSide,
      borderBottomMm: bBottom,
      photoWidthMm: Math.max(1, cardWidthMm - bSide * 2),
      photoHeightMm: Math.max(1, cardHeightMm - bTop - bBottom),
      supportsCaption: template.supportsCaption,
      groupSize: template.groupSize,
    };
  }

  if (template.mode === 'grid') {
    const cols = template.gridCols ?? 2;
    const rows = template.gridRows ?? 2;
    const gap = Math.max(0, settings.gapMm);
    const cellW = Math.max(5, (usableWidthMm - gap * (cols - 1)) / cols);
    const cellH = Math.max(5, (usableHeightMm - gap * (rows - 1)) / rows);

    if (settings.templateId === 'pink-bow-polaroid') {
      let cardWidthMm = cellW;
      let cardHeightMm = cardWidthMm / PINK_BOW_FRAME_RATIO;
      if (cardHeightMm > cellH) {
        cardHeightMm = cellH;
        cardWidthMm = cardHeightMm * PINK_BOW_FRAME_RATIO;
      }
      const borderSideMm = cardWidthMm * PINK_BOW_SIDE_FRAC;
      const borderTopMm = cardHeightMm * PINK_BOW_TOP_FRAC;
      const borderBottomMm = cardHeightMm * PINK_BOW_BOTTOM_FRAC;

      return {
        cardWidthMm,
        cardHeightMm,
        borderTopMm,
        borderSideMm,
        borderBottomMm,
        photoWidthMm: Math.max(1, cardWidthMm - borderSideMm * 2),
        photoHeightMm: Math.max(1, cardHeightMm - borderTopMm - borderBottomMm),
        supportsCaption: template.supportsCaption,
        groupSize: template.groupSize,
      };
    }

    if (settings.templateId === 'collage-hero') {
      return {
        cardWidthMm: cellW,
        cardHeightMm: cellH,
        borderTopMm: template.borderTopMm,
        borderSideMm: template.borderSideMm,
        borderBottomMm: template.borderBottomMm,
        photoWidthMm: Math.max(5, cellW - template.borderSideMm * 2),
        photoHeightMm: Math.max(5, cellH - template.borderTopMm - template.borderBottomMm),
        supportsCaption: template.supportsCaption,
        groupSize: template.groupSize,
      };
    }

    const border = Math.min(settings.albumBorderMm, Math.min(cellW, cellH) * 0.2);
    return {
      cardWidthMm: cellW,
      cardHeightMm: cellH,
      borderTopMm: border,
      borderSideMm: border,
      borderBottomMm: border,
      photoWidthMm: Math.max(1, cellW - border * 2),
      photoHeightMm: Math.max(1, cellH - border * 2),
      supportsCaption: false,
      groupSize: template.groupSize,
    };
  }

  if (template.mode === 'calendar') {
    const isFullSheet = settings.calendarConfig.sizeMode === 'full-sheet';
    const variant = getDefaultCalendarVariant(settings.templateId);

    let cardWidthMm: number;
    let cardHeightMm: number;

    if (isFullSheet) {
      cardWidthMm = Math.max(20, usableWidthMm);
      cardHeightMm = Math.max(20, usableHeightMm);
    } else if (variant === 'wall') {
      // Portrait wall card (90 x 132 mm fits 4 per A4 Portrait)
      cardWidthMm = Math.min(90, Math.max(50, usableWidthMm));
      cardHeightMm = cardWidthMm * (132 / 90);
      if (cardHeightMm > usableHeightMm) {
        cardHeightMm = Math.max(40, usableHeightMm);
        cardWidthMm = Math.min(usableWidthMm, cardHeightMm * (90 / 132));
      }
    } else if (variant === 'moments') {
      // Portrait 2:3 floral moments card (90 x 135 mm fits 4 per A4 Portrait)
      cardWidthMm = Math.min(90, Math.max(50, usableWidthMm));
      cardHeightMm = cardWidthMm * 1.5;
      if (cardHeightMm > usableHeightMm) {
        cardHeightMm = Math.max(40, usableHeightMm);
        cardWidthMm = Math.min(usableWidthMm, cardHeightMm / 1.5);
      }
    } else {
      cardWidthMm = Math.min(180, Math.max(90, usableWidthMm));
      cardHeightMm = cardWidthMm * (9 / 16);
      if (cardHeightMm > usableHeightMm && usableWidthMm >= usableHeightMm) {
        cardHeightMm = Math.max(40, usableHeightMm);
        cardWidthMm = Math.min(usableWidthMm, cardHeightMm * (16 / 9));
      }
    }

    const sub = getCalendarSubRects(variant, cardWidthMm, cardHeightMm);

    return {
      cardWidthMm,
      cardHeightMm,
      borderTopMm: sub.photoRect.y,
      borderSideMm: sub.photoRect.x,
      borderBottomMm: cardHeightMm - sub.photoRect.y - sub.photoRect.height,
      photoWidthMm: sub.photoRect.width,
      photoHeightMm: sub.photoRect.height,
      supportsCaption: template.supportsCaption,
      groupSize: 1,
    };
  }

  if (template.mode === 'planner') {
    const mode = settings.dailyHabitsConfig?.layoutMode ?? 'mini-8';
    const gap = Math.max(0, settings.gapMm);
    const { cols, rows } = resolveDailyHabitsGrid(
      mode,
      usableWidthMm,
      usableHeightMm,
      gap
    );
    const cellW = Math.max(5, (usableWidthMm - gap * (cols - 1)) / cols);
    const cellH = Math.max(5, (usableHeightMm - gap * (rows - 1)) / rows);
    const fitted = resolveDailyHabitsCardSize(mode, cellW, cellH);

    return {
      cardWidthMm: fitted.widthMm,
      cardHeightMm: fitted.heightMm,
      borderTopMm: 0,
      borderSideMm: 0,
      borderBottomMm: 0,
      photoWidthMm: fitted.widthMm,
      photoHeightMm: fitted.heightMm,
      supportsCaption: false,
      groupSize: 1,
    };
  }

  if (template.mode === 'album-samples') {
    const mode = settings.albumSamplesConfig?.layoutMode ?? 'full-sheet';
    const gap = Math.max(0, settings.gapMm);
    const { cols, rows } = resolveAlbumSamplesGrid(
      mode,
      usableWidthMm,
      usableHeightMm,
      gap
    );
    const cellW = Math.max(5, (usableWidthMm - gap * (cols - 1)) / cols);
    const cellH = Math.max(5, (usableHeightMm - gap * (rows - 1)) / rows);
    const fitted = resolveAlbumSamplesCardSize(cellW, cellH);

    return {
      cardWidthMm: fitted.widthMm,
      cardHeightMm: fitted.heightMm,
      borderTopMm: 0,
      borderSideMm: 0,
      borderBottomMm: 0,
      photoWidthMm: fitted.widthMm,
      photoHeightMm: fitted.heightMm,
      supportsCaption: false,
      groupSize: 1,
    };
  }

  if (template.mode === 'photo-album') {
    const albumCfg = settings.albumConfig ?? DEFAULT_ALBUM_CONFIG;
    const sizeMode = albumCfg.sizeMode;
    let cardWidthMm = Math.max(20, usableWidthMm);
    let cardHeightMm = Math.max(20, usableHeightMm);

    if (sizeMode === 'editorial-4x5') {
      const ratio = 4 / 5;
      cardWidthMm = usableWidthMm;
      cardHeightMm = cardWidthMm / ratio;
      if (cardHeightMm > usableHeightMm) {
        cardHeightMm = usableHeightMm;
        cardWidthMm = cardHeightMm * ratio;
      }
    } else if (sizeMode === 'compact-2up') {
      const ratio = 4 / 5;
      const gap = Math.max(0, settings.gapMm);
      const cellW = Math.max(10, (usableWidthMm - gap) / 2);
      const cellH = Math.max(10, (usableHeightMm - gap) / 2);

      // Compare 2x1 horizontal vs 1x2 vertical and pick larger 4:5 card
      let hW = cellW;
      let hH = hW / ratio;
      if (hH > usableHeightMm) {
        hH = usableHeightMm;
        hW = hH * ratio;
      }
      let vW = usableWidthMm;
      let vH = vW / ratio;
      if (vH > cellH) {
        vH = cellH;
        vW = vH * ratio;
      }
      if (hW >= vW) {
        cardWidthMm = hW;
        cardHeightMm = hH;
      } else {
        cardWidthMm = vW;
        cardHeightMm = vH;
      }
    }

    return {
      cardWidthMm,
      cardHeightMm,
      borderTopMm: 0,
      borderSideMm: 0,
      borderBottomMm: 0,
      photoWidthMm: cardWidthMm,
      photoHeightMm: cardHeightMm,
      supportsCaption: false,
      groupSize: 1,
    };
  }

  // Custom Size Mode
  const rawW = Math.max(10, toMm(settings.customConfig.width, settings.customConfig.unit));
  const rawH = Math.max(10, toMm(settings.customConfig.height, settings.customConfig.unit));
  const mode = settings.customConfig.frameMode;

  let bTop = 0;
  let bSide = 0;
  let bBottom = 0;
  let supportsCaption = false;

  if (mode === 'thin-border') {
    const border = Math.max(1, Math.min(settings.albumBorderMm || 3, Math.min(rawW, rawH) * 0.15));
    bTop = border;
    bSide = border;
    bBottom = border;
  } else if (mode === 'polaroid-chin') {
    bSide = Math.max(3, Math.min(6, rawW * 0.06));
    bTop = bSide;
    bBottom = Math.max(10, Math.min(24, rawH * 0.21));
    supportsCaption = true;
  }

  return {
    cardWidthMm: rawW,
    cardHeightMm: rawH,
    borderTopMm: bTop,
    borderSideMm: bSide,
    borderBottomMm: bBottom,
    photoWidthMm: Math.max(1, rawW - bSide * 2),
    photoHeightMm: Math.max(1, rawH - bTop - bBottom),
    supportsCaption,
    groupSize: 1,
  };
}

export function calculateSheetLayout(settings: StudioSettings): SheetLayoutSummary {
  const { pageWidthMm, pageHeightMm } = getPaperDimensionsMm(settings);
  const margin = Math.max(0, settings.marginMm);
  const gap = Math.max(0, settings.gapMm);

  const usableWidthMm = Math.max(0, pageWidthMm - margin * 2);
  const usableHeightMm = Math.max(0, pageHeightMm - margin * 2);

  const template = TEMPLATE_PRESETS[settings.templateId];
  const baseCard = resolveBaseCardDimensions(settings, usableWidthMm, usableHeightMm);

  let cols = 0;
  let rows = 0;
  let rotatedOnSheet = false;
  let finalCardWidthMm = baseCard.cardWidthMm;
  let finalCardHeightMm = baseCard.cardHeightMm;

  if (template.mode === 'grid') {
    cols = template.gridCols ?? 2;
    rows = template.gridRows ?? 2;
  } else if (template.mode === 'planner') {
    const mode = settings.dailyHabitsConfig?.layoutMode ?? 'mini-8';
    const resolved = resolveDailyHabitsGrid(mode, usableWidthMm, usableHeightMm, gap);
    cols = resolved.cols;
    rows = resolved.rows;
  } else if (template.mode === 'album-samples') {
    const mode = settings.albumSamplesConfig?.layoutMode ?? 'full-sheet';
    const resolved = resolveAlbumSamplesGrid(mode, usableWidthMm, usableHeightMm, gap);
    cols = resolved.cols;
    rows = resolved.rows;
  } else if (template.mode === 'photo-album') {
    const sizeMode = settings.albumConfig?.sizeMode ?? 'editorial-4x5';
    if (sizeMode === 'compact-2up') {
      const ratio = 4 / 5;
      const cellW = Math.max(10, (usableWidthMm - gap) / 2);
      const cellH = Math.max(10, (usableHeightMm - gap) / 2);
      const hW = Math.min(cellW, usableHeightMm * ratio);
      const vW = Math.min(usableWidthMm, cellH * ratio);
      if (hW >= vW) {
        cols = 2;
        rows = 1;
      } else {
        cols = 1;
        rows = 2;
      }
    } else {
      cols = 1;
      rows = 1;
    }
  } else if (template.mode === 'calendar' && settings.calendarConfig.sizeMode === 'full-sheet') {
    cols = 1;
    rows = 1;
  } else {
    const uprightCols =
      usableWidthMm + EPS >= baseCard.cardWidthMm
        ? Math.floor((usableWidthMm + gap + EPS) / (baseCard.cardWidthMm + gap))
        : 0;
    const uprightRows =
      usableHeightMm + EPS >= baseCard.cardHeightMm
        ? Math.floor((usableHeightMm + gap + EPS) / (baseCard.cardHeightMm + gap))
        : 0;
    const uprightCount = uprightCols * uprightRows;

    const rotCols =
      usableWidthMm + EPS >= baseCard.cardHeightMm
        ? Math.floor((usableWidthMm + gap + EPS) / (baseCard.cardHeightMm + gap))
        : 0;
    const rotRows =
      usableHeightMm + EPS >= baseCard.cardWidthMm
        ? Math.floor((usableHeightMm + gap + EPS) / (baseCard.cardWidthMm + gap))
        : 0;
    const rotCount = rotCols * rotRows;

    if (
      template.mode !== 'calendar' &&
      template.groupSize === 1 &&
      settings.autoRotateToFit &&
      rotCount > uprightCount
    ) {
      cols = rotCols;
      rows = rotRows;
      rotatedOnSheet = true;
      finalCardWidthMm = baseCard.cardHeightMm;
      finalCardHeightMm = baseCard.cardWidthMm;
    } else {
      cols = uprightCols;
      rows = uprightRows;
    }
  }

  const perPage = cols * rows;
  const fitsOnPage = perPage > 0 && usableWidthMm > 5 && usableHeightMm > 5;

  if (!fitsOnPage) {
    return {
      pageWidthMm,
      pageHeightMm,
      usableWidthMm,
      usableHeightMm,
      cols: 0,
      rows: 0,
      perPage: 0,
      fitsOnPage: false,
      errorReason:
        usableWidthMm <= 5 || usableHeightMm <= 5
          ? 'Page margins are too large for this paper size.'
          : `Template (${baseCard.cardWidthMm.toFixed(1)} × ${baseCard.cardHeightMm.toFixed(1)} mm) exceeds printable area (${usableWidthMm.toFixed(1)} × ${usableHeightMm.toFixed(1)} mm). Reduce margins or switch paper/orientation.`,
      cardGeometry: { ...baseCard, rotatedOnSheet: false },
      gridOffsetXMm: margin,
      gridOffsetYMm: margin,
      cellPositions: [],
    };
  }

  const totalGridW = cols * finalCardWidthMm + (cols - 1) * gap;
  const totalGridH = rows * finalCardHeightMm + (rows - 1) * gap;

  const gridOffsetXMm = margin + (usableWidthMm - totalGridW) / 2;
  const gridOffsetYMm = margin + (usableHeightMm - totalGridH) / 2;

  const cellPositions: Omit<PlacedSlotLayout, 'slotIndex' | 'cardIndex' | 'subPhotos'>[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xMm = gridOffsetXMm + c * (finalCardWidthMm + gap);
      const yMm = gridOffsetYMm + r * (finalCardHeightMm + gap);

      if (!rotatedOnSheet) {
        const photoXMm = xMm + baseCard.borderSideMm;
        const photoYMm = yMm + baseCard.borderTopMm;
        const captionAreaMm = baseCard.supportsCaption
          ? {
              xMm: xMm + baseCard.borderSideMm,
              yMm: photoYMm + baseCard.photoHeightMm,
              widthMm: baseCard.photoWidthMm,
              heightMm: baseCard.borderBottomMm,
            }
          : null;

        cellPositions.push({
          col: c,
          row: r,
          xMm,
          yMm,
          cardWidthMm: finalCardWidthMm,
          cardHeightMm: finalCardHeightMm,
          photoXMm,
          photoYMm,
          photoWidthMm: baseCard.photoWidthMm,
          photoHeightMm: baseCard.photoHeightMm,
          captionAreaMm,
          rotatedOnSheet: false,
        });
      } else {
        const photoXMm = xMm + baseCard.borderBottomMm;
        const photoYMm = yMm + baseCard.borderSideMm;
        const captionAreaMm = baseCard.supportsCaption
          ? {
              xMm,
              yMm: yMm + baseCard.borderSideMm,
              widthMm: baseCard.borderBottomMm,
              heightMm: baseCard.photoWidthMm,
            }
          : null;

        cellPositions.push({
          col: c,
          row: r,
          xMm,
          yMm,
          cardWidthMm: finalCardWidthMm,
          cardHeightMm: finalCardHeightMm,
          photoXMm,
          photoYMm,
          photoWidthMm: baseCard.photoHeightMm,
          photoHeightMm: baseCard.photoWidthMm,
          captionAreaMm,
          rotatedOnSheet: true,
        });
      }
    }
  }

  return {
    pageWidthMm,
    pageHeightMm,
    usableWidthMm,
    usableHeightMm,
    cols,
    rows,
    perPage,
    fitsOnPage: true,
    cardGeometry: {
      ...baseCard,
      cardWidthMm: finalCardWidthMm,
      cardHeightMm: finalCardHeightMm,
      rotatedOnSheet,
    },
    gridOffsetXMm,
    gridOffsetYMm,
    cellPositions,
  };
}

export function buildSubPhotoPlacements(
  templateId: StudioSettings['templateId'],
  cell: Omit<PlacedSlotLayout, 'slotIndex' | 'cardIndex' | 'subPhotos'>,
  baseSlotIndex: number
): SubPhotoPlacement[] {
  if (templateId === 'photobooth-3' || templateId === 'photobooth-4') {
    const count = templateId === 'photobooth-3' ? 3 : 4;
    const innerGap = 2.8;
    const frameH = Math.max(
      4,
      (cell.photoHeightMm - innerGap * (count - 1)) / count
    );
    return Array.from({ length: count }, (_, idx) => ({
      subIndex: idx,
      slotIndex: baseSlotIndex + idx,
      photoXMm: cell.photoXMm,
      photoYMm: cell.photoYMm + idx * (frameH + innerGap),
      photoWidthMm: cell.photoWidthMm,
      photoHeightMm: frameH,
    }));
  }

  if (templateId === 'collage-hero') {
    const innerGap = 3.5;
    const heroH = Math.max(10, cell.photoHeightMm * 0.64 - innerGap / 2);
    const thumbH = Math.max(8, cell.photoHeightMm - heroH - innerGap);
    const thumbW = Math.max(8, (cell.photoWidthMm - innerGap * 2) / 3);
    const thumbY = cell.photoYMm + heroH + innerGap;

    return [
      {
        subIndex: 0,
        slotIndex: baseSlotIndex,
        photoXMm: cell.photoXMm,
        photoYMm: cell.photoYMm,
        photoWidthMm: cell.photoWidthMm,
        photoHeightMm: heroH,
      },
      ...[0, 1, 2].map((tIdx) => ({
        subIndex: tIdx + 1,
        slotIndex: baseSlotIndex + tIdx + 1,
        photoXMm: cell.photoXMm + tIdx * (thumbW + innerGap),
        photoYMm: thumbY,
        photoWidthMm: thumbW,
        photoHeightMm: thumbH,
      })),
    ];
  }

  return [
    {
      subIndex: 0,
      slotIndex: baseSlotIndex,
      photoXMm: cell.photoXMm,
      photoYMm: cell.photoYMm,
      photoWidthMm: cell.photoWidthMm,
      photoHeightMm: cell.photoHeightMm,
    },
  ];
}

export function paginateSlots(
  slots: PrintSlot[],
  summary: SheetLayoutSummary,
  settings?: StudioSettings
): PageLayout[] {
  if (!summary.fitsOnPage || summary.perPage <= 0) {
    return [];
  }

  if (slots.length === 0) {
    return [
      {
        pageIndex: 0,
        side: 'front',
        frontPageNumber: 1,
        slots: [],
      },
    ];
  }

  const templateId = settings?.templateId ?? 'classic-polaroid';
  const includeBackPages = Boolean(settings?.doubleSidedBackPages);
  const pages: PageLayout[] = [];

  if (settings && isPhotoAlbumTemplate(templateId)) {
    const configuredCount = settings.albumConfig?.pages?.length ?? 1;
    const effectiveAlbumPages = resolveEffectiveAlbumPages(settings, slots.length);
    const placedCards: PlacedSlotLayout[] = [];
    let slotCursor = 0;

    for (let aIdx = 0; aIdx < effectiveAlbumPages.length; aIdx++) {
      if (slotCursor >= slots.length && aIdx >= configuredCount) {
        break;
      }
      const albumPage = effectiveAlbumPages[aIdx];
      const slotCount = getAlbumStyleSlotCount(albumPage.styleId);
      const cellIndex = placedCards.length % summary.perPage;
      const cell = summary.cellPositions[cellIndex];
      const subPhotos = resolveAlbumSubPhotoPlacements(
        albumPage.styleId,
        cell,
        slotCursor
      );
      placedCards.push({
        ...cell,
        cardIndex: aIdx,
        slotIndex: slotCursor,
        subPhotos,
        albumPageIndex: aIdx,
      });
      slotCursor += slotCount;
    }

    const totalFrontPages = Math.max(1, Math.ceil(placedCards.length / summary.perPage));
    for (let p = 0; p < totalFrontPages; p++) {
      const start = p * summary.perPage;
      const end = Math.min(placedCards.length, start + summary.perPage);
      const frontSlots = placedCards.slice(start, end);
      pages.push({
        pageIndex: pages.length,
        side: 'front',
        frontPageNumber: p + 1,
        slots: frontSlots,
      });

      if (includeBackPages) {
        const backSlots: PlacedSlotLayout[] = frontSlots.map((card) => ({
          ...card,
          xMm: summary.pageWidthMm - card.xMm - card.cardWidthMm,
        }));
        pages.push({
          pageIndex: pages.length,
          side: 'back',
          frontPageNumber: p + 1,
          slots: backSlots,
        });
      }
    }

    return pages;
  }

  const groupSize = summary.cardGeometry.groupSize || 1;
  const totalCards = Math.ceil(slots.length / groupSize);
  const totalFrontPages = Math.ceil(totalCards / summary.perPage);

  for (let p = 0; p < totalFrontPages; p++) {
    const startCard = p * summary.perPage;
    const endCard = Math.min(totalCards, startCard + summary.perPage);
    const frontSlots: PlacedSlotLayout[] = [];

    for (let cIdx = startCard; cIdx < endCard; cIdx++) {
      const cell = summary.cellPositions[cIdx - startCard];
      const baseSlotIndex = cIdx * groupSize;
      frontSlots.push({
        ...cell,
        cardIndex: cIdx,
        slotIndex: baseSlotIndex,
        subPhotos: buildSubPhotoPlacements(templateId, cell, baseSlotIndex),
      });
    }

    pages.push({
      pageIndex: pages.length,
      side: 'front',
      frontPageNumber: p + 1,
      slots: frontSlots,
    });

    if (includeBackPages) {
      // Mirror horizontally across sheet for duplex long-edge flip alignment
      const backSlots: PlacedSlotLayout[] = frontSlots.map((card) => ({
        ...card,
        xMm: summary.pageWidthMm - card.xMm - card.cardWidthMm,
      }));
      pages.push({
        pageIndex: pages.length,
        side: 'back',
        frontPageNumber: p + 1,
        slots: backSlots,
      });
    }
  }

  return pages;
}

/**
 * Returns the unique, sorted slot indices belonging to a given page.
 */
export function getPageSlotIndices(page: PageLayout, totalSlots: number): number[] {
  const indices = new Set<number>();
  for (const card of page.slots) {
    for (const sub of card.subPhotos) {
      if (sub.slotIndex >= 0 && sub.slotIndex < totalSlots) {
        indices.add(sub.slotIndex);
      }
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

/**
 * Removes all slots placed on the given page and returns the remaining slots.
 */
export function removePageSlots(
  slots: PrintSlot[],
  page: PageLayout
): {
  nextSlots: PrintSlot[];
  removedSlots: PrintSlot[];
  firstRemovedIndex: number;
} {
  const indices = getPageSlotIndices(page, slots.length);
  if (indices.length === 0) {
    return { nextSlots: slots, removedSlots: [], firstRemovedIndex: -1 };
  }

  const indexSet = new Set(indices);
  const nextSlots: PrintSlot[] = [];
  const removedSlots: PrintSlot[] = [];

  slots.forEach((slot, idx) => {
    if (indexSet.has(idx)) {
      removedSlots.push(slot);
    } else {
      nextSlots.push(slot);
    }
  });

  return {
    nextSlots,
    removedSlots,
    firstRemovedIndex: indices[0],
  };
}

export function computeImageDrawMetrics(params: {
  naturalWidth: number;
  naturalHeight: number;
  rotation: 0 | 90 | 180 | 270;
  zoom: number;
  panX: number;
  panY: number;
  targetWidth: number;
  targetHeight: number;
}) {
  const {
    naturalWidth,
    naturalHeight,
    rotation,
    zoom,
    panX,
    panY,
    targetWidth,
    targetHeight,
  } = params;

  const isRotatedOdd = rotation % 180 !== 0;
  const rotW = isRotatedOdd ? naturalHeight : naturalWidth;
  const rotH = isRotatedOdd ? naturalWidth : naturalHeight;

  const baseScale = Math.max(targetWidth / rotW, targetHeight / rotH);
  const scale = baseScale * Math.max(1, zoom);

  const drawW = rotW * scale;
  const drawH = rotH * scale;

  const maxOffsetX = Math.max(0, (drawW - targetWidth) / 2);
  const maxOffsetY = Math.max(0, (drawH - targetHeight) / 2);

  const clampedPanX = Math.max(-1, Math.min(1, panX));
  const clampedPanY = Math.max(-1, Math.min(1, panY));

  const offsetX = clampedPanX * maxOffsetX;
  const offsetY = clampedPanY * maxOffsetY;

  return {
    scale,
    drawW,
    drawH,
    unrotatedDrawW: naturalWidth * scale,
    unrotatedDrawH: naturalHeight * scale,
    maxOffsetX,
    maxOffsetY,
    offsetX,
    offsetY,
    centerX: targetWidth / 2 + offsetX,
    centerY: targetHeight / 2 + offsetY,
  };
}

/**
 * Estimates effective print DPI for a photo slot at its current zoom and physical frame size.
 */
export function estimateEffectivePrintDpi(params: {
  naturalWidth: number;
  naturalHeight: number;
  rotation: 0 | 90 | 180 | 270;
  zoom: number;
  photoWidthMm: number;
  photoHeightMm: number;
}): number {
  const { naturalWidth, naturalHeight, rotation, zoom, photoWidthMm, photoHeightMm } =
    params;
  if (photoWidthMm <= 0 || photoHeightMm <= 0) return 300;
  const isOdd = rotation % 180 !== 0;
  const rotW = isOdd ? naturalHeight : naturalWidth;
  const rotH = isOdd ? naturalWidth : naturalHeight;
  const targetWIn = photoWidthMm / MM_PER_INCH;
  const targetHIn = photoHeightMm / MM_PER_INCH;

  // Cover-crop scales by max(targetW/rotW, targetH/rotH) * zoom; pixels per inch = 1 / scale_in_inches
  const scaleW = targetWIn / rotW;
  const scaleH = targetHIn / rotH;
  const coverScale = Math.max(scaleW, scaleH) * Math.max(1, zoom);
  return Math.round(1 / coverScale);
}

export function getContrastingCaptionColor(
  frameColorHex: string,
  mode: 'auto' | 'dark' | 'light'
): string {
  if (mode === 'dark') return '#1F2937';
  if (mode === 'light') return '#F4F4F5';

  const hex = frameColorHex.replace('#', '');
  if (hex.length !== 6) return '#1F2937';
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5 ? '#F4F4F5' : '#27272A';
}
