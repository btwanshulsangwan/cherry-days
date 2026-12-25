import test from "node:test";
import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { database } from "../server/database.mjs";
import { sessions, httpsSetting } from "../server/identity.mjs";
import { handler } from "../server/http.mjs";
import { empty } from "../src/model.ts";

const origin = "https://planner.test";
const identity = () => ({
  issuer: "https://issuer.test",
  subject: randomUUID(),
});
async function setup(t) {
  const store = sessions(),
    db = database(":memory:");
  const server = createServer(handler({ origin, store, db }));
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  t.after(() => {
    server.close();
    db.close();
  });
  function session() {
    const sid = store.create(identity());
    return {
      cookie: "__Host-book=" + sid,
      "x-book-request": store.read(sid).csrf,
    };
  }
  function call(headers = {}, body, path = "/book") {
    return new Promise((resolve, reject) => {
      const r = request(
        {
          hostname: "127.0.0.1",
          port: server.address().port,
          path,
          method: body ? "POST" : "GET",
          headers: {
            host: "planner.test",
            origin,
            "content-type": "application/json",
            ...headers,
          },
        },
        (res) => {
          let raw = "";
          res.setEncoding("utf8");
          res.on("data", (x) => (raw += x));
          res.on("end", () =>
            resolve({
              status: res.statusCode,
              headers: res.headers,
              data: JSON.parse(raw),
            }),
          );
        },
      );
      r.on("error", reject);
      if (body) r.write(JSON.stringify(body));
      r.end();
    });
  }
  return { call, a: session(), b: session() };
}
function draft() {
  return {
    revision: 0,
    book: {
      ...empty(),
      pages: [
        { id: randomUUID(), date: "2027-02-01", title: "", body: randomUUID() },
      ],
      pins: [
        {
          text: randomUUID(),
          color: 0,
          image:
            "data:image/jpeg;base64," +
            Buffer.concat([
              Buffer.from([255, 216, 255]),
              Buffer.from(randomUUID()),
            ]).toString("base64"),
        },
      ],
    },
  };
}

test("Two simultaneous sessions see only their own journal, pin, and revision", async (t) => {
  const { call, a, b } = await setup(t);
  const x = draft(),
    y = draft();
  assert.equal((await call(a, x)).status, 200);
  assert.deepEqual((await call(b)).data, { book: null, revision: 0 });
  assert.equal((await call(b, y)).status, 200);
  assert.deepEqual((await call(a)).data.book, x.book);
  assert.deepEqual((await call(b)).data.book, y.book);
  assert.equal((await call(a, x)).status, 409);
  assert.equal((await call(a, { revision: 1, book: empty() })).status, 200);
  assert.deepEqual((await call(a)).data, { revision: 2, book: empty() });
  assert.deepEqual((await call(b)).data, { revision: 1, book: y.book });
});
test("No anonymous reads, client-selected owners, cross-session requests or untrusted origins", async (t) => {
  const { call, a, b } = await setup(t);
  const x = draft();
  assert.equal((await call()).status, 401);
  assert.equal((await call({}, x)).status, 401);
  assert.equal((await call({ cookie: a.cookie })).status, 403);
  assert.equal((await call({ ...b, cookie: a.cookie }, x)).status, 403);
  assert.equal(
    (await call({ ...a, origin: "https://other.test" }, x)).status,
    403,
  );
  assert.equal((await call({ ...a, host: "other.test" })).status, 400);
  assert.equal((await call(a, null, "/book?owner=other")).status, 400);
  assert.equal((await call(a, { ...x, owner: randomUUID() })).status, 400);
  assert.equal(
    (await call(a, { revision: 0, book: { ...x.book, subject: "other" } }))
      .status,
    400,
  );
  assert.equal(
    (await call({ ...a, "content-type": "text/plain" }, x)).status,
    415,
  );
  assert.equal((await call(a)).data.revision, 0);
  assert.equal((await call(b)).data.revision, 0);
});
test("Session endpoint reveals no identity, logout invalidates that cookie only", async (t) => {
  const { call, a, b } = await setup(t);
  const r = await call({ cookie: a.cookie }, null, "/session");
  assert.deepEqual(r.data, { csrf: a["x-book-request"] });
  assert.match(r.headers["cache-control"], /no-store/);
  assert.equal((await call(a, {}, "/logout")).status, 200);
  assert.equal((await call(a)).status, 401);
  assert.equal((await call(a, draft())).status, 401);
  assert.equal((await call(b)).status, 200);
});
test("Same subject under a different issuer gets a separate SQLite row", (t) => {
  const db = database(":memory:");
  t.after(() => db.close());
  const u = identity(),
    v = { ...u, issuer: "https://other.test" };
  assert.equal(db.write(u, 0, draft().book), true);
  assert.equal(db.read(v).book, null);
  assert.equal(db.write(v, 1, empty()), false);
  assert.equal(db.write(v, 0, empty()), true);
  assert.equal(db.read(u).revision, 1);
});
test("Single-use sign-in state, wrong state, flow and session expiration", () => {
  let now = 0;
  const s = sessions(() => now),
    id = s.create(identity()),
    flow = { state: randomUUID() };
  const f = s.remember(flow);
  assert.ok(s.consume(f, flow.state));
  assert.equal(s.consume(f, flow.state), undefined);
  assert.equal(s.consume(s.remember(flow), "other"), undefined);
  const g = s.remember(flow);
  now = 300000;
  assert.equal(s.consume(g, flow.state), undefined);
  now = 28800000;
  assert.equal(s.read(id), undefined);
});
test("No account server with missing configuration or unsafe base URLs", () => {
  for (const u of [
    "http://planner.test",
    "https://planner.test/sub",
    "https://planner.test?x",
  ])
    assert.throws(() => httpsSetting(u, true));
  const r = spawnSync(process.execPath, ["server/start.mjs"], {
    env: {},
    encoding: "utf8",
    timeout: 3000,
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /BOOK_DB/);
});
test("Invalid book fields, unsafe image URLs and broken ordering stay out of storage", async (t) => {
  const { call, a } = await setup(t);
  for (const bad of [
    { pins: [{ text: "", image: "https://example.test/image", color: 0 }] },
    { pages: [null] },
    { order: [] },
    { order: ["unknown"] },
    { entries: { mood_2027: "odd" } },
    { entries: { "sleep_2027-02-29": 7 } },
  ]) {
    assert.equal(
      (await call(a, { revision: 0, book: { ...empty(), ...bad } })).status,
      400,
    );
  }
  assert.equal((await call(a)).data.revision, 0);
});
