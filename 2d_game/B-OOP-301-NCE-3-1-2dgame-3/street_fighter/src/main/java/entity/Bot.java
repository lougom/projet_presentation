package entity;

import static game.Constantes.*;

import control.FighterController;
import control.InputState;

import java.util.Random;

/**
 * A simple AI for the arcade mode.
 * <p>
 * Every few ticks the bot takes a decision (to simulate a reaction time)
 * and keeps it until the next one:
 * </p>
 * <ul>
 *   <li>if the opponent attacks nearby, it often blocks (crouching if the
 *       opponent is crouching);</li>
 *   <li>if it is far, it walks forward or jumps forward;</li>
 *   <li>if it is close, it mostly attacks, sometimes steps back;</li>
 *   <li>sometimes it does one of its character's special moves.</li>
 * </ul>
 */
public class Bot implements FighterController {

    /**
     * Creates a bot. It takes its first decision after {@code ATTENTE_BOT} ticks.
     */
    public Bot() {
    }

    private final Random random = new Random();

    /** Ticks left before the next decision. */
    private int attente = ATTENTE_BOT;

    /** Current decision. */
    private boolean avancer, reculer, accroupi;
    private boolean sauter;
    private String attaque;
    private String special;

    /**
     * Gives the commands of the bot for this tick, deciding again when its
     * reaction time is over (or when the opponent starts attacking).
     *
     * @param self the fighter driven by the bot
     * @param opp  the opponent
     * @return the commands to apply this tick
     */
    @Override
    public InputState next(Fighter self, Fighter opp) {
        if (--attente <= 0 || (opp.isAttacking() && !reculer && random.nextFloat() < CHANCE_REACTION_BOT))
            decider(self, opp);

        InputState in = new InputState();
        boolean droite = opp.x >= self.x;
        if (avancer) {
            in.right = droite;
            in.left = !droite;
        } else if (reculer) {
            in.right = !droite;
            in.left = droite;
        }
        in.down = accroupi;

        if (sauter && self.isNeutral()) {
            in.up = true;
            sauter = false;
        }
        if (special != null && self.isNeutral()) {
            in.special = special;
            special = null;
        }
        if (attaque != null && (self.isNeutral() || self.getState() == Fighter.State.JUMP)) {
            in.punch = attaque.equals("punch");
            in.kick = attaque.equals("kick");
            in.heavy = attaque.equals("heavy");
            attaque = null;
        }
        return in;
    }

    /** Chooses what to do for the next few ticks. */
    private void decider(Fighter self, Fighter opp) {
        avancer = reculer = accroupi = sauter = false;
        attaque = null;
        special = null;

        float distance = Math.abs(opp.x - self.x);
        float r = random.nextFloat();

        java.util.List<CharacterData.Special> specials = self.data.specials;
        if (!specials.isEmpty() && random.nextFloat() < CHANCE_SPECIAL_BOT) {
            special = specials.get(random.nextInt(specials.size())).action;
            attente = ATTENTE_BOT;
            return;
        }

        if (opp.isAttacking() && distance < PORTEE_BOT + MARGE_GARDE_BOT && random.nextFloat() < CHANCE_GARDE_BOT) {
            reculer = true;
            accroupi = opp.isCrouching();
            attente = 20;
        } else if (distance > PORTEE_BOT) {
            if (r < 0.75f) {
                avancer = true;
                attente = 15 + random.nextInt(20);
            } else if (r < 0.87f) {
                avancer = true;
                sauter = true;
                attente = 20;
                if (random.nextBoolean())
                    attaque = "punch";
            } else {
                attente = 10 + random.nextInt(15);
            }
        } else {
            if (r < 0.65f) {
                float t = random.nextFloat();
                attaque = t < 0.4f ? "punch" : t < 0.75f ? "kick" : "heavy";
                accroupi = random.nextFloat() < 0.3f;
                attente = 18 + random.nextInt(15);
            } else if (r < 0.8f) {
                reculer = true;
                attente = 15;
            } else {
                reculer = true;
                accroupi = random.nextBoolean();
                attente = 15;
            }
        }
    }
}
