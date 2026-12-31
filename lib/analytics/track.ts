import type { CategoryType } from "@/lib/categories/groups";
import type { InvestmentTransactionType } from "@/lib/db/schema/investments";
import type { SupportedCurrency } from "@/lib/validation/currency";
import type { OverviewSectionId } from "@/lib/overview/sections";
import type { ReportErrorArea, ReportSource } from "@/lib/support/constants";
import type { GoalKind } from "@/lib/goals/constants";
import type { Attribution } from "./attribution";
import type { WelcomeItemKind } from "@/lib/welcome/types";
import type { SingleSuggestionStatus } from "@/lib/categorization/ai/single-suggestion";
import type { QuickAddActionId, QuickAddArea, QuickAddSource } from "@/lib/quick-add/actions";
import type { Language } from "@/lib/localization/config";

/** Percorsi a passi tracciati da `form_step_completed` / `form_step_back`. */
export type FormFlow = "onboarding" | "account_manual" | "transaction" | "operation" | "debt_add" | "pension_fund" | "personal_import" | "goal";
/** Screens whose period selector offers a custom range, for the calendar events. */
export type PeriodSurface = "investimenti" | "performance" | "analitiche";
/** Sezioni con più viste, per gli eventi del selettore delle viste su telefono. */
/** Where the detail of a transaction was opened from. */
export type TransactionDetailSource = "movimenti" | "categorizza" | "abbonamenti" | "esercente" | "cerca";

export type SectionViewsKey = "liquidita" | "investimenti" | "pensione" | "analitiche";

/**
 * Eventi di prodotto inviati a Umami, con props solo categoriche o conteggi: mai importi,
 * nomi, descrizioni o id. Aggiungere un evento qui prima di usarlo (il tipo è chiuso di proposito).
 */
import type { SearchGroupId } from "@/lib/search/types";
import type { CommandKind, CommandSource } from "@/lib/commands/types";
import type { DataQuestion } from "@/lib/commands/question";
import type { AnalysisGroupBy, AnalysisMeasure } from "@/lib/commands/analysis";

type DataQuestionKind = DataQuestion["kind"];

export interface ProductEvents {
  /** An AI application connected through MCP, with the access the user chose. */
  connected_app_allowed: { access: "read" | "write" };
  trade_republic_login_started: undefined;
  trade_republic_connected: undefined;
  /** Interactive Brokers connected through the Flex Web Service (token + query id); `reconnected` replaced a token. */
  ibkr_flex_connected: { reconnected: boolean };
  /** A connect attempt refused, by closed reason (`IbkrFlexConnectionError`). */
  ibkr_flex_connect_failed: { reason: string };
  ibkr_flex_sync_started: undefined;
  ibkr_flex_disconnected: undefined;
  financial_sale_simulated: { country: "DE" };
  financial_plan_saved: { country: "DE"; section: "tax" | "income" | "pension" | "retirement" };
  /** Segnalazione inviata da «Aiuto e segnalazioni»; `withContext`: l'utente ha lasciato il contesto tecnico allegato. */
  support_report_sent: { kind: "problema" | "domanda" | "idea"; withContext: boolean; source: ReportSource; area?: ReportErrorArea };
  /** Apertura del foglio «Scrivici» (pulsante fisso o link sotto un errore), anche se poi non si invia. */
  support_sheet_opened: { source: Exclude<ReportSource, "pagina">; area?: ReportErrorArea };
  /** Clic su un collegamento esterno di «Aiuto» (GitHub, novità, sicurezza). */
  support_link_opened: { link: "issue" | "issue_aperte" | "novita" | "sicurezza" | "repo" | "stato" };
  /** Domanda aperta tra le risposte rapide di «Aiuto». */
  support_faq_opened: { id: string };
  /** Upload sent; `files`: how many files of the same bank went together. */
  personal_csv_requested: { reuse: boolean; files?: number };
  /** File già importato: rifiutato al caricamento (stesso file) o, dopo l'analisi, senza nessun movimento nuovo. */
  personal_csv_already_imported: { stage: "caricamento" | "analisi" };
  investments_import_ai_fallback: Record<string, never>;
  personal_csv_deleted: { cash: number; investments: number };
  /** Import finished while the receipt was open; `rows`: movements and operations added. */
  personal_csv_imported: { rows: number; skipped?: number; bankCategorized?: number };
  /** Import failed after every automatic attempt, seen while the receipt was open. */
  personal_csv_failed: Record<string, never>;
  /** Azione scelta nella schermata «File ricevuto» dell'import personale. */
  personal_csv_receipt_action: { action: "lista" | "altro_file" | "vai_ai_dati" };
  investment_dividends_details_opened: { source: "portfolio" | "year" | "instrument" };
  /** Fetta della torta "Dove sta il patrimonio" bloccata con un clic (solo la classe di asset). */
  overview_composition_slice_selected: { assetClass: "liquidita" | "investimenti" | "previdenza" };
  investment_chart_period_changed: { period: "1mese" | "3mesi" | "1anno" | "max" | "ytd" | "custom" };
  /** Interruttore «Rimetti costi/imposte nel portafoglio» in Investimenti; `reinvested`: acceso o spento. */
  investment_reinvest_toggled: { kind: "costi" | "imposte"; reinvested: boolean };
  /** Performance measured on the securities or on the own capital (margin loan and interest included). */
  investment_return_basis_changed: { basis: "titoli" | "capitale" };
  /** Maintenance margin of the leverage card's estimate changed, in whole percent. */
  investment_margin_estimate_changed: { maintenance: number };
  /** Details of the leverage strip opened from Investimenti › Portafoglio. */
  investment_leverage_details_opened: Record<string, never>;
  investment_title_searched: { type: "etf" | "azione" | "obbligazione" | "fondo" | "crypto" | "etc" };
  /**
   * Action of a «Primi passi» step pressed; `placement`: the big «next step» block in Panoramica, the list under it, or
   * the «done, next» toast shown elsewhere in the app.
   */
  start_step_clicked: { step: "conto" | "import" | "budget" | "investimento" | "debito" | "pensione" | "obiettivo"; placement?: "hero" | "list" | "toast" };
  /** A step of the user's checklist became done (seen by the app, once per step and device). */
  start_step_completed: { step: "conto" | "import" | "budget" | "investimento" | "debito" | "pensione" | "obiettivo" };
  /** «Cosa vuoi tenere sotto controllo?» answered at the end of onboarding; `count` 0 = skipped (default steps). */
  onboarding_focus_chosen: { count: number; spese: boolean; investimenti: boolean; debiti: boolean; pensione: boolean };
  /** The same choice changed later from the checklist's «Cambia». */
  start_focus_changed: { count: number };
  /** A first step skipped («Non mi serve») or brought back from the list. */
  start_step_skipped: { step: "import" | "budget" | "investimento" | "debito" | "pensione" | "obiettivo"; skipped: boolean };
  /** Action pressed in the «no account yet» state of a Liquidità tab (`area`). */
  empty_state_action_clicked: { area: "movimenti" | "analisi" | "budget" | "abbonamenti"; action: "conto" | "import" };
  /** Checklist closed; `done`: how many of the user's steps were already done. */
  start_checklist_dismissed: { done: number };
  start_checklist_reopened: undefined;
  /** Tutti i passi fatti, registrato una sola volta per utente. */
  start_checklist_completed: undefined;
  /** «Dall'ultima visita» label shown beside the Panoramica date; counts of what happened and of what waits for the user. */
  welcome_summary_shown: { happened: number; waiting: number };
  /** The label tapped: the summary opened (same counts). */
  welcome_summary_opened: { happened: number; waiting: number };
  /** A line's button pressed in the opened summary (`item`: the line it leads to). */
  welcome_summary_item_clicked: { item: WelcomeItemKind };
  /** «Esplora con dati d'esempio» avviato. */
  demo_started: undefined;
  /** Dati d'esempio azzerati; `from`: banner sempre visibile o Panoramica. */
  demo_cleared: { from: "banner" | "panoramica" };
  /** Public demo (`/demo`) opened, once per browser session; `language` and `country` are the demo's. */
  public_demo_viewed: { language: Language; country: "IT" | "DE" | "OTHER" };
  /** «Crea il tuo account» pressed in the public demo's strip. */
  public_demo_signup_clicked: { language: Language; country: "IT" | "DE" | "OTHER" };
  /** Country or language changed in the public demo's footer (`changed`); `language` and `country` are the new ones. */
  public_demo_profile_changed: { changed: "country" | "language"; language: Language; country: "IT" | "DE" | "OTHER" };
  /** `languageKept`: the language proposed on arrival (picked on the sign-in page or detected from the browser) was not changed. */
  /** `source`/`medium`/`campaign`/`content`: the campaign the visitor arrived from (slugs from `utm_*`), when the link carried one. */
  /** `country`: product rules chosen (`OTHER` = a country without local rules yet); `countryKept`: the country proposed from the visitor's location was not changed. */
  onboarding_completed: { currency: SupportedCurrency; language: Language; languageKept: boolean; country: "IT" | "DE" | "OTHER"; countryKept: boolean } & Attribution;
  /** Foglio «Personalizza» aperto nel passo «Categorie» dell'onboarding. */
  onboarding_categories_opened: undefined;
  /**
   * Categorie scelte nell'onboarding (alla fine dell'onboarding): `customized` false = confermata la proposta;
   * conteggi di categorie attive, tolte, rinominate, facoltative accese e aggiunte a mano.
   */
  onboarding_categories_chosen: { customized: boolean; active: number; removed: number; renamed: number; optionalAdded: number; custom: number };
  account_created: undefined;
  /** Monthly budget of a category saved (created or changed) from the category's detail window. */
  budget_set: undefined;
  /** Monthly budget of a category removed (field emptied in the category's detail window). */
  budget_removed: undefined;
  /** Budgets created from the app's proposals («Usa questi budget»): how many, and how many with an amount changed by hand. */
  budget_proposals_accepted: { count: number; changed: number };
  /** «Porta l'avanzo al mese dopo» switched on or off on a budget. */
  budget_rollover_toggled: { enabled: boolean };
  /** A different amount for one month only set (or removed, back to the usual one). */
  budget_single_month_set: { removed: boolean };
  bank_connect_started: undefined;
  bank_connect_completed: { accounts: number };
  /** «Collega la tua banca» shown as unavailable in the «Nuovo conto» dialog (once per opening); `reason`: closed for now («In arrivo»), spots gone or one bank per person. */
  bank_connect_unavailable_seen: { reason: "paused" | "user_limit" | "user_attempts" | "global_limit" | "provider_limit" };
  /** «Tienimi aggiornato» pressed while new bank connections are closed: how many people want the feature. */
  bank_connect_interest_registered: undefined;
  /** «Non avvisarmi più»: the request above withdrawn. */
  bank_connect_interest_withdrawn: undefined;
  account_sync_manual: undefined;
  /** Modifica di un conto dalla finestra dei dettagli; `field`: cosa è cambiato, `kind`: conto manuale o collegato alla banca. */
  account_updated: { field: "name" | "type" | "balance" | "appearance"; kind: "manuale" | "collegato" };
  /** Eliminazione di un conto manuale o scollegamento di uno collegato. */
  account_removed: { kind: "manuale" | "collegato" };
  /** Apertura dei dettagli di un conto dalla lista (serve a capire se la riga cliccabile viene usata). */
  account_details_opened: { kind: "manuale" | "collegato" };
  /** Scelta nel dialog «Nuovo conto»: quale strada prende l'utente. */
  account_add_path_chosen: { path: "banca" | "manuale" | "importa" };
  bank_provider_chosen: { provider: "trade-republic" | "interactive-brokers" };
  /** Un passo di un form a passi è stato completato (`step` parte da 1): serve a vedere dove ci si ferma. */
  form_step_completed: { flow: FormFlow; step: number };
  /** «Indietro» in un form a passi, dal passo `step` (parte da 1). */
  form_step_back: { flow: FormFlow; step: number };
  /** Clic su "Rinnova"/"Riconnetti" per un collegamento bancario; `source`: dove (banner in Conti, riga del conto, link dell'email, banner in Panoramica). */
  bank_renew_started: { source: "banner" | "row" | "email" | "panoramica" | "sidebar" };
  /** A renewed consent relinked the accounts already synced from that bank: by itself (`automatic`) or after the selection. */
  bank_renew_completed: { accounts: number; automatic: boolean };
  transaction_added: { direction: "entrata" | "uscita" };
  transaction_category_changed: { source: "row" | "categorizza" };
  categorization_applied: { groups: number };
  categorization_rule_saved: { matchType: "merchant" | "contains"; applied: number };
  transaction_split: undefined;
  /** Dettaglio di un movimento aperto; `from`: dove (elenco Movimenti, Categorizza, un abbonamento, un altro movimento dello stesso esercente). */
  transaction_detail_opened: { from: TransactionDetailSource };
  /** Nota di un movimento salvata; `cleared`: la nota è stata tolta. */
  transaction_note_saved: { cleared: boolean };
  /** Movimento aggiunto a mano eliminato. */
  transaction_deleted: undefined;
  /** «Chiedi all'AI» nel dettaglio di un movimento; `outcome`: risposta (ok) o perché non c'è (spento, trasferimento, limite, errore). */
  transaction_ai_asked: { outcome: SingleSuggestionStatus };
  /** Categoria proposta dall'AI per un movimento usata con «Usa questa». */
  transaction_ai_used: undefined;
  /** Su telefono: foglio delle viste aperto toccando il titolo della sezione. */
  section_views_opened: { section: SectionViewsKey };
  /** Su telefono: vista scelta dal foglio aperto dal titolo (diversa da quella corrente). */
  section_view_chosen: { section: SectionViewsKey };
  /** Scheda di Liquidità aperta (sostituisce Conti e Movimenti dal 2026-10-08); `tab`: quale. */
  liquidity_tab_viewed: { tab: "movimenti" | "analisi" | "budget" | "conti" | "abbonamenti" | "categorie" | "regole" };
  /** Analisi › «Dove vanno i soldi» switched between the groups ring and the money-flow picture. */
  liquidity_spend_view_changed: { view: "gruppi" | "percorso" };
  /** Phone money-flow picture: a spending group opened into its categories. */
  liquidity_flow_group_opened: { group: "dovuta" | "voluta" | "futuro" | "saltuaria" };
  liquidity_flow_movements_opened: { scope: "group" | "income" | "source" | "expense" };
  /** Movimenti loaded an older year on demand; `yearsBack` counts years before the default window. */
  transactions_older_loaded: { yearsBack: number };
  /** Conto scelto come filtro dai chip di Liquidità; `scope`: un conto o tutti. */
  liquidity_account_filtered: { scope: "conto" | "tutti" };
  /** Categoria cambiata dall'icona del movimento; `remembered`: l'utente ha chiesto di ricordarla con una regola. */
  liquidity_category_remembered: { remembered: boolean };
  /** Scelta su un abbonamento: confermato, escluso («non è un abbonamento»), terminato o rimesso tra i rilevati; `origin`: rilevato o aggiunto a mano. */
  subscription_decided: { decision: "confermato" | "escluso" | "terminato" | "ripristinato"; origin: "rilevato" | "manuale" };
  subscription_added: { cadence: "settimanale" | "mensile" | "trimestrale" | "semestrale" | "annuale" };
  subscription_updated: undefined;
  subscription_removed: undefined;
  /** Obiettivo di risparmio creato; `sources`: quante parti di conti e titoli, `dated`: ha una data. */
  goal_created: { kind: GoalKind; sources: number; dated: boolean };
  goal_updated: { kind: GoalKind; sources: number };
  goal_deleted: { kind: GoalKind };
  /** Segnato come raggiunto (`achieved: true`) o rimesso tra quelli aperti. */
  goal_achieved: { kind: GoalKind; achieved: boolean };
  goal_reordered: { count: number };
  /** Da dove si è aperta la vista Obiettivi: Panoramica, novità, email o Analitiche. */
  goals_opened: { from: "panoramica" | "novita" | "email" | "analitiche" };
  /** Dettaglio di un abbonamento aperto dalla lista; `decision`: lo stato in cui era. */
  subscription_details_opened: { decision: "da-confermare" | "confermato" | "escluso" | "terminato" };
  category_created: { group: CategoryType };
  pwa_installed: undefined;
  instrument_added: { source: "yahoo" | "coingecko" | "isin" | "manuale" };
  investment_operation_added: { type: InvestmentTransactionType };
  investment_operation_updated: { type: InvestmentTransactionType };
  /** `imported`: the operation came from a broker statement or connection (later imports leave it out). */
  investment_operation_deleted: { type: InvestmentTransactionType; imported: boolean };
  debt_added: { startMode: "nuovo" | "origine" | "fotografia" };
  debt_event_added: { type: "payment" | "rate_change" | "balance_correction" | "early_repayment" };
  /** Scelta di un'ipotesi nel foglio "E se…" di un debito (`kind`: quale). */
  debt_simulation_opened: { kind: "extra" | "estinzione" | "surroga" };
  /** Primo uso dello slider "Come uscirne prima" nella panoramica dei debiti. */
  debt_exit_plan_used: undefined;
  /** `filter`: quali filtri erano attivi quando l'utente ha collegato la transazione alla rata. */
  debt_installment_transaction_linked: { filter: "nessuno" | "testo" | "categoria" | "entrambi" };
  pension_fund_added: undefined;
  pension_fund_updated: undefined;
  pension_fund_deleted: undefined;
  /** `existing`: quante fotografie aveva già il fondo (0 = la prima). */
  pension_snapshot_saved: { existing: number };
  pension_snapshot_deleted: undefined;
  /** Import di fotografie da file: righe aggiunte e aggiornate, e `format` del file (csv, xlsx o testo incollato). */
  pension_snapshots_imported: { created: number; updated: number; format: "csv" | "xlsx" | "incollato" };
  /** Simulazione locale dell'aliquota in uscita (chip trascinato o mosso da tastiera); `years`: anni di partecipazione simulati. */
  pension_rate_simulated: { years: number };
  investment_broker_filter_changed: { action: "toggle" | "all"; selected?: number };
  investment_benchmark_set: undefined;
  /** «Confronta con un indice»: which common index was picked, `other` from the search, `none` when removed. */
  investment_benchmark_chosen: { choice: "sp500" | "msci-world" | "ftse-all-world" | "nasdaq-100" | "other" | "none" };
  investment_targets_set: { instruments: number };
  instrument_breakdown_saved: undefined;
  investment_tax_regime_set: { regime: "amministrato" | "dichiarativo" };
  instrument_settings_saved: undefined;
  /** Strumento importato (solo ISIN, prezzi manuali) collegato a una quotazione con prezzi automatici. */
  instrument_quotation_linked: undefined;
  tax_carryforward_added: undefined;
  investment_dividend_dismissed: undefined;
  title_watched: undefined;
  price_alert_created: { direction: "sopra" | "sotto" };
  title_commentary_requested: undefined;
  /** Popover «come si calcola» di un indicatore nella pagina titolo; `indicator`: chiave statica (pe, roe, ter...). */
  title_indicator_opened: { indicator: string };
  /** `format`: id del formato riconosciuto (`IMPORT_PRESETS`) o `personalizzato`. */
  investments_import_reset: { operations: number; statements: number };
  investments_import_deleted: { statements: number; operations: number };
  investments_imported: { operations: number; format: string };
  /** File letto nel primo passo dell'import. `provider`: formato (`interactive-brokers`, `yahoo-portfolio`, `generic`); `chosen`: scelto a mano o riconosciuto dal file. */
  investments_import_file_read: { provider: string; chosen: boolean };
  /** `from`: dove si è cliccato per aprire la categorizzazione dall'avviso in Panoramica. */
  attention_link_clicked: { from: "home" };
  /** View of the Panoramica chart changed: one line per type or the net worth alone. */
  net_worth_view_changed: { view: "tipo" | "totale" };
  /** Link followed from a section of the Panoramica. */
  overview_section_clicked: { section: OverviewSectionId };
  /** «Personalizza» opened in the Panoramica; `from`: the page button or a link (news item, Impostazioni). */
  overview_customise_opened: { from: "pagina" | "link" };
  /** A section of the Panoramica added, removed or moved and saved on the account; `count`: sections on the page afterwards. */
  overview_section_changed: { section: OverviewSectionId; action: "aggiunta" | "tolta" | "spostata"; count: number };
  /** Panoramica put back to the default sections. */
  overview_sections_reset: undefined;
  /** `context`: onboarding (nuovo account) o aggiornamento (nuova versione dei documenti per un utente esistente). */
  terms_accepted: { context: "onboarding" | "aggiornamento" };
  /** Clic su una richiesta privacy (apre la bozza di email al titolare); `type`: quale diritto. */
  privacy_request_started: { type: "rettifica" | "limitazione" | "opposizione" | "accesso" };
  /** Clic dal logo o dal link "Torna al sito" delle pagine di accesso verso la landing; `from`: quale dei due. */
  landing_link_clicked: { from: "logo" | "back_link" | "security" | "source" | "help" };
  /** Pagina di Analitiche aperta (sostituisce le sei schede, dal 2026-10-04). */
  analytics_page_viewed: undefined;
  /** Scheda di risposta scelta (sostituisce l'indice delle domande); `view`: quale. */
  analytics_view_selected: { view: "dove-sono" | "quando" | "reggera" | "costi" };
  /** Un cursore «e se…» lasciato; `field`: quale ipotesi. */
  analytics_scenario_changed: { field: "annualSavings" | "annualSpending" | "expectedReturn" | "withdrawalRate" };
  /** Rendimento atteso passato dallo storico a un valore scelto a mano o viceversa; `source`: quello nuovo. */
  analytics_return_source_changed: { source: "storico" | "manuale" };
  /** Origine del rendimento atteso mostrato all'apertura di Analitiche (una volta per visita): storico (con il periodo scelto), valore prudente o scelto a mano. */
  analytics_return_source_shown: { source: "storico-24" | "storico-12" | "storico-personalizzato" | "prudente" | "manuale" };
  /** Calendar of the shared period selector opened; `surface`: which screen. */
  period_calendar_opened: { surface: PeriodSurface };
  /** Custom range applied from that calendar; `span`: its length in days or months (a count, never the dates). */
  period_range_applied: { surface: PeriodSurface; granularity: "day" | "month"; span: number };
  /** Periodo dei dati di Analitiche cambiato; `period`: quello nuovo. */
  analytics_period_changed: { period: "ultimi-12" | "ultimi-24" | "personalizzato" };
  /** Spesa o risparmio scritti a mano riportati al dato dei movimenti; `field`: quale. */
  analytics_figure_reset_to_data: { field: "annualSavings" | "annualSpending" };
  /** Origine di spesa e risparmio all'apertura di Analitiche (una volta per visita): dai movimenti, scritti a mano o mancanti. */
  analytics_cashflow_source_shown: { spending: "dati" | "ipotesi" | "manca"; savings: "dati" | "ipotesi" | "manca" };
  /** Cursori riportati alle ipotesi salvate. */
  analytics_scenario_reset: undefined;
  /** Valori dei cursori salvati come ipotesi; `fields`: quanti. */
  analytics_scenario_saved: { fields: number };
  /** Apertura/chiusura di «Per esperti» di una domanda. */
  analytics_expert_toggled: { question: "dove-sono" | "quando" | "reggera" | "costi"; state: "aperta" | "chiusa" };
  /** «Il tuo traguardo» aperto; `from`: da dove (oggi solo dai Primi passi della Panoramica). */
  analytics_goal_opened: { from: "primi-passi" };
  /** Traguardo salvato; `source`: spesa lasciata ai movimenti o scritta dall'utente. */
  analytics_goal_saved: { source: "dati" | "scritta" };
  /** Ipotesi salvate; `fields`: quanti campi sono cambiati. */
  analytics_assumptions_saved: { fields: number };
  /** Guida iniziale: `step` è l'ultimo passo visto (1-based), `outcome` come è finita. */
  analytics_guide_closed: { step: number; outcome: "completata" | "chiusa" };
  /** Riapertura della guida dal pulsante "Guida". */
  analytics_guide_reopened: undefined;
  /** Apertura di "Come è calcolato" di un'analitica; `analysis`: quale. */
  analytics_explainer_opened: { analysis: string };
  /** Apertura/chiusura della «Guida passo passo» di una scheda. */
  analytics_reading_toggled: { tab: string; state: "aperta" | "chiusa" };
  /** Popup di una parola o cifra sottolineata aperto; `term`: quale voce del glossario. */
  analytics_term_opened: { term: string };
  /** Bottom bar of the phone turned on or off from Impostazioni. */
  bottom_nav_toggled: { enabled: boolean };
  /** «Aggiungi» opened from the bottom bar, the sidebar or its keyboard shortcut; `area`: the part of the app the user was on. */
  quick_add_opened: { source: QuickAddSource; area: QuickAddArea };
  /** Something picked in «Aggiungi»; `here`: it belongs to the section the user was on. The form's own events follow. */
  quick_add_chosen: { action: QuickAddActionId; source: QuickAddSource; here: boolean };
  /** App-wide search opened: from the sidebar, the phone top bar or the keyboard shortcut (⌘K / Ctrl+K / «/»). */
  search_opened: { source: "campo" | "altro" | "tirando" | "tastiera" | "link" };
  /** A search result opened; `group`: what it was, `position`: its row (0 = top), `length`: characters typed (never the text). */
  search_result_opened: { group: SearchGroupId; position: number; length: number };
  /** A sentence typed in «Cerca» opened its «Aggiungi» form; `source`: read by the rules or by the AI, `complete`: nothing was missing. */
  search_command_opened: { kind: CommandKind; source: CommandSource; complete: boolean };
  /** «Chiedi all'AI» asked in «Cerca», with what came back (never the sentence); `question` = a question about the user's data, answered. */
  search_ai_asked: { outcome: string };
  /** «Cerca» answered a question about the user's data (once per kind per opening); `source`: read by the rules or by the AI. Never the question or the figure. */
  search_answer_shown: { kind: DataQuestionKind | "aiuto"; source: "regole" | "ai" };
  /** «Cerca» answered a «how do I…» question from the help articles (once per article per opening): which article, and whether the AI wrote the answer. */
  search_help_shown: { id: string; source: "regole" | "ai" };
  /** «Chiedi all'AI» answered an analysis (average, count, ranking, split): what kind, never the question or the figure; `found`: it had a figure. */
  search_analysis_shown: { measure: AnalysisMeasure; groupBy: AnalysisGroupBy | "nessuno"; compare: boolean; found: boolean };
  /** Tocco su una scheda della barra in basso su mobile. */
  bottom_nav_clicked: { tab: "panoramica" | "liquidita" | "investimenti" | "debiti" | "altro" };
  /** Menu «Altro» a tutto schermo (mobile): cosa è stato toccato. */
  amounts_hidden_toggled: { enabled: boolean; source: "menu_utente" | "sidebar" };
  theme_changed: { choice: "chiaro" | "scuro" | "sistema"; source: "menu_utente" };
  /** Interface language chosen from the sign-in footer (cookie) or from Impostazioni (account). Onboarding is counted by `onboarding_completed`. */
  language_changed: { from: "login" | "settings"; language: Language };
  /** Product country changed in Impostazioni. */
  country_changed: { from: "settings"; country: "IT" | "DE" | "OTHER" };
  /** A section the user's country does not have yet was tapped (menu entry marked «Presto nel tuo paese»): how many people want it there. */
  country_feature_requested: { section: "pensione"; country: "DE" | "OTHER" };
  settings_group_opened: { group: "account" | "aspetto" | "notifiche" | "privacy" | "pericolo" };
  more_menu_clicked: { target: "sezione" | "impostazioni" | "aiuto" | "importi" | "esci" | "informativa" };
  /** Interruttore di un tipo di email (riepilogo, avvisi budget/scadenze) in Impostazioni → Notifiche. */
  notifications_toggled: { kind: "digest" | "budget" | "deadlines" | "goals"; enabled: boolean };
  /** Consenso alle proposte dell'assistente in Impostazioni. */
  ai_categorization_instructions_saved: undefined;
  ai_categorization_toggled: { enabled: boolean };
  /** Pulsante «Categorizza con l'AI» in Categorizza; `missing` = esercenti senza proposta in quel momento. */
  ai_suggestions_generate_clicked: { missing: number; consentGiven: boolean };
  ai_suggestions_generate_finished: { outcome: "done" | "failed"; stored: number; blocked: number };
  /** Riquadro «Novità» della Panoramica: clic sul pulsante o chiusura (`id` = identificativo della voce). */
  whats_new_clicked: { id: string };
  whats_new_dismissed: { id: string };
  whats_new_opened: { id: string };
  /** Clic sull'invito «Categorizza con l'AI» che porta a Categorizza. */
  categorize_ai_link_clicked: { from: "movimenti" };
  /** Tour delle carte: passo visto, saltato o concluso. */
  categorize_tour: { action: "avanti" | "salta" | "fine" | "riapri"; step: number };
  /** Carta della categorizzazione rapida: scelta dell'utente; `source` = da dove veniva la proposta. */
  categorize_card_decided: { action: "conferma" | "cambia" | "salta" | "annulla"; source: "regola" | "storico" | "assistente" | "nessuna"; remember: boolean };
  /** Interruttore «Lascia che l'app scelga quando è abbastanza sicura»; `from` = dove l'utente l'ha cambiato. */
  categorization_auto_apply_toggled: { enabled: boolean; from: "categorizza" | "impostazioni" };
  /** Movimenti categorizzati da soli quando la pagina Categorizza ha trovato proposte sicure pronte. */
  categorization_auto_applied: { count: number; groups: number };
  /** L'utente ha cambiato una categoria applicata da sola; `source` = da dove veniva. */
  categorization_auto_corrected: { source: "regola" | "storico" | "assistente" | "banca"; count: number; remember: boolean; from: "categorizza" | "movimenti" | "dettaglio" };
  /** Anteprima di «Ricategorizza» aperta; `scope` = tutto (Categorizza) o una regola appena salvata, `changes` = movimenti che cambierebbero. */
  recategorize_previewed: { scope: "tutto" | "regola"; changes: number };
  /** «Ricategorizza» applicata: movimenti spostati e gruppi scelti; `legacy` = inclusi i movimenti categorizzati prima che se ne segnasse l'origine. */
  recategorize_applied: { scope: "tutto" | "regola"; count: number; groups: number; legacy: boolean };
  /** Annulla dell'ultima «Ricategorizza»: movimenti riportati com'erano. */
  recategorize_undone: { count: number };
  notifications_frequency_changed: { frequency: "settimanale" | "mensile" };
  /** Email di esempio del riepilogo richiesta dal pulsante in Impostazioni. */
  notifications_test_sent: undefined;
  /** Email facoltative scelte nel passo «Notifiche» dell'onboarding (anche nessuna); `digest`: frequenza o `off`. */
  onboarding_notifications_chosen: { digest: "settimanale" | "mensile" | "off"; budget: boolean; deadlines: boolean; goals?: boolean };
  /** Disiscrizione dalla pagina aperta dal link dell'email; `kind`: tipo disattivato o tutti. */
  notifications_unsubscribed: { kind: "digest" | "budget" | "deadlines" | "goals" | "all" };
  /** «‹» back button; `section`/`to`: first segment of the current and destination address, `target`: previous screen or logical parent, `place`: phone top bar or above the page on desktop. */
  back_link_clicked: { section: string; target: "precedente" | "madre"; to: string; place: "barra" | "pagina" };
  /**
   * Magic link requested from the sign-in form. `entry`: the page was opened from a «sign up» button (`signup`) or from
   * «Entra» (`login`); `source`/`medium`/`campaign`/`content`: the campaign of the arrival, when the link carried one.
   */
  login_link_requested: { entry: "signup" | "login" } & Attribution;
  /** «Continua con Google» on the sign-in page; same props as `login_link_requested`. */
  google_login_started: { entry: "signup" | "login" } & Attribution;
  /** Signed in with email and password (instances with password sign-in, i.e. self-hosted ones). */
  password_login_completed: undefined;
  /** Account created with email and password; `first` = the first account of the instance. */
  password_signup_completed: { first: boolean };
  /** Password changed or set from Impostazioni → Account. */
  password_changed: { kind: "change" | "set" };
  /** «Rientra in BuddyBudget» on the login page: the one-tap way back in was used (link sent or Google opened). */
  returning_login_used: { method: "email" | "google" };
  /** «Non sei tu?» on the login page: the remembered account was forgotten on this device. */
  returning_login_forgotten: undefined;
  account_data_exported: undefined;
  account_reset: undefined;
  account_deactivated: undefined;
  account_reactivated: undefined;
  account_deleted: undefined;
}

export type ProductEventName = keyof ProductEvents;

type UmamiTracker = { track: (event: string, data?: Record<string, string | number | boolean>) => unknown };

function getUmami(): UmamiTracker | undefined {
  if (typeof window === "undefined") return undefined;
  const umami = (window as unknown as { umami?: UmamiTracker }).umami;
  return typeof umami?.track === "function" ? umami : undefined;
}

/**
 * Invia un evento di prodotto a Umami. No-op lato server o se lo script Umami non è caricato
 * (sviluppo, Vercel, ad-blocker); un errore del tracker non deve mai rompere la UI.
 */
export function track<E extends ProductEventName>(
  ...args: ProductEvents[E] extends undefined ? [event: E] : [event: E, props: ProductEvents[E]]
): void {
  const [event, props] = args as [E, Record<string, string | number | boolean> | undefined];
  const umami = getUmami();
  if (!umami) return;
  try {
    if (props) umami.track(event, props);
    else umami.track(event);
  } catch {
    // Analytics best-effort.
  }
}
