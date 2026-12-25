export type Item = {
  text: string;
  done?: boolean;
  amount?: number;
  due?: string;
  category?: string;
  image?: string;
  color?: number;
  slot?: number;
};
export type Page = {
  id: string;
  date: string;
  title: string;
  body: string;
  star?: boolean;
  plain?: boolean;
};
export type Entry = Item[] | string | number | string[];
export type Book = {
  entries: Record<string, Entry>;
  pages: Page[];
  pins: Item[];
  order?: string[];
  habits?: string[];
};
export const empty = (): Book => ({ entries: {}, pages: [], pins: [] });
export const periods = ["Daily", "Weekly", "Monthly", "Yearly"] as const;
export type Period = (typeof periods)[number];
export type Kind =
  | "tasks"
  | "list"
  | "note"
  | "number"
  | "choice"
  | "mood"
  | "log"
  | "habits"
  | "bill"
  | "cart"
  | "money"
  | "photo";
export type Field = {
  id: string;
  title: string;
  period: Period;
  kind: Kind;
  tip?: string;
  unit?: string;
  options?: string[];
  color?: string;
};
export const fields: Record<string, Field> = {};
export const plans: Record<Period, string[]> = {
  Daily: [],
  Weekly: [],
  Monthly: [],
  Yearly: [],
};
export const journal: string[] = [],
  trackers: string[] = [];
type Definition = [string, string, Kind?, string?, string?];
function add(
  section: string[],
  period: Period,
  [id, title, kind = "note", tip, unit]: Definition,
  color?: string,
) {
  section.push(id);
  fields[id] = { id, title, kind, period, tip, unit, color };
}
function plan(p: Period, rows: Definition[]) {
  for (const row of rows) add(plans[p], p, row);
}
plan("Daily", [
  ["tasks", "Daily to-do list", "tasks", "Add a task…"],
  ["schedule", "Daily schedule", "list", "Time and plan…"],
  ["priority", "Daily focus", "note", "What’s your one big thing today?"],
  ["remember", "Things to remember", "list", "Add a reminder…"],
  ["notes", "Notes", "note", "What’s on your mind?"],
]);
plan("Weekly", [
  ["weektasks", "Weekly to-do list", "tasks"],
  ["weekgoals", "Weekly goals", "tasks"],
  ["weekmap", "Map your week", "list", "Day and plan…"],
  ["reset", "Weekly reset", "tasks"],
  ["mealplan", "Meal plan", "list", "Day and meals…"],
  [
    "weekreview",
    "Week in review",
    "note",
    "What worked and what would you change?",
  ],
  ["weeknotes", "Weekly notes"],
]);
plan("Monthly", [
  ["monthtasks", "Monthly to-do list", "tasks"],
  ["goals", "Monthly goals", "tasks"],
  ["monthmap", "Map your month", "list", "Date and plan…"],
  ["plan", "Monthly action plan", "tasks"],
  ["events", "Birthdays & occasions", "list", "Date and celebration…"],
  ["budget", "Monthly budget", "number", "Spending limit", "₹"],
  ["bills", "Bills & beyond", "bill", "Bill name"],
  ["target", "Savings goal", "number", "Savings target", "₹"],
  ["shopping", "Shopping list", "tasks"],
  ["cart", "Cart clean-up", "cart", "Item name"],
  ["subs", "Subscriptions", "list"],
  ["declutter", "Declutter", "tasks"],
  [
    "character",
    "Character development",
    "note",
    "What kind of person are you becoming?",
  ],
  [
    "review",
    "Month in review",
    "note",
    "My favourite moment, biggest lesson and one change for next month…",
  ],
  ["monthnotes", "Monthly notes"],
]);
plan("Yearly", [
  ["mission", "{year} missions", "tasks"],
  ["word", "Word of the year"],
  ["bucket", "Bucket list", "tasks"],
  ["try", "Things to try in {year}", "tasks"],
  ["places", "Places to go", "tasks"],
  ["build", "Projects & ideas", "tasks"],
  ["books", "Reading list", "tasks"],
  ["courses", "Skills to learn", "tasks"],
  ["fun", "Movies & shows", "tasks"],
  ["wishes", "Wishlist", "list"],
  ["cheats", "My cheat codes", "list", "A small trick that worked…"],
  [
    "mid",
    "Midyear mission review",
    "note",
    "What’s working? Which missions still matter?",
  ],
  ["second", "Second-half goals", "tasks"],
  [
    "retrospect",
    "{year} in retrospect",
    "note",
    "Which moments will stay with you?",
  ],
  ["next", "Hello, {next}", "note", "What will you take into the next year?"],
]);
const writing: Definition[] = [
  ["diary", "Dear diary", "note", "How did today go?"],
  ["thanks", "Gratitude", "note", "What made you grateful today?"],
  ["wins", "Little wins"],
  ["dreams", "Dream tracker", "note", "What did you dream about?"],
  ["selfcare", "Self-care", "note", "What did you do just for you?"],
  ["memories", "Memory lane", "photo", "Write a caption…"],
  ["soundtrack", "Song of the day"],
  ["learn", "Today’s lesson"],
  ["kind", "Kindness"],
  [
    "brave",
    "Comfort zone",
    "note",
    "What’s one brave thing you did this week?",
  ],
  ["speak", "Spoken English"],
  ["past", "Letter to my past self", "note", "Dear past me,"],
  ["future", "Letter to my future self", "note", "Dear future me,"],
];
for (const f of writing)
  add(
    journal,
    ["past", "future"].includes(f[0])
      ? "Yearly"
      : f[0] === "brave"
        ? "Weekly"
        : "Daily",
    f,
  );
function track(
  id: string,
  name: string,
  color: string,
  kind: Kind,
  unit = "",
  tip = "",
  opts = "",
) {
  add(trackers, "Daily", [id, name + " tracker", kind, tip, unit], color);
  fields[id].options = opts ? opts.split("|") : undefined;
}
track(
  "mood",
  "Mood",
  "#db2840",
  "mood",
  "",
  "How are you feeling today?",
  "Awful|Low|Okay|Good|Amazing",
);
track(
  "period",
  "Period",
  "#3270db",
  "choice",
  "",
  "How’s your flow today?",
  "None|Spotting|Light|Medium|Heavy",
);
track(
  "steps",
  "Steps",
  "#e4ad06",
  "number",
  "steps",
  "How far did your feet take you?",
);
track(
  "habits",
  "Habit",
  "#3b9674",
  "habits",
  "",
  "Which habits did you keep up?",
);
track("workout", "Workout", "#e27536", "log", "min", "Walk, gym, yoga…");
track("meals", "Meal", "#89a531", "list", "", "Add a food or meal…");
track(
  "sleep",
  "Sleep",
  "#7d50b6",
  "number",
  "hours",
  "How long did you sleep?",
);
track(
  "water",
  "Water",
  "#15a8c9",
  "number",
  "glasses",
  "How much water did you drink?",
);
track(
  "screen",
  "Screen time",
  "#737086",
  "number",
  "hours",
  "How much screen time today?",
);
track("read", "Reading", "#b94c90", "log", "pages", "Book title");
track("study", "Study", "#1b7777", "log", "min", "Subject or topic");
track(
  "quality",
  "Sleep quality",
  "#514493",
  "choice",
  "",
  "How rested do you feel?",
  "Exhausted|Groggy|Okay|Rested|Refreshed",
);
track(
  "symptoms",
  "Cycle symptoms",
  "#4e92be",
  "list",
  "",
  "What did you notice?",
);
track(
  "energy",
  "Energy",
  "#c8541d",
  "choice",
  "",
  "How’s your energy?",
  "Empty|Low|Steady|High|Buzzing",
);
track(
  "stress",
  "Stress",
  "#aa395e",
  "choice",
  "",
  "How heavy does today feel?",
  "Easy|Light|Manageable|Tense|Overwhelming",
);
track(
  "meditate",
  "Meditation",
  "#9681d9",
  "number",
  "min",
  "How much quiet time did you take?",
);
track(
  "outdoors",
  "Time outdoors",
  "#408048",
  "number",
  "min",
  "How long were you outside?",
);
track(
  "focus",
  "Focus time",
  "#395a98",
  "log",
  "min",
  "Project or focus session",
);
track(
  "spend",
  "Expense",
  "#ac6c3e",
  "money",
  "₹",
  "Description",
  "Food|Travel|Shopping|Health|Fun|Education|Home|Other",
);
track(
  "income",
  "Income",
  "#126655",
  "money",
  "₹",
  "Description",
  "Pay|Freelance|Gift|Refund|Other",
);
track("save", "Savings", "#916b0e", "number", "₹", "What did you set aside?");
export const defaultOrder = [...trackers.slice(0, 11), "spend"];
export const pad = (n: number) => String(n).padStart(2, "0");
export const dateOf = (d: string) => new Date(d + "T12:00:00");
export const iso = (d: Date) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const today = () => iso(new Date());
export const year = (d: string) => d.slice(0, 4);
export const month = (d: string) =>
  dateOf(d).toLocaleDateString("en-US", { month: "long" });
export const pretty = (d: string) =>
  dateOf(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const first = "1900-01-01",
  last = "2199-12-31";
export const clamp = (d: string) => (d < first ? first : d > last ? last : d);
export function shift(d: string, n: number) {
  const a = dateOf(d);
  a.setDate(a.getDate() + n);
  return iso(a);
}
export const weekday = (d: string) => (dateOf(d).getDay() + 6) % 7;
export const monday = (d: string) => shift(d, -weekday(d));
export function dates(d: string) {
  const prefix = d.slice(0, 7) + "-";
  const n = new Date(+year(d), +d.slice(5, 7), 0).getDate();
  return Array.from({ length: n }, (_, i) => prefix + pad(i + 1));
}
export const months = (d: string) =>
  Array.from({ length: 12 }, (_, i) => year(d) + "-" + pad(i + 1) + "-01");
export const week = (d: string) =>
  Array.from({ length: 7 }, (_, i) => shift(monday(d), i));
export function turn(d: string, p: Period, n: number) {
  if (p === "Daily" || p === "Weekly")
    return clamp(shift(d, n * (p === "Weekly" ? 7 : 1)));
  const t = dateOf(d),
    num = t.getDate();
  t.setDate(1);
  t.setMonth(t.getMonth() + n * (p === "Monthly" ? 1 : 12));
  t.setDate(Math.min(num, dates(iso(t)).length));
  return clamp(iso(t));
}
export const span = (p: Period, d: string) =>
  p === "Daily"
    ? d
    : p === "Weekly"
      ? monday(d)
      : p === "Monthly"
        ? d.slice(0, 7)
        : year(d);
export const when = (p: Period, d: string) =>
  p === "Daily"
    ? dateOf(d).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : p === "Weekly"
      ? pretty(monday(d)) +
        " – " +
        pretty(shift(monday(d), 6)) +
        ", " +
        year(shift(monday(d), 6))
      : p === "Monthly"
        ? month(d) + " " + year(d)
        : year(d);
export const title = (id: string, d: string) =>
  id === "tasks" && d === today()
    ? "Today’s to-do list"
    : fields[id].title
        .replace("{year}", year(d))
        .replace("{next}", String(+year(d) + 1));
export const key = (id: string, d: string) =>
  id + "_" + span(fields[id]?.period || "Daily", d);
export const tick = (id: string, d: string) => "tick_" + key(id, d);
export const filled = (v: unknown) =>
  Array.isArray(v)
    ? v.length > 0
    : typeof v === "string"
      ? !!v.trim()
      : v !== null && v !== undefined;
export const detail = (b: Book, id: string, d: string) =>
  filled(b.entries[key(id, d)]) ||
  (id === "mood" && filled(b.entries[key("comment", d)]));
export const tracked = (b: Book, id: string, d: string) =>
  detail(b, id, d) || !!b.entries[tick(id, d)];
export const dots = (b: Book, d: string) =>
  trackers.filter((id) => tracked(b, id, d));
export function patch(b: Book, changes: Record<string, Entry | null>): Book {
  const entries = { ...b.entries };
  for (const [k, v] of Object.entries(changes)) {
    if (v === null || v === "" || (Array.isArray(v) && !v.length))
      delete entries[k];
    else entries[k] = v;
  }
  return { ...b, entries };
}
export function put(b: Book, id: string, d: string, v: Entry | null) {
  const edits: Record<string, Entry | null> = {
    [key(id, d)]: v,
    [tick(id, d)]: null,
  };
  if (id === "mood" && v === null) edits[key("comment", d)] = null;
  return patch(b, edits);
}
export function toggle(b: Book, id: string, d: string) {
  if (detail(b, id, d)) return b;
  return patch(b, { [tick(id, d)]: tracked(b, id, d) ? null : 1 });
}
export const money = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const items = (b: Book, id: string, d: string) =>
  (b.entries[key(id, d)] || []) as Item[];
export const total = (rows: Item[]) =>
  rows.reduce((a, r) => a + (r.amount || 0), 0);
export function lines(b: Book, id: string, d: string): string[] {
  const v = b.entries[key(id, d)],
    f = fields[id];
  const result: string[] = [];
  if (Array.isArray(v))
    for (const r of v)
      result.push(
        typeof r === "string"
          ? r
          : (r.text || "Photo") +
              (r.amount == null
                ? ""
                : " · " +
                  (f.kind === "log"
                    ? r.amount + " " + f.unit
                    : money(r.amount))) +
              (r.due ? " · " + pretty(r.due) : "") +
              (r.category ? " · " + r.category : ""),
      );
  else if (filled(v))
    result.push(
      typeof v === "number"
        ? f.unit === "₹"
          ? money(v)
          : v + " " + f.unit
        : String(v),
    );
  if (id === "mood" && b.entries[key("comment", d)])
    result.push(String(b.entries[key("comment", d)]));
  return result.length ? result : b.entries[tick(id, d)] ? ["Done"] : [];
}
export function finances(b: Book, d: string) {
  const bills = items(b, "bills", d),
    paid = total(bills.filter((i) => i.done));
  const sum = (id: string) =>
    dates(d).reduce((n, x) => n + total(items(b, id, x)), 0);
  return {
    spent: sum("spend") + paid,
    due: total(bills) - paid,
    income: sum("income"),
    limit: b.entries[key("budget", d)] as number | undefined,
  };
}
export function stats(b: Book, now = today()) {
  const days = [
    ...new Set([
      ...Object.keys(b.entries)
        .filter((k) => filled(b.entries[k]))
        .map((k) => k.split("_").at(-1)!)
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= now),
      ...b.pages
        .filter((p) => (p.body || p.title) && p.date <= now)
        .map((p) => p.date),
    ]),
  ].sort();
  let best = 0,
    live = 0;
  days.forEach((d, i) => {
    live = i && shift(days[i - 1], 1) === d ? live + 1 : 1;
    best = Math.max(best, live);
  });
  return {
    days,
    best,
    current: days.length && days.at(-1)! >= shift(now, -1) ? live : 0,
  };
}
export function slots(pins: Item[]) {
  const used = new Set(pins.map((p) => p.slot));
  let i = 0;
  return pins.map((p) => {
    if (p.slot !== undefined) return p.slot;
    while (used.has(i)) i++;
    return i++;
  });
}
export function place(pins: Item[], from: number, to: number) {
  const pos = slots(pins);
  return pins.map((pin, i) => ({
    ...pin,
    slot: pos[i] === from ? to : pos[i] === to ? from : pos[i],
  }));
}
