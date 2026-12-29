package screen;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import control.FighterController;
import entity.CharacterData;
import entity.Fighter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

import java.util.function.Predicate;

/**
 * Tests of {@link Match}: the rules of the rounds and of the match, played with
 * fake fighters and fake controllers (no OpenGL, no keyboard).
 */
class MatchTry {

    private static final float TICK_F = (float) TICK;

    private Fighter joueur, bot;
    private CharacterData dataJoueur, dataBot;
    private FighterController controleJoueur, controleBot;
    private Match match;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() {
        joueur = mock(Fighter.class);
        bot = mock(Fighter.class);
        dataJoueur = mock(CharacterData.class);
        dataBot = mock(CharacterData.class);
        controleJoueur = mock(FighterController.class);
        controleBot = mock(FighterController.class);
        setHp(joueur, 100);
        setHp(bot, 100);
        match = new Match(dataJoueur, dataBot, joueur, bot, controleJoueur, controleBot, (a, b) -> { });
    }

    // --- outils ---

    /** Gives a health to a fake fighter, whatever the number type of getHp() is (int or float). */
    private static void setHp(Fighter f, double hp) {
        when(f.getHp()).thenAnswer(invocation -> {
            Class<?> type = invocation.getMethod().getReturnType();
            if (type == int.class) return (int) hp;
            if (type == float.class) return (float) hp;
            if (type == double.class) return hp;
            if (type == long.class) return (long) hp;
            throw new IllegalStateException("Type de getHp() non géré : " + type);
        });
    }

    /** Plays exactly one game tick. */
    private void tick() {
        match.update(TICK_F);
    }

    /** Plays ticks until the condition is true (fails if it never is). */
    private void playUntil(Predicate<Match> condition) {
        for (int i = 0; i < 1_000_000; i++) {
            if (condition.test(match))
                return;
            tick();
        }
        fail("La condition n'a jamais été atteinte");
    }

    /** Helper of the tests: play until combat. */
    private void playUntilCombat() {
        playUntil(m -> m.phase == Match.Phase.COMBAT);
    }

    /** Helper of the tests: calls. */
    private static long calls(Object mock, String method) {
        return mockingDetails(mock).getInvocations().stream()
                .filter(i -> i.getMethod().getName().equals(method)).count();
    }

    // --- règles pures ---

    /** gagnantRound : celui qui a le plus de vie gagne, égalité à 0 */
    @Test
    @DisplayName("gagnantRound : celui qui a le plus de vie gagne, égalité à 0")
    void gagnantRound() {
        assertEquals(1, Match.gagnantRound(60f, 20f));
        assertEquals(-1, Match.gagnantRound(10f, 90f));
        assertEquals(0, Match.gagnantRound(50f, 50f));
        assertEquals(0, Match.gagnantRound(0f, 0f));
    }

    /** estTermine : fini quand un combattant atteint ROUNDS_POUR_GAGNER */
    @Test
    @DisplayName("estTermine : fini quand un combattant atteint ROUNDS_POUR_GAGNER")
    void estTermineOnWins() {
        int wins = (int) ROUNDS_POUR_GAGNER;
        assertTrue(Match.estTermine(wins, 0, 1));
        assertTrue(Match.estTermine(0, wins, 1));
    }

    /** estTermine : pas fini tant que personne n'a gagné et qu'il reste des rounds */
    @Test
    @DisplayName("estTermine : pas fini tant que personne n'a gagné et qu'il reste des rounds")
    void estTermineNotYet() {
        assertFalse(Match.estTermine((int) ROUNDS_POUR_GAGNER - 1, 0, 1));
        assertFalse(Match.estTermine(0, 0, 1));
    }

    /** estTermine : fini après le dernier round, même sans vainqueur */
    @Test
    @DisplayName("estTermine : fini après le dernier round, même sans vainqueur")
    void estTermineAtLastRound() {
        assertTrue(Match.estTermine(0, 0, (int) ROUNDS_MAX));
    }

    // --- départ du match ---

    /** Le match commence au round 1, en intro, avec tout le temps et aucune victoire */
    @Test
    @DisplayName("Le match commence au round 1, en intro, avec tout le temps et aucune victoire")
    void initialState() {
        assertEquals(Match.Phase.INTRO, match.phase);
        assertEquals(1, match.round);
        assertEquals((float) DUREE_ROUND, match.tempsRestant, 0.0001f);
        assertEquals(0, match.victoiresJoueur);
        assertEquals(0, match.victoiresBot);
        assertFalse(match.parKo);
    }

    /** Le premier round place les deux combattants à leur départ */
    @Test
    @DisplayName("Le premier round place les deux combattants à leur départ")
    void firstRoundResetsFighters() {
        assertEquals(1, calls(joueur, "reset"));
        assertEquals(1, calls(bot, "reset"));
    }

    // --- intro ---

    /** Pendant l'intro, le chrono ne bouge pas et les combattants ne reçoivent aucune commande */
    @Test
    @DisplayName("Pendant l'intro, le chrono ne bouge pas et les combattants ne reçoivent aucune commande")
    void introDoesNotRunTimer() {
        for (int i = 0; i < 5; i++)
            tick();
        assertEquals(Match.Phase.INTRO, match.phase);
        assertEquals((float) DUREE_ROUND, match.tempsRestant, 0.0001f);
        verify(joueur, never()).checkHit(any());
        verify(bot, never()).checkHit(any());
    }

    /** Après DUREE_INTRO, le combat commence et tempsPhase repart à 0 */
    @Test
    @DisplayName("Après DUREE_INTRO, le combat commence et tempsPhase repart à 0")
    void introEndsIntoCombat() {
        playUntilCombat();
        assertEquals(Match.Phase.COMBAT, match.phase);
        assertTrue(match.tempsPhase < 2 * TICK_F);
    }

    /** L'intro dure au moins DUREE_INTRO */
    @Test
    @DisplayName("L'intro dure au moins DUREE_INTRO")
    void introLastsAtLeastItsDuration() {
        int ticks = 0;
        while (match.phase == Match.Phase.INTRO && ticks < 1_000_000) {
            tick();
            ticks++;
        }
        assertTrue(ticks * TICK_F >= (float) DUREE_INTRO - 2 * TICK_F);
    }

    // --- combat ---

    /** En combat, le chrono descend d'un tick à la fois */
    @Test
    @DisplayName("En combat, le chrono descend d'un tick à la fois")
    void combatRunsTimer() {
        playUntilCombat();
        float before = match.tempsRestant;
        tick();
        assertEquals(before - TICK_F, match.tempsRestant, 0.0001f);
    }

    /** En combat, les coups sont testés dans les deux sens */
    @Test
    @DisplayName("En combat, les coups sont testés dans les deux sens")
    void combatChecksHitsBothWays() {
        playUntilCombat();
        tick();
        verify(joueur, atLeastOnce()).checkHit(bot);
        verify(bot, atLeastOnce()).checkHit(joueur);
    }

    /** En combat, la séparation des combattants est appelée à chaque tick */
    @Test
    @DisplayName("En combat, la séparation des combattants est appelée à chaque tick")
    void combatSeparatesFighters() {
        int[] separated = { 0 };
        Match m = new Match(dataJoueur, dataBot, joueur, bot, controleJoueur, controleBot,
                (a, b) -> separated[0]++);
        for (int i = 0; i < 3; i++)
            m.update(TICK_F);
        assertEquals(3, separated[0]);
    }

    /** Un update plus long qu'un tick joue plusieurs ticks */
    @Test
    @DisplayName("Un update plus long qu'un tick joue plusieurs ticks")
    void updatePlaysSeveralTicks() {
        playUntilCombat();
        float before = match.tempsRestant;
        match.update(TICK_F * 3.5f);
        assertEquals(before - 3 * TICK_F, match.tempsRestant, 0.0001f);
    }

    /** update lit les commandes des deux contrôleurs à chaque appel */
    @Test
    @DisplayName("update lit les commandes des deux contrôleurs à chaque appel")
    void updatePollsControllers() {
        match.update(TICK_F);
        match.update(TICK_F);
        verify(controleJoueur, times(2)).poll();
        verify(controleBot, times(2)).poll();
    }

    // --- fin de round ---

    /** K.O. du bot : le joueur gagne le round par K.O. */
    @Test
    @DisplayName("K.O. du bot : le joueur gagne le round par K.O.")
    void koOfBot() {
        playUntilCombat();
        when(bot.isKO()).thenReturn(true);
        setHp(bot, 0);
        tick();

        assertEquals(Match.Phase.FIN_ROUND, match.phase);
        assertTrue(match.parKo);
        assertEquals(1, match.victoiresJoueur);
        assertEquals(0, match.victoiresBot);
        verify(joueur).win();
        verify(bot, never()).win();
    }

    /** K.O. du joueur : le bot gagne le round par K.O. */
    @Test
    @DisplayName("K.O. du joueur : le bot gagne le round par K.O.")
    void koOfPlayer() {
        playUntilCombat();
        when(joueur.isKO()).thenReturn(true);
        setHp(joueur, 0);
        tick();

        assertEquals(Match.Phase.FIN_ROUND, match.phase);
        assertTrue(match.parKo);
        assertEquals(0, match.victoiresJoueur);
        assertEquals(1, match.victoiresBot);
        verify(bot).win();
        verify(joueur, never()).win();
    }

    /** Temps écoulé : celui qui a le plus de vie gagne, sans K.O. */
    @Test
    @DisplayName("Temps écoulé : celui qui a le plus de vie gagne, sans K.O.")
    void timeOutWinnerHasMostHealth() {
        setHp(joueur, 80);
        setHp(bot, 30);
        playUntil(m -> m.phase == Match.Phase.FIN_ROUND);

        assertFalse(match.parKo);
        assertEquals(0f, match.tempsRestant, 0.0001f);
        assertEquals(1, match.victoiresJoueur);
        verify(joueur).win();
    }

    /** Temps écoulé avec le bot en avance : victoire du bot */
    @Test
    @DisplayName("Temps écoulé avec le bot en avance : victoire du bot")
    void timeOutBotAhead() {
        setHp(joueur, 10);
        setHp(bot, 70);
        playUntil(m -> m.phase == Match.Phase.FIN_ROUND);

        assertEquals(1, match.victoiresBot);
        assertEquals(0, match.victoiresJoueur);
    }

    /** Temps écoulé à égalité de vie : personne ne marque */
    @Test
    @DisplayName("Temps écoulé à égalité de vie : personne ne marque")
    void timeOutDraw() {
        playUntil(m -> m.phase == Match.Phase.FIN_ROUND);

        assertEquals(0, match.victoiresJoueur);
        assertEquals(0, match.victoiresBot);
        verify(joueur, never()).win();
        verify(bot, never()).win();
    }

    /** Le chrono ne devient jamais négatif */
    @Test
    @DisplayName("Le chrono ne devient jamais négatif")
    void timerNeverNegative() {
        playUntil(m -> m.phase == Match.Phase.FIN_ROUND);
        assertTrue(match.tempsRestant >= 0f);
    }

    // --- enchaînement des rounds ---

    /** Après DUREE_FIN_ROUND, le round suivant commence en intro */
    @Test
    @DisplayName("Après DUREE_FIN_ROUND, le round suivant commence en intro")
    void nextRoundStarts() {
        playUntil(m -> m.phase == Match.Phase.FIN_ROUND);
        playUntil(m -> m.phase == Match.Phase.INTRO);

        assertEquals(2, match.round);
        assertEquals((float) DUREE_ROUND, match.tempsRestant, 0.0001f);
        assertEquals(2, calls(joueur, "reset"));
        assertEquals(2, calls(bot, "reset"));
    }

    /** Quand le joueur gagne tous les rounds, le match finit avec ROUNDS_POUR_GAGNER victoires */
    @Test
    @DisplayName("Quand le joueur gagne tous les rounds, le match finit avec ROUNDS_POUR_GAGNER victoires")
    void playerWinsTheMatch() {
        when(bot.isKO()).thenReturn(true);
        setHp(bot, 0);

        playUntil(m -> m.phase == Match.Phase.FIN_MATCH);

        assertEquals((int) ROUNDS_POUR_GAGNER, match.victoiresJoueur);
        assertEquals(0, match.victoiresBot);
        assertTrue(match.round <= (int) ROUNDS_MAX);
    }

    /** Quand le bot gagne tous les rounds, le match finit avec ROUNDS_POUR_GAGNER victoires du bot */
    @Test
    @DisplayName("Quand le bot gagne tous les rounds, le match finit avec ROUNDS_POUR_GAGNER victoires du bot")
    void botWinsTheMatch() {
        when(joueur.isKO()).thenReturn(true);
        setHp(joueur, 0);

        playUntil(m -> m.phase == Match.Phase.FIN_MATCH);

        assertEquals((int) ROUNDS_POUR_GAGNER, match.victoiresBot);
        assertEquals(0, match.victoiresJoueur);
    }

    /** Avec des égalités à chaque round, le match s'arrête au dernier round */
    @Test
    @DisplayName("Avec des égalités à chaque round, le match s'arrête au dernier round")
    void drawMatchStopsAtLastRound() {
        playUntil(m -> m.phase == Match.Phase.FIN_MATCH);

        assertEquals((int) ROUNDS_MAX, match.round);
        assertEquals(0, match.victoiresJoueur);
        assertEquals(0, match.victoiresBot);
    }

    /** Une fois le match fini, la phase ne change plus */
    @Test
    @DisplayName("Une fois le match fini, la phase ne change plus")
    void finMatchIsFinal() {
        playUntil(m -> m.phase == Match.Phase.FIN_MATCH);
        int round = match.round;
        for (int i = 0; i < 500; i++)
            tick();
        assertEquals(Match.Phase.FIN_MATCH, match.phase);
        assertEquals(round, match.round);
    }

    // --- dessin et libération ---

    /** draw dessine le bot, puis le joueur par-dessus */
    @Test
    @DisplayName("draw dessine le bot, puis le joueur par-dessus")
    void drawOrder() {
        SpriteBatch batch = mock(SpriteBatch.class);
        match.draw(batch);
        InOrder order = inOrder(bot, joueur);
        order.verify(bot).draw(batch);
        order.verify(joueur).draw(batch);
    }

    /** dispose libère les deux personnages */
    @Test
    @DisplayName("dispose libère les deux personnages")
    void disposeReleasesCharacters() {
        match.dispose();
        verify(dataJoueur).dispose();
        verify(dataBot).dispose();
    }
}
