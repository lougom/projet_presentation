package launcher;

import game.MyGame;
import com.badlogic.gdx.ApplicationListener;

public class MyGameEntry {
    public ApplicationListener create() {
        return new MyGame();
    }
}
