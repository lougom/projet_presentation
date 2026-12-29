package entity;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;

import com.badlogic.gdx.math.Rectangle;
import control.InputState;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Tests of {@link FighterCombat}: hits, blocks, knockdown, KO, recoil, push between fighters and collision boxes. */
class FighterCombatTry {

    private CharacterData data;
    private Fighter attacker;
    private Fighter defender;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        data = TestData.character();
        attacker = TestData.fighter(data, 0f, true);
        defender = TestData.fighter(data, 60f, false);
    }

    /** Starts a punch and advances through its frames, checking for a hit at each tick. */
    private void punchUntilActive() {
        InputState punch = new InputState();
        punch.punch = true;
        attacker.update(punch, defender);
        for (int i = 0; i < 10; i++) {
            attacker.update(new InputState(), defender);
            attacker.checkHit(defender);
        }
    }

    /** Helper of the tests: hit. */
    private static Animation hit(String name, int damage, String type, boolean knockdown) {
        return TestData.attack(name, damage, 10, type, knockdown);
    }

    /** Scenario: coup touche. */
    @Test
    void testCoupTouche() {
        punchUntilActive();
        assertEquals(90, defender.getHp());
        assertEquals(Fighter.State.HITSTUN, defender.getState());
        assertEquals("hit_stand_head", defender.anim.name);
    }

    /** Scenario: un coup ne touche qu une fois. */
    @Test
    void testUnCoupNeToucheQuUneFois() {
        punchUntilActive();
        assertEquals(1, attacker.combat.hitsDone);
        assertEquals(90, defender.getHp());
    }

    /** Scenario: coup rate si trop loin. */
    @Test
    void testCoupRateSiTropLoin() {
        defender.x = 600f;
        punchUntilActive();
        assertEquals(100, defender.getHp());
        assertEquals(0, attacker.combat.hitsDone);
    }

    /** Scenario: pas de coup sans attaque. */
    @Test
    void testPasDeCoupSansAttaque() {
        attacker.checkHit(defender);
        assertEquals(100, defender.getHp());
    }

    /** Scenario: pas de coup sur adversaire au sol. */
    @Test
    void testPasDeCoupSurAdversaireAuSol() {
        defender.state = Fighter.State.KNOCKDOWN;
        punchUntilActive();
        assertEquals(100, defender.getHp());
    }

    /** Scenario: garde debout. */
    @Test
    void testGardeDebout() {
        defender.holdingBack = true;
        punchUntilActive();
        assertEquals(100, defender.getHp());
        assertEquals(Fighter.State.BLOCKSTUN, defender.getState());
        assertEquals("block_stand", defender.anim.name);
    }

    /** Scenario: duree de blockstun. */
    @Test
    void testDureeDeBlockstun() {
        defender.holdingBack = true;
        defender.combat.receive(hit("a", 10, "high", false), 0f);
        assertEquals(Math.round(10 * 0.5f), defender.stunTicks);
    }

    /** Scenario: garde accroupie. */
    @Test
    void testGardeAccroupie() {
        defender.holdingBack = true;
        defender.holdingDown = true;
        defender.combat.receive(hit("a", 10, "high", false), 0f);
        assertEquals(Fighter.State.BLOCKSTUN, defender.getState());
        assertEquals("block_crouch", defender.anim.name);
    }

    /** Scenario: coup bas ne peut pas etre garde debout. */
    @Test
    void testCoupBasNePeutPasEtreGardeDebout() {
        defender.holdingBack = true;
        defender.combat.receive(hit("low", 8, "low", false), 0f);
        assertEquals(92, defender.getHp());
        assertEquals(Fighter.State.HITSTUN, defender.getState());
        assertEquals("hit_stand_body", defender.anim.name);
    }

    /** Scenario: coup bas garde accroupi. */
    @Test
    void testCoupBasGardeAccroupi() {
        defender.holdingBack = true;
        defender.holdingDown = true;
        defender.combat.receive(hit("low", 8, "low", false), 0f);
        assertEquals(100, defender.getHp());
        assertEquals(Fighter.State.BLOCKSTUN, defender.getState());
    }

    /** Scenario: pas de garde en lair. */
    @Test
    void testPasDeGardeEnLAir() {
        defender.holdingBack = true;
        defender.airborne = true;
        defender.combat.receive(hit("a", 10, "high", false), 0f);
        assertEquals(90, defender.getHp());
    }

    /** Scenario: touche pendant accroupi. */
    @Test
    void testTouchePendantAccroupi() {
        defender.crouching = true;
        defender.combat.receive(hit("a", 10, "high", false), 0f);
        assertEquals("hit_crouch", defender.anim.name);
    }

    /** Scenario: knockdown. */
    @Test
    void testKnockdown() {
        defender.combat.receive(hit("k", 20, "high", true), 0f);
        assertEquals(80, defender.getHp());
        assertEquals(Fighter.State.KNOCKDOWN, defender.getState());
        assertEquals(DUREE_CHUTE, defender.stunTicks);
        assertFalse(defender.isHittable());
    }

    /** Scenario: ko. */
    @Test
    void testKO() {
        defender.combat.receive(hit("big", 500, "high", false), 0f);
        assertEquals(0, defender.getHp());
        assertTrue(defender.isKO());
    }

    /** Scenario: recul. */
    @Test
    void testRecul() {
        defender.combat.receive(hit("a", 10, "high", false), 0f);
        assertEquals(RECUL, defender.vx); // the attack comes from the left: pushed to the right

        Fighter other = TestData.fighter(data, 60f, false);
        other.combat.receive(hit("a", 10, "high", false), 200f);
        assertEquals(-RECUL, other.vx);
    }

    /** Scenario: recoit un coup annule le projectile pret. */
    @Test
    void testRecoitUnCoupAnnuleLeProjectilePret() {
        defender.specials.projectilePret = new Projectile(defender, hit("p", 1, "high", false),
                TestData.shot(4f, 0), 0f, 0f, true);
        defender.combat.receive(hit("a", 10, "high", false), 0f);
        assertNull(defender.takeProjectile());
    }

    /** Scenario: separation deux combattants. */
    @Test
    void testSeparationDeuxCombattants() {
        Fighter a = TestData.fighter(data, 500f, true);
        Fighter b = TestData.fighter(data, 510f, false);
        assertTrue(a.pushbox().overlaps(b.pushbox()));
        Fighter.separate(a, b);
        assertFalse(a.pushbox().overlaps(b.pushbox()));
        assertTrue(a.x < b.x);
    }

    /** Scenario: separation sans contact ne bouge pas. */
    @Test
    void testSeparationSansContactNeBougePas() {
        Fighter a = TestData.fighter(data, 100f, true);
        Fighter b = TestData.fighter(data, 700f, false);
        Fighter.separate(a, b);
        assertEquals(100f, a.x);
        assertEquals(700f, b.x);
    }

    /** Scenario: separation contre le mur. */
    @Test
    void testSeparationContreLeMur() {
        Fighter a = TestData.fighter(data, 0f, true);
        Fighter b = TestData.fighter(data, 10f, false);
        Fighter.separate(a, b);
        assertTrue(a.x >= a.minX);
        assertFalse(a.pushbox().overlaps(b.pushbox()));
    }

    /** Scenario: boite miroir selon la direction. */
    @Test
    void testBoiteMiroirSelonLaDirection() {
        int[] box = { 20, -60, 40, 20 };
        Rectangle right = FighterCombat.box(box, 100f, 0f, true);
        Rectangle left = FighterCombat.box(box, 100f, 0f, false);
        assertEquals(140f, right.x);
        assertEquals(80f, right.width);
        assertEquals(40f, right.height);
        assertEquals(100f - (20 + 40) * 2f, left.x);
        assertEquals(right.y, left.y);
    }

    /** Scenario: hurtbox prend la boite de la frame sinon la pushbox. */
    @Test
    void testHurtboxPrendLaBoiteDeLaFrameSinonLaPushbox() {
        assertEquals(defender.pushbox(), defender.hurtbox());

        int[] custom = { -10, -50, 20, 50 };
        defender.anim = TestData.anim("custom", true, 0, 0, "high", false, 1, TestData.frame(4, custom, null));
        defender.animTick = 0;
        assertEquals(FighterCombat.box(custom, defender.x, defender.y, defender.facingRight), defender.hurtbox());
    }

    /** Scenario: pushbox accroupie est plus petite. */
    @Test
    void testPushboxAccroupieEstPlusPetite() {
        float standing = defender.pushbox().height;
        defender.crouching = true;
        assertTrue(defender.pushbox().height < standing);
    }
}
