# Changelog

Tutte le modifiche rilevanti di BuddyBudget, versione per versione. Il file è mantenuto da release-please (vedi `docs/rilasci.md`).

## [0.102.0](https://github.com/YonderUrik/buddy-budget/compare/v0.101.0...v0.102.0) (2026-12-31)


### Features

* customisable overview with one line per kind of money ([#593](https://github.com/YonderUrik/buddy-budget/issues/593)) ([6b8cdf4](https://github.com/YonderUrik/buddy-budget/commit/6b8cdf434062047e1f8d252ee39362667e16aed6))

## [0.101.0](https://github.com/YonderUrik/buddy-budget/compare/v0.100.0...v0.101.0) (2026-12-31)


### Features

* let connected AI apps change data through MCP ([#591](https://github.com/YonderUrik/buddy-budget/issues/591)) ([28a8445](https://github.com/YonderUrik/buddy-budget/commit/28a84458003dc8037749c890a40d65b88d847093))

## [0.100.0](https://github.com/YonderUrik/buddy-budget/compare/v0.99.0...v0.100.0) (2026-12-28)


### Features

* connect Interactive Brokers through the Flex Web Service ([#565](https://github.com/YonderUrik/buddy-budget/issues/565)) ([0e106c4](https://github.com/YonderUrik/buddy-budget/commit/0e106c4695f53d09cad9dd5bca753ac3ec897729))

## [0.99.0](https://github.com/YonderUrik/buddy-budget/compare/v0.98.1...v0.99.0) (2026-12-28)


### Features

* read-only access for AI apps through MCP and OAuth ([#587](https://github.com/YonderUrik/buddy-budget/issues/587)) ([71b75c7](https://github.com/YonderUrik/buddy-budget/commit/71b75c712e80d71af380f5870fccd53227014c4c))

## [0.98.1](https://github.com/YonderUrik/buddy-budget/compare/v0.98.0...v0.98.1) (2026-12-21)


### Bug fixes

* renewing a bank consent relinks the same account instead of creating a new one ([#584](https://github.com/YonderUrik/buddy-budget/issues/584)) ([6e2167d](https://github.com/YonderUrik/buddy-budget/commit/6e2167d2fb56f373f98f3ec4c3bdb27f79d15227))

## [0.98.0](https://github.com/YonderUrik/buddy-budget/compare/v0.97.0...v0.98.0) (2026-12-12)


### Features

* open movements from the liquidity money flow ([#575](https://github.com/YonderUrik/buddy-budget/issues/575)) ([a647255](https://github.com/YonderUrik/buddy-budget/commit/a6472552f64d8253c61cf1677378b0a25f2e1cdf))
* open transaction details from categorization cards ([#576](https://github.com/YonderUrik/buddy-budget/issues/576)) ([4f4df30](https://github.com/YonderUrik/buddy-budget/commit/4f4df30a17d2230b45d6d0992f45dd73b0e63fca))


### Bug fixes

* **deps:** bump the patch group across 1 directory with 5 updates ([#583](https://github.com/YonderUrik/buddy-budget/issues/583)) ([7616873](https://github.com/YonderUrik/buddy-budget/commit/7616873f16ca384c3fbe1e2a8c6807b52b857d73))
* **deps:** bump the patch group in /landing with 2 updates ([#582](https://github.com/YonderUrik/buddy-budget/issues/582)) ([0f0318d](https://github.com/YonderUrik/buddy-budget/commit/0f0318dc5fb0328c2f8c6cad1c94503c36e43579))
* keep the demo seed test green when other tests leave FX rates behind ([#578](https://github.com/YonderUrik/buddy-budget/issues/578)) ([8ab74f4](https://github.com/YonderUrik/buddy-budget/commit/8ab74f4741e4e3ac7b3fac0feb462e066f47b2ad))
* start real-return inflation from the month before the period ([#574](https://github.com/YonderUrik/buddy-budget/issues/574)) ([59798fb](https://github.com/YonderUrik/buddy-budget/commit/59798fb19189970e741d2458060030af9b1ce6de))

## [0.97.0](https://github.com/YonderUrik/buddy-budget/compare/v0.96.0...v0.97.0) (2026-11-15)


### Features

* **localization:** add French (fr-FR) interface language ([#564](https://github.com/YonderUrik/buddy-budget/issues/564)) ([35445b6](https://github.com/YonderUrik/buddy-budget/commit/35445b6f52476204750f45f0aba76ce85b94a9eb))
* show the leverage of the broker account ([#558](https://github.com/YonderUrik/buddy-budget/issues/558)) ([9e6c281](https://github.com/YonderUrik/buddy-budget/commit/9e6c2810ed8cf572d3a9dffc0ba8d2b709dca5b1))


### Bug fixes

* **deps:** bump the patch group in /landing with 2 updates ([#569](https://github.com/YonderUrik/buddy-budget/issues/569)) ([bddb07d](https://github.com/YonderUrik/buddy-budget/commit/bddb07dc96758a3796ae0b4928046c150928923c))
* **deps:** bump the patch group in /landing with 3 updates ([#561](https://github.com/YonderUrik/buddy-budget/issues/561)) ([b29a8d1](https://github.com/YonderUrik/buddy-budget/commit/b29a8d15341b91a8aaaf2ba2af04c47ddce0a791))
* **deps:** bump the patch group with 4 updates ([#562](https://github.com/YonderUrik/buddy-budget/issues/562)) ([8e89a0b](https://github.com/YonderUrik/buddy-budget/commit/8e89a0b101b874e02782a8fc4394337a22691432))
* **deps:** bump the patch group with 6 updates ([#570](https://github.com/YonderUrik/buddy-budget/issues/570)) ([acf6b58](https://github.com/YonderUrik/buddy-budget/commit/acf6b586b3c18f3fbc48e2a70165c8b9b92ac746))
* keep email summary amounts independent of frontend privacy ([#560](https://github.com/YonderUrik/buddy-budget/issues/560)) ([0844489](https://github.com/YonderUrik/buddy-budget/commit/0844489662cc61a59e5d99ab63b1eeecfc4a78df))
* start the price history backfill from the requested interval, not the first stored close ([#566](https://github.com/YonderUrik/buddy-budget/issues/566)) ([9f76115](https://github.com/YonderUrik/buddy-budget/commit/9f76115f2a16a8148f358f46285ac131a3164b38))
* start visitors from France in French and record the French interface ([#568](https://github.com/YonderUrik/buddy-budget/issues/568)) ([6034d17](https://github.com/YonderUrik/buddy-budget/commit/6034d1754b36e5a2c99608337b8ef85b3f3382dd))


### Performance

* read only recent GoCardless transactions and export exact cron durations ([#567](https://github.com/YonderUrik/buddy-budget/issues/567)) ([4696505](https://github.com/YonderUrik/buddy-budget/commit/4696505a74c79099b3bf028b295388b3a5df8392))

## [0.96.0](https://github.com/YonderUrik/buddy-budget/compare/v0.95.0...v0.96.0) (2026-11-03)


### Features

* «Cerca» answers averages, counts, splits and «how do I» questions with AI ([#557](https://github.com/YonderUrik/buddy-budget/issues/557)) ([b7a1b45](https://github.com/YonderUrik/buddy-budget/commit/b7a1b4585a7b658ee23e9d4d442ed8546669034d))

## [0.95.0](https://github.com/YonderUrik/buddy-budget/compare/v0.94.0...v0.95.0) (2026-11-03)


### Features

* «Percorso» view of where the money goes in Liquidità › Analisi ([#555](https://github.com/YonderUrik/buddy-budget/issues/555)) ([21c03f0](https://github.com/YonderUrik/buddy-budget/commit/21c03f0db768c3b8c7084c419deb9aaef7976d8d))
* delete a single imported investment operation and show each operation's source ([#554](https://github.com/YonderUrik/buddy-budget/issues/554)) ([9c14a8d](https://github.com/YonderUrik/buddy-budget/commit/9c14a8d325cb796c51a772a9e0f9abb869dca8a1))
* Performance shows risk on a half dial and who beats the index ([#556](https://github.com/YonderUrik/buddy-budget/issues/556)) ([ef13d4f](https://github.com/YonderUrik/buddy-budget/commit/ef13d4f3ef712fbed9fe238ecfedb1dd28187a44))


### Performance

* open Performance on year to date and reuse the daily portfolio walk ([#552](https://github.com/YonderUrik/buddy-budget/issues/552)) ([b5b40a8](https://github.com/YonderUrik/buddy-budget/commit/b5b40a80b50567b421c909b04d42f2921508a9d0))

## [0.94.0](https://github.com/YonderUrik/buddy-budget/compare/v0.93.0...v0.94.0) (2026-11-01)


### Features

* delete an account with its portfolio, operations and imports ([#550](https://github.com/YonderUrik/buddy-budget/issues/550)) ([23fcca4](https://github.com/YonderUrik/buddy-budget/commit/23fcca4a9a792525330b2016518743f7f68a96fc))


### Bug fixes

* **deps:** close the magic link takeover with better-auth 1.7.14 ([#547](https://github.com/YonderUrik/buddy-budget/issues/547)) ([b13f6b9](https://github.com/YonderUrik/buddy-budget/commit/b13f6b95a21de31946f1e75008979cd0d7bf581c))

## [0.93.0](https://github.com/YonderUrik/buddy-budget/compare/v0.92.0...v0.93.0) (2026-11-01)


### Features

* GET /api/widgets/spending for the native spending widgets ([#548](https://github.com/YonderUrik/buddy-budget/issues/548)) ([2fa4d12](https://github.com/YonderUrik/buddy-budget/commit/2fa4d12d7ea0c60a612bbc0248061f994da41c8f))
* Performance shows the chart first, on the whole history ([#543](https://github.com/YonderUrik/buddy-budget/issues/543)) ([aff3a1a](https://github.com/YonderUrik/buddy-budget/commit/aff3a1ae23337c3d61c7606167865c2ebae41a1a))


### Bug fixes

* **deps:** bump next ([#540](https://github.com/YonderUrik/buddy-budget/issues/540)) ([f1f85e1](https://github.com/YonderUrik/buddy-budget/commit/f1f85e13a561a36fa4e301fb0b90d03991276504))
* invalidate every view account mutations change ([#545](https://github.com/YonderUrik/buddy-budget/issues/545)) ([de4bb4c](https://github.com/YonderUrik/buddy-budget/commit/de4bb4c502541ad147bf5b4efad202750048815b))
* see corrected closes and FX rates in the net worth history ([#544](https://github.com/YonderUrik/buddy-budget/issues/544)) ([a588376](https://github.com/YonderUrik/buddy-budget/commit/a588376693bf9470c7b2f09bf93ce64262575a63))

## [0.92.0](https://github.com/YonderUrik/buddy-budget/compare/v0.91.0...v0.92.0) (2026-10-31)


### Features

* one import for every file, retrying by itself ([#541](https://github.com/YonderUrik/buddy-budget/issues/541)) ([666424f](https://github.com/YonderUrik/buddy-budget/commit/666424fed782eac34884be8d534cd43ff62f07ea))


### Bug fixes

* **deps:** bump next in /landing in the patch group ([#539](https://github.com/YonderUrik/buddy-budget/issues/539)) ([b58911b](https://github.com/YonderUrik/buddy-budget/commit/b58911b765efbbfcefc83444cb435ffd2d162cde))

## [0.91.0](https://github.com/YonderUrik/buddy-budget/compare/v0.90.2...v0.91.0) (2026-10-27)


### Features

* connect Trade Republic directly for cash, investments and AI categories ([#526](https://github.com/YonderUrik/buddy-budget/issues/526)) ([9024cb5](https://github.com/YonderUrik/buddy-budget/commit/9024cb5d60c271be5ff5e1da53755db4b47b157f))


### Bug fixes

* accurate landing and repository before the Show HN ([#532](https://github.com/YonderUrik/buddy-budget/issues/532)) ([c95e7e9](https://github.com/YonderUrik/buddy-budget/commit/c95e7e993999befade19004b9dcff71a8788bfcb))
* **deps:** bump zod from 4.6.6 to 4.6.7 ([#531](https://github.com/YonderUrik/buddy-budget/issues/531)) ([e1a30cf](https://github.com/YonderUrik/buddy-budget/commit/e1a30cfc3488de26b2d99e538f33a1daddf1b818))

## [0.90.2](https://github.com/YonderUrik/buddy-budget/compare/v0.90.1...v0.90.2) (2026-10-27)


### Correzioni

* move a manual account's balance with the transactions typed by hand ([#528](https://github.com/YonderUrik/buddy-budget/issues/528)) ([3eb7d45](https://github.com/YonderUrik/buddy-budget/commit/3eb7d455c677a5e0aefd55aef1e450f08cf35771))
* recognise subscriptions whose bank description changes between charges ([#525](https://github.com/YonderUrik/buddy-budget/issues/525)) ([19c00e7](https://github.com/YonderUrik/buddy-budget/commit/19c00e730fd90b6e8b4eb30806aa0098abdeed9e))

## [0.90.1](https://github.com/YonderUrik/buddy-budget/compare/v0.90.0...v0.90.1) (2026-10-26)


### Correzioni

* «Cerca» on the phone no longer jumps or leaves the page stuck ([#524](https://github.com/YonderUrik/buddy-budget/issues/524)) ([ee56cfa](https://github.com/YonderUrik/buddy-budget/commit/ee56cfa24c0bdb5d34396bacba0e62fcd803fe45))
* «Dall'ultima visita» as a quiet label in Panoramica instead of a toast ([#523](https://github.com/YonderUrik/buddy-budget/issues/523)) ([ec1b423](https://github.com/YonderUrik/buddy-budget/commit/ec1b4239a52bbd90a5b9afd16bbc33bcfb02f97d))
* **deps:** bump zod from 4.4.3 to 4.6.6 ([#511](https://github.com/YonderUrik/buddy-budget/issues/511)) ([922fc36](https://github.com/YonderUrik/buddy-budget/commit/922fc36830ee65cbf02674054e458ee89317a6a2))
* English strings, a lighter repository and accurate docs before the launch ([#522](https://github.com/YonderUrik/buddy-budget/issues/522)) ([cb5db8d](https://github.com/YonderUrik/buddy-budget/commit/cb5db8dbb619bed25298a9efb26013907b401909))
* open the public demo without asking to accept new legal versions ([#520](https://github.com/YonderUrik/buddy-budget/issues/520)) ([3c9ecef](https://github.com/YonderUrik/buddy-budget/commit/3c9ecefa2d258bb67438718764c970b7f60d2d23))

## [0.90.0](https://github.com/YonderUrik/buddy-budget/compare/v0.89.0...v0.90.0) (2026-10-25)


### Novità

* add guided self-hosting setup and personal local access ([#458](https://github.com/YonderUrik/buddy-budget/issues/458)) ([84d1735](https://github.com/YonderUrik/buddy-budget/commit/84d1735eae5351f08a938b9f0ab125b7462a457e))
* **search:** answers, logos and AI questions in «Cerca» ([#517](https://github.com/YonderUrik/buddy-budget/issues/517)) ([9eda056](https://github.com/YonderUrik/buddy-budget/commit/9eda0566c04094ecce9306994f85056113995ebb))
* **selfhost:** log personal-mode access and tidy PR docs ([#519](https://github.com/YonderUrik/buddy-budget/issues/519)) ([549768b](https://github.com/YonderUrik/buddy-budget/commit/549768b129ba0fbadb4a05d42005e72f9661cab5))

## [0.89.0](https://github.com/YonderUrik/buddy-budget/compare/v0.88.1...v0.89.0) (2026-10-25)


### Novità

* add app-wide search (Cerca) with natural language command parsing ([#513](https://github.com/YonderUrik/buddy-budget/issues/513)) ([37db0c5](https://github.com/YonderUrik/buddy-budget/commit/37db0c53abc19255e822ec7bcc67c5c9c3fbb946))

## [0.88.1](https://github.com/YonderUrik/buddy-budget/compare/v0.88.0...v0.88.1) (2026-10-24)


### Correzioni

* open the broker statement from «Aggiungi» without crashing the app ([#508](https://github.com/YonderUrik/buddy-budget/issues/508)) ([fe27813](https://github.com/YonderUrik/buddy-budget/commit/fe27813ee524b5d385fe6b74129374b124babf17))

## [0.88.0](https://github.com/YonderUrik/buddy-budget/compare/v0.87.0...v0.88.0) (2026-10-24)


### Novità

* **landing:** link the Instagram profile in the footer ([#503](https://github.com/YonderUrik/buddy-budget/issues/503)) ([5945dc5](https://github.com/YonderUrik/buddy-budget/commit/5945dc5ad20df0ad165fe786976e2a35f29774b5))
* one «Aggiungi» for the whole app, frequent things first ([#507](https://github.com/YonderUrik/buddy-budget/issues/507)) ([441d176](https://github.com/YonderUrik/buddy-budget/commit/441d1761222c57bfcf70cb4dcfa9fb1450360a3e))


### Correzioni

* cap the stretching hover and use it in the app's lists ([#506](https://github.com/YonderUrik/buddy-budget/issues/506)) ([63a11b2](https://github.com/YonderUrik/buddy-budget/commit/63a11b2d1d91a103edeb37f1e977813088f397db))
* landing SEO findings from the heycatch audit ([#504](https://github.com/YonderUrik/buddy-budget/issues/504)) ([ee9b082](https://github.com/YonderUrik/buddy-budget/commit/ee9b0822e88dab5d008eb005b5c8ac616a29974b))

## [0.87.0](https://github.com/YonderUrik/buddy-budget/compare/v0.86.1...v0.87.0) (2026-10-24)


### Novità

* compact glass bars while scrolling on the phone ([#498](https://github.com/YonderUrik/buddy-budget/issues/498)) ([b72c0d0](https://github.com/YonderUrik/buddy-budget/commit/b72c0d0040bc87a8be2b1f292cfcfc3a468ecf74))
* desktop sidebar as islands with a sliding hover ([#501](https://github.com/YonderUrik/buddy-budget/issues/501)) ([20cb688](https://github.com/YonderUrik/buddy-budget/commit/20cb6889f322816ca4c798fbcf61fa1535a97978))
* shorten the Panoramica month sentence to two short lines ([#500](https://github.com/YonderUrik/buddy-budget/issues/500)) ([f18cd20](https://github.com/YonderUrik/buddy-budget/commit/f18cd20a93cd844c682030930f325132f0f9e8d1))


### Correzioni

* **deps:** bump the patch group in /landing with 4 updates ([#496](https://github.com/YonderUrik/buddy-budget/issues/496)) ([d7caf0f](https://github.com/YonderUrik/buddy-budget/commit/d7caf0f31f9eb367147e7eb73d270b658e0b8dbe))
* **deps:** bump the patch group with 5 updates ([#497](https://github.com/YonderUrik/buddy-budget/issues/497)) ([88c406c](https://github.com/YonderUrik/buddy-budget/commit/88c406c5764640310c0508e145277e1ac146fac2))

## [0.86.1](https://github.com/YonderUrik/buddy-budget/compare/v0.86.0...v0.86.1) (2026-10-23)


### Correzioni

* let Google read the app's robots.txt and tidy landing signals for indexing ([#494](https://github.com/YonderUrik/buddy-budget/issues/494)) ([8d065c2](https://github.com/YonderUrik/buddy-budget/commit/8d065c26c5297ba2909a3b67031dfab4a212ca9c))

## [0.86.0](https://github.com/YonderUrik/buddy-budget/compare/v0.85.2...v0.86.0) (2026-10-22)


### Novità

* budget of the month with proposals, rollover and one-month amounts ([#492](https://github.com/YonderUrik/buddy-budget/issues/492)) ([549119e](https://github.com/YonderUrik/buddy-budget/commit/549119e8d1d1e57ce5dfbe3e84b932bff4a74aea))


### Correzioni

* classify all transaction types and report AI job completion ([#491](https://github.com/YonderUrik/buddy-budget/issues/491)) ([5d8e97c](https://github.com/YonderUrik/buddy-budget/commit/5d8e97cb1d3bd27c60a0f8f22fd981d13ed82df5))

## [0.85.2](https://github.com/YonderUrik/buddy-budget/compare/v0.85.1...v0.85.2) (2026-10-22)


### Correzioni

* **deps:** bump next to 16.4.1 in app and landing (security) ([#487](https://github.com/YonderUrik/buddy-budget/issues/487)) ([a40e879](https://github.com/YonderUrik/buddy-budget/commit/a40e8793e1591ae7d947077a8f41041d5606c802))

## [0.85.1](https://github.com/YonderUrik/buddy-budget/compare/v0.85.0...v0.85.1) (2026-10-22)


### Prestazioni

* cache the Analytics plan behind the sidebar FIRE goal and Goals on Redis ([#483](https://github.com/YonderUrik/buddy-budget/issues/483)) ([0a518db](https://github.com/YonderUrik/buddy-budget/commit/0a518db6c7cd43d37891cfe3317acf1e8204415c))

## [0.85.0](https://github.com/YonderUrik/buddy-budget/compare/v0.84.0...v0.85.0) (2026-10-21)


### Novità

* add the mobile backend API independently of native apps ([#480](https://github.com/YonderUrik/buddy-budget/issues/480)) ([08f1d90](https://github.com/YonderUrik/buddy-budget/commit/08f1d90fa95242aff5ce43111f5416807a638600))

## [0.84.0](https://github.com/YonderUrik/buddy-budget/compare/v0.83.0...v0.84.0) (2026-10-21)


### Novità

* land visitors in their country's language and gate local-rule features by country ([#465](https://github.com/YonderUrik/buddy-budget/issues/465)) ([99e3ae5](https://github.com/YonderUrik/buddy-budget/commit/99e3ae580ff60d237e118defb36dbbcaeeeba25d))


### Correzioni

* stop presenting the bank connection as available on the landing and in the legal texts ([#476](https://github.com/YonderUrik/buddy-budget/issues/476)) ([43fda12](https://github.com/YonderUrik/buddy-budget/commit/43fda12c0fd257adafc4b22c66cd1b7f2c420250))

## [0.83.0](https://github.com/YonderUrik/buddy-budget/compare/v0.82.0...v0.83.0) (2026-10-21)


### Novità

* accept bearer session tokens for the native apps ([#470](https://github.com/YonderUrik/buddy-budget/issues/470)) ([94bf1d5](https://github.com/YonderUrik/buddy-budget/commit/94bf1d5381b93fd1fa9dd7f61c817e4d169f9abc))
* native app sign-in with an emailed code and launch state ([#472](https://github.com/YonderUrik/buddy-budget/issues/472)) ([cdc967a](https://github.com/YonderUrik/buddy-budget/commit/cdc967a1509c53cf7bd3920ee84bc2cea3ccb863))

## [0.82.0](https://github.com/YonderUrik/buddy-budget/compare/v0.81.0...v0.82.0) (2026-10-20)


### Novità

* close new bank connections with «In arrivo» and «Tienimi aggiornato» ([#464](https://github.com/YonderUrik/buddy-budget/issues/464)) ([58920f9](https://github.com/YonderUrik/buddy-budget/commit/58920f97e4ed3656b72de1aafbeabfd04039e8b5))
* cross icon for the Salute category ([#463](https://github.com/YonderUrik/buddy-budget/issues/463)) ([9a769fa](https://github.com/YonderUrik/buddy-budget/commit/9a769fa5f49067076dd5ffea3189296a190b11a7))
* link the app brand to the home page ([#459](https://github.com/YonderUrik/buddy-budget/issues/459)) ([2e2e5fe](https://github.com/YonderUrik/buddy-budget/commit/2e2e5fe296a91697b30f519ad93d271edba2968b))
* state and enforce zero data retention on every AI request ([#460](https://github.com/YonderUrik/buddy-budget/issues/460)) ([09423af](https://github.com/YonderUrik/buddy-budget/commit/09423af591afb01d74e6220c4002c6a871e4a496))


### Correzioni

* refuse files already imported and count movements already present ([#461](https://github.com/YonderUrik/buddy-budget/issues/461)) ([254ed86](https://github.com/YonderUrik/buddy-budget/commit/254ed862b6b09916c93c4d3cfde5b0aaac06cef1))


### Prestazioni

* lighter landing screenshots that stop bloating the repository ([#467](https://github.com/YonderUrik/buddy-budget/issues/467)) ([5f3e1ea](https://github.com/YonderUrik/buddy-budget/commit/5f3e1ea9e847dcc81da585a4f3db84fcbfd2cd67))

## [0.81.0](https://github.com/YonderUrik/buddy-budget/compare/v0.80.1...v0.81.0) (2026-10-19)


### Novità

* apply bank categories from imports and let the app categorise more on its own ([#456](https://github.com/YonderUrik/buddy-budget/issues/456)) ([1b2c675](https://github.com/YonderUrik/buddy-budget/commit/1b2c6758319353fc6b4044e40cfc7129e5a060d8))
* let «Primi passi» tick for any movement and close with skipped steps ([#452](https://github.com/YonderUrik/buddy-budget/issues/452)) ([b6d9541](https://github.com/YonderUrik/buddy-budget/commit/b6d95417a4b894d211316eef47c885d5c2ad8961))
* open a transaction's detail by tapping it ([#455](https://github.com/YonderUrik/buddy-budget/issues/455)) ([977b8b5](https://github.com/YonderUrik/buddy-budget/commit/977b8b5f4a68aec7d1a912aa8999ffc6e42113cd))
* tell returning users what happened since their last visit ([#457](https://github.com/YonderUrik/buddy-budget/issues/457)) ([bbc1753](https://github.com/YonderUrik/buddy-budget/commit/bbc175352bff22b79a77b3688dd45493953e9f03))


### Correzioni

* confirm detected subscriptions whose bank description is long ([#453](https://github.com/YonderUrik/buddy-budget/issues/453)) ([bab69cd](https://github.com/YonderUrik/buddy-budget/commit/bab69cd2451d6497c98f60acd24a1915294b0cd7))
* hide every amount when «Nascondi gli importi» is on ([#448](https://github.com/YonderUrik/buddy-budget/issues/448)) ([7995663](https://github.com/YonderUrik/buddy-budget/commit/79956635f0a1c141dc79f0e6e8ae30a3c8ff0564))
* remove the to-categorise count badge from Liquidità in the navigation ([#451](https://github.com/YonderUrik/buddy-budget/issues/451)) ([bc64d89](https://github.com/YonderUrik/buddy-budget/commit/bc64d89c4b8326d666e08fe44eed10a8604f58fe))

## [0.80.1](https://github.com/YonderUrik/buddy-budget/compare/v0.80.0...v0.80.1) (2026-10-19)


### Correzioni

* cash chart follows imported files and says when it is updating ([#447](https://github.com/YonderUrik/buddy-budget/issues/447)) ([4698fe0](https://github.com/YonderUrik/buddy-budget/commit/4698fe0698915a89b8635fd9b087a0030e16e8b3))
* show only instruments held today under «I tuoi strumenti» ([#445](https://github.com/YonderUrik/buddy-budget/issues/445)) ([a8deb35](https://github.com/YonderUrik/buddy-budget/commit/a8deb35196b26641ba4c5ae8995d8d1e74808a40))

## [0.80.0](https://github.com/YonderUrik/buddy-budget/compare/v0.79.0...v0.80.0) (2026-10-18)


### Novità

* guide new users after onboarding ([#444](https://github.com/YonderUrik/buddy-budget/issues/444)) ([d708973](https://github.com/YonderUrik/buddy-budget/commit/d70897344eced0eda8f3dde3077fff43d2482511))
* self-hosted sign-in with password, SMTP email and a safer setup ([#441](https://github.com/YonderUrik/buddy-budget/issues/441)) ([dfb16f9](https://github.com/YonderUrik/buddy-budget/commit/dfb16f9e635bb86560e3f8e83c8e6f00cba4dcc8))


### Correzioni

* **deps:** patch 58 security advisories, one library at a time ([#442](https://github.com/YonderUrik/buddy-budget/issues/442)) ([b2f00c8](https://github.com/YonderUrik/buddy-budget/commit/b2f00c8ad378a8ff458ef9a00ca5dee05273c647))

## [0.79.0](https://github.com/YonderUrik/buddy-budget/compare/v0.78.1...v0.79.0) (2026-10-18)


### Novità

* real brand names and logos in the demo data ([#438](https://github.com/YonderUrik/buddy-budget/issues/438)) ([85e532d](https://github.com/YonderUrik/buddy-budget/commit/85e532d4839f548202818b8b46d3917265d9d66c))

## [0.78.1](https://github.com/YonderUrik/buddy-budget/compare/v0.78.0...v0.78.1) (2026-10-18)


### Correzioni

* **landing:** footer links under the big wordmark take clicks again ([#436](https://github.com/YonderUrik/buddy-budget/issues/436)) ([d1e19f3](https://github.com/YonderUrik/buddy-budget/commit/d1e19f368c80d1bc21880ffc0ab656e4b3175ed4))

## [0.78.0](https://github.com/YonderUrik/buddy-budget/compare/v0.77.0...v0.78.0) (2026-10-18)


### Novità

* fuller investment portfolio in the demo account ([#433](https://github.com/YonderUrik/buddy-budget/issues/433)) ([fc395dd](https://github.com/YonderUrik/buddy-budget/commit/fc395dd8f7218d7cdbec056f102a4782d396b096))
* launch prep with English legal texts and calculators, AI on the security page and leaner docs ([#431](https://github.com/YonderUrik/buddy-budget/issues/431)) ([bf0c5ec](https://github.com/YonderUrik/buddy-budget/commit/bf0c5ece31698c7e2b1c57634f5711c938427908))


### Correzioni

* set a category's monthly budget again from the category ([#432](https://github.com/YonderUrik/buddy-budget/issues/432)) ([f576ef6](https://github.com/YonderUrik/buddy-budget/commit/f576ef695459b11958293eee072807980eca17d3))

## [0.77.0](https://github.com/YonderUrik/buddy-budget/compare/v0.76.1...v0.77.0) (2026-10-18)


### Novità

* taste-skill headings and quiet lists across the app screens ([#427](https://github.com/YonderUrik/buddy-budget/issues/427)) ([d76f9f1](https://github.com/YonderUrik/buddy-budget/commit/d76f9f1d4b15b9549f0a94b9c9c47f04e87fa638))


### Correzioni

* one clear chooser for the public demo's country and language ([#428](https://github.com/YonderUrik/buddy-budget/issues/428)) ([640f4de](https://github.com/YonderUrik/buddy-budget/commit/640f4dee9502bf5ab199dea411a9f77477877127))

## [0.76.1](https://github.com/YonderUrik/buddy-budget/compare/v0.76.0...v0.76.1) (2026-10-17)


### Correzioni

* proxy redirects use the public app address ([#425](https://github.com/YonderUrik/buddy-budget/issues/425)) ([7fc1c7e](https://github.com/YonderUrik/buddy-budget/commit/7fc1c7e85616054b0f1936dcfedcce39882941e2))

## [0.76.0](https://github.com/YonderUrik/buddy-budget/compare/v0.75.0...v0.76.0) (2026-10-17)


### Novità

* landing language menu, clearer data section, sum list fix ([#423](https://github.com/YonderUrik/buddy-budget/issues/423)) ([f5124bf](https://github.com/YonderUrik/buddy-budget/commit/f5124bf87a5c17bf91caa1b2602fdba283681dff))
* **landing:** security page in the home's chapters ([#424](https://github.com/YonderUrik/buddy-budget/issues/424)) ([59504ca](https://github.com/YonderUrik/buddy-budget/commit/59504cad33fff7e6dcc9926badb979e62417ecd5))


### Correzioni

* redirect /demo to the public app address ([#421](https://github.com/YonderUrik/buddy-budget/issues/421)) ([84cd19a](https://github.com/YonderUrik/buddy-budget/commit/84cd19a425e64fca325bd919bc19748de66e6b13))

## [0.75.0](https://github.com/YonderUrik/buddy-budget/compare/v0.74.1...v0.75.0) (2026-10-17)


### Novità

* apply taste-skill across landing, sign-in and app ([#417](https://github.com/YonderUrik/buddy-budget/issues/417)) ([089c041](https://github.com/YonderUrik/buddy-budget/commit/089c0419c6a9e630363826dc3cc2ecc74a1e9b02))
* public demo without an account, English landing and latest Docker images ([#415](https://github.com/YonderUrik/buddy-budget/issues/415)) ([3a6c03b](https://github.com/YonderUrik/buddy-budget/commit/3a6c03b1e9adadd194cc3590b68c28d21a743c78))
* screenshots in the visitor's language, browser language detection and a fully translated app ([#409](https://github.com/YonderUrik/buddy-budget/issues/409)) ([f25738f](https://github.com/YonderUrik/buddy-budget/commit/f25738f62ac2803037b672242f9305d27e787eaf))

## [0.74.1](https://github.com/YonderUrik/buddy-budget/compare/v0.74.0...v0.74.1) (2026-10-17)


### Correzioni

* floating capsule bottom bar on the phone web ([#413](https://github.com/YonderUrik/buddy-budget/issues/413)) ([1e3ce68](https://github.com/YonderUrik/buddy-budget/commit/1e3ce680d98ce4077bd666d067439a3720273d7b))

## [0.74.0](https://github.com/YonderUrik/buddy-budget/compare/v0.73.0...v0.74.0) (2026-10-17)


### Novità

* navy landing with tall titles and brand yellow, carried into sign-in and app ([#405](https://github.com/YonderUrik/buddy-budget/issues/405)) ([7e22152](https://github.com/YonderUrik/buddy-budget/commit/7e22152682514839e10dd1b85b750bc25629e0d7))
* tall section titles and big answers inside simulators and calculators ([#411](https://github.com/YonderUrik/buddy-budget/issues/411)) ([c698fda](https://github.com/YonderUrik/buddy-budget/commit/c698fda0ae142bd4d2a29cebf90775fe149cc3ab))


### Correzioni

* amount fields no longer crash when the locale leaves four-digit numbers ungrouped ([#406](https://github.com/YonderUrik/buddy-budget/issues/406)) ([b88d9e3](https://github.com/YonderUrik/buddy-budget/commit/b88d9e39f907fa2083bb93f3d24a41d6abd3797f))
* one period selector with a real calendar for custom ranges ([#408](https://github.com/YonderUrik/buddy-budget/issues/408)) ([dc60a08](https://github.com/YonderUrik/buddy-budget/commit/dc60a08b2b01c48b8f3b222210e9b35662bfc3cc))

## [0.73.0](https://github.com/YonderUrik/buddy-budget/compare/v0.72.0...v0.73.0) (2026-10-17)


### Novità

* **landing:** home «Un numero solo» and phone-first navigation ([#403](https://github.com/YonderUrik/buddy-budget/issues/403)) ([bc39408](https://github.com/YonderUrik/buddy-budget/commit/bc394080c9aa2cfc88c29546d604af7090845340))


### Correzioni

* goal target month as month and year selects, no crash on Safari and Firefox ([#401](https://github.com/YonderUrik/buddy-budget/issues/401)) ([9953b52](https://github.com/YonderUrik/buddy-budget/commit/9953b523b7afd6cd517c3492099971c327bb8acf))

## [0.72.0](https://github.com/YonderUrik/buddy-budget/compare/v0.71.0...v0.72.0) (2026-10-17)


### Novità

* language chooser with flags and date/amount preview ([#397](https://github.com/YonderUrik/buddy-budget/issues/397)) ([f9c9861](https://github.com/YonderUrik/buddy-budget/commit/f9c98612a059135e7265d58e77cf8186df33b5bd))
* real back button in the phone top bar and above the page ([#395](https://github.com/YonderUrik/buddy-budget/issues/395)) ([f7ce233](https://github.com/YonderUrik/buddy-budget/commit/f7ce2339553508f454cbf2a0dae1bd654c9a6351))
* sign back in with one tap after signing out ([#398](https://github.com/YonderUrik/buddy-budget/issues/398)) ([d336477](https://github.com/YonderUrik/buddy-budget/commit/d336477b9f6017baf625351360782bc9a79211f3))


### Correzioni

* center «Primi passi» for new users and mark AI settings ([#394](https://github.com/YonderUrik/buddy-budget/issues/394)) ([9cfd4ed](https://github.com/YonderUrik/buddy-budget/commit/9cfd4ed32924311f3629f5b05a024bfabdc71cb1))
* smooth rolling numbers, without the pause on decimals ([#400](https://github.com/YonderUrik/buddy-budget/issues/400)) ([ae7eaf7](https://github.com/YonderUrik/buddy-budget/commit/ae7eaf777194c116f75c27a207fc128398d589ec))
* write the example data in the user's language ([#393](https://github.com/YonderUrik/buddy-budget/issues/393)) ([9e8552b](https://github.com/YonderUrik/buddy-budget/commit/9e8552bcef49208d6d007e0d23e741c84558cd03))

## [0.71.0](https://github.com/YonderUrik/buddy-budget/compare/v0.70.0...v0.71.0) (2026-10-16)


### Novità

* **landing:** real phone frame, whole screenshots and plain texts on the home page ([#383](https://github.com/YonderUrik/buddy-budget/issues/383)) ([d449b96](https://github.com/YonderUrik/buddy-budget/commit/d449b9668aa7dd8f084dc148378d34b572d6309e))


### Correzioni

* **deps:** bump drizzle-orm from 0.45.3 to 0.45.4 in the patch group ([#389](https://github.com/YonderUrik/buddy-budget/issues/389)) ([fe34327](https://github.com/YonderUrik/buddy-budget/commit/fe34327e1b78ee53b257c5aa39c6c9353621a2ee))
* obiettivi modificabili dalla lista, fondo di emergenza dalle spese vere e loghi delle fonti ([#382](https://github.com/YonderUrik/buddy-budget/issues/382)) ([f08692a](https://github.com/YonderUrik/buddy-budget/commit/f08692a50e9194e86508b8f78e9f5e6473709b56))

## [0.70.0](https://github.com/YonderUrik/buddy-budget/compare/v0.69.1...v0.70.0) (2026-10-15)


### Novità

* recover failed imports with AI and retain format metadata ([#385](https://github.com/YonderUrik/buddy-budget/issues/385)) ([b31de19](https://github.com/YonderUrik/buddy-budget/commit/b31de19edd012d458a48d39b89da5595712094ce))

## [0.69.1](https://github.com/YonderUrik/buddy-budget/compare/v0.69.0...v0.69.1) (2026-10-15)


### Correzioni

* localize text field hints and numeric placeholders ([#380](https://github.com/YonderUrik/buddy-budget/issues/380)) ([506e5ff](https://github.com/YonderUrik/buddy-budget/commit/506e5ff316511f3ddba34897d5f102de3ed3dcab))

## [0.69.0](https://github.com/YonderUrik/buddy-budget/compare/v0.68.0...v0.69.0) (2026-10-15)


### Novità

* enable essential German financial features with advanced planning hidden ([#370](https://github.com/YonderUrik/buddy-budget/issues/370)) ([cd0352f](https://github.com/YonderUrik/buddy-budget/commit/cd0352f66db818f86eff16f6487b29b75d809eb2))


### Correzioni

* **landing:** «Funziona con» in schede, con i loghi veri di Logo.dev ([#378](https://github.com/YonderUrik/buddy-budget/issues/378)) ([300975e](https://github.com/YonderUrik/buddy-budget/commit/300975e8b547b1aeeb5d5243b34172441050135c))

## [0.68.0](https://github.com/YonderUrik/buddy-budget/compare/v0.67.0...v0.68.0) (2026-10-15)


### Novità

* add Claude settings configuration with allowed permissions and hooks ([5064002](https://github.com/YonderUrik/buddy-budget/commit/5064002dc6499de74fe9ed6c5b5c87ac2a617406))
* add country-specific products and interface languages ([#361](https://github.com/YonderUrik/buddy-budget/issues/361)) ([4f377d5](https://github.com/YonderUrik/buddy-budget/commit/4f377d5d970ad0f2716f096e0cc6f702bdad5d8b))
* enable German inflation-adjusted returns ([#369](https://github.com/YonderUrik/buddy-budget/issues/369)) ([7c6fd88](https://github.com/YonderUrik/buddy-budget/commit/7c6fd887b86de82d6482a289d6adc10861ea8f2d))
* **importazioni:** righe da controllare con motivo per riga, importa saltando e rianalisi ([#374](https://github.com/YonderUrik/buddy-budget/issues/374)) ([642f471](https://github.com/YonderUrik/buddy-budget/commit/642f471ed715d0eb389033f2dbd38511d643a6a2))
* **landing:** home «Sei domande», calcolatori e login nello stesso stile ([#371](https://github.com/YonderUrik/buddy-budget/issues/371)) ([bff06bc](https://github.com/YonderUrik/buddy-budget/commit/bff06bc432c03fe09c839e0549349e7e88f29741))
* obiettivi di risparmio in Analitiche ([#375](https://github.com/YonderUrik/buddy-budget/issues/375)) ([b33309c](https://github.com/YonderUrik/buddy-budget/commit/b33309cb5c2429d20f922e7fea009fa4971e23ef))
* restore country localization with complete interface translations ([#368](https://github.com/YonderUrik/buddy-budget/issues/368)) ([0f34866](https://github.com/YonderUrik/buddy-budget/commit/0f34866a533da224a819221ea0e2d1152d11fecc))


### Correzioni

* revert country and language localization from [#361](https://github.com/YonderUrik/buddy-budget/issues/361) ([#364](https://github.com/YonderUrik/buddy-budget/issues/364)) ([1cafcaa](https://github.com/YonderUrik/buddy-budget/commit/1cafcaa46e5b90cae82cc9a7dcefc0e7c7cee172))

## [0.67.0](https://github.com/YonderUrik/buddy-budget/compare/v0.66.0...v0.67.0) (2026-10-13)


### Novità

* Analitiche prende risparmio, spesa e rendimento dai dati del periodo scelto ([#359](https://github.com/YonderUrik/buddy-budget/issues/359)) ([ee4e77e](https://github.com/YonderUrik/buddy-budget/commit/ee4e77ed57ac36003480e26f3885f2e690c376eb))

## [0.66.0](https://github.com/YonderUrik/buddy-budget/compare/v0.65.0...v0.66.0) (2026-10-12)


### Novità

* pagina d'errore per le schermate e errori del browser nei log ([#357](https://github.com/YonderUrik/buddy-budget/issues/357)) ([fd62455](https://github.com/YonderUrik/buddy-budget/commit/fd62455ce685e1695685c04ff31a2215fe5e5ff4))

## [0.65.0](https://github.com/YonderUrik/buddy-budget/compare/v0.64.0...v0.65.0) (2026-10-12)


### Novità

* loghi degli esercenti in Movimenti, Abbonamenti e Regole ([#355](https://github.com/YonderUrik/buddy-budget/issues/355)) ([42d2d37](https://github.com/YonderUrik/buddy-budget/commit/42d2d3786671410ff3a2d6e78f35b7d6ecb0de1f))

## [0.64.0](https://github.com/YonderUrik/buddy-budget/compare/v0.63.0...v0.64.0) (2026-10-12)


### Novità

* categorie sicure da sole, Ricategorizza e loghi degli esercenti ([#351](https://github.com/YonderUrik/buddy-budget/issues/351)) ([7c98127](https://github.com/YonderUrik/buddy-budget/commit/7c981277ae4f4a108d4619ee92ca77cf004fae35))
* **landing:** accende i testi sulla cifratura di descrizioni e note ([#349](https://github.com/YonderUrik/buddy-budget/issues/349)) ([74a3ac5](https://github.com/YonderUrik/buddy-budget/commit/74a3ac5491c0101ba3701e9cef5e1c030ec3f40e))
* rendimento atteso di Analitiche dallo storico degli ultimi 24 mesi, cursore fino al 50% ([#353](https://github.com/YonderUrik/buddy-budget/issues/353)) ([fd3bdcb](https://github.com/YonderUrik/buddy-budget/commit/fd3bdcb2ffc48213e8caee7828fc609abd2ffed1))


### Correzioni

* «Fissa il tuo traguardo» nei Primi passi apre un foglio con una sola cifra ([#348](https://github.com/YonderUrik/buddy-budget/issues/348)) ([e490aa1](https://github.com/YonderUrik/buddy-budget/commit/e490aa1fb47482a02b114e3a0ad809f2b0aa780d))
* la pulizia GoCardless elimina le requisition nostre rimaste senza riga e i tentativi collegati senza conti ([#352](https://github.com/YonderUrik/buddy-budget/issues/352)) ([c8ac7ed](https://github.com/YonderUrik/buddy-budget/commit/c8ac7edac9f422e50dcd0a62e7a26a0e30f92edf))

## [0.63.0](https://github.com/YonderUrik/buddy-budget/compare/v0.62.0...v0.63.0) (2026-10-12)


### Novità

* pagina Sicurezza e cifratura dei dati delicati nel database ([#345](https://github.com/YonderUrik/buddy-budget/issues/345)) ([8e48509](https://github.com/YonderUrik/buddy-budget/commit/8e48509bd6461212370a71555a93bb7b9e383fd6))

## [0.62.0](https://github.com/YonderUrik/buddy-budget/compare/v0.61.1...v0.62.0) (2026-10-11)


### Novità

* migliora la categorizzazione con giroconti e istruzioni AI ([#336](https://github.com/YonderUrik/buddy-budget/issues/336)) ([f70a6c7](https://github.com/YonderUrik/buddy-budget/commit/f70a6c75c65d66e7e92fa940cf9fdff5a1a2ce63))

## [0.61.1](https://github.com/YonderUrik/buddy-budget/compare/v0.61.0...v0.61.1) (2026-10-11)


### Correzioni

* **landing:** il foglio si apre nell'app dalla cella del totale, schede più facili da toccare e screenshot leggeri sui telefoni ([#338](https://github.com/YonderUrik/buddy-budget/issues/338)) ([f4b791b](https://github.com/YonderUrik/buddy-budget/commit/f4b791b45038388c438be3d1dd1c9b10a4644c5e))

## [0.61.0](https://github.com/YonderUrik/buddy-budget/compare/v0.60.0...v0.61.0) (2026-10-11)


### Novità

* apertura che si anima, schermate intere, giro dell'app a indice e accesso con esempio animato ([#331](https://github.com/YonderUrik/buddy-budget/issues/331)) ([9a79147](https://github.com/YonderUrik/buddy-budget/commit/9a791472d3e26f7331680a7f9aad086f03002123))
* novità della Panoramica come etichetta accanto alla data ([#334](https://github.com/YonderUrik/buddy-budget/issues/334)) ([9e0c1e9](https://github.com/YonderUrik/buddy-budget/commit/9e0c1e95ac3a9cae7cc9c28e2627eb18514f2ad2))


### Correzioni

* le aliquote mostrano solo i titoli in portafoglio ([#332](https://github.com/YonderUrik/buddy-budget/issues/332)) ([b2109cf](https://github.com/YonderUrik/buddy-budget/commit/b2109cfef283e21feab988bccf8449175154719d))

## [0.60.0](https://github.com/YonderUrik/buddy-budget/compare/v0.59.0...v0.60.0) (2026-10-11)


### Novità

* categorie di default più semplici e passo «Categorie» nell'onboarding ([#328](https://github.com/YonderUrik/buddy-budget/issues/328)) ([0e291e8](https://github.com/YonderUrik/buddy-budget/commit/0e291e84af275ba8c24cb837220e448da45a51bc))
* landing con schermate intere, bandiere e pagine interne nello stile nuovo ([#321](https://github.com/YonderUrik/buddy-budget/issues/321)) ([1bf38c0](https://github.com/YonderUrik/buddy-budget/commit/1bf38c0eb2808e56d416889c1c228dd7fedd5c75))
* limite ai collegamenti bancari GoCardless e rilascio immediato allo scollegamento ([#326](https://github.com/YonderUrik/buddy-budget/issues/326)) ([73d6dc3](https://github.com/YonderUrik/buddy-budget/commit/73d6dc3659236d0e853691b5ea704815e8e01987))
* pagina di accesso come foglio di calcolo ([#322](https://github.com/YonderUrik/buddy-budget/issues/322)) ([a78d1f3](https://github.com/YonderUrik/buddy-budget/commit/a78d1f3a63c89decd88c411fbf69dfa23522784f))
* passo Notifiche nell'onboarding e riepilogo email con liquidità e investimenti ([#325](https://github.com/YonderUrik/buddy-budget/issues/325)) ([77fd835](https://github.com/YonderUrik/buddy-budget/commit/77fd835b560995591955ee29961bea8187fb7808))
* regime fiscale come riga compatta in fondo alla scheda Tasse ([#329](https://github.com/YonderUrik/buddy-budget/issues/329)) ([b9bc66f](https://github.com/YonderUrik/buddy-budget/commit/b9bc66f70760c8a3fd0de27f948586b8bcb0f881))
* segnalazione rapida da ogni pagina e dagli errori, email support@ ([#323](https://github.com/YonderUrik/buddy-budget/issues/323)) ([704baa8](https://github.com/YonderUrik/buddy-budget/commit/704baa84dac39594286aa6cce7ff7b79e0e2406b))


### Correzioni

* fogli dal basso senza flash alla chiusura e con un'animazione più fluida ([#330](https://github.com/YonderUrik/buddy-budget/issues/330)) ([b369d3a](https://github.com/YonderUrik/buddy-budget/commit/b369d3a5cb960d6bd5e22757078e9a0dea472033))
* nessuna scelta di un utente vale per gli altri sugli strumenti comuni ([#327](https://github.com/YonderUrik/buddy-budget/issues/327)) ([f1d3735](https://github.com/YonderUrik/buddy-budget/commit/f1d3735109e69eb8dd138149e13501371dbcdca4))

## [0.59.0](https://github.com/YonderUrik/buddy-budget/compare/v0.58.0...v0.59.0) (2026-10-11)


### Novità

* add common performance benchmark suggestions ([#192](https://github.com/YonderUrik/buddy-budget/issues/192)) ([29c6d78](https://github.com/YonderUrik/buddy-budget/commit/29c6d78fa19457e89994d831d96cc2e7e44d1a77))
* navigazione su telefono, viste dal titolo e un solo pulsante indietro ([#320](https://github.com/YonderUrik/buddy-budget/issues/320)) ([f229026](https://github.com/YonderUrik/buddy-budget/commit/f229026951ff9d24b8c138cf7e6414f7db1e5302))
* rendimenti spiegati e intervalli interattivi nella nuova Performance ([#199](https://github.com/YonderUrik/buddy-budget/issues/199)) ([94f8e7b](https://github.com/YonderUrik/buddy-budget/commit/94f8e7b7bc5703a039f6c61a3a902e007e87ca08))


### Correzioni

* scheda titolo senza intestazione di Investimenti e barre in scala ([#317](https://github.com/YonderUrik/buddy-budget/issues/317)) ([4dacc8c](https://github.com/YonderUrik/buddy-budget/commit/4dacc8c4f2c954295ed09dfd189ede2242e4fe62))
* una sola barra di scorrimento nell'app e niente scroll orizzontale in Investimenti su mobile ([#319](https://github.com/YonderUrik/buddy-budget/issues/319)) ([8150dfb](https://github.com/YonderUrik/buddy-budget/commit/8150dfbf44f1fae284aaf7ffe45f66ff9be72952))

## [0.58.0](https://github.com/YonderUrik/buddy-budget/compare/v0.57.0...v0.58.0) (2026-10-11)


### Novità

* animazione di entrata e uscita delle carte in Categorizza ([#312](https://github.com/YonderUrik/buddy-budget/issues/312)) ([bf30b02](https://github.com/YonderUrik/buddy-budget/commit/bf30b0231704530995601bafbc7dd13462661520))
* fogli dal basso su mobile per popover, dialog e conferme ([#315](https://github.com/YonderUrik/buddy-budget/issues/315)) ([a300112](https://github.com/YonderUrik/buddy-budget/commit/a3001126e6b267bc0eeffec992c51c720bc1fcf6))
* nuova landing «Il foglio» con fonti supportate e scheda tecnica ([#311](https://github.com/YonderUrik/buddy-budget/issues/311)) ([d4a2f08](https://github.com/YonderUrik/buddy-budget/commit/d4a2f0836ea4c0d187af8fdb0bb8ca499c1c358a))
* scheda titolo ripensata e indicatori fondamentali ([#316](https://github.com/YonderUrik/buddy-budget/issues/316)) ([16e9405](https://github.com/YonderUrik/buddy-budget/commit/16e9405c9e3977873b6eeaf5887b1082f01bf469))
* transizioni fluide tra le sezioni nella sidebar e nella barra mobile ([#313](https://github.com/YonderUrik/buddy-budget/issues/313)) ([e0a4e35](https://github.com/YonderUrik/buddy-budget/commit/e0a4e350ec1d4bd0603f4c464430970f0fc2309a))

## [0.57.0](https://github.com/YonderUrik/buddy-budget/compare/v0.56.0...v0.57.0) (2026-10-11)


### Novità

* scala a fasce colorate nella scheda «Quanto rischia» ([#308](https://github.com/YonderUrik/buddy-budget/issues/308)) ([e036718](https://github.com/YonderUrik/buddy-budget/commit/e036718dffc437c872cd64d9390e368c499d2dbc))


### Refactoring

* testi dell'app più brevi e meno artificiosi ([#309](https://github.com/YonderUrik/buddy-budget/issues/309)) ([7d2204c](https://github.com/YonderUrik/buddy-budget/commit/7d2204c9abef78f47c166fc24c1faa77f7b8af61))

## [0.56.0](https://github.com/YonderUrik/buddy-budget/compare/v0.55.0...v0.56.0) (2026-10-11)


### Novità

* dettaglio dell'analisi a schede, lista importazioni chiara e importazioni degli investimenti in un dialog ([#305](https://github.com/YonderUrik/buddy-budget/issues/305)) ([d3a25e3](https://github.com/YonderUrik/buddy-budget/commit/d3a25e39f2f0fb50424a4623c458bcadbcbe1bc8))

## [0.55.0](https://github.com/YonderUrik/buddy-budget/compare/v0.54.0...v0.55.0) (2026-10-11)


### Novità

* avviso e eliminazione degli account inattivi da 90 giorni ([#304](https://github.com/YonderUrik/buddy-budget/issues/304)) ([e380a7c](https://github.com/YonderUrik/buddy-budget/commit/e380a7cc1f379fae3db4687a1b58f847eab9d0e2))

## [0.54.0](https://github.com/YonderUrik/buddy-budget/compare/v0.53.0...v0.54.0) (2026-10-11)


### Novità

* foglio con ricerca e griglia di icone per scegliere un'altra categoria in Categorizza ([#303](https://github.com/YonderUrik/buddy-budget/issues/303)) ([440259b](https://github.com/YonderUrik/buddy-budget/commit/440259bd07ae1cec8379a62a64d988241800b2c9))
* importazioni personali con «File ricevuto», isola globale e rapporto per file ([#301](https://github.com/YonderUrik/buddy-budget/issues/301)) ([8d6ffde](https://github.com/YonderUrik/buddy-budget/commit/8d6ffded3149ca4c24cfe48d84202d3aadbeb8ce))

## [0.53.0](https://github.com/YonderUrik/buddy-budget/compare/v0.52.0...v0.53.0) (2026-10-11)


### Novità

* Altro più corto e Impostazioni a gruppi con anteprime ([#298](https://github.com/YonderUrik/buddy-budget/issues/298)) ([cfa83e7](https://github.com/YonderUrik/buddy-budget/commit/cfa83e7c0fb4093594af2e65d634517f9c9ae6be))
* Categorizza su mobile con la carta a tutto schermo e soglia visibile ([#296](https://github.com/YonderUrik/buddy-budget/issues/296)) ([b470694](https://github.com/YonderUrik/buddy-budget/commit/b470694e20225b7201cbf23e13424e15de395d81))


### Correzioni

* isolamento tra utenti (ricerca strumenti, GoCardless, commento AI, logout) ([#297](https://github.com/YonderUrik/buddy-budget/issues/297)) ([f830c5e](https://github.com/YonderUrik/buddy-budget/commit/f830c5e51b759889bc2159c992493439cf15ce94))

## [0.52.0](https://github.com/YonderUrik/buddy-budget/compare/v0.51.0...v0.52.0) (2026-10-11)


### Novità

* striscia Novità in Panoramica, catalogo e landing per Categorizza con l'AI ([#294](https://github.com/YonderUrik/buddy-budget/issues/294)) ([008ab6a](https://github.com/YonderUrik/buddy-budget/commit/008ab6a59958ec2b5e8a0d9f1c026611864cca16))

## [0.51.0](https://github.com/YonderUrik/buddy-budget/compare/v0.50.2...v0.51.0) (2026-10-11)


### Novità

* categorizzazione con Jev, proposte dopo sync/import e carte «Tinder» ([#289](https://github.com/YonderUrik/buddy-budget/issues/289)) ([28a5e8f](https://github.com/YonderUrik/buddy-budget/commit/28a5e8f58bc6ebb4fbefdd221bc63aba52a623ee))

## [0.50.2](https://github.com/YonderUrik/buddy-budget/compare/v0.50.1...v0.50.2) (2026-10-11)


### Correzioni

* **landing:** redirect nginx senza porta interna e senza slash finale ([#291](https://github.com/YonderUrik/buddy-budget/issues/291)) ([fb4b18e](https://github.com/YonderUrik/buddy-budget/commit/fb4b18e8df79925653f1702cd099d9fd57724ec6))

## [0.50.1](https://github.com/YonderUrik/buddy-budget/compare/v0.50.0...v0.50.1) (2026-10-11)


### Prestazioni

* scheletro di caricamento, niente salti in Liquidità e cache dello storico patrimonio ([#288](https://github.com/YonderUrik/buddy-budget/issues/288)) ([15387ed](https://github.com/YonderUrik/buddy-budget/commit/15387edd1318f27370d4c7ce7fae98d7efc407b8))

## [0.50.0](https://github.com/YonderUrik/buddy-budget/compare/v0.49.1...v0.50.0) (2026-10-11)


### Novità

* form a passi (onboarding, conto, movimento, operazione, import, debito, pensione) ([#283](https://github.com/YonderUrik/buddy-budget/issues/283)) ([4cca4c5](https://github.com/YonderUrik/buddy-budget/commit/4cca4c50c561ac71d59a31588d6630dd42b66a93))
* primi passi in Panoramica e dati d'esempio azzerabili ([#275](https://github.com/YonderUrik/buddy-budget/issues/275)) ([872f4bc](https://github.com/YonderUrik/buddy-budget/commit/872f4bc9102a27834f45077fd87520f353c44469))
* scheda Abbonamenti in Liquidità, rilevati dai movimenti ([#277](https://github.com/YonderUrik/buddy-budget/issues/277)) ([23fe20d](https://github.com/YonderUrik/buddy-budget/commit/23fe20d1572f82d70f89838910220b1837ad6714))
* self-hosting con Docker Compose e immagini multi-arch su ghcr.io ([#274](https://github.com/YonderUrik/buddy-budget/issues/274)) ([df96a1d](https://github.com/YonderUrik/buddy-budget/commit/df96a1d664dd2a90dd9a71ed4e5a57bdd8e3159e))


### Correzioni

* **landing:** correzioni tecniche dall'audit SEO (email, dati strutturati, HSTS, title) ([#281](https://github.com/YonderUrik/buddy-budget/issues/281)) ([1d3a841](https://github.com/YonderUrik/buddy-budget/commit/1d3a84115141de88668ed1c6c848fbe685dc0140))

## [0.49.1](https://github.com/YonderUrik/buddy-budget/compare/v0.49.0...v0.49.1) (2026-10-11)


### Correzioni

* landing, tolta la cifra demo incoerente e sistemato il piè di pagina su telefono ([#282](https://github.com/YonderUrik/buddy-budget/issues/282)) ([814243f](https://github.com/YonderUrik/buddy-budget/commit/814243f2d302b0953b4b102ced2b7bee0134c934))

## [0.49.0](https://github.com/YonderUrik/buddy-budget/compare/v0.48.0...v0.49.0) (2026-10-10)


### Novità

* email di riepilogo e avvisi con disiscrizione a un clic ([#273](https://github.com/YonderUrik/buddy-budget/issues/273)) ([5967767](https://github.com/YonderUrik/buddy-budget/commit/5967767795b39a74492cc583fc0af144d592dde4))

## [0.48.0](https://github.com/YonderUrik/buddy-budget/compare/v0.47.0...v0.48.0) (2026-10-10)


### Novità

* tema e «Nascondi importi» passano nel menu utente ([#269](https://github.com/YonderUrik/buddy-budget/issues/269)) ([3c5ab01](https://github.com/YonderUrik/buddy-budget/commit/3c5ab0154c4628380181c7b9720f8ba0116961fe))

## [0.47.0](https://github.com/YonderUrik/buddy-budget/compare/v0.46.0...v0.47.0) (2026-10-10)


### Novità

* viste delle sezioni come controllo segmentato su desktop e menu su mobile ([#271](https://github.com/YonderUrik/buddy-budget/issues/271)) ([78fd96d](https://github.com/YonderUrik/buddy-budget/commit/78fd96dc443ec2107192dabf3937a60c02f12d29))

## [0.46.0](https://github.com/YonderUrik/buddy-budget/compare/v0.45.0...v0.46.0) (2026-10-10)


### Novità

* costi e imposte del Portafoglio in un pulsante con popover, schede senza barra orizzontale ([#267](https://github.com/YonderUrik/buddy-budget/issues/267)) ([3add343](https://github.com/YonderUrik/buddy-budget/commit/3add3435c85e1c1571ee21932afefabb7ecc7898))

## [0.45.0](https://github.com/YonderUrik/buddy-budget/compare/v0.44.2...v0.45.0) (2026-10-10)


### Novità

* **landing:** Markdown per gli agenti (Accept: text/markdown) e Content-Signal in robots.txt ([#268](https://github.com/YonderUrik/buddy-budget/issues/268)) ([d0b92e1](https://github.com/YonderUrik/buddy-budget/commit/d0b92e13dd7bb1e5ee63f175d58f1ff6062fa490))

## [0.44.2](https://github.com/YonderUrik/buddy-budget/compare/v0.44.1...v0.44.2) (2026-10-10)


### Correzioni

* **landing:** favicon quadrata e favicon.ico per Google ([#262](https://github.com/YonderUrik/buddy-budget/issues/262)) ([c37b8bf](https://github.com/YonderUrik/buddy-budget/commit/c37b8bff5abe1d2e5ed72e3219635ff4fb308c77))

## [0.44.1](https://github.com/YonderUrik/buddy-budget/compare/v0.44.0...v0.44.1) (2026-10-10)


### Correzioni

* **deps:** proxy-addr 2.0.8 (alert Dependabot 127) ([#263](https://github.com/YonderUrik/buddy-budget/issues/263)) ([22e0691](https://github.com/YonderUrik/buddy-budget/commit/22e0691fdc4c964ebfdcf221c49b56a820e560da))

## [0.44.0](https://github.com/YonderUrik/buddy-budget/compare/v0.43.1...v0.44.0) (2026-10-10)


### Novità

* **landing:** aree dell'app, punti di sicurezza senza illustrazioni e blocco Codice aperto ([#259](https://github.com/YonderUrik/buddy-budget/issues/259)) ([bbce329](https://github.com/YonderUrik/buddy-budget/commit/bbce329a2dba7772d53cdd94c839845a941113ed))

## [0.43.1](https://github.com/YonderUrik/buddy-budget/compare/v0.43.0...v0.43.1) (2026-10-10)


### Correzioni

* **deps:** bump @number-flow/react ([#257](https://github.com/YonderUrik/buddy-budget/issues/257)) ([3c91793](https://github.com/YonderUrik/buddy-budget/commit/3c91793612700a588fbbbe2fe9a86a9817089f82))

## [0.43.0](https://github.com/YonderUrik/buddy-budget/compare/v0.42.0...v0.43.0) (2026-10-10)


### Novità

* testi animati, numeri che scorrono e transizioni elastiche ([#254](https://github.com/YonderUrik/buddy-budget/issues/254)) ([fe04b38](https://github.com/YonderUrik/buddy-budget/commit/fe04b38266320b4cf5510c44b6dbd3ccb122e9c7))

## [0.42.0](https://github.com/YonderUrik/buddy-budget/compare/v0.41.0...v0.42.0) (2026-10-10)


### Novità

* pagina Aiuto e segnalazioni ([#245](https://github.com/YonderUrik/buddy-budget/issues/245)) ([61c1189](https://github.com/YonderUrik/buddy-budget/commit/61c1189984cd828a331f9f71ecaa24b81d8c27c3))

## [0.41.0](https://github.com/YonderUrik/buddy-budget/compare/v0.40.0...v0.41.0) (2026-10-10)


### Novità

* Investimenti più pulito su mobile e rimozione del confronto tra broker ([#247](https://github.com/YonderUrik/buddy-budget/issues/247)) ([d330969](https://github.com/YonderUrik/buddy-budget/commit/d330969610222e3214a28646b8252c589f5b2eb7))

## [0.40.0](https://github.com/YonderUrik/buddy-budget/compare/v0.39.0...v0.40.0) (2026-10-10)


### Novità

* menu «Altro» a tutto schermo su mobile ([#249](https://github.com/YonderUrik/buddy-budget/issues/249)) ([27a55cc](https://github.com/YonderUrik/buddy-budget/commit/27a55cc22f5f32916258a0120413cd3aaeb44bc3))

## [0.39.0](https://github.com/YonderUrik/buddy-budget/compare/v0.38.1...v0.39.0) (2026-10-10)


### Novità

* template grafico per le email transazionali ([#246](https://github.com/YonderUrik/buddy-budget/issues/246)) ([56aef9a](https://github.com/YonderUrik/buddy-budget/commit/56aef9a68592dbab6870c5289254d2699e7a3999))

## [0.38.1](https://github.com/YonderUrik/buddy-budget/compare/v0.38.0...v0.38.1) (2026-10-09)


### Correzioni

* schermate intere nei passi e in Tutte le funzioni ([#243](https://github.com/YonderUrik/buddy-budget/issues/243)) ([94b24c3](https://github.com/YonderUrik/buddy-budget/commit/94b24c3f2cd1b51e157aa5f3748c328eac9a6614))

## [0.38.0](https://github.com/YonderUrik/buddy-budget/compare/v0.37.0...v0.38.0) (2026-10-09)


### Novità

* nuova landing con regole italiane, metodo, confronto, pagine interne allineate e llms.txt ([#240](https://github.com/YonderUrik/buddy-budget/issues/240)) ([b50803d](https://github.com/YonderUrik/buddy-budget/commit/b50803d6c8a124919de1cb2a9083693a21fc1372))

## [0.37.0](https://github.com/YonderUrik/buddy-budget/compare/v0.36.0...v0.37.0) (2026-10-09)


### Novità

* flussi di aggiunta di Liquidità più chiari e accessibili (conto, banca, movimento, import CSV/Excel) ([#238](https://github.com/YonderUrik/buddy-budget/issues/238)) ([91edced](https://github.com/YonderUrik/buddy-budget/commit/91edced70eee716180d96eb1b05eec0277b4899e))

## [0.36.0](https://github.com/YonderUrik/buddy-budget/compare/v0.35.0...v0.36.0) (2026-10-09)


### Novità

* il grafico del login scorre come un nastro ([#236](https://github.com/YonderUrik/buddy-budget/issues/236)) ([147b2b3](https://github.com/YonderUrik/buddy-budget/commit/147b2b37e99dc555a4daf8920f762bc4e52fda12))

## [0.35.0](https://github.com/YonderUrik/buddy-budget/compare/v0.34.1...v0.35.0) (2026-10-09)


### Novità

* login «Orizzonte» nello stile della Panoramica ([#232](https://github.com/YonderUrik/buddy-budget/issues/232)) ([82482da](https://github.com/YonderUrik/buddy-budget/commit/82482da7e7aa5d55595500e7d1e302e497bbe875))

## [0.34.1](https://github.com/YonderUrik/buddy-budget/compare/v0.34.0...v0.34.1) (2026-10-09)


### Refactoring

* importazioni compatte e pagina I tuoi CSV nello stile della Panoramica ([#230](https://github.com/YonderUrik/buddy-budget/issues/230)) ([c1994c1](https://github.com/YonderUrik/buddy-budget/commit/c1994c159d00e12dad6e818f1a97ad20f3753641))

## [0.34.0](https://github.com/YonderUrik/buddy-budget/compare/v0.33.1...v0.34.0) (2026-10-09)


### Novità

* sidebar con scadenze e obiettivo FIRE, barra in basso su mobile e moduli configurabili ([#231](https://github.com/YonderUrik/buddy-budget/issues/231)) ([fe3fbaa](https://github.com/YonderUrik/buddy-budget/commit/fe3fbaa4e1fe9ce364e871d2b7948b006e61ee9b))

## [0.33.1](https://github.com/YonderUrik/buddy-budget/compare/v0.33.0...v0.33.1) (2026-10-09)


### Correzioni

* la sidebar non mostra più una seconda barra di scroll accanto a quella della pagina ([#228](https://github.com/YonderUrik/buddy-budget/issues/228)) ([3de61b8](https://github.com/YonderUrik/buddy-budget/commit/3de61b8f393aee33a8206bdf5706c68d4b9f2239))

## [0.33.0](https://github.com/YonderUrik/buddy-budget/compare/v0.32.0...v0.33.0) (2026-10-09)


### Novità

* Analitiche con cursori «e se…» nello stile della Panoramica ([#225](https://github.com/YonderUrik/buddy-budget/issues/225)) ([bb327f9](https://github.com/YonderUrik/buddy-budget/commit/bb327f9c026bac2f41535f693ee6a4176d98125f))

## [0.32.0](https://github.com/YonderUrik/buddy-budget/compare/v0.31.0...v0.32.0) (2026-10-09)


### Novità

* nuovo flusso e testi del dialog Importa operazioni ([#223](https://github.com/YonderUrik/buddy-budget/issues/223)) ([da46687](https://github.com/YonderUrik/buddy-budget/commit/da466871fd27d5abadcc2a7153339d7be4fb1570))


### Correzioni

* il guadagno degli Investimenti segue il periodo scelto e gli switch di reinvestimento spiegano l'effetto ([#221](https://github.com/YonderUrik/buddy-budget/issues/221)) ([3e8b761](https://github.com/YonderUrik/buddy-budget/commit/3e8b7615ead91973b0aa459e83d30efc790f7ff9))

## [0.31.0](https://github.com/YonderUrik/buddy-budget/compare/v0.30.1...v0.31.0) (2026-10-09)


### Novità

* Investimenti, il titolo si apre dalle Posizioni o con la ricerca; via la scheda Titoli ([#222](https://github.com/YonderUrik/buddy-budget/issues/222)) ([a59b50d](https://github.com/YonderUrik/buddy-budget/commit/a59b50dff81dd3617d9f93919e811a28b2e4ca8d))


### Refactoring

* Pensione nello stile della Panoramica ([#218](https://github.com/YonderUrik/buddy-budget/issues/218)) ([5d5d532](https://github.com/YonderUrik/buddy-budget/commit/5d5d5326bb219a50ed3411b5b2c113e6b1f16877))

## [0.30.1](https://github.com/YonderUrik/buddy-budget/compare/v0.30.0...v0.30.1) (2026-10-08)


### Correzioni

* l'import non collega la quotazione se l'ISIN esiste in un'altra valuta ([#217](https://github.com/YonderUrik/buddy-budget/issues/217)) ([09bd483](https://github.com/YonderUrik/buddy-budget/commit/09bd4837e3b315dad709c7a4ca96f237d157613e))

## [0.30.0](https://github.com/YonderUrik/buddy-budget/compare/v0.29.0...v0.30.0) (2026-10-08)


### Novità

* Investimenti, tutte le schede, nello stile della Panoramica ([#184](https://github.com/YonderUrik/buddy-budget/issues/184)) ([410104e](https://github.com/YonderUrik/buddy-budget/commit/410104e3e4f316241d7f3db560087eb130f7a42f))

## [0.29.0](https://github.com/YonderUrik/buddy-budget/compare/v0.28.0...v0.29.0) (2026-10-08)


### Novità

* l'import collega anche gli strumenti manuali già presenti alla quotazione ([#214](https://github.com/YonderUrik/buddy-budget/issues/214)) ([1393937](https://github.com/YonderUrik/buddy-budget/commit/1393937c06970aeb0946b28f6d5f14863bb37c00))

## [0.28.0](https://github.com/YonderUrik/buddy-budget/compare/v0.27.0...v0.28.0) (2026-10-08)


### Novità

* l'import da rendiconto collega in automatico la quotazione trovata ([#211](https://github.com/YonderUrik/buddy-budget/issues/211)) ([007cc14](https://github.com/YonderUrik/buddy-budget/commit/007cc14c55f9a5b7c004e065056a47aa85fef107))

## [0.27.0](https://github.com/YonderUrik/buddy-budget/compare/v0.26.0...v0.27.0) (2026-10-08)


### Novità

* l'import da rendiconto dice se esiste una quotazione da collegare ([#209](https://github.com/YonderUrik/buddy-budget/issues/209)) ([2b124fa](https://github.com/YonderUrik/buddy-budget/commit/2b124fa7e7238403107393198db0f027f8e8416d))

## [0.26.0](https://github.com/YonderUrik/buddy-budget/compare/v0.25.0...v0.26.0) (2026-10-08)


### Novità

* collega gli strumenti importati a una quotazione con OpenFIGI ([#207](https://github.com/YonderUrik/buddy-budget/issues/207)) ([242ca1f](https://github.com/YonderUrik/buddy-budget/commit/242ca1fac8bebca7288ddd7e469bf247c4d1692c))

## [0.25.0](https://github.com/YonderUrik/buddy-budget/compare/v0.24.0...v0.25.0) (2026-10-08)


### Novità

* logo Fineco nella scelta del provider di import ([#205](https://github.com/YonderUrik/buddy-budget/issues/205)) ([f5618a8](https://github.com/YonderUrik/buddy-budget/commit/f5618a8e23dde5a5c50df91974acad2be21a5fff))

## [0.24.0](https://github.com/YonderUrik/buddy-budget/compare/v0.23.2...v0.24.0) (2026-10-08)


### Novità

* import Fineco (Movimenti Dossier Titoli) negli Investimenti ([#203](https://github.com/YonderUrik/buddy-budget/issues/203)) ([4049090](https://github.com/YonderUrik/buddy-budget/commit/40490908d448be8f6206440527634e391f1bb404))

## [0.23.2](https://github.com/YonderUrik/buddy-budget/compare/v0.23.1...v0.23.2) (2026-10-08)


### Correzioni

* import Trade Republic con ricezioni gratuite di crypto e imposte in ritardo ([#201](https://github.com/YonderUrik/buddy-budget/issues/201)) ([d6fde91](https://github.com/YonderUrik/buddy-budget/commit/d6fde91a359ac74b03e8c85d415346ee88998d24))

## [0.23.1](https://github.com/YonderUrik/buddy-budget/compare/v0.23.0...v0.23.1) (2026-10-08)


### Correzioni

* torta interattiva e tooltip nei grafici di Liquidità ([#198](https://github.com/YonderUrik/buddy-budget/issues/198)) ([d2421a5](https://github.com/YonderUrik/buddy-budget/commit/d2421a5fde169f19455c78910ae602d0d52e9821))

## [0.23.0](https://github.com/YonderUrik/buddy-budget/compare/v0.22.0...v0.23.0) (2026-10-08)


### Novità

* rimuove Pianifica e trasforma Da sistemare in un badge su Movimenti ([#183](https://github.com/YonderUrik/buddy-budget/issues/183)) ([4300840](https://github.com/YonderUrik/buddy-budget/commit/4300840358343cb9f5ef81f74ab198008013ebf8))

## [0.22.0](https://github.com/YonderUrik/buddy-budget/compare/v0.21.0...v0.22.0) (2026-10-08)


### Novità

* **import:** add private AI-generated CSV parsers ([#181](https://github.com/YonderUrik/buddy-budget/issues/181)) ([895c51a](https://github.com/YonderUrik/buddy-budget/commit/895c51ac117760ff550e180c8fe3d57491875c03))

## [0.21.0](https://github.com/YonderUrik/buddy-budget/compare/v0.20.0...v0.21.0) (2026-10-08)


### Novità

* unisce Conti e Movimenti nella sezione Liquidità ([#186](https://github.com/YonderUrik/buddy-budget/issues/186)) ([dd81dca](https://github.com/YonderUrik/buddy-budget/commit/dd81dcaf6f199e0db0c2f9b5d5b63f46635b03ff))


### Correzioni

* **deps:** bump next from 16.3.7 to 16.3.8 ([#188](https://github.com/YonderUrik/buddy-budget/issues/188)) ([d00191a](https://github.com/YonderUrik/buddy-budget/commit/d00191a3b1804e1de37a5d3ad25cc97883e2f527))
* **deps:** bump next from 16.3.7 to 16.3.8 in /landing ([#189](https://github.com/YonderUrik/buddy-budget/issues/189)) ([d60f318](https://github.com/YonderUrik/buddy-budget/commit/d60f318a1b65af103a2ae2ad095f0542f0999837))
* rimuovi la sezione Pianifica ([#193](https://github.com/YonderUrik/buddy-budget/issues/193)) ([ba6c6f8](https://github.com/YonderUrik/buddy-budget/commit/ba6c6f881cf8caf8f7c64a080bab9a3a16892d43))

## [0.20.0](https://github.com/YonderUrik/buddy-budget/compare/v0.19.0...v0.20.0) (2026-10-08)


### Novità

* torta del patrimonio in Panoramica con etichette sobrie e interazione ([#185](https://github.com/YonderUrik/buddy-budget/issues/185)) ([b2dbf7d](https://github.com/YonderUrik/buddy-budget/commit/b2dbf7d5f26168c5c79457dfe7fa30603417b985))

## [0.19.0](https://github.com/YonderUrik/buddy-budget/compare/v0.18.0...v0.19.0) (2026-10-06)


### Novità

* import Trade Republic investments and account transactions ([#178](https://github.com/YonderUrik/buddy-budget/issues/178)) ([6349fd6](https://github.com/YonderUrik/buddy-budget/commit/6349fd62b5485dfb2dc0b324d6431c6ccbd4d2b3))

## [0.18.0](https://github.com/YonderUrik/buddy-budget/compare/v0.17.0...v0.18.0) (2026-10-06)


### Novità

* panoramica a tessere con ritmo del mese, scadenze e investimenti ([#176](https://github.com/YonderUrik/buddy-budget/issues/176)) ([1d158c9](https://github.com/YonderUrik/buddy-budget/commit/1d158c9270ddd361c6f99ba50799f0c7daee71ff))

## [0.17.0](https://github.com/YonderUrik/buddy-budget/compare/v0.16.0...v0.17.0) (2026-10-06)


### Novità

* add dividend summaries and payment details ([#174](https://github.com/YonderUrik/buddy-budget/issues/174)) ([b6249cd](https://github.com/YonderUrik/buddy-budget/commit/b6249cd85c5233177f66c43855f5a534cf53cfb0))

## [0.16.0](https://github.com/YonderUrik/buddy-budget/compare/v0.15.1...v0.16.0) (2026-10-06)


### Novità

* add YTD and custom portfolio chart intervals ([#172](https://github.com/YonderUrik/buddy-budget/issues/172)) ([bc333ee](https://github.com/YonderUrik/buddy-budget/commit/bc333eea48128fd1f272ea6980c14dcda0b3c1c7))

## [0.15.1](https://github.com/YonderUrik/buddy-budget/compare/v0.15.0...v0.15.1) (2026-10-06)


### Correzioni

* simplify cash information in portfolio overview ([#170](https://github.com/YonderUrik/buddy-budget/issues/170)) ([6195e41](https://github.com/YonderUrik/buddy-budget/commit/6195e414a6085b620d9b4236b989b452ac0c3186))

## [0.15.0](https://github.com/YonderUrik/buddy-budget/compare/v0.14.1...v0.15.0) (2026-10-06)


### Novità

* simulate reinvested investment costs and taxes ([#169](https://github.com/YonderUrik/buddy-budget/issues/169)) ([d70f166](https://github.com/YonderUrik/buddy-budget/commit/d70f16664bf3cea2daf3900debd54e2c05a13840))


### Refactoring

* move investment import management into operations ([#163](https://github.com/YonderUrik/buddy-budget/issues/163)) ([65c4468](https://github.com/YonderUrik/buddy-budget/commit/65c4468f9a1ba59f9f87b5a1f4f9e33d7778f094))

## [0.14.1](https://github.com/YonderUrik/buddy-budget/compare/v0.14.0...v0.14.1) (2026-10-06)


### Correzioni

* nomi lunghi dei debiti non allargano più la pagina su telefono ([#164](https://github.com/YonderUrik/buddy-budget/issues/164)) ([124dd56](https://github.com/YonderUrik/buddy-budget/commit/124dd566f893d2247dd0038825987e87030f34be))

## [0.14.0](https://github.com/YonderUrik/buddy-budget/compare/v0.13.1...v0.14.0) (2026-10-06)


### Novità

* manage investment imports and compare broker portfolios ([#148](https://github.com/YonderUrik/buddy-budget/issues/148)) ([a0c4441](https://github.com/YonderUrik/buddy-budget/commit/a0c4441aed309fa20ecab54c501cf885241dabb6))

## [0.13.1](https://github.com/YonderUrik/buddy-budget/compare/v0.13.0...v0.13.1) (2026-10-06)


### Correzioni

* il piano di ammortamento su telefono è una lista di schede, senza scroll orizzontale ([#161](https://github.com/YonderUrik/buddy-budget/issues/161)) ([15a22f5](https://github.com/YonderUrik/buddy-budget/commit/15a22f55c391c7f0430ebc19da1cd64e80093fe5))

## [0.13.0](https://github.com/YonderUrik/buddy-budget/compare/v0.12.0...v0.13.0) (2026-10-06)


### Novità

* Debiti ridisegnata con priorità e azioni, Simulatore dentro i finanziamenti, via il credit Lombard ([#158](https://github.com/YonderUrik/buddy-budget/issues/158)) ([784fd0f](https://github.com/YonderUrik/buddy-budget/commit/784fd0fbe302cc825e79293652539eb08e9c051e))

## [0.12.0](https://github.com/YonderUrik/buddy-budget/compare/v0.11.0...v0.12.0) (2026-10-05)


### Novità

* icone degli strumenti in Posizioni (crypto, marchi azionari, sigle degli emittenti) ([#154](https://github.com/YonderUrik/buddy-budget/issues/154)) ([de26a47](https://github.com/YonderUrik/buddy-budget/commit/de26a4715e8d5ca6b530f056a94308164d55c866))

## [0.11.0](https://github.com/YonderUrik/buddy-budget/compare/v0.10.0...v0.11.0) (2026-10-05)


### Novità

* scheda Diversificazione ridisegnata con mappa, icone e sovrapposizioni in parole ([#150](https://github.com/YonderUrik/buddy-budget/issues/150)) ([ac78add](https://github.com/YonderUrik/buddy-budget/commit/ac78add880172ae260b4633b01637c16d92c4d1b))

## [0.10.0](https://github.com/YonderUrik/buddy-budget/compare/v0.9.0...v0.10.0) (2026-10-04)


### Novità

* **analitiche:** quattro domande in una pagina al posto di sei schede ([#131](https://github.com/YonderUrik/buddy-budget/issues/131)) ([34a70c6](https://github.com/YonderUrik/buddy-budget/commit/34a70c65ce8d84733fb2729d55cfbe63c5bfe59e))

## [0.9.0](https://github.com/YonderUrik/buddy-budget/compare/v0.8.0...v0.9.0) (2026-10-04)


### Novità

* reconcile and manage IBKR and DEGIRO portfolio imports ([#140](https://github.com/YonderUrik/buddy-budget/issues/140)) ([876782b](https://github.com/YonderUrik/buddy-budget/commit/876782be45c653799dbb170d3aff8beb1b084c40))

## [0.8.0](https://github.com/YonderUrik/buddy-budget/compare/v0.7.1...v0.8.0) (2026-10-04)


### Novità

* card "Quanto rischia" più chiara, con livello di rischio, frasi semplici e dettagli a scomparsa ([#133](https://github.com/YonderUrik/buddy-budget/issues/133)) ([7858c1f](https://github.com/YonderUrik/buddy-budget/commit/7858c1f45694cbee49fcac2ce9c77a3c46a8b886))

## [0.7.1](https://github.com/YonderUrik/buddy-budget/compare/v0.7.0...v0.7.1) (2026-10-04)


### Refactoring

* rimuove i Piani di accumulo (PAC) da Investimenti ([#130](https://github.com/YonderUrik/buddy-budget/issues/130)) ([a75d932](https://github.com/YonderUrik/buddy-budget/commit/a75d932edc61054078d58db06e856a4dae489b33))

## [0.7.0](https://github.com/YonderUrik/buddy-budget/compare/v0.6.0...v0.7.0) (2026-10-04)


### Novità

* posizioni degli investimenti compatte, tabella su desktop e schede espandibili su mobile ([#127](https://github.com/YonderUrik/buddy-budget/issues/127)) ([019fe19](https://github.com/YonderUrik/buddy-budget/commit/019fe19c97c3b405c0225733479dda64361c0744))

## [0.6.0](https://github.com/YonderUrik/buddy-budget/compare/v0.5.0...v0.6.0) (2026-10-03)


### Novità

* **analitiche:** guida passo passo con i numeri dell'utente in ogni scheda ([#124](https://github.com/YonderUrik/buddy-budget/issues/124)) ([bd874b1](https://github.com/YonderUrik/buddy-budget/commit/bd874b1aaa55e424582a548f04ce9ff802c16404))

## [0.5.0](https://github.com/YonderUrik/buddy-budget/compare/v0.4.1...v0.5.0) (2026-10-03)


### Novità

* **panoramica:** legenda interattiva nel grafico del patrimonio e senza voce Debiti ([#119](https://github.com/YonderUrik/buddy-budget/issues/119)) ([796df6e](https://github.com/YonderUrik/buddy-budget/commit/796df6ede0687064b0a3f04373d9c385d19725dd))
* sezione Analitiche per strumenti avanzati (FIRE, simulazioni, rischio, costi) ([#122](https://github.com/YonderUrik/buddy-budget/issues/122)) ([2740090](https://github.com/YonderUrik/buddy-budget/commit/2740090da88e6a2dd088988843fb9b7cc8abdcfd))

## [0.4.1](https://github.com/YonderUrik/buddy-budget/compare/v0.4.0...v0.4.1) (2026-10-03)


### Correzioni

* **deps:** bump the patch group with 12 updates ([#116](https://github.com/YonderUrik/buddy-budget/issues/116)) ([39b5adb](https://github.com/YonderUrik/buddy-budget/commit/39b5adb46ad936c5b2036feee08a0c604c8ddff1))

## [0.4.0](https://github.com/YonderUrik/buddy-budget/compare/v0.3.0...v0.4.0) (2026-10-03)


### Novità

* **pensione:** import delle fotografie da CSV o Excel ([#95](https://github.com/YonderUrik/buddy-budget/issues/95)) ([689f1b8](https://github.com/YonderUrik/buddy-budget/commit/689f1b8fc418d2ebb98ec72658ea88b37ff498c6))

## [0.3.0](https://github.com/YonderUrik/buddy-budget/compare/v0.2.0...v0.3.0) (2026-10-03)


### Novità

* **investments:** add Interactive Brokers statement backend ([#99](https://github.com/YonderUrik/buddy-budget/issues/99)) ([ad4fe8c](https://github.com/YonderUrik/buddy-budget/commit/ad4fe8c4d3cd3083bc10522666d9c93979123edc))
* **investments:** scelta del provider nell'import (Interactive Brokers, Yahoo Finance, altro CSV) ([#101](https://github.com/YonderUrik/buddy-budget/issues/101)) ([a14b1f5](https://github.com/YonderUrik/buddy-budget/commit/a14b1f573eb1ed0699e02fdbc4ff37bc6dca2429))

## 0.2.0 — 2026-10-03

Prima versione numerata. Prima di questa data l'app riportava sempre `0.1.0` e ogni deploy si riconosceva solo dall'hash del commit; non è stata ricostruita una storia retroattiva. Questa release è il punto di partenza: comprende tutto ciò che c'era su `main` (conti e Open Banking, movimenti e categorie, investimenti, debiti, pensione, impostazioni, osservabilità, landing). Lo storico completo resta nelle PR chiuse e in `docs/decision-log.md`.
