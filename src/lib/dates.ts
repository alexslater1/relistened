const LONG_DATE = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});
const TIME = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });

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

/** Writes a time as today, 21:36 or 1 March 2026, 21:36, where the device is. */
export function dayAndTime(time: Date, now = new Date()): string {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  let day = longDate(today(time));
  if (today(time) === today(now)) day = "today";
  if (today(time) === today(yesterday)) day = "yesterday";
  return `${day}, ${TIME.format(time)}`;
}
