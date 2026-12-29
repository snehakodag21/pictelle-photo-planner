import type { FrameThemeId, StudioSettings } from '../types/studio';

export type GinghamFrameVariant =
  | 'pink-bow-gingham'
  | 'pink-tulip-butterfly'
  | 'pink-buttons-stars'
  | 'pink-gingham-plain'
  | 'blue-denim-stars'
  | 'blue-gingham-plain';

export const GINGHAM_VARIANT_ORDER: GinghamFrameVariant[] = [
  'pink-bow-gingham',
  'pink-tulip-butterfly',
  'pink-buttons-stars',
  'pink-gingham-plain',
  'blue-denim-stars',
  'blue-gingham-plain',
];

export interface GinghamThemeOptionMeta {
  id: Exclude<FrameThemeId, 'solid'>;
  name: string;
  family: 'pink' | 'blue' | 'mix';
  description: string;
}

export const GINGHAM_THEME_OPTIONS: GinghamThemeOptionMeta[] = [
  { id: 'pink-bow-gingham', name: 'Pink Bow', family: 'pink', description: 'Pink gingham with watercolor ribbon bow' },
  { id: 'pink-tulip-butterfly', name: 'Pink Tulips', family: 'pink', description: 'Pink gingham with tulip bouquet & butterflies' },
  { id: 'pink-buttons-stars', name: 'Pink Buttons', family: 'pink', description: 'Pink gingham with pastel buttons & denim stars' },
  { id: 'pink-gingham-plain', name: 'Pink Gingham', family: 'pink', description: 'Clean pink gingham Polaroid frame' },
  { id: 'blue-denim-stars', name: 'Blue Stars', family: 'blue', description: 'Blue gingham with stitched denim stars & tag' },
  { id: 'blue-gingham-plain', name: 'Blue Gingham', family: 'blue', description: 'Clean soft blue gingham Polaroid frame' },
  { id: 'gingham-mix', name: 'All 6 Mix', family: 'mix', description: 'Cycles all 6 pink & blue designs across cards' },
];

/**
 * Exact colors sampled from the user's uploaded Polaroid frame designs.
 */
export const PINK_BOW_COLORS = {
  // Pink Polaroid frame gingham
  frameBase: '#FFF7F4',
  frameStripe: '#FAD1D4',
  frameCheck: '#F4BFC5',
  frameGridLine: '#CA8790',

  // Blue Polaroid frame gingham (no dark grid lines)
  blueBase: '#FFFFFF',
  blueStripe: '#C5D8EC',
  blueCheck: '#ABC3DF',
  blueInnerBorder: '#6F8095',
  blueLabelText: '#8EB0D5',

  // Subtle depth shadows
  cardShadow: '#A99FA1',
  innerShadow: '#B8A8AA',

  // Watercolor bow palette
  bowOutline: '#A65F6F',
  bowHighlight: '#FDECEF',
  bowLight: '#FAD4DA',
  bowMid: '#F3B4BF',
  bowDeep: '#E28F9F',
  bowShadow: '#C96F82',
  bowDropShadow: 'rgba(130, 72, 84, 0.24)',

  // Butterflies & Tulips palette
  sageDark: '#7C9363',
  sageMid: '#A0B280',
  sageLight: '#DCE6CA',
  sageHighlight: '#EFF5E4',
  tulipPink: '#F49EB0',
  tulipPeach: '#F2AE9B',
  tulipHighlight: '#FFDDE5',
  tulipRibbon: '#EA8BA0',

  // Denim stars & buttons palette
  denimDark: '#2E4C6C',
  denimMid: '#4A769B',
  denimLight: '#6F93B5',
  denimStitch: '#E4EDF7',
  buttonPink: '#EB9FA9',
  buttonPinkDark: '#CF7E8A',
  buttonBlue: '#9DC0DE',
  buttonSlate: '#7C9DBB',
} as const;

export const PINK_BOW_FRAME_RATIO = 423 / 513;
export const PINK_BOW_SIDE_FRAC = 0.068;
export const PINK_BOW_TOP_FRAC = 0.068;
export const PINK_BOW_BOTTOM_FRAC = 0.207;

export function isPinkBowThemeActive(
  settings: Pick<StudioSettings, 'templateId' | 'frameTheme'>
): boolean {
  return (
    settings.templateId === 'pink-bow-polaroid' ||
    (Boolean(settings.frameTheme) && settings.frameTheme !== 'solid')
  );
}

export function isBlueGinghamVariant(variant: GinghamFrameVariant): boolean {
  return variant === 'blue-denim-stars' || variant === 'blue-gingham-plain';
}

export function variantUsesDecoratedChin(variant: GinghamFrameVariant): boolean {
  return (
    variant === 'pink-bow-gingham' ||
    variant === 'pink-tulip-butterfly' ||
    variant === 'pink-buttons-stars' ||
    variant === 'blue-denim-stars'
  );
}

export function resolveCardGinghamVariant(
  settings: Pick<StudioSettings, 'templateId' | 'frameTheme'>,
  cardIndex = 0
): GinghamFrameVariant {
  const theme = settings.frameTheme;
  if (theme === 'gingham-mix') {
    const safeIdx = ((cardIndex % GINGHAM_VARIANT_ORDER.length) + GINGHAM_VARIANT_ORDER.length) % GINGHAM_VARIANT_ORDER.length;
    return GINGHAM_VARIANT_ORDER[safeIdx];
  }
  if (theme && theme !== 'solid') {
    return theme;
  }
  return 'pink-bow-gingham';
}

/**
 * Shared normalized bow geometry (centered at 0,0 within a 220 x 150 viewBox).
 */
export function getBowPlacement(params: {
  cardX: number;
  cardY: number;
  cardWidth: number;
  cardHeight: number;
  borderBottom: number;
  rotatedOnSheet?: boolean;
}) {
  const { cardX, cardY, cardWidth, cardHeight, borderBottom, rotatedOnSheet = false } = params;
  if (rotatedOnSheet) {
    const bowWidth = Math.max(12, Math.min(cardHeight * 0.34, borderBottom * 1.48));
    const bowHeight = bowWidth * (150 / 220);
    return {
      centerX: cardX + borderBottom * 0.56,
      centerY: cardY + cardHeight / 2,
      bowWidth,
      bowHeight,
      rotateRad: Math.PI / 2,
    };
  }

  const bowWidth = Math.max(12, Math.min(cardWidth * 0.34, borderBottom * 1.56));
  const bowHeight = bowWidth * (150 / 220);
  return {
    centerX: cardX + cardWidth / 2,
    centerY: cardY + cardHeight - borderBottom * 0.44,
    bowWidth,
    bowHeight,
    rotateRad: 0,
  };
}

/**
 * Draws a pink or blue gingham polaroid frame with recessed pure-white photo cutout.
 */
export function drawPinkGinghamPolaroidFrame(params: {
  ctx: CanvasRenderingContext2D;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  photoX: number;
  photoY: number;
  photoW: number;
  photoH: number;
  variant?: GinghamFrameVariant;
}) {
  const {
    ctx,
    cardX,
    cardY,
    cardW,
    cardH,
    photoX,
    photoY,
    photoW,
    photoH,
    variant = 'pink-bow-gingham',
  } = params;
  const isBlue = isBlueGinghamVariant(variant);
  const shadowOff = Math.max(1.5, Math.min(cardW, cardH) * 0.012);

  // Subtle flat drop shadow along right & bottom edge
  ctx.save();
  ctx.fillStyle = PINK_BOW_COLORS.cardShadow;
  ctx.globalAlpha = isBlue ? 0.32 : 0.55;
  ctx.fillRect(cardX + shadowOff, cardY + shadowOff, cardW, cardH);
  ctx.restore();

  // Clip to card rectangle for woven gingham checks
  ctx.save();
  ctx.beginPath();
  ctx.rect(cardX, cardY, cardW, cardH);
  ctx.clip();

  ctx.fillStyle = isBlue ? PINK_BOW_COLORS.blueBase : PINK_BOW_COLORS.frameBase;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  const cell = Math.max(3, Math.min(cardW, cardH) / (isBlue ? 26 : 22));
  const period = cell * 2;

  ctx.fillStyle = isBlue ? PINK_BOW_COLORS.blueStripe : PINK_BOW_COLORS.frameStripe;
  for (let x = cardX; x < cardX + cardW + period; x += period) {
    ctx.fillRect(x, cardY, cell, cardH);
  }
  for (let y = cardY; y < cardY + cardH + period; y += period) {
    ctx.fillRect(cardX, y, cardW, cell);
  }

  ctx.fillStyle = isBlue ? PINK_BOW_COLORS.blueCheck : PINK_BOW_COLORS.frameCheck;
  for (let y = cardY; y < cardY + cardH + period; y += period) {
    for (let x = cardX; x < cardX + cardW + period; x += period) {
      ctx.fillRect(x, y, cell, cell);
    }
  }

  // Thin rose-dust grid lines only on pink gingham family
  if (!isBlue) {
    ctx.strokeStyle = PINK_BOW_COLORS.frameGridLine;
    ctx.lineWidth = Math.max(0.7, cell * 0.065);
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    for (let x = cardX; x <= cardX + cardW + 0.5; x += cell) {
      ctx.moveTo(x, cardY);
      ctx.lineTo(x, cardY + cardH);
    }
    for (let y = cardY; y <= cardY + cardH + 0.5; y += cell) {
      ctx.moveTo(cardX, y);
      ctx.lineTo(cardX + cardW, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Subtle outer frame border
  ctx.save();
  ctx.strokeStyle = isBlue ? '#C6D4E4' : PINK_BOW_COLORS.frameGridLine;
  ctx.globalAlpha = isBlue ? 0.65 : 0.55;
  ctx.lineWidth = Math.max(0.8, Math.min(cardW, cardH) * 0.004);
  ctx.strokeRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  // Pure white photo window cutout
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(photoX, photoY, photoW, photoH);

  if (variant === 'blue-gingham-plain') {
    ctx.strokeStyle = PINK_BOW_COLORS.blueInnerBorder;
    ctx.lineWidth = Math.max(0.9, Math.min(cardW, cardH) * 0.0045);
    ctx.strokeRect(photoX, photoY, photoW, photoH);
  } else if (!isBlue) {
    // Subtle top/left inner cutout bevel shadow
    ctx.strokeStyle = PINK_BOW_COLORS.innerShadow;
    ctx.lineWidth = Math.max(1, Math.min(cardW, cardH) * 0.006);
    ctx.beginPath();
    ctx.moveTo(photoX, photoY + photoH);
    ctx.lineTo(photoX, photoY);
    ctx.lineTo(photoX + photoW, photoY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(184, 168, 170, 0.45)';
    ctx.lineWidth = Math.max(0.6, Math.min(cardW, cardH) * 0.003);
    ctx.strokeRect(photoX, photoY, photoW, photoH);
  } else {
    ctx.strokeStyle = 'rgba(155, 178, 204, 0.35)';
    ctx.lineWidth = Math.max(0.6, Math.min(cardW, cardH) * 0.003);
    ctx.strokeRect(photoX, photoY, photoW, photoH);
  }
  ctx.restore();
}

function drawRoundedStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawButterflyOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  size: number;
  rotateRad: number;
  light: string;
  mid: string;
  dark: string;
  highlight: string;
}) {
  const { ctx, cx, cy, size, rotateRad, light, mid, dark, highlight } = params;
  const s = size / 100;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotateRad);
  ctx.scale(s, s);

  ctx.save();
  ctx.shadowColor = 'rgba(80, 60, 65, 0.2)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  // Upper left wing
  const ulGrad = ctx.createRadialGradient(-22, -16, 4, -22, -14, 34);
  ulGrad.addColorStop(0, highlight);
  ulGrad.addColorStop(0.5, light);
  ulGrad.addColorStop(1, dark);
  ctx.fillStyle = ulGrad;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, -2);
  ctx.bezierCurveTo(-18, -32, -48, -36, -50, -14);
  ctx.bezierCurveTo(-52, 4, -28, 12, -3, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper right wing
  const urGrad = ctx.createRadialGradient(22, -16, 4, 22, -14, 34);
  urGrad.addColorStop(0, highlight);
  urGrad.addColorStop(0.5, light);
  urGrad.addColorStop(1, dark);
  ctx.fillStyle = urGrad;
  ctx.beginPath();
  ctx.moveTo(2, -2);
  ctx.bezierCurveTo(18, -32, 48, -36, 50, -14);
  ctx.bezierCurveTo(52, 4, 28, 12, 3, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower left wing
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.moveTo(-3, 5);
  ctx.bezierCurveTo(-24, 10, -34, 28, -22, 36);
  ctx.bezierCurveTo(-10, 42, -2, 24, -1, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower right wing
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.moveTo(3, 5);
  ctx.bezierCurveTo(24, 10, 34, 28, 22, 36);
  ctx.bezierCurveTo(10, 42, 2, 24, 1, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Wing veins
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-3, -1); ctx.quadraticCurveTo(-24, -16, -42, -12);
  ctx.moveTo(-3, 2); ctx.quadraticCurveTo(-22, -2, -38, 0);
  ctx.moveTo(3, -1); ctx.quadraticCurveTo(24, -16, 42, -12);
  ctx.moveTo(3, 2); ctx.quadraticCurveTo(22, -2, 38, 0);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Body & antennae
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(0, 4, 3, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-1, -10); ctx.quadraticCurveTo(-8, -24, -13, -27);
  ctx.moveTo(1, -10); ctx.quadraticCurveTo(8, -24, 13, -27);
  ctx.stroke();

  ctx.restore();
}

function drawTulipBouquetOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  const s = size / 140;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.translate(-70, -76);

  // Stems
  ctx.strokeStyle = PINK_BOW_COLORS.sageMid;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(48, 56); ctx.quadraticCurveTo(60, 92, 74, 132);
  ctx.moveTo(70, 38); ctx.quadraticCurveTo(70, 86, 68, 134);
  ctx.moveTo(94, 58); ctx.quadraticCurveTo(82, 92, 64, 132);
  ctx.stroke();

  // Leaves
  ctx.fillStyle = PINK_BOW_COLORS.sageMid;
  ctx.beginPath();
  ctx.moveTo(64, 128);
  ctx.bezierCurveTo(36, 114, 24, 86, 26, 64);
  ctx.bezierCurveTo(44, 78, 58, 98, 66, 124);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PINK_BOW_COLORS.sageLight;
  ctx.beginPath();
  ctx.moveTo(74, 128);
  ctx.bezierCurveTo(100, 112, 116, 86, 116, 64);
  ctx.bezierCurveTo(96, 80, 82, 98, 74, 124);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PINK_BOW_COLORS.sageDark;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(68, 124);
  ctx.bezierCurveTo(56, 98, 56, 72, 68, 52);
  ctx.bezierCurveTo(76, 72, 76, 98, 72, 124);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Helper to draw a soft watercolor tulip head
  const drawTulip = (tx: number, ty: number, rotDeg: number) => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate((rotDeg * Math.PI) / 180);
    const grad = ctx.createLinearGradient(0, -24, 0, 22);
    grad.addColorStop(0, PINK_BOW_COLORS.tulipPink);
    grad.addColorStop(0.55, PINK_BOW_COLORS.tulipHighlight);
    grad.addColorStop(1, PINK_BOW_COLORS.tulipPeach);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(-7, 2, 12, 21, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, 2, 12, 21, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PINK_BOW_COLORS.tulipPink;
    ctx.beginPath();
    ctx.ellipse(0, 4, 13, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PINK_BOW_COLORS.tulipHighlight;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(-4, -4, 5, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawTulip(70, 28, 0);
  drawTulip(42, 48, -24);
  drawTulip(96, 48, 22);

  // Tiny pink ribbon bow at bouquet base
  ctx.save();
  ctx.translate(70, 112);
  ctx.fillStyle = PINK_BOW_COLORS.tulipRibbon;
  ctx.beginPath();
  ctx.ellipse(-10, -2, 9, 6, -0.25, 0, Math.PI * 2);
  ctx.ellipse(10, -2, 9, 6, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2, 1); ctx.lineTo(-10, 16); ctx.lineTo(-4, 14); ctx.lineTo(0, 3);
  ctx.moveTo(2, 1); ctx.lineTo(10, 16); ctx.lineTo(4, 14); ctx.lineTo(0, 3);
  ctx.fill();
  ctx.fillStyle = '#FFD4DE';
  ctx.beginPath();
  ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawDenimStarOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  radius: number;
  rotateRad: number;
  fillHex: string;
  strokeHex: string;
  stitchHex: string;
  whiteStickerEdge?: boolean;
}) {
  const { ctx, cx, cy, radius, rotateRad, fillHex, strokeHex, stitchHex, whiteStickerEdge } = params;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotateRad);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (whiteStickerEdge) {
    ctx.save();
    ctx.shadowColor = 'rgba(40, 50, 70, 0.22)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    drawRoundedStarPath(ctx, 0, 0, radius * 1.12, radius * 0.52);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (!whiteStickerEdge) {
    ctx.shadowColor = 'rgba(30, 52, 78, 0.26)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
  }
  drawRoundedStarPath(ctx, 0, 0, radius, radius * 0.45);
  ctx.fillStyle = fillHex;
  ctx.fill();
  ctx.strokeStyle = strokeHex;
  ctx.lineWidth = Math.max(1, radius * 0.05);
  ctx.stroke();
  ctx.restore();

  // Inner dashed denim stitching
  drawRoundedStarPath(ctx, 0, 0, radius * 0.82, radius * 0.36);
  ctx.setLineDash([Math.max(2, radius * 0.14), Math.max(1.5, radius * 0.1)]);
  ctx.strokeStyle = stitchHex;
  ctx.lineWidth = Math.max(0.8, radius * 0.045);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawButtonsClusterOnCanvas(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  bottomY: number,
  cardW: number
) {
  const unit = cardW / 423;

  // 1. Soft blue peeking button (top-left)
  ctx.save();
  ctx.translate(leftX + 54 * unit, bottomY - 62 * unit);
  ctx.fillStyle = PINK_BOW_COLORS.buttonBlue;
  ctx.strokeStyle = '#759BBF';
  ctx.lineWidth = 2 * unit;
  ctx.beginPath();
  ctx.arc(0, 0, 22 * unit, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 2. Slate blue matte 4-hole button (middle)
  ctx.save();
  ctx.translate(leftX + 104 * unit, bottomY - 40 * unit);
  ctx.fillStyle = PINK_BOW_COLORS.buttonSlate;
  ctx.strokeStyle = '#5B7C9C';
  ctx.lineWidth = 2.5 * unit;
  ctx.beginPath();
  ctx.arc(0, 0, 32 * unit, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#A8C2D8';
  ctx.lineWidth = 1.6 * unit;
  ctx.beginPath();
  ctx.arc(0, 0, 24 * unit, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#E8F0F8';
  [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx * unit, hy * unit, 2.5 * unit, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // 3. Pink gingham 4-hole button with cream thread (front-left)
  ctx.save();
  ctx.translate(leftX + 58 * unit, bottomY - 36 * unit);
  ctx.shadowColor = 'rgba(130, 72, 84, 0.22)';
  ctx.shadowBlur = 4 * unit;
  ctx.shadowOffsetY = 2 * unit;
  ctx.fillStyle = PINK_BOW_COLORS.buttonPink;
  ctx.strokeStyle = PINK_BOW_COLORS.buttonPinkDark;
  ctx.lineWidth = 2.5 * unit;
  ctx.beginPath();
  ctx.arc(0, 0, 30 * unit, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FCE8EC';
  for (let gx = -16; gx <= 16; gx += 8) {
    for (let gy = -16; gy <= 16; gy += 8) {
      if (gx * gx + gy * gy < 20 * 20) {
        ctx.fillRect((gx - 1.5) * unit, (gy - 1.5) * unit, 3 * unit, 3 * unit);
      }
    }
  }
  ctx.strokeStyle = '#FFF9F4';
  ctx.lineWidth = 3.2 * unit;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6 * unit, -6 * unit); ctx.lineTo(6 * unit, 6 * unit);
  ctx.moveTo(6 * unit, -6 * unit); ctx.lineTo(-6 * unit, 6 * unit);
  ctx.stroke();
  ctx.restore();

  // 4. Pastel pink star-shaped 4-hole button (front-right of cluster)
  ctx.save();
  ctx.translate(leftX + 132 * unit, bottomY - 40 * unit);
  ctx.rotate(-0.18);
  ctx.shadowColor = 'rgba(130, 72, 84, 0.24)';
  ctx.shadowBlur = 4 * unit;
  ctx.shadowOffsetY = 2 * unit;
  ctx.lineJoin = 'round';
  drawRoundedStarPath(ctx, 0, 0, 34 * unit, 17 * unit);
  ctx.fillStyle = PINK_BOW_COLORS.buttonPink;
  ctx.fill();
  ctx.strokeStyle = PINK_BOW_COLORS.buttonPinkDark;
  ctx.lineWidth = 2.2 * unit;
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FFFFFF';
  [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx * unit, hy * unit, 2.8 * unit, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawBlueSystemTagOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tagW: number,
  tagH: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#C9D9EC';
  ctx.lineWidth = Math.max(0.8, tagH * 0.04);
  ctx.fillRect(-tagW / 2, -tagH / 2, tagW, tagH);
  ctx.setLineDash([Math.max(2, tagH * 0.1), Math.max(2, tagH * 0.1)]);
  ctx.strokeRect(-tagW / 2, -tagH / 2, tagW, tagH);
  ctx.setLineDash([]);

  ctx.fillStyle = PINK_BOW_COLORS.blueLabelText;
  const fontSize = Math.max(8, tagH * 0.34);
  ctx.font = `italic 500 ${fontSize}px 'Playfair Display', Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Blue color system', 0, 0, tagW * 0.9);
  ctx.restore();
}

/**
 * Draws the hand-painted watercolor pink ribbon bow onto a 2D canvas context.
 */
export function drawPinkWatercolorBowOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  centerX: number;
  centerY: number;
  bowWidth: number;
  rotateRad?: number;
}) {
  const { ctx, centerX, centerY, bowWidth, rotateRad = 0 } = params;
  const scale = bowWidth / 220;

  ctx.save();
  ctx.translate(centerX, centerY);
  if (rotateRad !== 0) ctx.rotate(rotateRad);
  ctx.scale(scale, scale);
  ctx.translate(-110, -70);

  ctx.save();
  ctx.shadowColor = PINK_BOW_COLORS.bowDropShadow;
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;

  const leftTailGrad = ctx.createLinearGradient(96, 56, 58, 142);
  leftTailGrad.addColorStop(0, PINK_BOW_COLORS.bowDeep);
  leftTailGrad.addColorStop(0.35, PINK_BOW_COLORS.bowMid);
  leftTailGrad.addColorStop(0.75, PINK_BOW_COLORS.bowLight);
  leftTailGrad.addColorStop(1, PINK_BOW_COLORS.bowDeep);
  ctx.fillStyle = leftTailGrad;
  ctx.strokeStyle = PINK_BOW_COLORS.bowOutline;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(98, 56);
  ctx.bezierCurveTo(86, 76, 72, 108, 60, 134);
  ctx.quadraticCurveTo(68, 139, 77, 145);
  ctx.bezierCurveTo(87, 118, 97, 86, 109, 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const rightTailGrad = ctx.createLinearGradient(118, 56, 152, 138);
  rightTailGrad.addColorStop(0, PINK_BOW_COLORS.bowShadow);
  rightTailGrad.addColorStop(0.35, PINK_BOW_COLORS.bowDeep);
  rightTailGrad.addColorStop(0.7, PINK_BOW_COLORS.bowMid);
  rightTailGrad.addColorStop(1, PINK_BOW_COLORS.bowDeep);
  ctx.fillStyle = rightTailGrad;
  ctx.beginPath();
  ctx.moveTo(112, 58);
  ctx.bezierCurveTo(124, 80, 134, 112, 142, 141);
  ctx.quadraticCurveTo(152, 135, 160, 128);
  ctx.bezierCurveTo(152, 102, 138, 76, 122, 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const leftLoopGrad = ctx.createRadialGradient(54, 40, 8, 60, 48, 62);
  leftLoopGrad.addColorStop(0, PINK_BOW_COLORS.bowHighlight);
  leftLoopGrad.addColorStop(0.45, PINK_BOW_COLORS.bowLight);
  leftLoopGrad.addColorStop(0.78, PINK_BOW_COLORS.bowMid);
  leftLoopGrad.addColorStop(1, PINK_BOW_COLORS.bowDeep);
  ctx.fillStyle = leftLoopGrad;
  ctx.beginPath();
  ctx.moveTo(100, 44);
  ctx.bezierCurveTo(82, 20, 40, 12, 20, 26);
  ctx.bezierCurveTo(6, 36, 10, 62, 28, 72);
  ctx.bezierCurveTo(48, 82, 82, 74, 100, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const rightLoopGrad = ctx.createRadialGradient(166, 38, 8, 160, 48, 64);
  rightLoopGrad.addColorStop(0, PINK_BOW_COLORS.bowHighlight);
  rightLoopGrad.addColorStop(0.42, PINK_BOW_COLORS.bowLight);
  rightLoopGrad.addColorStop(0.78, PINK_BOW_COLORS.bowMid);
  rightLoopGrad.addColorStop(1, PINK_BOW_COLORS.bowDeep);
  ctx.fillStyle = rightLoopGrad;
  ctx.beginPath();
  ctx.moveTo(120, 44);
  ctx.bezierCurveTo(138, 18, 180, 12, 200, 26);
  ctx.bezierCurveTo(214, 36, 210, 62, 192, 72);
  ctx.bezierCurveTo(172, 82, 138, 74, 120, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = PINK_BOW_COLORS.bowHighlight;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(96, 62); ctx.bezierCurveTo(86, 86, 77, 110, 68, 132);
  ctx.lineTo(75, 136); ctx.bezierCurveTo(84, 112, 92, 88, 102, 64);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = PINK_BOW_COLORS.bowDeep;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(96, 48); ctx.bezierCurveTo(78, 36, 46, 32, 26, 42);
  ctx.bezierCurveTo(20, 48, 26, 60, 42, 62); ctx.bezierCurveTo(60, 64, 82, 58, 96, 52);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(124, 48); ctx.bezierCurveTo(142, 36, 174, 32, 194, 42);
  ctx.bezierCurveTo(200, 48, 194, 60, 178, 62); ctx.bezierCurveTo(160, 64, 138, 58, 124, 52);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = PINK_BOW_COLORS.bowHighlight;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(28, 28); ctx.bezierCurveTo(46, 20, 74, 24, 90, 40);
  ctx.bezierCurveTo(72, 31, 48, 29, 28, 34); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(192, 28); ctx.bezierCurveTo(174, 20, 146, 24, 130, 40);
  ctx.bezierCurveTo(148, 31, 172, 29, 192, 34); ctx.closePath(); ctx.fill();

  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = PINK_BOW_COLORS.bowOutline;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(96, 48); ctx.quadraticCurveTo(64, 40, 36, 46);
  ctx.moveTo(98, 54); ctx.quadraticCurveTo(68, 58, 44, 60);
  ctx.moveTo(124, 48); ctx.quadraticCurveTo(156, 40, 184, 46);
  ctx.moveTo(122, 54); ctx.quadraticCurveTo(152, 58, 176, 60);
  ctx.stroke();
  ctx.restore();

  const knotGrad = ctx.createRadialGradient(107, 45, 2, 110, 50, 18);
  knotGrad.addColorStop(0, PINK_BOW_COLORS.bowHighlight);
  knotGrad.addColorStop(0.45, PINK_BOW_COLORS.bowLight);
  knotGrad.addColorStop(0.8, PINK_BOW_COLORS.bowMid);
  knotGrad.addColorStop(1, PINK_BOW_COLORS.bowShadow);
  ctx.save();
  ctx.fillStyle = knotGrad;
  ctx.strokeStyle = PINK_BOW_COLORS.bowOutline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(98, 42); ctx.quadraticCurveTo(110, 36, 122, 42);
  ctx.quadraticCurveTo(127, 50, 121, 59); ctx.quadraticCurveTo(110, 64, 99, 59);
  ctx.quadraticCurveTo(93, 50, 98, 42); ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Draws the matching decorations on top of any gingham Polaroid frame at 300 DPI.
 */
export function drawGinghamDecorationsOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  variant: GinghamFrameVariant;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  borderBottom: number;
  rotatedOnSheet?: boolean;
}) {
  const { ctx, variant, cardX, cardY, cardW, cardH, borderBottom, rotatedOnSheet = false } = params;

  if (variant === 'pink-bow-gingham') {
    const bow = getBowPlacement({ cardX, cardY, cardWidth: cardW, cardHeight: cardH, borderBottom, rotatedOnSheet });
    drawPinkWatercolorBowOnCanvas({ ctx, centerX: bow.centerX, centerY: bow.centerY, bowWidth: bow.bowWidth, rotateRad: bow.rotateRad });
    return;
  }

  if (variant === 'pink-tulip-butterfly') {
    // Top-right sage butterfly
    drawButterflyOnCanvas({
      ctx,
      cx: cardX + cardW * 0.90,
      cy: cardY + cardH * 0.08,
      size: cardW * 0.25,
      rotateRad: -0.58,
      light: PINK_BOW_COLORS.sageLight,
      mid: PINK_BOW_COLORS.sageMid,
      dark: PINK_BOW_COLORS.sageDark,
      highlight: PINK_BOW_COLORS.sageHighlight,
    });
    // Two blush-pink butterflies at bottom-left
    drawButterflyOnCanvas({
      ctx,
      cx: cardX + cardW * 0.14,
      cy: cardY + cardH * 0.91,
      size: cardW * 0.18,
      rotateRad: -0.26,
      light: PINK_BOW_COLORS.bowLight,
      mid: PINK_BOW_COLORS.bowMid,
      dark: '#B87282',
      highlight: PINK_BOW_COLORS.bowHighlight,
    });
    drawButterflyOnCanvas({
      ctx,
      cx: cardX + cardW * 0.25,
      cy: cardY + cardH * 0.815,
      size: cardW * 0.12,
      rotateRad: -0.22,
      light: PINK_BOW_COLORS.bowLight,
      mid: PINK_BOW_COLORS.bowMid,
      dark: '#B87282',
      highlight: PINK_BOW_COLORS.bowHighlight,
    });
    // Tulip bouquet at bottom-right
    drawTulipBouquetOnCanvas(ctx, cardX + cardW * 0.78, cardY + cardH * 0.86, cardW * 0.28);
    return;
  }

  if (variant === 'pink-buttons-stars') {
    drawButtonsClusterOnCanvas(ctx, cardX, cardY + cardH, cardW);
    drawDenimStarOnCanvas({
      ctx,
      cx: cardX + cardW * 0.81,
      cy: cardY + cardH * 0.85,
      radius: cardW * 0.068,
      rotateRad: 0.22,
      fillHex: PINK_BOW_COLORS.denimDark,
      strokeHex: '#1F3650',
      stitchHex: PINK_BOW_COLORS.denimStitch,
      whiteStickerEdge: true,
    });
    drawDenimStarOnCanvas({
      ctx,
      cx: cardX + cardW * 0.89,
      cy: cardY + cardH * 0.925,
      radius: cardW * 0.048,
      rotateRad: -0.25,
      fillHex: PINK_BOW_COLORS.denimLight,
      strokeHex: '#46678A',
      stitchHex: PINK_BOW_COLORS.denimStitch,
      whiteStickerEdge: true,
    });
    return;
  }

  if (variant === 'blue-denim-stars') {
    drawDenimStarOnCanvas({
      ctx,
      cx: cardX + cardW * 0.12,
      cy: cardY + cardH * 0.10,
      radius: cardW * 0.115,
      rotateRad: -0.22,
      fillHex: PINK_BOW_COLORS.denimMid,
      strokeHex: PINK_BOW_COLORS.denimDark,
      stitchHex: PINK_BOW_COLORS.denimStitch,
    });
    drawDenimStarOnCanvas({
      ctx,
      cx: cardX + cardW * 0.87,
      cy: cardY + cardH * 0.80,
      radius: cardW * 0.11,
      rotateRad: 0.28,
      fillHex: PINK_BOW_COLORS.denimMid,
      strokeHex: PINK_BOW_COLORS.denimDark,
      stitchHex: PINK_BOW_COLORS.denimStitch,
    });
    drawBlueSystemTagOnCanvas(
      ctx,
      cardX + cardW * 0.5,
      cardY + cardH - borderBottom * 0.48,
      cardW * 0.34,
      Math.max(10, borderBottom * 0.52)
    );
  }
}
