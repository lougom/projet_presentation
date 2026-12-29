package module;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import module.GameData;

import java.util.Map;

/** Tests of {@code GameData}. */
class GameDataTry   {

    private GameData dataGame;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        dataGame = GameData.getInstance();
        dataGame.reset(); // TRÈS IMPORTANT : on vide le cache avant chaque test
        
        // On redirige le chargement vers le dossier de test
        dataGame.setBasePath("src/test/ressources/try_data/");
    }

    /** Scenario: get data success. */
    @Test
    void testGetDataSuccess() {
        // On tente de charger le fichier menu.json
        Map<String, Object> data = dataGame.getData("menu");

        assertNotNull(data, "La map ne devrait pas être null");
        assertEquals("Mon Super Jeu", data.get("title"), "Le titre devrait être 'Mon Super Jeu'");
        assertEquals(1.0, data.get("version"), "La version devrait être 1.0");
    }

    /** Scenario: get data file not found. */
    @Test
    void testGetDataFileNotFound() {
        // On tente de charger un fichier qui n'existe pas
        Map<String, Object> data = dataGame.getData("fichier_inexistant");

        assertNotNull(data, "L'application doit retourner une map vide, pas null");
        assertTrue(data.isEmpty(), "La map doit être vide si le fichier n'existe pas");
    }

    /** Scenario: cache functionality. */
    @Test
    void testCacheFunctionality() {
        // 1er appel : charge depuis le disque
        Map<String, Object> firstCall = dataGame.getData("menu");
        
        // 2ème appel : doit venir du cache
        Map<String, Object> secondCall = dataGame.getData("menu");

        // On vérifie que c'est exactement la même instance d'objet (même adresse mémoire)
        assertSame(firstCall, secondCall, "Le deuxième appel doit retourner l'objet du cache");
    }
}
