package screen;

import game.MyGame;
import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.Batch;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.scenes.scene2d.InputEvent;
import com.badlogic.gdx.scenes.scene2d.ui.ImageButton;
import com.badlogic.gdx.scenes.scene2d.ui.Table;
import com.badlogic.gdx.scenes.scene2d.utils.ClickListener;
import com.badlogic.gdx.scenes.scene2d.utils.TextureRegionDrawable;
import java.util.Map;

/**
 * The lobby (main menu) screen of the game.
 * <p>
 * This screen is displayed after the {@link StartScreen}. It shows a static
 * background image and a vertical menu made of three image buttons:
 * </p>
 * <ul>
 *   <li><b>Versus</b> - opens the {@link SelectCharacterVersusScreen} (two players);</li>
 *   <li><b>Arcade</b> - opens the {@link SelectCharacterBotScreen} (against the bot);</li>
 *   <li><b>Quit</b> - closes the application.</li>
 * </ul>
 * <p>
 * The button images are cut out of two shared sprite sheets (one for the
 * normal state, one for the pressed state). All textures loaded by this
 * screen are owned by it and are released in {@link MenuScreen#hide()}.
 * </p>
 *
 * @see StartScreen
 * @see MyGame
 */
public class LobbyScreen extends MenuScreen {

    /**
     * The values read from the configuration of the lobby, with their defaults.
     * Reading them does not need OpenGL, so it can be tested alone.
     */
    static final class Config {
        /** Virtual size of the screen. */
        final float width, height;
        /** Folder of the lobby images. */
        final String path;
        /** Scale of the buttons, space between them and margins of the menu. */
        final float scale, espace, padTop, padLeft;
        /** Size of each button, before the scale. */
        final float versusW, versusH, arcadeW, arcadeH, quitW, quitH;

        /**
         * Reads the configuration.
         *
         * @param data the configuration of {@code "LobbyScreen"} (may be {@code null})
         */
        Config(Map<String, Object> data) {
            width = ScreenUtil.getFloat(data, "WIDTH", 800f);
            height = ScreenUtil.getFloat(data, "HEIGHT", 600f);
            path = ScreenUtil.getString(data, "PATH", "assets/UI/lobby/");

            Map<String, Object> btn = ScreenUtil.getMap(data, "buttons");
            scale = ScreenUtil.getFloat(btn, "scale", 0.6f);
            espace = ScreenUtil.getFloat(btn, "espace", 50f);
            padTop = ScreenUtil.getFloat(btn, "padTop", 100f);
            padLeft = ScreenUtil.getFloat(btn, "padLeft", 100f);

            Map<String, Object> versus = ScreenUtil.getMap(btn, "Versus");
            versusW = ScreenUtil.getFloat(versus, "width", 380f);
            versusH = ScreenUtil.getFloat(versus, "height", 135f);

            Map<String, Object> arcade = ScreenUtil.getMap(btn, "Arcade");
            arcadeW = ScreenUtil.getFloat(arcade, "width", 380f);
            arcadeH = ScreenUtil.getFloat(arcade, "height", 85f);

            Map<String, Object> quit = ScreenUtil.getMap(btn, "Quit");
            quitW = ScreenUtil.getFloat(quit, "width", 230f);
            quitH = ScreenUtil.getFloat(quit, "height", 95f);
        }
    }

    /** The static background texture of the lobby. */
    private Texture bg;

    /**
     * Creates the lobby screen.
     * <p>
     * No resource is loaded here; loading is deferred to {@link #show()}.
     * </p>
     *
     * @param game the main game instance, used to change the current screen
     */
    public LobbyScreen(MyGame game) {
        this(game, ScreenUtil.defaultDataSource());
    }

    /**
     * Creates the lobby screen with a given source of configuration (used by the tests).
     *
     * @param game   the main game instance, used to change the current screen
     * @param source where the configuration of the screen is read
     */
    LobbyScreen(MyGame game, ScreenUtil.DataSource source) {
        super(game, source);
    }

    // --- ACTIONS DES BOUTONS ---

    /** Opens the character selection of the 1 vs 1 mode. */
    void ouvrirVersus() {
        game.setScreen(new SelectCharacterVersusScreen(game));
    }

    /** Opens the character selection of the mode against the bot. */
    void ouvrirArcade() {
        game.setScreen(new SelectCharacterBotScreen(game));
    }

    /** Closes the application. */
    void quitter() {
        Gdx.app.exit();
    }

    /**
     * Called when this screen becomes the current screen.
     * <p>
     * Creates the stage, loads the background
     * and the button sprite sheets, extracts each button image as a
     * {@link TextureRegion}, builds the three buttons and attaches their click
     * listeners. The buttons are then laid out in a {@link Table} aligned to
     * the top-left corner of the screen, and the stage is registered as the
     * input processor.
     * </p>
     */
    @Override
    public void show() {
        Config cfg = new Config(source.getData("LobbyScreen"));
        createStage(cfg.width, cfg.height);

        bg = loadTexture(cfg.path + "Main_menu_Bg.png");

        Texture texButton = loadTexture(cfg.path + "Boutton.png");
        TextureRegion versus = new TextureRegion(texButton, 810, 198, 340, 135);
        TextureRegion arcade = new TextureRegion(texButton, 810, 395, 340, 85);
        TextureRegion quit = new TextureRegion(texButton, 865, 715, 205, 95);

        Texture texButtonBg = loadTexture(cfg.path + "Boutton_BG.png");
        TextureRegion versusBg = new TextureRegion(texButtonBg, 810, 198, 340, 135);
        TextureRegion arcadeBg = new TextureRegion(texButtonBg, 810, 395, 340, 85);
        TextureRegion quitBg = new TextureRegion(texButtonBg, 865, 715, 205, 95);

        ImageButton btnVersus = imageButton(versus, versusBg);
        ImageButton btnArcade = imageButton(arcade, arcadeBg);
        ImageButton btnQuit = imageButton(quit, quitBg);

        btnVersus.addListener(new ClickListener() {
            /** Opens the 1 vs 1 mode when the button is clicked. */
            @Override
            public void clicked(InputEvent event, float x, float y) {
                ouvrirVersus();
            }
        });

        btnArcade.addListener(new ClickListener() {
            /** Opens the mode against the bot when the button is clicked. */
            @Override
            public void clicked(InputEvent event, float x, float y) {
                ouvrirArcade();
            }
        });

        btnQuit.addListener(new ClickListener(){
            /** Closes the game when the button is clicked. */
            @Override
            public void clicked(InputEvent event, float x, float y) {
                quitter();
            }
        });

        Table table = new Table();
        table.setFillParent(true);
        table.top().left();
        table.padTop(cfg.padTop);
        table.padLeft(cfg.padLeft);

        table.add(btnVersus).size(cfg.versusW * cfg.scale, cfg.versusH * cfg.scale).left().padBottom(cfg.espace).row();
        table.add(btnArcade).size(cfg.arcadeW * cfg.scale, cfg.arcadeH * cfg.scale).left().padBottom(cfg.espace).row();
        table.add(btnQuit).size(cfg.quitW * cfg.scale, cfg.quitH * cfg.scale).left().row();
        stage.addActor(table);
    }

    /**
     * Builds an image button from two images.
     *
     * @param up   the image displayed when the button is in its normal state
     * @param down the image displayed while the button is pressed
     * @return a new {@link ImageButton} using the given images
     */
    private ImageButton imageButton(TextureRegion up, TextureRegion down) {
        ImageButton.ImageButtonStyle style = new ImageButton.ImageButtonStyle();
        style.up   = new TextureRegionDrawable(up);
        style.down = new TextureRegionDrawable(down);
        return new ImageButton(style);
    }

    /**
     * Draws the background image over the whole viewport.
     *
     * @param batch     the batch to draw with, already begun
     * @param stateTime elapsed time since the screen was shown, in seconds (unused)
     */
    @Override
    protected void drawBackground(Batch batch, float stateTime) {
        batch.draw(bg, 0, 0, width, height);
    }
}
