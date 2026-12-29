import java.util.ArrayList;

/**
 * Ex05.java
 */
class Ex05 {
    public static ArrayList<String> myGetArgs(String... var) {
        ArrayList<String> result = new ArrayList<>();
        for (String obg : var) {
            result.add(obg);

        }
        return result;

    }

}
