package entity;

import static game.Constantes.*;

import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;
import com.badlogic.gdx.math.Rectangle;

/** Drawing of a {@link Fighter}: its sprite and its debug boxes. */
class FighterRenderer {

    private final Fighter f;

    /**
     * Creates the drawing part of a fighter.
     *
     * @param f the fighter it belongs to
     */
    FighterRenderer(Fighter f) {
        this.f = f;
    }

    /**
     * Draws the fighter, mirrored when it faces left.
     *
     * @param batch an already started sprite batch
     */
    void draw(SpriteBatch batch) {
        Animation.Frame fr = f.anim.frameAt(f.animTick);
        TextureRegion r = fr.region;
        float w = r.getRegionWidth() * ECHELLE;
        float h = r.getRegionHeight() * ECHELLE;
        float dy = f.y - (r.getRegionHeight() - fr.pivotY) * ECHELLE;
        if (f.facingRight)
            batch.draw(r, f.x - fr.pivotX * ECHELLE, dy, w, h);
        else
            batch.draw(r, f.x + fr.pivotX * ECHELLE, dy, -w, h);
    }

    /**
     * Draws the collision boxes (debug): pushbox in blue, hurtbox in green,
     * hitbox in red.
     *
     * @param sr an already started shape renderer, in line mode
     */
    void drawDebug(ShapeRenderer sr) {
        Rectangle p = f.pushbox(), h = f.hurtbox();
        sr.setColor(0, 0.5f, 1, 1);
        sr.rect(p.x, p.y, p.width, p.height);
        sr.setColor(0, 1, 0, 1);
        sr.rect(h.x, h.y, h.width, h.height);
        Animation.Frame fr = f.anim.frameAt(f.animTick);
        if (f.state == Fighter.State.ATTACK && fr.hitbox != null) {
            Rectangle a = f.combat.box(fr.hitbox);
            sr.setColor(1, 0, 0, 1);
            sr.rect(a.x, a.y, a.width, a.height);
        }
    }
}
