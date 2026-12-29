package screen;

import module.AnimatedBackground;
import java.util.Map;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.Batch;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.scenes.scene2d.InputEvent;
import com.badlogic.gdx.scenes.scene2d.ui.ImageButton;
import com.badlogic.gdx.scenes.scene2d.ui.Table;
import com.badlogic.gdx.scenes.scene2d.utils.ClickListener;
import com.badlogic.gdx.scenes.scene2d.utils.TextureRegionDrawable;

import game.MyGame;

/**
 * The start (title) screen of the game.
 * <p>
 * This screen is the first one displayed when the game is launched. It shows
 * a looping animated background built from a sequence of PNG frames, and a
 * single "start" button. Clicking the button switches to the
 * {@link LobbyScreen}.
 * </p>
 * <p>
 * All the textures loaded by this screen are owned by it and are released
 * in {@link MenuScreen#hide()}.
 * </p>
 *
 * @see LobbyScreen
 * @see MyGame
 */
public class StartScreen extends MenuScreen {

    /**
     * The values read from the configuration of the title screen, with their
     * defaults. Reading them does not need OpenGL, so it can be tested alone.
     */
    static final class Config {
        /** Virtual size of the screen. */
        final float width, height;
        /** Folder of the title screen images. */
        final String path;
        /** Size and margins of the start button. */
        final float buttonW, buttonH, padTop, padRight;

        /**
         * Reads the configuration.
         *
         * @param data the configuration of {@code "StartScreen"} (may be {@code null})
         */
        Config(Map<String, Object> data) {
            width = ScreenUtil.getFloat(data, "WIDTH", 800f);
            height = ScreenUtil.getFloat(data, "HEIGHT", 600f);
            path = ScreenUtil.getString(data, "PATH", "assets/UI/start/");

            Map<String, Object> btn = ScreenUtil.getMap(data, "button");
            buttonW = ScreenUtil.getFloat(btn, "width", 200f);
            buttonH = ScreenUtil.getFloat(btn, "height", 100f);
            padTop = ScreenUtil.getFloat(btn, "padTop", 180f);
            padRight = ScreenUtil.getFloat(btn, "padRight", 30f);
        }
    }

    /** The animated background (loop over the loaded frames). */
    AnimatedBackground fond = new AnimatedBackground();

    /**
     * Creates the start screen.
     * <p>
     * No resource is loaded here; loading is deferred to {@link #show()}.
     * </p>
     *
     * @param game the main game instance, used to change the current screen
     */
    public StartScreen(MyGame game) {
        this(game, ScreenUtil.defaultDataSource());
    }

    /**
     * Creates the start screen with a given source of configuration (used by the tests).
     *
     * @param game   the main game instance, used to change the current screen
     * @param source where the configuration of the screen is read
     */
    StartScreen(MyGame game, ScreenUtil.DataSource source) {
        super(game, source);
    }

    /** Switches to the {@link LobbyScreen}. Called when the start button is clicked. */
    void demarrer() {
        game.setScreen(new LobbyScreen(game));
    }

    /**
     * Called when this screen becomes the current screen.
     * <p>
     * Creates the stage, loads the background animation frames and the button
     * textures, builds the start button and lays it out in a {@link Table}.
     * Clicking the button opens the {@link LobbyScreen}.
     * </p>
     */
    @Override
    public void show() {
        Config cfg = new Config(source.getData("StartScreen"));
        createStage(cfg.width, cfg.height);
        fond.chargerAnimation(cfg.path + "background", textures);
        Texture texBouton = loadTexture(cfg.path + "button.png");
        Texture texBoutonBg = loadTexture(cfg.path + "button_bg.png");

        ImageButton.ImageButtonStyle style = new ImageButton.ImageButtonStyle();
        style.up = new TextureRegionDrawable(new TextureRegion(texBouton));
        style.down = new TextureRegionDrawable(new TextureRegion(texBoutonBg));

        ImageButton bouton = new ImageButton(style);
        bouton.addListener(new ClickListener() {
            /**
             * Switches to the {@link LobbyScreen} when the button is clicked.
             *
             * @param event the input event
             * @param x     the x coordinate of the click, relative to the button
             * @param y     the y coordinate of the click, relative to the button
             */
            @Override
            public void clicked(InputEvent event, float x, float y) {
                demarrer();
            }
        });

        Table table = new Table();
        table.setFillParent(true);
        table.add(bouton).size(cfg.buttonW, cfg.buttonH).padTop(cfg.padTop).padRight(cfg.padRight);
        stage.addActor(table);
    }

    /**
     * Draws the current frame of the animated background over the whole viewport.
     *
     * @param batch     the batch to draw with, already begun
     * @param stateTime elapsed time since the screen was shown, in seconds
     */
    @Override
    protected void drawBackground(Batch batch, float stateTime) {
        batch.draw(fond.getKeyFrame(stateTime), 0, 0, width, height);
    }
}
