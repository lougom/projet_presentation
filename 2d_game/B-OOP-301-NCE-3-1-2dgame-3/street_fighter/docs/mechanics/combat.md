# Combat Mechanics

## 1. Basic Actions
### 1.1 Movement & Defense
- **Crouching**: Players can crouch to dodge high attacks (specifically kicks).
- **Blocking/Parrying**: Players can block punches. This action consumes a portion of the character's energy.

### 1.2 Attacks
- **Basic Attacks**:
    - **Kicks**: Standard leg-based strikes.
    - **Punches**: Standard arm-based strikes.
- **Special Attacks**: Powerful moves that require specific inputs or energy.

## 2. Advanced Combat
### 2.1 Combo System
Executing specific sequences of attacks allows players to trigger powerful special moves.

### 2.2 Energy System
- **Purpose**: Energy is required to perform certain punches and to execute dodge/evasion maneuvers.
- **Regeneration**:
    - **Standard**: Most characters' energy bars recharge automatically over time.
    - **Active Gain**: At least one character does not regenerate energy passively; instead, they must land hits on the enemy to build up their energy reserve.
- **Consumption**: Blocking and special attacks deplete the energy reserve.

### 2.3 Projectiles & Special Effects
Certain combos enable the launch of projectiles, such as:
- **Energy Orbs**: Fast-moving spheres of energy (similar to "Hadoken").
- **Fireballs**: Explosive projectiles.
- **Rocks**: Heavy, slow-moving projectiles for high impact.

## 3. Controls
The keys are read by their **position** on the keyboard (LWJGL3 backend): on an AZERTY keyboard, moving is done with **Z Q S D**.

### 3.1 Player 1
| Action | Keyboard | Mouse | Gamepad 1 |
|---|---|---|---|
| Move left / right | `Q` / `D` (+ `←` / `→` in mode 1vsBot) | | D-pad or left stick |
| Jump | `Z` (+ `↑` in mode 1vsBot); with left / right: jump backward / forward | | D-pad / stick up |
| Crouch | `S` (+ `↓` in mode 1vsBot) | | D-pad / stick down |
| Punch | `J` | Left click | `X` (Xbox) / `□` |
| Kick | `K` | Right click | `A` (Xbox) / `✕` |
| Heavy | `L` | | `B`, `Y` or `RB` / `○`, `△`, `R1` |

### 3.2 Player 2 (mode 1vs1)
| Action | Keyboard | Gamepad 2 |
|---|---|---|
| Move / jump / crouch | `←` `→` `↑` `↓` | D-pad or left stick |
| Punch | numpad `1` | `X` / `□` |
| Kick | numpad `2` | `A` / `✕` |
| Heavy | numpad `3` | `B`, `Y` or `RB` |

In mode 1vs1 the mouse only controls player 1, and the arrows belong to player 2.

### 3.3 Common
| Action | Keyboard | Gamepad (any) |
|---|---|---|
| Block | Hold the direction **away** from the opponent (crouch at the same time for low attacks) | same |
| Pause / resume | `Esc` | START |
| Back to the lobby (in pause) | `Enter` | BACK / SELECT |
| Back to the lobby (end of the match) | `Enter` | START or BACK |
| Show the collision boxes (debug) | `F1` | |

The gamepads are numbered in the order they are plugged (first = player 1). The stick has a dead zone of 0.5 (`ZONE_MORTE_MANETTE`).

Keyboard bindings: `src/main/java/control/ActionManager.java`. Gamepad: `src/main/java/entity/Player.java`. Pause and lobby keys: `src/main/java/screen/FightScreen.java`.

## 4. Current Implementation
### 4.1 Normal attacks
Each character has **its own** attacks: the 3 buttons (punch, kick, heavy) give a different move depending on the position (standing, crouching, in the air) and on the character. The table is the `moves` entry of each `assets/sprites/<character>/<character>_actions.v2.json` file (see [characters.md](../narrative/characters.md) for each character's moves).

### 4.2 Special moves
A special move is a **motion** of the directions followed by a button, done in about 1/2 second. On a keyboard the diagonal in the middle may be skipped (`S` then `D` works for ↓ ↘ →), and other directions in between are allowed. The motions are written in numpad notation, **relative to the facing** (6 = towards the opponent):

```
7 8 9      ↖ ↑ ↗
4 5 6  =   ← · →     (character facing right)
1 2 3      ↙ ↓ ↘
```

| Motion | Directions (facing right) | Keyboard (facing right) | Name |
|---|---|---|---|
| `236` | ↓ ↘ → | `S` → `S`+`D` → `D` | Quarter circle forward |
| `214` | ↓ ↙ ← | `S` → `S`+`Q` → `Q` | Quarter circle back |
| `623` | → ↓ ↘ | `D` → `S` → `S`+`D` | Dragon punch |

Then press the button: "Punch" in a special means **Punch or Heavy** (`J` or `L`), "Kick" means `K`. When the character faces left, swap `Q` and `D`. The numbers are only a notation: the numpad keys are not used. The special moves are read from the actions of category `special` that have an `input.motion` in the character's file. The bot also uses them.

### 4.3 Hits, blocks and projectiles
- **Block**: hold back. *Low* attacks (sweeps) must be blocked crouching. A blocked hit deals no damage but pushes back.
- **Hit**: removes health and stuns the defender for a short time (`hitstun`).
- **Knockdown**: some attacks (sweep, Shoryuken, Tatsumaki, Spinning Bird Kick) knock the opponent down; they get up on their own.
- **Multi-hit**: some specials touch several times (Tatsumaki, Lightning Legs, Spinning Bird Kick).
- **Projectiles** (Hadouken, Kikoken, Tiger Shot): they fly straight, can be blocked, and two projectiles that touch cancel each other.

### 4.4 Rounds
- A match is played in **2 winning rounds** (3 rounds max). A round can be a draw (same health at the end of the timer); after 3 rounds the fighter with the most round wins takes the match, or it is a **draw** if they are equal.
- Each round starts with an intro ("ROUND n" then "FIGHT !").
- A round ends by **KO** (health at 0) or when the timer (300 s) runs out: "TIME", the fighter with the most health wins.
- Health is shown as a bar at the top of the screen: green, yellow under 50 %, red under 25 %. The names, round wins, timer and round number are shown under / between the bars.

### 4.5 Bot (mode 1vsBot)
The bot takes a decision every ~1/2 second (`ATTENTE_BOT` ticks): sometimes a random special move (15 %), blocking when the player attacks close to it (45 %), walking or jumping towards the player when far, random punch / kick / heavy (standing or crouching) when close. The values are in `Constantes` (`*_BOT`).

> The energy system and the parry described in section 2 are not implemented yet.
