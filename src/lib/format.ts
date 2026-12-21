type Numeric = number | null | undefined;
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const small = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 6,
});
const decimals = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
const integer = new Intl.NumberFormat("en-US");
const shortDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumSignificantDigits: 4,
});
const preciseDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 16,
});

export function usd(value: Numeric, mode: "default" | "compact" | "precise" = "default") {
  if (value == null || !Number.isFinite(value)) return "Unavailable";
  if (mode === "precise") return preciseDollars.format(value);
  if (mode === "compact" && value >= 100000) return shortDollars.format(value);
  if (value > 0 && value < 0.000001) return "< $0.000001";
  return (value > 0 && value < 0.01 ? small : dollars).format(value);
}

export function percent(value: Numeric) {
  if (value == null || !Number.isFinite(value)) return "Unavailable";
  if (value > 0 && value < 0.01) return "< 0.01%";
  if (value > 99.99 && value < 100) return "> 99.99%";
  return decimals.format(value) + "%";
}

export function volume(value: Numeric | bigint, short = false) {
  if (value == null || (typeof value === "number" && !Number.isFinite(value)))
    return "Unavailable";
  return (short ? compact : integer).format(value);
}
