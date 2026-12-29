package entity;

import static game.Constantes.*;

import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;
import com.badlogic.gdx.math.Rectangle;

/**
 * A projectile thrown by a special move (Hadouken, Tiger Shot, Kikoken).
 * <p>
 * It flies straight at a constant speed and disappears when it touches the
 * opponent, another projectile or leaves the stage. Its damage, hitstun and
 * hit type are those of the action that threw it.
 * </p>
 */
public class Projectile {

    /** The fighter that threw it (it never hits its owner). */
    public final Fighter owner;
    /** The action that threw it: gives the damage, hitstun and hit type. */
    public final Animation attack;

    /** Position of the centre, in world units. */
    public float x, y;
    private final float vx;
    private final boolean facingRight;
    private final CharacterData.Shot shot;
    private int tick;
    private boolean alive = true;

    /**
     * Creates a projectile.
     *
     * @param owner       the fighter who threw it
     * @param attack      the attack it belongs to (damage, hitstun...)
     * @param shot        its images, speed and hitbox
     * @param x           its start position, in world units
     * @param y           its start position, in world units
     * @param facingRight true if it flies to the right
     */
    Projectile(Fighter owner, Animation attack, CharacterData.Shot shot, float x, float y, boolean facingRight) {
        this.owner = owner;
        this.attack = attack;
        this.shot = shot;
        this.x = x;
        this.y = y;
        this.facingRight = facingRight;
        this.vx = shot.speed * ECHELLE * (facingRight ? 1 : -1);
    }

    /**
     * Moves the projectile by one tick.
     *
     * @param minX left limit of the stage
     * @param maxX right limit of the stage
     */
    public void update(float minX, float maxX) {
        tick++;
        x += vx;
        if (x < minX - MARGE_PROJECTILE || x > maxX + MARGE_PROJECTILE)
            alive = false;
    }

    /**
     * Returns the zone that hits, in world units.
     *
     * @return the zone that hits, in world units
     */
    public Rectangle hitbox() {
        return FighterCombat.box(shot.hitbox, x, y, facingRight);
    }

    /** Removes the projectile at the end of the tick. */
    public void destroy() {
        alive = false;
    }

    /**
     * Tells if the projectile is still flying.
     *
     * @return false once it hit something or left the screen
     */
    public boolean isAlive() {
        return alive;
    }

    /**
     * Draws the projectile, mirrored when it flies to the left.
     *
     * @param batch an already started sprite batch
     */
    public void draw(SpriteBatch batch) {
        TextureRegion r = shot.frames[(tick / shot.ticksPerFrame) % shot.frames.length];
        float w = r.getRegionWidth() * ECHELLE;
        float h = r.getRegionHeight() * ECHELLE;
        if (facingRight)
            batch.draw(r, x - w / 2, y - h / 2, w, h);
        else
            batch.draw(r, x + w / 2, y - h / 2, -w, h);
    }

    /**
     * Draws the hitbox (debug).
     *
     * @param sr an already started shape renderer, in line mode
     */
    public void drawDebug(ShapeRenderer sr) {
        Rectangle a = hitbox();
        sr.setColor(1, 0, 0, 1);
        sr.rect(a.x, a.y, a.width, a.height);
    }
}
