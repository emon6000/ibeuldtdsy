# IELTS Journey — Software Testing and Quality Assurance Report

**Report date:** 7 December 2026 (Asia/Dhaka)  
**Scope:** Two-user personal IELTS Academic preparation platform  
**Decision:** Suitable for provisional personal use; formal release gate not fully evidenced.

## 1. Executive summary

The practical exercise covered static analysis, unit and white-box testing, functional black-box testing, integration, API and end-to-end automation, basic security, baseline performance, usability, compatibility, configuration regression, recovery and acceptance. Two origin-configuration defects were resolved in the tested setup. The remaining risks are limited evidence for final regression, backup restoration and acceptance, and untested advanced performance and interruption scenarios. Results below are based on the user's reported executions and supplied outputs, not independent execution by the report author.

## 2. Environment and scope

| Item | Environment |
|---|---|
| Host | Windows, ASUS TUF Gaming A15, 16 GB RAM, RTX 2050 4 GB |
| Runtime | Node.js 24.13.1, npm 11.8.0 |
| Application | Next.js, React, TypeScript, Prisma |
| Database | PostgreSQL 18.3, `ielts_journey` |
| Browsers | Windows Chrome; automated Edge mobile viewport; physical iPhone Safari |
| Tools | ESLint, TypeScript, Node test runner, Playwright, JMeter 5.6.3, Lighthouse |
| Network | Local loopback and private Tailscale Serve HTTPS |
| Port | Initially 3001; standardized to 3000 during configuration regression |
| Build identifier | Commit hash and exact final build not supplied |

Testing prioritized the two-user personal deployment. Advanced workloads were explicitly deferred. Earlier results collected on port 3001 are not fresh measurements of the final port-3000 configuration.

## 3. Evidence and status convention

- **Pass:** User explicitly confirmed success or supplied a successful result.
- **Reported complete:** User said “done” but did not provide individual results or logs; do not count as verified passes.
- **Unverified:** Execution or outcome was not established.
- **Deferred:** Intentionally excluded from the current exercise.

The original QA plan contains additional proposed scenarios. This report does not claim that all planned scenarios were executed. No combined pass rate is calculated across overlapping suites and differently sized test units.

## 4. Static and white-box testing

| Check | Outcome |
|---|---|
| ESLint (`npm run lint`) | Pass; initial exit code 0 |
| TypeScript (`npm run typecheck`) | Pass; initial exit code 0 |
| Original unit tests (`npm test`) | Pass; 3 groups, 29 individual assertions |
| Extended domain tests | 10 additional groups added; coverage supplied, standalone pass summary not supplied |

Unit test scope: band rounding, comparable attempts, validation, review scheduling, date/timezone handling, goal boundaries, defaults, formatting, latest results and mock-score calculation. White-box techniques included branch and boundary analysis. A Node module-type warning was observed; no failure was attributed to it.

### Coverage comparison

| Module | Baseline line | Final line | Baseline branch | Final branch | Baseline function | Final function |
|---|---:|---:|---:|---:|---:|---:|
| domain.ts | 78.13% | 100% | 88% | 92.31% | 64.71% | 100% |
| revision.ts | 100% | 100% | 100% | 100% | 100% | 100% |
| Combined | 79.53% | 100% | 90.91% | 93.62% | 66.67% | 100% |

Coverage applies only to the loaded domain and revision modules, not the entire application. The proposed 95% branch target was not reached. Coverage measures execution, not correctness by itself.

## 5. Functional black-box testing

| ID | Scenario | Expected / reported outcome | Status |
|---|---|---|---|
| BB-001 | Create practice record | Valid record saved | Pass |
| BB-002 | Edit record | Changes persisted | Pass |
| BB-003 | Band 9 | Accepted | Pass |
| BB-004 | Band 9.5 | Rejected | Pass |
| BB-005 | Raw score 35/30 | Rejected | Pass |
| BB-006 | Negative duration | Rejected | Pass |
| BB-007 | Refresh | Records persisted | Pass |
| BB-008 | Delete record | Record removed | Pass |

**Result:** 8/8 passed. Techniques: equivalence partitioning, boundary value analysis, CRUD and persistence checks.

## 6. Automated integration, API, smoke and E2E

The initial `npm run smoke` was reported with exit code 0. The inspected script used an isolated PostgreSQL schema, a separate server port, production server startup and cleanup. Its coverage included registration and the two-account limit, authentication, practice CRUD, duplicate vocabulary, record ownership, untrusted-origin rejection, unauthorized export, CSV, revisions, linked mock records, journals, tasks, resources, archives, goals, login rate limiting and Playwright mobile navigation and overflow checks. These are overlapping checks within one suite, not independent suite totals. Final rerun was reported complete without logs.

## 7. Basic security testing

| ID | Scenario | Status |
|---|---|---|
| SEC-001 | Wrong password rejected | Pass |
| SEC-002 | Incognito access to protected dashboard denied | Pass |
| SEC-003 | Logout followed by refresh does not restore protected access | Pass |
| SEC-004 | Unauthenticated export returns HTTP 401 | Pass |
| SEC-005 | Export does not expose sensitive credentials | Pass |

Automated checks additionally exercised ownership isolation, rejection of untrusted origin (HTTP 403), registration cap and rate limiting (HTTP 429). No full penetration test, dependency audit, or fresh post-fix negative-origin log was supplied. Retain strict origin validation and private network access.

## 8. Performance testing

JMeter baseline PT-001: local unauthenticated GET `/`, one thread, 20 samples, JMeter 5.6.3, Java 17.0.18.

| Metric | Observed |
|---|---:|
| Average | 9 ms |
| Median | 9 ms |
| P90 | 11 ms |
| P95 | 12 ms |
| P99 | 17 ms |
| Minimum | 7 ms |
| Maximum | 17 ms |
| Error rate | 0% |
| Throughput | 104.7 requests/s |
| Received | 1409.62 KB/s |
| Sent | 11.96 KB/s |

This is a small local login-page baseline, not a measured authenticated workload, concurrent-user capacity or internet response time. An earlier four-request run was preliminary and is excluded. Advanced load, stress, spike, soak, volume and scalability testing were deferred. CPU/RAM trends and authenticated latency targets were not verified.

## 9. Usability and Lighthouse

A friend completed eight usability tasks successfully (8/8). Task timings, help required and individual comments were not supplied. The SUS questionnaire was reported complete, but responses and scores were not provided; no SUS score is calculated. The small sample does not establish population-wide usability.

| Lighthouse category | Score |
|---|---:|
| Performance | 83 |
| Accessibility | 91 |
| Best practices | 100 |
| SEO | 100 |

Performance was below the proposed 90 target. Specific audit causes were not established. Accessibility score does not establish WCAG conformance.

## 10. Compatibility testing

| ID | Scenario | Status |
|---|---|---|
| CT-001 | Website opens through Tailscale HTTPS | Pass |
| CT-002 | iPhone login without origin error | Pass |
| CT-003 | Same account remains signed in on both devices | Pass |
| CT-004 | Mobile navigation | Pass |
| CT-005 | No unwanted horizontal scrolling | Pass |
| CT-006 | Save practice score on iPhone | Pass |
| CT-007 | Add vocabulary on iPhone | Pass |
| CT-008 | Records appear on laptop after refresh | Pass |
| CT-009 | iPhone logout does not log out laptop | Pass |
| CT-010 | Website works over mobile data | Pass |

**Result:** 10/10 passed. Windows Chrome, physical iPhone Safari and automated mobile viewport were covered. Other browsers, devices and network conditions were not comprehensively assessed.

## 11. Defect register and configuration regression

| ID | Actual issue | Resolution / evidence | Status |
|---|---|---|---|
| BUG-001 | Tailscale HTTPS login returned untrusted request origin | Explicit trusted-origin configuration; CT-002 passed | Resolved in tested configuration |
| BUG-002 | Local development login failed after remote configuration used port 3001 only | Standardized port 3000 and aligned trusted origins and Tailscale proxy; CR-001–005 passed | Resolved in tested configuration |

BUG-001 blocked remote authentication; BUG-002 blocked the affected local development login. Exact code changes and commit IDs were not supplied. Preserve CSRF protections; do not replace allowlisting with wildcard origins.

| ID | Configuration regression case | Status |
|---|---|---|
| CR-001 | Local login on port 3000 | Pass |
| CR-002 | Tailscale HTTPS login | Pass |
| CR-003 | Local login with Tailscale disconnected | Pass |
| CR-004 | Both URLs unavailable when Next.js stops | Pass |
| CR-005 | Records intact after Next.js restarts | Pass |

**Result:** 5/5 passed. One application server and one database serve both access paths. A previously observed background Node production process was identified; this was an operational finding rather than a confirmed software defect.

## 12. Recovery testing

| ID | Scenario | Status / evidence |
|---|---|---|
| RT-001 | Application restart and persistence | Pass; five steps confirmed, reconfirmed by CR-004/005 |
| RT-002 | Database interruption and safe failure | Unverified |
| RT-003 | Recovery after database restart | Unverified |
| RT-004 | Windows restart recovery | Unverified |
| RT-005 | Database backup creation | Reported complete; file details not supplied |
| RT-006 | Restore into `ielts_journey_recovery` | Reported complete; exit code not supplied |
| RT-007 | Compare restored records and relationships | Unverified |

Backup procedure used PostgreSQL custom-format `pg_dump` and `pg_restore --exit-on-error` into a separate database, not the live database. Before relying on the backup, verify restore exit code, compare table counts and representative relationships, and store a protected copy outside the repository and host. Backup archives may contain private information and authentication data; never commit them.

## 13. Final regression

| ID | Command | Status |
|---|---|---|
| REG-001 | `npm run lint` | Reported complete |
| REG-002 | `npm run typecheck` | Reported complete |
| REG-003 | `npm test` | Reported complete |
| REG-004 | `npm run build` | Reported complete |
| REG-005 | `npm run smoke` | Reported complete |

User reported completion of this batch, without individual exit codes or logs. Earlier successful runs do not substitute for evidence of the final run.

## 14. User acceptance testing

The user reported UAT completion. Individual case outcomes, partner sign-off and evidence were not supplied.

| ID | Acceptance requirement | Status |
|---|---|---|
| UAT-001 | Individual accounts | Reported complete as part of batch |
| UAT-002 | Four-module score tracking | Same |
| UAT-003 | Band scores and trends | Same |
| UAT-004 | Vocabulary management | Same |
| UAT-005 | Vocabulary and mistake review | Same |
| UAT-006 | Planner and tasks | Same |
| UAT-007 | Learning resources | Same |
| UAT-008 | Writing and speaking archives | Same |
| UAT-009 | Partner timer and practice | Same |
| UAT-010 | Laptop and iPhone access | Same |
| UAT-011 | Independent user data | Same |
| UAT-012 | Personal data export | Same |

Do not report 12/12 verified passes or formal acceptance sign-off on this basis.

## 15. Release assessment and limitations

| Criterion | Assessment |
|---|---|
| Core functional manual checks | Passed in tested scope |
| Mobile and remote compatibility | Passed in tested scope |
| Basic security | Passed in tested scope; not a comprehensive audit |
| Final production regression | Reported complete; evidence incomplete |
| Backup restoration integrity | Not verified |
| Formal acceptance | Reported complete; sign-off not verified |
| Large-scale deployment readiness | Not established; outside current scope |

**Conclusion:** Provisional personal use is reasonable with protected backups and private network access. The original formal release gate cannot be marked fully satisfied until missing regression and restoration evidence is recorded. Avoid expanding access or treating the baseline as a capacity guarantee. Remaining work can be prioritized by actual defects and data-protection needs, rather than delaying IELTS study for minor optional tests.

## 16. Evidence retention and STQA learning outcomes

Keep sanitized terminal logs, screenshots, JMeter output, coverage summaries and test results with the tested commit identifier. Keep database archives and `.env` outside version control. The exercise demonstrates boundary value analysis, equivalence partitioning, white-box coverage, integration, end-to-end automation, defect retesting, regression, performance measurement, usability, compatibility, recovery and acceptance. Distinguish executed evidence from planned or reported work throughout future updates.
