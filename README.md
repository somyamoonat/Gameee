# Steal the KITKAT

A stealth-platformer party game for **1–4 players**, controlled strictly from your phones by scanning a QR code — built in just **3 standalone files** (`index.html`, `style.css`, `game.js`) with zero build tools.

**Live Demo:** [https://gameee-seven.vercel.app/](https://gameee-seven.vercel.app/)

---

## Features

- **Phone-Only QR Controller (No App Needed)**
  - Desktop shows a scannable QR code after the animated intro finishes.
  - Up to **4 phones** scan the same QR code to join the lobby (`P1` Red, `P2` Cyan, `P3` Gold, `P4` Lime).
  - Pairs instantly over **MQTT over TLS WebSocket (WSS)** and automatically upgrades to a **direct P2P WebRTC DataChannel** (1-byte bitmask, unordered, zero-retransmit) for ultra-low latency.
  - Falls back cleanly to the WSS relay if direct P2P is blocked by strict Wi-Fi/NAT.
- **2–4 Player Couch Race / Co-op**
  - First ninja to reach the desk wins the floor (`+1` point) with a live scoreboard on the right side.
  - Individual color-coded ninja bodies, legs, bandana trails, and `P1–P4` overhead badges.
  - Getting caught in multiplayer bursts only that player and respawns them nearby at their last safe grounded spot with brief invulnerability.
  - Ready-check **`START`** button on every phone auto-starts the game once all joined players tap ready.
  - Pressing **`JUMP`** on a phone closes the in-game lobby modal and resumes play.
  - Toggleable **Bump / Head-Bounce** (`Bump: ON/OFF`) so players can body-block or jump off teammates' heads.
- **Customizable Landscape Phone Controller**
  - Automatically renders in **landscape** (even if held in portrait with rotation lock on).
  - Switch between **default buttons** (with dead-zone spacing to prevent accidental presses) and a **joystick** (`PAD` / `STICK`).
  - **Custom HUD Editor** (`HUD`): drag, resize (`60%–150%`), and adjust opacity (`35%–100%`) independently for `LEFT`, `RIGHT`, `STICK`, and `JUMP`, saved per device in `localStorage`.
  - One-tap **Fullscreen** (`FULL` / `EXIT`) toggle.
  - Targeted **haptic vibration & visual edge-pulse feedback** on death, respawn, power-up pickup, and floor wins.
- **20 Floors & KitKat Heist Theme**
  - **3 beginner tutorial floors** (walk, low hops, platform climbing) with zero hazards, followed by **17 escalating stealth floors**.
  - Floating **KitKat** objective, themed messages, **120-piece confetti**, and a **final podium overlay** ranking `1ST–4TH` with wins and deaths.
  - **Power-ups** on Floor 6+: **`2X` Speed Boost** (6s) and **`G` Ghost Cloak** (5s invisibility from guards & cameras).
  - **Floor Selector** in the lobby and **`◀ F# ▶`** skip controls in the top bar.
- **Difficulty Levels**
  - **`EASY`** · **`NORMAL`** *(default)* · **`HARD`** · **`NIGHTMARE`** (tap `DIFF` on your phone to cycle anytime).
- **Sound**
  - 8 procedurally generated `jsfxr` sound effects powered by the **Web Audio API**, defaulting to **ON** at launch with a top-right mute toggle.

---

## How to Play

1. Open **[https://gameee-seven.vercel.app/](https://gameee-seven.vercel.app/)** on a laptop, desktop, or TV.
2. Wait for the animated intro to finish, then scan the QR code with **1 to 4 phones**.
3. Each player taps **`START`** on their phone — the race begins automatically once everyone is ready.
4. Dodge cameras and patrolling guards, grab power-ups, and be the first to reach the **KitKat** across all **20 floors**!

---

## Run Locally

Because phones cannot open `file://` or `localhost`, serve the folder over HTTP on your local network:

```bash
python3 -m http.server 8000
```

Then open `http://<YOUR_LAN_IP>:8000` on your computer and scan the QR code from phones on the same Wi-Fi.

---

## Project Structure

```text
.
├── index.html   # Page shell, lobby/podium modals, phone controller markup, CDN scripts (mqtt.js, qrcode.js)
├── style.css    # Game layout, lobby/podium UI, matte hardware phone controller, HUD editor styles
├── game.js      # Complete game engine, 20 levels, Web Audio jsfxr sounds, multiplayer & P2P/WSS controller logic
└── README.md
```

---

## Credits

Core game engine, levels 4–20, and procedural sound definitions adapted from **[js13kGames/ninja-vs-evilcorp](https://github.com/js13kGames/ninja-vs-evilcorp)**.
