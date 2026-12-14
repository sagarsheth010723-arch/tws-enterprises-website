# TradeWithSaagar V23

Upload the extracted files at the Pages publishing root, including the existing economic-releases workflow. MENU contains About, Services, Tools, Course Book and Contact. Tools groups Market Lab, Charting and Economic Calendar.

Global Sessions can read an HTTPS Server-Sent Events relay configured in config.js as settings.sessionQuoteStream. Supply an endpoint operated by a provider or publisher entitled to display the instruments on your public domain. Keep vendor credentials on the server. The relay must permit the site's origin, use text/event-stream, disable proxy buffering, and emit one JSON object per default message. Required fields are session (NSE for Indian cash including BSE, NYSE for US, LSE for London, TSE for Tokyo), symbol (exchange-qualified name), provider, unit (currency or index points), price (positive number), timestamp (original exchange tick time in epoch milliseconds), mode (realtime) and trading (boolean). The relay must validate source, market state, exchange timestamp and entitlements upstream. No cached snapshots or indicative CFD substitutions. Browser hides ticks aged five seconds, clears disconnected feeds and refreshes when switching exchanges. MCX links directly to the exchange. The distributed configuration has no production feed connected.

## V22 background

Upload the ZIP contents over V21 without deleting unrelated repository files. The dashboard displays official exchange links and scheduled hours. A confirmed public-display feed is required to resume on-site prices and rankings. The old provider, closing snapshot and device price observations are excluded. TradingView charts display provider-controlled data. The Market Lab is for historical practice and hypothetical scenarios.

## Economic release automation

1. Extract into the root of a public GitHub Pages repository. Include .github/workflows/releases.yml. If the browser uploader skips hidden folders, use GitHub Add file > Create new file and enter that exact path, then paste the YAML. Use the default branch for the site and allow GitHub Actions to write results.json. Branch protection may block bot commits.
2. For a custom domain set the repository constant in releases.js to 'OWNER/REPO'. Standard github.io project URLs detect this automatically. Results are read from the public default branch. After direct bot commits the Pages copy may lag.
3. In Actions select TWS economic releases > Run workflow. Check logs for warnings. Before the first release an empty results.json is expected. This is scheduled free public-repo automation. GitHub can delay or disable inactive schedules. Check the workflow periodically.
4. Before each release edit forecast in events.json. Enter numeric percentages without percent signs in labels order. For example a forecast of 2.5 percent is [2.5]. For productivity use [productivity, unit labor costs], both quarterly annualized. Use the consensus available before publication. Editing later recalculates the historical comparison. Keep null for unknown readings.
5. For India CPI also enter previous and actual as single-number arrays from MoSPI. The US Q3 revision uses the dated BLS bulletin, and US CPI uses CUUR0000SA0 unadjusted over 12 months. Unrecognized or unavailable releases remain pending. The first successful observation is saved. Check against official releases before relying on a result.
6. Home shows the latest supported release and Calendar shows history plus the next tracked event. The browser checks saved results every minute. Collection runs on scheduled dates starting 13:32 UTC and retries daily at 18:17 UTC. GitHub and upstream delays apply. Extend events.json, config.js and workflow dates after March 2027. Other events retain educational scenarios.

## Earlier deployment notes
Extract the ZIP and upload its contents to the GitHub Pages publishing folder with index.html at the root. Preserve your custom domain settings and CNAME. Refresh once after the new service worker installs.

Charting uses TradingView Technical Analysis. The TradingView calendar defaults to India and the US. Widget data and symbol availability depend on the provider and exchange. Use Reload or the provider link if blocked. Check the timezone shown by each widget.

MarlinFX supplies the US calendar with relative times. The separate featured countdown uses the selected December 2026 to March 2027 schedule in config.js. Update those dates from official release schedules when they change or expire. Use ISO dates with timezone offsets.

ChartMine supplies daily India summaries. On Charting the watchlist and ticker switch the embedded TradingView chart. Upload charts16.js alongside charting.html. Course payment is pending. Only the sample PDF is public. No API keys are needed.

Charting opens XAUUSD at 15 minutes in IST. Use the chart symbol search for the full provider directory. The separate technical summary has its own selector. Reload resets the chart to the last symbol submitted from the TWS form.

Market impact guides cover the saved TWS schedule. The event guides are separate from release comparisons. New event titles need matching entries in impactGuides in app.js.



## V34 company pages
About Us, Why Us and Our Vision use the V33 navigation/footer and new company34.css / company34.js. Includes responsive motion, accessible principle tabs, animated future targets, and reduced-motion support. Existing homepage and other service pages unchanged.

## V35 — Financial Experience Update

Eight redesigned pages: risk, education, advisory, portfolio, live, lab, charting and calendar. All use the V33 graphical menu and footer, a page-specific animated SVG hero, responsive panels, native scroll reveals, cursor glow, dark mode and reduced-motion support.

- Risk: risk-budget, risk-based quantity, reward/risk and fixed-fraction drawdown/recovery tools.
- Education: candle anatomy, long-call/put expiry payoff, learning checklist and knowledge checks.
- Advisory: research framework and downloadable personal research notes; no regulated recommendation engine.
- Portfolio: hypothetical allocation and weighted stress testing; no real investment onboarding.
- Live: official YouTube streams/video library links, world clocks and a device-local preparation checklist. Live status and exact session times require a verified feed.
- Lab: original challenge, What If and market timeline, plus historical AAPL replay (first 100 bars of the existing dataset, virtual long-only one-share positions at visible close), local journal with win rate and P&L, JSON export, compounding sandbox. Replay resets when reloaded; journal and learning progress use browser storage where available.
- Charting: existing TradingView chart and technical summary, category-filtered quick instruments and device-local favourites. Widget data and in-widget symbol changes are controlled by TradingView; watchlist tracks the chart loaded by the surrounding site. No new live feed, resizable/multi-chart terminal or account integration.
- Calendar: existing scheduled releases, filters, countdown, save/export/report features, plus qualitative asset-impact explorer. No new automatic macro feed or historical release charts; dates and results still need source updates.

V34 homepage, About, Why, Vision, Funded Accounts, book, contact and disclaimer HTML are unchanged. `sw.js` cache updated to V35. External APIs and checkout remain unconfigured as in V34. No external SDKs were added for animations.

Testing: Chromium local inline-asset rendering at 1440, 390 and 320 px with reduced motion, no horizontal overflow after lab script order fix. Tested theme/menu, selected calculator, learning, research, allocation, replay, journal, watchlist and calendar interactions. The environment blocks normal browser navigation and external widgets; deployment, service worker, storage persistence, actual feed availability and full external integration tests are not verified.


## V36 Funded Accounts
Original FundingPips-inspired product landing page, using TWS branding and existing proposed terms. Dedicated navigation, capital configurator, dynamic deposit/lock-in calculations, WhatsApp enquiry, loss simulator, journey, MT5 illustration, settlement explanation and searchable FAQ. No separate challenge models, payout statistics, payment processing or live account creation are assumed. Direct FundingPips homepage could not be retrieved; layout is based on the verified product flow and earlier reference analysis. Other HTML pages unchanged.
