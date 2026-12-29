# EpiStreet

A 2D fighting game in Java, inspired by **Street Fighter II**, made with **libGDX** for the Epitech *2D Game* project (B-OOP-301).

Two fighters, one screen, two winning rounds: play against a friend on the same computer or against the bot, with the keyboard, the mouse or gamepads.

| Ryu | Chun-Li | Sagat |
|:---:|:---:|:---:|
| ![Ryu](street_fighter/docs/Image/image-1.png) | ![Chun-Li](street_fighter/docs/Image/image-7.png) | ![Sagat](street_fighter/docs/Image/image-4.png) |

## Features
- **2 modes**: 1 vs 1 (local) and 1 vs bot.
- **3 characters**, each with its own normal attacks and **3 special moves** (Hadouken, Shoryuken, Spinning Bird Kick, Tiger Shot…) done with real motions (↓ ↘ → + punch).
- **5 animated arenas**.
- Fighting game rules: hitboxes / hurtboxes per frame, block (high / low), hitstun, knockdown, multi-hit attacks, projectiles that cancel each other, rounds, timer, K.O.
- **Bot** that approaches, attacks, blocks and uses special moves.
- Game logic at a **fixed 60 ticks per second**.
- **Gamepad** support (one per player).
- Pause menu and debug view of the collision boxes (`F1`).

## Run
Requirements: **Java 11+** and **Maven**.

```sh
cd street_fighter
mvn compile exec:java     # play
mvn test                  # unit tests + coverage report: target/site/jacoco/index.html
mvn javadoc:javadoc       # Javadoc: target/reports/apidocs/index.html
```

## Controls
| | Player 1 | Player 2 (1 vs 1) |
|---|---|---|
| Move / jump / crouch | `Z` `Q` `S` `D` (AZERTY) | Arrows |
| Punch / Kick / Heavy | `J` `K` `L` (or mouse clicks) | Numpad `1` `2` `3` |
| Block | Hold back | Hold back |
| Pause / back to menu | `Esc` / `Enter` | |

Against the bot, player 1 can also move with the arrows. Gamepads: D-pad or stick, `X` punch, `A` kick, `B`/`Y`/`RB` heavy, `START` pause.
Full controls and special moves: [combat.md](street_fighter/docs/mechanics/combat.md) and [characters.md](street_fighter/docs/narrative/characters.md).

## Documentation
| Document | Content |
|---|---|
| [Game Design Document](street_fighter/docs/GDD.md) | Vision, modes, gameplay, characters, HUD |
| [UML & design patterns](street_fighter/docs/uml/UML.md) | Class diagrams, patterns, screen flow, fighter states, game tick |
| [Architecture](street_fighter/docs/technical/architecture.md) | Packages, screens, game loop, data-driven characters, tests |
| [Combat](street_fighter/docs/mechanics/combat.md) | Controls, special moves, combat rules, bot |
| [Characters](street_fighter/docs/narrative/characters.md) | Move lists of each character |
| [Screens](street_fighter/docs/logic/Logic_and_job.md) | Navigation between the screens |
| [Tech stack](street_fighter/docs/technical/tech-stack.md) · [Engine choice](street_fighter/docs/adr/001-choice-engine.md) | Libraries, tools, why libGDX |

## Project structure
```
street_fighter/
├── assets/            sprites, maps, interface images
├── data/data_game/    layout of the menu screens (JSON)
├── docs/              GDD, UML, technical documentation
└── src/
    ├── main/java/
    │   ├── launcher/  entry point
    │   ├── game/      Game class and constants
    │   ├── screen/    menus, fight screen, match rules, HUD
    │   ├── entity/    fighters, characters, animations, projectiles, bot
    │   ├── control/   keyboard bindings, inputs, special move motions
    │   └── module/    JSON configuration, animated backgrounds
    └── test/java/     unit tests (JUnit 5 + Mockito)
```
