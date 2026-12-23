# 0010. Apache-2.0 for code, CC BY-NC-SA 4.0 for Arthur's mascot art, checked by REUSE and a license allowlist

- Status: proposed
- Date: 2026-12-21

## Context

FWriend is free, open-source software. Arthur draws the mascot and does not want anyone to sell the character. The voice stack and the models each have their own licenses, and some are non-commercial or GPL.

## Options

1. **Apache-2.0 for code, CC BY-NC-SA 4.0 for the art.** The code can be used for any purpose and includes a patent grant. Nobody can sell the character, and derivatives of the art stay under the same terms. Debian and Flathub may refuse a package that bundles non-commercial art (unverified).
2. **Apache-2.0 for code, CC BY-SA 4.0 for the art.** Fully free, and anyone may sell the character.
3. **MIT for code, all rights reserved for the art, with permission to redistribute it unmodified with FWriend.** This gives the strongest control over the character, but it blocks fan forks of the mascot.

## Decision

Option 1.

- `assets/mascot/` holds the art. `REUSE.toml` marks it `CC-BY-NC-SA-4.0` and the rest of the repo `Apache-2.0`. CI runs `reuse lint`.
- The CC0 placeholder sprites keep their CC0 license. The code with placeholders is a complete, fully free program.
- `services/voice` is a separate program behind the protocol (ADR 0002), and the TypeScript code never links it. If the sidecar imports a GPL-3.0 library, such as `piper1-gpl` (unverified), `services/voice` is licensed GPL-3.0-or-later as a whole.
- The product is English only (ADR 0001), so French voice licenses no longer matter. Each English voice and each model records its license in `THIRD_PARTY.md` before use. Candidates: Piper English voices (license per voice), Kokoro-82M (Apache-2.0 weights, unverified, with an espeak-ng dependency to check), and Qwen models (Apache-2.0 per model card, to check per model).
- CI runs a dependency license allowlist for npm (`pnpm licenses list --json`) and Python. It fails on GPL, AGPL or unknown licenses anywhere outside `services/voice/`.

## Consequences

- A distribution that wants a fully free package ships the placeholders, or asks Arthur for another license on the art.
- If the TTS engine changes, the license of `services/voice` changes with it. The allowlist check makes that change visible in review.
- Adding a voice or a model is a pull request that edits `THIRD_PARTY.md`, so every license gets a review.
