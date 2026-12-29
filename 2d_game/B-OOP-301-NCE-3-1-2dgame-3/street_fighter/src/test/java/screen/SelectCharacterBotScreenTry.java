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
import java.util.Random;

/**
 * Tests of {@link SelectCharacterBotScreen}: configuration, list of characters, and the
 * random choice of the bot's character.
 */
class SelectCharacterBotScreenTry {

    private MyGame game;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        game = mock(MyGame.class);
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

    /** A random source that always answers the same number. */
    private static Random fixed(int value) {
        return new Random() {
            @Override
            public int nextInt(int bound) {
                return value;
            }
        };
    }

    /** Helper of the tests: screen. */
    private SelectCharacterBotScreen screen(Random random) {
        return new SelectCharacterBotScreen(game, random, name -> new HashMap<String, Object>());
    }

    /** Helper of the tests: opened map. */
    private SelectMapScreen openedMap() {
        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        return assertInstanceOf(SelectMapScreen.class, next.getValue());
    }

    // --- configuration ---

    /** Config : la clé FOND est obligatoire */
    @Test
    @DisplayName("Config : la clé FOND est obligatoire")
    void configRequiresBackground() {
        assertThrows(IllegalStateException.class,
                () -> new SelectCharacterBotScreen.Config(new HashMap<String, Object>()));
        assertThrows(IllegalStateException.class, () -> new SelectCharacterBotScreen.Config(null));
    }

    /** Config : valeurs par défaut quand seul FOND est donné */
    @Test
    @DisplayName("Config : valeurs par défaut quand seul FOND est donné")
    void configDefaults() {
        SelectCharacterBotScreen.Config cfg = new SelectCharacterBotScreen.Config(map("FOND", "fond.png"));
        assertEquals("fond.png", cfg.fond);
        assertEquals(800f, cfg.w);
        assertEquals(600f, cfg.h);
        assertEquals("assets/UI/Selection_of_characters/", cfg.dossier);
        assertEquals("assets/sprites/", cfg.dossierPersonnages);
    }

    /** Config : boutons par défaut, flèches centrées verticalement */
    @Test
    @DisplayName("Config : boutons par défaut, flèches centrées verticalement")
    void configDefaultButtons() {
        SelectCharacterBotScreen.Config cfg = new SelectCharacterBotScreen.Config(map("FOND", "f.png"));
        float flecheY = (600f - 42f) / 2f;

        assertEquals((800f - 200f) / 2f, cfg.valider.x);
        assertEquals(30f, cfg.valider.y);
        assertEquals(160f, cfg.valider.width);
        assertEquals(60f, cfg.valider.height);

        assertEquals(200f, cfg.gauche.x);
        assertEquals(flecheY, cfg.gauche.y);
        assertEquals(800f - 300f, cfg.droite.x);
        assertEquals(flecheY, cfg.droite.y);
        assertEquals(50f, cfg.droite.width);
        assertEquals(42f, cfg.droite.height);
    }

    /** Config : la flèche de droite par défaut suit la largeur de l'écran */
    @Test
    @DisplayName("Config : la flèche de droite par défaut suit la largeur de l'écran")
    void configRightArrowFollowsWidth() {
        SelectCharacterBotScreen.Config cfg = new SelectCharacterBotScreen.Config(map("FOND", "f.png", "W", 1000));
        assertEquals(700f, cfg.droite.x);
    }

    /** Config : les valeurs données remplacent les valeurs par défaut */
    @Test
    @DisplayName("Config : les valeurs données remplacent les valeurs par défaut")
    void configOverrides() {
        SelectCharacterBotScreen.Config cfg = new SelectCharacterBotScreen.Config(map(
                "FOND", "f.png", "W", 1024, "H", 768, "DOSSIER", "d/", "DOSSIER_PERSONNAGES", "p/",
                "buttons", map(
                        "btnValider", map("x", 1, "y", 2, "width", 3, "height", 4),
                        "btnGauche", map("x", 7))));

        assertEquals(1024f, cfg.w);
        assertEquals(768f, cfg.h);
        assertEquals("d/", cfg.dossier);
        assertEquals("p/", cfg.dossierPersonnages);
        assertEquals(1f, cfg.valider.x);
        assertEquals(4f, cfg.valider.height);
        assertEquals(7f, cfg.gauche.x);
        assertEquals(50f, cfg.gauche.width);
    }

    // --- liste des personnages ---

    /** definirNoms règle les bornes de la sélection */
    @Test
    @DisplayName("definirNoms règle les bornes de la sélection")
    void definirNomsSetsBounds() {
        SelectCharacterBotScreen screen = screen(new Random());
        screen.definirNoms(Arrays.asList("ryu", "ken", "chun"));
        assertEquals(3, screen.getSelection().size());
        assertEquals(0, screen.getIndex());
    }

    /** definirNoms sans personnage lève une IllegalStateException */
    @Test
    @DisplayName("definirNoms sans personnage lève une IllegalStateException")
    void definirNomsEmptyThrows() {
        SelectCharacterBotScreen screen = screen(new Random());
        assertThrows(IllegalStateException.class, () -> screen.definirNoms(Collections.<String>emptyList()));
    }

    /** La sélection s'arrête aux bornes de la liste */
    @Test
    @DisplayName("La sélection s'arrête aux bornes de la liste")
    void selectionStopsAtBounds() {
        SelectCharacterBotScreen screen = screen(new Random());
        screen.definirNoms(Arrays.asList("a", "b"));

        assertFalse(screen.getSelection().previous());
        assertTrue(screen.getSelection().next());
        assertFalse(screen.getSelection().next());
        assertEquals(1, screen.getIndex());
    }

    // --- valider ---

    /** Valider ouvre le choix de la carte avec le personnage choisi */
    @Test
    @DisplayName("Valider ouvre le choix de la carte avec le personnage choisi")
    void validerKeepsPlayerCharacter() {
        SelectCharacterBotScreen screen = screen(fixed(0));
        screen.definirNoms(Arrays.asList("a", "b", "c"));
        screen.getSelection().next();

        screen.valider();

        assertEquals(1, openedMap().getP1Index());
    }

    /** Le bot ne prend jamais le personnage du joueur (tirage avant le joueur) */
    @Test
    @DisplayName("Le bot ne prend jamais le personnage du joueur (tirage avant le joueur)")
    void botNeverPicksPlayerCharacterBefore() {
        SelectCharacterBotScreen screen = screen(fixed(0));
        screen.definirNoms(Arrays.asList("a", "b", "c"));
        screen.getSelection().next();

        screen.valider();

        assertEquals(0, openedMap().getP2Index());
    }

    /** Le bot ne prend jamais le personnage du joueur (tirage après le joueur) */
    @Test
    @DisplayName("Le bot ne prend jamais le personnage du joueur (tirage après le joueur)")
    void botNeverPicksPlayerCharacterAfter() {
        SelectCharacterBotScreen screen = screen(fixed(1));
        screen.definirNoms(Arrays.asList("a", "b", "c"));
        screen.getSelection().next();

        screen.valider();

        assertEquals(2, openedMap().getP2Index());
    }

    /** Avec un seul personnage, le bot prend le même que le joueur */
    @Test
    @DisplayName("Avec un seul personnage, le bot prend le même que le joueur")
    void singleCharacterBotMirrorsPlayer() {
        SelectCharacterBotScreen screen = screen(new Random());
        screen.definirNoms(Collections.singletonList("seul"));

        screen.valider();

        SelectMapScreen map = openedMap();
        assertEquals(0, map.getP1Index());
        assertEquals(0, map.getP2Index());
    }

    /** Sur de nombreux tirages, l'index du bot est toujours valide et différent de celui du joueur */
    @Test
    @DisplayName("Sur de nombreux tirages, l'index du bot est toujours valide et différent de celui du joueur")
    void botIndexAlwaysValidAndDifferent() {
        Random random = new Random(7);
        for (int playerIndex = 0; playerIndex < 4; playerIndex++) {
            for (int i = 0; i < 100; i++) {
                MyGame freshGame = mock(MyGame.class);
                SelectCharacterBotScreen screen = new SelectCharacterBotScreen(
                        freshGame, random, name -> new HashMap<String, Object>());
                screen.definirNoms(Arrays.asList("a", "b", "c", "d"));
                for (int k = 0; k < playerIndex; k++)
                    screen.getSelection().next();

                screen.valider();

                ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
                verify(freshGame).setScreen(next.capture());
                SelectMapScreen map = (SelectMapScreen) next.getValue();
                assertEquals(playerIndex, map.getP1Index());
                assertNotEquals(playerIndex, map.getP2Index());
                assertTrue(map.getP2Index() >= 0 && map.getP2Index() < 4);
            }
        }
    }

    // --- clavier ---

    /** ECHAP retourne au lobby */
    @Test
    @DisplayName("ECHAP retourne au lobby")
    void escapeReturnsToLobby() {
        Input input = mock(Input.class);
        when(input.isKeyJustPressed(Input.Keys.ESCAPE)).thenReturn(true);
        Gdx.input = input;

        screen(new Random()).handleInput();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(LobbyScreen.class, next.getValue());
    }

    /** Sans touche, l'écran ne change pas */
    @Test
    @DisplayName("Sans touche, l'écran ne change pas")
    void noKeyNoChange() {
        Gdx.input = mock(Input.class);
        screen(new Random()).handleInput();
        verify(game, never()).setScreen(any());
    }
}
