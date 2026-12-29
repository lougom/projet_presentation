package screen;

import static game.Constantes.*;

import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.files.FileHandle;
import com.badlogic.gdx.graphics.Texture;
import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.utils.Array;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The animated background of a fight: a folder of image files, one per frame
 * (for example {@code frame_12_delay-0.1s.gif}).
 * <p>
 * Frames are sorted by the first number in their file name, and the delay is
 * read from {@code delay-Xs} when present (0.1 s otherwise).
 * </p>
 * <p>
 * The reading of the file names ({@link #analyser(List)}) and the timing of the
 * animation ({@link Timeline}) do not need OpenGL and can be tested alone.
 * </p>
 */
class MapBackground {

    private static final String DOSSIER_MAP = "assets/maps/";

    /** Duration used for a frame when its file name contains no delay. */
    static final float DELAI_DEFAUT = 0.1f;

    /** Minimum duration of a frame, to protect against a 0 delay. */
    static final float DELAI_MIN = 0.02f;

    private static final Pattern NUMERO = Pattern.compile("(\\d+)");
    private static final Pattern DELAI = Pattern.compile("delay-([0-9]*[.,]?[0-9]+)s", Pattern.CASE_INSENSITIVE);

    /** What the name of an image file says about its frame. */
    static final class FrameInfo {
        /** Name of the file. */
        final String nom;
        /** Number of the frame, read in the name. */
        final int numero;
        /** Duration of the frame, in seconds, read in the name. */
        final float delai;

        /**
         * Creates the description of a frame.
         *
         * @param nom    the name of the file
         * @param numero the number of the frame
         * @param delai  the duration of the frame, in seconds
         */
        FrameInfo(String nom, int numero, float delai) {
            this.nom = nom;
            this.numero = numero;
            this.delai = delai;
        }
    }

    /**
     * The timing of the animation: which frame is shown after a given time.
     * It loops at the end.
     */
    static final class Timeline {
        private final float[] durees;
        private int frameCourante = 0;
        private float tempsFrame = 0;

        /**
         * Creates the timing of an animation.
         *
         * @param durees the duration of each frame, in seconds (each one is raised to {@code DELAI_MIN})
         */
        Timeline(float[] durees) {
            this.durees = new float[durees.length];
            for (int i = 0; i < durees.length; i++)
                this.durees[i] = Math.max(durees[i], DELAI_MIN);
        }

        /**
         * Returns the number of frames.
         *
         * @return the number of frames
         */
        int size() {
            return durees.length;
        }

        /**
         * Returns the index of the frame to draw.
         *
         * @return the index of the frame to draw
         */
        int current() {
            return frameCourante;
        }

        /**
         * Advances the animation and loops at the end.
         *
         * @param delta time in seconds since the last frame
         */
        void update(float delta) {
            if (durees.length <= 1)
                return;

            tempsFrame += delta;
            while (tempsFrame >= durees[frameCourante]) {
                tempsFrame -= durees[frameCourante];
                frameCourante = (frameCourante + 1) % durees.length;
            }
        }
    }

    private final Array<Texture> frames = new Array<>();
    private final Timeline timeline;

    /**
     * Loads all the frames of a map, sorted by frame number.
     *
     * @param nomMap the name of the map folder inside {@code assets/maps/}
     */
    MapBackground(String nomMap) {
        FileHandle dir = Gdx.files.internal(DOSSIER_MAP + nomMap);
        FileHandle[] fichiers = dir.list();

        Gdx.app.log("FightScreen", "Dossier : " + dir.path() + " | existe : " + dir.exists()
                + " | fichiers : " + fichiers.length);

        List<String> noms = new ArrayList<>();
        for (FileHandle f : fichiers)
            noms.add(f.name());

        List<FrameInfo> infos = analyser(noms);
        float[] durees = new float[infos.size()];
        for (int i = 0; i < infos.size(); i++) {
            frames.add(new Texture(dir.child(infos.get(i).nom)));
            durees[i] = infos.get(i).delai;
        }
        timeline = new Timeline(durees);

        Gdx.app.log("FightScreen", frames.size + " frame(s) chargée(s)");
    }

    /**
     * Builds a background from frames that are already loaded (used by the tests).
     *
     * @param textures the frames, in drawing order
     * @param durees   the duration of each frame, in seconds
     */
    MapBackground(Array<Texture> textures, float[] durees) {
        frames.addAll(textures);
        timeline = new Timeline(durees);
    }

    // --- LOGIQUE EXTRAITE POUR LES TESTS ---

    /**
     * Keeps the image files of a folder and sorts them by frame number.
     * Files with the same number keep their original order.
     *
     * @param nomsFichiers the file names of the folder
     * @return the frames in drawing order
     */
    static List<FrameInfo> analyser(List<String> nomsFichiers) {
        List<FrameInfo> infos = new ArrayList<>();
        for (String nom : nomsFichiers) {
            if (!ScreenUtil.isImageExtension(extension(nom)))
                continue;
            infos.add(new FrameInfo(nom, extraireNumero(sansExtension(nom)), extraireDelai(nom)));
        }
        Collections.sort(infos, Comparator.comparingInt((FrameInfo f) -> f.numero));
        return infos;
    }

    /**
     * Reads the number of a frame in its file name.
     *
     * @param nomSansExtension a file name without its extension
     * @return the first number it contains, or 0
     */
    static int extraireNumero(String nomSansExtension) {
        Matcher mn = NUMERO.matcher(nomSansExtension);
        return mn.find() ? Integer.parseInt(mn.group(1)) : 0;
    }

    /**
     * Reads the duration of a frame in its file name.
     *
     * @param nomFichier a file name
     * @return the delay written as {@code delay-Xs} (dot or comma), at least
     *         {@code DELAI_MIN}; {@code DELAI_DEFAUT} if there is none
     */
    static float extraireDelai(String nomFichier) {
        Matcher md = DELAI.matcher(nomFichier);
        float delai = md.find() ? Float.parseFloat(md.group(1).replace(',', '.')) : DELAI_DEFAUT;
        return Math.max(delai, DELAI_MIN);
    }

    private static String extension(String nom) {
        int point = nom.lastIndexOf('.');
        return point < 0 ? "" : nom.substring(point + 1);
    }

    private static String sansExtension(String nom) {
        int point = nom.lastIndexOf('.');
        return point < 0 ? nom : nom.substring(0, point);
    }

    // --- ANIMATION ET RENDU ---

    /**
     * Advances the animation and loops at the end.
     *
     * @param delta time in seconds since the last frame
     */
    void update(float delta) {
        timeline.update(delta);
    }

    /**
     * Returns the index of the frame currently drawn.
     *
     * @return the index of the frame currently drawn
     */
    int frameCourante() {
        return timeline.current();
    }

    /**
     * Draws the current frame over the whole screen.
     *
     * @param batch an already started sprite batch
     */
    void draw(SpriteBatch batch) {
        if (frames.size > 0)
            batch.draw(frames.get(timeline.current()), 0, 0, LARGEUR_ECRAN, HAUTEUR_ECRAN);
    }

    /** Releases the frames. */
    void dispose() {
        for (Texture t : frames)
            t.dispose();
        frames.clear();
    }
}
