# Indian market ticker and Market Sessions

Both displays read one full JSON snapshot from `settings.marketQuoteSnapshotURL` in `config.js`. The URL is intentionally blank in this build. Use a public HTTPS endpoint with permission to display the data on `twsenterprises.in`, and enable CORS for the site if the relay runs on another origin. Keep market-data credentials on the relay. The client refreshes every 15 seconds. The relay should use a shared backend cache, publish fresh snapshot timestamps after market hours and avoid making a vendor API request per visitor.

## Snapshot format

- `asOf`: ISO 8601 generation time, including timezone. The client expires a snapshot after 60 seconds.
- `nifty50`: exactly 50 distinct current NSE trading symbols. Feed the official current membership from [Nifty Indices](https://www.niftyindices.com/indices/equity/broad-based-indices/NIFTY--50). Refresh it when constituent changes become effective.
- `quotes`: full array of instrument objects for that snapshot. Missing instruments remain unavailable. Each object has `key`, `price` (positive numeric value), `unit`, `provider`, `timestamp` (original quote or final close ISO timestamp), `kind` and `marketState`. For MCX add `contract` as its expiry date in YYYY-MM-DD. Map each root to its explicitly selected tradable contract, and keep its official close tied to that same contract.
- While trading, set `kind` to `live` and `marketState` to `open`. The client displays only ticks up to 45 seconds old. Keep exchange original timestamps. During halts and transitions, omit unverified values.
- After the session, set `kind` to `official-close` and `marketState` to `closed` only once the exchange's official closing value for the latest completed session is available. Retain its original date through weekends and exchange holidays. Do not substitute last trade, settlement, a similarly named index or an indicative quote. For MCX, use the official closing field for the selected contract. The browser shows closes dated within 14 days.

| Relay keys | Unit |
| --- | --- |
| `NSE:NIFTY50`, `NSE:BANKNIFTY`, `NSE:MIDCPNIFTY` (Midcap Select), `NSE:FINNIFTY`, `NSE:NIFTYNEXT50`, `BSE:SENSEX`, `BSE:BANKEX`, `NSEIX:GIFTNIFTY` (optional with licensed coverage) | `pts` |
| `NSE:EQ:<symbol>` for each Nifty 50 constituent | `INR` |
| `MCX:GOLD`, `MCX:GOLDM` | `INR/10g` |
| `MCX:SILVER`, `MCX:SILVERM` | `INR/kg` |

For Indian cash and MCX, the previous session SSE settings do not supply these prices. Existing SSE support for international sessions and the economic schedules is separate.

# V43 complete site redesign

Deploy the full ZIP contents to the same GitHub Pages publishing root. Retain any production-specific config.js, CNAME, and newer results.json. Initial HTML requests fetch fresh pages through the updated service worker.

# TradeWithSaagar V42

Deploy the full contents together at the existing Pages publishing root. The package includes all pages, local assets, and the release workflow. Preserve your existing config.js, CNAME and generated results.json if your deployment customizes providers, contact, or release results.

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

