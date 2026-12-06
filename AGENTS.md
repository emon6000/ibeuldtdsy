# IELTS Journey — agent instructions
Build a working local-first IELTS study manager for two independent users. Deadline: next day. Existing Next.js project, Windows PowerShell, PostgreSQL 18 database ielts_journey, DATABASE_URL already in .env. Preserve existing files and never print secrets. Read docs/REQUIREMENTS.md, ARCHITECTURE.md, DATABASE.md, UI_DESIGN.md and TASKS.md before implementing. Follow P0 then P1 then P2; finish working vertical slices rather than placeholder screens. Use actual DB queries, validation, authentication and owner-scoped access for all records. No paid services, AI, vector DB or separate backend in MVP. Inspect installed versions and use compatible APIs. Do not reset/drop existing data. Keep .env and backups out of Git. Run lint, typecheck, tests and production build; record actual outcomes in docs/PROGRESS.md. Do not claim completion for untested functionality. Keep changes concise and reuse components. No fake data in actual user accounts.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
