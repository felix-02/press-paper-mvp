const ukYear = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric" });
export function currentUKYear(date = new Date()) {
  return ukYear.format(date);
}
