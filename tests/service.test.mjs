// Exercise the actual HTTP router, cookies and SQLite without real credentials.
// The test-only identity boundary issues one fresh, in-memory subject per flow.
// Cryptographic verification through openid-client is exercised in oidc.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer, request } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { database } from "../server/database.mjs";
import { handler } from "../server/http.mjs";
const origin = "https://planner.test";
const issuer = "https://issuer.test";
test("The account service switches the shell, denies source files and rotates a one-use login", async (t) => {
  const dist = mkdtempSync(join(tmpdir(), "planner-"));
  writeFileSync(join(dist, "index.html"), '<html data-storage="local"></html>');
  const db = database(":memory:");
  const auth = {
    begin() {
      const state = randomUUID();
      return { state, url: issuer + "/?state=" + state };
    },
    finish() {
      return { issuer, subject: randomUUID() };
    },
  };
  const server = createServer(handler({ origin, dist, auth, db }));
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  t.after(() => {
    server.close();
    db.close();
    rmSync(dist, { recursive: true, force: true });
  });
  function get(path, cookie = "") {
    return new Promise((ok, fail) => {
      const req = request(
        {
          hostname: "127.0.0.1",
          port: server.address().port,
          path,
          headers: { host: "planner.test", cookie },
        },
        (res) => {
          let body = "";
          res.setEncoding("utf8");
          res.on("data", (x) => (body += x));
          res.on("end", () =>
            ok({
              status: res.statusCode,
              body,
              cookies: res.headers["set-cookie"],
              to: res.headers.location,
            }),
          );
        },
      );
      req.on("error", fail);
      req.end();
    });
  }
  assert.match((await get("/")).body, /data-storage="account"/);
  assert.equal((await get("/server/start.mjs")).status, 404);
  assert.equal((await get("/index.html")).status, 404);
  assert.equal((await get("/.env")).status, 404);
  async function login(prior = "") {
    const r = await get("/login", prior);
    assert.equal(r.status, 303);
    const flow = r.cookies[0].split(";")[0];
    assert.match(flow, /^__Host-flow=/);
    const callback = "/callback" + new URL(r.to).search;
    assert.equal((await get(callback)).status, 400);
    const exchange = await get(
      callback,
      [flow, prior].filter(Boolean).join("; "),
    );
    assert.equal(exchange.status, 303);
    assert.equal(exchange.to, "/");
    assert.equal((await get(callback, flow)).status, 400);
    const cookie = exchange.cookies[0];
    for (const bit of [
      "__Host-book=",
      "HttpOnly",
      "Secure",
      "SameSite=Lax",
      "Path=/",
    ])
      assert.ok(cookie.includes(bit));
    return cookie.split(";")[0];
  }
  const a = await login();
  assert.equal((await get("/session", a)).status, 200);
  const b = await login(a);
  assert.notEqual(a, b);
  assert.equal((await get("/session", a)).status, 401);
  assert.equal((await get("/session", b)).status, 200);
  writeFileSync(join(dist, "index.html"), "<html></html>");
  assert.equal((await get("/")).status, 500);
});
