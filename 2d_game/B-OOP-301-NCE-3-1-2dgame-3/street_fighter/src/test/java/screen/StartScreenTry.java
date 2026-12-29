package screen;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.Screen;
import game.MyGame;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.HashMap;
import java.util.Map;

/**
 * Tests of {@link StartScreen}: reading of the configuration and action of the start button.
 */
class StartScreenTry {

    /** Helper of the tests: map. */
    private static Map<String, Object> map(Object... keyValues) {
        Map<String, Object> m = new HashMap<>();
        for (int i = 0; i < keyValues.length; i += 2)
            m.put((String) keyValues[i], keyValues[i + 1]);
        return m;
    }

    /** Config : valeurs par défaut quand la configuration est vide */
    @Test
    @DisplayName("Config : valeurs par défaut quand la configuration est vide")
    void configDefaults() {
        StartScreen.Config cfg = new StartScreen.Config(new HashMap<String, Object>());
        assertEquals(800f, cfg.width);
        assertEquals(600f, cfg.height);
        assertEquals("assets/UI/start/", cfg.path);
        assertEquals(200f, cfg.buttonW);
        assertEquals(100f, cfg.buttonH);
        assertEquals(180f, cfg.padTop);
        assertEquals(30f, cfg.padRight);
    }

    /** Config : une configuration null ne plante pas */
    @Test
    @DisplayName("Config : une configuration null ne plante pas")
    void configNull() {
        StartScreen.Config cfg = assertDoesNotThrow(() -> new StartScreen.Config(null));
        assertEquals(800f, cfg.width);
    }

    /** Config : les valeurs données remplacent les valeurs par défaut */
    @Test
    @DisplayName("Config : les valeurs données remplacent les valeurs par défaut")
    void configOverrides() {
        StartScreen.Config cfg = new StartScreen.Config(map(
                "WIDTH", 1280, "HEIGHT", 720, "PATH", "ui/",
                "button", map("width", 300, "height", 150, "padTop", 10, "padRight", 5)));

        assertEquals(1280f, cfg.width);
        assertEquals(720f, cfg.height);
        assertEquals("ui/", cfg.path);
        assertEquals(300f, cfg.buttonW);
        assertEquals(150f, cfg.buttonH);
        assertEquals(10f, cfg.padTop);
        assertEquals(5f, cfg.padRight);
    }

    /** Config : une clé du bouton donnée seule garde les défauts pour le reste */
    @Test
    @DisplayName("Config : une clé du bouton donnée seule garde les défauts pour le reste")
    void configPartialButton() {
        StartScreen.Config cfg = new StartScreen.Config(map("button", map("padTop", 42)));
        assertEquals(42f, cfg.padTop);
        assertEquals(200f, cfg.buttonW);
        assertEquals(30f, cfg.padRight);
    }

    /** Le bouton de démarrage ouvre le lobby */
    @Test
    @DisplayName("Le bouton de démarrage ouvre le lobby")
    void startOpensLobby() {
        MyGame game = mock(MyGame.class);
        StartScreen screen = new StartScreen(game, name -> new HashMap<String, Object>());

        screen.demarrer();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(LobbyScreen.class, next.getValue());
    }

    /** Créer l'écran ne change pas d'écran */
    @Test
    @DisplayName("Créer l'écran ne change pas d'écran")
    void constructorDoesNotSwitchScreen() {
        MyGame game = mock(MyGame.class);
        new StartScreen(game, name -> new HashMap<String, Object>());
        verifyNoInteractions(game);
    }
}
