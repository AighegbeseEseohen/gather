// Event times come from the API as Nigerian local time without a timezone.
// We parse the parts directly so they display the same on any device.
function parts(iso: string) {
  const [d, t = "00:00"] = iso.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [h, min] = t.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, day, h, min));
}

const opts = { timeZone: "UTC" } as const;

export const fmt = {
  day: (iso: string) => parts(iso).toLocaleDateString("en-NG", { ...opts, day: "numeric" }),
  month: (iso: string) => parts(iso).toLocaleDateString("en-NG", { ...opts, month: "short" }).toUpperCase(),
  weekday: (iso: string) => parts(iso).toLocaleDateString("en-NG", { ...opts, weekday: "short" }),
  time: (iso: string) =>
    parts(iso).toLocaleTimeString("en-NG", { ...opts, hour: "numeric", minute: "2-digit", hour12: true }),
  long: (iso: string) =>
    parts(iso).toLocaleDateString("en-NG", { ...opts, weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  distance: (km: number | null) => (km == null ? "" : km < 1 ? `${Math.round(km * 1000)} m away` : `${km} km away`),
  price: (text: string, free: boolean) => (free ? "Free" : text || "Price on request"),
};
