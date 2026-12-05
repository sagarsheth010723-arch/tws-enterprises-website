# TWS V6
Extract to the GitHub Pages root. This replaces the dashboard and navigation strip. Keep your domain configuration and any local checkout settings.

Default mode shows Investing.com links and a scrolling Indian instrument list. Standard MCX Gold and Silver open provider searches; confirm the contract and exchange. GIFT Nifty is listed alongside its previous SGX name. Nasdaq uses the Composite. The website contains no sample prices.

Live mode needs authorised Investing.com data and an HTTPS server bridge. Request terms, exchange coverage and permissions at tools@investing.com. In config.js set marketStream to your bridge URL. Never put credentials in public files. This input schema belongs to this site, not to Investing.com.

Send a full server-sent event snapshot every 30 seconds with asOf (current ISO timestamp) and quotes (array). Each quote needs id, numeric price, optional numeric changePct, interval label, and points (2 to 5000 evenly spaced numeric prices, oldest first). Only transmit fresh data. The site removes prices after 90 seconds without a fresh snapshot.
IDs: NIFTY BANKNIFTY SENSEX GIFTNIFTY DJI IXIC USDINR DXY GC SI GOLDM SILVERM GOLD SILVER.
