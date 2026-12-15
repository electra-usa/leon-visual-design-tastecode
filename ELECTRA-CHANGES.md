# Electra's TasteCode changes

This branch (`electra/auto-isolate` in `electra-usa/leon-visual-design-tastecode`) is Leon's
TasteCode plus the changes below. Leon's code stays untouched elsewhere; his updates are pulled
in by merging his branch into this one.

## Changes

### 1. Auto-isolate (2026-11-17)

- **What:** when a chat is already working in a project, a new chat in that project starts
  Isolated by itself (its own copy of the project), and says so.
- **Why:** two AIs editing the same files at once overwrite each other.
- **Where:** `apps/web/src/App.tsx` (`sharedCheckoutBusy`).
- **Limits:** only while the other chat is actively working, and only in Git projects.

### 2. Set up Git from inside TasteCode (2026-11-17)

- **What:** in a project without Git, the Local/Isolated menu under the message box offers
  **Set up Git**. It runs `git init` (branch `main`), adds a starter `.gitignore` if the folder
  has none (skips `node_modules/` and `.env` files), and saves a "Starting point" commit.
- **Why:** so a project can be set up without leaving TasteCode for VS Code or a terminal.
- **Where:** `apps/server/src/workspace-git.ts` (`initCheckout`), new `workspace.initGit`
  method in `packages/contracts/src/protocol.ts` and `apps/server/src/server.ts`, menu item in
  `apps/web/src/ui/Composer.tsx`. Tests: `apps/server/src/workspace-init.test.ts`.
- **Limits:** refuses a folder that already uses Git.

### 3. Getting started guide (2026-11-17)

- **What:** a small panel in the bottom-right corner that walks through the first steps
  (sign in, open a project folder, set up Git, pick a model, Local vs Isolated, Design mode,
  review, undo). Opens every time the app starts (Electra's choice); × hides it until the next
  launch; to bring it back sooner, click your name in the bottom-left corner, then
  **Getting started guide** (also still in the chat title's ⋯ menu).
- **Where:** `apps/web/src/ui/GettingStarted.tsx`, `apps/web/src/styles/getting-started.css`,
  wiring in `App.tsx` and `ui/StageHeader.tsx`. Nothing is saved about hiding it.

### 4. Git set up automatically for every new project (2026-12-15)

- **What:** adding a project folder now runs the same steps as **Set up Git** (git init on
  `main`, starter .gitignore, "Starting point" commit). Folders that already use Git, a
  drive root and the home folder are left alone. If it fails, the project is still added
  and the Set up Git button stays available. Everything stays on this computer; nothing is
  sent to GitHub.
- **Every launch, too:** the first time the app loads its project list after starting, it
  runs the same setup over every saved project that still has no Git, one at a time, in the
  background.
- **Where:** `autoInitCheckout` in `apps/server/src/workspace-git.ts`, called from
  `projects.add` in `apps/server/src/server.ts`; guide step 3 reworded.

### 5. Reopen the guide from the account menu (2026-12-15)

- Click your name (bottom-left) > **Getting started guide**. Guide steps no longer point to
  the chat title's ⋯ menu.

## Building and installing

From the repo folder, with Node 24 (pnpm comes through corepack):

```text
corepack pnpm install --frozen-lockfile
node scripts/electra-build.mjs
```

`scripts/electra-build.mjs` handles the two things that broke builds on this machine:

- **pnpm not on PATH.** The desktop build calls `pnpm` by name; the script puts a small
  shim that forwards to `corepack pnpm` first on PATH, for that build only. It also clears
  `ELECTRON_RUN_AS_NODE`, which agent shells sometimes set.
- **Smart App Control blocks the installer** (`spawn UNKNOWN`, and a tiny ~280 KB .exe in
  `release\`). The app itself still builds into `release\win-unpacked`. If only screen
  (renderer) code changed, run `node scripts/electra-build.mjs --swap-web`: it copies the
  new `resources\web` folder into the installed app and keeps the old one in
  `Documents\TasteCode Backups`. Changes to the server or desktop shell still need the
  real installer, so retry later in that case.

Close TasteCode fully first; it keeps background processes after the window closes (check
Task Manager for "Taste Code"). When the installer does build, the script runs it silently.

## Getting Leon's updates

```text
git fetch upstream
git merge upstream/dev
```

This branch started from Leon's `dev` branch (his newest work, v0.5.1 at the time), so updates
come from `upstream/dev`.

Resolve any conflicts, rerun the tests (`corepack pnpm test`), rebuild and reinstall. Never
rebase or force-push this branch.
