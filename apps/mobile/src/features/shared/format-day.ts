const formatters = new Map<string, Intl.DateTimeFormat>();

/** "3 Dec" in the active language, read in Nepal's time zone. */
export function formatDay(isoDay: string, locale: string): string {
  const tag = locale === "ne" ? "ne-NP" : "en-GB";
  let formatter = formatters.get(tag);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(tag, {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kathmandu",
    });
    formatters.set(tag, formatter);
  }
  const date = new Date(isoDay.length === 10 ? `${isoDay}T12:00:00+05:45` : isoDay);
  return formatter.format(date);
}
