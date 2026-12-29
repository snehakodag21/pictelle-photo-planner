import { PDFDocument, PDFImage, StandardFonts, rgb } from 'pdf-lib';
import type {
  PhotoAsset,
  PlacedSlotLayout,
  PrintSlot,
  SheetLayoutSummary,
  StudioSettings,
} from '../types/studio';
import { isCalendarTemplate, resolveSlotCalendarMeta } from './calendarMath';
import { renderCalendarCardJpegBytes } from './calendarPdfRenderer';
import { isDailyHabitsTemplate } from './dailyHabits';
import { isAlbumSamplesTemplate } from './albumSamples';
import { drawAlbumPageOnCanvas, renderAlbumCardBytes } from './albumPdfRenderer';
import {
  DEFAULT_ALBUM_CONFIG,
  isPhotoAlbumTemplate,
  resolveEffectiveAlbumPages,
} from './photoAlbum';
import {
  drawSlotPhotoIntoCanvas,
  drawWashiTapeOnCanvas,
  getFontFamily,
  loadImageElement,
  renderCaptionPngBytes,
  renderSlotPhotoJpegBytes,
} from './imageProcessing';
import { getContrastingCaptionColor, paginateSlots } from './layoutEngine';
import {
  drawGinghamDecorationsOnCanvas,
  drawPinkGinghamPolaroidFrame,
  type GinghamFrameVariant,
  isBlueGinghamVariant,
  isPinkBowThemeActive,
  resolveCardGinghamVariant,
  variantUsesDecoratedChin,
} from './pinkBowTheme';

const DPI = 300;
const MM_TO_PX = DPI / 25.4;
const MM_TO_PT = 72 / 25.4;

function hexToPdfRgb(hex: string) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return rgb(1, 1, 1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

export interface PdfExportProgress {
  completedSlots: number;
  totalSlots: number;
  currentPage: number;
  totalPages: number;
}

async function renderWashiTapeOverlayPng(params: {
  style: StudioSettings['washiTape'];
  widthPx: number;
  heightPx: number;
}): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(16, Math.round(params.widthPx));
  canvas.height = Math.max(16, Math.round(params.heightPx));
  const ctx = canvas.getContext('2d')!;
  drawWashiTapeOnCanvas(ctx, params.style, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  return new Uint8Array(await blob.arrayBuffer());
}

async function renderPinkBowFramePngBytes(params: {
  cardWidthPx: number;
  cardHeightPx: number;
  photoLeftPx: number;
  photoTopPx: number;
  photoWidthPx: number;
  photoHeightPx: number;
  padPx: number;
  variant: GinghamFrameVariant;
}): Promise<Uint8Array> {
  const { cardWidthPx, cardHeightPx, photoLeftPx, photoTopPx, photoWidthPx, photoHeightPx, padPx, variant } = params;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(32, Math.round(cardWidthPx + padPx * 2));
  canvas.height = Math.max(32, Math.round(cardHeightPx + padPx * 2));
  const ctx = canvas.getContext('2d')!;
  drawPinkGinghamPolaroidFrame({
    ctx,
    cardX: padPx,
    cardY: padPx,
    cardW: cardWidthPx,
    cardH: cardHeightPx,
    photoX: padPx + photoLeftPx,
    photoY: padPx + photoTopPx,
    photoW: photoWidthPx,
    photoH: photoHeightPx,
    variant,
  });
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  return new Uint8Array(await blob.arrayBuffer());
}

async function renderGinghamDecorationsOverlayPngBytes(params: {
  cardWidthPx: number;
  cardHeightPx: number;
  borderBottomPx: number;
  rotatedOnSheet: boolean;
  padPx: number;
  variant: GinghamFrameVariant;
}): Promise<Uint8Array> {
  const { cardWidthPx, cardHeightPx, borderBottomPx, rotatedOnSheet, padPx, variant } = params;
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(32, Math.round(cardWidthPx + padPx * 2));
  canvas.height = Math.max(32, Math.round(cardHeightPx + padPx * 2));
  const ctx = canvas.getContext('2d')!;
  drawGinghamDecorationsOnCanvas({
    ctx,
    variant,
    cardX: padPx,
    cardY: padPx,
    cardW: cardWidthPx,
    cardH: cardHeightPx,
    borderBottom: borderBottomPx,
    rotatedOnSheet,
  });
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  return new Uint8Array(await blob.arrayBuffer());
}

async function renderPinkBowCaptionPngBytes(params: {
  text: string;
  widthPx: number;
  heightPx: number;
  fontId: StudioSettings['captionFont'];
  textColor?: string;
}): Promise<Uint8Array> {
  const { text, widthPx, heightPx, fontId, textColor = '#6E3745' } = params;
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const w = Math.max(32, Math.round(widthPx));
  const h = Math.max(16, Math.round(heightPx));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const fontSize = Math.max(16, Math.min(h * 0.68, w * 0.085));
  ctx.font = `500 ${fontSize}px ${getFontFamily(fontId)}`;
  const measured = Math.min(w * 0.9, ctx.measureText(text).width);
  const pillW = Math.min(w * 0.96, measured + h * 0.8);
  const pillH = h * 0.86;
  const pillX = (w - pillW) / 2;
  const pillY = (h - pillH) / 2;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2, pillW - h * 0.45);
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  return new Uint8Array(await blob.arrayBuffer());
}

async function renderDuplexBackCardPng(params: {
  card: PlacedSlotLayout;
  slot: PrintSlot | undefined;
  settings: StudioSettings;
  widthPx: number;
  heightPx: number;
}): Promise<Uint8Array> {
  const { slot, settings, widthPx, heightPx } = params;
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const w = Math.max(32, Math.round(widthPx));
  const h = Math.max(32, Math.round(heightPx));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = settings.frameColorHex;
  ctx.fillRect(0, 0, w, h);

  const ink = getContrastingCaptionColor(settings.frameColorHex, settings.captionColorMode);

  if (settings.templateId === 'postcard') {
    // Postcard back: center vertical divider, stamp box top-right, address lines bottom-right
    ctx.strokeStyle = 'rgba(113, 113, 122, 0.45)';
    ctx.lineWidth = Math.max(1.5, h * 0.0025);
    ctx.beginPath();
    ctx.moveTo(w * 0.52, h * 0.12);
    ctx.lineTo(w * 0.52, h * 0.88);
    ctx.stroke();

    // Stamp box
    const stW = w * 0.11;
    const stH = stW * 1.2;
    ctx.strokeRect(w * 0.83, h * 0.1, stW, stH);

    // Address lines
    for (let i = 0; i < 4; i++) {
      const ly = h * (0.48 + i * 0.1);
      ctx.beginPath();
      ctx.moveTo(w * 0.58, ly);
      ctx.lineTo(w * 0.92, ly);
      ctx.stroke();
    }

    if (slot?.backNote?.trim()) {
      const fontPx = Math.max(16, h * 0.045);
      ctx.fillStyle = ink;
      ctx.font = `500 ${fontPx}px ${getFontFamily(settings.captionFont)}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      wrapText(ctx, slot.backNote.trim(), w * 0.08, h * 0.15, w * 0.38, fontPx * 1.35);
    }
  } else if (slot?.backNote?.trim()) {
    const fontPx = Math.max(18, Math.min(h * 0.06, w * 0.065));
    ctx.fillStyle = ink;
    ctx.font = `500 ${fontPx}px ${getFontFamily(settings.captionFont)}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    wrapTextCentered(ctx, slot.backNote.trim(), w / 2, h * 0.45, w * 0.8, fontPx * 1.4);
  }

  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  return new Uint8Array(await blob.arrayBuffer());
}

export async function generatePrintReadyPdf(params: {
  settings: StudioSettings;
  layout: SheetLayoutSummary;
  slots: PrintSlot[];
  assets: Record<string, PhotoAsset>;
  onProgress?: (progress: PdfExportProgress) => void;
}): Promise<Uint8Array> {
  const { settings, layout, slots, assets, onProgress } = params;

  if (!layout.fitsOnPage || layout.perPage <= 0) {
    throw new Error(layout.errorReason ?? 'Template does not fit on the selected paper.');
  }

  const pages = paginateSlots(slots, layout, settings);
  const pdfDoc = await PDFDocument.create();

  pdfDoc.setTitle(settings.projectTitle || 'Pictelle Print Sheet');
  pdfDoc.setCreator('Pictelle Studio');
  pdfDoc.setProducer('Pictelle Studio (300 DPI Client-Side PDF)');

  const pageWidthPt = layout.pageWidthMm * MM_TO_PT;
  const pageHeightPt = layout.pageHeightMm * MM_TO_PT;

  const loadedHtmlImages = new Map<string, HTMLImageElement>();
  const embeddedPhotoCache = new Map<string, PDFImage>();

  const getHtmlImage = async (assetId: string): Promise<HTMLImageElement | null> => {
    if (loadedHtmlImages.has(assetId)) return loadedHtmlImages.get(assetId)!;
    const asset = assets[assetId];
    if (!asset) return null;
    const img = await loadImageElement(asset.objectUrl);
    loadedHtmlImages.set(assetId, img);
    return img;
  };

  const frameRgb = hexToPdfRgb(settings.frameColorHex);
  const captionColorHex = getContrastingCaptionColor(
    settings.frameColorHex,
    settings.captionColorMode
  );

  // Max safe bleed so adjacent cards don't overlap each other
  const effectiveBleedMm =
    settings.bleedMm > 0
      ? Math.min(
          settings.bleedMm,
          layout.cols > 1 || layout.rows > 1 ? Math.max(0, settings.gapMm / 2) : settings.bleedMm
        )
      : 0;

  const isBooth =
    settings.templateId === 'photobooth-3' || settings.templateId === 'photobooth-4';
  const isIdTemplate = settings.templateId.startsWith('id-passport');
  const isDailyHabits = isDailyHabitsTemplate(settings.templateId);
  const isAlbumSamples = isAlbumSamplesTemplate(settings.templateId);
  const isRawAssetSheet = isDailyHabits || isAlbumSamples;
  const isPhotoAlbum = isPhotoAlbumTemplate(settings.templateId);
  const effectiveAlbumPages = isPhotoAlbum
    ? resolveEffectiveAlbumPages(settings, slots.length)
    : [];
  const isPinkBow =
    isPinkBowThemeActive(settings) &&
    !isCalendarTemplate(settings.templateId) &&
    !isRawAssetSheet &&
    !isPhotoAlbum &&
    !isBooth &&
    !isIdTemplate;

  const ginghamFrameCache = new Map<GinghamFrameVariant, PDFImage>();
  const ginghamOverlayCache = new Map<GinghamFrameVariant, PDFImage>();
  const pinkPadMm = 6;
  const pinkPadPx = pinkPadMm * MM_TO_PX;

  const getGinghamFrameImage = async (variant: GinghamFrameVariant, card: PlacedSlotLayout) => {
    const cached = ginghamFrameCache.get(variant);
    if (cached) return cached;
    const frameBytes = await renderPinkBowFramePngBytes({
      cardWidthPx: card.cardWidthMm * MM_TO_PX,
      cardHeightPx: card.cardHeightMm * MM_TO_PX,
      photoLeftPx: (card.photoXMm - card.xMm) * MM_TO_PX,
      photoTopPx: (card.photoYMm - card.yMm) * MM_TO_PX,
      photoWidthPx: card.photoWidthMm * MM_TO_PX,
      photoHeightPx: card.photoHeightMm * MM_TO_PX,
      padPx: pinkPadPx,
      variant,
    });
    const img = await pdfDoc.embedPng(frameBytes);
    ginghamFrameCache.set(variant, img);
    return img;
  };

  const getGinghamOverlayImage = async (variant: GinghamFrameVariant, card: PlacedSlotLayout) => {
    if (!variantUsesDecoratedChin(variant)) return null;
    const cached = ginghamOverlayCache.get(variant);
    if (cached) return cached;
    const borderBottomMm = card.captionAreaMm
      ? card.rotatedOnSheet
        ? card.captionAreaMm.widthMm
        : card.captionAreaMm.heightMm
      : card.cardHeightMm * 0.2;
    const bytes = await renderGinghamDecorationsOverlayPngBytes({
      cardWidthPx: card.cardWidthMm * MM_TO_PX,
      cardHeightPx: card.cardHeightMm * MM_TO_PX,
      borderBottomPx: borderBottomMm * MM_TO_PX,
      rotatedOnSheet: card.rotatedOnSheet,
      padPx: pinkPadPx,
      variant,
    });
    const img = await pdfDoc.embedPng(bytes);
    ginghamOverlayCache.set(variant, img);
    return img;
  };

  let completedSlots = 0;
  const totalSlots = Math.max(1, pages.reduce((sum, p) => sum + p.slots.length, 0));

  for (const pageLayout of pages) {
    const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidthPt,
      height: pageHeightPt,
      color: rgb(1, 1, 1),
    });

    if (pageLayout.side === 'back') {
      for (const card of pageLayout.slots) {
        const slot = slots[card.slotIndex];
        const cardXPt = card.xMm * MM_TO_PT;
        const cardYPt = (layout.pageHeightMm - card.yMm - card.cardHeightMm) * MM_TO_PT;
        const cardWPt = card.cardWidthMm * MM_TO_PT;
        const cardHPt = card.cardHeightMm * MM_TO_PT;

        const pngBytes = await renderDuplexBackCardPng({
          card,
          slot,
          settings,
          widthPx: card.cardWidthMm * MM_TO_PX,
          heightPx: card.cardHeightMm * MM_TO_PX,
        });
        const backImg = await pdfDoc.embedPng(pngBytes);
        page.drawImage(backImg, {
          x: cardXPt,
          y: cardYPt,
          width: cardWPt,
          height: cardHPt,
        });

        completedSlots++;
        onProgress?.({
          completedSlots,
          totalSlots,
          currentPage: pageLayout.pageIndex + 1,
          totalPages: pages.length,
        });
      }

      if (settings.cutGuides !== 'none' && pageLayout.slots.length > 0) {
        drawVectorCutGuides(page, pageLayout.slots, layout.pageHeightMm, settings.cutGuides);
      }
      continue;
    }

    for (const placed of pageLayout.slots) {
      const slot = slots[placed.slotIndex];
      const cardXPt = (placed.xMm - effectiveBleedMm) * MM_TO_PT;
      const cardYPt =
        (layout.pageHeightMm - placed.yMm - placed.cardHeightMm - effectiveBleedMm) * MM_TO_PT;
      const cardWPt = (placed.cardWidthMm + effectiveBleedMm * 2) * MM_TO_PT;
      const cardHPt = (placed.cardHeightMm + effectiveBleedMm * 2) * MM_TO_PT;

      if (isCalendarTemplate(settings.templateId)) {
        const img = slot ? await getHtmlImage(slot.assetId) : null;
        const meta = resolveSlotCalendarMeta(settings, slots, placed.slotIndex);
        const bgHex =
          settings.frameColorHex.toLowerCase() === '#ffffff' &&
          settings.calendarConfig.useTemplateCreamBg
            ? '#FAF6EC'
            : settings.frameColorHex;

        if (slot) {
          const cardBytes = await renderCalendarCardJpegBytes({
            img,
            slot,
            variant: meta.variant,
            year: meta.year,
            monthIndex: meta.monthIndex,
            widthPx: Math.max(32, Math.round(placed.cardWidthMm * MM_TO_PX)),
            heightPx: Math.max(32, Math.round(placed.cardHeightMm * MM_TO_PX)),
            bgColorHex: bgHex,
            settings,
            quality: 0.94,
          });
          const cardImg = await pdfDoc.embedJpg(cardBytes);
          page.drawImage(cardImg, {
            x: placed.xMm * MM_TO_PT,
            y: (layout.pageHeightMm - placed.yMm - placed.cardHeightMm) * MM_TO_PT,
            width: placed.cardWidthMm * MM_TO_PT,
            height: placed.cardHeightMm * MM_TO_PT,
          });
        }
      } else if (isRawAssetSheet) {
        // Embed original high-resolution JPEG/PNG losslessly at exact aspect ratio (no cropping)
        const asset = slot ? assets[slot.assetId] : undefined;
        if (slot && asset) {
          const cacheKey = `raw-sheet|${asset.id}`;
          let pdfImage = embeddedPhotoCache.get(cacheKey);
          if (!pdfImage) {
            const response = await fetch(asset.objectUrl);
            const rawBytes = new Uint8Array(await response.arrayBuffer());
            const isPng =
              rawBytes.length >= 4 &&
              rawBytes[0] === 0x89 &&
              rawBytes[1] === 0x50 &&
              rawBytes[2] === 0x4e &&
              rawBytes[3] === 0x47;
            pdfImage = isPng
              ? await pdfDoc.embedPng(rawBytes)
              : await pdfDoc.embedJpg(rawBytes);
            embeddedPhotoCache.set(cacheKey, pdfImage);
          }

          page.drawImage(pdfImage, {
            x: placed.xMm * MM_TO_PT,
            y: (layout.pageHeightMm - placed.yMm - placed.cardHeightMm) * MM_TO_PT,
            width: placed.cardWidthMm * MM_TO_PT,
            height: placed.cardHeightMm * MM_TO_PT,
          });
        }
      } else if (isPhotoAlbum) {
        const albumPage =
          effectiveAlbumPages[placed.albumPageIndex ?? placed.cardIndex] ??
          effectiveAlbumPages[0];
        if (albumPage) {
          const frameSlots = placed.subPhotos.map((sub) => slots[sub.slotIndex]);
          const frameImages = await Promise.all(
            frameSlots.map((s) => (s ? getHtmlImage(s.assetId) : Promise.resolve(null)))
          );
          const printFormat =
            settings.albumConfig?.printFormat ?? DEFAULT_ALBUM_CONFIG.printFormat;

          if (effectiveBleedMm > 0) {
            page.drawRectangle({
              x: cardXPt,
              y: cardYPt,
              width: cardWPt,
              height: cardHPt,
              color: hexToPdfRgb(albumPage.paperBgHex),
            });
          }

          const rendered = await renderAlbumCardBytes({
            page: albumPage,
            slots: frameSlots,
            images: frameImages,
            widthPx: Math.max(64, Math.round(placed.cardWidthMm * MM_TO_PX)),
            heightPx: Math.max(64, Math.round(placed.cardHeightMm * MM_TO_PX)),
            format: printFormat,
          });
          const albumImg =
            rendered.format === 'png'
              ? await pdfDoc.embedPng(rendered.bytes)
              : await pdfDoc.embedJpg(rendered.bytes);

          page.drawImage(albumImg, {
            x: placed.xMm * MM_TO_PT,
            y: (layout.pageHeightMm - placed.yMm - placed.cardHeightMm) * MM_TO_PT,
            width: placed.cardWidthMm * MM_TO_PT,
            height: placed.cardHeightMm * MM_TO_PT,
          });
        }
      } else {
        const cardVariant = isPinkBow
          ? resolveCardGinghamVariant(settings, placed.cardIndex)
          : null;
        const cardHasDecoratedChin = cardVariant
          ? variantUsesDecoratedChin(cardVariant)
          : false;
        const cardCaptionColor = cardVariant
          ? isBlueGinghamVariant(cardVariant)
            ? '#3F5878'
            : '#6E3745'
          : captionColorHex;

        // 1. Frame background (Gingham Polaroid OR solid color with optional bleed)
        if (isPinkBow && cardVariant) {
          const frameImg = await getGinghamFrameImage(cardVariant, placed);
          page.drawImage(frameImg, {
            x: (placed.xMm - pinkPadMm) * MM_TO_PT,
            y: (layout.pageHeightMm - placed.yMm - placed.cardHeightMm - pinkPadMm) * MM_TO_PT,
            width: (placed.cardWidthMm + pinkPadMm * 2) * MM_TO_PT,
            height: (placed.cardHeightMm + pinkPadMm * 2) * MM_TO_PT,
          });
        } else {
          page.drawRectangle({
            x: cardXPt,
            y: cardYPt,
            width: cardWPt,
            height: cardHPt,
            color: frameRgb,
          });
        }

        // 2. Draw all sub-photos (1 for standard, 3/4 for booth/collage)
        for (const sub of placed.subPhotos) {
          const subSlot = slots[sub.slotIndex];
          if (!subSlot) continue;
          const img = await getHtmlImage(subSlot.assetId);
          if (!img) continue;

          const pxW = Math.max(8, Math.round(sub.photoWidthMm * MM_TO_PX));
          const pxH = Math.max(8, Math.round(sub.photoHeightMm * MM_TO_PX));
          const adj = subSlot.adjustments;
          const cacheKey = [
            subSlot.assetId,
            subSlot.zoom.toFixed(3),
            subSlot.panX.toFixed(4),
            subSlot.panY.toFixed(4),
            subSlot.rotation,
            subSlot.filter,
            subSlot.mask ?? 'rectangle',
            subSlot.showDateStamp ? subSlot.dateStampText || 'dt' : 'nodt',
            adj ? `${adj.brightness}|${adj.contrast}|${adj.saturation}|${adj.warmth}` : 'noadj',
            isPinkBow ? '#FFFFFF' : settings.frameColorHex,
            placed.rotatedOnSheet ? 'rot' : 'upright',
            pxW,
            pxH,
          ].join('|');

          let pdfImage = embeddedPhotoCache.get(cacheKey);
          if (!pdfImage) {
            const jpgBytes = await renderSlotPhotoJpegBytes({
              img,
              slot: subSlot,
              targetWidthPx: pxW,
              targetHeightPx: pxH,
              rotatedOnSheet: placed.rotatedOnSheet,
              frameBgHex: isPinkBow ? '#FFFFFF' : settings.frameColorHex,
              quality: 0.94,
            });
            pdfImage = await pdfDoc.embedJpg(jpgBytes);
            embeddedPhotoCache.set(cacheKey, pdfImage);
          }

          page.drawImage(pdfImage, {
            x: sub.photoXMm * MM_TO_PT,
            y: (layout.pageHeightMm - sub.photoYMm - sub.photoHeightMm) * MM_TO_PT,
            width: sub.photoWidthMm * MM_TO_PT,
            height: sub.photoHeightMm * MM_TO_PT,
          });

          if (settings.innerKeyline) {
            page.drawRectangle({
              x: sub.photoXMm * MM_TO_PT,
              y: (layout.pageHeightMm - sub.photoYMm - sub.photoHeightMm) * MM_TO_PT,
              width: sub.photoWidthMm * MM_TO_PT,
              height: sub.photoHeightMm * MM_TO_PT,
              borderColor: rgb(0.75, 0.75, 0.78),
              borderWidth: 0.35,
            });
          }
        }

        // 3. Polaroid / Collage Caption or Photo Booth Footer
        if (isBooth && settings.boothFooterText.trim()) {
          const footH = settings.templateId === 'photobooth-3' ? 16 : 14;
          const pngBytes = await renderCaptionPngBytes({
            text: settings.boothFooterText.trim(),
            widthPx: Math.round(placed.photoWidthMm * MM_TO_PX),
            heightPx: Math.round(footH * MM_TO_PX),
            fontId: 'inter',
            colorHex: captionColorHex,
            rotatedOnSheet: placed.rotatedOnSheet,
          });
          const footImg = await pdfDoc.embedPng(pngBytes);
          page.drawImage(footImg, {
            x: placed.photoXMm * MM_TO_PT,
            y: (layout.pageHeightMm - placed.yMm - placed.cardHeightMm) * MM_TO_PT,
            width: placed.photoWidthMm * MM_TO_PT,
            height: footH * MM_TO_PT,
          });
        } else if (isPinkBow && cardHasDecoratedChin && slot?.caption.trim()) {
          const pillHMm = Math.max(4.5, placed.cardHeightMm * 0.064);
          const pngBytes = await renderPinkBowCaptionPngBytes({
            text: slot.caption.trim(),
            widthPx: placed.photoWidthMm * MM_TO_PX,
            heightPx: pillHMm * MM_TO_PX,
            fontId: settings.captionFont,
            textColor: cardCaptionColor,
          });
          const capImg = await pdfDoc.embedPng(pngBytes);
          page.drawImage(capImg, {
            x: placed.photoXMm * MM_TO_PT,
            y:
              (layout.pageHeightMm - placed.photoYMm - placed.photoHeightMm + pillHMm * 0.2) *
              MM_TO_PT,
            width: placed.photoWidthMm * MM_TO_PT,
            height: pillHMm * MM_TO_PT,
          });
        } else if ((!isPinkBow || !cardHasDecoratedChin) && placed.captionAreaMm && slot?.caption.trim()) {
          const cap = placed.captionAreaMm;
          const pngBytes = await renderCaptionPngBytes({
            text: slot.caption.trim(),
            widthPx: Math.round(cap.widthMm * MM_TO_PX),
            heightPx: Math.round(cap.heightMm * MM_TO_PX),
            fontId: settings.captionFont,
            colorHex: cardCaptionColor,
            rotatedOnSheet: placed.rotatedOnSheet,
          });
          const captionImg = await pdfDoc.embedPng(pngBytes);
          page.drawImage(captionImg, {
            x: cap.xMm * MM_TO_PT,
            y: (layout.pageHeightMm - cap.yMm - cap.heightMm) * MM_TO_PT,
            width: cap.widthMm * MM_TO_PT,
            height: cap.heightMm * MM_TO_PT,
          });
        }

        // 3b. Gingham Frame Decorations overlay (Bow / Tulips / Buttons / Blue Stars)
        if (isPinkBow && cardVariant) {
          const overlayImg = await getGinghamOverlayImage(cardVariant, placed);
          if (overlayImg) {
            page.drawImage(overlayImg, {
              x: (placed.xMm - pinkPadMm) * MM_TO_PT,
              y: (layout.pageHeightMm - placed.yMm - placed.cardHeightMm - pinkPadMm) * MM_TO_PT,
              width: (placed.cardWidthMm + pinkPadMm * 2) * MM_TO_PT,
              height: (placed.cardHeightMm + pinkPadMm * 2) * MM_TO_PT,
            });
          }
        }
      }

      // 4. Optional Washi Tape overlay
      if (
        settings.washiTape !== 'none' &&
        !isCalendarTemplate(settings.templateId) &&
        !isRawAssetSheet &&
        !isPhotoAlbum
      ) {
        const tapeBytes = await renderWashiTapeOverlayPng({
          style: settings.washiTape,
          widthPx: placed.cardWidthMm * MM_TO_PX * 0.5,
          heightPx: placed.cardHeightMm * MM_TO_PX * 0.5,
        });
        const tapeImg = await pdfDoc.embedPng(tapeBytes);
        page.drawImage(tapeImg, {
          x: placed.xMm * MM_TO_PT,
          y: (layout.pageHeightMm - placed.yMm - placed.cardHeightMm) * MM_TO_PT,
          width: placed.cardWidthMm * MM_TO_PT,
          height: placed.cardHeightMm * MM_TO_PT,
        });
      }

      completedSlots++;
      onProgress?.({
        completedSlots,
        totalSlots,
        currentPage: pageLayout.pageIndex + 1,
        totalPages: pages.length,
      });
    }

    if (settings.cutGuides !== 'none' && pageLayout.slots.length > 0) {
      drawVectorCutGuides(page, pageLayout.slots, layout.pageHeightMm, settings.cutGuides);
    }
  }

  return pdfDoc.save();
}

/**
 * Exports every sheet as a 300 DPI JPG or PNG image for photo kiosks (e.g. Pictelle/Kodak).
 */
export async function exportSheetsAsImages(params: {
  settings: StudioSettings;
  layout: SheetLayoutSummary;
  slots: PrintSlot[];
  assets: Record<string, PhotoAsset>;
  format: 'jpeg' | 'png';
  onProgress?: (progress: PdfExportProgress) => void;
}): Promise<{ filename: string; blob: Blob }[]> {
  const { settings, layout, slots, assets, format, onProgress } = params;
  const pages = paginateSlots(slots, layout, settings);
  const pageW = Math.round(layout.pageWidthMm * MM_TO_PX);
  const pageH = Math.round(layout.pageHeightMm * MM_TO_PX);

  const loadedHtmlImages = new Map<string, HTMLImageElement>();
  const getHtmlImage = async (assetId: string): Promise<HTMLImageElement | null> => {
    if (loadedHtmlImages.has(assetId)) return loadedHtmlImages.get(assetId)!;
    const asset = assets[assetId];
    if (!asset) return null;
    const img = await loadImageElement(asset.objectUrl);
    loadedHtmlImages.set(assetId, img);
    return img;
  };

  const outputs: { filename: string; blob: Blob }[] = [];
  const totalSlots = Math.max(1, pages.reduce((s, p) => s + p.slots.length, 0));
  let completedSlots = 0;

  const captionColorHex = getContrastingCaptionColor(
    settings.frameColorHex,
    settings.captionColorMode
  );

  const isBooth =
    settings.templateId === 'photobooth-3' || settings.templateId === 'photobooth-4';
  const isIdTemplate = settings.templateId.startsWith('id-passport');
  const isDailyHabits = isDailyHabitsTemplate(settings.templateId);
  const isAlbumSamples = isAlbumSamplesTemplate(settings.templateId);
  const isRawAssetSheet = isDailyHabits || isAlbumSamples;
  const isPhotoAlbum = isPhotoAlbumTemplate(settings.templateId);
  const effectiveAlbumPages = isPhotoAlbum
    ? resolveEffectiveAlbumPages(settings, slots.length)
    : [];
  const isPinkBow =
    isPinkBowThemeActive(settings) &&
    !isCalendarTemplate(settings.templateId) &&
    !isRawAssetSheet &&
    !isPhotoAlbum &&
    !isBooth &&
    !isIdTemplate;

  for (const pageLayout of pages) {
    const canvas = document.createElement('canvas');
    canvas.width = pageW;
    canvas.height = pageH;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageW, pageH);

    for (const placed of pageLayout.slots) {
      const cardX = placed.xMm * MM_TO_PX;
      const cardY = placed.yMm * MM_TO_PX;
      const cardW = placed.cardWidthMm * MM_TO_PX;
      const cardH = placed.cardHeightMm * MM_TO_PX;

      if (pageLayout.side === 'back') {
        const backBytes = await renderDuplexBackCardPng({
          card: placed,
          slot: slots[placed.slotIndex],
          settings,
          widthPx: cardW,
          heightPx: cardH,
        });
        const backImg = await loadImageElement(
          URL.createObjectURL(new Blob([backBytes as BlobPart], { type: 'image/png' }))
        );
        ctx.drawImage(backImg, cardX, cardY, cardW, cardH);
        URL.revokeObjectURL(backImg.src);
      } else if (isCalendarTemplate(settings.templateId)) {
        const slot = slots[placed.slotIndex];
        if (slot) {
          const img = await getHtmlImage(slot.assetId);
          const meta = resolveSlotCalendarMeta(settings, slots, placed.slotIndex);
          const bgHex =
            settings.frameColorHex.toLowerCase() === '#ffffff' &&
            settings.calendarConfig.useTemplateCreamBg
              ? '#FAF6EC'
              : settings.frameColorHex;
          const bytes = await renderCalendarCardJpegBytes({
            img,
            slot,
            variant: meta.variant,
            year: meta.year,
            monthIndex: meta.monthIndex,
            widthPx: cardW,
            heightPx: cardH,
            bgColorHex: bgHex,
            settings,
          });
          const cardImg = await loadImageElement(
            URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/jpeg' }))
          );
          ctx.drawImage(cardImg, cardX, cardY, cardW, cardH);
          URL.revokeObjectURL(cardImg.src);
        }
      } else if (isRawAssetSheet) {
        const slot = slots[placed.slotIndex];
        if (slot) {
          const img = await getHtmlImage(slot.assetId);
          if (img) {
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, cardX, cardY, cardW, cardH);
            ctx.restore();
          }
        }
      } else if (isPhotoAlbum) {
        const albumPage =
          effectiveAlbumPages[placed.albumPageIndex ?? placed.cardIndex] ??
          effectiveAlbumPages[0];
        if (albumPage) {
          const frameSlots = placed.subPhotos.map((sub) => slots[sub.slotIndex]);
          const frameImages = await Promise.all(
            frameSlots.map((s) => (s ? getHtmlImage(s.assetId) : Promise.resolve(null)))
          );
          if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
          }
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          drawAlbumPageOnCanvas({
            ctx,
            page: albumPage,
            slots: frameSlots,
            images: frameImages,
            cardX,
            cardY,
            w: cardW,
            h: cardH,
          });
          ctx.restore();
        }
      } else {
        const cardVariant = isPinkBow
          ? resolveCardGinghamVariant(settings, placed.cardIndex)
          : null;
        const cardHasDecoratedChin = cardVariant
          ? variantUsesDecoratedChin(cardVariant)
          : false;
        const cardCaptionColor = cardVariant
          ? isBlueGinghamVariant(cardVariant)
            ? '#3F5878'
            : '#6E3745'
          : captionColorHex;

        if (isPinkBow && cardVariant) {
          drawPinkGinghamPolaroidFrame({
            ctx,
            cardX,
            cardY,
            cardW,
            cardH,
            photoX: placed.photoXMm * MM_TO_PX,
            photoY: placed.photoYMm * MM_TO_PX,
            photoW: placed.photoWidthMm * MM_TO_PX,
            photoH: placed.photoHeightMm * MM_TO_PX,
            variant: cardVariant,
          });
        } else {
          ctx.fillStyle = settings.frameColorHex;
          ctx.fillRect(cardX, cardY, cardW, cardH);
        }

        for (const sub of placed.subPhotos) {
          const subSlot = slots[sub.slotIndex];
          if (!subSlot) continue;
          const img = await getHtmlImage(subSlot.assetId);
          if (!img) continue;
          drawSlotPhotoIntoCanvas({
            ctx,
            img,
            slot: subSlot,
            x: sub.photoXMm * MM_TO_PX,
            y: sub.photoYMm * MM_TO_PX,
            w: sub.photoWidthMm * MM_TO_PX,
            h: sub.photoHeightMm * MM_TO_PX,
            rotatedOnSheet: placed.rotatedOnSheet,
            frameBgHex: isPinkBow ? '#FFFFFF' : settings.frameColorHex,
          });
        }

        const slot = slots[placed.slotIndex];
        if (isPinkBow && cardHasDecoratedChin && slot?.caption.trim()) {
          const pillH = Math.max(24, placed.cardHeightMm * 0.064 * MM_TO_PX);
          const capBytes = await renderPinkBowCaptionPngBytes({
            text: slot.caption.trim(),
            widthPx: placed.photoWidthMm * MM_TO_PX,
            heightPx: pillH,
            fontId: settings.captionFont,
            textColor: cardCaptionColor,
          });
          const capImg = await loadImageElement(
            URL.createObjectURL(new Blob([capBytes as BlobPart], { type: 'image/png' }))
          );
          ctx.drawImage(
            capImg,
            placed.photoXMm * MM_TO_PX,
            (placed.photoYMm + placed.photoHeightMm) * MM_TO_PX - pillH * 1.2,
            placed.photoWidthMm * MM_TO_PX,
            pillH
          );
          URL.revokeObjectURL(capImg.src);
        } else if ((!isPinkBow || !cardHasDecoratedChin) && placed.captionAreaMm && slot?.caption.trim()) {
          const cap = placed.captionAreaMm;
          const capBytes = await renderCaptionPngBytes({
            text: slot.caption.trim(),
            widthPx: cap.widthMm * MM_TO_PX,
            heightPx: cap.heightMm * MM_TO_PX,
            fontId: settings.captionFont,
            colorHex: cardCaptionColor,
            rotatedOnSheet: placed.rotatedOnSheet,
          });
          const capImg = await loadImageElement(
            URL.createObjectURL(new Blob([capBytes as BlobPart], { type: 'image/png' }))
          );
          ctx.drawImage(
            capImg,
            cap.xMm * MM_TO_PX,
            cap.yMm * MM_TO_PX,
            cap.widthMm * MM_TO_PX,
            cap.heightMm * MM_TO_PX
          );
          URL.revokeObjectURL(capImg.src);
        }

        if (isPinkBow && cardVariant) {
          const borderBottomPx = placed.captionAreaMm
            ? (placed.rotatedOnSheet
                ? placed.captionAreaMm.widthMm
                : placed.captionAreaMm.heightMm) * MM_TO_PX
            : cardH * 0.2;
          drawGinghamDecorationsOnCanvas({
            ctx,
            variant: cardVariant,
            cardX,
            cardY,
            cardW,
            cardH,
            borderBottom: borderBottomPx,
            rotatedOnSheet: placed.rotatedOnSheet,
          });
        }

        if (settings.washiTape !== 'none') {
          drawWashiTapeOnCanvas(ctx, settings.washiTape, cardX, cardY, cardW, cardH);
        }
      }

      completedSlots++;
      onProgress?.({
        completedSlots,
        totalSlots,
        currentPage: pageLayout.pageIndex + 1,
        totalPages: pages.length,
      });
    }

    if (settings.cutGuides !== 'none') {
      drawCanvasCutGuides(ctx, pageLayout.slots, settings.cutGuides);
    }

    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const ext = format === 'png' ? 'png' : 'jpg';
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b!), mime, format === 'png' ? undefined : 0.97)
    );
    const safeTitle = (settings.projectTitle || 'pictelle-sheet')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    outputs.push({
      filename: `${safeTitle}-p${pageLayout.pageIndex + 1}-${pageLayout.side}.${ext}`,
      blob,
    });
  }

  return outputs;
}

/**
 * Generates a 1-page Printer Calibration & Scale Verification PDF for the selected paper.
 */
export async function generateCalibrationPdf(
  layout: SheetLayoutSummary
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const wPt = layout.pageWidthMm * MM_TO_PT;
  const hPt = layout.pageHeightMm * MM_TO_PT;
  const page = pdfDoc.addPage([wPt, hPt]);

  page.drawRectangle({
    x: 0,
    y: 0,
    width: wPt,
    height: hPt,
    color: rgb(1, 1, 1),
  });

  // Outer 5 mm & 10 mm margin boxes
  [5, 10].forEach((m) => {
    page.drawRectangle({
      x: m * MM_TO_PT,
      y: m * MM_TO_PT,
      width: Math.max(10, layout.pageWidthMm - m * 2) * MM_TO_PT,
      height: Math.max(10, layout.pageHeightMm - m * 2) * MM_TO_PT,
      borderColor: rgb(0.7, 0.72, 0.76),
      borderWidth: 0.6,
      borderDashArray: m === 5 ? [3, 3] : undefined,
    });
  });

  // 50 x 50 mm square & 1 x 1 inch square in center
  const cx = wPt / 2;
  const cy = hPt / 2;
  const box50 = 50 * MM_TO_PT;
  page.drawRectangle({
    x: cx - box50 / 2,
    y: cy - box50 / 2,
    width: box50,
    height: box50,
    borderColor: rgb(0.15, 0.15, 0.2),
    borderWidth: 1,
  });

  const box1in = 25.4 * MM_TO_PT;
  page.drawRectangle({
    x: cx - box1in / 2,
    y: cy - box1in / 2,
    width: box1in,
    height: box1in,
    borderColor: rgb(0.85, 0.45, 0.1),
    borderWidth: 0.8,
  });

  page.drawText('PICTELLE PRINTER SCALE CALIBRATION SHEET', {
    x: 15 * MM_TO_PT,
    y: hPt - 20 * MM_TO_PT,
    size: 11,
    font,
    color: rgb(0.12, 0.12, 0.15),
  });

  page.drawText(
    `Paper: ${layout.pageWidthMm.toFixed(1)} x ${layout.pageHeightMm.toFixed(1)} mm · Print at 100% / Actual Size`,
    {
      x: 15 * MM_TO_PT,
      y: hPt - 26 * MM_TO_PT,
      size: 8.5,
      font: regularFont,
      color: rgb(0.35, 0.35, 0.4),
    }
  );

  page.drawText('Outer box: 50 x 50 mm   |   Inner amber box: 1.0 x 1.0 inch (25.4 mm)', {
    x: Math.max(15 * MM_TO_PT, cx - 125),
    y: cy - box50 / 2 - 14,
    size: 8,
    font: regularFont,
    color: rgb(0.25, 0.25, 0.3),
  });

  // Horizontal 10cm ruler ticks at bottom
  const rulerStartX = Math.max(15 * MM_TO_PT, cx - 50 * MM_TO_PT);
  const rulerY = 22 * MM_TO_PT;
  page.drawLine({
    start: { x: rulerStartX, y: rulerY },
    end: { x: rulerStartX + 100 * MM_TO_PT, y: rulerY },
    thickness: 0.8,
    color: rgb(0.1, 0.1, 0.12),
  });
  for (let mm = 0; mm <= 100; mm += 10) {
    const tx = rulerStartX + mm * MM_TO_PT;
    page.drawLine({
      start: { x: tx, y: rulerY },
      end: { x: tx, y: rulerY + (mm % 50 === 0 ? 10 : 6) },
      thickness: 0.7,
      color: rgb(0.1, 0.1, 0.12),
    });
  }

  return pdfDoc.save();
}

function drawCanvasCutGuides(
  ctx: CanvasRenderingContext2D,
  placedSlots: PlacedSlotLayout[],
  style: 'crop-marks' | 'dashed-lines'
) {
  ctx.save();
  if (style === 'dashed-lines') {
    ctx.strokeStyle = '#a1a1aa';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 12]);
    for (const s of placedSlots) {
      ctx.strokeRect(
        s.xMm * MM_TO_PX,
        s.yMm * MM_TO_PX,
        s.cardWidthMm * MM_TO_PX,
        s.cardHeightMm * MM_TO_PX
      );
    }
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#71717a';
  ctx.lineWidth = 1.5;
  const tick = 3.2 * MM_TO_PX;
  const off = 0.8 * MM_TO_PX;
  for (const s of placedSlots) {
    const l = s.xMm * MM_TO_PX;
    const r = (s.xMm + s.cardWidthMm) * MM_TO_PX;
    const t = s.yMm * MM_TO_PX;
    const b = (s.yMm + s.cardHeightMm) * MM_TO_PX;

    const segs = [
      [l - off - tick, t, l - off, t],
      [l, t - off - tick, l, t - off],
      [r + off, t, r + off + tick, t],
      [r, t - off - tick, r, t - off],
      [l - off - tick, b, l - off, b],
      [l, b + off, l, b + off + tick],
      [r + off, b, r + off + tick, b],
      [r, b + off, r, b + off + tick],
    ];
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segs) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawVectorCutGuides(
  page: ReturnType<PDFDocument['addPage']>,
  placedSlots: { xMm: number; yMm: number; cardWidthMm: number; cardHeightMm: number }[],
  pageHeightMm: number,
  style: 'crop-marks' | 'dashed-lines'
) {
  if (style === 'dashed-lines') {
    const lineColor = rgb(0.68, 0.68, 0.72);
    for (const s of placedSlots) {
      const x1 = s.xMm * MM_TO_PT;
      const y1 = (pageHeightMm - s.yMm - s.cardHeightMm) * MM_TO_PT;
      const w = s.cardWidthMm * MM_TO_PT;
      const h = s.cardHeightMm * MM_TO_PT;

      page.drawRectangle({
        x: x1,
        y: y1,
        width: w,
        height: h,
        borderColor: lineColor,
        borderWidth: 0.45,
        borderDashArray: [3, 3],
      });
    }
    return;
  }

  const markColor = rgb(0.45, 0.45, 0.5);
  const tickPt = 3.2 * MM_TO_PT;
  const offsetPt = 0.8 * MM_TO_PT;

  for (const s of placedSlots) {
    const left = s.xMm * MM_TO_PT;
    const right = (s.xMm + s.cardWidthMm) * MM_TO_PT;
    const top = (pageHeightMm - s.yMm) * MM_TO_PT;
    const bottom = (pageHeightMm - s.yMm - s.cardHeightMm) * MM_TO_PT;

    const corners = [
      [{ x: left - offsetPt - tickPt, y: top }, { x: left - offsetPt, y: top }],
      [{ x: left, y: top + offsetPt }, { x: left, y: top + offsetPt + tickPt }],
      [{ x: right + offsetPt, y: top }, { x: right + offsetPt + tickPt, y: top }],
      [{ x: right, y: top + offsetPt }, { x: right, y: top + offsetPt + tickPt }],
      [{ x: left - offsetPt - tickPt, y: bottom }, { x: left - offsetPt, y: bottom }],
      [{ x: left, y: bottom - offsetPt }, { x: left, y: bottom - offsetPt - tickPt }],
      [{ x: right + offsetPt, y: bottom }, { x: right + offsetPt + tickPt, y: bottom }],
      [{ x: right, y: bottom - offsetPt }, { x: right, y: bottom - offsetPt - tickPt }],
    ];

    for (const [start, end] of corners) {
      page.drawLine({ start, end, thickness: 0.45, color: markColor });
    }
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/);
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function wrapTextCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const totalH = (lines.length - 1) * lineHeight;
  lines.forEach((l, idx) => {
    ctx.fillText(l, cx, startY - totalH / 2 + idx * lineHeight);
  });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function triggerPdfDownload(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
  triggerBlobDownload(blob, filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
