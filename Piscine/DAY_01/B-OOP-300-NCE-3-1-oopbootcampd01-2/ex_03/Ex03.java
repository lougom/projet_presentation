
/**
 * Ex03.java
 */
// Importations de package ArrayList Pour les listes
import java.util.ArrayList;

class Ex03 {
    // myConcat
    // void = Une fonction qui ne peut sortir de variables
    public static void printArray(ArrayList<String> myArray) {
        // ma_malist.size() pour ma_list[i1,i2,i3] --> ma_malist.size() = 3
        for (int i = 0; i < myArray.size(); i++) {
            // get(i) pour ma_list[i1,i2,i3] --> ma_list.get(1) = i2
            System.out.println(myArray.get(i));

        }

    }

}