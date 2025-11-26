# Main Stuff (Development files)

This folder contains development scripts and helper files used during development. The production site uses the files that are served from `public/` (notably `public/script.js`).

Guidelines:
- Keep `Main Stuff/*` as your working area for scripts and prototypes.
- When a dev script is ready for production, copy or merge its features to `public/script.js` (or `public/js/` as per page-specific design).
- Do NOT link files directly from `Main Stuff/` in page templates — they are not publicly served by Express at runtime unless you configure it.

If you'd like, we can add a small build command to copy dev scripts to `public/` automatically.
