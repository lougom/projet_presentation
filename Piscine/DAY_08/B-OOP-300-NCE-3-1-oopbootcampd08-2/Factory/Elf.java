/* -------------------------------------------------------------------------- */
/*                                  Elf.java                                  */
/* -------------------------------------------------------------------------- */

package Factory;

import java.util.List;

public class Elf {
    private Toy toy;
    private List<GiftPaper> papers;
    private Factory factory;

    Elf(Factory arg) {
        this.factory = arg;
        this.toy = null;

        this.papers = new java.util.ArrayList<>();

    }

    public boolean pickToy(String arg) {
        if (this.toy != null) {
            System.out.println("Minute please?! I'm not that fast.");
            return false;
        }
        try {
            this.toy = factory.create(arg);
            System.out.println("What a nice one! I would have liked to keep it...");
            return true;

        } catch (NoSuchToyException e) {
            System.out.println("I didn't find any " + arg);
            return false;
        }

    }

    public boolean pickPapers(int nb) {
        List<GiftPaper> papersFromFactory = factory.getPapers(nb);
        this.papers.addAll(papersFromFactory);

        return true;
    }

    public GiftPaper pack() {
        if (this.toy == null) {
            System.out.println("I have no toy to pack!");
            return null;
        }
        if (this.papers.isEmpty()) {
            System.out.println("I have no gift paper left!");
            return null;
        }
        GiftPaper paper = this.papers.remove(0);
        paper.wrap(this.toy);
        this.toy = null;
        return paper;
    }

}