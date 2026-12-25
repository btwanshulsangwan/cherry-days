import { useState, useRef, useEffect } from "react";
import {
  Feather,
  Heart,
  List,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Star,
} from "lucide-react";
import {
  fields,
  week,
  weekday,
  clamp,
  when,
  pretty,
  items,
  journal,
  lines,
  title,
  slots,
  place,
  type Page,
  type Item,
} from "./model.ts";
import {
  Delete,
  Dialog,
  DateNav,
  PhotoInput,
  Icon,
  type Props,
} from "./ui.tsx";
import { Binding, Love, Postcard, Cherry } from "./art.tsx";
const quotes = [
  "One day at a time",
  "Little joys count, too",
  "Make room for magic",
  "Keep showing up",
  "Let it be simple",
  "Today is yours",
  "Look for the good",
  "Small steps count",
  "Enjoy the little things",
  "Grow at your pace",
  "Find a little wonder",
  "Be here, now",
  "Trust your timing",
  "Notice the tiny wins",
  "Let yourself begin",
  "Make today gentle",
  "Collect good moments",
  "Keep a little sparkle",
  "There’s time to grow",
];
export function Journal({ b, d, set, open, go }: Props) {
  const [q, search] = useState(""),
    [stars, filter] = useState(false),
    [menu, show] = useState("");
  const [focus, select] = useState("");
  const [newPage, draft] = useState<Partial<Page>>({});
  const current =
    b.pages.find((p) => p.id === focus && p.date === d) ||
    (focus === "new" ? null : b.pages.find((p) => p.date === d));
  const page: Page = current || {
    id: "",
    date: d,
    title: "",
    body: "",
    ...newPage,
  };
  function update(changes: Partial<Page>) {
    const next = { ...page, ...changes };
    if (!current && !next.body && !next.title) {
      draft(next);
      return;
    }
    if (!current) next.id = crypto.randomUUID();
    set({
      ...b,
      pages: current
        ? b.pages.map((p) => (p.id === next.id ? next : p))
        : [next, ...b.pages],
    });
    select(next.id);
    draft({});
  }
  function blank() {
    select("new");
    draft({});
    show("");
  }
  function jump(s: string, id = "") {
    go(s);
    select(id);
    draft({});
    show("");
  }
  const pic = items(b, "memories", d)
    .filter((r) => r.image)
    .at(-1);
  const textPages = Object.keys(b.entries)
    .filter((k) => /^(diary|notes)_/.test(k))
    .map((k) => ({
      id: k,
      date: k.slice(-10),
      title: fields[k.split("_")[0]].title,
      body: String(b.entries[k]),
      star: false,
    }));
  const filtered = [...b.pages, ...textPages]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter(
      (p) =>
        (!stars || p.star) &&
        [p.title, p.body, when("Daily", p.date)]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    );
  const memories = Object.keys(b.entries)
    .filter((k) => /^(memories|wins|thanks|soundtrack|diary|dreams)_/.test(k))
    .sort((a, b) => b.slice(-10).localeCompare(a.slice(-10)));
  return (
    <>
      <Binding />
      <aside className="index journalLeft">
        <div className="dateBlock">
          <div className="weekday">
            {
              [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ][weekday(d)]
            }{" "}
            · {d.slice(0, 4)}
          </div>
          <DateNav type="journal" d={d} go={(s) => jump(s)} />
          <div className="week">
            {week(d).map((s, i) => (
              <button
                disabled={s !== clamp(s)}
                aria-label={pretty(s)}
                aria-pressed={s === d}
                key={s}
                onClick={() => jump(s)}
              >
                <small>{"MTWTFSS"[i]}</small>
                <span>{+s.slice(-2)}</span>
              </button>
            ))}
          </div>
        </div>
        <button
          className="polaroid"
          onClick={() => open("memories")}
          aria-label="Add a memory"
        >
          <i className="tape" />
          {pic ? <img src={pic.image} alt={pic.text} /> : <Postcard />}
          <span>
            {
              quotes[
                Math.abs(Math.floor(Date.parse(d) / 86400000)) % quotes.length
              ]
            }{" "}
            <Love />
          </span>
        </button>
      </aside>
      <section className="work diary">
        <div className="diaryTop">
          <button onClick={() => show("Pages")}>
            <List size={18} />
            Pages
          </button>
          <button onClick={blank}>
            <Plus size={18} />
            New page
          </button>
          <button
            aria-label="Page options"
            onClick={() => show("Page options")}
          >
            <MoreHorizontal size={21} />
          </button>
        </div>
        <input
          className="pageName"
          aria-label="Page title"
          placeholder="Dear diary,"
          value={page.title}
          maxLength={120}
          onChange={(e) => update({ title: e.target.value })}
        />
        <textarea
          aria-label="Diary page"
          className={page.plain ? "plain" : ""}
          maxLength={50000}
          value={page.body}
          onChange={(e) => update({ body: e.target.value })}
        />
        {menu && (
          <Dialog title={menu} close={() => show("")}>
            {menu === "Pages" ? (
              <>
                <div className="across">
                  <label className="search">
                    <Search size={17} />
                    <input
                      aria-label="Search pages"
                      value={q}
                      placeholder="Search pages"
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <button
                    className="round"
                    aria-label="Starred only"
                    aria-pressed={stars}
                    onClick={() => filter(!stars)}
                  >
                    <Star size={17} fill={stars ? "currentColor" : "none"} />
                  </button>
                </div>
                <div className="actions">
                  <button onClick={() => show("Writing prompts")}>
                    <Feather size={17} />
                    Writing prompts
                  </button>
                  <button onClick={() => show("Memory lane")}>
                    <Heart size={17} />
                    Memory lane
                  </button>
                </div>
                {filtered.map((p) => (
                  <button
                    className="summary"
                    key={p.id}
                    onClick={() =>
                      p.id.includes("_")
                        ? open(p.id.split("_")[0], p.date)
                        : jump(p.date, p.id)
                    }
                  >
                    {p.star && <Star size={16} />}
                    <span>
                      {p.title ||
                        p.body.trim().split("\n")[0].slice(0, 90) ||
                        "Untitled page"}
                      <small>{when("Daily", p.date)}</small>
                    </span>
                  </button>
                ))}
                {!filtered.length && (
                  <p>
                    {b.pages.length
                      ? "No matching pages."
                      : "Your pages will appear here as you write."}
                  </p>
                )}
              </>
            ) : menu === "Writing prompts" ? (
              <div className="tiles">
                {journal.map((id) => (
                  <div key={id} className="tile">
                    <button onClick={() => open(id)}>
                      <Icon id={id} />
                      {title(id, d)}
                    </button>
                  </div>
                ))}
              </div>
            ) : menu === "Memory lane" ? (
              <>
                <button className="soft" onClick={() => open("memories")}>
                  <Plus size={16} />
                  Add a memory
                </button>
                {memories.map((k) => {
                  const [id, date] = k.split("_");
                  return (
                    <button
                      className="summary"
                      key={k}
                      onClick={() => open(id, date)}
                    >
                      {id === "memories" &&
                        items(b, id, date)
                          .filter((r) => r.image)
                          .map((r, i) => (
                            <img
                              className="tinyPhoto"
                              key={i}
                              src={r.image}
                              alt=""
                            />
                          ))}
                      <span>
                        {when("Daily", date)} · {title(id, date)}
                        <small>{lines(b, id, date).join(" · ")}</small>
                      </span>
                    </button>
                  );
                })}
              </>
            ) : (
              <div className="pageOptions">
                <button
                  onClick={() => {
                    update({ star: !page.star });
                    show("");
                  }}
                >
                  <Star size={17} />
                  {page.star ? "Unstar page" : "Star this page"}
                </button>
                <button
                  onClick={() => {
                    update({ plain: !page.plain });
                    show("");
                  }}
                >
                  <Feather size={17} />
                  {page.plain ? "Lined" : "Plain"} paper
                </button>
                {current && (
                  <>
                    <label>
                      Page date{" "}
                      <input
                        type="date"
                        aria-label="Page date"
                        value={d}
                        min="1900-01-01"
                        max="2199-12-31"
                        onChange={(e) => {
                          const s = e.target.value;
                          if (s && clamp(s) === s) {
                            update({ date: s });
                            jump(s, page.id);
                          }
                        }}
                      />
                    </label>
                    <Delete
                      label
                      name={page.title || "diary page"}
                      remove={() => {
                        set({
                          ...b,
                          pages: b.pages.filter((p) => p.id !== page.id),
                        });
                        blank();
                      }}
                    />
                  </>
                )}
              </div>
            )}
          </Dialog>
        )}
      </section>
    </>
  );
}
export function Vision({ b, set }: Props) {
  const pins = b.pins,
    positions = slots(pins);
  const [edit, pick] = useState(-1),
    [pin, update] = useState<Item>({ text: "" }),
    [active, show] = useState(-1),
    [big, view] = useState<Item>();
  const [held, lift] = useState(-1),
    [over, hover] = useState(-1);
  const drag = useRef<{
    x: number;
    y: number;
    slot: number;
    to: number;
    timer: number;
    held: boolean;
    el: HTMLElement;
  } | null>(null);
  const skip = useRef(false),
    board = useRef<HTMLDivElement>(null);
  function start(x: number, y: number, slot: number, el: HTMLElement) {
    finish(false);
    skip.current = false;
    const timer = window.setTimeout(() => {
      if (drag.current) {
        drag.current.held = true;
        skip.current = true;
        show(-1);
        lift(slot);
        hover(slot);
      }
    }, 315);
    drag.current = { x, y, slot, to: slot, timer, held: false, el };
  }
  function move(x: number, y: number) {
    const g = drag.current;
    if (!g) return;
    const dx = x - g.x,
      dy = y - g.y;
    if (!g.held) {
      if (Math.hypot(dx, dy) > 10) {
        skip.current = true;
        finish(false);
      }
      return;
    }
    const target = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-slot]");
    g.to = target ? Number(target.dataset.slot) : g.slot;
    hover(g.to);
    g.el.style.translate = dx + "px " + dy + "px";
  }
  function finish(save: boolean) {
    const g = drag.current;
    if (!g) return;
    window.clearTimeout(g.timer);
    drag.current = null;
    g.el.style.translate = "";
    lift(-1);
    hover(-1);
    if (save && g.held && g.to !== g.slot)
      set({ ...b, pins: place(pins, g.slot, g.to) });
  }
  useEffect(() => {
    const el = board.current;
    function stop(e: TouchEvent) {
      if (drag.current?.held && e.cancelable) e.preventDefault();
    }
    el?.addEventListener("touchmove", stop, { passive: false });
    return () => {
      el?.removeEventListener("touchmove", stop);
      window.clearTimeout(drag.current?.timer);
    };
  }, []);
  function open(i: number) {
    pick(i);
    update(pins[i] || { text: "", color: i % 4 });
  }
  const size = Math.max(8, Math.ceil((Math.max(...positions, -1) + 1) / 4) * 4);
  return (
    <section className="board">
      <div className="heading">
        <Cherry />
        <div>
          <small>Dreams & intentions</small>
          <h1>Vision board</h1>
        </div>
      </div>
      <div
        className="canvas"
        ref={board}
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest(".pin")) show(-1);
        }}
      >
        {!pins.length ? (
          <div className="intro">
            <div className="scene">
              <div className="polaroid">
                <i className="tape" />
                <Postcard />
                <span>
                  My year <Love />
                </span>
              </div>
              <div className="notePaper">
                <Paperclip />
                Places to go,
                <br />
                things to try…
              </div>
            </div>
            <div>
              <h2>What does your dream year look like?</h2>
              <p>Pin a photo, a goal or a few words you want to live by.</p>
              <button className="primary" onClick={() => open(0)}>
                <Plus size={17} />
                Add your first pin
              </button>
            </div>
          </div>
        ) : (
          <div className={"pins " + (held >= 0 ? "moving" : "")}>
            {Array.from({ length: size }, (_, slot) => {
              const i = positions.indexOf(slot),
                p = pins[i];
              return (
                <div
                  key={slot}
                  data-slot={slot}
                  className={"space " + (over === slot ? "target" : "")}
                >
                  {p && (
                    <article
                      className={
                        "pin tint" +
                        p.color +
                        (active === i ? " reveal" : "") +
                        (held === slot ? " held" : "")
                      }
                    >
                      <i className="tape" />
                      <button
                        className="pinText"
                        title="Hold to move"
                        aria-label={p.text || "Board photo"}
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        onPointerDown={(e) => {
                          if (e.pointerType !== "touch" && e.button === 0) {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            start(
                              e.clientX,
                              e.clientY,
                              slot,
                              e.currentTarget.parentElement!,
                            );
                          }
                        }}
                        onPointerMove={(e) => {
                          if (e.pointerType !== "touch")
                            move(e.clientX, e.clientY);
                        }}
                        onPointerUp={(e) => {
                          if (e.pointerType !== "touch") finish(true);
                        }}
                        onPointerCancel={(e) => {
                          if (e.pointerType !== "touch") finish(false);
                        }}
                        onTouchStart={(e) => {
                          if (e.touches.length === 1)
                            start(
                              e.touches[0].clientX,
                              e.touches[0].clientY,
                              slot,
                              e.currentTarget.parentElement!,
                            );
                          else finish(false);
                        }}
                        onTouchMove={(e) =>
                          move(e.touches[0].clientX, e.touches[0].clientY)
                        }
                        onTouchEnd={() => finish(true)}
                        onTouchCancel={() => finish(false)}
                        onClick={(e) => {
                          if (skip.current) {
                            skip.current = false;
                            return;
                          }
                          if (
                            e.detail &&
                            matchMedia("(hover:none)").matches &&
                            active !== i
                          )
                            show(i);
                          else view(p);
                        }}
                      >
                        {p.image && (
                          <img draggable={false} src={p.image} alt="" />
                        )}
                        {p.text}
                      </button>
                      <div className="tools">
                        <button aria-label="Edit pin" onClick={() => open(i)}>
                          <Pencil size={14} />
                        </button>
                        <Delete
                          name={p.text || "pin"}
                          remove={() => {
                            set({ ...b, pins: pins.filter((_, j) => j !== i) });
                            show(-1);
                          }}
                        />
                      </div>
                    </article>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {!!pins.length && (
        <button className="primary" onClick={() => open(pins.length)}>
          <Plus size={17} />
          Add to board
        </button>
      )}
      {edit >= 0 && (
        <Dialog
          title={edit === pins.length ? "Add to vision board" : "Edit pin"}
          close={() => pick(-1)}
        >
          <div className="pinForm">
            {pin.image && (
              <>
                <img className="full" src={pin.image} alt="Preview" />
                <button onClick={() => update({ ...pin, image: undefined })}>
                  Remove photo
                </button>
              </>
            )}
            <PhotoInput
              image={pin.image}
              onChange={(image) => update((prev) => ({ ...prev, image }))}
            />
            <textarea
              placeholder="A goal, a quote, a place to visit…"
              aria-label="Goal or caption"
              maxLength={300}
              value={pin.text}
              onChange={(e) => update({ ...pin, text: e.target.value })}
            />
            <div className="actions">
              {["Ivory", "Blush", "Honey", "Lilac"].map((c, i) => (
                <button
                  key={i}
                  className={"swatch tint" + i}
                  aria-label={c}
                  aria-pressed={pin.color === i}
                  onClick={() => update({ ...pin, color: i })}
                />
              ))}
              <button
                className="primary"
                disabled={!pin.image && !pin.text.trim()}
                onClick={() => {
                  const next = [...pins];
                  next[edit] = pin;
                  set({ ...b, pins: next });
                  pick(-1);
                  show(-1);
                }}
              >
                {edit === pins.length ? "Pin it" : "Save changes"}
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {big && (
        <Dialog title="Vision board" close={() => view(undefined)}>
          {big.image && <img className="full" src={big.image} alt="" />}
          <p>{big.text}</p>
        </Dialog>
      )}
    </section>
  );
}
