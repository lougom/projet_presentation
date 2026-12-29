/* -------------------------------------------------------------------------- */
/*                                 Shark.java                                 */
/* -------------------------------------------------------------------------- */
public class Shark extends Animal {
    private boolean frenzy = false;

    public Shark(String name) {
        super(name, 0, Animal.Type.FISH);
        System.out.println("A KILLER IS BORN!");
    }

    public void smellBlood(boolean Boolean) {
        this.frenzy = Boolean;
    }

    public void status() {
        if (frenzy == true) {
            System.out.println(getName() + " is smelling blood and wants to kill.");
        } else {
            System.out.println(getName() + " is swimming peacefully.");

        }

    }

    public boolean canEat(Animal animal) {
        return this != animal;

    }

    public void eat(Animal animal) {
        if (canEat(animal) == true) {
            System.out.println(getName() + " ate a " + animal.getType() + " named " + animal.getName() + ".");
            this.frenzy = false;

        } else {
            System.out.println(getName() + ": It's not worth my time.");
        }

    }

    public class BlueShark extends Shark {
        public BlueShark(String name) {
            super(name);
        }

        @Override
        public boolean canEat(Animal animal) {
            // Le BlueShark ne mange que les FISH
            return super.canEat(animal) && animal.getType().equals("fish");
        }
    }

}
