"use client";

/** «Conti»: the balance of every account; a broker's cash is not here, it is in its broker's row of «Investimenti». */

import { AccountAvatar } from "@/components/domain/accounts";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import type { AccountColor, AccountIcon } from "@/lib/validation/accounts";
import { SectionCard, SectionEmpty } from "./section-card";

/** Accounts listed before the link to all of them. */
export const OVERVIEW_ACCOUNTS_LIMIT = 6;

export interface OverviewAccount {
  id: string;
  name: string;
  color: AccountColor;
  icon: AccountIcon;
  balance: number;
  /** One line on how fresh the balance is, already translated. */
  status: string;
}

export interface AccountsSectionProps {
  accounts: OverviewAccount[];
  currency: string;
  href?: string;
  newHref?: string;
  onLinkClick?: () => void;
}

export function AccountsSection({ accounts, currency, href = "/liquidita/conti", newHref = "/liquidita/conti?nuovo=1", onLinkClick }: AccountsSectionProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const money = (value: number) => formatCurrency(value, currency, { maximumFractionDigits: 0 });
  if (accounts.length === 0) {
    return (
      <SectionCard id="overview-accounts" title="Conti">
        <SectionEmpty text={tr("Aggiungi un conto per vedere qui il suo saldo.")} href={newHref} linkLabel={tr("Aggiungi un conto")} onLinkClick={onLinkClick} />
      </SectionCard>
    );
  }
  const more = accounts.length - OVERVIEW_ACCOUNTS_LIMIT;
  return (
    <SectionCard id="overview-accounts" title="Conti" href={href} linkLabel="Tutti i conti" onLinkClick={onLinkClick}>
      <p className="font-heading text-3xl font-medium tabular-nums">{money(accounts.reduce((sum, a) => sum + a.balance, 0))}</p>
      <ul>
        {accounts.slice(0, OVERVIEW_ACCOUNTS_LIMIT).map((account) => (
          <li key={account.id} className="flex items-center gap-3 py-2.5">
            <AccountAvatar color={account.color} icon={account.icon} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{account.name}</span>
              <span className="block truncate text-sm text-text-2">{account.status}</span>
            </span>
            <span className="shrink-0 font-heading font-medium tabular-nums">{money(account.balance)}</span>
          </li>
        ))}
      </ul>
      {more > 0 ? <p className="text-sm text-text-2">{more === 1 ? tr("e un altro conto") : tr("e altri {0} conti", { 0: more })}</p> : null}
    </SectionCard>
  );
}
