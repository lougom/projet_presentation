package control;

/**
 * Snapshot of the commands sent to a fighter during one game tick.
 * <p>
 * Directions are absolute (left / right of the screen), the fighter converts
 * them to forward / backward itself. Movement flags are "held" flags, attack
 * flags are "just pressed" flags (true for a single tick).
 * </p>
 */
public class InputState {

    /**
     * Creates an input state with nothing pressed.
     */
    public InputState() {
    }

    /** Left direction held. */
    public boolean left;

    /** Right direction held. */
    public boolean right;

    /** Up direction held (jump). */
    public boolean up;

    /** Down direction held (crouch). */
    public boolean down;

    /** Light punch just pressed. */
    public boolean punch;

    /** Kick just pressed. */
    public boolean kick;

    /** Heavy punch just pressed. */
    public boolean heavy;

    /**
     * Name of a special move to do right away, or null. Used by the bot, which
     * does not type the motions; the player does them with the directions.
     */
    public String special;

    /** An input state where nothing is pressed. */
    public static final InputState NONE = new InputState();

    /**
     * Returns a copy of this state.
     *
     * @return a new state with the same flags
     */
    public InputState copy() {
        InputState c = new InputState();
        c.left = left;
        c.right = right;
        c.up = up;
        c.down = down;
        c.punch = punch;
        c.kick = kick;
        c.heavy = heavy;
        c.special = special;
        return c;
    }
}
