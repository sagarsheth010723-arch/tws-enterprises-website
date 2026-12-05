# TradeWithSaagar V10
Extract this archive into the publishing root. Keep your CNAME and existing deployment settings. Public settings live in config.js. Do not publish server secrets, the order sheet or the full PDF.
Use the private setup package to enable the Razorpay option and market feed. Live prices require a licensed provider. Pulse is offline until all three Indian index changes arrive. Chart input schema follows below.
Map exceptions cover December 2026 for NSE and December 2026 through December 2027 for NYSE, LSE and Tokyo. Update settings.sessions with new notices. Dates are local to each exchange.
https://www.nyse.com/markets/hours-calendars
https://www.londonstockexchange.com/en/resources/markets-products/business-days
https://www.jpx.co.jp/english/corporate/about-jpx/calendar/
https://www.nseindia.com/resources/exchange-communication-holidays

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
