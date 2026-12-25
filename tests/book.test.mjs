import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { localStore, writer, accountStore } from "../src/storage.ts";
import {
  fields,
  plans,
  trackers,
  journal,
  empty,
  dates,
  key,
  turn,
  week,
  put,
  toggle,
  dots,
  lines,
  stats,
  finances,
  place,
  slots,
} from "../src/model.ts";

const day = "2026-12-31";
test("Blank books have no entries, pages, photos or selected user", () => {
  const b = empty();
  assert.deepEqual(b, { entries: {}, pages: [], pins: [] });
  assert.notEqual(b.entries, empty().entries);
  assert.deepEqual(dots(b, day), []);
  const all = [...Object.values(plans).flat(), ...trackers, ...journal];
  assert.equal(new Set(all).size, all.length);
  assert.equal(all.length, Object.keys(fields).length);
  assert.equal(
    new Set(trackers.map((k) => fields[k].color)).size,
    trackers.length,
  );
});
test("December, leap years and Monday weeks are handled across years", () => {
  assert.equal(turn(day, "Daily", 1), "2027-01-01");
  assert.equal(turn("2028-01-31", "Monthly", 1), "2028-02-29");
  assert.equal(dates("2027-02-01").length, 28);
  assert.equal(dates("2028-02-01").length, 29);
  assert.equal(week(day)[0], "2026-12-28");
  assert.equal(key("weektasks", day), key("weektasks", "2027-01-02"));
  assert.notEqual(key("monthtasks", day), key("monthtasks", "2027-01-02"));
});
test("Separate ticks and full details preserve descriptions and zeroes, deletions remove dots", () => {
  let b = toggle(empty(), "workout", day);
  assert.deepEqual(lines(b, "workout", day), ["Done"]);
  assert.deepEqual(toggle(b, "workout", day), empty());
  b = put(b, "workout", day, [
    { text: "Walk", amount: 10 },
    { text: "Gym", amount: 15 },
  ]);
  assert.equal(toggle(b, "workout", day), b);
  assert.deepEqual(lines(b, "workout", day), ["Walk · 10 min", "Gym · 15 min"]);
  b = put(b, "meals", day, [{ text: "Pear" }, { text: "Apple" }]);
  assert.deepEqual(lines(b, "meals", day), ["Pear", "Apple"]);
  b = put(b, "steps", day, 0);
  b = put(b, "notes", day, "test");
  b = put(b, "workout", day, null);
  assert.deepEqual(dots({ ...b, order: ["sleep"] }, day), ["steps", "meals"]);
  assert.deepEqual(dots(b, "2027-01-01"), []);
});
test("Deleting mood clears notes too and streaks ignore future entries", () => {
  let b = put(put(empty(), "comment", day, "x"), "mood", day, "Good");
  assert.deepEqual(put(b, "mood", day, null), empty());
  b = toggle(b, "water", "2027-01-01");
  assert.equal(stats(b, day).current, 1);
  assert.equal(stats(b, "2027-01-01").best, 2);
  assert.equal(stats(b, "2027-01-03").current, 0);
});
test("Finance totals include only paid bills plus spending in the chosen month", () => {
  let b = put(empty(), "bills", day, [
    { text: "X", amount: 5, done: true },
    { text: "Y", amount: 3 },
  ]);
  b = put(b, "spend", day, [{ text: "Z", amount: 10 }]);
  assert.equal(finances(b, day).spent, 15);
  assert.equal(finances(b, day).due, 3);
  assert.equal(finances(b, "2027-01-01").spent, 0);
});
test("Pin moves swap occupied slots, retain holes and leave room for new pins", () => {
  let pins = [{ text: "a" }, { text: "b" }];
  pins = place(place(pins, 0, 1), 0, 6);
  assert.deepEqual(slots([...pins, { text: "c" }]), [1, 6, 0]);
});
test("IndexedDB persists on reopening, separate factories stay empty", async () => {
  const factory = new IDBFactory();
  const store = localStore(factory);
  const state = await store.load();
  assert.deepEqual(state, { book: empty(), revision: 0 });
  const book = toggle(state.book, "sleep", day);
  assert.equal(await store.save({ ...state, book }), 1);
  assert.deepEqual(await localStore(factory).load(), { book, revision: 1 });
  assert.deepEqual(await localStore(new IDBFactory()).load(), state);
});
test("Concurrent browser tabs cannot clobber an existing revision", async () => {
  const factory = new IDBFactory();
  const stores = [localStore(factory), localStore(factory)];
  const results = await Promise.allSettled(
    stores.map((s, i) =>
      s.save({ revision: 0, book: toggle(empty(), trackers[i], day) }),
    ),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    results.find((r) => r.status === "rejected").reason.message,
    "conflict",
  );
  assert.equal((await stores[0].load()).revision, 1);
});
test("Save queue coalesces writes, stops on failure and keeps dirty state", async () => {
  const revisions = [],
    messages = [];
  const port = {
    async save({ revision }) {
      revisions.push(revision);
      if (revision === 1) throw Error("conflict");
      return revision + 1;
    },
  };
  const queue = writer(port, 0, (s) => messages.push(s));
  for (let i = 0; i < 3; i++) queue.change(empty());
  await new Promise(setImmediate);
  queue.change(empty());
  assert.deepEqual(revisions, [0, 1]);
  assert.equal(messages.at(-1), "conflict");
  assert.equal(queue.dirty(), true);
});
test("Account adapter fails closed and never falls back to device storage", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 401 }),
  );
  assert.equal(await accountStore(), null);
  globalThis.fetch.mock.mockImplementation(
    async () => new Response(null, { status: 503 }),
  );
  await assert.rejects(accountStore(), /unavailable/);
});
test("The server accepts all planner periods, tracker styles, and journal prompt shapes", async () => {
  const { isBook } = await import("../server/book.mjs");
  let book = empty();
  for (const f of Object.values(fields)) {
    const x = { text: "test" };
    if (["money", "bill", "log", "cart"].includes(f.kind)) x.amount = 2;
    if (f.kind === "bill") x.due = day;
    if (f.color) assert.equal(isBook(toggle(book, f.id, day)), true, f.id);
    const v = {
      note: "sample",
      habits: ["test"],
      number: 0,
      choice: f.options?.[0],
      mood: f.options?.[0],
    }[f.kind] ?? [x];
    book = put(book, f.id, day, v);
    assert.equal(isBook(book), true, f.id);
  }
});
