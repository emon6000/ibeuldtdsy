# IELTS Journey — Software Testing & Quality Assurance Lab

## 1. Test strategy
Use a separate test database, two synthetic accounts A/B, and a Git branch. Preserve the live database and backups. Record build/commit, OS/browser, tester, date, environment and test data. Codex reported successful automation; independently reproduce it. Do not treat a report as new execution evidence. Start with smoke, then functional and integration, then automation, security/accessibility, performance, usability and acceptance. Course alignment: performance metrics, workload modelling, six performance types, tools and reporting; other topics below are general STQA practice, not a verified complete syllabus.

## 2. Functional test cases (black box)
For each case record actual result, pass/fail/blocked, evidence, defect ID. All are planned, not executed. If a specified behavior is missing, classify as requirement gap rather than inventing UI.

| ID | Action / input | Expected result | Technique |
|---|---|---|---|
| F01 | Create A and B, sign in/out | Accounts independent; logout blocks protected pages | State transition |
| F02 | Wrong password, blank fields, duplicate email | Safe validation; no login | Equivalence partition |
| F03 | Attempt third registration in test instance | Enforced two-slot policy as reported | Boundary |
| F04 | A logs Listening band 7, 30 min, today | Persists; dashboard and analytics reflect entry | Integration |
| F05 | Add four module records same day; add historical date | All records retained; date grouping correct | Functional |
| F06 | Bands 0, 0.5, 9; then -0.5, 9.5, 7.2 | Valid accepted; invalid rejected | Boundary |
| F07 | Raw 30/40, 0/40, 40/40; then 41/40, 0/0 | Valid accuracy, invalid rejected | Boundary |
| F08 | Partial/untimed/repeated practice | Not included in comparable full-test trend | Decision table |
| F09 | Full fresh timed bands 6, 7, 8, 7.5 | Last-three mean 7.5, baseline 6, best 8 | Oracle |
| F10 | Filter by module/date; edit/delete session | Correct list and recalculated aggregates | CRUD |
| F11 | Add word substantial with meaning, example, synonyms/antonyms | All fields persist and search works | CRUD |
| F12 | Search synonym/antonym/topic; filter status/date | Correct matching, no unrelated user's words | Search |
| F13 | Add same word with different casing | Duplicate warning; distinct sense allowed per spec | Equivalence |
| F14 | Quick capture incomplete word; complete later | Incomplete then complete status; count consistent | State |
| F15 | Due flashcard reveal; Again/Hard/Good | Correct scheduling and review history | State transition |
| F16 | Advance test clock or fixture through 1/3/7/14/30-day reviews | Due dates and mastery follow implementation/spec | State transition |
| F17 | Add mistake, link practice, mark corrected, filter | Correct persistence and recurrence/status | CRUD |
| F18 | Create/edit journal; add same-day practice | Daily activity linked without double entry | Integration |
| F19 | Add planner task, change date, complete/reopen | Correct status and date | State transition |
| F20 | Open shared resource link; add personal bookmark | Correct external destination; private bookmark | Integration |
| F21 | Full mock 7, 7, 6.5, 6.5 | Overall 7.0 (mean 6.75); four linked records | Calculation |
| F22 | Edit mock, then delete | Exactly four linked scores after edit; no orphan or duplicate after deletion | Integration |
| F23 | Only three module scores | No fabricated overall band | Decision |
| F24 | Save original essay and revision | Both preserved; evaluator estimates labeled | CRUD |
| F25 | Save speaking transcript and feedback; use partner timer | History preserved; timer switches roles correctly | Functional |
| F26 | Generate weekly report across date boundary | Correct interval and aggregates | Boundary |
| F27 | Export A's JSON and CSV | Valid files, only A's personal data; correct Unicode | Data integrity |
| F28 | Reload, sign out/in, restart server | Records remain saved | Persistence |
| F29 | Empty new account | No fake scores; meaningful empty states | UX |
| F30 | Change goals/start date | Journey day and targets update consistently | Boundary |
| F31 | Double submit / concurrent edit | No unintended duplicates; consistent response | Concurrency |
| F32 | DB unavailable in test instance, then recover | Safe error, no secret leakage, recovery | Reliability |
| F33 | Restore backup to isolated DB | Expected records and relationships recovered | Recovery |
| F34 | Date around midnight Asia/Dhaka | Correct local day and weekly grouping | Boundary |

## 3. White-box and automated testing
Inspect existing tests first; run actual scripts from `npm run`. Unit: band rounding (6.25->6.5, 6.75->7), comparable-score filtering, validation, review dates, timezone and statistics. Integration: real test PostgreSQL, transactions for mock create/edit/delete, ownership checks, migrations and export. E2E: Playwright (or existing framework) covering sign-up/login, practice -> analytics, word -> discovery -> revision, mock editing, export and mobile. Add missing tests rather than replacing working suite. Use fixtures and deterministic clock; assert results, not only clicks. Measure statement/branch coverage if supported; inspect uncovered critical branches. Regression rerun after each fix. Smoke checks major routes; sanity checks targeted changes. Use CI with isolated DB only when local tests are stable.

## 4. Security, accessibility and compatibility
Use only your own test instance. Verify unauthenticated routes/actions return safe denial; B cannot read/edit/delete A's records even by changing IDs or requesting exports directly; password hashes and session cookies protected; invalid CSRF/origin requests rejected as applicable; login throttling; safe rendering of literal HTML input; SQL-like text treated as data; no secrets in errors, Git, client bundle or exports. Confirm no public database or Funnel. Check keyboard-only navigation, visible focus, labels, error announcements, contrast (WCAG 2.2 AA target), zoom 200%, screen reader and 375px layout. Use axe or Lighthouse as supporting checks, not substitutes for manual testing. Test Chrome/Edge on Windows, Safari on physical iPhone, portrait/landscape, slow connection, refresh and Tailscale HTTPS with authorized and unauthorized devices. Host sleep/disconnect should fail safely and recover when available.

## 5. Performance testing — CSE-4105 practical
Define goals before execution. Suggested provisional targets on this laptop: p95 < 1 s for common authenticated reads, p95 < 2 s for writes, HTTP error rate < 1% under normal two-user load; no data loss or unbounded memory increase. Measure actual results, revise thresholds based on baseline. Capture response time p50/p90/p95/p99, throughput (requests/s), error rate, active users, CPU, RAM and PostgreSQL connections. Use k6 or JMeter; for JMeter use Thread Group, HTTP Request samplers, cookie manager, timers, CSV synthetic credentials, assertions and summary reports. Correlate dynamic tokens and sessions as necessary. Load realistic journeys (dashboard, search, practice save) with 2–5 s think time; avoid unrealistic repeated login. Use isolated database, monitor host, stop if severe errors or resource saturation. Never load-test shared external IELTS websites.

| Type | Proposed workload | Goal |
|---|---|---|
| Baseline/load | 1 then 2 virtual users, 5 min each | Normal usage baseline |
| Stress | Ramp 2, 5, 10, 20 users, 2 min per stage | Find bottleneck safely |
| Spike | 2 to 10 users briefly, then 2 | Recovery after burst |
| Soak/endurance | 2 users, 30–60 min | Memory/connection leaks |
| Scalability | Compare throughput/p95 at 1, 2, 5, 10 users | Capacity trend, not proof of horizontal scaling |
| Volume | Synthetic 1,800 words/user, 500 sessions/user and review history | Search/analytics under accumulated data |

Report workload, hardware, dataset, tool config, time series, thresholds, bottleneck hypothesis, fix and retest. Keep cold-start and warmed-up measurements separate. Example JMeter workflow: create Thread Group -> HTTP Cookie Manager -> samplers -> timers -> assertions -> run small baseline -> run CLI for load (avoid heavy GUI listeners) -> summarize. For authenticating server actions, inspect the actual supported request flow; do not invent endpoints.

## 6. Usability testing and SUS
Give both students the same tasks without hints: create account, log a score, locate trend, save and find a word, perform a review, find a resource, export data. Record task completion, time, errors, help required, and comments. Target 90% task completion and no critical blocking task (provisional). After tasks, independently rate each standard SUS statement from 1 (strongly disagree) to 5 (strongly agree). Do not coach ratings.

1. I think that I would like to use this system frequently.
2. I found the system unnecessarily complex.
3. I thought the system was easy to use.
4. I think that I would need the support of a technical person to be able to use this system.
5. I found the various functions in this system were well integrated.
6. I thought there was too much inconsistency in this system.
7. I would imagine that most people would learn to use this system very quickly.
8. I found the system very cumbersome to use.
9. I felt very confident using the system.
10. I needed to learn a lot of things before I could get going with this system.

Score odd items = response minus 1; even items = 5 minus response. Sum contributions and multiply by 2.5. Example [4,2,5,1,4,2,4,2,5,1] -> 85.0 (0–100 scale, not a percentage). A commonly used reference is 68; interpret cautiously. Average both scores and show individual scores. Two participants are sufficient for formative feedback, not representative population conclusions. Repeat after meaningful UI changes with the same task protocol; acknowledge learning effects.

## 7. Defect reporting and acceptance
Defect template: ID, title, build, environment, preconditions, steps, expected, actual, screenshots/logs (redacted), severity, priority, status, retest. Severity: critical data leak/loss or inability to use core app; major core function incorrect; minor nonblocking defect; cosmetic. Priority: urgency to fix, not severity. Trace requirements to case IDs; report passed/failed/blocked/not run; pass rate = passed / (passed + failed) x 100; report execution coverage separately. Release gate: all critical/P0 tests pass, no open critical/high security or data integrity defects, production build succeeds, actual phone and Tailscale pass, restoration tested, known noncritical limitations documented. Final user acceptance: both users can independently log a real session, add/review a word and retrieve their own records on phone. Do not fabricate results.

## 8. Efficient execution sequence
1. Manual smoke and F01–F34; record evidence and defects.
2. Reproduce existing scripts; add automation only for missing high-risk behavior.
3. Run security, accessibility, compatibility and backup tests.
4. Run six performance scenarios on isolated database.
5. Conduct user tasks and SUS, fix highest-priority issues, regression and acceptance.

Use Copilot for isolated missing tests; reserve Codex for complex integration failures. No broad rewrite. This plan does not claim any tests have been executed.
