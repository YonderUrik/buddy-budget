# Money set aside is not spending

Data: 2026-12-29

**Problem**: every «speso» figure added up all outflows, so moving money to savings, investments or an emergency fund («Te futuro») looked like spending, in the app and in the phone widgets.
**Decision**: «Te futuro» outflows are left out of spending (today, week, month, the usual, comparisons, heaviest item, «Cerca», summary email, MCP) and shown apart as «Messo da parte». One helper, `lib/calc/set-aside.ts`, applied where the figures are built; `computeSummary` stays category-blind because groups and budgets need it.
**Unchanged**: budgets, spending groups, stored data. In «Percorso» the final node is now «Avanzo», since the money set aside has its own group; «Risparmio accumulato» (income − spending) names its row «Risparmio».
**API**: `spent` changes meaning; `setAside` and `setAsideSoFar` are new fields. The native apps need no release, but until they read them they show the lower spending without the amount set aside.
**Deferred**: recognising transfers between the user's own accounts (one side still counts as income); Analitiche and FIRE still count «Te futuro» as spending.
