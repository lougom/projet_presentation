/* -------------------------------------------------------------------------- */
/*                                  Mars.java                                 */
/* -------------------------------------------------------------------------- */
package planet;

public class Mars {
    private int id;
    private static int nexid = 0;
    private String landingSite;
    private Object mars ;
    public Mars(String landingSite) {
        this.landingSite = landingSite;
        this.id = nexid;
        nexid++;

    }

    public int getId() {
        return id;

    }

    public String getLandingSite() {
        return this.landingSite;

    }

}
