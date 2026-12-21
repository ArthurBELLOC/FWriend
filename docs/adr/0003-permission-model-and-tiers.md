# 0003. Capability grants checked at execution time, grouped into tiers L0 to L6

- Status: proposed
- Date: 2026-12-21

## Context

FWriend gets access to the PC one step at a time. The permission engine is human-only code (ADR 0009). This ADR fixes the model and its invariants. It does not fix the implementation. References: Progent (arXiv:2504.11703), Levels of Autonomy for AI Agents (arXiv:2506.12469), CaMeL (arXiv:2503.18813), and the sandboxing used by Codex CLI and Claude Code.

## Options

1. **One global tier per session.** The session is at L1 or it is not. This is simple, but a grant to read `~/projets` and a grant to read `~` look identical.
2. **Capability grants, with tiers as named presets.** A grant is `{ capability, scope, expiresAt, grantedBy }`, for example `fs.read` on `~/projets`. A tier is the set of capabilities that may be granted at that tier. The engine checks the grant, not the tier, when a call is about to execute.
3. **Ask every time.** No standing grants, and Arthur approves each call. This is safe, but approval fatigue makes the approvals meaningless.

## Decision

Option 2.

| Tier | Capabilities | Enforcement |
|---|---|---|
| L0 | none | no tools registered |
| L1 | `fs.read` in allowlisted roots | canonical path inside a root, symlink escape rejected, deny globs (`~/.ssh`, `~/.gnupg`, `.env`, browser profiles) |
| L2 | `cmd.run`, no network | bubblewrap `--unshare-all --ro-bind / /`, seccomp, `systemd-run` limits, timeouts |
| L3 | `fs.write` | writable workspace only, snapshot before write, diff and approval outside it |
| L4 | `gui.*` | `grim`, `hyprctl -j`, AT-SPI first, then `wtype` or `ydotool`, approval per action class |
| L5 | `net.*` | network namespace and an allowlisting egress proxy |
| L6 | persistence, self-written skills | quarantine until approval, systemd user timers |

A tool call moves through one lifecycle: `proposed`, `awaiting_approval`, `approved`, `executing`, then one terminal state among `done`, `failed`, `denied` and `cancelled`. The invariants:

- **NoOverreach.** A call starts executing only if a grant covers it at that moment. A check made when the call was queued does not count.
- **EscalationOnlyViaApproval.** Only an `approval_response` from Arthur adds a grant. The agent may drop its own grants, but it never adds one.
- **RevocationImmediate.** After a revoke, no call that depends on the revoked grant starts executing. A call that already started runs to completion or to its timeout.
- **Liveness.** Every proposed call reaches a terminal state.
- **Rule of Two.** A session never combines untrusted input, private data, and external communication or a state change without an approval.

Taint labels exist from day one. Every item in the model context carries `{ origin, sensitivity }`. Content read through `fs.read` is `private`. In V1 the only external communication is the LLM request itself. The router (ADR 0004) therefore refuses to send a `private` context to a free API tier.

Grants live for one session at most, expire, and are revocable. The session's grants make up its autonomy certificate. `agentd` appends every step to a hash-chained JSONL audit log in `$XDG_STATE_HOME/fwriend/audit/`, with these fields: tool, arguments, decision, approver, output hash, backend, and previous entry hash.

V1 builds L0 and L1 end to end. L2 to L6 stay designs until after V1.

## Consequences

- TLA+ (ADR 0007) and model-based tests can check the lifecycle and its invariants before the engine exists.
- In Node, an `await` between the grant check and the start of execution is where the TOCTOU bug hides. The check and the start must run in one synchronous step. A lint rule can enforce this later.
- Node has no `openat2(RESOLVE_BENEATH)`. A symlink can therefore be swapped between canonicalization and `open`. V1 accepts this race for a single local user and records it as a known gap with a test. The L2 sandbox runner closes it: bubblewrap bind-mounts only the allowlisted roots, so files outside them do not exist for the reader.
- The audit log contains argument values. It stays out of the repo, is readable by Arthur's user only, and never goes into prompts.
