package launcher;

import static game.Constantes.*;

import game.MyGame;
import com.badlogic.gdx.backends.lwjgl3.Lwjgl3Application;
import com.badlogic.gdx.backends.lwjgl3.Lwjgl3ApplicationConfiguration;
/** Opens the game window and starts {@link MyGame}. */
public class Launcher {

    /**
     * Not instantiated: the class only holds {@link #main(String[])}.
     */
    private Launcher() {
    }
    /**
     * Program entry point.
     *
     * @param args command line arguments (unused)
     */
    public static void main(String[] args) {
        Lwjgl3ApplicationConfiguration config = new Lwjgl3ApplicationConfiguration();
        config.setTitle("EpiStreet");
        config.setWindowedMode(LARGEUR_ECRAN, HAUTEUR_ECRAN);
        config.useVsync(true);
        config.setForegroundFPS(TICKS_PAR_SECONDE);
        new Lwjgl3Application(new MyGame(), config);
    }
}