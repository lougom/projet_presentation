package control;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Input;
import java.util.EnumMap;
import java.util.Map;

/**
 * The ActionManager class is responsible for mapping physical keyboard keys 
 * to logical game actions defined in the {@link Action} enum.
 * <p>
 * This abstraction allows the game logic to remain independent of the 
 * specific hardware layout, enabling features such as customizable 
 * key bindings and multi-key support for a single action.
 * </p>
 */
public class ActionManager {

    /**
     * Creates a manager with no key bound (see {@link #player1()} and {@link #player2()} for the default keys).
     */
    public ActionManager() {
    }

    /** 
     * Internal map storing the association between a logical Action 
     * and the array of physical keys that trigger it.
     */
    private final Map<Action, int[]> bindings = new EnumMap<>(Action.class);

    /** True if the mouse buttons also punch and kick (Player 1 only). */
    private boolean souris = true;

    /**
     * Factory method that creates an ActionManager configured with the 
     * default control scheme for Player 1.
     * 
     * @return a new ActionManager instance with default P1 key bindings.
     */
    public static ActionManager player1() {
        ActionManager am = new ActionManager();
        am.bind(Action.LEFT, Input.Keys.A, Input.Keys.LEFT);
        am.bind(Action.RIGHT, Input.Keys.D, Input.Keys.RIGHT);
        am.bind(Action.UP, Input.Keys.W, Input.Keys.UP);
        am.bind(Action.DOWN, Input.Keys.S, Input.Keys.DOWN);
        am.bind(Action.PUNCH, Input.Keys.J);
        am.bind(Action.KICK, Input.Keys.K);
        am.bind(Action.HEAVY, Input.Keys.L);
        return am;
    }

    /**
     * Player 1 keys of the versus mode: like {@link #player1()} but without
     * the arrows, which are used by Player 2.
     *
     * @return a new ActionManager instance with the versus P1 key bindings.
     */
    public static ActionManager player1Versus() {
        ActionManager am = player1();
        am.bind(Action.LEFT, Input.Keys.A);
        am.bind(Action.RIGHT, Input.Keys.D);
        am.bind(Action.UP, Input.Keys.W);
        am.bind(Action.DOWN, Input.Keys.S);
        return am;
    }

    /**
     * Player 2 keys of the versus mode: the arrows and the numpad 1, 2, 3.
     *
     * @return a new ActionManager instance with the P2 key bindings.
     */
    public static ActionManager player2() {
        ActionManager am = new ActionManager();
        am.bind(Action.LEFT, Input.Keys.LEFT);
        am.bind(Action.RIGHT, Input.Keys.RIGHT);
        am.bind(Action.UP, Input.Keys.UP);
        am.bind(Action.DOWN, Input.Keys.DOWN);
        am.bind(Action.PUNCH, Input.Keys.NUMPAD_1);
        am.bind(Action.KICK, Input.Keys.NUMPAD_2);
        am.bind(Action.HEAVY, Input.Keys.NUMPAD_3);
        am.souris = false;
        return am;
    }

    /**
     * Associates one or more physical keys with a specific logical action.
     * Any existing bindings for this action will be overwritten.
     * 
     * @param action the logical action to bind.
     * @param keys   the {@link Input.Keys} codes to be associated with the action.
     */
    public void bind(Action action, int... keys) {
        bindings.put(action, keys);
    }

    /**
     * Checks if any of the keys associated with the given action 
     * are currently being held down.
     * 
     * @param action the logical action to check.
     * @return true if at least one bound key is held, false otherwise.
     */
    public boolean isHeld(Action action) {
        for (int k : bindings.getOrDefault(action, new int[0]))
            if (Gdx.input.isKeyPressed(k))
                return true;
        return false;
    }

    /**
     * Checks if any of the keys associated with the given action 
     * were pressed exactly during the current frame.
     * 
     * @param action the logical action to check.
     * @return true if at least one bound key was just pressed, false otherwise.
     */
    public boolean isJustPressed(Action action) {
        for (int k : bindings.getOrDefault(action, new int[0]))
            if (Gdx.input.isKeyJustPressed(k))
                return true;
        return false;
    }

    /**
     * Polls the current state of the keyboard and mouse to build 
     * a snapshot of the player's inputs.
     * 
     * @return an {@link InputState} object containing the current input flags.
     */
    public InputState poll() {
        InputState s = new InputState();
        s.left = isHeld(Action.LEFT);
        s.right = isHeld(Action.RIGHT);
        s.up = isHeld(Action.UP);
        s.down = isHeld(Action.DOWN);
        s.punch = isJustPressed(Action.PUNCH) || souris && Gdx.input.isButtonJustPressed(Input.Buttons.LEFT);
        s.kick = isJustPressed(Action.KICK) || souris && Gdx.input.isButtonJustPressed(Input.Buttons.RIGHT);
        s.heavy = isJustPressed(Action.HEAVY);
        return s;
    }
}
