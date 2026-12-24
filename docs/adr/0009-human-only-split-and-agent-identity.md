# 0009. Agents push as `fwriend-bot`, and CI rejects bot changes to human-only paths

- Status: accepted
- Date: 2026-12-21

## Context

Arthur writes the agent loop, the provider router, the permission engine and the custom lint rules himself, because learning them is a goal of the project. Agents write everything else. Arthur approves and merges every pull request. GitHub does not let an author approve their own pull request. If agents opened pull requests with Arthur's account, the required approval would block every one of them.

Claude Code writes ADRs and specs and reviews code. Mechanical `agent-ok` tickets go to OpenCode, running on Nous Portal or on local Qwen, once the CI gates run.

## Options

1. **Prose only.** `AGENTS.md` lists the human-only paths. Nothing fails when an agent edits them.
2. **Labels and a branch-name check.** CI fails when a branch named `agent/*` touches a human-only path. An agent that names its branch differently passes the check.
3. **A bot identity, with CODEOWNERS and an author check.** Agents push and open pull requests as the GitHub App `fwriend-bot`. CI fails when a pull request authored by `fwriend-bot` touches a human-only path. A ruleset on `main` requires Arthur's approval as a code owner.

## Decision

Option 3.

- `fwriend-bot` is a GitHub App installed on this repository only, with read and write access to contents, pull requests and issues, and no access to workflows. A machine account would need a fine-grained token, and GitHub does not let a fine-grained token reach a repository where its owner is only a collaborator. The app's private key lives in the OS keychain. A script mints a one-hour installation token, and Claude Code and OpenCode read it through `GH_TOKEN`.
- `.github/human-only-paths` is the single list of human-only paths. The CI job `human-only-guard` reads it, and a check fails when CODEOWNERS no longer matches it. The initial list:
  - `apps/agentd/src/loop/**`
  - `apps/agentd/src/router/**`
  - `packages/core/permissions/**`, except `*.model.test.ts`
  - `tools/lint-rules/**`
- Agents write the model-based tests (`*.model.test.ts`) for the permission engine. Arthur writes the implementation and its unit tests.
- On human-only paths, agents act as mentors. They explain the concept, link the paper, propose two or three designs, list the test cases and review the diff. They do not write the implementation unless Arthur asks for a specific snippet.
- CODEOWNERS also covers these trust-root files: lint configs, `tools/gate-fixtures/`, `specs/`, `.github/`, the Electron security config, the agent identity tools (`tools/fwriend-bot-token`, `tools/agent-session`, `tools/agent-bin/`), and CODEOWNERS itself.
- Issues carry a label `human-only` or `agent-ok`. Every agent pull request body has an `Executor:` line, `claude-code` or `opencode/<model>`, so metrics compare executors.
- No pull request carries a `Co-Authored-By` trailer. commitlint rejects one.
- The ruleset on `main` requires a pull request, an approval from a code owner and squash merges, and blocks force pushes, deletions and updates. Only the repository admin bypasses it, and only through a pull request. `.github/rulesets/main.json` holds it.
- Until `fwriend-bot` and the ruleset exist, agent branches are pushed with Arthur's account, and Arthur merges by hand.

## Consequences

- The split holds against an agent that ignores the prose, as long as agent sessions cannot read Arthur's own GitHub credentials. An agent running as Arthur's OS user can read them today. Running agents in a container, or as a separate OS user, would close that gap. A container is preferred, but both are tested before the choice is made. Until then, the ruleset stops mistakes, not an agent that acts against Arthur.
- Arthur's merge stays the only path into `main` (trust stage 0). Moving to a later trust stage means changing the ruleset, which is itself a reviewed change.
- Setting up the bot is a manual task for Arthur: apply the ruleset, create and install the app, and store its key. `.github/rulesets/README.md` lists the steps.
- The Claude subscription is never used inside third-party tools. OpenCode uses only Nous Portal credits or local models.
