# Game Design Document - Screen Logic & Workflow

This document defines the business logic and the navigation flow between the different game screens.

## Screen Navigation Flow

The following diagram represents the state machine of the user interface, as implemented.

```mermaid
graph TD
    START((StartScreen)) --> Lobby[LobbyScreen<br/>mode 1vs1 or 1vsBot]
    Lobby --> Select1v1[SelectCharacterVersusScreen]
    Lobby --> SelectBot[SelectCharacterBotScreen]
    Select1v1 --> SelectMapScreen[SelectMapScreen]
    SelectBot --> SelectMapScreen
    Select1v1 -->|back| Lobby
    SelectBot -->|back| Lobby
    SelectMapScreen -->|back| Select1v1
    SelectMapScreen -->|back| SelectBot
    SelectMapScreen --> Fight[FightScreen<br/>combat, pause, end of match]
    Fight -->|end of match or quit from pause| Lobby
```

## Screens

| Class | Description |
| :--- | :--- |
| `StartScreen` | Title screen with an animated background; the start button goes to the lobby |
| `LobbyScreen` | Choice of the mode: **1vs1** (two players) or **1vsBot** |
| `SelectCharacterVersusScreen` | Player 1 and player 2 each choose a character with arrows |
| `SelectCharacterBotScreen` | The player chooses a character; the bot gets a random **other** character |
| `SelectMapScreen` | Choice of the arena among the folders of `assets/maps/`, with an animated preview |
| `FightScreen` | The combat (2 winning rounds). Also shows the pause menu and the end of match result |

## Business Rules

- **Navigation**: there is no screen manager. Each screen creates the next one with `game.setScreen(new ...)` (`game` is the `MyGame` instance).
- **Passing the choices**: the selections are not stored in a global state; they are passed in the constructors: character indexes (`p1Index`, `p2Index`) and `versus` from the selection screen to `SelectMapScreen`, then with the map name to `FightScreen`.
- **Character indexes**: they are positions in the alphabetical list of the folders of `assets/sprites/`.
- **Back**: `Esc` in a character selection goes back to the lobby; in the map selection it goes back to the character selection of the current mode.
- **Pause**: `Esc` (or START on a gamepad) pauses / resumes. In pause, `Enter` (or BACK) goes back to the lobby.
- **End of match**: the end screen is drawn by `FightScreen` itself (Win / Lose, or "PLAYER 1" / "PLAYER 2" in versus). `Enter` or START goes back to the lobby.
- **Configuration**: the layout of each menu screen is read from `data/data_game/<ScreenName>.json`.

## Not implemented yet

- **Settings** screen (audio, video, controls): images exist in `assets/UI/settings` but there is no screen.
- **Separate End Game** screen: replaced by the end of match drawn in `FightScreen`.
