package game;

/**
 * Every fixed value of the fight, in one place: change a value here and it
 * changes everywhere it is used.
 * <p>
 * Units: distances in world units (the screen is
 * {@value #LARGEUR_ECRAN} × {@value #HAUTEUR_ECRAN}), durations in ticks
 * ({@value #TICKS_PAR_SECONDE} per second) unless the name says seconds.
 * </p>
 */
public final class Constantes {

    private Constantes() {
    }

    // ------------------------------------------------------------ screen

    /** Virtual width of the screen (and of the window), in world units. */
    public static final int LARGEUR_ECRAN = 800;
    /** Virtual height of the screen, in world units. */
    public static final int HAUTEUR_ECRAN = 600;

    /** Game speed: the JSON files are written for 60 ticks per second. */
    public static final int TICKS_PAR_SECONDE = 60;
    /** Duration of one tick, in seconds. */
    public static final float TICK = 1f / TICKS_PAR_SECONDE;

    /** Longest frame taken into account, in seconds (avoids a jump after a freeze). */
    public static final float DELTA_MAX = 0.1f;

    // ------------------------------------------------------------ files

    /** Folder with one sub-folder per character. */
    public static final String DOSSIER_PERSONNAGES = "assets/sprites/";
    /** Character used when the one asked does not exist. */
    public static final String PERSONNAGE_PAR_DEFAUT = "ryu";
    /** Folder of the interface images (menus, HUD). */
    public static final String DOSSIER_UI = "assets/UI/";

    // ------------------------------------------------------------ stage

    /** Sprite pixels → world units. */
    public static final float ECHELLE = 2f;
    /** Height of the floor in the maps. */
    public static final float SOL = 60;
    /** Distance between the walls and the edges of the screen. */
    public static final float BORD = 40;
    /** Starting position of the first fighter, as a share of the screen width. */
    public static final float DEPART_JOUEUR = 0.3f;
    /** Starting position of the second fighter, as a share of the screen width. */
    public static final float DEPART_BOT = 0.7f;
    /** Distance past a wall after which a projectile is removed. */
    public static final float MARGE_PROJECTILE = 100;

    // ------------------------------------------------------------ match

    /** Maximum number of rounds in a match. */
    public static final int ROUNDS_MAX = 3;
    /** Rounds to win to take the match. */
    public static final int ROUNDS_POUR_GAGNER = 2;
    /** Duration of a round, in seconds (5 minutes). */
    public static final int DUREE_ROUND = 300;
    /** Duration of the "ROUND x / FIGHT !" intro, in seconds. */
    public static final float DUREE_INTRO = 2f;
    /** Share of the intro showing "ROUND x", the rest shows "FIGHT !". */
    public static final float PART_INTRO_ROUND = 0.6f;
    /** Duration of the K.O. / TIME banner, in seconds. */
    public static final float DUREE_FIN_ROUND = 3f;

    // ------------------------------------------------------------ combat

    /** Horizontal speed given to the defender when hit, per tick. */
    public static final float RECUL = 6f;
    /** Share of {@link #RECUL} kept when the hit is blocked. */
    public static final float RECUL_GARDE = 0.6f;
    /** Slowdown applied each tick to the recoil speed. */
    public static final float FROTTEMENT = 0.85f;
    /** Duration of a knockdown, in ticks. */
    public static final int DUREE_CHUTE = 50;
    /** Minimum time between two touches of a multi-hit attack, in ticks. */
    public static final int ECART_COUPS = 8;
    /** Ticks kept to recognise a special motion (1/2 s). */
    public static final int FENETRE_MANIP = 30;

    // ------------------------------------------------------------ bot

    /** Distance under which the bot considers it can hit. */
    public static final float PORTEE_BOT = 170;
    /** Extra distance in which the bot still tries to block. */
    public static final float MARGE_GARDE_BOT = 50;
    /** Chance to block an attack it sees coming (0 to 1). */
    public static final float CHANCE_GARDE_BOT = 0.45f;
    /** Chance to do a special move instead of the normal decision (0 to 1). */
    public static final float CHANCE_SPECIAL_BOT = 0.15f;
    /** Chance each tick to react at once when the opponent attacks (0 to 1). */
    public static final float CHANCE_REACTION_BOT = 0.08f;
    /** Ticks before the first decision, and after a special move. */
    public static final int ATTENTE_BOT = 30;

    // ------------------------------------------------------------ HUD

    /** Distance between the HUD and the edges of the screen. */
    public static final float MARGE_HUD = 20;
    /** Width of a health bar. */
    public static final float LARGEUR_BARRE = 300;
    /** Height of a health bar. */
    public static final float HAUTEUR_BARRE = 18;
    /** Thickness of the black border of the health bars. */
    public static final float BORDURE_BARRE = 2;
    /** Under this share of health the bar turns yellow. */
    public static final float SEUIL_JAUNE = 0.5f;
    /** Under this share of health the bar turns red. */
    public static final float SEUIL_ROUGE = 0.25f;

    /** Text size of the names of the fighters (scale of the default font). */
    public static final float TEXTE_NOM = 1.3f;
    /** Text size of the timer. */
    public static final float TEXTE_TIMER = 2f;
    /** Text size of the round number. */
    public static final float TEXTE_ROUND = 1.2f;
    /** Text size of the big messages. */
    public static final float TEXTE_GRAND = 4f;
    /** Text size of the key help. */
    public static final float TEXTE_AIDE = 1.3f;

    /** Height of the big messages (ROUND, FIGHT !, TIME, DRAW). */
    public static final float Y_MESSAGE = HAUTEUR_ECRAN / 2f + 60;
    /** Height of the key help at the bottom of the screen. */
    public static final float Y_AIDE = 60;

    /** Darkness of the screen behind the end of match (0 to 1). */
    public static final float OMBRE_FIN_MATCH = 0.5f;
    /** Darkness of the screen behind the pause menu (0 to 1). */
    public static final float OMBRE_PAUSE = 0.6f;

    /** Part of the stick that must be pushed before it counts as a direction (0 to 1). */
    public static final float ZONE_MORTE_MANETTE = 0.5f;
}
