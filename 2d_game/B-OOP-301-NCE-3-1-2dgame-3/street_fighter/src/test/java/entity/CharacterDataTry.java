package entity;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import static org.junit.jupiter.api.Assertions.*;
import java.lang.reflect.Field;
import java.util.Map;

/** Tests of the lookups of {@link CharacterData} (moves, aliases, fallback to idle, shots) on a character built without Gdx. */
class CharacterDataTry {

    private CharacterData charData;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        // ATTENTION : Ici, on ne peut pas faire "new CharacterData("ryu")" 
        // car Gdx n'est pas lancé. Pour l'exemple, on imagine que nous avons 
        // un moyen d'instancier la classe sans charger les fichiers 
        // (ou on utilise un Mock).
        
        // Pour cet exemple, on va simuler un objet CharacterData 
        // et injecter des données manuellement via la réflexion 
        // (pour contourner le constructeur qui plante).
        charData = createMockCharacterData();
    }

    /** Scenario: move retourne la bonne action. */
    @Test
    void testMove_RetourneLaBonneAction() {
        // On vérifie que "stand" + "punch" renvoie bien l'action configurée
        String action = charData.move("stand", "punch");
        assertEquals("stand_lp", action, "Le coup de poing debout devrait être stand_lp");
    }

    /** Scenario: get animation cas nominal. */
    @Test
    void testGetAnimation_CasNominal() {
        // On vérifie qu'on récupère la bonne animation quand le nom est exact
        Animation anim = charData.get("idle");
        assertNotNull(anim, "L'animation idle doit exister");
        assertEquals("idle", anim.name);
    }

    /** Scenario: get animation avec alias. */
    @Test
    void testGetAnimation_AvecAlias() {
        // On teste la logique des alias : 
        // Si je demande "block_stand", ça doit renvoyer l'animation "ryu_block"
        Animation anim = charData.get("block_stand");
        assertNotNull(anim);
        assertEquals("ryu_block", anim.name, "L'alias block_stand devrait pointer vers ryu_block");
    }

    /** Scenario: get animation fallback vers idle. */
    @Test
    void testGetAnimation_FallbackVersIdle() {
        // On teste le cas où l'animation n'existe PAS et n'a PAS d'alias
        // Le code doit renvoyer l'animation "idle" par défaut
        Animation anim = charData.get("animation_qui_n_existe_pas");
        assertNotNull(anim);
        assertEquals("idle", anim.name, "Si l'anim n'existe pas, on doit retourner l'idle");
    }

    /** Scenario: shot retourne null si pas de projectile. */
    @Test
    void testShot_RetourneNullSiPasDeProjectile() {
        // Une animation de marche ne lance pas de projectile
        assertNull(charData.shot("walk"), "La marche ne devrait pas avoir de projectile");
    }

    // --- MÉTHODE TECHNIQUE POUR L'EXEMPLE ---
    /** Helper of the tests: create mock character data. */
    private CharacterData createMockCharacterData() {
        // Cette méthode est un "hack" pour l'exemple.
        // En vrai, on utiliserait Mockito.
        try {
            // On crée l'objet sans appeler le constructeur public qui utilise Gdx
            Field theUnsafe = Class.forName("sun.misc.Unsafe").getDeclaredField("theUnsafe");
            theUnsafe.setAccessible(true);
            Object unsafe = theUnsafe.get(null);
            CharacterData cd = (CharacterData) unsafe.getClass().getMethod("allocateInstance", Class.class)
                    .invoke(unsafe, CharacterData.class);
            
            // On injecte manuellement des données dans les Maps privées via la réflexion
            injectField(cd, "name", "Ryu");
            
            Map<String, String> moves = new java.util.HashMap<>();
            moves.put("stand.punch", "stand_lp");
            injectField(cd, "moves", moves);
            
            Map<String, Animation> anims = new java.util.HashMap<>();
            anims.put("idle", new Animation("idle", true, new Animation.Frame[0], 0, 0, "", false, 0));
            anims.put("ryu_block", new Animation("ryu_block", true, new Animation.Frame[0], 0, 0, "", false, 0));
            injectField(cd, "animations", anims);
            
            Map<String, String> aliases = new java.util.HashMap<>();
            aliases.put("block_stand", "ryu_block");
            injectField(cd, "aliases", aliases);
            injectField(cd, "shots", new java.util.HashMap<String, CharacterData.Shot>());
            
            return cd;
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /** Helper of the tests: inject field. */
    private void injectField(Object obj, String name, Object value) throws Exception {
        Field f = obj.getClass().getDeclaredField(name);
        f.setAccessible(true);
        f.set(obj, value);
    }
}
