import React, { useId } from 'react';
import {
  type GinghamFrameVariant,
  isBlueGinghamVariant,
  PINK_BOW_COLORS,
} from '../utils/pinkBowTheme';

interface PinkGinghamPolaroidFrameSvgProps {
  cardWidthPx: number;
  cardHeightPx: number;
  photoLeftPx: number;
  photoTopPx: number;
  photoWidthPx: number;
  photoHeightPx: number;
  variant?: GinghamFrameVariant;
}

/**
 * Crisp pink or blue gingham polaroid frame with optional thin rose grid lines,
 * subtle offset drop shadow, and recessed white photo cutout window.
 */
export const PinkGinghamPolaroidFrameSvg: React.FC<PinkGinghamPolaroidFrameSvgProps> = ({
  cardWidthPx,
  cardHeightPx,
  photoLeftPx,
  photoTopPx,
  photoWidthPx,
  photoHeightPx,
  variant = 'pink-bow-gingham',
}) => {
  const uid = useId().replace(/:/g, '');
  const isBlue = isBlueGinghamVariant(variant);
  const patternId = `gingham-card-${uid}`;
  const cell = Math.max(2, Math.min(cardWidthPx, cardHeightPx) / (isBlue ? 26 : 22));
  const period = cell * 2;
  const shadowOff = Math.max(1.5, Math.min(cardWidthPx, cardHeightPx) * 0.012);
  const gridStroke = Math.max(0.45, cell * 0.065);

  return (
    <svg
      width={cardWidthPx + shadowOff}
      height={cardHeightPx + shadowOff}
      style={{ overflow: 'visible' }}
      className="pointer-events-none absolute inset-0"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={patternId}
          width={period}
          height={period}
          patternUnits="userSpaceOnUse"
        >
          <rect
            width={period}
            height={period}
            fill={isBlue ? PINK_BOW_COLORS.blueBase : PINK_BOW_COLORS.frameBase}
          />
          <rect
            x={0}
            y={0}
            width={cell}
            height={period}
            fill={isBlue ? PINK_BOW_COLORS.blueStripe : PINK_BOW_COLORS.frameStripe}
          />
          <rect
            x={0}
            y={0}
            width={period}
            height={cell}
            fill={isBlue ? PINK_BOW_COLORS.blueStripe : PINK_BOW_COLORS.frameStripe}
          />
          <rect
            x={0}
            y={0}
            width={cell}
            height={cell}
            fill={isBlue ? PINK_BOW_COLORS.blueCheck : PINK_BOW_COLORS.frameCheck}
          />
          {!isBlue && (
            <path
              d={`M 0 0 L ${period} 0 M 0 ${cell} L ${period} ${cell} M 0 0 L 0 ${period} M ${cell} 0 L ${cell} ${period}`}
              stroke={PINK_BOW_COLORS.frameGridLine}
              strokeWidth={gridStroke}
              strokeOpacity={0.68}
              fill="none"
            />
          )}
        </pattern>
      </defs>

      {/* Subtle flat offset drop shadow */}
      <rect
        x={shadowOff}
        y={shadowOff}
        width={cardWidthPx}
        height={cardHeightPx}
        fill={PINK_BOW_COLORS.cardShadow}
        fillOpacity={isBlue ? 0.32 : 0.55}
      />

      {/* Gingham polaroid border */}
      <rect
        x={0}
        y={0}
        width={cardWidthPx}
        height={cardHeightPx}
        fill={`url(#${patternId})`}
        stroke={isBlue ? '#C6D4E4' : PINK_BOW_COLORS.frameGridLine}
        strokeWidth={Math.max(0.6, Math.min(cardWidthPx, cardHeightPx) * 0.004)}
        strokeOpacity={isBlue ? 0.65 : 0.6}
      />

      {/* Pure white photo cutout window */}
      <rect
        x={photoLeftPx}
        y={photoTopPx}
        width={photoWidthPx}
        height={photoHeightPx}
        fill="#FFFFFF"
        stroke={
          variant === 'blue-gingham-plain'
            ? PINK_BOW_COLORS.blueInnerBorder
            : isBlue
              ? 'rgba(155, 178, 204, 0.35)'
              : 'rgba(184, 168, 170, 0.48)'
        }
        strokeWidth={
          variant === 'blue-gingham-plain'
            ? Math.max(0.8, Math.min(cardWidthPx, cardHeightPx) * 0.0045)
            : Math.max(0.5, Math.min(cardWidthPx, cardHeightPx) * 0.003)
        }
      />

      {/* Subtle top/left inner cutout bevel shadow on pink gingham family */}
      {!isBlue && (
        <path
          d={`M ${photoLeftPx} ${photoTopPx + photoHeightPx} L ${photoLeftPx} ${photoTopPx} L ${photoLeftPx + photoWidthPx} ${photoTopPx}`}
          fill="none"
          stroke={PINK_BOW_COLORS.innerShadow}
          strokeWidth={Math.max(0.8, Math.min(cardWidthPx, cardHeightPx) * 0.006)}
        />
      )}
    </svg>
  );
};

interface PinkWatercolorBowSvgProps {
  centerX: number;
  centerY: number;
  bowWidth: number;
  rotatedOnSheet?: boolean;
}

/**
 * Delicate hand-painted watercolor pink ribbon bow.
 */
export const PinkWatercolorBowSvg: React.FC<PinkWatercolorBowSvgProps> = ({
  centerX,
  centerY,
  bowWidth,
  rotatedOnSheet = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const bowHeight = bowWidth * (150 / 220);

  return (
    <svg
      viewBox="0 0 220 150"
      style={{
        left: `${centerX}px`,
        top: `${centerY}px`,
        width: `${bowWidth}px`,
        height: `${bowHeight}px`,
        transform: `translate(-50%, -47%)${rotatedOnSheet ? ' rotate(90deg)' : ''}`,
        overflow: 'visible',
      }}
      className="pointer-events-none absolute z-30"
      aria-hidden="true"
    >
      <defs>
        <filter id={`bow-shadow-${uid}`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#824854" floodOpacity="0.24" />
        </filter>
        <linearGradient id={`tail-l-${uid}`} x1="96" y1="56" x2="58" y2="142" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PINK_BOW_COLORS.bowDeep} />
          <stop offset="35%" stopColor={PINK_BOW_COLORS.bowMid} />
          <stop offset="75%" stopColor={PINK_BOW_COLORS.bowLight} />
          <stop offset="100%" stopColor={PINK_BOW_COLORS.bowDeep} />
        </linearGradient>
        <linearGradient id={`tail-r-${uid}`} x1="118" y1="56" x2="152" y2="138" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PINK_BOW_COLORS.bowShadow} />
          <stop offset="35%" stopColor={PINK_BOW_COLORS.bowDeep} />
          <stop offset="70%" stopColor={PINK_BOW_COLORS.bowMid} />
          <stop offset="100%" stopColor={PINK_BOW_COLORS.bowDeep} />
        </linearGradient>
        <radialGradient id={`loop-l-${uid}`} cx="54" cy="40" r="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PINK_BOW_COLORS.bowHighlight} />
          <stop offset="45%" stopColor={PINK_BOW_COLORS.bowLight} />
          <stop offset="78%" stopColor={PINK_BOW_COLORS.bowMid} />
          <stop offset="100%" stopColor={PINK_BOW_COLORS.bowDeep} />
        </radialGradient>
        <radialGradient id={`loop-r-${uid}`} cx="166" cy="38" r="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PINK_BOW_COLORS.bowHighlight} />
          <stop offset="42%" stopColor={PINK_BOW_COLORS.bowLight} />
          <stop offset="78%" stopColor={PINK_BOW_COLORS.bowMid} />
          <stop offset="100%" stopColor={PINK_BOW_COLORS.bowDeep} />
        </radialGradient>
        <radialGradient id={`knot-${uid}`} cx="107" cy="45" r="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PINK_BOW_COLORS.bowHighlight} />
          <stop offset="45%" stopColor={PINK_BOW_COLORS.bowLight} />
          <stop offset="80%" stopColor={PINK_BOW_COLORS.bowMid} />
          <stop offset="100%" stopColor={PINK_BOW_COLORS.bowShadow} />
        </radialGradient>
      </defs>

      <g filter={`url(#bow-shadow-${uid})`} stroke={PINK_BOW_COLORS.bowOutline} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <path d="M 98 56 C 86 76, 72 108, 60 134 Q 68 139, 77 145 C 87 118, 97 86, 109 60 Z" fill={`url(#tail-l-${uid})`} />
        <path d="M 112 58 C 124 80, 134 112, 142 141 Q 152 135, 160 128 C 152 102, 138 76, 122 54 Z" fill={`url(#tail-r-${uid})`} />
        <path d="M 100 44 C 82 20, 40 12, 20 26 C 6 36, 10 62, 28 72 C 48 82, 82 74, 100 56 Z" fill={`url(#loop-l-${uid})`} />
        <path d="M 120 44 C 138 18, 180 12, 200 26 C 214 36, 210 62, 192 72 C 172 82, 138 74, 120 56 Z" fill={`url(#loop-r-${uid})`} />
      </g>

      <g>
        <path d="M 96 62 C 86 86, 77 110, 68 132 L 75 136 C 84 112, 92 88, 102 64 Z" fill={PINK_BOW_COLORS.bowHighlight} opacity="0.55" />
        <path d="M 96 48 C 78 36, 46 32, 26 42 C 20 48, 26 60, 42 62 C 60 64, 82 58, 96 52 Z" fill={PINK_BOW_COLORS.bowDeep} opacity="0.6" />
        <path d="M 124 48 C 142 36, 174 32, 194 42 C 200 48, 194 60, 178 62 C 160 64, 138 58, 124 52 Z" fill={PINK_BOW_COLORS.bowDeep} opacity="0.6" />
        <path d="M 28 28 C 46 20, 74 24, 90 40 C 72 31, 48 29, 28 34 Z" fill={PINK_BOW_COLORS.bowHighlight} opacity="0.72" />
        <path d="M 192 28 C 174 20, 146 24, 130 40 C 148 31, 172 29, 192 34 Z" fill={PINK_BOW_COLORS.bowHighlight} opacity="0.72" />
        <g fill="none" stroke={PINK_BOW_COLORS.bowOutline} strokeWidth="1.25" strokeOpacity="0.65" strokeLinecap="round">
          <path d="M 96 48 Q 64 40, 36 46" />
          <path d="M 98 54 Q 68 58, 44 60" />
          <path d="M 124 48 Q 156 40, 184 46" />
          <path d="M 122 54 Q 152 58, 176 60" />
        </g>
      </g>

      <path d="M 98 42 Q 110 36, 122 42 Q 127 50, 121 59 Q 110 64, 99 59 Q 93 50, 98 42 Z" fill={`url(#knot-${uid})`} stroke={PINK_BOW_COLORS.bowOutline} strokeWidth="1.8" />
    </svg>
  );
};

function starPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

interface GinghamCardDecorationsSvgProps {
  variant: GinghamFrameVariant;
  cardWidthPx: number;
  cardHeightPx: number;
  borderBottomPx: number;
  rotatedOnSheet?: boolean;
}

/**
 * Renders the exact SVG decorations for all 6 gingham Polaroid variants.
 */
export const GinghamCardDecorationsSvg: React.FC<GinghamCardDecorationsSvgProps> = ({
  variant,
  cardWidthPx,
  cardHeightPx,
  borderBottomPx,
  rotatedOnSheet = false,
}) => {
  const uid = useId().replace(/:/g, '');

  if (variant === 'pink-bow-gingham') {
    const bowWidth = rotatedOnSheet
      ? Math.max(12, Math.min(cardHeightPx * 0.34, borderBottomPx * 1.48))
      : Math.max(12, Math.min(cardWidthPx * 0.34, borderBottomPx * 1.56));
    const cx = rotatedOnSheet ? borderBottomPx * 0.56 : cardWidthPx / 2;
    const cy = rotatedOnSheet ? cardHeightPx / 2 : cardHeightPx - borderBottomPx * 0.44;
    return (
      <PinkWatercolorBowSvg
        centerX={cx}
        centerY={cy}
        bowWidth={bowWidth}
        rotatedOnSheet={rotatedOnSheet}
      />
    );
  }

  if (variant === 'pink-tulip-butterfly') {
    return (
      <svg
        viewBox="0 0 423 513"
        style={{ overflow: 'visible' }}
        className="pointer-events-none absolute inset-0 w-full h-full z-30"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`sage-bf-${uid}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor={PINK_BOW_COLORS.sageHighlight} />
            <stop offset="55%" stopColor={PINK_BOW_COLORS.sageLight} />
            <stop offset="100%" stopColor={PINK_BOW_COLORS.sageDark} />
          </radialGradient>
          <radialGradient id={`pink-bf-${uid}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor={PINK_BOW_COLORS.bowHighlight} />
            <stop offset="55%" stopColor={PINK_BOW_COLORS.bowLight} />
            <stop offset="100%" stopColor="#B87282" />
          </radialGradient>
          <linearGradient id={`tulip-head-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PINK_BOW_COLORS.tulipPink} />
            <stop offset="55%" stopColor={PINK_BOW_COLORS.tulipHighlight} />
            <stop offset="100%" stopColor={PINK_BOW_COLORS.tulipPeach} />
          </linearGradient>
          <filter id={`dec-shadow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#5A4248" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* Top-right sage green butterfly */}
        <g transform="translate(381, 41) rotate(-33) scale(1.05)" filter={`url(#dec-shadow-${uid})`}>
          <path d="M -2 -2 C -18 -32, -48 -36, -50 -14 C -52 4, -28 12, -3 6 Z" fill={`url(#sage-bf-${uid})`} stroke={PINK_BOW_COLORS.sageDark} strokeWidth="1.4" />
          <path d="M 2 -2 C 18 -32, 48 -36, 50 -14 C 52 4, 28 12, 3 6 Z" fill={`url(#sage-bf-${uid})`} stroke={PINK_BOW_COLORS.sageDark} strokeWidth="1.4" />
          <path d="M -3 5 C -24 10, -34 28, -22 36 C -10 42, -2 24, -1 10 Z" fill={PINK_BOW_COLORS.sageMid} stroke={PINK_BOW_COLORS.sageDark} strokeWidth="1.4" />
          <path d="M 3 5 C 24 10, 34 28, 22 36 C 10 42, 2 24, 1 10 Z" fill={PINK_BOW_COLORS.sageMid} stroke={PINK_BOW_COLORS.sageDark} strokeWidth="1.4" />
          <g fill="none" stroke={PINK_BOW_COLORS.sageDark} strokeWidth="1" strokeOpacity="0.45">
            <path d="M -3 -1 Q -24 -16 -42 -12" />
            <path d="M 3 -1 Q 24 -16 42 -12" />
          </g>
          <ellipse cx="0" cy="4" rx="2.8" ry="13" fill={PINK_BOW_COLORS.sageDark} />
          <path d="M -1 -9 Q -8 -22 -13 -25 M 1 -9 Q 8 -22 13 -25" fill="none" stroke={PINK_BOW_COLORS.sageDark} strokeWidth="1.1" />
        </g>

        {/* Bottom-left large pink butterfly */}
        <g transform="translate(59, 466) rotate(-15) scale(0.76)" filter={`url(#dec-shadow-${uid})`}>
          <path d="M -2 -2 C -18 -32, -48 -36, -50 -14 C -52 4, -28 12, -3 6 Z" fill={`url(#pink-bf-${uid})`} stroke="#B87282" strokeWidth="1.4" />
          <path d="M 2 -2 C 18 -32, 48 -36, 50 -14 C 52 4, 28 12, 3 6 Z" fill={`url(#pink-bf-${uid})`} stroke="#B87282" strokeWidth="1.4" />
          <path d="M -3 5 C -24 10, -34 28, -22 36 C -10 42, -2 24, -1 10 Z" fill={PINK_BOW_COLORS.bowMid} stroke="#B87282" strokeWidth="1.4" />
          <path d="M 3 5 C 24 10, 34 28, 22 36 C 10 42, 2 24, 1 10 Z" fill={PINK_BOW_COLORS.bowMid} stroke="#B87282" strokeWidth="1.4" />
          <ellipse cx="0" cy="4" rx="2.8" ry="13" fill="#B87282" />
          <path d="M -1 -9 Q -8 -22 -13 -25 M 1 -9 Q 8 -22 13 -25" fill="none" stroke="#B87282" strokeWidth="1.1" />
        </g>

        {/* Bottom-left small pink butterfly */}
        <g transform="translate(108, 417) rotate(-13) scale(0.5)" filter={`url(#dec-shadow-${uid})`}>
          <path d="M -2 -2 C -18 -32, -48 -36, -50 -14 C -52 4, -28 12, -3 6 Z" fill={`url(#pink-bf-${uid})`} stroke="#B87282" strokeWidth="1.6" />
          <path d="M 2 -2 C 18 -32, 48 -36, 50 -14 C 52 4, 28 12, 3 6 Z" fill={`url(#pink-bf-${uid})`} stroke="#B87282" strokeWidth="1.6" />
          <path d="M -3 5 C -24 10, -34 28, -22 36 C -10 42, -2 24, -1 10 Z" fill={PINK_BOW_COLORS.bowMid} stroke="#B87282" strokeWidth="1.6" />
          <path d="M 3 5 C 24 10, 34 28, 22 36 C 10 42, 2 24, 1 10 Z" fill={PINK_BOW_COLORS.bowMid} stroke="#B87282" strokeWidth="1.6" />
          <ellipse cx="0" cy="4" rx="2.8" ry="13" fill="#B87282" />
        </g>

        {/* Bottom-right tulip bouquet */}
        <g transform="translate(271, 378) scale(0.84)" filter={`url(#dec-shadow-${uid})`}>
          <g fill="none" stroke={PINK_BOW_COLORS.sageMid} strokeWidth="5.5" strokeLinecap="round">
            <path d="M 48 56 Q 60 92 74 132" />
            <path d="M 70 38 Q 70 86 68 134" />
            <path d="M 94 58 Q 82 92 64 132" />
          </g>
          <path d="M 64 128 C 36 114, 24 86, 26 64 C 44 78, 58 98, 66 124 Z" fill={PINK_BOW_COLORS.sageMid} />
          <path d="M 74 128 C 100 112, 116 86, 116 64 C 96 80, 82 98, 74 124 Z" fill={PINK_BOW_COLORS.sageLight} />
          <path d="M 68 124 C 56 98, 56 72, 68 52 C 76 72, 76 98, 72 124 Z" fill={PINK_BOW_COLORS.sageDark} opacity="0.42" />
          {/* Center tulip */}
          <g transform="translate(70, 28)">
            <ellipse cx="-7" cy="2" rx="12" ry="21" transform="rotate(-10 -7 2)" fill={`url(#tulip-head-${uid})`} />
            <ellipse cx="7" cy="2" rx="12" ry="21" transform="rotate(10 7 2)" fill={`url(#tulip-head-${uid})`} />
            <ellipse cx="0" cy="4" rx="13" ry="22" fill={PINK_BOW_COLORS.tulipPink} />
            <ellipse cx="-4" cy="-4" rx="5" ry="11" transform="rotate(-8 -4 -4)" fill={PINK_BOW_COLORS.tulipHighlight} opacity="0.65" />
          </g>
          {/* Left tulip */}
          <g transform="translate(42, 48) rotate(-24)">
            <ellipse cx="-7" cy="2" rx="12" ry="21" transform="rotate(-10 -7 2)" fill={`url(#tulip-head-${uid})`} />
            <ellipse cx="7" cy="2" rx="12" ry="21" transform="rotate(10 7 2)" fill={`url(#tulip-head-${uid})`} />
            <ellipse cx="0" cy="4" rx="13" ry="22" fill={PINK_BOW_COLORS.tulipPink} />
            <ellipse cx="-4" cy="-4" rx="5" ry="11" fill={PINK_BOW_COLORS.tulipHighlight} opacity="0.6" />
          </g>
          {/* Right tulip */}
          <g transform="translate(96, 48) rotate(22)">
            <ellipse cx="-7" cy="2" rx="12" ry="21" transform="rotate(-10 -7 2)" fill={`url(#tulip-head-${uid})`} />
            <ellipse cx="7" cy="2" rx="12" ry="21" transform="rotate(10 7 2)" fill={`url(#tulip-head-${uid})`} />
            <ellipse cx="0" cy="4" rx="13" ry="22" fill={PINK_BOW_COLORS.tulipPink} />
            <ellipse cx="-4" cy="-4" rx="5" ry="11" fill={PINK_BOW_COLORS.tulipHighlight} opacity="0.6" />
          </g>
          {/* Tiny pink ribbon bow */}
          <g transform="translate(70, 112)">
            <ellipse cx="-10" cy="-2" rx="9" ry="6" transform="rotate(-14 -10 -2)" fill={PINK_BOW_COLORS.tulipRibbon} />
            <ellipse cx="10" cy="-2" rx="9" ry="6" transform="rotate(14 10 -2)" fill={PINK_BOW_COLORS.tulipRibbon} />
            <path d="M -2 1 L -10 16 L -4 14 L 0 3 Z M 2 1 L 10 16 L 4 14 L 0 3 Z" fill={PINK_BOW_COLORS.tulipRibbon} />
            <circle cx="0" cy="0" r="3.8" fill="#FFD4DE" />
          </g>
        </g>
      </svg>
    );
  }

  if (variant === 'pink-buttons-stars') {
    return (
      <svg
        viewBox="0 0 423 513"
        style={{ overflow: 'visible' }}
        className="pointer-events-none absolute inset-0 w-full h-full z-30"
        aria-hidden="true"
      >
        {/* Soft blue button peeking behind */}
        <circle cx="54" cy="451" r="22" fill={PINK_BOW_COLORS.buttonBlue} stroke="#759BBF" strokeWidth="2" />

        {/* Slate blue matte 4-hole button */}
        <g transform="translate(104, 473)">
          <circle cx="0" cy="0" r="32" fill={PINK_BOW_COLORS.buttonSlate} stroke="#5B7C9C" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="24" fill="none" stroke="#A8C2D8" strokeWidth="1.6" />
          <circle cx="-6" cy="-6" r="2.5" fill="#E8F0F8" />
          <circle cx="6" cy="-6" r="2.5" fill="#E8F0F8" />
          <circle cx="-6" cy="6" r="2.5" fill="#E8F0F8" />
          <circle cx="6" cy="6" r="2.5" fill="#E8F0F8" />
        </g>

        {/* Pink gingham 4-hole button with cream cross stitch */}
        <g transform="translate(58, 477)">
          <circle cx="0" cy="0" r="30" fill={PINK_BOW_COLORS.buttonPink} stroke={PINK_BOW_COLORS.buttonPinkDark} strokeWidth="2.5" />
          <g fill="#FCE8EC">
            {[-12, -4, 4, 12].map((gx) =>
              [-12, -4, 4, 12].map((gy) =>
                gx * gx + gy * gy < 20 * 20 ? (
                  <rect key={`${gx}-${gy}`} x={gx - 1.5} y={gy - 1.5} width="3" height="3" />
                ) : null
              )
            )}
          </g>
          <path d="M -6 -6 L 6 6 M 6 -6 L -6 6" stroke="#FFF9F4" strokeWidth="3.2" strokeLinecap="round" />
        </g>

        {/* Pink star 4-hole button */}
        <g transform="translate(132, 473) rotate(-10)">
          <polygon
            points={starPoints(0, 0, 34, 17)}
            fill={PINK_BOW_COLORS.buttonPink}
            stroke={PINK_BOW_COLORS.buttonPinkDark}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="-6" cy="-6" r="2.8" fill="#FFFFFF" />
          <circle cx="6" cy="-6" r="2.8" fill="#FFFFFF" />
          <circle cx="-6" cy="6" r="2.8" fill="#FFFFFF" />
          <circle cx="6" cy="6" r="2.8" fill="#FFFFFF" />
        </g>

        {/* Denim blue mini stars at bottom-right */}
        <g transform="translate(342, 436) rotate(13)">
          <polygon points={starPoints(0, 0, 32, 15)} fill="#FFFFFF" strokeLinejoin="round" />
          <polygon points={starPoints(0, 0, 28.5, 13)} fill={PINK_BOW_COLORS.denimDark} stroke="#1F3650" strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points={starPoints(0, 0, 23.5, 10.5)} fill="none" stroke={PINK_BOW_COLORS.denimStitch} strokeWidth="1.2" strokeDasharray="3.5 2.5" strokeLinejoin="round" />
        </g>
        <g transform="translate(376, 474) rotate(-14)">
          <polygon points={starPoints(0, 0, 23, 11)} fill="#FFFFFF" strokeLinejoin="round" />
          <polygon points={starPoints(0, 0, 20, 9.2)} fill={PINK_BOW_COLORS.denimLight} stroke="#46678A" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points={starPoints(0, 0, 16, 7.2)} fill="none" stroke={PINK_BOW_COLORS.denimStitch} strokeWidth="1.1" strokeDasharray="3 2" strokeLinejoin="round" />
        </g>
      </svg>
    );
  }

  if (variant === 'blue-denim-stars') {
    return (
      <svg
        viewBox="0 0 423 513"
        style={{ overflow: 'visible' }}
        className="pointer-events-none absolute inset-0 w-full h-full z-30"
        aria-hidden="true"
      >
        {/* Top-left denim stitched star */}
        <g transform="translate(51, 51) rotate(-13)">
          <polygon points={starPoints(0, 0, 48, 21.5)} fill={PINK_BOW_COLORS.denimMid} stroke={PINK_BOW_COLORS.denimDark} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points={starPoints(0, 0, 39, 17)} fill="none" stroke={PINK_BOW_COLORS.denimStitch} strokeWidth="2" strokeDasharray="5 3.5" strokeLinejoin="round" />
        </g>
        {/* Bottom-right denim stitched star */}
        <g transform="translate(368, 410) rotate(16)">
          <polygon points={starPoints(0, 0, 46, 20.5)} fill={PINK_BOW_COLORS.denimMid} stroke={PINK_BOW_COLORS.denimDark} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points={starPoints(0, 0, 37, 16.5)} fill="none" stroke={PINK_BOW_COLORS.denimStitch} strokeWidth="2" strokeDasharray="5 3.5" strokeLinejoin="round" />
        </g>
        {/* Bottom center scalloped postage label */}
        <g transform="translate(211.5, 462)">
          <rect x="-72" y="-26" width="144" height="52" fill="#FFFFFF" stroke="#C9D9EC" strokeWidth="2" strokeDasharray="5 4" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fontFamily="'Playfair Display', Georgia, serif"
            fontStyle="italic"
            fontSize="16"
            fill={PINK_BOW_COLORS.blueLabelText}
          >
            Blue color system
          </text>
        </g>
      </svg>
    );
  }

  return null;
};

/**
 * Tiny swatch preview shown in Step 3's Frame Theme selector.
 */
export const PinkBowThemeSwatch: React.FC<{
  variant?: GinghamFrameVariant | 'gingham-mix';
}> = ({ variant = 'pink-bow-gingham' }) => {
  const uid = useId().replace(/:/g, '');
  const isMix = variant === 'gingham-mix';
  const isBlue = !isMix && isBlueGinghamVariant(variant);

  return (
    <svg viewBox="0 0 40 28" className="w-7 h-5 rounded-sm shrink-0 border border-zinc-600/50" aria-hidden="true">
      <defs>
        <pattern id={`sw-p-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={PINK_BOW_COLORS.frameBase} />
          <rect width="4" height="8" fill={PINK_BOW_COLORS.frameStripe} />
          <rect width="8" height="4" fill={PINK_BOW_COLORS.frameStripe} />
          <rect width="4" height="4" fill={PINK_BOW_COLORS.frameCheck} />
          <path d="M 0 0 L 8 0 M 0 4 L 8 4 M 0 0 L 0 8 M 4 0 L 4 8" stroke={PINK_BOW_COLORS.frameGridLine} strokeWidth="0.4" strokeOpacity="0.65" />
        </pattern>
        <pattern id={`sw-b-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={PINK_BOW_COLORS.blueBase} />
          <rect width="4" height="8" fill={PINK_BOW_COLORS.blueStripe} />
          <rect width="8" height="4" fill={PINK_BOW_COLORS.blueStripe} />
          <rect width="4" height="4" fill={PINK_BOW_COLORS.blueCheck} />
        </pattern>
      </defs>

      {isMix ? (
        <>
          <rect width="20" height="28" fill={`url(#sw-p-${uid})`} />
          <rect x="20" width="20" height="28" fill={`url(#sw-b-${uid})`} />
        </>
      ) : (
        <rect width="40" height="28" fill={isBlue ? `url(#sw-b-${uid})` : `url(#sw-p-${uid})`} />
      )}

      <rect x="8" y="3" width="24" height="16" fill="#FFFFFF" stroke={isBlue ? '#98AFC9' : PINK_BOW_COLORS.innerShadow} strokeWidth="0.5" />

      {variant === 'pink-bow-gingham' && (
        <g transform="translate(20, 22.5) scale(0.08)">
          <ellipse cx="-48" cy="-4" rx="44" ry="26" transform="rotate(-10 -48 -4)" fill={PINK_BOW_COLORS.bowLight} stroke={PINK_BOW_COLORS.bowOutline} strokeWidth="6" />
          <ellipse cx="48" cy="-4" rx="44" ry="26" transform="rotate(10 48 -4)" fill={PINK_BOW_COLORS.bowLight} stroke={PINK_BOW_COLORS.bowOutline} strokeWidth="6" />
          <circle cx="0" cy="-2" r="14" fill={PINK_BOW_COLORS.bowDeep} stroke={PINK_BOW_COLORS.bowOutline} strokeWidth="6" />
        </g>
      )}
      {variant === 'pink-tulip-butterfly' && (
        <>
          <circle cx="33" cy="5" r="3" fill={PINK_BOW_COLORS.sageMid} />
          <circle cx="10" cy="23" r="2.2" fill={PINK_BOW_COLORS.bowMid} />
          <circle cx="29" cy="22" r="3" fill={PINK_BOW_COLORS.tulipPink} />
          <circle cx="32" cy="23" r="2.5" fill={PINK_BOW_COLORS.tulipPeach} />
        </>
      )}
      {variant === 'pink-buttons-stars' && (
        <>
          <circle cx="10" cy="23" r="3" fill={PINK_BOW_COLORS.buttonPink} stroke={PINK_BOW_COLORS.buttonPinkDark} strokeWidth="0.6" />
          <circle cx="15" cy="23" r="2.6" fill={PINK_BOW_COLORS.buttonSlate} />
          <polygon points={starPoints(32, 23, 3.2, 1.5)} fill={PINK_BOW_COLORS.denimDark} />
        </>
      )}
      {variant === 'blue-denim-stars' && (
        <>
          <polygon points={starPoints(8, 5, 4.2, 1.9)} fill={PINK_BOW_COLORS.denimMid} />
          <polygon points={starPoints(32, 19, 4, 1.8)} fill={PINK_BOW_COLORS.denimMid} />
          <rect x="14" y="21" width="12" height="4.5" fill="#FFFFFF" stroke="#C0D2E6" strokeWidth="0.4" />
        </>
      )}
      {isMix && (
        <>
          <circle cx="13" cy="23" r="2.8" fill={PINK_BOW_COLORS.bowDeep} />
          <polygon points={starPoints(27, 22, 3.6, 1.7)} fill={PINK_BOW_COLORS.denimMid} />
        </>
      )}
    </svg>
  );
};
