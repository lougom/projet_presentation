/* -------------------------------------------------------------------------- */
/*                                 Gecko.java                                 */
/* -------------------------------------------------------------------------- */
public class Gecko {
    // Création de l'attribut name
    public String name;

    public Gecko() {
        this.name = "Unknown"; // assigne "Unknown" par défaut
        System.out.println("Hello!");
    }

    // pour this
    public Gecko(String name) {
        this.name = name;
        System.out.println("Hello " + name + "!");

    }
    // // pour sans this
    // public Gecko(String namep) {
    // Attribut\/ | \/Le paramètre
    // name = namep;

    // System.out.println("Hello " + name + "!");

    // }
}
