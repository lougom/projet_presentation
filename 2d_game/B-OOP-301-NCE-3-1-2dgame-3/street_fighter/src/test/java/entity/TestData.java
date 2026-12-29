package entity;

import com.badlogic.gdx.graphics.g2d.TextureRegion;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Builds characters, animations and fighters by hand, without Gdx or any file,
 * so the entity tests can run on a machine with no graphics.
 */
final class TestData {

    static final int[] HURT = { -20, -80, 40, 80 };
    static final int[] HIT = { 20, -60, 40, 20 };

    /** Helper of the tests: test data. */
    private TestData() {
    }

    /** Helper of the tests: frame. */
    static Animation.Frame frame(int ticks, int[] hurtbox, int[] hitbox) {
        return new Animation.Frame(new TextureRegion(), 10, 20, ticks, hurtbox, hitbox);
    }

    static Animation anim(String name, boolean loop, int damage, int hitstun, String hitType, boolean knockdown,
                          int hits, Animation.Frame... frames) {
        return new Animation(name, loop, frames, damage, hitstun, hitType, knockdown, hits);
    }

    /** A non-looping animation of one frame. */
    static Animation simple(String name, boolean loop, int ticks) {
        return anim(name, loop, 0, 0, "high", false, 1, frame(ticks, null, null));
    }

    /** An attack: 2 ticks of startup, 2 active ticks with a hitbox, 2 ticks of recovery. */
    static Animation attack(String name, int damage, int hitstun, String hitType, boolean knockdown) {
        return anim(name, false, damage, hitstun, hitType, knockdown, 1,
                frame(2, null, null), frame(2, null, HIT), frame(2, null, null));
    }

    /** A character with the minimum of animations and moves, and round numbers for its physics. */
    static CharacterData character() {
        try {
            java.lang.reflect.Field u = Class.forName("sun.misc.Unsafe").getDeclaredField("theUnsafe");
            u.setAccessible(true);
            Object unsafe = u.get(null);
            CharacterData cd = (CharacterData) unsafe.getClass().getMethod("allocateInstance", Class.class)
                    .invoke(unsafe, CharacterData.class);

            set(cd, "name", "Test");
            set(cd, "maxHealth", 100);
            set(cd, "walkForward", 2f);
            set(cd, "walkBackward", 1.5f);
            set(cd, "gravity", 0.5f);
            set(cd, "jumpVelocity", 10f);
            set(cd, "jumpForward", 3f);
            set(cd, "blockstunRatio", 0.5f);
            set(cd, "pushStand", HURT);
            set(cd, "pushCrouch", new int[] { -20, -40, 40, 40 });
            set(cd, "specials", new ArrayList<CharacterData.Special>());

            Map<String, Animation> anims = new HashMap<>();
            anims.put("idle", simple("idle", true, 4));
            anims.put("walk_forward", simple("walk_forward", true, 4));
            anims.put("walk_backward", simple("walk_backward", true, 4));
            anims.put("jump_neutral", simple("jump_neutral", false, 4));
            anims.put("jump_flip", simple("jump_flip", false, 4));
            anims.put("crouch_down", simple("crouch_down", false, 2));
            anims.put("crouch_idle", simple("crouch_idle", true, 4));
            anims.put("stand_lp", attack("stand_lp", 10, 10, "high", false));
            anims.put("crouch_lp", attack("crouch_lp", 8, 10, "low", false));
            anims.put("jump_punch_neutral", attack("jump_punch_neutral", 9, 10, "high", false));
            anims.put("heavy", attack("heavy", 20, 12, "high", true));
            anims.put("block_stand", simple("block_stand", true, 4));
            anims.put("block_crouch", simple("block_crouch", true, 4));
            anims.put("hit_stand_head", simple("hit_stand_head", false, 4));
            anims.put("hit_stand_body", simple("hit_stand_body", false, 4));
            anims.put("hit_crouch", simple("hit_crouch", false, 4));
            anims.put("knockdown_b", simple("knockdown_b", false, 4));
            anims.put("get_up_a", simple("get_up_a", false, 4));
            anims.put("ko_slide", simple("ko_slide", false, 4));
            anims.put("win_a", simple("win_a", true, 4));
            set(cd, "animations", anims);

            Map<String, String> moves = new HashMap<>();
            moves.put("stand.punch", "stand_lp");
            moves.put("stand.heavy", "heavy");
            moves.put("crouch.punch", "crouch_lp");
            moves.put("air.punch", "jump_punch_neutral");
            set(cd, "moves", moves);

            set(cd, "aliases", new HashMap<String, String>());
            set(cd, "shots", new HashMap<String, CharacterData.Shot>());
            set(cd, "launches", new HashMap<String, float[]>());
            return cd;
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /** Helper of the tests: fighter. */
    static Fighter fighter(CharacterData data, float x, boolean facingRight) {
        Fighter f = new Fighter(data, 0f, 0f, 1000f);
        f.reset(x, facingRight);
        return f;
    }

    /** Helper of the tests: set. */
    static void set(Object obj, String name, Object value) throws Exception {
        Field f = obj.getClass().getDeclaredField(name);
        f.setAccessible(true);
        f.set(obj, value);
    }

    /** Helper of the tests: get. */
    static Object get(Object obj, String name) throws Exception {
        Field f = obj.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return f.get(obj);
    }

    /** A shot that flies at {@code speed}, with a hitbox of 20 x 20 around its centre. */
    static CharacterData.Shot shot(float speed, int spawnFrame) {
        try {
            java.lang.reflect.Constructor<CharacterData.Shot> c = CharacterData.Shot.class.getDeclaredConstructor(
                    TextureRegion[].class, int.class, float.class, int.class, int[].class, int[].class);
            c.setAccessible(true);
            return c.newInstance(new TextureRegion[] { new TextureRegion() }, 4, speed, spawnFrame,
                    new int[] { 30, -40 }, new int[] { -10, -10, 20, 20 });
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /** Helper of the tests: special. */
    static CharacterData.Special special(String action, String motion, boolean kick) {
        try {
            java.lang.reflect.Constructor<CharacterData.Special> c = CharacterData.Special.class
                    .getDeclaredConstructor(String.class, String.class, boolean.class);
            c.setAccessible(true);
            return c.newInstance(action, motion, kick);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /** Helper of the tests: specials. */
    @SuppressWarnings("unchecked")
    static List<CharacterData.Special> specials(CharacterData cd) throws Exception {
        return (List<CharacterData.Special>) get(cd, "specials");
    }
}
