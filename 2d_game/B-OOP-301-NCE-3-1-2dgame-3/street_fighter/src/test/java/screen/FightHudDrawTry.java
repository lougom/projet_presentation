package screen;

import static game.Constantes.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.badlogic.gdx.graphics.Color;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.BitmapFont;
import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import entity.CharacterData;
import entity.Fighter;
import control.FighterController;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;

/**
 * Tests of {@link FightHud#draw(SpriteBatch, Match, boolean)}: what is drawn in
 * each phase of the match, checked on a fake batch and a fake font.
 */
class FightHudDrawTry {

    private BitmapFont font;
    private Texture ko, win, lose, pause, blanc;
    private SpriteBatch batch;
    private Fighter joueur, bot;
    private Match match;
    private FightHud hud;

    /** Prepares a HUD, a batch and a match with two fake fighters. */
    @BeforeEach
    void setUp() throws Exception {
        FightHud.ResourceLoader loader = mock(FightHud.ResourceLoader.class);
        // A fake font with real (empty) font data, so the text layout works without any file.
        font = mock(BitmapFont.class);
        BitmapFont.BitmapFontData fontData = new BitmapFont.BitmapFontData();
        Field data = BitmapFont.class.getDeclaredField("data");
        data.setAccessible(true);
        data.set(font, fontData);
        when(font.getData()).thenReturn(fontData);
        when(font.getColor()).thenReturn(new Color(Color.WHITE));
        ko = mock(Texture.class);
        win = mock(Texture.class);
        lose = mock(Texture.class);
        pause = mock(Texture.class);
        blanc = mock(Texture.class);
        for (Texture t : new Texture[] { ko, win, lose, pause }) {
            when(t.getWidth()).thenReturn(400);
            when(t.getHeight()).thenReturn(200);
        }
        when(loader.loadFont()).thenReturn(font);
        when(loader.loadTexture(DOSSIER_UI + "endgame/Ko.png")).thenReturn(ko);
        when(loader.loadTexture(DOSSIER_UI + "endgame/Win.png")).thenReturn(win);
        when(loader.loadTexture(DOSSIER_UI + "endgame/Lose.png")).thenReturn(lose);
        when(loader.loadTexture(DOSSIER_UI + "Pause/Pause.png")).thenReturn(pause);
        when(loader.loadWhitePixel()).thenReturn(blanc);
        hud = new FightHud(loader);

        batch = mock(SpriteBatch.class);
        joueur = mock(Fighter.class);
        bot = mock(Fighter.class);
        when(joueur.getHp()).thenReturn(100);
        when(joueur.getMaxHp()).thenReturn(100);
        when(bot.getHp()).thenReturn(20);
        when(bot.getMaxHp()).thenReturn(100);
        CharacterData dataJoueur = mock(CharacterData.class);
        CharacterData dataBot = mock(CharacterData.class);
        setName(dataJoueur, "Ryu");
        setName(dataBot, "Sagat");
        match = new Match(dataJoueur, dataBot, joueur, bot,
                mock(FighterController.class), mock(FighterController.class), (a, b) -> { });
    }

    /** Gives a name to a fake character (the field is final). */
    private static void setName(CharacterData data, String name) throws Exception {
        Field f = CharacterData.class.getDeclaredField("name");
        f.setAccessible(true);
        f.set(data, name);
    }

    /** The HUD draws both health bars, the names, the timer and the round */
    @Test
    @DisplayName("Le HUD dessine les deux barres, les noms, le chrono et le round")
    void drawsHud() {
        match.phase = Match.Phase.COMBAT;
        hud.draw(batch, match, false);

        // per bar: border, background, filling
        verify(batch, times(6)).draw(eq(blanc), anyFloat(), anyFloat(), anyFloat(), anyFloat());
        verify(font).draw(eq(batch), contains("RYU"), anyFloat(), anyFloat());
        verify(font).draw(eq(batch), contains("BOT SAGAT"), anyFloat(), anyFloat());
        verify(font).draw(eq(batch), eq("ROUND 1"), anyFloat(), anyFloat());
        verify(batch, never()).draw(eq(pause), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** The intro shows the number of the round */
    @Test
    @DisplayName("L'intro affiche le numéro du round")
    void drawsIntro() {
        match.phase = Match.Phase.INTRO;
        match.tempsPhase = 0;
        hud.draw(batch, match, false);
        verify(font, times(2)).draw(eq(batch), eq("ROUND 1"), anyFloat(), anyFloat());
    }

    /** The end of a round by KO shows the K.O. image */
    @Test
    @DisplayName("La fin d'un round par KO affiche l'image K.O.")
    void drawsKo() {
        match.phase = Match.Phase.FIN_ROUND;
        match.parKo = true;
        hud.draw(batch, match, false);
        verify(batch).draw(eq(ko), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** The end of a round by time shows TIME */
    @Test
    @DisplayName("La fin d'un round au temps affiche TIME")
    void drawsTime() {
        match.phase = Match.Phase.FIN_ROUND;
        match.parKo = false;
        hud.draw(batch, match, false);
        verify(font).draw(eq(batch), eq("TIME"), anyFloat(), anyFloat());
        verify(batch, never()).draw(eq(ko), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** Against the bot, a won match shows Win and a lost one Lose */
    @Test
    @DisplayName("Contre le bot, un match gagné affiche Win, perdu affiche Lose")
    void drawsWinOrLose() {
        match.phase = Match.Phase.FIN_MATCH;
        match.victoiresJoueur = 2;
        hud.draw(batch, match, false);
        verify(batch).draw(eq(win), anyFloat(), anyFloat(), anyFloat(), anyFloat());

        match.victoiresJoueur = 0;
        match.victoiresBot = 2;
        hud.draw(batch, match, false);
        verify(batch).draw(eq(lose), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }

    /** In versus, the end of the match names the winner */
    @Test
    @DisplayName("En versus, la fin du match nomme le gagnant")
    void drawsVersusWinner() {
        match.versus = true;
        match.phase = Match.Phase.FIN_MATCH;
        match.victoiresBot = 2;
        hud.draw(batch, match, false);
        verify(batch).draw(eq(win), anyFloat(), anyFloat(), anyFloat(), anyFloat());
        verify(font).draw(eq(batch), eq("PLAYER 2"), anyFloat(), anyFloat());
    }

    /** Same number of rounds won gives DRAW */
    @Test
    @DisplayName("Autant de rounds gagnés donne DRAW")
    void drawsDraw() {
        match.phase = Match.Phase.FIN_MATCH;
        match.victoiresJoueur = 1;
        match.victoiresBot = 1;
        hud.draw(batch, match, false);
        verify(font).draw(eq(batch), eq("DRAW"), anyFloat(), anyFloat());
    }

    /** The pause shows the pause image over the game */
    @Test
    @DisplayName("La pause affiche l'image de pause par-dessus le jeu")
    void drawsPause() {
        match.phase = Match.Phase.COMBAT;
        hud.draw(batch, match, true);
        verify(batch).draw(eq(pause), anyFloat(), anyFloat(), anyFloat(), anyFloat());
    }
}
