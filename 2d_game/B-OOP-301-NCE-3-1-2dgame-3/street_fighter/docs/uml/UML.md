# UML — EpiStreet

Diagrammes UML du projet, écrits en [Mermaid](https://mermaid.js.org/) (rendus directement par GitHub et VS Code).
Seuls les attributs et méthodes importants sont listés pour garder les diagrammes lisibles.

Légende : `+` public, `-` privé, `#` protégé, `~` package, `$` statique, `*` abstrait.

---

## 1. Vue des packages

```mermaid
flowchart LR
    launcher --> game
    game --> screen
    screen --> entity
    screen --> control
    screen --> module
    entity --> control
    entity --> game
    screen --> game
    control --> game
```

| Package    | Rôle |
|------------|------|
| `launcher` | Point d'entrée (`main`), configuration de la fenêtre |
| `game`     | Classe `Game` libGDX et constantes globales |
| `screen`   | Écrans (menus, sélection, combat), HUD, logique de match |
| `entity`   | Combattants, animations, projectiles, données de personnage, IA |
| `control`  | Entrées clavier / manette, buffer de manipulations |
| `module`    | Chargement des données JSON et fonds animés des menus |

---

## 2. Diagramme de classes — `entity` & `control`

```mermaid
classDiagram
    direction TB

    class FighterController {
        <<interface>>
        +poll() void
        +next(Fighter self, Fighter opponent) InputState
    }

    class Player {
        -ActionManager actions
        -int manette
        +Player(ActionManager actions)
        +Player(ActionManager actions, int manette)
        +poll() void
        +next(Fighter self, Fighter opponent) InputState
        +trouverManette(int numero) Controller$
    }

    class Bot {
        -Random random
        -int attente
        -String attaque
        -String special
        +next(Fighter self, Fighter opp) InputState
        -decider(Fighter self, Fighter opp) void
    }

    class ActionManager {
        -boolean souris
        +player1() ActionManager$
        +player1Versus() ActionManager$
        +player2() ActionManager$
        +bind(Action action, int... keys) void
        +isHeld(Action action) boolean
        +isJustPressed(Action action) boolean
        +poll() InputState
    }

    class Action {
        <<enumeration>>
        LEFT
        RIGHT
        UP
        DOWN
        PUNCH
        KICK
        ...
    }

    class InputState {
        +boolean left
        +boolean right
        +boolean up
        +boolean down
        +boolean punch
        +boolean kick
        +boolean heavy
        +String special
        +copy() InputState
    }

    class MotionBuffer {
        +int FENETRE$
        -int[] historique
        -int pos
        +clear() void
        +record(boolean down, boolean up, boolean fwd, boolean back) void
        +matches(String motion) boolean
    }

    class Fighter {
        +CharacterData data
        +float x
        +float y
        -float groundY
        +Fighter(CharacterData data, float groundY, float minX, float maxX)
        +reset(float startX, boolean facingRight) void
        +update(InputState in, Fighter opp) void
        +win() void
        +takeProjectile() Projectile
        +checkHit(Fighter opp) void
        +hitBy(Projectile p) void
        +separate(Fighter a, Fighter b) void$
        +hurtbox() Rectangle
        +pushbox() Rectangle
        +draw(SpriteBatch batch) void
        +drawDebug(ShapeRenderer sr) void
        +isKO() boolean
        +getState() State
        +getHp() int
        +getMaxHp() int
    }

    class State {
        <<enumeration>>
        IDLE
        WALK
        CROUCH
        JUMP
        ATTACK
        HITSTUN
        BLOCKSTUN
        KNOCKDOWN
        KO
        WIN
    }

    class FighterCombat {
        -Fighter f
        ~checkHit(Fighter opp) void
        ~receive(Animation atk, float fromX) void
        ~separate(Fighter a, Fighter b) void$
        ~hurtbox() Rectangle
        ~pushbox() Rectangle
    }

    class FighterSpecials {
        -Fighter f
        ~MotionBuffer directions
        ~Projectile projectilePret
        ~boolean projectileLance
        ~reset() void
        ~trouver(InputState in) String
        ~lancerProjectile() void
        ~take() Projectile
    }

    class FighterRenderer {
        -Fighter f
        ~draw(SpriteBatch batch) void
        ~drawDebug(ShapeRenderer sr) void
    }

    class CharacterData {
        +String name
        +int maxHealth
        +float walkForward
        +float walkBackward
        +float gravity
        +float jumpVelocity
        -Texture texture
        +CharacterData(String folder)
        ~CharacterData(String folder, JsonValue root, JsonValue atlas, Texture texture)
        +get(String name) Animation
        +move(String position, String button) String
        +shot(String action) Shot
        +launch(String action) float[]
        +dispose() void
    }

    class Special {
        +String action
        +String motion
        +boolean kick
    }

    class Shot {
        +TextureRegion[] frames
        +int ticksPerFrame
        +float speed
        +int spawnFrame
        +int[] spawnOffset
        +int[] hitbox
    }

    class Animation {
        +String name
        +boolean loop
        +Frame[] frames
        +int damage
        +int hitstun
        +String hitType
        +boolean knockdown
        +int hits
        +frameAt(int tick) Frame
        +isFinished(int tick) boolean
    }

    class Frame {
        +TextureRegion region
        +int pivotX
        +int pivotY
        +int ticks
        +int[] hurtbox
        +int[] hitbox
    }

    class Projectile {
        +Fighter owner
        +Animation attack
        +float x
        +float y
        -float vx
        -boolean alive
        +update(float minX, float maxX) void
        +hitbox() Rectangle
        +destroy() void
        +isAlive() boolean
        +draw(SpriteBatch batch) void
    }

    FighterController <|.. Player
    FighterController <|.. Bot
    Player --> ActionManager
    ActionManager ..> Action
    ActionManager ..> InputState : crée
    FighterController ..> InputState : renvoie

    Fighter *-- FighterCombat
    Fighter *-- FighterSpecials
    Fighter *-- FighterRenderer
    Fighter -- State : classe interne
    Fighter --> CharacterData
    Fighter --> Animation : anim courante
    FighterSpecials *-- MotionBuffer
    FighterSpecials ..> Projectile : crée

    CharacterData *-- "*" Animation
    CharacterData -- Special : classe interne
    CharacterData -- Shot : classe interne
    Animation *-- "*" Frame
    Projectile --> Fighter : owner
    Projectile --> Shot
    Projectile --> Animation : attack
```

---

## 3. Diagramme de classes — `screen`, `game`, `module`

```mermaid
classDiagram
    direction TB

    class Game {
        <<libGDX>>
    }
    class ScreenAdapter {
        <<libGDX>>
    }

    class Launcher {
        +main(String[] args) void$
    }

    class MyGame {
        +create() void
        +dispose() void
    }

    class Constantes {
        <<utility>>
        +int LARGEUR_ECRAN$
        +int HAUTEUR_ECRAN$
        +int TICKS_PAR_SECONDE$
        +float SOL$
        +int ROUNDS_MAX$
        +int DUREE_ROUND$
        ...
    }

    class MenuScreen {
        <<abstract>>
        #MyGame game
        #DataSource source
        #Stage stage
        #float width
        #float height
        #Array~Texture~ textures
        #createStage(float width, float height) void
        #loadTexture(String path) Texture
        #handleInput() void
        #drawBackground(Batch batch, float stateTime) void
        +render(float delta) void
        +resize(int width, int height) void
        +hide() void
    }

    class StartScreen {
        ~AnimatedBackground fond
        +show() void
        ~demarrer() void
        #drawBackground(Batch batch, float stateTime) void
    }

    class LobbyScreen {
        -Texture bg
        +show() void
        ~ouvrirVersus() void
        ~ouvrirArcade() void
        ~quitter() void
        #drawBackground(Batch batch, float stateTime) void
    }

    class SelectCharacterScreen {
        <<abstract>>
        #List~String~ names
        #onCharactersListed(int count) void*
        ~definirNoms(List~String~ folderNames) void
        #loadCommon(float w, float h, String folder, String charactersFolder, String backgroundPath) void
        #addButton(String name, Rect r, Runnable action) Image
        #addPreview() Image
        #updatePreview(Image target, int index, float offset) void
        #handleInput() void
    }

    class SelectCharacterVersusScreen {
        -Selector p1
        -Selector p2
        +show() void
        #onCharactersListed(int count) void
        ~validate() void
    }

    class SelectCharacterBotScreen {
        -Random random
        -Selector selection
        +show() void
        #onCharactersListed(int count) void
        ~valider() void
    }

    class SelectMapScreen {
        -int p1Index
        -int p2Index
        -boolean versus
        -Selector selector
        ~AnimatedBackground fond
        +show() void
        ~lancerCombat() void
        #handleInput() void
        #drawBackground(Batch batch, float stateTime) void
        +hide() void
    }

    class FightScreen {
        -MyGame game
        -String nomMap
        -int p1Index
        -int p2Index
        -boolean versus
        -boolean pause
        -boolean debug
        +show() void
        +render(float delta) void
        +resize(int width, int height) void
        +hide() void
    }

    class Match {
        ~Fighter joueur
        ~Fighter bot
        -FighterController controleJoueur
        -FighterController controleBot
        -List~Projectile~ projectiles
        ~Phase phase
        ~int round
        ~int victoiresJoueur
        ~int victoiresBot
        ~update(float delta) void
        -tick() void
        ~gagnantRound(float hpJoueur, float hpBot) int$
        ~estTermine(int vJ, int vB, int round) boolean$
        ~draw(SpriteBatch batch) void
        ~dispose() void
    }

    class Phase {
        <<enumeration>>
        INTRO
        COMBAT
        FIN_ROUND
        FIN_MATCH
    }

    class FightHud {
        -BitmapFont font
        +FightHud()
        +FightHud(ResourceLoader loader)
        +calculateBarColor(float part) Color
        +calculateBarWidth(float hp, float maxHp) float
        +draw(SpriteBatch batch, Match m, boolean pause) void
        +dispose() void
    }

    class MapBackground {
        -Timeline timeline
        ~MapBackground(String nomMap)
        ~update(float delta) void
        ~draw(SpriteBatch batch) void
        ~dispose() void
    }

    class ScreenUtil {
        <<utility>>
        +defaultDataSource() DataSource$
        +getFloat(Map source, String key, float def) float$
        +getString(Map source, String key, String def) String$
        +createButton(...) Image$
    }

    class DataSource {
        <<interface>>
        +getData(String screenName) Map
    }

    class Selector {
        -int size
        -int index
        +index() int
        +previous() boolean
        +next() boolean
    }

    class GameData {
        <<singleton>>
        -GameData instance$
        -Map dataCache
        +getInstance() GameData$
        +getData(String screenName) Map
        +setBasePath(String path) void
        +reset() void
    }

    class AnimatedBackground {
        -Animation~TextureRegion~ animation
        +setLoader(FileLoader loader) void
        +chargerAnimation(String dossier, Array textures) void
        +getKeyFrame(float stateTime) TextureRegion
    }

    Launcher ..> MyGame : lance
    Game <|-- MyGame
    ScreenAdapter <|-- MenuScreen
    ScreenAdapter <|-- FightScreen
    MenuScreen <|-- StartScreen
    MenuScreen <|-- LobbyScreen
    MenuScreen <|-- SelectCharacterScreen
    MenuScreen <|-- SelectMapScreen
    SelectCharacterScreen <|-- SelectCharacterVersusScreen
    SelectCharacterScreen <|-- SelectCharacterBotScreen

    FightScreen *-- Match
    FightScreen *-- FightHud
    FightScreen *-- MapBackground
    Match -- Phase : classe interne
    Match *-- "2" Fighter
    Match --> "2" FighterController
    Match o-- "*" Projectile
    FightHud ..> Match : lit l'état

    StartScreen *-- AnimatedBackground
    SelectMapScreen *-- AnimatedBackground
    ScreenUtil -- DataSource : classe interne
    ScreenUtil -- Selector : classe interne
    DataSource ..> GameData : implémentation par défaut
    MenuScreen --> DataSource
```

---

## 4. Design patterns

Les patterns utilisés dans le code, et où les trouver.

| Pattern | Où | Rôle dans le jeu |
|---|---|---|
| **Strategy** | `FighterController` ← `Player`, `Bot` | Un `Fighter` ne sait pas qui le contrôle : clavier/manette ou IA. `Match` donne simplement un contrôleur à chaque combattant, ce qui permet les modes 1vs1 et 1vsBot sans changer `Fighter`. |
| **Template Method** | `MenuScreen.render()` (final) → `handleInput()`, `drawBackground()` | Toutes les étapes d'affichage d'un menu sont écrites une seule fois ; chaque écran ne redéfinit que ses touches et son fond. |
| **Héritage / classe abstraite** | `MenuScreen` → `SelectCharacterScreen` → `SelectCharacterVersusScreen`, `SelectCharacterBotScreen` | Le code commun (scène, textures, boutons, aperçus des personnages) est dans les classes mères ; `onCharactersListed()` est abstraite. |
| **State** (machine à états) | `Fighter.State`, `Match.Phase` | Le comportement d'un combattant dépend de son état (`IDLE`, `ATTACK`, `HITSTUN`…) ; le match passe par `INTRO` → `COMBAT` → `FIN_ROUND` → `FIN_MATCH`. |
| **Singleton** | `GameData.getInstance()` | Une seule instance lit et garde en cache les fichiers `data/data_game/*.json`. |
| **Factory Method** | `ActionManager.player1()`, `player1Versus()`, `player2()` | Crée les jeux de touches de chaque joueur sans exposer les détails des `bind`. |
| **Composition / délégation** | `Fighter` → `FighterCombat`, `FighterSpecials`, `FighterRenderer` | `Fighter` délègue les collisions, les coups spéciaux et le dessin à trois classes, chacune avec une seule responsabilité. |
| **Injection de dépendances** | `ScreenUtil.DataSource`, `FightHud.ResourceLoader`, `AnimatedBackground.FileLoader`, constructeur de test de `Match` et de `CharacterData` | Les classes reçoivent ce qu'elles chargent ; les tests leur donnent des faux objets et tournent sans OpenGL. |
| **Game Loop à pas fixe** | `Match.update()` → `tick()` | La logique tourne à 60 ticks/s quelle que soit la vitesse d'affichage (accumulateur de temps). |
| **Data-driven** | `CharacterData`, `MapBackground`, `*Screen.Config` | Les personnages, les maps et la mise en page des menus sont décrits dans des fichiers : ajouter un personnage = ajouter un dossier. |

```mermaid
classDiagram
    direction LR
    class FighterController {
        <<interface>>
        +next(Fighter self, Fighter opponent) InputState
    }
    class Player
    class Bot
    class Fighter
    class Match
    FighterController <|.. Player : Strategy
    FighterController <|.. Bot : Strategy
    Match --> FighterController : choisit le contrôleur
    Match --> Fighter
    Fighter ..> FighterController : reçoit InputState

    class MenuScreen {
        <<abstract>>
        +render(float delta) void
        #handleInput() void
        #drawBackground(Batch b, float t) void
    }
    class SelectMapScreen {
        #handleInput() void
        #drawBackground(Batch b, float t) void
    }
    MenuScreen <|-- SelectMapScreen : Template Method
```

---

## 5. Navigation entre les écrans

```mermaid
stateDiagram-v2
    [*] --> StartScreen : MyGame.create()
    StartScreen --> LobbyScreen : Start
    LobbyScreen --> SelectCharacterVersusScreen : Mode Versus
    LobbyScreen --> SelectCharacterBotScreen : Mode contre Bot
    SelectCharacterVersusScreen --> SelectMapScreen : valider (versus = true)
    SelectCharacterBotScreen --> SelectMapScreen : valider (bot aléatoire)
    SelectCharacterVersusScreen --> LobbyScreen : retour
    SelectCharacterBotScreen --> LobbyScreen : retour
    SelectMapScreen --> SelectCharacterVersusScreen : retour (versus)
    SelectMapScreen --> SelectCharacterBotScreen : retour (bot)
    SelectMapScreen --> FightScreen : choisir la map
    FightScreen --> LobbyScreen : fin du match / quitter
```

---

## 6. États d'un combattant (`Fighter.State`)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> WALK : gauche / droite
    WALK --> IDLE
    IDLE --> CROUCH : bas
    CROUCH --> IDLE
    IDLE --> JUMP : haut
    JUMP --> IDLE : atterrit
    IDLE --> ATTACK : coup / spécial
    CROUCH --> ATTACK
    JUMP --> ATTACK
    ATTACK --> IDLE : animation finie
    IDLE --> HITSTUN : touché
    ATTACK --> HITSTUN : touché
    IDLE --> BLOCKSTUN : touché en garde
    BLOCKSTUN --> IDLE
    HITSTUN --> IDLE
    HITSTUN --> KNOCKDOWN : coup qui fait tomber
    KNOCKDOWN --> IDLE : se relève
    HITSTUN --> KO : PV = 0
    IDLE --> WIN : adversaire KO
    KO --> [*]
    WIN --> [*]
```

---

## 7. Séquence d'un tick de combat (60 fois par seconde)

```mermaid
sequenceDiagram
    participant FS as FightScreen
    participant M as Match
    participant C as FighterController (Player / Bot)
    participant F as Fighter
    participant O as Fighter adverse
    participant P as Projectile

    FS->>M: update(delta)
    loop tant que accumulateur >= TICK
        M->>C: poll()
        M->>C: next(self, opponent)
        C-->>M: InputState
        M->>F: update(input, opp)
        M->>O: update(input, opp)
        M->>F: separate(joueur, bot)
        M->>F: checkHit(opp)
        M->>F: takeProjectile()
        F-->>M: Projectile ou null
        M->>P: update(minX, maxX)
        M->>O: hitBy(projectile)
        M->>M: vérifie KO / timer → finirRound()
    end
    FS->>M: draw(batch)
    FS->>FS: hud.draw(batch, match, pause)
```
