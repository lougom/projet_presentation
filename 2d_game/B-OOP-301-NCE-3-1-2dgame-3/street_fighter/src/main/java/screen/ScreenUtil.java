package screen;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Random;

import com.badlogic.gdx.graphics.g2d.TextureRegion;
import com.badlogic.gdx.scenes.scene2d.InputEvent;
import com.badlogic.gdx.scenes.scene2d.ui.Image;
import com.badlogic.gdx.scenes.scene2d.utils.ClickListener;
import com.badlogic.gdx.scenes.scene2d.utils.TextureRegionDrawable;

/**
 * Small helpers shared by the screens.
 * <p>
 * Everything here is either pure logic (reading a configuration map, computing
 * a size, choosing a random index, moving a selection) or a tiny widget factory,
 * so that the screens can delegate to it and be tested without an OpenGL
 * context.
 * </p>
 */
public final class ScreenUtil {

    /** Color factor applied to a button while it is pressed. */
    public static final float PRESSED_SHADE = 0.7f;

    private ScreenUtil() {
    }

    // --- CONFIGURATION ---

    /**
     * Gives the configuration map of a screen.
     * <p>
     * The default implementation reads {@code module.GameData}; tests give
     * their own implementation.
     * </p>
     */
    @FunctionalInterface
    public interface DataSource {

        /**
         * Gives the configuration of a screen.
         *
         * @param screenName the name of the screen (for example {@code "LobbyScreen"})
         * @return the configuration of this screen
         */
        Map<String, Object> getData(String screenName);
    }

    /**
     * Returns the data source backed by the {@code GameData} singleton.
     *
     * @return the data source backed by the {@code GameData} singleton
     */
    public static DataSource defaultDataSource() {
        return name -> module.GameData.getInstance().getData(name);
    }

    /**
     * Reads a number from a configuration map.
     *
     * @param source the map (may be {@code null})
     * @param key    the key to read
     * @param def    the value returned if the key is missing or is not a number
     * @return the value as a float
     */
    public static float getFloat(Map<String, Object> source, String key, float def) {
        if (source == null)
            return def;
        Object v = source.get(key);
        return v instanceof Number ? ((Number) v).floatValue() : def;
    }

    /**
     * Reads a string from a configuration map.
     *
     * @param source the map (may be {@code null})
     * @param key    the key to read
     * @param def    the value returned if the key is missing or is not a string
     * @return the string
     */
    public static String getString(Map<String, Object> source, String key, String def) {
        if (source == null)
            return def;
        Object v = source.get(key);
        return v instanceof String ? (String) v : def;
    }

    /**
     * Reads a sub-map from a configuration map.
     *
     * @param source the map (may be {@code null})
     * @param key    the key to read
     * @return the sub-map, or an empty map if the key is missing (never {@code null})
     */
    @SuppressWarnings("unchecked")
    public static Map<String, Object> getMap(Map<String, Object> source, String key) {
        if (source != null && source.get(key) instanceof Map)
            return (Map<String, Object>) source.get(key);
        return Collections.emptyMap();
    }

    /** A position and a size read from the configuration. */
    public static final class Rect {
        /** Position of the bottom-left corner, in world units. */
        public final float x, y;
        /** Size, in world units. */
        public final float width, height;

        /**
         * Creates a rectangle.
         *
         * @param x      the x position of the bottom-left corner
         * @param y      the y position of the bottom-left corner
         * @param width  the width
         * @param height the height
         */
        public Rect(float x, float y, float width, float height) {
            this.x = x;
            this.y = y;
            this.width = width;
            this.height = height;
        }

        /**
         * Reads the keys {@code x}, {@code y}, {@code width} and {@code height}
         * of a section; each missing key takes its default value.
         *
         * @param section the section (may be {@code null} or empty)
         * @param defX    the x position used when {@code x} is missing
         * @param defY    the y position used when {@code y} is missing
         * @param defW    the width used when {@code width} is missing
         * @param defH    the height used when {@code height} is missing
         * @return the rectangle
         */
        public static Rect from(Map<String, Object> section, float defX, float defY, float defW, float defH) {
            return new Rect(getFloat(section, "x", defX), getFloat(section, "y", defY),
                    getFloat(section, "width", defW), getFloat(section, "height", defH));
        }
    }

    // --- SELECTION ---

    /**
     * A selected index in a list, that moves one step at a time and never
     * leaves {@code [0, size - 1]}.
     */
    public static final class Selector {
        private int size;
        private int index;

        /** Creates a selector on an empty list. */
        public Selector() {
            this(0);
        }

        /**
         * Creates a selection on the first of {@code size} elements.
         *
         * @param size the number of elements to choose from
         */
        public Selector(int size) {
            this.size = Math.max(0, size);
        }

        /**
         * Returns the selected index (0 when the list is empty).
         *
         * @return the selected index (0 when the list is empty)
         */
        public int index() {
            return index;
        }

        /**
         * Returns the number of elements.
         *
         * @return the number of elements
         */
        public int size() {
            return size;
        }

        /**
         * Changes the number of elements; the index is brought back inside the list.
         *
         * @param size the new number of elements
         */
        public void setSize(int size) {
            this.size = Math.max(0, size);
            if (index >= this.size)
                index = Math.max(0, this.size - 1);
        }

        /**
         * Tells if there is an element before the selected one.
         *
         * @return true if there is an element before the selected one
         */
        public boolean hasPrevious() {
            return index > 0;
        }

        /**
         * Tells if there is an element after the selected one.
         *
         * @return true if there is an element after the selected one
         */
        public boolean hasNext() {
            return index < size - 1;
        }

        /**
         * Tells if the index moved back by one.
         *
         * @return true if the index moved back by one
         */
        public boolean previous() {
            if (!hasPrevious())
                return false;
            index--;
            return true;
        }

        /**
         * Tells if the index moved forward by one.
         *
         * @return true if the index moved forward by one
         */
        public boolean next() {
            if (!hasNext())
                return false;
            index++;
            return true;
        }
    }

    /**
     * Chooses a random index different from {@code index}.
     *
     * @param index  the index to avoid
     * @param size   the number of elements
     * @param random the random source
     * @return a random index in {@code [0, size - 1]} other than {@code index};
     *         {@code index} itself if there is no other element
     */
    public static int randomOtherIndex(int index, int size, Random random) {
        if (size <= 1)
            return index;
        int other = random.nextInt(size - 1);
        return other >= index ? other + 1 : other;
    }

    /**
     * Copies and sorts names alphabetically (the order used by all the selection screens).
     *
     * @param names the names to sort
     * @return a new sorted list
     */
    public static List<String> sorted(Collection<String> names) {
        List<String> copy = new ArrayList<>(names);
        Collections.sort(copy);
        return copy;
    }

    // --- GEOMETRY / FILES ---

    /**
     * Width of an image scaled to a given height, keeping its proportions.
     *
     * @param sw           the width of the source image
     * @param sh           the height of the source image
     * @param targetHeight the wanted height
     * @return the wanted width ({@code 0} if the source height is not positive)
     */
    public static float previewWidth(int sw, int sh, int targetHeight) {
        if (sh <= 0)
            return 0;
        return ((float) sw / sh) * targetHeight;
    }

    /**
     * Centers an element horizontally.
     *
     * @param total the width of the container
     * @param width the width of the element
     * @return the x position that centers the element in the container
     */
    public static float centeredX(float total, float width) {
        return (total - width) / 2;
    }

    /**
     * Tells if a file is an image the game can load.
     *
     * @param extension a file extension, with or without case, without the dot
     * @return true for {@code gif}, {@code png}, {@code jpg} and {@code jpeg}
     */
    public static boolean isImageExtension(String extension) {
        if (extension == null)
            return false;
        String ext = extension.toLowerCase();
        return ext.equals("gif") || ext.equals("png") || ext.equals("jpg") || ext.equals("jpeg");
    }

    // --- WIDGETS ---

    /**
     * Creates a clickable button with a visual pressed effect.
     * <p>
     * The button is an {@link Image} that turns darker while the mouse button
     * (or finger) is held down, returns to its normal color on release, and
     * runs the given action when it is clicked.
     * </p>
     *
     * @param region the image of the button
     * @param x      the x position of the button, in world units
     * @param y      the y position of the button, in world units
     * @param w      the width of the button, in world units
     * @param h      the height of the button, in world units
     * @param action the code to run when the button is clicked
     * @return the new button, ready to be added to the stage
     */
    public static Image createButton(TextureRegion region, float x, float y, float w, float h, Runnable action) {
        Image img = new Image(new TextureRegionDrawable(region));
        img.setBounds(x, y, w, h);

        img.addListener(new ClickListener() {
            @Override
            public boolean touchDown(InputEvent event, float px, float py, int pointer, int button) {
                img.setColor(PRESSED_SHADE, PRESSED_SHADE, PRESSED_SHADE, 1);
                return super.touchDown(event, px, py, pointer, button);
            }

            @Override
            public void touchUp(InputEvent event, float px, float py, int pointer, int button) {
                img.setColor(1, 1, 1, 1);
                super.touchUp(event, px, py, pointer, button);
            }

            @Override
            public void clicked(InputEvent event, float px, float py) {
                action.run();
            }
        });
        return img;
    }
}
