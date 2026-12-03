# TWS Market Intelligence

Extract the archive. Upload index.html, app.js, config.js and style.css together at the root of your GitHub Pages publishing branch. Commit. In Settings > Pages select Deploy from a branch, main, /(root), Save. Open the URL GitHub displays once deployment completes. No build step. Use a dedicated repository or back up conflicting files before uploading.

## Personalize in config.js
- Enter your public WhatsApp digits including country code, email and full HTTPS social links. Blank links stay hidden. The default contact message appears until you add one.
- Each services entry contains title, description and link. Use "#contact" for enquiries. The initial cards describe dashboard features. Replace them with your actual offerings.
- Review About, Privacy and Disclaimer in index.html for your business before launch.
- Check all four market tabs, ticker, calendar and news on the published URL. Widgets require TradingView access. Exchange permissions, region and device settings can affect availability and delays. Provider links open directly if embedding fails. Check provider terms for your intended use.
- Regular stock exchange sessions use local time zones and weekdays. Tokyo displays the current or next segment. Maintain closures by exchange-local date. Only selected December 2026 closures are included. Early closes and special sessions require manual changes. Use the exchange links on the page.
- The featured countdown uses selected US releases from https://www.bls.gov/schedule/2026/12_sched.htm (December 4, 10 and 15, 2026). Keep events updated with ISO timestamps including timezone. After the last release, the countdown switches to the next regular session change. The embedded calendar is independent.

## Optional news analysis feed
Set eventsURL to a public HTTPS endpoint that allows your Pages origin via CORS and returns an array like this:

    [{"title":"Release name","at":"2026-12-04T13:30:00Z","analysis":"Your verified AI summary","source":"https://www.bls.gov/"}]

The site checks every five minutes. Supply only featured high-impact events and omit analysis until available. The feed replaces the manual list when reachable. Your backend must generate the summaries. API keys must stay on that backend. All repository content served by Pages is public.
