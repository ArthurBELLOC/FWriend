# 0002. A headless daemon and clients over one versioned WebSocket protocol on a Unix socket

- Status: accepted
- Date: 2026-12-21

## Context

The agent must run the same way whether the CLI, the evals or the desktop app drives it. Voice runs in Python. Any process on the machine that can reach the agent can ask it to read files, so the transport is part of the permission model.

## Options

1. **The agent runs inside the Electron main process.** One process, no protocol. The CLI and the evals then need Electron running, and a renderer bug can reach the agent's state.
2. **A headless `agentd` daemon, with clients over WebSocket on `127.0.0.1`.** Every client uses the same API. Any web page in the user's browser can open `ws://127.0.0.1:<port>`. A localhost port therefore needs Origin checks and a token on every connection.
3. **A headless `agentd` daemon, with clients over WebSocket on a Unix domain socket.** The socket lives at `$XDG_RUNTIME_DIR/fwriend/agentd.sock` with mode `0600`. Browsers cannot open Unix sockets, and other users cannot connect.

## Decision

Option 3.

- `agentd` owns all agent state. `desktop`, `cli`, `voice` and `evals` are clients.
- In Electron, only the main process connects to the socket. The renderer talks to the main process through the typed preload bridge, and every IPC message is validated with zod.
- The first message on every connection is `hello { protocolVersion, client }`. `agentd` rejects a mismatched version with an error that names both versions and the command to rebuild the client.
- Every message is a JSON envelope `{ v, type, id, ts, payload }` that is validated with zod on both sides. Message types: `hello`, `state`, `text`, `audio_chunk`, `emotion`, `approval_request`, `approval_response`, `interrupt`, `error`. The set follows Open-LLM-VTuber's protocol.
- Push-to-talk: a Hyprland keybind runs `fwriend ptt start` and `fwriend ptt stop`. The CLI sends the event to `agentd`, which forwards it to `voice`.
- Lip sync: `voice` sends each `audio_chunk` with its per-frame RMS loudness. `desktop` plays the audio and moves the mouth from the same chunk, so sound and animation stay in one process and in sync.

## Consequences

- The evals and the CLI drive exactly the code path the mascot uses.
- `agentd` must exist before the mascot can show agent state. Until the loop lands, a stub `agentd` replays scripted messages, so desktop work does not wait for human-only code.
- A Unix socket rules out a remote client. When the voice sidecar runs on the desktop PC (ADR 0001), the socket is forwarded over the same SSH tunnel as inference (ADR 0004).
- Binary audio inside JSON costs base64 overhead. That is acceptable for short TTS sentences. If measurements show a problem, a binary frame type comes later.
