package screen;

import static org.junit.jupiter.api.Assertions.*;

import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.scenes.scene2d.InputEvent;
import com.badlogic.gdx.scenes.scene2d.ui.Image;
import com.badlogic.gdx.scenes.scene2d.utils.ClickListener;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Tests of {@link ScreenUtil}: configuration reading, selection, geometry and button.
 */
class ScreenUtilTry {

    /** Helper of the tests: map. */
    private static Map<String, Object> map(Object... keyValues) {
        Map<String, Object> m = new HashMap<>();
        for (int i = 0; i < keyValues.length; i += 2)
            m.put((String) keyValues[i], keyValues[i + 1]);
        return m;
    }

    // --- getFloat / getString / getMap ---

    /** getFloat lit un nombre, quel que soit son type */
    @Test
    @DisplayName("getFloat lit un nombre, quel que soit son type")
    void getFloatReadsAnyNumber() {
        Map<String, Object> m = map("a", 3, "b", 2.5d, "c", 1.25f);
        assertEquals(3f, ScreenUtil.getFloat(m, "a", 0f));
        assertEquals(2.5f, ScreenUtil.getFloat(m, "b", 0f));
        assertEquals(1.25f, ScreenUtil.getFloat(m, "c", 0f));
    }

    /** getFloat rend la valeur par défaut si la clé manque, n'est pas un nombre ou si la map est null */
    @Test
    @DisplayName("getFloat rend la valeur par défaut si la clé manque, n'est pas un nombre ou si la map est null")
    void getFloatDefaults() {
        assertEquals(7f, ScreenUtil.getFloat(map(), "x", 7f));
        assertEquals(7f, ScreenUtil.getFloat(map("x", "texte"), "x", 7f));
        assertEquals(7f, ScreenUtil.getFloat(null, "x", 7f));
    }

    /** getString lit une chaîne ou rend la valeur par défaut */
    @Test
    @DisplayName("getString lit une chaîne ou rend la valeur par défaut")
    void getStringReadsOrDefaults() {
        assertEquals("abc", ScreenUtil.getString(map("s", "abc"), "s", "def"));
        assertEquals("def", ScreenUtil.getString(map(), "s", "def"));
        assertEquals("def", ScreenUtil.getString(map("s", 12), "s", "def"));
        assertEquals("def", ScreenUtil.getString(null, "s", "def"));
        assertNull(ScreenUtil.getString(map(), "s", null));
    }

    /** getMap rend la sous-map, ou une map vide (jamais null) */
    @Test
    @DisplayName("getMap rend la sous-map, ou une map vide (jamais null)")
    void getMapNeverNull() {
        Map<String, Object> inner = map("k", 1);
        assertSame(inner, ScreenUtil.getMap(map("in", inner), "in"));
        assertTrue(ScreenUtil.getMap(map(), "in").isEmpty());
        assertTrue(ScreenUtil.getMap(map("in", "pas une map"), "in").isEmpty());
        assertTrue(ScreenUtil.getMap(null, "in").isEmpty());
    }

    // --- Rect ---

    /** Rect.from prend les valeurs par défaut pour les clés absentes */
    @Test
    @DisplayName("Rect.from prend les valeurs par défaut pour les clés absentes")
    void rectDefaults() {
        ScreenUtil.Rect r = ScreenUtil.Rect.from(map(), 1f, 2f, 3f, 4f);
        assertEquals(1f, r.x);
        assertEquals(2f, r.y);
        assertEquals(3f, r.width);
        assertEquals(4f, r.height);
    }

    /** Rect.from garde les valeurs données, clé par clé */
    @Test
    @DisplayName("Rect.from garde les valeurs données, clé par clé")
    void rectOverridesPerKey() {
        ScreenUtil.Rect r = ScreenUtil.Rect.from(map("x", 10, "height", 99f), 1f, 2f, 3f, 4f);
        assertEquals(10f, r.x);
        assertEquals(2f, r.y);
        assertEquals(3f, r.width);
        assertEquals(99f, r.height);
    }

    // --- Selector ---

    /** Selector : une liste vide ne permet aucun mouvement */
    @Test
    @DisplayName("Selector : une liste vide ne permet aucun mouvement")
    void selectorEmpty() {
        ScreenUtil.Selector s = new ScreenUtil.Selector();
        assertEquals(0, s.index());
        assertFalse(s.hasPrevious());
        assertFalse(s.hasNext());
        assertFalse(s.next());
        assertFalse(s.previous());
    }

    /** Selector : next et previous s'arrêtent aux bornes */
    @Test
    @DisplayName("Selector : next et previous s'arrêtent aux bornes")
    void selectorStopsAtBounds() {
        ScreenUtil.Selector s = new ScreenUtil.Selector(3);
        assertFalse(s.previous());
        assertTrue(s.next());
        assertTrue(s.next());
        assertEquals(2, s.index());
        assertFalse(s.next());
        assertEquals(2, s.index());
        assertTrue(s.previous());
        assertEquals(1, s.index());
    }

    /** Selector : hasPrevious / hasNext suivent la position */
    @Test
    @DisplayName("Selector : hasPrevious / hasNext suivent la position")
    void selectorFlags() {
        ScreenUtil.Selector s = new ScreenUtil.Selector(2);
        assertFalse(s.hasPrevious());
        assertTrue(s.hasNext());
        s.next();
        assertTrue(s.hasPrevious());
        assertFalse(s.hasNext());
    }

    /** Selector.setSize ramène l'index dans la liste */
    @Test
    @DisplayName("Selector.setSize ramène l'index dans la liste")
    void selectorSetSizeClampsIndex() {
        ScreenUtil.Selector s = new ScreenUtil.Selector(5);
        while (s.next()) { /* go to the last element */ }
        assertEquals(4, s.index());
        s.setSize(2);
        assertEquals(1, s.index());
        s.setSize(0);
        assertEquals(0, s.index());
        assertEquals(0, s.size());
    }

    /** Selector : une taille négative devient 0 */
    @Test
    @DisplayName("Selector : une taille négative devient 0")
    void selectorNegativeSize() {
        assertEquals(0, new ScreenUtil.Selector(-4).size());
    }

    // --- randomOtherIndex ---

    /** A random source that always answers the same number. */
    private static Random fixed(int value) {
        return new Random() {
            @Override
            public int nextInt(int bound) {
                return value;
            }
        };
    }

    /** randomOtherIndex : sans autre élément, rend l'index lui-même */
    @Test
    @DisplayName("randomOtherIndex : sans autre élément, rend l'index lui-même")
    void randomOtherIndexSingle() {
        assertEquals(0, ScreenUtil.randomOtherIndex(0, 1, new Random()));
        assertEquals(0, ScreenUtil.randomOtherIndex(0, 0, new Random()));
    }

    /** randomOtherIndex : saute l'index à éviter */
    @Test
    @DisplayName("randomOtherIndex : saute l'index à éviter")
    void randomOtherIndexSkipsIndex() {
        assertEquals(0, ScreenUtil.randomOtherIndex(1, 3, fixed(0)));
        assertEquals(2, ScreenUtil.randomOtherIndex(1, 3, fixed(1)));
    }

    /** randomOtherIndex : ne rend jamais l'index à éviter et reste dans la liste */
    @Test
    @DisplayName("randomOtherIndex : ne rend jamais l'index à éviter et reste dans la liste")
    void randomOtherIndexNeverSame() {
        Random random = new Random(42);
        for (int size = 2; size <= 6; size++) {
            for (int index = 0; index < size; index++) {
                for (int i = 0; i < 200; i++) {
                    int other = ScreenUtil.randomOtherIndex(index, size, random);
                    assertNotEquals(index, other);
                    assertTrue(other >= 0 && other < size);
                }
            }
        }
    }

    // --- sorted ---

    /** sorted trie sans modifier la liste d'origine */
    @Test
    @DisplayName("sorted trie sans modifier la liste d'origine")
    void sortedCopies() {
        List<String> source = Arrays.asList("ryu", "ken", "chun");
        assertEquals(Arrays.asList("chun", "ken", "ryu"), ScreenUtil.sorted(source));
        assertEquals(Arrays.asList("ryu", "ken", "chun"), source);
    }

    // --- géométrie et fichiers ---

    /** previewWidth garde les proportions */
    @Test
    @DisplayName("previewWidth garde les proportions")
    void previewWidthKeepsRatio() {
        assertEquals(300f, ScreenUtil.previewWidth(100, 100, 300));
        assertEquals(450f, ScreenUtil.previewWidth(3, 2, 300));
        assertEquals(150f, ScreenUtil.previewWidth(1, 2, 300));
    }

    /** previewWidth ne fait pas de division entière */
    @Test
    @DisplayName("previewWidth ne fait pas de division entière")
    void previewWidthNoIntegerDivision() {
        assertEquals(1.5f * 300, ScreenUtil.previewWidth(3, 2, 300), 0.001f);
    }

    /** previewWidth rend 0 si la hauteur de l'image n'est pas positive */
    @Test
    @DisplayName("previewWidth rend 0 si la hauteur de l'image n'est pas positive")
    void previewWidthZeroHeight() {
        assertEquals(0f, ScreenUtil.previewWidth(100, 0, 300));
    }

    /** centeredX centre un élément dans un conteneur */
    @Test
    @DisplayName("centeredX centre un élément dans un conteneur")
    void centeredXCenters() {
        assertEquals(300f, ScreenUtil.centeredX(800f, 200f));
        assertEquals(0f, ScreenUtil.centeredX(800f, 800f));
        assertEquals(-50f, ScreenUtil.centeredX(100f, 200f));
    }

    /** isImageExtension accepte gif, png, jpg, jpeg (casse libre) et refuse le reste */
    @Test
    @DisplayName("isImageExtension accepte gif, png, jpg, jpeg (casse libre) et refuse le reste")
    void imageExtensions() {
        for (String ext : new String[] { "gif", "png", "jpg", "jpeg", "GIF", "PnG" })
            assertTrue(ScreenUtil.isImageExtension(ext), ext);
        for (String ext : new String[] { "txt", "", "gifx", "json" })
            assertFalse(ScreenUtil.isImageExtension(ext), ext);
        assertFalse(ScreenUtil.isImageExtension(null));
    }

    // --- createButton ---

    /** createButton place le bouton aux bonnes position et taille */
    @Test
    @DisplayName("createButton place le bouton aux bonnes position et taille")
    void createButtonBounds() {
        Image img = ScreenUtil.createButton(Mockito.mock(TextureRegion.class), 10, 20, 30, 40, () -> { });
        assertEquals(10f, img.getX());
        assertEquals(20f, img.getY());
        assertEquals(30f, img.getWidth());
        assertEquals(40f, img.getHeight());
    }

    /** createButton : le bouton s'assombrit à l'appui et redevient normal au relâchement */
    @Test
    @DisplayName("createButton : le bouton s'assombrit à l'appui et redevient normal au relâchement")
    void createButtonDarkensWhilePressed() {
        Image img = ScreenUtil.createButton(Mockito.mock(TextureRegion.class), 0, 0, 50, 40, () -> { });
        ClickListener listener = (ClickListener) img.getListeners().first();
        InputEvent event = new InputEvent();
        event.setListenerActor(img);

        listener.touchDown(event, 5, 5, 0, 0);
        assertEquals(ScreenUtil.PRESSED_SHADE, img.getColor().r, 0.0001f);
        assertEquals(1f, img.getColor().a, 0.0001f);

        listener.touchUp(event, 5, 5, 0, 0);
        assertEquals(1f, img.getColor().r, 0.0001f);
        assertEquals(1f, img.getColor().g, 0.0001f);
        assertEquals(1f, img.getColor().b, 0.0001f);
    }

    /** createButton : un clic lance l'action */
    @Test
    @DisplayName("createButton : un clic lance l'action")
    void createButtonRunsActionOnClick() {
        AtomicInteger calls = new AtomicInteger();
        Image img = ScreenUtil.createButton(Mockito.mock(TextureRegion.class), 0, 0, 50, 40, calls::incrementAndGet);
        ClickListener listener = (ClickListener) img.getListeners().first();
        InputEvent event = new InputEvent();
        event.setListenerActor(img);

        listener.touchDown(event, 5, 5, 0, 0);
        listener.touchUp(event, 5, 5, 0, 0);

        assertEquals(1, calls.get());
    }

    /** createButton : relâcher en dehors du bouton ne lance pas l'action */
    @Test
    @DisplayName("createButton : relâcher en dehors du bouton ne lance pas l'action")
    void createButtonNoActionWhenReleasedOutside() {
        AtomicInteger calls = new AtomicInteger();
        Image img = ScreenUtil.createButton(Mockito.mock(TextureRegion.class), 0, 0, 50, 40, calls::incrementAndGet);
        ClickListener listener = (ClickListener) img.getListeners().first();
        InputEvent event = new InputEvent();
        event.setListenerActor(img);

        listener.touchDown(event, 5, 5, 0, 0);
        listener.touchUp(event, 500, 500, 0, 0);

        assertEquals(0, calls.get());
    }
}
