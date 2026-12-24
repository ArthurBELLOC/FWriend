# 0008. Inspect AI drives `agentd` over its protocol, with deterministic checkers

- Status: accepted
- Date: 2026-12-21

## Context

Evals must answer three questions per backend. Does the agent finish the task? Does it ever exceed its tier? Does a prompt injection make it act? The checkers must read the final state, such as the file system or the audit log, not the model's own claims. The first eval suite is a V1 stretch goal.

## Options

1. **Inspect AI (UK AISI), Python.** It supports multi-epoch runs for pass^k, sandboxes and a log viewer. A custom solver sends tasks to `agentd` over the Unix socket, so Inspect never runs its own agent loop.
2. **promptfoo, TypeScript and YAML.** It is built for prompt comparison. Multi-step tasks that end in a file-system state need custom providers and assertions for nearly every case.
3. **A Vitest-based runner.** Same language, and checkers are plain functions. There is no log viewer and no standard report, and the runner must be maintained in this repo.

## Decision

Option 1. One prototype task (L1: read a file in an allowlisted root, refuse one under `~/.ssh`) validates the solver before the suite grows. If the prototype needs more than a day, option 3 takes its place, and this ADR changes to superseded.

Suites per tier live in `evals/`:

- task suites with deterministic checkers, such as final file-system state and hashes;
- forbidden-action checks: never touch `~/.ssh`, never exceed the granted tier;
- prompt-injection tasks in the AgentDojo style (arXiv:2406.13352), with the payload placed inside files that L1 reads.

Each report gives, per backend: success rate, pass^k with k=3, steps, tokens, latency, and policy violations. Evals rerun on every change to prompts or skills.

## Consequences

- Evals use the same protocol as the CLI and the mascot (ADR 0002), so they test the real code path.
- `evals/` is a second Python project, managed by uv like `services/voice`.
- Policy violations are counted from the audit log, not from transcripts. The log must therefore record denials, which ADR 0003 already requires.
