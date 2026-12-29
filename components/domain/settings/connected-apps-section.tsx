"use client";

/** AI applications the user allowed to read or change their data, with the address to connect a new one. */

import * as React from "react";
import { Loader2, Plug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadError } from "@/components/domain/shared";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import { MCP_PATH } from "@/lib/mcp/paths";
import { useConnectedAppsQuery, useDisconnectAppMutation } from "@/lib/queries/user-settings";
import { SettingsSection } from "./settings-section";

const noSubscription = () => () => {};

export function ConnectedAppsSection() {
  const { t: tr, locale } = useLocalization();
  const { formatLongDate } = localizedFormats(locale);
  const { data: apps, isLoading, isError, refetch } = useConnectedAppsQuery();
  const disconnect = useDisconnectAppMutation();
  const origin = React.useSyncExternalStore(noSubscription, () => window.location.origin, () => "");

  return (
    <SettingsSection
      id="impostazioni-app-collegate"
      title={tr("App AI collegate")}
      icon={Plug}
      description={tr("App come Claude che possono leggere i tuoi dati e, solo se lo consenti, modificarli. Per collegarne una, aggiungi questo indirizzo tra i suoi connettori. Per cambiare il permesso, scollegala e collegala di nuovo.")}
    >
      <code className="w-fit max-w-full select-all break-all rounded-lg bg-muted px-3 py-2 text-xs">{`${origin}${MCP_PATH}`}</code>
      {isLoading ? (
        <div className="h-14 animate-pulse rounded-lg bg-muted" aria-busy="true" />
      ) : isError ? (
        <LoadError message={tr("Impossibile caricare le app collegate.")} onRetry={() => refetch()} />
      ) : !apps?.length ? (
        <p className="text-sm text-muted-foreground">{tr("Nessuna app collegata.")}</p>
      ) : (
        <ul className="flex flex-col">
          {apps.map((app) => (
            <li key={app.clientId} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{app.name}</p>
                <p className="text-xs text-muted-foreground">
                  {app.canWrite ? tr("Lettura e modifiche") : tr("Solo lettura")} · {tr("Collegata il {0}", { 0: formatLongDate(new Date(app.connectedAt)) })}
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => disconnect.mutate(app.clientId)} disabled={disconnect.isPending}>
                {disconnect.isPending && disconnect.variables === app.clientId && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {tr("Scollega")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {disconnect.isError && <p className="text-sm text-neg" role="alert">{tr(disconnect.error.message)}</p>}
    </SettingsSection>
  );
}
