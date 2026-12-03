const settings = {
  brand: "TWS",
  whatsapp: "", // Country code and digits only
  email: "",
  youtube: "",
  instagram: "",
  telegram: "",
  services: [
    ["Market coverage", "Follow Indian indices, global markets and precious metals in one place.", "#markets"],
    ["Economic updates", "Compare scheduled releases with forecasts and previous readings.", "#calendar"],
    ["News desk", "Read the latest market headlines and open the original reports.", "#news"]
  ],
  eventsURL: "", // Optional HTTPS JSON feed, see README
  events: [
    {title:"US Nonfarm Payrolls", at:"2026-12-04T13:30:00Z"},
    {title:"US Consumer Price Index", at:"2026-12-10T13:30:00Z"},
    {title:"US Producer Price Index", at:"2026-12-15T13:30:00Z"}
  ],
  closures: { Mumbai: ["2026-12-25"], London: ["2026-12-25","2026-12-28"], "New York": ["2026-12-25"], Tokyo: ["2026-12-31"] }
}
