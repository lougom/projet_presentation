/* -------------------------------------------------------------------------- */
/*                                  Toy.java                                  */
/* -------------------------------------------------------------------------- */
package Factory;

public abstract class Toy {
    public String title;

    public Toy(String title) {
        this.title = title;
    }

    public String getTitle() {
        return title;
    }
}
