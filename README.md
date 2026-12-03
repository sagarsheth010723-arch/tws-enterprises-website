# Trade With Saagar V3
Extract into a separate preview branch. Keep V1 available until your feeds work. Serve index.html, style.css, app.js, tws-logo.webp and config.js together. No build step.

The calendar iframe uses an Investing.com widget URL. Verify the provider terms, generated URL, branding and timezone at https://in.investing.com/webmaster-tools/economic-calendar before publishing. Replace calendarWidget with the generated src when needed. The site cannot read events from the cross-origin iframe. Check the provider display directly if it fails. Request news access at https://www.investing.com/webmaster-tools/real-time-news-feed and use an approved iframe URL in newsWidget if supplied.

Without a configured feed the ticker, markets, sessions and news offer source links. No TradingView feeds or fabricated market data. Contact links are configured in config.js. The phone field is for calls and the whatsapp field is for both calls and chat. Replace the service descriptions with your offerings. In the MCX section choose Test an event, set an IST date and time, enter a forecast and preview. After release enter actual and preview again. End preview restores the original schedule. For a manual public schedule add event objects matching the example to settings.events. Use the impact and type fields exactly as shown.

## Provider connection
Ask tools@investing.com about authorised redistribution, India and MCX instrument coverage, timestamps, delays, events including revisions, news and exchange hours. No public API or private feed credentials are bundled. Only use a provider-approved backend. Keep secrets on that server. Set streamURL to its HTTPS Server-Sent Events endpoint allowing the published origin. This is a custom input format, not an Investing.com endpoint. Send a full JSON snapshot as an SSE data message on each update and at least every 30 seconds. Refresh asOf on verified snapshots. After 90 seconds without fresh data, the dashboard drops stale values. Do not send delayed quotes as live.

Example schema with fictional values, for testing only
```json
{"asOf":"2026-12-03T14:29:30Z","events":[{"title":"US CPI YoY","type":"CPI","impact":"high","at":"2026-12-03T14:30:00Z","forecast":3.2,"actual":null,"unit":"%"}],"quotes":[{"symbol":"Example","price":100,"changePct":0.1}],"sessions":[{"name":"Example","status":"Open","nextAt":"2026-12-03T16:00:00Z"}],"news":[{"title":"Example","url":"https://in.investing.com/news/"}]}
```
Use numeric forecast and actual in identical units. Include the last hour of releases and future events. Supported US types are CPI, PPI, Nonfarm Payrolls, Unemployment Rate and Fed Rate Decision. Other types show neutral context. The countdown advances at release time. The prior release stays in the impact panel for an hour. The scenarios are conditional editorial rules, not Investing.com forecasts or measured price changes.
