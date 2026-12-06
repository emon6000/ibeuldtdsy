# IELTS Journey implementation progress

## Environment and data

Verified the configured ielts_journey connection on PostgreSQL 18.3, Node 24.13.1, Next.js 16.5.0, React 19.3.1 and TypeScript 5.9.3. Applied two additive Prisma 6.19 migrations. The second migration populated the ten specified shared resource links. The live application tables contained zero accounts and zero study entries after testing. No reset or change to the existing credentials was needed.

## Delivery checkpoints

- **P0** implemented private accounts, goals, dashboard, practice and vocabulary CRUD, discovery filters, analytics, JSON and CSV export. Before P1, the build, TypeScript, two unit tests and a two-account production smoke run passed. Initial lint reported six unused imports that were resolved during P1.
- **P1** added due reviews, review history, linked mistakes, daily journals, day/week planning, private bookmarks, the resource directory and transactional full mocks. The P1 checkpoint passed lint, typecheck, build, scheduling tests and production integration checks.
- **P2** added text-based writing and speaking archives with four estimated criteria, version comparison, partner prompt cards, a role-switching timer and weekly activity reports. Optional private audio upload is deferred.

## Final verification

| Command or check | Observed result |
| --- | --- |
| `npm.cmd run migrate` and `prisma migrate status` | Both migrations applied. Live schema up to date. |
| `npm.cmd run generate` / Prisma generate | Typed Windows client generated successfully. A running Node process held the original engine DLL open, so the application uses its own generated client directory inside node_modules. |
| `npm.cmd run lint` | Exit 0, no warnings or errors on the final application. |
| `npm.cmd run typecheck` | Exit 0. |
| `npm.cmd test` | Three test groups passed. Covered half-band rounding, incomplete composites, comparable scores, raw marks, safe URLs, dates, word completion and review intervals. Node emitted an informational module-type warning while loading TypeScript. |
| `npm.cmd run build` | Optimized production compilation, TypeScript and route generation passed. |
| `npm.cmd run smoke` | Passed against a production server in an isolated schema. Covered account cap, password login and throttling, independent goals, owner-scoped CRUD and exports, CSRF checks, duplicate word senses, discovery, review changes, atomic mock edits, linked mistakes, journal uniqueness, planner retries, archives and seeded resources. |
| Edge browser checks | At 375px, exercised sign-in, vocabulary search, practice save, navigation, timer controls and role switching. Checked horizontal overflow across dashboard, collections, tools and settings. At desktop width, opened a weekly report and signed out. |
| Local production startup | Started on 127.0.0.1:3001 because another process was listening on 3000. The app returned HTTP 200 against the configured live database. |
| Secret and artifact exclusions | Git ignores .env, exports, backups and recordings. .env.example contains placeholders. |

## Remaining checks

Verify iPhone Safari and private remote access on the authorized devices. Tailscale was unavailable in the shell. The README includes private Serve setup, account provisioning and backup/restore instructions. Backup restoration has not been exercised. Use the actual app port when setting the Serve target.

## Trusted origins and concurrent device sessions

Configured both local HTTP addresses on port 3001 and the private Tailscale HTTPS address in the active environment. POST requests require an exact allowed Origin. Forwarded headers do not grant trust. Confirmed the existing per-login session rows and token-specific logout support multiple devices without a schema change.

Lint, typecheck, all 15 unit tests, the production build and the full production smoke suite passed. In an isolated schema, logins with all three Origin values succeeded. The tests checked host-only cookie attributes, transport-specific Secure flags, 14-day expiry, cross-session record updates, account isolation and independent logout. Physical iPhone Safari through Tailscale remains a device check. Restart the running production process on port 3001 to load the rebuilt server and environment.

Reproduced the Tailscale origin rejection on the old process listening on port 3001. Rebuilt and restarted the production app on loopback. All three allowed origins now reach the authentication check (401 without a session), including a request through the actual Tailscale HTTPS URL. An unlisted origin returned 403. Lint, typecheck, 15 unit tests and the full production smoke suite passed again. Multi-device login and logout were exercised using isolated test accounts. Physical iPhone Safari remains unverified.

## GitHub publication check · 7 December 2026

Verified installation from a fresh copy of the publishable source without existing node_modules, generated Prisma client or build output. npm ci generated the client successfully. Lint, typecheck, all 15 unit tests, production build and the production smoke suite passed on Windows. The smoke suite applied both migrations in its isolated PostgreSQL schema and exercised the production server.

Reviewed candidate files and existing Git history for configured database credentials and common token/private-key signatures. Removed the deployment hostname from public examples and test fixtures. The local PDF with an identifiable account screenshot, live environment, backups, exports and recordings are excluded from Git. The README now documents database provisioning, installation, account creation, private mobile access, updates, tests and recovery. Publication remains a maintainer action.
