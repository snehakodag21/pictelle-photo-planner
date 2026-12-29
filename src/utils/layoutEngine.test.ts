import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../constants/presets';
import type { PrintSlot, StudioSettings } from '../types/studio';
import {
  calculateSheetLayout,
  computeImageDrawMetrics,
  estimateEffectivePrintDpi,
  getContrastingCaptionColor,
  getPageSlotIndices,
  paginateSlots,
  removePageSlots,
} from './layoutEngine';
import {
  buildMomentsCalendarSlots,
  getCalendarSubRects,
  getMonthCalendarMatrix,
  getSixRowCalendarMatrix,
  isPhotoFreeTemplate,
  resolveSlotCalendarMeta,
} from './calendarMath';
import {
  buildDailyHabitsAssets,
  buildDailyHabitsSlots,
  DAILY_HABITS_ASPECT_RATIO,
  DAILY_HABITS_SHEETS,
  DEFAULT_DAILY_HABITS_CONFIG,
  isDailyHabitsTemplate,
} from './dailyHabits';
import {
  getBowPlacement,
  GINGHAM_VARIANT_ORDER,
  isBlueGinghamVariant,
  isPinkBowThemeActive,
  PINK_BOW_FRAME_RATIO,
  resolveCardGinghamVariant,
  variantUsesDecoratedChin,
} from './pinkBowTheme';
import {
  ALBUM_STYLE_ORDER,
  createDefaultAlbumPage,
  DEFAULT_ALBUM_CONFIG,
  getAlbumPageSlotRange,
  getAlbumPhotoFrames,
  getAlbumStyleSlotCount,
  isPhotoAlbumTemplate,
  resolveAlbumFrameInnerRect,
  resolveEffectiveAlbumPages,
} from './photoAlbum';
import {
  ALBUM_SAMPLE_SHEETS,
  ALBUM_SAMPLES_ASPECT_RATIO,
  buildAlbumSamplesAssets,
  buildAlbumSamplesSlots,
  DEFAULT_ALBUM_SAMPLES_CONFIG,
  isAlbumSamplesTemplate,
} from './albumSamples';

function makeSlots(count: number): PrintSlot[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `slot-${i}`,
    assetId: `asset-${i}`,
    zoom: 1,
    panX: 0,
    panY: 0,
    rotation: 0,
    filter: 'original',
    caption: '',
  }));
}

describe('Smart Auto-Layout Engine', () => {
  it('fits 4 Classic Polaroids on Portrait A4 and paginates 12 photos into 3 pages', () => {
    const polaroidSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      orientation: 'portrait',
      templateId: 'classic-polaroid',
      marginMm: 10,
      gapMm: 6,
    };
    const layout = calculateSheetLayout(polaroidSettings);
    expect(layout.fitsOnPage).toBe(true);
    expect(layout.cols).toBe(2);
    expect(layout.rows).toBe(2);
    expect(layout.perPage).toBe(4);
    expect(layout.pageWidthMm).toBe(210);
    expect(layout.pageHeightMm).toBe(297);

    const pages = paginateSlots(makeSlots(12), layout);
    expect(pages).toHaveLength(3);
    expect(pages[0].slots).toHaveLength(4);
    expect(pages[1].slots).toHaveLength(4);
    expect(pages[2].slots).toHaveLength(4);
  });

  it('supports Landscape orientation by swapping paper width and height', () => {
    const settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: '4x6',
      orientation: 'landscape',
      templateId: 'instax-wide',
      marginMm: 5,
      gapMm: 4,
    };
    const layout = calculateSheetLayout(settings);
    expect(layout.pageWidthMm).toBe(152);
    expect(layout.pageHeightMm).toBe(102);
    // 108x86 Instax Wide fits 1x1 inside 142x92 usable area
    expect(layout.fitsOnPage).toBe(true);
    expect(layout.perPage).toBe(1);
  });

  it('computes Instax Mini fit accurately on A4', () => {
    const settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a4',
      orientation: 'portrait',
      templateId: 'instax-mini',
      marginMm: 8,
      gapMm: 4,
    };
    const layout = calculateSheetLayout(settings);
    // usable = 194 x 281. 54*3 + 8 = 170 <= 194; 86*3 + 8 = 266 <= 281 -> 3x3 = 9
    expect(layout.cols).toBe(3);
    expect(layout.rows).toBe(3);
    expect(layout.perPage).toBe(9);
  });

  it('calculates dynamic 2x2 and 3x3 album grid dimensions within printable area', () => {
    const settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'letter',
      orientation: 'portrait',
      templateId: 'album-3x3',
      marginMm: 10,
      gapMm: 5,
    };
    const layout = calculateSheetLayout(settings);
    expect(layout.cols).toBe(3);
    expect(layout.rows).toBe(3);
    expect(layout.perPage).toBe(9);
    const expectedW = (215.9 - 20 - 10) / 3;
    const expectedH = (279.4 - 20 - 10) / 3;
    expect(layout.cardGeometry.cardWidthMm).toBeCloseTo(expectedW, 4);
    expect(layout.cardGeometry.cardHeightMm).toBeCloseTo(expectedH, 4);
  });

  it('converts Custom Size inches to mm and calculates auto-rotate fit', () => {
    const settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a5', // 148 x 210 mm
      orientation: 'portrait',
      templateId: 'custom',
      marginMm: 5, // usable 138 x 200
      gapMm: 4,
      autoRotateToFit: true,
      customConfig: {
        width: 4,
        height: 2.5,
        unit: 'in', // 101.6 x 63.5 mm
        frameMode: 'borderless',
      },
    };
    const layout = calculateSheetLayout(settings);
    // Upright: 101.6 -> 1 col, 63.5 -> 3 rows = 3
    // Rotated: 63.5*2 + 4 = 131 <= 138 (2 cols), 101.6*1 <= 200 (1 row) = 2 (upright wins: 3)
    expect(layout.fitsOnPage).toBe(true);
    expect(layout.perPage).toBe(3);
    expect(layout.cardGeometry.rotatedOnSheet).toBe(false);
  });

  it('reports error when template exceeds printable paper dimensions', () => {
    const settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: '4x6', // 102 x 152 mm
      orientation: 'portrait',
      templateId: 'instax-wide', // 108 x 86 mm
      marginMm: 5,
      autoRotateToFit: false,
    };
    const layout = calculateSheetLayout(settings);
    expect(layout.fitsOnPage).toBe(false);
    expect(layout.perPage).toBe(0);
    expect(layout.errorReason).toBeTruthy();
  });

  it('clamps pan and computes cover-crop draw metrics cleanly with 90-deg rotation', () => {
    const metrics = computeImageDrawMetrics({
      naturalWidth: 4000,
      naturalHeight: 2000,
      rotation: 90, // rotated becomes 2000 x 4000
      zoom: 1,
      panX: 2, // should clamp to 1
      panY: -2, // should clamp to -1
      targetWidth: 100,
      targetHeight: 100,
    });
    // rotW=2000, rotH=4000 -> baseScale = max(100/2000, 100/4000) = 0.05
    expect(metrics.drawW).toBeCloseTo(100, 5);
    expect(metrics.drawH).toBeCloseTo(200, 5);
    expect(metrics.maxOffsetX).toBeCloseTo(0, 5);
    expect(metrics.maxOffsetY).toBeCloseTo(50, 5);
    expect(metrics.offsetY).toBeCloseTo(-50, 5);
  });

  it('selects contrasting caption ink color for dark vs light frames', () => {
    expect(getContrastingCaptionColor('#FFFFFF', 'auto')).toBe('#27272A');
    expect(getContrastingCaptionColor('#18181B', 'auto')).toBe('#F4F4F5');
  });

  it('fits 2 Desk Calendar cards on Portrait A4 and 1 in Full Sheet mode', () => {
    const deskSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a4',
      orientation: 'portrait',
      marginMm: 10,
      templateId: 'calendar-month',
      calendarConfig: {
        ...DEFAULT_SETTINGS.calendarConfig,
        sizeMode: 'desk-card',
      },
    };
    const deskLayout = calculateSheetLayout(deskSettings);
    expect(deskLayout.fitsOnPage).toBe(true);
    expect(deskLayout.cols).toBe(1);
    expect(deskLayout.rows).toBe(2);
    expect(deskLayout.perPage).toBe(2);

    const fullLayout = calculateSheetLayout({
      ...deskSettings,
      orientation: 'landscape',
      calendarConfig: {
        ...deskSettings.calendarConfig,
        sizeMode: 'full-sheet',
      },
    });
    expect(fullLayout.fitsOnPage).toBe(true);
    expect(fullLayout.perPage).toBe(1);
    expect(fullLayout.cardGeometry.cardWidthMm).toBeCloseTo(277, 4);
    expect(fullLayout.cardGeometry.cardHeightMm).toBeCloseTo(190, 4);
  });

  it('generates exact calendar dates and advances months across slots while skipping cover overrides', () => {
    // June 2024 had June 1 on Saturday (weekday index 6) and 30 days (matching the user reference image)
    const june2024 = getMonthCalendarMatrix(2024, 5);
    expect(june2024[0]).toEqual([null, null, null, null, null, null, 1]);
    expect(june2024[4]).toEqual([23, 24, 25, 26, 27, 28, 29]);
    expect(june2024[5][0]).toBe(30);

    const settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      templateId: 'calendar-month',
      calendarConfig: {
        ...DEFAULT_SETTINGS.calendarConfig,
        year: 2027,
        startMonth: 0, // January
        autoAdvanceMonths: true,
      },
    };
    const slots = makeSlots(3);
    slots[0].calendarRoleOverride = 'cover';

    const meta0 = resolveSlotCalendarMeta(settings, slots, 0);
    const meta1 = resolveSlotCalendarMeta(settings, slots, 1);
    const meta2 = resolveSlotCalendarMeta(settings, slots, 2);

    expect(meta0.variant).toBe('cover');
    expect(meta1).toMatchObject({ variant: 'month', year: 2027, monthIndex: 0, monthName: 'January' });
    expect(meta2).toMatchObject({ variant: 'month', year: 2027, monthIndex: 1, monthName: 'February' });
  });

  it('groups Photo Booth 3-shot strips and Scrapbook Hero 4-in-1 collages cleanly', () => {
    const boothSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: '4x6',
      orientation: 'portrait',
      marginMm: 0,
      gapMm: 0,
      templateId: 'photobooth-3',
    };
    const boothLayout = calculateSheetLayout(boothSettings);
    expect(boothLayout.cols).toBe(2);
    expect(boothLayout.rows).toBe(1);
    expect(boothLayout.perPage).toBe(2);
    expect(boothLayout.cardGeometry.groupSize).toBe(3);

    const boothPages = paginateSlots(makeSlots(6), boothLayout, boothSettings);
    expect(boothPages).toHaveLength(1);
    expect(boothPages[0].slots).toHaveLength(2);
    expect(boothPages[0].slots[0].subPhotos).toHaveLength(3);
    expect(boothPages[0].slots[1].subPhotos.map((s) => s.slotIndex)).toEqual([3, 4, 5]);
  });

  it('generates mirrored duplex back pages and supports Monday-start wall calendar', () => {
    const duplexSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a4',
      orientation: 'portrait',
      templateId: 'classic-polaroid',
      doubleSidedBackPages: true,
    };
    const layout = calculateSheetLayout(duplexSettings);
    const pages = paginateSlots(makeSlots(2), layout, duplexSettings);
    expect(pages).toHaveLength(2);
    expect(pages[0].side).toBe('front');
    expect(pages[1].side).toBe('back');
    // Back card X is horizontally mirrored across the 210 mm A4 width
    const frontCard = pages[0].slots[0];
    const backCard = pages[1].slots[0];
    expect(backCard.xMm).toBeCloseTo(210 - frontCard.xMm - frontCard.cardWidthMm, 4);

    // Monday-start calendar: June 1, 2024 was Saturday -> index 5 when week starts Monday
    const monJune2024 = getMonthCalendarMatrix(2024, 5, 'mon');
    expect(monJune2024[0]).toEqual([null, null, null, null, null, 1, 2]);
  });

  it('calculates effective print DPI accurately with zoom and rotation', () => {
    // 3000x3000 photo in 10x10 inch (254x254 mm) frame at 1x zoom = 300 DPI; at 2x zoom = 150 DPI
    const dpi1x = estimateEffectivePrintDpi({
      naturalWidth: 3000,
      naturalHeight: 3000,
      rotation: 0,
      zoom: 1,
      photoWidthMm: 254,
      photoHeightMm: 254,
    });
    const dpi2x = estimateEffectivePrintDpi({
      naturalWidth: 3000,
      naturalHeight: 3000,
      rotation: 90,
      zoom: 2,
      photoWidthMm: 254,
      photoHeightMm: 254,
    });
    expect(dpi1x).toBe(300);
    expect(dpi2x).toBe(150);
  });

  it('fits 4 Floral Moments Calendar cards on Portrait A4 and always generates 6-row boxed grids', () => {
    const momentsSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a4',
      orientation: 'portrait',
      marginMm: 10,
      gapMm: 6,
      templateId: 'calendar-moments',
      calendarConfig: {
        ...DEFAULT_SETTINGS.calendarConfig,
        year: 2027,
        startMonth: 0,
        sizeMode: 'desk-card',
      },
    };

    const layout = calculateSheetLayout(momentsSettings);
    expect(layout.fitsOnPage).toBe(true);
    expect(layout.cols).toBe(2);
    expect(layout.rows).toBe(2);
    expect(layout.perPage).toBe(4);
    expect(layout.cardGeometry.cardWidthMm).toBeCloseTo(90, 4);
    expect(layout.cardGeometry.cardHeightMm).toBeCloseTo(135, 4);

    const slots = makeSlots(12);
    const pages = paginateSlots(slots, layout, momentsSettings);
    expect(pages).toHaveLength(3);

    const feb2027 = getSixRowCalendarMatrix(2027, 1, 'sun');
    expect(feb2027).toHaveLength(6);
    expect(feb2027[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(feb2027[4]).toEqual([28, null, null, null, null, null, null]);
    expect(feb2027[5]).toEqual([null, null, null, null, null, null, null]);

    const metaFeb = resolveSlotCalendarMeta(momentsSettings, slots, 1);
    expect(metaFeb).toMatchObject({
      variant: 'moments',
      year: 2027,
      monthIndex: 1,
      monthName: 'February',
    });

    const sub = getCalendarSubRects('moments', 90, 135);
    expect(sub.photoRect).toEqual({ x: 0, y: 0, width: 90, height: 135 });
    expect(sub.innerCardRect).not.toBeNull();

    expect(isPhotoFreeTemplate('calendar-moments')).toBe(true);
    expect(isPhotoFreeTemplate('calendar-month')).toBe(false);

    const builtSlots = buildMomentsCalendarSlots({
      ...momentsSettings,
      calendarConfig: {
        ...momentsSettings.calendarConfig,
        momentsNotes: { 0: 'New Year!', 1: 'Anniversary' },
      },
    });
    expect(builtSlots).toHaveLength(12);
    expect(builtSlots[0].assetId).toBe('');
    expect(builtSlots[0].caption).toBe('New Year!');
    expect(builtSlots[1].caption).toBe('Anniversary');
  });

  it('removes all slots belonging to a deleted page across single-slot and multi-slot templates', () => {
    const polaroidSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      orientation: 'portrait',
      templateId: 'classic-polaroid',
      marginMm: 10,
      gapMm: 6,
    };
    const layout = calculateSheetLayout(polaroidSettings);
    const slots = makeSlots(10); // 4 + 4 + 2 across 3 pages
    const pages = paginateSlots(slots, layout);
    expect(pages).toHaveLength(3);

    // Delete middle page (page 2 -> slots 4..7)
    expect(getPageSlotIndices(pages[1], slots.length)).toEqual([4, 5, 6, 7]);
    const afterMiddle = removePageSlots(slots, pages[1]);
    expect(afterMiddle.removedSlots.map((s) => s.id)).toEqual([
      'slot-4',
      'slot-5',
      'slot-6',
      'slot-7',
    ]);
    expect(afterMiddle.nextSlots.map((s) => s.id)).toEqual([
      'slot-0',
      'slot-1',
      'slot-2',
      'slot-3',
      'slot-8',
      'slot-9',
    ]);
    expect(afterMiddle.firstRemovedIndex).toBe(4);
    expect(paginateSlots(afterMiddle.nextSlots, layout)).toHaveLength(2);

    // Multi-slot template (photobooth-3: 3 slots per card) with partially filled final card
    const boothSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      templateId: 'photobooth-3',
    };
    const boothLayout = calculateSheetLayout(boothSettings);
    const boothSlots = makeSlots(boothLayout.perPage * 3 + 2);
    const boothPages = paginateSlots(boothSlots, boothLayout, boothSettings);
    expect(boothPages).toHaveLength(2);

    const lastPageIndices = getPageSlotIndices(boothPages[1], boothSlots.length);
    expect(lastPageIndices).toEqual([boothLayout.perPage * 3, boothLayout.perPage * 3 + 1]);
    const afterLast = removePageSlots(boothSlots, boothPages[1]);
    expect(afterLast.nextSlots).toHaveLength(boothLayout.perPage * 3);
    expect(paginateSlots(afterLast.nextSlots, boothLayout, boothSettings)).toHaveLength(1);
  });

  it('lays out 6 Pink Bow Polaroids (2x3) on A4 & Letter keeping authentic polaroid aspect ratio', () => {
    const a4Settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a4',
      orientation: 'portrait',
      marginMm: 10,
      gapMm: 6,
      templateId: 'pink-bow-polaroid',
      frameTheme: 'pink-bow-gingham',
    };

    const a4Layout = calculateSheetLayout(a4Settings);
    expect(a4Layout.fitsOnPage).toBe(true);
    expect(a4Layout.cols).toBe(2);
    expect(a4Layout.rows).toBe(3);
    expect(a4Layout.perPage).toBe(6);
    expect(
      a4Layout.cardGeometry.cardWidthMm / a4Layout.cardGeometry.cardHeightMm
    ).toBeCloseTo(PINK_BOW_FRAME_RATIO, 3);
    // Inner photo window stays near-square like the reference image
    const photoRatio =
      a4Layout.cardGeometry.photoWidthMm / a4Layout.cardGeometry.photoHeightMm;
    expect(photoRatio).toBeGreaterThan(0.9);
    expect(photoRatio).toBeLessThan(1.08);

    const pages = paginateSlots(makeSlots(14), a4Layout, a4Settings);
    expect(pages).toHaveLength(3);
    expect(pages[0].slots).toHaveLength(6);
    expect(pages[1].slots).toHaveLength(6);
    expect(pages[2].slots).toHaveLength(2);

    const letterLayout = calculateSheetLayout({
      ...a4Settings,
      paperSize: 'letter',
    });
    expect(letterLayout.fitsOnPage).toBe(true);
    expect(letterLayout.cols).toBe(2);
    expect(letterLayout.rows).toBe(3);
    expect(letterLayout.perPage).toBe(6);

    // Theme activation rules across all 6 gingham designs & mix mode
    expect(isPinkBowThemeActive({ templateId: 'pink-bow-polaroid', frameTheme: 'solid' })).toBe(true);
    expect(isPinkBowThemeActive({ templateId: 'classic-polaroid', frameTheme: 'pink-bow-gingham' })).toBe(true);
    expect(isPinkBowThemeActive({ templateId: 'classic-polaroid', frameTheme: 'blue-denim-stars' })).toBe(true);
    expect(isPinkBowThemeActive({ templateId: 'classic-polaroid', frameTheme: 'gingham-mix' })).toBe(true);
    expect(isPinkBowThemeActive({ templateId: 'classic-polaroid', frameTheme: 'solid' })).toBe(false);

    expect(GINGHAM_VARIANT_ORDER).toHaveLength(6);
    expect(resolveCardGinghamVariant({ templateId: 'pink-bow-polaroid', frameTheme: 'gingham-mix' }, 0)).toBe('pink-bow-gingham');
    expect(resolveCardGinghamVariant({ templateId: 'pink-bow-polaroid', frameTheme: 'gingham-mix' }, 4)).toBe('blue-denim-stars');
    expect(resolveCardGinghamVariant({ templateId: 'pink-bow-polaroid', frameTheme: 'gingham-mix' }, 7)).toBe('pink-tulip-butterfly');
    expect(resolveCardGinghamVariant({ templateId: 'pink-bow-polaroid', frameTheme: 'blue-gingham-plain' }, 2)).toBe('blue-gingham-plain');
    expect(isBlueGinghamVariant('blue-denim-stars')).toBe(true);
    expect(isBlueGinghamVariant('pink-tulip-butterfly')).toBe(false);
    expect(variantUsesDecoratedChin('pink-gingham-plain')).toBe(false);
    expect(variantUsesDecoratedChin('blue-gingham-plain')).toBe(false);
    expect(variantUsesDecoratedChin('pink-buttons-stars')).toBe(true);

    // Bow sits centered horizontally on the bottom chin
    const bow = getBowPlacement({
      cardX: 10,
      cardY: 20,
      cardWidth: 72,
      cardHeight: 88,
      borderBottom: 18,
    });
    expect(bow.centerX).toBeCloseTo(46, 4);
    expect(bow.centerY).toBeGreaterThan(90);
    expect(bow.centerY).toBeLessThan(108);
  });

  it('lays out all 4 bundled Daily Habits sheets at exact 2:3 aspect ratio with zero cropping', () => {
    expect(isDailyHabitsTemplate('daily-habits')).toBe(true);
    expect(isDailyHabitsTemplate('classic-polaroid')).toBe(false);
    expect(DAILY_HABITS_SHEETS).toHaveLength(4);

    const assets = buildDailyHabitsAssets();
    expect(Object.keys(assets)).toHaveLength(4);

    // Default A4 Landscape Mini 8-Up (4x2 = 8 cards, 2 copies of each design, ~275 DPI)
    const mini8Layout = calculateSheetLayout(DEFAULT_SETTINGS);
    expect(mini8Layout.fitsOnPage).toBe(true);
    expect(mini8Layout.cols).toBe(4);
    expect(mini8Layout.rows).toBe(2);
    expect(mini8Layout.perPage).toBe(8);
    expect(
      mini8Layout.cardGeometry.cardWidthMm / mini8Layout.cardGeometry.cardHeightMm
    ).toBeCloseTo(DAILY_HABITS_ASPECT_RATIO, 4);
    expect(mini8Layout.cardGeometry.cardWidthMm).toBeCloseTo(62.9, 0);
    expect(mini8Layout.cardGeometry.borderTopMm).toBe(0);

    const defaultSlots = buildDailyHabitsSlots(DEFAULT_SETTINGS);
    expect(defaultSlots).toHaveLength(8);
    const mini8Pages = paginateSlots(defaultSlots, mini8Layout, DEFAULT_SETTINGS);
    expect(mini8Pages).toHaveLength(1);
    expect(mini8Pages[0].slots).toHaveLength(8);

    // Instax Mini (3x3 = 9/pg, capped to authentic 54 x 81.1 mm sleeve fit, ~321 DPI)
    const instaxSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      orientation: 'portrait',
      gapMm: 6,
      dailyHabitsConfig: {
        ...DEFAULT_DAILY_HABITS_CONFIG,
        layoutMode: 'instax-mini',
        copiesPerDesign: 2,
      },
    };
    const instaxLayout = calculateSheetLayout(instaxSettings);
    expect(instaxLayout.cols).toBe(3);
    expect(instaxLayout.rows).toBe(3);
    expect(instaxLayout.perPage).toBe(9);
    expect(instaxLayout.cardGeometry.cardWidthMm).toBeCloseTo(54, 1);
    expect(
      instaxLayout.cardGeometry.cardWidthMm / instaxLayout.cardGeometry.cardHeightMm
    ).toBeCloseTo(DAILY_HABITS_ASPECT_RATIO, 4);

    // Tiny 16-Up (4x4 = 16 cards, 4 copies of each design on 1 A4 page)
    const tinySettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      orientation: 'portrait',
      gapMm: 4,
      dailyHabitsConfig: {
        ...DEFAULT_DAILY_HABITS_CONFIG,
        layoutMode: 'mini-16',
        copiesPerDesign: 4,
      },
    };
    const tinyLayout = calculateSheetLayout(tinySettings);
    expect(tinyLayout.cols).toBe(4);
    expect(tinyLayout.rows).toBe(4);
    expect(tinyLayout.perPage).toBe(16);
    const tinySlots = buildDailyHabitsSlots(tinySettings);
    expect(tinySlots).toHaveLength(16);
    expect(paginateSlots(tinySlots, tinyLayout, tinySettings)).toHaveLength(1);

    // A4 Portrait 4-Up grid puts all 4 designs on 1 page
    const grid4Settings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      orientation: 'portrait',
      gapMm: 6,
      dailyHabitsConfig: {
        ...DEFAULT_DAILY_HABITS_CONFIG,
        layoutMode: 'grid-2x2',
        copiesPerDesign: 1,
      },
    };
    const gridLayout = calculateSheetLayout(grid4Settings);
    expect(gridLayout.cols).toBe(2);
    expect(gridLayout.rows).toBe(2);
    expect(gridLayout.perPage).toBe(4);
    expect(
      gridLayout.cardGeometry.cardWidthMm / gridLayout.cardGeometry.cardHeightMm
    ).toBeCloseTo(DAILY_HABITS_ASPECT_RATIO, 4);

    // Full-sheet A4 Portrait prints 1 large sheet per page (4 pages total)
    const fullSettings: StudioSettings = {
      ...grid4Settings,
      dailyHabitsConfig: {
        ...DEFAULT_DAILY_HABITS_CONFIG,
        layoutMode: 'full-sheet',
        copiesPerDesign: 1,
      },
    };
    const fullLayout = calculateSheetLayout(fullSettings);
    expect(fullLayout.perPage).toBe(1);
    const singleSet = buildDailyHabitsSlots(fullSettings);
    expect(paginateSlots(singleSet, fullLayout, fullSettings)).toHaveLength(4);

    // Filtering + multi-copy ordering keeps complete sets per sheet
    const multiCopySlots = buildDailyHabitsSlots({
      dailyHabitsConfig: {
        layoutMode: 'mini-8',
        selectedIds: ['bears-cream', 'totoro-blue'],
        copiesPerDesign: 2,
      },
    });
    expect(multiCopySlots.map((s) => s.assetId)).toEqual([
      'daily-habits-bears-cream',
      'daily-habits-totoro-blue',
      'daily-habits-bears-cream',
      'daily-habits-totoro-blue',
    ]);
  });

  it('lays out all 10 customizable Photo Album styles with variable per-page slot pagination', () => {
    expect(isPhotoAlbumTemplate('photo-album')).toBe(true);
    expect(isPhotoAlbumTemplate('album-2x2')).toBe(false);
    expect(ALBUM_STYLE_ORDER).toHaveLength(10);

    // Every album style's frame geometry matches its declared slotCount and stays within [0,1] bounds
    for (const styleId of ALBUM_STYLE_ORDER) {
      const frames = getAlbumPhotoFrames(styleId);
      expect(frames).toHaveLength(getAlbumStyleSlotCount(styleId));
      for (const f of frames) {
        const r = resolveAlbumFrameInnerRect(f, 0, 0, 160, 200);
        expect(r.photoW).toBeGreaterThan(0);
        expect(r.photoH).toBeGreaterThan(0);
        expect(f.xFrac).toBeGreaterThanOrEqual(0);
        expect(f.yFrac).toBeGreaterThanOrEqual(0);
        expect(f.xFrac + f.wFrac).toBeLessThanOrEqual(1.001);
        expect(f.yFrac + f.hFrac).toBeLessThanOrEqual(1.001);
      }
    }

    // Editorial 4:5 preserves exact 4:5 ratio on A4 Portrait
    const editorialSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a4',
      orientation: 'portrait',
      marginMm: 10,
      gapMm: 6,
      templateId: 'photo-album',
      albumConfig: {
        ...DEFAULT_ALBUM_CONFIG,
        sizeMode: 'editorial-4x5',
        autoAddPages: false,
        pages: [
          createDefaultAlbumPage('editorial-summer', 'p1'), // 3 slots
          createDefaultAlbumPage('postage-stamp', 'p2'), // 2 slots
          createDefaultAlbumPage('coastal-collage', 'p3'), // 7 slots
        ],
      },
    };
    const edLayout = calculateSheetLayout(editorialSettings);
    expect(edLayout.fitsOnPage).toBe(true);
    expect(edLayout.perPage).toBe(1);
    expect(
      edLayout.cardGeometry.cardWidthMm / edLayout.cardGeometry.cardHeightMm
    ).toBeCloseTo(0.8, 3);

    const edPages = paginateSlots(makeSlots(12), edLayout, editorialSettings);
    expect(edPages).toHaveLength(3);
    expect(edPages[0].slots[0].subPhotos.map((s) => s.slotIndex)).toEqual([0, 1, 2]);
    expect(edPages[1].slots[0].subPhotos.map((s) => s.slotIndex)).toEqual([3, 4]);
    expect(edPages[2].slots[0].subPhotos.map((s) => s.slotIndex)).toEqual([
      5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(getAlbumPageSlotRange(editorialSettings.albumConfig!.pages, 2)).toEqual({
      start: 5,
      end: 12,
    });

    // Auto-add pages appends extra album styles when photos exceed configured capacity
    const autoSettings: StudioSettings = {
      ...editorialSettings,
      albumConfig: {
        ...DEFAULT_ALBUM_CONFIG,
        sizeMode: 'compact-2up',
        autoAddPages: true,
        pages: [createDefaultAlbumPage('editorial-summer', 'p1')], // 3 slots
      },
    };
    const compactLayout = calculateSheetLayout({
      ...autoSettings,
      orientation: 'landscape',
    });
    expect(compactLayout.fitsOnPage).toBe(true);
    expect(compactLayout.cols).toBe(2);
    expect(compactLayout.rows).toBe(1);
    expect(compactLayout.perPage).toBe(2);

    const effective = resolveEffectiveAlbumPages(autoSettings, 9);
    expect(effective.length).toBeGreaterThanOrEqual(3);
    const compactPages = paginateSlots(makeSlots(9), compactLayout, autoSettings);
    expect(compactPages).toHaveLength(2); // 2 album cards on sheet 1, remaining on sheet 2
  });

  it('lays out all 10 bundled Album Samples as-is with zero cropping', () => {
    expect(isAlbumSamplesTemplate('album-samples')).toBe(true);
    expect(isAlbumSamplesTemplate('photo-album')).toBe(false);
    expect(ALBUM_SAMPLE_SHEETS).toHaveLength(10);

    const sampleAssets = buildAlbumSamplesAssets();
    expect(Object.keys(sampleAssets)).toHaveLength(10);

    // Full-sheet mode places 1 sample per page (10 pages total)
    const fullSettings: StudioSettings = {
      ...DEFAULT_SETTINGS,
      paperSize: 'a4',
      orientation: 'portrait',
      marginMm: 0,
      gapMm: 0,
      templateId: 'album-samples',
      albumSamplesConfig: DEFAULT_ALBUM_SAMPLES_CONFIG,
    };
    const fullLayout = calculateSheetLayout(fullSettings);
    expect(fullLayout.fitsOnPage).toBe(true);
    expect(fullLayout.perPage).toBe(1);
    expect(
      fullLayout.cardGeometry.cardWidthMm / fullLayout.cardGeometry.cardHeightMm
    ).toBeCloseTo(ALBUM_SAMPLES_ASPECT_RATIO, 3);

    const fullSlots = buildAlbumSamplesSlots(fullSettings);
    expect(fullSlots).toHaveLength(10);
    expect(paginateSlots(fullSlots, fullLayout, fullSettings)).toHaveLength(10);

    // 4-Up grid fits 10 samples across 3 A4 pages
    const gridSettings: StudioSettings = {
      ...fullSettings,
      marginMm: 8,
      gapMm: 5,
      albumSamplesConfig: {
        ...DEFAULT_ALBUM_SAMPLES_CONFIG,
        layoutMode: 'grid-2x2',
      },
    };
    const gridLayout = calculateSheetLayout(gridSettings);
    expect(gridLayout.cols).toBe(2);
    expect(gridLayout.rows).toBe(2);
    expect(gridLayout.perPage).toBe(4);
    expect(paginateSlots(fullSlots, gridLayout, gridSettings)).toHaveLength(3);

    // Filtering + multi-copy ordering preserves complete sample sets
    const filteredSlots = buildAlbumSamplesSlots({
      albumSamplesConfig: {
        layoutMode: 'half-sheet',
        selectedIds: ['birthday-portrait', 'coastal-altafulla'],
        copiesPerDesign: 2,
      },
    });
    expect(filteredSlots.map((s) => s.assetId)).toEqual([
      'album-sample-01-birthday',
      'album-sample-05-altafulla',
      'album-sample-01-birthday',
      'album-sample-05-altafulla',
    ]);
  });
});
