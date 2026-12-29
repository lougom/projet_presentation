package module;

import com.badlogic.gdx.Gdx;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * Singleton class responsible for loading and storing game configuration data from JSON files.
 * <p>
 * This class uses a cache to avoid repeated disk reads and supports a configurable 
 * base path to allow redirection to test folders during unit testing.
 * </p>
 */
public class GameData {
    /** The single instance of the class. */
    private static GameData instance;
    
    /** Jackson mapper used for JSON parsing. */
    private final ObjectMapper mapper;
    
    /** Cache storing loaded data to avoid redundant file I/O. */
    private final Map<String, Map<String, Object>> dataCache;
    
    /** The root directory where configuration JSON files are located. */
    private String basePath = "data/data_game/";

    /**
     * Private constructor to prevent external instantiation.
     */
    private GameData() {
        this.mapper = new ObjectMapper();
        this.dataCache = new HashMap<>();
    }

    /**
     * Provides global access to the singleton instance.
     * 
     * @return The single instance of {@code GameData}.
     */
    public static GameData getInstance() {
        if (instance == null) {
            instance = new GameData();
        }
        return instance;
    }

    /**
     * Clears the internal data cache.
     * <p>
     * This method is primarily used during unit testing to ensure that each test 
     * starts with a clean state and does not depend on data loaded by previous tests.
     * </p>
     */
    public void reset() {
        dataCache.clear();
    }

    /**
     * Sets the base directory where the JSON configuration files are located.
     * <p>
     * This allows the class to be tested by pointing it to a dedicated test 
     * resources folder instead of the production data folder.
     * </p>
     * 
     * @param path The new base path for configuration files.
     */
    public void setBasePath(String path) {
        this.basePath = path;
    }

    /**
     * Retrieves the configuration data for a specific game screen.
     * <p>
     * The method first checks the internal cache. If the data is not found, 
     * it attempts to load the corresponding JSON file from the disk and caches it.
     * </p>
     * 
     * @param screenName The name of the screen (used as the filename, e.g., "menu" for "menu.json").
     * @return A map containing the configuration data, or an empty map if the file could not be loaded.
     */
    public Map<String, Object> getData(String screenName) {
        if (dataCache.containsKey(screenName)) {
            return dataCache.get(screenName);
        }

        try {
            String path = basePath + screenName + ".json";
            Map<String, Object> data = mapper.readValue(new File(path), HashMap.class);
            dataCache.put(screenName, data);
            return data;
        } catch (IOException e) {
            // Check if Gdx is initialized to avoid NullPointerException during unit tests
            if (Gdx.app != null) {
                Gdx.app.error("GameData", "Failed to load config for " + screenName + ": " + e.getMessage());
            } else {
                System.err.println("Error loading config: " + e.getMessage());
            }
            return new HashMap<>();
        }
    }
}
