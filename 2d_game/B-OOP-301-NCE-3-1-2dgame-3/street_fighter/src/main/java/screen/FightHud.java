package screen;

import static game.Constantes.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.graphics.Color;
import com.badlogic.gdx.graphics.Pixmap;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.BitmapFont;
import com.badlogic.gdx.graphics.g2d.GlyphLayout;
import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import entity.Fighter;

import java.util.Locale;

/**
 * Everything drawn over the fight: health bars, names, round wins, timer, round
 * intro, K.O. / time banner, end of match and pause menu.
 * <p>
 * This class has been designed to be testable by abstracting resource loading
 * through the {@link ResourceLoader} interface. All the texts, colors and sizes
 * are computed by small package-private methods that need no OpenGL context.
 * </p>
 */
public class FightHud {

    /**
     * Interface to abstract the loading of LibGDX resources.
     * This allows the HUD to be tested without an active OpenGL context.
     */
    public interface ResourceLoader {
        /**
         * Loads a texture from the internal assets folder.
         * @param path The path to the image.
         * @return The loaded {@link Texture}.
         */
        Texture loadTexture(String path);

        /**
         * Loads a default BitmapFont.
         * @return A new {@link BitmapFont} instance.
         */
        BitmapFont loadFont();

        /**
         * Creates the 1x1 white texture used to draw the bars and the shadows.
         * @return A new white {@link Texture}.
         */
        Texture loadWhitePixel();
    }

    /** How the end of a match is shown. */
    enum EndResult {
        /** The player (or Player 1) won. */
        WIN,
        /** The bot (or Player 2) won. */
        LOSE,
        /** Same number of rounds won. */
        DRAW
    }

    /** Default loader implementation using LibGDX internal files. */
    private static final ResourceLoader DEFAULT_LOADER = new ResourceLoader() {
        public Texture loadTexture(String path) { return new Texture(Gdx.files.internal(path)); }
        public BitmapFont loadFont() { return new BitmapFont(); }
        public Texture loadWhitePixel() {
            Pixmap p = new Pixmap(1, 1, Pixmap.Format.RGBA8888);
            p.setColor(Color.WHITE);
            p.fill();
            Texture t = new Texture(p);
            p.dispose();
            return t;
        }
    };

    private final BitmapFont font;
    private final GlyphLayout layout = new GlyphLayout();
    private final Texture texKo, texWin, texLose, texPause, blanc;

    /** Batch used by the current {@link #draw} call. */
    private SpriteBatch batch;

    /**
     * Constructor allowing the injection of a custom resource loader.
     * Primarily used for unit testing to provide mock resources.
     *
     * @param customLoader The loader implementation to use.
     */
    public FightHud(ResourceLoader customLoader) {
        this.font = customLoader.loadFont();
        this.texKo = customLoader.loadTexture(DOSSIER_UI + "endgame/Ko.png");
        this.texWin = customLoader.loadTexture(DOSSIER_UI + "endgame/Win.png");
        this.texLose = customLoader.loadTexture(DOSSIER_UI + "endgame/Lose.png");
        this.texPause = customLoader.loadTexture(DOSSIER_UI + "Pause/Pause.png");
        this.blanc = customLoader.loadWhitePixel();
    }

    /**
     * Default constructor. Uses the standard LibGDX resource loader.
     */
    public FightHud() {
        this(DEFAULT_LOADER);
    }

    // --- LOGIQUE EXTRAITE POUR LES TESTS ---

    /**
     * Calculates the health bar color based on the health percentage.
     *
     * @param part The health percentage (0.0 to 1.0).
     * @return {@link Color#RED} if below {@code SEUIL_ROUGE},
     *         {@link Color#YELLOW} if below {@code SEUIL_JAUNE}, otherwise {@link Color#GREEN}.
     */
    public Color calculateBarColor(float part) {
        if (part <= SEUIL_ROUGE) return Color.RED;
        if (part <= SEUIL_JAUNE) return Color.YELLOW;
        return Color.GREEN;
    }

    /**
     * Calculates the real width of the health bar based on current and max HP.
     *
     * @param currentHp Current health points.
     * @param maxHp Maximum possible health points.
     * @return The width in pixels.
     */
    public float calculateBarWidth(float currentHp, float maxHp) {
        return LARGEUR_BARRE * healthPart(currentHp, maxHp);
    }

    /**
     * Computes the part of health that is left.
     *
     * @param currentHp Current health points.
     * @param maxHp Maximum possible health points.
     * @return a value from 0 (dead, or no max health) to {@code currentHp / maxHp}
     */
    static float healthPart(float currentHp, float maxHp) {
        if (maxHp <= 0)
            return 0;
        return Math.max(0, currentHp / maxHp);
    }

    /**
     * Formats the remaining time of the round, rounded up to the next second.
     *
     * @param seconds the remaining time in seconds
     * @return the time as {@code m:ss}
     */
    static String formatTimer(float seconds) {
        int t = (int) Math.ceil(Math.max(0, seconds));
        return String.format(Locale.ROOT, "%d:%02d", t / 60, t % 60);
    }

    /**
     * Returns one star per round won, as text.
     *
     * @param n the number of rounds won
     * @return one star per round won, as text
     */
    static String victoires(int n) {
        StringBuilder sb = new StringBuilder("  ");
        for (int i = 0; i < n; i++)
            sb.append("* ");
        return sb.toString();
    }

    /**
     * Builds the text drawn under the player's health bar.
     *
     * @param name  the name of the player's character
     * @param wins  the rounds won by the player
     * @return the text drawn under the player's health bar
     */
    static String playerLabel(String name, int wins) {
        return name.toUpperCase(Locale.ROOT) + victoires(wins);
    }

    /**
     * Builds the text drawn under the bot's health bar.
     *
     * @param name  the name of the bot's character
     * @param wins  the rounds won by the bot
     * @return the text drawn under the bot's health bar
     */
    static String botLabel(String name, int wins) {
        return botLabel(name, wins, false);
    }

    /**
     * Builds the text drawn under the second health bar.
     *
     * @param name   the name of the second character
     * @param wins   the rounds won by the second fighter
     * @param versus true if the second fighter is Player 2, false for the bot
     * @return the text drawn under the second health bar
     */
    static String botLabel(String name, int wins, boolean versus) {
        return victoires(wins) + (versus ? "P2 " : "BOT ") + name.toUpperCase(Locale.ROOT);
    }

    /**
     * Gives the text of the round intro.
     *
     * @param phaseTime the time spent in the intro phase
     * @param round     the number of the round
     * @return {@code ROUND n} during the first part of the intro, then {@code FIGHT !}
     */
    static String introText(float phaseTime, int round) {
        return phaseTime < DUREE_INTRO * PART_INTRO_ROUND ? "ROUND " + round : "FIGHT !";
    }

    /**
     * Decides what the end of the match shows.
     *
     * @param playerWins rounds won by the player
     * @param botWins    rounds won by the bot
     * @return what to show at the end of the match
     */
    static EndResult endResult(int playerWins, int botWins) {
        if (playerWins > botWins) return EndResult.WIN;
        if (botWins > playerWins) return EndResult.LOSE;
        return EndResult.DRAW;
    }

    /**
     * Computes the largest size that fits in the screen while keeping the proportions.
     *
     * @param imageWidth  the width of the image
     * @param imageHeight the height of the image
     * @return {@code {width, height}} in screen units
     */
    static float[] fitToScreen(float imageWidth, float imageHeight) {
        float ratio = Math.min(LARGEUR_ECRAN / imageWidth, HAUTEUR_ECRAN / imageHeight);
        return new float[] { imageWidth * ratio, imageHeight * ratio };
    }

    /**
     * Gives where the filled part of a health bar starts.
     *
     * @param x       the x position of the bar
     * @param filled  the width of the filled part
     * @param inverse true to empty the bar towards the right (bot side)
     * @return the x position where the filled part starts
     */
    static float fillX(float x, float filled, boolean inverse) {
        return inverse ? x + LARGEUR_BARRE - filled : x;
    }

    // --- RENDU GRAPHIQUE ---

    /**
     * Draws the HUD, the messages of the current phase and the pause menu.
     *
     * @param batch an already started sprite batch
     * @param m     the match to display
     * @param pause true if the game is paused
     */
    public void draw(SpriteBatch batch, Match m, boolean pause) {
        this.batch = batch;
        dessinerHud(m);
        dessinerMessages(m);
        if (pause)
            dessinerPause();
    }

    /** Draws the health bars, the names, the round wins and the timer. */
    private void dessinerHud(Match m) {
        float yBarres = HAUTEUR_ECRAN - MARGE_HUD - HAUTEUR_BARRE;
        dessinerBarre(m.joueur, MARGE_HUD, yBarres, false);
        dessinerBarre(m.bot, LARGEUR_ECRAN - MARGE_HUD - LARGEUR_BARRE, yBarres, true);

        font.getData().setScale(TEXTE_NOM);
        texte(playerLabel(m.dataJoueur.name, m.victoiresJoueur), MARGE_HUD, yBarres - 8, false);
        texte(botLabel(m.dataBot.name, m.victoiresBot, m.versus), LARGEUR_ECRAN - MARGE_HUD, yBarres - 8, true);

        font.getData().setScale(TEXTE_TIMER);
        texteCentre(formatTimer(m.tempsRestant), HAUTEUR_ECRAN - 22);
        font.getData().setScale(TEXTE_ROUND);
        texteCentre("ROUND " + m.round, HAUTEUR_ECRAN - 58);
    }

    /**
     * Draws the health of a fighter as a bar: green, yellow under
     * {@code SEUIL_JAUNE} of the health, red under {@code SEUIL_ROUGE}.
     *
     * @param f      The fighter whose health is being drawn.
     * @param x      The X position of the bar.
     * @param y      The Y position of the bar.
     * @param inverse true to empty the bar towards the right (bot side)
     */
    private void dessinerBarre(Fighter f, float x, float y, boolean inverse) {
        float currentHp = f.getHp();
        float maxHp = f.getMaxHp();

        float plein = calculateBarWidth(currentHp, maxHp);
        float part = healthPart(currentHp, maxHp);

        batch.setColor(Color.BLACK);
        batch.draw(blanc, x - BORDURE_BARRE, y - BORDURE_BARRE,
                LARGEUR_BARRE + 2 * BORDURE_BARRE, HAUTEUR_BARRE + 2 * BORDURE_BARRE);
        batch.setColor(0.25f, 0.25f, 0.25f, 1);
        batch.draw(blanc, x, y, LARGEUR_BARRE, HAUTEUR_BARRE);

        batch.setColor(calculateBarColor(part));
        batch.draw(blanc, fillX(x, plein, inverse), y, plein, HAUTEUR_BARRE);
        batch.setColor(Color.WHITE);
    }

    /** Draws the round intro, the K.O. / time banner and the end of the match. */
    private void dessinerMessages(Match m) {
        switch (m.phase) {
            case INTRO:
                font.getData().setScale(TEXTE_GRAND);
                texteCentre(introText(m.tempsPhase, m.round), Y_MESSAGE);
                break;
            case FIN_ROUND:
                if (m.parKo) {
                    dessinerImage(texKo);
                } else {
                    font.getData().setScale(TEXTE_GRAND);
                    texteCentre("TIME", Y_MESSAGE);
                }
                break;
            case FIN_MATCH:
                batch.setColor(0, 0, 0, OMBRE_FIN_MATCH);
                batch.draw(blanc, 0, 0, LARGEUR_ECRAN, HAUTEUR_ECRAN);
                batch.setColor(Color.WHITE);
                switch (endResult(m.victoiresJoueur, m.victoiresBot)) {
                    case WIN:
                        if (m.versus)
                            dessinerVainqueur("PLAYER 1");
                        else
                            dessinerImage(texWin);
                        break;
                    case LOSE:
                        if (m.versus)
                            dessinerVainqueur("PLAYER 2");
                        else
                            dessinerImage(texLose);
                        break;
                    default:
                        font.getData().setScale(TEXTE_GRAND);
                        texteCentre("DRAW", Y_MESSAGE);
                        break;
                }
                font.getData().setScale(TEXTE_AIDE);
                texteCentre("ENTREE / START : retour au menu", Y_AIDE);
                break;
            default:
                break;
        }
    }

    /** Draws the Win image with the name of the winner under it (versus mode). */
    private void dessinerVainqueur(String joueur) {
        dessinerImage(texWin);
        font.getData().setScale(TEXTE_GRAND);
        texteCentre(joueur, Y_AIDE + 60);
    }

    /** Draws the pause menu over a darkened game. */
    private void dessinerPause() {
        batch.setColor(0, 0, 0, OMBRE_PAUSE);
        batch.draw(blanc, 0, 0, LARGEUR_ECRAN, HAUTEUR_ECRAN);
        batch.setColor(Color.WHITE);
        dessinerImage(texPause);
        font.getData().setScale(TEXTE_AIDE);
        texteCentre("ECHAP / START : reprendre   -   ENTREE / BACK : quitter le combat", Y_AIDE);
    }

    /** Draws an image as large as possible in the screen, keeping its proportions. */
    private void dessinerImage(Texture t) {
        float[] size = fitToScreen(t.getWidth(), t.getHeight());
        batch.draw(t, (LARGEUR_ECRAN - size[0]) / 2, (HAUTEUR_ECRAN - size[1]) / 2, size[0], size[1]);
    }

    private void texteCentre(String s, float y) {
        layout.setText(font, s);
        font.draw(batch, s, (LARGEUR_ECRAN - layout.width) / 2, y);
    }

    private void texte(String s, float x, float y, boolean alignDroite) {
        layout.setText(font, s);
        font.draw(batch, s, alignDroite ? x - layout.width : x, y);
    }

    /** Releases the font and the textures. */
    public void dispose() {
        font.dispose();
        texKo.dispose();
        texWin.dispose();
        texLose.dispose();
        texPause.dispose();
        blanc.dispose();
    }
}
