package screen;

import static game.Constantes.*;

import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;

import control.ActionManager;
import control.FighterController;
import control.InputState;
import entity.Bot;
import entity.CharacterData;
import entity.Fighter;
import entity.Player;
import entity.Projectile;

import java.util.ArrayList;
import java.util.List;
import java.util.function.BiConsumer;

/**
 * The rules of a match: the two fighters, the projectiles, the rounds and
 * the timer.
 * <p>
 * The match is played in up to {@code ROUNDS_MAX} rounds of
 * {@code DUREE_ROUND} seconds; the first fighter to win
 * {@code ROUNDS_POUR_GAGNER} rounds wins. A round ends on a K.O. or when
 * the time runs out (the fighter with the most health wins it). The fight
 * runs at a fixed {@code TICKS_PAR_SECONDE} ticks per second.
 * </p>
 * <p>
 * The fighters and their controllers can be given to the second constructor,
 * so that the rules can be tested with fake fighters.
 * </p>
 */
class Match {

    /** Phases of the match. */
    enum Phase {
        /** "ROUND n" then "FIGHT !": the fighters cannot move. */
        INTRO,
        /** The round is being played. */
        COMBAT,
        /** K.O. or time: short pause before the next round. */
        FIN_ROUND,
        /** The match is over: result shown until the player leaves. */
        FIN_MATCH
    }

    /** The characters of the two fighters. */
    final CharacterData dataJoueur, dataBot;
    /** The two fighters (the second is the bot, or Player 2 in versus). */
    final Fighter joueur, bot;
    /** What drives each fighter (keyboard, gamepad or bot). */
    private final FighterController controleJoueur, controleBot;
    /** Pushes the two fighters apart when they overlap. */
    private final BiConsumer<Fighter, Fighter> separateur;
    /** Projectiles currently flying (Hadouken, Tiger Shot, Kikoken). */
    private final List<Projectile> projectiles = new ArrayList<>();

    /** Current phase of the match. */
    Phase phase;
    /** Time spent in the current phase, in seconds. */
    float tempsPhase;
    /** Time left in the round, in seconds. */
    float tempsRestant;
    /** Number of the current round (from 1). */
    int round = 1;
    /** Rounds won by each fighter. */
    int victoiresJoueur, victoiresBot;
    /** True if the last round ended by a K.O. (false: by time). */
    boolean parKo;
    /** Time not played yet, in seconds (less than one tick). */
    private float accumulateur;
    /** True if the second fighter is driven by a human (versus mode). */
    boolean versus;

    /**
     * Creates the match and starts the first round.
     *
     * @param dataJoueur the player's character
     * @param dataBot    the bot's character
     */
    Match(CharacterData dataJoueur, CharacterData dataBot) {
        this(dataJoueur, dataBot, false);
    }

    /**
     * Creates the match and starts the first round.
     * <p>
     * In versus mode the second fighter is driven by a second human: Player 1
     * uses the first gamepad and Player 2 the second one. Without gamepads,
     * Player 1 plays with W/A/S/D + J/K/L and Player 2 with the arrows + numpad 1/2/3.
     * </p>
     *
     * @param dataJoueur the character of Player 1
     * @param dataBot    the character of the bot (or of Player 2 in versus)
     * @param versus     true for two human players, false to play against the bot
     */
    Match(CharacterData dataJoueur, CharacterData dataBot, boolean versus) {
        this(dataJoueur, dataBot,
                new Fighter(dataJoueur, SOL, BORD, LARGEUR_ECRAN - BORD),
                new Fighter(dataBot, SOL, BORD, LARGEUR_ECRAN - BORD),
                versus ? new Player(ActionManager.player1Versus(), 0) : new Player(ActionManager.player1(), 0),
                versus ? new Player(ActionManager.player2(), 1) : new Bot(),
                Fighter::separate);
        this.versus = versus;
    }

    /**
     * Creates the match with the given fighters and controllers, and starts the first round.
     *
     * @param dataJoueur    the player's character
     * @param dataBot       the bot's character
     * @param joueur        the player's fighter
     * @param bot           the bot's fighter
     * @param controleJoueur what drives the player's fighter
     * @param controleBot    what drives the bot's fighter
     * @param separateur    what pushes the two fighters apart (normally {@code Fighter::separate})
     */
    Match(CharacterData dataJoueur, CharacterData dataBot, Fighter joueur, Fighter bot,
            FighterController controleJoueur, FighterController controleBot,
            BiConsumer<Fighter, Fighter> separateur) {
        this.dataJoueur = dataJoueur;
        this.dataBot = dataBot;
        this.joueur = joueur;
        this.bot = bot;
        this.controleJoueur = controleJoueur;
        this.controleBot = controleBot;
        this.separateur = separateur;
        demarrerRound();
    }

    // --- LOGIQUE EXTRAITE POUR LES TESTS ---

    /**
     * Tells who wins a round from the health left.
     *
     * @param hpJoueur health of the player
     * @param hpBot    health of the bot
     * @return 1 if the player wins, -1 if the bot wins, 0 on a draw
     */
    static int gagnantRound(float hpJoueur, float hpBot) {
        if (hpJoueur > hpBot) return 1;
        if (hpBot > hpJoueur) return -1;
        return 0;
    }

    /**
     * Tells if the match is over.
     *
     * @param victoiresJoueur rounds won by the player
     * @param victoiresBot    rounds won by the bot
     * @param round           the number of the round just played
     * @return true if someone reached {@code ROUNDS_POUR_GAGNER} or the last round was played
     */
    static boolean estTermine(int victoiresJoueur, int victoiresBot, int round) {
        return victoiresJoueur >= ROUNDS_POUR_GAGNER || victoiresBot >= ROUNDS_POUR_GAGNER || round >= ROUNDS_MAX;
    }

    // --- DEROULEMENT ---

    /**
     * Reads the controls and plays as many ticks as the elapsed time needs.
     *
     * @param delta time in seconds since the last frame
     */
    void update(float delta) {
        controleJoueur.poll();
        controleBot.poll();

        accumulateur += delta;
        while (accumulateur >= TICK) {
            accumulateur -= TICK;
            tick();
        }
    }

    /** One game tick. */
    private void tick() {
        tempsPhase += TICK;

        if (phase == Phase.COMBAT) {
            joueur.update(controleJoueur.next(joueur, bot), bot);
            bot.update(controleBot.next(bot, joueur), joueur);
            joueur.checkHit(bot);
            bot.checkHit(joueur);
            majProjectiles();
            separateur.accept(joueur, bot);

            tempsRestant -= TICK;
            if (joueur.isKO() || bot.isKO() || tempsRestant <= 0) {
                tempsRestant = Math.max(0, tempsRestant);
                finirRound();
            }
            return;
        }

        controleJoueur.next(joueur, bot);
        if (versus)
            controleBot.next(bot, joueur); // forgets Player 2's presses too
        joueur.update(InputState.NONE, bot);
        bot.update(InputState.NONE, joueur);
        separateur.accept(joueur, bot);

        if (phase == Phase.INTRO && tempsPhase >= DUREE_INTRO) {
            phase = Phase.COMBAT;
            tempsPhase = 0;
        } else if (phase == Phase.FIN_ROUND && tempsPhase >= DUREE_FIN_ROUND) {
            if (matchTermine()) {
                phase = Phase.FIN_MATCH;
                tempsPhase = 0;
            } else {
                round++;
                demarrerRound();
            }
        }
    }

    /**
     * Collects the new projectiles, moves them and applies their hits. Two
     * projectiles that touch destroy each other.
     */
    private void majProjectiles() {
        for (Fighter f : new Fighter[] { joueur, bot }) {
            Projectile p = f.takeProjectile();
            if (p != null)
                projectiles.add(p);
        }
        for (Projectile p : projectiles) {
            p.update(BORD, LARGEUR_ECRAN - BORD);
            Fighter cible = p.owner == joueur ? bot : joueur;
            if (p.isAlive() && cible.isHittable() && p.hitbox().overlaps(cible.hurtbox())) {
                cible.hitBy(p);
                p.destroy();
            }
        }
        for (Projectile a : projectiles)
            for (Projectile b : projectiles)
                if (a.owner != b.owner && a.isAlive() && b.isAlive() && a.hitbox().overlaps(b.hitbox())) {
                    a.destroy();
                    b.destroy();
                }
        projectiles.removeIf(p -> !p.isAlive());
    }

    /** Puts both fighters at their starting positions and starts the intro. */
    private void demarrerRound() {
        joueur.reset(LARGEUR_ECRAN * DEPART_JOUEUR, true);
        bot.reset(LARGEUR_ECRAN * DEPART_BOT, false);
        projectiles.clear();
        tempsRestant = DUREE_ROUND;
        phase = Phase.INTRO;
        tempsPhase = 0;
        accumulateur = 0;
    }

    /** Gives the round to the winner and starts the end of round. */
    private void finirRound() {
        parKo = joueur.isKO() || bot.isKO();
        int gagnant = gagnantRound(joueur.getHp(), bot.getHp());
        if (gagnant > 0) {
            victoiresJoueur++;
            joueur.win();
        } else if (gagnant < 0) {
            victoiresBot++;
            bot.win();
        }
        phase = Phase.FIN_ROUND;
        tempsPhase = 0;
    }

    private boolean matchTermine() {
        return estTermine(victoiresJoueur, victoiresBot, round);
    }

    /**
     * Draws the fighters and the projectiles.
     *
     * @param batch an already started sprite batch
     */
    void draw(SpriteBatch batch) {
        bot.draw(batch);
        joueur.draw(batch);
        for (Projectile p : projectiles)
            p.draw(batch);
    }

    /**
     * Draws the collision boxes (debug).
     *
     * @param shapes an already started shape renderer, in line mode
     */
    void drawDebug(ShapeRenderer shapes) {
        joueur.drawDebug(shapes);
        bot.drawDebug(shapes);
        for (Projectile p : projectiles)
            p.drawDebug(shapes);
    }

    /** Releases the sprite sheets of both characters. */
    void dispose() {
        dataJoueur.dispose();
        dataBot.dispose();
    }
}
