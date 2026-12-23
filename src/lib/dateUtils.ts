const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Converts a Date object into local "YYYY-MM-DD" (only call inside useEffect or click handlers)
export function getLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Converts "2026-12-23" into "Dec 23" without calling new Date()
export function formatIsoToShortDate(isoDate: string): string {
  const [, monthStr, dayStr] = isoDate.split("-");
  const monthIndex = Number(monthStr) - 1;
  const day = Number(dayStr);
  return `${SHORT_MONTHS[monthIndex] ?? ""} ${day}`;
}

// Converts a timestamp into "Today", "Yesterday", or "Dec 20, 2026"
export function formatGroupDateLabel(
  timestamp: string,
  todayIso: string,
  yesterdayIso: string
): string {
  const date = new Date(timestamp);
  const entryIso = getLocalDateISO(date);

  if (entryIso === todayIso) return "Today";
  if (entryIso === yesterdayIso) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Converts a timestamp into a readable clock time like "8:45 AM"
export function formatClockTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}
