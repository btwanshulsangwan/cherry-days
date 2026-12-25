import { useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  Check,
  ChevronUp,
  Plus,
  Search,
  ListChecks,
} from "lucide-react";
import {
  fields,
  periods,
  plans,
  trackers,
  defaultOrder,
  type Period,
  month,
  dates,
  year,
  months,
  today,
  when,
  weekday,
  span,
  pretty,
  dots,
  lines,
  items,
  tick,
  detail,
  tracked,
  toggle,
  title,
} from "./model.ts";
import { Binding, Cherry, Love, Mood } from "./art.tsx";
import { Icon, Dialog, DateNav, type Props } from "./ui.tsx";
import { Editor } from "./Editor.tsx";
export function Planner(props: Props) {
  const { b, d, go } = props;
  const [p, cycle] = useState<Period>("Daily");
  const [choice, select] = useState("tasks");
  const ids = plans[p],
    id = ids.includes(choice) ? choice : ids[0];
  return (
    <>
      <Binding />
      <aside className="index">
        <div className="heading">
          <Cherry />
          <h1>My planner</h1>
        </div>
        <div className="segments">
          {periods.map((t) => (
            <button
              key={t}
              aria-pressed={p === t}
              onClick={() => {
                if (t !== p) {
                  cycle(t);
                  select(plans[t][0]);
                }
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="menu" key={p}>
          {ids.map((k) => (
            <button key={k} aria-pressed={k === id} onClick={() => select(k)}>
              <Icon id={k} />
              {title(k, d)}
              {k === id ? (
                <ChevronRight size={17} />
              ) : tracked(b, k, d) ? (
                <i />
              ) : null}
            </button>
          ))}
        </div>
        <div className="sign">
          One day at a time <Love />
        </div>
      </aside>
      <section className="work">
        <div className="period">
          <DateNav d={d} go={go} p={p} />
          {span(p, today()) !== span(p, d) && (
            <button className="small" onClick={() => go(today())}>
              Today
            </button>
          )}
        </div>
        <label className="planTitle choose">
          <h1>{title(id, d)}</h1>
          <Love />
          <ChevronDown size={18} />
          <select
            aria-label="Choose planner page"
            value={id}
            onChange={(e) => select(e.target.value)}
          >
            {ids.map((k) => (
              <option key={k} value={k}>
                {title(k, d)}
              </option>
            ))}
          </select>
        </label>
        <Editor {...props} key={id + d} id={id} />
      </section>
    </>
  );
}
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function Grid({
  d,
  card,
}: {
  d: string;
  card: (d: string) => React.ReactNode;
}) {
  const ds = dates(d);
  return (
    <div className="days">
      {weekdays.map((w) => (
        <small key={w}>{w}</small>
      ))}
      {Array.from({ length: weekday(ds[0]) }, (_, i) => (
        <i key={i} />
      ))}
      {ds.map(card)}
    </div>
  );
}
function Dot({ id }: { id: string }) {
  return (
    <i
      aria-hidden
      className="dot"
      title={fields[id].title}
      style={{ background: fields[id].color }}
    />
  );
}
export function Calendar({
  d,
  b,
  go,
  open,
  visit,
}: Props & { visit: (d: string, m: string) => void }) {
  const [chosen, pick] = useState("");
  const active = trackers.filter((id) =>
    dates(d).some((s) => tracked(b, id, s)),
  );
  return (
    <>
      <Binding />
      <section className="leaf calendar">
        <div className="across">
          <div className="heading">
            <Cherry />
            <h1>My calendar</h1>
          </div>
          <DateNav d={d} go={go} type="grid" p="Monthly" />
        </div>
        {!!active.length && (
          <div className="legend">
            {active.map((id) => (
              <span key={id}>
                <Dot id={id} />
                {fields[id].title.replace(/ tracker$/, "")}
              </span>
            ))}
          </div>
        )}
        <Grid
          d={d}
          card={(s) => {
            const ids = dots(b, s);
            const text = [
              ...lines(b, "priority", s),
              ...items(b, "bills", s)
                .filter((r) => r.due === s && !r.done)
                .map((r) => r.text + " due"),
              ...lines(b, "schedule", s),
              ...lines(b, "tasks", s),
            ];
            const label = [
              pretty(s),
              ...ids.map((i) => fields[i].title),
              ...text,
            ].join(" · ");
            return (
              <button
                aria-label={"Open " + label}
                key={s}
                title={label}
                className={
                  "cell " +
                  (s === d ? "selected " : "") +
                  (s === today() ? "today" : "")
                }
                onClick={() => pick(s)}
              >
                <b>
                  {+s.slice(-2)}
                  {text.length > 0 && <ListChecks size={14} />}
                </b>
                <span className="dots">
                  {ids.map((id) => (
                    <Dot id={id} key={id} />
                  ))}
                </span>
                {text.slice(0, 2).map((t, i) => (
                  <span className="preview" key={i}>
                    {t}
                  </span>
                ))}
              </button>
            );
          }}
        />
        {chosen && (
          <Dialog title={when("Daily", chosen)} close={() => pick("")}>
            <div className="actions">
              {["Planner", "Journal", "Trackers"].map((m) => (
                <button
                  className="soft"
                  key={m}
                  onClick={() => visit(chosen, m)}
                >
                  {m}
                </button>
              ))}
            </div>
            {[
              ...dots(b, chosen),
              ...plans.Daily.filter((id) => tracked(b, id, chosen)),
            ].map((id) => (
              <button
                key={id}
                className="summary"
                onClick={() => open(id, chosen)}
              >
                {fields[id].color ? <Dot id={id} /> : <Icon id={id} />}
                <span>
                  {title(id, chosen)}
                  <small>{lines(b, id, chosen).join(" · ")}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </Dialog>
        )}
      </section>
    </>
  );
}
export function Trackers(props: Props) {
  const { b, d, go, set, open } = props;
  const ids = b.order || defaultOrder;
  const [choice, select] = useState(""),
    [quick, style] = useState(false),
    [edit, show] = useState(false),
    [sort, arrange] = useState(false),
    [q, search] = useState("");
  const id = ids.includes(choice) ? choice : ids[0],
    f = fields[id];
  const touch = useRef<{ x: number; y: number } | null>(null);
  function next(step: number) {
    select(ids[(ids.indexOf(id) + step + ids.length) % ids.length]);
  }
  function save(order: string[]) {
    if (order.length) set({ ...b, order });
  }
  function move(i: number, n: number) {
    const v = [...ids];
    v.splice(i + n, 0, ...v.splice(i, 1));
    save(v);
  }
  return (
    <>
      <Binding />
      <section
        className="leaf tracking"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current =
            e.touches.length === 1 &&
            !(e.target as Element).closest("dialog,select")
              ? { x: t.clientX, y: t.clientY }
              : null;
        }}
        onTouchEnd={(e) => {
          const t = touch.current;
          touch.current = null;
          if (!t || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - t.x,
            dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy))
            next(dx < 0 ? 1 : -1);
        }}
      >
        <div className="across top">
          <div className="heading">
            <span
              className="stamp"
              style={{ color: f.color, background: f.color + "18" }}
            >
              <Icon id={id} size={24} />
            </span>
            <label className="choose">
              <h1>{f.title}</h1>
              <ChevronDown size={17} />
              <select
                aria-label="Choose tracker"
                value={id}
                onChange={(e) => select(e.target.value)}
              >
                {ids.map((k) => (
                  <option value={k} key={k}>
                    {fields[k].title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="trackNav">
            <button
              className="round"
              aria-label="Previous tracker"
              onClick={() => next(-1)}
            >
              <ChevronLeft size={19} />
            </button>
            <button
              className="primary"
              aria-label="Next tracker"
              onClick={() => next(1)}
            >
              Next
              <ChevronRight size={17} />
            </button>
            <button className="outline" onClick={() => show(true)}>
              <SlidersHorizontal size={16} />
              Edit trackers
            </button>
          </div>
        </div>
        <div className="across">
          <DateNav type="grid" p="Monthly" d={d} go={go} />
          <div className="segments">
            <button aria-pressed={!quick} onClick={() => style(false)}>
              Details
            </button>
            <button aria-pressed={quick} onClick={() => style(true)}>
              Tick only
            </button>
          </div>
        </div>
        <Grid
          d={d}
          card={(s) => {
            const active = tracked(b, id, s),
              can = quick && !detail(b, id, s);
            const info = lines(b, id, s),
              label = [pretty(s), ...info].join(" · ");
            return (
              <button
                className={
                  "cell " + (s === d ? "selected " : "") + (can ? "tick" : "")
                }
                key={s}
                title={label}
                aria-label={label}
                aria-pressed={can ? active : undefined}
                style={
                  active
                    ? {
                        backgroundColor: f.color + "16",
                        borderColor: f.color + "75",
                      }
                    : {}
                }
                onClick={() => (can ? set(toggle(b, id, s)) : open(id, s))}
              >
                <b data-week={weekdays[weekday(s)]}>{+s.slice(-2)}</b>
                {active &&
                  (quick || b.entries[tick(id, s)] ? (
                    <Check className="checked" size={22} />
                  ) : (
                    <span className="detailLines">
                      {id === "mood" && f.options!.includes(info[0]) && (
                        <Mood i={f.options!.indexOf(info[0])} />
                      )}
                      {info.map((t, i) => (
                        <span key={i}>{t}</span>
                      ))}
                    </span>
                  ))}
              </button>
            );
          }}
        />
        <h2 className="glance">
          {year(d)} at a glance <Love />
        </h2>
        <div className="yearGrid">
          {months(d).map((m) => {
            const ds = dates(m),
              n = ds.filter((s) => tracked(b, id, s)).length;
            return (
              <button
                key={m}
                className={
                  "cell " + (m.slice(0, 7) === d.slice(0, 7) ? "selected" : "")
                }
                onClick={() => {
                  go(m);
                  window.scrollTo(0, 0);
                }}
                aria-label={when("Monthly", m) + ", " + n + " days logged"}
              >
                <span>
                  {month(m).slice(0, 3)}
                  {!!n && <small>{n}</small>}
                </span>
                <span className="beads">
                  {ds.map((s) => (
                    <i
                      key={s}
                      title={pretty(s)}
                      style={tracked(b, id, s) ? { background: f.color } : {}}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        {edit && (
          <Dialog title="Edit trackers" close={() => show(false)}>
            <div className="actions">
              <button className="soft" onClick={() => arrange(!sort)}>
                {sort ? "Choose trackers" : "Reorder"}
              </button>
              <button onClick={() => save(defaultOrder)}>Reset</button>
              <button className="primary" onClick={() => show(false)}>
                Done
              </button>
            </div>
            {!sort && (
              <label className="search">
                <Search size={16} />
                <input
                  placeholder="Find a tracker"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            )}
            <p>Hiding a tracker keeps its entries and calendar dots.</p>
            <div className="tiles">
              {(sort
                ? ids
                : trackers.filter((k) =>
                    fields[k].title.toLowerCase().includes(q.toLowerCase()),
                  )
              ).map((k, i) => {
                const on = ids.includes(k);
                return (
                  <div key={k} className={"tile " + (on ? "selected" : "")}>
                    <button
                      disabled={sort || (on && ids.length === 1)}
                      aria-pressed={on}
                      onClick={() =>
                        save(on ? ids.filter((v) => v !== k) : [...ids, k])
                      }
                    >
                      <Dot id={k} />
                      {fields[k].title}
                      {!sort && (on ? <Check size={16} /> : <Plus size={16} />)}
                    </button>
                    {sort && (
                      <>
                        <button
                          aria-label="Move earlier"
                          disabled={!i}
                          onClick={() => move(i, -1)}
                        >
                          <ChevronUp size={17} />
                        </button>
                        <button
                          aria-label="Move later"
                          disabled={i === ids.length - 1}
                          onClick={() => move(i, 1)}
                        >
                          <ChevronDown size={17} />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </Dialog>
        )}
      </section>
    </>
  );
}
