package entity;

import static game.Constantes.DOSSIER_PERSONNAGES;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.files.FileHandle;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.utils.JsonReader;
import com.badlogic.gdx.utils.JsonValue;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.File;
import java.util.Arrays;
import java.util.List;

/**
 * Tests of {@link CharacterData} on the real files of the characters
 * ({@code assets/sprites/<name>/}): the JSON is read for real, only the sprite
 * sheet is a fake texture, so no OpenGL is needed.
 */
class CharacterDataFilesTry {

    /** Size given to the fake sprite sheet, larger than every real sheet. */
    private static final int TAILLE_PLANCHE = 4096;

    private Texture texture;

    /** Reads a JSON file of a character folder from the disk. */
    private static JsonValue json(String folder, String file) {
        return new JsonReader().parse(new FileHandle(new File(DOSSIER_PERSONNAGES + folder + "/" + file)));
    }

    /** Loads a character from its real files, with a fake sprite sheet. */
    private CharacterData load(String folder) {
        texture = mock(Texture.class);
        when(texture.getWidth()).thenReturn(TAILLE_PLANCHE);
        when(texture.getHeight()).thenReturn(TAILLE_PLANCHE);
        JsonValue root = json(folder, CharacterData.actionsFile(folder));
        JsonValue atlas = json(folder, root.get("sheet").getString("atlas"));
        return new CharacterData(folder, root, atlas, texture);
    }

    /** Every button in every position gives an animation that exists in the file */
    @ParameterizedTest
    @ValueSource(strings = { "ryu", "chunli", "sagat" })
    @DisplayName("Chaque bouton dans chaque position donne une animation qui existe")
    void everyMoveHasAnAnimation(String folder) {
        CharacterData c = load(folder);
        for (String position : Arrays.asList("stand", "crouch", "air"))
            for (String button : Arrays.asList("punch", "kick", "heavy")) {
                String action = c.move(position, button);
                assertNotNull(action, folder + " : pas de coup pour " + position + "." + button);
                assertEquals(action, c.get(action).name, folder + " : animation absente pour " + action);
            }
    }

    /** Each character has 3 special moves, with a known motion */
    @ParameterizedTest
    @ValueSource(strings = { "ryu", "chunli", "sagat" })
    @DisplayName("Chaque personnage a 3 coups spéciaux avec une manipulation connue")
    void threeSpecials(String folder) {
        CharacterData c = load(folder);
        assertEquals(3, c.specials.size());
        List<String> motions = Arrays.asList("236", "214", "623");
        for (CharacterData.Special s : c.specials) {
            assertTrue(motions.contains(s.motion), s.action + " : manipulation inconnue " + s.motion);
            assertEquals(s.action, c.get(s.action).name, "animation absente pour " + s.action);
        }
    }

    /** Each character has at least one projectile, with images and a hitbox */
    @ParameterizedTest
    @ValueSource(strings = { "ryu", "chunli", "sagat" })
    @DisplayName("Chaque personnage a au moins un projectile complet")
    void hasAProjectile(String folder) {
        CharacterData c = load(folder);
        CharacterData.Shot shot = c.specials.stream()
                .map(s -> c.shot(s.action)).filter(s -> s != null).findFirst().orElse(null);
        assertNotNull(shot, folder + " n'a pas de projectile");
        assertTrue(shot.frames.length > 0);
        assertEquals(4, shot.hitbox.length);
        assertTrue(shot.speed > 0);
        assertTrue(shot.spawnFrame >= 0);
    }

    /** The stats of the files are read */
    @Test
    @DisplayName("Les statistiques des fichiers sont lues")
    void statsAreRead() {
        assertEquals(100, load("ryu").maxHealth);
        assertEquals(95, load("chunli").maxHealth);
        assertEquals(100, load("sagat").maxHealth);

        CharacterData ryu = load("ryu");
        assertEquals("Ryu", ryu.name);
        assertTrue(ryu.walkForward > 0);
        assertTrue(ryu.jumpVelocity > 0, "la vitesse de saut est inversée pour aller vers le haut");
        assertEquals(4, ryu.pushStand.length);
        assertEquals(4, ryu.pushCrouch.length);
    }

    /** The idle animation loops and the attacks do not */
    @Test
    @DisplayName("L'animation idle boucle, les attaques non")
    void idleLoops() {
        CharacterData ryu = load("ryu");
        assertTrue(ryu.get("idle").loop);
        assertFalse(ryu.get(ryu.move("stand", "punch")).loop);
        assertTrue(ryu.get(ryu.move("stand", "punch")).damage > 0);
    }

    /** The jumping specials have a start speed, the others do not */
    @Test
    @DisplayName("Les spéciaux sautés ont une vitesse de départ")
    void launches() {
        CharacterData ryu = load("ryu");
        assertNotNull(ryu.launch("shoryuken"));
        assertEquals(2, ryu.launch("shoryuken").length);
        assertNull(ryu.launch("hadouken"));
    }

    /** An unknown animation gives idle */
    @Test
    @DisplayName("Une animation inconnue donne idle")
    void unknownGivesIdle() {
        assertEquals("idle", load("sagat").get("n_existe_pas").name);
    }

    /** The sprite sheet uses the Nearest filter and is released by dispose */
    @Test
    @DisplayName("La planche est en filtre Nearest et libérée par dispose")
    void textureFilterAndDispose() {
        CharacterData c = load("chunli");
        verify(texture).setFilter(Texture.TextureFilter.Nearest, Texture.TextureFilter.Nearest);
        c.dispose();
        verify(texture).dispose();
    }

    /** A folder without actions file falls back to the default character */
    @Test
    @DisplayName("Un dossier sans fichier d'actions retombe sur le personnage par défaut")
    void unknownFolder() {
        assertEquals("ryu", CharacterData.knownFolder("inconnu"));
        assertEquals("chunli", CharacterData.knownFolder("chunli"));
    }
}
