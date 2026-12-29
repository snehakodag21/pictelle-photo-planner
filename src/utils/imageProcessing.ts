import type React from 'react';
import { CAPTION_FONTS, DEFAULT_ADJUSTMENTS, PHOTO_FILTERS } from '../constants/presets';
import type {
  CaptionFontId,
  PhotoAdjustments,
  PhotoAsset,
  PhotoFilterId,
  PhotoMaskId,
  PrintSlot,
  WashiTapeStyle,
} from '../types/studio';
import { computeImageDrawMetrics } from './layoutEngine';

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function getFilterCss(
  filterId: PhotoFilterId,
  adjustments?: PhotoAdjustments
): string {
  const base = PHOTO_FILTERS.find((f) => f.id === filterId)?.cssFilter ?? 'none';
  const adj = adjustments ?? DEFAULT_ADJUSTMENTS;
  const parts: string[] = [];

  if (base !== 'none') parts.push(base);
  if (Math.abs(adj.brightness - 1) > 0.005) {
    parts.push(`brightness(${adj.brightness.toFixed(2)})`);
  }
  if (Math.abs(adj.contrast - 1) > 0.005) {
    parts.push(`contrast(${adj.contrast.toFixed(2)})`);
  }
  if (Math.abs(adj.saturation - 1) > 0.005) {
    parts.push(`saturate(${adj.saturation.toFixed(2)})`);
  }
  if (adj.warmth > 0.5) {
    parts.push(`sepia(${(adj.warmth / 100).toFixed(2)})`);
  } else if (adj.warmth < -0.5) {
    parts.push(`hue-rotate(${(adj.warmth * 0.45).toFixed(1)}deg)`);
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function getFontFamily(fontId: CaptionFontId): string {
  return CAPTION_FONTS.find((f) => f.id === fontId)?.fontFamily ?? 'sans-serif';
}

/**
 * CSS style for shape masks in live preview.
 */
export function getMaskCssStyle(mask: PhotoMaskId = 'rectangle'): React.CSSProperties {
  switch (mask) {
    case 'rounded':
      return { borderRadius: '8%' };
    case 'circle':
      return { borderRadius: '9999px' };
    case 'arch':
      return { borderRadius: '9999px 9999px 0 0' };
    case 'heart':
      return {
        clipPath:
          'polygon(50% 92%, 14% 62%, 4% 42%, 6% 22%, 20% 10%, 38% 12%, 50% 26%, 62% 12%, 80% 10%, 94% 22%, 96% 42%, 86% 62%)',
      };
    case 'rectangle':
    default:
      return {};
  }
}

/**
 * Clips a 2D canvas context to the given PhotoMaskId inside rect (x, y, w, h).
 */
export function tracePhotoMaskPath(
  ctx: CanvasRenderingContext2D,
  mask: PhotoMaskId,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.beginPath();
  if (mask === 'rounded') {
    const r = Math.min(w, h) * 0.08;
    ctx.roundRect(x, y, w, h, r);
  } else if (mask === 'circle') {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (mask === 'arch') {
    const r = Math.min(w / 2, h * 0.55);
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arc(x + w / 2, y + r, w / 2, Math.PI, 0, false);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  } else if (mask === 'heart') {
    const pts: [number, number][] = [
      [0.5, 0.92],
      [0.14, 0.62],
      [0.04, 0.42],
      [0.06, 0.22],
      [0.2, 0.1],
      [0.38, 0.12],
      [0.5, 0.26],
      [0.62, 0.12],
      [0.8, 0.1],
      [0.94, 0.22],
      [0.96, 0.42],
      [0.86, 0.62],
    ];
    // Smooth bezier heart curve
    ctx.moveTo(x + w * 0.5, y + h * 0.91);
    ctx.bezierCurveTo(
      x + w * 0.12,
      y + h * 0.68,
      x + w * 0.02,
      y + h * 0.38,
      x + w * 0.1,
      y + h * 0.2
    );
    ctx.bezierCurveTo(
      x + w * 0.18,
      y + h * 0.06,
      x + w * 0.42,
      y + h * 0.08,
      x + w * 0.5,
      y + h * 0.26
    );
    ctx.bezierCurveTo(
      x + w * 0.58,
      y + h * 0.08,
      x + w * 0.82,
      y + h * 0.06,
      x + w * 0.9,
      y + h * 0.2
    );
    ctx.bezierCurveTo(
      x + w * 0.98,
      y + h * 0.38,
      x + w * 0.88,
      y + h * 0.68,
      x + w * 0.5,
      y + h * 0.91
    );
    ctx.closePath();
    void pts;
  } else {
    ctx.rect(x, y, w, h);
  }
}

export function drawFilmDateStamp(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const stamp = text.trim();
  if (!stamp) return;
  const fontSize = Math.max(12, Math.min(w, h) * 0.055);
  ctx.save();
  ctx.font = `700 ${fontSize}px 'Courier Prime', 'Courier New', monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.shadowColor = 'rgba(255, 115, 0, 0.75)';
  ctx.shadowBlur = fontSize * 0.35;
  ctx.fillStyle = '#FF8A2B';
  ctx.fillText(stamp, x + w - w * 0.055, y + h - h * 0.045);
  ctx.restore();
}

export function drawWashiTapeOnCanvas(
  ctx: CanvasRenderingContext2D,
  style: WashiTapeStyle,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number
) {
  if (style === 'none') return;
  const drawStrip = (
    cx: number,
    cy: number,
    tw: number,
    th: number,
    angleDeg: number,
    color: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.fillStyle = color;
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, th * 0.08);
    ctx.strokeRect(-tw / 2, -th / 2, tw, th);
    ctx.restore();
  };

  if (style === 'top-center') {
    drawStrip(
      cardX + cardW * 0.5,
      cardY + cardH * 0.025,
      cardW * 0.28,
      cardH * 0.055,
      -2,
      'rgba(229, 193, 152, 0.78)'
    );
  } else if (style === 'corners') {
    drawStrip(
      cardX + cardW * 0.08,
      cardY + cardH * 0.04,
      cardW * 0.22,
      cardH * 0.05,
      -34,
      'rgba(229, 193, 152, 0.78)'
    );
    drawStrip(
      cardX + cardW * 0.92,
      cardY + cardH * 0.04,
      cardW * 0.22,
      cardH * 0.05,
      34,
      'rgba(216, 178, 178, 0.76)'
    );
  }
}

function applyPixelFilterFallback(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  filterId: PhotoFilterId
) {
  if (filterId === 'original') return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (filterId === 'bw') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const v = Math.max(0, Math.min(255, (lum - 128) * 1.14 + 128 * 1.02));
      d[i] = d[i + 1] = d[i + 2] = v;
    } else if (filterId === 'vintage') {
      const sr = r * 0.393 + g * 0.769 + b * 0.189;
      const sg = r * 0.349 + g * 0.686 + b * 0.168;
      const sb = r * 0.272 + g * 0.534 + b * 0.131;
      r = r * 0.72 + sr * 0.28;
      g = g * 0.72 + sg * 0.28;
      b = b * 0.72 + sb * 0.28;
      d[i] = Math.max(0, Math.min(255, (r - 128) * 1.06 + 132));
      d[i + 1] = Math.max(0, Math.min(255, (g - 128) * 1.06 + 130));
      d[i + 2] = Math.max(0, Math.min(255, (b - 128) * 1.06 + 125));
    } else if (filterId === 'soft-fade') {
      d[i] = Math.max(0, Math.min(255, (r - 128) * 0.88 + 138));
      d[i + 1] = Math.max(0, Math.min(255, (g - 128) * 0.88 + 138));
      d[i + 2] = Math.max(0, Math.min(255, (b - 128) * 0.88 + 136));
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Draws a single cropped, zoomed, panned, rotated, masked, and filtered photo directly into an
 * existing 2D canvas rectangle (used by multi-photo templates & calendar cards).
 */
export function drawSlotPhotoIntoCanvas(params: {
  ctx: CanvasRenderingContext2D;
  img: HTMLImageElement;
  slot: PrintSlot;
  x: number;
  y: number;
  w: number;
  h: number;
  rotatedOnSheet?: boolean;
  frameBgHex?: string;
}) {
  const {
    ctx,
    img,
    slot,
    x,
    y,
    w,
    h,
    rotatedOnSheet = false,
    frameBgHex,
  } = params;

  const mask = slot.mask ?? 'rectangle';
  if (frameBgHex && mask !== 'rectangle') {
    ctx.save();
    ctx.fillStyle = frameBgHex;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  const effectiveRotation = ((slot.rotation + (rotatedOnSheet ? 90 : 0)) % 360) as
    | 0
    | 90
    | 180
    | 270;
  const effectivePanX = rotatedOnSheet ? -slot.panY : slot.panX;
  const effectivePanY = rotatedOnSheet ? slot.panX : slot.panY;

  const metrics = computeImageDrawMetrics({
    naturalWidth: img.naturalWidth || img.width,
    naturalHeight: img.naturalHeight || img.height,
    rotation: effectiveRotation,
    zoom: slot.zoom,
    panX: effectivePanX,
    panY: effectivePanY,
    targetWidth: w,
    targetHeight: h,
  });

  ctx.save();
  tracePhotoMaskPath(ctx, mask, x, y, w, h);
  ctx.clip();

  const cssFilter = getFilterCss(slot.filter, slot.adjustments);
  if (typeof ctx.filter === 'string' && cssFilter !== 'none') {
    ctx.filter = cssFilter;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(x + metrics.centerX, y + metrics.centerY);
  ctx.rotate((effectiveRotation * Math.PI) / 180);
  ctx.drawImage(
    img,
    -metrics.unrotatedDrawW / 2,
    -metrics.unrotatedDrawH / 2,
    metrics.unrotatedDrawW,
    metrics.unrotatedDrawH
  );
  ctx.restore();

  if (slot.showDateStamp) {
    drawFilmDateStamp(
      ctx,
      slot.dateStampText || "'26 11 30",
      x,
      y,
      w,
      h
    );
  }
}

/**
 * Renders a standalone cropped/masked photo onto a 300 DPI canvas and returns JPEG bytes.
 */
export async function renderSlotPhotoJpegBytes(params: {
  img: HTMLImageElement;
  slot: PrintSlot;
  targetWidthPx: number;
  targetHeightPx: number;
  rotatedOnSheet: boolean;
  frameBgHex?: string;
  quality?: number;
}): Promise<Uint8Array> {
  const {
    img,
    slot,
    targetWidthPx,
    targetHeightPx,
    rotatedOnSheet,
    frameBgHex = '#FFFFFF',
    quality = 0.94,
  } = params;

  const w = Math.max(8, Math.round(targetWidthPx));
  const h = Math.max(8, Math.round(targetHeightPx));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context');

  ctx.fillStyle = frameBgHex;
  ctx.fillRect(0, 0, w, h);

  drawSlotPhotoIntoCanvas({
    ctx,
    img,
    slot,
    x: 0,
    y: 0,
    w,
    h,
    rotatedOnSheet,
    frameBgHex,
  });

  if (typeof ctx.filter !== 'string' && slot.filter !== 'original') {
    applyPixelFilterFallback(ctx, w, h, slot.filter);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Canvas JPEG export failed'))),
      'image/jpeg',
      quality
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Renders Polaroid caption text into a transparent 300 DPI PNG so any loaded Google Font
 * renders accurately in the exported PDF.
 */
export async function renderCaptionPngBytes(params: {
  text: string;
  widthPx: number;
  heightPx: number;
  fontId: CaptionFontId;
  colorHex: string;
  rotatedOnSheet: boolean;
}): Promise<Uint8Array> {
  const { text, widthPx, heightPx, fontId, colorHex, rotatedOnSheet } = params;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const w = Math.max(16, Math.round(widthPx));
  const h = Math.max(16, Math.round(heightPx));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize caption canvas context');

  const logicalW = rotatedOnSheet ? h : w;
  const logicalH = rotatedOnSheet ? w : h;

  ctx.save();
  if (rotatedOnSheet) {
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.translate(-logicalW / 2, -logicalH / 2);
  }

  const baseFontPx = Math.max(22, Math.min(logicalH * 0.42, logicalW * 0.085));
  const fontFamily = getFontFamily(fontId);

  let fontSize = baseFontPx;
  ctx.font = `500 ${fontSize}px ${fontFamily}`;
  const maxTextW = logicalW * 0.92;
  const measured = ctx.measureText(text).width;
  if (measured > maxTextW && measured > 0) {
    fontSize = Math.max(14, fontSize * (maxTextW / measured));
    ctx.font = `500 ${fontSize}px ${fontFamily}`;
  }

  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, logicalW / 2, logicalH * 0.48, maxTextW);
  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Caption PNG export failed'))),
      'image/png'
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

export async function filesToPhotoAssets(files: FileList | File[]): Promise<PhotoAsset[]> {
  const validFiles = Array.from(files).filter(
    (file) =>
      /^image\/(jpeg|jpg|png|webp)$/i.test(file.type) ||
      /\.(jpe?g|png|webp)$/i.test(file.name)
  );

  const results: PhotoAsset[] = [];

  for (const file of validFiles) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageElement(objectUrl);
      results.push({
        id: `asset-${crypto.randomUUID()}`,
        name: file.name,
        objectUrl,
        naturalWidth: img.naturalWidth || img.width,
        naturalHeight: img.naturalHeight || img.height,
      });
    } catch {
      URL.revokeObjectURL(objectUrl);
    }
  }

  return results;
}

export async function generateSampleAssets(): Promise<{
  assets: PhotoAsset[];
  captions: string[];
}> {
  const scenes = [
    {
      title: 'golden-coast.jpg',
      caption: 'Golden hour by the coast',
      skyTop: '#1e3a5f',
      skyMid: '#e07a5f',
      skyBot: '#f2cc8f',
      sunX: 0.68,
      sunY: 0.44,
      hill1: '#3d405b',
      hill2: '#22223b',
    },
    {
      title: 'alpine-mist.jpg',
      caption: 'Morning mist · Oct 2026',
      skyTop: '#2b4560',
      skyMid: '#7fa1b8',
      skyBot: '#e8eef1',
      sunX: 0.32,
      sunY: 0.32,
      hill1: '#4a6b6e',
      hill2: '#26383a',
    },
    {
      title: 'desert-dunes.jpg',
      caption: 'Warm desert light',
      skyTop: '#4a2c40',
      skyMid: '#c86d51',
      skyBot: '#f7d098',
      sunX: 0.5,
      sunY: 0.4,
      hill1: '#9c4a2d',
      hill2: '#5c2418',
    },
    {
      title: 'botanical-garden.jpg',
      caption: 'Sunday coffee & blooms',
      skyTop: '#264653',
      skyMid: '#2a9d8f',
      skyBot: '#e9c46a',
      sunX: 0.72,
      sunY: 0.28,
      hill1: '#215a4d',
      hill2: '#13332c',
    },
  ];

  const assets: PhotoAsset[] = [];
  const captions: string[] = [];

  for (const scene of scenes) {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    const sky = ctx.createLinearGradient(0, 0, 0, 1200);
    sky.addColorStop(0, scene.skyTop);
    sky.addColorStop(0.55, scene.skyMid);
    sky.addColorStop(1, scene.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1200, 1200);

    const sun = ctx.createRadialGradient(
      scene.sunX * 1200,
      scene.sunY * 1200,
      20,
      scene.sunX * 1200,
      scene.sunY * 1200,
      360
    );
    sun.addColorStop(0, 'rgba(255, 250, 225, 0.95)');
    sun.addColorStop(0.25, 'rgba(255, 225, 175, 0.45)');
    sun.addColorStop(1, 'rgba(255, 200, 150, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 1200, 1200);

    ctx.fillStyle = scene.hill1;
    ctx.beginPath();
    ctx.moveTo(0, 780);
    ctx.quadraticCurveTo(320, 620, 620, 740);
    ctx.quadraticCurveTo(920, 840, 1200, 670);
    ctx.lineTo(1200, 1200);
    ctx.lineTo(0, 1200);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = scene.hill2;
    ctx.beginPath();
    ctx.moveTo(0, 920);
    ctx.quadraticCurveTo(420, 810, 780, 930);
    ctx.quadraticCurveTo(1020, 1000, 1200, 860);
    ctx.lineTo(1200, 1200);
    ctx.lineTo(0, 1200);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 600; i++) {
      const gx = (i * 7919) % 1200;
      const gy = (i * 6271) % 1200;
      ctx.fillRect(gx, gy, 3, 3);
    }

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.92);
    });
    const objectUrl = URL.createObjectURL(blob);
    assets.push({
      id: `asset-${crypto.randomUUID()}`,
      name: scene.title,
      objectUrl,
      naturalWidth: 1200,
      naturalHeight: 1200,
    });
    captions.push(scene.caption);
  }

  return { assets, captions };
}
