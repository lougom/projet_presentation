package entity;

import static game.Constantes.*;

import control.InputState;
import control.MotionBuffer;

/**
 * Special moves of a {@link Fighter}: recognises the motions (236, 623...)
 * from the last directions held, and throws the projectiles.
 */
class FighterSpecials {

    private final Fighter f;

    /** Directions held during the last ticks, to recognise the special motions. */
    final MotionBuffer directions = new MotionBuffer();

    /** Projectile thrown by the current attack, waiting for the screen to take it. */
    Projectile projectilePret;
    /** True once the current attack has thrown its projectile. */
    boolean projectileLance;

    /**
     * Creates the special moves part of a fighter.
     *
     * @param f the fighter it belongs to
     */
    FighterSpecials(Fighter f) {
        this.f = f;
    }

    /** Forgets the directions held and the projectile waiting to be taken. */
    void reset() {
        projectilePret = null;
        directions.clear();
    }

    /**
     * Looks for a special move matching the button pressed and the last
     * directions held.
     *
     * @param in the commands of this tick
     * @return the action to play, or null
     */
    String trouver(InputState in) {
        if (in.special != null && f.data.get(in.special).name.equals(in.special))
            return in.special;
        if (!in.punch && !in.kick && !in.heavy)
            return null;
        for (CharacterData.Special s : f.data.specials)
            if ((s.kick ? in.kick : in.punch || in.heavy) && directions.matches(s.motion))
                return s.action;
        return null;
    }

    /** Creates the projectile of the current attack when its throwing frame is reached. */
    void lancerProjectile() {
        CharacterData.Shot shot = f.data.shot(f.anim.name);
        if (shot == null || projectileLance || f.anim.frameAt(f.animTick) != f.anim.frames[shot.spawnFrame])
            return;
        projectileLance = true;
        float px = f.x + shot.spawnOffset[0] * ECHELLE * (f.facingRight ? 1 : -1);
        float py = f.y - shot.spawnOffset[1] * ECHELLE;
        projectilePret = new Projectile(f, f.anim, shot, px, py, f.facingRight);
    }

    /**
     * Gives the projectile thrown during the last update, once.
     *
     * @return the new projectile, or null
     */
    Projectile take() {
        Projectile p = projectilePret;
        projectilePret = null;
        return p;
    }
}
