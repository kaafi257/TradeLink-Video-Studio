# Phase 5, Stage D: easier to use

## What is new
1. **Somali app language (DRAFT).** The language switch now offers Soomaali. About 180 of the most used texts are translated (menus, dashboard, catalogue, video list and editor, quality check, batch/quick create, tour, setup check). Any text not translated yet shows in English, never blank. All Somali text is flagged DRAFT (yellow notice) until a native speaker approves it (`SO_DRAFT` in `src/i18n/so.ts`). The default-language setting still allows only English and Amharic (a database rule; changing it needs a migration, not done).
2. **First-run guide** on the Dashboard: Sync, Create, Review, Queue. Each step has a button to the right page. It can be hidden (remembered in this browser) and shown again.
3. **Setup check** page (`/setup`, "Setup check" in the menu). Read-only, plain words, with a button to fix each item: marketplace sync (never run / failed / last success), catalogue (how many products are usable for video), product detail gaps (usable products missing brand, package size, description or price), renderer, and a note about DRAFT languages.
4. **One double-click Windows installer** `renderer/install-renderer.bat`.

## Renderer "last seen"
The Studio has no heartbeat from the renderer, so "last activity" is inferred from render jobs (last time one was taken or finished). A video waiting more than 10 minutes with no activity shows as "needs attention". A real heartbeat would need a new database table (migration); not built.

## Installer: what it does (Windows 10/11, no administrator rights)
1. Checks Node.js 22+. If missing, asks Y/N, then installs `OpenJS.NodeJS.LTS` with winget and asks you to run it again.
2. Checks FFmpeg and ffprobe. If missing, asks Y/N, then installs `Gyan.FFmpeg` with winget and asks you to run it again.
3. `npm install` in the renderer folder.
4. If `.env` does not exist, runs `setup-env.ps1`: asks for the Studio URL, publishable key, renderer email and the password (typed hidden, written only to `.env` on that PC; a secret/service-role key is refused). An existing `.env` is kept.
5. Runs `install-autostart.bat` (which runs `npm run check` first, then turns on auto-start).
Safe to run again. It deletes nothing.

## Owner steps
- Update the renderer folder from main (keep `.env`), double-click `install-renderer.bat`.
- Create the renderer login first (docs/WINDOWS-RENDERER.md step 1) if you have not.
- Ask a Somali speaker to review the Somali text before relying on it.

## Not tested
- The installer and `setup-env.ps1` were not run on Windows (checked only by static tests). winget package ids are the standard ones.
- Somali wording not reviewed by a native speaker.
