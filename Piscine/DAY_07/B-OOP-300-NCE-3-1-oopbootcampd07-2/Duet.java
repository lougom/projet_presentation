/* -------------------------------------------------------------------------- */
/*                                  Duet.java                                 */
/* -------------------------------------------------------------------------- */

public class Duet {

    /**
     * Retourne le plus petit des deux éléments.
     * <T extends Comparable<T>> signifie que T doit implémenter l'interface
     * Comparable.
     */
    public static <T extends Comparable<T>> T min(T a, T b) {
        if (a.compareTo(b) <= 0) {
            return a;
        } else {    
            return b;
        }
    }

    /**
     * Retourne le plus grand des deux éléments.
     */
    public static <T extends Comparable<T>> T max(T a, T b) {
        if (a.compareTo(b) >= 0) {
            return a;
        } else {
            return b;
        }
    }

}
