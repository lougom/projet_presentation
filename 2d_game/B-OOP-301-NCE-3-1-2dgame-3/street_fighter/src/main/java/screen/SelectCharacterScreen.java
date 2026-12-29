package screen;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Input;
import com.badlogic.gdx.files.FileHandle;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.scenes.scene2d.ui.Image;
import com.badlogic.gdx.scenes.scene2d.utils.TextureRegionDrawable;
import com.badlogic.gdx.utils.JsonReader;
import com.badlogic.gdx.utils.JsonValue;

import java.util.ArrayList;
import java.util.List;

import game.MyGame;

/**
 * Base class of the two character selection screens.
 * <p>
 * It loads what both screens show: the background, the button sprite sheet
 * ({@code Bouton/Bouton.png} + {@code boutons.json}) and the character sprite
 * sheet ({@code Picture_characters/characters.png} + {@code characters.json}).
 * It lists the characters (the sub-folders of the characters folder, sorted)
 * and draws the preview of a character. ESCAPE goes back to the {@link LobbyScreen}.
 * </p>
 * <p>
 * Each sub-class only says how many players choose ({@link #onCharactersListed(int)}),
 * which buttons and previews it shows, and where the validation goes.
 * </p>
 *
 * @see SelectCharacterVersusScreen
 * @see SelectCharacterBotScreen
 */
public abstract class SelectCharacterScreen extends MenuScreen {

    /** Height, in world units, of the character previews. */
    static final int PREVIEW_HEIGHT = 300;

    /** Vertical position, in world units, of the bottom of the previews. */
    static final float PREVIEW_Y = 100;

    /** Names of the characters (sub-folders of the characters folder), sorted. */
    protected final List<String> names = new ArrayList<>();

    /** Folder containing a sub-folder for each character. */
    private String charactersFolder;

    /** Spritesheet containing all button images. */
    private Texture buttonsTex;

    /** JSON content describing where each button is located in the spritesheet. */
    private JsonValue cutouts;

    /** Spritesheet containing all character images. */
    private Texture charactersTex;

    /** JSON content describing where each character is located in the spritesheet. */
    private JsonValue charactersJson;

    /**
     * Creates the screen. No resource is loaded here; loading is done in {@link #show()}.
     *
     * @param game   the main game instance, used to change the current screen
     * @param source where the configuration of the screen is read
     */
    protected SelectCharacterScreen(MyGame game, ScreenUtil.DataSource source) {
        super(game, source);
    }

    /**
     * Called when the list of characters is known, so the sub-class can give
     * the size to its selections.
     *
     * @param count the number of characters (at least 1)
     */
    protected abstract void onCharactersListed(int count);

    /**
     * Sets the characters that can be chosen: the names are sorted alphabetically and
     * the selections go back to a valid index.
     *
     * @param folderNames the names of the character folders
     * @throws IllegalStateException if there is no character
     */
    void definirNoms(List<String> folderNames) {
        if (folderNames.isEmpty())
            throw new IllegalStateException("No characters found in " + charactersFolder);
        names.clear();
        names.addAll(ScreenUtil.sorted(folderNames));
        onCharactersListed(names.size());
    }

    /**
     * Creates the stage, adds the background (first, so it is under the other
     * actors), loads the sprite sheets and lists the characters.
     * <p>
     * The sprite sheets use the {@code Nearest} filter to keep the pixels sharp
     * when they are scaled.
     * </p>
     *
     * @param w                the virtual width of the screen
     * @param h                the virtual height of the screen
     * @param folder           the folder of the buttons and the character sprite sheet
     * @param charactersFolder the folder containing a sub-folder per character
     * @param backgroundPath   the path of the background image
     */
    protected void loadCommon(float w, float h, String folder, String charactersFolder, String backgroundPath) {
        this.charactersFolder = charactersFolder;
        createStage(w, h);

        Image background = new Image(loadTexture(backgroundPath));
        background.setBounds(0, 0, w, h);
        stage.addActor(background);

        buttonsTex = loadTexture(folder + "Bouton/Bouton.png");
        buttonsTex.setFilter(Texture.TextureFilter.Nearest, Texture.TextureFilter.Nearest);
        cutouts = new JsonReader().parse(Gdx.files.internal(folder + "Bouton/boutons.json"));

        charactersTex = loadTexture(folder + "Picture_characters/characters.png");
        charactersTex.setFilter(Texture.TextureFilter.Nearest, Texture.TextureFilter.Nearest);
        charactersJson = new JsonReader().parse(Gdx.files.internal(folder + "Picture_characters/characters.json"));

        List<String> found = new ArrayList<>();
        for (FileHandle f : Gdx.files.internal(charactersFolder).list())
            if (f.isDirectory())
                found.add(f.name());
        definirNoms(found);
    }

    /**
     * Creates a clickable button cut out of the button sprite sheet, and adds it to the stage.
     *
     * @param name   the name of the button in {@code boutons.json}
     * @param r      the position and size of the button, in world units
     * @param action the code to run when the button is clicked
     * @return the new button
     */
    protected Image addButton(String name, ScreenUtil.Rect r, Runnable action) {
        JsonValue v = cutouts.get(name);
        TextureRegion region = new TextureRegion(buttonsTex,
                v.getInt("x"), v.getInt("y"), v.getInt("w"), v.getInt("h"));
        Image button = ScreenUtil.createButton(region, r.x, r.y, r.width, r.height, action);
        stage.addActor(button);
        return button;
    }

    /**
     * Creates an empty preview actor and adds it to the stage.
     *
     * @return the new preview, filled later by {@link #updatePreview(Image, int, float)}
     */
    protected Image addPreview() {
        Image preview = new Image();
        stage.addActor(preview);
        return preview;
    }

    /**
     * Shows a character in a preview actor: cuts its area in the spritesheet, then
     * places it around the center of the screen, shifted by {@code offset}, keeping
     * its proportions. If the JSON has no entry for this character, the preview is
     * hidden and an error is written in the console.
     *
     * @param target the actor to fill
     * @param index  the index of the character in {@link #names}
     * @param offset the shift from the center of the screen, in world units
     */
    protected void updatePreview(Image target, int index, float offset) {
        String name = names.get(index);
        JsonValue v = charactersJson.get(name);

        if (v == null) {
            Gdx.app.error("SelectCharacter", "No JSON entry for: " + name);
            target.setVisible(false);
            return;
        }

        int sw = v.getInt("w");
        int sh = v.getInt("h");
        TextureRegion region = new TextureRegion(charactersTex, v.getInt("x"), v.getInt("y"), sw, sh);
        target.setDrawable(new TextureRegionDrawable(region));

        float autoWidth = ScreenUtil.previewWidth(sw, sh, PREVIEW_HEIGHT);
        target.setBounds(ScreenUtil.centeredX(width, autoWidth) + offset, PREVIEW_Y, autoWidth, PREVIEW_HEIGHT);
        target.setVisible(true);
    }

    /** ESCAPE goes back to the {@link LobbyScreen}. */
    @Override
    protected void handleInput() {
        if (Gdx.input.isKeyJustPressed(Input.Keys.ESCAPE))
            game.setScreen(new LobbyScreen(game));
    }
}
