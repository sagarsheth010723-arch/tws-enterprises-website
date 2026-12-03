# Trade With Saagar V4

Extract the ZIP. Upload all files together at your existing GitHub Pages publishing root, overwriting matching V3 files. Keep your existing CNAME and repository settings. No build step. Open the published URL and hard refresh once.

Each of the eight navigation destinations has its own HTML file. The home chart opens on OANDA:XAUUSD at 15 minutes. Watchlist selections request an exact TradingView symbol. MCX:GOLDG2027 means February 2027 and must be changed in config.js after expiry. TradingView controls availability, permissions and delays. Some symbols can be restricted in public widgets even if available directly. Use the TradingView link above the chart to open that instrument directly.

Check the published page with third-party scripts enabled. Select each instrument and confirm the symbol and chart data in the widget. Retry handles external script failures. The site cannot read errors inside the provider iframe.

The calendar is a custom IST page. The bundled selected December 2026 BLS events are static. Update settings.events with ISO timestamps or connect an authorised Investing.com server-sent events bridge using settings.streamURL. Send a full JSON snapshot with current asOf timestamp every 30 seconds, events array containing title, at, type, impact, numeric forecast and actual in matching units, and optional news array containing title and Investing.com url. Only send verified fresh snapshots. After 90 seconds without an event snapshot the schedule falls back to the bundled events. TradingView supplies the default news and ticker. Sessions use regular local weekdays, including automatic timezone conversion. Special trading days are not included. Edit settings.services for your own services.
