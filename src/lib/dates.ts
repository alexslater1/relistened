const LONG_DATE = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** Today where the device is, such as 2026-03-01. */
export function today(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Writes 2026-03-01 as 1 March 2026. */
export function longDate(date: string): string {
  // A date with no time is read as UTC, so it's written in UTC too
  return LONG_DATE.format(new Date(date));
}
