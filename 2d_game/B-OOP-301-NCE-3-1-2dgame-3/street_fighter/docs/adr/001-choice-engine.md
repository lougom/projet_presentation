# ADR 001: Choice of Game Engine

## Status
Accepted (revised: JavaFX was the first choice, replaced by libGDX)

## Context
The project requires a 2D game engine capable of handling sprite-based animations, user input for real-time combat (keyboard and gamepad), and a simple user interface for menus and character selection.

## Decision
We use **libGDX** (1.12.1) with the **LWJGL3** desktop backend.

## Alternatives Considered
- **JavaFX**: first choice, for its fast UI development with FXML. Dropped because it is not a game engine: no real game loop, no sprite batch, no gamepad support.
- **Swing**: outdated and without hardware acceleration.
- **Unity/Unreal**: too heavy for the scope of this project and would require switching languages (C#/C++).

## Consequences
- **Pros**: fast sprite rendering (`SpriteBatch`), game loop and screens (`Game` / `ScreenAdapter`), keyboard and gamepad input (`gdx-controllers`), viewports that keep the 800×600 ratio, menus with `scene2d` (`Stage`, `Image`).
- **Cons**: more boilerplate than JavaFX for menus; no built-in physics or fighting game logic, so collisions, hitboxes and the fixed-tick loop are written by hand (see [../technical/architecture.md](../technical/architecture.md)).
