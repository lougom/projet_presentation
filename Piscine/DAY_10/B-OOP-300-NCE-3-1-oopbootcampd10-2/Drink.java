/* -------------------------------------------------------------------------- */
/*                                 Drink.java                                 */
/* -------------------------------------------------------------------------- */

public abstract class Drink implements Food {
    private boolean aCan = false;
    public boolean isACan() { return aCan; }
    public void setACan(boolean aCan) { this.aCan = aCan; }
}
