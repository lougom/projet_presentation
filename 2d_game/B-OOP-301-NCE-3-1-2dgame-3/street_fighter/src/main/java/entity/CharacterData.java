package entity;

import static game.Constantes.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.utils.JsonReader;
import com.badlogic.gdx.utils.JsonValue;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Everything loaded from the files of one character: sprite sheet, atlas
 * and actions ({@code *_actions.v2.json}).
 * <p>
 * The sprite sheet and the atlas are read from the {@code sheet} entry of the
 * actions file, so a new character only needs an entry in {@link #ACTIONS}.
 * </p>
 * <p>
 * Each character has its own attacks: the {@code moves} entry gives the
 * action played for each button (punch / kick / heavy) in each position
 * (stand / crouch / air), and every action of category {@code special} with an
 * {@code input.motion} becomes a special move (236 = down, down-forward,
 * forward). The {@code aliases} entry maps the names used by the engine
 * (block_stand, win_a...) to the names of the character's file.
 * </p>
 */
public class CharacterData {

    /** A special move: an action triggered by a motion followed by a button. */
    public static class Special {
        /** Name of the action to play. */
        public final String action;
        /** Directions to do, numpad notation relative to the facing (2 = down, 6 = forward...). */
        public final String motion;
        /** True for a kick button, false for a punch button (punch or heavy). */
        public final boolean kick;

        /**
         * Creates a special move.
         *
         * @param action the name of its animation
         * @param motion the motion, in numpad notation (for example "236")
         * @param kick   true if it is done with Kick, false with Punch or Heavy
         */
        Special(String action, String motion, boolean kick) {
            this.action = action;
            this.motion = motion;
            this.kick = kick;
        }
    }

    /** A projectile thrown by an action (Hadouken, Tiger Shot...). */
    public static class Shot {
        /** Animation of the projectile. */
        public final TextureRegion[] frames;
        /** Duration of each image of the projectile, in ticks. */
        public final int ticksPerFrame;
        /** Horizontal speed, in sprite pixels per tick. */
        public final float speed;
        /** Index, in the action's frames, of the frame that throws the projectile. */
        public final int spawnFrame;
        /** Start position of the projectile centre, relative to the pivot, facing right. */
        public final int[] spawnOffset;
        /** Zone that hits, relative to the projectile centre. */
        public final int[] hitbox;

        /**
         * Creates a projectile description.
         *
         * @param frames        the images of the projectile
         * @param ticksPerFrame the duration of each image, in ticks
         * @param speed         the horizontal speed, in sprite pixels per tick
         * @param spawnFrame    the frame of the attack that throws it
         * @param spawnOffset   the start position, relative to the pivot
         * @param hitbox        the zone that hits, relative to the projectile centre
         */
        Shot(TextureRegion[] frames, int ticksPerFrame, float speed, int spawnFrame, int[] spawnOffset, int[] hitbox) {
            this.frames = frames;
            this.ticksPerFrame = ticksPerFrame;
            this.speed = speed;
            this.spawnFrame = spawnFrame;
            this.spawnOffset = spawnOffset;
            this.hitbox = hitbox;
        }
    }

    /** Character folder → actions file. */
    private static final Map<String, String> ACTIONS = new HashMap<>();

    /**
     * Characters whose sprite sheet faces left although the JSON says
     * {@code "facing": "right"}. Their pivots and hurtboxes were measured on
     * the raw image, but their hitboxes are written facing right: the images,
     * pivots and hurtboxes are mirrored at load time so everything faces right.
     */
    private static final Set<String> PLANCHE_A_GAUCHE = new HashSet<>();

    static {
        ACTIONS.put("ryu", "ryu_actions.v2.json");
        PLANCHE_A_GAUCHE.add("ryu");
        ACTIONS.put("chunli", "chunli_actions.v2.json");
        ACTIONS.put("sagat", "sagat_actions.v2.json");
    }

    /** Moves used when a file has no {@code moves} entry (names of Ryu's file). */
    private static final String[][] MOVES_PAR_DEFAUT = {
            { "stand", "punch", "stand_lp" }, { "stand", "kick", "kick_01" }, { "stand", "heavy", "stand_hp" },
            { "crouch", "punch", "crouch_lp" }, { "crouch", "kick", "crouch_sweep" }, { "crouch", "heavy", "crouch_hp" },
            { "air", "punch", "jump_punch_neutral" }, { "air", "kick", "jump_punch_flip" }, { "air", "heavy", "jump_punch_flip" },
    };

    /** Displayed name (the {@code character} field of the JSON). */
    public final String name;

    /** Health at the start of a round. */
    public final int maxHealth;
    /** Walk speeds forward and backward, in sprite pixels per tick. */
    public final float walkForward, walkBackward;
    /** Gravity, start speed of a jump (upwards) and forward speed of a jump, in sprite pixels per tick. */
    public final float gravity, jumpVelocity, jumpForward;
    /** Part of the hitstun applied when the hit is blocked. */
    public final float blockstunRatio;
    /** Pushboxes standing and crouching, relative to the pivot. */
    public final int[] pushStand, pushCrouch;

    /** Special moves, in file order. */
    public final List<Special> specials = new ArrayList<>();

    private final Texture texture;
    private final Map<String, Animation> animations = new HashMap<>();
    /** "position.button" (for example "crouch.kick") → action name. */
    private final Map<String, String> moves = new HashMap<>();
    /** Engine name → name in the character's file. */
    private final Map<String, String> aliases = new HashMap<>();
    /** Action name → projectile it throws. */
    private final Map<String, Shot> shots = new HashMap<>();
    /** Action name → start speed {vx, vy} in sprite pixels per tick (jumping specials). */
    private final Map<String, float[]> launches = new HashMap<>();
    private final boolean miroir;

    /**
     * Loads a character.
     *
     * @param folder the name of the character folder in {@code assets/sprites/}
     *               (falls back to Ryu if the folder is not wired yet)
     */
    public CharacterData(String folder) {
        this(Files.load(knownFolder(folder)));
    }

    /** @param files the files of the character, already read */
    private CharacterData(Files files) {
        this(files.folder, files.root, files.atlas, files.texture);
    }

    /** The files of a character folder: the actions file, the atlas and the sprite sheet. */
    private static final class Files {
        final String folder;
        final JsonValue root, atlas;
        final Texture texture;

        private Files(String folder) {
            String base = DOSSIER_PERSONNAGES + folder + "/";
            this.folder = folder;
            root = new JsonReader().parse(Gdx.files.internal(base + ACTIONS.get(folder)));
            JsonValue sheet = root.get("sheet");
            atlas = new JsonReader().parse(Gdx.files.internal(base + sheet.getString("atlas")));
            texture = new Texture(Gdx.files.internal(base + sheet.getString("image")));
        }

        /**
         * @param folder a character folder that has an actions file
         * @return its files, read from the disk
         */
        static Files load(String folder) {
            return new Files(folder);
        }
    }

    /**
     * Builds a character from data already read (used by the tests, without OpenGL).
     *
     * @param folder  the name of the character folder (decides the mirroring)
     * @param root    the content of the actions file
     * @param atlas   the content of the atlas file (position of each sprite in the sheet)
     * @param texture the sprite sheet
     */
    CharacterData(String folder, JsonValue root, JsonValue atlas, Texture texture) {
        miroir = PLANCHE_A_GAUCHE.contains(folder);
        name = root.getString("character", folder);

        JsonValue def = root.get("defaults");
        maxHealth = def.getInt("maxHealth", 100);
        walkForward = def.get("walkSpeed").getFloat("forward", 2f);
        walkBackward = def.get("walkSpeed").getFloat("backward", 1.5f);
        gravity = def.get("jump").getFloat("gravity", 0.5f);
        jumpVelocity = -def.get("jump").getFloat("velocityY", -10f);
        jumpForward = def.get("jump").getFloat("forwardSpeed", 3f);
        blockstunRatio = def.getFloat("blockstunRatio", 0.67f);
        pushStand = def.get("pushbox").get("stand").asIntArray();
        pushCrouch = def.get("pushbox").get("crouch").asIntArray();

        this.texture = texture;
        texture.setFilter(Texture.TextureFilter.Nearest, Texture.TextureFilter.Nearest);

        Map<String, TextureRegion> regions = new HashMap<>();
        for (JsonValue s : atlas) {
            TextureRegion r = new TextureRegion(texture,
                    s.getInt("x"), s.getInt("y"), s.getInt("width"), s.getInt("height"));
            r.flip(miroir, false);
            regions.put(s.getString("name"), r);
        }

        JsonValue sprites = root.get("sprites");
        JsonValue projectiles = root.get("projectiles");
        for (JsonValue a : root.get("actions"))
            chargerAction(a, regions, sprites, projectiles);

        for (String[] m : MOVES_PAR_DEFAUT)
            moves.put(m[0] + "." + m[1], m[2]);
        JsonValue mv = root.get("moves");
        if (mv != null)
            for (JsonValue position : mv)
                if (position.isObject())
                    for (JsonValue bouton : position)
                        moves.put(position.name + "." + bouton.name, bouton.asString());

        JsonValue al = root.get("aliases");
        if (al != null)
            for (JsonValue a : al)
                if (!a.name.startsWith("_"))
                    aliases.put(a.name, a.asString());
    }

    /**
     * Checks that a character folder has an actions file.
     *
     * @param folder the name of a character folder
     * @return the folder if it has an actions file, else the default character
     */
    static String knownFolder(String folder) {
        if (ACTIONS.containsKey(folder))
            return folder;
        if (Gdx.app != null)
            Gdx.app.log("CharacterData", "Pas de fichier d'actions pour " + folder + ", Ryu utilisé à la place");
        return PERSONNAGE_PAR_DEFAUT;
    }

    /**
     * Gives the actions file of a character folder.
     *
     * @param folder a character folder that has an actions file
     * @return the name of its actions file
     */
    static String actionsFile(String folder) {
        return ACTIONS.get(folder);
    }

    /**
     * Builds one animation from its JSON entry. Frames whose sprite is
     * missing from the atlas are skipped.
     */
    private void chargerAction(JsonValue a, Map<String, TextureRegion> regions, JsonValue sprites,
                               JsonValue projectiles) {
        JsonValue framesJson = a.get("frames");
        if (framesJson == null)
            return;
        // An action that throws a projectile only hurts with the projectile.
        JsonValue projectile = a.has("projectile") && projectiles != null ? projectiles.get(a.getString("projectile")) : null;
        JsonValue hitboxes = projectile == null ? a.get("hitboxes") : null;
        int spawnFrame = -1;

        Animation.Frame[] frames = new Animation.Frame[framesJson.size];
        int n = 0;
        for (JsonValue f : framesJson) {
            String sprite = f.getString("sprite");
            TextureRegion region = regions.get(sprite);
            if (region == null)
                continue;

            JsonValue info = sprites.get(sprite);
            int px = region.getRegionWidth() / 2;
            int py = region.getRegionHeight();
            int[] hurt = null;
            if (info != null) {
                px = info.get("pivot").getInt(0);
                py = info.get("pivot").getInt(1);
                if (info.has("hurtbox"))
                    hurt = info.get("hurtbox").asIntArray();
                if (miroir) {
                    px = region.getRegionWidth() - px;
                    if (hurt != null)
                        hurt = new int[] { -(hurt[0] + hurt[2]), hurt[1], hurt[2], hurt[3] };
                }
            }
            int[] hit = (hitboxes != null && hitboxes.has(sprite)) ? hitboxes.get(sprite).asIntArray() : null;
            if (projectile != null && sprite.equals(projectile.getString("spawnFrame", "")))
                spawnFrame = n;
            frames[n++] = new Animation.Frame(region, px, py, f.getInt("ticks", 4), hurt, hit);
        }
        if (n == 0)
            return;
        if (n < frames.length)
            frames = java.util.Arrays.copyOf(frames, n);

        animations.put(a.name, new Animation(a.name, a.getBoolean("loop", false), frames,
                a.getInt("damage", 0), a.getInt("hitstun", 10),
                a.getString("hitType", "high"), a.getBoolean("knockdown", false), a.getInt("hits", 1)));

        if (projectile != null)
            chargerProjectile(a.name, projectile, regions, spawnFrame >= 0 ? spawnFrame : n - 1);
        if (a.has("launch"))
            launches.put(a.name, a.get("launch").asFloatArray());
        JsonValue input = a.get("input");
        if ("special".equals(a.getString("category", "")) && input != null && input.has("motion"))
            specials.add(new Special(a.name, input.getString("motion"), input.getString("button", "P").contains("K")));
    }

    /** Reads the projectile thrown by an action. Sprites missing from the atlas are skipped. */
    private void chargerProjectile(String action, JsonValue p, Map<String, TextureRegion> regions, int spawnFrame) {
        List<TextureRegion> images = new ArrayList<>();
        if (p.has("sprites"))
            for (String nom : p.get("sprites").asStringArray())
                if (regions.containsKey(nom))
                    images.add(regions.get(nom));
        if (images.isEmpty())
            return;
        TextureRegion r = images.get(0);
        int[] hitbox = p.has("hitbox") ? p.get("hitbox").asIntArray()
                : new int[] { -r.getRegionWidth() / 2, -r.getRegionHeight() / 2, r.getRegionWidth(), r.getRegionHeight() };
        int[] offset = p.has("spawnOffset") ? p.get("spawnOffset").asIntArray() : new int[] { 60, -50 };
        shots.put(action, new Shot(images.toArray(new TextureRegion[0]), p.getInt("ticksPerFrame", 4),
                p.getFloat("speedPxPerTick", 4f), spawnFrame, offset, hitbox));
    }

    /**
     * Returns an animation by its JSON name, or {@code idle} if it does not exist.
     *
     * @param name the action name
     * @return the animation, never null
     */
    public Animation get(String name) {
        Animation a = animations.get(name);
        if (a == null && aliases.containsKey(name))
            a = animations.get(aliases.get(name));
        return a != null ? a : animations.get("idle");
    }

    /**
     * Returns the action of a button in a position, from the {@code moves} entry.
     *
     * @param position "stand", "crouch" or "air"
     * @param button   "punch", "kick" or "heavy"
     * @return the action name
     */
    public String move(String position, String button) {
        return moves.get(position + "." + button);
    }

    /**
     * Returns the projectile thrown by an action, or null.
     *
     * @param action the action name
     * @return the projectile thrown by an action, or null
     */
    public Shot shot(String action) {
        return shots.get(action);
    }

    /**
     * Returns the start speed {vx, vy} of a jumping special, or null.
     *
     * @param action the action name
     * @return the start speed {vx, vy} of a jumping special, or null
     */
    public float[] launch(String action) {
        return launches.get(action);
    }

    /** Releases the sprite sheet. */
    public void dispose() {
        texture.dispose();
    }
}
