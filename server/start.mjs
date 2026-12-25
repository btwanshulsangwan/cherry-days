import { createServer } from "node:http";
import { isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { database } from "./database.mjs";
import { handler } from "./http.mjs";
import { provider } from "./identity.mjs";
const {
  APP_ORIGIN: origin,
  OIDC_ISSUER: issuer,
  OIDC_CLIENT_ID: id,
  OIDC_CLIENT_SECRET: secret,
  BOOK_DB: file,
} = process.env;
const root = fileURLToPath(new URL("../", import.meta.url));
if (!file || !isAbsolute(file) || resolve(file).startsWith(root))
  throw Error("BOOK_DB must be an absolute path outside the checkout");
if (!origin || !issuer || !id || !secret)
  throw Error("Read docs/ACCOUNTS.md and supply all server-only settings");
process.umask(0o077);
const auth = await provider({ origin, issuer, id, secret });
const db = database(file);
const server = createServer(handler({ origin, auth, db, dist: root + "dist" }));
server.requestTimeout = 30000;
server.listen(4781, "127.0.0.1", () =>
  console.log(
    "Account service ready on loopback. Use your configured HTTPS origin.",
  ),
);
