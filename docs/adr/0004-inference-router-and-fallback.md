# 0004. A TypeScript router over OpenAI-compatible endpoints: desktop PC first, then free tiers for public contexts only

- Status: proposed
- Date: 2026-12-21

## Context

Inference runs on a desktop PC (RX 7900 GRE, 16 GB VRAM, 32 GB RAM). The laptop client is used both on the home LAN and away from it. The laptop runs `nouveau` and `nproc` reports 2 threads, so local inference there is not viable for V1. The product uses free models only. Private file content must never reach a free API tier (ADR 0003).

## Options

1. **LiteLLM proxy.** It provides fallback and logging, but it is a Python service in the request path, and it cannot see FWriend's taint labels.
2. **A router written in TypeScript inside `agentd`.** It speaks only the OpenAI-compatible chat completions API, so llama.cpp, Groq, Gemini, OpenRouter and Nous Portal all fit one client. The router sees each request's taint label before it picks a backend.
3. **One backend, no fallback.** This is the simplest, but FWriend stops working whenever the desktop PC is off.

## Decision

Option 2. The router is human-only code (ADR 0009).

Fallback chain:

1. **Desktop PC.** llama.cpp `llama-server` binds `127.0.0.1` only, with `--api-key` and `--jinja`. The laptop reaches it through `ssh -N -L` to the desktop PC's Tailscale hostname, run by a systemd user unit. Tailscale ACLs allow only the laptop to reach the desktop PC's SSH port.
2. **Free API tiers.** Groq, Gemini free tier, and OpenRouter `:free` models are used only when no context item is `private`. Their rate limits are unverified and are measured before the router relies on them.
3. **Offline.** The mascot says that no model is available and names the backend that failed.

Rules:

- Every step logs the backend that served it, both to the audit log and to the eval reports.
- Tool calls use grammar-constrained output (`json_schema`), with a small tool set per step.
- API keys live in the OS keychain through libsecret (`secret-tool`). They never appear in config files, prompts or logs.
- Paid endpoints such as Nous Portal can be configured, but no default config includes one.
- Wake-on-LAN works only on the home LAN. Away from home, a desktop PC that is off falls through to step 2.

Models to benchmark on the desktop PC, with Vulkan against ROCm (`llama-bench -p 4096 -n 128`), keeping the faster backend per model. Names and sizes come from secondary sources and are unverified:

- Qwen3.6-35B-A3B, Unsloth UD-IQ3 GGUF, about 13 GB, 64k context (main candidate);
- Qwen3-14B Q4_K_M (baseline with mature tool calling);
- Qwen3.5-9B (vision, after V1).

## Consequences

- Two layers protect the desktop PC: a server bound to `127.0.0.1` with an API key, and SSH over a Tailscale network with ACLs. Neither layer binds `0.0.0.0`.
- Tailscale is a third-party coordination service. Traffic is end-to-end encrypted, but Tailscale sees device metadata.
- The laptop offline mode (Qwen3-4B) is out of V1. The router keeps one backend list, so adding it later is a config entry and a benchmark.
- The fallback chain is a reliability promise, so it gets its own eval: kill the desktop PC backend mid-session, and check that a `private` session fails closed instead of moving to a free tier.
