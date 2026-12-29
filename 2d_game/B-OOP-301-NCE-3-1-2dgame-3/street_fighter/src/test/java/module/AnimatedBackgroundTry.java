package module;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import com.badlogic.gdx.utils.Array;

import module.AnimatedBackground;

import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.files.FileHandle;
import org.mockito.Mockito; // Optionnel, mais recommandé (voir plus bas)

/** Unit tests of {@code AnimatedBackground}. */
class AnimatedBackgroundTry {

    private AnimatedBackground mouvBg;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        // Initialisation avant chaque test
        mouvBg = new AnimatedBackground();
    }

    /** Scenario: get key frame return null when no animation. */
    @Test
    void testGetKeyFrameReturnNullWhenNoAnimation() {
        // Cas : On demande une image alors qu'on n'a encore rien chargé
        // On s'attend à ce que ça retourne null
        assertNull(mouvBg.getKeyFrame(0.1f), "Le résultat doit être null si aucune animation n'est chargée");
    }

    /** Scenario: charger animation with empty folder. */
    @Test
    void testChargerAnimationWithEmptyFolder() {
        // On crée un faux loader qui retourne un tableau vide (aucun fichier)
        AnimatedBackground.FileLoader fakeLoader = path -> new FileHandle[0];
        mouvBg.setLoader(fakeLoader);

        Array<Texture> textures = new Array<>();
        
        // On teste si la méthode plante ou non avec un dossier vide
        assertDoesNotThrow(() -> {
            mouvBg.chargerAnimation("dossier_vide", textures);
        }, "Le chargement d'un dossier vide ne devrait pas faire planter le programme");
        
        assertEquals(0, textures.size, "La liste des textures doit être vide");
    }
}
