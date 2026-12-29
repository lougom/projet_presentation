package entity;

import control.ActionManager;
import control.InputState;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.mockito.Mockito;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/** Tests of {@link Player}: button presses are kept until a tick consumes them. */
class PlayerTry {

    private ActionManager mockActions;
    private Player player;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        // On crée un "faux" ActionManager. 
        // On ne veut pas tester le clavier, mais simuler ce que le clavier renvoie.
        mockActions = mock(ActionManager.class);
        player = new Player(mockActions);
    }

    /** Scenario: poll et next simple. */
    @Test
    void testPollEtNext_Simple() {
        // 1. On simule que le joueur appuie sur GAUCHE
        InputState input = new InputState();
        input.left = true;
        when(mockActions.poll()).thenReturn(input);

        player.poll(); // Le joueur récupère l'état
        InputState result = player.next(null, null); // Le jeu consomme l'état

        assertTrue(result.left, "Le joueur devrait aller à gauche");
    }

    /** Scenario: accumulation des touches. */
    @Test
    void testAccumulationDesTouches() {
        // C'est ici qu'on teste le |= (le point le plus important du code)
        
        // Premier poll : on appuie sur PUNCH
        InputState s1 = new InputState();
        s1.punch = true;
        
        // Deuxième poll : on relâche PUNCH, mais on appuie sur KICK
        InputState s2 = new InputState();
        s2.punch = false; 
        s2.kick = true;

        when(mockActions.poll())
            .thenReturn(s1) // Premier appel
            .thenReturn(s2); // Deuxième appel

        player.poll(); // Enregistre le punch
        player.poll(); // Enregistre le kick, mais doit GARDER le punch

        InputState result = player.next(null, null);

        assertTrue(result.punch, "Le punch ne doit pas être perdu entre deux polls");
        assertTrue(result.kick, "Le kick doit être enregistré");
    }

    /** Scenario: consommation des touches. */
    @Test
    void testConsommationDesTouches() {
        // On teste que next() remet bien les boutons à false
        InputState input = new InputState();
        input.punch = true;
        when(mockActions.poll()).thenReturn(input);

        player.poll();
        
        // Première consommation : on reçoit le punch
        InputState first = player.next(null, null);
        assertTrue(first.punch);

        // Deuxième consommation : le punch doit avoir disparu (remis à false)
        InputState second = player.next(null, null);
        assertFalse(second.punch, "Le punch doit être consommé et remis à false après next()");
    }

    /** Scenario: directions ne sont pas consommees. */
    @Test
    void testDirectionsNeSontPasConsommees() {
        // Les directions (left, right...) ne sont pas remises à false dans next()
        InputState input = new InputState();
        input.left = true;
        when(mockActions.poll()).thenReturn(input);

        player.poll();
        
        player.next(null, null); // On consomme une fois
        InputState second = player.next(null, null); // On consomme une deuxième fois

        assertTrue(second.left, "La direction gauche doit rester vraie tant que le bouton est pressé");
    }
}
