# Contributing to Universal Visual Intelligence (`rik9922/CamDetect`)

## Core Rules

1. **Local-first & zero paid dependencies**: Do not add cloud APIs, remote databases, analytics trackers, or paid inference services.
2. **Privacy & safety boundaries**: Never add facial identity recognition, face matching, cross-camera re-ID, emotion/intent/demographic inference, or silent camera activation.
3. **No fake live metrics**: Every UI state must reflect real runtime status. Do not ship hardcoded `LIVE` indicators or fabricated accuracy/uptime claims.
4. **Separate code vs weight licences**: Never mark a model `APPROVED` until its exact weight licence and SHA-256 digest are verified in `docs/licensing/MODEL_ASSET_REGISTER.md`.
5. **Runtime toolchain**: Use `/opt/homebrew/bin/bun` (Bun `1.4.5+`) and Python `3.12` (`.venv`). Do not rely on `/opt/homebrew/bin/node` on hosts where `libllhttp` is broken.

## Local Verification Before Pushing

```bash
/opt/homebrew/bin/bun run verify
```

This runs:
- `lint` — relative Markdown link check, prohibited copy scan, no `console.log` in `apps/local-runtime/src`, no `0.0.0.0` default binds
- `typecheck` — strict `tsc --noEmit` across `packages/*` and `apps/*`
- `test:ts` — Bun unit/integration tests for contracts, utilities, runtime, web shell & POC A
- `test:py` — Python `unittest` suite for `engines/vision`
- `test:figma` — Figma plugin build & strict mock-Figma suite (`13/13`)
