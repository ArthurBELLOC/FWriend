# AGENTS.md

FWriend is a local-first desktop agent that earns access to the PC one tier at a time. A pixel mascot named FWriendy embodies it. Decisions live in `docs/adr/`.

## Judgment rules

- On human-only paths (ADR 0009), act as a mentor. Explain the concept and link the paper. Propose two or three designs with their tradeoffs. List the test cases, and review Arthur's diff line by line. Write no implementation unless Arthur asks for a specific snippet.
- Mark every unverified fact as unverified, such as model names, free-tier limits, Hyprland syntax and speed estimates. Verify it before code depends on it.
- When a requirement conflicts with the code or with reality, say so and propose a fix. Do not work around it silently.
- Turn every correction from Arthur into a deterministic check with `/pstack:correct`, at the highest level that works. Arthur writes the lint rules himself.
- Write error messages that say what went wrong and what to do next.
- Write no markdown file that Arthur did not ask for.
- Use `/pstack:poteto-mode` for any rigorous task.
- Write repo files in English.

## Rules and what enforces them

When a check starts enforcing a rule, update its row. When a rule's mistake can no longer happen, delete the row.

| Rule | Enforced by |
|---|---|
| Agents never push to `main` | ruleset on `main` |
| Agents never merge | `update` rule of the ruleset on `main`, for sessions started with `tools/agent-session` |
| Agents never edit human-only paths | `human-only-guard` CI job (pending, ADR 0009) |
| No `Co-Authored-By` trailer | commitlint's `trailer-exists` rule, normalized to catch every casing with a `GIT_CONFIG` trailer alias, in the `commit-msg` lefthook hook and the `commitlint` CI job, proven on a seeded violation in `tools/gate-fixtures/` by `pnpm gates:prove` |
| PR title is `type(scope): subject` | commitlint's `scope-empty` rule and `@commitlint/config-conventional`'s header format, in the `commit-msg` lefthook hook and the `commitlint` CI job (PR title and every commit), proven on a seeded violation in `tools/gate-fixtures/` by `pnpm gates:prove` |
| PR body is 40 lines or fewer, with Why, What changed, Scope, Tradeoffs, Blast Radius, Verification and Executor | judgment |
| No comments in code | Arthur's no-comments lint rule (pending), `/pstack:no-comments` until then |
| Import and API bans | `eslint-plugin-boundaries`, `no-restricted-imports`, `no-restricted-syntax`, `no-restricted-globals` and typescript-eslint in `eslint.config.js`, `no-circular` in `.dependency-cruiser.cjs`, each proven on a seeded violation in `tools/gate-fixtures/` by `pnpm gates:prove` |
| No GPL or AGPL outside `services/voice/` | license allowlist CI job (pending, ADR 0010) |
| Private content never reaches a free API tier | router taint check (pending, ADR 0004), judgment until then |
| No server binds `0.0.0.0` | judgment |
| Secrets live only in the OS keychain | judgment |
| Never weaken a check to make it pass | CODEOWNERS on trust-root files (pending, ADR 0009) |
| Never skip hooks with `--no-verify` | CI runs the same commands as lefthook, required with no bypass by the `main-checks` ruleset |
