const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2
});
const dates = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata"
});

export const money = (paise: number) => currency.format(paise / 100);
export const displayDate = (value: string) => `${dates.format(new Date(value))} IST`;
