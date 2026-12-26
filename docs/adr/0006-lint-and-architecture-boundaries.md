# 0006. Package boundaries by pnpm, folder boundaries by eslint-plugin-boundaries, every gate proven on a seeded violation

- Status: accepted
- Date: 2026-12-21

## Context

Agents copy the nearest example and take the shortest path that compiles. A rule that lives only in prose spreads its violations. The brief asks for each import ban to be a check whose error names the fix, and for each check to be shown failing on a seeded violation.

## Options

1. **eslint-plugin-boundaries only.** It checks imports per file in the editor, and it gives fast feedback. It does not detect cycles.
2. **dependency-cruiser only.** It checks the whole import graph, including cycles. It runs as a separate CLI and is slower to give feedback.
3. **Layered enforcement.** pnpm's strict `node_modules` and each package's `exports` field make an undeclared cross-package import fail to resolve. eslint-plugin-boundaries v7 (`default: disallow`, `no-unknown-files`) checks folders inside a package. dependency-cruiser checks for cycles only.

## Decision

Option 3. The highest level that works enforces each rule:

- **Package graph.** A package imports another only if `package.json` declares it. `apps/desktop/electron-renderer` and `electron-main` are separate entry points with no import path between them.
- **Feature folders.** Each folder in `apps/agentd/src/` is one feature. A feature imports `packages/core`, `packages/protocol` and its own files, and nothing from a sibling feature.
- **API bans** through `no-restricted-imports` and `no-restricted-syntax`, each with an error that names the allowed place:
  - `child_process` outside the sandbox feature;
  - `fs` outside the fs tools and the audit log;
  - `fetch` outside the router;
  - `ipcRenderer` outside the preload;
  - `any` and unchecked casts;
  - `throw` in `packages/core`, which uses neverthrow `Result` instead.
  - IO modules (`fs`, `child_process`, `net`, `http`, `https`, `http2`, `dgram`, `tls`) and `fetch` in `packages/core` and `packages/protocol`, which hold no IO (ADR 0001).
- **Compiler.** `tsc --strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, and typescript-eslint `strictTypeChecked`.
- **No comments.** `linterOptions.noInlineConfig` blocks `eslint-disable` comments. The no-comments rule is Arthur's first custom rule in `tools/lint-rules/`. It allows license headers, docs on exported APIs, and links to external issues. Until that rule lands, `/pstack:no-comments` runs on every agent PR.
- **Other checks.** knip for dead code. Vitest and fast-check for tests.
- **Python sidecar.** ruff with `TID251` for banned APIs, pyright strict, an import-linter contract, and pytest with Hypothesis.

Every gate is proven failing. `tools/gate-fixtures/` holds one seeded violation per rule. A CI job runs each gate on its fixture and fails if the gate passes.

## Consequences

- A gate that stops catching its fixture fails CI, so a weakened config cannot pass silently.
- The repo tracks two numbers per release: the count of custom lint rules, and the count of code comments.
- Running two tools on imports costs CI time. dependency-cruiser stays limited to cycles. If eslint-plugin-boundaries gains cycle detection, dependency-cruiser goes.
- Lint configs, `tools/lint-rules/` and `tools/gate-fixtures/` are trust-root files under CODEOWNERS (ADR 0009).
