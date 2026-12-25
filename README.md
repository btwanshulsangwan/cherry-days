# Cherry Days Community

A cherry-red ring binder for plans, habits, diary pages and a vision board. This early-stage implementation starts blank. It includes a React and TypeScript app and an optional, experimental Node.js account service. The account service has **not** been independently reviewed or tested with a live identity provider.

**Choose storage before writing anything sensitive.** The default app saves one readable book in the current browser profile. Anyone with that profile can open it. The optional server separates books by verified identity, but its operators can still read them. Neither mode provides end-to-end encryption.

## Run locally

Use Node.js 24.14 or a later 24.x release and npm. From the project folder run

```sh
npm ci
npm run dev
```

Open the loopback URL printed by Vite. No login, keys or paid service are needed. Keep the origin, including port, consistent. Running the build preview on a different port opens a different local book.

```sh
npm run check
npm test
npm run build
npm run preview
```

The build checks TypeScript and license notices before bundling. Node's test runner uses temporary state, an in-memory IndexedDB implementation, loopback HTTP and in-memory SQLite. Provider responses and signing keys exist only during tests. There are no sample accounts.

## Explore the binder

| Section      | How to use it                                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Planner      | Pick Daily, Weekly, Monthly or Yearly, then a page. On narrow screens tap the page title. The 42 pages include to-dos, schedules, maps, goals, budget, bills, cart clean-up, a bucket list, reviews and notes. Add rows using **+** or Enter. Hover or focus to edit and delete.    |
| Calendar     | Choose a month. A colored dot represents a logged tracker on that day, including trackers later hidden. Open the date for full labels, plans and links.                                                                                                                             |
| Trackers     | Choose from 21 trackers in **Edit trackers**. Reorder, hide, swipe or advance manually. **Tick only** marks a day. **Details** records individual meals, exercises, time, mood, expenses and more. Tapping a detailed day opens it for editing. The year view sits below the month. |
| Journal      | Start typing, add multiple pages per day, change the date, switch paper, star or delete. **Pages** opens search, Memory lane and 13 prompts including gratitude and letters. Tap the postcard to add a memory.                                                                      |
| Vision board | Pin words or a photo. Hold and drag to move or swap pins. Hover, focus or tap for small edit and delete controls. A second tap opens the pin. The illustration is decoration, never a saved pin.                                                                                    |

The date follows the device clock. Calendar navigation includes December 2026, 2027 and 2028, with a range from 1900 through 2199. Weeks start Monday. Amounts display in Indian rupees. The flame opens streaks and period summaries. Move between sections at your own pace.

## Saving and privacy

- **Local** uses IndexedDB scoped to the current origin and browser profile. There is no cross-device sync, app password or user separation in this mode. Clearing site data, eviction, private browsing or losing the device may erase entries. Use a separate browser profile on shared devices. Never host untrusted scripts on the same origin.
- **Account** requires the optional server, a trusted OpenID Connect provider and HTTPS. It does not import local content. Read [Account service and review checklist](docs/ACCOUNTS.md) before testing. Serving the static build by itself always runs the local version.
- Text pages and selections save as you go. Submit new rows and pins explicitly. Wait for the saved indicator before leaving. Closing a dialog can discard unfinished fields. A stale revision or failed save stops further writes until reload. The unsaved copy may be lost on close, logout or session expiry.
- The storage indicator opens privacy details and a **readable JSON export** including photos. Keep exports private. There is no restore or merge tool yet. Deletion updates the active book only. It does not erase existing exports or guarantee removal from disks or backups.
- Selected JPG, PNG or WebP files up to 12 MB are resized and re-encoded to JPEG. Large books can be slow or hit storage limits. Account mode sends the entire document, images included, on save. Its request limit is 16 MiB.
- No analytics, ads, remote images or remote fonts are required by the planner. Use only synthetic content during evaluation.

## Structure and review

- [Model and page definitions](src/model.ts) and [storage adapters](src/storage.ts)
- [App shell](src/main.tsx), [planner, calendar and trackers](src/Planner.tsx), [journal and board](src/Notebook.tsx) and [entry editor](src/Editor.tsx)
- [Optional server](server/start.mjs), [test suite](tests/) and [contribution guide](CONTRIBUTING.md)

This is an independent reconstruction from the design brief, with fresh vector art. There is no migration from another installation and no claim of exact visual or functional parity with one.

## Project status and maintainer

Cherry Days is conceived and maintained by Anshul (@btwanshulsangwan), with AI-assisted development and review. This is the first public, early-stage community edition; it is not an established production service. The separate personal installation is not part of this repository. Secure account hosting remains experimental and is not ready for real journals.

## License

Original project code and artwork are licensed under the [MIT License](LICENSE). The package remains marked private to prevent accidental npm publication. Third-party components retain their own terms. [Asset notes](docs/ASSETS.md) describe artwork, fonts and icons; [Notices](public/NOTICES.txt) contains upstream license texts.
