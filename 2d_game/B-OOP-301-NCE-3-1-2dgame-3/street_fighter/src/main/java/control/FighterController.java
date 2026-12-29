package control;

import entity.Fighter;

/**
 * Something that drives a fighter: a human player or a bot.
 */
public interface FighterController {

    /**
     * Called once per rendered frame, before the game ticks. Used by the
     * keyboard player to collect key presses.
     */
    default void poll() {
    }

    /**
     * Returns the commands to apply to the fighter for the next tick.
     *
     * @param self     the fighter driven by this controller
     * @param opponent the other fighter
     * @return the input state of this tick
     */
    InputState next(Fighter self, Fighter opponent);
}
