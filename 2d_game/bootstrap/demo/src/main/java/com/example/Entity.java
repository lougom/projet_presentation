/* -------------------------------------------------------------------------- */
/*                                 Entity.java                                */
/* -------------------------------------------------------------------------- */

package com.example;

import javafx.scene.image.Image;
import javafx. scene. image. ImageView;

public abstract class Entity {
    private  double x;
    private  double y;
    private Image spriteSheet;
    private ImageView sprite;

    public Entity(double x, double y, String imagePath) {
        this.x = x;
        this.y = y;

        this.spriteSheet = new Image(imagePath);
        this.sprite = new ImageView(this.spriteSheet);

    }
    public double getX(){
        return this.x;
    }
    public double getY(){
        return this.y ;
    }

    // Getter pour le sprite (utile pour l'ajouter à la scène dans la classe App)
    public ImageView getSprite() {
        return sprite;
    }

    // Méthode abstraite que les enfants (comme le Personnage) devront implémenter
    public abstract void update();
}
