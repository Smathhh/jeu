# Frost Dash — Low-Poly 3D Endless Runner

Original mobile-portrait 3D endless runner built with **Three.js (r149)** and pure procedural geometry — **zero external assets**.

## Structure

```
frost-dash/
  index.html          # Mobile-first shell + script loader
  style.css           # Safe-area portrait HUD + AR RTL / FR / EN styles
  src/
    config.js         # Single source of truth for speeds, AI, camera, hitboxes, palette, i18n
    audio.js          # Web Audio SFX + native iOS Taptic Engine / vibrate haptics
    input.js          # Touch swipe + 120ms input buffer + keyboard (Arrows / WASD)
    characters.js     # Procedural Toy 3D rigs (Miro, Zuri, Bolt, Nubi, Rivo, Warden-9) + 256×256 portraits
    entities.js       # Pooled obstacles, InstancedMesh coins & particles, blob shadows, AABB collisions
    world.js          # Sky dome, fog, ballast/rails, InstancedMesh sleepers & buildings, 30u weighted chunks
    ai.js             # Rival AI "Rivo" (4 difficulties) + Guardian "Warden-9" pursuit state machine
    ui.js             # Menu, 3D turntable runner select, HUD, circular power-ups, pause & result screens
    game.js           # Fixed 1/60s accumulator loop + render interpolation + pursuit camera
```

## Controls

- **Mobile:** Swipe left/right (lane switch), swipe up (jump), swipe down (roll / fast-fall in air). Tap character in menu to spin 360°.
- **Desktop (debug):** Arrow keys or `WASD`, `Space` to jump, `P` / `Esc` to pause.

## Tunable Parameters (`src/config.js`)

| Group | Parameter | Default | Description |
| --- | --- | --- | --- |
| Lanes | `LANE_X` | `[2.2, 0, -2.2]` | Lane X positions (`+X` is screen-left looking `+Z`) |
| Controls | `LANE_SWITCH_DURATION` | `0.12 s` | Ease-out lane switch time |
| Controls | `JUMP_HEIGHT` / `JUMP_DURATION` | `2.4 u` / `0.65 s` | Jump arc |
| Controls | `ROLL_DURATION` | `0.5 s` | Roll duration (half hitbox height) |
| Controls | `INPUT_BUFFER_MS` | `120 ms` | Pre-buffered swipe window |
| Speed | `SPEED_START` / `SPEED_STEP` / `SPEED_MAX` | `14` / `+0.35` per `10s` / `32 u/s` | Progressive speed curve |
| Multiplier | `MULTIPLIER_DISTANCE` / `MAX_MULTIPLIER` | `500 m` / `×3` | Score multiplier without collision |
| Collision | `HITBOX_SHRINK` | `0.85` | 15% forgiving player AABB |
| Stumble | `STUMBLE_SPEED_LOSS` / `STUMBLE_WINDOW` | `30%` / `8 s` | Side-hit penalty & double-stumble KO window |
| Power-ups | `POWERUPS` | Magnet `8s`, Jetpack `5s`, Double `10s`, Boots `10s`, Lightning `3s` | Durations & radii |
| AI | `AI_DIFFICULTIES` | Easy / Medium / Hard / Nightmare | Reaction time, mistake rate, coin rate, trophies |
| Camera | `CAMERA` | FOV `62°`, `(x*0.6, 4.6, -7.5)` → `(x, 1.2, +9)` | Pursuit camera framing (~18% player height) |
