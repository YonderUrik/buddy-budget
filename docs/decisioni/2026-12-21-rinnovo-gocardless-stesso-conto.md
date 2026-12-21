# Renewing a bank consent keeps the same account

Data: 2026-12-21

Renewing a GoCardless consent went through «Conti trovati» with «Crea nuovo conto» preselected, so a renewal created a second account next to the old one (Daniele, renewing his own consent). Now the server pairs the shared accounts with the accounts already synced from that bank (same account id, then IBAN, then the bank's name, last "one left"), and when every one is recognised the page relinks them by itself; otherwise it opens with the pairs ticked. Finalize never creates a second account for an external account already linked to the connection, and the sync drops transactions already stored under the ids of the old consent (same date, amount and raw text), so a new account id does not bring the history in twice. No migration. Living doc §4.2–4.3 of `docs/architecture/bank-sync-and-imports.md`.

Open: an account renamed by the user, whose old consent has already expired and whose bank changed the account id, is only suggested ("one left"), not relinked by itself. Not tried against the real GoCardless (the sandbox cannot reach it): whether a renewal keeps the account id is not documented.
