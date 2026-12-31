"use client";

/**
 * Spending of the month day by day against the average of the previous months: solid line «you», dashed «average».
 * Amounts on the left, days below and both figures on the lines, so it reads without touching it.
 */

import type { MonthPace } from "@/lib/calc/month-pace";
import { niceTicks } from "@/lib/charts/line-geometry";
import { useElementWidth } from "@/lib/hooks/use-element-width";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";

const HEIGHT = { short: 210, tall: 290 };
const PAD = { top: 26, right: 8, bottom: 28 };
const CHAR = 7.4;
/** Room over the highest value, so its label stays inside the drawing. */
const Y_HEADROOM = 1.12;
/** Most the average label goes under its line to leave the curve free. */
const BELOW_MAX = 64;
/** Labels closer than this to a side are anchored to it. */
const EDGE = 48;

export interface MonthPaceChartProps {
  pace: MonthPace;
  currency: string;
  /** Taller drawing, for the card beside the net worth chart. */
  tall?: boolean;
}

export function MonthPaceChart({ pace, currency, tall = false }: MonthPaceChartProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const money = (n: number) => formatCurrency(n, currency, { maximumFractionDigits: 0 });
  const { current, typical, daysInMonth, dayOfMonth, spentSoFar } = pace;
  const height = tall ? HEIGHT.tall : HEIGHT.short;
  const max = Math.max(1, ...current, ...(typical ?? [0])) * Y_HEADROOM;
  const ticks = niceTicks(0, max, 4);
  const left = Math.max(...ticks.map((v) => money(v).length), 1) * CHAR + 10;
  const right = width - PAD.right;
  const base = height - PAD.bottom;
  const x = (day: number) => left + ((day - 1) / Math.max(1, daysInMonth - 1)) * (right - left);
  const y = (value: number) => PAD.top + (1 - value / max) * (base - PAD.top);
  const path = (values: number[]) => values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i + 1).toFixed(1)} ${y(v).toFixed(1)}`).join("");

  const typicalEnd = typical ? typical[daysInMonth - 1] : null;
  const todayX = x(dayOfMonth);
  // Late in the month the two labels meet on the right: the higher line keeps its own above, the other goes below.
  const labelsMeet = typicalEnd !== null && right - todayX < 170 && Math.abs(y(typicalEnd) - y(spentSoFar)) < 40;
  const currentBelow = labelsMeet && typicalEnd !== null && spentSoFar < typicalEnd;
  // The average label sits over the end of its line, unless the month's line crosses that spot.
  const typicalLabel = typicalEnd === null ? "" : tr("media {0}", { 0: money(typicalEnd) });
  const underLabel = (_: number, i: number) => x(i + 1) >= right - (typicalLabel.length + 2) * CHAR;
  const crossed = typicalEnd !== null && current.filter(underLabel).some((v) => y(v) > y(typicalEnd) - 30 && y(v) < y(typicalEnd));
  const typicalBelow = (labelsMeet && !currentBelow) || crossed;
  const typicalDrop = typical && typicalEnd !== null ? Math.min(BELOW_MAX, Math.max(...typical.filter(underLabel).map(y)) - y(typicalEnd) + 19) : 0;
  const anchor = todayX < left + EDGE ? "start" : todayX > right - EDGE ? "end" : "middle";
  const summary = typical
    ? tr("Spesa cumulata del mese: {0} al giorno {1}, contro {2} di solito; a fine mese il solito arriva a {3}.", { 0: money(spentSoFar), 1: dayOfMonth, 2: money(typical[dayOfMonth - 1] ?? 0), 3: money(typicalEnd ?? 0) })
    : tr("Spesa cumulata del mese: {0} al giorno {1}.", { 0: money(spentSoFar), 1: dayOfMonth });
  // Today is not written when it would touch the first or the last day.
  const days = [1, ...(todayX - left > 40 && right - todayX > 40 ? [dayOfMonth] : []), daysInMonth];

  return (
    <div ref={ref} style={{ height }}>
      {width > 0 ? (
        <svg data-amount-chart viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block tabular-nums" role="img" aria-label={summary}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="var(--border)" />
              <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize={13} fill="var(--text-2)">{money(v)}</text>
            </g>
          ))}
          {typical && typicalEnd !== null ? (
            <>
              <path d={path(typical)} fill="none" stroke="var(--text-3)" strokeWidth={2} strokeDasharray="5 5" />
              <text x={right} y={y(typicalEnd) + (typicalBelow ? typicalDrop : -9)} textAnchor="end" fontSize={13} fill="var(--text-2)" stroke="var(--card)" strokeWidth={4} paintOrder="stroke">{typicalLabel}</text>
            </>
          ) : null}
          <path d={path(current)} fill="none" stroke="var(--primary)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={todayX} cy={y(spentSoFar)} r={5} fill="var(--primary)" stroke="var(--card)" strokeWidth={2} />
          <text x={anchor === "end" ? right : anchor === "start" ? left : todayX} y={y(spentSoFar) + (currentBelow ? 23 : -12)} fontSize={14} fontWeight={600} textAnchor={anchor} fill="var(--foreground)">{money(spentSoFar)}</text>
          {days.map((day) => (
            <text key={day} x={x(day)} y={height - 7} fontSize={13} fill="var(--text-2)" textAnchor={day === 1 ? "start" : day === daysInMonth ? "end" : "middle"}>{day}</text>
          ))}
        </svg>
      ) : null}
    </div>
  );
}
