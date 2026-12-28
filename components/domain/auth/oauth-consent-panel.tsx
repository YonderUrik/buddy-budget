"use client";

/** Asks whether an AI application may read the user's data, showing who is asking and where the answer goes. */

import * as React from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalization } from "@/lib/localization/provider";
import { AUTH_TITLE } from "./auth-styles";

export interface OAuthConsentPanelProps {
  /** Name the application gives itself: not verified, so the return host is always shown next to it. */
  appName: string;
  /** Host the user is sent back to after answering. */
  returnHost: string;
  /** Account whose data would be read. */
  email: string;
  /** Public demo account: it cannot connect applications. */
  demo?: boolean;
}

export function OAuthConsentPanel({ appName, returnHost, email, demo = false }: OAuthConsentPanelProps) {
  const { t: tr } = useLocalization();
  const [pending, setPending] = React.useState<"allow" | "deny" | null>(null);
  const [failed, setFailed] = React.useState(false);

  async function answer(accept: boolean) {
    setPending(accept ? "allow" : "deny");
    setFailed(false);
    try {
      const response = await fetch("/api/auth/oauth2/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept, oauth_query: window.location.search.slice(1) }),
      });
      const body = (await response.json().catch(() => null)) as { url?: string } | null;
      if (response.ok && body?.url) {
        window.location.assign(body.url);
        return;
      }
    } catch {
      // Shown below, like a refused request.
    }
    setFailed(true);
    setPending(null);
  }

  if (demo) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className={AUTH_TITLE}>{tr("La demo non si può collegare")}</h1>
        <p className="text-text-2">{tr("Esci dalla demo e accedi con il tuo account per collegare un'app.")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className={AUTH_TITLE}>{tr("{0} vuole leggere i tuoi dati", { 0: appName })}</h1>
        <p className="break-words text-text-2">{tr("Account: {0}. Dopo la risposta torni a {1}.", { 0: email, 1: returnHost })}</p>
      </div>

      <ul className="flex flex-col gap-3 text-sm">
        {[
          tr("Può leggere patrimonio, conti, spese, budget e investimenti."),
          tr("Non può modificare, spostare o cancellare niente."),
          tr("Puoi scollegarla quando vuoi da Impostazioni."),
        ].map((line) => (
          <li key={line} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-pos" aria-hidden="true" />
            {line}
          </li>
        ))}
      </ul>

      <p className="text-sm text-text-2">{tr("Consenti solo se hai chiesto tu questo collegamento. I dati letti passano a questa app e seguono la sua informativa sulla privacy.")}</p>

      {failed && (
        <p className="rounded-lg bg-neg-soft p-3 text-sm text-neg" role="alert">{tr("Richiesta scaduta o non valida. Torna all'app e ricomincia il collegamento.")}</p>
      )}

      <div className="flex flex-col gap-3">
        <Button type="button" className="h-11 w-full rounded-full text-base" disabled={pending !== null} onClick={() => void answer(true)}>
          {pending === "allow" && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          {tr("Consenti la lettura")}
        </Button>
        <Button type="button" variant="outline" className="h-11 w-full rounded-full" disabled={pending !== null} onClick={() => void answer(false)}>
          {pending === "deny" && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          {tr("Rifiuta")}
        </Button>
      </div>
    </div>
  );
}
