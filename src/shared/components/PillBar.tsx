/**
 * PillBar — Custom Recharts bar shape
 *
 * Renders a fully-rounded background track + a pill-shaped active bar
 * that grows from the bottom, matching the reference design exactly.
 *
 * The track color is driven by `--pill-track` CSS variable:
 *   - dark mode : hsl(224 28%  8%)  — near-black, clearly visible on navy cards
 *   - light mode: hsl(220 14% 84%) — mid-gray, visible on white cards
 *
 * Usage:
 *   <Bar dataKey="value" barSize={44} shape={<PillBar barColor="..." />} />
 *
 * When used with <Cell>, Recharts injects `fill` automatically — PillBar
 * respects it with priority over `barColor`.
 */

interface PillBarProps {
  /** x position of bar from Recharts */
  x?: number;
  /** y position of the bar TOP from Recharts */
  y?: number;
  /** bar width from Recharts (= barSize for vertical charts, value for horizontal charts) */
  width?: number;
  /** bar height (data-driven for vertical charts, barSize for horizontal charts) from Recharts */
  height?: number;
  /**
   * background object injected by Recharts — contains the FULL cell dimensions
   */
  background?: { height?: number; y?: number; x?: number; width?: number };
  /** fill color injected by Recharts when <Cell> is used — takes priority */
  fill?: string;
  /** fill color for the active bar segment */
  barColor?: string;
  /** fill color for the background track — defaults to CSS var --pill-track */
  trackColor?: string;
  /** raw data value — used to skip rendering zero-value bars */
  value?: number | number[];
  /** layout type injected by Recharts ('horizontal' | 'vertical') */
  layout?: 'horizontal' | 'vertical';
  /** whether to show the double-stacked background track layout. Defaults to false. */
  showTrack?: boolean;
}

export function PillBar({
  x = 0,
  y = 0,
  width = 20,
  height = 0,
  background,
  fill,
  barColor = 'hsl(var(--primary))',
  trackColor = 'hsl(var(--pill-track))',
  value,
  layout = 'horizontal',
  showTrack = false,
}: PillBarProps) {
  // Color: Cell `fill` takes priority over `barColor`
  const activeColor = fill && fill !== 'none' ? fill : barColor;

  if (layout === 'vertical') {
    // ----- Horizontal Bar Layout (e.g. Top 10 Merchants) ----------------
    const r = height * 0.325; // radius is based on thickness

    if (!showTrack) {
      // Clean single horizontal bar rounded ONLY on the right (end)
      const activeR = Math.min(r, width / 2);
      const path = `
        M ${x},${y}
        L ${x + width - activeR},${y}
        A ${activeR},${activeR} 0 0 1 ${x + width},${y + activeR}
        L ${x + width},${y + height - activeR}
        A ${activeR},${activeR} 0 0 1 ${x + width - activeR},${y + height}
        L ${x},${y + height}
        Z
      `;
      return width > 0 ? (
        <path d={path} fill={activeColor} />
      ) : null;
    }

    const trackX = background?.x ?? 0;
    const trackW = background?.width ?? (x + width);

    const rawValue = Array.isArray(value) ? value[1] - value[0] : value;
    const hasValue = typeof rawValue === 'number' ? rawValue > 0 : width > 1;
    const barW = Math.min(Math.max(width, 0), trackW);

    // Small gap between the two bars so they read as distinct elements
    const gap = hasValue && barW > 0 && barW < trackW ? 3 : 0;

    // Left colored bar (grows from left to right)
    const botW = hasValue ? Math.max(0, barW) : 0;

    // Right muted bar (shrinks as colored grows)
    const topW = Math.max(0, trackW - barW - gap);
    const topX = trackX + botW + gap;

    return (
      <g>
        {/* ── Left: colored bar ── */}
        {botW > 0 && (
          <rect
            x={trackX}
            y={y}
            width={botW}
            height={height}
            rx={r}
            ry={r}
            fill={activeColor}
          />
        )}

        {/* ── Right: muted bar ── */}
        {topW > 0 && (
          <rect
            x={topX}
            y={y}
            width={topW}
            height={height}
            rx={r}
            ry={r}
            fill={trackColor}
          />
        )}

        {/* ── Zero-value fallback: full muted bar ── */}
        {botW === 0 && topW === 0 && trackW > 0 && (
          <rect
            x={trackX}
            y={y}
            width={trackW}
            height={height}
            rx={r}
            ry={r}
            fill={trackColor}
          />
        )}
      </g>
    );
  }

  // ----- Vertical Bar Layout (Default) ----------------------------------
  const r = width * 0.325;

  if (!showTrack) {
    // Clean single vertical bar rounded ONLY on the top
    const activeR = Math.min(r, height / 2);
    const path = `
      M ${x},${y + height}
      L ${x},${y + activeR}
      A ${activeR},${activeR} 0 0 1 ${x + activeR},${y}
      L ${x + width - activeR},${y}
      A ${activeR},${activeR} 0 0 1 ${x + width},${y + activeR}
      L ${x + width},${y + height}
      Z
    `;
    return height > 0 ? (
      <path d={path} fill={activeColor} />
    ) : null;
  }

  const trackY = background?.y ?? 0;
  const trackH = background?.height ?? (y + height);

  const rawValue = Array.isArray(value) ? value[1] - value[0] : value;
  const hasValue = typeof rawValue === 'number' ? rawValue > 0 : height > 1;
  const barH = Math.min(Math.max(height, 0), trackH);

  // Small gap between the two bars so they read as distinct elements
  const gap = hasValue && barH > 0 && barH < trackH ? 3 : 0;

  // Top muted bar (the "empty" portion that shrinks as value grows)
  const topH = Math.max(0, trackH - barH - gap);

  // Bottom colored bar (grows from the bottom)
  const botH = hasValue ? Math.max(0, barH) : 0;
  const botY = trackY + topH + gap;

  return (
    <g>
      {/* ── Top: muted bar ── */}
      {topH > 0 && (
        <rect
          x={x}
          y={trackY}
          width={width}
          height={topH}
          rx={r}
          ry={r}
          fill={trackColor}
        />
      )}

      {/* ── Bottom: colored bar ── */}
      {botH > 0 && (
        <rect
          x={x}
          y={botY}
          width={width}
          height={botH}
          rx={r}
          ry={r}
          fill={activeColor}
        />
      )}

      {/* ── Zero-value fallback: full muted bar ── */}
      {botH === 0 && topH === 0 && trackH > 0 && (
        <rect x={x} y={trackY} width={width} height={trackH} rx={r} ry={r} fill={trackColor} />
      )}
    </g>
  );
}
