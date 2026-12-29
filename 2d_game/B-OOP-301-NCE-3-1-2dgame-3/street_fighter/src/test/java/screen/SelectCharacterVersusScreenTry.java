package screen;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Input;
import com.badlogic.gdx.Screen;
import game.MyGame;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/**
 * Tests of {@link SelectCharacterVersusScreen}: configuration, list of characters, the two
 * independent selections and the ways out of the screen.
 */
class SelectCharacterVersusScreenTry {

    private MyGame game;
    private SelectCharacterVersusScreen screen;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        game = mock(MyGame.class);
        screen = new SelectCharacterVersusScreen(game, name -> new HashMap<String, Object>());
    }

    /** Cleans up after each test. */
    @AfterEach
    void tearDown() {
        Gdx.input = null;
    }

    /** Helper of the tests: map. */
    private static Map<String, Object> map(Object... keyValues) {
        Map<String, Object> m = new HashMap<>();
        for (int i = 0; i < keyValues.length; i += 2)
            m.put((String) keyValues[i], keyValues[i + 1]);
        return m;
    }

    // --- configuration ---

    /** Config : valeurs par défaut quand la configuration est vide */
    @Test
    @DisplayName("Config : valeurs par défaut quand la configuration est vide")
    void configDefaults() {
        SelectCharacterVersusScreen.Config cfg = new SelectCharacterVersusScreen.Config(new HashMap<String, Object>());
        assertEquals(800f, cfg.w);
        assertEquals(600f, cfg.h);
        assertEquals("assets/UI/Selection_of_characters/", cfg.folder);
        assertEquals("assets/sprites/", cfg.charactersFolder);
        assertEquals("assets/UI/Selection_of_characters/1vs1.png", cfg.backgroundPath);
    }

    /** Config : boutons par défaut, flèches centrées verticalement */
    @Test
    @DisplayName("Config : boutons par défaut, flèches centrées verticalement")
    void configDefaultButtons() {
        SelectCharacterVersusScreen.Config cfg = new SelectCharacterVersusScreen.Config(null);
        float arrowY = (600f - 42f) / 2f;

        assertEquals((800f - 200f) / 2f, cfg.validate.x);
        assertEquals(30f, cfg.validate.y);
        assertEquals(160f, cfg.validate.width);
        assertEquals(60f, cfg.validate.height);

        assertEquals(25f, cfg.p1Left.x);
        assertEquals(330f, cfg.p1Right.x);
        assertEquals(420f, cfg.p2Left.x);
        assertEquals(720f, cfg.p2Right.x);
        for (ScreenUtil.Rect arrow : Arrays.asList(cfg.p1Left, cfg.p1Right, cfg.p2Left, cfg.p2Right)) {
            assertEquals(arrowY, arrow.y);
            assertEquals(50f, arrow.width);
            assertEquals(42f, arrow.height);
        }
    }

    /** Config : la hauteur de l'écran décale les flèches par défaut */
    @Test
    @DisplayName("Config : la hauteur de l'écran décale les flèches par défaut")
    void configArrowsFollowHeight() {
        SelectCharacterVersusScreen.Config cfg = new SelectCharacterVersusScreen.Config(map("H", 800));
        assertEquals((800f - 42f) / 2f, cfg.p1Left.y);
    }

    /** Config : les valeurs données remplacent les valeurs par défaut */
    @Test
    @DisplayName("Config : les valeurs données remplacent les valeurs par défaut")
    void configOverrides() {
        SelectCharacterVersusScreen.Config cfg = new SelectCharacterVersusScreen.Config(map(
                "W", 1024, "H", 768, "FOLDER", "f/", "CHARACTERS_FOLDER", "c/", "BACKGROUND_PATH", "b.png",
                "buttons", map(
                        "btnValidate", map("x", 1, "y", 2, "width", 3, "height", 4),
                        "btnP2Right", map("x", 99))));

        assertEquals(1024f, cfg.w);
        assertEquals(768f, cfg.h);
        assertEquals("f/", cfg.folder);
        assertEquals("c/", cfg.charactersFolder);
        assertEquals("b.png", cfg.backgroundPath);
        assertEquals(1f, cfg.validate.x);
        assertEquals(2f, cfg.validate.y);
        assertEquals(3f, cfg.validate.width);
        assertEquals(4f, cfg.validate.height);
        assertEquals(99f, cfg.p2Right.x);
        assertEquals(50f, cfg.p2Right.width);
    }

    /** Config : une section buttons absente ne plante pas (elle plantait avant) */
    @Test
    @DisplayName("Config : une section buttons absente ne plante pas (elle plantait avant)")
    void configWithoutButtonsSection() {
        assertDoesNotThrow(() -> new SelectCharacterVersusScreen.Config(map("W", 800)));
    }

    // --- liste des personnages ---

    /** definirNoms trie les noms et règle les bornes des deux joueurs */
    @Test
    @DisplayName("definirNoms trie les noms et règle les bornes des deux joueurs")
    void definirNomsSortsAndSetsBounds() {
        screen.definirNoms(Arrays.asList("ryu", "ken", "chun"));
        assertEquals(3, screen.getP1Selector().size());
        assertEquals(3, screen.getP2Selector().size());
        assertEquals(0, screen.getP1Index());
        assertEquals(0, screen.getP2Index());
    }

    /** definirNoms sans personnage lève une IllegalStateException */
    @Test
    @DisplayName("definirNoms sans personnage lève une IllegalStateException")
    void definirNomsEmptyThrows() {
        assertThrows(IllegalStateException.class, () -> screen.definirNoms(Collections.<String>emptyList()));
    }

    /** Les deux joueurs choisissent leur personnage indépendamment */
    @Test
    @DisplayName("Les deux joueurs choisissent leur personnage indépendamment")
    void playersChooseIndependently() {
        screen.definirNoms(Arrays.asList("a", "b", "c"));

        screen.getP1Selector().next();
        screen.getP1Selector().next();
        screen.getP2Selector().next();

        assertEquals(2, screen.getP1Index());
        assertEquals(1, screen.getP2Index());
    }

    /** Chaque joueur s'arrête aux bornes de la liste */
    @Test
    @DisplayName("Chaque joueur s'arrête aux bornes de la liste")
    void playersStopAtBounds() {
        screen.definirNoms(Arrays.asList("a", "b"));

        assertFalse(screen.getP1Selector().previous());
        assertTrue(screen.getP2Selector().next());
        assertFalse(screen.getP2Selector().next());
        assertEquals(1, screen.getP2Index());
    }

    // --- sorties de l'écran ---

    /** Valider ouvre le choix de la carte avec les deux personnages choisis */
    @Test
    @DisplayName("Valider ouvre le choix de la carte avec les deux personnages choisis")
    void validateOpensMapSelection() {
        screen.definirNoms(Arrays.asList("a", "b", "c"));
        screen.getP1Selector().next();
        screen.getP2Selector().next();
        screen.getP2Selector().next();

        screen.validate();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        SelectMapScreen map = assertInstanceOf(SelectMapScreen.class, next.getValue());
        assertEquals(1, map.getP1Index());
        assertEquals(2, map.getP2Index());
    }

    /** ECHAP retourne au lobby */
    @Test
    @DisplayName("ECHAP retourne au lobby")
    void escapeReturnsToLobby() {
        Input input = mock(Input.class);
        when(input.isKeyJustPressed(Input.Keys.ESCAPE)).thenReturn(true);
        Gdx.input = input;

        screen.handleInput();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(LobbyScreen.class, next.getValue());
    }

    /** Sans touche, l'écran ne change pas */
    @Test
    @DisplayName("Sans touche, l'écran ne change pas")
    void noKeyNoChange() {
        Gdx.input = mock(Input.class);
        screen.handleInput();
        verify(game, never()).setScreen(any());
    }
}
