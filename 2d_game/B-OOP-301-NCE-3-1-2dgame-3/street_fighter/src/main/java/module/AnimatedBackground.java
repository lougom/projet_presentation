package module;

import java.util.Arrays;
import java.util.Comparator;
import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.utils.Array;
import com.badlogic.gdx.files.FileHandle;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.Animation;
import com.badlogic.gdx.graphics.g2d.TextureRegion;

/**
 * The {@code AnimatedBackground} class manages the loading and playback of 
 * frame-by-frame background animations loaded from a specific folder.
 * <p>
 * This class has been designed to be testable by abstracting the file system 
 * access through the {@link FileLoader} interface.
 * </p>
 */
public class AnimatedBackground {

    /**
     * Creates an empty background; the frames are loaded by {@link #chargerAnimation(String, Array)}.
     */
    public AnimatedBackground() {
    }
    
    /** The LibGDX animation object that handles frame timing and looping. */
    private Animation<TextureRegion> animation;

    /**
     * Interface to abstract file system access.
     * This allows the class to be tested without requiring a running OpenGL context
     * by injecting a mock loader.
     */
    public interface FileLoader {
        /**
         * Lists all files within a given internal directory.
         * 
         * @param path The internal path to the directory.
         * @return An array of {@link FileHandle} objects found in the directory.
         */
        FileHandle[] listFiles(String path);
    }

    /** 
     * The default loader implementation using LibGDX internal files. 
     */
    private FileLoader loader = path -> Gdx.files.internal(path).list();

    /**
     * Sets a custom file loader for the class.
     * This is primarily used during unit testing to provide a fake file system
     * and avoid crashes related to the LibGDX environment.
     * 
     * @param loader The {@link FileLoader} implementation to use.
     */
    public void setLoader(FileLoader loader) {
        this.loader = loader;
    }

    /**
     * Loads all image files from the specified directory, sorts them alphabetically,
     * and creates a looping animation.
     * 
     * @param dossier  The internal path to the folder containing the animation frames.
     * @param textures An array used to store the created {@link Texture} objects to ensure 
     *                they can be disposed of later to prevent memory leaks.
     * @throws IllegalArgumentException if the provided directory cannot be accessed.
     */
    public void chargerAnimation(String dossier, Array<Texture> textures) {
        // Use the abstracted loader instead of Gdx.files.internal directly
        FileHandle[] fichiers = loader.listFiles(dossier);
        
        // Sort files alphabetically to ensure the animation frames are in the correct order
        Arrays.sort(fichiers, Comparator.comparing(FileHandle::name));

        Array<TextureRegion> frames = new Array<>();
        for (FileHandle fichier : fichiers) {
            if (fichier.isDirectory()) continue;
            
            // Note: Texture creation requires an active OpenGL context.
            Texture texture = new Texture(fichier); 
            textures.add(texture); 
            frames.add(new TextureRegion(texture));
        }

        // Create a looping animation with a frame duration of 0.1 seconds
        this.animation = new Animation<>(0.1f, frames, Animation.PlayMode.LOOP);
    }

    /**
     * Retrieves the correct animation frame based on the elapsed time.
     * 
     * @param stateTime The total time elapsed since the animation started (in seconds).
     * @return The {@link TextureRegion} corresponding to the current state time, 
     *         or {@code null} if no animation has been loaded.
     */
    public TextureRegion getKeyFrame(float stateTime) {
        if (animation == null) return null;
        return animation.getKeyFrame(stateTime);
    }
}
