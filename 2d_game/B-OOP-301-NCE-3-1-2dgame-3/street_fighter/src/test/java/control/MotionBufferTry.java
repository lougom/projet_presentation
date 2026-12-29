package control;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Plays keyboard motions tick by tick (60 ticks per second) and checks that
 * the special moves are recognised, and only them.
 */
class MotionBufferTry {

    /**
     * Holds a direction for a number of ticks.
     *
     * @param dir numpad direction (2 = down, 3 = down-forward, 6 = forward...)
     */
    private static void tenir(MotionBuffer b, int dir, int ticks) {
        boolean down = dir <= 3, up = dir >= 7;
        boolean fwd = dir % 3 == 0, back = dir % 3 == 1;
        for (int i = 0; i < ticks; i++)
            b.record(down, up, fwd, back);
    }

    /** Scenario: quart de cercle avec diagonale. */
    @Test
    void quartDeCercleAvecDiagonale() {
        MotionBuffer b = new MotionBuffer();
        tenir(b, 2, 5);
        tenir(b, 3, 4);
        tenir(b, 6, 3);
        assertTrue(b.matches("236"));
    }

    /** Scenario: quart de cercle sans diagonale. */
    @Test
    void quartDeCercleSansDiagonale() {
        // S released and D pressed at the same time: no down-forward.
        MotionBuffer b = new MotionBuffer();
        tenir(b, 2, 6);
        tenir(b, 6, 4);
        assertTrue(b.matches("236"));
    }

    /** Scenario: quart de cercle lent. */
    @Test
    void quartDeCercleLent() {
        // About 0.4 s for the whole motion, then the button after letting go.
        MotionBuffer b = new MotionBuffer();
        tenir(b, 2, 9);
        tenir(b, 3, 3);
        tenir(b, 6, 8);
        tenir(b, 5, 3);
        assertTrue(b.matches("236"));
    }

    /** Scenario: trop lent. */
    @Test
    void tropLent() {
        MotionBuffer b = new MotionBuffer();
        tenir(b, 2, 10);
        tenir(b, 6, 10);
        tenir(b, 5, 25);
        assertFalse(b.matches("236"));
    }

    /** Scenario: quart de cercle arriere. */
    @Test
    void quartDeCercleArriere() {
        MotionBuffer b = new MotionBuffer();
        tenir(b, 2, 5);
        tenir(b, 4, 5);
        assertTrue(b.matches("214"));
    }

    /** Scenario: dragon punch au clavier. */
    @Test
    void dragonPunchAuClavier() {
        // D, then S while still holding D, then S alone, then S + D.
        MotionBuffer b = new MotionBuffer();
        tenir(b, 6, 4);
        tenir(b, 3, 2);
        tenir(b, 2, 4);
        tenir(b, 3, 3);
        assertTrue(b.matches("623"));
    }

    /** Scenario: la derniere direction est obligatoire. */
    @Test
    void laDerniereDirectionEstObligatoire() {
        MotionBuffer b = new MotionBuffer();
        tenir(b, 6, 4);
        tenir(b, 2, 4);
        assertFalse(b.matches("623"));
    }

    /** Scenario: les manips ne se confondent pas. */
    @Test
    void lesManipsNeSeConfondentPas() {
        MotionBuffer hadouken = new MotionBuffer();
        tenir(hadouken, 2, 5);
        tenir(hadouken, 3, 3);
        tenir(hadouken, 6, 3);
        assertFalse(hadouken.matches("623"));
        assertFalse(hadouken.matches("214"));

        MotionBuffer shoryuken = new MotionBuffer();
        tenir(shoryuken, 6, 4);
        tenir(shoryuken, 2, 4);
        tenir(shoryuken, 3, 3);
        assertFalse(shoryuken.matches("236"));
    }

    /** Scenario: marcher ne declenche pas de special. */
    @Test
    void marcherNeDeclenchePasDeSpecial() {
        MotionBuffer b = new MotionBuffer();
        tenir(b, 6, 40);
        assertFalse(b.matches("236"));
        assertFalse(b.matches("623"));
        b.clear();
        tenir(b, 2, 40);
        assertFalse(b.matches("236"));
    }
}
