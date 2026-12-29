
/* -------------------------------------------------------------------------- */
/*                               Astronaut.java                               */
/* -------------------------------------------------------------------------- */
import planet.*;

public class Astronaut {

    private int id;
    private String doactions = "";
    private String name;
    private int snacks = 0;
    private String destination = null;

    // Variable statique pour l'ID unique
    private static int nextId = 0;

    public Astronaut(String name) {
        this.name = name;
        System.out.println(name + " ready for launch!");
        this.id = nextId;
        nextId++;

    }

    public int getId() {
        return this.id;

    }

    public String getDoactions() {
        return this.doactions;

    }

    public String getName() {
        return this.name;

    }

    public int getSnacks() {
        return this.snacks;

    }

    public String getDestination() {
        return this.destination;

    }

    public void doActions() {
        doActions(null);

    }

    public void doActions(Object arg) {
        if (arg == null) {
            System.out.println(this.name + ": Nothing to do.");

        } else if (arg instanceof planet.Mars) {
            // 1. On transforme l'objet en planet.Mars (Casting)
            planet.Mars p = (planet.Mars) arg;
            // 2. On récupère le landingSite et on l'enregistre comme destination
            this.destination = p.getLandingSite();
            System.out.println(this.name + ": Started a mission!");
        } else if (arg instanceof chocolate.Mars) {
            // 1. On transforme l'objet en chocolate.Mars
            chocolate.Mars c = (chocolate.Mars) arg;
            // 2. On augmente les snacks
            this.snacks++;
            System.out.println(this.name + ": Thanks for this Mars number " + c.getId());
        }

        // Message final obligatoire si pas de destination
        if (this.destination == null) {
            System.out.println(
                    this.name + ": I may have done nothing, but I have " + this.snacks + " Mars to eat at least!");
        }
    }

}