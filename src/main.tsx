import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  CalendarDays,
  Images,
  LayoutGrid,
  NotebookPen,
  Flame,
  Download,
  CloudCheck,
  HardDrive,
  LogOut,
} from "lucide-react";
import {
  fields,
  title,
  when,
  today,
  stats,
  week,
  dates,
  months,
  items,
  total,
  filled,
  key,
  tick,
  type Book,
} from "./model.ts";
import {
  accountStore,
  localStore,
  writer,
  type StoragePort,
  type Snapshot,
} from "./storage.ts";
import { Planner, Calendar, Trackers } from "./Planner.tsx";
import { Journal, Vision } from "./Notebook.tsx";
import { Icon, Dialog } from "./ui.tsx";
import { Cherry } from "./art.tsx";
import { Editor } from "./Editor.tsx";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/fraunces/latin-400.css";
import "@fontsource/fraunces/latin-400-italic.css";
import "@fontsource/caveat/latin-400.css";
import "./style.css";
const mode = document.documentElement.dataset.storage;
const root = createRoot(document.getElementById("root")!);
function Gate({ error = false }: { error?: boolean }) {
  return (
    <main className="gate">
      <Cherry />
      <h1>
        Cherry <em>Days</em>
      </h1>
      <p>
        {error
          ? "Unable to open storage. Check your connection or browser permissions and reload."
          : "Sign in with the configured identity provider to open your planner."}
      </p>
      {error ? (
        <button className="primary" onClick={() => location.reload()}>
          Reload
        </button>
      ) : (
        <a className="primary" href="/login">
          Sign in
        </a>
      )}
    </main>
  );
}
function Progress({
  b,
  d,
  open,
}: {
  b: Book;
  d: string;
  open: (id: string) => void;
}) {
  const { current, best } = stats(b);
  const groups: [string, string[]][] = [
    ["This week", week(d)],
    [when("Monthly", d), dates(d)],
    [d.slice(0, 4), months(d).flatMap(dates)],
  ];
  const logged = stats(b, "2199-12-31").days;
  return (
    <>
      <h3>
        {current} day streak · {best} personal best
      </h3>
      <p>
        Any daily activity keeps your streak going. Future dates count when they
        arrive.
      </p>
      {groups.map(([heading, ds]) => {
        const sum = (id: string) =>
          ds.reduce((n, x) => n + total(items(b, id, x)), 0);
        return (
          <section key={heading}>
            <h3>{heading}</h3>
            <div className="numbers">
              {Object.entries({
                "Days logged": ds.filter((x) => logged.includes(x)).length,
                "Tasks done": ds.reduce(
                  (n, x) =>
                    n + items(b, "tasks", x).filter((r) => r.done).length,
                  0,
                ),
                "Pages read": sum("read"),
                "Study minutes": sum("study"),
                "Workout minutes": sum("workout"),
                "Gratitude lines": ds.filter((x) =>
                  filled(b.entries[key("thanks", x)]),
                ).length,
              }).map(([k, v]) => (
                <span key={k}>
                  {k}
                  <b>{v}</b>
                </span>
              ))}
            </div>
          </section>
        );
      })}
      <div className="actions">
        {["review", "mid", "retrospect"].map((id) => (
          <button className="soft" key={id} onClick={() => open(id)}>
            {title(id, d)}
          </button>
        ))}
      </div>
    </>
  );
}
const nav = [
  ["Planner", NotebookPen],
  ["Calendar", CalendarDays],
  ["Trackers", LayoutGrid],
  ["Journal", BookOpen],
  ["Vision board", Images],
] as const;
function Home({ port, snapshot }: { port: StoragePort; snapshot: Snapshot }) {
  const [b, replace] = useState(snapshot.book),
    [status, report] = useState("Saved");
  const [queue] = useState(() => writer(port, snapshot.revision, report));
  const [m, view] = useState("Planner"),
    [d, go] = useState(today);
  const [dialog, show] = useState(""),
    [edit, single] = useState<{ id: string; day: string }>();
  const [reset, refresh] = useState(0);
  function open(id: string, day = d) {
    single({ id, day });
  }
  function visit(day: string, section: string) {
    go(day);
    view(section);
    refresh((n) => n + 1);
  }
  function set(next: Book) {
    replace(next);
    queue.change(next);
  }
  const props = { b, d, set, go, open };
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [m]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (queue.dirty()) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const check = async () => {
      if (document.visibilityState === "hidden" && port.logout)
        document.body.classList.add("locked");
      if (document.visibilityState !== "visible") return;
      try {
        const fresh = await port.load();
        if (!queue.dirty() && fresh.revision > queue.version()) {
          location.reload();
          return;
        }
        if (!document.hidden) document.body.classList.remove("locked");
      } catch (e) {
        if (port.logout)
          root.render(
            <Gate error={!(e instanceof Error && e.message === "session")} />,
          );
      }
    };
    let cancelled = false;
    // Catch changes to the active session even if two windows are visible.
    const timer =
      port.valid &&
      setInterval(async () => {
        if (document.hidden) return;
        try {
          if (!(await port.valid?.()) && !cancelled) root.render(<Gate />);
        } catch {
          /* A network error is not a logout. */
        }
      }, 30000);
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) void check();
    };
    const channel =
      port.logout && "BroadcastChannel" in window
        ? new BroadcastChannel("cherry-days-session")
        : null;
    if (channel) channel.onmessage = () => root.render(<Gate />);
    addEventListener("beforeunload", warn);
    addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      clearInterval(timer);
      removeEventListener("beforeunload", warn);
      removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", check);
      channel?.close();
      document.body.classList.remove("locked");
    };
  }, [port, queue]);
  function download() {
    const u = URL.createObjectURL(
      new Blob([JSON.stringify(b)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = u;
    a.download = "Cherry-Days-" + today() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  async function logout() {
    try {
      await port.logout?.();
      if ("BroadcastChannel" in window) {
        const bus = new BroadcastChannel("cherry-days-session");
        bus.postMessage("logout");
        bus.close();
      }
      root.render(<Gate />);
    } catch {
      root.render(<Gate error />);
    }
  }
  const ok = ["Saved", "Saving"].includes(status);
  useEffect(() => {
    if (status === "session") root.render(<Gate />);
  }, [status]);
  if (status === "session") return null;
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => visit(today(), "Planner")}>
            <Cherry />
            <span>
              Cherry <em>Days</em>
            </span>
            <small>{d.slice(0, 4)}</small>
          </button>
          <nav>
            {nav.map(([s, I]) => (
              <button
                key={s}
                aria-current={s === m ? "page" : undefined}
                onClick={() => view(s)}
              >
                <I size={18} />
                {s}
              </button>
            ))}
          </nav>
          <div className="toolbar">
            <button className="streak" onClick={() => show("My progress")}>
              <Flame size={19} fill="#f69480" />
              {stats(b).current}
              <span> day streak</span>
            </button>
            {port.logout && (
              <button
                className="round"
                aria-label="Sign out"
                onClick={() => show("Sign out")}
              >
                <LogOut size={17} />
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="desk">
        <div
          className={
            "book " +
            (m === "Vision board"
              ? "free"
              : m === "Trackers" || m === "Calendar"
                ? "single"
                : "spread") +
            (m === "Journal" ? " journalBook" : "")
          }
        >
          {m === "Vision board" ? (
            <Vision {...props} />
          ) : (
            <div className="cover">
              <div className="paper">
                {m === "Planner" ? (
                  <Planner key={reset} {...props} />
                ) : m === "Calendar" ? (
                  <Calendar {...props} visit={visit} />
                ) : m === "Journal" ? (
                  <Journal {...props} />
                ) : (
                  <Trackers {...props} />
                )}
              </div>
            </div>
          )}
          <button
            className={"storage " + (ok ? "" : "warning")}
            onClick={() => show("Storage & privacy")}
          >
            {port.logout ? <CloudCheck size={15} /> : <HardDrive size={15} />}
            {ok
              ? status === "Saving"
                ? "Saving…"
                : port.logout
                  ? "Saved to account"
                  : "Saved in this browser only"
              : "Changes not saved · View options"}
          </button>
        </div>
      </main>
      {dialog && (
        <Dialog title={dialog} close={() => show("")}>
          {dialog === "My progress" ? (
            <Progress {...props} />
          ) : dialog === "Sign out" ? (
            <>
              <p>
                Sign out of this planner? Your identity provider may keep you
                signed in. Unsaved changes in all tabs will be lost.
              </p>
              <button
                className="primary"
                disabled={status === "Saving"}
                onClick={logout}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <p>
                {port.logout
                  ? "This server stores entries and pictures in readable form. Its administrators can access them. Sign out on shared devices."
                  : "Anyone using this browser profile can read this planner. Entries and pictures stay in this browser’s storage for this address. Clearing site data or using private browsing may erase them."}
              </p>
              {!ok && (
                <p role="alert">
                  {status === "conflict"
                    ? "Another tab changed the planner."
                    : status === "size"
                      ? "The book exceeds the server limit."
                      : status === "invalid"
                        ? "The server could not validate this entry."
                        : "Saving failed."}{" "}
                  Export your changes before reloading. Re-enter them manually
                  after reopening.
                </p>
              )}
              <p>
                The JSON export contains readable text and photos. Keep it
                private. There is no automatic restore.
              </p>
              <button className="soft" onClick={download}>
                <Download size={17} />
                Export planner
              </button>
            </>
          )}
        </Dialog>
      )}
      {edit && (
        <Dialog
          title={title(edit.id, edit.day)}
          close={() => single(undefined)}
        >
          <div className="entryDate">
            <Icon id={edit.id} />
            {when(fieldsPeriod(edit.id), edit.day)}
            {b.entries[tick(edit.id, edit.day)] ? " · Ticked" : ""}
          </div>
          <Editor
            {...props}
            id={edit.id}
            d={edit.day}
            close={() => single(undefined)}
          />
        </Dialog>
      )}
    </>
  );
}
function fieldsPeriod(id: string) {
  return fields[id].period;
}
async function boot() {
  try {
    const port =
      mode === "account"
        ? await accountStore()
        : mode === "local"
          ? localStore(indexedDB)
          : undefined;
    if (!port) {
      root.render(<Gate error={mode !== "account"} />);
      return;
    }
    const snapshot = await port.load();
    root.render(<Home port={port} snapshot={snapshot} />);
  } catch {
    root.render(<Gate error />);
  }
}
void boot();
