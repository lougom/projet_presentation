/* -------------------------------------------------------------------------- */
/*                                 Gecko.java                                 */
/* -------------------------------------------------------------------------- */
public class Gecko {
    // Création de l'attribut name
    private String name;

    public Gecko() {
        this.name = "Unknown"; // assigne "Unknown" par défaut
        System.out.println("Hello!");
    }

    // pour this
    public Gecko(String name) {
        this.name = name;
        System.out.println("Hello " + name + "!");

    }

    // Méthode : public String getName
    public String getName() {
        return this.name;
    }

}