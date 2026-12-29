/* -------------------------------------------------------------------------- */
/*                                  Mars.java                                 */
/* -------------------------------------------------------------------------- */
public class Mars {
    private int id;
    private static int nexid = 0;

    Mars() {
        this.id = nexid;
        nexid++;

    }

    public int getId() {
        return id;

    }

}
