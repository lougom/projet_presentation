package screen;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyFloat;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.utils.Array;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Tests of {@link MapBackground}: reading of the file names, timing of the
 * animation and drawing, all without OpenGL.
 */
class MapBackgroundTry {

    // --- nom des fichiers ---

    /** extraireNumero prend le premier nombre du nom, ou 0 */
    @Test
    @DisplayName("extraireNumero prend le premier nombre du nom, ou 0")
    void extraireNumero() {
        assertEquals(12, MapBackground.extraireNumero("frame_12_delay-0.1s"));
        assertEquals(0, MapBackground.extraireNumero("frame_0_delay-0.1s"));
        assertEquals(7, MapBackground.extraireNumero("7"));
        assertEquals(0, MapBackground.extraireNumero("background"));
    }

    /** extraireDelai lit delay-Xs avec un point */
    @Test
    @DisplayName("extraireDelai lit delay-Xs avec un point")
    void extraireDelaiDot() {
        assertEquals(0.5f, MapBackground.extraireDelai("frame_1_delay-0.5s.gif"), 0.0001f);
    }

    /** extraireDelai lit delay-Xs avec une virgule */
    @Test
    @DisplayName("extraireDelai lit delay-Xs avec une virgule")
    void extraireDelaiComma() {
        assertEquals(0.25f, MapBackground.extraireDelai("frame_1_delay-0,25s.gif"), 0.0001f);
    }

    /** extraireDelai ignore la casse de delay */
    @Test
    @DisplayName("extraireDelai ignore la casse de delay")
    void extraireDelaiCaseInsensitive() {
        assertEquals(0.3f, MapBackground.extraireDelai("frame_1_DELAY-0.3s.png"), 0.0001f);
    }

    /** extraireDelai rend DELAI_DEFAUT quand le nom n'a pas de délai */
    @Test
    @DisplayName("extraireDelai rend DELAI_DEFAUT quand le nom n'a pas de délai")
    void extraireDelaiDefault() {
        assertEquals(MapBackground.DELAI_DEFAUT, MapBackground.extraireDelai("frame_1.png"), 0.0001f);
    }

    /** extraireDelai ne descend jamais sous DELAI_MIN (délai 0) */
    @Test
    @DisplayName("extraireDelai ne descend jamais sous DELAI_MIN (délai 0)")
    void extraireDelaiMinimum() {
        assertEquals(MapBackground.DELAI_MIN, MapBackground.extraireDelai("frame_1_delay-0s.gif"), 0.0001f);
    }

    /** analyser trie par numéro de frame, pas par ordre alphabétique */
    @Test
    @DisplayName("analyser trie par numéro de frame, pas par ordre alphabétique")
    void analyserSortsByNumber() {
        List<MapBackground.FrameInfo> infos = MapBackground.analyser(Arrays.asList(
                "frame_10_delay-0.1s.gif", "frame_2_delay-0.1s.gif", "frame_0_delay-0.1s.gif"));
        assertEquals(3, infos.size());
        assertEquals("frame_0_delay-0.1s.gif", infos.get(0).nom);
        assertEquals("frame_2_delay-0.1s.gif", infos.get(1).nom);
        assertEquals("frame_10_delay-0.1s.gif", infos.get(2).nom);
    }

    /** analyser garde l'ordre d'origine pour deux frames de même numéro */
    @Test
    @DisplayName("analyser garde l'ordre d'origine pour deux frames de même numéro")
    void analyserStableSort() {
        List<MapBackground.FrameInfo> infos = MapBackground.analyser(Arrays.asList("b_1.png", "a_1.png", "c_0.png"));
        assertEquals("c_0.png", infos.get(0).nom);
        assertEquals("b_1.png", infos.get(1).nom);
        assertEquals("a_1.png", infos.get(2).nom);
    }

    /** analyser ignore les fichiers qui ne sont pas des images */
    @Test
    @DisplayName("analyser ignore les fichiers qui ne sont pas des images")
    void analyserFiltersNonImages() {
        List<MapBackground.FrameInfo> infos = MapBackground.analyser(Arrays.asList(
                "frame_0.gif", "notes.txt", "frame_1.PNG", "data.json", "sans_extension", "frame_2.jpeg", "frame_3.jpg"));
        assertEquals(4, infos.size());
        assertEquals("frame_0.gif", infos.get(0).nom);
        assertEquals("frame_1.PNG", infos.get(1).nom);
        assertEquals("frame_2.jpeg", infos.get(2).nom);
        assertEquals("frame_3.jpg", infos.get(3).nom);
    }

    /** analyser garde le numéro et le délai de chaque frame */
    @Test
    @DisplayName("analyser garde le numéro et le délai de chaque frame")
    void analyserKeepsNumberAndDelay() {
        MapBackground.FrameInfo info = MapBackground.analyser(
                Collections.singletonList("frame_5_delay-0.4s.gif")).get(0);
        assertEquals(5, info.numero);
        assertEquals(0.4f, info.delai, 0.0001f);
    }

    /** analyser d'un dossier vide donne une liste vide */
    @Test
    @DisplayName("analyser d'un dossier vide donne une liste vide")
    void analyserEmpty() {
        assertTrue(MapBackground.analyser(Collections.<String>emptyList()).isEmpty());
    }

    // --- chronologie de l'animation ---

    /** Timeline : commence à la frame 0 */
    @Test
    @DisplayName("Timeline : commence à la frame 0")
    void timelineStartsAtZero() {
        assertEquals(0, new MapBackground.Timeline(new float[] { 0.1f, 0.1f }).current());
    }

    /** Timeline : change de frame quand la durée est écoulée */
    @Test
    @DisplayName("Timeline : change de frame quand la durée est écoulée")
    void timelineAdvances() {
        MapBackground.Timeline t = new MapBackground.Timeline(new float[] { 0.1f, 0.2f, 0.1f });
        t.update(0.05f);
        assertEquals(0, t.current());
        t.update(0.06f);
        assertEquals(1, t.current());
        t.update(0.2f);
        assertEquals(2, t.current());
    }

    /** Timeline : revient à la première frame à la fin (boucle) */
    @Test
    @DisplayName("Timeline : revient à la première frame à la fin (boucle)")
    void timelineLoops() {
        MapBackground.Timeline t = new MapBackground.Timeline(new float[] { 0.1f, 0.1f });
        t.update(0.1f);
        assertEquals(1, t.current());
        t.update(0.1f);
        assertEquals(0, t.current());
    }

    /** Timeline : un grand delta saute plusieurs frames d'un coup */
    @Test
    @DisplayName("Timeline : un grand delta saute plusieurs frames d'un coup")
    void timelineBigDelta() {
        MapBackground.Timeline t = new MapBackground.Timeline(new float[] { 0.1f, 0.1f, 0.1f });
        t.update(0.25f);
        assertEquals(2, t.current());
    }

    /** Timeline : une seule frame reste fixe */
    @Test
    @DisplayName("Timeline : une seule frame reste fixe")
    void timelineSingleFrame() {
        MapBackground.Timeline t = new MapBackground.Timeline(new float[] { 0.1f });
        t.update(5f);
        assertEquals(0, t.current());
    }

    /** Timeline : sans frame, update ne plante pas */
    @Test
    @DisplayName("Timeline : sans frame, update ne plante pas")
    void timelineNoFrame() {
        MapBackground.Timeline t = new MapBackground.Timeline(new float[0]);
        assertDoesNotThrow(() -> t.update(1f));
        assertEquals(0, t.size());
    }

    /** Timeline : une durée à 0 est relevée à DELAI_MIN (pas de boucle infinie) */
    @Test
    @DisplayName("Timeline : une durée à 0 est relevée à DELAI_MIN (pas de boucle infinie)")
    void timelineZeroDurationProtected() {
        MapBackground.Timeline t = new MapBackground.Timeline(new float[] { 0f, 0f });
        assertTimeoutPreemptively(java.time.Duration.ofSeconds(2), () -> t.update(0.05f));
    }

    // --- dessin et libération ---

    /** Helper of the tests: textures. */
    private static Array<Texture> textures(Texture... all) {
        Array<Texture> array = new Array<>();
        for (Texture t : all)
            array.add(t);
        return array;
    }

    /** draw dessine la frame courante sur tout l'écran */
    @Test
    @DisplayName("draw dessine la frame courante sur tout l'écran")
    void drawCurrentFrameFullScreen() {
        Texture a = mock(Texture.class);
        Texture b = mock(Texture.class);
        SpriteBatch batch = mock(SpriteBatch.class);
        MapBackground fond = new MapBackground(textures(a, b), new float[] { 0.1f, 0.1f });

        fond.draw(batch);
        verify(batch).draw(a, 0f, 0f, (float) LARGEUR_ECRAN, (float) HAUTEUR_ECRAN);

        fond.update(0.1f);
        fond.draw(batch);
        verify(batch).draw(b, 0f, 0f, (float) LARGEUR_ECRAN, (float) HAUTEUR_ECRAN);
    }

    /** update fait avancer la frame courante */
    @Test
    @DisplayName("update fait avancer la frame courante")
    void updateAdvancesFrame() {
        MapBackground fond = new MapBackground(
                textures(mock(Texture.class), mock(Texture.class)), new float[] { 0.1f, 0.1f });
        assertEquals(0, fond.frameCourante());
        fond.update(0.15f);
        assertEquals(1, fond.frameCourante());
    }

    /** draw ne fait rien quand il n'y a aucune frame */
    @Test
    @DisplayName("draw ne fait rien quand il n'y a aucune frame")
    void drawWithoutFrames() {
        SpriteBatch batch = mock(SpriteBatch.class);
        new MapBackground(new Array<Texture>(), new float[0]).draw(batch);
        verify(batch, never()).draw(any(Texture.class), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** dispose libère toutes les frames */
    @Test
    @DisplayName("dispose libère toutes les frames")
    void disposeReleasesFrames() {
        Texture a = mock(Texture.class);
        Texture b = mock(Texture.class);
        new MapBackground(textures(a, b), new float[] { 0.1f, 0.1f }).dispose();
        verify(a).dispose();
        verify(b).dispose();
    }
}
