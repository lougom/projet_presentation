/* -------------------------------------------------------------------------- */
/*                                  Cat.java                                  */
/* -------------------------------------------------------------------------- */

public class Cat extends Animal {
    private String color;

    public Cat(String name, String color) {

        super(name, 4, Animal.Type.MAMMAL);
        this.color = color;
        System.out.println(getName() + ": MEEEOOWWWW");

    }

    public Cat(String name) {
        // Sur appel de constructeurs (Constructor Chaining)
        this(name, "grey");
    }

    public void meow() {
        System.out.println(getName() + " the " + this.color + " kitty is meowing.");
    }

    public String getColor() {
        return this.color;
    }

}
