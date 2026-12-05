const lodzDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit"
});

export function warsawDay(now = new Date()) {
  const parts = Object.fromEntries(lodzDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function timeUntilWarsawMidnight(now = new Date()) {
  const today = warsawDay(now);
  let lower = now.getTime();
  let upper = lower + 26 * 60 * 60 * 1000;
  while (upper - lower > 1) {
    const midpoint = Math.floor((lower + upper) / 2);
    if (warsawDay(new Date(midpoint)) === today) lower = midpoint;
    else upper = midpoint;
  }
  return upper - now.getTime();
}

function shiftDay(day, offset) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function repertoireDays(now = new Date()) {
  const day = typeof now === "string" ? now : warsawDay(now);
  return Array.from({ length: 7 }, (_, offset) => shiftDay(day, offset));
}

export function premiereWindow(day) {
  return { first: shiftDay(day, -13), last: day };
}

export function datedRepertoireUrl(day = warsawDay()) {
  return `https://lodz.repertuary.pl/cinema_program/by_movie?date=${encodeURIComponent(day)}`;
}
