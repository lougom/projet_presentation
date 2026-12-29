package entity;

import static game.Constantes.*;

import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;
import com.badlogic.gdx.math.Rectangle;

import control.InputState;

/**
 * A fighter on the stage: position, physics, state machine and health.
 * <p>
 * World coordinates: x = position of the feet, y = height of the feet,
 * y going up. Sprite data (pixels, y going down) is multiplied by
 * {@code ECHELLE}. The fighter is updated at a fixed rate of
 * {@code TICKS_PAR_SECONDE} ticks per second, the unit of every speed and duration of the JSON files.
 * </p>
 * <p>
 * The attacks come from the character's file ({@link CharacterData#move}),
 * so each character has its own. The rest of the work is split in:
 * </p>
 * <ul>
 *   <li>{@link FighterSpecials}: special motions and projectiles;</li>
 *   <li>{@link FighterCombat}: boxes, hits given and received, push;</li>
 *   <li>{@link FighterRenderer}: drawing of the sprite and the debug boxes.</li>
 * </ul>
 */
public class Fighter {

    /** What the fighter is currently doing. */
    public enum State {
        /** Standing still. */
        IDLE,
        /** Walking forward or backward. */
        WALK,
        /** Crouching. */
        CROUCH,
        /** In the air after a jump. */
        JUMP,
        /** Playing an attack or a special move. */
        ATTACK,
        /** Stunned after being hit. */
        HITSTUN,
        /** Stunned after blocking a hit. */
        BLOCKSTUN,
        /** On the ground after a knockdown, getting up. */
        KNOCKDOWN,
        /** No health left. */
        KO,
        /** Won the round. */
        WIN
    }

    /** The character played by this fighter (stats and animations). */
    public final CharacterData data;

    /** Position of the feet of the fighter, in world units. */
    public float x, y;
    /** Speed, in world units per tick. */
    float vx, vy;
    /** True if the fighter looks to the right. */
    boolean facingRight;
    /** Current health. */
    int hp;
    /** What the fighter is doing. */
    State state = State.IDLE;
    /** True while crouching. */
    boolean crouching;
    /** True while in the air. */
    boolean airborne;

    /** The animation being played. */
    Animation anim;
    /** Ticks played in the current animation. */
    int animTick;
    /** Ticks left in hitstun, blockstun or knockdown. */
    int stunTicks;

    /** Directions held during the last update, used to decide if a hit is blocked. */
    boolean holdingBack, holdingDown;

    private final float groundY;
    /** Walls of the stage, in world units. */
    final float minX, maxX;

    /** Recognises the special moves and throws the projectiles. */
    final FighterSpecials specials = new FighterSpecials(this);
    /** Hitboxes, damage, block and push. */
    final FighterCombat combat = new FighterCombat(this);
    private final FighterRenderer renderer = new FighterRenderer(this);

    /**
     * Creates a fighter.
     *
     * @param data    the loaded character
     * @param groundY the height of the floor, in world units
     * @param minX    the left limit of the stage
     * @param maxX    the right limit of the stage
     */
    public Fighter(CharacterData data, float groundY, float minX, float maxX) {
        this.data = data;
        this.groundY = groundY;
        this.minX = minX;
        this.maxX = maxX;
        reset(minX, true);
    }

    /**
     * Puts the fighter back at the start of a round.
     *
     * @param startX      the starting x position
     * @param facingRight the starting direction
     */
    public void reset(float startX, boolean facingRight) {
        x = startX;
        y = groundY;
        vx = vy = 0;
        this.facingRight = facingRight;
        hp = data.maxHealth;
        airborne = false;
        crouching = false;
        stunTicks = 0;
        state = State.IDLE;
        specials.reset();
        play("idle");
    }

    // ------------------------------------------------------------ update

    /**
     * Advances the fighter by one tick.
     *
     * @param in  the commands of this tick
     * @param opp the opponent
     */
    public void update(InputState in, Fighter opp) {
        animTick++;

        if (isNeutral() && !airborne)
            facingRight = opp.x >= x;

        boolean fwd = facingRight ? in.right : in.left;
        boolean back = facingRight ? in.left : in.right;
        holdingBack = back;
        holdingDown = in.down;
        specials.directions.record(in.down, in.up, fwd, back);

        switch (state) {
            case IDLE:
            case WALK:
            case CROUCH:
                updateNeutral(in, fwd, back);
                break;
            case JUMP:
                String bouton = bouton(in);
                if (bouton != null)
                    startAttack(data.move("air", bouton));
                break;
            case ATTACK:
                specials.lancerProjectile();
                if (!airborne && anim.isFinished(animTick))
                    toNeutral();
                break;
            case HITSTUN:
            case BLOCKSTUN:
                vx *= FROTTEMENT;
                if (--stunTicks <= 0 && !airborne)
                    toNeutral();
                break;
            case KNOCKDOWN:
                vx *= FROTTEMENT;
                if (stunTicks == DUREE_CHUTE / 2)
                    play("get_up_a");
                if (--stunTicks <= 0 && !airborne)
                    toNeutral();
                break;
            case KO:
            case WIN:
                vx *= FROTTEMENT;
                break;
        }

        physics();
    }

    /** Handles idle, walk and crouch: jump, attacks, crouch and walk. */
    private void updateNeutral(InputState in, boolean fwd, boolean back) {
        int dir = facingRight ? 1 : -1;

        String special = specials.trouver(in);
        if (special != null) {
            startSpecial(special);
            return;
        }
        String bouton = bouton(in);

        if (in.up) {
            airborne = true;
            crouching = false;
            vy = data.jumpVelocity * ECHELLE;
            vx = fwd ? data.jumpForward * ECHELLE * dir : back ? -data.jumpForward * ECHELLE * dir : 0;
            state = State.JUMP;
            play(vx != 0 ? "jump_flip" : "jump_neutral");
            return;
        }

        if (in.down) {
            vx = 0;
            if (bouton != null) {
                startAttack(data.move("crouch", bouton));
                crouching = true;
                return;
            }
            if (state != State.CROUCH) {
                state = State.CROUCH;
                crouching = true;
                play("crouch_down");
            } else if (anim.name.equals("crouch_down") && anim.isFinished(animTick)) {
                play("crouch_idle");
            }
            return;
        }

        crouching = false;
        if (bouton != null) {
            startAttack(data.move("stand", bouton));
            return;
        }

        if (fwd) {
            state = State.WALK;
            vx = data.walkForward * ECHELLE * dir;
            setAnim("walk_forward");
        } else if (back) {
            state = State.WALK;
            vx = -data.walkBackward * ECHELLE * dir;
            setAnim("walk_backward");
        } else {
            state = State.IDLE;
            vx = 0;
            setAnim("idle");
        }
    }

    /**
     * Returns "punch", "kick" or "heavy" if a button was just pressed, else null.
     *
     * @return "punch", "kick" or "heavy" if a button was just pressed, else null
     */
    private static String bouton(InputState in) {
        return in.punch ? "punch" : in.kick ? "kick" : in.heavy ? "heavy" : null;
    }

    /** Starts an attack (keeps the current speed in the air, stops on the ground). */
    private void startAttack(String action) {
        if (!airborne)
            vx = 0;
        state = State.ATTACK;
        combat.hitsDone = 0;
        specials.projectileLance = false;
        play(action);
    }

    /** Starts a special move, and makes it jump if its file gives a {@code launch} speed. */
    private void startSpecial(String action) {
        startAttack(action);
        float[] launch = data.launch(action);
        if (launch != null) {
            airborne = true;
            crouching = false;
            vx = launch[0] * ECHELLE * (facingRight ? 1 : -1);
            vy = -launch[1] * ECHELLE;
        }
    }

    /** Applies speed, gravity, landing and stage limits. */
    private void physics() {
        x += vx;
        if (airborne) {
            vy -= data.gravity * ECHELLE;
            y += vy;
            if (y <= groundY) {
                y = groundY;
                vy = 0;
                airborne = false;
                if (state == State.JUMP || state == State.ATTACK) {
                    vx = 0;
                    toNeutral();
                }
            }
        }
        x = Math.max(minX, Math.min(maxX, x));
    }

    /** Goes back to idle (or crouch if down was held). */
    private void toNeutral() {
        vx = 0;
        if (holdingDown) {
            state = State.CROUCH;
            crouching = true;
            play("crouch_idle");
        } else {
            state = State.IDLE;
            crouching = false;
            play("idle");
        }
    }

    // ------------------------------------------------------------ animation

    /**
     * Restarts an animation from its first frame.
     *
     * @param name the name of the animation
     */
    void play(String name) {
        anim = data.get(name);
        animTick = 0;
    }

    /** Switches animation only if it is a different one. */
    private void setAnim(String name) {
        if (!anim.name.equals(data.get(name).name))
            play(name);
    }

    /** Makes the fighter play its victory animation. */
    public void win() {
        if (state == State.KO)
            return;
        state = State.WIN;
        vx = 0;
        play("win_a");
    }

    // ------------------------------------------------------------ delegated

    /**
     * Gives the projectile thrown during the last update, once.
     *
     * @return the new projectile, or null
     */
    public Projectile takeProjectile() {
        return specials.take();
    }

    /**
     * Checks if the current attack touches the opponent, and applies the hit.
     *
     * @param opp the opponent
     */
    public void checkHit(Fighter opp) {
        combat.checkHit(opp);
    }

    /**
     * Applies the hit of a projectile.
     *
     * @param p the projectile that touched this fighter
     */
    public void hitBy(Projectile p) {
        combat.receive(p.attack, p.x);
    }

    /**
     * Pushes two fighters apart so they never overlap.
     *
     * @param a the first fighter
     * @param b the second fighter
     */
    public static void separate(Fighter a, Fighter b) {
        FighterCombat.separate(a, b);
    }

    /**
     * Returns the zone where this fighter can be hit, in world units.
     *
     * @return the zone where this fighter can be hit, in world units
     */
    public Rectangle hurtbox() {
        return combat.hurtbox();
    }

    /**
     * Returns the body of the fighter, used to stop the fighters overlapping.
     *
     * @return the body of the fighter, used to stop the fighters overlapping
     */
    public Rectangle pushbox() {
        return combat.pushbox();
    }

    /**
     * Draws the fighter, mirrored when it faces left.
     *
     * @param batch an already started sprite batch
     */
    public void draw(SpriteBatch batch) {
        renderer.draw(batch);
    }

    /**
     * Draws the collision boxes (debug).
     *
     * @param sr an already started shape renderer, in line mode
     */
    public void drawDebug(ShapeRenderer sr) {
        renderer.drawDebug(sr);
    }

    // ------------------------------------------------------------ getters

    /**
     * Tells if idle, walking or crouching (free to act).
     *
     * @return true if idle, walking or crouching (free to act)
     */
    public boolean isNeutral() {
        return state == State.IDLE || state == State.WALK || state == State.CROUCH;
    }

    /**
     * Tells if the fighter can be hit right now.
     *
     * @return true if the fighter can be hit right now
     */
    public boolean isHittable() {
        return state != State.KNOCKDOWN && state != State.KO && state != State.WIN;
    }

    /**
     * Tells if the fighter is playing an attack.
     *
     * @return true if the fighter is playing an attack
     */
    public boolean isAttacking() {
        return state == State.ATTACK;
    }

    /**
     * Tells if the fighter has no health left.
     *
     * @return true if the fighter has no health left
     */
    public boolean isKO() {
        return state == State.KO;
    }

    /**
     * Tells if the fighter is crouching.
     *
     * @return true if the fighter is crouching
     */
    public boolean isCrouching() {
        return crouching;
    }

    /**
     * Tells if the fighter is in the air.
     *
     * @return true if the fighter is in the air
     */
    public boolean isAirborne() {
        return airborne;
    }

    /**
     * Returns what the fighter is currently doing.
     *
     * @return what the fighter is currently doing
     */
    public State getState() {
        return state;
    }

    /**
     * Returns the current health.
     *
     * @return the current health
     */
    public int getHp() {
        return hp;
    }

    /**
     * Returns the health at the start of a round.
     *
     * @return the health at the start of a round
     */
    public int getMaxHp() {
        return data.maxHealth;
    }
}
