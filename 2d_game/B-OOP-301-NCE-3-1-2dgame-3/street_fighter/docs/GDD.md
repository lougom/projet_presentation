# Game Design Document - EpiStreet

## 1. Vision
### 1.1 High Concept
A faithful reproduction of the classic Street Fighter atmosphere and core gameplay, focusing on intense close-quarters combat. While maintaining the spirit of the original, the game introduces a revamped set of ranged attacks and special moves to differentiate the combat experience.

### 1.2 Core Pillars
- **Authentic Atmosphere**: Capturing the visual essence of traditional arcade fighting games (pixel-art sprites, animated arenas, arcade HUD).
- **Close-Quarter Intensity**: Prioritizing high-impact, fast-paced melee combat.
- **Innovative Ranged Combat**: Redefining distance-based attacks to provide a fresh tactical layer compared to the original source material.

### 1.3 Target
- **Platform**: desktop (Windows / Linux / macOS), 800×600 window that keeps its ratio when resized.
- **Players**: 1 (against the bot) or 2 on the same computer.
- **Session**: one match lasts a few minutes (2 winning rounds).
- **Story**: see [narrative/synopsis.md](narrative/synopsis.md).

## 2. Scope
### 2.1 Game Modes
- **Local 1v1**: Competitive head-to-head combat between two players on the same machine (keyboard shared, or one gamepad each).
- **Player vs AI**: Single-player mode where the user fights against an artificial intelligence (the bot gets a random character).

### 2.2 Arenas
- **5 animated maps** (`assets/maps/map01_animated` to `map05_animated`), chosen in the map selection screen.
- Static screen, no scrolling: the fighters are kept between two invisible walls.

### 2.3 Progression
- **No Leveling System**: The game focuses on pure skill and combat execution without experience points or character levels.
- The tournament, money and unlocks described in [mechanics/progression.md](mechanics/progression.md) are planned, not implemented.

## 3. Gameplay
### 3.1 View and perspective
- **2D side view**, like Street Fighter II: the two fighters face each other on the same plane and always turn towards the opponent.

### 3.2 Core loop
1. Choose a mode (1vs1 or against the bot).
2. Choose a character (and the second player chooses too, in 1vs1).
3. Choose an arena.
4. Fight: 2 winning rounds, each round ends by K.O. or when the time runs out.
5. See the result, then go back to the lobby.

### 3.3 Actions of a fighter
| Action | Effect |
|---|---|
| Walk forward / back | Move on the ground |
| Jump (neutral, forward, back) | Jump over attacks and projectiles, attack from the air |
| Crouch | Avoid high attacks, do low attacks |
| Punch / Kick / Heavy | 3 attack buttons; the move depends on the position (standing, crouching, air) and on the character |
| Block | Hold back: no damage, pushed back. Low attacks must be blocked crouching |
| Special moves | A direction motion + a button (fireballs, uppercuts, spinning kicks…) |

Full rules (hitstun, knockdown, multi-hit, projectiles, rounds): [mechanics/combat.md](mechanics/combat.md).

### 3.4 Interactions
- **Between fighters**: collision detection with **hitboxes** (zone that hits) and **hurtboxes** (zone that can be hit) read for each animation frame; a **pushbox** stops the fighters from passing through each other.
- **Projectiles**: fly straight, hit or are blocked, and two projectiles that touch cancel each other.
- **Environment**: walls on both sides of the screen and the floor.

### 3.5 Time management
- The game logic runs at a **fixed 60 ticks per second**, whatever the speed of the computer: every animation and timing (hitstun, special move window) is counted in ticks.
- Each round has a timer; a pause menu freezes the match.

### 3.6 Artificial intelligence
The bot ([mechanics/combat.md § 4.5](mechanics/combat.md)) reacts to the distance and to the player's attacks: it walks or jumps in when far, attacks when close, blocks some attacks and sometimes uses a special move. It uses the same `Fighter` and rules as the player.

### 3.7 Controls
Keyboard (both players can share it), mouse for player 1, and gamepads (one per player). Full table: [mechanics/combat.md § 3](mechanics/combat.md#3-controls).

## 4. Characters
### 4.1 Roster
- **Planned**: 5 characters. **Implemented**: 3 (ryu, chunli, sagat).
- **Featured Character**: ryu (Karate specialist, default character).

### 4.2 Playable characters and moves
| Character | Style | Health | Specials |
|---|---|---|---|
| **ryu** | Balanced karate | 100 | Hadouken, Shoryuken, Tatsumaki Senpukyaku |
| **chunli** | Fast, mobile | 95 | Kikoken, Lightning Legs, Spinning Bird Kick |
| **sagat** | Heavy hitter | 100 | Tiger Shot, Ground Tiger Shot, Tiger Uppercut |

Descriptions and full move lists: [narrative/characters.md](narrative/characters.md).

## 5. Screens and interface
### 5.1 Screens
Title → Lobby (mode) → Character selection → Map selection → Fight (pause, end of match) → Lobby. Details: [logic/Logic_and_job.md](logic/Logic_and_job.md).

### 5.2 HUD (during the fight)
- Two **health bars** at the top (green, yellow under 50 %, red under 25 %).
- The **names** of the characters and one star per round won.
- The **timer** and the **round number** in the middle.
- Messages: "ROUND n", "FIGHT !", K.O. image, "TIME", Win / Lose (or "PLAYER 1 / PLAYER 2" in versus), "DRAW".
- **Pause** menu over the darkened game, with the keys to resume or quit.
- **Debug** view (`F1`): shows the hitboxes, hurtboxes and pushboxes.

## 6. Art and audio
- **Art**: retro pixel art, see [art-direction/style-guide.md](art-direction/style-guide.md). Sprites are scaled ×2 without smoothing.
- **Audio**: none yet (no music, no sound effects).

## 7. Out of scope / next steps
- Energy bar and parry ([mechanics/combat.md § 2](mechanics/combat.md)).
- Tournament mode, money, unlocks ([mechanics/progression.md](mechanics/progression.md), [mechanics/economy.md](mechanics/economy.md)).
- Settings screen (audio, video, key remapping) and save system ([adr/002-save-system.md](adr/002-save-system.md)).
- Two more characters, sounds and music.

## 8. Technical documentation
- Screens and navigation: [logic/Logic_and_job.md](logic/Logic_and_job.md)
- Architecture: [technical/architecture.md](technical/architecture.md) · Tech stack: [technical/tech-stack.md](technical/tech-stack.md)
- Engine choice: [adr/001-choice-engine.md](adr/001-choice-engine.md)
- UML diagrams and design patterns: [uml/UML.md](uml/UML.md)
