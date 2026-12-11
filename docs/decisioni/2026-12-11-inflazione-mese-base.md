# Inflation base month for the real return (2026-12-11)

The «Potere d'acquisto · Reale» figure in Investimenti › Performance divided the TWR by the HICP change from the **first month of the period** to the latest published month. For 1 Jan – 11 Dec 2026 in Italy that was January 2026 (99.5) → November 2026 (105.9) = +6.43%, dropping January's own change and starting from the winter-sales low; the right figure is December 2025 (100.5) → November 2026 = +5.37%, so the real return was shown about one point too low (−1.4% instead of about −0.4%, Daniele's example).

Decision: a monthly index is the price level at the end of its month. The base is the month closed before the period starts, the end is the last month closed by the period's end (or the latest published). The formula stays compounded, `(1 + TWR) / (1 + inflation) − 1`. The same function feeds Analitiche's historical real return, whose full-month windows now span all twelve months instead of eleven. Help text updated in it/en/de/fr. No migration, no new signal (a calculation fix).

Kept as is: the index runs one month behind the TWR (the card names the last month); no day interpolation inside months. Living doc §4.9 of `docs/architecture/investments.md`.
