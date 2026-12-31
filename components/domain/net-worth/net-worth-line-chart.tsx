"use client";

/**
 * Net worth over time, readable without touching it. `tipo`: one line per asset class and the net worth in the text
 * colour, each with its name and today's figure at its end. `totale`: the net worth alone on a scale zoomed on its
 * swings, with the highest and lowest day written on the chart. Pointer, touch and arrow keys show any day in full.
 */

import * as React from "react";
import { parseDateOnly } from "@/lib/calc/expenses";
import type { NetWorthPeriod, NetWorthSeriesPoint } from "@/lib/calc/net-worth";
import { monotonePath, niceTicks, spreadLabels, type ChartPoint } from "@/lib/charts/line-geometry";
import { useElementWidth } from "@/lib/hooks/use-element-width";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import { cn } from "@/lib/utils";
import { NET_KEY, type NetWorthLine } from "./net-worth-lines";

export type NetWorthChartView = "tipo" | "totale";

export interface NetWorthLineChartProps {
  series: NetWorthSeriesPoint[];
  lines: NetWorthLine[];
  view: NetWorthChartView;
  period: NetWorthPeriod;
  currency: string;
  /** Sentence for screen readers. */
  summary: string;
  className?: string;
}

/** Under this width the labels go on two lines and fewer dates are written. */
const NARROW = 460;
const HEIGHT = { narrow: 288, wide: 314 };
const AXIS = 26;
const TOP = 12;
/** Approximate width of a 14 px character, to leave the end labels exactly the room they need. */
const CHAR = 7.6;
const LABEL_GAP = { narrow: 40, wide: 24 };

interface Frame {
  width: number;
  height: number;
  left: number;
  right: number;
  narrow: boolean;
  x: (index: number) => number;
  y: (value: number) => number;
}

function buildFrame(width: number, count: number, domain: [number, number], left: number, right: number, pad: { top: number; bottom: number }): Frame {
  const narrow = width < NARROW;
  const height = narrow ? HEIGHT.narrow : HEIGHT.wide;
  const bottom = height - AXIS - pad.bottom;
  const [lo, hi] = domain;
  return {
    width, height, left, right, narrow,
    x: (i) => left + (i / Math.max(1, count - 1)) * (width - left - right),
    y: (v) => pad.top + ((hi - v) / (hi - lo || 1)) * (bottom - pad.top),
  };
}

interface DrawingProps {
  frame: Frame;
  money: (value: number) => string;
}

function TypeLines({ frame, lines, money }: DrawingProps & { lines: NetWorthLine[] }) {
  const { t: tr } = useLocalization();
  const { x, y, narrow, width, height, right } = frame;
  const last = lines[0].values.length - 1;
  const all = lines.flatMap((l) => l.values);
  const ticks = niceTicks(Math.min(0, ...all), Math.max(0, ...all), 4);
  const ends = lines.map((l) => y(l.values[last]));
  const labels = spreadLabels(ends, narrow ? LABEL_GAP.narrow : LABEL_GAP.wide, TOP, height - AXIS - (narrow ? 16 : 4));
  const plotEnd = width - right;
  return (
    <>
      {ticks.map((v) => <line key={v} x1={0} x2={plotEnd} y1={y(v)} y2={y(v)} stroke={v === 0 ? "var(--text-3)" : "var(--border)"} strokeOpacity={v === 0 ? 0.6 : 1} />)}
      {lines.map((l) => (
        <path key={l.key} d={monotonePath(l.values.map((v, i): ChartPoint => [x(i), y(v)]))} fill="none" stroke={l.color} strokeWidth={l.key === NET_KEY ? 3.5 : 2.5} strokeDasharray={l.dotted ? "2 6" : undefined} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {lines.map((l, i) => {
        const at = labels[i];
        const figure = money(l.values[last]);
        return (
          <g key={l.key} fontSize={14}>
            <circle cx={plotEnd} cy={ends[i]} r={4.5} fill={l.color} />
            <path d={`M${plotEnd + 7} ${ends[i]}L${plotEnd + 15} ${at}`} stroke="var(--text-3)" strokeOpacity={0.7} fill="none" />
            {narrow ? (
              <>
                <text x={plotEnd + 19} y={at - 3} fontSize={13} fill="var(--text-2)">{tr(l.label)}</text>
                <text x={plotEnd + 19} y={at + 13} fontWeight={600} fill="var(--foreground)">{figure}</text>
              </>
            ) : (
              <text x={plotEnd + 19} y={at + 5} fill="var(--text-2)">{tr(l.label)} <tspan fontWeight={600} fill="var(--foreground)">{figure}</tspan></text>
            )}
          </g>
        );
      })}
    </>
  );
}

function TotalLine({ frame, values, money, dateOf, domain }: DrawingProps & { values: number[]; dateOf: (index: number) => string; domain: [number, number] }) {
  const { x, y, narrow, width, height, left } = frame;
  const last = values.length - 1;
  const points = values.map((v, i): ChartPoint => [x(i), y(v)]);
  const path = monotonePath(points);
  const high = values.indexOf(Math.max(...values));
  const low = values.indexOf(Math.min(...values));
  const plotEnd = width - frame.right;
  const pin = (index: number, above: boolean) => {
    const px = x(index);
    const anchor = px < left + 80 ? "start" : px > plotEnd - 80 ? "end" : "middle";
    return (
      <g key={above ? "high" : "low"}>
        <circle cx={px} cy={y(values[index])} r={5} fill="var(--background)" stroke="var(--primary)" strokeWidth={2.5} />
        <text x={anchor === "start" ? left : anchor === "end" ? plotEnd : px} y={y(values[index]) + (above ? -13 : 24)} textAnchor={anchor} fontSize={14} fill="var(--text-2)">
          <tspan fontWeight={600} fill="var(--foreground)">{money(values[index])}</tspan> {dateOf(index)}
        </text>
      </g>
    );
  };
  return (
    <>
      {narrow ? null : niceTicks(domain[0], domain[1], 5).map((v) => (
        <g key={v}>
          <line x1={left} x2={plotEnd} y1={y(v)} y2={y(v)} stroke="var(--border)" />
          <text x={left - 10} y={y(v) + 4} textAnchor="end" fontSize={13} fill="var(--text-2)">{money(v)}</text>
        </g>
      ))}
      <path d={`${path}L${plotEnd} ${height - AXIS}L${left} ${height - AXIS}Z`} fill="var(--primary)" fillOpacity={0.1} />
      <path d={path} fill="none" stroke="var(--primary)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {high !== low ? [pin(high, true), pin(low, false)] : null}
      {high !== last && low !== last ? <circle cx={plotEnd} cy={points[last][1]} r={5} fill="var(--primary)" /> : null}
    </>
  );
}

function DayTooltip({ point, lines, left, flip, currency }: { point: NetWorthSeriesPoint; lines: NetWorthLine[]; left: number; flip: boolean; currency: string }) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(parseDateOnly(point.date));
  return (
    <div className="pointer-events-none absolute top-0 z-10 min-w-44 rounded-xl bg-popover px-3 py-2 text-sm ring-1 ring-border" style={{ left, transform: flip ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}>
      <p className="text-text-2">{date}{point.isEstimated ? ` · ${tr("stimato")}` : ""}</p>
      <ul className="mt-1 flex flex-col gap-0.5">
        {[...lines].reverse().map((l) => (
          <li key={l.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-text-2"><span className="size-2 rounded-full" style={{ backgroundColor: l.color }} aria-hidden="true" />{tr(l.label)}</span>
            <span className={cn("tabular-nums text-foreground", l.key === NET_KEY && "font-semibold")}>{formatCurrency(l.key === NET_KEY ? point.value : (point.byClass[l.key] ?? 0), currency, { maximumFractionDigits: 0 })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Range of the values: the whole amounts from zero by type, only the swing for the total. */
function domainOf(view: NetWorthChartView, lines: NetWorthLine[]): [number, number] {
  const values = view === "tipo" ? lines.flatMap((l) => l.values) : lines[lines.length - 1].values;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (view === "tipo") return [Math.min(0, lo), Math.max(hi, lo + 1, 1)];
  // A flat history still needs a scale: a tenth of the amount around it.
  const margin = (hi - lo) * 0.08 || Math.max(1, Math.abs(hi) * 0.1);
  return [lo - margin, hi + margin];
}

export function NetWorthLineChart({ series, lines, view, period, currency, summary, className }: NetWorthLineChartProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = React.useState<number | null>(null);
  const money = (value: number) => formatCurrency(value, currency, { maximumFractionDigits: 0 });
  const last = series.length - 1;
  const narrow = width < NARROW;
  const byMonth = period === "1anno" || period === "max";
  const dayFormat = new Intl.DateTimeFormat(locale, byMonth ? { month: "short", year: "numeric" } : { day: "numeric", month: "short" });
  const dateOf = (index: number) => (index === last ? tr("oggi") : dayFormat.format(parseDateOnly(series[index].date)));

  const domain = domainOf(view, lines);
  const endLabel = Math.max(...lines.map((l) => (narrow ? Math.max(tr(l.label).length, money(l.values[last]).length) : tr(l.label).length + 1 + money(l.values[last]).length)));
  const right = view === "tipo" ? Math.min(width * 0.45, endLabel * CHAR + 24) : 6;
  const left = view === "totale" ? (narrow ? 6 : money(domain[1]).length * CHAR + 12) : 0;
  const frame = buildFrame(width, series.length, domain, left, right, view === "totale" ? { top: 30, bottom: 28 } : { top: TOP, bottom: 4 });
  const plotWidth = width - left - right;
  const dates = [...new Set((narrow || last < 3 ? [0, 1] : [0, 1 / 3, 2 / 3, 1]).map((f) => Math.round(f * last)))];
  const shown = active !== null && active <= last ? active : null;

  const pointAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const position = (event.clientX - event.currentTarget.getBoundingClientRect().left - left) / plotWidth;
    setActive(Math.round(Math.min(1, Math.max(0, position)) * last));
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (event.key === "Escape") setActive(null);
    if (!step) return;
    event.preventDefault();
    setActive((current) => Math.min(last, Math.max(0, (current ?? last) + step)));
  };

  return (
    <div
      ref={ref}
      data-amount-chart
      role="group"
      tabIndex={0}
      aria-label={summary}
      onPointerMove={pointAt}
      onPointerDown={pointAt}
      onPointerLeave={() => setActive(null)}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
      className={cn("relative w-full touch-pan-y rounded-lg outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring", className)}
      style={{ height: narrow ? HEIGHT.narrow : HEIGHT.wide }}
    >
      {width > 0 ? (
        <svg width={width} height={frame.height} viewBox={`0 0 ${width} ${frame.height}`} className="block tabular-nums" aria-hidden="true">
          {shown !== null ? <line x1={frame.x(shown)} x2={frame.x(shown)} y1={0} y2={frame.height - AXIS} stroke="var(--text-3)" /> : null}
          {view === "tipo" ? <TypeLines frame={frame} lines={lines} money={money} /> : <TotalLine frame={frame} values={lines[lines.length - 1].values} money={money} dateOf={dateOf} domain={domain} />}
          {dates.map((index) => (
            <text key={index} x={frame.x(index)} y={frame.height - 5} textAnchor={index === 0 ? "start" : index === last ? "end" : "middle"} fontSize={13} fill="var(--text-2)">{dateOf(index)}</text>
          ))}
        </svg>
      ) : null}
      <div aria-live="polite">
        {shown !== null && width > 0 ? <DayTooltip point={series[shown]} lines={lines} left={frame.x(shown)} flip={frame.x(shown) > width / 2} currency={currency} /> : null}
      </div>
    </div>
  );
}
