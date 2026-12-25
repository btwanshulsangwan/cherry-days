import { DatabaseSync } from "node:sqlite";

// Values are bound separately. No client-provided profile selector or file path.
export function database(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout = 3000;
 CREATE TABLE IF NOT EXISTS books(
 issuer TEXT NOT NULL, subject TEXT NOT NULL,
 revision INTEGER NOT NULL, payload TEXT NOT NULL,
 PRIMARY KEY(issuer, subject)
 ) STRICT;`);
  const get = db.prepare(
    "SELECT revision,payload FROM books WHERE issuer=? AND subject=?",
  );
  const insert = db.prepare(
    "INSERT OR IGNORE INTO books (issuer,subject,revision,payload) VALUES(?,?,1,?)",
  );
  const update = db.prepare(
    "UPDATE books SET revision=revision+1, payload=? WHERE issuer=? AND subject=? AND revision=?",
  );
  return {
    read({ issuer, subject }) {
      const row = get.get(issuer, subject);
      return row
        ? { revision: row.revision, book: JSON.parse(row.payload) }
        : { revision: 0, book: null };
    },
    write({ issuer, subject }, revision, book) {
      const json = JSON.stringify(book);
      const result =
        revision === 0
          ? insert.run(issuer, subject, json)
          : update.run(json, issuer, subject, revision);
      return result.changes === 1;
    },
    close: () => db.close(),
  };
}
