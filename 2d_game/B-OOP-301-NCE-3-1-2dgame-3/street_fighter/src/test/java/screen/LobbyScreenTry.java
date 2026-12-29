package screen;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.Application;
import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Screen;
import game.MyGame;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.HashMap;
import java.util.Map;

/**
 * Tests of {@link LobbyScreen}: reading of the configuration and actions of the three buttons.
 */
class LobbyScreenTry {

    private MyGame game;
    private LobbyScreen screen;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        game = mock(MyGame.class);
        screen = new LobbyScreen(game, name -> new HashMap<String, Object>());
    }

    /** Cleans up after each test. */
    @AfterEach
    void tearDown() {
        Gdx.app = null;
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
        LobbyScreen.Config cfg = new LobbyScreen.Config(new HashMap<String, Object>());
        assertEquals(800f, cfg.width);
        assertEquals(600f, cfg.height);
        assertEquals("assets/UI/lobby/", cfg.path);
        assertEquals(0.6f, cfg.scale);
        assertEquals(50f, cfg.espace);
        assertEquals(100f, cfg.padTop);
        assertEquals(100f, cfg.padLeft);
        assertEquals(380f, cfg.versusW);
        assertEquals(135f, cfg.versusH);
        assertEquals(380f, cfg.arcadeW);
        assertEquals(85f, cfg.arcadeH);
        assertEquals(230f, cfg.quitW);
        assertEquals(95f, cfg.quitH);
    }

    /** Config : une configuration null ne plante pas (valeurs par défaut) */
    @Test
    @DisplayName("Config : une configuration null ne plante pas (valeurs par défaut)")
    void configNull() {
        LobbyScreen.Config cfg = assertDoesNotThrow(() -> new LobbyScreen.Config(null));
        assertEquals(800f, cfg.width);
        assertEquals(0.6f, cfg.scale);
    }

    /** Config : une section buttons absente ne plante plus (elle plantait avant) */
    @Test
    @DisplayName("Config : une section buttons absente ne plante plus (elle plantait avant)")
    void configWithoutButtonsSection() {
        LobbyScreen.Config cfg = new LobbyScreen.Config(map("WIDTH", 1000));
        assertEquals(1000f, cfg.width);
        assertEquals(380f, cfg.versusW);
    }

    /** Config : les valeurs données remplacent les valeurs par défaut */
    @Test
    @DisplayName("Config : les valeurs données remplacent les valeurs par défaut")
    void configOverrides() {
        Map<String, Object> data = map(
                "WIDTH", 1024, "HEIGHT", 768f, "PATH", "autre/",
                "buttons", map(
                        "scale", 0.5, "espace", 10, "padTop", 20, "padLeft", 30,
                        "Versus", map("width", 100, "height", 50),
                        "Arcade", map("width", 110, "height", 55),
                        "Quit", map("width", 120, "height", 60)));

        LobbyScreen.Config cfg = new LobbyScreen.Config(data);

        assertEquals(1024f, cfg.width);
        assertEquals(768f, cfg.height);
        assertEquals("autre/", cfg.path);
        assertEquals(0.5f, cfg.scale);
        assertEquals(10f, cfg.espace);
        assertEquals(20f, cfg.padTop);
        assertEquals(30f, cfg.padLeft);
        assertEquals(100f, cfg.versusW);
        assertEquals(50f, cfg.versusH);
        assertEquals(110f, cfg.arcadeW);
        assertEquals(55f, cfg.arcadeH);
        assertEquals(120f, cfg.quitW);
        assertEquals(60f, cfg.quitH);
    }

    /** Config : une clé donnée sans les autres garde les défauts pour le reste */
    @Test
    @DisplayName("Config : une clé donnée sans les autres garde les défauts pour le reste")
    void configPartialOverride() {
        LobbyScreen.Config cfg = new LobbyScreen.Config(
                map("buttons", map("Versus", map("width", 200))));
        assertEquals(200f, cfg.versusW);
        assertEquals(135f, cfg.versusH);
        assertEquals(0.6f, cfg.scale);
    }

    // --- actions des boutons ---

    /** Versus ouvre la sélection de personnages du 1 contre 1 */
    @Test
    @DisplayName("Versus ouvre la sélection de personnages du 1 contre 1")
    void versusOpensCharacterSelection() {
        screen.ouvrirVersus();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(SelectCharacterVersusScreen.class, next.getValue());
    }

    /** Arcade ouvre la sélection de personnage contre le bot */
    @Test
    @DisplayName("Arcade ouvre la sélection de personnage contre le bot")
    void arcadeOpensBotSelection() {
        screen.ouvrirArcade();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(SelectCharacterBotScreen.class, next.getValue());
    }

    /** Quit ferme l'application sans changer d'écran */
    @Test
    @DisplayName("Quit ferme l'application sans changer d'écran")
    void quitExitsApplication() {
        Application app = mock(Application.class);
        Gdx.app = app;

        screen.quitter();

        verify(app).exit();
        verify(game, never()).setScreen(any());
    }
}
