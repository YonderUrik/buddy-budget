"use client";

/**
 * List of «Personalizza»: the net worth chart, always there, then the sections on the page in their order (arrows, or
 * the handle with the mouse) and the ones that can be added. Every change is applied at once.
 */

import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon, LockIcon } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { Switch } from "@/components/ui/switch";
import { useLocalization } from "@/lib/localization/provider";
import { moveOverviewSection, OVERVIEW_SECTIONS, toggleOverviewSection, type OverviewSectionId } from "@/lib/overview/sections";
import { cn } from "@/lib/utils";

export interface CustomiseChange {
  sections: OverviewSectionId[];
  section: OverviewSectionId;
  action: "aggiunta" | "tolta" | "spostata";
}

export interface CustomiseListProps {
  /** Sections on the page, in order. */
  active: OverviewSectionId[];
  /** Every section this user can have, in the order of the catalog. */
  available: readonly OverviewSectionId[];
  onChange: (change: CustomiseChange) => void;
  className?: string;
}

const switchId = (id: OverviewSectionId) => `customise-switch-${id}`;
const arrowId = (id: OverviewSectionId, step: number) => `customise-${step < 0 ? "up" : "down"}-${id}`;

/** The row changes place in the list: the keyboard stays on the control that was used. */
function keepFocus(elementId: string) {
  requestAnimationFrame(() => document.getElementById(elementId)?.focus({ preventScroll: false }));
}

function RowText({ id }: { id: OverviewSectionId }) {
  const { t: tr } = useLocalization();
  const { name, description } = OVERVIEW_SECTIONS[id];
  return (
    <label htmlFor={switchId(id)} className="min-w-0 flex-1 cursor-pointer">
      <span className="block font-medium leading-snug">{tr(name)}</span>
      <span className="block text-sm leading-snug text-text-2">{tr(description)}</span>
    </label>
  );
}

const ARROW_CLASS =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-2 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent max-lg:size-11";

interface ActiveRowProps {
  id: OverviewSectionId;
  first: boolean;
  last: boolean;
  onMove: (step: number) => void;
  onDrop: () => void;
  onRemove: () => void;
}

function ActiveRow({ id, first, last, onMove, onDrop, onRemove }: ActiveRowProps) {
  const { t: tr } = useLocalization();
  const controls = useDragControls();
  const name = tr(OVERVIEW_SECTIONS[id].name);
  return (
    <Reorder.Item value={id} dragListener={false} dragControls={controls} onDragEnd={onDrop} className="flex min-h-14 items-center gap-1 rounded-xl bg-card py-1.5">
      <span onPointerDown={(event) => controls.start(event)} className="-ml-2 flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-text-3 active:cursor-grabbing max-lg:hidden" aria-hidden="true">
        <GripVerticalIcon className="size-4" />
      </span>
      <RowText id={id} />
      <button type="button" id={arrowId(id, -1)} aria-label={tr("Sposta su {0}", { 0: name })} aria-disabled={first} onClick={() => !first && onMove(-1)} className={ARROW_CLASS}>
        <ArrowUpIcon className="size-4" aria-hidden="true" />
      </button>
      <button type="button" id={arrowId(id, 1)} aria-label={tr("Sposta giù {0}", { 0: name })} aria-disabled={last} onClick={() => !last && onMove(1)} className={ARROW_CLASS}>
        <ArrowDownIcon className="size-4" aria-hidden="true" />
      </button>
      <Switch id={switchId(id)} checked onCheckedChange={onRemove} aria-label={name} className="ml-2" />
    </Reorder.Item>
  );
}

export function CustomiseList({ active, available, onChange, className }: CustomiseListProps) {
  const { t: tr } = useLocalization();
  // While a row is dragged the order lives here; it is applied to the page when the row is dropped.
  const [dragged, setDragged] = React.useState<OverviewSectionId[] | null>(null);
  const order = dragged ?? active;

  const toggle = (id: OverviewSectionId) => {
    onChange({ sections: toggleOverviewSection(active, id), section: id, action: active.includes(id) ? "tolta" : "aggiunta" });
    keepFocus(switchId(id));
  };
  const move = (id: OverviewSectionId, step: number) => {
    onChange({ sections: moveOverviewSection(active, id, active.indexOf(id) + step), section: id, action: "spostata" });
    keepFocus(arrowId(id, step));
  };
  const drop = (id: OverviewSectionId) => {
    if (dragged && dragged.join() !== active.join()) onChange({ sections: dragged, section: id, action: "spostata" });
    setDragged(null);
  };

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex min-h-14 items-center gap-3 py-1.5">
        <span className="min-w-0 flex-1">
          <span className="block font-medium leading-snug">{tr("Patrimonio netto")}</span>
          <span className="block text-sm leading-snug text-text-2">{tr("Sempre in pagina")}</span>
        </span>
        <LockIcon className="mr-2 size-4 text-text-3" aria-hidden="true" />
      </div>
      <Reorder.Group axis="y" values={order} onReorder={setDragged} aria-label={tr("Sezioni in pagina")} className="flex flex-col">
        {order.map((id, index) => (
          <ActiveRow key={id} id={id} first={index === 0} last={index === order.length - 1} onMove={(step) => move(id, step)} onDrop={() => drop(id)} onRemove={() => toggle(id)} />
        ))}
      </Reorder.Group>
      <ul aria-label={tr("Sezioni da aggiungere")} className="flex flex-col">
        {available.filter((id) => !active.includes(id)).map((id) => (
          <li key={id} className="flex min-h-14 items-center gap-3 py-1.5">
            <RowText id={id} />
            <Switch id={switchId(id)} checked={false} onCheckedChange={() => toggle(id)} aria-label={tr(OVERVIEW_SECTIONS[id].name)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
