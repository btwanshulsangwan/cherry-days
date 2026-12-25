import { isBook } from "./book.mjs";
import { sessions } from "./identity.mjs";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};
const cookie = (name, token, life) =>
  "__Host-" +
  name +
  "=" +
  token +
  "; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=" +
  life;
const limit = 16 * 1024 * 1024;
async function payload(req) {
  if (Number(req.headers["content-length"]) > limit) return undefined;
  const pieces = [];
  let n = 0;
  for await (const chunk of req) {
    n += chunk.length;
    if (n > limit) return undefined;
    pieces.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(pieces).toString("utf8"));
  } catch {
    return null;
  }
}
export function handler({ origin, auth, db, dist, store = sessions() }) {
  return async function (req, res) {
    const reply = (code, body = {}, type = "application/json") => {
      res.writeHead(code, {
        "Content-Type": type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        "Referrer-Policy": "no-referrer",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Frame-Options": "DENY",
      });
      res.end(
        typeof body === "string" || Buffer.isBuffer(body)
          ? body
          : JSON.stringify(body),
      );
    };
    try {
      if (!req.url.startsWith("/") || req.url.startsWith("//"))
        return reply(400);
      const url = new URL(req.url, origin);
      if (url.origin !== origin || req.headers.host !== url.host)
        return reply(400);
      const path = url.pathname,
        verb = req.method;
      const token = (name) =>
        req.headers.cookie
          ?.split(/;\s*/)
          .find((v) => v.startsWith("__Host-" + name + "="))
          ?.split("=")[1];
      const sid = token("book"),
        session = store.read(sid);
      const redirect = (to, cookies) => {
        res.setHeader("Set-Cookie", cookies);
        res.setHeader("Location", to);
        return reply(303);
      };
      if (verb === "GET" && path === "/login") {
        const flow = await auth.begin();
        return redirect(flow.url, cookie("flow", store.remember(flow), 300));
      }
      if (path === "/callback" && verb === "GET") {
        const flow = store.consume(
          token("flow"),
          url.searchParams.get("state"),
        );
        if (!flow)
          return reply(
            400,
            'Sign-in expired. <a href="/login">Try again</a>',
            "text/html",
          );
        const user = await auth.finish(url, flow);
        store.remove(sid);
        return redirect("/", [
          cookie("book", store.create(user), 28800),
          cookie("flow", "", 0),
        ]);
      }
      if (path === "/session" && verb === "GET")
        return session ? reply(200, { csrf: session.csrf }) : reply(401);
      if (path === "/book" || path === "/logout") {
        if (!session) return reply(401);
        if (req.headers["x-book-request"] !== session.csrf) return reply(403);
        if (url.search) return reply(400);
        if (verb === "GET" && path === "/book")
          return reply(200, db.read(session.user));
        if (verb !== "POST") return reply(405);
        if (req.headers.origin !== origin) return reply(403);
        if (path === "/logout") {
          store.remove(sid);
          res.setHeader("Set-Cookie", cookie("book", "", 0));
          return reply(200);
        }
        if (req.headers["content-type"] !== "application/json")
          return reply(415);
        const body = await payload(req);
        if (store.read(sid) !== session) return reply(401);
        if (body === undefined) return reply(413);
        if (
          !body ||
          Object.keys(body).length !== 2 ||
          !Object.hasOwn(body, "book") ||
          !Object.hasOwn(body, "revision") ||
          !Number.isSafeInteger(body.revision) ||
          body.revision < 0 ||
          !isBook(body.book)
        )
          return reply(400);
        if (!db.write(session.user, body.revision, body.book))
          return reply(409);
        return reply(200, { revision: body.revision + 1 });
      }
      if (verb !== "GET" || !dist) return reply(404);
      if (path === "/") {
        const html = await readFile(join(dist, "index.html"), "utf8");
        if (!html.includes('data-storage="local"')) return reply(500);
        return reply(
          200,
          html.replace('data-storage="local"', 'data-storage="account"'),
          types[".html"],
        );
      }
      if (
        !/^\/(?:assets\/[\w.-]+\.(?:css|js|woff2|svg)|cherries\.svg|NOTICES\.txt)$/.test(
          path,
        )
      )
        return reply(404);
      return reply(200, await readFile(join(dist, path)), types[extname(path)]);
    } catch {
      if (!res.headersSent)
        reply(
          400,
          "Request failed. Return to the planner to retry.",
          "text/plain",
        );
      else res.end();
    }
  };
}
