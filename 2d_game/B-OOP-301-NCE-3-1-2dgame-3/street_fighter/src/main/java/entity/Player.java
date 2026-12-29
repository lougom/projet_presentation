package entity;

import static game.Constantes.*;

import com.badlogic.gdx.controllers.Controller;
import com.badlogic.gdx.controllers.ControllerMapping;
import com.badlogic.gdx.controllers.Controllers;

import control.ActionManager;
import control.FighterController;
import control.InputState;

/**
 * A fighter driven by the keyboard and, optionally, by a gamepad.
 * <p>
 * The game runs at a fixed 60 ticks per second, which may not match the
 * rendered frames: a key press seen during a frame is kept until the next
 * tick consumes it, so no attack is lost.
 * </p>
 * <p>
 * Gamepad layout (Xbox names, the same places on a PlayStation pad):
 * D-pad or left stick to move, X = punch, A = kick, B / Y / RB = heavy.
 * The gamepad is looked up by its number at every frame, so it can be
 * plugged in during the fight.
 * </p>
 */
public class Player implements FighterController {

    private final ActionManager actions;
    /** Number of the gamepad used (0 = first plugged), or -1 for keyboard only. */
    private final int manette;
    private final InputState pending = new InputState();

    /** Gamepad buttons held during the last frame, to detect new presses. */
    private boolean avantPunch, avantKick, avantHeavy;

    /**
     * Creates a keyboard player.
     *
     * @param actions the key bindings to use
     */
    public Player(ActionManager actions) {
        this(actions, -1);
    }

    /**
     * Creates a player using the keyboard and a gamepad.
     *
     * @param actions the key bindings to use
     * @param manette the number of the gamepad (0 = first plugged), -1 for none
     */
    public Player(ActionManager actions, int manette) {
        this.actions = actions;
        this.manette = manette;
    }

    /** Reads the keyboard and the gamepad and keeps the button presses until the next tick takes them. */
    @Override
    public void poll() {
        InputState s = actions.poll();
        pending.left = s.left;
        pending.right = s.right;
        pending.up = s.up;
        pending.down = s.down;
        pending.punch |= s.punch;
        pending.kick |= s.kick;
        pending.heavy |= s.heavy;
        lireManette();
    }

    /** Adds the gamepad commands, if this player has a plugged gamepad. */
    private void lireManette() {
        Controller c = trouverManette(manette);
        if (c == null)
            return;
        ControllerMapping m = c.getMapping();
        float x = c.getAxis(m.axisLeftX);
        float y = c.getAxis(m.axisLeftY); // positive towards the bottom

        pending.left |= c.getButton(m.buttonDpadLeft) || x < -ZONE_MORTE_MANETTE;
        pending.right |= c.getButton(m.buttonDpadRight) || x > ZONE_MORTE_MANETTE;
        pending.up |= c.getButton(m.buttonDpadUp) || y < -ZONE_MORTE_MANETTE;
        pending.down |= c.getButton(m.buttonDpadDown) || y > ZONE_MORTE_MANETTE;

        boolean punch = c.getButton(m.buttonX);
        boolean kick = c.getButton(m.buttonA);
        boolean heavy = c.getButton(m.buttonB) || c.getButton(m.buttonY) || c.getButton(m.buttonR1);
        pending.punch |= punch && !avantPunch;
        pending.kick |= kick && !avantKick;
        pending.heavy |= heavy && !avantHeavy;
        avantPunch = punch;
        avantKick = kick;
        avantHeavy = heavy;
    }

    /**
     * Returns a plugged gamepad.
     *
     * @param numero the number of the gamepad (0 = first plugged)
     * @return the gamepad, or null if there is none with this number
     */
    public static Controller trouverManette(int numero) {
        if (numero < 0)
            return null;
        try {
            com.badlogic.gdx.utils.Array<Controller> liste = Controllers.getControllers();
            return numero < liste.size ? liste.get(numero) : null;
        } catch (Throwable e) {
            return null; // no gamepad library (unit tests without libGDX)
        }
    }

    /**
     * Gives the commands read since the last tick, then forgets the button presses.
     *
     * @param self     the fighter driven by this player (unused)
     * @param opponent the opponent (unused)
     * @return the commands to apply this tick
     */
    @Override
    public InputState next(Fighter self, Fighter opponent) {
        InputState out = pending.copy();
        pending.punch = pending.kick = pending.heavy = false;
        return out;
    }
}
