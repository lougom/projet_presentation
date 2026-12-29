/* -------------------------------------------------------------------------- */
/*                                 Phobos.java                                */
/* -------------------------------------------------------------------------- */
package planet.moon;
import planet.Mars;

public class Phobos {
    private Mars mars;
    private String landingSite;
    
    private mars;

    String arg1;
    Object arg2;
    public Phobos(){

    }
    public Phobos(Mars mars, String landingSite) {
        // On vérifie si on a bien reçu un objet Mars (pas null)
        if (mars != null) {
            this.mars = mars;
            this.landingSite = landingSite;
            System.out.println("Phobos placed in orbit.");
        } else {
            // Si mars est null, on n'assigne rien et on affiche l'erreur
            System.out.println("No planet given.");
        }
    }

    public Mars getMars() {
        return this.mars;
    }

    public String getLandingSite() {
        return this.landingSite;
    }
}