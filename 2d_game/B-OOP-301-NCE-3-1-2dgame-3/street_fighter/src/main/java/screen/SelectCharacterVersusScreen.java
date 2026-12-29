package screen;

import com.badlogic.gdx.scenes.scene2d.ui.Image;
import java.util.Map;

import game.MyGame;

/**
 * Character selection screen for 1vs1 mode.
 * <p>
 * The screen displays the background, arrows to change characters for both players,
 * a validation button, and a preview of the current characters. Characters
 * are read from the {@code characters.png} spritesheet based on the {@code characters.json} file.
 * </p>
 */
public class SelectCharacterVersusScreen extends SelectCharacterScreen {

    /** Distance between the center of the screen and the center of each preview. */
    static final float PREVIEW_OFFSET = 190f;

    /**
     * The values read from the configuration of the screen, with their defaults.
     * Reading them does not need OpenGL, so it can be tested alone.
     */
    static final class Config {
        /** Virtual size of the screen. */
        final float w, h;
        /** Folder of the buttons, folder of the characters, path of the background. */
        final String folder, charactersFolder, backgroundPath;
        /** Position and size of the buttons. */
        final ScreenUtil.Rect validate, p1Left, p1Right, p2Left, p2Right;

        /**
         * Reads the configuration.
         *
         * @param data the configuration of {@code "SelectCharacterVersusScreen"} (may be {@code null})
         */
        Config(Map<String, Object> data) {
            w = ScreenUtil.getFloat(data, "W", 800f);
            h = ScreenUtil.getFloat(data, "H", 600f);
            folder = ScreenUtil.getString(data, "FOLDER", "assets/UI/Selection_of_characters/");
            charactersFolder = ScreenUtil.getString(data, "CHARACTERS_FOLDER", "assets/sprites/");
            backgroundPath = ScreenUtil.getString(data, "BACKGROUND_PATH", "assets/UI/Selection_of_characters/1vs1.png");

            Map<String, Object> btn = ScreenUtil.getMap(data, "buttons");
            float arrowY = (h - 42) / 2f;
            validate = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnValidate"), (w - 200) / 2f, 30f, 160f, 60f);
            p1Left = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnP1Left"), 25f, arrowY, 50f, 42f);
            p1Right = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnP1Right"), 330f, arrowY, 50f, 42f);
            p2Left = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnP2Left"), 420f, arrowY, 50f, 42f);
            p2Right = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnP2Right"), 720f, arrowY, 50f, 42f);
        }
    }

    /** Actor displaying the selected character for Player 1. */
    private Image p1CharImage;
    /** Actor displaying the selected character for Player 2. */
    private Image p2CharImage;

    /** Index of the currently selected character for Player 1. */
    private final ScreenUtil.Selector p1 = new ScreenUtil.Selector();
    /** Index of the currently selected character for Player 2. */
    private final ScreenUtil.Selector p2 = new ScreenUtil.Selector();

    /**
     * Creates the character selection screen.
     * <p>
     * No resources are loaded here; loading is deferred to {@link #show()}.
     * </p>
     *
     * @param game the main game instance, used to switch screens
     */
    public SelectCharacterVersusScreen(MyGame game) {
        this(game, ScreenUtil.defaultDataSource());
    }

    /**
     * Creates the character selection screen with a given source of configuration (used by the tests).
     *
     * @param game   the main game instance, used to switch screens
     * @param source where the configuration of the screen is read
     */
    SelectCharacterVersusScreen(MyGame game, ScreenUtil.DataSource source) {
        super(game, source);
    }

    /**
     * Both players go back to a valid index.
     *
     * @param count the number of characters
     */
    @Override
    protected void onCharactersListed(int count) {
        p1.setSize(count);
        p2.setSize(count);
    }

    /**
     * Returns the index of the character chosen by Player 1.
     *
     * @return the index of the character chosen by Player 1
     */
    int getP1Index() {
        return p1.index();
    }

    /**
     * Returns the index of the character chosen by Player 2.
     *
     * @return the index of the character chosen by Player 2
     */
    int getP2Index() {
        return p2.index();
    }

    /**
     * Returns the selection of Player 1.
     *
     * @return the selection of Player 1
     */
    ScreenUtil.Selector getP1Selector() {
        return p1;
    }

    /**
     * Returns the selection of Player 2.
     *
     * @return the selection of Player 2
     */
    ScreenUtil.Selector getP2Selector() {
        return p2;
    }

    /**
     * Called when this screen becomes the current screen: loads the resources,
     * lists the characters, then adds the buttons and both previews.
     */
    @Override
    public void show() {
        Config cfg = new Config(source.getData("SelectCharacterVersusScreen"));
        loadCommon(cfg.w, cfg.h, cfg.folder, cfg.charactersFolder, cfg.backgroundPath);

        addButton("ok_characters", cfg.validate, this::validate);
        addButton("Left", cfg.p1Left, () -> move(p1.previous()));
        addButton("Right", cfg.p1Right, () -> move(p1.next()));
        addButton("Left", cfg.p2Left, () -> move(p2.previous()));
        addButton("Right", cfg.p2Right, () -> move(p2.next()));

        p1CharImage = addPreview();
        p2CharImage = addPreview();
        updatePreviews();
    }

    /**
     * Refreshes the previews after an arrow was clicked.
     *
     * @param moved true if the selection changed
     */
    private void move(boolean moved) {
        if (moved)
            updatePreviews();
    }

    /** Shows the character of Player 1 on the left and the one of Player 2 on the right. */
    private void updatePreviews() {
        updatePreview(p1CharImage, p1.index(), -PREVIEW_OFFSET);
        updatePreview(p2CharImage, p2.index(), PREVIEW_OFFSET);
    }

    /**
     * Action for the validation button: switches to the map selection screen.
     */
    void validate() {
        game.setScreen(new SelectMapScreen(game, p1.index(), p2.index(), true));
    }
}
