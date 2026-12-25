import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  X,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  ClipboardList,
  Heart,
  Smile,
  Footprints,
  CalendarCheck,
  NotebookPen,
  CalendarClock,
  Goal,
  BookOpen,
  Wallet,
  Activity,
  Droplet,
  Moon,
  Dumbbell,
  Apple,
  AlarmClock,
  GraduationCap,
  Sun,
  Camera,
  Check,
  ImagePlus,
} from "lucide-react";
import {
  fields,
  month,
  year,
  months,
  first,
  last,
  clamp,
  turn,
  span,
  when,
  type Period,
  type Book,
} from "./model.ts";
export type Props = {
  b: Book;
  set: (b: Book) => void;
  d: string;
  go: (d: string) => void;
  open: (id: string, d?: string) => void;
};
export function Icon({ id, size = 19 }: { id: string; size?: number }) {
  const icons: Record<string, typeof Heart> = {
    mood: Smile,
    steps: Footprints,
    period: Droplet,
    water: Droplet,
    workout: Dumbbell,
    sleep: Moon,
    meals: Apple,
    study: GraduationCap,
    screen: AlarmClock,
    read: BookOpen,
    habits: CalendarCheck,
    spend: Wallet,
    priority: Goal,
    goals: Goal,
    schedule: CalendarClock,
    remember: CalendarDays,
    thanks: Heart,
    memories: Camera,
    outdoors: Sun,
  };
  const I =
    icons[id] ||
    (fields[id]?.color
      ? Activity
      : fields[id]?.kind === "note"
        ? NotebookPen
        : ClipboardList);
  return <I size={size} />;
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return createPortal(
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="dialogHead">
        <h2>{title}</h2>
        <button className="round" aria-label="Close" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <div className="dialogBody">{children}</div>
    </dialog>,
    document.body,
  );
}
export function Delete({
  name,
  remove,
  label = false,
}: {
  name: string;
  remove: () => void;
  label?: boolean;
}) {
  const [ask, set] = useState(false);
  return (
    <>
      <button
        type="button"
        className="delete"
        title={"Delete " + name}
        aria-label={"Delete " + name}
        onClick={() => set(true)}
      >
        <Trash2 size={16} />
        {label ? "Delete" : ""}
      </button>
      {ask && (
        <Dialog title="Delete entry?" close={() => set(false)}>
          <p>Remove “{name}”? This can’t be undone.</p>
          <div className="actions">
            <button className="soft" onClick={() => set(false)}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                set(false);
                remove();
              }}
            >
              Delete
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
export function DateNav({
  d,
  go,
  p = "Daily",
  type = "plan",
}: Pick<Props, "d" | "go"> & { p?: Period; type?: string }) {
  const grid = type === "grid";
  const label = grid ? "month" : type === "journal" ? "day" : "period";
  return (
    <div className={"dateNav " + type}>
      <button
        className="round"
        aria-label={"Previous " + label}
        disabled={span(p, d) === span(p, first)}
        onClick={() => go(turn(d, p, -1))}
      >
        <ChevronLeft size={18} />
      </button>
      {grid ? (
        <label className="choose">
          <h2>
            {month(d)} <em>{year(d)}</em>
          </h2>
          <ChevronDown size={16} />
          <select
            aria-label="Choose month"
            value={d.slice(0, 7) + "-01"}
            onChange={(e) => go(e.target.value)}
          >
            {[-2, -1, 0, 1, 2]
              .map((n) => String(+year(d) + n))
              .filter((y) => y >= year(first) && y <= year(last))
              .map((y) => (
                <optgroup key={y} label={y}>
                  {months(y).map((x) => (
                    <option key={x} value={x}>
                      {when("Monthly", x)}
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
        </label>
      ) : (
        <label className="choose">
          {type === "journal" ? (
            <h1>
              {month(d)} {Number(d.slice(-2))}
            </h1>
          ) : (
            <>
              <CalendarDays size={17} />
              {when(p, d)}
            </>
          )}
          <input
            type="date"
            min={first}
            max={last}
            aria-label="Choose date"
            value={d}
            onChange={(e) => {
              if (e.target.value) go(clamp(e.target.value));
            }}
          />
        </label>
      )}
      <button
        className="round"
        aria-label={"Next " + label}
        disabled={span(p, d) === span(p, last)}
        onClick={() => go(turn(d, p, 1))}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
export function PhotoInput({
  image,
  onChange,
}: {
  image?: string;
  onChange: (s: string) => void;
}) {
  const [status, say] = useState("");
  async function pick(f: File) {
    say("Preparing…");
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 12000000
      )
        throw Error();
      const bmp = await createImageBitmap(f);
      const scale = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      const g = canvas.getContext("2d")!;
      g.fillStyle = "white";
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      bmp.close();
      onChange(canvas.toDataURL("image/jpeg", 0.8));
      say("");
    } catch {
      say("Choose a JPG, PNG or WebP under 12 MB.");
    }
  }
  return (
    <label className="upload">
      {image ? <Check size={18} /> : <ImagePlus size={18} />}
      {status || (image ? "Change photo" : "Choose photo")}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
          e.target.value = "";
        }}
      />
    </label>
  );
}
