package game;

import com.badlogic.gdx.Game;

/** Entry point of the game: owns the screens and starts on the start screen. */
public class MyGame extends Game {

    /**
     * Creates the game; the first screen is opened in {@link #create()}.
     */
    public MyGame() {
    }

    /** Called once by libGDX when the window is ready: shows the start screen. */
    @Override
    public void create() {
        setScreen(new screen.StartScreen(this));
    }

    /** Nothing to release here: each screen disposes of its own resources. */
    @Override
    public void dispose() {
    }
}
