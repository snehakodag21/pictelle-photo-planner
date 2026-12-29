import type {
  AlbumPageConfig,
  AlbumPaperTexture,
  AlbumPrintFormat,
  PrintSlot,
} from '../types/studio';
import { drawSlotPhotoIntoCanvas, getFontFamily } from './imageProcessing';
import {
  type AlbumPhotoFrameSpec,
  getAlbumPhotoFrames,
  resolveAlbumFrameInnerRect,
} from './photoAlbum';

function drawPaperTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgHex: string,
  texture: AlbumPaperTexture
) {
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  if (texture === 'clean') return;

  ctx.save();
  const count = texture === 'speckled' ? 1800 : 2400;
  for (let i = 0; i < count; i++) {
    // Deterministic pseudo-random distribution so preview & print match
    const nx = ((i * 7919 + 104729) % 10000) / 10000;
    const ny = ((i * 6271 + 32452843) % 10000) / 10000;
    const sz = Math.max(1, Math.min(w, h) * (i % 7 === 0 ? 0.0022 : 0.0012));
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(92, 78, 60, 0.065)'
        : i % 3 === 1
          ? 'rgba(130, 114, 92, 0.045)'
          : 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(nx * w, ny * h, sz, sz);
  }
  ctx.restore();
}

function drawScallopedStampPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const teethX = 11;
  const teethY = 14;
  const stepX = w / teethX;
  const stepY = h / teethY;
  const rX = stepX * 0.28;
  const rY = stepY * 0.28;

  ctx.beginPath();
  ctx.moveTo(x, y);
  // Top edge (left -> right)
  for (let i = 0; i < teethX; i++) {
    const cx = x + (i + 0.5) * stepX;
    ctx.lineTo(cx - rX, y);
    ctx.arc(cx, y, rX, Math.PI, 0, true);
    ctx.lineTo(x + (i + 1) * stepX, y);
  }
  // Right edge (top -> bottom)
  for (let i = 0; i < teethY; i++) {
    const cy = y + (i + 0.5) * stepY;
    ctx.lineTo(x + w, cy - rY);
    ctx.arc(x + w, cy, rY, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(x + w, y + (i + 1) * stepY);
  }
  // Bottom edge (right -> left)
  for (let i = teethX - 1; i >= 0; i--) {
    const cx = x + (i + 0.5) * stepX;
    ctx.lineTo(cx + rX, y + h);
    ctx.arc(cx, y + h, rX, 0, Math.PI, true);
    ctx.lineTo(x + i * stepX, y + h);
  }
  // Left edge (bottom -> top)
  for (let i = teethY - 1; i >= 0; i--) {
    const cy = y + (i + 0.5) * stepY;
    ctx.lineTo(x, cy + rY);
    ctx.arc(x, cy, rY, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(x, y + i * stepY);
  }
  ctx.closePath();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacingPx: number,
  align: 'left' | 'center' | 'right' = 'center'
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW =
    widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * spacingPx;

  let cursorX = x;
  if (align === 'center') cursorX = x - totalW / 2;
  else if (align === 'right') cursorX = x - totalW;

  const prev = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += widths[idx] + spacingPx;
  });
  ctx.textAlign = prev;
}

function drawMultiLineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  lineHeight: number,
  maxWidth?: number
) {
  const lines = text.split('\n');
  lines.forEach((line, idx) => {
    if (maxWidth) {
      ctx.fillText(line, x, y + idx * lineHeight, maxWidth);
    } else {
      ctx.fillText(line, x, y + idx * lineHeight);
    }
  });
}

function drawCurvedArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();

  const angle = Math.atan2(y2 - cy, x2 - cx);
  const headLen = lineWidth * 5.2;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6),
    y2 - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6),
    y2 - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();
  ctx.restore();
}

function drawLoopArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth: number,
  flipY = false
) {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const span = Math.hypot(x2 - x1, y2 - y1);
  const dir = flipY ? 1 : -1;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.bezierCurveTo(
    midX + span * 0.16,
    midY + dir * span * 0.45,
    midX - span * 0.25,
    midY + dir * span * 0.35,
    midX - span * 0.02,
    midY + dir * span * 0.12
  );
  ctx.bezierCurveTo(
    midX + span * 0.14,
    midY - dir * span * 0.04,
    x2 - span * 0.14,
    y2 + dir * span * 0.16,
    x2,
    y2
  );
  ctx.stroke();

  const angle = Math.atan2(y2 - (y2 + dir * span * 0.16), x2 - (x2 - span * 0.14));
  const headLen = lineWidth * 4.5;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6),
    y2 - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6),
    y2 - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();
  ctx.restore();
}

function drawStarfishAndShell(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, w * 0.0022);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Starfish at (0.175w, 0.295h)
  const sx = w * 0.175;
  const sy = h * 0.298;
  const sr = w * 0.032;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? sr : sr * 0.36;
    const a = (i * Math.PI) / 5 - Math.PI / 2 + 0.15;
    const px = sx + Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sx, sy, sr * 0.1, 0, Math.PI * 2);
  ctx.stroke();

  // Seashell at (0.21w, 0.362h)
  const cx = w * 0.208;
  const cy = h * 0.364;
  const cr = w * 0.036;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.55);
  ctx.beginPath();
  ctx.moveTo(0, cr * 0.9);
  ctx.bezierCurveTo(-cr * 1.1, cr * 0.15, -cr * 0.7, -cr * 0.95, 0, -cr);
  ctx.bezierCurveTo(cr * 0.7, -cr * 0.95, cr * 1.1, cr * 0.15, 0, cr * 0.9);
  ctx.stroke();
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(0, cr * 0.85);
    ctx.quadraticCurveTo(k * cr * 0.22, 0, k * cr * 0.3, -cr * 0.82);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

function drawTornPaperArcBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  paperBgHex: string,
  inkHex: string,
  bannerText: string,
  fontId: AlbumPageConfig['fontId']
) {
  const startX = w * 0.06;
  const endX = w * 0.94;
  const bandHalfH = h * 0.042;
  const steps = 64;

  const archY = (t: number) => {
    // Gentle S/arch dip matching 9.png ("MAKING MEMORIES THAT LAST A LIFETIME")
    const xNorm = t;
    return h * 0.445 + Math.sin(xNorm * Math.PI * 2 - Math.PI * 0.1) * (h * 0.028);
  };

  ctx.save();
  ctx.fillStyle = paperBgHex;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = startX + (endX - startX) * t;
    const jitter = ((i * 37) % 5 - 2) * h * 0.0022;
    const py = archY(t) - bandHalfH + jitter;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const px = startX + (endX - startX) * t;
    const jitter = ((i * 53) % 5 - 2) * h * 0.0022;
    const py = archY(t) + bandHalfH + jitter;
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Draw curved uppercase tracked text along the arch
  const text = (bannerText || 'MAKING MEMORIES THAT LAST A LIFETIME').toUpperCase();
  const chars = Array.from(text);
  const fontSize = Math.max(12, w * 0.025);
  ctx.font = `600 ${fontSize}px ${getFontFamily(fontId === 'caveat' ? 'inter' : fontId)}`;
  ctx.fillStyle = inkHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const tStart = 0.04;
  const tEnd = 0.96;
  const len = Math.max(1, chars.length - 1);
  chars.forEach((ch, idx) => {
    const t = tStart + ((tEnd - tStart) * idx) / len;
    const px = startX + (endX - startX) * t;
    const py = archY(t);
    const dt = 0.005;
    const dy = archY(Math.min(1, t + dt)) - archY(Math.max(0, t - dt));
    const dx = (endX - startX) * (dt * 2);
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });

  ctx.restore();
}

function drawCoffeeCupDoodle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, size * 0.04);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Saucer
  ctx.beginPath();
  ctx.ellipse(0, size * 0.34, size * 0.45, size * 0.1, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cup body
  ctx.beginPath();
  ctx.moveTo(-size * 0.28, -size * 0.05);
  ctx.lineTo(size * 0.28, -size * 0.05);
  ctx.bezierCurveTo(size * 0.27, size * 0.32, -size * 0.27, size * 0.32, -size * 0.28, -size * 0.05);
  ctx.stroke();

  // Handle
  ctx.beginPath();
  ctx.arc(size * 0.28, size * 0.09, size * 0.11, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  // Steam curl + tiny heart
  ctx.beginPath();
  ctx.moveTo(-size * 0.04, -size * 0.16);
  ctx.bezierCurveTo(-size * 0.12, -size * 0.28, size * 0.08, -size * 0.38, -size * 0.02, -size * 0.5);
  ctx.stroke();

  ctx.fillStyle = color;
  const hs = size * 0.08;
  ctx.beginPath();
  ctx.moveTo(size * 0.11, -size * 0.32);
  ctx.bezierCurveTo(size * 0.11 - hs, -size * 0.32 - hs, size * 0.11 - hs * 1.4, -size * 0.32 + hs * 0.4, size * 0.11, -size * 0.32 + hs * 1.2);
  ctx.bezierCurveTo(size * 0.11 + hs * 1.4, -size * 0.32 + hs * 0.4, size * 0.11 + hs, -size * 0.32 - hs, size * 0.11, -size * 0.32);
  ctx.fill();
  ctx.restore();
}

function drawPaperclip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.45);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.lineCap = 'round';
  const r = size * 0.22;
  ctx.beginPath();
  ctx.moveTo(-r, size * 0.35);
  ctx.lineTo(-r, -size * 0.32);
  ctx.arc(0, -size * 0.32, r, Math.PI, 0);
  ctx.lineTo(r, size * 0.25);
  ctx.arc(0, size * 0.25, r * 0.68, 0, Math.PI);
  ctx.lineTo(-r * 0.36, -size * 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawPushpin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  // Pin shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(size * 0.1, size * 0.16, size * 0.24, size * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base metallic disc
  const g1 = ctx.createRadialGradient(-size * 0.06, -size * 0.06, 1, 0, 0, size * 0.28);
  g1.addColorStop(0, '#FFFFFF');
  g1.addColorStop(0.6, '#D4D4D8');
  g1.addColorStop(1, '#71717A');
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
  ctx.fill();

  // Top pin knob
  const g2 = ctx.createRadialGradient(-size * 0.05, -size * 0.12, 1, 0, -size * 0.08, size * 0.18);
  g2.addColorStop(0, '#FFFFFF');
  g2.addColorStop(0.55, '#E4E4E7');
  g2.addColorStop(1, '#52525B');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.arc(0, -size * 0.08, size * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSunburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = Math.max(1, radius * 0.012);
  ctx.setLineDash([radius * 0.14, radius * 0.08]);
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI * 2) / 18;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * radius * 0.25, cy + Math.sin(a) * radius * 0.25);
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Renders a complete Photo Album page onto the given 2D canvas rectangle `(cardX, cardY, w, h)`
 * at print resolution (typically 300 DPI). Shared by both PDF export and 300 DPI JPG/PNG sheet export.
 */
export function drawAlbumPageOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  page: AlbumPageConfig;
  slots: (PrintSlot | undefined)[];
  images: (HTMLImageElement | null)[];
  cardX: number;
  cardY: number;
  w: number;
  h: number;
}) {
  const { ctx, page, slots, images, cardX, cardY, w, h } = params;
  const frames = getAlbumPhotoFrames(page.styleId).slice().sort((a, b) => a.zIndex - b.zIndex);
  const t = page.texts;

  ctx.save();
  ctx.beginPath();
  ctx.rect(cardX, cardY, w, h);
  ctx.clip();
  ctx.translate(cardX, cardY);

  // 1. Paper Background & Texture
  drawPaperTexture(ctx, w, h, page.paperBgHex, page.paperTexture);

  // Pre-photo background elements for specific styles
  if (page.styleId === 'journal-split') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(w * 0.022, h * 0.02, w * 0.575, h * 0.96);
  }
  if (page.styleId === 'story-badges' && page.showDecorations) {
    drawSunburst(ctx, w * 0.02, h * 0.55, w * 0.14, '#C5A869');
    drawSunburst(ctx, w * 0.94, h * 0.78, w * 0.13, '#C5A869');
  }

  // 2. Render each photo frame in zIndex order
  const renderSingleFrame = (frame: AlbumPhotoFrameSpec) => {
    const rect = resolveAlbumFrameInnerRect(frame, 0, 0, w, h);
    const slot = slots[frame.subIndex];
    const img = images[frame.subIndex];
    const cx = rect.outerX + rect.outerW / 2;
    const cy = rect.outerY + rect.outerH / 2;

    ctx.save();
    ctx.translate(cx, cy);
    if (frame.rotationDeg) {
      ctx.rotate((frame.rotationDeg * Math.PI) / 180);
    }
    ctx.translate(-cx, -cy);

    // Optional soft drop shadow
    if (frame.shadow) {
      ctx.save();
      ctx.shadowColor = 'rgba(24, 24, 27, 0.22)';
      ctx.shadowBlur = Math.max(6, Math.min(w, h) * 0.022);
      ctx.shadowOffsetX = Math.max(1, w * 0.003);
      ctx.shadowOffsetY = Math.max(2, h * 0.006);
      if (frame.borderStyle === 'postage-stamp') {
        ctx.fillStyle = page.accentHex || '#F4EFE2';
        drawScallopedStampPath(ctx, rect.outerX, rect.outerY, rect.outerW, rect.outerH);
        ctx.fill();
      } else if (frame.borderStyle === 'squircle') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(rect.outerX, rect.outerY, rect.outerW, rect.outerH, rect.outerW * 0.14);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(rect.outerX, rect.outerY, rect.outerW, rect.outerH);
      }
      ctx.restore();
    }

    // Frame border background
    if (frame.borderStyle === 'thin-white' || frame.borderStyle === 'polaroid') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rect.outerX, rect.outerY, rect.outerW, rect.outerH);
    } else if (frame.borderStyle === 'postage-stamp') {
      ctx.fillStyle = page.accentHex || '#F4EFE2';
      drawScallopedStampPath(ctx, rect.outerX, rect.outerY, rect.outerW, rect.outerH);
      ctx.fill();
    }

    // Photo window clip + draw
    ctx.save();
    if (frame.borderStyle === 'squircle') {
      ctx.beginPath();
      ctx.roundRect(rect.photoX, rect.photoY, rect.photoW, rect.photoH, rect.photoW * 0.14);
      ctx.clip();
    }
    if (img && slot) {
      drawSlotPhotoIntoCanvas({
        ctx,
        img,
        slot,
        x: rect.photoX,
        y: rect.photoY,
        w: rect.photoW,
        h: rect.photoH,
        frameBgHex: '#FFFFFF',
      });
    } else {
      ctx.fillStyle = '#E4E4E7';
      ctx.fillRect(rect.photoX, rect.photoY, rect.photoW, rect.photoH);
    }
    ctx.restore();

    if (frame.backdropFade && frame.backdropFade > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${frame.backdropFade})`;
      ctx.fillRect(rect.photoX, rect.photoY, rect.photoW, rect.photoH);
    }

    ctx.restore();
  };

  for (const frame of frames) {
    renderSingleFrame(frame);
  }

  // 3. Foreground Typography, Banners & Decorative Overlays
  const fontCss = getFontFamily(page.fontId);
  ctx.fillStyle = page.inkHex;

  switch (page.styleId) {
    case 'editorial-summer': {
      const metaPx = Math.max(10, w * 0.019);
      ctx.font = `500 ${metaPx}px 'Courier Prime', monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = page.inkHex;
      if (t.headerLeft?.trim()) {
        drawTrackedText(ctx, t.headerLeft.trim().toUpperCase(), w * 0.04, h * 0.042, metaPx * 0.12, 'left');
      }
      if (t.headerRight?.trim()) {
        drawTrackedText(ctx, t.headerRight.trim().toUpperCase(), w * 0.96, h * 0.042, metaPx * 0.12, 'right');
      }
      if (t.footerLeft?.trim()) {
        drawTrackedText(ctx, t.footerLeft.trim().toUpperCase(), w * 0.04, h * 0.96, metaPx * 0.12, 'left');
      }
      if (t.footerRight?.trim()) {
        drawTrackedText(ctx, t.footerRight.trim().toUpperCase(), w * 0.96, h * 0.96, metaPx * 0.12, 'right');
      }

      const notePx = Math.max(12, w * 0.032);
      ctx.font = `500 ${notePx}px ${fontCss}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      if (t.note1?.trim()) {
        drawMultiLineText(ctx, t.note1.trim(), w * 0.74, h * 0.225, notePx * 1.18, w * 0.32);
      }
      if (t.note2?.trim()) {
        drawMultiLineText(ctx, t.note2.trim(), w * 0.65, h * 0.73, notePx * 1.18, w * 0.38);
      }

      if (page.showDecorations) {
        const lw = Math.max(1.2, w * 0.0022);
        drawCurvedArrow(ctx, w * 0.66, h * 0.315, w * 0.63, h * 0.33, w * 0.615, h * 0.362, page.inkHex, lw);
        drawCurvedArrow(ctx, w * 0.468, h * 0.67, w * 0.465, h * 0.715, w * 0.492, h * 0.735, page.inkHex, lw);
      }
      break;
    }

    case 'postage-stamp': {
      if (t.title?.trim()) {
        const titlePx = Math.max(18, w * 0.072);
        ctx.save();
        ctx.translate(w * 0.44, h * 0.33);
        ctx.rotate(-0.14);
        ctx.fillStyle = page.inkHex;
        ctx.font = `500 ${titlePx}px ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.22)';
        ctx.shadowBlur = titlePx * 0.2;
        drawMultiLineText(ctx, t.title.trim(), 0, 0, titlePx * 1.05, w * 0.46);
        ctx.restore();
      }
      break;
    }

    case 'travel-strip': {
      if (t.title?.trim()) {
        const titlePx = Math.max(22, w * 0.095);
        ctx.save();
        ctx.fillStyle = page.inkHex;
        ctx.font = `500 ${titlePx}px ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.32)';
        ctx.shadowBlur = titlePx * 0.25;
        drawMultiLineText(ctx, t.title.trim(), w * 0.72, h * 0.49, titlePx * 1.08, w * 0.46);
        ctx.restore();
      }
      break;
    }

    case 'pinboard-search': {
      // Search bar pill
      if (t.searchText?.trim()) {
        const pillW = w * 0.46;
        const pillH = h * 0.044;
        const pillX = (w - pillW) / 2;
        const pillY = h * 0.478;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.16)';
        ctx.shadowBlur = pillH * 0.45;
        ctx.shadowOffsetY = pillH * 0.12;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.restore();

        const searchPx = Math.max(10, pillH * 0.4);
        ctx.fillStyle = page.inkHex;
        ctx.font = `500 ${searchPx}px 'Inter', sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.searchText.trim(), pillX + pillH * 0.45, pillY + pillH / 2, pillW - pillH * 1.5);

        // Magnifying glass icon on right
        const iconR = pillH * 0.2;
        const iconX = pillX + pillW - pillH * 0.48;
        const iconY = pillY + pillH * 0.46;
        ctx.strokeStyle = page.inkHex;
        ctx.lineWidth = Math.max(1.2, pillH * 0.06);
        ctx.beginPath();
        ctx.arc(iconX, iconY, iconR, 0, Math.PI * 2);
        ctx.moveTo(iconX + iconR * 0.7, iconY + iconR * 0.7);
        ctx.lineTo(iconX + iconR * 1.45, iconY + iconR * 1.45);
        ctx.stroke();
      }

      const notePx = Math.max(12, w * 0.036);
      ctx.fillStyle = page.inkHex;
      ctx.font = `500 ${notePx}px ${fontCss}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (t.note1?.trim()) {
        ctx.fillText(t.note1.trim(), w * 0.24, h * 0.175, w * 0.24);
      }
      if (t.note2?.trim()) {
        ctx.fillText(t.note2.trim(), w * 0.74, h * 0.12, w * 0.34);
      }
      if (t.note3?.trim()) {
        ctx.save();
        ctx.translate(w * 0.24, h * 0.875);
        ctx.rotate(-0.14);
        drawMultiLineText(ctx, t.note3.trim(), 0, 0, notePx * 1.05, w * 0.24);
        ctx.restore();
      }
      if (t.note4?.trim()) {
        ctx.fillText(t.note4.trim(), w * 0.73, h * 0.905, w * 0.28);
      }

      if (page.showDecorations) {
        drawLoopArrow(
          ctx,
          w * 0.33,
          h * 0.17,
          w * 0.39,
          h * 0.23,
          page.inkHex,
          Math.max(1.2, w * 0.0022),
          false
        );
      }
      break;
    }

    case 'birthday-portrait': {
      ctx.fillStyle = page.inkHex;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      if (t.eyebrow?.trim()) {
        const eyPx = Math.max(11, w * 0.032);
        ctx.font = `400 ${eyPx}px 'Montserrat', 'Inter', sans-serif`;
        const label = page.showDecorations ? `♥   ${t.eyebrow.trim().toUpperCase()}   ♥` : t.eyebrow.trim().toUpperCase();
        drawTrackedText(ctx, label, w * 0.5, h * 0.128, eyPx * 0.16, 'center');
      }
      if (t.title?.trim()) {
        const tiPx = Math.max(28, w * 0.135);
        ctx.font = `400 ${tiPx}px 'Sacramento', ${fontCss}`;
        ctx.fillText(t.title.trim(), w * 0.49, h * 0.205, w * 0.68);
      }
      if (page.showDecorations) {
        const hx = w * 0.658;
        const hy = h * 0.172;
        const hs = w * 0.028;
        ctx.save();
        ctx.strokeStyle = page.inkHex;
        ctx.lineWidth = Math.max(1, w * 0.0018);
        for (const scale of [1, 0.72]) {
          const r = hs * scale;
          ctx.beginPath();
          ctx.moveTo(hx, hy + r * 0.9);
          ctx.bezierCurveTo(hx - r * 1.15, hy + r * 0.15, hx - r * 1.05, hy - r * 0.85, hx, hy - r * 0.35);
          ctx.bezierCurveTo(hx + r * 1.05, hy - r * 0.85, hx + r * 1.15, hy + r * 0.15, hx, hy + r * 0.9);
          ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }

    case 'coastal-collage': {
      // Polaroid label inside Frame 0 chin
      const frame0 = frames.find((f) => f.subIndex === 0);
      if (frame0 && t.polaroidLabel?.trim()) {
        const r0 = resolveAlbumFrameInnerRect(frame0, 0, 0, w, h);
        const chinY = r0.photoY + r0.photoH + (r0.outerY + r0.outerH - r0.photoY - r0.photoH) / 2;
        const lblPx = Math.max(9, w * 0.018);
        ctx.fillStyle = page.inkHex;
        ctx.font = `600 ${lblPx}px 'Courier Prime', monospace`;
        ctx.textBaseline = 'middle';
        drawTrackedText(ctx, t.polaroidLabel.trim().toUpperCase(), r0.outerX + r0.outerW / 2, chinY, lblPx * 0.2, 'center');
      }

      if (page.showDecorations) {
        drawStarfishAndShell(ctx, w, h, page.accentHex);
      }

      if (t.journalBody?.trim()) {
        const bodyPx = Math.max(11, w * 0.025);
        ctx.fillStyle = page.inkHex;
        ctx.font = `500 ${bodyPx}px ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawMultiLineText(ctx, t.journalBody.trim(), w * 0.242, h * 0.605, bodyPx * 1.28, w * 0.27);
      }

      if (t.dateLabel?.trim()) {
        const dPx = Math.max(9, w * 0.016);
        ctx.fillStyle = page.inkHex;
        ctx.font = `600 ${dPx}px 'Courier Prime', monospace`;
        ctx.textBaseline = 'middle';
        drawTrackedText(ctx, t.dateLabel.trim().toUpperCase(), w * 0.96, h * 0.965, dPx * 0.22, 'right');
      }
      break;
    }

    case 'journal-split': {
      ctx.fillStyle = page.inkHex;
      if (t.eyebrow?.trim()) {
        const eyPx = Math.max(10, w * 0.024);
        ctx.font = `500 ${eyPx}px 'Inter', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.eyebrow.trim(), w * 0.315, h * 0.255, w * 0.46);
      }
      const metaPx = Math.max(10, w * 0.021);
      ctx.font = `500 ${metaPx}px 'Inter', sans-serif`;
      ctx.textBaseline = 'top';
      if (t.dayLabel?.trim()) {
        ctx.textAlign = 'left';
        ctx.fillText(t.dayLabel.trim(), w * 0.065, h * 0.738, w * 0.24);
      }
      if (t.dateLabel?.trim()) {
        ctx.textAlign = 'right';
        ctx.fillText(t.dateLabel.trim(), w * 0.57, h * 0.738, w * 0.26);
      }

      // Bottom ribbon divider
      ctx.strokeStyle = page.inkHex;
      ctx.lineWidth = Math.max(1, h * 0.0014);
      ctx.beginPath();
      ctx.moveTo(w * 0.055, h * 0.925);
      ctx.lineTo(w * 0.275, h * 0.925);
      ctx.moveTo(w * 0.355, h * 0.925);
      ctx.lineTo(w * 0.575, h * 0.925);
      ctx.stroke();

      ctx.font = `500 ${Math.max(12, w * 0.026)}px 'Inter', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('୨ৎ', w * 0.315, h * 0.925);

      if (t.creditText?.trim()) {
        ctx.font = `400 ${Math.max(8, w * 0.015)}px 'Inter', sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(t.creditText.trim(), w * 0.57, h * 0.955, w * 0.45);
      }

      if (page.showDecorations) {
        drawLoopArrow(
          ctx,
          w * 0.375,
          h * 0.22,
          w * 0.675,
          h * 0.238,
          page.accentHex || '#C7A9A1',
          Math.max(1.5, w * 0.003),
          false
        );
      }
      break;
    }

    case 'triple-polaroid': {
      const f1 = frames.find((f) => f.subIndex === 1);
      const f2 = frames.find((f) => f.subIndex === 2);
      const f3 = frames.find((f) => f.subIndex === 3);

      if (f1) {
        const r1 = resolveAlbumFrameInnerRect(f1, 0, 0, w, h);
        const chinTopY = r1.photoY + r1.photoH;
        const chinH = r1.outerY + r1.outerH - chinTopY;
        const centerX = r1.outerX + r1.outerW / 2;
        ctx.fillStyle = page.inkHex;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (t.chin1Top?.trim()) {
          const topPx = Math.max(9, chinH * 0.22);
          ctx.font = `500 ${topPx}px 'Playfair Display', Georgia, serif`;
          drawTrackedText(ctx, t.chin1Top.trim().toUpperCase(), centerX, chinTopY + chinH * 0.28, topPx * 0.35, 'center');
        }
        if (t.chin1Bottom?.trim()) {
          const botPx = Math.max(14, chinH * 0.55);
          ctx.font = `400 ${botPx}px 'Sacramento', ${fontCss}`;
          ctx.fillText(t.chin1Bottom.trim(), centerX, chinTopY + chinH * 0.64, r1.photoW);
        }
      }

      if (f2) {
        const r2 = resolveAlbumFrameInnerRect(f2, 0, 0, w, h);
        const chinTopY = r2.photoY + r2.photoH;
        const chinH = r2.outerY + r2.outerH - chinTopY;
        const centerX = r2.outerX + r2.outerW / 2;
        if (t.note2?.trim()) {
          const nPx = Math.max(12, chinH * 0.44);
          ctx.fillStyle = page.inkHex;
          ctx.font = `500 ${nPx}px ${fontCss}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(t.note2.trim(), centerX, chinTopY + chinH * 0.5, r2.photoW);
        } else if (page.showDecorations) {
          drawCoffeeCupDoodle(ctx, centerX, chinTopY + chinH * 0.52, chinH * 0.68, page.inkHex);
        }
      }

      if (f3 && t.chin3Text?.trim()) {
        const r3 = resolveAlbumFrameInnerRect(f3, 0, 0, w, h);
        const chinTopY = r3.photoY + r3.photoH;
        const chinH = r3.outerY + r3.outerH - chinTopY;
        const centerX = r3.outerX + r3.outerW / 2;
        const cPx = Math.max(14, chinH * 0.56);
        ctx.fillStyle = page.inkHex;
        ctx.font = `400 ${cPx}px 'Sacramento', ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.chin3Text.trim(), centerX, chinTopY + chinH * 0.5, r3.photoW);
      }
      break;
    }

    case 'torn-paper-arc': {
      drawTornPaperArcBanner(
        ctx,
        w,
        h,
        page.paperBgHex,
        page.inkHex,
        t.bannerText || 'MAKING MEMORIES THAT LAST A LIFETIME',
        page.fontId
      );
      ctx.strokeStyle = 'rgba(113, 113, 122, 0.35)';
      ctx.lineWidth = Math.max(1, h * 0.0014);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.925);
      ctx.lineTo(w, h * 0.925);
      ctx.stroke();
      break;
    }

    case 'story-badges': {
      if (t.title?.trim()) {
        const tiPx = Math.max(20, w * 0.088);
        ctx.fillStyle = page.inkHex;
        ctx.font = `400 ${tiPx}px 'Sacramento', ${fontCss}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.title.trim(), w * 0.125, h * 0.115, w * 0.65);
      }

      if (page.showDecorations) {
        drawPaperclip(ctx, w * 0.118, h * 0.275, w * 0.068, page.accentHex || '#C93B3B');
        drawPushpin(ctx, w * 0.348, h * 0.616, w * 0.055);
        drawCurvedArrow(
          ctx,
          w * 0.64,
          h * 0.678,
          w * 0.68,
          h * 0.665,
          w * 0.715,
          h * 0.69,
          page.inkHex,
          Math.max(1.2, w * 0.0022)
        );
      }

      // Number badges (1/1, 1/2, 1/3)
      const badgeR = w * 0.029;
      const badgePositions = [
        { x: w * 0.605, y: h * 0.21, label: t.badge1 ?? '1/1' },
        { x: w * 0.405, y: h * 0.525, label: t.badge2 ?? '1/2' },
        { x: w * 0.615, y: h * 0.84, label: t.badge3 ?? '1/3' },
      ];
      badgePositions.forEach((bp) => {
        if (!bp.label.trim()) return;
        ctx.save();
        ctx.fillStyle = '#52525B';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, badgeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `600 ${Math.max(8, badgeR * 0.78)}px 'Inter', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bp.label.trim(), bp.x, bp.y, badgeR * 1.7);
        ctx.restore();
      });

      const notePx = Math.max(10, w * 0.024);
      ctx.fillStyle = page.inkHex;
      ctx.font = `500 ${notePx}px 'Inter', ${fontCss}`;
      ctx.textBaseline = 'top';
      if (t.note1?.trim()) {
        ctx.textAlign = 'left';
        drawMultiLineText(ctx, t.note1.trim(), w * 0.625, h * 0.25, notePx * 1.28, w * 0.31);
      }
      if (t.note2?.trim()) {
        ctx.textAlign = 'center';
        drawMultiLineText(ctx, t.note2.trim(), w * 0.22, h * 0.505, notePx * 1.28, w * 0.26);
      }
      if (t.note3?.trim()) {
        ctx.font = `500 ${Math.max(12, w * 0.032)}px ${fontCss}`;
        ctx.textAlign = 'left';
        drawMultiLineText(ctx, t.note3.trim(), w * 0.642, h * 0.705, notePx * 1.35, w * 0.28);
      }
      break;
    }
  }

  ctx.restore();
}

/**
 * Exports a single Photo Album card at full print resolution (default 300 DPI)
 * as either Lossless PNG (zero compression artifacts) or High-Res Crisp JPEG (97%).
 */
export async function renderAlbumCardBytes(params: {
  page: AlbumPageConfig;
  slots: (PrintSlot | undefined)[];
  images: (HTMLImageElement | null)[];
  widthPx: number;
  heightPx: number;
  format: AlbumPrintFormat;
}): Promise<{ bytes: Uint8Array; format: 'png' | 'jpeg' }> {
  const { page, slots, images, widthPx, heightPx, format } = params;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const w = Math.max(64, Math.round(widthPx));
  const h = Math.max(64, Math.round(heightPx));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize album 2D canvas context');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  drawAlbumPageOnCanvas({
    ctx,
    page,
    slots,
    images,
    cardX: 0,
    cardY: 0,
    w,
    h,
  });

  const mime = format === 'lossless-png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Album page render failed'))),
      mime,
      format === 'lossless-png' ? undefined : 0.97
    );
  });

  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    format: format === 'lossless-png' ? 'png' : 'jpeg',
  };
}
