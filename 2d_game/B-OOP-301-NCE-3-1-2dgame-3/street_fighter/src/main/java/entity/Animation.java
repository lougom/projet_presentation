package entity;

import com.badlogic.gdx.graphics.g2d.TextureRegion;

/**
 * One action of a character (idle, walk, punch...), read from the
 * {@code *_actions.v2.json} file.
 * <p>
 * Times are expressed in ticks (1 tick = 1/60 s). Boxes are
 * {@code [x, y, w, h]} in sprite pixels, relative to the pivot (the feet),
 * y negative going up, character facing right.
 * </p>
 */
public class Animation {

    /** One image of the animation. */
    public static class Frame {
        /** Image of the frame inside the sprite sheet. */
        public final TextureRegion region;
        /** Pivot (feet) from the top-left corner of the image, in pixels. */
        public final int pivotX, pivotY;
        /** Duration of the frame, in ticks. */
        public final int ticks;
        /** Zone where the character can be hit, or null. */
        public final int[] hurtbox;
        /** Zone that hits the opponent, or null. */
        public final int[] hitbox;

        /**
         * Creates a frame.
         *
         * @param region  the image of the frame
         * @param pivotX  the x of the pivot (centre of the feet), in pixels from the left of the image
         * @param pivotY  the y of the pivot, in pixels from the top of the image
         * @param ticks   how long the frame stays on screen, in ticks
         * @param hurtbox the zone that can be hit, relative to the pivot, or null
         * @param hitbox  the zone that hits, relative to the pivot, or null
         */
        Frame(TextureRegion region, int pivotX, int pivotY, int ticks, int[] hurtbox, int[] hitbox) {
            this.region = region;
            this.pivotX = pivotX;
            this.pivotY = pivotY;
            this.ticks = ticks;
            this.hurtbox = hurtbox;
            this.hitbox = hitbox;
        }
    }

    /** Name of the action in the JSON. */
    public final String name;
    /** True if the animation restarts when it ends. */
    public final boolean loop;
    /** Frames, in play order. */
    public final Frame[] frames;
    /** Damage dealt by the action (attacks only). */
    public final int damage;
    /** Time the opponent stays stunned when hit, in ticks. */
    public final int hitstun;
    /** "high", "mid", "low" or "air". */
    public final String hitType;
    /** True if the attack knocks the opponent down. */
    public final boolean knockdown;
    /** Number of times the attack can touch (multi-hit specials), 1 for most attacks. */
    public final int hits;

    private final int totalTicks;

    /**
     * Creates an animation.
     *
     * @param name      the name of the action in the JSON file
     * @param loop      true to restart at the end
     * @param frames    the frames, in order
     * @param damage    the damage of a hit
     * @param hitstun   how long the defender is stunned, in ticks
     * @param hitType   "high" or "low" (a low hit must be blocked crouching)
     * @param knockdown true if the hit knocks the defender down
     * @param hits      the number of times the attack can touch
     */
    Animation(String name, boolean loop, Frame[] frames, int damage, int hitstun, String hitType, boolean knockdown,
              int hits) {
        this.name = name;
        this.loop = loop;
        this.frames = frames;
        this.damage = damage;
        this.hitstun = hitstun;
        this.hitType = hitType;
        this.knockdown = knockdown;
        this.hits = hits;
        int t = 0;
        for (Frame f : frames)
            t += f.ticks;
        this.totalTicks = Math.max(1, t);
    }

    /**
     * Returns the frame shown after a given number of ticks. A looping
     * animation wraps around, the others stay on their last frame.
     *
     * @param tick ticks elapsed since the start of the animation
     * @return the frame to display
     */
    public Frame frameAt(int tick) {
        if (loop)
            tick %= totalTicks;
        for (Frame f : frames) {
            if (tick < f.ticks)
                return f;
            tick -= f.ticks;
        }
        return frames[frames.length - 1];
    }

    /**
     * Tells if a non-looping animation has been fully played.
     *
     * @param tick ticks elapsed since the start of the animation
     * @return true if finished (always false for a looping animation)
     */
    public boolean isFinished(int tick) {
        return !loop && tick >= totalTicks;
    }
}
