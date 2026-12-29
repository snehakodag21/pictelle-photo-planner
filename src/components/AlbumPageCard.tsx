import React, { useId } from 'react';
import { Search } from 'lucide-react';
import type { AlbumPageConfig, PrintSlot } from '../types/studio';
import { getFontFamily } from '../utils/imageProcessing';
import {
  type AlbumPhotoFrameSpec,
  getAlbumPhotoFrames,
  resolveAlbumFrameInnerRect,
} from '../utils/photoAlbum';

interface AlbumPageCardProps {
  page: AlbumPageConfig;
  cardWidthPx: number;
  cardHeightPx: number;
  baseSlotIndex: number;
  allSlots: PrintSlot[];
  renderPhotoWindow: (params: {
    frame: AlbumPhotoFrameSpec;
    slotIndex: number;
    slot: PrintSlot | undefined;
    leftPx: number;
    topPx: number;
    widthPx: number;
    heightPx: number;
    photoWidthMm: number;
    photoHeightMm: number;
  }) => React.ReactNode;
  pxPerMm: number;
  onSelectPage?: () => void;
}

function buildScallopedStampPoints(w: number, h: number): string {
  const teethX = 11;
  const teethY = 14;
  const stepX = w / teethX;
  const stepY = h / teethY;
  const rX = stepX * 0.28;
  const rY = stepY * 0.28;
  const cmds: string[] = [`M 0 0`];

  for (let i = 0; i < teethX; i++) {
    const cx = (i + 0.5) * stepX;
    cmds.push(`L ${(cx - rX).toFixed(2)} 0`);
    cmds.push(`A ${rX.toFixed(2)} ${rX.toFixed(2)} 0 0 0 ${(cx + rX).toFixed(2)} 0`);
    cmds.push(`L ${((i + 1) * stepX).toFixed(2)} 0`);
  }
  for (let i = 0; i < teethY; i++) {
    const cy = (i + 0.5) * stepY;
    cmds.push(`L ${w.toFixed(2)} ${(cy - rY).toFixed(2)}`);
    cmds.push(`A ${rY.toFixed(2)} ${rY.toFixed(2)} 0 0 0 ${w.toFixed(2)} ${(cy + rY).toFixed(2)}`);
    cmds.push(`L ${w.toFixed(2)} ${((i + 1) * stepY).toFixed(2)}`);
  }
  for (let i = teethX - 1; i >= 0; i--) {
    const cx = (i + 0.5) * stepX;
    cmds.push(`L ${(cx + rX).toFixed(2)} ${h.toFixed(2)}`);
    cmds.push(`A ${rX.toFixed(2)} ${rX.toFixed(2)} 0 0 0 ${(cx - rX).toFixed(2)} ${h.toFixed(2)}`);
    cmds.push(`L ${(i * stepX).toFixed(2)} ${h.toFixed(2)}`);
  }
  for (let i = teethY - 1; i >= 0; i--) {
    const cy = (i + 0.5) * stepY;
    cmds.push(`L 0 ${(cy + rY).toFixed(2)}`);
    cmds.push(`A ${rY.toFixed(2)} ${rY.toFixed(2)} 0 0 0 0 ${(cy - rY).toFixed(2)}`);
    cmds.push(`L 0 ${(i * stepY).toFixed(2)}`);
  }
  cmds.push('Z');
  return cmds.join(' ');
}

function buildTornBannerPath(w: number, h: number): { bandPath: string; textArcPath: string } {
  const startX = w * 0.06;
  const endX = w * 0.94;
  const bandHalfH = h * 0.042;
  const steps = 64;
  const archY = (t: number) =>
    h * 0.445 + Math.sin(t * Math.PI * 2 - Math.PI * 0.1) * (h * 0.028);

  const topPts: string[] = [];
  const botPts: string[] = [];
  const midPts: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = startX + (endX - startX) * t;
    const jTop = ((i * 37) % 5 - 2) * h * 0.0022;
    const jBot = ((i * 53) % 5 - 2) * h * 0.0022;
    const base = archY(t);
    topPts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${(base - bandHalfH + jTop).toFixed(1)}`);
    botPts.unshift(`L ${px.toFixed(1)} ${(base + bandHalfH + jBot).toFixed(1)}`);
    midPts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${(base + h * 0.003).toFixed(1)}`);
  }

  return {
    bandPath: `${topPts.join(' ')} ${botPts.join(' ')} Z`,
    textArcPath: midPts.join(' '),
  };
}

export const AlbumPageCard: React.FC<AlbumPageCardProps> = ({
  page,
  cardWidthPx: w,
  cardHeightPx: h,
  baseSlotIndex,
  allSlots,
  renderPhotoWindow,
  pxPerMm,
  onSelectPage,
}) => {
  const uid = useId().replace(/:/g, '');
  const frames = getAlbumPhotoFrames(page.styleId).slice().sort((a, b) => a.zIndex - b.zIndex);
  const t = page.texts;
  const fontCss = getFontFamily(page.fontId);

  const textureOverlayStyle: React.CSSProperties | undefined =
    page.paperTexture === 'speckled'
      ? {
          backgroundImage:
            'radial-gradient(rgba(92,78,60,0.08) 1px, transparent 0), radial-gradient(rgba(130,114,92,0.06) 1px, transparent 0)',
          backgroundSize: `${Math.max(10, w * 0.035)}px ${Math.max(10, w * 0.035)}px`,
          backgroundPosition: '0 0, 5px 5px',
        }
      : page.paperTexture === 'warm-grain'
        ? {
            backgroundImage:
              'radial-gradient(rgba(110,95,75,0.065) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.18) 1px, transparent 0)',
            backgroundSize: `${Math.max(8, w * 0.025)}px ${Math.max(8, w * 0.025)}px`,
            backgroundPosition: '0 0, 4px 4px',
          }
        : undefined;

  return (
    <div
      onClick={onSelectPage}
      style={{
        width: `${w}px`,
        height: `${h}px`,
        backgroundColor: page.paperBgHex,
        ...textureOverlayStyle,
      }}
      className="relative w-full h-full overflow-hidden select-none"
    >
      {/* Pre-photo layer for Journal Split white panel & Story Badges sunbursts */}
      {page.styleId === 'journal-split' && (
        <div
          style={{
            left: `${w * 0.022}px`,
            top: `${h * 0.02}px`,
            width: `${w * 0.575}px`,
            height: `${h * 0.96}px`,
          }}
          className="pointer-events-none absolute bg-white"
        />
      )}

      {page.styleId === 'story-badges' && page.showDecorations && (
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          className="pointer-events-none absolute inset-0"
        >
          {[
            { cx: w * 0.02, cy: h * 0.55, r: w * 0.14 },
            { cx: w * 0.94, cy: h * 0.78, r: w * 0.13 },
          ].map((sb, sIdx) => (
            <g key={sIdx} stroke="#C5A869" strokeOpacity={0.5} strokeWidth={Math.max(0.8, w * 0.0018)} strokeDasharray={`${sb.r * 0.14} ${sb.r * 0.08}`}>
              {Array.from({ length: 18 }, (_, i) => {
                const a = (i * Math.PI * 2) / 18;
                return (
                  <line
                    key={i}
                    x1={sb.cx + Math.cos(a) * sb.r * 0.25}
                    y1={sb.cy + Math.sin(a) * sb.r * 0.25}
                    x2={sb.cx + Math.cos(a) * sb.r}
                    y2={sb.cy + Math.sin(a) * sb.r}
                  />
                );
              })}
            </g>
          ))}
        </svg>
      )}

      {/* Interactive Photo Frames */}
      {frames.map((frame) => {
        const rect = resolveAlbumFrameInnerRect(frame, 0, 0, w, h);
        const slotIndex = baseSlotIndex + frame.subIndex;
        const slot = allSlots[slotIndex];
        const photoLeftRel = rect.photoX - rect.outerX;
        const photoTopRel = rect.photoY - rect.outerY;

        return (
          <div
            key={frame.subIndex}
            style={{
              left: `${rect.outerX}px`,
              top: `${rect.outerY}px`,
              width: `${rect.outerW}px`,
              height: `${rect.outerH}px`,
              zIndex: frame.zIndex,
              transform: frame.rotationDeg ? `rotate(${frame.rotationDeg}deg)` : undefined,
              boxShadow:
                frame.shadow && frame.borderStyle !== 'postage-stamp'
                  ? '0 6px 18px rgba(24, 24, 27, 0.22)'
                  : undefined,
              borderRadius:
                frame.borderStyle === 'squircle' ? `${rect.outerW * 0.14}px` : undefined,
              backgroundColor:
                frame.borderStyle === 'thin-white' || frame.borderStyle === 'polaroid'
                  ? '#FFFFFF'
                  : undefined,
            }}
            className="absolute"
          >
            {/* Scalloped Postage Stamp Frame SVG */}
            {frame.borderStyle === 'postage-stamp' && (
              <svg
                width={rect.outerW}
                height={rect.outerH}
                viewBox={`0 0 ${rect.outerW} ${rect.outerH}`}
                className="pointer-events-none absolute inset-0 drop-shadow-md"
              >
                <path
                  d={buildScallopedStampPoints(rect.outerW, rect.outerH)}
                  fill={page.accentHex || '#F4EFE2'}
                />
              </svg>
            )}

            {/* Inner Photo Window */}
            <div
              style={{
                left: `${photoLeftRel}px`,
                top: `${photoTopRel}px`,
                width: `${rect.photoW}px`,
                height: `${rect.photoH}px`,
                borderRadius:
                  frame.borderStyle === 'squircle' ? `${rect.photoW * 0.14}px` : undefined,
              }}
              className="absolute overflow-hidden"
            >
              {renderPhotoWindow({
                frame,
                slotIndex,
                slot,
                leftPx: 0,
                topPx: 0,
                widthPx: rect.photoW,
                heightPx: rect.photoH,
                photoWidthMm: rect.photoW / pxPerMm,
                photoHeightMm: rect.photoH / pxPerMm,
              })}

              {frame.backdropFade && frame.backdropFade > 0 && (
                <div
                  style={{ backgroundColor: `rgba(255,255,255,${frame.backdropFade})` }}
                  className="pointer-events-none absolute inset-0 z-10"
                />
              )}
            </div>
          </div>
        );
      })}

      {/* Foreground Typography & Decorations (pointer-events-none so photos remain clickable) */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {page.styleId === 'editorial-summer' && (
          <>
            <div
              style={{
                top: `${h * 0.025}px`,
                left: `${w * 0.04}px`,
                right: `${w * 0.04}px`,
                color: page.inkHex,
                fontFamily: "'Courier Prime', monospace",
                fontSize: `${Math.max(7, w * 0.019)}px`,
                letterSpacing: '0.12em',
              }}
              className="absolute flex items-center justify-between uppercase"
            >
              <span className="truncate">{t.headerLeft}</span>
              <span className="truncate text-right">{t.headerRight}</span>
            </div>

            <div
              style={{
                bottom: `${h * 0.022}px`,
                left: `${w * 0.04}px`,
                right: `${w * 0.04}px`,
                color: page.inkHex,
                fontFamily: "'Courier Prime', monospace",
                fontSize: `${Math.max(7, w * 0.019)}px`,
                letterSpacing: '0.12em',
              }}
              className="absolute flex items-center justify-between uppercase"
            >
              <span className="truncate">{t.footerLeft}</span>
              <span className="truncate text-right">{t.footerRight}</span>
            </div>

            {t.note1?.trim() && (
              <div
                style={{
                  left: `${w * 0.58}px`,
                  top: `${h * 0.22}px`,
                  width: `${w * 0.32}px`,
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(9, w * 0.032)}px`,
                  lineHeight: 1.15,
                }}
                className="absolute text-center whitespace-pre-line"
              >
                {t.note1}
              </div>
            )}

            {t.note2?.trim() && (
              <div
                style={{
                  left: `${w * 0.46}px`,
                  top: `${h * 0.725}px`,
                  width: `${w * 0.38}px`,
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(9, w * 0.032)}px`,
                  lineHeight: 1.15,
                }}
                className="absolute text-center whitespace-pre-line"
              >
                {t.note2}
              </div>
            )}

            {page.showDecorations && (
              <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
                <path
                  d={`M ${w * 0.66} ${h * 0.315} Q ${w * 0.63} ${h * 0.33} ${w * 0.615} ${h * 0.362}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${w * 0.612} ${h * 0.345} L ${w * 0.615} ${h * 0.362} L ${w * 0.633} ${h * 0.356}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${w * 0.468} ${h * 0.67} Q ${w * 0.465} ${h * 0.715} ${w * 0.492} ${h * 0.735}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${w * 0.476} ${h * 0.728} L ${w * 0.492} ${h * 0.735} L ${w * 0.486} ${h * 0.718}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
              </svg>
            )}
          </>
        )}

        {page.styleId === 'postage-stamp' && t.title?.trim() && (
          <div
            style={{
              left: `${w * 0.22}px`,
              top: `${h * 0.24}px`,
              width: `${w * 0.44}px`,
              transform: 'rotate(-8deg)',
              color: page.inkHex,
              fontFamily: fontCss,
              fontSize: `${Math.max(14, w * 0.072)}px`,
              lineHeight: 1.05,
              textShadow: '0 2px 10px rgba(0,0,0,0.25)',
            }}
            className="absolute text-center whitespace-pre-line"
          >
            {t.title}
          </div>
        )}

        {page.styleId === 'travel-strip' && t.title?.trim() && (
          <div
            style={{
              left: `${w * 0.48}px`,
              top: `${h * 0.43}px`,
              width: `${w * 0.48}px`,
              color: page.inkHex,
              fontFamily: fontCss,
              fontSize: `${Math.max(16, w * 0.095)}px`,
              lineHeight: 1.05,
              textShadow: '0 2px 12px rgba(0,0,0,0.34)',
            }}
            className="absolute text-center whitespace-pre-line"
          >
            {t.title}
          </div>
        )}

        {page.styleId === 'pinboard-search' && (
          <>
            {t.searchText?.trim() && (
              <div
                style={{
                  left: '50%',
                  top: `${h * 0.478}px`,
                  width: `${w * 0.48}px`,
                  height: `${h * 0.044}px`,
                  transform: 'translateX(-50%)',
                  color: page.inkHex,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: `${Math.max(7, h * 0.0175)}px`,
                }}
                className="absolute rounded-full bg-white shadow-md flex items-center justify-between px-3 gap-2"
              >
                <span className="truncate font-medium">{t.searchText}</span>
                <Search className="shrink-0" style={{ width: `${h * 0.02}px`, height: `${h * 0.02}px` }} />
              </div>
            )}

            {t.note1?.trim() && (
              <div
                style={{
                  left: `${w * 0.12}px`,
                  top: `${h * 0.155}px`,
                  width: `${w * 0.24}px`,
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(9, w * 0.036)}px`,
                }}
                className="absolute text-center"
              >
                {t.note1}
              </div>
            )}
            {t.note2?.trim() && (
              <div
                style={{
                  left: `${w * 0.56}px`,
                  top: `${h * 0.10}px`,
                  width: `${w * 0.36}px`,
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(9, w * 0.036)}px`,
                }}
                className="absolute text-center"
              >
                {t.note2}
              </div>
            )}
            {t.note3?.trim() && (
              <div
                style={{
                  left: `${w * 0.12}px`,
                  top: `${h * 0.84}px`,
                  width: `${w * 0.24}px`,
                  transform: 'rotate(-8deg)',
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(9, w * 0.036)}px`,
                  lineHeight: 1.05,
                }}
                className="absolute text-center whitespace-pre-line"
              >
                {t.note3}
              </div>
            )}
            {t.note4?.trim() && (
              <div
                style={{
                  left: `${w * 0.59}px`,
                  top: `${h * 0.885}px`,
                  width: `${w * 0.28}px`,
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(9, w * 0.036)}px`,
                }}
                className="absolute text-center"
              >
                {t.note4}
              </div>
            )}

            {page.showDecorations && (
              <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
                <path
                  d={`M ${w * 0.33} ${h * 0.17} C ${w * 0.38} ${h * 0.16}, ${w * 0.36} ${h * 0.205}, ${w * 0.345} ${h * 0.195} C ${w * 0.335} ${h * 0.185}, ${w * 0.385} ${h * 0.185}, ${w * 0.39} ${h * 0.23}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${w * 0.376} ${h * 0.222} L ${w * 0.39} ${h * 0.23} L ${w * 0.398} ${h * 0.215}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
              </svg>
            )}
          </>
        )}

        {page.styleId === 'birthday-portrait' && (
          <>
            {t.eyebrow?.trim() && (
              <div
                style={{
                  top: `${h * 0.11}px`,
                  color: page.inkHex,
                  fontFamily: "'Montserrat', 'Inter', sans-serif",
                  fontSize: `${Math.max(8, w * 0.032)}px`,
                  letterSpacing: '0.18em',
                }}
                className="absolute inset-x-0 text-center uppercase"
              >
                {page.showDecorations ? `♥  ${t.eyebrow}  ♥` : t.eyebrow}
              </div>
            )}
            {t.title?.trim() && (
              <div
                style={{
                  top: `${h * 0.135}px`,
                  color: page.inkHex,
                  fontFamily: `'Sacramento', ${fontCss}`,
                  fontSize: `${Math.max(22, w * 0.135)}px`,
                  lineHeight: 1.05,
                }}
                className="absolute inset-x-0 text-center"
              >
                {t.title}
              </div>
            )}
            {page.showDecorations && (
              <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
                {[1, 0.72].map((sc, idx) => {
                  const hx = w * 0.658;
                  const hy = h * 0.172;
                  const r = w * 0.028 * sc;
                  return (
                    <path
                      key={idx}
                      d={`M ${hx} ${hy + r * 0.9} C ${hx - r * 1.15} ${hy + r * 0.15}, ${hx - r * 1.05} ${hy - r * 0.85}, ${hx} ${hy - r * 0.35} C ${hx + r * 1.05} ${hy - r * 0.85}, ${hx + r * 1.15} ${hy + r * 0.15}, ${hx} ${hy + r * 0.9} Z`}
                      fill="none"
                      stroke={page.inkHex}
                      strokeWidth={Math.max(0.8, w * 0.0018)}
                    />
                  );
                })}
              </svg>
            )}
          </>
        )}

        {page.styleId === 'coastal-collage' && (
          <>
            {(() => {
              const f0 = frames.find((f) => f.subIndex === 0);
              if (!f0 || !t.polaroidLabel?.trim()) return null;
              const r0 = resolveAlbumFrameInnerRect(f0, 0, 0, w, h);
              return (
                <div
                  style={{
                    left: `${r0.outerX}px`,
                    top: `${r0.photoY + r0.photoH}px`,
                    width: `${r0.outerW}px`,
                    height: `${r0.outerY + r0.outerH - r0.photoY - r0.photoH}px`,
                    color: page.inkHex,
                    fontFamily: "'Courier Prime', monospace",
                    fontSize: `${Math.max(6, w * 0.018)}px`,
                    letterSpacing: '0.2em',
                  }}
                  className="absolute flex items-center justify-center font-semibold uppercase"
                >
                  {t.polaroidLabel}
                </div>
              );
            })()}

            {page.showDecorations && (
              <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
                <g stroke={page.accentHex} fill="none" strokeWidth={Math.max(0.9, w * 0.002)} strokeLinecap="round" strokeLinejoin="round">
                  {/* Starfish */}
                  <polygon
                    points={Array.from({ length: 10 }, (_, i) => {
                      const sr = w * 0.032;
                      const r = i % 2 === 0 ? sr : sr * 0.36;
                      const a = (i * Math.PI) / 5 - Math.PI / 2 + 0.15;
                      return `${(w * 0.175 + Math.cos(a) * r).toFixed(1)},${(h * 0.298 + Math.sin(a) * r).toFixed(1)}`;
                    }).join(' ')}
                  />
                  {/* Seashell */}
                  <g transform={`translate(${w * 0.208}, ${h * 0.364}) rotate(32)`}>
                    <path
                      d={`M 0 ${w * 0.032} C ${-w * 0.04} ${w * 0.005}, ${-w * 0.025} ${-w * 0.034}, 0 ${-w * 0.036} C ${w * 0.025} ${-w * 0.034}, ${w * 0.04} ${w * 0.005}, 0 ${w * 0.032} Z`}
                    />
                    {[-2, -1, 0, 1, 2].map((k) => (
                      <path
                        key={k}
                        d={`M 0 ${w * 0.03} Q ${k * w * 0.008} 0 ${k * w * 0.01} ${-w * 0.03}`}
                      />
                    ))}
                  </g>
                </g>
              </svg>
            )}

            {t.journalBody?.trim() && (
              <div
                style={{
                  left: `${w * 0.105}px`,
                  top: `${h * 0.605}px`,
                  width: `${w * 0.275}px`,
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(8, w * 0.025)}px`,
                  lineHeight: 1.25,
                }}
                className="absolute text-center whitespace-pre-line"
              >
                {t.journalBody}
              </div>
            )}

            {t.dateLabel?.trim() && (
              <div
                style={{
                  right: `${w * 0.04}px`,
                  bottom: `${h * 0.025}px`,
                  color: page.inkHex,
                  fontFamily: "'Courier Prime', monospace",
                  fontSize: `${Math.max(6, w * 0.016)}px`,
                  letterSpacing: '0.2em',
                }}
                className="absolute font-semibold uppercase"
              >
                {t.dateLabel}
              </div>
            )}
          </>
        )}

        {page.styleId === 'journal-split' && (
          <>
            {t.eyebrow?.trim() && (
              <div
                style={{
                  left: `${w * 0.065}px`,
                  top: `${h * 0.242}px`,
                  width: `${w * 0.505}px`,
                  color: page.inkHex,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: `${Math.max(8, w * 0.024)}px`,
                }}
                className="absolute text-center font-medium"
              >
                {t.eyebrow}
              </div>
            )}

            <div
              style={{
                left: `${w * 0.065}px`,
                top: `${h * 0.738}px`,
                width: `${w * 0.505}px`,
                color: page.inkHex,
                fontFamily: "'Inter', sans-serif",
                fontSize: `${Math.max(8, w * 0.021)}px`,
              }}
              className="absolute flex items-center justify-between font-medium"
            >
              <span>{t.dayLabel}</span>
              <span>{t.dateLabel}</span>
            </div>

            <div
              style={{
                left: `${w * 0.055}px`,
                top: `${h * 0.914}px`,
                width: `${w * 0.52}px`,
                color: page.inkHex,
              }}
              className="absolute flex items-center gap-2"
            >
              <div className="flex-1 h-px bg-current opacity-60" />
              <span style={{ fontSize: `${Math.max(9, w * 0.024)}px` }}>୨ৎ</span>
              <div className="flex-1 h-px bg-current opacity-60" />
            </div>

            {t.creditText?.trim() && (
              <div
                style={{
                  right: `${w * 0.43}px`,
                  top: `${h * 0.948}px`,
                  color: page.inkHex,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: `${Math.max(6, w * 0.015)}px`,
                }}
                className="absolute opacity-75"
              >
                {t.creditText}
              </div>
            )}

            {page.showDecorations && (
              <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
                <path
                  d={`M ${w * 0.375} ${h * 0.22} C ${w * 0.48} ${h * 0.14}, ${w * 0.58} ${h * 0.18}, ${w * 0.52} ${h * 0.215} C ${w * 0.48} ${h * 0.23}, ${w * 0.58} ${h * 0.22}, ${w * 0.675} ${h * 0.238}`}
                  fill="none"
                  stroke={page.accentHex || '#C7A9A1'}
                  strokeWidth={Math.max(1.2, w * 0.003)}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${w * 0.658} ${h * 0.226} L ${w * 0.675} ${h * 0.238} L ${w * 0.66} ${h * 0.25}`}
                  fill="none"
                  stroke={page.accentHex || '#C7A9A1'}
                  strokeWidth={Math.max(1.2, w * 0.003)}
                  strokeLinecap="round"
                />
              </svg>
            )}
          </>
        )}

        {page.styleId === 'triple-polaroid' && (
          <>
            {[1, 2, 3].map((idx) => {
              const f = frames.find((fr) => fr.subIndex === idx);
              if (!f) return null;
              const r = resolveAlbumFrameInnerRect(f, 0, 0, w, h);
              const chinTop = r.photoY + r.photoH;
              const chinH = r.outerY + r.outerH - chinTop;

              return (
                <div
                  key={idx}
                  style={{
                    left: `${r.outerX}px`,
                    top: `${chinTop}px`,
                    width: `${r.outerW}px`,
                    height: `${chinH}px`,
                    color: page.inkHex,
                  }}
                  className="absolute flex flex-col items-center justify-center text-center px-1"
                >
                  {idx === 1 && (
                    <>
                      {t.chin1Top?.trim() && (
                        <div
                          style={{
                            fontFamily: "'Playfair Display', Georgia, serif",
                            fontSize: `${Math.max(6, chinH * 0.22)}px`,
                            letterSpacing: '0.32em',
                            lineHeight: 1.05,
                          }}
                          className="uppercase"
                        >
                          {t.chin1Top}
                        </div>
                      )}
                      {t.chin1Bottom?.trim() && (
                        <div
                          style={{
                            fontFamily: `'Sacramento', ${fontCss}`,
                            fontSize: `${Math.max(10, chinH * 0.55)}px`,
                            lineHeight: 0.9,
                          }}
                        >
                          {t.chin1Bottom}
                        </div>
                      )}
                    </>
                  )}
                  {idx === 2 &&
                    (t.note2?.trim() ? (
                      <div
                        style={{
                          fontFamily: fontCss,
                          fontSize: `${Math.max(9, chinH * 0.44)}px`,
                        }}
                      >
                        {t.note2}
                      </div>
                    ) : (
                      page.showDecorations && (
                        <svg
                          width={chinH * 0.8}
                          height={chinH * 0.8}
                          viewBox="-30 -30 60 60"
                        >
                          <ellipse cx="0" cy="14" rx="18" ry="4" fill="none" stroke={page.inkHex} strokeWidth="2" />
                          <path d="M -11 -2 L 11 -2 C 10 13, -10 13, -11 -2 Z" fill="none" stroke={page.inkHex} strokeWidth="2" />
                          <path d="M 11 -1 A 4 4 0 0 1 11 7" fill="none" stroke={page.inkHex} strokeWidth="2" />
                          <path d="M -2 -6 C -5 -11, 3 -15, -1 -20" fill="none" stroke={page.inkHex} strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                      )
                    ))}
                  {idx === 3 && t.chin3Text?.trim() && (
                    <div
                      style={{
                        fontFamily: `'Sacramento', ${fontCss}`,
                        fontSize: `${Math.max(10, chinH * 0.56)}px`,
                        lineHeight: 1,
                      }}
                    >
                      {t.chin3Text}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {page.styleId === 'torn-paper-arc' && (() => {
          const { bandPath, textArcPath } = buildTornBannerPath(w, h);
          const arcId = `torn-arc-${uid}`;
          return (
            <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
              <defs>
                <path id={arcId} d={textArcPath} />
              </defs>
              <path d={bandPath} fill={page.paperBgHex} />
              <text
                fill={page.inkHex}
                fontSize={Math.max(8, w * 0.025)}
                fontWeight="600"
                fontFamily={getFontFamily(page.fontId === 'caveat' ? 'inter' : page.fontId)}
                letterSpacing="0.16em"
                dominantBaseline="middle"
                textAnchor="middle"
              >
                <textPath href={`#${arcId}`} startOffset="50%">
                  {(t.bannerText || 'MAKING MEMORIES THAT LAST A LIFETIME').toUpperCase()}
                </textPath>
              </text>
              <line
                x1="0"
                y1={h * 0.925}
                x2={w}
                y2={h * 0.925}
                stroke="rgba(113,113,122,0.35)"
                strokeWidth={Math.max(0.8, h * 0.0014)}
              />
            </svg>
          );
        })()}

        {page.styleId === 'story-badges' && (
          <>
            {t.title?.trim() && (
              <div
                style={{
                  left: `${w * 0.125}px`,
                  top: `${h * 0.072}px`,
                  width: `${w * 0.65}px`,
                  color: page.inkHex,
                  fontFamily: `'Sacramento', ${fontCss}`,
                  fontSize: `${Math.max(16, w * 0.088)}px`,
                  lineHeight: 1.05,
                }}
                className="absolute"
              >
                {t.title}
              </div>
            )}

            {[
              { x: w * 0.605, y: h * 0.21, label: t.badge1 ?? '1/1' },
              { x: w * 0.405, y: h * 0.525, label: t.badge2 ?? '1/2' },
              { x: w * 0.615, y: h * 0.84, label: t.badge3 ?? '1/3' },
            ].map((b, i) =>
              b.label.trim() ? (
                <div
                  key={i}
                  style={{
                    left: `${b.x}px`,
                    top: `${b.y}px`,
                    width: `${w * 0.058}px`,
                    height: `${w * 0.058}px`,
                    transform: 'translate(-50%, -50%)',
                    fontSize: `${Math.max(7, w * 0.022)}px`,
                  }}
                  className="absolute rounded-full bg-zinc-600 text-white font-semibold flex items-center justify-center shadow"
                >
                  {b.label}
                </div>
              ) : null
            )}

            {t.note1?.trim() && (
              <div
                style={{
                  left: `${w * 0.625}px`,
                  top: `${h * 0.25}px`,
                  width: `${w * 0.31}px`,
                  color: page.inkHex,
                  fontFamily: `'Inter', ${fontCss}`,
                  fontSize: `${Math.max(7, w * 0.024)}px`,
                  lineHeight: 1.25,
                }}
                className="absolute whitespace-pre-line"
              >
                {t.note1}
              </div>
            )}
            {t.note2?.trim() && (
              <div
                style={{
                  left: `${w * 0.08}px`,
                  top: `${h * 0.505}px`,
                  width: `${w * 0.27}px`,
                  color: page.inkHex,
                  fontFamily: `'Inter', ${fontCss}`,
                  fontSize: `${Math.max(7, w * 0.024)}px`,
                  lineHeight: 1.25,
                }}
                className="absolute text-center whitespace-pre-line"
              >
                {t.note2}
              </div>
            )}
            {t.note3?.trim() && (
              <div
                style={{
                  left: `${w * 0.642}px`,
                  top: `${h * 0.705}px`,
                  width: `${w * 0.28}px`,
                  color: page.inkHex,
                  fontFamily: fontCss,
                  fontSize: `${Math.max(8, w * 0.032)}px`,
                  lineHeight: 1.25,
                }}
                className="absolute whitespace-pre-line"
              >
                {t.note3}
              </div>
            )}

            {page.showDecorations && (
              <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
                {/* Red paperclip */}
                <g transform={`translate(${w * 0.118}, ${h * 0.275}) rotate(-26)`}>
                  <path
                    d={`M ${-w * 0.015} ${w * 0.024} L ${-w * 0.015} ${-w * 0.022} A ${w * 0.015} ${w * 0.015} 0 0 1 ${w * 0.015} ${-w * 0.022} L ${w * 0.015} ${w * 0.018} A ${w * 0.01} ${w * 0.01} 0 0 1 ${-w * 0.005} ${w * 0.018} L ${-w * 0.005} ${-w * 0.014}`}
                    fill="none"
                    stroke={page.accentHex || '#C93B3B'}
                    strokeWidth={Math.max(1.5, w * 0.0055)}
                    strokeLinecap="round"
                  />
                </g>
                {/* Silver pushpin */}
                <g transform={`translate(${w * 0.348}, ${h * 0.616})`}>
                  <ellipse cx={w * 0.005} cy={w * 0.008} rx={w * 0.013} ry={w * 0.008} fill="rgba(0,0,0,0.2)" />
                  <circle cx="0" cy="0" r={w * 0.014} fill="#D4D4D8" stroke="#71717A" strokeWidth="1" />
                  <circle cx="0" cy={-w * 0.004} r={w * 0.009} fill="#F4F4F5" stroke="#52525B" strokeWidth="0.8" />
                </g>
                {/* Curved arrow */}
                <path
                  d={`M ${w * 0.64} ${h * 0.678} Q ${w * 0.68} ${h * 0.665} ${w * 0.715} ${h * 0.69}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${w * 0.70} ${h * 0.69} L ${w * 0.715} ${h * 0.69} L ${w * 0.708} ${h * 0.675}`}
                  fill="none"
                  stroke={page.inkHex}
                  strokeWidth={Math.max(1, w * 0.0022)}
                  strokeLinecap="round"
                />
              </svg>
            )}
          </>
        )}
      </div>
    </div>
  );
};
