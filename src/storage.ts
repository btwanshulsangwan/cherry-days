import { empty, type Book } from "./model.ts";
export type Snapshot = { revision: number; book: Book };
export type StoragePort = {
  load: () => Promise<Snapshot>;
  save: (s: Snapshot) => Promise<number>;
  logout?: () => Promise<void>;
  valid?: () => Promise<boolean>;
};
export function localStore(factory: IDBFactory): StoragePort {
  const ready = new Promise<IDBDatabase>((ok, fail) => {
    const req = factory.open("cherry-days-community", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("books");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
    req.onblocked = () => fail(Error("blocked"));
  });
  async function access(change?: Snapshot) {
    const db = await ready;
    return new Promise<Snapshot>((ok, fail) => {
      const tx = db.transaction("books", change ? "readwrite" : "readonly");
      const store = tx.objectStore("books");
      let value: Snapshot;
      const req = store.get("local");
      req.onsuccess = () => {
        value = req.result || { revision: 0, book: empty() };
        if (change) {
          if (change.revision !== value.revision) {
            fail(Error("conflict"));
            tx.abort();
            return;
          }
          value = { book: change.book, revision: value.revision + 1 };
          store.put(value, "local");
        }
      };
      tx.oncomplete = () => ok(value);
      tx.onabort = () => fail(tx.error || Error("aborted"));
    });
  }
  return {
    load: () => access(),
    save: async (s) => (await access(s)).revision,
  };
}
export async function accountStore(): Promise<StoragePort | null> {
  const session = await fetch("/session", { cache: "no-store" });
  if (session.status === 401) return null;
  if (!session.ok) throw Error("service unavailable");
  const { csrf } = await session.json();
  if (!csrf) throw Error("no session");
  async function send(path: string, body?: object) {
    const r = await fetch(path, {
      method: body ? "POST" : "GET",
      cache: "no-store",
      headers: { "x-book-request": csrf, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 401 || r.status === 403) throw Error("session");
    if (!r.ok)
      throw Error(
        r.status === 409
          ? "conflict"
          : r.status === 400
            ? "invalid"
            : r.status === 413
              ? "size"
              : "offline",
      );
    return r.json();
  }
  return {
    valid: async () => {
      const check = await fetch("/session", { cache: "no-store" });
      if (check.status === 401) return false;
      if (!check.ok) throw Error("offline");
      return (await check.json()).csrf === csrf;
    },
    load: async () => {
      const s = await send("/book");
      return { revision: s.revision, book: s.book ?? empty() };
    },
    save: async (s) => (await send("/book", s)).revision,
    logout: async () => {
      await send("/logout", {});
    },
  };
}
// Coalesce rapid edits while allowing just one conditional write in flight.
export function writer(
  port: StoragePort,
  revision: number,
  report: (s: string) => void,
) {
  let pending: Book | undefined,
    busy = false,
    halted = false;
  async function flush() {
    if (busy || halted) return;
    busy = true;
    try {
      while (pending) {
        const book = pending;
        pending = undefined;
        revision = await port.save({ revision, book });
      }
      report("Saved");
    } catch (e) {
      halted = true;
      report(e instanceof Error ? e.message : "offline");
    } finally {
      busy = false;
    }
  }
  return {
    change(book: Book) {
      pending = book;
      if (!halted) {
        report("Saving");
        void flush();
      }
    },
    dirty: () => !!pending || busy || halted,
    version: () => revision,
  };
}
