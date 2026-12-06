# IELTS Journey

IELTS Journey is a self-hosted study workspace for two learners. Log practice from any provider, see how each skill develops, and plan the next day’s work. Each learner has a separate login, study history, vocabulary notebook and journal. Study data lives in PostgreSQL on the host computer.

## What you can do

| Workspace | Use it to |
| --- | --- |
| Practice and analytics | Record timed or untimed sessions, raw marks and bands. Compare fresh timed sections, track four-skill mocks and review recurring mistakes. |
| Vocabulary | Capture words quickly, add meanings and personal examples, search by topic or synonym, and review due flashcards. |
| Planning | Set a start date and target bands, schedule tasks, keep a daily journal and review the week’s study activity. |
| Writing and speaking | Compare original and revised responses, record evaluator feedback, and run timed partner practice. Writing and speaking scores are estimates. |
| Settings and exports | Adjust goals and timezone. Download personal records as JSON, or practice and vocabulary as CSV. |

Built with Next.js App Router, React, TypeScript, Prisma and PostgreSQL. Core study features run locally. Internet access is needed for the initial dependency installation and external resource links.

## Run your own copy

These instructions target Windows PowerShell. The verified toolchain is **Node.js 24.13.1**, **npm 11.8.0** and **PostgreSQL 18.3**. Install Git and start the PostgreSQL service. The database commands below assume the PostgreSQL tools are on your PATH. On Windows, add them to the current terminal if needed:

```powershell
$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
```

### 1. Clone the repository

On GitHub, choose **Code → HTTPS** and copy the repository URL. Substitute it for `REPOSITORY_URL` below. The final argument gives the checkout a predictable directory name.

```powershell
git clone REPOSITORY_URL ielts-journey
cd ielts-journey
```

### 2. Create a local database and login

On a new installation, run the following once. `createuser` prompts for a new password for the application role. If PostgreSQL also asks for the administrator password, use the one configured during PostgreSQL installation.

```powershell
createuser -h localhost -U postgres --pwprompt ielts_app
createdb -h localhost -U postgres --owner=ielts_app ielts_journey
```

If you already have this app’s database and role, reuse them and continue with your existing connection settings.

### 3. Configure the app

On a fresh clone, copy the template and edit the local file:

```powershell
Copy-Item .env.example .env
notepad .env
```

Set the password in `DATABASE_URL` to the password you chose for `ielts_app`. Percent-encode reserved characters in the password when placing it in the URL. Keep the local browser origins for port 3001.

```dotenv
DATABASE_URL=postgresql://ielts_app:YOUR_ENCODED_PASSWORD@localhost:5432/ielts_journey
APP_TRUSTED_ORIGINS=http://127.0.0.1:3001,http://localhost:3001
```

### 4. Install, migrate and start

Run these commands in order. `npm ci` installs the locked dependencies and generates the Prisma client. The migrations create the application tables and populate the ten shared resource links.

```powershell
npm.cmd ci
npm.cmd run migrate
npm.cmd run build
npm.cmd start -- --port 3001
```

Open [IELTS Journey on this computer](http://127.0.0.1:3001). Choose **Create account**, enter an email address and display name, and choose a password of at least 12 characters. Sign out to create the second learner’s account. Registration closes after the second account. Create both accounts before enabling remote access.

In **Settings**, choose your journey start date, timezone and target bands. Add a practice session or capture a word to see your first dashboard activity.

### Start again or update

For daily use, start PostgreSQL and run `npm.cmd start -- --port 3001` in the repository. Press **Ctrl+C** in that terminal to stop the app. For development, use `npm.cmd run dev -- --port 3001`. Both scripts bind to the loopback interface.

To update an installation, back up the database, stop the app, pull the new version, then repeat the install, migration, build and start commands from step 4.

## Use a phone or second computer

Use the same running host and database to share one learner’s records across devices. Each device gets its own 14-day session. Signing out on one device leaves the other signed in.

1. Install Tailscale on the host and client device, sign in and grant the client access to the host’s HTTPS service.
2. With the app running on port 3001, run the commands below on the host. Copy the HTTPS origin printed by Serve.
3. Append that exact origin to `APP_TRUSTED_ORIGINS` in the host’s `.env`, separated by a comma. Keep both local entries. Use the scheme and hostname without a path or trailing slash.
4. Restart the app, open the private HTTPS URL on the client and sign in. Keep the host awake and connected while studying remotely.

```powershell
tailscale serve --bg 3001
tailscale serve status
```

Serve provides private HTTPS access. Keep Funnel disabled and PostgreSQL port 5432 private. HTTPS sessions use Secure cookies. [Tailscale Serve documentation](https://tailscale.com/docs/reference/tailscale-cli/serve)

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Database connection or authentication fails | Confirm PostgreSQL is running. Check the role, encoded password, database name and port in the local `.env`. |
| Tables are missing | Run `npm.cmd run migrate` against the intended database before starting the app. |
| Login says “Untrusted request origin” | Match the browser’s exact scheme, host and port in `APP_TRUSTED_ORIGINS`. Restart the running server after editing `.env`. The legacy `APP_ORIGIN` setting is read only when the allowlist is absent. |
| Port 3001 is occupied | Stop the earlier instance, or start on another port and update both local origins and the Tailscale Serve target to match. |
| Prisma reports a locked DLL on Windows | Stop the running app before reinstalling dependencies or running `npm.cmd run generate`. |

## Backup and recovery

Use **Settings → Export workspace** for personal exports. For a full backup of both accounts, run the following in PowerShell. The archive contains private study records and authentication data. Store it on protected storage.

```powershell
New-Item -ItemType Directory -Force backups | Out-Null
$archive = "backups/ielts-$(Get-Date -Format yyyyMMdd-HHmmss).dump"
pg_dump -h localhost -U ielts_app -W -Fc -f $archive ielts_journey
```

To check a backup, restore into a new database. Set `$archive` to the selected dump if using a new terminal.

```powershell
$restoreDb = "ielts_restore_$(Get-Date -Format yyyyMMddHHmmss)"
createdb -h localhost -U postgres --owner=ielts_app $restoreDb
if ($LASTEXITCODE -ne 0) { throw "Could not create a new restore database" }
pg_restore -h localhost -U ielts_app -W --single-transaction --no-owner -d $restoreDb $archive
```

## Development checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run smoke
```

The smoke suite starts the production build on a temporary loopback port. It creates two test accounts in a randomly named PostgreSQL schema and removes that schema afterward. Use a development database whose role can create schemas. The Windows browser checks use installed Microsoft Edge. On other platforms, install the test browser with `npx playwright install chromium`; the setup above was verified on Windows.

For more detail, see the [product requirements](docs/REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [QA plan](docs/QA_Test_Plan.md) and [implementation and verification log](docs/PROGRESS.md).
