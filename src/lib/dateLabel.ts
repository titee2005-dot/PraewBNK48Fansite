const dateFormat = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
// A clip whose day is unknown carries the year alone.
export const dateLabel = (date: string) =>
  date.length === 4 ? date : dateFormat.format(new Date(date));
