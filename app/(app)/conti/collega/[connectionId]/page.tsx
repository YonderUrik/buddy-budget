"use client";
import { useLocalization } from "@/lib/localization/provider";

/**
 * Accounts found after a GoCardless consent: new accounts or relinking existing ones. A renewal relinks the accounts
 * already synced from that bank by itself when every one is recognised (`renewal.automatic`), otherwise it opens with
 * them selected and pointed at the account they replace, so a renewal never creates a second account by default.
 */

import * as React from "react";
import { toast } from "sonner";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConnectionAccountsQuery, useFinalizeConnectionMutation } from "@/lib/queries/gocardless";
import type { ConnectionAccountsResponse } from "@/lib/queries/gocardless";
import type { FinalizeSelectionInput } from "@/lib/validation/gocardless";
import { PAGE_TITLE } from "@/components/domain/shared";

const NEW_ACCOUNT_VALUE = "__new__";
const CONFIRM_LABEL = "Conferma";
const CONFIRM_PENDING_LABEL = "Avvio…";
const RENEWED_TOAST = "Collegamento rinnovato";

type Selections = FinalizeSelectionInput["selections"];

/** The relinks of a renewal plan, as the finalize route expects them. */
function renewalSelections(data: ConnectionAccountsResponse): Selections {
  return data.renewal.matches.map((match) => {
    const details = data.externalAccounts.find((account) => account.externalAccountId === match.externalAccountId)?.details;
    return {
      externalAccountId: match.externalAccountId,
      name: details?.name ?? details?.iban ?? "Conto collegato",
      type: "Conto corrente",
      mode: "existing" as const,
      existingAccountId: match.accountId,
    };
  });
}

export default function CollegaBancaPage() {
  const { t: tr } = useLocalization();
  const { connectionId } = useParams<{ connectionId: string }>();
  const router = useRouter();
  const { data, isLoading, isError } = useConnectionAccountsQuery(connectionId);
  const finalize = useFinalizeConnectionMutation(connectionId);

  const [selected, setSelected] = React.useState<Record<string, boolean>>({});
  const [targets, setTargets] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [automaticFailed, setAutomaticFailed] = React.useState(false);
  const started = React.useRef(false);
  const matchFor = (externalAccountId: string) => data?.renewal.matches.find((match) => match.externalAccountId === externalAccountId);
  // A recognised account starts selected and pointed at the account it replaces; the user's own choice wins.
  const isSelected = (externalAccountId: string) => selected[externalAccountId] ?? matchFor(externalAccountId) !== undefined;
  const targetOf = (externalAccountId: string) => targets[externalAccountId] ?? matchFor(externalAccountId)?.accountId ?? NEW_ACCOUNT_VALUE;
  const renewingByItself = data?.renewal.automatic === true && !automaticFailed;

  function submit(selections: Selections, isAutomatic: boolean) {
    const renewed = selections.some((selection) => selection.mode === "existing");
    finalize.mutate(
      { selections, automatic: isAutomatic },
      {
        onSuccess: () => {
          if (renewed) toast.success(tr(RENEWED_TOAST));
          router.push("/liquidita/conti");
        },
        onError: (mutationError) => {
          setError(mutationError.message);
          if (isAutomatic) setAutomaticFailed(true);
        },
      }
    );
  }

  // A renewal recognised in full goes through on its own, once per visit.
  React.useEffect(() => {
    if (!data?.renewal.automatic || started.current) return;
    started.current = true;
    submit(renewalSelections(data), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the accounts arrive
  }, [data]);

  function handleConfirm() {
    setError(null);
    const selections: FinalizeSelectionInput["selections"] = (data?.externalAccounts ?? [])
      .filter((account) => isSelected(account.externalAccountId))
      .map((account) => {
        const target = targetOf(account.externalAccountId);
        return target === NEW_ACCOUNT_VALUE
          ? {
              externalAccountId: account.externalAccountId,
              name: account.details.name ?? account.details.iban ?? "Conto collegato",
              type: "Conto corrente",
              mode: "new" as const,
            }
          : {
              externalAccountId: account.externalAccountId,
              name: account.details.name ?? "Conto collegato",
              type: "Conto corrente",
              mode: "existing" as const,
              existingAccountId: target,
            };
      });

    if (selections.length === 0) {
      setError(tr("Seleziona almeno un conto da importare"));
      return;
    }

    submit(selections, false);
  }

  if (isLoading) return <p className="p-6 text-sm text-muted-foreground">{tr("Caricamento conti trovati…")}</p>;
  if (renewingByItself) return <p className="p-6 text-sm text-muted-foreground">{tr("Rinnovo il collegamento dei tuoi conti…")}</p>;
  if (isError || !data) {
    return <p className="p-6 text-sm text-destructive">{tr("Impossibile caricare i conti trovati.")}</p>;
  }
  if (data.externalAccounts.length === 0) {
    return (
      <p className="p-6 text-sm text-muted-foreground">{tr("La banca non ha condiviso nessun conto. Riprova il collegamento se pensi sia un errore.")}</p>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 p-4 sm:p-6">
      <h1 className={PAGE_TITLE}>{tr("Conti trovati")}</h1>
      <p className="text-sm text-muted-foreground">
        {data.renewal.matches.length > 0
          ? tr("Abbiamo riconosciuto i conti che avevi già: conferma per rinnovarne il collegamento, i loro movimenti restano dove sono.")
          : tr("Seleziona quali conti importare. Puoi crearne di nuovi o ricollegarli a un conto già esistente.")}
      </p>

      <div className="flex flex-col gap-3">
        {data.externalAccounts.map((account) => (
          <div
            key={account.externalAccountId}
            className="flex flex-col gap-3 rounded-xl bg-muted/50 p-3 sm:flex-row sm:items-center"
          >
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
              <Checkbox
                checked={isSelected(account.externalAccountId)}
                onCheckedChange={(checked) =>
                  setSelected((prev) => ({ ...prev, [account.externalAccountId]: checked === true }))
                }
              />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-medium break-words text-foreground">
                  {account.details.name ?? account.details.iban ?? account.externalAccountId}
                </span>
                {account.details.iban && (
                  <span className="text-xs break-all text-muted-foreground tabular-nums">
                    {account.details.iban}
                  </span>
                )}
              </span>
            </label>
            <Select
              value={targetOf(account.externalAccountId)}
              onValueChange={(value) =>
                setTargets((prev) => ({ ...prev, [account.externalAccountId]: value as string }))
              }
            >
              <SelectTrigger className="w-full min-w-0 sm:w-56">
                <SelectValue>
                  {(value: string) =>
                    value === NEW_ACCOUNT_VALUE
                      ? tr("Crea nuovo conto")
                      : tr("Ricollega a \"{0}\"", { 0: data.existingAutoAccounts.find((existing) => existing.id === value)?.name ?? "" })
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NEW_ACCOUNT_VALUE}>{tr("Crea nuovo conto")}</SelectItem>
                {data.existingAutoAccounts.map((existing) => (
                  <SelectItem key={existing.id} value={existing.id}>{tr("Ricollega a \"")}{existing.name}{tr("\"")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>

      <Button onClick={handleConfirm} disabled={finalize.isPending}>
        {finalize.isPending ? CONFIRM_PENDING_LABEL : CONFIRM_LABEL}
      </Button>
      {error && <p className="text-sm text-destructive">{tr(error)}</p>}
    </div>
  );
}
