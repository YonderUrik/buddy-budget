# Panoramica: one chart, then the sections you choose

Data: 2026-12-31

Panoramica said too much at once and its chart needed a hover to be read. Mario and Daniele chose, after prototypes:

- **Chart** (option D of five): one line per kind of money (accounts, investments, pension, debts) plus the net in black, with name and today's figure at the end of each line. No legend toggles, and pension always counts. «Totale» shows the net alone.
- **Page**: by default only the chart, the month's spending against the average, investments with their return, and accounts.
- **«Personalizza»** (option C of three): a side panel with switches, arrows and drag, live on the page; a bottom sheet on the phone. The chart always stays.
- **The sidebar carries only the menu and the account.** Due dates, FIRE and watchlist became sections of Panoramica; the «Oggi» figure and the per-device module switches are gone. The eye that hides amounts moved to the account card.
- **Saved on the account** (`auth_user.overview_sections`, migration 0058), not per device, because the page is the same on phone and computer. `null` means never touched, so the default can change later.

Not done: the mobile `/api/overview` keeps its shape until the native apps follow; device choices made for the old sidebar modules are not carried over. Details: `docs/architecture/overview.md` §4.21, `docs/architecture/net-worth.md` §4.9.
