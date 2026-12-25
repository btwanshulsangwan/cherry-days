import { useState } from "react";
import { Check, Pencil, Plus, X } from "lucide-react";
import {
  fields,
  key,
  put,
  patch,
  tick,
  tracked,
  filled,
  items,
  dates,
  finances,
  money,
  total,
  month,
  lines,
  title,
  type Item,
} from "./model.ts";
import { Delete, PhotoInput, Dialog, type Props } from "./ui.tsx";
import { Mood, Cherry } from "./art.tsx";

const presets: Record<string, number[]> = {
  water: [2, 4, 6, 8, 10, 12],
  sleep: [4, 5, 6, 7, 8, 9],
  steps: [2000, 4000, 6000, 8000, 10000],
  screen: [1, 2, 3, 4, 5, 6],
  meditate: [5, 10, 15, 20, 30],
  outdoors: [10, 20, 30, 45, 60],
};
export function Editor({
  b,
  set,
  d,
  id,
  close,
}: Props & { id: string; close?: () => void }) {
  const f = fields[id],
    k = key(id, d),
    kind = f.kind,
    v = b.entries[k],
    list = Array.isArray(v) ? items(b, id, d) : [];
  const update = (value: Parameters<typeof put>[3]) =>
    set(put(b, id, d, value));
  const [text, type] = useState(
    kind === "number" && filled(v) ? String(v) : "",
  );
  const [amount, count] = useState(""),
    [due, date] = useState(d),
    [cat, choose] = useState(f.options?.[0] || "");
  const [photo, pic] = useState(""),
    [edit, change] = useState(-1),
    [problem, warn] = useState(""),
    [large, view] = useState("");
  const [note, show] = useState(!!b.entries[key("comment", d)]);
  const templates = b.habits || [
    "Move my body",
    "Read for 10 minutes",
    "Drink enough water",
    "Practise a skill",
  ];
  const checked = (v || []) as string[];
  // Older days may still contain previously renamed or removed habits.
  const habits =
    kind === "habits"
      ? [...templates, ...checked.filter((h) => !templates.includes(h))]
      : templates;
  const measured = ["bill", "cart", "log", "money"].includes(kind);
  const scalar = ["number", "note", "mood", "choice"].includes(kind);
  const cap = f.unit === "hours" ? 24 : f.unit === "min" ? 1440 : 1e10;
  const ok = (s: string) =>
    s.trim() !== "" && Number.isFinite(+s) && +s >= 0 && +s <= cap;
  function reset() {
    choose(f.options?.[0] || "");
    type("");
    count("");
    pic("");
    date(d);
    change(-1);
    warn("");
  }
  function add() {
    const label = text.trim();
    if (!label && !photo && kind !== "money") {
      warn("Enter a name or description.");
      return false;
    }
    if (kind === "habits") {
      if (
        habits.some(
          (h, i) => i !== edit && h.toLowerCase() === label.toLowerCase(),
        )
      ) {
        warn("Already in your list.");
        return false;
      }
      const next =
        edit < 0
          ? [...templates, label]
          : templates.map((h, i) => (i === edit ? label : h));
      set({
        ...put(
          b,
          id,
          d,
          checked.map((h) => (h === habits[edit] ? label : h)),
        ),
        habits: next,
      });
    } else {
      if (measured && !ok(amount)) {
        warn("Enter an amount between 0 and " + cap + ".");
        return false;
      }
      if (kind === "bill" && !dates(d).includes(due)) {
        warn("Choose a due date in " + month(d) + ".");
        return false;
      }
      const row: Item = { ...list[edit], text: label || cat };
      if (measured) row.amount = +amount;
      if (kind === "bill") row.due = due;
      if (kind === "money" || kind === "cart") row.category = cat || "Keep";
      if (photo) row.image = photo;
      update(
        edit < 0 ? [...list, row] : list.map((r, i) => (i === edit ? row : r)),
      );
    }
    reset();
    return true;
  }
  function finish() {
    if (kind === "number" && (filled(v) || text)) {
      if (!ok(text)) {
        warn("Enter a value between 0 and " + cap + ".");
        return;
      }
      update(+text);
    }
    if (!scalar && (edit >= 0 || amount || text.trim() || photo) && !add())
      return;
    close?.();
  }
  function modify(i: number, changes: Partial<Item>) {
    update(list.map((r, j) => (i === j ? { ...r, ...changes } : r)));
  }
  const finance = finances(b, d);
  const showFinance = (measured && kind !== "log") || f.unit === "₹";
  return (
    <div className={"editor " + kind}>
      {showFinance && (
        <div className="finance">
          <span>
            {month(d)} spent<b>{money(finance.spent)}</b>
          </span>
          <span>
            {finance.limit == null ? "Income" : "Remaining"}
            <b>
              {money(
                finance.limit == null
                  ? finance.income
                  : finance.limit - finance.spent,
              )}
            </b>
          </span>
          <span>
            Bills due<b>{money(finance.due)}</b>
          </span>
        </div>
      )}
      {id === "mid" && lines(b, "mission", d).length > 0 && (
        <details>
          <summary>{title("mission", d)}</summary>
          {lines(b, "mission", d).map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </details>
      )}
      {kind === "note" ? (
        <textarea
          aria-label={f.title}
          placeholder={f.tip || "Start writing here…"}
          value={String(v ?? "")}
          onChange={(e) => update(e.target.value)}
          maxLength={50000}
        />
      ) : kind === "number" ? (
        <>
          <h3>{f.tip}</h3>
          {presets[id] && (
            <div className="options">
              {presets[id].map((n) => (
                <button
                  key={n}
                  className="soft"
                  aria-pressed={text === String(n)}
                  onClick={() => {
                    type(String(n));
                    warn("");
                    update(n);
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
          <div className="numeric">
            <input
              aria-label={f.title}
              type="number"
              step="any"
              min={0}
              max={cap}
              placeholder="0"
              value={text}
              onChange={(e) => {
                type(e.target.value);
                warn("");
              }}
            />
            {f.unit}
          </div>
        </>
      ) : kind === "mood" || kind === "choice" ? (
        <>
          {kind === "mood" && <Cherry />}
          <h3>{f.tip}</h3>
          <div className="options">
            {f.options!.map((o, i) => (
              <button
                aria-pressed={o === v}
                className="soft"
                key={o}
                onClick={() => update(o)}
              >
                {kind === "mood" && <Mood i={i} />}
                {o}
              </button>
            ))}
          </div>
          {kind === "mood" &&
            (note ? (
              <input
                aria-label="Mood note"
                maxLength={50000}
                value={String(b.entries[key("comment", d)] || "")}
                placeholder="A few words about why…"
                onChange={(e) =>
                  set(
                    patch(b, {
                      [key("comment", d)]: e.target.value,
                      [tick(id, d)]: null,
                    }),
                  )
                }
              />
            ) : (
              <button onClick={() => show(true)}>
                <Pencil size={15} />
                Add a note
              </button>
            ))}
        </>
      ) : (
        <>
          {kind === "habits" && <h3>{f.tip}</h3>}
          {kind === "bill" && (
            <small>
              Paid bills count towards spending. Log each payment once.
            </small>
          )}
          {kind === "photo" && <PhotoInput image={photo} onChange={pic} />}
          <form
            className="add"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <input
              aria-label="Entry"
              placeholder={
                kind === "habits" ? "Add a habit…" : f.tip || "Add an item…"
              }
              maxLength={400}
              value={text}
              onChange={(e) => type(e.target.value)}
            />
            {measured && (
              <input
                className="amount"
                aria-label={f.unit || "Amount"}
                type="number"
                min={0}
                step="any"
                placeholder={f.unit || "₹"}
                value={amount}
                onChange={(e) => count(e.target.value)}
              />
            )}
            {kind === "money" && (
              <select
                aria-label="Category"
                value={cat}
                onChange={(e) => choose(e.target.value)}
              >
                {f.options!.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
            {kind === "bill" && (
              <input
                aria-label="Due date"
                type="date"
                min={dates(d)[0]}
                max={dates(d).at(-1)}
                value={due}
                onChange={(e) => date(e.target.value)}
              />
            )}
            <button
              className="primary addBtn"
              aria-label={edit < 0 ? "Add" : "Save changes"}
            >
              {edit < 0 ? <Plus /> : <Check />}
            </button>
            {edit >= 0 && (
              <button type="button" onClick={reset} aria-label="Cancel edit">
                <X size={16} />
              </button>
            )}
          </form>
          {kind === "cart" && (
            <small>
              Removed ·{" "}
              {money(total(list.filter((r) => r.category === "Remove")))}.
              Record purchases in Expenses.
            </small>
          )}
          <div className="rows">
            {kind === "habits"
              ? habits.map((h, i) => (
                  <div className="row" key={h}>
                    <button
                      className="rowText"
                      aria-pressed={checked.includes(h)}
                      onClick={() =>
                        update(
                          checked.includes(h)
                            ? checked.filter((x) => x !== h)
                            : [...checked, h],
                        )
                      }
                    >
                      <span className="box">
                        {checked.includes(h) && <Check size={16} />}
                      </span>
                      {h}
                    </button>
                    <div className="tools">
                      {i < templates.length && (
                        <button
                          aria-label={"Rename " + h}
                          onClick={() => {
                            type(h);
                            change(i);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                      )}
                      <Delete
                        name={h}
                        remove={() => {
                          set({
                            ...put(
                              b,
                              id,
                              d,
                              checked.filter((x) => x !== h),
                            ),
                            habits: templates.filter((x) => x !== h),
                          });
                          reset();
                        }}
                      />
                    </div>
                  </div>
                ))
              : list.map((r, i) => (
                  <div className="row" key={i}>
                    {(kind === "tasks" || kind === "bill") && (
                      <button
                        className="box"
                        aria-label={kind === "bill" ? "Mark paid" : "Mark done"}
                        aria-pressed={!!r.done}
                        onClick={() => modify(i, { done: !r.done })}
                      >
                        {r.done && <Check size={16} />}
                      </button>
                    )}
                    {r.image && (
                      <button
                        className="thumb"
                        aria-label="View photo"
                        onClick={() => view(r.image!)}
                      >
                        <img src={r.image} alt="" />
                      </button>
                    )}
                    <span className={"rowText " + (r.done ? "strike" : "")}>
                      {r.text}
                      {r.due ? " · " + (r.done ? "Paid" : r.due) : ""}
                      {kind === "money" && r.category !== r.text
                        ? " · " + r.category
                        : ""}
                    </span>
                    {r.amount != null && (
                      <b>
                        {kind === "log"
                          ? r.amount + " " + f.unit
                          : money(r.amount)}
                      </b>
                    )}
                    {kind === "cart" && (
                      <select
                        aria-label="Cart decision"
                        value={r.category}
                        onChange={(e) =>
                          modify(i, { category: e.target.value })
                        }
                      >
                        {["Keep", "Buy", "Remove"].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    )}
                    <div className="tools">
                      <button
                        aria-label={"Edit " + (r.text || "photo")}
                        onClick={() => {
                          type(r.text);
                          count(r.amount == null ? "" : String(r.amount));
                          date(r.due || d);
                          choose(r.category || "");
                          pic(r.image || "");
                          change(i);
                        }}
                      >
                        <Pencil size={15} />
                      </button>
                      <Delete
                        name={r.text || "photo"}
                        remove={() => {
                          update(list.filter((_, j) => i !== j));
                          reset();
                        }}
                      />
                    </div>
                  </div>
                ))}
          </div>
        </>
      )}
      {problem && <div role="alert">{problem}</div>}
      {(close || scalar) && (
        <div className="actions">
          {(close || kind === "number") && (
            <button
              className="primary"
              onClick={finish}
              disabled={!close && kind === "number" && (!text || v === +text)}
            >
              {close
                ? "Save & close"
                : text && v === +text
                  ? "Saved"
                  : "Save amount"}
            </button>
          )}
          {tracked(b, id, d) && (
            <Delete
              name={f.title + " entry"}
              label
              remove={() => {
                update(null);
                reset();
                show(false);
              }}
            />
          )}
        </div>
      )}
      {large && (
        <Dialog title="Memory" close={() => view("")}>
          <img className="full" src={large} alt="Memory" />
        </Dialog>
      )}
    </div>
  );
}
