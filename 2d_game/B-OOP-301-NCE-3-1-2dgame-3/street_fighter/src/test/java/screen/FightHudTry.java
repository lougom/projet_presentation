package screen;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.graphics.Color;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.BitmapFont;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Tests of {@link FightHud}: the colors, sizes and texts are checked without OpenGL,
 * with a fake {@link FightHud.ResourceLoader}.
 */
class FightHudTry {

    private FightHud.ResourceLoader loader;
    private BitmapFont font;
    private Texture ko, win, lose, pause, blanc;
    private FightHud hud;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        loader = mock(FightHud.ResourceLoader.class);
        font = mock(BitmapFont.class);
        ko = mock(Texture.class);
        win = mock(Texture.class);
        lose = mock(Texture.class);
        pause = mock(Texture.class);
        blanc = mock(Texture.class);

        when(loader.loadFont()).thenReturn(font);
        when(loader.loadTexture(DOSSIER_UI + "endgame/Ko.png")).thenReturn(ko);
        when(loader.loadTexture(DOSSIER_UI + "endgame/Win.png")).thenReturn(win);
        when(loader.loadTexture(DOSSIER_UI + "endgame/Lose.png")).thenReturn(lose);
        when(loader.loadTexture(DOSSIER_UI + "Pause/Pause.png")).thenReturn(pause);
        when(loader.loadWhitePixel()).thenReturn(blanc);

        hud = new FightHud(loader);
    }

    // --- chargement et libération ---

    /** Le constructeur charge la police, les 4 images et le pixel blanc */
    @Test
    @DisplayName("Le constructeur charge la police, les 4 images et le pixel blanc")
    void constructorLoadsResources() {
        verify(loader).loadFont();
        verify(loader).loadTexture(DOSSIER_UI + "endgame/Ko.png");
        verify(loader).loadTexture(DOSSIER_UI + "endgame/Win.png");
        verify(loader).loadTexture(DOSSIER_UI + "endgame/Lose.png");
        verify(loader).loadTexture(DOSSIER_UI + "Pause/Pause.png");
        verify(loader).loadWhitePixel();
        verifyNoMoreInteractions(loader);
    }

    /** dispose libère la police et les 5 textures */
    @Test
    @DisplayName("dispose libère la police et les 5 textures")
    void disposeReleasesEverything() {
        hud.dispose();
        verify(font).dispose();
        verify(ko).dispose();
        verify(win).dispose();
        verify(lose).dispose();
        verify(pause).dispose();
        verify(blanc).dispose();
    }

    // --- couleur de la barre ---

    /** La barre est verte quand la vie est pleine */
    @Test
    @DisplayName("La barre est verte quand la vie est pleine")
    void barColorGreenWhenFull() {
        assertEquals(Color.GREEN, hud.calculateBarColor(1f));
    }

    /** La barre est jaune à SEUIL_JAUNE (inclus) et rouge à SEUIL_ROUGE (inclus) */
    @Test
    @DisplayName("La barre est jaune à SEUIL_JAUNE (inclus) et rouge à SEUIL_ROUGE (inclus)")
    void barColorThresholds() {
        assertEquals(Color.YELLOW, hud.calculateBarColor((float) SEUIL_JAUNE));
        assertEquals(Color.RED, hud.calculateBarColor((float) SEUIL_ROUGE));
    }

    /** La barre est verte juste au-dessus de SEUIL_JAUNE, jaune juste au-dessus de SEUIL_ROUGE */
    @Test
    @DisplayName("La barre est verte juste au-dessus de SEUIL_JAUNE, jaune juste au-dessus de SEUIL_ROUGE")
    void barColorJustAboveThresholds() {
        assertEquals(Color.GREEN, hud.calculateBarColor((float) SEUIL_JAUNE + 0.001f));
        assertEquals(Color.YELLOW, hud.calculateBarColor((float) SEUIL_ROUGE + 0.001f));
    }

    /** La barre est rouge à 0 et en dessous */
    @Test
    @DisplayName("La barre est rouge à 0 et en dessous")
    void barColorRedWhenEmpty() {
        assertEquals(Color.RED, hud.calculateBarColor(0f));
        assertEquals(Color.RED, hud.calculateBarColor(-0.5f));
    }

    // --- largeur de la barre ---

    /** La barre pleine a la largeur LARGEUR_BARRE, la demi-barre la moitié */
    @Test
    @DisplayName("La barre pleine a la largeur LARGEUR_BARRE, la demi-barre la moitié")
    void barWidthFullAndHalf() {
        assertEquals((float) LARGEUR_BARRE, hud.calculateBarWidth(100f, 100f), 0.001f);
        assertEquals(LARGEUR_BARRE / 2f, hud.calculateBarWidth(50f, 100f), 0.001f);
    }

    /** La largeur de la barre n'est jamais négative */
    @Test
    @DisplayName("La largeur de la barre n'est jamais négative")
    void barWidthNeverNegative() {
        assertEquals(0f, hud.calculateBarWidth(-20f, 100f), 0.001f);
        assertEquals(0f, hud.calculateBarWidth(0f, 100f), 0.001f);
    }

    /** Une vie max à 0 donne une barre vide, sans NaN ni infini */
    @Test
    @DisplayName("Une vie max à 0 donne une barre vide, sans NaN ni infini")
    void barWidthZeroMax() {
        float width = hud.calculateBarWidth(10f, 0f);
        assertFalse(Float.isNaN(width) || Float.isInfinite(width));
        assertEquals(0f, width, 0.001f);
    }

    /** healthPart rend la part de vie restante */
    @Test
    @DisplayName("healthPart rend la part de vie restante")
    void healthPart() {
        assertEquals(0.25f, FightHud.healthPart(25f, 100f), 0.0001f);
        assertEquals(0f, FightHud.healthPart(-5f, 100f), 0.0001f);
        assertEquals(0f, FightHud.healthPart(5f, 0f), 0.0001f);
    }

    /** fillX : la barre du joueur part de x, celle du bot se vide vers la droite */
    @Test
    @DisplayName("fillX : la barre du joueur part de x, celle du bot se vide vers la droite")
    void fillX() {
        assertEquals(40f, FightHud.fillX(40f, 30f, false), 0.001f);
        assertEquals(40f + LARGEUR_BARRE - 30f, FightHud.fillX(40f, 30f, true), 0.001f);
        assertEquals(40f, FightHud.fillX(40f, LARGEUR_BARRE, true), 0.001f);
    }

    // --- textes ---

    /** formatTimer arrondit à la seconde supérieure et affiche m:ss */
    @Test
    @DisplayName("formatTimer arrondit à la seconde supérieure et affiche m:ss")
    void formatTimer() {
        assertEquals("1:30", FightHud.formatTimer(90f));
        assertEquals("1:31", FightHud.formatTimer(90.2f));
        assertEquals("0:59", FightHud.formatTimer(58.01f));
        assertEquals("0:05", FightHud.formatTimer(4.5f));
        assertEquals("0:00", FightHud.formatTimer(0f));
    }

    /** formatTimer ne descend jamais sous 0:00 */
    @Test
    @DisplayName("formatTimer ne descend jamais sous 0:00")
    void formatTimerNeverNegative() {
        assertEquals("0:00", FightHud.formatTimer(-3f));
    }

    /** victoires affiche une étoile par round gagné */
    @Test
    @DisplayName("victoires affiche une étoile par round gagné")
    void victoires() {
        assertEquals("  ", FightHud.victoires(0));
        assertEquals("  * ", FightHud.victoires(1));
        assertEquals("  * * ", FightHud.victoires(2));
    }

    /** Les libellés mettent le nom en majuscules, étoiles à droite pour le joueur et à gauche pour le bot */
    @Test
    @DisplayName("Les libellés mettent le nom en majuscules, étoiles à droite pour le joueur et à gauche pour le bot")
    void labels() {
        assertEquals("RYU  * ", FightHud.playerLabel("ryu", 1));
        assertEquals("  * * BOT KEN", FightHud.botLabel("Ken", 2));
        assertEquals("RYU  ", FightHud.playerLabel("ryu", 0));
        assertEquals("  BOT KEN", FightHud.botLabel("ken", 0));
    }

    /** En mode versus, le second combattant est affiché P2 au lieu de BOT. */
    @Test
    @DisplayName("En versus, le libellé du second joueur affiche P2")
    void labelVersus() {
        assertEquals("  * P2 KEN", FightHud.botLabel("ken", 1, true));
        assertEquals("  * BOT KEN", FightHud.botLabel("ken", 1, false));
    }

    /** L'intro affiche ROUND n puis FIGHT ! */
    @Test
    @DisplayName("L'intro affiche ROUND n puis FIGHT !")
    void introText() {
        assertEquals("ROUND 2", FightHud.introText(0f, 2));
        assertEquals("FIGHT !", FightHud.introText((float) DUREE_INTRO, 2));
    }

    /** L'intro bascule sur FIGHT ! à DUREE_INTRO * PART_INTRO_ROUND */
    @Test
    @DisplayName("L'intro bascule sur FIGHT ! à DUREE_INTRO * PART_INTRO_ROUND")
    void introTextSwitchPoint() {
        float switchTime = (float) (DUREE_INTRO * PART_INTRO_ROUND);
        assertEquals("ROUND 1", FightHud.introText(switchTime - 0.001f, 1));
        assertEquals("FIGHT !", FightHud.introText(switchTime, 1));
    }

    /** endResult : victoire, défaite ou égalité selon les rounds gagnés */
    @Test
    @DisplayName("endResult : victoire, défaite ou égalité selon les rounds gagnés")
    void endResult() {
        assertEquals(FightHud.EndResult.WIN, FightHud.endResult(2, 1));
        assertEquals(FightHud.EndResult.LOSE, FightHud.endResult(0, 2));
        assertEquals(FightHud.EndResult.DRAW, FightHud.endResult(1, 1));
        assertEquals(FightHud.EndResult.DRAW, FightHud.endResult(0, 0));
    }

    // --- image plein écran ---

    /** fitToScreen : une image de la taille de l'écran garde sa taille */
    @Test
    @DisplayName("fitToScreen : une image de la taille de l'écran garde sa taille")
    void fitToScreenSameSize() {
        float[] size = FightHud.fitToScreen((float) LARGEUR_ECRAN, (float) HAUTEUR_ECRAN);
        assertEquals((float) LARGEUR_ECRAN, size[0], 0.01f);
        assertEquals((float) HAUTEUR_ECRAN, size[1], 0.01f);
    }

    /** fitToScreen : une image 2 fois plus grande est réduite de moitié */
    @Test
    @DisplayName("fitToScreen : une image 2 fois plus grande est réduite de moitié")
    void fitToScreenShrinks() {
        float[] size = FightHud.fitToScreen(2f * (float) LARGEUR_ECRAN, 2f * (float) HAUTEUR_ECRAN);
        assertEquals((float) LARGEUR_ECRAN, size[0], 0.01f);
        assertEquals((float) HAUTEUR_ECRAN, size[1], 0.01f);
    }

    /** fitToScreen : une image très large touche les bords gauche et droit, sans déformation */
    @Test
    @DisplayName("fitToScreen : une image très large touche les bords gauche et droit, sans déformation")
    void fitToScreenWideImage() {
        float imageW = 4f * (float) LARGEUR_ECRAN;
        float imageH = 0.5f * (float) HAUTEUR_ECRAN;
        float[] size = FightHud.fitToScreen(imageW, imageH);
        assertEquals((float) LARGEUR_ECRAN, size[0], 0.01f);
        assertEquals(imageW / imageH, size[0] / size[1], 0.001f);
        assertTrue(size[1] <= (float) HAUTEUR_ECRAN);
    }

    /** fitToScreen : une image très haute touche le haut et le bas, sans déformation */
    @Test
    @DisplayName("fitToScreen : une image très haute touche le haut et le bas, sans déformation")
    void fitToScreenTallImage() {
        float imageW = 0.5f * (float) LARGEUR_ECRAN;
        float imageH = 4f * (float) HAUTEUR_ECRAN;
        float[] size = FightHud.fitToScreen(imageW, imageH);
        assertEquals((float) HAUTEUR_ECRAN, size[1], 0.01f);
        assertEquals(imageW / imageH, size[0] / size[1], 0.001f);
        assertTrue(size[0] <= (float) LARGEUR_ECRAN);
    }
}
