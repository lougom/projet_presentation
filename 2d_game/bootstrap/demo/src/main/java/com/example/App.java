import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.layout.Pane;
import javafx.stage.Stage;


public class App extends Application {
    private Scene scene;
    private Pane rootPane;

    @Override
    public void start(Stage primaryStage) {
        // 1. Création du Pane (le conteneur de jeu)
        rootPane = new Pane();
        
        // 2. Création de la scène
        scene = new Scene(rootPane, 800, 600);

        // 3. INSTANCIATION DU PERSONNAGE (Page 4)
        // Remplacez "file:ghost.png" par le chemin réel de votre image
        Player ghost = new Player(100, 100 , "file:./pngtree-hand-painted-halloween-ghost-imp-png-image_436183.png");

        // 4. AJOUT À LA SCÈNE
        // On ajoute le "sprite" (l'ImageView) du personnage au Pane
        rootPane.getChildren().add(ghost.getSprite());

        primaryStage.setTitle("Mon Jeu 2D JavaFX");
        primaryStage.setScene(scene);
        primaryStage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}