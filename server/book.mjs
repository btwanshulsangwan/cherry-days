// Validate before storing an entire snapshot. No remote image references or binary uploads.
import {
  fields,
  trackers,
  dateOf,
  iso,
  first,
  last,
  span,
} from "../src/model.ts";
const object = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const only = (o, names) =>
  object(o) && Object.keys(o).every((k) => names.includes(k));
const text = (v, n = 50000) => typeof v === "string" && v.length <= n;
const bool = (v) => v === undefined || typeof v === "boolean";
const amount = (v) => Number.isFinite(v) && v >= 0 && v <= 1e10;
const date = (d) =>
  text(d, 10) &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  d >= first &&
  d <= last &&
  iso(dateOf(d)) === d;
const unique = (a) => Array.isArray(a) && new Set(a).size === a.length;
function image(value) {
  if (value === undefined) return true;
  const prefix = "data:image/jpeg;base64,";
  if (!text(value, 4000000) || !value.startsWith(prefix)) return false;
  const data = value.slice(prefix.length);
  return (
    data.startsWith("/9j/") &&
    data.length % 4 === 0 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(data)
  );
}
function page(p) {
  return (
    only(p, ["id", "date", "title", "body", "star", "plain"]) &&
    text(p.id, 36) &&
    /^[a-f0-9-]{36}$/.test(p.id) &&
    date(p.date) &&
    text(p.title, 120) &&
    text(p.body) &&
    bool(p.star) &&
    bool(p.plain)
  );
}
function pin(p) {
  return (
    only(p, ["text", "color", "image", "slot"]) &&
    text(p.text, 300) &&
    image(p.image) &&
    [0, 1, 2, 3].includes(p.color) &&
    (p.slot === undefined ||
      (Number.isInteger(p.slot) && p.slot >= 0 && p.slot <= 5000))
  );
}
function row(r, f, d) {
  if (
    !only(r, ["text", "category", "due", "amount", "image", "done"]) ||
    !text(r.text, 400) ||
    !bool(r.done)
  )
    return false;
  if (r.image !== undefined && (f.kind !== "photo" || !image(r.image)))
    return false;
  if (["bill", "cart", "log", "money"].includes(f.kind) && !amount(r.amount))
    return false;
  if (r.amount !== undefined && !amount(r.amount)) return false;
  if (f.kind === "bill" && (!date(r.due) || r.due.slice(0, 7) !== d))
    return false;
  if (r.due !== undefined && !date(r.due)) return false;
  return r.category === undefined || text(r.category, 32);
}
function entry(k, v) {
  const match = /^(tick_)?([a-z]+)_(\d{4}(?:-\d\d(?:-\d\d)?)?)$/.exec(k);
  if (!match) return false;
  const [, tick, id, stamp] = match;
  if (id === "comment") return !tick && date(stamp) && text(v);
  if (!Object.hasOwn(fields, id)) return false;
  const f = fields[id];
  const day = stamp + ({ Yearly: "-01-01", Monthly: "-01" }[f.period] || "");
  if (!date(day) || span(f.period, day) !== stamp) return false;
  if (tick) return trackers.includes(id) && v === 1;
  switch (f.kind) {
    case "number":
      return amount(v);
    case "note":
      return text(v);
    case "choice":
    case "mood":
      return f.options.includes(v);
    case "habits":
      return unique(v) && v.every((h) => text(h, 400));
    default:
      return Array.isArray(v) && v.every((r) => row(r, f, stamp));
  }
}
export function isBook(b) {
  return (
    only(b, ["entries", "pages", "pins", "habits", "order"]) &&
    object(b.entries) &&
    Object.entries(b.entries).every(([k, v]) => entry(k, v)) &&
    Array.isArray(b.pages) &&
    b.pages.every(page) &&
    unique(b.pages.map((p) => p.id)) &&
    Array.isArray(b.pins) &&
    b.pins.length <= 5000 &&
    b.pins.every(pin) &&
    unique(b.pins.map((p) => p.slot).filter((x) => x !== undefined)) &&
    (b.order === undefined ||
      (unique(b.order) &&
        b.order.length > 0 &&
        b.order.every((k) => trackers.includes(k)))) &&
    (b.habits === undefined ||
      (unique(b.habits) && b.habits.every((h) => text(h, 400))))
  );
}
