const settings = {
  phone: "918828167181",
  whatsapp: "919833344392",
  email: "director@twsenterprises.in",
  marketQuoteSnapshotURL: '', // Public HTTPS relay for NSE, BSE and MCX quotes. Keep vendor credentials server-side.
  marketStream: "", // Authorised Investing.com SSE bridge
  snapshotURL: "", // Optional public endpoint of your authorised relay
  gatewayURL: "", // Private Apps Script web app's public /exec address
  priceINR: 499,
  qrImage: "",
  ordersURL: ""
}

// Featured times in IST. Selected releases. Review dates against the official calendars.
settings.featuredEvents = [
  {country:'US',title:'Federal Reserve rate decision',at:'2026-12-10T00:30:00+05:30'},
  {country:'US',title:'FOMC press conference',at:'2026-12-10T01:00:00+05:30'},
  {country:'US',title:'US Consumer Price Index',at:'2026-12-10T19:00:00+05:30'},
  {country:'IN',title:'India Consumer Price Index',at:'2026-12-12T16:00:00+05:30'},
  {country:'US',title:'US Producer Price Index',at:'2026-12-15T19:00:00+05:30'},
  {country:'US',title:'FOMC meeting minutes',at:'2026-12-31T00:30:00+05:30'}
]

for(const date of ['2027-01-12','2027-02-12','2027-03-12']){
  settings.featuredEvents.push({country:'IN',title:'India Consumer Price Index',at:date+'T16:00:00+05:30'})
}
for(const date of ['2027-01-13','2027-02-11','2027-03-10']){
  settings.featuredEvents.push({country:'US',title:'US Consumer Price Index',at:date+'T19:00:00+05:30'})
}
settings.otherEvents=[
  {country:'US',title:'Productivity and costs',at:'2026-12-08T19:00:00+05:30'},
  {country:'US',title:'Real earnings',at:'2026-12-10T19:00:00+05:30'},
  {country:'US',title:'Import and export prices',at:'2026-12-17T19:00:00+05:30'},
  ...['2026-12-28','2027-01-28','2027-02-28'].map(date=>({country:'IN',title:'Index of Industrial Production',at:date+'T16:00:00+05:30'}))
]

// Local exchange dates. Entries override the normal session, including weekends.
// [] means closed. Pairs are local minutes since midnight.
settings.sessions = {
  NYSE:{through:'2027-12-31',closed:['2026-12-25','2027-01-01','2027-01-18','2027-02-15','2027-03-26','2027-05-31','2027-06-18','2027-07-05','2027-09-06','2027-11-25','2027-12-24'],special:{'2026-12-24':[[570,780]],'2027-11-26':[[570,780]]}},
  LSE:{through:'2027-12-31',closed:['2026-12-25','2026-12-28','2027-01-01','2027-03-26','2027-03-29','2027-05-03','2027-05-31','2027-08-30','2027-12-27','2027-12-28'],special:{'2026-12-24':[[480,750]],'2026-12-31':[[480,750]],'2027-12-24':[[480,750]],'2027-12-31':[[480,750]]}},
  TSE:{through:'2027-12-31',closed:['2026-12-31','2027-01-01','2027-01-11','2027-02-11','2027-02-23','2027-03-22','2027-04-29','2027-05-03','2027-05-04','2027-05-05','2027-07-19','2027-08-11','2027-09-20','2027-09-23','2027-10-11','2027-11-03','2027-11-23','2027-12-31'],special:{}},
  NSE:{through:'2026-12-31',closed:['2026-12-25'],special:{}}
}

// Optional authorised public-display MCX contract feed. See README for format.
settings.mcxSnapshotURL = ''

// HTTPS EventSource relay with public-display rights for the configured instruments.
settings.sessionQuoteStream = ''
