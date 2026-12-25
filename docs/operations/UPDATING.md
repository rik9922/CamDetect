# Updating Guide — UVI

- **Current phase**: P01 (no packaged releases yet).
- **Development updates**: Pull from `https://github.com/rik9922/CamDetect` (`main`), re-run:
  - `cd figma-plugin && /opt/homebrew/bin/bun run build && /opt/homebrew/bin/bun test`
  - `/opt/homebrew/bin/bun test packages/contracts/src/contracts.test.ts`
  - `/opt/homebrew/bin/bun test poc/poc-a-camera/camera_poc.test.ts`
- **Database migrations (planned P03)**: Always create a timestamped backup of the SQLite file before applying forward-only numbered migrations (`0001_initial.sql`, ...).
- **Model updates (planned P03)**: Never overwrite an existing model file in place; download to a staging path, verify SHA-256 against the manifest, and swap atomically.
