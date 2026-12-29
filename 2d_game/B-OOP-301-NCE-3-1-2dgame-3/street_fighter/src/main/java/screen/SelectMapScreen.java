package screen;

import module.AnimatedBackground;
import com.badlogic.gdx.Input;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.files.FileHandle;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.Batch;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.scenes.scene2d.ui.Image;
import com.badlogic.gdx.scenes.scene2d.utils.TextureRegionDrawable;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;


import game.MyGame;

/**
 * The map selection screen of the game.
 * <p>
 * This screen lets the player browse the available maps before a fight. Each
 * map is a sub-folder of {@code assets/maps/}; its first frame
 * ({@code frame_0_delay-0.1s.gif}) is used as a preview image. The screen
 * contains:
 * </p>
 * <ul>
 *   <li>a large preview of the currently selected map;</li>
 *   <li>a <b>left</b> and a <b>right</b> arrow to move to the previous or
 *       next map (an arrow is hidden when there is no map in that
 *       direction);</li>
 *   <li>a <b>validate</b> button that starts the {@link FightScreen} on the
 *       selected map.</li>
 * </ul>
 * <p>
 * The buttons are plain {@link Image} actors cut out of a single sprite
 * sheet; they are darkened while pressed. All textures loaded by this screen
 * are owned by it and are released in {@link #hide()}.
 * </p>
 *
 * @see MyGame
 * @see FightScreen
 */
public class SelectMapScreen extends MenuScreen {

    /**
     * The values read from the configuration of the screen, with their defaults.
     * Reading them does not need OpenGL, so it can be tested alone.
     */
    static final class Config {
        /** Virtual size of the screen. */
        final float w, h;
        /** Folders of the interface images, of the buttons and of the maps. */
        final String dossierUi, dossierBnt, dossierMap;
        /** Position and size of the preview and of the buttons. */
        final ScreenUtil.Rect preview, btnThisMap, btnLeft, btnRight;

        /**
         * Reads the configuration.
         *
         * @param data the configuration of {@code "SelectMapScreen"} (may be {@code null})
         */
        Config(Map<String, Object> data) {
            w = ScreenUtil.getFloat(data, "W", 800f);
            h = ScreenUtil.getFloat(data, "H", 600f);
            dossierUi = ScreenUtil.getString(data, "DOSSIER_UI", "assets/UI/Select_the_map/");
            dossierBnt = ScreenUtil.getString(data, "DOSSIER_BNT", dossierUi + "Bouton/");
            dossierMap = ScreenUtil.getString(data, "DOSSIER_MAP", "assets/maps/");

            preview = ScreenUtil.Rect.from(ScreenUtil.getMap(data, "mapPreview"),
                    w * 0.18f, 130f, w * 0.637f, 328f);
            btnThisMap = ScreenUtil.Rect.from(ScreenUtil.getMap(data, "btnThisMap"),
                    w * 0.5f - 186 * 0.5f, 40f, 176f, 70f);
            btnLeft = ScreenUtil.Rect.from(ScreenUtil.getMap(data, "btnLeft"),
                    w * 0.065f, 250f, 85f, 60f);
            btnRight = ScreenUtil.Rect.from(ScreenUtil.getMap(data, "btnRight"),
                    w * 0.8375f, 250f, 85f, 60f);
        }
    }

    /** The folder containing one sub-folder per map. */
    private String dossierMap;

    /** The animated background of the screen. */
    AnimatedBackground fond = new AnimatedBackground();

    /** The sprite sheet containing the images of all the buttons. */
    private Texture textureBoutons;

    /** The texture of the preview of the current map (replaced on each change). */
    private Texture textureApercu;

    /** The names of the map folders found in {@link #dossierMap}. */
    private final List<String> mapNames = new ArrayList<>();

    // Interface (UI)

    /** The "validate" button, used to confirm the selected map. */
    private Image btnThisMap;

    /** The left arrow, used to select the previous map. */
    private Image btnLeft;

    /** The right arrow, used to select the next map. */
    private Image btnRight;

    /** The actor displaying the preview of the current map. */
    private Image mapPreview;

    /** The index, in {@link #mapNames}, of the currently selected map. */
    private final ScreenUtil.Selector selector = new ScreenUtil.Selector();

    /** The index of Player 1's character. */
    private final int p1Index;
    /** The index of the bot's (or Player 2's) character. */
    private final int p2Index;
    /** True for a fight between two players, false against the bot. */
    private boolean versus;

    /**
     * Creates the map selection screen.
     * <p>
     * No resource is loaded here; loading is deferred to {@link #show()}.
     * </p>
     *
     * @param game    the main game instance, used to change the current screen
     * @param p1Index the index of the player's character
     * @param p2Index the index of the bot's character
     */
    public SelectMapScreen(MyGame game, int p1Index, int p2Index) {
        this(game, p1Index, p2Index, ScreenUtil.defaultDataSource());
    }

    /**
     * Creates the map selection screen.
     *
     * @param game    the main game instance, used to change the current screen
     * @param p1Index the index of Player 1's character
     * @param p2Index the index of the bot's (or Player 2's) character
     * @param versus  true for a fight between two players, false against the bot
     */
    public SelectMapScreen(MyGame game, int p1Index, int p2Index, boolean versus) {
        this(game, p1Index, p2Index);
        this.versus = versus;
    }

    /**
     * Creates the map selection screen with the default characters.
     *
     * @param game the main game instance, used to change the current screen
     */
    public SelectMapScreen(MyGame game) {
        this(game, 0, 0);
    }

    /**
     * Creates the map selection screen with a given source of configuration (used by the tests).
     *
     * @param game    the main game instance, used to change the current screen
     * @param p1Index the index of the player's character
     * @param p2Index the index of the bot's (or second player's) character
     * @param source  where the configuration of the screen is read
     */
    SelectMapScreen(MyGame game, int p1Index, int p2Index, ScreenUtil.DataSource source) {
        super(game, source);
        this.p1Index = p1Index;
        this.p2Index = p2Index;
    }

    // --- LOGIQUE EXTRAITE POUR LES TESTS ---

    /**
     * Gives the image shown as preview of a map: its first frame.
     *
     * @param dossierMap the folder of the maps
     * @param nomMap     the name of a map folder
     * @return the path of the image used as preview of this map
     */
    static String cheminApercu(String dossierMap, String nomMap) {
        return dossierMap + nomMap + "/frame_0_delay-0.1s.gif";
    }

    /**
     * Sets the maps that can be chosen. The selection goes back to a valid index.
     *
     * @param noms the names of the map folders
     */
    void definirMaps(List<String> noms) {
        mapNames.clear();
        mapNames.addAll(noms);
        selector.setSize(mapNames.size());
    }

    /**
     * Returns the index of the selected map.
     *
     * @return the index of the selected map
     */
    int getIndex() {
        return selector.index();
    }

    /**
     * Returns the index of the player's character, given to the fight.
     *
     * @return the index of the player's character, given to the fight
     */
    int getP1Index() {
        return p1Index;
    }

    /**
     * Returns the index of the bot's character, given to the fight.
     *
     * @return the index of the bot's character, given to the fight
     */
    int getP2Index() {
        return p2Index;
    }

    /**
     * Returns the selection of the map, to move it without any button.
     *
     * @return the selection of the map, to move it without any button
     */
    ScreenUtil.Selector getSelector() {
        return selector;
    }

    /**
     * Starts the fight on the selected map. Does nothing if there is no map.
     */
    void lancerCombat() {
        if (!mapNames.isEmpty())
            game.setScreen(new FightScreen(game, mapNames.get(selector.index()), p1Index, p2Index, versus));
    }

    /**
     * Called when this screen becomes the current screen.
     * <p>
     * Creates the stage, lists the available maps, loads the background
     * and the button sprite sheet, creates the preview and the three buttons
     * (validate, left, right), adds them to the stage and displays the first
     * map.
     * </p>
     */
    @Override
    public void show() {
        Config cfg = new Config(source.getData("SelectMapScreen"));
        dossierMap = cfg.dossierMap;

        createStage(cfg.w, cfg.h);
        fond.chargerAnimation(cfg.dossierUi + "background", textures);

        List<String> noms = new ArrayList<>();
        for (FileHandle f : Gdx.files.internal(dossierMap).list())
            noms.add(f.name());
        definirMaps(noms);

        textureBoutons = loadTexture(cfg.dossierBnt + "image.png");
        textureBoutons.setFilter(Texture.TextureFilter.Nearest, Texture.TextureFilter.Nearest);


        mapPreview = new Image();
        mapPreview.setBounds((int) cfg.preview.x, (int) cfg.preview.y,
                (int) cfg.preview.width, (int) cfg.preview.height);

        btnThisMap = creerBouton(new TextureRegion(textureBoutons, 186, 245, 910, 361),
                cfg.btnThisMap.x, cfg.btnThisMap.y, cfg.btnThisMap.width, cfg.btnThisMap.height,
                this::lancerCombat);

        btnLeft = creerBouton(new TextureRegion(textureBoutons, 186, 742, 417, 296),
                cfg.btnLeft.x, cfg.btnLeft.y, cfg.btnLeft.width, cfg.btnLeft.height, () -> {
                    if (selector.previous())
                        majMap();
                });

        btnRight = creerBouton(new TextureRegion(textureBoutons, 680, 742, 416, 296),
                cfg.btnRight.x, cfg.btnRight.y, cfg.btnRight.width, cfg.btnRight.height, () -> {
                    if (selector.next())
                        majMap();
                });

        stage.addActor(mapPreview);
        stage.addActor(btnThisMap);
        stage.addActor(btnLeft);
        stage.addActor(btnRight);

        majMap();
    }

    /**
     * Creates a clickable button with a visual pressed effect.
     * <p>
     * The button is an {@link Image} that turns darker while the mouse button
     * (or finger) is held down, returns to its normal color on release, and
     * runs the given action when it is clicked.
     * </p>
     *
     * @param region the image of the button
     * @param x      the x position of the button, in world units
     * @param y      the y position of the button, in world units
     * @param w      the width of the button, in world units
     * @param h      the height of the button, in world units
     * @param action the code to run when the button is clicked
     * @return the new button, ready to be added to the stage
     */
    private Image creerBouton(TextureRegion region, float x, float y, float w, float h, Runnable action) {
        return ScreenUtil.createButton(region, x, y, w, h, action);
    }

    /**
     * Refreshes the screen after the selected map has changed.
     * <p>
     * Shows or hides the arrows depending on the current index, then
     * loads the preview image of the selected map. The previous preview
     * texture is disposed first to avoid a memory leak. Nothing is loaded if
     * there is no map, or if the preview file does not exist.
     * </p>
     */
    private void majMap() {
        btnLeft.setVisible(selector.hasPrevious());
        btnRight.setVisible(selector.hasNext());

        if (mapNames.isEmpty())
            return;

        FileHandle fichier = Gdx.files.internal(cheminApercu(dossierMap, mapNames.get(selector.index())));

        if (fichier.exists()) {
            if (textureApercu != null)
                textureApercu.dispose();

            textureApercu = new Texture(fichier);
            mapPreview.setDrawable(new TextureRegionDrawable(new TextureRegion(textureApercu)));
        }
    }

    /** ESCAPE goes back to the character selection of the current mode. */
    @Override
    protected void handleInput() {
        if (Gdx.input.isKeyJustPressed(Input.Keys.ESCAPE)) {
            if (versus)
                game.setScreen(new SelectCharacterVersusScreen(game));
            else
                game.setScreen(new SelectCharacterBotScreen(game));
        }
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

    /**
     * Called when this screen is no longer the current screen: releases the
     * stage, the textures and the current map preview (if any).
     */
    @Override
    public void hide() {
        super.hide();
        if (textureApercu != null)
            textureApercu.dispose();
    }
}
