package screen;

import static game.Constantes.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Input;
import com.badlogic.gdx.ScreenAdapter;
import com.badlogic.gdx.files.FileHandle;
import com.badlogic.gdx.graphics.GL20;
import com.badlogic.gdx.graphics.OrthographicCamera;
import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;
import com.badlogic.gdx.utils.viewport.FitViewport;

import com.badlogic.gdx.controllers.Controller;

import entity.CharacterData;
import entity.Player;
import game.MyGame;

import java.util.ArrayList;
import java.util.List;

/**
 * The fight screen: the player against a bot, or two players in versus mode.
 * <p>
 * The work is split in three parts:
 * </p>
 * <ul>
 *   <li>{@link Match}: the fighters, the projectiles, the rounds and the timer;</li>
 *   <li>{@link FightHud}: the health bars, the timer and the messages drawn over the fight;</li>
 *   <li>{@link MapBackground}: the animated background of the map.</li>
 * </ul>
 * <p>
 * Keys: ESCAPE (or START on a gamepad) pauses the game, F1 shows the
 * collision boxes, ENTER goes back to the lobby from the pause (BACK on a
 * gamepad) or at the end of the match (START on a gamepad).
 * </p>
 */
public class FightScreen extends ScreenAdapter {

    /** What the screen does during a frame, depending on the pause and on the keys. */
    enum Action {
        /** Normal frame: the background and the match advance. */
        RUN,
        /** Paused: nothing advances. */
        FREEZE,
        /** The pause ends (nothing advances during this frame). */
        RESUME,
        /** The pause begins (nothing advances during this frame). */
        PAUSE,
        /** Back to the lobby. */
        LOBBY
    }

    private final MyGame game;
    private final String nomMap;
    private final int p1Index;
    private final int p2Index;
    /** True for a fight between two players, false against the bot. */
    private final boolean versus;

    private SpriteBatch batch;
    private ShapeRenderer shapes;
    private FitViewport viewport;

    private MapBackground fond;
    private FightHud hud;
    private Match match;

    private boolean pause;
    private boolean debug;
    /** START / BACK held on a gamepad during the last frame. */
    private boolean avantStart, avantBack;

    /**
     * Creates the fight screen.
     *
     * @param game    the main game instance, used to change the current screen
     * @param nomMap  the name of the map folder inside {@code assets/maps/}
     * @param p1Index the index of the player's character (sorted folders of {@code assets/sprites/})
     * @param p2Index the index of the bot's character
     */
    public FightScreen(MyGame game, String nomMap, int p1Index, int p2Index) {
        this(game, nomMap, p1Index, p2Index, false);
    }

    /**
     * Creates the fight screen.
     *
     * @param game    the main game instance, used to change the current screen
     * @param nomMap  the name of the map folder inside {@code assets/maps/}
     * @param p1Index the index of Player 1's character (sorted folders of {@code assets/sprites/})
     * @param p2Index the index of the bot's (or Player 2's) character
     * @param versus  true for a fight between two players (gamepads), false against the bot
     */
    public FightScreen(MyGame game, String nomMap, int p1Index, int p2Index, boolean versus) {
        this.game = game;
        this.nomMap = nomMap;
        this.p1Index = p1Index;
        this.p2Index = p2Index;
        this.versus = versus;
    }

    /**
     * Creates the fight screen with the default characters.
     *
     * @param game   the main game instance, used to change the current screen
     * @param nomMap the name of the map folder inside {@code assets/maps/}
     */
    public FightScreen(MyGame game, String nomMap) {
        this(game, nomMap, -1, -1);
    }

    /**
     * Chooses what to do in a frame from the pause state and the keys just pressed.
     *
     * @param pause     true if the game is paused
     * @param matchOver true if the match is finished
     * @param escape    true if ESCAPE was just pressed
     * @param enter     true if ENTER was just pressed
     * @return the action of the frame
     */
    static Action decide(boolean pause, boolean matchOver, boolean escape, boolean enter) {
        if (pause) {
            if (escape)
                return Action.RESUME;
            if (enter)
                return Action.LOBBY;
            return Action.FREEZE;
        }
        if (matchOver && enter)
            return Action.LOBBY;
        if (!matchOver && escape)
            return Action.PAUSE;
        return Action.RUN;
    }

    /**
     * Gives the name of the character at an index.
     *
     * @param noms  the sorted character names
     * @param index the wanted index
     * @return the name at this index, or {@code PERSONNAGE_PAR_DEFAUT} if the index is out of the list
     */
    static String nomPersonnage(List<String> noms, int index) {
        return index >= 0 && index < noms.size() ? noms.get(index) : PERSONNAGE_PAR_DEFAUT;
    }

    /**
     * Returns the name of the map folder played on this screen.
     *
     * @return the name of the map folder played on this screen
     */
    String getNomMap() {
        return nomMap;
    }

    /**
     * Returns the index of the player's character.
     *
     * @return the index of the player's character
     */
    int getP1Index() {
        return p1Index;
    }

    /**
     * Returns the index of the bot's character.
     *
     * @return the index of the bot's character
     */
    int getP2Index() {
        return p2Index;
    }

    /**
     * Tells true for a fight between two players.
     *
     * @return true for a fight between two players
     */
    boolean isVersus() {
        return versus;
    }

    /**
     * Tells true while the game is paused.
     *
     * @return true while the game is paused
     */
    boolean isPaused() {
        return pause;
    }

    /**
     * Tells true while the collision boxes are shown.
     *
     * @return true while the collision boxes are shown
     */
    boolean isDebug() {
        return debug;
    }

    /**
     * Gives the parts of the screen directly, instead of creating them in {@link #show()}
     * (used by the tests).
     *
     * @param fond  the animated map
     * @param hud   the HUD
     * @param match the match
     */
    void injecter(MapBackground fond, FightHud hud, Match match) {
        this.fond = fond;
        this.hud = hud;
        this.match = match;
    }

    // --- ECRAN ---

    @Override
    public void show() {
        Gdx.input.setInputProcessor(null);
        viewport = new FitViewport(LARGEUR_ECRAN, HAUTEUR_ECRAN, new OrthographicCamera());
        batch = new SpriteBatch();
        shapes = new ShapeRenderer();

        fond = new MapBackground(nomMap);
        hud = new FightHud();

        List<String> noms = listerPersonnages();
        match = new Match(new CharacterData(nomPersonnage(noms, p1Index)),
                new CharacterData(nomPersonnage(noms, p2Index)), versus);
    }

    /**
     * Returns the names of the character folders, sorted like in the selection screens.
     *
     * @return the names of the character folders, sorted like in the selection screens
     */
    private List<String> listerPersonnages() {
        List<String> noms = new ArrayList<>();
        for (FileHandle f : Gdx.files.internal(DOSSIER_PERSONNAGES).list())
            if (f.isDirectory())
                noms.add(f.name());
        return ScreenUtil.sorted(noms);
    }

    @Override
    public void render(float delta) {
        update(Math.min(delta, DELTA_MAX));
        if (game.getScreen() != this)
            return; // the screen was changed and its resources released

        Gdx.gl.glClearColor(0, 0, 0, 1);
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT);

        viewport.apply();
        batch.setProjectionMatrix(viewport.getCamera().combined);
        batch.begin();
        fond.draw(batch);
        match.draw(batch);
        hud.draw(batch, match, pause);
        batch.end();

        if (debug) {
            shapes.setProjectionMatrix(viewport.getCamera().combined);
            shapes.begin(ShapeRenderer.ShapeType.Line);
            match.drawDebug(shapes);
            shapes.end();
        }
    }

    /**
     * Handles the screen keys (pause, debug, back to the lobby), then updates
     * the background and the match. Called every frame before drawing.
     *
     * @param delta time in seconds since the last frame
     */
    void update(float delta) {
        if (Gdx.input.isKeyJustPressed(Input.Keys.F1))
            debug = !debug;

        boolean fini = match.phase == Match.Phase.FIN_MATCH;
        boolean start = boutonManette(true);
        boolean back = boutonManette(false);
        switch (decide(pause, fini,
                Gdx.input.isKeyJustPressed(Input.Keys.ESCAPE) || start,
                Gdx.input.isKeyJustPressed(Input.Keys.ENTER) || back || (fini && start))) {
            case RESUME:
                pause = false;
                return;
            case PAUSE:
                pause = true;
                return;
            case LOBBY:
                game.setScreen(new LobbyScreen(game));
                return;
            case FREEZE:
                return;
            default:
                break;
        }

        fond.update(delta);
        match.update(delta);
    }

    /**
     * Tells if START (or BACK / SELECT) was just pressed on any gamepad:
     * START pauses, resumes and leaves the end of the match, BACK quits from the pause.
     *
     * @param start true for the START button, false for BACK
     * @return true on the frame the button goes down
     */
    private boolean boutonManette(boolean start) {
        boolean appuye = false;
        for (int i = 0; Player.trouverManette(i) != null; i++) {
            Controller c = Player.trouverManette(i);
            appuye |= c.getButton(start ? c.getMapping().buttonStart : c.getMapping().buttonBack);
        }
        boolean nouveau = appuye && !(start ? avantStart : avantBack);
        if (start)
            avantStart = appuye;
        else
            avantBack = appuye;
        return nouveau;
    }

    @Override
    public void resize(int width, int height) {
        viewport.update(width, height, true);
    }

    @Override
    public void hide() {
        batch.dispose();
        shapes.dispose();
        fond.dispose();
        hud.dispose();
        match.dispose();
    }
}
