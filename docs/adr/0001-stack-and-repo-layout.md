# 0001. TypeScript everywhere, with a Python sidecar for voice only

- Status: accepted
- Date: 2026-12-21

## Context

FWriend has four runnable parts: the agent daemon, the desktop mascot, the control CLI, and the voice pipeline. They exchange one protocol (ADR 0002). Arthur writes the agent loop, the policy engine and the lint rules himself, and is learning TypeScript for this project. The product ships in English only. The mascot needs a transparent window on Hyprland with an NVIDIA GPU on the `nouveau` driver.

## Options

1. **TypeScript for everything except voice, Electron for the UI, Python only for speech models.** One type system covers the protocol, the core and the UI. Python is used where speech models have no TypeScript equivalent: faster-whisper and Silero VAD.
2. **Tauri (Rust backend, TypeScript UI).** Smaller binaries. Tauri renders through WebKitGTK, and transparent windows with WebKitGTK on NVIDIA are reported broken. AIRI moved from Tauri to Electron for this reason (secondary source, unverified on this laptop). It would add Rust to the languages Arthur must learn in one month.
3. **Python core, Electron UI.** The ML ecosystem is in Python, but the protocol types would exist twice, in pydantic and in TypeScript, and drift.

## Decision

Option 1.

- Node 22 LTS, pnpm workspaces, no Turborepo until build time hurts.
- Python 3 with uv for `services/voice` only.
- English is the only product language. STT uses an English model, and TTS uses English voices.

Repo layout:

```
apps/agentd/                  headless daemon: loop, router, tools, sandbox, audit (one folder per feature)
apps/desktop/                 electron-main/, electron-preload/, electron-renderer/
apps/cli/                     control CLI
packages/core/                pure domain: tiers, grants, policy, tool-call lifecycle. No IO.
packages/protocol/            zod schemas for every message, plus exported JSON Schema for Python
services/voice/               Python sidecar: VAD, STT, TTS
specs/                        TLA+ specs and seeded-bug variants
evals/                        eval tasks and runner
tools/lint-rules/             custom ESLint plugin, written by Arthur
assets/mascot/                Arthur's sprites, separate license (ADR 0010)
docs/adr/  docs/features/     decisions, feature map
.claude/skills/               project-local skills (verify-fwriend, formal verification)
```

Changes from the brief's layout:

- `agentd` moves from `packages/` to `apps/`, because it is a runnable process, not a library.
- `packages/protocol` is new. One zod source defines each message. Python validates against JSON Schema generated from it, so the two languages cannot drift.
- The feature map stays in `docs/features/`. The verify skill links to it and does not hold a second copy.

## Consequences

- A protocol change is one edit in `packages/protocol`. CI fails when the generated JSON Schema is stale.
- Arthur learns one language for the human-only code.
- Electron adds about 100 MB to the install and has a performance ceiling. That is acceptable for a pet window.
- Electron transparency on `nouveau` is unverified. The first desktop ticket is a hello-mascot prototype that proves it on this laptop before any sprite work.
- STT on the laptop (2 CPU threads, per `nproc`) may be slow. The voice sidecar speaks the same protocol wherever it runs, so it can move to the desktop PC if latency measurements require it.
