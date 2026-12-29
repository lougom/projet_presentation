package entity;

import static game.Constantes.*;

import com.badlogic.gdx.math.Rectangle;

/**
 * Combat of a {@link Fighter}: collision boxes, hits given and received
 * (block, hit, knockdown, KO) and the push between the two fighters.
 * <p>
 * Blocking is the classic one: hold the direction opposite to the opponent
 * while not attacking. Low attacks must be blocked crouching.
 * </p>
 */
class FighterCombat {

    private final Fighter f;

    /** Touches done by the current attack, and the tick of the last one. */
    int hitsDone, lastHitTick;

    /**
     * Creates the combat part of a fighter.
     *
     * @param f the fighter it belongs to
     */
    FighterCombat(Fighter f) {
        this.f = f;
    }

    /**
     * Checks if the current attack touches the opponent, and applies the hit.
     * Each attack can only hit {@link Animation#hits} times.
     *
     * @param opp the opponent
     */
    void checkHit(Fighter opp) {
        if (f.state != Fighter.State.ATTACK || hitsDone >= f.anim.hits || !opp.isHittable())
            return;
        if (hitsDone > 0 && f.animTick - lastHitTick < ECART_COUPS)
            return;
        Animation.Frame fr = f.anim.frameAt(f.animTick);
        if (fr.hitbox == null)
            return;
        if (box(fr.hitbox).overlaps(opp.hurtbox())) {
            hitsDone++;
            lastHitTick = f.animTick;
            opp.combat.receive(f.anim, f.x);
        }
    }

    /**
     * Applies an attack: block, hit, knockdown or KO.
     *
     * @param atk   the attack received
     * @param fromX the x position the attack comes from
     */
    void receive(Animation atk, float fromX) {
        f.specials.projectilePret = null;
        float away = fromX <= f.x ? 1 : -1;

        boolean canBlock = !f.airborne && f.holdingBack
                && (f.isNeutral() || f.state == Fighter.State.BLOCKSTUN)
                && !("low".equals(atk.hitType) && !f.holdingDown);

        if (canBlock) {
            f.state = Fighter.State.BLOCKSTUN;
            f.stunTicks = Math.round(atk.hitstun * f.data.blockstunRatio);
            f.vx = away * RECUL * RECUL_GARDE;
            f.play(f.holdingDown ? "block_crouch" : "block_stand");
            return;
        }

        f.hp = Math.max(0, f.hp - atk.damage);
        f.vx = away * RECUL;

        if (f.hp == 0) {
            f.state = Fighter.State.KO;
            f.play("ko_slide");
        } else if (atk.knockdown) {
            f.state = Fighter.State.KNOCKDOWN;
            f.stunTicks = DUREE_CHUTE;
            f.play("knockdown_b");
        } else {
            f.state = Fighter.State.HITSTUN;
            f.stunTicks = atk.hitstun;
            f.play(f.crouching ? "hit_crouch" : "low".equals(atk.hitType) ? "hit_stand_body" : "hit_stand_head");
        }
    }

    /**
     * Pushes two fighters apart so they never overlap.
     *
     * @param a the first fighter
     * @param b the second fighter
     */
    static void separate(Fighter a, Fighter b) {
        Rectangle ra = a.pushbox(), rb = b.pushbox();
        if (!ra.overlaps(rb))
            return;
        float overlap = Math.min(ra.x + ra.width, rb.x + rb.width) - Math.max(ra.x, rb.x);
        float sign = a.x < b.x || (a.x == b.x && a.facingRight) ? -1 : 1;
        a.x += sign * overlap / 2;
        b.x -= sign * overlap / 2;
        // If one of them is against a wall, the other one takes the whole push.
        if (a.x < a.minX || a.x > a.maxX) {
            float fix = Math.max(a.minX, Math.min(a.maxX, a.x)) - a.x;
            a.x += fix;
            b.x += fix;
        }
        if (b.x < b.minX || b.x > b.maxX) {
            float fix = Math.max(b.minX, Math.min(b.maxX, b.x)) - b.x;
            b.x += fix;
            a.x += fix;
        }
    }

    /**
     * Converts a JSON box (relative to the pivot of this fighter) into a world rectangle.
     *
     * @param b the box of the JSON file
     * @return the box in world units
     */
    Rectangle box(int[] b) {
        return box(b, f.x, f.y, f.facingRight);
    }

    /**
     * Converts a JSON box {x, y, width, height} (sprite pixels, relative to
     * a point, y going down) into a world rectangle, mirrored when facing
     * left. Used by the fighters and the projectiles.
     *
     * @param b           the box of the JSON file
     * @param x           the point the box is relative to, in world units
     * @param y           the point the box is relative to, in world units
     * @param facingRight false to mirror the box
     * @return the box in world units
     */
    static Rectangle box(int[] b, float x, float y, boolean facingRight) {
        float w = b[2] * ECHELLE, h = b[3] * ECHELLE;
        float bx = facingRight ? x + b[0] * ECHELLE : x - (b[0] + b[2]) * ECHELLE;
        float by = y - (b[1] + b[3]) * ECHELLE;
        return new Rectangle(bx, by, w, h);
    }

    /**
     * Returns the zone where the fighter can be hit, in world units.
     *
     * @return the zone where the fighter can be hit, in world units
     */
    Rectangle hurtbox() {
        int[] h = f.anim.frameAt(f.animTick).hurtbox;
        return box(h != null ? h : f.crouching ? f.data.pushCrouch : f.data.pushStand);
    }

    /**
     * Returns the body of the fighter, used to stop the fighters overlapping.
     *
     * @return the body of the fighter, used to stop the fighters overlapping
     */
    Rectangle pushbox() {
        return box(f.crouching ? f.data.pushCrouch : f.data.pushStand);
    }
}
