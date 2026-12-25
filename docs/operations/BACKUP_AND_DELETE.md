# Backup, Export & Data Deletion — UVI

- **Raw video**: Not saved by default (`0s` retention). Nothing to purge for standard live observation.
- **Event metadata export (planned P15)**: Export selected events as JSON/CSV metadata without raw frames unless explicitly opted in.
- **Selective / Full local wipe (planned P03/P17)**:
  1. Run `Stop All` so active camera tracks and inference workers release handles.
  2. Delete selected event rows (or wipe all operational tables inside a single SQLite transaction).
  3. Run `VACUUM` so deleted pages are physically reclaimed.
  4. Remove any opt-in snapshot files from the local media directory.
  5. Record one redacted audit entry (`privacy.full_wipe`).
- **Figma plugin reset**: Re-running `uvi-figma-plugin` with **Preserve non-UVI canvas content** enabled replaces only `[UVI]`-prefixed sections while leaving unrelated user content intact.
