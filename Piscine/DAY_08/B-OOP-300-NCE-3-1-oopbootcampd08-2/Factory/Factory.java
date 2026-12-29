/* -------------------------------------------------------------------------- */
/*                                Factory.java                                */
/* -------------------------------------------------------------------------- */

package Factory;

import java.util.ArrayList;
import java.util.List;

public class Factory {

    public List<GiftPaper> getPapers(int arg) {
        List<GiftPaper> papers = new ArrayList<>();
        for (int i = 0; i < arg; i++) {
            papers.add(new GiftPaper());
        }
        return papers;
    }
    
    public Toy create(String toyName) throws NoSuchToyException {
        if ("teddy".equalsIgnoreCase(toyName)) {
            return new TeddyBear();
        } else if ("gameboy".equalsIgnoreCase(toyName)) {
            return new Gameboy();
        } else {
           throw new NoSuchToyException("No such toy: " + toyName);

        }
    }

}
