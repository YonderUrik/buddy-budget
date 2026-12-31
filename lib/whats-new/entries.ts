/**
 * Novità mostrate nel riquadro della Panoramica. Elenco curato a mano: ci va solo ciò che merita una voce (una
 * funzione nuova o cambiata in modo visibile), non ogni release. Le più recenti stanno in cima.
 */

export interface WhatsNewEntry {
  /** Identificativo stabile: ricorda quale novità l'utente ha già chiuso. Mai riusarlo per un'altra voce. */
  id: string;
  /** Data della novità (AAAA-MM-GG): dopo `WHATS_NEW_MAX_AGE_DAYS` la voce smette di comparire. */
  date: string;
  title: string;
  summary: string;
  /** Dove porta il pulsante. */
  href: string;
  ctaLabel: string;
}

/** Giorni dopo i quali una novità non si mostra più, anche se non è stata chiusa. */
export const WHATS_NEW_MAX_AGE_DAYS = 45;

export const WHATS_NEW_ENTRIES: readonly WhatsNewEntry[] = [
  {
    id: "personalizza-panoramica",
    date: "2026-12-31",
    title: "Una Panoramica tutta tua",
    summary:
      "Nel grafico ora vedi una linea per conti, investimenti, pensione e debiti, con le cifre già scritte. Sotto ci metti quello che ti serve: con «Personalizza» aggiungi, togli e sposti le sezioni, e le ritrovi su tutti i tuoi dispositivi. Scadenze, obiettivo FIRE e watchlist, prima nella barra laterale, ora si aggiungono da qui.",
    href: "/panoramica?personalizza=1",
    ctaLabel: "Personalizza",
  },
  {
    id: "cerca-conti-ai",
    date: "2026-11-03",
    title: "«Cerca» fa i conti",
    summary:
      "Chiedi «quanto spendo in media al mese al supermercato?» o «in quale mese ho speso di più?»: con l'assistente AI acceso, Invio e arriva la cifra con le barre e cosa ha capito. L'AI legge solo la domanda, i conti li fa l'app. E se chiedi come si fa qualcosa, ti risponde la guida.",
    href: "/panoramica?cerca=quanto%20spendo%20in%20media%20al%20mese%20al%20supermercato%3F",
    ctaLabel: "Prova una domanda",
  },
  {
    id: "percorso-dei-soldi",
    date: "2026-11-03",
    title: "Il percorso dei soldi",
    summary:
      "In Liquidità › Analisi, «Dove vanno i soldi» ha una seconda vista, «Percorso»: le entrate si dividono in Dovute, Volute e quello che resta da parte, fino alle singole categorie. Sul telefono tocchi un gruppo per aprirlo.",
    href: "/liquidita/analisi",
    ctaLabel: "Guarda il percorso",
  },
  {
    id: "cerca-domande",
    date: "2026-10-26",
    title: "Chiedi a «Cerca»",
    summary:
      "Scrivi «quanto ho speso da Netflix nel 2026?», «saldo» o «prossima rata»: la risposta arriva subito, calcolata sui tuoi dati, con il link ai movimenti che somma. Nei risultati vedi anche i loghi di esercenti e titoli.",
    href: "/panoramica?cerca=quanto%20ho%20speso%20a%20ottobre%3F",
    ctaLabel: "Prova una domanda",
  },
  {
    id: "cerca-ovunque",
    date: "2026-10-25",
    title: "Cerca, da ovunque",
    summary:
      "Trovi un movimento, un conto, un titolo o un'impostazione da qualsiasi pagina: ⌘K sul computer, tiri giù la pagina sul telefono. Scrivi «pagato 12 € al bar ieri» e si apre il modulo già compilato.",
    href: "/panoramica?cerca=",
    ctaLabel: "Prova «Cerca»",
  },
  {
    id: "aggiungi-da-ovunque",
    date: "2026-10-24",
    title: "Aggiungi, da ovunque",
    summary:
      "Un solo pulsante per aggiungere un movimento, un conto, un'operazione, un mutuo o un obiettivo: il + nella barra in basso sul telefono, «Aggiungi» in cima al menu sul computer. Il modulo si apre sopra la pagina in cui sei.",
    href: "/panoramica?aggiungi=1",
    ctaLabel: "Prova «Aggiungi»",
  },
  {
    id: "budget-del-mese",
    date: "2026-10-22",
    title: "Budget del mese",
    summary:
      "Nuova scheda Budget in Liquidità: quanto puoi ancora spendere e dove arriva il mese, con budget già proposti dai tuoi movimenti. Per le spese saltuarie quello che non spendi resta per i mesi dopo.",
    href: "/liquidita/budget",
    ctaLabel: "Apri i budget",
  },
  {
    id: "obiettivi-di-risparmio",
    date: "2026-10-15",
    title: "Obiettivi di risparmio",
    summary:
      "Dai un nome ai tuoi risparmi: un viaggio, la casa, un fondo per gli imprevisti. Scegli da quali conti o investimenti arrivano i soldi e vedi quando ci arrivi, se il risparmio basta per tutto e cosa cambia per il traguardo.",
    href: "/analitiche/obiettivi?nuovo=1&da=novita",
    ctaLabel: "Crea un obiettivo",
  },
  {
    id: "categorizza-con-ai",
    date: "2026-10-11",
    title: "Categorizza con l'AI",
    summary:
      "Per ogni esercente l'assistente propone una categoria e tu confermi con un gesto, una carta alla volta. Si attiva in Impostazioni e non applica mai nulla da solo.",
    href: "/categorizza",
    ctaLabel: "Apri Categorizza",
  },
];
