package screen;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.graphics.GL20;
import com.badlogic.gdx.graphics.OrthographicCamera;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.Batch;
import com.badlogic.gdx.scenes.scene2d.Stage;
import com.badlogic.gdx.utils.viewport.Viewport;
import game.MyGame;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

/**
 * Tests of {@link MenuScreen}: the steps of its template method {@code render}
 * and the release of its resources, on a fake stage (no OpenGL).
 */
class MenuScreenTry {

    /** A menu that writes down when its steps are called. */
    private static class FakeMenu extends MenuScreen {
        final List<String> steps = new ArrayList<>();
        Runnable onInput = () -> { };

        FakeMenu(MyGame game) {
            super(game, name -> new HashMap<String, Object>());
        }

        @Override
        protected void handleInput() {
            steps.add("input");
            onInput.run();
        }

        @Override
        protected void drawBackground(Batch batch, float stateTime) {
            steps.add("background " + stateTime);
        }
    }

    private MyGame game;
    private Stage stage;
    private Viewport viewport;
    private Batch batch;
    private FakeMenu menu;

    /** Prepares a menu with a fake stage, shown by a fake game. */
    @BeforeEach
    void setUp() {
        Gdx.gl = mock(GL20.class);
        game = mock(MyGame.class);
        stage = mock(Stage.class);
        viewport = mock(Viewport.class);
        batch = mock(Batch.class);
        when(stage.getViewport()).thenReturn(viewport);
        when(stage.getBatch()).thenReturn(batch);
        when(stage.getCamera()).thenReturn(new OrthographicCamera());

        menu = new FakeMenu(game);
        menu.stage = stage;
        when(game.getScreen()).thenReturn(menu);
    }

    /** Removes the fake OpenGL. */
    @AfterEach
    void tearDown() {
        Gdx.gl = null;
    }

    /** render reads the keys, draws the background, then updates and draws the stage */
    @Test
    @DisplayName("render lit les touches, dessine le fond puis la scène")
    void renderRunsAllSteps() {
        menu.render(0.5f);
        menu.render(0.25f);

        assertEquals(List.of("input", "background 0.5", "input", "background 0.75"), menu.steps);
        verify(batch, times(2)).begin();
        verify(batch, times(2)).end();
        verify(stage).act(0.5f);
        verify(stage, times(2)).draw();
    }

    /** If the keys changed the screen, nothing more is drawn */
    @Test
    @DisplayName("Si les touches changent d'écran, plus rien n'est dessiné")
    void renderStopsWhenScreenChanged() {
        menu.onInput = () -> when(game.getScreen()).thenReturn(null);
        menu.render(0.1f);

        assertEquals(List.of("input"), menu.steps);
        verify(stage, never()).act(anyFloat());
        verify(stage, never()).draw();
    }

    /** resize updates the viewport and centers the camera */
    @Test
    @DisplayName("resize met à jour le viewport")
    void resizeUpdatesViewport() {
        menu.resize(1024, 768);
        verify(viewport).update(1024, 768, true);
    }

    /** hide releases the stage and every loaded texture */
    @Test
    @DisplayName("hide libère la scène et toutes les textures")
    void hideReleasesEverything() {
        Texture a = mock(Texture.class);
        Texture b = mock(Texture.class);
        menu.textures.add(a);
        menu.textures.add(b);

        menu.hide();

        verify(stage).dispose();
        verify(a).dispose();
        verify(b).dispose();
        assertEquals(0, menu.textures.size);
    }

    /** By default, a menu has no key and no background */
    @Test
    @DisplayName("Par défaut, un menu n'a ni touche ni fond")
    void defaultsDoNothing() {
        MenuScreen plain = new MenuScreen(game, name -> null) { };
        assertDoesNotThrow(() -> {
            plain.handleInput();
            plain.drawBackground(batch, 0);
        });
        verifyNoInteractions(batch);
    }
}
