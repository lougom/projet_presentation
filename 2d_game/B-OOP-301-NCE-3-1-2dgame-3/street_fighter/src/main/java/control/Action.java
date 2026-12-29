package control;

/**
 * Defines all possible logical actions a fighter can perform.
 * This separates the physical key press from the game logic.
 */
public enum Action {
    /** Move left. */
    LEFT,
    /** Move right. */
    RIGHT,
    /** Jump. */
    UP,
    /** Crouch. */
    DOWN,
    /** Light punch. */
    PUNCH,
    /** Kick. */
    KICK,
    /** Heavy attack. */
    HEAVY
}
