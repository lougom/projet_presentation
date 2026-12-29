/* -------------------------------------------------------------------------- */
/*                                  Mars.java                                 */
/* -------------------------------------------------------------------------- */
package chocolate;
public class Mars {
    private int id;
    private static int nexid = 0;

    public Mars() {
        this.id = nexid;
        nexid++;

    }

    public int getId() {
        return id;

    }

}
