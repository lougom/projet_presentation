package control;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Input;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Tests of {@link ActionManager}: the key bindings of each player, read on a
 * fake keyboard and mouse.
 */
class ActionManagerTry {

    private Input input;

    /** Installs a fake keyboard with no key pressed. */
    @BeforeEach
    void setUp() {
        input = mock(Input.class);
        Gdx.input = input;
    }

    /** Removes the fake keyboard. */
    @AfterEach
    void tearDown() {
        Gdx.input = null;
    }

    /** Holds a key down. */
    private void hold(int key) {
        when(input.isKeyPressed(key)).thenReturn(true);
    }

    /** Presses a key during this frame. */
    private void press(int key) {
        when(input.isKeyJustPressed(key)).thenReturn(true);
    }

    /** Without any key, nothing is pressed */
    @Test
    @DisplayName("Sans touche, rien n'est appuyé")
    void nothingPressed() {
        InputState s = ActionManager.player1().poll();
        assertFalse(s.left || s.right || s.up || s.down || s.punch || s.kick || s.heavy);
        assertNull(s.special);
    }

    /** Player 1 moves with W/A/S/D (Z/Q/S/D in AZERTY) */
    @Test
    @DisplayName("Le joueur 1 se déplace avec W/A/S/D (Z/Q/S/D en AZERTY)")
    void player1Letters() {
        hold(Input.Keys.A);
        hold(Input.Keys.W);
        InputState s = ActionManager.player1().poll();
        assertTrue(s.left);
        assertTrue(s.up);
        assertFalse(s.right);
        assertFalse(s.down);
    }

    /** Player 1 can also use the arrows against the bot */
    @Test
    @DisplayName("Le joueur 1 peut aussi utiliser les flèches contre le bot")
    void player1Arrows() {
        hold(Input.Keys.RIGHT);
        hold(Input.Keys.DOWN);
        InputState s = ActionManager.player1().poll();
        assertTrue(s.right);
        assertTrue(s.down);
    }

    /** J, K and L give punch, kick and heavy */
    @Test
    @DisplayName("J, K et L donnent poing, pied et coup fort")
    void player1Buttons() {
        press(Input.Keys.J);
        press(Input.Keys.K);
        press(Input.Keys.L);
        InputState s = ActionManager.player1().poll();
        assertTrue(s.punch);
        assertTrue(s.kick);
        assertTrue(s.heavy);
    }

    /** A held button only hits on the frame it is pressed */
    @Test
    @DisplayName("Un bouton maintenu ne frappe qu'à l'appui")
    void heldButtonDoesNotRepeat() {
        hold(Input.Keys.J);
        assertFalse(ActionManager.player1().poll().punch);
    }

    /** The mouse buttons punch and kick for player 1 */
    @Test
    @DisplayName("Les clics de souris donnent poing et pied au joueur 1")
    void player1Mouse() {
        when(input.isButtonJustPressed(Input.Buttons.LEFT)).thenReturn(true);
        when(input.isButtonJustPressed(Input.Buttons.RIGHT)).thenReturn(true);
        InputState s = ActionManager.player1().poll();
        assertTrue(s.punch);
        assertTrue(s.kick);
    }

    /** In versus, the arrows do not move player 1 */
    @Test
    @DisplayName("En versus, les flèches ne déplacent pas le joueur 1")
    void player1VersusNoArrows() {
        hold(Input.Keys.LEFT);
        hold(Input.Keys.UP);
        InputState s = ActionManager.player1Versus().poll();
        assertFalse(s.left);
        assertFalse(s.up);

        hold(Input.Keys.D);
        assertTrue(ActionManager.player1Versus().poll().right);
    }

    /** Player 2 moves with the arrows and hits with the numpad 1, 2, 3 */
    @Test
    @DisplayName("Le joueur 2 joue avec les flèches et le pavé 1, 2, 3")
    void player2Keys() {
        hold(Input.Keys.LEFT);
        press(Input.Keys.NUMPAD_1);
        press(Input.Keys.NUMPAD_2);
        press(Input.Keys.NUMPAD_3);
        InputState s = ActionManager.player2().poll();
        assertTrue(s.left);
        assertTrue(s.punch);
        assertTrue(s.kick);
        assertTrue(s.heavy);
    }

    /** Player 2 does not use the letters of player 1 nor the mouse */
    @Test
    @DisplayName("Le joueur 2 n'utilise ni les lettres du joueur 1 ni la souris")
    void player2IgnoresPlayer1() {
        hold(Input.Keys.A);
        press(Input.Keys.J);
        when(input.isButtonJustPressed(Input.Buttons.LEFT)).thenReturn(true);
        InputState s = ActionManager.player2().poll();
        assertFalse(s.left);
        assertFalse(s.punch);
    }

    /** bind replaces the keys of an action */
    @Test
    @DisplayName("bind remplace les touches d'une action")
    void bindReplaces() {
        ActionManager am = ActionManager.player1();
        am.bind(Action.PUNCH, Input.Keys.SPACE);
        press(Input.Keys.J);
        assertFalse(am.isJustPressed(Action.PUNCH));
        press(Input.Keys.SPACE);
        assertTrue(am.isJustPressed(Action.PUNCH));
    }

    /** An action without key is never pressed */
    @Test
    @DisplayName("Une action sans touche n'est jamais appuyée")
    void unboundAction() {
        ActionManager am = new ActionManager();
        assertFalse(am.isHeld(Action.LEFT));
        assertFalse(am.isJustPressed(Action.PUNCH));
    }
}
