package entity;

import static game.Constantes.*;
import static org.junit.jupiter.api.Assertions.*;

import control.InputState;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Random;

/** Tests of {@link Bot}. The random generator is replaced by a fixed one so every decision is known. */
class BotTry {

    /** A random generator that always gives the same float, so the decisions are known. */
    private static class FixedRandom extends Random {
        private final float value;

      /** Helper of the tests: fixed random. */
        FixedRandom(float value) {
            this.value = value;
        }

        @Override
        public float nextFloat() {
            return value;
        }

        @Override
        public int nextInt(int bound) {
            return 0;
        }

        @Override
        public boolean nextBoolean() {
            return false;
        }
    }

    private Bot bot;
    private Fighter self;
    private Fighter opp;

    /** Prepares the objects shared by the tests, before each test. */
    @BeforeEach
    void setUp() throws Exception {
        bot = new Bot();
        CharacterData data = TestData.character();
        self = TestData.fighter(data, 100f, true);
        opp = TestData.fighter(data, 600f, false);
        fixer(0f);
    }

    /** Fixes the random value and forces a new decision at the next call. */
    private void fixer(float value) throws Exception {
        TestData.set(bot, "random", new FixedRandom(value));
        TestData.set(bot, "attente", 1);
    }

    /** Scenario: avance vers ladversaire adroite. */
    @Test
    void testAvanceVersLAdversaireADroite() {
        InputState in = bot.next(self, opp);
        assertTrue(in.right);
        assertFalse(in.left);
    }

    /** Scenario: avance vers ladversaire agauche. */
    @Test
    void testAvanceVersLAdversaireAGauche() {
        self.x = 600f;
        opp.x = 100f;
        InputState in = bot.next(self, opp);
        assertTrue(in.left);
        assertFalse(in.right);
    }

    /** Scenario: attaque de pres quand on peut agir. */
    @Test
    void testAttaqueDePresQuandOnPeutAgir() {
        opp.x = self.x + PORTEE_BOT - 50;
        InputState in = bot.next(self, opp);
        assertTrue(in.punch);
        assertFalse(in.kick);
        assertTrue(in.down, "Avec 0 comme tirage, l'attaque se fait accroupi");
    }

    /** Scenario: pas dattaque si le bot nest pas neutre. */
    @Test
    void testPasDAttaqueSiLeBotNEstPasNeutre() {
        opp.x = self.x + PORTEE_BOT - 50;
        self.state = Fighter.State.HITSTUN;
        InputState in = bot.next(self, opp);
        assertFalse(in.punch || in.kick || in.heavy);
    }

    /** Scenario: garde quand ladversaire attaque pres. */
    @Test
    void testGardeQuandLAdversaireAttaquePres() {
        opp.x = self.x + PORTEE_BOT - 50;
        opp.state = Fighter.State.ATTACK;
        InputState in = bot.next(self, opp);
        assertTrue(in.left, "Garder = reculer, l'adversaire est à droite");
        assertFalse(in.right);
    }

    /** Scenario: special quand on en a. */
    @Test
    void testSpecialQuandOnEnA() throws Exception {
        TestData.specials(self.data).add(TestData.special("fireball", "236", false));
        InputState in = bot.next(self, opp);
        assertEquals("fireball", in.special);
    }

    /** Scenario: garde sa decision tant que lattente nest pas finie. */
    @Test
    void testGardeSaDecisionTantQueLAttenteNEstPasFinie() throws Exception {
        bot.next(self, opp); // decision: advance
        fixer(0.9f);
        TestData.set(bot, "attente", 100);
        InputState in = bot.next(self, opp);
        assertTrue(in.right, "Le bot garde sa décision précédente");
    }

    /** Scenario: saute une seule fois. */
    @Test
    void testSauteUneSeuleFois() throws Exception {
        fixer(0.8f); // far: 0.75 <= r < 0.87 gives a forward jump
        InputState first = bot.next(self, opp);
        assertTrue(first.up);
        assertTrue(first.right);
        InputState second = bot.next(self, opp);
        assertFalse(second.up);
    }

    /** Scenario: ne saute pas si le bot nest pas neutre. */
    @Test
    void testNeSautePasSiLeBotNEstPasNeutre() throws Exception {
        fixer(0.8f);
        self.state = Fighter.State.HITSTUN;
        assertFalse(bot.next(self, opp).up);
    }

    /** Scenario: retourne toujours un etat. */
    @Test
    void testRetourneToujoursUnEtat() {
        for (int i = 0; i < 200; i++)
            assertNotNull(new Bot().next(self, opp));
    }
}
