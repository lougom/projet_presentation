/* -------------------------------------------------------------------------- */
/*                                 Player.java                                 */
/* -------------------------------------------------------------------------- */

package com.example;

public class Player extends Entity {
    private double speed;

    public Player(String filePath, double x, double y) {
        super(x, y , filePath);
        this.speed = 5.0;
    }

    // C'EST CETTE PARTIE QUI MANQUE :
    @Override
    public void update() {
        // On laisse vide pour l'instant comme demandé par le PDF.
        // Plus tard, c'est ici qu'on écrira le code pour déplacer le personnage.
    }

    public double getSpeed() {
        return speed;
    }
}
