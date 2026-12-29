# Architecture
High-level technical architecture of the project. Class diagrams: [../uml/UML.md](../uml/UML.md).

## 1. Packages
| Package | Content |
|---|---|
| `launcher` | `Launcher`: entry point, opens the 800×600 "EpiStreet" window (LWJGL3, 60 FPS) |
| `game` | `MyGame` (the libGDX `Game`, starts on `StartScreen`) and `Constantes` (every tuning value of the game) |
| `screen` | The screens (`MenuScreen` and its sub-classes `StartScreen`, `LobbyScreen`, `SelectCharacterScreen` → `SelectCharacterVersusScreen` / `SelectCharacterBotScreen`, `SelectMapScreen`; and `FightScreen`), the match logic (`Match`), the HUD (`FightHud`), the animated map (`MapBackground`) and helpers (`ScreenUtil`) |
| `entity` | Fighters (`Fighter` + `FighterCombat`, `FighterSpecials`, `FighterRenderer`), `CharacterData`, `Animation`, `Projectile`, and the two controllers `Player` and `Bot` |
| `control` | Inputs: `ActionManager` (key bindings), `InputState` (commands of one tick), `MotionBuffer` (special move motions), `FighterController` (interface) |
| `module` | `GameData` (singleton reading the screen JSON files) and `AnimatedBackground` (animated menu backgrounds) |

## 2. Screens
```
ScreenAdapter (libGDX)
├── FightScreen
└── MenuScreen (abstract)                  stage, textures, render(), resize(), hide()
    ├── StartScreen
    ├── LobbyScreen
    ├── SelectMapScreen
    └── SelectCharacterScreen (abstract)   sprite sheets, character list, previews, ESC → lobby
        ├── SelectCharacterVersusScreen    two players
        └── SelectCharacterBotScreen       one player, random bot
```
- `MenuScreen.render()` is a **template method** (final): it reads the keys (`handleInput()`), clears the screen, draws the background (`drawBackground()`), then updates and draws the stage. Each menu only overrides the steps it needs. `hide()` releases the stage and every texture loaded with `loadTexture()`.
- `SelectCharacterScreen` holds everything the two character selections share; the sub-classes only say how many players choose (`onCharactersListed()`), which buttons they show and where the validation goes.

Each screen changes screen with `game.setScreen(...)`. There is no screen manager: each screen creates the next one and passes it what it needs (character indexes, versus mode, map name). Navigation flow: [../logic/Logic_and_job.md](../logic/Logic_and_job.md).

The menu screens read their layout (positions, sizes, image paths) from `data/data_game/<ScreenName>.json` through `ScreenUtil.DataSource`. By default this source is the `GameData` singleton; the tests give their own source instead.

## 3. Game loop (fight)
- `FightScreen.render(delta)` handles the screen keys (pause, debug, back to the lobby), then calls `Match.update(delta)`.
- `Match` runs the game logic at a **fixed rate of 60 ticks per second** (`TICKS_PAR_SECONDE`): the time is added to an accumulator and one `tick()` is played for each 1/60 s. The frame time is capped (`DELTA_MAX`) so the game does not jump after a freeze.
- One tick:
  1. each `FighterController` gives an `InputState` (`Player` reads keyboard + gamepad, `Bot` decides alone);
  2. each `Fighter` updates its state, physics and animation;
  3. the fighters are pushed apart (`Fighter.separate`), attacks are checked (`checkHit`);
  4. new projectiles are collected and moved, and hit the opponent (`hitBy`);
  5. the round ends on a KO or when the timer reaches 0.
- Then the map, the fighters, the projectiles and the HUD are drawn in a `FitViewport` of 800×600.

## 4. Fighters
- `Fighter` is a state machine (`IDLE`, `WALK`, `CROUCH`, `JUMP`, `ATTACK`, `HITSTUN`, `BLOCKSTUN`, `KNOCKDOWN`, `KO`, `WIN`).
- Its work is split in package classes: `FighterCombat` (hitboxes, damage, block, push), `FighterSpecials` (special move detection and projectile launch), `FighterRenderer` (drawing and debug boxes).
- A fighter is controlled through the `FighterController` interface, so the same `Fighter` works for player 1, player 2 or the bot.

## 5. Data-driven characters
A character is a folder `assets/sprites/<name>/` containing a sprite sheet and `<name>_actions.v2.json`. `CharacterData` reads this file:
- stats (`maxHealth`, walk speed, gravity, jump…),
- every animation with its frames, pivot, hurtbox / hitbox, damage, hitstun, hit type (high / low), knockdown and number of hits,
- the `moves` table (button + position → animation),
- the special moves (`input.motion`) and their projectiles.

The public constructor `CharacterData(String folder)` reads the files and the sprite sheet; a package constructor `CharacterData(folder, root, atlas, texture)` takes them already read, so the tests load the real JSON files with a fake texture.

Adding a character: add its folder in `assets/sprites/`, register its actions file in the `ACTIONS` table of `CharacterData` (an unknown folder falls back to Ryu), and add its picture to `assets/UI/Selection_of_characters/Picture_characters/characters.json`. The selection screens and `FightScreen` list the folders in alphabetical order.

## 6. Maps
A map is a folder `assets/maps/<map>/` containing numbered frames. `MapBackground` plays them in a loop; the duration of each frame is written in the file name (`frame_0_delay-0.1s.gif`).

## 7. Tests and coverage
- Unit tests are in `src/test/java`, one `*Try` class per class (JUnit 5 + Mockito). `mvn test` runs them and writes the JaCoCo coverage report in `target/site/jacoco/index.html`.
- The classes that use libGDX take their resources through small interfaces (`FightHud.ResourceLoader`, `AnimatedBackground.FileLoader`, `ScreenUtil.DataSource`) or a package constructor (`Match`, `CharacterData`), so the logic is tested without a window.
- `CharacterDataFilesTry` loads the real files of every character and checks that every move, special move and projectile exists.
- The parts that need a real window (OpenGL textures, `Launcher`, `MyGame`) are not covered by the unit tests: they are checked by playing.
