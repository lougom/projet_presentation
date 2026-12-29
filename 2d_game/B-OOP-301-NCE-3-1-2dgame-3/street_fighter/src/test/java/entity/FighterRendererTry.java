package entity;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyFloat;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Tests of {@link FighterRenderer} with mocked {@code SpriteBatch} and {@code ShapeRenderer}. */
class FighterRendererTry {

    private Fighter fighter;
    private TextureRegion region;
    private SpriteBatch batch;
    private ShapeRenderer shapes;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        fighter = TestData.fighter(TestData.character(), 100f, true);
        region = mock(TextureRegion.class);
        when(region.getRegionWidth()).thenReturn(16);
        when(region.getRegionHeight()).thenReturn(32);
        fighter.anim = TestData.anim("sprite", true, 0, 0, "high", false, 1,
                new Animation.Frame(region, 8, 32, 4, null, null));
        fighter.animTick = 0;
        batch = mock(SpriteBatch.class);
        shapes = mock(ShapeRenderer.class);
    }

    /** Scenario: dessine vers la droite. */
    @Test
    void testDessineVersLaDroite() {
        fighter.draw(batch);
        // x - pivotX * ECHELLE, y - (height - pivotY) * ECHELLE, width, height
        verify(batch).draw(region, 100f - 16f, 0f, 32f, 64f);
    }

    /** Scenario: dessine miroir vers la gauche. */
    @Test
    void testDessineMiroirVersLaGauche() {
        fighter.facingRight = false;
        fighter.draw(batch);
        verify(batch).draw(region, 100f + 16f, 0f, -32f, 64f);
    }

    /** Scenario: debug sans attaque dessine deux boites. */
    @Test
    void testDebugSansAttaqueDessineDeuxBoites() {
        fighter.drawDebug(shapes);
        verify(shapes, times(2)).rect(anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** Scenario: debug en attaque sur frame active dessine la hitbox. */
    @Test
    void testDebugEnAttaqueSurFrameActiveDessineLaHitbox() {
        fighter.state = Fighter.State.ATTACK;
        fighter.play("stand_lp");
        fighter.animTick = 2; // first tick of the active frame
        fighter.drawDebug(shapes);
        verify(shapes, times(3)).rect(anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** Scenario: debug en attaque hors frame active pas de hitbox. */
    @Test
    void testDebugEnAttaqueHorsFrameActivePasDeHitbox() {
        fighter.state = Fighter.State.ATTACK;
        fighter.play("stand_lp");
        fighter.animTick = 0; // startup
        fighter.drawDebug(shapes);
        verify(shapes, times(2)).rect(anyFloat(), anyFloat(), anyFloat(), anyFloat());
        verify(shapes, atLeastOnce()).setColor(anyFloat(), anyFloat(), anyFloat(), anyFloat());
        verify(batch, never()).draw(any(TextureRegion.class), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }
}
