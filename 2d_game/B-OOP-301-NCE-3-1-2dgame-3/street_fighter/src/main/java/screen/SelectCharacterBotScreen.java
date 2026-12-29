package screen;

import com.badlogic.gdx.scenes.scene2d.ui.Image;
import java.util.Random;
import java.util.Map;

import game.MyGame;

/**
 * Écran de sélection du personnage pour le mode 1 contre bot.
 * <p>
 * L'écran affiche le fond, deux flèches pour changer de personnage, un
 * bouton de validation et un aperçu du personnage courant. Le personnage du
 * bot est tiré au hasard parmi les autres à la validation.
 * </p>
 */
public class SelectCharacterBotScreen extends SelectCharacterScreen {

    /** Décalage horizontal de l'aperçu par rapport au centre de l'écran. */
    static final float DECALAGE_APERCU = -25f;

    /**
     * Les valeurs lues dans la configuration de l'écran, avec leurs valeurs par défaut.
     * Leur lecture n'a pas besoin d'OpenGL : elle se teste seule.
     */
    static final class Config {
        /** Taille virtuelle de l'écran. */
        final float w, h;
        /** Dossier des boutons, dossier des personnages, chemin du fond. */
        final String dossier, dossierPersonnages, fond;
        /** Position et taille des boutons. */
        final ScreenUtil.Rect valider, gauche, droite;

        /**
         * Lit la configuration.
         *
         * @param data la configuration de {@code "SelectCharacterBotScreen"} (peut être {@code null})
         * @throws IllegalStateException si la clé {@code FOND} est absente
         */
        Config(Map<String, Object> data) {
            w = ScreenUtil.getFloat(data, "W", 800f);
            h = ScreenUtil.getFloat(data, "H", 600f);
            dossier = ScreenUtil.getString(data, "DOSSIER", "assets/UI/Selection_of_characters/");
            dossierPersonnages = ScreenUtil.getString(data, "DOSSIER_PERSONNAGES", "assets/sprites/");
            fond = ScreenUtil.getString(data, "FOND", null);
            if (fond == null)
                throw new IllegalStateException("Clé FOND absente de la configuration de SelectCharacterBotScreen");

            Map<String, Object> btn = ScreenUtil.getMap(data, "buttons");
            float flecheY = (h - 42) / 2f;
            valider = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnValider"), (w - 200) / 2f, 30f, 160f, 60f);
            gauche = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnGauche"), 200f, flecheY, 50f, 42f);
            droite = ScreenUtil.Rect.from(ScreenUtil.getMap(btn, "btnDroite"), w - 300f, flecheY, 50f, 42f);
        }
    }

    /** Le tirage au sort qui choisit le personnage du bot. */
    private final Random random;

    /** Acteur affichant le personnage actuellement sélectionné. */
    private Image imgPersonnage;

    /** Index du personnage actuellement sélectionné dans {@link #names}. */
    private final ScreenUtil.Selector selection = new ScreenUtil.Selector();

    /**
     * Crée l'écran de sélection du personnage.
     * <p>
     * Aucune ressource n'est chargée ici : le chargement est reporté à
     * {@link #show()}.
     * </p>
     *
     * @param game le jeu principal, utilisé pour changer d'écran
     */
    public SelectCharacterBotScreen(MyGame game) {
        this(game, new Random(), ScreenUtil.defaultDataSource());
    }

    /**
     * Crée l'écran avec un tirage au sort et une source de configuration donnés
     * (utilisé par les tests).
     *
     * @param game   le jeu principal, utilisé pour changer d'écran
     * @param random le tirage au sort qui choisit le personnage du bot
     * @param source d'où est lue la configuration de l'écran
     */
    SelectCharacterBotScreen(MyGame game, Random random, ScreenUtil.DataSource source) {
        super(game, source);
        this.random = random;
    }

    /**
     * La sélection revient sur un index valide.
     *
     * @param count le nombre de personnages
     */
    @Override
    protected void onCharactersListed(int count) {
        selection.setSize(count);
    }

    /**
     * Renvoie l'index du personnage sélectionné.
     *
     * @return l'index du personnage sélectionné
     */
    int getIndex() {
        return selection.index();
    }

    /**
     * Renvoie la sélection du personnage du joueur.
     *
     * @return la sélection du personnage du joueur
     */
    ScreenUtil.Selector getSelection() {
        return selection;
    }

    /**
     * Appelée quand cet écran devient l'écran courant : charge les ressources,
     * liste les personnages, puis ajoute les boutons et l'aperçu.
     */
    @Override
    public void show() {
        Config cfg = new Config(source.getData("SelectCharacterBotScreen"));
        loadCommon(cfg.w, cfg.h, cfg.dossier, cfg.dossierPersonnages, cfg.fond);

        addButton("ok_characters", cfg.valider, this::valider);
        addButton("Left", cfg.gauche, () -> deplacer(selection.previous()));
        addButton("Right", cfg.droite, () -> deplacer(selection.next()));

        imgPersonnage = addPreview();
        majPersonnage();
    }

    /**
     * Met à jour l'aperçu après un clic sur une flèche.
     *
     * @param change true si la sélection a changé
     */
    private void deplacer(boolean change) {
        if (change)
            majPersonnage();
    }

    /** Met à jour l'aperçu avec le personnage courant. */
    private void majPersonnage() {
        updatePreview(imgPersonnage, selection.index(), DECALAGE_APERCU);
    }

    /**
     * Action du bouton de validation.
     * <p>
     * Passe à l'écran de sélection de la carte avec le personnage choisi et
     * celui du bot, tiré au hasard parmi les autres personnages.
     * </p>
     */
    void valider() {
        int index = selection.index();
        int indexBot = ScreenUtil.randomOtherIndex(index, names.size(), random);
        game.setScreen(new SelectMapScreen(game, index, indexBot));
    }
}
