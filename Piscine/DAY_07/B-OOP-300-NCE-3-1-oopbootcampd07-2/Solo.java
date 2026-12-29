/* -------------------------------------------------------------------------- */
/*                                  Solo.java                                 */
/* -------------------------------------------------------------------------- */

// Le <T> indique que la classe est générique. T est un paramètre de type.
public class Solo<T> {
    // L'attribut est de type T (il prendra le type défini à l'instanciation)
    private T value;

    // Un seul constructeur suffit pour tous les types
    public Solo(T value) {
        this.value = value;
    }

    // Le getter renvoie le type T, pas un Object
    public T getValue() {
        return value;
    }

    // Le setter prend un paramètre de type T
    public void setValue(T value) {
        this.value = value;
    }
}
