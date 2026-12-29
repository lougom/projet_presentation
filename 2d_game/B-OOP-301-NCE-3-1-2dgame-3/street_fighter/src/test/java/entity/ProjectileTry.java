package entity;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyFloat;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;
import com.badlogic.gdx.math.Rectangle;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Tests of {@link Projectile}: flight, leaving the stage, hitbox and the hit it gives. */
class ProjectileTry {

    private CharacterData data;
    private Fighter owner;
    private Animation attack;
    private CharacterData.Shot shot;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        data = TestData.character();
        owner = TestData.fighter(data, 100f, true);
        attack = TestData.attack("fireball", 12, 14, "high", false);
        shot = TestData.shot(5f, 1);
    }

    /** Helper of the tests: projectile. */
    private Projectile projectile(float x, boolean facingRight) {
        return new Projectile(owner, attack, shot, x, 50f, facingRight);
    }

    /** Scenario: etat initial. */
    @Test
    void testEtatInitial() {
        Projectile p = projectile(200f, true);
        assertTrue(p.isAlive());
        assertSame(owner, p.owner);
        assertSame(attack, p.attack);
        assertEquals(200f, p.x);
        assertEquals(50f, p.y);
    }

    /** Scenario: avance vers la droite. */
    @Test
    void testAvanceVersLaDroite() {
        Projectile p = projectile(200f, true);
        p.update(0f, 1000f);
        assertEquals(200f + 5f * ECHELLE, p.x, 0.001f);
    }

    /** Scenario: avance vers la gauche. */
    @Test
    void testAvanceVersLaGauche() {
        Projectile p = projectile(200f, false);
        p.update(0f, 1000f);
        assertEquals(200f - 5f * ECHELLE, p.x, 0.001f);
    }

    /** Scenario: meurt en sortant adroite. */
    @Test
    void testMeurtEnSortantADroite() {
        Projectile p = projectile(1000f + MARGE_PROJECTILE - 5f, true);
        p.update(0f, 1000f);
        assertFalse(p.isAlive());
    }

    /** Scenario: meurt en sortant agauche. */
    @Test
    void testMeurtEnSortantAGauche() {
        Projectile p = projectile(-MARGE_PROJECTILE + 5f, false);
        p.update(0f, 1000f);
        assertFalse(p.isAlive());
    }

    /** Scenario: reste vivant dans la scene. */
    @Test
    void testResteVivantDansLaScene() {
        Projectile p = projectile(500f, true);
        for (int i = 0; i < 10; i++)
            p.update(0f, 1000f);
        assertTrue(p.isAlive());
    }

    /** Scenario: destroy. */
    @Test
    void testDestroy() {
        Projectile p = projectile(200f, true);
        p.destroy();
        assertFalse(p.isAlive());
    }

    /** Scenario: hitbox centree sur le projectile. */
    @Test
    void testHitboxCentreeSurLeProjectile() {
        Rectangle r = projectile(200f, true).hitbox();
        assertEquals(200f - 20f, r.x, 0.001f);
        assertEquals(40f, r.width, 0.001f);
        assertEquals(40f, r.height, 0.001f);
    }

    /** Scenario: hitbox suit le projectile. */
    @Test
    void testHitboxSuitLeProjectile() {
        Projectile p = projectile(200f, true);
        float before = p.hitbox().x;
        p.update(0f, 1000f);
        assertEquals(before + 5f * ECHELLE, p.hitbox().x, 0.001f);
    }

    /** Scenario: frappe un combattant qui le recoit. */
    @Test
    void testFrappeUnCombattantQuiLeRecoit() {
        Fighter target = TestData.fighter(data, 300f, false);
        Projectile p = projectile(280f, true);
        p.y = 20f;
        assertTrue(p.hitbox().overlaps(target.hurtbox()));
        target.hitBy(p);
        assertEquals(88, target.getHp());
        assertEquals(Fighter.State.HITSTUN, target.getState());
    }

    /** Scenario: dessine sans planter. */
    @Test
    void testDessineSansPlanter() {
        SpriteBatch batch = mock(SpriteBatch.class);
        projectile(200f, true).draw(batch);
        projectile(200f, false).draw(batch);
        verify(batch, times(2)).draw(any(TextureRegion.class), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** Scenario: debug dessine la hitbox. */
    @Test
    void testDebugDessineLaHitbox() {
        ShapeRenderer sr = mock(ShapeRenderer.class);
        projectile(200f, true).drawDebug(sr);
        verify(sr).rect(anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }
}
