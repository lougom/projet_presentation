package screen;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Input;
import game.MyGame;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import com.badlogic.gdx.Screen;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Tests of {@link FightScreen}: choice of the frame action from the keys, choice of the
 * characters, and the key handling with a fake keyboard.
 */
class FightScreenTry {

    private MyGame game;
    private Input input;
    private MapBackground fond;
    private FightHud hud;
    private Match match;
    private FightScreen screen;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        game = mock(MyGame.class);
        input = mock(Input.class);
        Gdx.input = input;
        fond = mock(MapBackground.class);
        hud = mock(FightHud.class);
        match = mock(Match.class);
        match.phase = Match.Phase.COMBAT;
        screen = new FightScreen(game, "map1", 0, 1);
        screen.injecter(fond, hud, match);
    }

    /** Cleans up after each test. */
    @AfterEach
    void tearDown() {
        Gdx.input = null;
    }

    /** Helper of the tests: press. */
    private void press(int... keys) {
        for (int key : keys)
            when(input.isKeyJustPressed(key)).thenReturn(true);
    }

    // --- decide ---

    /** decide : en jeu sans touche, le jeu avance */
    @Test
    @DisplayName("decide : en jeu sans touche, le jeu avance")
    void decideRunsWithoutKey() {
        assertEquals(FightScreen.Action.RUN, FightScreen.decide(false, false, false, false));
    }

    /** decide : ECHAP en jeu met en pause */
    @Test
    @DisplayName("decide : ECHAP en jeu met en pause")
    void decideEscapePauses() {
        assertEquals(FightScreen.Action.PAUSE, FightScreen.decide(false, false, true, false));
    }

    /** decide : ENTREE en jeu (match en cours) ne fait rien de spécial */
    @Test
    @DisplayName("decide : ENTREE en jeu (match en cours) ne fait rien de spécial")
    void decideEnterIgnoredDuringMatch() {
        assertEquals(FightScreen.Action.RUN, FightScreen.decide(false, false, false, true));
    }

    /** decide : en pause sans touche, tout est figé */
    @Test
    @DisplayName("decide : en pause sans touche, tout est figé")
    void decideFrozenInPause() {
        assertEquals(FightScreen.Action.FREEZE, FightScreen.decide(true, false, false, false));
    }

    /** decide : ECHAP en pause reprend le jeu */
    @Test
    @DisplayName("decide : ECHAP en pause reprend le jeu")
    void decideEscapeResumes() {
        assertEquals(FightScreen.Action.RESUME, FightScreen.decide(true, false, true, false));
    }

    /** decide : ENTREE en pause retourne au lobby */
    @Test
    @DisplayName("decide : ENTREE en pause retourne au lobby")
    void decideEnterInPauseLeaves() {
        assertEquals(FightScreen.Action.LOBBY, FightScreen.decide(true, false, false, true));
    }

    /** decide : ECHAP et ENTREE ensemble en pause, ECHAP gagne */
    @Test
    @DisplayName("decide : ECHAP et ENTREE ensemble en pause, ECHAP gagne")
    void decideEscapeBeatsEnterInPause() {
        assertEquals(FightScreen.Action.RESUME, FightScreen.decide(true, false, true, true));
    }

    /** decide : ENTREE à la fin du match retourne au lobby */
    @Test
    @DisplayName("decide : ENTREE à la fin du match retourne au lobby")
    void decideEnterAtEndLeaves() {
        assertEquals(FightScreen.Action.LOBBY, FightScreen.decide(false, true, false, true));
    }

    /** decide : ECHAP à la fin du match ne met pas en pause */
    @Test
    @DisplayName("decide : ECHAP à la fin du match ne met pas en pause")
    void decideEscapeAtEndDoesNotPause() {
        assertEquals(FightScreen.Action.RUN, FightScreen.decide(false, true, true, false));
    }

    // --- nomPersonnage ---

    /** nomPersonnage rend le nom à l'index demandé */
    @Test
    @DisplayName("nomPersonnage rend le nom à l'index demandé")
    void nomPersonnageInRange() {
        List<String> noms = Arrays.asList("chun", "ken", "ryu");
        assertEquals("chun", FightScreen.nomPersonnage(noms, 0));
        assertEquals("ryu", FightScreen.nomPersonnage(noms, 2));
    }

    /** nomPersonnage rend le personnage par défaut si l'index est hors de la liste */
    @Test
    @DisplayName("nomPersonnage rend le personnage par défaut si l'index est hors de la liste")
    void nomPersonnageOutOfRange() {
        List<String> noms = Arrays.asList("chun", "ken");
        assertEquals(PERSONNAGE_PAR_DEFAUT, FightScreen.nomPersonnage(noms, -1));
        assertEquals(PERSONNAGE_PAR_DEFAUT, FightScreen.nomPersonnage(noms, 2));
        assertEquals(PERSONNAGE_PAR_DEFAUT, FightScreen.nomPersonnage(Collections.<String>emptyList(), 0));
    }

    // --- constructeurs ---

    /** Le constructeur garde la carte et les index des personnages */
    @Test
    @DisplayName("Le constructeur garde la carte et les index des personnages")
    void constructorKeepsArguments() {
        assertEquals("map1", screen.getNomMap());
        assertEquals(0, screen.getP1Index());
        assertEquals(1, screen.getP2Index());
    }

    /** Sans personnages donnés, l'écran utilise les index -1 (personnages par défaut) */
    @Test
    @DisplayName("Sans personnages donnés, l'écran utilise les index -1 (personnages par défaut)")
    void defaultCharacters() {
        FightScreen defaults = new FightScreen(game, "map2");
        assertEquals("map2", defaults.getNomMap());
        assertEquals(-1, defaults.getP1Index());
        assertEquals(-1, defaults.getP2Index());
    }

    // --- update ---

    /** update : sans touche, le fond et le match avancent */
    @Test
    @DisplayName("update : sans touche, le fond et le match avancent")
    void updateRuns() {
        screen.update(0.016f);
        verify(fond).update(0.016f);
        verify(match).update(0.016f);
        assertFalse(screen.isPaused());
    }

    /** update : ECHAP met en pause et rien n'avance pendant cette frame */
    @Test
    @DisplayName("update : ECHAP met en pause et rien n'avance pendant cette frame")
    void updateEscapePauses() {
        press(Input.Keys.ESCAPE);
        screen.update(0.016f);
        assertTrue(screen.isPaused());
        verifyNoInteractions(fond);
        verify(match, never()).update(anyFloat());
    }

    /** update : en pause, rien n'avance */
    @Test
    @DisplayName("update : en pause, rien n'avance")
    void updateFrozenInPause() {
        press(Input.Keys.ESCAPE);
        screen.update(0.016f);
        when(input.isKeyJustPressed(Input.Keys.ESCAPE)).thenReturn(false);

        screen.update(0.016f);

        assertTrue(screen.isPaused());
        verifyNoInteractions(fond);
        verify(match, never()).update(anyFloat());
    }

    /** update : ECHAP en pause reprend le jeu */
    @Test
    @DisplayName("update : ECHAP en pause reprend le jeu")
    void updateEscapeResumes() {
        press(Input.Keys.ESCAPE);
        screen.update(0.016f);
        assertTrue(screen.isPaused());

        screen.update(0.016f);
        assertFalse(screen.isPaused());
    }

    /** update : ENTREE en pause ouvre le lobby */
    @Test
    @DisplayName("update : ENTREE en pause ouvre le lobby")
    void updateEnterInPauseOpensLobby() {
        press(Input.Keys.ESCAPE);
        screen.update(0.016f);
        when(input.isKeyJustPressed(Input.Keys.ESCAPE)).thenReturn(false);
        press(Input.Keys.ENTER);

        screen.update(0.016f);

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(LobbyScreen.class, next.getValue());
    }

    /** update : ENTREE à la fin du match ouvre le lobby */
    @Test
    @DisplayName("update : ENTREE à la fin du match ouvre le lobby")
    void updateEnterAtEndOpensLobby() {
        match.phase = Match.Phase.FIN_MATCH;
        press(Input.Keys.ENTER);

        screen.update(0.016f);

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(LobbyScreen.class, next.getValue());
        verify(match, never()).update(anyFloat());
    }

    /** update : ENTREE pendant le match ne quitte pas le combat */
    @Test
    @DisplayName("update : ENTREE pendant le match ne quitte pas le combat")
    void updateEnterDuringMatchDoesNothing() {
        press(Input.Keys.ENTER);
        screen.update(0.016f);
        verify(game, never()).setScreen(any());
        verify(match).update(0.016f);
    }

    /** update : F1 active puis désactive l'affichage des boîtes de collision */
    @Test
    @DisplayName("update : F1 active puis désactive l'affichage des boîtes de collision")
    void updateF1TogglesDebug() {
        assertFalse(screen.isDebug());

        press(Input.Keys.F1);
        screen.update(0.016f);
        assertTrue(screen.isDebug());

        screen.update(0.016f);
        assertFalse(screen.isDebug());
    }
}
