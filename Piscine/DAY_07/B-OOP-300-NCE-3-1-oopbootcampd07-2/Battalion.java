/* -------------------------------------------------------------------------- */
/*                               Battalion.java                               */
/* -------------------------------------------------------------------------- */

import java.util.ArrayList;
import java.util.List;

public class Battalion  {
    List<Character> characters = new ArrayList<>();

    public Battalion() {
        this.characters = new ArrayList<>();
    }

    public void add(List<? extends Character> arg) {
        this.characters.addAll(arg);
    }

    public void display() {
        for (Character item : characters) {
            System.out.println(item.getName());
        }
    }

    public boolean fight() {
        if (characters.size() <= 1) {
            return false;

        } else {
            Character c1 = characters.get(0);
            Character c2 = characters.get(1);
            int result = c1.compareTo(c2);
            if (result > 0) {
                characters.remove(1);

            } else if (result < 0) {
                characters.remove(0);

            } else {

                characters.remove(1);
                characters.remove(0);

            }

            return true;

        }

    }

}
