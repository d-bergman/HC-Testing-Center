// Published Harper semester starts; December has a winter-decoration override.
// Refresh this table when Harper publishes the next academic year's calendar.
export const CALENDAR_SOURCE = "https://www.harpercollege.edu/academics/academcal.php";
export const TERM_STARTS = [
  ["2026-01-12", "spring"], ["2026-05-18", "summer"], ["2026-08-24", "fall"],
  ["2026-12-01", "winter"], ["2027-01-19", "spring"], ["2027-05-24", "summer"]
];
export function resolveTheme(selection, now = new Date()) {
  if (selection !== "auto") return selection || "default";
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(now).map(part => [part.type, part.value]));
  const day = `${parts.year}-${parts.month}-${parts.day}`;
  // Future unpublished semesters use an explicit seasonal fallback, not invented dates.
  if (day < "2026-01-01" || day > "2027-08-13") {
    const month = Number(parts.month);
    return month === 12 || month <= 1 ? "winter" : month <= 5 ? "spring" : month <= 8 ? "summer" : "fall";
  }
  let theme = "winter";
  for (const [start, next] of TERM_STARTS) if (day >= start) theme = next;
  return theme;
}
