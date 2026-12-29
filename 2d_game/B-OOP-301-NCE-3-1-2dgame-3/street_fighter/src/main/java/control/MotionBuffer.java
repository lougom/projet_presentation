package control;

import static game.Constantes.*;

import java.util.Arrays;

/**
 * Remembers the directions held during the last ticks, to recognise the
 * motions of the special moves (236 = down, down-forward, forward...).
 * <p>
 * Directions are stored in numpad notation, relative to the facing:
 * </p>
 * <pre>
 * 7 8 9      up-back    up    up-forward
 * 4 5 6  =   back     neutral   forward
 * 1 2 3      down-back  down  down-forward
 * </pre>
 * <p>
 * It is made to be easy on a keyboard: other directions between two steps
 * are allowed, and a diagonal in the middle of a motion may be skipped
 * (236 also accepts 2 then 6), because pressing two keys at exactly the same
 * time is hard. The last direction of a motion is always required.
 * </p>
 */
public class MotionBuffer {

    /** Number of ticks kept: the whole motion must fit in it (1/2 s). */
    public static final int FENETRE = FENETRE_MANIP;

    private final int[] historique = new int[FENETRE];
    /** Index of the most recent direction. */
    private int pos;

    /** Creates an empty buffer (only neutral directions). */
    public MotionBuffer() {
        clear();
    }

    /** Forgets every direction (start of a round). */
    public void clear() {
        Arrays.fill(historique, 5);
    }

    /**
     * Records the direction held during this tick.
     *
     * @param down true if down is held
     * @param up   true if up is held
     * @param fwd  true if the direction towards the opponent is held
     * @param back true if the direction away from the opponent is held
     */
    public void record(boolean down, boolean up, boolean fwd, boolean back) {
        int colonne = fwd ? 2 : back ? 0 : 1;
        int ligne = down ? 0 : up ? 2 : 1;
        pos = (pos + 1) % FENETRE;
        historique[pos] = ligne * 3 + colonne + 1;
    }

    /**
     * Tells if a motion was done during the last {@link #FENETRE} ticks.
     * <p>
     * The history is read backwards, from the most recent direction, looking
     * for the last step of the motion, then the one before, and so on.
     * </p>
     *
     * @param motion the motion, for example "236"
     * @return true if all its steps were held in order
     */
    public boolean matches(String motion) {
        int attendu = motion.length() - 1;
        for (int i = 0; i < FENETRE && attendu >= 0; i++) {
            int d = historique[(pos - i + FENETRE) % FENETRE];
            if (d == chiffre(motion, attendu))
                attendu--;
            else if (facultatif(motion, attendu) && d == chiffre(motion, attendu - 1))
                attendu -= 2; // the diagonal was skipped
        }
        return attendu < 0;
    }

    private static int chiffre(String motion, int i) {
        return motion.charAt(i) - '0';
    }

    /**
     * Tells true for a diagonal that is neither the first nor the last step.
     *
     * @return true for a diagonal that is neither the first nor the last step
     */
    private static boolean facultatif(String motion, int i) {
        int d = chiffre(motion, i);
        return i > 0 && i < motion.length() - 1 && (d == 1 || d == 3 || d == 7 || d == 9);
    }
}
