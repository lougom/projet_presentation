package entity;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;

import control.InputState;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

/** Tests of {@link FighterSpecials}: recognition of the special motions and creation of projectiles. */
class FighterSpecialsTry {

    private CharacterData data;
    private Fighter fighter;
    private Fighter opponent;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() throws Exception {
        data = TestData.character();
        TestData.specials(data).add(TestData.special("fireball", "236", false));
        TestData.specials(data).add(TestData.special("spin_kick", "214", true));
        animations().put("fireball", TestData.anim("fireball", false, 12, 14, "high", false, 1,
                TestData.frame(2, null, null), TestData.frame(2, null, null), TestData.frame(2, null, null)));
        animations().put("spin_kick", TestData.attack("spin_kick", 15, 12, "high", false));
        shots().put("fireball", TestData.shot(5f, 1));

        fighter = TestData.fighter(data, 100f, true);
        opponent = TestData.fighter(data, 600f, false);
    }

    /** Helper of the tests: animations. */
    @SuppressWarnings("unchecked")
    private Map<String, Animation> animations() throws Exception {
        return (Map<String, Animation>) TestData.get(data, "animations");
    }

    /** Helper of the tests: shots. */
    @SuppressWarnings("unchecked")
    private Map<String, CharacterData.Shot> shots() throws Exception {
        return (Map<String, CharacterData.Shot>) TestData.get(data, "shots");
    }

    /** Holds a numpad direction (relative to a fighter facing right) for a number of ticks. */
    private void tenir(int dir, int ticks) {
        boolean down = dir <= 3, up = dir >= 7;
        boolean fwd = dir % 3 == 0, back = dir % 3 == 1;
        for (int i = 0; i < ticks; i++)
            fighter.specials.directions.record(down, up, fwd, back);
    }

    /** Helper of the tests: quart de cercle. */
    private void quartDeCercle() {
        tenir(2, 3);
        tenir(3, 2);
        tenir(6, 2);
    }

    /** Helper of the tests: punch. */
    private static InputState punch() {
        InputState in = new InputState();
        in.punch = true;
        return in;
    }

    /** Scenario: mouvement plus poing donne le special. */
    @Test
    void testMouvementPlusPoingDonneLeSpecial() {
        quartDeCercle();
        assertEquals("fireball", fighter.specials.trouver(punch()));
    }

    /** Scenario: poing lourd compte comme un poing. */
    @Test
    void testPoingLourdCompteCommeUnPoing() {
        quartDeCercle();
        InputState in = new InputState();
        in.heavy = true;
        assertEquals("fireball", fighter.specials.trouver(in));
    }

    /** Scenario: mauvais bouton donne rien. */
    @Test
    void testMauvaisBoutonDonneRien() {
        quartDeCercle();
        InputState in = new InputState();
        in.kick = true;
        assertNull(fighter.specials.trouver(in));
    }

    /** Scenario: sans bouton donne rien. */
    @Test
    void testSansBoutonDonneRien() {
        quartDeCercle();
        assertNull(fighter.specials.trouver(new InputState()));
    }

    /** Scenario: sans mouvement donne rien. */
    @Test
    void testSansMouvementDonneRien() {
        assertNull(fighter.specials.trouver(punch()));
    }

    /** Scenario: special au pied. */
    @Test
    void testSpecialAuPied() {
        tenir(2, 3);
        tenir(1, 2);
        tenir(4, 2);
        InputState in = new InputState();
        in.kick = true;
        assertEquals("spin_kick", fighter.specials.trouver(in));
    }

    /** Scenario: special demande par nom. */
    @Test
    void testSpecialDemandeParNom() {
        InputState in = new InputState();
        in.special = "fireball";
        assertEquals("fireball", fighter.specials.trouver(in));

        in.special = "inconnu";
        assertNull(fighter.specials.trouver(in));
    }

    /** Scenario: reset oublie les directions. */
    @Test
    void testResetOublieLesDirections() {
        quartDeCercle();
        fighter.specials.reset();
        assertNull(fighter.specials.trouver(punch()));
    }

    /** Scenario: update lance le special. */
    @Test
    void testUpdateLanceLeSpecial() {
        quartDeCercle();
        fighter.update(punch(), opponent);
        assertEquals(Fighter.State.ATTACK, fighter.getState());
        assertEquals("fireball", fighter.anim.name);
    }

    /** Scenario: projectile seulement sur la frame de lancer. */
    @Test
    void testProjectileSeulementSurLaFrameDeLancer() {
        fighter.state = Fighter.State.ATTACK;
        fighter.play("fireball");
        fighter.animTick = 0;
        fighter.specials.lancerProjectile();
        assertNull(fighter.takeProjectile());
    }

    /** Scenario: projectile cree une seule fois. */
    @Test
    void testProjectileCreeUneSeuleFois() {
        fighter.state = Fighter.State.ATTACK;
        fighter.play("fireball");
        fighter.animTick = 2; // second frame
        fighter.specials.lancerProjectile();

        Projectile p = fighter.takeProjectile();
        assertNotNull(p);
        assertSame(fighter, p.owner);
        assertEquals(fighter.x + 30 * ECHELLE, p.x, 0.001f);
        assertEquals(fighter.y + 40 * ECHELLE, p.y, 0.001f);
        assertNull(fighter.takeProjectile(), "Le projectile n'est donné qu'une fois");

        fighter.specials.lancerProjectile();
        assertNull(fighter.takeProjectile(), "Pas de deuxième projectile pour la même attaque");
    }

    /** Scenario: projectile vers la gauche si le combattant regarde agauche. */
    @Test
    void testProjectileVersLaGaucheSiLeCombattantRegardeAGauche() {
        fighter.facingRight = false;
        fighter.state = Fighter.State.ATTACK;
        fighter.play("fireball");
        fighter.animTick = 2;
        fighter.specials.lancerProjectile();
        Projectile p = fighter.takeProjectile();
        assertEquals(fighter.x - 30 * ECHELLE, p.x, 0.001f);
    }

    /** Scenario: attaque sans projectile nen lance pas. */
    @Test
    void testAttaqueSansProjectileNEnLancePas() {
        fighter.state = Fighter.State.ATTACK;
        fighter.play("stand_lp");
        fighter.animTick = 2;
        fighter.specials.lancerProjectile();
        assertNull(fighter.takeProjectile());
    }
}
