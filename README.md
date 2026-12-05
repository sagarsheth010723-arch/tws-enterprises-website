# TWS V9
Extract the entire ZIP and upload its contents at the GitHub Pages publishing root. Preserve your existing domain configuration. Use HTTPS for installation. Install app is in the footer. Home and Market Lab assets are cached after a successful first visit. Third-party feeds and checkout require internet access.

Global sessions use normal weekday schedules and local time zones. Market Pulse uses the three configured Indian indices when all have a fresh changePct, otherwise it runs in practice mode. The local daily challenge uses historical Apple OHLC (2015-2017) via https://github.com/plotly/datasets/blob/master/finance-charts-apple.csv. Difficulty changes visible history. Theme, score and streak are browser-local. World outline: Natural Earth via world-atlas 110m. Inter and Manrope licenses included.

Existing feed, checkout and calendar notes follow.
# V8
Upload the extracted files together, including charting.html. Charts and watchlist are on Charting. Home contains releases and the course sample.

# TWS V6
Extract to the GitHub Pages root. This replaces the dashboard and navigation strip. Keep your domain configuration and any local checkout settings.

Default mode shows Investing.com links and a scrolling Indian instrument list. Standard MCX Gold and Silver open provider searches; confirm the contract and exchange. GIFT Nifty is listed alongside its previous SGX name. Nasdaq uses the Composite. The website contains no sample prices.

Live mode needs authorised Investing.com data and an HTTPS server bridge. Request terms, exchange coverage and permissions at tools@investing.com. In config.js set marketStream to your bridge URL. Never put credentials in public files. This input schema belongs to this site, not to Investing.com.

Send a full server-sent event snapshot every 30 seconds with asOf (current ISO timestamp) and quotes (array). Each quote needs id, numeric price, optional numeric changePct, interval label, and points (2 to 5000 evenly spaced numeric prices, oldest first). Only transmit fresh data. The site removes prices after 90 seconds without a fresh snapshot.
IDs: NIFTY BANKNIFTY SENSEX GIFTNIFTY DJI IXIC USDINR DXY GC SI GOLDM SILVERM GOLD SILVER.

V7 calendar
The Investing.com calendar uses countries 14 and 5 and time zone 23. It opens in weekly mode at all impact levels. The home page has a second expandable high-impact view. The embedded calendar controls its own updates and styling.

The separate second-by-second countdown uses selected scheduled releases in config.js. Review and update dates as schedules change. The India CPI release hour uses the usual 4 PM slot and should be reconfirmed. When the list ends, the high-impact widget opens. For automatic updates add events to your authorised marketStream snapshots, including asOf and events with country IN or US, title, at ISO timestamp with offset, and impact "high". The site cannot read the cross-origin calendar directly.

Schedule references
https://www.federalreserve.gov/newsevents/2026-december.htm
https://www.bls.gov/schedule/2026/12_sched_list.htm
https://www.mospi.gov.in/
