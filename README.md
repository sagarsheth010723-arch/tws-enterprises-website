# TradeWithSaagar V21 · Complete public website

Unzip the files into your existing GitHub Pages publishing root. Include the .github/workflows folder. Keep any newer events.json forecasts, results.json records, custom CNAME and service-specific content you have edited since V20. The package includes the site's 14 pages, assets and economic release workflow.

## Session data
The homepage displays exchange clocks alongside timestamped provider quotes. India stocks use the 50 constituents and indicative weights from Taurus Mutual Fund's 8 Dec 2026 Nifty basket. Revisit session-recap.json when constituents change. Quotes are requested from the CORS-enabled stock detail endpoint used by the free Pricify widget with visible attribution, at most once per refresh cycle per symbol. Values reflect the provider timestamp and may be delayed. No exchange real-time entitlements are included.

The stock table and breadth count report the available same-date quotes within 30 minutes of the latest stock observation. Activity now uses cumulative volume times last price as an estimate. The separate traded-value ranking is a sourced historical observation. See source links and dates inside the dashboard. No data is invented if a source or interval is unavailable.

Historical mini charts, 30-minute changes, unusual volume, after-close comparisons and event windows need actual local browser observations; recording runs while this page is visible. An uninterrupted feed or server-side history is needed for cross-device, complete event coverage. On-site history stays on this device. After-close references use Nasdaq futures, the dollar index and COMEX gold. Quotes without a matched reference show an explicit status.

MCX cards default to dated IIFL contract quotes with expiry-specific links. Continuous TradingView charts may track a different expiry. To show newer MCX figures from an authorised public-display source, set settings.mcxSnapshotURL to a public same-origin or CORS URL. Its response is a JSON array with fields contract (gold, goldm, silver or silverm), expiry (e.g. 05-Feb-2027), price (positive number), source (provider name), and asOf (ISO timestamp with offset). Never put a private API credential in these files. Review contract expiries after rollover. Session schedules are indicative and coverage dates are shown on the world clock.

## Economic release automation

1. Extract into the root of a public GitHub Pages repository. Include .github/workflows/releases.yml. If the browser uploader skips hidden folders, use GitHub Add file > Create new file and enter that exact path, then paste the YAML. Use the default branch for the site and allow GitHub Actions to write results.json. Branch protection may block bot commits.
2. For a custom domain set the repository constant in releases.js to 'OWNER/REPO'. Standard github.io project URLs detect this automatically. Results are read from the public default branch. After direct bot commits the Pages copy may lag.
3. In Actions select TWS economic releases > Run workflow. Check logs for warnings. Before the first release an empty results.json is expected. This is scheduled free public-repo automation. GitHub can delay or disable inactive schedules. Check the workflow periodically.
4. Before each release edit forecast in events.json. Enter numeric percentages without percent signs in labels order. For example a forecast of 2.5 percent is [2.5]. For productivity use [productivity, unit labor costs], both quarterly annualized. Use the consensus available before publication. Editing later recalculates the historical comparison. Keep null for unknown readings.
5. For India CPI also enter previous and actual as single-number arrays from MoSPI. The US Q3 revision uses the dated BLS bulletin, and US CPI uses CUUR0000SA0 unadjusted over 12 months. Unrecognized or unavailable releases remain pending. The first successful observation is saved. Check against official releases before relying on a result.
6. Home shows the latest supported release and Calendar shows history plus the next tracked event. The browser checks saved results every minute. Collection runs on scheduled dates starting 13:32 UTC and retries daily at 18:17 UTC. GitHub and upstream delays apply. Extend events.json, config.js and workflow dates after March 2027. Other events retain educational scenarios.

# TradeWithSaagar V18
Extract the ZIP and upload its contents to the GitHub Pages publishing folder with index.html at the root. Preserve your custom domain settings and CNAME. Refresh once after the new service worker installs.

Charting uses TradingView Technical Analysis. The TradingView calendar defaults to India and the US. Widget data and symbol availability depend on the provider and exchange. Use Reload or the provider link if blocked. Check the timezone shown by each widget.

MarlinFX supplies the US calendar with relative times. The separate featured countdown uses the selected December 2026 to March 2027 schedule in config.js. Update those dates from official release schedules when they change or expire. Use ISO dates with timezone offsets.

ChartMine supplies daily India summaries. On Charting the watchlist and ticker switch the embedded TradingView chart. Upload charts16.js alongside charting.html. Course payment is pending. Only the sample PDF is public. No API keys are needed.

Charting opens XAUUSD at 15 minutes in IST. Use the chart symbol search for the full provider directory. The separate technical summary has its own selector. Reload resets the chart to the last symbol submitted from the TWS form.

Market impact guides cover the saved TWS schedule. The event guides are separate from release comparisons. New event titles need matching entries in impactGuides in app.js.
