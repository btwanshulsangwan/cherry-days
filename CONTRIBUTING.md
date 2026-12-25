# Working on Cherry Days

This is an early-stage open-source project under the MIT License. Contributions are welcome under the project license; only contribute work you have the right to share. Do not publish sensitive security reports in public issues; a private security contact is not established yet.

## Development

1. Use the Node.js version in the README, a fresh checkout and `npm ci`. Keep development on loopback and use a disposable browser profile.
2. Create fictional data only during the test. Never attach personal screenshots, real entries, photos, provider credentials, cookies, database files, exports or logs of sign-in redirects.
3. Keep page definitions and date keys in `src/model.ts`. Preserve existing keys across changes or provide a tested migration. Update the server validator and coverage when adding entry shapes.
4. Keep the five main sections accessible by keyboard and touch. Check the date picker, narrow layouts, hover and focus actions, long text, deletion and an empty book. Avoid automatic navigation on entry.
5. Run `npm run format`, `npm run check`, `npm test`, `npm run build` and `npm audit`. Inspect the lockfile and any warnings. Document the exact checks run and skipped.
6. Review each new dependency and its license. Refresh the notices only after review using `node scripts/notices.mjs --write`. Include the notice changes with the dependency changes.

## Privacy review

Keep client identity out of data selectors. Use the server's validated session for every read and write. Preserve origin checks, token handling, document limits, version checks and two-user tests. Tests must never introduce a production sign-in shortcut. Do not send data to analytics, third-party CDNs or logging services.

For a suspected exposure, stop using the affected build. Report privately to the responsible maintainer through an agreed secure channel. Include impact, affected version and a minimal fictional reproduction. Never publish sensitive details in a public issue. Do not test against anyone else's installation.

## Change summary

Describe the user-visible change, the storage and privacy impact, tests and outstanding risks. Use only empty-state or fictional examples in a review. Make no claims about user numbers, production readiness or security review without evidence.
