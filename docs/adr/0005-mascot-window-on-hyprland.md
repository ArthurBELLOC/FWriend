# 0005. A sprite-sized Electron window, moved by `hyprctl` behind a `WindowMover` port

- Status: proposed
- Date: 2026-12-21

## Context

The mascot walks on the desktop. Hyprland 0.57.0 is installed. Wayland clients cannot position their own windows. Hyprland ignores input regions on normal windows (issue #16300, closed as not planned), so a full-screen transparent window would swallow every click. Electron's `alwaysOnTop` does not work under Wayland. Open-LLM-VTuber's pet mode is broken on Hyprland for these reasons.

## Options

1. **A transparent, frameless Electron window sized to the sprite.** Hyprland window rules make it float, pin, never take focus, and skip blur, shadow and animations. `agentd` moves it with `hyprctl dispatch movewindowpixel`. Clicks outside the sprite never reach the window, because the window is the size of the sprite.
2. **A wlr-layer-shell helper process.** A small GTK layer-shell surface draws the sprite on an overlay layer, and click-through works there. This approach needs a second rendering stack outside Electron, and the renderer code would not be reused.
3. **A full-screen transparent overlay with an input region.** Hyprland ignores the input region, so this option does not work.

## Decision

Option 1, behind a `WindowMover` port in `apps/desktop/electron-main`:

- `HyprlandWindowMover` finds the window in `hyprctl clients -j` by its class and moves it with `movewindowpixel`.
- A layer-shell adapter, or Electron's native `setPosition` on Windows and macOS, can replace the Hyprland adapter after V1 without touching the renderer.

Rendering uses PixiJS v8. The animations are built from the `frameTags` of an Aseprite JSON export. A statechart drives the behavior through these states: `idle`, `walk`, `listen`, `think`, `talk`, `sleep`, `drag`, `needs_approval`. Mouth frames follow the RMS loudness carried by `audio_chunk` (ADR 0002).

The sprite sheet follows an art contract that a CI check validates on every exported sheet: canvas size, integer scale, palette size, required tags and frame counts, mouth frames, anchor point, and export format. CC0 placeholder sprites ship until Arthur's art lands. Live2D is out, because its SDK license does not fit open source.

## Consequences

- Each move is one `hyprctl` call. A walk at 30 moves per second is 30 process spawns per second. The hello-mascot prototype measures this cost. If it is too high, the mover switches to Hyprland's IPC socket.
- Three facts are unverified and are checked first in the hello-mascot prototype: the window-rule syntax of the 0.57 Lua config, whether Electron's Wayland app id can be set to a stable class, and whether Electron transparency works on `nouveau`.
- A fullscreen application covers the mascot. That is acceptable for V1.
- The art contract fixes a 64×64 canvas shown at integer scale ×2, so the window is 128×128 pixels. Arthur draws in Aseprite. The other contract numbers (palette size, frame counts, mouth frames, anchor) are set in the art contract ticket.
