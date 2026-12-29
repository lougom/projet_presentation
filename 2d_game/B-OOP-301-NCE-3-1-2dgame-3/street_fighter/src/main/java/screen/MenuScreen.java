package screen;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.ScreenAdapter;
import com.badlogic.gdx.graphics.GL20;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.Batch;
import com.badlogic.gdx.scenes.scene2d.Stage;
import com.badlogic.gdx.utils.Array;
import com.badlogic.gdx.utils.viewport.FitViewport;

import game.MyGame;

/**
 * Base class of the menu screens (title, lobby, character and map selection).
 * <p>
 * It holds what every menu shares: the game, the source of the configuration,
 * a scene2d {@link Stage} in a {@link FitViewport}, and the textures to release.
 * {@link #render(float)} is a <b>template method</b>: it always runs the same
 * steps and lets each screen fill two of them, {@link #handleInput()} and
 * {@link #drawBackground(Batch, float)}.
 * </p>
 *
 * @see StartScreen
 * @see LobbyScreen
 * @see SelectCharacterVersusScreen
 * @see SelectCharacterBotScreen
 * @see SelectMapScreen
 */
public abstract class MenuScreen extends ScreenAdapter {

    /** The main game instance, used to switch between screens. */
    protected final MyGame game;

    /** Where the configuration of the screen is read. */
    protected final ScreenUtil.DataSource source;

    /** The scene2d stage holding the UI actors, created by {@link #createStage(float, float)}. */
    protected Stage stage;

    /** Virtual width of the viewport, in world units. */
    protected float width;

    /** Virtual height of the viewport, in world units. */
    protected float height;

    /** The textures owned by this screen, released in {@link #hide()}. */
    protected final Array<Texture> textures = new Array<>();

    /** Elapsed time since the screen was shown, in seconds (for the animated backgrounds). */
    protected float stateTime;

    /**
     * Creates the menu. No resource is loaded here; loading is done in {@link #show()}.
     *
     * @param game   the main game instance, used to change the current screen
     * @param source where the configuration of the screen is read
     */
    protected MenuScreen(MyGame game, ScreenUtil.DataSource source) {
        this.game = game;
        this.source = source;
    }

    /**
     * Creates the stage in a viewport of the given size and makes it receive the inputs.
     *
     * @param width  the virtual width, in world units
     * @param height the virtual height, in world units
     */
    protected void createStage(float width, float height) {
        this.width = width;
        this.height = height;
        stage = new Stage(new FitViewport(width, height));
        Gdx.input.setInputProcessor(stage);
    }

    /**
     * Loads a texture and keeps it so it is released in {@link #hide()}.
     *
     * @param path the path of the image, relative to the assets root
     * @return the loaded texture
     */
    protected Texture loadTexture(String path) {
        Texture t = new Texture(Gdx.files.internal(path));
        textures.add(t);
        return t;
    }

    /**
     * Reads the keyboard keys of the screen (for example ESCAPE to go back).
     * Called at the start of each frame. Does nothing by default.
     */
    protected void handleInput() {
    }

    /**
     * Draws the background, under the stage. Does nothing by default.
     *
     * @param batch     the batch to draw with, already begun
     * @param stateTime elapsed time since the screen was shown, in seconds
     */
    protected void drawBackground(Batch batch, float stateTime) {
    }

    /**
     * Renders the screen. Called every frame.
     * <p>
     * Reads the keys, clears the display, draws the background, then updates
     * and draws the stage. Stops as soon as the screen was changed, because its
     * resources are then already released.
     * </p>
     *
     * @param delta time in seconds since the last frame
     */
    @Override
    public final void render(float delta) {
        handleInput();
        if (game.getScreen() != this)
            return; // the screen was changed and its resources released

        stateTime += delta;
        Gdx.gl.glClearColor(0, 0, 0, 1);
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT);

        stage.getViewport().apply();
        Batch batch = stage.getBatch();
        batch.setProjectionMatrix(stage.getCamera().combined);
        batch.begin();
        batch.setColor(1, 1, 1, 1);
        drawBackground(batch, stateTime);
        batch.end();

        stage.act(delta);
        if (game.getScreen() != this)
            return; // the screen was changed and its resources released
        stage.draw();
    }

    /**
     * Called when the window is resized: updates the viewport so the content
     * keeps its aspect ratio, and re-centers the camera.
     *
     * @param width  the new window width, in pixels
     * @param height the new window height, in pixels
     */
    @Override
    public void resize(int width, int height) {
        stage.getViewport().update(width, height, true);
    }

    /**
     * Called when this screen is no longer the current screen: releases the
     * stage and every texture of {@link #textures}.
     */
    @Override
    public void hide() {
        stage.dispose();
        for (Texture t : textures)
            t.dispose();
        textures.clear();
    }
}
