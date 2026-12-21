# 0009. Agents push as `fwriend-bot`, and CI rejects bot changes to human-only paths

- Status: proposed
- Date: 2026-12-21

## Context

Arthur writes the agent loop, the provider router, the permission engine and the custom lint rules himself, because learning them is a goal of the project. Agents write everything else. Arthur approves and merges every pull request. GitHub does not let an author approve their own pull request. If agents opened pull requests with Arthur's account, the required approval would block every one of them.

Claude Code writes ADRs and specs and reviews code. Mechanical `agent-ok` tickets go to OpenCode, running on Nous Portal or on local Qwen, once the CI gates run.

## Options

1. **Prose only.** `AGENTS.md` lists the human-only paths. Nothing fails when an agent edits them.
2. **Labels and a branch-name check.** CI fails when a branch named `agent/*` touches a human-only path. An agent that names its branch differently passes the check.
3. **A bot identity, with CODEOWNERS and an author check.** Agents push and open pull requests as the machine account `fwriend-bot`. CI fails when a pull request authored by `fwriend-bot` touches a human-only path. A ruleset on `main` requires Arthur's approval as a code owner.

## Decision

Option 3.

- `fwriend-bot` uses a fine-grained token limited to this repository, with read and write access to contents and pull requests. The token lives in the OS keychain. Claude Code and OpenCode read it through `GH_TOKEN`. GitHub's terms allow one machine account per person (unverified, to check before creating the account).
- `.github/human-only-paths` is the single list of human-only paths. The CI job `human-only-guard` reads it, and a check fails when CODEOWNERS no longer matches it. The initial list:
  - `apps/agentd/src/loop/**`
  - `apps/agentd/src/router/**`
  - `packages/core/permissions/**`, except `*.model.test.ts`
  - `tools/lint-rules/**`
- Agents write the model-based tests (`*.model.test.ts`) for the permission engine. Arthur writes the implementation and its unit tests.
- On human-only paths, agents act as mentors. They explain the concept, link the paper, propose two or three designs, list the test cases and review the diff. They do not write the implementation unless Arthur asks for a specific snippet.
- CODEOWNERS also covers these trust-root files: lint configs, `tools/gate-fixtures/`, `specs/`, `.github/`, the Electron security config, and CODEOWNERS itself.
- Issues carry a label `human-only` or `agent-ok`. Every agent pull request body has an `Executor:` line, `claude-code` or `opencode/<model>`, so metrics compare executors.
- No pull request carries a `Co-Authored-By` trailer. commitlint rejects one.
- Until `fwriend-bot` and the ruleset exist, agent branches are pushed with Arthur's account, and Arthur merges by hand.

## Consequences

- The split holds against an agent that ignores the prose. An agent cannot edit human-only code without a failing check, and it cannot approve its own work.
- Arthur's merge stays the only path into `main` (trust stage 0). Moving to a later trust stage means changing the ruleset, which is itself a reviewed change.
- Setting up the bot is a manual task for Arthur: create the account, create the token, add the account as a collaborator, and apply the ruleset. A ruleset document in the repo lists the steps.
- The Claude subscription is never used inside third-party tools. OpenCode uses only Nous Portal credits or local models.
