"use client";
import { useLocalization } from "@/lib/localization/provider";

/**
 * Anteprime per la pagina Impostazioni: piccoli disegni, costruiti con i token del tema (seguono chiaro e scuro), che
 * mostrano che cosa cambia attivando un'opzione. Non sono schermate vere: servono a capire a colpo d'occhio.
 */

import * as React from "react";
import { Check, Sparkles } from "lucide-react";

import { useBottomNav } from "@/lib/hooks/use-sidebar-preferences";
import { cn } from "@/lib/utils";

export interface SettingsPreviewProps {
  /** Didascalia sotto il disegno. */
  caption: string;
  children: React.ReactNode;
  className?: string;
}

/** Cornice di un'anteprima: sfondo tenue, etichetta «Anteprima» e didascalia. Il contenuto è decorativo. */
export function SettingsPreview({ caption, children, className }: SettingsPreviewProps) {
  const { t: tr } = useLocalization();
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div aria-hidden="true" className={cn("relative overflow-hidden rounded-xl bg-muted/60 p-3 sm:p-4", className)}>
        <span className="absolute right-2 top-2 rounded-full bg-background/80 px-2 py-0.5 text-xs font-medium text-text-3">{tr("Anteprima")}</span>
        {children}
      </div>
      <figcaption className="text-xs text-muted-foreground">{tr(caption)}</figcaption>
    </figure>
  );
}

/** Barretta grigia che fa da testo nei disegni. */
function Bar({ className }: { className?: string }) {
  return <span className={cn("block h-1.5 rounded-full bg-text-3/30", className)} />;
}

/** Small phone with its bottom bar, which fades when the switch below turns it off. */
export function BottomNavPreview() {
  const [bottomNav] = useBottomNav();
  return (
    <SettingsPreview caption="Il telefono con la barra in basso: spenta, torna il menu a scomparsa.">
      <div className="flex justify-center">
        <div className="flex h-44 w-24 flex-col overflow-hidden rounded-xl border-2 border-text-3/40 bg-background">
          <div className="flex-1 space-y-1.5 p-2">
            <Bar className="w-1/2" />
            <Bar className="w-full" />
            <Bar className="w-3/4" />
          </div>
          <div className={cn("flex h-7 items-center justify-around bg-sidebar transition-opacity", bottomNav ? "opacity-100" : "opacity-20")}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="size-2 rounded-full bg-sidebar-foreground/60" />
            ))}
          </div>
        </div>
      </div>
    </SettingsPreview>
  );
}

/** Mini email di riepilogo: oggetto, tre cifre e una riga di avviso, come le riceverai. */
export function EmailPreview() {
  const { t: tr } = useLocalization();
  return (
    <SettingsPreview caption="Un esempio di cosa ricevi: il riepilogo dell'ultimo periodo e, se li attivi, gli avvisi su budget e scadenze.">
      <div className="mx-auto flex max-w-sm flex-col gap-2 rounded-lg bg-card p-3">
        <div className="flex items-center gap-2">
          <span className="size-5 rounded-full bg-primary/15" />
          <p className="text-xs font-semibold text-foreground">{tr("Il tuo mese in BuddyBudget")}</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[tr("Entrate"), tr("Spese"), tr("Risparmio")].map((label, i) => (
            <div key={label} className="rounded-md bg-muted/70 px-2 py-1.5">
              <p className="text-[9px] text-text-3">{tr(label)}</p>
              <span className={cn("mt-1 block h-2 w-3/4 rounded-full", i === 0 ? "bg-pos/50" : i === 1 ? "bg-neg/50" : "bg-primary/40")} />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-md bg-neg-soft px-2 py-1.5">
          <span className="size-1.5 rounded-full bg-neg" />
          <p className="text-[10px] text-foreground">{tr("Hai usato l'80% del budget di una categoria")}</p>
        </div>
      </div>
    </SettingsPreview>
  );
}

/** Mini proposta dell'assistente: un movimento, la categoria suggerita e i pulsanti per confermarla o rifiutarla. */
export function CategoryProposalPreview() {
  const { t: tr } = useLocalization();
  return (
    <SettingsPreview caption="L'assistente propone: quelle in dubbio le scegli tu, quelle abbastanza sicure può metterle l'app da sola, e restano da controllare.">
      <div className="mx-auto flex max-w-sm flex-col gap-2 rounded-lg bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-foreground">{tr("Esercente")}</p>
          <Bar className="w-10" />
        </div>
        <div className="flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-1.5 text-primary">
          <Sparkles className="size-3.5" />
          <p className="text-[11px] font-medium">{tr("Categoria proposta: Alimentari")}</p>
        </div>
        <div className="flex gap-2">
          <span className="flex flex-1 items-center justify-center gap-1 rounded-md bg-primary py-1 text-[10px] font-medium text-primary-foreground">
            <Check className="size-3" />{tr("Conferma")}</span>
          <span className="flex flex-1 items-center justify-center rounded-md border border-border py-1 text-[10px] font-medium text-text-2">{tr("Cambia")}</span>
        </div>
      </div>
    </SettingsPreview>
  );
}
