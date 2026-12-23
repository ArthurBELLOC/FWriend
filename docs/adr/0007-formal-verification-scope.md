# 0007. TLA+ model of the tool-call lifecycle, checked by TLC in CI, mirrored by model-based tests

- Status: proposed
- Date: 2026-12-21

## Context

The permission invariants of ADR 0003 fail in the order of events: a check at enqueue time, a revoke that races an executing queue, a call that never reaches a terminal state. Example-based tests reach only the orders that someone wrote down. Arthur pairs on the spec and wants to understand every invariant.

## Options

1. **TLA+ with TLC.** It explores every interleaving within bounds and checks both safety and liveness. pstack's `/statechart` skill reads TLC results and draws the shortest bug path.
2. **Quint with Apalache.** The syntax is close to TypeScript. Apalache checks safety by SMT, but liveness support is weaker, and `/statechart` does not read Quint.
3. **Property-based tests only.** fast-check runs against the real code, without a model. It samples random orders and cannot show that no bad order exists within the bounds.

## Decision

Option 1, plus fast-check `fc.commands` model-based tests that replay the spec's actions against the XState v5 machine in `packages/core/permissions/`.

The spec in `specs/permissions/` models these elements:

- tool calls and their lifecycle states;
- grants with expiry;
- approvals and revocations;
- a queue drained by concurrent executors.

TLC checks these properties:

- `NoOverreach`, `EscalationOnlyViaApproval` and `RevocationImmediate`, as invariants;
- `Liveness`, every call reaching a terminal state under weak fairness of the executor.

Each property has a seeded-bug variant that TLC must reject:

| Variant | Bug | Property that fails |
|---|---|---|
| `CheckAtEnqueue` | grant checked when queued, not when executed | NoOverreach |
| `AgentSelfGrant` | agent action adds a grant | EscalationOnlyViaApproval |
| `RevokeSkipsQueue` | revoke leaves queued calls runnable | RevocationImmediate |
| `DropOnTimeout` | a timed-out call leaves the queue without a terminal state | Liveness |

Bounds: 3 calls, 2 executors, 2 grants, 3 tiers. CI runs TLC on changes to `specs/**` or `packages/core/permissions/**`. `/pstack:create-formal-verification-skill` generates the maintenance skill and records the sync commit.

## Consequences

- A pass covers the model within its bounds. It does not cover path canonicalization, the audit hash chain, or LLM behavior. Fixtures and property tests cover those.
- The spec and the XState machine can drift. The model-based tests are the bridge, and the maintenance skill flags a drift when the code changes after the sync commit.
- TLC needs Java, which is installed, and `/statechart` installs TLC through `mise`, which is not installed yet. Installing `mise` needs Arthur's approval.
- After V1: trace validation of real audit logs against the spec (arXiv:2006.00915, arXiv:2404.16075), and a Lean proof that tier grants only grow through approval.
