package entity;

import static org.junit.jupiter.api.Assertions.*;

import control.InputState;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Tests of {@link Fighter}: walking, jumping, crouching, attacking, stage limits, win and reset. */
class FighterTry {

    private Fighter fighter;
    private Fighter opponent;
    private InputState input;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        CharacterData data = TestData.character();
        fighter = TestData.fighter(data, 100f, true);
        opponent = TestData.fighter(data, 500f, false);
        input = new InputState();
    }

    /** Helper of the tests: update. */
    private void update(int ticks) {
        for (int i = 0; i < ticks; i++)
            fighter.update(input, opponent);
    }

    /** Scenario: etat initial. */
    @Test
    void testEtatInitial() {
        assertEquals(Fighter.State.IDLE, fighter.getState());
        assertEquals(100, fighter.getHp());
        assertEquals(100, fighter.getMaxHp());
        assertEquals(100f, fighter.x);
        assertTrue(fighter.isNeutral());
        assertTrue(fighter.isHittable());
        assertFalse(fighter.isAttacking());
        assertFalse(fighter.isKO());
        assertFalse(fighter.isCrouching());
        assertFalse(fighter.isAirborne());
    }

    /** Scenario: marche avant. */
    @Test
    void testMarcheAvant() {
        input.right = true;
        update(1);
        assertEquals(Fighter.State.WALK, fighter.getState());
        assertEquals(104f, fighter.x, 0.001f); // walkForward 2 * ECHELLE 2
    }

    /** Scenario: marche arriere. */
    @Test
    void testMarcheArriere() {
        input.left = true;
        update(1);
        assertEquals(Fighter.State.WALK, fighter.getState());
        assertEquals(97f, fighter.x, 0.001f); // walkBackward 1.5 * ECHELLE 2
    }

    /** Scenario: retour alidle sans touche. */
    @Test
    void testRetourALIdleSansTouche() {
        input.right = true;
        update(1);
        input.right = false;
        update(1);
        assertEquals(Fighter.State.IDLE, fighter.getState());
    }

    /** Scenario: se tourne vers ladversaire. */
    @Test
    void testSeTourneVersLAdversaire() {
        fighter.x = 800f;
        update(1);
        assertFalse(fighter.facingRight);
        fighter.x = 100f;
        update(1);
        assertTrue(fighter.facingRight);
    }

    /** Scenario: saut puis atterrissage. */
    @Test
    void testSautPuisAtterrissage() {
        input.up = true;
        update(1);
        assertEquals(Fighter.State.JUMP, fighter.getState());
        assertTrue(fighter.isAirborne());
        assertTrue(fighter.y > 0);

        input.up = false;
        for (int i = 0; i < 200 && fighter.isAirborne(); i++)
            update(1);
        assertFalse(fighter.isAirborne());
        assertEquals(0f, fighter.y);
        assertEquals(Fighter.State.IDLE, fighter.getState());
    }

    /** Scenario: saut en avant deplace le combattant. */
    @Test
    void testSautEnAvantDeplaceLeCombattant() {
        input.up = true;
        input.right = true;
        update(1);
        assertTrue(fighter.x > 100f);
        assertEquals("jump_flip", fighter.anim.name);
    }

    /** Scenario: accroupi. */
    @Test
    void testAccroupi() {
        input.down = true;
        update(1);
        assertEquals(Fighter.State.CROUCH, fighter.getState());
        assertTrue(fighter.isCrouching());
        assertEquals("crouch_down", fighter.anim.name);
    }

    /** Scenario: accroupi passe par crouch idle. */
    @Test
    void testAccroupiPassePar_crouch_idle() {
        input.down = true;
        update(5);
        assertEquals(Fighter.State.CROUCH, fighter.getState());
        assertEquals("crouch_idle", fighter.anim.name);
    }

    /** Scenario: coup de poing debout. */
    @Test
    void testCoupDePoingDebout() {
        input.punch = true;
        update(1);
        assertEquals(Fighter.State.ATTACK, fighter.getState());
        assertTrue(fighter.isAttacking());
        assertFalse(fighter.isNeutral());
        assertEquals("stand_lp", fighter.anim.name);
    }

    /** Scenario: attaque terminee rend la main. */
    @Test
    void testAttaqueTermineeRendLaMain() {
        input.punch = true;
        update(1);
        input.punch = false;
        for (int i = 0; i < 20 && fighter.isAttacking(); i++)
            update(1);
        assertEquals(Fighter.State.IDLE, fighter.getState());
    }

    /** Scenario: coup de poing accroupi. */
    @Test
    void testCoupDePoingAccroupi() {
        input.down = true;
        input.punch = true;
        update(1);
        assertEquals(Fighter.State.ATTACK, fighter.getState());
        assertTrue(fighter.isCrouching());
        assertEquals("crouch_lp", fighter.anim.name);
    }

    /** Scenario: coup de poing en lair. */
    @Test
    void testCoupDePoingEnLAir() {
        input.up = true;
        update(1);
        input.up = false;
        input.punch = true;
        update(1);
        assertEquals(Fighter.State.ATTACK, fighter.getState());
        assertEquals("jump_punch_neutral", fighter.anim.name);
    }

    /** Scenario: limites de la scene. */
    @Test
    void testLimitesDeLaScene() {
        fighter.x = 0f;
        input.left = true;
        update(1);
        assertEquals(0f, fighter.x);

        fighter.x = 1000f;
        opponent.x = 1000f;
        input.left = false;
        input.right = true;
        update(1);
        assertEquals(1000f, fighter.x);
    }

    /** Scenario: win puis ko ne peut pas gagner. */
    @Test
    void testWinPuisKoNePeutPasGagner() {
        fighter.win();
        assertEquals(Fighter.State.WIN, fighter.getState());
        assertFalse(fighter.isHittable());

        fighter.state = Fighter.State.KO;
        fighter.win();
        assertEquals(Fighter.State.KO, fighter.getState());
        assertTrue(fighter.isKO());
    }

    /** Scenario: reset restaure la vie. */
    @Test
    void testResetRestaureLaVie() {
        fighter.hp = 3;
        fighter.state = Fighter.State.KO;
        fighter.reset(300f, false);
        assertEquals(100, fighter.getHp());
        assertEquals(Fighter.State.IDLE, fighter.getState());
        assertEquals(300f, fighter.x);
        assertFalse(fighter.facingRight);
    }

    /** Scenario: aucun projectile par defaut. */
    @Test
    void testAucunProjectileParDefaut() {
        assertNull(fighter.takeProjectile());
    }
}
