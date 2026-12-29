package entity;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*; 


/** Tests of {@link Animation}: frame selection by tick, looping and end of animation. */
class AnimationTry {

    private Animation.Frame frame1;
    private Animation.Frame frame2;
    private Animation.Frame frame3;
    private Animation.Frame[] frames;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        // On prépare des frames de test avec des durées différentes
        // TextureRegion est mise à null car on ne teste pas l'affichage, mais la logique
        frame1 = new Animation.Frame(null, 0, 0, 2, new int[]{0}, new int[]{0}); // 2 ticks
        frame2 = new Animation.Frame(null, 0, 0, 3, new int[]{0}, new int[]{0}); // 3 ticks
        frame3 = new Animation.Frame(null, 0, 0, 5, new int[]{0}, new int[]{0}); // 5 ticks
        
        frames = new Animation.Frame[]{frame1, frame2, frame3}; 
        // Total ticks = 2 + 3 + 5 = 10 ticks
    }

    /** Scenario: frame at debut. */
    @Test
    void testFrameAt_Debut() {
        Animation anim = new Animation("Attack", false, frames, 10, 5, "Hit", false, 1);
        
        // Tick 0 et 1 doivent donner la frame 1 (car elle dure 2 ticks)
        assertEquals(frame1, anim.frameAt(0));
        assertEquals(frame1, anim.frameAt(1));
    }

    /** Scenario: frame at milieu. */
    @Test
    void testFrameAt_Milieu() {
        Animation anim = new Animation("Attack", false, frames, 10, 5, "Hit", false, 1);
        
        // Tick 2 doit passer à la frame 2 (car la frame 1 s'arrête à 2)
        assertEquals(frame2, anim.frameAt(2));
        // Tick 4 doit toujours être la frame 2 (2 + 3 = 5)
        assertEquals(frame2, anim.frameAt(4));
    }

    /** Scenario: frame at fin. */
    @Test
    void testFrameAt_Fin() {
        Animation anim = new Animation("Attack", false, frames, 10, 5, "Hit", false, 1);
        
        // Tick 5 doit être la frame 3
        assertEquals(frame3, anim.frameAt(5));
        // Tick 9 doit toujours être la frame 3
        assertEquals(frame3, anim.frameAt(9));
    }

    /** Scenario: frame at loop. */
    @Test
    void testFrameAt_Loop() {
        // Ici on active le loop = true
        Animation anim = new Animation("Idle", true, frames, 0, 0, "None", false, 0);
        
        // totalTicks = 10. Donc tick 12 devrait être comme tick 2 (12 % 10 = 2)
        // Tick 2 correspond à la frame 2
        assertEquals(frame2, anim.frameAt(12), "L'animation en boucle devrait revenir à la frame 2 au tick 12");
        
        // Tick 21 devrait être comme tick 1 -> frame 1
        assertEquals(frame1, anim.frameAt(21));
    }

    /** Scenario: is finished non loop. */
    @Test
    void testIsFinished_NonLoop() {
        Animation anim = new Animation("Attack", false, frames, 10, 5, "Hit", false, 1);
        
        // À tick 5, on est au milieu, donc pas fini
        assertFalse(anim.isFinished(5));
        
        // À tick 10, on a atteint le totalTicks, donc fini
        assertTrue(anim.isFinished(10));
        
        // À tick 15, c'est largement fini
        assertTrue(anim.isFinished(15));
    }

    /** Scenario: is finished loop. */
    @Test
    void testIsFinished_Loop() {
        Animation anim = new Animation("Idle", true, frames, 0, 0, "None", false, 0);
        
        // Une animation qui loop ne devrait JAMAIS être considérée comme "finie"
        assertFalse(anim.isFinished(10));
        assertFalse(anim.isFinished(100));
    }

    /** Scenario: animation vide ou zero ticks. */
    @Test
    void testAnimationVideOuZeroTicks() {
        // Test de sécurité : que se passe-t-il si on a une frame de 0 tick ?
        Animation.Frame fZero = new Animation.Frame(null, 0, 0, 0, new int[]{0}, new int[]{0});
        Animation anim = new Animation("Bug", false, new Animation.Frame[]{fZero}, 0, 0, "None", false, 0);
        
        // Le constructeur fait Math.max(1, t), donc totalTicks doit être 1
        // On vérifie que ça ne crash pas et que ça retourne la frame
        assertNotNull(anim.frameAt(0));
        assertTrue(anim.isFinished(1));
    }
}
