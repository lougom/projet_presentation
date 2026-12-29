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
 * Tests of {@link SelectMapScreen}: configuration, list of maps, selection and the two ways
 * out of the screen (start the fight, go back).
 */
class SelectMapScreenTry {

    private MyGame game;
    private SelectMapScreen screen;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        game = mock(MyGame.class);
        screen = new SelectMapScreen(game, 3, 5, name -> new HashMap<String, Object>());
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
        SelectMapScreen.Config cfg = new SelectMapScreen.Config(new HashMap<String, Object>());
        assertEquals(800f, cfg.w);
        assertEquals(600f, cfg.h);
        assertEquals("assets/UI/Select_the_map/", cfg.dossierUi);
        assertEquals("assets/UI/Select_the_map/Bouton/", cfg.dossierBnt);
        assertEquals("assets/maps/", cfg.dossierMap);
    }

    /** Config : le dossier des boutons suit le dossier UI si on ne le donne pas */
    @Test
    @DisplayName("Config : le dossier des boutons suit le dossier UI si on ne le donne pas")
    void configButtonFolderFollowsUiFolder() {
        SelectMapScreen.Config cfg = new SelectMapScreen.Config(map("DOSSIER_UI", "mon/ui/"));
        assertEquals("mon/ui/Bouton/", cfg.dossierBnt);
    }

    /** Config : le dossier des boutons donné garde sa valeur */
    @Test
    @DisplayName("Config : le dossier des boutons donné garde sa valeur")
    void configButtonFolderOverride() {
        SelectMapScreen.Config cfg = new SelectMapScreen.Config(map("DOSSIER_UI", "mon/ui/", "DOSSIER_BNT", "boutons/"));
        assertEquals("boutons/", cfg.dossierBnt);
    }

    /** Config : positions par défaut calculées à partir de la largeur de l'écran */
    @Test
    @DisplayName("Config : positions par défaut calculées à partir de la largeur de l'écran")
    void configDefaultPositionsFollowWidth() {
        SelectMapScreen.Config cfg = new SelectMapScreen.Config(map("W", 1000));
        assertEquals(1000f * 0.18f, cfg.preview.x, 0.01f);
        assertEquals(1000f * 0.637f, cfg.preview.width, 0.01f);
        assertEquals(500f - 93f, cfg.btnThisMap.x, 0.01f);
        assertEquals(1000f * 0.065f, cfg.btnLeft.x, 0.01f);
        assertEquals(1000f * 0.8375f, cfg.btnRight.x, 0.01f);
    }

    /** Config : tailles et hauteurs par défaut */
    @Test
    @DisplayName("Config : tailles et hauteurs par défaut")
    void configDefaultSizes() {
        SelectMapScreen.Config cfg = new SelectMapScreen.Config(null);
        assertEquals(130f, cfg.preview.y);
        assertEquals(328f, cfg.preview.height);
        assertEquals(40f, cfg.btnThisMap.y);
        assertEquals(176f, cfg.btnThisMap.width);
        assertEquals(70f, cfg.btnThisMap.height);
        assertEquals(250f, cfg.btnLeft.y);
        assertEquals(85f, cfg.btnLeft.width);
        assertEquals(60f, cfg.btnLeft.height);
        assertEquals(250f, cfg.btnRight.y);
    }

    /** Config : les positions données remplacent les valeurs par défaut */
    @Test
    @DisplayName("Config : les positions données remplacent les valeurs par défaut")
    void configOverridesPositions() {
        SelectMapScreen.Config cfg = new SelectMapScreen.Config(map(
                "mapPreview", map("x", 10, "y", 20, "width", 30, "height", 40),
                "btnLeft", map("x", 1, "y", 2)));

        assertEquals(10f, cfg.preview.x);
        assertEquals(20f, cfg.preview.y);
        assertEquals(30f, cfg.preview.width);
        assertEquals(40f, cfg.preview.height);
        assertEquals(1f, cfg.btnLeft.x);
        assertEquals(2f, cfg.btnLeft.y);
        assertEquals(85f, cfg.btnLeft.width);
    }

    // --- aperçu ---

    /** cheminApercu : première frame du dossier de la carte */
    @Test
    @DisplayName("cheminApercu : première frame du dossier de la carte")
    void previewPath() {
        assertEquals("assets/maps/dojo/frame_0_delay-0.1s.gif",
                SelectMapScreen.cheminApercu("assets/maps/", "dojo"));
    }

    // --- liste des cartes et sélection ---

    /** Au départ, la première carte est sélectionnée */
    @Test
    @DisplayName("Au départ, la première carte est sélectionnée")
    void startsOnFirstMap() {
        assertEquals(0, screen.getIndex());
    }

    /** definirMaps règle les bornes de la sélection */
    @Test
    @DisplayName("definirMaps règle les bornes de la sélection")
    void definirMapsSetsBounds() {
        screen.definirMaps(Arrays.asList("a", "b", "c"));
        ScreenUtil.Selector s = screen.getSelector();
        assertEquals(3, s.size());
        assertFalse(s.hasPrevious());
        assertTrue(s.hasNext());
    }

    /** La sélection avance et recule dans les cartes sans sortir de la liste */
    @Test
    @DisplayName("La sélection avance et recule dans les cartes sans sortir de la liste")
    void selectionMovesInsideList() {
        screen.definirMaps(Arrays.asList("a", "b"));
        ScreenUtil.Selector s = screen.getSelector();

        assertFalse(s.previous());
        assertTrue(s.next());
        assertEquals(1, screen.getIndex());
        assertFalse(s.next());
        assertEquals(1, screen.getIndex());
    }

    /** Remplacer la liste par une liste plus courte ramène l'index dans la liste */
    @Test
    @DisplayName("Remplacer la liste par une liste plus courte ramène l'index dans la liste")
    void shorterListClampsIndex() {
        screen.definirMaps(Arrays.asList("a", "b", "c"));
        screen.getSelector().next();
        screen.getSelector().next();
        assertEquals(2, screen.getIndex());

        screen.definirMaps(Collections.singletonList("a"));

        assertEquals(0, screen.getIndex());
    }

    // --- valider la carte ---

    /** Valider sans aucune carte ne fait rien */
    @Test
    @DisplayName("Valider sans aucune carte ne fait rien")
    void startWithoutMapDoesNothing() {
        screen.definirMaps(Collections.<String>emptyList());
        screen.lancerCombat();
        verify(game, never()).setScreen(any());
    }

    /** Valider lance le combat sur la carte choisie avec les deux personnages */
    @Test
    @DisplayName("Valider lance le combat sur la carte choisie avec les deux personnages")
    void startLaunchesFightOnSelectedMap() {
        screen.definirMaps(Arrays.asList("dojo", "plage", "ville"));
        screen.getSelector().next();

        screen.lancerCombat();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        FightScreen fight = assertInstanceOf(FightScreen.class, next.getValue());
        assertEquals("plage", fight.getNomMap());
        assertEquals(3, fight.getP1Index());
        assertEquals(5, fight.getP2Index());
    }

    /** Les index des personnages sont gardés tels que reçus */
    @Test
    @DisplayName("Les index des personnages sont gardés tels que reçus")
    void keepsCharacterIndexes() {
        assertEquals(3, screen.getP1Index());
        assertEquals(5, screen.getP2Index());
    }

    /** Sans personnages donnés, les deux index valent 0 */
    @Test
    @DisplayName("Sans personnages donnés, les deux index valent 0")
    void defaultCharacterIndexes() {
        SelectMapScreen simple = new SelectMapScreen(game, 0, 0, name -> new HashMap<String, Object>());
        assertEquals(0, simple.getP1Index());
        assertEquals(0, simple.getP2Index());
    }

    // --- clavier ---

    /** ECHAP revient à la sélection du personnage contre le bot */
    @Test
    @DisplayName("ECHAP revient à la sélection du personnage contre le bot")
    void escapeGoesBack() {
        Input input = mock(Input.class);
        when(input.isKeyJustPressed(Input.Keys.ESCAPE)).thenReturn(true);
        Gdx.input = input;

        screen.handleInput();

        ArgumentCaptor<Screen> next = ArgumentCaptor.forClass(Screen.class);
        verify(game).setScreen(next.capture());
        assertInstanceOf(SelectCharacterBotScreen.class, next.getValue());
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
